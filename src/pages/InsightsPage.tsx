import { useState, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useNutritionStore } from '../store/nutritionStore';
import { getDailyAdvice, hasKimiApiKey } from '../services/kimiGoalService';
import { WeeklyNutritionCharts } from '../components/WeeklyNutritionCharts';
import { PageHeader } from '../App';
import { D } from '../design';
import type { LoggedMeal } from '../types';
import type { AIAdvice } from '../services/kimiGoalService';

// ─── Health sync types ───────────────────────────────────────────────────────
interface WearableData { steps: number; sleepHours: number; hrv: number; restingHR: number; activeMinutes: number; date: string; }
interface HealthSnapshot { wearable?: WearableData; savedAt: string; }

const HEALTH_KEY = 'veggie_health_data';
function loadHealthSnap(): HealthSnapshot | null { try { return JSON.parse(localStorage.getItem(HEALTH_KEY) ?? 'null'); } catch { return null; } }
function saveHealthSnap(d: HealthSnapshot) { localStorage.setItem(HEALTH_KEY, JSON.stringify(d)); }

type SyncStep = 'idle' | 'choosing' | 'apple-permission' | 'apple-import' | 'screentime-permission' | 'screentime-done';

// ─── Health Sync Modal ───────────────────────────────────────────────────────
function HealthSyncModal({ onClose }: { onClose: () => void }) {
  const [step, setStep]       = useState<SyncStep>('choosing');
  const [imported, setImported] = useState<WearableData | null>(null);
  const [screenTimeGranted, setScreenTimeGranted] = useState<boolean | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function parseAppleXml(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const text = await f.text();
      const doc  = new DOMParser().parseFromString(text, 'application/xml');
      function sum(type: string) { let t = 0; doc.querySelectorAll(`Record[type="${type}"]`).forEach((r) => { t += parseFloat(r.getAttribute('value') ?? '0'); }); return Math.round(t); }
      const d: WearableData = {
        steps:         sum('HKQuantityTypeIdentifierStepCount'),
        sleepHours:    Math.round(sum('HKCategoryTypeIdentifierSleepAnalysis') / 3600 * 10) / 10,
        hrv:           sum('HKQuantityTypeIdentifierHeartRateVariabilitySDNN'),
        restingHR:     sum('HKQuantityTypeIdentifierRestingHeartRate'),
        activeMinutes: sum('HKQuantityTypeIdentifierAppleExerciseTime'),
        date:          new Date().toISOString().slice(0, 10),
      };
      setImported(d);
      const snap: HealthSnapshot = { wearable: d, savedAt: new Date().toISOString() };
      saveHealthSnap(snap);
      setStep('apple-import');
    } catch { /* silently ignore parse errors */ }
  }

  async function requestScreenTime() {
    setStep('screentime-permission');
    try {
      const result = await Notification.requestPermission();
      setScreenTimeGranted(result === 'granted');
    } catch {
      setScreenTimeGranted(false);
    }
    setStep('screentime-done');
  }

  return (
    <div style={ms.backdrop} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={ms.sheet}>

        {/* ── Drag handle ── */}
        <div style={ms.handle} />

        {/* ── Choosing ── */}
        {step === 'choosing' && (
          <>
            <div style={ms.title}>Sync Health Data</div>
            <p style={{ ...D.body, marginBottom: 24 }}>Connect your health sources to give the Advisor richer context for nutrition and energy recommendations.</p>

            {/* Apple Health card */}
            <div style={ms.permCard}>
              <div style={ms.permIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2C9.243 2 7 4.243 7 7v1H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-2V7c0-2.757-2.243-5-5-5zm0 2c1.654 0 3 1.346 3 3v1H9V7c0-1.654 1.346-3 3-3z" fill="var(--accent)" opacity=".25"/>
                  <path d="M17 11.5C17 14.538 14.762 17 12 17c-1.266 0-2.426-.476-3.3-1.258A5.5 5.5 0 0 1 17 11.5z" fill="#e05d5d"/>
                  <path d="M12 6c-3.038 0-5.5 2.462-5.5 5.5 0 .64.111 1.254.312 1.824A5.485 5.485 0 0 1 12 11.5a5.48 5.48 0 0 1 3.914 1.634A5.479 5.479 0 0 0 17.5 11.5C17.5 8.462 15.038 6 12 6z" fill="#e05d5d" opacity=".6"/>
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={ms.permName}>Apple Health</div>
                <div style={{ ...D.hint, marginTop: 2 }}>Steps · Sleep · HRV · Resting HR · Active minutes</div>
              </div>
              <button style={ms.allowBtn} onClick={() => setStep('apple-permission')}>Connect</button>
            </div>

            {/* Screen Time card */}
            <div style={ms.permCard}>
              <div style={ms.permIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="5" width="18" height="13" rx="2" stroke="var(--accent)" strokeWidth="1.5" fill="none" opacity=".3"/>
                  <rect x="3" y="5" width="18" height="13" rx="2" fill="var(--accent)" opacity=".08"/>
                  <circle cx="12" cy="11.5" r="3" fill="var(--accent)" opacity=".5"/>
                  <path d="M9 21h6" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" opacity=".5"/>
                  <path d="M12 18v3" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" opacity=".5"/>
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={ms.permName}>Screen Time</div>
                <div style={{ ...D.hint, marginTop: 2 }}>App usage · Daily limits · Focus patterns</div>
              </div>
              <button style={ms.allowBtn} onClick={requestScreenTime}>Connect</button>
            </div>

            <button style={{ ...D.btnGhost, width: '100%', marginTop: 8 }} onClick={onClose}>Not now</button>
          </>
        )}

        {/* ── Apple Health permission prompt ── */}
        {step === 'apple-permission' && (
          <>
            <div style={ms.sysPromptIcon}>
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.42c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.39-1.32 2.76-2.54 3.97zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" fill="#e05d5d"/>
              </svg>
            </div>
            <div style={ms.sysTitle}>"Veggie Tracker" Would Like to Access Your Health Data</div>
            <p style={{ ...D.body, textAlign: 'center', marginBottom: 6 }}>
              This app would like to read your Apple Health export to provide personalised nutrition and energy insights.
            </p>
            <div style={ms.sysDetail}>
              <div style={ms.detailRow}><span>•</span> Steps &amp; active minutes</div>
              <div style={ms.detailRow}><span>•</span> Sleep analysis</div>
              <div style={ms.detailRow}><span>•</span> Heart rate &amp; HRV</div>
            </div>
            <p style={{ ...D.hint, textAlign: 'center', marginBottom: 20 }}>
              Export from <strong>Health → Profile → Export All Health Data</strong>, then upload the <code>export.xml</code> file.
            </p>
            <input ref={fileRef} type="file" accept=".xml" onChange={parseAppleXml} style={{ display: 'none' }} />
            <button style={{ ...D.btnPrimary, width: '100%', marginBottom: 10 }} onClick={() => fileRef.current?.click()}>
              Allow &amp; Choose File
            </button>
            <button style={{ ...D.btnGhost, width: '100%' }} onClick={() => setStep('choosing')}>Cancel</button>
          </>
        )}

        {/* ── Apple import result ── */}
        {step === 'apple-import' && imported && (
          <>
            <div style={{ ...ms.sysPromptIcon, background: 'rgba(21,128,61,0.08)' }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <path d="M5 13l4 4L19 7" stroke="#15803d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div style={ms.sysTitle}>Apple Health Connected</div>
            <p style={{ ...D.body, textAlign: 'center', marginBottom: 16 }}>Your health data has been imported successfully.</p>
            <div style={ms.resultCard}>
              {([['Steps', imported.steps, 'steps'], ['Sleep', imported.sleepHours, 'hrs'], ['HRV', imported.hrv, 'ms'], ['Resting HR', imported.restingHR, 'bpm'], ['Active', imported.activeMinutes, 'min']] as [string, number, string][]).map(([l, v, u]) => (
                <div key={l} style={ms.resultRow}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{l}</span>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{v} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{u}</span></span>
                </div>
              ))}
            </div>
            <button style={{ ...D.btnPrimary, width: '100%', marginTop: 16 }} onClick={onClose}>Done</button>
          </>
        )}

        {/* ── Screen Time permission (system-style) ── */}
        {step === 'screentime-permission' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '12px 0' }}>
            <div style={ms.spinner} />
            <p style={{ ...D.body, textAlign: 'center' }}>Requesting permission…</p>
          </div>
        )}

        {/* ── Screen Time result ── */}
        {step === 'screentime-done' && (
          <>
            <div style={{ ...ms.sysPromptIcon, background: screenTimeGranted ? 'rgba(21,128,61,0.08)' : 'rgba(220,38,38,0.06)' }}>
              {screenTimeGranted ? (
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <path d="M5 13l4 4L19 7" stroke="#15803d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <path d="M12 9v4M12 17h.01" stroke="#dc2626" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="#dc2626" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <div style={ms.sysTitle}>{screenTimeGranted ? 'Screen Time Connected' : 'Permission Needed'}</div>
            <p style={{ ...D.body, textAlign: 'center', marginBottom: 16 }}>
              {screenTimeGranted
                ? 'App usage patterns will be factored into your focus and energy recommendations.'
                : 'Notification access was denied. Screen Time integration works best with notifications enabled — you can update this in Settings.'}
            </p>
            <button style={{ ...D.btnPrimary, width: '100%' }} onClick={onClose}>Done</button>
          </>
        )}

      </div>
    </div>
  );
}

const ms: Record<string, React.CSSProperties> = {
  backdrop:    { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 200, display: 'flex', alignItems: 'flex-end', backdropFilter: 'blur(4px)' },
  sheet:       { background: 'var(--bg, #fafaf8)', width: '100%', maxWidth: 560, margin: '0 auto', padding: '20px 24px 40px', borderRadius: '16px 16px 0 0', display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflowY: 'auto' },
  handle:      { width: 36, height: 4, background: 'rgba(0,0,0,0.12)', borderRadius: 2, margin: '0 auto 20px', flexShrink: 0 },
  title:       { fontSize: 20, fontWeight: 300, letterSpacing: '0.02em', color: 'var(--text-primary)', marginBottom: 8 },
  permCard:    { display: 'flex', alignItems: 'center', gap: 14, padding: '16px', border: '1px solid var(--border)', background: 'var(--surface)', marginBottom: 10 },
  permIcon:    { width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg, #fafaf8)', border: '1px solid var(--border)', borderRadius: 10, flexShrink: 0 },
  permName:    { fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' },
  allowBtn:    { flexShrink: 0, background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 0, padding: '8px 16px', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase' as const, cursor: 'pointer' },
  sysPromptIcon: { width: 72, height: 72, borderRadius: '50%', background: 'rgba(139,115,85,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '8px auto 16px', flexShrink: 0 },
  sysTitle:    { fontSize: 18, fontWeight: 500, color: 'var(--text-primary)', textAlign: 'center' as const, marginBottom: 10 },
  sysDetail:   { background: 'var(--surface)', border: '1px solid var(--border)', padding: '12px 16px', marginBottom: 12, display: 'flex', flexDirection: 'column' as const, gap: 6 },
  detailRow:   { display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-secondary)' },
  resultCard:  { background: 'var(--surface)', border: '1px solid var(--border)', padding: '4px 16px' },
  resultRow:   { display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' },
  spinner:     { width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
};

// ─── Inline progress bar (CarePage stat-card style) ────────────────────────
function StatBar({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) {
  const pct = Math.min(value / (goal || 1), 1);
  return (
    <div style={st.statCard}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={D.label}>{label}</div>
        <div style={{ fontSize: 20, fontWeight: 300, color: 'var(--text-primary)' }}>
          {Math.round(value)}<span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 2 }}>{unit}</span>
        </div>
      </div>
      <div style={st.barBg}>
        <div style={{ ...st.barFill, width: `${pct * 100}%`, background: pct >= 1 ? 'var(--danger)' : color }} />
      </div>
      <div style={{ ...D.hint, textAlign: 'right' }}>/ {goal}{unit}</div>
    </div>
  );
}

// ─── Vegetarian nutrient alerts ─────────────────────────────────────────────
function VegAlerts({ meals }: { meals: LoggedMeal[] }) {
  const hasIron    = meals.some((m) => (m.product.nutrition.iron    ?? 0) > 0);
  const hasB12     = meals.some((m) => (m.product.nutrition.vitaminB12 ?? 0) > 0);
  const hasCalcium = meals.some((m) => (m.product.nutrition.calcium ?? 0) > 0);
  const flags = [
    !hasIron    && { key: 'iron',    label: 'Iron',        tip: 'Try lentils, spinach, or tofu' },
    !hasB12     && { key: 'b12',     label: 'Vitamin B12', tip: 'Consider fortified foods or supplement' },
    !hasCalcium && { key: 'calcium', label: 'Calcium',     tip: 'Dairy, kale, or fortified plant milk' },
  ].filter(Boolean) as { key: string; label: string; tip: string }[];

  if (!flags.length) return null;

  return (
    <div style={st.alertBox}>
      <div style={D.label}>Vegetarian nutrients to watch today</div>
      {flags.map((f) => (
        <div key={f.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
          <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{f.label} not yet logged</span>
          <span style={{ ...D.hint, maxWidth: 200, textAlign: 'right' }}>{f.tip}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Meal row ────────────────────────────────────────────────────────────────
function MealRow({ meal, onRemove }: { meal: LoggedMeal; onRemove: () => void }) {
  const n = meal.product.nutrition;
  const s = meal.servings;
  const time = new Date(meal.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div style={st.mealRow}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>{meal.product.name}</div>
        <div style={{ ...D.hint, marginTop: 2 }}>{time} · {meal.mealType} · ×{s}</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent)' }}>{Math.round(n.calories * s)} kcal</div>
        <div style={D.hint}>P {Math.round(n.protein * s)}g · C {Math.round(n.carbs * s)}g · F {Math.round(n.fat * s)}g</div>
      </div>
      <button style={st.removeBtn} onClick={onRemove}>×</button>
    </div>
  );
}

// ─── Daily Advice Section ─────────────────────────────────────────────────────
function DailyAdviceSection() {
  const profile = useNutritionStore((s) => s.profile);
  const meals   = useNutritionStore(useShallow((s) => s.getTodayMeals()));
  const [advice,  setAdvice]  = useState<AIAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [open,    setOpen]    = useState(false);

  async function generate() {
    if (!profile) return;
    setLoading(true); setError(''); setAdvice(null);
    try {
      const pantry = JSON.parse(localStorage.getItem('veggie_pantry') ?? '[]') as string[];
      setAdvice(await getDailyAdvice(
        meals.map((m) => ({
          name:     m.product.name,
          calories: Math.round(m.product.nutrition.calories * m.servings),
          protein:  Math.round(m.product.nutrition.protein  * m.servings),
          carbs:    Math.round(m.product.nutrition.carbs    * m.servings),
          fat:      Math.round(m.product.nutrition.fat      * m.servings),
        })),
        {
          dietType:           profile.dietType,
          healthGoal:         profile.healthGoal,
          dailyCalories:      profile.dailyCalories,
          allergens:          profile.allergens,
          goalNarrative:      profile.goalNarrative,
          weightGoalInsights: profile.weightGoalInsights ?? null,
        },
        pantry,
      ));
      setOpen(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally    { setLoading(false); }
  }

  if (!hasKimiApiKey()) return null;

  return (
    <section style={st.adviceSection}>
      <div style={st.adviceHeaderRow}>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div style={{ ...D.h3, marginBottom: 4 }}>AI Daily Advice</div>
          <p style={{ ...D.body, margin: 0 }}>Personalised nutrition coaching based on today&apos;s meals.</p>
        </div>
        <button
          style={{ ...D.btnPrimary, whiteSpace: 'nowrap' as const, flexShrink: 0, alignSelf: 'flex-start' }}
          onClick={generate}
          disabled={loading}
        >
          {loading ? 'Analysing…' : advice ? '↺ Refresh' : 'Generate'}
        </button>
      </div>

      {meals.length === 0 && !advice && (
        <p style={{ ...D.body, color: 'var(--text-muted)', paddingBottom: 8 }}>
          Log some meals first to unlock AI coaching.
        </p>
      )}
      {error && (
        <div style={{ background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,.2)', padding: '10px 14px', fontSize: 13, color: 'var(--danger)', marginBottom: 10 }}>
          {error}
        </div>
      )}

      {advice && (
        <>
          {/* Score card */}
          <div style={{ ...D.cardFlat, marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={D.label}>Nutrition score</div>
                <p style={{ ...D.body, marginTop: 6, maxWidth: 360 }}>{advice.summary}</p>
              </div>
              <div style={{
                fontSize: 36, fontWeight: 300, marginLeft: 20, flexShrink: 0,
                color: advice.nutritionScore >= 70 ? 'var(--success)' : advice.nutritionScore >= 50 ? 'var(--warn)' : 'var(--danger)',
              }}>{advice.nutritionScore}</div>
            </div>
          </div>

          {/* Toggle details */}
          <button
            style={{ ...D.btnGhost, width: '100%', marginBottom: 10 }}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Hide details ↑' : 'Show details ↓'}
          </button>

          {open && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {advice.strengths.length > 0 && (
                <div style={D.cardFlat}>
                  <div style={D.label}>What you did well</div>
                  {advice.strengths.map((s, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-secondary)', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--success)' }}>✓</span> {s}
                    </div>
                  ))}
                </div>
              )}
              {advice.improvements.length > 0 && (
                <div style={D.cardFlat}>
                  <div style={D.label}>Improvements</div>
                  {advice.improvements.map((imp, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-secondary)', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--accent)' }}>→</span> {imp}
                    </div>
                  ))}
                </div>
              )}
              {advice.quickSwaps.length > 0 && (
                <div style={D.cardFlat}>
                  <div style={D.label}>Quick swaps</div>
                  {advice.quickSwaps.map((sw, i) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                        <span style={{ color: 'var(--danger)', textDecoration: 'line-through' }}>{sw.current}</span>
                        <span style={{ color: 'var(--text-muted)' }}>→</span>
                        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{sw.swap}</span>
                      </div>
                      <div style={D.hint}>{sw.benefit}</div>
                    </div>
                  ))}
                </div>
              )}
              {advice.recipes.length > 0 && (
                <div style={D.cardFlat}>
                  <div style={D.label}>Recipes to try</div>
                  {advice.recipes.map((r, i) => (
                    <div key={i} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none', paddingTop: i > 0 ? 12 : 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 14, fontWeight: 500 }}>{r.name}</span>
                        <span style={{ fontSize: 10, border: '1px solid var(--border-md)', padding: '2px 8px', letterSpacing: '0.08em', textTransform: 'uppercase' as const, color: 'var(--text-muted)' }}>{r.difficulty}</span>
                      </div>
                      <p style={{ ...D.body, marginTop: 4 }}>{r.why}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                        {r.keyIngredients.map((ing) => (
                          <span key={ing} style={{ fontSize: 10, background: 'rgba(0,0,0,.04)', border: '1px solid var(--border)', padding: '2px 8px' }}>{ing}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────
export default function InsightsPage() {
  const profile    = useNutritionStore((s) => s.profile);
  const totals     = useNutritionStore(useShallow((s) => s.getTodayTotals()));
  const meals      = useNutritionStore(useShallow((s) => s.getTodayMeals()));
  const logs       = useNutritionStore((s) => s.logs);
  const removeMeal = useNutritionStore((s) => s.removeMeal);
  const [tab, setTab]           = useState<'overview' | 'charts' | 'meals'>('overview');
  const [syncOpen, setSyncOpen] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const containerRef            = useRef<HTMLDivElement>(null);
  const healthSnap              = loadHealthSnap();

  if (!profile) return null;

  const today   = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const calPct  = Math.min(totals.calories / profile.dailyCalories, 1);
  const reached = totals.calories >= profile.dailyCalories;
  const calMsg  = reached
    ? 'Daily goal reached 🌿'
    : calPct >= 0.9
    ? 'Almost there!'
    : calPct >= 0.5
    ? 'Great progress today'
    : 'Keep nourishing yourself';

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = containerRef.current?.getBoundingClientRect();
    if (!r) return;
    setMousePos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  }

  return (
    <div ref={containerRef} style={st.pageWrap} onMouseMove={handleMouseMove}>
      {/* NutriFix header */}
      <PageHeader title={today} sub={calMsg} />

      {/* Prism gradient */}
      <div style={D.prism(mousePos.x, mousePos.y)} />
      <div style={st.prismOverlay} />

      <div style={st.content}>
        {/* Sub-header row */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <h2 style={{ ...D.h1, margin: 0 }}>Today's Nutrition</h2>
            <button style={st.syncBtn} onClick={() => setSyncOpen(true)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ marginRight: 5, flexShrink: 0 }}>
                <path d="M4 12a8 8 0 0 1 14.93-4H15v2h6V4h-2v2.55A10 10 0 1 0 22 12h-2a8 8 0 0 1-8 8 8 8 0 0 1-8-8z" fill="currentColor"/>
              </svg>
              {healthSnap ? 'Health synced' : 'Sync health'}
            </button>
          </div>
          <p style={{ ...D.body, marginTop: 4 }}>Track your nutrition and its impact on your wellbeing.</p>
        </div>

        {/* Macro stat cards — shown FIRST */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 16 }}>
          <StatBar label="Protein"  value={totals.protein} goal={profile.dailyProtein} unit="g" color="#1f3b2f" />
          <StatBar label="Carbs"    value={totals.carbs}   goal={profile.dailyCarbs}   unit="g" color="#2d5440" />
          <StatBar label="Fat"      value={totals.fat}     goal={profile.dailyFat}     unit="g" color="#4ade80" />
          <StatBar label="Fiber"    value={totals.fiber}   goal={profile.dailyFiber}   unit="g" color="#059669" />
        </div>

        {/* Veg alerts */}
        <VegAlerts meals={meals} />

        {/* Calorie progress — below macros, positive framing */}
        <div style={{ ...D.cardFlat, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <div style={D.label}>Energy today</div>
            <div style={{ ...D.hint, color: reached ? 'var(--success)' : 'var(--text-muted)' }}>{calMsg}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
            <span style={{ fontSize: 32, fontWeight: 300, color: 'var(--text-primary)' }}>
              {Math.round(totals.calories).toLocaleString()}
            </span>
            <span style={{ ...D.hint }}>kcal · goal {profile.dailyCalories.toLocaleString()} kcal</span>
          </div>
          {/* Progress bar — celebratory amber when over, accent otherwise */}
          <div style={st.barBg}>
            <div style={{
              ...st.barFill,
              width: `${calPct * 100}%`,
              background: reached ? 'var(--success, #22c55e)' : 'var(--accent)',
              transition: 'width .6s ease',
            }} />
          </div>
          <div style={{ ...D.hint, marginTop: 6, textAlign: 'right' }}>
            {Math.round(calPct * 100)}% of daily goal
          </div>
        </div>

        {/* Tabs */}
        <div style={D.tabStrip}>
          <button style={D.tabBtn(tab === 'overview')} onClick={() => setTab('overview')}>Overview</button>
          <button style={D.tabBtn(tab === 'charts')}   onClick={() => setTab('charts')}>Charts</button>
          <button style={D.tabBtn(tab === 'meals')}    onClick={() => setTab('meals')}>Meals ({meals.length})</button>
        </div>

        {/* Charts tab */}
        {tab === 'charts' && (
          <WeeklyNutritionCharts
            logs={logs}
            dailyCalorieGoal={profile.dailyCalories}
            dailyProteinGoal={profile.dailyProtein}
            dailyCarbsGoal={profile.dailyCarbs}
          />
        )}

        {tab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {[
              { label: 'Meals logged',  value: meals.length,              unit: '' },
              { label: 'Avg per meal',  value: meals.length ? Math.round(totals.calories / meals.length) : 0, unit: ' kcal' },
              { label: 'Protein share', value: totals.calories ? Math.round((totals.protein * 4 / totals.calories) * 100) : 0, unit: '%' },
              { label: 'Fiber intake',  value: Math.round(totals.fiber), unit: 'g' },
            ].map((stat) => (
              <div key={stat.label} style={D.cardFlat}>
                <div style={D.label}>{stat.label}</div>
                <div style={{ fontSize: 28, fontWeight: 300, color: 'var(--text-primary)', marginTop: 4 }}>
                  {stat.value}<span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{stat.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'meals' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {meals.length === 0 && (
              <div style={{ ...D.body, textAlign: 'center', padding: '40px 0' }}>No meals logged yet. Head to Log Food to add your first entry.</div>
            )}
            {[...meals].reverse().map((m) => (
              <MealRow key={m.id} meal={m} onRemove={() => removeMeal(new Date().toISOString().slice(0, 10), m.id)} />
            ))}
          </div>
        )}

        <DailyAdviceSection />
      </div>

      {syncOpen && <HealthSyncModal onClose={() => setSyncOpen(false)} />}
    </div>
  );
}

const st: Record<string, React.CSSProperties> = {
  pageWrap:     { minHeight: '100vh', background: 'var(--bg)', position: 'relative', overflow: 'hidden' },
  prismOverlay: { pointerEvents: 'none', position: 'absolute', inset: 0, background: 'linear-gradient(to bottom,rgba(255,255,255,.7) 0%,rgba(245,245,240,.55) 50%,rgba(245,245,240,.8) 100%)' },
  content:      {
    position:  'relative',
    zIndex:    1,
    padding:   '24px 24px max(112px, calc(88px + env(safe-area-inset-bottom, 0px)))',
    maxWidth:  700,
    margin:    '0 auto',
    boxSizing: 'border-box',
  },
  adviceSection: {
    marginTop:    28,
    paddingTop:   24,
    borderTop:    '1px solid var(--border)',
  },
  adviceHeaderRow: {
    display:         'flex',
    flexWrap:        'wrap',
    alignItems:      'flex-start',
    justifyContent:  'space-between',
    gap:             '14px 16px',
    marginBottom:    14,
  },
  statCard:     { ...D.cardFlat, display: 'flex', flexDirection: 'column', gap: 6 },
  barBg:        { background: 'rgba(0,0,0,0.06)', borderRadius: 2, height: 4, overflow: 'hidden' },
  barFill:      { height: '100%', borderRadius: 2, transition: 'width .5s ease' },
  alertBox:     { background: 'rgba(217,119,6,0.05)', border: '1px solid rgba(217,119,6,0.20)', padding: '14px 16px', marginBottom: 20 },
  mealRow:      { display: 'flex', gap: 12, alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' },
  removeBtn:    { background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, padding: '0 4px', flexShrink: 0 },
  syncBtn:      { display: 'flex', alignItems: 'center', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '7px 12px', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase' as const, cursor: 'pointer', whiteSpace: 'nowrap' as const },
};
