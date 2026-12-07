import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router';
import './base.css';
import Home from './home/Home';
import GuidePage from './guide/GuidePage';
import Live from './live/Live';
import Method from './method/Method';
import Report from './report/Report';

/** Remounts on every path change so the page fades in (base.css, .page); the same path keeps its state. */
function Page({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="page" key={pathname}>
      {children}
    </div>
  );
}

/** The three places; the current one is marked (aria-current). Guide pages and new runs belong to Guides. */
function Nav() {
  const { pathname } = useLocation();
  const here = (to: string) => (to === '/' ? pathname === '/' || pathname.startsWith('/g/') || pathname === '/new' : pathname === to) ? 'page' : undefined;
  return (
    <nav className="site-nav" aria-label="Main">
      {[['/', 'Guides'], ['/report', 'Report'], ['/method', 'Method']].map(([to, label]) => (
        <Link key={to} to={to} aria-current={here(to)}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <header className="site-header">
        <Nav />
      </header>
      <main>
        <Page>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/g/:slug" element={<GuidePage />} />
            <Route path="/new" element={<Live />} />
            <Route path="/report" element={<Report />} />
            <Route path="/method" element={<Method />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Routes>
        </Page>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
