const express = require("express");
const router = express.Router();

const Notice = require("../models/Notice");
const auth = require("./authMiddleware");
const role = require("./roleMiddleware");

/**
 * 🔴 ADD NOTICE (Admin only)
 */
router.post("/add", auth, role("admin"), async (req, res) => {
  try {
    const { title, description, category, expiryDate } = req.body;

    const notice = new Notice({
      title,
      description,
      category,
      expiryDate,
      createdBy: req.user.id,
    });

    await notice.save();

    res.status(201).json({
      message: "Notice added successfully",
      notice,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 🟢 GET ALL ACTIVE NOTICES (Public)
 */
router.get("/", async (req, res) => {
  try {
    const today = new Date();

    const notices = await Notice.find({
      expiryDate: { $gte: today },
    }).sort({ createdAt: -1 });

    res.json(notices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 🟡 UPDATE NOTICE (Admin only)
 */
router.put("/:id", auth, role("admin"), async (req, res) => {
  try {
    const updatedNotice = await Notice.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({
      message: "Notice updated successfully",
      updatedNotice,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * ❌ DELETE NOTICE (Admin only)
 */
router.delete("/:id", auth, role("admin"), async (req, res) => {
  try {
    await Notice.findByIdAndDelete(req.params.id);

    res.json({ message: "Notice deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
