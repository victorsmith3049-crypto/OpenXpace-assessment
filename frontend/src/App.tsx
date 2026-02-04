import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { ImportPage } from './pages/ImportPage';
import { DealsPage } from './pages/DealsPage';
import { MarketSummaryPage } from './pages/MarketSummaryPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <nav className="navbar">
          <div className="nav-brand">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9,22 9,12 15,12 15,22"/>
            </svg>
            <span>DealScope</span>
          </div>
          <div className="nav-links">
            <NavLink to="/" end className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              Deals
            </NavLink>
            <NavLink to="/import" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17,8 12,3 7,8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              Import
            </NavLink>
            <NavLink to="/market" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18"/>
                <path d="M18 9l-5 5-4-4-6 6"/>
              </svg>
              Market
            </NavLink>
          </div>
        </nav>
        
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DealsPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/market" element={<MarketSummaryPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;