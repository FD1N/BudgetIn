const express = require("express");
const verifyToken = require("../middleware/authMiddleware");

const {
    getRegions,
    getRegionalCosts,
    getRegionalCostsByRegion
} = require("../controllers/regionController");

const router = express.Router();

router.get("/", verifyToken, getRegions);
router.get("/costs", verifyToken, getRegionalCosts);
router.get("/costs/:regionId", verifyToken, getRegionalCostsByRegion);

module.exports = router;