const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

require("dotenv").config();

const db = require("./config/database");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const settingRoutes = require("./routes/settingRoutes");
const regionRoutes = require("./routes/regionRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Terlalu banyak percobaan. Coba lagi dalam 15 menit."
    }
});

app.use("/api/auth", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/regions", regionRoutes);
app.use("/api/recommendations", recommendationRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "BudgetIn API berjalan"
    });
});

app.get("/test-db", async (req, res) => {
    try {
        const result = await db.query("SELECT NOW()");

        res.json({
            status: "success",
            message: "BudgetIn berhasil terhubung ke PostgreSQL!",
            time: result.rows[0].now
        });
    } catch (error) {
        console.error("Koneksi database gagal:", error.message);

        res.status(500).json({
            status: "error",
            message: "Koneksi database gagal"
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`BudgetIn server berjalan di http://localhost:${PORT}`);
});