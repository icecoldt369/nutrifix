import { useState, useRef } from 'react';
import { extractBloodTestResults, hasApiKey } from '../services/claudeVisionService';
import { PageHeader } from '../App';
import { D } from '../design';
import type { BloodTestResult } from '../services/claudeVisionService';

const HEALTH_KEY = 'veggie_health_data';

interface WearableData { steps: number; sleepHours: number; hrv: number; restingHR: number; activeMinutes: number; date: string; }
interface HealthSnapshot { wearable?: WearableData; bloodTest?: BloodTestResult; savedAt: string; }

function load(): HealthSnapshot | null { try { return JSON.parse(localStorage.getItem(HEALTH_KEY) ?? 'null'); } catch { return null; } }
function save(d: HealthSnapshot) { localStorage.setItem(HEALTH_KEY, JSON.stringify(d)); }

function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const [h, b] = (r.result as string).split(','); res({ base64: b, mime: h.match(/:(.*?);/)?.[1] ?? 'image/jpeg' }); };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

// ─── Blood test ───────────────────────────────────────────────────────────────
function BloodPanel({ snap, onUpdate }: { snap: HealthSnapshot | null; onUpdate: (s: HealthSnapshot) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [preview, setPreview] = useState('');

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setPreview(URL.createObjectURL(f)); setLoading(true); setError('');
    try {
      const { base64, mime } = await fileToBase64(f);
      const result = await extractBloodTestResults(base64, mime);
      const updated: HealthSnapshot = { ...snap, bloodTest: result, savedAt: new Date().toISOString() };
      save(updated); onUpdate(updated);
    } catch (e) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }

  const bt = snap?.bloodTest;
  const MARKERS: { key: keyof BloodTestResult; label: string; unit: string; note: string; lo: number; hi: number }[] = [
    { key: 'vitaminB12', label: 'Vitamin B12', unit: 'pg/mL',  note: 'Critical for vegans',                lo: 200,  hi: 900  },
    { key: 'iron',       label: 'Iron',         unit: 'μg/dL',  note: 'Non-heme less absorbed — pair Vit C', lo: 60,   hi: 170  },
    { key: 'ferritin',   label: 'Ferritin',     unit: 'ng/mL',  note: 'Iron store marker',                   lo: 12,   hi: 150  },
    { key: 'vitaminD',   label: 'Vitamin D',    unit: 'ng/mL',  note: 'Fortified foods or sunlight',         lo: 30,   hi: 100  },
    { key: 'calcium',    label: 'Calcium',      unit: 'mg/dL',  note: 'Dairy or fortified plant milk',       lo: 8.5,  hi: 10.5 },
    { key: 'haemoglobin',label: 'Haemoglobin',  unit: 'g/dL',   note: 'Anaemia risk higher for vegetarians', lo: 12,   hi: 17   },
  ];

  function col(v: number, lo: number, hi: number) { return v < lo ? 'var(--danger)' : v > hi ? 'var(--warn)' : 'var(--success)'; }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input ref={ref} type="file" accept="image/*,.pdf" onChange={handle} style={{ display: 'none' }} />

      {!hasApiKey() && (
        <div style={s.gate}><div style={D.label}>Claude API key required</div><p style={{ ...D.body, marginTop: 8, textAlign: 'center' }}>Add your key in Settings to extract blood test values.</p></div>
      )}

      {hasApiKey() && (
        <button style={{ ...D.btnOutline, width: '100%', borderStyle: 'dashed' }} onClick={() => ref.current?.click()} disabled={loading}>
          {loading ? 'Extracting values…' : 'Upload Blood Test / GP Report'}
        </button>
      )}

      {preview && <img src={preview} alt="doc" style={{ maxHeight: 140, objectFit: 'cover', width: '100%', border: '1px solid var(--border)', opacity: loading ? .5 : 1 }} />}
      {error && <div style={s.errBox}>{error}</div>}

      {bt && (
        <>
          {bt.testDate && <div style={D.hint}>Test date: {bt.testDate}</div>}
          <div style={s.card}>
            <div style={D.label}>Key markers</div>
            {MARKERS.map((m) => {
              const v = bt[m.key as keyof BloodTestResult] as number | undefined;
              if (!v) return null;
              const c = col(v, m.lo, m.hi);
              return (
                <div key={m.key} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{m.label}</span>
                    <span style={{ fontSize: 18, fontWeight: 300, color: c }}>{v} <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{m.unit}</span></span>
                  </div>
                  <div style={{ background: 'rgba(0,0,0,.06)', borderRadius: 2, height: 3, marginTop: 6 }}>
                    <div style={{ width: `${Math.min((v / m.hi) * 100, 100)}%`, height: '100%', background: c, borderRadius: 2 }} />
                  </div>
                  <div style={{ ...D.hint, marginTop: 4 }}>{m.note}</div>
                </div>
              );
            })}
          </div>
          <div style={s.card}>
            <div style={D.label}>Interpretation</div>
            <p style={{ ...D.body, marginTop: 6 }}>{bt.interpretation}</p>
          </div>
          {bt.vegetarianRisks.length > 0 && (
            <div style={{ ...s.card, background: 'var(--warn-bg)', borderColor: 'rgba(217,119,6,.25)' }}>
              <div style={{ ...D.label, color: 'var(--warn)' }}>Risk flags</div>
              {bt.vegetarianRisks.map((r, i) => <div key={i} style={{ fontSize: 13, color: 'var(--warn)', marginTop: 4 }}>• {r}</div>)}
            </div>
          )}
          <p style={{ ...D.hint, textAlign: 'center' }}>Not medical advice. Discuss with your GP.</p>
        </>
      )}
    </div>
  );
}

// ─── Wearable ─────────────────────────────────────────────────────────────────
function WearablePanel({ snap, onUpdate }: { snap: HealthSnapshot | null; onUpdate: (s: HealthSnapshot) => void }) {
  const w = snap?.wearable;
  const [form, setForm] = useState<WearableData>({ steps: w?.steps ?? 0, sleepHours: w?.sleepHours ?? 0, hrv: w?.hrv ?? 0, restingHR: w?.restingHR ?? 0, activeMinutes: w?.activeMinutes ?? 0, date: w?.date ?? new Date().toISOString().slice(0, 10) });
  const [saved, setSaved] = useState(false);

  function set(k: keyof WearableData, v: string) { setForm((f) => ({ ...f, [k]: k === 'date' ? v : Number(v) })); }
  function saveData() { const d: HealthSnapshot = { ...snap, wearable: form, savedAt: new Date().toISOString() }; save(d); onUpdate(d); setSaved(true); setTimeout(() => setSaved(false), 2000); }

  function note(k: keyof WearableData, v: number): { msg: string; color: string } {
    if (k === 'hrv')        return v < 20 ? { msg: 'Very low — high stress', color: 'var(--danger)' } : v > 60 ? { msg: 'Excellent recovery', color: 'var(--success)' } : { msg: 'Moderate', color: 'var(--warn)' };
    if (k === 'steps')      return v < 5000 ? { msg: 'Low activity', color: 'var(--danger)' } : v >= 10000 ? { msg: 'Great!', color: 'var(--success)' } : { msg: 'Good, aim for 10k', color: 'var(--warn)' };
    if (k === 'sleepHours') return v < 6 ? { msg: 'Insufficient sleep', color: 'var(--danger)' } : v >= 7 && v <= 9 ? { msg: 'Optimal', color: 'var(--success)' } : { msg: 'Slightly off optimal', color: 'var(--warn)' };
    return { msg: '', color: '' };
  }

  const FIELDS: { key: keyof WearableData; label: string; unit: string; max: number }[] = [
    { key: 'steps',         label: 'Steps',          unit: 'steps', max: 30000 },
    { key: 'sleepHours',    label: 'Sleep',           unit: 'hrs',   max: 12 },
    { key: 'hrv',           label: 'HRV',             unit: 'ms',    max: 120 },
    { key: 'restingHR',     label: 'Resting HR',      unit: 'bpm',   max: 120 },
    { key: 'activeMinutes', label: 'Active minutes',  unit: 'min',   max: 180 },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={D.body}>Enter data from your wearable or health app. Gives the Advisor richer context for energy and recovery recommendations.</p>
      <input type="date" style={{ ...D.input, width: 'auto' }} value={form.date} onChange={(e) => set('date', e.target.value)} />
      {FIELDS.map((f) => {
        const v = form[f.key] as number;
        const n = note(f.key, v);
        return (
          <div key={f.key} style={s.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div style={D.label}>{f.label}</div>
              <div style={{ fontSize: 22, fontWeight: 300 }}>{v}<span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 2 }}>{f.unit}</span></div>
            </div>
            <input type="range" min={0} max={f.max} value={v} onChange={(e) => set(f.key, e.target.value)} style={{ width: '100%' }} />
            {v > 0 && n.msg && <div style={{ fontSize: 11, color: n.color }}>{n.msg}</div>}
          </div>
        );
      })}
      <button style={{ ...D.btnPrimary, width: '100%' }} onClick={saveData}>{saved ? 'Saved ✓' : 'Save Health Data'}</button>
    </div>
  );
}

// ─── Apple Health ──────────────────────────────────────────────────────────────
function ApplePanel({ onUpdate }: { onUpdate: (s: HealthSnapshot) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed]   = useState<WearableData | null>(null);
  const [error, setError]     = useState('');

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setLoading(true); setError(''); setParsed(null);
    try {
      const text = await f.text();
      const doc  = new DOMParser().parseFromString(text, 'application/xml');
      function sum(type: string) { let t = 0; doc.querySelectorAll(`Record[type="${type}"]`).forEach((r) => { t += parseFloat(r.getAttribute('value') ?? '0'); }); return Math.round(t); }
      const d: WearableData = { steps: sum('HKQuantityTypeIdentifierStepCount'), sleepHours: Math.round(sum('HKCategoryTypeIdentifierSleepAnalysis') / 3600 * 10) / 10, hrv: sum('HKQuantityTypeIdentifierHeartRateVariabilitySDNN'), restingHR: sum('HKQuantityTypeIdentifierRestingHeartRate'), activeMinutes: sum('HKQuantityTypeIdentifierAppleExerciseTime'), date: new Date().toISOString().slice(0, 10) };
      setParsed(d);
      const snap: HealthSnapshot = { wearable: d, savedAt: new Date().toISOString() };
      save(snap); onUpdate(snap);
    } catch { setError("Could not parse the Apple Health export. Make sure it's the export.xml file."); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={D.body}>Export from the Health app: <strong>Health → Profile → Export All Health Data</strong>. Then upload the <code>export.xml</code> file.</p>
      <input ref={ref} type="file" accept=".xml" onChange={handle} style={{ display: 'none' }} />
      <button style={{ ...D.btnOutline, width: '100%', borderStyle: 'dashed' }} onClick={() => ref.current?.click()} disabled={loading}>{loading ? 'Parsing…' : 'Import Apple Health XML'}</button>
      {error && <div style={s.errBox}>{error}</div>}
      {parsed && (
        <div style={s.card}>
          <div style={D.label}>Imported from Apple Health</div>
          {[['Steps', parsed.steps, 'steps'], ['Sleep', parsed.sleepHours, 'hrs'], ['HRV', parsed.hrv, 'ms'], ['Resting HR', parsed.restingHR, 'bpm'], ['Active', parsed.activeMinutes, 'min']].map(([l, v, u]) => (
            <div key={String(l)} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{l}</span>
              <span style={{ fontWeight: 600 }}>{v} {u}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
type HTab = 'blood' | 'wearable' | 'apple';

export default function HealthPage() {
  const [tab, setTab]     = useState<HTab>('blood');
  const [snap, setSnap]   = useState<HealthSnapshot | null>(load);

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 110 }}>
      <PageHeader title="Health" sub="Import data to enrich your nutrition advice" />
      <div style={{ maxWidth: 700, margin: '0 auto', padding: '20px 20px 0' }}>
      <div style={D.tabStrip}>
        <button style={D.tabBtn(tab === 'blood')}    onClick={() => setTab('blood')}>Blood Test</button>
        <button style={D.tabBtn(tab === 'wearable')} onClick={() => setTab('wearable')}>Wearable</button>
        <button style={D.tabBtn(tab === 'apple')}    onClick={() => setTab('apple')}>Apple Health</button>
      </div>
      {tab === 'blood'    && <BloodPanel    snap={snap} onUpdate={setSnap} />}
      {tab === 'wearable' && <WearablePanel snap={snap} onUpdate={setSnap} />}
      {tab === 'apple'    && <ApplePanel    onUpdate={setSnap} />}
      </div>{/* inner padding */}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  gate:   { background: 'var(--surface)', border: '1px solid var(--border)', padding: '32px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 8 },
  card:   { background: 'var(--surface)', border: '1px solid var(--border)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 },
  errBox: { background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,.2)', padding: '10px 14px', fontSize: 13, color: 'var(--danger)' },
};
