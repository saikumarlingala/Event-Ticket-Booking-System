# Event Ticket Booking System

A full-stack Event Ticket Booking System built with **React + TypeScript + Vite + Tailwind CSS** on the frontend, **Python + FastAPI** on the backend, and **MongoDB Atlas** using **PyMongo**.

## Architecture & Folder Structure

```text
Event Booking System/
├── backend/
│   ├── app/
│   │   ├── dependencies/
│   │   │   └── auth.py           # JWT & admin authorization dependencies
│   │   ├── models/
│   │   │   ├── booking.py        # Booking serialization helpers
│   │   │   ├── common.py         # UTC datetime & ObjectId helpers
│   │   │   ├── event.py          # Event serialization helpers
│   │   │   └── user.py           # User serialization helpers
│   │   ├── routes/
│   │   │   ├── auth.py           # /api/auth/*
│   │   │   ├── bookings.py       # /api/bookings/*
│   │   │   ├── events.py         # /api/events/*
│   │   │   └── health.py         # /api/health
│   │   ├── schemas/
│   │   │   ├── auth.py
│   │   │   ├── booking.py
│   │   │   ├── event.py
│   │   │   └── health.py
│   │   ├── services/
│   │   │   ├── auth_service.py
│   │   │   ├── booking_service.py
│   │   │   ├── event_service.py
│   │   │   └── security.py       # bcrypt & PyJWT helpers
│   │   ├── config.py
│   │   ├── database.py           # PyMongo Atlas client & index setup
│   │   ├── main.py               # FastAPI entry point
│   │   └── seed_admin.py         # CLI helper to create/promote an admin
│   ├── tests/
│   │   ├── fake_db.py
│   │   ├── test_booking_rules.py
│   │   └── test_health.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── prompts/
├── .gitignore
└── README.md
```

## Implemented Features & Business Rules

- **Authentication (JWT + bcrypt):** User registration, login, and session restoration (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`).
- **Event Discovery & Search (Protected):** Browse upcoming events (`GET /api/events`) and filter by name, venue, category, date range, and price range (`GET /api/events/search`), plus individual event details (`GET /api/events/{id}`).
- **Atomic Bookings & Cancellations (Protected):**
  - Positive whole-number ticket validation.
  - Rejects bookings for past or already started events.
  - Atomic `find_one_and_update` seat decrement (`seats_available >= tickets`) prevents overselling under concurrent requests.
  - Preserves `unit_price` and `total_price` on the booking record at booking time.
  - Owner-only cancellation (`POST /api/bookings/{id}/cancel`) before event start, preventing duplicate cancellations and atomically restoring seats.
- **Admin Controls:** Create, update, and delete events (`POST /api/events`, `PUT /api/events/{id}`, `DELETE /api/events/{id}`) with unique `event_code` enforcement, and add seats (`POST /api/events/{id}/add-seats`).

## MongoDB Atlas Setup

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** (or scoped to `event_booking_system`).
3. Under **Network Access**, add your current IP address (or `0.0.0.0/0` for development).
4. Click **Connect -> Drivers -> Python (PyMongo)** and copy the `mongodb+srv://...` connection string.
5. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`, `MONGODB_DB_NAME`, and a strong `JWT_SECRET_KEY`.

## Local Setup & Run Commands (Windows PowerShell)

> Note: On this Windows environment, if `npm` fails PowerShell script execution policy (`AuthorizationManager check failed`), use `npm.cmd` (or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`).

### 1. Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
Copy-Item .env.example .env
# Edit .env with your MongoDB Atlas URI and JWT_SECRET_KEY

# Optional: create an admin user in MongoDB Atlas
python -m app.seed_admin

# Start FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Run backend tests:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Frontend (React + Vite + TypeScript + Tailwind CSS)

```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd run dev
```

Build and lint frontend:

```powershell
cd frontend
npm.cmd run build
npm.cmd run lint
```

### Local URLs

- **Frontend App:** `http://localhost:5173`
- **Backend API:** `http://127.0.0.1:8000`
- **Health Check:** `http://127.0.0.1:8000/api/health`
- **Swagger / OpenAPI Docs:** `http://127.0.0.1:8000/docs`

## My AI Usage

- **AI Tools Used:** Antigravity AI coding assistant (Gemini).
- **How AI Was Used:**
  - Designed the modular FastAPI and React + TypeScript folder architecture.
  - Scaffolded the Vite + React + TypeScript + Tailwind CSS project and FastAPI backend structure.
  - Implemented Pydantic schemas, PyMongo atomic reservation/cancellation queries, JWT authentication dependencies, typed React components, and Pytest business-rule tests.
- **Reflection:** AI accelerated boilerplate generation and helped systematically enforce edge-case rules (such as atomic `find_one_and_update` seat reservations, strict integer validation, and TypeScript type safety without `any`). All generated code, builds, and backend tests were reviewed and verified.
