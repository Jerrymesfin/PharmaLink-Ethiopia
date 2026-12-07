# 💊 PharmaLink Ethiopia

### Find medicines. Discover pharmacies. Check availability.

**PharmaLink Ethiopia** is a full-stack web application designed to make medicine discovery easier by connecting customers with pharmacies and helping pharmacies manage their medicine inventory.

Finding a medicine shouldn't mean visiting pharmacy after pharmacy without knowing whether it's available. PharmaLink aims to make that process simpler by bringing medicine information, pharmacy listings, and availability information into one platform.

---

## 🌍 The Problem

Finding a specific medicine can be difficult when customers have to visit multiple pharmacies just to check availability and prices.

At the same time, pharmacies need a simple way to manage their medicine listings and communicate availability to potential customers.

## 💡 Our Solution

PharmaLink provides a centralized platform where:

- **Customers** can search for medicines and discover pharmacies listing them.
- **Pharmacy owners** can register their pharmacies and manage medicine inventory.
- **Administrators** can review pharmacy applications and manage platform verification.

The goal is to improve access to medicine availability information and make pharmacy discovery more convenient.

---

## ✨ Key Features

### 🔎 Medicine Discovery
- Search medicines by name.
- Filter search results by city.
- View medicine details, strength, and dosage form.
- Discover pharmacies listing a selected medicine.
- View listed prices and reported stock availability.

### 🏥 Pharmacy Management
- Register a pharmacy.
- Submit verification documents.
- Manage pharmacy information.
- Add medicines to pharmacy inventory.
- Update medicine prices and availability.
- Manage available quantities.

### 🛡️ Pharmacy Verification
- Pharmacy applications begin with pending status.
- Administrators can review submitted applications.
- Approve or reject pharmacy applications.
- Rejected applications can include a reason.

### 👤 Account Management
- Customer registration and login.
- Secure session-based authentication.
- Role-based access for customers, pharmacy owners, and administrators.
- Protected pharmacy and administration features.

### 📊 Inventory Management
- Add medicines from the central medicine catalog.
- Update medicine prices.
- Track stock availability.
- Mark medicines as in stock, low stock, or out of stock.
- Deactivate medicine listings.

---

## 🖥️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Development Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JWT, HTTP-only session cookies |
| API | REST API |
| Version Control | Git and GitHub |

---

## 🏗️ Project Architecture

PharmaLink follows a client-server architecture.

```text
PharmaLink-Ethiopia/
│
├── client/
│   └── src/
│       ├── services/
│       │   └── medicineService.js
│       ├── App.jsx
│       └── styles.css
│
├── server/
│   ├── middleware/
│   ├── migrations/
│   ├── src/
│   │   ├── config/
│   │   └── modules/
│   ├── uploads/
│   └── .env.example
│
├── .kiro/
│   └── specs/
│
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

Follow these steps to run PharmaLink locally.

### 1. Prerequisites

Make sure you have installed:

- Node.js
- npm
- MySQL Server
- Git

### 2. Clone the Repository

```bash
git clone https://github.com/Jerrymesfin/PharmaLink-Ethiopia.git
```

Navigate into the project:

```bash
cd PharmaLink-Ethiopia
```

### 3. Configure the Backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create your local environment file using the example:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure your local MySQL connection and authentication settings.

Do not upload your real `.env` file or secrets to GitHub.

### 4. Configure the Database

Create the MySQL database and configure the database credentials in your server environment file.

Run the database migration and seed scripts using the commands defined in `server/package.json`.

### 5. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend API runs at:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/api/health
```

### 6. Start the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local development URL displayed by Vite, normally:

```text
http://localhost:5173
```

---

## 🔐 Security and Data Integrity

PharmaLink includes several security-oriented features:

- Password-based account authentication.
- HTTP-only session cookies.
- Protected API routes.
- Role-based authorization.
- Pharmacy verification workflows.
- Database migration tracking with checksums.
- Validation of pharmacy verification document uploads.

---

## 🧪 Project Status

<kbd>Minimum Viable Product (MVP)</kbd>

The core MVP workflows have been implemented and manually tested, including:

- Customer registration and login.
- Pharmacy registration and verification.
- Administrator approval of pharmacy applications.
- Medicine catalog search.
- Pharmacy inventory creation and management.
- Public medicine availability discovery.

PharmaLink is an ongoing project, and additional improvements are planned.

---

## 🚀 Future Improvements

Some planned opportunities for future development include:

- Interactive pharmacy location maps.
- Improved search and filtering.
- Amharic language support.
- Pharmacy analytics and reporting.
- Improved inventory notifications.
- Enhanced mobile responsiveness.
- Additional pharmacy management capabilities.

---

## ⚠️ Important Notice

PharmaLink provides pharmacy and medicine availability information. Availability and prices are reported by pharmacies and may change.

Customers should contact the pharmacy to confirm current stock and prices before visiting.

PharmaLink is not a medical diagnosis, prescription, or treatment platform. It does not currently provide medicine delivery or online payments.

---

## 👩‍💻 Developer

**Eyerusalem Mesfin**

Fourth-year Software Engineering Student  
Bahir Dar University

GitHub: [@Jerrymesfin](https://github.com/Jerrymesfin)

---

## ⭐ Support the Project

If you find PharmaLink interesting, consider giving the repository a star ⭐.

Your support and feedback can help improve the project and its future development.

**Built with the goal of making medicine discovery easier in Ethiopia. 🇪🇹**
