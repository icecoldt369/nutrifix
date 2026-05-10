import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNutritionStore } from '../store/nutritionStore';
import { D } from '../design';
import type { VegetarianType, HealthGoal, UserProfile } from '../types';
import { analyzeGoalNarrative, hasKimiApiKey } from '../services/kimiGoalService';

const DIET_OPTIONS: { value: VegetarianType; emoji: string; label: string; desc: string }[] = [
  { value: 'vegan',                emoji: '🌱', label: 'Vegan',        desc: 'No animal products' },
  { value: 'lacto-vegetarian',     emoji: '🥛', label: 'Lacto',        desc: 'Dairy OK, no eggs' },
  { value: 'ovo-vegetarian',       emoji: '🥚', label: 'Ovo',          desc: 'Eggs OK, no dairy' },
  { value: 'lacto-ovo-vegetarian', emoji: '🧀', label: 'Lacto-Ovo',    desc: 'Dairy + eggs OK' },
  { value: 'pescatarian',          emoji: '🐟', label: 'Pescatarian',  desc: 'Fish OK' },
];

const GOAL_OPTIONS: { value: HealthGoal; emoji: string; label: string; calories: number }[] = [
  { value: 'weight-loss',    emoji: '⚖️',  label: 'Weight Loss',    calories: 1600 },
  { value: 'muscle-gain',    emoji: '💪',  label: 'Muscle Gain',    calories: 2500 },
  { value: 'general-health', emoji: '🌿', label: 'General Health', calories: 2000 },
  { value: 'energy-boost',   emoji: '⚡',  label: 'Energy Boost',  calories: 2200 },
];

const ALLERGENS = [
  { id: 'gluten',    label: 'Gluten'     },
  { id: 'nuts',      label: 'Tree Nuts'  },
  { id: 'peanuts',   label: 'Peanuts'    },
  { id: 'soy',       label: 'Soy'        },
  { id: 'sesame',    label: 'Sesame'     },
  { id: 'sulphites', label: 'Sulphites'  },
];

function macros(goal: HealthGoal, cal: number) {
  const splits: Record<HealthGoal, { p: number; c: number; f: number }> = {
    'weight-loss':    { p: .35, c: .40, f: .25 },
    'muscle-gain':    { p: .30, c: .45, f: .25 },
    'general-health': { p: .25, c: .50, f: .25 },
    'energy-boost':   { p: .20, c: .55, f: .25 },
  };
  const sp = splits[goal];
  return {
    protein: Math.round(cal * sp.p / 4),
    carbs:   Math.round(cal * sp.c / 4),
    fat:     Math.round(cal * sp.f / 9),
    fiber:   25,
  };
}

export default function OnboardingPage() {
  const navigate   = useNavigate();
  const setProfile = useNutritionStore((s) => s.setProfile);

  const [step, setStep]           = useState(0);
  const [name, setName]           = useState('');
  const [diet, setDiet]           = useState<VegetarianType | null>(null);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [noAllergies, setNoAllergies] = useState(false);
  const [goal, setGoal]           = useState<HealthGoal | null>(null);
  const [goalText, setGoalText]   = useState('');
  const [kimiLoading, setKimiLoading] = useState(false);

  function toggleAllergen(id: string) {
    setNoAllergies(false);
    setAllergens((p) => p.includes(id) ? p.filter((a) => a !== id) : [...p, id]);
  }

  function selectNoAllergies() {
    setAllergens([]);
    setNoAllergies(true);
  }

  async function finish() {
    if (!diet || !goal) return;
    const g = GOAL_OPTIONS.find((x) => x.value === goal)!;
    const m = macros(goal, g.calories);
    const profile: UserProfile = {
      name, dietType: diet!, allergens,
      healthGoal: goal,
      dailyCalories: g.calories,
      dailyProtein: m.protein, dailyCarbs: m.carbs,
      dailyFat: m.fat, dailyFiber: m.fiber,
      goalNarrative: goalText.trim() || undefined,
    };
    if (goalText.trim().length >= 12 && hasKimiApiKey()) {
      setKimiLoading(true);
      try { profile.weightGoalInsights = await analyzeGoalNarrative(goalText.trim()); }
      catch { /* non-fatal */ }
      finally { setKimiLoading(false); }
    }
    setProfile(profile);
    navigate('/insights');
  }

  return (
    <div style={s.outer}>
      {/* Splash header */}
      <div style={s.splash}>
        <div style={s.logo}>
          <svg width="44" height="44" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="16" fill="rgba(255,255,255,0.15)" />
            <path d="M12 17c0-8 5-12 12-12-1 8-5 12-12 12zm0 0c3-3 6-5 9-9"
                  stroke="#cfe6cf" strokeWidth="2.5" fill="none"
                  strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={s.wordmark}>nutrifix</span>
        </div>
        <p style={s.tagline}>Smart nutrition for plant-based living</p>
      </div>

      {/* Step dots */}
      <div style={s.dots}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{
            width: i === step ? 20 : 6, height: 6, borderRadius: 3,
            background: i === step ? '#fff' : 'rgba(255,255,255,0.35)',
            transition: 'all 0.3s',
          }} />
        ))}
      </div>

      {/* Card area */}
      <div style={s.cardArea}>

        {/* Step 0 — Name */}
        {step === 0 && (
          <div style={s.card}>
            <div style={s.stepLabel}>Welcome</div>
            <h2 style={D.h1}>What should we call you?</h2>
            <p style={{ ...D.body, marginTop: 6 }}>Let's personalise your nutrition journey.</p>
            <div style={{ marginTop: 24 }}>
              <div style={D.label}>Your name</div>
              <input
                style={{ ...D.input, marginTop: 8 }}
                placeholder="e.g. Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep(1)}
                autoFocus
              />
            </div>
            <button
              style={{ ...D.btnPrimary, marginTop: 24, opacity: name.trim() ? 1 : 0.4 }}
              disabled={!name.trim()}
              onClick={() => setStep(1)}
            >
              Get started →
            </button>
          </div>
        )}

        {/* Step 1 — Diet */}
        {step === 1 && (
          <div style={s.card}>
            <div style={s.stepLabel}>Step 1 of 3</div>
            <h2 style={D.h1}>Your diet style</h2>
            <p style={{ ...D.body, marginTop: 6 }}>We'll tailor guidance and allergen alerts to your approach.</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 22 }}>
              {DIET_OPTIONS.map((o) => (
                <button key={o.value} style={{
                  ...s.optBtn,
                  borderColor:  diet === o.value ? 'var(--accent)' : 'var(--border-md)',
                  background:   diet === o.value ? 'var(--accent-light)' : 'var(--surface)',
                }} onClick={() => setDiet(diet === o.value ? null : o.value)}>
                  <span style={{ fontSize: 26 }}>{o.emoji}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{o.label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3 }}>{o.desc}</span>
                </button>
              ))}
            </div>
            <div style={s.navRow}>
              <button style={{ ...D.btnGhost, flex: 0, padding: '12px 20px' }} onClick={() => setStep(0)}>← Back</button>
              <button style={{ ...D.btnPrimary, flex: 1, marginLeft: 10, opacity: diet ? 1 : 0.4 }}
                      disabled={!diet} onClick={() => setStep(2)}>Next →</button>
            </div>
          </div>
        )}

        {/* Step 2 — Allergens */}
        {step === 2 && (
          <div style={s.card}>
            <div style={s.stepLabel}>Step 2 of 3</div>
            <h2 style={D.h1}>Any allergens?</h2>
            <p style={{ ...D.body, marginTop: 6 }}>We'll flag these on every scanned product.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 22 }}>
              <button style={{ ...s.chip, ...(noAllergies ? s.chipNone : {}) }} onClick={selectNoAllergies}>
                ✓ No known allergies
              </button>
              {ALLERGENS.map((a) => (
                <button key={a.id}
                        style={{ ...s.chip, ...(allergens.includes(a.id) ? s.chipActive : {}) }}
                        onClick={() => toggleAllergen(a.id)}>
                  {a.label}
                </button>
              ))}
            </div>
            <p style={{ ...D.caption, marginTop: 10 }}>Tap all that apply. "No known allergies" clears all.</p>
            <div style={s.navRow}>
              <button style={{ ...D.btnGhost, flex: 0, padding: '12px 20px' }} onClick={() => setStep(1)}>← Back</button>
              <button style={{ ...D.btnPrimary, flex: 1, marginLeft: 10 }} onClick={() => setStep(3)}>Next →</button>
            </div>
          </div>
        )}

        {/* Step 3 — Goal */}
        {step === 3 && (
          <div style={s.card}>
            <div style={s.stepLabel}>Step 3 of 3</div>
            <h2 style={D.h1}>Your health goal</h2>
            <p style={{ ...D.body, marginTop: 6 }}>Pick a category to set daily targets, then describe your goal in your own words.</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 22 }}>
              {GOAL_OPTIONS.map((g) => (
                <button key={g.value} style={{
                  ...s.optBtn,
                  borderColor: goal === g.value ? 'var(--accent)' : 'var(--border-md)',
                  background:  goal === g.value ? 'var(--accent-light)' : 'var(--surface)',
                  padding: '18px 12px',
                }} onClick={() => setGoal(goal === g.value ? null : g.value)}>
                  <span style={{ fontSize: 28 }}>{g.emoji}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{g.label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.calories} kcal/day</span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: 20 }}>
              <div style={D.label}>Describe your goal (optional)</div>
              <p style={{ ...D.caption, margin: '4px 0 8px' }}>
                {hasKimiApiKey()
                  ? 'AI will analyse your tone and help the Advisor personalise advice.'
                  : 'Your narrative will be saved. Add a Moonshot key in Settings to enable AI analysis.'}
              </p>
              <textarea
                style={{ ...D.textarea, minHeight: 90 }}
                rows={3}
                placeholder="e.g. I want to build lean muscle and improve my energy levels…"
                value={goalText}
                onChange={(e) => setGoalText(e.target.value)}
              />
              {hasKimiApiKey() && goalText.trim().length >= 12 && (
                <p style={{ ...D.caption, color: 'var(--accent)', marginTop: 4 }}>✨ AI will analyse your goal when you start tracking.</p>
              )}
            </div>
            <div style={s.navRow}>
              <button style={{ ...D.btnGhost, flex: 0, padding: '12px 20px' }} onClick={() => setStep(2)}>← Back</button>
              <button
                style={{ ...D.btnPrimary, flex: 1, marginLeft: 10, opacity: goal ? 1 : 0.4 }}
                disabled={kimiLoading || !goal}
                onClick={finish}
              >
                {kimiLoading ? 'Analysing…' : 'Start tracking →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  outer: {
    minHeight:      '100dvh',
    background:     '#1f3b2f',
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
  },
  splash: {
    paddingTop:     'max(52px, calc(env(safe-area-inset-top) + 40px))',
    paddingBottom:  32,
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    gap:            10,
  },
  logo: {
    display:    'flex',
    alignItems: 'center',
    gap:        12,
  },
  wordmark: {
    fontFamily:    "'Instrument Serif', Georgia, serif",
    fontStyle:     'italic',
    fontSize:      36,
    color:         '#fff',
    letterSpacing: '-0.5px',
    lineHeight:    1,
  },
  tagline: {
    fontSize:   14,
    color:      'rgba(255,255,255,0.65)',
    fontWeight: 500,
    textAlign:  'center',
  },
  dots: {
    display:     'flex',
    gap:         6,
    alignItems:  'center',
    marginBottom: 24,
  },
  cardArea: {
    width:   '100%',
    maxWidth: 480,
    padding:  '0 16px 40px',
    flex:     1,
  },
  card: {
    background:   '#fff',
    borderRadius: 24,
    padding:      '28px 24px',
    boxShadow:    '0 8px 40px rgba(0,0,0,0.18)',
    animation:    'fadeUp 0.3s ease both',
  },
  stepLabel: {
    fontSize:      11,
    fontWeight:    700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color:         '#059669',
    marginBottom:  10,
  },
  optBtn: {
    display:       'flex',
    flexDirection: 'column',
    alignItems:    'center',
    gap:           4,
    padding:       '16px 12px',
    border:        '2px solid',
    borderRadius:  14,
    cursor:        'pointer',
    textAlign:     'center',
    transition:    'border-color 0.15s, background 0.15s',
    background:    'var(--surface)',
  },
  chip: {
    background:   'transparent',
    border:       '1.5px solid var(--border-md)',
    borderRadius: 20,
    padding:      '7px 15px',
    fontSize:     13,
    fontWeight:   500,
    cursor:       'pointer',
    transition:   'all 0.15s',
    fontFamily:   'inherit',
    color:        'var(--text-primary)',
  },
  chipActive: {
    borderColor: 'var(--accent)',
    background:  'var(--accent-light)',
    color:       'var(--accent)',
    fontWeight:  700,
  },
  chipNone: {
    borderColor: '#059669',
    background:  'rgba(5,150,105,0.09)',
    color:       '#059669',
    fontWeight:  700,
  },
  navRow: {
    display:        'flex',
    justifyContent: 'space-between',
    marginTop:      28,
    alignItems:     'center',
  },
};
