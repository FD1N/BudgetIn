
const express = require("express");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/profile", verifyToken, (req, res) => {
    res.status(200).json({
        status: "success",
        message: "Token valid. Pengguna berhasil terautentikasi.",
        user: {
            id: req.user.id
        }
    });
});

module.exports = router;
