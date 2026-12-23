const express = require("express");
const verifyToken = require("../middleware/authMiddleware");

const {
    getSettings,
    updateSettings
} = require("../controllers/settingController");

const router = express.Router();

router.get("/", verifyToken, getSettings);
router.put("/", verifyToken, updateSettings);

module.exports = router;