import { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import type { Deal, PaginatedDeals, LeaseType, CityStateOption } from '../types';

interface Filters {
  city: string;
  state: string;
  min_sqft: string;
  max_sqft: string;
  min_rent_psf: string;
  max_rent_psf: string;
  lease_type: LeaseType | '';
  search: string;
}

const LEASE_TYPES: LeaseType[] = ['NNN', 'GROSS', 'MODIFIED', 'UNKNOWN'];

export function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locations, setLocations] = useState<CityStateOption[]>([]);
  
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const [filters, setFilters] = useState<Filters>({
    city: '',
    state: '',
    min_sqft: '',
    max_sqft: '',
    min_rent_psf: '',
    max_rent_psf: '',
    lease_type: '',
    search: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string | number> = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      };

      if (filters.city) params.city = filters.city;
      if (filters.state) params.state = filters.state;
      if (filters.min_sqft) params.min_sqft = parseInt(filters.min_sqft);
      if (filters.max_sqft) params.max_sqft = parseInt(filters.max_sqft);
      if (filters.min_rent_psf) params.min_rent_psf = parseFloat(filters.min_rent_psf);
      if (filters.max_rent_psf) params.max_rent_psf = parseFloat(filters.max_rent_psf);
      if (filters.lease_type) params.lease_type = filters.lease_type;
      if (filters.search) params.search = filters.search;

      const response: PaginatedDeals = await api.getDeals(params);
      setDeals(response.deals);
      setTotal(response.total);
      setTotalPages(response.total_pages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch deals');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, sortOrder, filters]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  useEffect(() => {
    api.getLocations().then(setLocations).catch(console.error);
  }, []);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    setPage(1);
    fetchDeals();
  };

  const clearFilters = () => {
    setFilters({
      city: '',
      state: '',
      min_sqft: '',
      max_sqft: '',
      min_rent_psf: '',
      max_rent_psf: '',
      lease_type: '',
      search: '',
    });
    setPage(1);
  };

  const formatCurrency = (value: number | string) => 
    `$${Number(value).toFixed(2)}`;

  const formatNumber = (value: number | string) => 
    Number(value).toLocaleString();

  const formatDate = (dateStr: string) => 
    new Date(dateStr).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });

  const getLeaseTypeBadgeClass = (type: LeaseType) => {
    switch (type) {
      case 'NNN': return 'badge-nnn';
      case 'GROSS': return 'badge-gross';
      case 'MODIFIED': return 'badge-modified';
      default: return 'badge-unknown';
    }
  };

  const uniqueStates = [...new Set(locations.map(l => l.state))].sort();
  const citiesForState = filters.state 
    ? locations.filter(l => l.state === filters.state).map(l => l.city).sort()
    : [];

  return (
    <div className="page deals-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Deals Explorer</h1>
          <p className="subtitle">
            Browse and filter {total.toLocaleString()} commercial real estate deals
          </p>
        </div>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`btn btn-outline ${showFilters ? 'active' : ''}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="6" x2="20" y2="6"/>
            <line x1="6" y1="12" x2="18" y2="12"/>
            <line x1="8" y1="18" x2="16" y2="18"/>
          </svg>
          Filters
          {Object.values(filters).filter(Boolean).length > 0 && (
            <span className="filter-count">{Object.values(filters).filter(Boolean).length}</span>
          )}
        </button>
      </div>

      {showFilters && (
        <div className="filters-panel">
          <div className="filters-grid">
            <div className="filter-group">
              <label>Search</label>
              <input
                type="text"
                placeholder="Tenant or address..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>State</label>
              <select
                value={filters.state}
                onChange={(e) => {
                  handleFilterChange('state', e.target.value);
                  handleFilterChange('city', '');
                }}
                className="filter-select"
              >
                <option value="">All States</option>
                {uniqueStates.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>City</label>
              <select
                value={filters.city}
                onChange={(e) => handleFilterChange('city', e.target.value)}
                className="filter-select"
                disabled={!filters.state}
              >
                <option value="">All Cities</option>
                {citiesForState.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Lease Type</label>
              <select
                value={filters.lease_type}
                onChange={(e) => handleFilterChange('lease_type', e.target.value)}
                className="filter-select"
              >
                <option value="">All Types</option>
                {LEASE_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Min Size (SF)</label>
              <input
                type="number"
                placeholder="0"
                value={filters.min_sqft}
                onChange={(e) => handleFilterChange('min_sqft', e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>Max Size (SF)</label>
              <input
                type="number"
                placeholder="No max"
                value={filters.max_sqft}
                onChange={(e) => handleFilterChange('max_sqft', e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>Min Rent ($/SF)</label>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                value={filters.min_rent_psf}
                onChange={(e) => handleFilterChange('min_rent_psf', e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>Max Rent ($/SF)</label>
              <input
                type="number"
                step="0.01"
                placeholder="No max"
                value={filters.max_rent_psf}
                onChange={(e) => handleFilterChange('max_rent_psf', e.target.value)}
                className="filter-input"
              />
            </div>
          </div>

          <div className="filter-actions">
            <button onClick={clearFilters} className="btn btn-ghost">
              Clear All
            </button>
            <button onClick={applyFilters} className="btn btn-primary">
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="error-banner">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {error}
        </div>
      )}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">
            <div className="spinner-large" />
            <p>Loading deals...</p>
          </div>
        ) : deals.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 7V17C3 18.1046 3.89543 19 5 19H19C20.1046 19 21 18.1046 21 17V9C21 7.89543 20.1046 7 19 7H13L11 5H5C3.89543 5 3 5.89543 3 7Z"/>
            </svg>
            <h3>No deals found</h3>
            <p>Try adjusting your filters or import some deals</p>
          </div>
        ) : (
          <table className="deals-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('tenant_name')}>
                  Tenant
                </th>
                <th>Address</th>
                <th className="sortable" onClick={() => handleSort('size_sqft')}>
                  Size (SF)
                  {sortBy === 'size_sqft' && (
                    <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th className="sortable" onClick={() => handleSort('rent_psf')}>
                  Rent ($/SF)
                  {sortBy === 'rent_psf' && (
                    <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th>Lease Type</th>
                <th className="sortable" onClick={() => handleSort('lease_start_date')}>
                  Start Date
                  {sortBy === 'lease_start_date' && (
                    <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => (
                <tr key={deal.id}>
                  <td className="tenant-cell">
                    <strong>{deal.tenant.name}</strong>
                  </td>
                  <td className="address-cell">
                    <div>{deal.property.street_address}</div>
                    <div className="city-state">
                      {deal.property.city}, {deal.property.state} {deal.property.zip_code}
                    </div>
                  </td>
                  <td className="number-cell">{formatNumber(deal.size_sqft)}</td>
                  <td className="number-cell">{formatCurrency(deal.rent_psf)}</td>
                  <td>
                    <span className={`lease-badge ${getLeaseTypeBadgeClass(deal.lease_type)}`}>
                      {deal.lease_type}
                    </span>
                  </td>
                  <td>{formatDate(deal.lease_start_date)}</td>
                  <td className="source-cell">{deal.source || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setPage(1)}
            disabled={page === 1}
            className="btn btn-pagination"
          >
            ««
          </button>
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn btn-pagination"
          >
            «
          </button>
          
          <span className="page-info">
            Page {page} of {totalPages}
          </span>
          
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="btn btn-pagination"
          >
            »
          </button>
          <button
            onClick={() => setPage(totalPages)}
            disabled={page === totalPages}
            className="btn btn-pagination"
          >
            »»
          </button>
        </div>
      )}
    </div>
  );
}
