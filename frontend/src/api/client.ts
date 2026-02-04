import type {
  ImportResponse,
  PaginatedDeals,
  MarketSummary,
  CityStateOption,
  DealsQueryParams,
  MarketSummaryParams,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  return response.json();
}

export const api = {
  async importDeals(rawDeals: unknown[]): Promise<ImportResponse> {
    const response = await fetch(`${API_BASE}/deals/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rawDeals),
    });
    return handleResponse<ImportResponse>(response);
  },

  async getDeals(params: DealsQueryParams = {}): Promise<PaginatedDeals> {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value));
      }
    });

    const response = await fetch(`${API_BASE}/deals?${searchParams}`);
    return handleResponse<PaginatedDeals>(response);
  },

  async getMarketSummary(params: MarketSummaryParams = {}): Promise<MarketSummary> {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value));
      }
    });

    const response = await fetch(`${API_BASE}/analytics/market-summary?${searchParams}`);
    return handleResponse<MarketSummary>(response);
  },

  async getLocations(): Promise<CityStateOption[]> {
    const response = await fetch(`${API_BASE}/locations`);
    return handleResponse<CityStateOption[]>(response);
  },
};