# Deal Intake & Explorer

A full-stack web application for importing, browsing, and analyzing commercial real estate deal data.

![DealScope](https://img.shields.io/badge/DealScope-Commercial%20Real%20Estate-14b8a6)

## Quick Start with Docker

```bash
# Start all services (PostgreSQL, Backend, Frontend)
docker-compose up --build

# Access the application:
# - Frontend: http://localhost:3000
# - Backend API: http://localhost:8000
# - API Docs: http://localhost:8000/docs
```

## Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+ (or use Docker for just the database)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start PostgreSQL (if using Docker for just the DB)
docker run -d --name deals-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=deals_db \
  -p 5432:5432 \
  postgres:15-alpine

# Set database URL
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/deals_db"

# Run the server (tables auto-created on startup)
uvicorn app.main:app --reload
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file
echo "VITE_API_URL=http://localhost:8000" > .env

# Run development server
npm run dev
```

## Importing Sample Data

1. Navigate to the **Import** page in the UI
2. Copy the contents of `raw_deals.json` from the project root
3. Paste into the JSON input area
4. Click **Import Deals**

---

## Architecture Overview

### Backend (FastAPI + PostgreSQL)

```
backend/
├── app/
│   ├── main.py          # FastAPI app with endpoints
│   ├── models.py        # SQLAlchemy models (Deal, Tenant, Property)
│   ├── schemas.py       # Pydantic request/response schemas
│   ├── services.py      # Business logic (import, query, analytics)
│   ├── normalize.py     # Data normalization functions
│   └── database.py      # Database connection
├── Dockerfile
└── requirements.txt
```

**Key Design Decisions:**

- **Normalized Schema**: Separate `tenants` and `properties` tables to avoid data duplication and enable efficient queries
- **Deduplication**: Unique constraint on (tenant_id, property_id, lease_start_date) prevents duplicate deals
- **Flexible Normalization**: Handles messy inputs like `"10,000"`, `"$34/SF"`, `"45000/mo"`, `"triple net"` etc.

### Frontend (React + TypeScript + Vite)

```
frontend/
├── src/
│   ├── App.tsx              # Main app with routing
│   ├── api/client.ts        # API client with typed interfaces
│   ├── types/index.ts       # TypeScript interfaces
│   └── pages/
│       ├── ImportPage.tsx   # JSON paste/upload import
│       ├── DealsPage.tsx    # Deals table with filters
│       └── MarketSummaryPage.tsx  # Analytics dashboard
├── Dockerfile
└── nginx.conf
```

**Key Features:**

- Dark, professional theme with teal accents
- Responsive design for all screen sizes
- Loading and error states throughout
- Comprehensive filtering, sorting, and pagination

---

## API Endpoints

### POST /deals/import
Import raw deal data with validation and normalization.

```json
// Request
[
  {
    "tenant": "Acme Corp",
    "address": "123 Main St, Austin, TX 78701",
    "size": "10,000",
    "rent": "$34/SF",
    "lease_type": "NNN",
    "start_date": "2024-01-01",
    "term_months": 60,
    "source": "broker-email"
  }
]

// Response
{
  "imported": 15,
  "skipped": 3,
  "errors": [
    {
      "index": 5,
      "error": "Could not parse address: 123 Street",
      "raw_data": {...}
    }
  ]
}
```

### GET /deals
Query deals with filtering, sorting, and pagination.

| Parameter | Type | Description |
|-----------|------|-------------|
| city | string | Filter by city |
| state | string | Filter by state |
| min_sqft | int | Minimum square footage |
| max_sqft | int | Maximum square footage |
| min_rent_psf | float | Minimum rent $/SF |
| max_rent_psf | float | Maximum rent $/SF |
| lease_type | enum | NNN, GROSS, MODIFIED, UNKNOWN |
| search | string | Free-text search |
| page | int | Page number (default: 1) |
| page_size | int | Items per page (default: 20) |
| sort_by | string | rent_psf, size_sqft, created_at, lease_start_date |
| sort_order | string | asc, desc |

### GET /analytics/market-summary
Get market analytics for a given location.

```json
// Response
{
  "deal_count": 42,
  "average_rent_psf": 45.50,
  "median_rent_psf": 42.00,
  "min_rent_psf": 22.00,
  "max_rent_psf": 95.00,
  "average_size_sqft": 8500,
  "lease_type_breakdown": [
    {"lease_type": "NNN", "count": 18, "percentage": 42.9},
    {"lease_type": "GROSS", "count": 15, "percentage": 35.7},
    {"lease_type": "MODIFIED", "count": 6, "percentage": 14.3},
    {"lease_type": "UNKNOWN", "count": 3, "percentage": 7.1}
  ]
}
```

### GET /locations
Get available city/state combinations for dropdown filters.

---

## Key Tradeoffs

### 1. Normalization Strategy

**Rent Normalization:**
- Supports `$34/SF`, `34`, `"45000/mo"` formats
- Monthly rent is converted to annual $/SF when size is available
- Records with unparseable rent (e.g., "not provided") are skipped with clear error messages

**Address Parsing:**
- Uses regex patterns to extract street, city, state, zip
- Handles both comma-separated and space-separated formats
- Could be more robust with a geocoding API, but kept simple for this scope

**Lease Type:**
- Maps variations like "triple net", "nnn", "Gross Lease", "mod gross" to canonical values
- Unrecognized types default to `UNKNOWN` rather than failing

### 2. Deduplication

- Uses tenant + property + start_date as the unique key
- Same tenant at same property with same start date = duplicate
- Silently skips duplicates (could log them for auditing)

### 3. Error Handling

- Returns row-level errors with indices for debugging
- Validates all required fields before attempting normalization
- Skips invalid records rather than failing the entire import
- Partial imports succeed (some records imported, some skipped)

### 4. Database Schema

- **Normalized Design**: Tenants and properties are separate entities
- **Proper Indexing**: Indexes on city, state, lease_start_date, tenant_id
- **Auto-create Tables**: Tables created on app startup (would use migrations in production)

### 5. Frontend

- **No URL State Sync**: Filters not synced to URL query params (kept it simple)
- **No Detail Modal**: Table shows all essential info directly
- **CSS-only Styling**: No UI library to minimize bundle size

---

## What I'd Do Next

### Testing
- Unit tests for normalization functions (critical business logic)
- Integration tests for API endpoints with test database
- Frontend component tests for critical user flows (React Testing Library)

### Performance
- Add Redis caching for market summary endpoint
- Optimize SQL queries with proper JOINs and indexes
- Add query result limits to prevent memory issues

### Data Quality
- Flag anomalies (e.g., rent > 2σ from market median)
- Add data validation rules (reasonable rent/size ranges)
- Track data source quality metrics

### User Experience
- Sync filters to URL query params (shareable links)
- Add deal detail modal/drawer with edit capability
- Export functionality (CSV/Excel)
- Bulk operations (delete, update)

### Production Readiness
- API authentication (API keys or JWT)
- Request rate limiting
- Structured logging with correlation IDs
- Database migrations with Alembic
- Health check endpoints
- Error monitoring (Sentry)

### Advanced Features
- Background job processing for large imports (Celery)
- Real-time updates via WebSockets
- Historical trend analytics
- Map visualization of deals

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Python 3.11, FastAPI |
| Database | PostgreSQL 15 |
| ORM | SQLAlchemy 2.0 |
| Frontend | React 18, TypeScript |
| Build | Vite |
| Container | Docker, docker-compose |
| Web Server | nginx (production) |

---

## License

MIT
