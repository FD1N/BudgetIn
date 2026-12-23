
const db = require("../config/database");

// =====================================
// MENAMPILKAN KATEGORI
// Kategori pribadi diprioritaskan
// agar tidak muncul duplikat.
// =====================================

const getCategories = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT DISTINCT ON (LOWER(name), type)
                id, name, type
             FROM categories
             WHERE user_id = $1 OR user_id IS NULL
             ORDER BY
                LOWER(name),
                type,
                (user_id = $1) DESC,
                id`,
            [req.user.id]
        );

        res.status(200).json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error("Get categories error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil kategori."
        });
    }
};


// =====================================
// MEMBUAT KATEGORI BARU
// =====================================

const createCategory = async (req, res) => {
    try {
        const { name, type } = req.body;

        if (
            !name ||
            !name.trim() ||
            !["income", "expense"].includes(type)
        ) {
            return res.status(400).json({
                status: "error",
                message: "Nama dan tipe kategori harus valid."
            });
        }

        const result = await db.query(
            `INSERT INTO categories (user_id, name, type)
             VALUES ($1, $2, $3)
             RETURNING id, name, type`,
            [req.user.id, name.trim(), type]
        );

        res.status(201).json({
            status: "success",
            message: "Kategori berhasil dibuat.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create category error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal membuat kategori."
        });
    }
};


// =====================================
// MENGUBAH KATEGORI
// =====================================

const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, type } = req.body;

        if (
            !name ||
            !name.trim() ||
            !["income", "expense"].includes(type)
        ) {
            return res.status(400).json({
                status: "error",
                message: "Nama dan tipe kategori harus valid."
            });
        }

        const result = await db.query(
            `UPDATE categories
             SET name = $1, type = $2
             WHERE id = $3 AND user_id = $4
             RETURNING id, name, type`,
            [name.trim(), type, id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Kategori tidak ditemukan."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Kategori berhasil diperbarui.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update category error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal memperbarui kategori."
        });
    }
};


// =====================================
// MENGHAPUS KATEGORI
// =====================================

const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `DELETE FROM categories
             WHERE id = $1 AND user_id = $2
             RETURNING id, name, type`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Kategori tidak ditemukan."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Kategori berhasil dihapus.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Delete category error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal menghapus kategori."
        });
    }
};


// =====================================
// EXPORT CONTROLLER
// =====================================

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
