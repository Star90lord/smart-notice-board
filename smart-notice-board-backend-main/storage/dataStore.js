const fs = require("fs/promises");
const path = require("path");
const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

const DEFAULT_DATA = {
  users: [],
  notices: [],
};

const DEFAULT_ADMIN = {
  name: process.env.ADMIN_NAME || "System Admin",
  email: process.env.ADMIN_EMAIL || "admin@noticeboard.local",
  password: process.env.ADMIN_PASSWORD || "Admin123!",
  role: process.env.ADMIN_ROLE || "admin",
};

const SAMPLE_NOTICES = [
  {
    title: "Welcome to the smart notice board",
    description: "Sign in to manage notices and keep the board up to date.",
    category: "General",
    expiryDate: endOfDayIso(daysFromNow(30)),
  },
  {
    title: "Upcoming exam schedule",
    description: "Please review the published examination timetable.",
    category: "Exam",
    expiryDate: endOfDayIso(daysFromNow(14)),
  },
];

let initPromise = null;

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function endOfDayIso(date) {
  const normalized = new Date(date);
  normalized.setHours(23, 59, 59, 999);
  return normalized.toISOString();
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function normalizeExpiryDate(value) {
  if (!value) {
    throw new Error("expiryDate is required");
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid expiryDate");
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    parsed.setHours(23, 59, 59, 999);
  }

  return parsed.toISOString();
}

async function ensureDataFile() {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });

    try {
      await fs.access(DATA_FILE);
    } catch {
      const seededData = await seedDefaults(DEFAULT_DATA);
      await fs.writeFile(DATA_FILE, JSON.stringify(seededData, null, 2), "utf8");
      return;
    }

    const raw = await fs.readFile(DATA_FILE, "utf8");
    if (!raw.trim()) {
      const seededData = await seedDefaults(DEFAULT_DATA);
      await fs.writeFile(DATA_FILE, JSON.stringify(seededData, null, 2), "utf8");
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const merged = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      };

      // If an admin is provided via env and not present in file, add it
      const envAdminEmail = normalizeEmail(process.env.ADMIN_EMAIL || DEFAULT_ADMIN.email);
      if (envAdminEmail) {
        const exists = merged.users.some((u) => normalizeEmail(u.email) === envAdminEmail);
        if (!exists) {
          const hashed = await bcrypt.hash(process.env.ADMIN_PASSWORD || DEFAULT_ADMIN.password, 10);
          merged.users.push({
            _id: randomUUID(),
            name: process.env.ADMIN_NAME || DEFAULT_ADMIN.name,
            email: envAdminEmail,
            password: hashed,
            role: process.env.ADMIN_ROLE || DEFAULT_ADMIN.role,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      }

      const seededData = await seedDefaults(merged);
      if (JSON.stringify(seededData) !== raw) {
        await fs.writeFile(DATA_FILE, JSON.stringify(seededData, null, 2), "utf8");
      }
    } catch {
      const seededData = await seedDefaults(DEFAULT_DATA);
      await fs.writeFile(DATA_FILE, JSON.stringify(seededData, null, 2), "utf8");
    }
  })();

  return initPromise;
}

async function seedDefaults(data) {
  const nextData = {
    users: Array.isArray(data.users) ? [...data.users] : [],
    notices: Array.isArray(data.notices) ? [...data.notices] : [],
  };

  if (nextData.users.length === 0) {
    const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, 10);
    nextData.users.push({
      _id: randomUUID(),
      name: DEFAULT_ADMIN.name,
      email: normalizeEmail(DEFAULT_ADMIN.email),
      password: hashedPassword,
      role: DEFAULT_ADMIN.role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  if (nextData.notices.length === 0) {
    const admin = nextData.users.find((user) => user.role === "admin");
    const createdBy = admin ? admin._id : null;

    nextData.notices.push(
      ...SAMPLE_NOTICES.map((notice) => ({
        _id: randomUUID(),
        title: notice.title,
        description: notice.description,
        category: notice.category,
        expiryDate: notice.expiryDate,
        createdBy,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }))
    );
  }

  return nextData;
}

async function readData() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  const parsed = JSON.parse(raw);
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    notices: Array.isArray(parsed.notices) ? parsed.notices : [],
  };
}

async function writeData(data) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const { password, ...safeUser } = user;
  return safeUser;
}

async function getUserByEmail(email) {
  const data = await readData();
  return data.users.find((user) => user.email === normalizeEmail(email)) || null;
}

async function createUser({ name, email, password, role }) {
  const data = await readData();

  const user = {
    _id: randomUUID(),
    name: String(name || "").trim(),
    email: normalizeEmail(email),
    password,
    role,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.users.push(user);
  await writeData(data);
  return sanitizeUser(user);
}

async function listActiveNotices() {
  const data = await readData();
  const now = new Date();

  return data.notices
    .filter((notice) => new Date(notice.expiryDate) >= now)
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
}

async function createNotice(payload) {
  const data = await readData();

  const notice = {
    _id: randomUUID(),
    title: String(payload.title || "").trim(),
    description: String(payload.description || "").trim(),
    category: payload.category || "General",
    expiryDate: normalizeExpiryDate(payload.expiryDate),
    createdBy: payload.createdBy || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.notices.unshift(notice);
  await writeData(data);
  return notice;
}

async function updateNotice(id, updates) {
  const data = await readData();
  const noticeIndex = data.notices.findIndex((notice) => notice._id === id);

  if (noticeIndex === -1) {
    return null;
  }

  const current = data.notices[noticeIndex];
  const updatedNotice = {
    ...current,
    title: updates.title !== undefined ? String(updates.title).trim() : current.title,
    description:
      updates.description !== undefined ? String(updates.description).trim() : current.description,
    category: updates.category !== undefined ? updates.category : current.category,
    expiryDate:
      updates.expiryDate !== undefined
        ? normalizeExpiryDate(updates.expiryDate)
        : current.expiryDate,
    updatedAt: new Date().toISOString(),
  };

  data.notices[noticeIndex] = updatedNotice;
  await writeData(data);
  return updatedNotice;
}

async function deleteNotice(id) {
  const data = await readData();
  const originalLength = data.notices.length;
  data.notices = data.notices.filter((notice) => notice._id !== id);

  if (data.notices.length === originalLength) {
    return false;
  }

  await writeData(data);
  return true;
}

async function getUserById(id) {
  const data = await readData();
  return data.users.find((user) => user._id === id) || null;
}

module.exports = {
  createNotice,
  createUser,
  deleteNotice,
  getUserByEmail,
  getUserById,
  listActiveNotices,
  normalizeEmail,
  sanitizeUser,
  updateNotice,
  init: ensureDataFile,
};
