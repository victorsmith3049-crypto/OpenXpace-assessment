import { useState, useRef } from 'react';
import { api } from '../api/client';
import type { ImportResponse, ImportError } from '../types';

export function ImportPage() {
  const [jsonInput, setJsonInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const parsed = JSON.parse(jsonInput);
      const deals = Array.isArray(parsed) ? parsed : [parsed];
      const response = await api.importDeals(deals);
      setResult(response);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError('Invalid JSON format. Please check your input.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setJsonInput(text);
    };
    reader.readAsText(file);
  };

  const clearAll = () => {
    setJsonInput('');
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="page import-page">
      <div className="page-header">
        <h1>Import Deals</h1>
        <p className="subtitle">
          Paste raw JSON deal data or upload a file to import into the system
        </p>
      </div>

      <div className="import-container">
        <div className="input-section">
          <div className="input-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="file-input"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="btn btn-outline">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17,8 12,3 7,8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              Upload JSON File
            </label>
            <button onClick={clearAll} className="btn btn-ghost">
              Clear
            </button>
          </div>

          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={`Paste your JSON data here...

Example:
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
]`}
            className="json-input"
            rows={16}
          />

          <button
            onClick={handleImport}
            disabled={loading || !jsonInput.trim()}
            className="btn btn-primary btn-import"
          >
            {loading ? (
              <>
                <span className="spinner" />
                Importing...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3v12"/>
                  <path d="M5 12l7 7 7-7"/>
                </svg>
                Import Deals
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="result-section error-result">
            <div className="result-icon error">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            </div>
            <h3>Import Failed</h3>
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div className="result-section">
            <div className="result-summary">
              <div className="stat-card success">
                <div className="stat-value">{result.imported}</div>
                <div className="stat-label">Imported</div>
              </div>
              <div className="stat-card warning">
                <div className="stat-value">{result.skipped}</div>
                <div className="stat-label">Skipped</div>
              </div>
              <div className="stat-card error">
                <div className="stat-value">{result.errors.length}</div>
                <div className="stat-label">Errors</div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="errors-section">
                <h3>Import Errors</h3>
                <div className="errors-list">
                  {result.errors.map((err: ImportError, idx: number) => (
                    <div key={idx} className="error-item">
                      <div className="error-header">
                        <span className="error-badge">Row {err.index + 1}</span>
                        <span className="error-message">{err.error}</span>
                      </div>
                      {err.raw_data && (
                        <pre className="error-data">
                          {JSON.stringify(err.raw_data, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}