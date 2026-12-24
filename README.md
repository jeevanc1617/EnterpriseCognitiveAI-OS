# Enterprise AI-Powered Management System

An enterprise-grade role-governed management platform featuring **React (Vite) + Tailwind CSS** frontend, **Python (Flask REST API)** backend, **Supabase PostgreSQL** database, and **Scikit-Learn & Pandas** AI predictive analytics engine.

## 🚀 Key Features

- **Admin Governance Suite**: User management, 4-step Employee & Department wizards, RBAC permissions matrix, audit log trail.
- **Manager Control Hub**: Department-scoped project management, 4-step project wizard, 5-step task wizard, Gantt timelines, What-If simulation, workload analytics.
- **Employee Workspace**: Role-scoped task dashboard, 1-click progress updates, effort logging, profile skills inventory, leave dates management.
- **AI Analytics Engine**: Scikit-Learn RandomForest project risk analysis, GradientBoosting delay prediction, TF-IDF smart task assignment, Pandas workload capacity metrics.

## 📁 Repository Structure

```
.
├── backend/
│   ├── app.py
│   ├── models.py
│   ├── ai_engine.py
│   ├── middleware.py
│   ├── db.py
│   └── routes/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── context/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
└── tests/
    └── test_backend.py
```

## 🛠️ Getting Started

### Backend Setup (Python / Flask)
```bash
pip install -r requirements.txt
python -m backend.app
```

### Frontend Setup (React / Vite)
```bash
cd frontend
npm install
npm run dev
```

## 📄 License
Enterprise Proprietary Software.
