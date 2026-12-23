const express = require("express");
const verifyToken = require("../middleware/authMiddleware");

const {
    getRecommendations
} = require("../controllers/recommendationController");

const router = express.Router();

router.get("/", (req, res, next) => {
    console.log("ROUTE REKOMENDASI TERPANGGIL");
    next();
}, verifyToken, getRecommendations);

module.exports = router;