import { useState, useRef } from 'react';
import {
  analyseFridgePhoto,
  parseReceiptImage,
  type FridgeInventory,
  type ParsedReceipt,
  hasKimiApiKey,
} from '../services/kimiGoalService';
import {
  analyzeShelfPhoto,
  analyzeBloodReport,
  extractIngredientsFromText,
  recommendMeals,
  type ScanInputType,
  type MealGoal,
  type EnergyLevel,
  type MealAdvisorResult,
  type MealRecommendation,
  type ShelfAnalysis,
  type BloodReportAnalysis,
} from '../services/mealAdvisorService';
import { useNutritionStore } from '../store/nutritionStore';
import { D } from '../design';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const [h, b] = (r.result as string).split(',');
      res({ base64: b, mime: h.match(/:(.*?);/)?.[1] ?? 'image/jpeg' });
    };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function Spinner({ size = 14, light = false }: { size?: number; light?: boolean }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      border: `2px solid ${light ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.08)'}`,
      borderTopColor: light ? '#fff' : 'var(--accent)',
      animation: 'spin 0.7s linear infinite',
    }} />
  );
}

// ─── Goal config ──────────────────────────────────────────────────────────────

const GOALS: { id: MealGoal; label: string; emoji: string; description: string }[] = [
  { id: 'high-protein',  label: 'High Protein',   emoji: '💪', description: 'Maximise protein intake' },
  { id: 'iron-boost',    label: 'Iron Boost',      emoji: '🩸', description: 'Address iron deficiency' },
  { id: 'weight-gain',   label: 'Weight Gain',     emoji: '📈', description: 'Healthy calorie surplus' },
  { id: 'low-effort',    label: 'Low Effort',      emoji: '😌', description: 'Minimal prep & cleanup' },
  { id: 'under-15-mins', label: 'Under 15 mins',   emoji: '⏱',  description: 'Quick meals only' },
  { id: 'vegetarian',    label: 'Vegetarian',       emoji: '🥦', description: 'No meat or fish' },
  { id: 'low-calorie',   label: 'Low Calorie',      emoji: '🥗', description: 'Nutrient-dense, light' },
  { id: 'high-fiber',    label: 'High Fibre',       emoji: '🌾', description: 'Digestive health' },
];

const SCAN_TYPES: { id: ScanInputType; label: string; emoji: string; hint: string }[] = [
  { id: 'fridge',  label: 'Fridge',        emoji: '🧊', hint: 'Photo of your fridge contents' },
  { id: 'receipt', label: 'Receipt',        emoji: '🧾', hint: 'Grocery receipt scan' },
  { id: 'shelf',   label: 'Store Shelf',    emoji: '🏪', hint: 'Grocery shelf you are shopping from' },
  { id: 'blood',   label: 'Blood Report',   emoji: '🩺', hint: 'Lab report to detect nutritional gaps' },
  { id: 'manual',  label: 'Type It',        emoji: '✏️',  hint: 'List your ingredients manually' },
];

// ─── Meal card ────────────────────────────────────────────────────────────────

function MealCard({ rec, index }: { rec: MealRecommendation; index: number }) {
  const [expanded, setExpanded] = useState(false);

  const convColour =
    rec.convenienceScore >= 8 ? '#15803d' :
    rec.convenienceScore >= 5 ? '#d97706' : '#dc2626';

  return (
    <div style={{ ...mc.card, borderLeft: `3px solid ${index === 0 ? 'var(--accent)' : 'var(--border)'}` }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
        <span style={{ fontSize: 28, lineHeight: 1, flexShrink: 0 }}>{rec.emoji}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-primary)' }}>{rec.name}</span>
            {index === 0 && (
              <span style={mc.badge}>★ Best Match</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 5, flexWrap: 'wrap' }}>
            <Pill icon="⏱" text={`${rec.prepTime} min`} />
            <Pill icon="🔥" text={`${rec.calories} cal`} />
            <Pill icon="💪" text={`${rec.protein}g protein`} />
            {rec.iron != null && <Pill icon="🩸" text={`${rec.iron}mg iron`} />}
            <span style={{
              fontSize: 10, fontWeight: 600, padding: '2px 7px',
              background: `${convColour}18`, color: convColour,
              border: `1px solid ${convColour}30`,
            }}>
              Ease {rec.convenienceScore}/10
            </span>
          </div>
        </div>
      </div>

      {/* Reasoning */}
      <p style={{ ...D.body, marginBottom: 8 }}>{rec.nutritionalReasoning}</p>
      <p style={{ fontSize: 11, color: 'var(--accent)', fontStyle: 'italic', marginBottom: 10 }}>
        → {rec.goalAlignment}
      </p>

      {/* Ingredient availability */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
        {rec.ingredients.map((ing) => (
          <span key={ing} style={{ ...mc.chip, background: 'var(--success-bg)', color: 'var(--success)', borderColor: 'rgba(21,128,61,0.2)' }}>
            ✓ {ing}
          </span>
        ))}
        {rec.missingIngredients.map((ing) => (
          <span key={ing} style={{ ...mc.chip, background: 'var(--danger-bg)', color: 'var(--danger)', borderColor: 'rgba(220,38,38,0.2)' }}>
            ✗ {ing}
          </span>
        ))}
      </div>

      {/* Steps toggle */}
      {rec.quickSteps.length > 0 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          style={{ ...D.btnGhost, padding: '6px 14px', fontSize: 10, marginTop: 2 }}
        >
          {expanded ? 'Hide steps ↑' : 'Show steps ↓'}
        </button>
      )}

      {expanded && (
        <ol style={{ margin: '10px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {rec.quickSteps.map((step, i) => (
            <li key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{step}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Pill({ icon, text }: { icon: string; text: string }) {
  return (
    <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
      {icon} {text}
    </span>
  );
}

// ─── Lifestyle insights mini panel ────────────────────────────────────────────

function LifestyleInsights() {
  const lp = useNutritionStore((s) => s.lifestyleProfile);
  if (lp.mealAdvisorSessions < 2) return null;

  const topGoals = Object.entries(lp.goalFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([g]) => GOALS.find((x) => x.id === g))
    .filter(Boolean);

  const energyIcon = lp.lastEnergyLevel === 'low' ? '😪' : lp.lastEnergyLevel === 'medium' ? '😐' : '⚡';

  return (
    <div style={li.wrap}>
      <div style={{ ...D.label, marginBottom: 8 }}>📊 Your Patterns</div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={li.stat}>
          <span style={li.statNum}>{lp.mealAdvisorSessions}</span>
          <span style={li.statLabel}>sessions</span>
        </div>
        <div style={li.stat}>
          <span style={li.statNum}>{energyIcon}</span>
          <span style={li.statLabel}>last energy</span>
        </div>
        {topGoals.length > 0 && (
          <div style={{ flex: 1 }}>
            <div style={{ ...D.hint, marginBottom: 4 }}>Most-used goals</div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {topGoals.map((g) => g && (
                <span key={g.id} style={{ fontSize: 10, padding: '2px 8px', background: 'var(--accent-light)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                  {g.emoji} {g.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────

type Phase = 'input' | 'scanning' | 'goals' | 'recommending' | 'results';

export default function MealAdvisorPanel() {
  const { setIngredientInventory, ingredientInventory, recordMealAdvisorSession } = useNutritionStore();

  // Phase state
  const [phase, setPhase] = useState<Phase>('input');

  // Step 1 — input
  const [scanType, setScanType]     = useState<ScanInputType>('fridge');
  const [photoFile, setPhotoFile]   = useState<File | null>(null);
  const [manualText, setManualText] = useState('');
  const [preview, setPreview]       = useState<string | null>(null);
  const fileInputRef                = useRef<HTMLInputElement>(null);

  // Step 2 — goals
  const [ingredients, setIngredients]     = useState<string[]>(ingredientInventory.items);
  const [goals, setGoals]                 = useState<MealGoal[]>([]);
  const [energyLevel, setEnergyLevel]     = useState<EnergyLevel>('medium');
  const [bloodDeficiencies, setBloodDef]  = useState<string[]>([]);

  // Results
  const [result, setResult] = useState<MealAdvisorResult | null>(null);
  const [error, setError]   = useState('');

  const noKey = !hasKimiApiKey();

  // ── File pick ─────────────────────────────────────────────────────────────
  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPreview(URL.createObjectURL(file));
    setError('');
  }

  // ── Analyse scan ──────────────────────────────────────────────────────────
  async function handleAnalyseScan() {
    setError('');
    setPhase('scanning');

    try {
      let extractedIngredients: string[] = [];

      if (scanType === 'manual') {
        const items = await extractIngredientsFromText(manualText);
        extractedIngredients = items;

      } else if (photoFile) {
        const { base64, mime } = await fileToBase64(photoFile);

        if (scanType === 'fridge') {
          const data: FridgeInventory = await analyseFridgePhoto(base64, mime);
          extractedIngredients = data.items.map((i) => i.name);

        } else if (scanType === 'receipt') {
          const data: ParsedReceipt = await parseReceiptImage(base64, mime);
          extractedIngredients = data.items.map((i) => i.name);

        } else if (scanType === 'shelf') {
          const data: ShelfAnalysis = await analyzeShelfPhoto(base64, mime);
          extractedIngredients = data.items.map((i) => i.name);

        } else if (scanType === 'blood') {
          const data: BloodReportAnalysis = await analyzeBloodReport(base64, mime);
          setBloodDef(data.priorityNutrients);
          // Pre-select iron-boost goal if iron is deficient
          if (data.deficiencies.some((d) => d.nutrient.toLowerCase().includes('iron') && d.level === 'low')) {
            setGoals((prev) => prev.includes('iron-boost') ? prev : [...prev, 'iron-boost']);
          }
          // Blood report provides goals/context, not ingredients directly
          extractedIngredients = ingredientInventory.items; // use existing inventory
        }
      }

      if (extractedIngredients.length > 0) {
        setIngredients(extractedIngredients);
        setIngredientInventory(extractedIngredients, scanType);
      }

      setPhase('goals');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed. Please try again.');
      setPhase('input');
    }
  }

  // ── Get meal recommendations ──────────────────────────────────────────────
  async function handleGetMeals() {
    if (!ingredients.length && !manualText.trim()) {
      setError('Please add some ingredients first.');
      return;
    }
    setError('');
    setPhase('recommending');

    try {
      const data = await recommendMeals({
        ingredients,
        goals: goals.length ? goals : ['vegetarian'],
        energyLevel,
        bloodDeficiencies: bloodDeficiencies.length ? bloodDeficiencies : undefined,
        preferredFoods: useNutritionStore.getState().lifestyleProfile.preferredFoods,
      });
      setResult(data);
      recordMealAdvisorSession({ goals: goals.length ? goals : ['vegetarian'], energyLevel });
      setPhase('results');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate recommendations.');
      setPhase('goals');
    }
  }

  // ── Toggle ingredient chip ────────────────────────────────────────────────
  function removeIngredient(name: string) {
    setIngredients((prev) => prev.filter((i) => i !== name));
  }

  function addIngredient(name: string) {
    const trimmed = name.trim();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients((prev) => [...prev, trimmed]);
    }
  }

  // ── Reset ─────────────────────────────────────────────────────────────────
  function reset() {
    setPhase('input');
    setPhotoFile(null);
    setPreview(null);
    setManualText('');
    setIngredients(ingredientInventory.items);
    setGoals([]);
    setEnergyLevel('medium');
    setResult(null);
    setError('');
    setBloodDef([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  // ─── No API key gate ───────────────────────────────────────────────────────
  if (noKey) {
    return (
      <div style={{ ...D.card, textAlign: 'center', padding: '32px 20px' }}>
        <div style={{ fontSize: 36, marginBottom: 10 }}>🔑</div>
        <div style={D.h3}>AI key required</div>
        <p style={{ ...D.body, marginTop: 8, maxWidth: 280, margin: '8px auto 0' }}>
          Add <code style={{ fontSize: 11, background: 'var(--surface-hover)', padding: '1px 5px' }}>MOONSHOT_API_KEY</code> to your <strong>.env</strong> and restart the dev server.
        </p>
      </div>
    );
  }

  // ─── Results phase ─────────────────────────────────────────────────────────
  if (phase === 'results' && result) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Personal note */}
        <div style={{ ...D.card, background: 'var(--accent-light)', border: '1px solid var(--accent-border)', padding: '14px 16px' }}>
          <p style={{ fontSize: 13, color: 'var(--accent)', lineHeight: 1.6, fontStyle: 'italic' }}>
            💬 {result.personalizedNote}
          </p>
        </div>

        {/* Meals */}
        <div>
          <div style={{ ...D.label, marginBottom: 12 }}>Recommended Meals</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {result.recommendations.map((rec, i) => (
              <MealCard key={i} rec={rec} index={i} />
            ))}
          </div>
        </div>

        {/* Nutritional gaps */}
        {result.nutritionalGaps.length > 0 && (
          <div>
            <div style={{ ...D.label, marginBottom: 10 }}>Nutritional Gaps</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.nutritionalGaps.map((gap, i) => {
                const colours = { mild: '#d97706', moderate: '#ea580c', high: '#dc2626' };
                const bg      = { mild: 'var(--warn-bg)', moderate: 'rgba(234,88,12,0.08)', high: 'var(--danger-bg)' };
                return (
                  <div key={i} style={{
                    display: 'flex', gap: 10, alignItems: 'flex-start',
                    background: bg[gap.severity], border: `1px solid ${colours[gap.severity]}30`,
                    padding: '10px 14px',
                  }}>
                    <span style={{ fontSize: 14, flexShrink: 0 }}>
                      {gap.severity === 'high' ? '⚠️' : gap.severity === 'moderate' ? '⚡' : '💡'}
                    </span>
                    <div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: colours[gap.severity] }}>
                        {gap.nutrient}
                      </span>
                      <span style={{ fontSize: 10, color: colours[gap.severity], marginLeft: 6, opacity: 0.75 }}>
                        {gap.severity}
                      </span>
                      <p style={{ ...D.hint, marginTop: 2, color: 'var(--text-secondary)' }}>{gap.suggestion}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Shopping list */}
        {result.shoppingList.length > 0 && (
          <div style={{ ...D.cardFlat, padding: '14px 16px' }}>
            <div style={{ ...D.label, marginBottom: 8 }}>🛒 Shopping List</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {result.shoppingList.map((item) => (
                <span key={item} style={{
                  fontSize: 11, padding: '3px 10px',
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                }}>
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Lifestyle insights */}
        <LifestyleInsights />

        {/* Reset */}
        <button onClick={reset} style={{ ...D.btnGhost, width: '100%', padding: '12px', marginTop: 4 }}>
          ← Scan Again
        </button>
      </div>
    );
  }

  // ─── Loading phase ─────────────────────────────────────────────────────────
  if (phase === 'scanning' || phase === 'recommending') {
    const messages: Record<string, string> = {
      scanning:    scanType === 'blood' ? 'Reading your blood report…' :
                   scanType === 'manual' ? 'Extracting ingredients…' :
                   `Analysing ${scanType} photo…`,
      recommending: 'Finding the best meals for you…',
    };
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 0', gap: 14 }}>
        <Spinner size={28} />
        <p style={{ ...D.body, color: 'var(--text-muted)' }}>{messages[phase]}</p>
      </div>
    );
  }

  // ─── Goals phase ───────────────────────────────────────────────────────────
  if (phase === 'goals') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

        {/* Detected ingredients */}
        <div>
          <div style={{ ...D.label, marginBottom: 10 }}>
            {scanType === 'blood' ? 'Your ingredient inventory' : 'Detected Ingredients'}
            {ingredients.length > 0 && (
              <span style={{ marginLeft: 6, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>
                — tap to remove
              </span>
            )}
          </div>

          {ingredients.length === 0 ? (
            <p style={{ ...D.body, color: 'var(--text-muted)' }}>No ingredients detected. You can add them below.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ingredients.map((ing) => (
                <button
                  key={ing}
                  onClick={() => removeIngredient(ing)}
                  style={{
                    fontSize: 11, padding: '4px 10px', cursor: 'pointer',
                    background: 'var(--accent-light)', color: 'var(--accent)',
                    border: '1px solid var(--accent-border)',
                    display: 'flex', alignItems: 'center', gap: 4,
                  }}
                >
                  {ing} <span style={{ opacity: 0.6, fontSize: 10 }}>✕</span>
                </button>
              ))}
            </div>
          )}

          {/* Add ingredient inline */}
          <AddIngredientRow onAdd={addIngredient} />
        </div>

        {/* Blood deficiencies notice */}
        {bloodDeficiencies.length > 0 && (
          <div style={{ ...D.cardFlat, background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,0.2)', padding: '12px 14px' }}>
            <div style={{ ...D.label, marginBottom: 4, color: 'var(--danger)' }}>Blood report findings</div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Priority nutrients to boost: <strong>{bloodDeficiencies.join(', ')}</strong>. Relevant goals pre-selected below.
            </p>
          </div>
        )}

        {/* Goals */}
        <div>
          <div style={{ ...D.label, marginBottom: 10 }}>What's your goal today? <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(pick all that apply)</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {GOALS.map((g) => {
              const active = goals.includes(g.id);
              return (
                <button
                  key={g.id}
                  onClick={() => setGoals((prev) =>
                    active ? prev.filter((x) => x !== g.id) : [...prev, g.id]
                  )}
                  style={{
                    padding: '10px 12px', cursor: 'pointer', textAlign: 'left',
                    background: active ? 'var(--accent-light)' : 'var(--surface)',
                    border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                    transition: 'all .15s',
                  }}
                >
                  <div style={{ fontSize: 16, marginBottom: 2 }}>{g.emoji}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: active ? 'var(--accent)' : 'var(--text-primary)' }}>{g.label}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>{g.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Energy level */}
        <div>
          <div style={{ ...D.label, marginBottom: 10 }}>Energy level right now</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {([['low', '😪', 'Low'], ['medium', '😐', 'Medium'], ['high', '⚡', 'High']] as const).map(
              ([lvl, emoji, label]) => (
                <button
                  key={lvl}
                  onClick={() => setEnergyLevel(lvl)}
                  style={{
                    flex: 1, padding: '10px 8px', cursor: 'pointer',
                    background: energyLevel === lvl ? 'var(--accent-light)' : 'var(--surface)',
                    border: `1px solid ${energyLevel === lvl ? 'var(--accent-border)' : 'var(--border)'}`,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    transition: 'all .15s',
                  }}
                >
                  <span style={{ fontSize: 20 }}>{emoji}</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: energyLevel === lvl ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    {label}
                  </span>
                </button>
              ),
            )}
          </div>
        </div>

        {error && <ErrorBox msg={error} />}

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setPhase('input')} style={{ ...D.btnGhost, flex: '0 0 auto', padding: '12px 16px' }}>
            ← Back
          </button>
          <button
            onClick={handleGetMeals}
            style={{ ...D.btnPrimary, flex: 1, padding: '13px' }}
          >
            Get Meal Recommendations →
          </button>
        </div>

        <LifestyleInsights />
      </div>
    );
  }

  // ─── Input phase (default) ─────────────────────────────────────────────────
  const isManual  = scanType === 'manual';
  const isBlood   = scanType === 'blood';
  const canAnalyse = isManual ? manualText.trim().length > 0 : photoFile !== null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

      {/* Scan type selector */}
      <div>
        <div style={{ ...D.label, marginBottom: 10 }}>What are you scanning?</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {SCAN_TYPES.map((s) => (
            <button
              key={s.id}
              onClick={() => { setScanType(s.id); setPhotoFile(null); setPreview(null); setManualText(''); }}
              style={{
                padding: '8px 12px', cursor: 'pointer', fontSize: 11,
                background: scanType === s.id ? 'var(--accent-light)' : 'var(--surface)',
                border: `1px solid ${scanType === s.id ? 'var(--accent-border)' : 'var(--border)'}`,
                color: scanType === s.id ? 'var(--accent)' : 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', gap: 5,
                transition: 'all .15s',
              }}
            >
              <span>{s.emoji}</span> {s.label}
            </button>
          ))}
        </div>
        <p style={{ ...D.hint, marginTop: 6 }}>{SCAN_TYPES.find((s) => s.id === scanType)?.hint}</p>
      </div>

      {/* Input area */}
      {isManual ? (
        <div>
          <div style={{ ...D.label, marginBottom: 8 }}>List your ingredients</div>
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="e.g. eggs, bread, spinach, chickpeas, Greek yoghurt, oats..."
            rows={4}
            style={{
              ...D.input,
              resize: 'vertical',
              fontFamily: 'inherit',
              lineHeight: 1.6,
            }}
          />
          <p style={{ ...D.hint, marginTop: 4 }}>Separate with commas or new lines.</p>
        </div>
      ) : (
        <div>
          <div style={{ ...D.label, marginBottom: 8 }}>
            {isBlood ? 'Upload blood test report' : 'Upload photo'}
          </div>

          {/* Upload area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `2px dashed ${preview ? 'var(--accent-border)' : 'var(--border-md)'}`,
              padding: preview ? 0 : '32px 20px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              background: preview ? 'transparent' : 'var(--surface)',
              overflow: 'hidden',
              transition: 'border-color .15s',
            }}
          >
            {preview ? (
              <img src={preview} alt="preview" style={{ width: '100%', maxHeight: 200, objectFit: 'cover' }} />
            ) : (
              <>
                <span style={{ fontSize: 32 }}>
                  {scanType === 'fridge' ? '🧊' : scanType === 'receipt' ? '🧾' : scanType === 'shelf' ? '🏪' : '🩺'}
                </span>
                <span style={{ ...D.body, color: 'var(--text-muted)' }}>Tap to upload photo</span>
                <span style={{ ...D.hint }}>JPG, PNG, HEIC — max 10 MB</span>
              </>
            )}
          </div>

          {preview && (
            <button
              onClick={() => { setPhotoFile(null); setPreview(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
              style={{ ...D.btnGhost, width: '100%', marginTop: 6, padding: '7px', fontSize: 10 }}
            >
              Remove photo
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFilePick}
          />
        </div>
      )}

      {/* Use saved inventory shortcut */}
      {ingredientInventory.items.length > 0 && (
        <button
          onClick={() => { setIngredients(ingredientInventory.items); setPhase('goals'); }}
          style={{ ...D.btnGhost, padding: '10px', fontSize: 11 }}
        >
          ↩ Use saved inventory ({ingredientInventory.items.length} ingredients from last {ingredientInventory.source} scan)
        </button>
      )}

      {error && <ErrorBox msg={error} />}

      <button
        onClick={handleAnalyseScan}
        disabled={!canAnalyse}
        style={{ ...D.btnPrimary, padding: '13px', opacity: canAnalyse ? 1 : 0.4 }}
      >
        {isManual ? 'Continue → Set Goals' : 'Analyse & Continue →'}
      </button>

      <LifestyleInsights />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function AddIngredientRow({ onAdd }: { onAdd: (s: string) => void }) {
  const [val, setVal] = useState('');

  function submit() {
    if (!val.trim()) return;
    onAdd(val);
    setVal('');
  }

  return (
    <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
      <input
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder="Add ingredient…"
        style={{ ...D.input, flex: 1, padding: '8px 12px', fontSize: 12 }}
      />
      <button onClick={submit} style={{ ...D.btnOutline, padding: '8px 14px', fontSize: 10 }}>
        + Add
      </button>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div style={{
      background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,0.2)',
      padding: '10px 14px', fontSize: 13, color: 'var(--danger)',
    }}>
      ⚠ {msg}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const mc: Record<string, React.CSSProperties> = {
  card: {
    background:  'var(--surface)',
    border:      '1px solid var(--border)',
    padding:     '16px',
    display:     'flex',
    flexDirection: 'column',
    gap:         0,
  },
  badge: {
    fontSize:      9,
    fontWeight:    600,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    background:    'var(--accent)',
    color:         '#fff',
    padding:       '2px 7px',
  },
  chip: {
    fontSize:    10,
    padding:     '2px 8px',
    border:      '1px solid',
    display:     'inline-flex',
    alignItems:  'center',
    gap:         3,
  },
};

const li: Record<string, React.CSSProperties> = {
  wrap: {
    background: 'var(--surface)',
    border:     '1px solid var(--border)',
    padding:    '14px 16px',
    borderLeft: '3px solid var(--accent)',
  },
  stat: {
    display:       'flex',
    flexDirection: 'column',
    alignItems:    'center',
    gap:           2,
  },
  statNum: {
    fontSize:   20,
    fontWeight: 300,
    color:      'var(--text-primary)',
  },
  statLabel: {
    fontSize:   9,
    fontWeight: 500,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color:      'var(--text-muted)',
  },
};
