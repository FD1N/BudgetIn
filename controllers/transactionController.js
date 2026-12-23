
const db = require("../config/database");

// =====================================
// MENAMPILKAN SELURUH TRANSAKSI
// =====================================

const getTransactions = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                t.id,
                t.type,
                t.amount,
                t.description,
                t.transaction_date,
                t.category_id,
                COALESCE(
                    NULLIF(c.name, ''),
                    NULLIF(t.category_name, ''),
                    'Tanpa kategori'
                ) AS category_name
             FROM transactions t
             LEFT JOIN categories c ON t.category_id = c.id
             WHERE t.user_id = $1
             ORDER BY t.transaction_date DESC, t.id DESC`,
            [req.user.id]
        );

        res.status(200).json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error("Get transactions error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil data transaksi"
        });
    }
};


// =====================================
// MENAMBAHKAN TRANSAKSI
// =====================================

const createTransaction = async (req, res) => {
    try {
        const {
            type,
            amount,
            description,
            category_id,
            category_name,
            transaction_date
        } = req.body;

        const customCategory = category_name
            ? String(category_name).trim()
            : null;

        const finalCategoryId = customCategory
            ? null
            : category_id || null;

        if (!["income", "expense"].includes(type)) {
            return res.status(400).json({
                status: "error",
                message: "Jenis transaksi harus income atau expense"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Nominal harus lebih dari 0"
            });
        }

        if (!finalCategoryId && !customCategory) {
            return res.status(400).json({
                status: "error",
                message: "Kategori harus diisi"
            });
        }

        if (customCategory && customCategory.length > 100) {
            return res.status(400).json({
                status: "error",
                message: "Nama kategori maksimal 100 karakter"
            });
        }

        if (!transaction_date || isNaN(Date.parse(transaction_date))) {
            return res.status(400).json({
                status: "error",
                message: "Tanggal transaksi tidak valid"
            });
        }

        const result = await db.query(
            `INSERT INTO transactions
                (
                    user_id,
                    type,
                    amount,
                    description,
                    category_id,
                    category_name,
                    transaction_date
                )
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                req.user.id,
                type,
                amount,
                description || null,
                finalCategoryId,
                customCategory,
                transaction_date
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Transaksi berhasil ditambahkan",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create transaction error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal menambahkan transaksi"
        });
    }
};


// =====================================
// MEMPERBARUI TRANSAKSI
// =====================================

const updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            type,
            amount,
            description,
            category_id,
            category_name,
            transaction_date
        } = req.body;

        const customCategory = category_name
            ? String(category_name).trim()
            : null;

        const finalCategoryId = customCategory
            ? null
            : category_id || null;

        if (!["income", "expense"].includes(type)) {
            return res.status(400).json({
                status: "error",
                message: "Jenis transaksi harus income atau expense"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Nominal harus lebih dari 0"
            });
        }

        if (!finalCategoryId && !customCategory) {
            return res.status(400).json({
                status: "error",
                message: "Kategori harus diisi"
            });
        }

        if (customCategory && customCategory.length > 100) {
            return res.status(400).json({
                status: "error",
                message: "Nama kategori maksimal 100 karakter"
            });
        }

        if (!transaction_date || isNaN(Date.parse(transaction_date))) {
            return res.status(400).json({
                status: "error",
                message: "Tanggal transaksi tidak valid"
            });
        }

        const result = await db.query(
            `UPDATE transactions
             SET
                type = $1,
                amount = $2,
                description = $3,
                category_id = $4,
                category_name = $5,
                transaction_date = $6
             WHERE id = $7 AND user_id = $8
             RETURNING *`,
            [
                type,
                amount,
                description || null,
                finalCategoryId,
                customCategory,
                transaction_date,
                id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Transaksi tidak ditemukan"
            });
        }

        res.status(200).json({
            status: "success",
            message: "Transaksi berhasil diperbarui",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update transaction error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal memperbarui transaksi"
        });
    }
};


// =====================================
// MENGHAPUS TRANSAKSI
// =====================================

const deleteTransaction = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `DELETE FROM transactions
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Transaksi tidak ditemukan"
            });
        }

        res.status(200).json({
            status: "success",
            message: "Transaksi berhasil dihapus",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Delete transaction error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal menghapus transaksi"
        });
    }
};


// =====================================
// EXPORT CONTROLLER
// =====================================

module.exports = {
    getTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction
};
