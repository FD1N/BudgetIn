
const db = require("../config/database");

// =====================================
// MENAMPILKAN DAFTAR 38 PROVINSI
// =====================================

const getRegions = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                id,
                province
             FROM regions
             ORDER BY province`
        );

        res.status(200).json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error("Get regions error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil data provinsi."
        });
    }
};


// =====================================
// MENAMPILKAN STANDAR BIAYA HIDUP
// SELURUH PROVINSI
// =====================================

const getRegionalCosts = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                r.id AS region_id,
                r.province AS daerah,
                rc.category_name AS kategori,
                rc.monthly_amount AS jumlah_biaya,
                rc.reference_year,
                rc.data_source
             FROM regional_costs rc
             JOIN regions r
                ON rc.region_id = r.id
             ORDER BY
                r.province,
                rc.category_name`
        );

        res.status(200).json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error("Get regional costs error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil standar biaya hidup."
        });
    }
};


// =====================================
// MENAMPILKAN STANDAR BIAYA HIDUP
// BERDASARKAN ID PROVINSI
// =====================================

const getRegionalCostsByRegion = async (req, res) => {
    try {
        const regionId = Number(req.params.regionId);

        if (
            !Number.isInteger(regionId) ||
            regionId <= 0
        ) {
            return res.status(400).json({
                status: "error",
                message: "ID provinsi tidak valid."
            });
        }

        const result = await db.query(
            `SELECT
                r.id AS region_id,
                r.province AS daerah,
                rc.category_name AS kategori,
                rc.monthly_amount AS jumlah_biaya,
                rc.reference_year,
                rc.data_source
             FROM regional_costs rc
             JOIN regions r
                ON rc.region_id = r.id
             WHERE r.id = $1
             ORDER BY rc.category_name`,
            [regionId]
        );

        res.status(200).json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error(
            "Get regional costs by region error:",
            error.message
        );

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil standar biaya provinsi."
        });
    }
};


// =====================================
// EXPORT CONTROLLER
// =====================================

module.exports = {
    getRegions,
    getRegionalCosts,
    getRegionalCostsByRegion
};
