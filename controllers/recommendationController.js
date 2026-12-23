
const db = require("../config/database");

const formatRupiah = (amount) => {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(amount);
};

const getRecommendations = async (req, res) => {
    console.log("RECOMMENDATION CONTROLLER VERSI FLEKSIBEL TERPAKAI");

    try {
        const userId = req.user.id;

        // =====================================
        // PERIODE BULAN BERJALAN
        // =====================================

        const now = new Date();

        const month = now.getMonth() + 1;
        const year = now.getFullYear();

        const startDate =
            `${year}-${String(month).padStart(2, "0")}-01`;

        const nextMonthDate = new Date(year, month, 1);

        const endDate =
            `${nextMonthDate.getFullYear()}-${String(
                nextMonthDate.getMonth() + 1
            ).padStart(2, "0")}-01`;

        // =====================================
        // PENGATURAN PENGGUNA
        // =====================================

        const settingsResult = await db.query(
            `SELECT
                us.monthly_income,
                us.budgeting_method,
                us.region_id,
                us.needs_percentage,
                us.wants_percentage,
                us.savings_percentage,
                r.province,
                r.city
             FROM user_settings us
             LEFT JOIN regions r ON us.region_id = r.id
             WHERE us.user_id = $1
             LIMIT 1`,
            [userId]
        );

        const settings = settingsResult.rows[0] || {};

        const monthlyIncome =
            Number(settings.monthly_income) || 0;

        const budgetingMethod =
            settings.budgeting_method || "50/30/20";

        // =====================================
        // TOTAL PENGELUARAN
        // =====================================

        const expenseResult = await db.query(
            `SELECT
                COALESCE(SUM(amount), 0) AS total_expense,
                COUNT(*) AS total_transactions
             FROM transactions
             WHERE user_id = $1
               AND type = 'expense'
               AND transaction_date >= $2::date
               AND transaction_date < $3::date`,
            [userId, startDate, endDate]
        );

        const totalExpense =
            Number(expenseResult.rows[0].total_expense) || 0;

        const totalTransactions =
            Number(expenseResult.rows[0].total_transactions) || 0;

        // =====================================
        // TOTAL PEMASUKAN TERCATAT
        // =====================================

        const incomeResult = await db.query(
            `SELECT
                COALESCE(SUM(amount), 0) AS actual_income
             FROM transactions
             WHERE user_id = $1
               AND type = 'income'
               AND transaction_date >= $2::date
               AND transaction_date < $3::date`,
            [userId, startDate, endDate]
        );

        const actualIncome =
            Number(incomeResult.rows[0].actual_income) || 0;

        // =====================================
        // TOTAL DANA DAN SISA DANA
        // =====================================

        const availableIncome = monthlyIncome + actualIncome;

        const remainingIncome =
            availableIncome - totalExpense;

        // =====================================
        // PENGELUARAN PER KATEGORI
        // =====================================

        const categoryResult = await db.query(
            `SELECT
                COALESCE(
                    NULLIF(c.name, ''),
                    NULLIF(t.category_name, ''),
                    'Tanpa kategori'
                ) AS category_name,
                COALESCE(SUM(t.amount), 0) AS total,
                COUNT(*) AS transaction_count
             FROM transactions t
             LEFT JOIN categories c
                ON t.category_id = c.id
             WHERE t.user_id = $1
               AND t.type = 'expense'
               AND t.transaction_date >= $2::date
               AND t.transaction_date < $3::date
             GROUP BY
                COALESCE(
                    NULLIF(c.name, ''),
                    NULLIF(t.category_name, ''),
                    'Tanpa kategori'
                )
             ORDER BY total DESC`,
            [userId, startDate, endDate]
        );

        const categories = categoryResult.rows.map(item => ({
            category_name: item.category_name,
            total: Number(item.total) || 0,
            transaction_count:
                Number(item.transaction_count) || 0,
            percentage: totalExpense > 0
                ? Number(
                    (
                        Number(item.total) /
                        totalExpense *
                        100
                    ).toFixed(1)
                )
                : 0
        }));

        const topCategory = categories.length > 0
            ? {
                category_name: categories[0].category_name,
                total: categories[0].total,
                percentage: categories[0].percentage
            }
            : null;

        // =====================================
        // DATA ANGGARAN DAN PENGELUARAN
        // =====================================

        const budgetResult = await db.query(
            `SELECT
                COALESCE(SUM(b.amount), 0) AS total_budget,
                COALESCE(
                    SUM(
                        b.amount -
                        COALESCE(spent.total_spent, 0)
                    ),
                    0
                ) AS total_remaining,
                COALESCE(
                    SUM(COALESCE(spent.total_spent, 0)),
                    0
                ) AS budgeted_expense
             FROM budgets b
             LEFT JOIN (
                SELECT
                    category_id,
                    SUM(amount) AS total_spent
                FROM transactions
                WHERE user_id = $1
                  AND type = 'expense'
                  AND transaction_date >= $2::date
                  AND transaction_date < $3::date
                GROUP BY category_id
             ) spent
                ON spent.category_id = b.category_id
             WHERE b.user_id = $1
               AND b.month = $4
               AND b.year = $5`,
            [userId, startDate, endDate, month, year]
        );

        const totalBudget =
            Number(budgetResult.rows[0].total_budget) || 0;

        const totalRemaining =
            Number(budgetResult.rows[0].total_remaining) || 0;

        const budgetedExpense =
            Number(budgetResult.rows[0].budgeted_expense) || 0;

        // =====================================
        // EVALUASI SETIAP ANGGARAN
        // =====================================

        const evaluationResult = await db.query(
            `SELECT
                b.id,
                b.amount AS budget,
                c.name AS category_name,
                COALESCE(spent.total_spent, 0) AS spent
             FROM budgets b
             JOIN categories c
                ON b.category_id = c.id
             LEFT JOIN (
                SELECT
                    category_id,
                    SUM(amount) AS total_spent
                FROM transactions
                WHERE user_id = $1
                  AND type = 'expense'
                  AND transaction_date >= $2::date
                  AND transaction_date < $3::date
                GROUP BY category_id
             ) spent
                ON spent.category_id = b.category_id
             WHERE b.user_id = $1
               AND b.month = $4
               AND b.year = $5
             ORDER BY c.name`,
            [userId, startDate, endDate, month, year]
        );

        const budgetEvaluation = evaluationResult.rows.map(item => {
            const budget = Number(item.budget) || 0;
            const spent = Number(item.spent) || 0;

            const percentage = budget > 0
                ? (spent / budget) * 100
                : 0;

            let status = "safe";

            if (percentage >= 100) {
                status = "exceeded";
            } else if (percentage >= 80) {
                status = "warning";
            }

            return {
                id: item.id,
                category_name: item.category_name,
                budget,
                spent,
                remaining: budget - spent,
                percentage: Number(percentage.toFixed(1)),
                status
            };
        });

        // =====================================
        // ALOKASI KEUANGAN
        // =====================================

        let needsPercentage = 50;
        let wantsPercentage = 30;
        let savingsPercentage = 20;

        if (budgetingMethod === "70/20/10") {
            needsPercentage = 70;
            wantsPercentage = 20;
            savingsPercentage = 10;

        } else if (budgetingMethod === "flexible") {
            needsPercentage =
                Number(settings.needs_percentage);

            wantsPercentage =
                Number(settings.wants_percentage);

            savingsPercentage =
                Number(settings.savings_percentage);

            // Pengaman jika data persentase belum valid
            const validPercentages = [
                needsPercentage,
                wantsPercentage,
                savingsPercentage
            ].every(value =>
                Number.isFinite(value) &&
                value >= 0 &&
                value <= 100
            );

            const totalPercentage =
                needsPercentage +
                wantsPercentage +
                savingsPercentage;

            if (
                !validPercentages ||
                Math.abs(totalPercentage - 100) > 0.001
            ) {
                needsPercentage = 50;
                wantsPercentage = 30;
                savingsPercentage = 20;
            }
        }

        const allocation = {
            method: budgetingMethod,

            needs_percentage: needsPercentage,
            wants_percentage: wantsPercentage,
            savings_percentage: savingsPercentage,

            needs_amount:
                availableIncome * needsPercentage / 100,

            wants_amount:
                availableIncome * wantsPercentage / 100,

            savings_amount:
                availableIncome * savingsPercentage / 100
        };

        // =====================================
        // REFERENSI BIAYA HIDUP DAERAH
        // =====================================

        let regionalCosts = {
            available: false,
            details: [],
            total_monthly_cost: 0,
            reference_year: year
        };

        if (settings.region_id) {
            const regionalResult = await db.query(
                `SELECT
                    category_name,
                    monthly_amount
                 FROM regional_costs
                 WHERE region_id = $1
                 ORDER BY category_name`,
                [settings.region_id]
            );

            const regionalDetails = regionalResult.rows.map(item => ({
                category_name: item.category_name,
                monthly_amount:
                    Number(item.monthly_amount) || 0
            }));

            const totalRegionalCost = regionalDetails.reduce(
                (total, item) =>
                    total + item.monthly_amount,
                0
            );

            regionalCosts = {
                available: regionalDetails.length > 0,
                details: regionalDetails,
                total_monthly_cost: totalRegionalCost,
                reference_year: year
            };
        }

        // =====================================
        // REKOMENDASI OTOMATIS
        // =====================================

        const recommendations = [];

        if (monthlyIncome <= 0) {
            recommendations.push({
                title: "Atur Pendapatan Bulanan",
                message:
                    "Masukkan perkiraan pendapatan bulanan di halaman Pengaturan agar BudgetIn dapat memberikan rekomendasi alokasi keuangan yang lebih akurat.",
                status: "info"
            });
        }

        if (totalTransactions === 0) {
            recommendations.push({
                title: "Mulai Catat Pengeluaran",
                message:
                    "Belum ada pengeluaran pada bulan ini. Catat transaksi secara rutin agar BudgetIn dapat menganalisis kebiasaan keuangan lu.",
                status: "info"
            });
        }

        if (totalBudget > 0) {
            const budgetUsage =
                budgetedExpense / totalBudget * 100;

            if (budgetUsage >= 100) {
                recommendations.push({
                    title: "Anggaran Terlampaui",
                    message:
                        `Pengeluaran pada kategori yang memiliki anggaran sudah mencapai ${budgetUsage.toFixed(1)}%. Kurangi pengeluaran yang tidak mendesak dan evaluasi anggaran kategori yang terlampaui.`,
                    status: "danger"
                });
            } else if (budgetUsage >= 80) {
                recommendations.push({
                    title: "Anggaran Hampir Habis",
                    message:
                        `Penggunaan anggaran sudah mencapai ${budgetUsage.toFixed(1)}%. Sebaiknya tahan pengeluaran tambahan agar anggaran tidak terlampaui.`,
                    status: "warning"
                });
            }
        }

        if (availableIncome > 0 && remainingIncome < 0) {
            recommendations.push({
                title: "Pengeluaran Melebihi Dana",
                message:
                    `Pengeluaran lu sudah melebihi dana yang tersedia sebesar ${formatRupiah(Math.abs(remainingIncome))}. Evaluasi kembali pengeluaran dan prioritaskan kebutuhan utama.`,
                status: "danger"
            });
        } else if (
            availableIncome > 0 &&
            remainingIncome >= 0
        ) {
            const remainingPercentage =
                remainingIncome / availableIncome * 100;

            if (remainingPercentage <= 10) {
                recommendations.push({
                    title: "Sisa Pendapatan Menipis",
                    message:
                        `Sisa dana lu hanya ${formatRupiah(remainingIncome)} atau ${remainingPercentage.toFixed(1)}% dari dana tersedia. Batasi pengeluaran yang tidak mendesak.`,
                    status: "warning"
                });
            } else {
                recommendations.push({
                    title: "Pertahankan Kondisi Keuangan",
                    message:
                        `Sisa dana lu sebesar ${formatRupiah(remainingIncome)}. Pertahankan pengeluaran agar kondisi keuangan tetap sehat.`,
                    status: "safe"
                });
            }
        }

        if (topCategory && totalExpense > 0) {
            if (topCategory.percentage >= 40) {
                recommendations.push({
                    title: "Pengeluaran Terpusat pada Satu Kategori",
                    message:
                        `Kategori ${topCategory.category_name} menyumbang ${topCategory.percentage}% dari seluruh pengeluaran. Periksa kembali transaksi dalam kategori ini untuk menemukan pengeluaran yang bisa dikurangi.`,
                    status: "warning"
                });
            } else {
                recommendations.push({
                    title: "Pantau Kategori Pengeluaran",
                    message:
                        `Pengeluaran terbesar lu berada pada kategori ${topCategory.category_name}, sebesar ${formatRupiah(topCategory.total)}. Tetap pantau kategori ini agar tidak meningkat tanpa disadari.`,
                    status: "info"
                });
            }
        }

        const exceededBudgets = budgetEvaluation.filter(
            item => item.status === "exceeded"
        );

        const warningBudgets = budgetEvaluation.filter(
            item => item.status === "warning"
        );

        if (exceededBudgets.length > 0) {
            const names = exceededBudgets
                .map(item => item.category_name)
                .join(", ");

            recommendations.push({
                title: "Periksa Anggaran Kategori",
                message:
                    `Kategori ${names} sudah melampaui batas anggaran. Pertimbangkan untuk mengurangi pengeluaran pada kategori tersebut bulan ini.`,
                status: "danger"
            });
        }

        if (warningBudgets.length > 0) {
            const names = warningBudgets
                .map(item => item.category_name)
                .join(", ");

            recommendations.push({
                title: "Waspadai Anggaran Kategori",
                message:
                    `Penggunaan anggaran kategori ${names} sudah mencapai minimal 80%. Perhatikan transaksi berikutnya agar tidak melewati batas.`,
                status: "warning"
            });
        }

        if (
            regionalCosts.available &&
            monthlyIncome > 0 &&
            regionalCosts.total_monthly_cost > monthlyIncome
        ) {
            recommendations.push({
                title: "Evaluasi Kebutuhan Biaya Hidup",
                message:
                    `Referensi biaya hidup bulanan daerah lu sebesar ${formatRupiah(regionalCosts.total_monthly_cost)}, lebih tinggi daripada pendapatan bulanan yang diatur. Evaluasi kebutuhan dan sesuaikan perencanaan keuangan.`,
                status: "warning"
            });
        }

        if (recommendations.length === 0) {
            recommendations.push({
                title: "Keuangan Terkendali",
                message:
                    "Belum ditemukan masalah keuangan yang menonjol. Terus catat transaksi, pantau anggaran, dan pertahankan kebiasaan mengelola uang dengan baik.",
                status: "safe"
            });
        }

        // =====================================
        // RESPONSE API
        // =====================================

        res.status(200).json({
            status: "success",

            data: {
                period: {
                    month,
                    year
                },

                summary: {
                    monthly_income: monthlyIncome,
                    actual_income: actualIncome,
                    total_expense: totalExpense,
                    remaining_income: remainingIncome,
                    total_transactions: totalTransactions,
                    total_budget: totalBudget,
                    total_remaining: totalRemaining,
                    budgeted_expense: budgetedExpense
                },

                profile: {
                    budgeting_method: budgetingMethod,

                    region: settings.region_id
                        ? {
                            id: settings.region_id,
                            province: settings.province,
                            city: settings.city
                        }
                        : null
                },

                allocation,

                regional_costs: regionalCosts,

                top_category: topCategory,

                categories,

                budget_evaluation: budgetEvaluation,

                recommendations
            }
        });

    } catch (error) {
        console.error("Recommendation error:", error);

        res.status(500).json({
            status: "error",
            message: "Gagal membuat rekomendasi keuangan."
        });
    }
};

module.exports = {
    getRecommendations
};
