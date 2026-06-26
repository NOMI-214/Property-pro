# PropertyPro - FastAPI Backend

A multi-tenant Property Management SaaS backend built with FastAPI, SQLAlchemy (async), and PostgreSQL.

## Tech Stack

- **FastAPI** - Modern Python web framework
- **SQLAlchemy 2.0** - Async ORM with `asyncpg` driver
- **Alembic** - Database migrations
- **Pydantic v2** - Data validation
- **PostgreSQL** - Database (Neon free tier compatible)
- **JWT** - Authentication via `python-jose`
- **bcrypt** - Password hashing via `passlib`

## User Roles

| Role | Permissions |
|------|-------------|
| `super_admin` | Full platform access |
| `company_admin` | Manage company, employees, properties, tenants |
| `property_manager` | Manage properties, leases, maintenance |
| `accountant` | Manage payments and invoices |
| `tenant` | View own lease, pay rent, submit maintenance |

---

## Setup Instructions

### 1. Create a Virtual Environment

```bash
cd "/Users/applevalley/Desktop/PROJECTS/Property Managment system/backend"

# Create virtual environment
python3 -m venv venv

# Activate it
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

```bash
# Copy the example env file
cp .env.example .env

# Edit .env with your actual values
nano .env   # or open with your editor
```

Key values to set in `.env`:

```env
DATABASE_URL=postgresql+asyncpg://your_user:your_password@your_host/your_db
SECRET_KEY=your-very-long-random-secret-key
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

> For Neon free tier: copy the connection string from your Neon dashboard, replacing `postgresql://` with `postgresql+asyncpg://`.

### 4. Run Alembic Migrations

```bash
# Generate the initial migration from your models
alembic revision --autogenerate -m "initial schema"

# Apply migrations to the database
alembic upgrade head
```

To check the current migration state:

```bash
alembic current
```

To roll back one migration:

```bash
alembic downgrade -1
```

### 5. Start the Server

```bash
# Using the start script
bash start.sh

# Or directly with uvicorn
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API:** http://localhost:8000
- **Interactive Docs (Swagger):** http://localhost:8000/docs
- **Alternative Docs (ReDoc):** http://localhost:8000/redoc
- **Health Check:** http://localhost:8000/health

---

## API Overview

### Authentication (`/api/v1/auth`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register a new company + admin user |
| POST | `/auth/login` | Login and receive JWT tokens |
| POST | `/auth/logout` | Logout |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/reset-password` | Reset password with token |
| GET | `/auth/me` | Get current user profile |
| PUT | `/auth/me` | Update current user profile |

### Properties (`/api/v1/properties`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/properties/` | List properties (paginated, filterable) |
| POST | `/properties/` | Create property |
| GET | `/properties/{id}` | Get property detail |
| PUT | `/properties/{id}` | Update property |
| DELETE | `/properties/{id}` | Soft-delete property (sets to inactive) |
| POST | `/properties/{id}/images` | Upload property image (multipart/form-data) |
| DELETE | `/properties/{id}/images/{image_id}` | Delete property image |

### Tenants (`/api/v1/tenants`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/tenants/` | List tenants (searchable by name/email) |
| POST | `/tenants/` | Create tenant |
| GET | `/tenants/{id}` | Get tenant detail |
| PUT | `/tenants/{id}` | Update tenant |
| DELETE | `/tenants/{id}` | Remove tenant |

### Leases (`/api/v1/leases`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/leases/` | List leases (filterable by status/property/tenant) |
| POST | `/leases/` | Create lease (auto-marks property as occupied) |
| GET | `/leases/{id}` | Get lease detail |
| PUT | `/leases/{id}` | Update lease |
| POST | `/leases/{id}/renew` | Renew lease with new end date |
| POST | `/leases/{id}/terminate` | Terminate lease (marks property as available) |

### Payments (`/api/v1/payments`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/payments/` | List payments (filterable by lease/status/date range) |
| POST | `/payments/` | Record payment (auto-generates receipt number) |
| GET | `/payments/{id}` | Get payment detail |
| PUT | `/payments/{id}` | Update payment |
| GET | `/payments/{id}/receipt` | Get receipt data |

### Maintenance (`/api/v1/maintenance`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/maintenance/` | List requests (filterable by status/priority/property) |
| POST | `/maintenance/` | Create maintenance request |
| GET | `/maintenance/{id}` | Get request detail |
| PUT | `/maintenance/{id}` | Update request |
| POST | `/maintenance/{id}/assign` | Assign request to a user |

### Dashboard (`/api/v1/dashboard`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/stats` | Key stats (properties, tenants, revenue, etc.) |
| GET | `/dashboard/revenue-trend` | Monthly revenue for last 12 months |
| GET | `/dashboard/occupancy-rate` | Monthly occupancy rate history |
| GET | `/dashboard/recent-activity` | Last 10 payments + maintenance updates |

### Notifications (`/api/v1/notifications`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notifications/` | List user's notifications |
| PUT | `/notifications/{id}/read` | Mark notification as read |
| PUT | `/notifications/read-all` | Mark all notifications as read |

---

## Authentication Flow

1. **Register** a company and admin: `POST /api/v1/auth/register`
2. **Login** to get tokens: `POST /api/v1/auth/login`
3. Include the access token in all requests:
   ```
   Authorization: Bearer <access_token>
   ```
4. **Refresh** when the access token expires (15 min default): `POST /api/v1/auth/refresh`

---

## Multi-Tenancy

Every data query is scoped to the authenticated user's `company_id` from the JWT token. Users cannot access data from other companies — this is enforced at the service layer in every query.

---

## Receipt Number Format

Payment receipts are automatically assigned numbers in the format:

```
RCP-{YEAR}-{5-digit-sequence}
```

Example: `RCP-2024-00042`

---

## File Uploads

Property images are uploaded to `uploads/properties/` and served at `/uploads/properties/{filename}`.

- Supported types: JPEG, PNG, WebP, GIF
- Max size: 10MB (configurable via `MAX_FILE_SIZE` in `.env`)

---

## Development Tips

```bash
# Run tests
pytest

# Check code formatting
black app/
isort app/

# Create a new migration after model changes
alembic revision --autogenerate -m "describe your change"

# Apply pending migrations
alembic upgrade head
```
