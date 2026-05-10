import { useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, useMap } from '@vis.gl/react-google-maps';
import { getUserLocation, getLocationByIP, findNearbyPlaces } from '../services/nearbyPlacesService';
import { useNutritionStore } from '../store/nutritionStore';
import { getKimiApiKey, getKimiModel } from '../services/kimiGoalService';
import { PageHeader } from '../App';
import { D } from '../design';
import type { NearbyPlace } from '../services/nearbyPlacesService';
import type { UserProfile } from '../types';

const GMAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();

// ─── Types ────────────────────────────────────────────────────────────────────
interface AgentRec {
  topVeg:   { name: string; reason: string } | null;
  topStore: { name: string; reason: string } | null;
  insight:  string;
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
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

// ─── AI chat for a selected place ─────────────────────────────────────────────
async function askPlaceAI(place: NearbyPlace, profile: UserProfile | null, question: string): Promise<string> {
  const key   = getKimiApiKey();
  const model = getKimiModel();
  if (!key) throw new Error('No AI key set.');

  const dietCtx = profile
    ? `User follows a ${profile.dietType} diet. Goal: ${profile.healthGoal}. Daily calories: ${profile.dailyCalories} kcal.`
    : 'User is vegetarian.';

  const system = place.category === 'vegetarian'
    ? `You are a vegetarian nutrition advisor. ${dietCtx} Given a restaurant, respond in 2-3 sentences: why the cuisine suits their goals, what to order, nutritional benefits. Be specific and warm. No bullet points.`
    : `You are a vegetarian grocery advisor. ${dietCtx} Given a supermarket, respond in 2-3 sentences: key plant-based items to source, sections to prioritise, smart shopping tips. Be specific and warm. No bullet points.`;

  const placeInfo = [
    `"${place.name}"`,
    place.category === 'vegetarian' ? 'vegetarian restaurant' : 'supermarket',
    place.distanceM ? (place.distanceM < 1000 ? `${place.distanceM}m away` : `${(place.distanceM/1000).toFixed(1)}km away`) : '',
    place.address ?? '',
  ].filter(Boolean).join(' · ');

  const userMsg = question.trim()
    ? `${placeInfo}\n\nQuestion: ${question}`
    : place.category === 'vegetarian'
      ? `${placeInfo}\n\nWhy is this restaurant good for me and what should I order?`
      : `${placeInfo}\n\nWhat plant-based essentials should I source here?`;

  const res = await fetch('https://api.moonshot.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, temperature: 0.4, max_tokens: 280,
      messages: [{ role: 'system', content: system }, { role: 'user', content: userMsg }] }),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(detail?.error?.message ?? `AI request failed (${res.status})`);
  }
  const data = await res.json();
  return (data.choices?.[0]?.message?.content ?? '').trim();
}

async function runAgent(places: NearbyPlace[]): Promise<AgentRec> {
  const key   = getKimiApiKey();
  const model = getKimiModel();
  if (!key) return { topVeg: null, topStore: null, insight: '' };

  const vegs   = places.filter(p => p.category === 'vegetarian').slice(0, 10);
  const stores = places.filter(p => p.category === 'supermarket').slice(0, 8);

  const fmtList = (list: NearbyPlace[]) => list.map(p =>
    `- "${p.name}" ${p.distanceM ? (p.distanceM < 1000 ? p.distanceM+'m' : (p.distanceM/1000).toFixed(1)+'km') : ''} away`
  ).join('\n');

  const prompt = `Vegetarian restaurants:\n${fmtList(vegs) || 'None'}\n\nSupermarkets:\n${fmtList(stores) || 'None'}\n\nReturn JSON: {"topVeg":{"name":"...","reason":"..."},"topStore":{"name":"...","reason":"..."},"insight":"1 sentence"} or null for missing categories.`;

  const res = await fetch('https://api.moonshot.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, temperature: 0.3, max_tokens: 300,
      messages: [
        { role: 'system', content: 'You are a local food advisor. Return only valid JSON, no markdown.' },
        { role: 'user', content: prompt },
      ] }),
  });
  if (!res.ok) return { topVeg: null, topStore: null, insight: '' };
  const data = await res.json();
  const raw  = (data.choices?.[0]?.message?.content ?? '').trim();
  try { return JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? '{}'); }
  catch { return { topVeg: null, topStore: null, insight: '' }; }
}

// ─── Chat bar (pinned to bottom of map) ───────────────────────────────────────
interface ChatBarProps {
  selected:    NearbyPlace | null;
  agentRec:    AgentRec | null;
  agentLoading: boolean;
}

function ChatBar({ selected, agentRec, agentLoading }: ChatBarProps) {
  const profile              = useNutritionStore(s => s.profile);
  const [question, setQ]     = useState('');
  const [response, setResp]  = useState('');
  const [loading,  setLoad]  = useState(false);
  const [error,    setErr]   = useState('');

  useEffect(() => { setResp(''); setErr(''); setQ(''); }, [selected?.id]);

  useEffect(() => {
    if (!selected) return;
    setLoad(true); setResp(''); setErr('');
    askPlaceAI(selected, profile, '')
      .then(setResp).catch(e => setErr(e instanceof Error ? e.message : 'Failed'))
      .finally(() => setLoad(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  async function send() {
    if (!selected || loading) return;
    const q = question.trim();
    setLoad(true); setResp(''); setErr('');
    try { setResp(await askPlaceAI(selected, profile, q)); setQ(''); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoad(false); }
  }

  const showBubble = response || error || loading || (!selected && (agentRec || agentLoading));

  return (
    <div style={cs.chatWrap}>
      {showBubble && (
        <div style={cs.bubble}>
          {(loading || (agentLoading && !selected)) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Spinner light />
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
                {loading ? `Analysing ${selected?.name ?? ''}…` : 'Scanning area…'}
              </span>
            </div>
          )}
          {agentRec && !selected && !loading && !agentLoading && (agentRec.topVeg || agentRec.topStore || agentRec.insight) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span style={cs.badge}>🤖 Agent Pick</span>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)' }}>tap a pin to ask more</span>
              </div>
              {agentRec.topVeg && (
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', lineHeight: 1.5 }}>
                  🥗 <strong>{agentRec.topVeg.name}</strong> — {agentRec.topVeg.reason}
                </span>
              )}
              {agentRec.topStore && (
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', lineHeight: 1.5 }}>
                  🛒 <strong>{agentRec.topStore.name}</strong> — {agentRec.topStore.reason}
                </span>
              )}
              {agentRec.insight && (
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 5, marginTop: 2 }}>
                  {agentRec.insight}
                </span>
              )}
            </div>
          )}
          {error && !loading && <span style={{ fontSize: 12, color: 'rgba(255,180,160,0.95)' }}>⚠ {error}</span>}
          {response && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={cs.badge}>{selected?.category === 'vegetarian' ? '🥗' : '🛒'} {selected?.name}</span>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', lineHeight: 1.6 }}>{response}</span>
            </div>
          )}
        </div>
      )}
      <div style={cs.inputRow}>
        <span style={{ fontSize: 15, flexShrink: 0 }}>
          {selected ? (selected.category === 'vegetarian' ? '🥗' : '🛒') : '💬'}
        </span>
        <input
          style={cs.input}
          placeholder={selected ? `Ask about ${selected.name}…` : 'Tap a pin to chat about it'}
          value={question}
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          disabled={!selected || loading}
        />
        <button style={{ ...cs.sendBtn, opacity: (!selected || loading) ? 0.4 : 1 }}
          onClick={send} disabled={!selected || loading}>
          {loading ? <Spinner size={12} light /> : '↑'}
        </button>
      </div>
    </div>
  );
}

// ─── Google Map (display only — no Places API needed) ─────────────────────────
interface MapViewProps {
  userPos:  { lat: number; lng: number };
  places:   NearbyPlace[];
  selected: NearbyPlace | null;
  onSelect: (p: NearbyPlace | null) => void;
  agentRec: AgentRec | null;
  agentLoading: boolean;
}

function MapView({ userPos, places, selected, onSelect, agentRec, agentLoading }: MapViewProps) {
  const map = useMap();
  useLayoutEffect(() => {
    if (map && selected) map.panTo({ lat: selected.lat, lng: selected.lon });
  }, [map, selected]);

  return (
    <>
      <Map
        defaultCenter={userPos}
        defaultZoom={14}
        mapId="veggie-search-map"
        gestureHandling="greedy"
        style={{ width: '100%', height: '100%' }}
        onClick={() => onSelect(null)}
      >
        {/* You */}
        <AdvancedMarker position={userPos} title="You are here">
          <div style={ms.userDot} />
        </AdvancedMarker>

        {/* Place pins */}
        {places.map(p => {
          const isPick = agentRec?.topVeg?.name === p.name || agentRec?.topStore?.name === p.name;
          return (
            <AdvancedMarker key={p.id}
              position={{ lat: p.lat, lng: p.lon }}
              title={p.name}
              onClick={() => onSelect(selected?.id === p.id ? null : p)}
            >
              <Pin
                background={p.category === 'vegetarian' ? '#16a34a' : '#2563eb'}
                borderColor={p.category === 'vegetarian' ? '#14532d' : '#1e3a8a'}
                glyphColor="#fff"
                glyph={isPick ? '★' : p.category === 'vegetarian' ? '🥗' : '🛒'}
                scale={selected?.id === p.id ? 1.4 : isPick ? 1.15 : 1}
              />
            </AdvancedMarker>
          );
        })}
      </Map>

      {/* Legend */}
      <div style={ms.legend}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
          Vegetarian
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563eb', display: 'inline-block' }} />
          Supermarket
        </span>
      </div>

      {/* Chat bar */}
      <ChatBar selected={selected} agentRec={agentRec} agentLoading={agentLoading} />
    </>
  );
}

// ─── Location prompt ──────────────────────────────────────────────────────────
interface LocationPromptProps {
  onPrecise: () => void;
  onQuick:   () => void;
  loading:   'precise' | 'quick' | null;
  error:     string;
}

function LocationPrompt({ onPrecise, onQuick, loading, error }: LocationPromptProps) {
  return (
    <div style={ls.promptWrap}>
      <div style={{ fontSize: 48, marginBottom: 14 }}>🗺️</div>
      <h3 style={{ ...D.h3, marginBottom: 6, textAlign: 'center' }}>Find places near you</h3>
      <p style={{ ...D.body, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 280, marginBottom: 24 }}>
        Discover vegetarian restaurants and supermarkets nearby.
      </p>
      {error && (
        <div style={{ ...ls.err, marginBottom: 16, maxWidth: 300, textAlign: 'center', fontSize: 12 }}>{error}</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 300 }}>
        <button style={{ ...D.btnPrimary, width: '100%', padding: '13px 20px', fontSize: 12 }}
          onClick={onQuick} disabled={!!loading}>
          {loading === 'quick'
            ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Spinner size={12} light /> Searching…</span>
            : <>⚡ Quick Search <span style={{ opacity: 0.7, fontWeight: 400 }}>— instant, city-level</span></>}
        </button>
        <button style={{ ...D.btnOutline, width: '100%', padding: '12px 20px', fontSize: 12 }}
          onClick={onPrecise} disabled={!!loading}>
          {loading === 'precise'
            ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Spinner size={12} /> Getting GPS…</span>
            : <>📍 Precise Location <span style={{ opacity: 0.6, fontWeight: 400 }}>— requires permission</span></>}
        </button>
      </div>
      <p style={{ ...D.hint, marginTop: 14, textAlign: 'center', maxWidth: 260 }}>
        Location is only used to search nearby places and is never stored.
      </p>
    </div>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────
type FilterTab = 'all' | 'vegetarian' | 'supermarket';

function SearchPanel() {
  const [userPos,      setUserPos]      = useState<{ lat: number; lng: number } | null>(null);
  const [locLabel,     setLocLabel]     = useState('');
  const [places,       setPlaces]       = useState<NearbyPlace[]>([]);
  const [selected,     setSelected]     = useState<NearbyPlace | null>(null);
  const [filter,       setFilter]       = useState<FilterTab>('all');
  const [locating,     setLocating]     = useState<'precise' | 'quick' | null>(null);
  const [searching,    setSearching]    = useState(false);
  const [locErr,       setLocErr]       = useState('');
  const [searchErr,    setSearchErr]    = useState('');
  const [agentRec,     setAgentRec]     = useState<AgentRec | null>(null);
  const [agentLoading, setAgentLoading] = useState(false);
  const autoRan                         = useRef(false);

  function resetSearch() {
    setLocErr(''); setSearchErr(''); setPlaces([]); setSelected(null);
    setAgentRec(null); setUserPos(null); setLocLabel('');
  }

  async function doSearch(lat: number, lng: number) {
    setSearching(true); setSearchErr('');
    try {
      const results = await findNearbyPlaces(lat, lng, 3000);
      setPlaces(results);
      if (!results.length) {
        setSearchErr('No vegetarian spots or supermarkets found within 3 km. The area may not have tagged places on OpenStreetMap yet.');
      } else {
        setAgentLoading(true);
        runAgent(results).then(setAgentRec).finally(() => setAgentLoading(false));
      }
    } catch (e) {
      setSearchErr(e instanceof Error ? e.message : 'Search failed.');
    } finally {
      setSearching(false);
    }
  }

  const locatePrecise = useCallback(async () => {
    resetSearch(); setLocating('precise');
    try {
      const { lat, lon } = await getUserLocation();
      const pos = { lat, lng: lon };
      setUserPos(pos); setLocLabel('your precise location');
      await doSearch(lat, lon);
    } catch (e) { setLocErr(e instanceof Error ? e.message : 'GPS failed.'); }
    finally { setLocating(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locateQuick = useCallback(async () => {
    resetSearch(); setLocating('quick');
    try {
      const { lat, lon, city } = await getLocationByIP();
      const pos = { lat, lng: lon };
      setUserPos(pos); setLocLabel(city ? `near ${city}` : 'your area');
      await doSearch(lat, lon);
    } catch (e) { setLocErr(e instanceof Error ? e.message : 'Quick search failed.'); }
    finally { setLocating(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-run Quick Search on first mount — no prompt needed
  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    locateQuick();
  }, [locateQuick]);

  const noKey    = !GMAPS_KEY;
  const filtered = places.filter(p => filter === 'all' || p.category === filter);

  function fmtDist(m?: number) { return !m ? '' : m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`; }

  if (noKey) return (
    <div style={ls.gate}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>🗺️</div>
      <div style={D.label}>Google Maps API key required</div>
      <p style={{ ...D.body, marginTop: 8, textAlign: 'center', maxWidth: 300 }}>
        Add your key to <strong>.env</strong> as <code>VITE_GOOGLE_MAPS_API_KEY</code>, then restart the dev server.
      </p>
      <a href="https://console.cloud.google.com/apis/library/maps-backend.googleapis.com"
        target="_blank" rel="noreferrer" style={{ marginTop: 12, fontSize: 12, color: 'var(--accent)' }}>
        Enable Maps JavaScript API →
      </a>
    </div>
  );

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Auto-loading spinner while quick search runs on mount */}
      {!userPos && locating === 'quick' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 24px', gap: 16 }}>
          <Spinner size={32} />
          <p style={{ ...D.body, color: 'var(--text-muted)', textAlign: 'center' }}>
            Finding your location…
          </p>
        </div>
      )}

      {/* Only show prompt if auto-locate failed */}
      {!userPos && !locating && (
        <LocationPrompt onPrecise={locatePrecise} onQuick={locateQuick} loading={locating} error={locErr} />
      )}

      {userPos && (
        <APIProvider apiKey={GMAPS_KEY}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Location bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ flex: 1, fontSize: 11, color: 'var(--text-muted)' }}>
                📍 Results for <strong style={{ color: 'var(--text-secondary)' }}>{locLabel}</strong>
              </span>
              <button style={{ ...D.btnGhost, fontSize: 10, padding: '5px 12px' }} onClick={resetSearch}>
                Change
              </button>
            </div>

            {searchErr && <div style={ls.err}>{searchErr}</div>}

            {/* ── Map ── */}
            <div style={ms.mapWrap}>
              {searching ? (
                <div style={ms.mapLoading}>
                  <Spinner size={28} />
                  <span style={{ ...D.body, color: 'var(--text-muted)', marginTop: 14 }}>
                    Finding places via OpenStreetMap…
                  </span>
                </div>
              ) : (
                <MapView
                  userPos={userPos}
                  places={filtered}
                  selected={selected}
                  onSelect={setSelected}
                  agentRec={agentRec}
                  agentLoading={agentLoading}
                />
              )}
            </div>

            {/* ── Filter tabs ── */}
            {places.length > 0 && (
              <div style={{ ...D.tabStrip, marginBottom: 0, marginTop: 2 }}>
                {(['all', 'vegetarian', 'supermarket'] as FilterTab[]).map(f => (
                  <button key={f} style={D.tabBtn(filter === f)} onClick={() => setFilter(f)}>
                    {f === 'all'
                      ? `All (${places.length})`
                      : f === 'vegetarian'
                      ? `🥗 Restaurants (${places.filter(p => p.category === 'vegetarian').length})`
                      : `🛒 Supermarkets (${places.filter(p => p.category === 'supermarket').length})`}
                  </button>
                ))}
              </div>
            )}

            {/* ── Place list ── */}
            {filtered.map(pl => {
              const isPick = agentRec?.topVeg?.name === pl.name || agentRec?.topStore?.name === pl.name;
              const isSel  = selected?.id === pl.id;
              return (
                <div key={pl.id} style={{
                  ...ls.card,
                  borderLeftWidth: 3,
                  borderLeftColor: pl.category === 'vegetarian' ? '#16a34a' : '#2563eb',
                  borderColor: isSel ? (pl.category === 'vegetarian' ? '#16a34a' : '#2563eb') : 'var(--border)',
                  background: isPick ? (pl.category === 'vegetarian' ? 'rgba(22,163,74,0.05)' : 'rgba(37,99,235,0.05)') : 'var(--surface)',
                }} onClick={() => setSelected(isSel ? null : pl)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{pl.name}</span>
                        <span style={{
                          fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase',
                          border: '1px solid', padding: '1px 6px',
                          color:       pl.category === 'vegetarian' ? '#16a34a' : '#2563eb',
                          borderColor: pl.category === 'vegetarian' ? '#16a34a' : '#2563eb',
                        }}>
                          {pl.category === 'vegetarian' ? 'Vegetarian' : 'Supermarket'}
                        </span>
                        {isPick && <span style={{ fontSize: 9, background: '#fbbf24', color: '#000', padding: '1px 6px' }}>★ Agent Pick</span>}
                      </div>
                      {pl.address    && <div style={{ ...D.hint, marginTop: 2 }}>{pl.address}</div>}
                      {pl.openingHours && <div style={{ ...D.hint, marginTop: 1 }}>{pl.openingHours}</div>}
                      {isPick && agentRec && (
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: 4 }}>
                          {agentRec.topVeg?.name === pl.name ? agentRec.topVeg?.reason : agentRec.topStore?.reason}
                        </div>
                      )}
                      {isSel && <div style={{ ...D.hint, marginTop: 4, color: 'var(--accent)' }}>↑ Chat with AI about this place in the map above</div>}
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      {pl.distanceM !== undefined && (
                        <div style={{ fontSize: 14, fontWeight: 300 }}>{fmtDist(pl.distanceM)}</div>
                      )}
                    </div>
                  </div>
                  {isSel && pl.website && (
                    <a href={pl.website} target="_blank" rel="noreferrer"
                      onClick={e => e.stopPropagation()}
                      style={{ fontSize: 11, color: 'var(--accent)', marginTop: 4 }}>
                      Visit website →
                    </a>
                  )}
                </div>
              );
            })}

            {filtered.length === 0 && !searching && places.length > 0 && (
              <p style={{ ...D.body, textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)' }}>
                No {filter} places found. Try another filter.
              </p>
            )}
          </div>
        </APIProvider>
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdvisorPage() {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 110 }}>
      <PageHeader title="Nearby" sub="Vegetarian restaurants &amp; grocery stores near you" />
      <div style={{ maxWidth: 700, margin: '0 auto', padding: '20px 20px 0' }}>
        <SearchPanel />
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const ms: Record<string, React.CSSProperties> = {
  mapWrap:    { position: 'relative', height: 420, border: '1px solid var(--border)', overflow: 'hidden' },
  mapLoading: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--surface)' },
  legend:     { position: 'absolute', top: 10, left: 10, zIndex: 10, pointerEvents: 'none', background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(0,0,0,0.1)', borderRadius: 4, padding: '5px 10px', display: 'flex', gap: 12, fontSize: 10, color: '#374151', backdropFilter: 'blur(4px)' },
  userDot:    { width: 16, height: 16, borderRadius: '50%', background: '#3b82f6', border: '3px solid #fff', boxShadow: '0 0 0 2px #3b82f6' },
};

const cs: Record<string, React.CSSProperties> = {
  chatWrap: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 20, background: 'linear-gradient(to top, rgba(0,0,0,0.86) 0%, rgba(0,0,0,0.62) 55%, transparent 100%)', padding: '20px 12px 10px', display: 'flex', flexDirection: 'column', gap: 8 },
  bubble:   { background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 8, padding: '10px 12px', backdropFilter: 'blur(6px)' },
  badge:    { display: 'inline-block', fontSize: 9, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' as const, background: 'rgba(255,255,255,0.15)', color: '#fff', padding: '2px 7px', borderRadius: 2, marginBottom: 4 },
  inputRow: { display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.22)', borderRadius: 8, padding: '7px 10px', backdropFilter: 'blur(8px)' },
  input:    { flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#fff', fontSize: 13, caretColor: '#fff' },
  sendBtn:  { background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 6, color: '#fff', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 14, fontWeight: 600, flexShrink: 0, transition: 'opacity .15s' },
};

const ls: Record<string, React.CSSProperties> = {
  gate:       { background: 'var(--surface)', border: '1px solid var(--border)', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' },
  promptWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 24px', textAlign: 'center' },
  err:        { background: 'var(--danger-bg)', border: '1px solid rgba(220,38,38,.2)', padding: '10px 14px', fontSize: 13, color: 'var(--danger)' },
  card:       { background: 'var(--surface)', border: '1px solid var(--border)', padding: '14px 16px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, transition: 'border-color .15s, background .15s' },
};
