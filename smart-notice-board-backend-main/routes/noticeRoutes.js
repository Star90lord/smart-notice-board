const express = require("express");
const router = express.Router();
const auth = require("./authMiddleware");
const role = require("./roleMiddleware");
const {
  createNotice,
  deleteNotice,
  listActiveNotices,
  updateNotice,
} = require("../storage/dataStore");

router.post("/add", auth, role("admin"), async (req, res) => {
  try {
    const { title, description, category, expiryDate } = req.body;

    if (!title || !description || !expiryDate) {
      return res.status(400).json({
        message: "Title, description and expiry date are required",
      });
    }

    const notice = await createNotice({
      title,
      description,
      category: category || "General",
      expiryDate,
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: "Notice added successfully",
      notice,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const notices = await listActiveNotices();
    res.json(notices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", auth, role("admin"), async (req, res) => {
  try {
    const updatedNotice = await updateNotice(req.params.id, req.body);

    if (!updatedNotice) {
      return res.status(404).json({ message: "Notice not found" });
    }

    res.json({
      message: "Notice updated successfully",
      updatedNotice,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", auth, role("admin"), async (req, res) => {
  try {
    const deleted = await deleteNotice(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Notice not found" });
    }

    res.json({ message: "Notice deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
