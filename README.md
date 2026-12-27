# TaskFlow

**Full-stack Task & Project Manager**

A clean, production-oriented portfolio project demonstrating modern full-stack development.

![Python](https://img.shields.io/badge/Python-3.12-blue)
![Django](https://img.shields.io/badge/Django-5.0-green)
![DRF](https://img.shields.io/badge/DRF-3.15-red)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![JWT](https://img.shields.io/badge/Auth-JWT-orange)
![Docker](https://img.shields.io/badge/Docker-Compose-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)

---

## Features

- **User authentication** – Register / Login with JWT (access + refresh tokens)
- **Projects** – Create, update, delete and list your projects
- **Tasks** – Full CRUD with status (`todo` / `in_progress` / `done`), priority, due date
- **Click-to-cycle status** on tasks in the UI
- **Filtering & search** via API
- **API documentation** – Interactive Swagger UI at `/api/docs/`
- **Docker-ready** – One-command setup with PostgreSQL
- **Modern frontend** – Next.js 14 + TypeScript + Tailwind CSS

---

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Backend   | Django 5 + Django REST Framework |
| Auth      | JWT (simplejwt) |
| Frontend  | Next.js 14 (App Router) + TypeScript + Tailwind |
| Database  | PostgreSQL 16 (SQLite for quick local) |
| API Docs  | drf-spectacular (Swagger) |
| Containers| Docker + Docker Compose |

---

## Project Structure

```
TaskFlow/
├── backend/           # Django REST API
│   ├── config/
│   ├── accounts/      # Register, /me
│   ├── projects/      # Project & Task CRUD
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/          # Next.js app
│   └── src/app/       # Pages: login, register, dashboard, projects/[id]
├── docker-compose.yml
└── README.md
```

---

## Quick Start

### 1. Full stack with Docker (recommended)

```bash
git clone https://github.com/ali-abh/TaskFlow.git
cd TaskFlow
docker compose up --build
```

This starts **everything**:

| Service   | URL |
|-----------|-----|
| Frontend  | http://localhost:3000 |
| API       | http://localhost:8000 |
| Swagger   | http://localhost:8000/api/docs/ |

Create a superuser (first time):

```bash
docker compose exec backend python manage.py createsuperuser
```

### 2. Backend (local SQLite)

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register/` | Create account |
| POST | `/api/auth/login/` | Get JWT tokens |
| POST | `/api/auth/refresh/` | Refresh access token |
| GET | `/api/auth/me/` | Current user |
| GET/POST | `/api/projects/` | List / create projects |
| GET/PUT/PATCH/DELETE | `/api/projects/{id}/` | Project detail |
| GET/POST | `/api/tasks/` | List / create tasks |
| GET/PUT/PATCH/DELETE | `/api/tasks/{id}/` | Task detail |

---

## Author

**Ali Aboohamze**  
[github.com/ali-abh](https://github.com/ali-abh)

---

## License

MIT
