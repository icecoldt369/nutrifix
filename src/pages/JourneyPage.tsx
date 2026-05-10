import { useState, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useNutritionStore } from '../store/nutritionStore';
import { analyzeGoalNarrative, hasKimiApiKey } from '../services/kimiGoalService';
import { recommendMeals } from '../services/mealAdvisorService';
import type { MealAdvisorResult, MealGoal, EnergyLevel } from '../services/mealAdvisorService';
import type { WeightGoalInsights, GoalSentiment } from '../types/journeyGoal';
import type { HealthGoal } from '../types';
import { Link } from 'react-router-dom';

const SENTIMENT_STYLE: Record<
  GoalSentiment,
  { label: string; color: string; bg: string }
> = {
  hopeful:     { label: 'Hopeful',     color: '#4ade80', bg: '#14532d44' },
  motivated:   { label: 'Motivated',   color: '#22d3ee', bg: '#164e6344' },
  neutral:     { label: 'Neutral',     color: '#94a3b8', bg: '#33415544' },
  uncertain:   { label: 'Uncertain',   color: '#fbbf24', bg: '#78350f44' },
  anxious:     { label: 'Anxious',     color: '#fb923c', bg: '#7c2d1244' },
  frustrated:  { label: 'Frustrated',  color: '#f87171', bg: '#7f1d1d44' },
};

// ─── Map user's health goal → meal goals ─────────────────────────────────────
const GOAL_MAP: Record<HealthGoal, MealGoal[]> = {
  'weight-loss':    ['low-calorie', 'high-fiber', 'vegetarian'],
  'muscle-gain':    ['high-protein', 'vegetarian'],
  'general-health': ['high-fiber', 'vegetarian'],
  'energy-boost':   ['high-protein', 'iron-boost'],
};

// ─── Severity colour ─────────────────────────────────────────────────────────
const SEVERITY_COLOR: Record<string, string> = {
  mild:     '#fbbf24',
  moderate: '#fb923c',
  high:     '#f87171',
};

// ─── Dietary Plan Insights section ───────────────────────────────────────────
function DietaryPlanInsights() {
  const profile           = useNutritionStore((s) => s.profile);
  const inventory         = useNutritionStore((s) => s.ingredientInventory);
  const lifestyle         = useNutritionStore((s) => s.lifestyleProfile);
  const todayMeals        = useNutritionStore(useShallow((s) => s.getTodayMeals()));
  const recordSession     = useNutritionStore((s) => s.recordMealAdvisorSession);

  const [result,  setResult]  = useState<MealAdvisorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  if (!profile) return null;

  // Derive ingredient list — inventory first, fall back to today's meal names
  const ingredients: string[] = inventory.items.length > 0
    ? inventory.items
    : todayMeals.map((m) => m.product.name);

  const goals: MealGoal[]       = GOAL_MAP[profile.healthGoal] ?? ['vegetarian'];
  const energyLevel: EnergyLevel = lifestyle.lastEnergyLevel ?? 'medium';

  async function generate() {
    setLoading(true);
    setError('');
    try {
      const res = await recommendMeals({
        ingredients,
        goals,
        energyLevel,
        preferredFoods: lifestyle.preferredFoods.slice(0, 10),
      });
      setResult(res);
      recordSession({ goals, energyLevel });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={s.card}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Dietary plan insights</div>
          <p style={{ ...s.hint, margin: 0 }}>
            AI analyses your goals &amp; available ingredients and gives personalised recommendations.
          </p>
        </div>
        <button
          style={{
            ...s.btnSecondary,
            flex: 'none',
            opacity: hasKimiApiKey() ? 1 : 0.45,
            fontSize: 13,
            padding: '9px 14px',
          }}
          disabled={!hasKimiApiKey() || loading}
          onClick={generate}
        >
          {loading ? 'Analysing…' : result ? '↺ Refresh' : '✨ Get AI recommendations'}
        </button>
      </div>

      {/* Context chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {goals.map((g) => (
          <span key={g} style={s.chip}>{g.replace(/-/g, ' ')}</span>
        ))}
        <span style={{ ...s.chip, background: '#1e3a5f44', borderColor: '#3b82f644', color: '#93c5fd' }}>
          energy: {energyLevel}
        </span>
        {ingredients.length > 0 && (
          <span style={{ ...s.chip, background: '#1f3b2f44', borderColor: '#4ade8044', color: '#4ade80' }}>
            {ingredients.length} ingredient{ingredients.length !== 1 ? 's' : ''} available
          </span>
        )}
      </div>

      {!hasKimiApiKey() && (
        <p style={{ ...s.hint, color: '#fbbf24', margin: 0 }}>
          Set <code style={{ fontSize: 11 }}>MOONSHOT_API_KEY</code> in <strong>.env</strong> or add it in{' '}
          <Link to="/settings" style={{ color: '#4ade80' }}>Settings</Link> to unlock.
        </p>
      )}

      {error && <div style={s.error}>{error}</div>}

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>

          {/* Personalised note */}
          <div style={s.noteBox}>
            <span style={{ fontSize: 16, marginRight: 8 }}>💬</span>
            <span style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.55 }}>{result.personalizedNote}</span>
          </div>

          {/* Nutritional gaps */}
          {result.nutritionalGaps.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Nutritional gaps
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {result.nutritionalGaps.map((gap, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: `${SEVERITY_COLOR[gap.severity]}22`,
                      border: `1px solid ${SEVERITY_COLOR[gap.severity]}55`,
                      color: SEVERITY_COLOR[gap.severity],
                      flexShrink: 0,
                      marginTop: 2,
                    }}>
                      {gap.severity}
                    </span>
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>{gap.nutrient}: </span>
                      <span style={{ fontSize: 13, color: '#94a3b8' }}>{gap.suggestion}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Meal recommendations */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Recommended meals
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.recommendations.map((meal, i) => {
                const isOpen = openIdx === i;
                return (
                  <div key={i} style={s.mealCard}>
                    {/* Meal header */}
                    <button
                      style={s.mealHeader}
                      onClick={() => setOpenIdx(isOpen ? null : i)}
                    >
                      <span style={{ fontSize: 22, flexShrink: 0 }}>{meal.emoji}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9' }}>{meal.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          {meal.prepTime} min · {meal.calories} kcal · {meal.protein}g protein
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                        <div style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: meal.convenienceScore >= 8 ? '#14532d44' : '#1e3a5f44',
                          border: `1px solid ${meal.convenienceScore >= 8 ? '#4ade8055' : '#3b82f655'}`,
                          color: meal.convenienceScore >= 8 ? '#4ade80' : '#93c5fd',
                        }}>
                          ease {meal.convenienceScore}/10
                        </div>
                        <span style={{ fontSize: 12, color: '#475569' }}>{isOpen ? '↑' : '↓'}</span>
                      </div>
                    </button>

                    {/* Expanded details */}
                    {isOpen && (
                      <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p style={{ fontSize: 13, color: '#94a3b8', margin: 0, lineHeight: 1.55 }}>
                          {meal.nutritionalReasoning}
                        </p>
                        <p style={{ fontSize: 12, color: '#4ade80', margin: 0 }}>
                          {meal.goalAlignment}
                        </p>

                        {/* Steps */}
                        {meal.quickSteps.length > 0 && (
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Steps</div>
                            <ol style={{ margin: 0, paddingLeft: 18, color: '#cbd5e1', fontSize: 13, lineHeight: 1.6 }}>
                              {meal.quickSteps.map((step, si) => <li key={si}>{step}</li>)}
                            </ol>
                          </div>
                        )}

                        {/* Missing ingredients */}
                        {meal.missingIngredients.length > 0 && (
                          <div style={{ background: '#78350f22', border: '1px solid #f59e0b33', borderRadius: 8, padding: '8px 12px' }}>
                            <div style={{ fontSize: 11, fontWeight: 600, color: '#fbbf24', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Need to grab</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                              {meal.missingIngredients.map((item) => (
                                <span key={item} style={{ fontSize: 11, background: '#fbbf2411', border: '1px solid #fbbf2433', padding: '2px 8px', borderRadius: 999, color: '#fbbf24' }}>{item}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shopping list */}
          {result.shoppingList.length > 0 && (
            <div style={s.shopBox}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Shopping list
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {result.shoppingList.map((item) => (
                  <span key={item} style={{ ...s.chip, background: '#1f3b2f44', borderColor: '#4ade8044', color: '#86efac' }}>
                    + {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function JourneyPage() {
  const profile      = useNutritionStore((s) => s.profile);
  const patchProfile = useNutritionStore((s) => s.patchProfile);

  const [text, setText] = useState('');
  const [insights, setInsights] = useState<WeightGoalInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setText(profile.goalNarrative ?? '');
    setInsights(profile.weightGoalInsights ?? null);
  }, [profile]);

  async function runAnalysis() {
    setError('');
    setLoading(true);
    try {
      const result = await analyzeGoalNarrative(text);
      setInsights(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  }

  function saveJourney() {
    if (!profile) return;
    const trimmed = text.trim();
    patchProfile({
      goalNarrative: trimmed || undefined,
      weightGoalInsights: trimmed ? insights : undefined,
    });
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
  }

  if (!profile) return null;

  const sentimentUi = insights ? SENTIMENT_STYLE[insights.sentiment] : null;

  return (
    <div style={s.container}>
      <h2 style={s.heading}>🛤️ Your journey</h2>
      <p style={s.lead}>
        Describe your weight or eating goal in your own words. AI summarises it and reads the emotional tone so the Advisor can match your pace and style.
      </p>

      {!hasKimiApiKey() && (
        <div style={s.warn}>
          <strong>AI key missing.</strong>{' '}
          Set <code style={{ fontSize: 12 }}>MOONSHOT_API_KEY</code> in <strong>.env</strong> and restart the server.
        </div>
      )}

      <div style={s.card}>
        <label style={s.label}>What are you working toward?</label>
        <textarea
          style={s.textarea}
          rows={9}
          placeholder="Example: I've tried cutting calories before but I burnout. I'd like to lose about 8kg steadily without feeling deprived on a vegetarian diet…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div style={s.actions}>
          <button
            style={{ ...s.btnSecondary, opacity: hasKimiApiKey() && text.trim().length >= 12 ? 1 : 0.45 }}
            type="button"
          disabled={!hasKimiApiKey() || text.trim().length < 12 || loading}
          onClick={runAnalysis}
        >
          {loading ? 'Analysing…' : '✨ Analyse & summarise'}
          </button>
          <button
            style={{
              ...s.btnPrimary,
              opacity:
                text.trim().length >= 1 || insights || !!profile.goalNarrative ? 1 : 0.45,
            }}
            type="button"
            disabled={
              loading
              || (
                text.trim().length < 1
                && !insights
                && !profile.goalNarrative
              )
            }
            onClick={saveJourney}
          >
            {savedFlash ? '✓ Saved' : 'Save journey'}
          </button>
        </div>
        <p style={s.hint}>
          Save stores your words and latest AI insights on this device. The Advisor uses them when generating recommendations.
        </p>
      </div>

      {error && <div style={s.error}>{error}</div>}

      {insights && sentimentUi && (
        <div style={s.card}>
          <div style={s.summaryHeader}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>AI snapshot</span>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
                color: sentimentUi.color,
                background: sentimentUi.bg,
                border: `1px solid ${sentimentUi.color}66`,
              }}
            >
              {sentimentUi.label} · {(insights.sentimentConfidence * 100).toFixed(0)}% conf.
            </span>
          </div>
          <p style={s.summaryText}>{insights.summary}</p>
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>Coach tailoring hints</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: '#cbd5e1', fontSize: 14, lineHeight: 1.55 }}>
            {insights.tailoringHints.map((h: string, i: number) => (
              <li key={i} style={{ marginBottom: 4 }}>{h}</li>
            ))}
          </ul>
          <div style={s.smallMeta}>Updated {new Date(insights.analyzedAt).toLocaleString()}</div>
        </div>
      )}

      <DietaryPlanInsights />
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  container: {
    padding: '20px 16px 100px',
    maxWidth: 620,
    margin: '0 auto',
    color: '#f1f5f9',
    fontFamily: "'Inter', sans-serif",
  },
  heading: { fontSize: 22, fontWeight: 700, marginBottom: 8 },
  lead: {
    fontSize: 14,
    color: '#94a3b8',
    lineHeight: 1.6,
    marginTop: 0,
    marginBottom: 18,
  },
  warn: {
    background: '#78350f33',
    border: '1px solid #f59e0b55',
    color: '#fbbf24',
    borderRadius: 12,
    padding: '12px 14px',
    fontSize: 13,
    marginBottom: 16,
  },
  card: {
    background: '#1e293b',
    borderRadius: 18,
    padding: '20px',
    marginBottom: 14,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    border: '1px solid #33415588',
  },
  label: { fontSize: 13, fontWeight: 600, color: '#94a3b8' },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    resize: 'vertical' as const,
    minHeight: 160,
    background: '#0f172a',
    border: '1.5px solid #334155',
    borderRadius: 12,
    padding: '14px',
    color: '#f1f5f9',
    fontSize: 15,
    lineHeight: 1.5,
    fontFamily: "'Inter', sans-serif",
    outline: 'none',
  },
  actions: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 },
  btnPrimary: {
    flex: '1 1 140px',
    background: 'linear-gradient(135deg, #4ade80, #22c55e)',
    color: '#0f172a',
    fontWeight: 700,
    fontSize: 14,
    border: 'none',
    borderRadius: 12,
    padding: '12px 16px',
    cursor: 'pointer',
  },
  btnSecondary: {
    flex: '1 1 180px',
    background: '#0f172a',
    border: '1.5px solid #4ade8066',
    color: '#4ade80',
    fontWeight: 700,
    fontSize: 14,
    borderRadius: 12,
    padding: '12px 16px',
    cursor: 'pointer',
  },
  hint: { fontSize: 11, color: '#64748b', margin: '4px 0 0', lineHeight: 1.45 },
  error: {
    background: '#7f1d1d33',
    border: '1px solid #f8717155',
    color: '#f87171',
    borderRadius: 12,
    padding: '12px 14px',
    fontSize: 13,
  },
  summaryHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  summaryText: { fontSize: 14, color: '#e2e8f0', lineHeight: 1.6, margin: '10px 0 14px' },
  smallMeta: { fontSize: 11, color: '#64748b', marginTop: 14 },
  chip: {
    fontSize: 11,
    fontWeight: 600,
    padding: '3px 9px',
    borderRadius: 999,
    background: '#33415544',
    border: '1px solid #47556944',
    color: '#94a3b8',
  } as React.CSSProperties,
  noteBox: {
    display: 'flex',
    gap: 8,
    alignItems: 'flex-start',
    background: '#14532d22',
    border: '1px solid #4ade8033',
    borderRadius: 12,
    padding: '12px 14px',
  } as React.CSSProperties,
  mealCard: {
    background: '#0f172a',
    border: '1px solid #33415588',
    borderRadius: 14,
    overflow: 'hidden',
  } as React.CSSProperties,
  mealHeader: {
    width: '100%',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 14px',
    textAlign: 'left' as const,
  } as React.CSSProperties,
  shopBox: {
    background: '#1f3b2f22',
    border: '1px solid #4ade8033',
    borderRadius: 12,
    padding: '12px 14px',
  } as React.CSSProperties,
};
