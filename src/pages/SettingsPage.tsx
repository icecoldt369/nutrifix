import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiKey, setApiKey, hasApiKey } from '../services/claudeVisionService';
import {
  getKimiModel,
  hasKimiApiKey,
  isMoonshotKeyFromEnv,
  setKimiApiKey,
} from '../services/kimiGoalService';
import { useNutritionStore } from '../store/nutritionStore';
import { D } from '../design';

export default function SettingsPage() {
  const navigate   = useNavigate();
  const profile    = useNutritionStore((s) => s.profile);
  const setProfile = useNutritionStore((s) => s.setProfile);
  const [key, setKey]     = useState(getApiKey());
  const [saved, setSaved] = useState(false);
  const [shown, setShown] = useState(false);
  const [kimiKey, setKimiKeyState] = useState(() => localStorage.getItem('veggie_tracker_kimi_api_key') ?? '');
  const [kimiSaved, setKimiSaved] = useState(false);
  const [kimiShown, setKimiShown] = useState(false);

  function saveKey() { setApiKey(key.trim()); setSaved(true); setTimeout(() => setSaved(false), 2000); }
  function saveKimiOverride() {
    setKimiApiKey(kimiKey);
    setKimiSaved(true);
    setTimeout(() => setKimiSaved(false), 2000);
  }
  function reset() { if (window.confirm('Reset your profile? This will return to onboarding.')) { setProfile(null as never); navigate('/'); } }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '24px 24px 100px', maxWidth: 700, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <div style={D.label}>Configuration</div>
        <h2 style={{ ...D.h1, marginTop: 4 }}>Settings</h2>
      </div>

      {/* API key */}
      <div style={s.section}>
        <div style={D.label}>Claude AI — for photo & AI features</div>
        <p style={{ ...D.body, marginTop: 6 }}>
          Food photo ID, fridge scan, receipt parsing, blood test reading, and daily advice all require a Claude API key.{' '}
          <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>Get one free →</a>
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            type={shown ? 'text' : 'password'}
            style={{ ...D.input, fontFamily: 'monospace' }}
            placeholder="sk-ant-…"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button style={{ ...D.btnGhost, flexShrink: 0 }} onClick={() => setShown((v) => !v)}>{shown ? 'Hide' : 'Show'}</button>
        </div>
        <button style={{ ...D.btnPrimary, marginTop: 10, opacity: key.trim() ? 1 : .4 }} onClick={saveKey} disabled={!key.trim()}>
          {saved ? 'Saved ✓' : 'Save Key'}
        </button>
        <div style={{ ...s.statusBadge, borderColor: hasApiKey() ? 'rgba(21,128,61,.3)' : 'rgba(220,38,38,.2)', color: hasApiKey() ? 'var(--success)' : 'var(--danger)', background: hasApiKey() ? 'var(--success-bg)' : 'var(--danger-bg)' }}>
          {hasApiKey() ? '✓ API key configured — AI features enabled' : '✗ No key — AI features disabled'}
        </div>
      </div>

      {/* Moonshot / Journey */}
      <div style={s.section}>
        <div style={D.label}>Kimi (Moonshot) — Journey goal analysis</div>
        <p style={{ ...D.body, marginTop: 6 }}>
          Journey, meal photos, receipts, Advisor, etc. read{' '}
          <code style={{ fontSize: 12, color: 'var(--accent)' }}>MOONSHOT_API_KEY</code>{' '}
          or{' '}
          <code style={{ fontSize: 12, color: 'var(--accent)' }}>VITE_MOONSHOT_API_KEY</code>{' '}
          from <strong style={{ color: 'var(--text-primary)' }}>.env</strong> first (restart{' '}
          <code style={{ fontSize: 12 }}>npm run dev</code> after changes). Optional:{' '}
          <code style={{ fontSize: 12, color: 'var(--accent)' }}>KIMI_MODEL</code>.
        </p>
        <p style={{ ...D.body, marginTop: 8, fontSize: 12 }}>
          Model in use:&nbsp;<strong style={{ color: 'var(--text-primary)' }}>{getKimiModel()}</strong>
          {isMoonshotKeyFromEnv() ? (
            <> · Active key: <strong style={{ color: 'var(--text-primary)' }}>.env</strong></>
          ) : (
            <> · Active key:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {kimiKey.trim() ? 'saved below (no key in .env)' : 'none'}
              </strong>
            </>
          )}
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            type={kimiShown ? 'text' : 'password'}
            style={{ ...D.input, fontFamily: 'monospace' }}
            placeholder="Only if MOONSHOT_API_KEY is absent from .env"
            value={kimiKey}
            onChange={(e) => setKimiKeyState(e.target.value)}
          />
          <button type="button" style={{ ...D.btnGhost, flexShrink: 0 }} onClick={() => setKimiShown((v) => !v)}>
            {kimiShown ? 'Hide' : 'Show'}
          </button>
        </div>
        <button
          type="button"
          style={{ ...D.btnPrimary, marginTop: 10 }}
          onClick={saveKimiOverride}
        >
          {kimiSaved ? 'Saved ✓' : 'Save fallback key'}
        </button>
        <div
          style={{
            ...s.statusBadge,
            borderColor: hasKimiApiKey() ? 'rgba(21,128,61,.3)' : 'rgba(220,38,38,.2)',
            color: hasKimiApiKey() ? 'var(--success)' : 'var(--danger)',
            background: hasKimiApiKey() ? 'var(--success-bg)' : 'var(--danger-bg)',
          }}
        >
          {hasKimiApiKey()
            ? `✓ Journey analysis ready${isMoonshotKeyFromEnv() ? ' (.env)' : ''}`
            : '✗ Add MOONSHOT_API_KEY to .env or a fallback key below'}
        </div>
      </div>

      {/* Profile summary */}
      {profile && (
        <div style={s.section}>
          <div style={D.label}>Your profile</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginTop: 10 }}>
            {[
              ['Name', profile.name],
              ['Diet type', profile.dietType],
              ['Health goal', profile.healthGoal.replace(/-/g, ' ')],
              ['Daily calories', `${profile.dailyCalories} kcal`],
              ['Protein target', `${profile.dailyProtein}g / day`],
              ['Allergens', profile.allergens.length ? profile.allergens.join(', ') : 'None'],
            ].map(([label, value]) => (
              <div key={label} style={s.profileRow}>
                <span style={D.hint}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', textAlign: 'right', textTransform: label === 'Diet type' || label === 'Health goal' ? 'capitalize' : 'none' as never }}>{value}</span>
              </div>
            ))}
          </div>
          <button style={{ ...D.btnOutline, marginTop: 16, borderColor: 'rgba(220,38,38,.3)', color: 'var(--danger)' }} onClick={reset}>
            Reset profile &amp; restart onboarding
          </button>
        </div>
      )}

      {/* About */}
      <div style={s.section}>
        <div style={D.label}>About</div>
        <p style={{ ...D.body, marginTop: 6 }}>
          <strong>Veggie Tracker</strong> — nutrition tracking for plant-based eaters.<br />
          Food data: <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>Open Food Facts</a> (CC BY-SA).<br />
          AI: Anthropic Claude. Maps: OpenStreetMap contributors.
        </p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  section:     { background: 'var(--surface)', border: '1px solid var(--border)', padding: '20px', marginBottom: 12, display: 'flex', flexDirection: 'column' },
  statusBadge: { border: '1px solid', padding: '8px 12px', fontSize: 12, letterSpacing: '0.03em', marginTop: 10, textAlign: 'center' },
  profileRow:  { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', gap: 16 },
};
