from typing import List, Optional
from fastapi import FastAPI, Depends, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import engine, get_db, Base
from .models import LeaseType
from .schemas import (
    RawDealInput, ImportDealsResponse, DealResponse,
    PaginatedDealsResponse, MarketSummaryResponse,
    DealsQueryParams, MarketSummaryParams, CityStateOption
)
from .services import import_deals, query_deals, get_market_summary, get_city_state_options

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Deal Intake & Explorer API",
    description="API for importing, querying, and analyzing commercial real estate deals",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
async def root():
    return {"status": "healthy", "message": "Deal Intake & Explorer API"}


@app.post("/deals/import", response_model=ImportDealsResponse, tags=["Deals"])
async def import_deals_endpoint(
    deals: List[RawDealInput],
    db: Session = Depends(get_db)
):
    imported, skipped, errors = import_deals(db, deals)
    return ImportDealsResponse(
        imported=imported,
        skipped=skipped,
        errors=errors
    )


@app.get("/deals", response_model=PaginatedDealsResponse, tags=["Deals"])
async def get_deals(
    city: Optional[str] = Query(None, description="Filter by city"),
    state: Optional[str] = Query(None, description="Filter by state"),
    min_sqft: Optional[int] = Query(None, ge=0, description="Minimum square footage"),
    max_sqft: Optional[int] = Query(None, ge=0, description="Maximum square footage"),
    min_rent_psf: Optional[float] = Query(None, ge=0, description="Minimum rent $/SF"),
    max_rent_psf: Optional[float] = Query(None, ge=0, description="Maximum rent $/SF"),
    lease_type: Optional[LeaseType] = Query(None, description="Filter by lease type"),
    search: Optional[str] = Query(None, description="Free-text search (tenant + address)"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    sort_by: str = Query("created_at", description="Sort field (rent_psf, size_sqft, created_at, lease_start_date)"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$", description="Sort order"),
    db: Session = Depends(get_db)
):
    params = DealsQueryParams(
        city=city,
        state=state,
        min_sqft=min_sqft,
        max_sqft=max_sqft,
        min_rent_psf=min_rent_psf,
        max_rent_psf=max_rent_psf,
        lease_type=lease_type,
        search=search,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order
    )
    
    deals, total = query_deals(db, params)
    total_pages = (total + page_size - 1) // page_size
    
    return PaginatedDealsResponse(
        deals=[DealResponse.model_validate(d) for d in deals],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@app.get("/analytics/market-summary", response_model=MarketSummaryResponse, tags=["Analytics"])
async def get_market_summary_endpoint(
    city: Optional[str] = Query(None, description="Filter by city"),
    state: Optional[str] = Query(None, description="Filter by state"),
    min_sqft: Optional[int] = Query(None, ge=0, description="Minimum square footage"),
    max_sqft: Optional[int] = Query(None, ge=0, description="Maximum square footage"),
    db: Session = Depends(get_db)
):
    params = MarketSummaryParams(
        city=city,
        state=state,
        min_sqft=min_sqft,
        max_sqft=max_sqft
    )
    
    summary = get_market_summary(db, params)
    return MarketSummaryResponse(**summary)


@app.get("/locations", response_model=List[CityStateOption], tags=["Reference Data"])
async def get_locations(db: Session = Depends(get_db)):
    options = get_city_state_options(db)
    return [CityStateOption(**o) for o in options]