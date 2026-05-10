import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express from 'express';

import { findNearbyPlaces } from '../src/services/nearbyPlacesService.js';
import { analyzeGoalNarrative } from '../src/services/kimiGoalService.js';
import {
  analyzeShelfPhoto,
  analyzeReceiptPhoto,
  analyzeBloodReport,
  extractIngredientsFromText,
  recommendMeals,
} from '../src/services/mealAdvisorService.js';
import { analyzeNearbyPlaces as runGooglePlacesMapAgent } from '../src/services/mapAgentService.js';
import { fetchByBarcode, searchByName } from '../src/services/openFoodFacts.js';
import type { PlaceResult } from '../src/services/googlePlacesService.js';

// Locate the project root robustly across local dev (tsx) and Vercel serverless
// (where import.meta.url points to the bundle, not the source tree).
function findProjectRoot(): string {
  const HTML = 'nutrifix.html';
  // Vercel: process.cwd() is /var/task — the project root
  if (fs.existsSync(path.join(process.cwd(), HTML))) return process.cwd();
  // Local dev: walk up from this module file
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  for (const dir of [moduleDir, path.resolve(moduleDir, '..'), path.resolve(moduleDir, '../..')]) {
    if (fs.existsSync(path.join(dir, HTML))) return dir;
  }
  return process.cwd();
}

const PROJECT_ROOT  = findProjectRoot();
const NUTRIFIX_HTML = path.join(PROJECT_ROOT, 'nutrifix.html');

// ─── Config injection script ──────────────────────────────────────────────────
function resolveVeggieScanSrc(req: express.Request): string {
  const fromEnv = process.env.VEGGIE_SCAN_EMBED?.trim();
  if (fromEnv) return fromEnv;
  const builtIndex = path.join(PROJECT_ROOT, 'dist', 'index.html');
  if (fs.existsSync(builtIndex)) {
    const xf = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
    const proto = xf || (req.protocol === 'https' ? 'https' : 'http');
    const host = req.get('host') || '127.0.0.1:8787';
    return `${proto}://${host}/tracker/scan/embed`;
  }
  const devPort = process.env.VITE_DEV_PORT?.trim() || '5173';
  return `http://127.0.0.1:${devPort}/scan/embed`;
}

function buildInjection(req: express.Request): string {
  const veggieScanSrc = resolveVeggieScanSrc(req);
  const moonshotKey   = process.env.MOONSHOT_API_KEY?.trim() ?? '';
  const kimiModel     = process.env.KIMI_MODEL?.trim()       ?? 'moonshot-v1-8k';
  const googleMapsKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
    || process.env.GOOGLE_MAPS_API_KEY?.trim()
    || '';

  return `<script>
(function () {
  var MOONSHOT_KEY  = ${JSON.stringify(moonshotKey)};
  var KIMI_MODEL    = ${JSON.stringify(kimiModel)};
  var GMAPS_KEY     = ${JSON.stringify(googleMapsKey)};
  var VEGGIE_SCAN_SRC = ${JSON.stringify(veggieScanSrc)};

  window.__NUTRIFIX_CONFIG = { MOONSHOT_KEY, KIMI_MODEL, GMAPS_KEY, API_BASE: '', VEGGIE_SCAN_SRC };

  window.gm_authFailure = function () {
    try { window.dispatchEvent(new CustomEvent('nutrifix-gmaps-auth-fail')); } catch (e) {}
  };

  if (MOONSHOT_KEY) {
    var LS_KEY_NAMES = [
      'moonshot_api_key', 'kimi_api_key', 'openai_api_key',
      'api_key', 'nutrifix_api_key', 'nutrifix_kimi_key',
      'ai_api_key', 'llm_api_key',
    ];
    try {
      LS_KEY_NAMES.forEach(function (k) {
        if (!localStorage.getItem(k)) localStorage.setItem(k, MOONSHOT_KEY);
      });
    } catch (e) {}
  }

  var _fetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input
            : (input instanceof Request ? input.url : String(input));

    var barcodeM = url.match(/openfoodfacts\\.org\\/api\\/v0\\/product\\/([^.?/]+)/);
    if (barcodeM) {
      return _fetch('/api/openfood/barcode/' + encodeURIComponent(barcodeM[1]))
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var body = JSON.stringify({ status: j.product ? 1 : 0, product: j.product ?? {} });
          return new Response(body, { headers: { 'Content-Type': 'application/json' } });
        });
    }

    if (url.includes('openfoodfacts.org/api/v2/search')) {
      var qs    = url.split('?')[1] ?? '';
      var p     = new URLSearchParams(qs);
      var q     = p.get('search_terms') ?? p.get('q') ?? '';
      var limit = p.get('page_size') ?? '12';
      return _fetch('/api/openfood/search?q=' + encodeURIComponent(q) + '&pageSize=' + limit)
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var body = JSON.stringify({ count: (j.products ?? []).length, products: j.products ?? [] });
          return new Response(body, { headers: { 'Content-Type': 'application/json' } });
        });
    }

    if (url.includes('overpass-api.de/api/interpreter') && init?.body) {
      var raw = typeof init.body === 'string' ? init.body : '';
      var latM = raw.match(/around:(\\d+),([\\d.\\-]+),([\\d.\\-]+)/);
      if (latM) {
        return _fetch('/api/osm/places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat: parseFloat(latM[2]), lon: parseFloat(latM[3]), radiusM: parseInt(latM[1], 10) }),
        }).then(function (r) { return r.json(); })
          .then(function (j) {
            var elements = (j.places ?? []).map(function (pl: { id: string; lat: number; lon: number; tags?: Record<string, string> }) {
              return { id: pl.id, type: 'node', lat: pl.lat, lon: pl.lon, tags: pl.tags ?? {} };
            });
            var body = JSON.stringify({ elements });
            return new Response(body, { headers: { 'Content-Type': 'application/json' } });
          });
      }
    }

    return _fetch(input, init);
  };
})();
</script>`;
}

// ─── Serve NutriFix HTML with injected config ─────────────────────────────────
function serveNutriFix(req: express.Request, res: express.Response) {
  try {
    const raw      = fs.readFileSync(NUTRIFIX_HTML, 'utf-8');
    const injection = buildInjection(req);
    const patched  = raw.replace(/<head([^>]*)>/i, (m) => m + injection);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(patched);
  } catch (e) {
    console.error('[nutrifix] Failed to read HTML file:', e);
    res.status(500).send('Could not load NutriFix UI — check that "nutrifix.html" exists in the project root.');
  }
}

// ─── Express app ──────────────────────────────────────────────────────────────
const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: true }));
app.use(express.json({ limit: '20mb' }));

app.get('/', (req, res) => serveNutriFix(req, res));
app.get('/nutrifix-bundle', (req, res) => serveNutriFix(req, res));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'nutrifix-api' });
});

app.get('/api/diagnose/gmaps', async (_req, res) => {
  const key = process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || process.env.GOOGLE_MAPS_API_KEY?.trim() || '';
  if (!key) {
    res.json({ ok: false, reason: 'NO_KEY', detail: 'No VITE_GOOGLE_MAPS_API_KEY in .env' });
    return;
  }
  try {
    const url = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&v=weekly`;
    const r = await fetch(url, { headers: { 'Referer': 'http://localhost/' } });
    const body = await r.text();
    if (body.includes('ApiNotActivatedMapError') || body.includes('MapsNotActivated')) {
      res.json({ ok: false, reason: 'API_NOT_ENABLED', detail: 'Enable "Maps JavaScript API" in Google Cloud Console.' });
    } else if (body.includes('RefererNotAllowedMapError')) {
      res.json({ ok: false, reason: 'REFERRER_BLOCKED', detail: 'Add your domain to HTTP referrer restrictions in Cloud Console.' });
    } else if (body.includes('NoApiKeys') || body.includes('InvalidKeyMapError')) {
      res.json({ ok: false, reason: 'INVALID_KEY', detail: 'Key was rejected. Double-check VITE_GOOGLE_MAPS_API_KEY.' });
    } else if (body.includes('BillingNotEnabledMapError')) {
      res.json({ ok: false, reason: 'BILLING_DISABLED', detail: 'Enable billing in Google Cloud Console.' });
    } else if (r.status >= 400) {
      res.json({ ok: false, reason: `HTTP_${r.status}`, detail: body.slice(0, 400) });
    } else {
      res.json({ ok: true, reason: 'KEY_VALID', detail: 'Maps JS API loaded successfully.' });
    }
  } catch (e) {
    res.json({ ok: false, reason: 'NETWORK_ERROR', detail: String(e) });
  }
});

/** Vite app (scanner iframe + SPA) — only present when built with TRACKER_BASE=/tracker/ */
const trackerDistIndex = path.join(PROJECT_ROOT, 'dist', 'index.html');
if (fs.existsSync(trackerDistIndex)) {
  const trackerDistDir = path.join(PROJECT_ROOT, 'dist');
  app.use('/tracker', express.static(trackerDistDir));
  app.use('/tracker', (_req, res) => { res.sendFile(trackerDistIndex); });
}

// ─── OpenFoodFacts ────────────────────────────────────────────────────────────
app.get('/api/openfood/barcode/:code', async (req, res, next) => {
  try {
    const product = await fetchByBarcode(req.params.code);
    res.json({ product });
  } catch (e) { next(e); }
});

app.get('/api/openfood/search', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (!q) { res.status(400).json({ error: 'Missing q query parameter' }); return; }
    const pageSize = Math.min(24, Math.max(1, Number(req.query.pageSize) || 12));
    const products = await searchByName(q, pageSize);
    res.json({ products });
  } catch (e) { next(e); }
});

// ─── OSM / Overpass ───────────────────────────────────────────────────────────
app.post('/api/osm/places', async (req, res, next) => {
  try {
    const lat     = Number(req.body?.lat);
    const lon     = Number(req.body?.lon);
    const radiusM = req.body?.radiusM != null ? Number(req.body.radiusM) : 3000;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: 'Body must include numeric lat and lon' });
      return;
    }
    const places = await findNearbyPlaces(lat, lon, radiusM);
    res.json({ places });
  } catch (e) { next(e); }
});

// ─── Map agent ────────────────────────────────────────────────────────────────
app.post('/api/map-agent/analyze', async (req, res, next) => {
  try {
    const places = req.body?.places as PlaceResult[] | undefined;
    if (!Array.isArray(places)) {
      res.status(400).json({ error: 'Body must include places: PlaceResult[]' });
      return;
    }
    const result = await runGooglePlacesMapAgent(places);
    res.json(result);
  } catch (e) { next(e); }
});

// ─── Goal narrative ───────────────────────────────────────────────────────────
app.post('/api/goals/analyze-narrative', async (req, res, next) => {
  try {
    const userText = String(req.body?.userText ?? '');
    const result   = await analyzeGoalNarrative(userText);
    res.json(result);
  } catch (e) { next(e); }
});

// ─── Meal advisor ─────────────────────────────────────────────────────────────
app.post('/api/meal-advisor/shelf', async (req, res, next) => {
  try {
    const base64 = String(req.body?.base64 ?? '');
    const mime   = String(req.body?.mime   ?? 'image/jpeg');
    if (!base64) { res.status(400).json({ error: 'Body must include base64 image data' }); return; }
    res.json(await analyzeShelfPhoto(base64, mime));
  } catch (e) { next(e); }
});

app.post('/api/meal-advisor/receipt', async (req, res, next) => {
  try {
    const base64 = String(req.body?.base64 ?? '');
    const mime   = String(req.body?.mime   ?? 'image/jpeg');
    if (!base64) { res.status(400).json({ error: 'Body must include base64 image data' }); return; }
    res.json(await analyzeReceiptPhoto(base64, mime));
  } catch (e) { next(e); }
});

app.post('/api/meal-advisor/blood-report', async (req, res, next) => {
  try {
    const base64 = String(req.body?.base64 ?? '');
    const mime   = String(req.body?.mime   ?? 'image/jpeg');
    if (!base64) { res.status(400).json({ error: 'Body must include base64 image data' }); return; }
    res.json(await analyzeBloodReport(base64, mime));
  } catch (e) { next(e); }
});

app.post('/api/meal-advisor/extract-ingredients', async (req, res, next) => {
  try {
    const rawText = String(req.body?.rawText ?? '');
    if (!rawText.trim()) { res.status(400).json({ error: 'Body must include rawText' }); return; }
    res.json({ ingredients: await extractIngredientsFromText(rawText) });
  } catch (e) { next(e); }
});

app.post('/api/meal-advisor/recommend', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Expected JSON body' }); return;
    }
    res.json(await recommendMeals(req.body));
  } catch (e) { next(e); }
});

// ─── Error handler ────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : 'Server error';
  console.error('[api]', err);
  res.status(500).json({ error: message });
});

export default app;
