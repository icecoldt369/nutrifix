// NutriFix design tokens — used via inline style objects across all pages.
// CSS variables (index.css) take precedence where both are available.

export const D = {
  // ── Layout ──────────────────────────────────────────────────────────────
  page: { padding: '24px 20px 110px', maxWidth: 680, margin: '0 auto' } as const,
  pageWide: { padding: '24px 0 110px' } as const,

  // ── Typography ──────────────────────────────────────────────────────────
  wordmark: {
    fontFamily: "'Instrument Serif', Georgia, serif",
    fontStyle:  'italic',
    fontSize:   28,
    color:      'var(--green, #1f3b2f)',
    letterSpacing: '-0.5px',
  } as const,
  h1: { fontSize: 26, fontWeight: 700, letterSpacing: '-0.4px', color: 'var(--text-primary)' } as const,
  h2: { fontSize: 20, fontWeight: 700, letterSpacing: '-0.3px', color: 'var(--text-primary)' } as const,
  h3: { fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' } as const,
  label: {
    fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
    textTransform: 'uppercase' as const, color: 'var(--text-muted)',
  } as const,
  body:    { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 } as const,
  hint:    { fontSize: 12, color: 'var(--text-muted)' } as const,
  caption: { fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 } as const,

  // ── Cards ────────────────────────────────────────────────────────────────
  card: {
    background:   'var(--surface)',
    border:       '1px solid var(--border)',
    borderRadius: 16,
    padding:      '20px',
    boxShadow:    '0 1px 4px rgba(0,0,0,0.04)',
  } as const,
  cardFlat: {
    background:   'var(--surface)',
    border:       '1px solid var(--border)',
    borderRadius: 14,
    padding:      '16px',
  } as const,
  cardGreen: {
    background:   'linear-gradient(135deg, #f0fdf4, #ecfdf5)',
    border:       '1px solid #bbf7d0',
    borderRadius: 16,
    padding:      '18px',
  } as const,

  // ── Inputs ──────────────────────────────────────────────────────────────
  input: {
    background:   'var(--surface)',
    border:       '1.5px solid var(--border-md)',
    borderRadius: 12,
    padding:      '11px 14px',
    color:        'var(--text-primary)',
    fontSize:     14,
    outline:      'none',
    width:        '100%',
    boxSizing:    'border-box' as const,
    transition:   'border-color 0.15s',
  } as const,
  textarea: {
    background:   'var(--surface)',
    border:       '1.5px solid var(--border-md)',
    borderRadius: 12,
    padding:      '12px 14px',
    color:        'var(--text-primary)',
    fontSize:     14,
    outline:      'none',
    width:        '100%',
    resize:       'vertical' as const,
    boxSizing:    'border-box' as const,
    lineHeight:   1.6,
  } as const,

  // ── Buttons ─────────────────────────────────────────────────────────────
  btnPrimary: {
    display:      'inline-flex',
    alignItems:   'center',
    justifyContent: 'center',
    gap:          8,
    background:   'var(--accent)',
    color:        '#fff',
    border:       'none',
    borderRadius: 14,
    padding:      '14px 22px',
    fontSize:     15,
    fontWeight:   700,
    cursor:       'pointer',
    transition:   'opacity 0.15s',
    width:        '100%',
  } as const,
  btnOutline: {
    display:      'inline-flex',
    alignItems:   'center',
    justifyContent: 'center',
    gap:          8,
    background:   'transparent',
    color:        'var(--accent)',
    border:       '2px solid var(--accent-border)',
    borderRadius: 14,
    padding:      '12px 22px',
    fontSize:     15,
    fontWeight:   700,
    cursor:       'pointer',
    transition:   'border-color 0.15s, color 0.15s',
    width:        '100%',
  } as const,
  btnGhost: {
    display:      'inline-flex',
    alignItems:   'center',
    justifyContent: 'center',
    gap:          8,
    background:   'transparent',
    color:        'var(--text-secondary)',
    border:       '1.5px solid var(--border-md)',
    borderRadius: 14,
    padding:      '12px 22px',
    fontSize:     14,
    fontWeight:   500,
    cursor:       'pointer',
    width:        '100%',
  } as const,
  btnSmall: {
    display:       'inline-flex',
    alignItems:    'center',
    gap:           6,
    background:    'var(--accent)',
    color:         '#fff',
    border:        'none',
    borderRadius:  10,
    padding:       '8px 16px',
    fontSize:      13,
    fontWeight:    600,
    cursor:        'pointer',
  } as const,

  // ── Tab strip ────────────────────────────────────────────────────────────
  tabStrip: {
    display:      'flex',
    borderBottom: '1px solid var(--border)',
    marginBottom: 24,
    overflowX:    'auto' as const,
  } as const,
  tabBtn: (active: boolean): React.CSSProperties => ({
    background:   'transparent',
    border:       'none',
    borderBottom: active ? '2.5px solid var(--accent)' : '2.5px solid transparent',
    padding:      '10px 18px',
    fontSize:     13,
    fontWeight:   active ? 700 : 500,
    color:        active ? 'var(--accent)' : 'var(--text-muted)',
    cursor:       'pointer',
    marginBottom: -1,
    transition:   'color 0.15s',
    whiteSpace:   'nowrap',
  }),

  // ── Status colours ───────────────────────────────────────────────────────
  green:        '#059669',
  greenBg:      'rgba(5,150,105,0.07)',
  greenBorder:  'rgba(5,150,105,0.2)',
  amber:        '#d97706',
  amberBg:      'rgba(217,119,6,0.08)',
  red:          '#dc2626',
  redBg:        'rgba(220,38,38,0.06)',

  // ── Prism overlay (legacy — kept for OnboardingPage) ────────────────────
  prism: (x: number, y: number): React.CSSProperties => ({
    background: `radial-gradient(
      circle 900px at ${x}% ${y}%,
      rgba(31,59,47,0.18) 0%,
      rgba(31,59,47,0.10) 40%,
      rgba(31,59,47,0.04) 100%
    )`,
    transition:    'background 0.3s ease',
    pointerEvents: 'none',
    position:      'absolute',
    inset:         0,
  }),
} as const;
