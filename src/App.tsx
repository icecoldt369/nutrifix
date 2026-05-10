import { BrowserRouter, Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
import { useNutritionStore } from './store/nutritionStore';
import OnboardingPage from './pages/OnboardingPage';
import InsightsPage   from './pages/InsightsPage';
import ScannerPage    from './pages/ScannerPage';
import AdvisorPage    from './pages/AdvisorPage';
import HealthPage     from './pages/HealthPage';

// ─── SVG icons ────────────────────────────────────────────────────────────────
function IconHome({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
         stroke={active ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 00-1-1H8a1 1 0 00-1 1v4a1 1 0 001 1m6 0h-6" />
    </svg>
  );
}
function IconScan({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
         stroke={active ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 12h10" />
    </svg>
  );
}
function IconAdvisor({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
         stroke={active ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round"
            d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}
function IconHealth({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
         stroke={active ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round"
            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  );
}

// ─── Bottom nav ───────────────────────────────────────────────────────────────
function BottomNav() {
  const location = useLocation();
  if (location.pathname === '/' || location.pathname.endsWith('/scan/embed')) return null;

  const items = [
    { to: '/insights', label: 'Today',   Icon: IconHome    },
    { to: '/scan',     label: 'Log Food', Icon: IconScan    },
    { to: '/advisor',  label: 'Nearby',  Icon: IconAdvisor },
    { to: '/health',   label: 'Health',  Icon: IconHealth  },
  ];

  return (
    <nav style={nav.bar}>
      {items.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} style={{ textDecoration: 'none' }}>
          {({ isActive }) => (
            <div style={{ ...nav.item, color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}>
              <Icon active={isActive} />
              <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 500, marginTop: 2 }}>{label}</span>
              {isActive && <div style={nav.dot} />}
            </div>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

// ─── Page header with NutriFix wordmark ──────────────────────────────────────
export function PageHeader({ title, sub }: { title?: string; sub?: string }) {
  return (
    <div style={hdr.wrap}>
      <div style={hdr.brand}>
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="16" fill="#1f3b2f" />
          <path d="M12 17c0-8 5-12 12-12-1 8-5 12-12 12zm0 0c3-3 6-5 9-9"
                stroke="#cfe6cf" strokeWidth="2.2" fill="none"
                strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span style={hdr.wordmark}>nutrifix</span>
      </div>
      {title && <div style={hdr.title}>{title}</div>}
      {sub   && <div style={hdr.sub}>{sub}</div>}
    </div>
  );
}

// ─── Require profile guard ────────────────────────────────────────────────────
function RequireProfile({ children }: { children: React.ReactNode }) {
  const profile = useNutritionStore((s) => s.profile);
  if (!profile) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const routerBasename =
  typeof import.meta.env.BASE_URL === 'string' && import.meta.env.BASE_URL.length > 1
    ? import.meta.env.BASE_URL.replace(/\/$/, '')
    : undefined;

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <div style={{ minHeight: '100dvh', background: 'var(--bg)' }}>
        <Routes>
          <Route path="/"         element={<OnboardingPage />} />
          <Route path="/insights" element={<RequireProfile><InsightsPage /></RequireProfile>} />
          <Route path="/scan"     element={<RequireProfile><ScannerPage /></RequireProfile>} />
          <Route path="/scan/embed" element={<ScannerPage />} />
          <Route path="/advisor"  element={<RequireProfile><AdvisorPage /></RequireProfile>} />
          <Route path="/health"   element={<RequireProfile><HealthPage /></RequireProfile>} />
          <Route path="*"         element={<Navigate to="/" replace />} />
        </Routes>
        <BottomNav />
      </div>
    </BrowserRouter>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const nav: Record<string, React.CSSProperties> = {
  bar: {
    position:       'fixed',
    bottom:         0, left: 0, right: 0,
    background:     'rgba(253,252,247,0.94)',
    backdropFilter: 'blur(14px) saturate(180%)',
    WebkitBackdropFilter: 'blur(14px) saturate(180%)',
    borderTop:      '1px solid rgba(0,0,0,0.07)',
    display:        'flex',
    zIndex:         200,
    paddingBottom:  'max(10px, env(safe-area-inset-bottom))',
  },
  item: {
    flex:           1,
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
    padding:        '10px 4px 2px',
    gap:            2,
    position:       'relative',
    cursor:         'pointer',
    transition:     'color 0.15s',
  },
  dot: {
    width: 4, height: 4, borderRadius: 2,
    background: 'var(--accent)',
    marginTop:  2,
  },
};

const hdr: Record<string, React.CSSProperties> = {
  wrap: {
    padding:      '16px 20px 12px',
    paddingTop:   'max(16px, calc(env(safe-area-inset-top) + 12px))',
    background:   '#1f3b2f',
  },
  brand: {
    display:    'flex',
    alignItems: 'center',
    gap:        10,
    marginBottom: 4,
  },
  wordmark: {
    fontFamily:  "'Instrument Serif', Georgia, serif",
    fontStyle:   'italic',
    fontSize:    26,
    color:       '#fff',
    letterSpacing: '-0.3px',
    lineHeight:  1,
  },
  title: {
    fontSize:   14,
    color:      'rgba(255,255,255,0.75)',
    fontWeight: 500,
    marginTop:  2,
  },
  sub: {
    fontSize: 12,
    color:    'rgba(255,255,255,0.55)',
    marginTop: 2,
  },
};
