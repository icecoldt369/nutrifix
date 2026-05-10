import { useState, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { fetchByBarcode, searchByName } from '../services/openFoodFacts';
import {
  identifyFoodFromImage, analyseFridgePhoto, parseReceiptImage,
  estimateNutritionByName, hasKimiApiKey,
  type IdentifiedFood, type FridgeInventory, type ParsedReceipt,
} from '../services/kimiGoalService';
import { identifiedFoodToProduct } from '../services/claudeVisionService';
import { emitNutritionLog } from '../services/crossAppEventService';
import { useNutritionStore } from '../store/nutritionStore';
import { PageHeader } from '../App';
import { D } from '../design';
import type { FoodProduct, LoggedMeal } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const [h, b] = (r.result as string).split(','); res({ base64: b, mime: h.match(/:(.*?);/)?.[1] ?? 'image/jpeg' }); };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// ─── Product card ─────────────────────────────────────────────────────────────
function ProductCard({ product, onLog, userAllergens }: { product: FoodProduct; onLog: (s: number, m: LoggedMeal['mealType']) => void; userAllergens: string[] }) {
  const [servings, setServings] = useState(1);
  const [mealType, setMealType] = useState<LoggedMeal['mealType']>('snack');
  const n = product.nutrition;
  const warn = userAllergens.filter((a) => product.allergens?.includes(a));

  return (
    <div style={sh.productCard}>
      {product.imageUrl && <img src={product.imageUrl} alt={product.name} style={{ width: '100%', maxHeight: 140, objectFit: 'contain', borderBottom: '1px solid var(--border)', marginBottom: 16 }} />}
      <div style={{ padding: '0 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
          <div style={{ ...sh.scoreCircle, borderColor: 'var(--accent)', color: 'var(--accent)' }}>
            {Math.round(n.calories * servings)}
            <span style={{ fontSize: 8, display: 'block', color: 'var(--text-muted)', marginTop: -2 }}>kcal</span>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-primary)' }}>{product.name}</div>
            {product.brand && <div style={D.hint}>{product.brand}</div>}
            <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              {product.isVegan && <span style={sh.vegBadge}>Vegan</span>}
              {product.isVegetarian && !product.isVegan && <span style={sh.vegBadge}>Vegetarian</span>}
              {warn.length > 0 && <span style={sh.warnBadge}>Contains: {warn.join(', ')}</span>}
            </div>
          </div>
        </div>

        <div style={sh.nutriTable}>
          <div style={D.label}>Per serving</div>
          {([['Protein', n.protein, 'g'], ['Carbs', n.carbs, 'g'], ['Fat', n.fat, 'g'], ['Fiber', n.fiber ?? 0, 'g']] as const).map(([l, v, u]) => (
            <div key={l} style={sh.nutriRow}>
              <span style={{ color: 'var(--text-secondary)' }}>{l}</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{Math.round(Number(v) * servings * 10) / 10}{u}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16, alignItems: 'center' }}>
          <div style={sh.servCtrl}>
            <button style={sh.servBtn} onClick={() => setServings((s) => Math.max(.5, s - .5))}>−</button>
            <span style={{ fontSize: 13, fontWeight: 600, minWidth: 28, textAlign: 'center' }}>{servings}×</span>
            <button style={sh.servBtn} onClick={() => setServings((s) => s + .5)}>+</button>
          </div>
          <select style={{ ...D.input, flex: 1 }} value={mealType} onChange={(e) => setMealType(e.target.value as LoggedMeal['mealType'])}>
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </select>
        </div>

        <button style={{ ...D.btnPrimary, width: '100%', marginTop: 12 }} onClick={() => onLog(servings, mealType)}>
          Save — {Math.round(n.calories * servings)} kcal
        </button>
      </div>
    </div>
  );
}

// ─── Unified scanner ──────────────────────────────────────────────────────────
type Mode = 'barcode' | 'food' | 'fridge' | 'receipt';

const MODES: { id: Mode; emoji: string; label: string }[] = [
  { id: 'barcode', emoji: '📦', label: 'Barcode' },
  { id: 'food',    emoji: '🍽️', label: 'Meal'    },
  { id: 'fridge',  emoji: '🥦', label: 'Pantry'  },
  { id: 'receipt', emoji: '🧾', label: 'Receipt' },
];

interface ScannerProps {
  onProduct: (p: FoodProduct) => void;
  onFridge: (inv: FridgeInventory) => void;
  onReceipt: (r: ParsedReceipt) => void;
}

function UnifiedScanner({ onProduct, onFridge, onReceipt }: ScannerProps) {
  const [mode, setMode]               = useState<Mode>('barcode');
  const [missedBarcode, setMissedBarcode] = useState('');
  const [scanning, setScanning]       = useState(false);
  const [photoCamActive, setPhotoCamActive] = useState(false);
  const [preview, setPreview]         = useState('');
  const [notes, setNotes]             = useState('');
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [manualCode, setManualCode]   = useState('');

  const sc          = useRef<Html5Qrcode | null>(null);
  const img         = useRef<{ base64: string; mime: string } | null>(null);
  const galleryRef  = useRef<HTMLInputElement>(null);
  const didDetect   = useRef(false);
  const videoRef    = useRef<HTMLVideoElement | null>(null);
  const streamRef   = useRef<MediaStream | null>(null);

  const revokePreview = useCallback((url: string) => {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  }, []);

  const stopPhotoCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const el = videoRef.current;
    if (el) {
      el.pause();
      el.srcObject = null;
    }
    setPhotoCamActive(false);
  }, []);

  const stopScanner = useCallback(async () => {
    try {
      if (sc.current?.isScanning) {
        await sc.current.stop();
        sc.current.clear();
      }
    } catch {
      /* ignore stop errors */
    }
    sc.current = null;
    setScanning(false);
  }, []);

  // Single camera lifecycle: barcode vs live photo modes don’t overlap
  useEffect(() => {
    if (mode === 'barcode') stopPhotoCamera();
    else void stopScanner();

    setPreview((prev) => {
      if (prev) revokePreview(prev);
      return '';
    });
    img.current = null;
    setError('');
    setNotes('');
    setMissedBarcode('');
  }, [mode, stopScanner, stopPhotoCamera, revokePreview]);

  useEffect(
    () => () => {
      void stopScanner();
      stopPhotoCamera();
    },
    [stopScanner, stopPhotoCamera],
  );

  /** Bind stream to `<video>` after React paints the node */
  useLayoutEffect(() => {
    const v = videoRef.current;
    const stream = streamRef.current;
    if (!photoCamActive || !v || !stream) return;
    v.srcObject = stream;
    v.playsInline = true;
    v.muted = true;
    v.setAttribute('playsinline', 'true');
    void v.play().catch(() => setError('Could not start video preview.'));
  }, [photoCamActive]);

  async function startBarcode() {
    setError('');
    didDetect.current = false;
    setScanning(true);
    try {
      // Ensure any previous instance is gone before creating a new one
      const el = document.getElementById('qr-scan-unified');
      if (el) el.innerHTML = '';

      const s = new Html5Qrcode('qr-scan-unified');
      sc.current = s;

      // Compute a scan box that fills ~80% of the container width
      const containerW = el?.offsetWidth ?? 300;
      const boxSize = Math.min(Math.round(containerW * 0.82), 300);

      await s.start(
        { facingMode: 'environment' },
        { fps: 15, qrbox: { width: boxSize, height: Math.round(boxSize * 0.65) } },
        async (code) => {
          // Prevent duplicate fires while stopScanner is awaiting
          if (didDetect.current) return;
          didDetect.current = true;

          await stopScanner();
          setLoading(true);
          const p = await fetchByBarcode(code).catch(() => null);
          setLoading(false);
          if (p) {
            setMissedBarcode('');
            onProduct(p);
          } else {
            setMissedBarcode(code);
            setError(`Barcode "${code}" not found in the food database.`);
          }
        },
        () => {},
      );
    } catch {
      setScanning(false);
      setError('Camera access denied — allow camera permissions and try again.');
    }
  }

  async function handleManualBarcode() {
    if (!manualCode.trim()) return;
    setLoading(true); setError(''); setMissedBarcode('');
    const p = await fetchByBarcode(manualCode.trim()).catch(() => null);
    setLoading(false);
    if (p) {
      onProduct(p);
    } else {
      setMissedBarcode(manualCode.trim());
      setError(`No product found for "${manualCode}".`);
    }
  }

  async function startPhotoCamera() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Live camera is not supported here. Use “Choose from gallery”.');
      return;
    }
    try {
      stopPhotoCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width:      { ideal: 1280 },
          height:     { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setPhotoCamActive(true);
    } catch {
      setPhotoCamActive(false);
      streamRef.current = null;
      setError('Could not open camera — try “Choose from gallery” or allow camera access.');
    }
  }

  function capturePhotoFromVideo() {
    const v = videoRef.current;
    if (!streamRef.current || !v || v.readyState < 2) return;
    const w = v.videoWidth;
    const h = v.videoHeight;
    if (!w || !h) {
      setError('Camera not ready yet — wait a second and tap Capture again.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, w, h);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stopPhotoCamera();
        setPreview((prev) => {
          if (prev) revokePreview(prev);
          return URL.createObjectURL(blob);
        });
        void fileToBase64(new File([blob], 'capture.jpg', { type: 'image/jpeg' })).then(({ base64, mime }) => {
          img.current = { base64, mime };
          setError('');
        });
      },
      'image/jpeg',
      0.92,
    );
  }

  function handleGalleryPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !f.type.startsWith('image/')) return;
    stopPhotoCamera();
    setPreview((prev) => {
      if (prev) revokePreview(prev);
      return URL.createObjectURL(f);
    });
    void fileToBase64(f).then(({ base64, mime }) => {
      img.current = { base64, mime };
      setError('');
    });
    e.target.value = '';
  }

  function retakePhoto() {
    stopPhotoCamera();
    setPreview((prev) => {
      if (prev) revokePreview(prev);
      return '';
    });
    img.current = null;
  }

  function shootAgainFromCamera() {
    retakePhoto();
    void startPhotoCamera();
  }

  async function analyse() {
    if (!img.current) return;
    setLoading(true); setError('');
    try {
      if (mode === 'food') {
        const f = await identifyFoodFromImage(img.current.base64, img.current.mime, notes);
        onProduct(identifiedFoodToProduct(f as IdentifiedFood));
      } else if (mode === 'fridge') {
        onFridge(await analyseFridgePhoto(img.current.base64, img.current.mime));
      } else if (mode === 'receipt') {
        onReceipt(await parseReceiptImage(img.current.base64, img.current.mime));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  }

  const kimiReady = hasKimiApiKey();
  const isPhotoMode = mode !== 'barcode';
  const analyseLabel =
    mode === 'food' ? 'Identify meal' : mode === 'fridge' ? 'Analyse pantry' : 'Read receipt';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* Viewfinder */}
      <div
        style={{
          ...sh.viewfinder,
          overflow: isPhotoMode && (preview || photoCamActive) ? 'hidden' : 'visible',
          minHeight: mode === 'barcode' ? 280 : 300,
        }}
      >
        {mode === 'barcode' && (
          <div id="qr-scan-unified" style={{ width: '100%', minHeight: 240, alignSelf: 'stretch' }} />
        )}

        {isPhotoMode && photoCamActive && !preview && (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              background: '#000',
            }}
          />
        )}

        {/* Barcode idle */}
        {mode === 'barcode' && !scanning && !loading && (
          <div style={sh.vfOverlay}>
            <span style={{ fontSize: 38 }}>📦</span>
            <span style={D.body}>Point camera at a barcode, then tap Start</span>
          </div>
        )}

        {/* Photo preview */}
        {isPhotoMode && preview && (
          <img
            src={preview}
            alt="capture"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 1 }}
          />
        )}

        {/* Photo overlays (no preview) */}
        {isPhotoMode && !preview && !loading && !photoCamActive && (
          <div style={{ ...sh.vfOverlay, zIndex: 2 }}>
            <span style={{ fontSize: 38 }}>{MODES.find((m) => m.id === mode)?.emoji}</span>
            <span style={D.body}>Use live camera or pick a photo from your library</span>
          </div>
        )}

        {isPhotoMode && photoCamActive && !preview && !loading && (
          <div style={{ ...sh.vfOverlay, zIndex: 2, pointerEvents: 'none' }}>
            <span style={{ ...D.body, fontWeight: 600, letterSpacing: '0.04em', textShadow: '0 1px 8px rgba(0,0,0,0.6)' }}>
              Align in frame, then Capture
            </span>
          </div>
        )}

        {/* Loading spinner */}
        {loading && (
          <div style={{ ...sh.vfOverlay, zIndex: 4 }}>
            <div style={sh.spinner} />
            <span style={D.body}>{mode === 'barcode' ? 'Looking up product…' : 'Analysing image…'}</span>
          </div>
        )}
      </div>

      {/* Mode pills */}
      <div style={sh.modePills}>
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            style={{ ...sh.modePill, ...(mode === m.id ? sh.modePillActive : {}) }}
            onClick={() => setMode(m.id)}
          >
            {m.emoji} {m.label}
          </button>
        ))}
      </div>

      {/* Barcode actions */}
      {mode === 'barcode' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 0 0' }}>
          {!scanning
            ? <button style={{ ...D.btnPrimary, width: '100%' }} onClick={startBarcode} disabled={loading}>Start Camera Scanner</button>
            : <button style={{ ...D.btnOutline, width: '100%' }} onClick={stopScanner}>Stop Camera</button>
          }
          <div style={sh.divider}>or type barcode manually</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              style={D.input}
              placeholder="EAN-13 / UPC"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleManualBarcode()}
            />
            <button style={{ ...D.btnPrimary, flexShrink: 0 }} onClick={handleManualBarcode} disabled={!manualCode.trim() || loading}>Go</button>
          </div>
        </div>
      )}

      {/* Photo mode — live camera + gallery */}
      {isPhotoMode && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 0 0' }}>
          {!kimiReady && (
            <div style={sh.notice}>
              Set <code>MOONSHOT_API_KEY</code> in <strong>.env</strong> to use AI image features.
            </div>
          )}
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryPick}
            style={{ display: 'none' }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {!photoCamActive && !preview && (
              <button
                style={{ ...D.btnPrimary, width: '100%' }}
                type="button"
                disabled={loading}
                onClick={() => void startPhotoCamera()}
              >
                Open camera
              </button>
            )}
            {photoCamActive && !preview && (
              <>
                <button
                  style={{ ...D.btnPrimary, width: '100%' }}
                  type="button"
                  disabled={loading}
                  onClick={capturePhotoFromVideo}
                >
                  Capture photo
                </button>
                <button style={{ ...D.btnOutline, width: '100%' }} type="button" onClick={stopPhotoCamera}>
                  Stop camera
                </button>
              </>
            )}
            {!preview && (
              <button
                style={{ ...D.btnOutline, width: '100%' }}
                type="button"
                disabled={loading}
                onClick={() => galleryRef.current?.click()}
              >
                Choose from gallery
              </button>
            )}
            {preview && (
              <>
                <button style={{ ...D.btnOutline, width: '100%' }} type="button" onClick={retakePhoto}>
                  Retake
                </button>
                <button style={{ ...D.btnOutline, width: '100%' }} type="button" onClick={shootAgainFromCamera}>
                  Shoot again (camera)
                </button>
                <button style={{ ...D.btnOutline, width: '100%' }} type="button" onClick={() => galleryRef.current?.click()}>
                  Pick another from gallery
                </button>
              </>
            )}
          </div>

          {mode === 'food' && preview && (
            <input
              style={D.input}
              placeholder="Optional detail — e.g. large bowl of dahl with rice"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          )}
          <button
            style={{ ...D.btnPrimary, width: '100%', opacity: preview && kimiReady && !loading ? 1 : 0.4 }}
            type="button"
            disabled={!preview || !kimiReady || loading}
            onClick={() => void analyse()}
          >
            {loading ? 'Analysing…' : analyseLabel}
          </button>
          {mode === 'food' && (
            <p style={{ ...D.hint, textAlign: 'center' }}>
              Kimi estimates nutrition for the visible portion — review before saving.
            </p>
          )}
        </div>
      )}

      {error && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={sh.errorBox}>{error}</div>
          {/* Barcode not found: offer AI photo fallback */}
          {missedBarcode && (
            <div style={sh.fallbackBox}>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                This product isn't in the food database yet. You can:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {hasKimiApiKey() && (
                  <button
                    style={{ ...D.btnPrimary, width: '100%' }}
                    onClick={() => { setMode('food'); setError(''); }}
                  >
                    📸 Take a product photo — AI will estimate nutrition
                  </button>
                )}
                <button
                  style={{ ...D.btnOutline, width: '100%' }}
                  onClick={() => { setManualCode(''); setError(''); setMissedBarcode(''); document.getElementById('name-search-input')?.focus(); }}
                >
                  🔍 Search by product name
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Fridge result ────────────────────────────────────────────────────────────
function FridgeResult({ result, onDismiss }: { result: FridgeInventory; onDismiss: () => void }) {
  const CAT: Record<string, string> = { protein: 'Protein', dairy: 'Dairy', produce: 'Produce', grain: 'Grain', condiment: 'Condiment', other: 'Other' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ ...D.h2, fontSize: 16 }}>Pantry snapshot</div>
        <button style={D.btnGhost} onClick={onDismiss}>✕ Clear</button>
      </div>
      <div style={sh.resultCard}>
        <div style={D.label}>Items detected ({result.items.length})</div>
        {result.items.map((it, i) => (
          <div key={i} style={sh.resultRow}>
            <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{it.name}</span>
            <span style={D.hint}>{CAT[it.category] ?? it.category} · {it.estimatedQuantity}</span>
          </div>
        ))}
      </div>
      <div style={{ ...sh.resultCard, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={D.label}>Vegetarian score</div>
          <p style={{ ...D.body, marginTop: 4, maxWidth: 260 }}>{result.summary}</p>
        </div>
        <div style={{ fontSize: 32, fontWeight: 300, color: result.vegetarianScore >= 70 ? 'var(--success)' : 'var(--warn)', marginLeft: 12 }}>{result.vegetarianScore}</div>
      </div>
      {result.missingStagleItems.length > 0 && (
        <div style={sh.resultCard}>
          <div style={D.label}>Consider stocking</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {result.missingStagleItems.map((it) => <span key={it} style={sh.chip}>{it}</span>)}
          </div>
        </div>
      )}
      <button
        style={{ ...D.btnOutline, width: '100%' }}
        onClick={() => { localStorage.setItem('veggie_pantry', JSON.stringify(result.items.map((i) => i.name))); alert('Pantry saved to Advisor!'); }}
      >
        Save pantry to Advisor
      </button>
    </div>
  );
}

// ─── Receipt result ───────────────────────────────────────────────────────────
function ReceiptResult({
  result,
  onDismiss,
  onProduct,
}: {
  result: ParsedReceipt;
  onDismiss: () => void;
  onProduct: (p: FoodProduct) => void;
}) {
  const [logging, setLogging] = useState<Record<number, 'searching' | 'estimating' | 'done' | 'error'>>({});

  async function logItem(name: string, price: number | undefined, idx: number) {
    setLogging((s) => ({ ...s, [idx]: 'searching' }));
    try {
      // 1. Try Open Food Facts name search first
      const results = await searchByName(name, 5);
      if (results.length > 0) {
        setLogging((s) => ({ ...s, [idx]: 'done' }));
        onProduct(results[0]);
        return;
      }
      // 2. Fallback to AI text estimation
      if (hasKimiApiKey()) {
        setLogging((s) => ({ ...s, [idx]: 'estimating' }));
        const portionHint = price != null ? `approx £${price.toFixed(2)} UK retail price` : undefined;
        const estimated = await estimateNutritionByName(name, portionHint);
        setLogging((s) => ({ ...s, [idx]: 'done' }));
        onProduct(identifiedFoodToProduct(estimated));
      } else {
        setLogging((s) => ({ ...s, [idx]: 'error' }));
      }
    } catch {
      setLogging((s) => ({ ...s, [idx]: 'error' }));
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ ...D.h2, fontSize: 16 }}>Receipt</div>
        <button style={D.btnGhost} onClick={onDismiss}>✕ Clear</button>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ ...sh.resultCard, flex: 1, alignItems: 'center', textAlign: 'center' }}>
          <div style={D.label}>Vegetarian</div>
          <div style={{ fontSize: 28, fontWeight: 300, color: 'var(--success)' }}>{result.vegetarianPercentage}%</div>
        </div>
        {result.totalSpend != null && (
          <div style={{ ...sh.resultCard, flex: 1, alignItems: 'center', textAlign: 'center' }}>
            <div style={D.label}>Total spend</div>
            <div style={{ fontSize: 28, fontWeight: 300 }}>£{result.totalSpend.toFixed(2)}</div>
          </div>
        )}
      </div>
      {result.nonVegItems.length > 0 && (
        <div style={{ ...sh.resultCard, background: 'var(--danger-bg)', borderColor: 'rgba(220,38,38,.2)' }}>
          <div style={{ ...D.label, color: 'var(--danger)' }}>Non-vegetarian items</div>
          <p style={{ fontSize: 13, color: 'var(--danger)', marginTop: 4 }}>{result.nonVegItems.join(', ')}</p>
        </div>
      )}
      <div style={sh.resultCard}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
          <div style={D.label}>All items ({result.items.length})</div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Tap + to log as a meal</div>
        </div>
        {result.items.map((it, i) => {
          const state = logging[i];
          const isBusy = state === 'searching' || state === 'estimating';
          const label = state === 'searching' ? '…' : state === 'estimating' ? 'AI…' : state === 'error' ? '!' : '+';
          const btnColor = state === 'error' ? 'var(--danger)' : 'var(--accent)';
          return (
            <div key={i} style={{ ...sh.resultRow, alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.name}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                  {!it.isVegetarian && <span style={{ fontSize: 10, color: 'var(--danger)' }}>not veg</span>}
                  {it.price != null && <span style={{ ...D.hint }}> £{it.price.toFixed(2)}</span>}
                  {state === 'searching' && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Searching database…</span>}
                  {state === 'estimating' && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>AI estimating…</span>}
                  {state === 'error' && <span style={{ fontSize: 10, color: 'var(--danger)' }}>Not found — try searching by name</span>}
                </div>
              </div>
              {it.isVegetarian && (
                <button
                  style={{
                    flexShrink: 0,
                    background: 'none',
                    border: `1.5px solid ${btnColor}`,
                    color: btnColor,
                    borderRadius: 6,
                    width: 28,
                    height: 28,
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: isBusy ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    marginLeft: 10,
                  }}
                  disabled={isBusy || state === 'done'}
                  title={`Log ${it.name} as a meal`}
                  onClick={() => logItem(it.name, it.price, i)}
                >
                  {label}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {!hasKimiApiKey() && (
        <p style={{ ...D.hint, textAlign: 'center' }}>
          Set <code>MOONSHOT_API_KEY</code> in <strong>.env</strong> to enable AI nutrition estimation when items are not found in the database.
        </p>
      )}
    </div>
  );
}

// ─── Search panel ─────────────────────────────────────────────────────────────
function SearchPanel({ onProduct }: { onProduct: (p: FoodProduct) => void }) {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState<FoodProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function search() {
    if (!query.trim()) return;
    setLoading(true); setSearched(true);
    try { setResults(await searchByName(query)); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          id="name-search-input"
          style={D.input}
          placeholder="Search food — tofu, oat milk, lentils…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
        />
        <button style={{ ...D.btnPrimary, flexShrink: 0 }} onClick={search} disabled={loading}>
          {loading ? '…' : 'Search'}
        </button>
      </div>
      {!loading && searched && results.length === 0 && (
        <p style={{ ...D.body, textAlign: 'center', padding: '16px 0' }}>No results found.</p>
      )}
      {results.map((p) => (
        <div key={p.id} style={sh.searchRow} onClick={() => onProduct(p)}>
          {p.imageUrl ? <img src={p.imageUrl} alt={p.name} style={sh.thumb} /> : <div style={sh.thumbPH} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>{p.name}</div>
            {p.brand && <div style={D.hint}>{p.brand}</div>}
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent)' }}>{p.nutrition.calories}</div>
            <div style={D.hint}>kcal</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ScannerPage() {
  const location = useLocation();
  const isEmbed = location.pathname.endsWith('/scan/embed');
  const profile = useNutritionStore((s) => s.profile);
  const addMeal = useNutritionStore((s) => s.addMeal);

  const [product, setProduct]   = useState<FoodProduct | null>(null);
  const [fridge,  setFridge]    = useState<FridgeInventory | null>(null);
  const [receipt, setReceipt]   = useState<ParsedReceipt | null>(null);
  const [toast,   setToast]     = useState('');

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 3000); }

  function handleProduct(p: FoodProduct) {
    setFridge(null); setReceipt(null); setProduct(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLog(servings: number, mealType: LoggedMeal['mealType']) {
    if (!product) return;
    const meal: LoggedMeal = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      product, servings, loggedAt: new Date().toISOString(), mealType,
    };
    addMeal(meal); emitNutritionLog(meal);
    showToast(`${product.name} saved.`);
    setProduct(null);
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: isEmbed ? 24 : 110 }}>
      {!isEmbed && <PageHeader title="Log Food" sub="Scan a barcode, take a photo, or search" />}
      <div style={{ maxWidth: 700, margin: '0 auto', padding: '24px 20px 0' }}>
      {toast && <div style={{ ...sh.toast, bottom: isEmbed ? 24 : 88 }}>{toast}</div>}

      <div style={{ marginBottom: 20 }}>
        <div style={D.label}>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
        <h2 style={{ ...D.h1, marginTop: 4 }}>Log Food</h2>
        <p style={{ ...D.body, marginTop: 4 }}>Use the camera for barcodes, meals, pantry, and receipts — or search by name.</p>
      </div>

      {/* Product card — shown after any scan method finds a product */}
      {product ? (
        <>
          <button style={{ ...D.btnGhost, marginBottom: 16 }} onClick={() => setProduct(null)}>← Back to scanner</button>
          <ProductCard product={product} onLog={handleLog} userAllergens={profile?.allergens ?? []} />
        </>
      ) : (
        <>
          <UnifiedScanner
            onProduct={handleProduct}
            onFridge={(inv) => { setProduct(null); setReceipt(null); setFridge(inv); }}
            onReceipt={(r) => { setProduct(null); setFridge(null); setReceipt(r); }}
          />

          {/* Fridge / receipt results appear inline below the scanner */}
          {fridge && (
            <div style={{ marginTop: 24 }}>
              <FridgeResult result={fridge} onDismiss={() => setFridge(null)} />
            </div>
          )}
          {receipt && (
            <div style={{ marginTop: 24 }}>
              <ReceiptResult result={receipt} onDismiss={() => setReceipt(null)} onProduct={handleProduct} />
            </div>
          )}

          {/* Search — always visible */}
          <div style={sh.searchSection}>
            <div style={sh.divider}>or search by name</div>
            <SearchPanel onProduct={handleProduct} />
          </div>
        </>
      )}
      </div>{/* inner padding div */}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const sh: Record<string, React.CSSProperties> = {
  // Scanner
  viewfinder:    { background: '#f8f7f5', border: '1px solid var(--border)', minHeight: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  vfOverlay:     { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 },
  spinner:       { width: 28, height: 28, border: '2px solid var(--accent)', borderTop: '2px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' },
  modePills:     { display: 'flex', gap: 0, borderBottom: '1px solid var(--border)', marginTop: 0 },
  modePill:      { flex: 1, background: 'transparent', border: 'none', borderBottom: '2px solid transparent', padding: '8px 4px', fontSize: 11, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase' as const, color: 'var(--text-muted)', cursor: 'pointer', transition: 'color .15s', marginBottom: -1 },
  modePillActive:{ borderBottomColor: 'var(--text-primary)', color: 'var(--text-primary)' },
  notice:        { background: 'var(--surface)', border: '1px solid var(--border)', padding: '10px 14px', fontSize: 12, color: 'var(--text-secondary)' },
  divider:       { display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.1em', margin: '8px 0', textTransform: 'uppercase' as const },
  errorBox:      { background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,.2)', padding: '10px 14px', fontSize: 13, color: 'var(--danger)' },
  fallbackBox:   { background: 'var(--surface)', border: '1px solid var(--border)', padding: '14px 16px', display: 'flex', flexDirection: 'column' as const, gap: 4 },
  // Product card
  productCard:   { background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,.05)' },
  scoreCircle:   { width: 64, height: 64, borderRadius: '50%', border: '2px solid', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 600, flexShrink: 0 },
  nutriTable:    { background: 'rgba(0,0,0,.02)', border: '1px solid var(--border)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 0 },
  nutriRow:      { display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0', borderBottom: '1px solid var(--border)' },
  servCtrl:      { display: 'flex', gap: 8, alignItems: 'center', border: '1px solid var(--border)', padding: '6px 12px' },
  servBtn:       { background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: 'var(--text-primary)', width: 24, textAlign: 'center' },
  vegBadge:      { background: 'var(--success-bg)', border: '1px solid var(--greenBorder)', color: 'var(--success)', fontSize: 10, padding: '2px 8px', letterSpacing: '0.05em' },
  warnBadge:     { background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,.2)', color: 'var(--danger)', fontSize: 10, padding: '2px 8px' },
  // Results
  resultCard:    { background: 'var(--surface)', border: '1px solid var(--border)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 },
  resultRow:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', borderBottom: '1px solid var(--border)', fontSize: 13 },
  chip:          { background: 'transparent', border: '1px solid var(--border-md)', padding: '4px 10px', fontSize: 11 },
  // Search
  searchSection: { marginTop: 32 },
  searchRow:     { display: 'flex', gap: 12, alignItems: 'center', background: 'var(--surface)', border: '1px solid var(--border)', padding: '10px 14px', cursor: 'pointer' },
  thumb:         { width: 44, height: 44, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--border)' },
  thumbPH:       { width: 44, height: 44, background: 'var(--surface-hover)', flexShrink: 0 },
  // Toast
  toast:         { position: 'fixed', bottom: 88, left: '50%', transform: 'translateX(-50%)', background: 'var(--text-primary)', color: '#fff', padding: '10px 20px', fontSize: 12, letterSpacing: '0.05em', zIndex: 999, whiteSpace: 'nowrap', boxShadow: '0 4px 20px rgba(0,0,0,.2)' },
};
