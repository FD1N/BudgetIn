# BudgetIn – Sistem Manajemen Keuangan Pribadi

BudgetIn adalah aplikasi manajemen keuangan pribadi berbasis website yang dirancang untuk membantu pengguna mencatat pemasukan, pengeluaran, mengatur anggaran, serta memantau kondisi keuangan secara lebih terstruktur.

## Fitur Utama

- **Autentikasi Pengguna** – Registrasi dan login pengguna.
- **Dashboard Keuangan** – Menampilkan ringkasan saldo, pemasukan, pengeluaran, dan grafik keuangan.
- **Manajemen Transaksi** – Menambah, melihat, mengubah, dan menghapus transaksi pemasukan maupun pengeluaran.
- **Manajemen Kategori** – Mengelola kategori transaksi keuangan.
- **Manajemen Anggaran** – Mengatur anggaran berdasarkan kategori dan periode.
- **Rekomendasi Anggaran** – Simulasi pembagian anggaran menggunakan metode 50/30/20, 70/20/10, dan fleksibel.
- **Referensi Wilayah** – Menampilkan referensi pengeluaran berdasarkan wilayah.
- **Pengaturan Pengguna** – Mengatur preferensi dan informasi keuangan pengguna.

## Teknologi yang Digunakan

### Frontend
- HTML5
- CSS3
- JavaScript
- Chart.js
- Font Awesome

### Backend
- Node.js
- Express.js
- REST API
- JSON Web Token (JWT)

### Database
- PostgreSQL

## Struktur Project

```text
BudgetIn/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── index.html
├── style.css
├── script.js
└── README.md
```

*Struktur folder dapat disesuaikan dengan susunan file project yang sebenarnya.*

## Cara Menjalankan Project

### 1. Clone Repository

```bash
git clone https://github.com/FD1N/BudgetIn.git
```

### 2. Masuk ke Folder Project

```bash
cd BudgetIn
```

### 3. Menjalankan Backend

Masuk ke folder backend:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Buat file `.env` berdasarkan konfigurasi database yang digunakan:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=password_database
DB_NAME=budgetin_db
```

Sesuaikan nilai konfigurasi dengan database PostgreSQL masing-masing.

Jalankan backend:

```bash
node server.js
```

### 4. Menjalankan Frontend

Buka file `index.html` menggunakan browser atau jalankan melalui Live Server di Visual Studio Code.

Pastikan konfigurasi URL API frontend mengarah ke alamat backend yang sedang digunakan.

## Database

BudgetIn menggunakan PostgreSQL untuk menyimpan data aplikasi dengan beberapa tabel utama:

- `users`
- `categories`
- `transactions`
- `budgets`
- `regions`
- `regional_costs`
- `user_settings`

## Deployment

Frontend BudgetIn telah dipublikasikan melalui GitHub Pages.

Website: https://fd1n.github.io/BudgetIn/

Backend masih memerlukan konfigurasi dan deployment tersendiri agar seluruh fitur aplikasi dapat diakses secara online.

## Tujuan Project

Project ini dikembangkan sebagai penerapan pembelajaran pengembangan aplikasi berbasis website, khususnya dalam penggunaan frontend, backend, REST API, dan database PostgreSQL.

## Repository

GitHub: https://github.com/FD1N/BudgetIn

---

**BudgetIn – Manage Your Money, Manage Your Future.**
