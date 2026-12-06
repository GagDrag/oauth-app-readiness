import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import './base.css';
import Home from './home/Home';
import GuidePage from './guide/GuidePage';
import Live from './live/Live';
import Method from './method/Method';
import Report from './report/Report';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <header className="site-nav">
        <nav aria-label="Main">
          <Link to="/">Guides</Link> <Link to="/report">Report</Link> <Link to="/method">Method</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/g/:slug" element={<GuidePage />} />
          <Route path="/new" element={<Live />} />
          <Route path="/report" element={<Report />} />
          <Route path="/method" element={<Method />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
