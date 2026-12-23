
const db = require("../config/database");

// =====================================
// MENGAMBIL PENGATURAN PENGGUNA
// =====================================

const getSettings = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await db.query(
            `SELECT
                us.id,
                us.budgeting_method,
                us.monthly_income,
                us.region_id,
                us.needs_percentage,
                us.wants_percentage,
                us.savings_percentage,
                r.province
             FROM user_settings us
             LEFT JOIN regions r
                ON us.region_id = r.id
             WHERE us.user_id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pengaturan pengguna tidak ditemukan."
            });
        }

        res.status(200).json({
            status: "success",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Get settings error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil pengaturan."
        });
    }
};


// =====================================
// MEMPERBARUI PENGATURAN PENGGUNA
// =====================================

const updateSettings = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            budgeting_method,
            monthly_income,
            region_id,
            needs_percentage,
            wants_percentage,
            savings_percentage
        } = req.body;

        const allowedMethods = [
            "50/30/20",
            "70/20/10",
            "flexible"
        ];

        if (
            budgeting_method !== undefined &&
            !allowedMethods.includes(budgeting_method)
        ) {
            return res.status(400).json({
                status: "error",
                message: "Metode alokasi tidak valid."
            });
        }

        // Validasi pendapatan bulanan
        let incomeValue = null;

        if (monthly_income !== undefined) {
            incomeValue = Number(monthly_income);

            if (
                !Number.isFinite(incomeValue) ||
                incomeValue < 0
            ) {
                return res.status(400).json({
                    status: "error",
                    message: "Pendapatan bulanan tidak valid."
                });
            }
        }

        // Validasi wilayah
        let regionValue = null;

        if (region_id !== undefined) {
            regionValue = Number(region_id);

            if (
                !Number.isInteger(regionValue) ||
                regionValue <= 0
            ) {
                return res.status(400).json({
                    status: "error",
                    message: "Provinsi tidak valid."
                });
            }

            const regionCheck = await db.query(
                `SELECT id FROM regions WHERE id = $1`,
                [regionValue]
            );

            if (regionCheck.rows.length === 0) {
                return res.status(400).json({
                    status: "error",
                    message: "Provinsi tidak ditemukan."
                });
            }
        }

        // Ambil metode yang sedang tersimpan
        const currentResult = await db.query(
            `SELECT budgeting_method
             FROM user_settings
             WHERE user_id = $1`,
            [userId]
        );

        if (currentResult.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pengaturan pengguna tidak ditemukan."
            });
        }

        const selectedMethod =
            budgeting_method ??
            currentResult.rows[0].budgeting_method;

        let needsValue = null;
        let wantsValue = null;
        let savingsValue = null;

        // =====================================
        // METODE ALOKASI TETAP
        // =====================================

        if (selectedMethod === "50/30/20") {
            needsValue = 50;
            wantsValue = 30;
            savingsValue = 20;
        } else if (selectedMethod === "70/20/10") {
            needsValue = 70;
            wantsValue = 20;
            savingsValue = 10;
        }

        // =====================================
        // METODE FLEKSIBEL
        // =====================================

        else if (selectedMethod === "flexible") {
            const percentagesProvided =
                needs_percentage !== undefined ||
                wants_percentage !== undefined ||
                savings_percentage !== undefined;

            if (percentagesProvided) {
                needsValue = Number(needs_percentage);
                wantsValue = Number(wants_percentage);
                savingsValue = Number(savings_percentage);

                const validPercentages = [
                    needsValue,
                    wantsValue,
                    savingsValue
                ].every(value =>
                    Number.isFinite(value) &&
                    value >= 0 &&
                    value <= 100
                );

                if (!validPercentages) {
                    return res.status(400).json({
                        status: "error",
                        message: "Persentase harus berupa angka antara 0 sampai 100."
                    });
                }

                const total =
                    needsValue +
                    wantsValue +
                    savingsValue;

                if (Math.abs(total - 100) > 0.001) {
                    return res.status(400).json({
                        status: "error",
                        message: "Total persentase kebutuhan, keinginan, dan tabungan harus tepat 100%."
                    });
                }
            }
        }

        // =====================================
        // UPDATE PENGATURAN
        // =====================================

        const updateResult = await db.query(
            `UPDATE user_settings
             SET
                budgeting_method = COALESCE($1, budgeting_method),
                monthly_income = COALESCE($2, monthly_income),
                region_id = COALESCE($3, region_id),
                needs_percentage = COALESCE($4, needs_percentage),
                wants_percentage = COALESCE($5, wants_percentage),
                savings_percentage = COALESCE($6, savings_percentage),
                updated_at = NOW()
             WHERE user_id = $7
             RETURNING id`,
            [
                budgeting_method ?? null,
                incomeValue,
                regionValue,
                needsValue,
                wantsValue,
                savingsValue,
                userId
            ]
        );

        if (updateResult.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pengaturan pengguna tidak ditemukan."
            });
        }

        // Ambil pengaturan terbaru
        const result = await db.query(
            `SELECT
                us.id,
                us.budgeting_method,
                us.monthly_income,
                us.region_id,
                us.needs_percentage,
                us.wants_percentage,
                us.savings_percentage,
                r.province
             FROM user_settings us
             LEFT JOIN regions r
                ON us.region_id = r.id
             WHERE us.user_id = $1`,
            [userId]
        );

        res.status(200).json({
            status: "success",
            message: "Pengaturan berhasil diperbarui.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update settings error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal memperbarui pengaturan."
        });
    }
};


// =====================================
// EXPORT CONTROLLER
// =====================================

module.exports = {
    getSettings,
    updateSettings
};
