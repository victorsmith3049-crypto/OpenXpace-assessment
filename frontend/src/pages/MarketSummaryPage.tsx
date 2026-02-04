import { useState, useEffect } from 'react';
import { api } from '../api/client';
import type { MarketSummary, CityStateOption } from '../types';

export function MarketSummaryPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<MarketSummary | null>(null);
  const [locations, setLocations] = useState<CityStateOption[]>([]);
  
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [minSqft, setMinSqft] = useState('');
  const [maxSqft, setMaxSqft] = useState('');

  useEffect(() => {
    api.getLocations().then(setLocations).catch(console.error);
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string | number> = {};
      if (city) params.city = city;
      if (state) params.state = state;
      if (minSqft) params.min_sqft = parseInt(minSqft);
      if (maxSqft) params.max_sqft = parseInt(maxSqft);

      const data = await api.getMarketSummary(params);
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch summary');
    } finally {
      setLoading(false);
    }
  };

  const uniqueStates = [...new Set(locations.map(l => l.state))].sort();
  const citiesForState = state 
    ? locations.filter(l => l.state === state).map(l => l.city).sort()
    : [];

  const formatCurrency = (value: number | string | null) => 
    value !== null ? `$${Number(value).toFixed(2)}` : '—';

  const formatNumber = (value: number | string | null) => 
    value !== null ? Math.round(Number(value)).toLocaleString() : '—';

  const getLeaseTypeColor = (type: string) => {
    switch (type) {
      case 'NNN': return 'var(--color-nnn)';
      case 'GROSS': return 'var(--color-gross)';
      case 'MODIFIED': return 'var(--color-modified)';
      default: return 'var(--color-unknown)';
    }
  };

  return (
    <div className="page market-page">
      <div className="page-header">
        <h1>Market Summary</h1>
        <p className="subtitle">
          Analytics and insights for commercial real estate markets
        </p>
      </div>

      <div className="market-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>State</label>
            <select
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setCity('');
              }}
              className="filter-select"
            >
              <option value="">All States</option>
              {uniqueStates.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="filter-select"
              disabled={!state}
            >
              <option value="">All Cities</option>
              {citiesForState.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Min Size (SF)</label>
            <input
              type="number"
              placeholder="0"
              value={minSqft}
              onChange={(e) => setMinSqft(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label>Max Size (SF)</label>
            <input
              type="number"
              placeholder="No max"
              value={maxSqft}
              onChange={(e) => setMaxSqft(e.target.value)}
              className="filter-input"
            />
          </div>

          <button 
            onClick={fetchSummary} 
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Update'}
          </button>
        </div>
      </div>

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

      {loading && !summary && (
        <div className="loading-state">
          <div className="spinner-large" />
          <p>Loading market data...</p>
        </div>
      )}

      {summary && (
        <div className="summary-content">
          <div className="stats-grid">
            <div className="stat-card large">
              <div className="stat-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9,22 9,12 15,12 15,22"/>
                </svg>
              </div>
              <div className="stat-value">{summary.deal_count.toLocaleString()}</div>
              <div className="stat-label">Total Deals</div>
            </div>

            <div className="stat-card">
              <div className="stat-label-top">Average Rent</div>
              <div className="stat-value">{formatCurrency(summary.average_rent_psf)}</div>
              <div className="stat-sublabel">per SF / year</div>
            </div>

            <div className="stat-card">
              <div className="stat-label-top">Median Rent</div>
              <div className="stat-value">{formatCurrency(summary.median_rent_psf)}</div>
              <div className="stat-sublabel">per SF / year</div>
            </div>

            <div className="stat-card">
              <div className="stat-label-top">Rent Range</div>
              <div className="stat-value range">
                {formatCurrency(summary.min_rent_psf)} — {formatCurrency(summary.max_rent_psf)}
              </div>
              <div className="stat-sublabel">min — max</div>
            </div>

            <div className="stat-card">
              <div className="stat-label-top">Average Size</div>
              <div className="stat-value">{formatNumber(summary.average_size_sqft)}</div>
              <div className="stat-sublabel">square feet</div>
            </div>
          </div>

          {summary.lease_type_breakdown.length > 0 && (
            <div className="breakdown-section">
              <h2>Lease Type Distribution</h2>
              
              <div className="breakdown-chart">
                <div className="bar-chart">
                  {summary.lease_type_breakdown.map((item) => (
                    <div key={item.lease_type} className="bar-item">
                      <div className="bar-label">
                        <span className="lease-type">{item.lease_type}</span>
                        <span className="bar-stats">
                          {item.count} deals ({item.percentage}%)
                        </span>
                      </div>
                      <div className="bar-track">
                        <div 
                          className="bar-fill"
                          style={{ 
                            width: `${item.percentage}%`,
                            backgroundColor: getLeaseTypeColor(item.lease_type)
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="breakdown-cards">
                {summary.lease_type_breakdown.map((item) => (
                  <div 
                    key={item.lease_type} 
                    className="breakdown-card"
                    style={{ borderColor: getLeaseTypeColor(item.lease_type) }}
                  >
                    <div 
                      className="breakdown-badge"
                      style={{ backgroundColor: getLeaseTypeColor(item.lease_type) }}
                    >
                      {item.lease_type}
                    </div>
                    <div className="breakdown-value">{item.count}</div>
                    <div className="breakdown-percent">{item.percentage}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {summary && summary.deal_count === 0 && (
        <div className="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 3v18h18"/>
            <path d="M18 9l-5 5-4-4-6 6"/>
          </svg>
          <h3>No data available</h3>
          <p>Try adjusting your filters or import some deals first</p>
        </div>
      )}
    </div>
  );
}