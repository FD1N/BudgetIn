
const db = require("../config/database");

// =====================================
// MENAMPILKAN ANGGARAN PENGGUNA
// =====================================

const getBudgets = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                b.id,
                b.category_id,
                c.name AS category_name,
                b.amount,
                b.month,
                b.year,

                COALESCE(
                    (
                        SELECT SUM(t.amount)
                        FROM transactions t
                        WHERE t.user_id = b.user_id
                        AND t.category_id = b.category_id
                        AND t.type = 'expense'
                        AND EXTRACT(MONTH FROM t.transaction_date) = b.month
                        AND EXTRACT(YEAR FROM t.transaction_date) = b.year
                    ),
                    0
                ) AS spent,

                b.amount - COALESCE(
                    (
                        SELECT SUM(t.amount)
                        FROM transactions t
                        WHERE t.user_id = b.user_id
                        AND t.category_id = b.category_id
                        AND t.type = 'expense'
                        AND EXTRACT(MONTH FROM t.transaction_date) = b.month
                        AND EXTRACT(YEAR FROM t.transaction_date) = b.year
                    ),
                    0
                ) AS remaining,

                CASE
                    WHEN b.amount > 0 THEN
                        ROUND(
                            (
                                COALESCE(
                                    (
                                        SELECT SUM(t.amount)
                                        FROM transactions t
                                        WHERE t.user_id = b.user_id
                                        AND t.category_id = b.category_id
                                        AND t.type = 'expense'
                                        AND EXTRACT(MONTH FROM t.transaction_date) = b.month
                                        AND EXTRACT(YEAR FROM t.transaction_date) = b.year
                                    ),
                                    0
                                ) / b.amount
                            ) * 100,
                            2
                        )
                    ELSE 0
                END AS percentage

             FROM budgets b
             JOIN categories c ON b.category_id = c.id
             WHERE b.user_id = $1
             ORDER BY b.year DESC, b.month DESC, c.name ASC`,
            [req.user.id]
        );

        res.status(200).json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error("Get budgets error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil data budget."
        });
    }
};


// =====================================
// MEMBUAT ANGGARAN BULANAN
// =====================================

const createBudget = async (req, res) => {
    try {
        const { category_id, amount, month, year } = req.body;

        if (
            !category_id ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0 ||
            !Number.isInteger(Number(month)) ||
            Number(month) < 1 ||
            Number(month) > 12 ||
            !Number.isInteger(Number(year)) ||
            Number(year) < 2000
        ) {
            return res.status(400).json({
                status: "error",
                message: "Data budget tidak valid."
            });
        }

        const category = await db.query(
            `SELECT id
             FROM categories
             WHERE id = $1
             AND type = 'expense'
             AND (user_id = $2 OR user_id IS NULL)`,
            [category_id, req.user.id]
        );

        if (category.rows.length === 0) {
            return res.status(400).json({
                status: "error",
                message: "Kategori pengeluaran tidak ditemukan."
            });
        }

        const existingBudget = await db.query(
            `SELECT id
             FROM budgets
             WHERE user_id = $1
             AND category_id = $2
             AND month = $3
             AND year = $4`,
            [req.user.id, category_id, Number(month), Number(year)]
        );

        if (existingBudget.rows.length > 0) {
            return res.status(409).json({
                status: "error",
                message: "Anggaran untuk kategori dan bulan tersebut sudah ada."
            });
        }

        const result = await db.query(
            `INSERT INTO budgets (
                user_id,
                category_id,
                amount,
                month,
                year
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, category_id, amount, month, year`,
            [
                req.user.id,
                category_id,
                amount,
                Number(month),
                Number(year)
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Anggaran berhasil dibuat.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create budget error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal membuat anggaran."
        });
    }
};


// =====================================
// MENGUBAH ANGGARAN
// =====================================

const updateBudget = async (req, res) => {
    try {
        const { id } = req.params;
        const { amount } = req.body;

        if (
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                status: "error",
                message: "Nominal anggaran tidak valid."
            });
        }

        const result = await db.query(
            `UPDATE budgets
             SET amount = $1
             WHERE id = $2
             AND user_id = $3
             RETURNING id, category_id, amount, month, year`,
            [amount, id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Anggaran tidak ditemukan."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Anggaran berhasil diperbarui.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update budget error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal memperbarui anggaran."
        });
    }
};


// =====================================
// MENGHAPUS ANGGARAN
// =====================================

const deleteBudget = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `DELETE FROM budgets
             WHERE id = $1
             AND user_id = $2
             RETURNING id, category_id, amount, month, year`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Anggaran tidak ditemukan."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Anggaran berhasil dihapus.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Delete budget error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal menghapus anggaran."
        });
    }
};


module.exports = {
    getBudgets,
    createBudget,
    updateBudget,
    deleteBudget
};
