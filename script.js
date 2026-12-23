
const API_URL = "http://localhost:3000/api";

// =====================================
// KONEKSI BACKEND
// =====================================

async function checkBackend() {
    try {
        const response = await fetch("http://localhost:3000/");
        const result = await response.json();
        console.log("Koneksi Backend:", result.message);
    } catch (error) {
        console.error("Backend tidak terhubung:", error);
    }
}

checkBackend();

// =====================================
// ELEMENT HTML
// =====================================

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const transactionForm = document.getElementById("transactionForm");
const transactionType = document.getElementById("transactionType");
const transactionCategory = document.getElementById("transactionCategory");
const customTransactionCategory = document.getElementById("customTransactionCategory");
const transactionAmountInput = document.getElementById("transactionAmount");
const transactionDateInput = document.getElementById("transactionDate");

const budgetForm = document.getElementById("budgetForm");
const budgetMonth = document.getElementById("budgetMonth");
const budgetYear = document.getElementById("budgetYear");
const budgetCategory = document.getElementById("budgetCategory");
const budgetAmount = document.getElementById("budgetAmount");
const budgetList = document.getElementById("budgetList");

const themeLightButton = document.getElementById("themeLightButton");
const themeDarkButton = document.getElementById("themeDarkButton");

const settingsForm = document.getElementById("settingsForm");
const monthlyIncomeInput = document.getElementById("monthlyIncomeInput");
const budgetingMethodSelect = document.getElementById("budgetingMethodSelect");
const flexibleAllocationFields = document.getElementById("flexibleAllocationFields");
const flexibleNeedsPercentage = document.getElementById("flexibleNeedsPercentage");
const flexibleWantsPercentage = document.getElementById("flexibleWantsPercentage");
const flexibleSavingsPercentage = document.getElementById("flexibleSavingsPercentage");
const flexibleAllocationTotal = document.getElementById("flexibleAllocationTotal");
const settingsProvince = document.getElementById("settingsProvince");
const settingsMessage = document.getElementById("settingsMessage");

// =====================================
// DATA GLOBAL
// =====================================

let availableCategories = [];
let availableBudgets = [];
let availableRegions = [];
let showAllTransactions = false;
let dashboardTransactions = [];
let balanceChart = null;
let transactionListAnimation = null;

// =====================================
// FORMAT RUPIAH
// =====================================

function formatRupiah(amount) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(Number(amount) || 0);
}

// =====================================
// FORMAT INPUT NOMINAL
// =====================================

function getRawNumber(value) {
    return Number(String(value ?? "").replace(/\D/g, "")) || 0;
}

function setupNumberInput(input) {
    if (!input) return;

    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "off";

    input.addEventListener("input", function() {
        const oldValue = this.value;
        const oldPosition = this.selectionStart ?? oldValue.length;
        const digitsBeforeCursor = oldValue
            .slice(0, oldPosition)
            .replace(/\D/g, "").length;

        const digits = oldValue.replace(/\D/g, "");

        if (!digits) {
            this.value = "";
            return;
        }

        const formatted = Number(digits).toLocaleString("id-ID");
        this.value = formatted;

        let position = 0;
        let digitCount = 0;

        while (position < formatted.length && digitCount < digitsBeforeCursor) {
            if (/\d/.test(formatted[position])) digitCount++;
            position++;
        }

        this.setSelectionRange(position, position);
    });
}

setupNumberInput(transactionAmountInput);
setupNumberInput(budgetAmount);
setupNumberInput(monthlyIncomeInput);

// =====================================
// TANGGAL OTOMATIS
// =====================================

function setTodayTransactionDate() {
    if (!transactionDateInput) return;

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    transactionDateInput.value = `${year}-${month}-${day}`;
}

if (transactionAmountInput) {
    transactionAmountInput.addEventListener("input", () => {
        if (transactionAmountInput.value.trim() !== "") {
            if (!transactionDateInput.value) {
                setTodayTransactionDate();
            }
        } else {
            transactionDateInput.value = "";
        }
    });
}

// =====================================
// MENGAMANKAN TEKS HTML
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// =====================================
// TOKEN LOGIN
// =====================================

function getToken() {
    return localStorage.getItem("budgetin_token");
}

// =====================================
// LIGHT MODE DAN DARK MODE
// =====================================

function applyTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";
    const isLight = selectedTheme === "light";

    document.body.classList.toggle("light-mode", isLight);

    localStorage.setItem("budgetin_theme", selectedTheme);

    if (themeLightButton) {
        themeLightButton.classList.toggle("active", isLight);
    }

    if (themeDarkButton) {
        themeDarkButton.classList.toggle("active", !isLight);
    }
}

if (themeLightButton) {
    themeLightButton.addEventListener("click", () => {
        applyTheme("light");
    });
}

if (themeDarkButton) {
    themeDarkButton.addEventListener("click", () => {
        applyTheme("dark");
    });
}

applyTheme(localStorage.getItem("budgetin_theme") || "dark");

// =====================================
// NAVIGASI HALAMAN
// =====================================

function showPage(pageName) {
    const isTransactionNavigation = pageName === "transactions";

    if (isTransactionNavigation) {
        showAllTransactions = true;
        pageName = "dashboard";
    }

    const pages = {
        dashboard: document.getElementById("dashboardView"),
        budget: document.getElementById("budgetView"),
        recommendations: document.getElementById("recommendationsView"),
        settings: document.getElementById("settingsView")
    };

    Object.entries(pages).forEach(([name, element]) => {
        if (element) {
            element.style.display = name === pageName ? "block" : "none";
        }
    });

    const transactionsView = document.getElementById("transactionsView");

    if (transactionsView) {
        transactionsView.style.display = "none";
    }

    document.querySelectorAll(".sidebar nav [data-page]").forEach(link => {
        const activePage = isTransactionNavigation ? "transactions" : pageName;
        link.classList.toggle("active", link.dataset.page === activePage);
    });

    if (pageName === "budget") {
        loadBudgets();
    }

    if (pageName === "recommendations") {
        loadFinancialProfile().then(() => {
            loadRecommendations();
        });
    }

    if (isTransactionNavigation) {
        displayRecentTransactions(dashboardTransactions);

        setTimeout(() => {
            document.getElementById("recentTransactions")?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }, 100);

        return;
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// =====================================
// NAVIGASI SIDEBAR
// =====================================

document.querySelectorAll(".sidebar nav [data-page]").forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();
        showPage(this.dataset.page);
    });
});

// =====================================
// TOMBOL RIWAYAT TRANSAKSI
// =====================================

const transactionHistoryToggle = document.querySelector(
    "#toggleTransactionHistory, .section-header [data-page='transactions']"
);

if (transactionHistoryToggle) {
    transactionHistoryToggle.addEventListener("click", function(event) {
        event.preventDefault();

        showAllTransactions = !showAllTransactions;
        displayRecentTransactions(dashboardTransactions);
    });
}

// =====================================
// GRAFIK PERKEMBANGAN SALDO
// =====================================

function updateBalanceChart(transactions) {
    const canvas = document.getElementById("balanceChart");

    if (!canvas || typeof Chart === "undefined") {
        console.error("Canvas atau Chart.js tidak ditemukan.");
        return;
    }

    const sortedTransactions = [...transactions].sort((a, b) => {
        return new Date(a.transaction_date) - new Date(b.transaction_date);
    });

    let balance = 0;
    const dailyBalances = {};

    sortedTransactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "income") {
            balance += amount;
        } else if (transaction.type === "expense") {
            balance -= amount;
        }

        const date = String(transaction.transaction_date).slice(0, 10);
        dailyBalances[date] = balance;
    });

    const labels = Object.keys(dailyBalances).sort();
    const balanceData = labels.map(date => dailyBalances[date]);

    if (balanceChart) {
        balanceChart.destroy();
    }

    balanceChart = new Chart(canvas, {
        type: "line",

        data: {
            labels,

            datasets: [{
                label: "Saldo",
                data: balanceData,
                borderColor: "#22C55E",
                backgroundColor: "rgba(34, 197, 94, 0.12)",
                fill: true,
                tension: 0.35,
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: "#22C55E",
                pointBorderColor: "#FFFFFF",
                pointBorderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context => {
                            return "Saldo: " + formatRupiah(context.parsed.y);
                        }
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,

                    ticks: {
                        maxTicksLimit: 6,

                        callback: function(value) {
                            if (value >= 1000000) {
                                return "Rp" + (value / 1000000).toLocaleString("id-ID", {
                                    maximumFractionDigits: 1
                                }) + " jt";
                            }

                            if (value >= 1000) {
                                return "Rp" + (value / 1000).toLocaleString("id-ID", {
                                    maximumFractionDigits: 0
                                }) + " rb";
                            }

                            return "Rp" + value.toLocaleString("id-ID");
                        }
                    }
                }
            }
        }
    });
}

// =====================================
// MENAMPILKAN DASHBOARD
// =====================================

function showDashboard(userName) {
    const authPage = document.getElementById("authPage");
    const dashboardPage = document.getElementById("dashboardPage");

    if (authPage) authPage.style.display = "none";
    if (dashboardPage) dashboardPage.style.display = "flex";

    if (userName) {
        [
            "userName",
            "budgetUserName",
            "transactionsUserName",
            "recommendationUserName",
            "settingsUserName"
        ].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = userName;
        });
    }

    showPage("dashboard");
}

// =====================================
// LOGOUT
// =====================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function() {
        const confirmation = confirm(
            "Apakah lu yakin ingin keluar dari BudgetIn?"
        );

        if (!confirmation) return;

        localStorage.removeItem("budgetin_token");

        const dashboardPage = document.getElementById("dashboardPage");
        const authPage = document.getElementById("authPage");

        if (dashboardPage) dashboardPage.style.display = "none";
        if (authPage) authPage.style.display = "flex";

        resetSidebarState();

        if (loginForm) loginForm.reset();
        if (registerForm) registerForm.reset();

        if (registerForm) registerForm.style.display = "none";
        if (loginForm) loginForm.style.display = "block";

        availableCategories = [];
        availableBudgets = [];
        availableRegions = [];
        dashboardTransactions = [];
        showAllTransactions = false;

        [
            "userName",
            "budgetUserName",
            "recommendationUserName",
            "transactionsUserName",
            "settingsUserName"
        ].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = "";
        });

        if (settingsProvince) {
            settingsProvince.innerHTML =
                '<option value="">Pilih Provinsi</option>';
        }

        if (settingsMessage) {
            settingsMessage.textContent = "";
        }

        console.log("Berhasil logout.");
    });
}

// =====================================
// PINDAH LOGIN DAN REGISTER
// =====================================

if (showRegister && loginForm && registerForm) {
    showRegister.addEventListener("click", function(event) {
        event.preventDefault();

        loginForm.style.display = "none";
        registerForm.style.display = "block";
    });
}

if (showLogin && loginForm && registerForm) {
    showLogin.addEventListener("click", function(event) {
        event.preventDefault();

        registerForm.style.display = "none";
        loginForm.style.display = "block";
    });
}

// =====================================
// REGISTER
// =====================================

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("registerName").value;
        const email = document.getElementById("registerEmail").value;
        const password = document.getElementById("registerPassword").value;

        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Pendaftaran gagal.");
                return;
            }

            alert("Pendaftaran berhasil! Silakan login.");

            registerForm.reset();
            registerForm.style.display = "none";

            if (loginForm) loginForm.style.display = "block";

        } catch (error) {
            console.error("Register error:", error);
            alert("Tidak dapat terhubung ke server.");
        }
    });
}

// =====================================
// LOGIN
// =====================================

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Login gagal.");
                return;
            }

            if (!result.token || !result.user) {
                console.error("Respons login tidak sesuai:", result);
                alert("Data sesi dari server tidak lengkap.");
                return;
            }

            localStorage.setItem("budgetin_token", result.token);

            showDashboard(result.user.name);

            await loadCategories();
            await loadDashboard();
            await loadBudgets();

            console.log("Login berhasil:", result.user);

        } catch (error) {
            console.error("Login error:", error);
            alert("Tidak dapat terhubung ke server.");
        }
    });
}

// =====================================
// MEMPERTAHANKAN SESI LOGIN
// =====================================

async function restoreSession() {
    const token = getToken();

    if (!token) return;

    try {
        const response = await fetch(`${API_URL}/transactions`, {
            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("budgetin_token");
            return;
        }

        if (!response.ok) {
            console.error("Gagal memvalidasi sesi:", response.status);
            return;
        }

        showDashboard();

        await loadCategories();
        await loadDashboard();
        await loadBudgets();

    } catch (error) {
        console.error("Session error:", error);
    }
}

// =====================================
// MENGAMBIL KATEGORI DARI BACKEND
// =====================================

async function loadCategories() {
    const token = getToken();

    try {
        const response = await fetch(`${API_URL}/categories`, {
            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("Gagal mengambil kategori:", result.message);
            return;
        }

        availableCategories = (Array.isArray(result.data) ? result.data : [])
            .filter(category => {
                return String(category.name || "").trim().toLowerCase() !== "uang jajan";
            });

        console.log("Kategori berhasil dimuat:", availableCategories);

        updateCategoryOptions();
        updateBudgetCategoryOptions();

    } catch (error) {
        console.error("Category error:", error);
    }
}

// =====================================
// IKON KATEGORI
// =====================================

function getCategoryIcon(categoryName) {
    const icons = {
        "gaji": "💰",
        "bonus": "🎁",
        "hadiah": "🎉",
        "investasi": "📈",
        "usaha": "💼",
        "konsumsi": "🍔",
        "transportasi": "🚗",
        "tagihan": "💡",
        "belanja": "🛍️",
        "hiburan": "🎬",
        "kesehatan": "🏥",
        "pendidikan": "📚",
        "tempat tinggal": "🏠",
        "lainnya": "📁"
    };

    return icons[String(categoryName).trim().toLowerCase()] || "📂";
}

// =====================================
// GRID IKON KATEGORI TRANSAKSI
// =====================================

function setupCategoryGrid() {
    if (!transactionCategory) return;
    if (document.getElementById("transactionCategoryGrid")) return;

    const style = document.createElement("style");
    style.id = "transaction-category-grid-style";

    style.textContent = `
        .transaction-category-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 13px;
            margin-top: 12px;
            width: 100%;
        }

        .transaction-category-card {
            min-width: 0;
            min-height: 105px;
            padding: 13px 7px;
            border: 1px solid var(--border);
            border-radius: 14px;
            background: var(--surface);
            color: var(--text);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 9px;
            cursor: pointer;
            transition: .2s ease;
            font-family: inherit;
        }

        .transaction-category-card:hover {
            border-color: var(--accent);
            transform: translateY(-3px);
            background: var(--primary-light);
        }

        .transaction-category-icon {
            width: 45px;
            height: 45px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            background: var(--background);
            font-size: 23px;
        }

        .transaction-category-name {
            font-size: 12px;
            font-weight: 600;
            line-height: 1.3;
            text-align: center;
            overflow-wrap: anywhere;
        }

        .transaction-category-card.selected {
            border: 2px solid var(--accent);
            background: rgba(34, 211, 238, .12);
            box-shadow: 0 0 0 2px rgba(34, 211, 238, .08);
        }

        .transaction-category-card.selected .transaction-category-icon {
            background: var(--accent);
            color: #081525;
        }

        body.light-mode .transaction-category-card {
            background: #ffffff;
            border-color: #e2e8f0;
            color: #202b3c;
        }

        body.light-mode .transaction-category-card:hover {
            background: #f0fdfa;
            border-color: var(--accent);
        }

        body.light-mode .transaction-category-card.selected {
            background: rgba(34, 211, 238, .12);
            border-color: #0891b2;
        }

        body.light-mode .transaction-category-card.selected
        .transaction-category-icon {
            background: #0891b2;
            color: #ffffff;
        }

        .transaction-category-empty {
            grid-column: 1 / -1;
            padding: 20px;
            text-align: center;
            color: var(--muted);
            font-size: 13px;
            border: 1px dashed var(--border);
            border-radius: 12px;
        }

        @media (max-width: 600px) {
            .transaction-category-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 9px;
            }

            .transaction-category-card {
                min-height: 95px;
            }

            .transaction-category-icon {
                width: 40px;
                height: 40px;
                font-size: 21px;
            }

            .transaction-category-name {
                font-size: 11px;
            }
        }

        @media (max-width: 360px) {
            .transaction-category-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }
    `;

    document.head.appendChild(style);

    const grid = document.createElement("div");
    grid.id = "transactionCategoryGrid";
    grid.className = "transaction-category-grid";
    grid.setAttribute("aria-label", "Pilihan kategori transaksi");

    transactionCategory.insertAdjacentElement("afterend", grid);

    transactionCategory.style.display = "none";
    transactionCategory.required = false;

    renderTransactionCategoryGrid();
}

// =====================================
// MENAMPILKAN KATEGORI DALAM GRID
// =====================================

function renderTransactionCategoryGrid() {
    const grid = document.getElementById("transactionCategoryGrid");

    if (!grid || !transactionCategory) return;

    const options = Array.from(transactionCategory.options)
        .filter(option => option.value !== "");

    if (transactionCategory.disabled || options.length === 0) {
        grid.innerHTML = `
            <div class="transaction-category-empty">
                Pilih jenis transaksi terlebih dahulu.
            </div>
        `;
        return;
    }

    grid.innerHTML = options.map(option => {
        const isCustom = option.value === "__custom__";

        const categoryName = isCustom
            ? "Lainnya"
            : option.textContent.replace(/^[^\p{L}\p{N}]+\s*/u, "").trim();

        const icon = isCustom ? "📁" : getCategoryIcon(categoryName);
        const selected = transactionCategory.value === option.value;

        return `
            <button
                type="button"
                class="transaction-category-card ${selected ? "selected" : ""}"
                data-category-value="${escapeHTML(option.value)}"
                aria-pressed="${selected}"
            >
                <span class="transaction-category-icon">${icon}</span>
                <span class="transaction-category-name">
                    ${escapeHTML(categoryName)}
                </span>
            </button>
        `;
    }).join("");

    grid.querySelectorAll(".transaction-category-card").forEach(button => {
        button.addEventListener("click", function() {
            transactionCategory.value = this.dataset.categoryValue;

            transactionCategory.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            renderTransactionCategoryGrid();
        });
    });
}

// =====================================
// MEMPERBARUI KATEGORI SESUAI JENIS
// =====================================

function updateCategoryOptions() {
    if (!transactionType || !transactionCategory) return;

    const selectedType = transactionType.value;

    transactionCategory.innerHTML =
        '<option value="">Pilih kategori</option>';

    if (customTransactionCategory) {
        customTransactionCategory.value = "";
        customTransactionCategory.style.display = "none";
        customTransactionCategory.required = false;
    }

    if (!selectedType) {
        transactionCategory.disabled = true;
        renderTransactionCategoryGrid();
        return;
    }

    transactionCategory.disabled = false;

    const filteredCategories = availableCategories.filter(category => {
        return category.type === selectedType &&
            String(category.name || "").trim().toLowerCase() !== "lainnya";
    });

    filteredCategories.forEach(category => {
        const option = document.createElement("option");

        option.value = String(category.id);
        option.textContent = `${getCategoryIcon(category.name)} ${category.name}`;

        transactionCategory.appendChild(option);
    });

    const otherOption = document.createElement("option");
    otherOption.value = "__custom__";
    otherOption.textContent = "📁 Lainnya";

    transactionCategory.appendChild(otherOption);

    renderTransactionCategoryGrid();
}

if (transactionType) {
    transactionType.addEventListener("change", updateCategoryOptions);
}

// =====================================
// EVENT PILIH KATEGORI
// =====================================

if (transactionCategory) {
    transactionCategory.addEventListener("change", function() {
        const isCustom = transactionCategory.value === "__custom__";

        if (customTransactionCategory) {
            customTransactionCategory.style.display = isCustom ? "block" : "none";
            customTransactionCategory.required = isCustom;

            if (isCustom) {
                customTransactionCategory.focus();
            } else {
                customTransactionCategory.value = "";
            }
        }

        renderTransactionCategoryGrid();
    });
}

setupCategoryGrid();

// =====================================
// DROPDOWN KATEGORI ANGGARAN
// =====================================

function updateBudgetCategoryOptions() {
    if (!budgetCategory) return;

    budgetCategory.innerHTML =
        '<option value="">Pilih kategori pengeluaran</option>';

    const expenseCategories = availableCategories.filter(category => {
        return category.type === "expense";
    });

    expenseCategories.forEach(category => {
        const option = document.createElement("option");

        option.value = String(category.id);
        option.textContent = category.name;

        budgetCategory.appendChild(option);
    });
}

// =====================================
// PERIODE ANGGARAN
// =====================================

function initializeBudgetPeriod() {
    if (!budgetMonth || !budgetYear) return;

    const now = new Date();

    budgetMonth.value = String(now.getMonth() + 1);
    budgetYear.value = now.getFullYear();
}

if (budgetMonth) {
    budgetMonth.addEventListener("change", loadBudgets);
}

if (budgetYear) {
    budgetYear.addEventListener("change", function() {
        const year = Number(budgetYear.value);

        if (year < 2000 || year > 2100 || !Number.isInteger(year)) {
            return;
        }

        loadBudgets();
    });
}

// =====================================
// MENGAMBIL DATA ANGGARAN
// =====================================

async function loadBudgets() {
    if (!budgetList || !budgetMonth || !budgetYear) return;

    const token = getToken();
    if (!token) return;

    const month = Number(budgetMonth.value);
    const year = Number(budgetYear.value);

    if (!month || !year || year < 2000 || year > 2100) {
        budgetList.innerHTML = `
            <p class="empty-state">Periode anggaran tidak valid.</p>
        `;
        return;
    }

    budgetList.innerHTML = `
        <p class="empty-state">Memuat data anggaran...</p>
    `;

    try {
        const response = await fetch(`${API_URL}/budgets`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            budgetList.innerHTML = `
                <p class="empty-state">
                    ${escapeHTML(result.message || "Gagal mengambil data anggaran.")}
                </p>
            `;
            return;
        }

        const allBudgets = Array.isArray(result.data) ? result.data : [];

        availableBudgets = allBudgets.filter(budget => {
            return Number(budget.month) === month &&
                Number(budget.year) === year;
        });

        displayBudgets(availableBudgets);

    } catch (error) {
        console.error("Budget error:", error);

        budgetList.innerHTML = `
            <p class="empty-state">Tidak dapat terhubung ke server.</p>
        `;
    }
}

// =====================================
// MENAMPILKAN DAFTAR ANGGARAN
// =====================================

function displayBudgets(budgets) {
    if (!budgetList) return;

    if (!budgets || budgets.length === 0) {
        budgetList.innerHTML = `
            <p class="empty-state">
                Belum ada anggaran untuk periode ini.
            </p>
        `;
        return;
    }

    budgetList.innerHTML = budgets.map(budget => {
        const amount = Number(budget.amount) || 0;
        const spent = Number(budget.spent) || 0;
        const remaining = amount - spent;

        const percentage = amount > 0 ? (spent / amount) * 100 : 0;
        const progress = Math.min(Math.max(percentage, 0), 100);

        let statusClass = "status-safe";
        let statusText = "Aman";
        let notificationText = "Penggunaan anggaran masih terkendali.";
        let progressClass = "progress-safe";
        let remainingClass = "remaining-safe";
        let statusIcon = "✓";

        if (percentage >= 100) {
            statusClass = "status-over";
            progressClass = "progress-over";
            remainingClass = "remaining-over";
            statusIcon = "!";

            if (percentage > 100) {
                statusText = "Melebihi anggaran";
                notificationText = "Pengeluaran lu sudah melewati batas anggaran!";
            } else {
                statusText = "Anggaran habis";
                notificationText = "Batas anggaran sudah tercapai.";
            }
        } else if (percentage >= 80) {
            statusClass = "status-warning";
            statusText = "Hampir habis";
            notificationText = "Hati-hati! Sisa anggaran lu tinggal sedikit.";
            progressClass = "progress-warning";
            remainingClass = "remaining-warning";
            statusIcon = "!";
        }

        return `
            <div class="budget-item ${statusClass}">
                <div class="budget-item-header">
                    <div class="budget-title-group">
                        <h3>${escapeHTML(budget.category_name)}</h3>

                        <span class="budget-status ${statusClass}">
                            <span class="budget-status-icon">${statusIcon}</span>
                            ${statusText}
                        </span>
                    </div>

                    <div class="budget-actions">
                        <button
                            type="button"
                            class="edit-budget-btn"
                            data-id="${escapeHTML(budget.id)}"
                        >Edit</button>

                        <button
                            type="button"
                            class="delete-budget-btn"
                            data-id="${escapeHTML(budget.id)}"
                        >Hapus</button>
                    </div>
                </div>

                <div class="budget-notification ${statusClass}">
                    <span class="budget-notification-icon">${statusIcon}</span>
                    <span>${notificationText}</span>
                </div>

                <div class="budget-numbers">
                    <div>
                        <span>Terpakai</span>
                        <strong>${formatRupiah(spent)}</strong>
                    </div>

                    <div>
                        <span>Batas anggaran</span>
                        <strong>${formatRupiah(amount)}</strong>
                    </div>

                    <div>
                        <span>Sisa anggaran</span>
                        <strong class="${remainingClass}">
                            ${formatRupiah(remaining)}
                        </strong>
                    </div>
                </div>

                <div class="budget-progress">
                    <div
                        class="budget-progress-fill ${progressClass}"
                        style="width: ${progress}%"
                    ></div>
                </div>

                <div class="budget-percentage">
                    <span>${percentage.toFixed(1)}% terpakai</span>
                    <span>
                        ${percentage >= 100
                            ? "Batas tercapai"
                            : `${(100 - percentage).toFixed(1)}% tersisa`}
                    </span>
                </div>
            </div>
        `;
    }).join("");
}

// =====================================
// MENAMBAHKAN ANGGARAN
// =====================================

if (budgetForm) {
    budgetForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const category_id = budgetCategory.value;
        const amount = getRawNumber(budgetAmount.value);
        const month = Number(budgetMonth.value);
        const year = Number(budgetYear.value);

        if (!category_id) {
            alert("Pilih kategori pengeluaran terlebih dahulu.");
            return;
        }

        if (!amount || amount <= 0) {
            alert("Masukkan batas anggaran yang valid.");
            return;
        }

        if (!month || !year || year < 2000 || year > 2100) {
            alert("Periode anggaran tidak valid.");
            return;
        }

        const token = getToken();

        try {
            const response = await fetch(`${API_URL}/budgets`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    category_id,
                    amount,
                    month,
                    year
                })
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Gagal menyimpan anggaran.");
                return;
            }

            alert("Anggaran berhasil disimpan!");

            budgetForm.reset();
            await loadBudgets();

        } catch (error) {
            console.error("Create budget error:", error);
            alert("Tidak dapat terhubung ke server.");
        }
    });
}

// =====================================
// EDIT DAN HAPUS ANGGARAN
// =====================================

if (budgetList) {
    budgetList.addEventListener("click", async function(event) {
        const editButton = event.target.closest(".edit-budget-btn");
        const deleteButton = event.target.closest(".delete-budget-btn");
        const token = getToken();

        if (editButton) {
            const budgetId = editButton.dataset.id;

            const selectedBudget = availableBudgets.find(budget => {
                return String(budget.id) === String(budgetId);
            });

            if (!selectedBudget) {
                alert("Data anggaran tidak ditemukan.");
                return;
            }

            const newAmount = prompt(
                `Masukkan batas anggaran baru untuk ${selectedBudget.category_name}:`,
                selectedBudget.amount
            );

            if (newAmount === null) return;

            const amount = getRawNumber(newAmount);

            if (!amount || amount <= 0) {
                alert("Masukkan nominal anggaran yang valid.");
                return;
            }

            editButton.disabled = true;

            try {
                const response = await fetch(
                    `${API_URL}/budgets/${encodeURIComponent(budgetId)}`,
                    {
                        method: "PUT",

                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },

                        body: JSON.stringify({ amount })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    alert(result.message || "Gagal memperbarui anggaran.");
                    editButton.disabled = false;
                    return;
                }

                alert("Anggaran berhasil diperbarui!");
                await loadBudgets();

            } catch (error) {
                console.error("Edit budget error:", error);
                alert("Tidak dapat terhubung ke server.");
                editButton.disabled = false;
            }

            return;
        }

        if (deleteButton) {
            const budgetId = deleteButton.dataset.id;

            const confirmation = confirm(
                "Apakah lu yakin ingin menghapus anggaran ini?\n\nData anggaran yang dihapus tidak dapat dikembalikan."
            );

            if (!confirmation) return;

            deleteButton.disabled = true;
            deleteButton.textContent = "Menghapus...";

            try {
                const response = await fetch(
                    `${API_URL}/budgets/${encodeURIComponent(budgetId)}`,
                    {
                        method: "DELETE",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    alert(result.message || "Gagal menghapus anggaran.");
                    deleteButton.disabled = false;
                    deleteButton.textContent = "Hapus";
                    return;
                }

                alert("Anggaran berhasil dihapus!");
                await loadBudgets();

            } catch (error) {
                console.error("Delete budget error:", error);
                alert("Tidak dapat terhubung ke server.");
                deleteButton.disabled = false;
                deleteButton.textContent = "Hapus";
            }
        }
    });
}

// =====================================
// MENGURUTKAN TRANSAKSI
// =====================================

function sortTransactions(transactions) {
    return [...transactions].sort((a, b) => {
        const dateA = String(a.transaction_date || "").slice(0, 10);
        const dateB = String(b.transaction_date || "").slice(0, 10);

        if (dateA !== dateB) {
            return dateB.localeCompare(dateA);
        }

        const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
        const timeB = new Date(b.created_at || b.createdAt || 0).getTime();

        if (timeA !== timeB) {
            return timeB - timeA;
        }

        return Number(b.id) - Number(a.id);
    });
}

// =====================================
// TEMPLATE ITEM TRANSAKSI
// =====================================

function createTransactionHTML(transaction) {
    const isIncome = transaction.type === "income";

    const categoryName =
        transaction.category_name ||
        transaction.category ||
        transaction.category_label ||
        transaction.categoryName ||
        "Tanpa kategori";

    return `
        <div class="transaction-item">
            <div class="transaction-info">
                <h4>${escapeHTML(categoryName)}</h4>
            </div>

            <div class="transaction-actions">
                <div class="transaction-amount ${isIncome ? "income" : "expense"}">
                    ${isIncome ? "+" : "-"}${formatRupiah(Number(transaction.amount))}
                </div>

                <button
                    type="button"
                    class="delete-transaction-btn"
                    data-id="${escapeHTML(transaction.id)}"
                    title="Hapus transaksi"
                >
                    Hapus
                </button>
            </div>
        </div>
    `;
}

// =====================================
// MENAMPILKAN RIWAYAT TRANSAKSI
// =====================================

function displayRecentTransactions(transactions) {
    const container = document.getElementById("recentTransactions");

    const toggleLink = document.querySelector(
        ".section-header a[data-page='transactions']"
    ) || document.getElementById("toggleTransactionHistory");

    if (!container) return;

    dashboardTransactions = sortTransactions(
        Array.isArray(transactions) ? transactions : []
    );

    if (toggleLink) {
        toggleLink.textContent = showAllTransactions
            ? "Tampilkan Lebih Sedikit"
            : "Lihat Semua";

        toggleLink.style.display =
            dashboardTransactions.length > 4 ? "inline" : "none";
    }

    if (transactionListAnimation) {
        transactionListAnimation.cancel();
        transactionListAnimation = null;
    }

    const startHeight = container.getBoundingClientRect().height;

    const displayedTransactions = showAllTransactions
        ? dashboardTransactions
        : dashboardTransactions.slice(0, 4);

    if (dashboardTransactions.length === 0) {
        container.innerHTML = `
            <p class="empty-state">Belum ada transaksi.</p>
        `;
    } else {
        const groupedTransactions = {};

        displayedTransactions.forEach(transaction => {
            const dateKey = String(
                transaction.transaction_date || ""
            ).slice(0, 10) || "tanggal-tidak-diketahui";

            if (!groupedTransactions[dateKey]) {
                groupedTransactions[dateKey] = [];
            }

            groupedTransactions[dateKey].push(transaction);
        });

        const sortedDates = Object.keys(groupedTransactions).sort((a, b) => {
            return b.localeCompare(a);
        });

        container.innerHTML = sortedDates.map(dateKey => {
            let formattedDate = "Tanggal tidak diketahui";

            if (dateKey !== "tanggal-tidak-diketahui") {
                const dateParts = dateKey.split("-");

                const dateObject = new Date(
                    Number(dateParts[0]),
                    Number(dateParts[1]) - 1,
                    Number(dateParts[2])
                );

                formattedDate = dateObject.toLocaleDateString("id-ID", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                });
            }

            const transactionItems = groupedTransactions[dateKey]
                .map(createTransactionHTML)
                .join("");

            return `
                <div class="transaction-date-group">
                    <h4 class="transaction-date-heading">
                        ${escapeHTML(formattedDate)}
                    </h4>

                    <div class="transaction-date-items">
                        ${transactionItems}
                    </div>
                </div>
            `;
        }).join("");
    }

    const endHeight = container.scrollHeight;

    if (typeof container.animate === "function") {
        container.style.height = `${startHeight}px`;
        container.style.overflow = "hidden";

        transactionListAnimation = container.animate(
            [
                { height: `${startHeight}px` },
                { height: `${endHeight}px` }
            ],
            {
                duration: 450,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)"
            }
        );

        transactionListAnimation.onfinish = function() {
            container.style.height = "auto";
            container.style.overflow = "visible";
            transactionListAnimation = null;
        };

        container.querySelectorAll(".transaction-item").forEach((item, index) => {
            item.animate(
                [
                    {
                        opacity: 0,
                        transform: "translateY(12px)"
                    },
                    {
                        opacity: 1,
                        transform: "translateY(0)"
                    }
                ],
                {
                    duration: 350,
                    delay: Math.min(index * 45, 250),
                    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                    fill: "both"
                }
            );
        });
    }
}

// =====================================
// HAPUS TRANSAKSI
// =====================================

async function handleTransactionDelete(event) {
    const deleteButton = event.target.closest(".delete-transaction-btn");

    if (!deleteButton) return;

    const transactionId = deleteButton.dataset.id;

    if (!transactionId) {
        alert("ID transaksi tidak ditemukan.");
        return;
    }

    const confirmation = confirm(
        "Apakah lu yakin ingin menghapus transaksi ini?\n\nTransaksi yang dihapus tidak dapat dikembalikan."
    );

    if (!confirmation) return;

    const token = getToken();

    if (!token) {
        alert("Sesi login tidak ditemukan. Silakan login kembali.");
        return;
    }

    deleteButton.disabled = true;
    deleteButton.textContent = "Menghapus...";

    try {
        const response = await fetch(
            `${API_URL}/transactions/${encodeURIComponent(transactionId)}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Gagal menghapus transaksi.");
        }

        await loadDashboard();
        await loadBudgets();

    } catch (error) {
        console.error("Delete transaction error:", error);
        alert(error.message || "Tidak dapat terhubung ke server.");

        deleteButton.disabled = false;
        deleteButton.textContent = "Hapus";
    }
}

const recentTransactionsContainer = document.getElementById("recentTransactions");

if (recentTransactionsContainer) {
    recentTransactionsContainer.addEventListener("click", handleTransactionDelete);
}

// =====================================
// MENGAMBIL DATA DASHBOARD
// =====================================

async function loadDashboard() {
    const token = getToken();

    if (!token) return;

    try {
        const response = await fetch(`${API_URL}/transactions`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("Dashboard error:", result.message);
            return;
        }

        const transactions = Array.isArray(result.data)
            ? result.data
            : [];

        console.log("Data transaksi dashboard:", transactions);

        updateBalanceChart(transactions);

        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(transaction => {
            const amount = Number(transaction.amount) || 0;

            if (transaction.type === "income") {
                totalIncome += amount;
            } else if (transaction.type === "expense") {
                totalExpense += amount;
            }
        });

        const totalBalance = totalIncome - totalExpense;

        const balanceElement = document.getElementById("totalBalance");
        const incomeElement = document.getElementById("totalIncome");
        const expenseElement = document.getElementById("totalExpense");

        if (balanceElement) {
            balanceElement.textContent = formatRupiah(totalBalance);
        }

        if (incomeElement) {
            incomeElement.textContent = formatRupiah(totalIncome);
        }

        if (expenseElement) {
            expenseElement.textContent = formatRupiah(totalExpense);
        }

        displayRecentTransactions(transactions);

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// =====================================
// MENAMBAHKAN TRANSAKSI
// =====================================

if (transactionForm) {
    transactionForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const type = transactionType?.value;
        const amount = getRawNumber(transactionAmountInput?.value);

        const description =
            document.getElementById("transactionDescription")?.value || "";

        const transaction_date = transactionDateInput?.value;

        const selectedCategory = transactionCategory?.value;
        const isCustomCategory = selectedCategory === "__custom__";

        const typedCategory = isCustomCategory
            ? customTransactionCategory?.value.trim()
            : "";

        if (!type || !selectedCategory) {
            alert("Pilih jenis transaksi dan kategori terlebih dahulu.");
            return;
        }

        if (!amount || amount <= 0) {
            alert("Masukkan nominal transaksi yang valid.");
            return;
        }

        if (isCustomCategory && !typedCategory) {
            alert("Tulis nama kategori lainnya terlebih dahulu.");
            customTransactionCategory?.focus();
            return;
        }

        if (!transaction_date) {
            alert("Pilih tanggal transaksi terlebih dahulu.");
            return;
        }

        const category_id = isCustomCategory ? null : selectedCategory;
        const category_name = isCustomCategory ? typedCategory : null;
        const token = getToken();

        try {
            const response = await fetch(`${API_URL}/transactions`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    type,
                    amount,
                    description,
                    category_id,
                    category_name,
                    transaction_date
                })
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Gagal menyimpan transaksi.");
                return;
            }

            alert("Transaksi berhasil disimpan!");

            transactionForm.reset();

            if (transactionDateInput) {
                transactionDateInput.value = "";
            }

            updateCategoryOptions();

            await loadDashboard();
            await loadBudgets();

        } catch (error) {
            console.error("Transaction error:", error);
            alert("Tidak dapat terhubung ke server.");
        }
    });
}

// =====================================
// TOMBOL TUTUP RIWAYAT TRANSAKSI
// =====================================

const closeTransactionsButton = document.getElementById("closeTransactionsButton");

if (closeTransactionsButton) {
    closeTransactionsButton.addEventListener("click", () => {
        showAllTransactions = false;
        showPage("dashboard");
    });
}

// =====================================
// INISIALISASI ANGGARAN
// =====================================

initializeBudgetPeriod();

// =====================================
// REKOMENDASI KEUANGAN
// =====================================

async function loadRecommendations() {
    const token = getToken();

    const expenseElement = document.getElementById("recommendationExpense");
    const topCategoryElement = document.getElementById("recommendationTopCategory");
    const budgetElement = document.getElementById("recommendationBudget");

    const analysisElement = document.getElementById("expenseAnalysis");
    const savingElement = document.getElementById("savingRecommendations");
    const evaluationElement = document.getElementById("budgetEvaluation");

    if (!token) return;

    if (!analysisElement || !savingElement || !evaluationElement) {
        console.error("Elemen rekomendasi tidak ditemukan di HTML.");
        return;
    }

    if (!document.getElementById("advanced-recommendation-style")) {
        const style = document.createElement("style");

        style.id = "advanced-recommendation-style";

        style.textContent = `
            .advanced-recommendation {
                display: grid;
                gap: 18px;
                margin-bottom: 20px;
                width: 100%;
            }

            .recommendation-panel {
                background: var(--surface);
                border: 1px solid var(--border);
                border-radius: 14px;
                padding: 20px;
                min-width: 0;
            }

            .recommendation-panel h3 {
                margin: 0 0 16px;
                font-size: 15px;
                font-weight: 700;
            }

            .recommendation-metrics {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 12px;
            }

            .recommendation-metric {
                padding: 16px;
                border: 1px solid var(--border);
                border-radius: 12px;
                background: var(--background);
                min-width: 0;
            }

            .recommendation-metric span {
                display: block;
                color: var(--muted);
                font-size: 12px;
                margin-bottom: 9px;
            }

            .recommendation-metric strong {
                display: block;
                font-size: clamp(15px, 2vw, 21px);
                overflow-wrap: anywhere;
            }

            .allocation-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 12px;
            }

            .allocation-card {
                padding: 16px;
                border: 1px solid var(--border);
                border-radius: 12px;
                background: var(--background);
                min-width: 0;
            }

            .allocation-card span {
                font-size: 12px;
                color: var(--muted);
            }

            .allocation-card strong {
                display: block;
                margin: 9px 0;
                font-size: 18px;
                overflow-wrap: anywhere;
            }

            .allocation-card small {
                color: var(--muted);
            }

            .allocation-progress {
                width: 100%;
                height: 8px;
                margin-top: 12px;
                background: rgba(128,128,128,.2);
                border-radius: 20px;
                overflow: hidden;
            }

            .allocation-progress div {
                height: 100%;
                border-radius: 20px;
            }

            .regional-cost-list {
                display: grid;
                gap: 10px;
            }

            .regional-cost-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                padding: 12px 14px;
                border: 1px solid var(--border);
                border-radius: 10px;
                background: var(--background);
            }

            .regional-cost-item span {
                font-size: 13px;
            }

            .regional-cost-item strong {
                font-size: 13px;
                text-align: right;
            }

            .recommendation-card {
                display: flex;
                align-items: flex-start;
                gap: 13px;
                padding: 16px;
                margin-bottom: 12px;
                border: 1px solid var(--border);
                border-radius: 12px;
                background: var(--background);
            }

            .recommendation-card:last-child {
                margin-bottom: 0;
            }

            .recommendation-card-icon {
                font-size: 23px;
                flex-shrink: 0;
            }

            .recommendation-card h3 {
                margin: 0 0 7px;
                font-size: 14px;
            }

            .recommendation-card p {
                margin: 0;
                font-size: 13px;
                line-height: 1.65;
                color: var(--text);
            }

            .recommendation-note {
                color: var(--muted);
                font-size: 12px;
                line-height: 1.6;
                margin-top: 12px;
            }

            @media (max-width: 850px) {
                .recommendation-metrics {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
            }

            @media (max-width: 600px) {
                .allocation-grid {
                    grid-template-columns: 1fr;
                }

                .recommendation-panel {
                    padding: 15px;
                }

                .regional-cost-item {
                    align-items: flex-start;
                }
            }
        `;

        document.head.appendChild(style);
    }

    let advancedContainer = document.getElementById(
        "advancedRecommendationData"
    );

    if (!advancedContainer) {
        advancedContainer = document.createElement("div");
        advancedContainer.id = "advancedRecommendationData";
        advancedContainer.className = "advanced-recommendation";

        const analysisSection =
            analysisElement.closest("section") ||
            analysisElement.parentElement;

        if (analysisSection && analysisSection.parentElement) {
            analysisSection.parentElement.insertBefore(
                advancedContainer,
                analysisSection
            );
        } else {
            analysisElement.parentElement.insertBefore(
                advancedContainer,
                analysisElement
            );
        }
    }

    try {
        analysisElement.innerHTML = "<p>Memuat analisis...</p>";
        savingElement.innerHTML = "<p>Memuat rekomendasi...</p>";
        evaluationElement.innerHTML = "<p>Memuat evaluasi...</p>";

        advancedContainer.innerHTML = `
            <div class="recommendation-panel">
                <p>Memuat analisis keuangan...</p>
            </div>
        `;

        const response = await fetch(`${API_URL}/recommendations`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Gagal mengambil rekomendasi.");
        }

        const data = result.data;

        if (!data || !data.summary) {
            throw new Error("Format data rekomendasi dari server tidak sesuai.");
        }

        const summary = data.summary;
        const allocation = data.allocation || {};
        const profile = data.profile || {};
        const regional = data.regional_costs || {};

        const monthlyIncome = Number(summary.monthly_income) || 0;
        const actualIncome = Number(summary.actual_income) || 0;
        const totalExpense = Number(summary.total_expense) || 0;
        const remainingIncome = Number(summary.remaining_income) || 0;

        const userName =
            document.getElementById("userName")?.textContent || "Pengguna";

        const recommendationUserName =
            document.getElementById("recommendationUserName");

        if (recommendationUserName) {
            recommendationUserName.textContent = userName;
        }

        if (expenseElement) {
            expenseElement.textContent = formatRupiah(totalExpense);
        }

        if (budgetElement) {
            budgetElement.textContent = formatRupiah(summary.total_budget);
        }

        if (topCategoryElement) {
            topCategoryElement.textContent =
                data.top_category?.category_name || "-";
        }

        const remainingColor = remainingIncome < 0
            ? "#ef4444"
            : "#35b990";

        advancedContainer.innerHTML = `
            <div class="recommendation-panel">
                <h3>Ringkasan Kondisi Keuangan</h3>

                <div class="recommendation-metrics">
                    <div class="recommendation-metric">
                        <span>Pendapatan Bulanan</span>
                        <strong>${formatRupiah(monthlyIncome)}</strong>
                    </div>

                    <div class="recommendation-metric">
                        <span>Pemasukan Tercatat</span>
                        <strong>${formatRupiah(actualIncome)}</strong>
                    </div>

                    <div class="recommendation-metric">
                        <span>Total Pengeluaran</span>
                        <strong>${formatRupiah(totalExpense)}</strong>
                    </div>

                    <div class="recommendation-metric">
                        <span>Sisa Pendapatan</span>
                        <strong style="color: ${remainingColor}">
                            ${formatRupiah(remainingIncome)}
                        </strong>
                    </div>
                </div>

                <p class="recommendation-note">
                    Pendapatan bulanan merupakan nilai yang diatur pada
                    Profil Keuangan. Pemasukan tercatat merupakan transaksi
                    pemasukan yang dimasukkan pada bulan berjalan.
                </p>
            </div>

            <div class="recommendation-panel">
                <h3>Rekomendasi Alokasi Keuangan</h3>

                ${
                    monthlyIncome <= 0
                    ? `
                        <p>
                            Masukkan pendapatan bulanan pada Profil Keuangan
                            untuk melihat rekomendasi alokasi keuangan.
                        </p>
                    `
                    : `
                        <p class="recommendation-note">
                            Metode alokasi:
                            <strong>${escapeHTML(allocation.method || "-")}</strong>
                        </p>

                        <div class="allocation-grid">
                            <div class="allocation-card">
                                <span>🏠 Kebutuhan</span>
                                <strong>${formatRupiah(allocation.needs_amount)}</strong>
                                <small>
                                    ${Number(allocation.needs_percentage) || 0}%
                                    dari pendapatan
                                </small>
                                <div class="allocation-progress">
                                    <div style="
                                        width: ${Number(allocation.needs_percentage) || 0}%;
                                        background: #38bdf8;
                                    "></div>
                                </div>
                            </div>

                            <div class="allocation-card">
                                <span>🛍️ Keinginan</span>
                                <strong>${formatRupiah(allocation.wants_amount)}</strong>
                                <small>
                                    ${Number(allocation.wants_percentage) || 0}%
                                    dari pendapatan
                                </small>
                                <div class="allocation-progress">
                                    <div style="
                                        width: ${Number(allocation.wants_percentage) || 0}%;
                                        background: #a78bfa;
                                    "></div>
                                </div>
                            </div>

                            <div class="allocation-card">
                                <span>💰 Tabungan</span>
                                <strong>${formatRupiah(allocation.savings_amount)}</strong>
                                <small>
                                    ${Number(allocation.savings_percentage) || 0}%
                                    dari pendapatan
                                </small>
                                <div class="allocation-progress">
                                    <div style="
                                        width: ${Number(allocation.savings_percentage) || 0}%;
                                        background: #35b990;
                                    "></div>
                                </div>
                            </div>
                        </div>
                    `
                }
            </div>

            <div class="recommendation-panel">
                <h3>Referensi Biaya Hidup Daerah</h3>

                ${
                    profile.region
                    ? `
                        <p style="margin-bottom: 12px;">
                            Lokasi:
                            <strong>
                                ${escapeHTML(profile.region.city || "-")},
                                ${escapeHTML(profile.region.province || "-")}
                            </strong>
                        </p>
                    `
                    : `
                        <p>
                            Lokasi tempat tinggal belum diatur.
                            Pilih provinsi pada Profil Keuangan.
                        </p>
                    `
                }

                ${
                    regional.available && Array.isArray(regional.details)
                    ? `
                        <div class="regional-cost-list">
                            ${regional.details.map(item => `
                                <div class="regional-cost-item">
                                    <span>${escapeHTML(item.category_name)}</span>
                                    <strong>${formatRupiah(item.monthly_amount)}</strong>
                                </div>
                            `).join("")}
                        </div>

                        <div style="
                            margin-top: 16px;
                            padding: 15px;
                            border-radius: 10px;
                            background: var(--background);
                        ">
                            <span style="font-size: 12px; color: var(--muted);">
                                Total referensi biaya hidup per bulan
                            </span>

                            <strong style="
                                display: block;
                                font-size: 22px;
                                margin-top: 7px;
                            ">
                                ${formatRupiah(regional.total_monthly_cost)}
                            </strong>
                        </div>

                        <p class="recommendation-note">
                            Data referensi tahun ${escapeHTML(regional.reference_year || "-")}.
                            Angka ini merupakan perkiraan pembanding,
                            bukan batas pengeluaran wajib.
                        </p>
                    `
                    : `
                        <p class="recommendation-note">
                            Data biaya hidup daerah belum tersedia.
                            Rekomendasi lainnya tetap dihitung berdasarkan
                            pendapatan dan transaksi.
                        </p>
                    `
                }
            </div>
        `;

        // =====================================
        // ANALISIS PENGELUARAN PER KATEGORI
        // =====================================

        if (!Array.isArray(data.categories) || data.categories.length === 0) {
            analysisElement.innerHTML = `
                <p class="empty-state">
                    Belum ada pengeluaran pada periode ini.
                </p>
            `;
        } else {
            analysisElement.innerHTML = data.categories.map(category => {
                const total = Number(category.total) || 0;

                const percentage = totalExpense > 0
                    ? (total / totalExpense) * 100
                    : 0;

                return `
                    <div class="budget-item" style="margin-bottom: 15px;">
                        <div style="width: 100%;">
                            <div style="
                                display: flex;
                                justify-content: space-between;
                                gap: 12px;
                                flex-wrap: wrap;
                            ">
                                <h3>${escapeHTML(category.category_name)}</h3>
                                <strong>${formatRupiah(total)}</strong>
                            </div>

                            <div style="
                                width: 100%;
                                height: 9px;
                                background: rgba(128,128,128,0.2);
                                border-radius: 20px;
                                overflow: hidden;
                                margin: 12px 0 6px;
                            ">
                                <div style="
                                    width: ${Math.min(percentage, 100)}%;
                                    height: 100%;
                                    background: #38bdf8;
                                    border-radius: 20px;
                                "></div>
                            </div>

                            <small>
                                ${percentage.toFixed(1)}% dari total pengeluaran
                            </small>
                        </div>
                    </div>
                `;
            }).join("");
        }

        // =====================================
        // REKOMENDASI OTOMATIS
        // =====================================

        const recommendationStyles = {
            danger: {
                icon: "🚨",
                color: "#ef4444",
                title: "Perlu Perhatian"
            },

            warning: {
                icon: "⚠️",
                color: "#f59e0b",
                title: "Perhatikan Kondisi Keuangan"
            },

            safe: {
                icon: "✅",
                color: "#35b990",
                title: "Kondisi Terkendali"
            },

            info: {
                icon: "📊",
                color: "#38bdf8",
                title: "Informasi Keuangan"
            }
        };

        if (!Array.isArray(data.recommendations) ||
            data.recommendations.length === 0) {

            savingElement.innerHTML = `
                <p class="empty-state">
                    Belum ada rekomendasi untuk saat ini.
                </p>
            `;

        } else {
            savingElement.innerHTML = data.recommendations.map(item => {
                const recommendation = typeof item === "string"
                    ? {
                        title: "Tips Keuangan",
                        message: item,
                        status: "info"
                    }
                    : item;

                const style = recommendationStyles[
                    recommendation.status
                ] || recommendationStyles.info;

                return `
                    <div class="recommendation-card"
                        style="border-color: ${style.color}66;">

                        <div class="recommendation-card-icon">
                            ${style.icon}
                        </div>

                        <div>
                            <h3 style="color: ${style.color};">
                                ${escapeHTML(recommendation.title || style.title)}
                            </h3>

                            <p>
                                ${escapeHTML(recommendation.message || "")}
                            </p>
                        </div>
                    </div>
                `;
            }).join("");
        }

        // =====================================
        // EVALUASI ANGGARAN
        // =====================================

        if (!Array.isArray(data.budget_evaluation) ||
            data.budget_evaluation.length === 0) {

            evaluationElement.innerHTML = `
                <p class="empty-state">
                    Belum ada anggaran yang dapat dievaluasi.
                </p>
            `;

        } else {
            evaluationElement.innerHTML = data.budget_evaluation.map(item => {
                let statusText = "Aman";
                let statusColor = "#35b990";

                if (item.status === "warning") {
                    statusText = "Hampir Habis";
                    statusColor = "#f59e0b";
                } else if (item.status === "exceeded") {
                    statusText = "Melebihi Anggaran";
                    statusColor = "#ef4444";
                }

                const percentage = Math.max(
                    0,
                    Number(item.percentage) || 0
                );

                return `
                    <div class="budget-item">
                        <div style="width: 100%;">
                            <div style="
                                display: flex;
                                justify-content: space-between;
                                gap: 12px;
                                flex-wrap: wrap;
                            ">
                                <h3>${escapeHTML(item.category_name)}</h3>

                                <strong style="color: ${statusColor};">
                                    ${statusText}
                                </strong>
                            </div>

                            <p>
                                Terpakai: ${formatRupiah(item.spent)}
                                dari ${formatRupiah(item.budget)}
                            </p>

                            <div style="
                                width: 100%;
                                height: 10px;
                                background: rgba(128,128,128,0.2);
                                border-radius: 20px;
                                overflow: hidden;
                                margin: 10px 0;
                            ">
                                <div style="
                                    width: ${Math.min(percentage, 100)}%;
                                    height: 100%;
                                    background: ${statusColor};
                                    border-radius: 20px;
                                "></div>
                            </div>

                            <small>
                                ${percentage.toFixed(1)}% anggaran terpakai
                            </small>
                        </div>
                    </div>
                `;
            }).join("");
        }

        console.log("Rekomendasi berhasil dimuat:", data);

    } catch (error) {
        console.error("Gagal memuat rekomendasi:", error);

        advancedContainer.innerHTML = `
            <div class="recommendation-panel">
                <p style="color: #ef4444;">
                    Gagal memuat analisis keuangan:
                    ${escapeHTML(error.message)}
                </p>
            </div>
        `;

        analysisElement.innerHTML = `
            <p class="empty-state">Gagal memuat analisis pengeluaran.</p>
        `;

        savingElement.innerHTML = `
            <p class="empty-state">Gagal memuat rekomendasi.</p>
        `;

        evaluationElement.innerHTML = `
            <p class="empty-state">Gagal memuat evaluasi anggaran.</p>
        `;
    }
}

// =====================================
// SIDEBAR HIDE & SHOW
// =====================================

const dashboardPageElement = document.getElementById("dashboardPage");
const sidebarToggleButton = document.getElementById("sidebarToggle");
const sidebarShowButton = document.getElementById("sidebarShow");

function setSidebarState(isHidden) {
    if (!dashboardPageElement) return;

    dashboardPageElement.classList.toggle("sidebar-hidden", isHidden);

    if (sidebarToggleButton) {
        sidebarToggleButton.setAttribute(
            "aria-label",
            isHidden ? "Tampilkan sidebar" : "Sembunyikan sidebar"
        );

        sidebarToggleButton.setAttribute(
            "title",
            isHidden ? "Tampilkan sidebar" : "Sembunyikan sidebar"
        );
    }

    if (sidebarShowButton) {
        sidebarShowButton.setAttribute("aria-label", "Tampilkan sidebar");
        sidebarShowButton.setAttribute("title", "Tampilkan sidebar");
    }

    localStorage.setItem(
        "budgetin_sidebar_hidden",
        isHidden ? "true" : "false"
    );
}

if (sidebarToggleButton) {
    sidebarToggleButton.addEventListener("click", () => {
        setSidebarState(true);
    });
}

if (sidebarShowButton) {
    sidebarShowButton.addEventListener("click", () => {
        setSidebarState(false);
    });
}

function restoreSidebarState() {
    const isHidden =
        localStorage.getItem("budgetin_sidebar_hidden") === "true";

    setSidebarState(isHidden);
}

function resetSidebarState() {
    setSidebarState(false);
}

restoreSidebarState();

// =====================================
// PROFIL KEUANGAN - PROVINSI SAJA
// =====================================

function showSettingsMessage(message, isError = false) {
    if (!settingsMessage) return;

    settingsMessage.textContent = message;
    settingsMessage.style.color = isError ? "#ef4444" : "#35b990";
}

// =====================================
// MENGAMBIL DATA PROVINSI
// =====================================

async function loadRegions() {
    const token = getToken();

    if (!token) {
        console.warn("Token tidak tersedia untuk memuat wilayah.");
        return false;
    }

    if (!settingsProvince) {
        console.error("Elemen settingsProvince tidak ditemukan.");
        return false;
    }

    settingsProvince.innerHTML =
        '<option value="">Memuat provinsi...</option>';

    try {
        const response = await fetch(`${API_URL}/regions`, {
            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Gagal mengambil data wilayah."
            );
        }

        availableRegions = Array.isArray(result.data)
            ? result.data
            : [];

        if (availableRegions.length === 0) {
            settingsProvince.innerHTML =
                '<option value="">Data provinsi belum tersedia</option>';

            console.warn("Data wilayah kosong:", result);
            return false;
        }

        const provinces = [
            ...new Set(
                availableRegions
                    .map(region => region.province)
                    .filter(Boolean)
            )
        ].sort((a, b) => a.localeCompare(b, "id"));

        settingsProvince.innerHTML =
            '<option value="">Pilih Provinsi</option>';

        provinces.forEach(province => {
            const option = document.createElement("option");

            option.value = province;
            option.textContent = province;

            settingsProvince.appendChild(option);
        });

        console.log("Provinsi berhasil dimuat:", provinces);

        return true;

    } catch (error) {
        console.error("Load regions error:", error);

        settingsProvince.innerHTML =
            '<option value="">Gagal memuat provinsi</option>';

        showSettingsMessage(error.message, true);

        return false;
    }
}

// =====================================
// MENGAMBIL PROFIL KEUANGAN
// =====================================

async function loadFinancialProfile() {
    const token = getToken();

    if (!token) return;

    try {
        await loadRegions();

        const response = await fetch(`${API_URL}/settings`, {
            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Gagal mengambil profil keuangan."
            );
        }

        const profile = result.data || {};

        if (monthlyIncomeInput) {
            monthlyIncomeInput.value =
                profile.monthly_income !== null &&
                profile.monthly_income !== undefined
                    ? Number(profile.monthly_income).toLocaleString("id-ID")
                    : "";
        }

        if (budgetingMethodSelect && profile.budgeting_method) {
            budgetingMethodSelect.value = profile.budgeting_method;
        }

        if (settingsProvince && profile.province) {
            settingsProvince.value = profile.province;
        }

        console.log("Profil keuangan berhasil dimuat:", profile);

    } catch (error) {
        console.error("Load financial profile error:", error);
        showSettingsMessage(error.message, true);
    }
}

// =====================================
// MENYIMPAN PROFIL KEUANGAN
// =====================================

if (settingsForm) {
    settingsForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const token = getToken();

        if (!token) {
            showSettingsMessage("Sesi login tidak ditemukan.", true);
            return;
        }

        const monthlyIncome = getRawNumber(monthlyIncomeInput?.value);
        const budgetingMethod = budgetingMethodSelect?.value;
        const province = settingsProvince?.value;

        if (!monthlyIncome || monthlyIncome <= 0) {
            showSettingsMessage(
                "Masukkan pendapatan bulanan yang valid.",
                true
            );

            monthlyIncomeInput?.focus();
            return;
        }

        if (!budgetingMethod) {
            showSettingsMessage(
                "Pilih metode pengelolaan keuangan.",
                true
            );
            return;
        }

        if (!province) {
            showSettingsMessage(
                "Pilih provinsi tempat tinggal terlebih dahulu.",
                true
            );

            settingsProvince?.focus();
            return;
        }

        const provinceRegions = availableRegions.filter(region => {
            return region.province === province;
        });

        if (provinceRegions.length === 0) {
            showSettingsMessage(
                "Data wilayah untuk provinsi tersebut tidak ditemukan.",
                true
            );
            return;
        }

        /*
         * HTML hanya menyediakan pilihan provinsi.
         * Backend masih membutuhkan region_id.
         *
         * Karena itu, untuk sementara digunakan satu region_id
         * pertama yang tersedia dari provinsi yang dipilih.
         */

        const selectedRegion = provinceRegions[0];
        const regionId = Number(selectedRegion.id);

        if (!Number.isInteger(regionId) || regionId <= 0) {
            showSettingsMessage(
                "ID wilayah tidak valid. Periksa data wilayah di database.",
                true
            );
            return;
        }

        const saveButton = document.getElementById("saveSettingsButton");

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Menyimpan...";
        }

        showSettingsMessage("Menyimpan profil...");

        try {
            const response = await fetch(`${API_URL}/settings`, {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    monthly_income: monthlyIncome,
                    budgeting_method: budgetingMethod,
                    region_id: regionId
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Gagal menyimpan profil keuangan."
                );
            }

            showSettingsMessage(
                "Profil keuangan berhasil disimpan!"
            );

            await loadFinancialProfile();
            await loadRecommendations();

        } catch (error) {
            console.error("Save financial profile error:", error);
            showSettingsMessage(error.message, true);

        } finally {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = "Simpan Profil Keuangan";
            }
        }
    });
}

// =====================================
// MEMULIHKAN SESI SAAT HALAMAN DIBUKA
// =====================================

restoreSession();

// =====================================
// FILTER DASHBOARD BULAN DAN TAHUN
// =====================================

async function loadDashboardFiltered() {
    const token = getToken();

    if (!token) return;

    try {
        const response = await fetch(`${API_URL}/transactions`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("Dashboard error:", result.message);
            return;
        }

        const month = Number(document.getElementById("dashboardMonth")?.value);
        const year = Number(document.getElementById("dashboardYear")?.value);

        const transactions = (Array.isArray(result.data) ? result.data : [])
            .filter(transaction => {
                const date = new Date(transaction.transaction_date);

                return date.getMonth() + 1 === month &&
                       date.getFullYear() === year;
            });

        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(transaction => {
            const amount = Number(transaction.amount) || 0;

            if (transaction.type === "income") {
                totalIncome += amount;
            } else if (transaction.type === "expense") {
                totalExpense += amount;
            }
        });

        document.getElementById("totalBalance").textContent =
            formatRupiah(totalIncome - totalExpense);

        document.getElementById("totalIncome").textContent =
            formatRupiah(totalIncome);

        document.getElementById("totalExpense").textContent =
            formatRupiah(totalExpense);

        updateBalanceChart(transactions);
        displayRecentTransactions(transactions);

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// Jalankan ulang dashboard saat bulan atau tahun diganti
document.getElementById("dashboardMonth")?.addEventListener(
    "change",
    loadDashboardFiltered
);

document.getElementById("dashboardYear")?.addEventListener(
    "change",
    loadDashboardFiltered
);

// =====================================
// DEFAULT TAHUN DASHBOARD OTOMATIS
// =====================================

document.addEventListener("DOMContentLoaded", function () {
    const yearInput = document.getElementById("dashboardYear");

    if (yearInput && !yearInput.value) {
        yearInput.value = new Date().getFullYear();
    }

    loadDashboardFiltered();
});

// =====================================
// DEFAULT BULAN DAN TAHUN DASHBOARD
// =====================================

document.addEventListener("DOMContentLoaded", function () {
    const monthInput = document.getElementById("dashboardMonth");
    const yearInput = document.getElementById("dashboardYear");

    if (!monthInput || !yearInput) return;

    const today = new Date();

    monthInput.value = String(today.getMonth() + 1);
    yearInput.value = today.getFullYear();

    loadDashboardFiltered();
});

// =====================================
// PENGATURAN ALOKASI FLEKSIBEL
// =====================================

function updateFlexibleAllocationVisibility() {
    if (!flexibleAllocationFields || !budgetingMethodSelect) return;

    const isFlexible = budgetingMethodSelect.value === "flexible";

    flexibleAllocationFields.style.display = isFlexible ? "block" : "none";

    updateFlexibleAllocationTotal();
}

function updateFlexibleAllocationTotal() {
    if (!flexibleAllocationTotal) return;

    const needs = Number(flexibleNeedsPercentage?.value);
    const wants = Number(flexibleWantsPercentage?.value);
    const savings = Number(flexibleSavingsPercentage?.value);

    const total = needs + wants + savings;

    flexibleAllocationTotal.textContent =
        `Total persentase: ${total}%`;

    if (
        [needs, wants, savings].every(value =>
            Number.isFinite(value) && value >= 0 && value <= 100
        ) &&
        Math.abs(total - 100) < 0.001
    ) {
        flexibleAllocationTotal.style.color = "green";
    } else {
        flexibleAllocationTotal.style.color = "red";
    }
}

budgetingMethodSelect?.addEventListener(
    "change",
    updateFlexibleAllocationVisibility
);

[
    flexibleNeedsPercentage,
    flexibleWantsPercentage,
    flexibleSavingsPercentage
].forEach(input => {
    input?.addEventListener("input", updateFlexibleAllocationTotal);
});