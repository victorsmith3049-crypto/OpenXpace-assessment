export type LeaseType = 'NNN' | 'GROSS' | 'MODIFIED' | 'UNKNOWN';

export interface Tenant {
  id: number;
  name: string;
}

export interface Property {
  id: number;
  street_address: string;
  city: string;
  state: string;
  zip_code: string | null;
}

export interface Deal {
  id: number;
  tenant: Tenant;
  property: Property;
  size_sqft: number;
  rent_psf: number | string;
  lease_type: LeaseType;
  lease_start_date: string;
  term_months: number | null;
  source: string | null;
  created_at: string;
}

export interface ImportError {
  index: number;
  error: string;
  raw_data: Record<string, unknown> | null;
}

export interface ImportResponse {
  imported: number;
  skipped: number;
  errors: ImportError[];
}

export interface PaginatedDeals {
  deals: Deal[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LeaseTypeBreakdown {
  lease_type: string;
  count: number;
  percentage: number;
}

export interface MarketSummary {
  deal_count: number;
  average_rent_psf: number | string | null;
  median_rent_psf: number | string | null;
  min_rent_psf: number | string | null;
  max_rent_psf: number | string | null;
  average_size_sqft: number | string | null;
  lease_type_breakdown: LeaseTypeBreakdown[];
}

export interface CityStateOption {
  city: string;
  state: string;
  deal_count: number;
}

export interface DealsQueryParams {
  city?: string;
  state?: string;
  min_sqft?: number;
  max_sqft?: number;
  min_rent_psf?: number;
  max_rent_psf?: number;
  lease_type?: LeaseType;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface MarketSummaryParams {
  city?: string;
  state?: string;
  min_sqft?: number;
  max_sqft?: number;
}
