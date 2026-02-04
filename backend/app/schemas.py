from datetime import date, datetime
from typing import List, Optional, Any
from decimal import Decimal
from pydantic import BaseModel, ConfigDict

from .models import LeaseType


class RawDealInput(BaseModel):
    tenant: Optional[str] = None
    address: Optional[str] = None
    size: Optional[Any] = None
    rent: Optional[Any] = None
    lease_type: Optional[str] = None
    start_date: Optional[str] = None
    term_months: Optional[Any] = None
    source: Optional[str] = None


class ImportDealsRequest(BaseModel):
    deals: List[RawDealInput]


class DealsQueryParams(BaseModel):
    city: Optional[str] = None
    state: Optional[str] = None
    min_sqft: Optional[int] = None
    max_sqft: Optional[int] = None
    min_rent_psf: Optional[float] = None
    max_rent_psf: Optional[float] = None
    lease_type: Optional[LeaseType] = None
    search: Optional[str] = None
    page: int = 1
    page_size: int = 20
    sort_by: str = "created_at"
    sort_order: str = "desc"


class MarketSummaryParams(BaseModel):
    city: Optional[str] = None
    state: Optional[str] = None
    min_sqft: Optional[int] = None
    max_sqft: Optional[int] = None


class ImportError(BaseModel):
    index: int
    error: str
    raw_data: Optional[dict] = None


class ImportDealsResponse(BaseModel):
    imported: int
    skipped: int
    errors: List[ImportError]


class PropertyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    street_address: str
    city: str
    state: str
    zip_code: Optional[str] = None


class TenantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    name: str


class DealResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    tenant: TenantResponse
    property: PropertyResponse
    size_sqft: int
    rent_psf: Decimal
    lease_type: LeaseType
    lease_start_date: date
    term_months: Optional[int] = None
    source: Optional[str] = None
    created_at: datetime


class PaginatedDealsResponse(BaseModel):
    deals: List[DealResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LeaseTypeBreakdown(BaseModel):
    lease_type: str
    count: int
    percentage: float


class MarketSummaryResponse(BaseModel):
    deal_count: int
    average_rent_psf: Optional[float] = None
    median_rent_psf: Optional[float] = None
    min_rent_psf: Optional[float] = None
    max_rent_psf: Optional[float] = None
    average_size_sqft: Optional[float] = None
    lease_type_breakdown: List[LeaseTypeBreakdown]


class CityStateOption(BaseModel):
    city: str
    state: str
    deal_count: int