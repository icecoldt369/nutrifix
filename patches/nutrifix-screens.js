// NutriFix screens
const G = "var(--green)", G2 = "var(--green-2)", MINT = "var(--mint)", INK="var(--ink)", INK2="var(--ink-2)", INK3="var(--ink-3)", LINE="var(--line)";

// ---------- shared atoms ----------
const Card = ({children, style, onClick, pad=18}) => (
  <div onClick={onClick} style={{
    background:"#fff", borderRadius:20, padding:pad,
    boxShadow:"0 1px 0 rgba(20,40,30,.04), 0 1px 2px rgba(20,40,30,.04)",
    border:"1px solid var(--line)", cursor:onClick?"pointer":"default", ...style
  }}>{children}</div>
);

const Tag = ({children, tone="mint", icon}) => {
  const tones = {
    mint:{bg:"var(--mint)", fg:"var(--green)"},
    soft:{bg:"var(--soft)", fg:"var(--ink-2)"},
    warn:{bg:"oklch(0.95 0.04 70)", fg:"oklch(0.42 0.10 70)"},
    rust:{bg:"oklch(0.95 0.04 35)", fg:"oklch(0.45 0.12 35)"},
    dark:{bg:"var(--green)", fg:"#fff"}
  }[tone];
  return <span style={{
    display:"inline-flex", alignItems:"center", gap:5,
    background:tones.bg, color:tones.fg, fontSize:12, fontWeight:500,
    padding:"5px 9px", borderRadius:999, lineHeight:1, letterSpacing:".005em"
  }}>{icon}{children}</span>;
};

const Btn = ({children, onClick, variant="primary", icon, full=true, size="md"}) => {
  const sizes = {md:{h:50, fs:15, px:18}, sm:{h:40, fs:13, px:14}};
  const s = sizes[size];
  const variants = {
    primary:{bg:G, fg:"#fff", bd:"transparent"},
    ghost:{bg:"#fff", fg:G, bd:G},
    soft:{bg:MINT, fg:G, bd:"transparent"}
  }[variant];
  return <button onClick={onClick} style={{
    width:full?"100%":"auto", height:s.h, padding:`0 ${s.px}px`,
    background:variants.bg, color:variants.fg, border:`1.5px solid ${variants.bd}`,
    borderRadius:999, fontSize:s.fs, fontWeight:600, letterSpacing:".005em",
    display:"inline-flex", alignItems:"center", justifyContent:"center", gap:8,
    cursor:"pointer"
  }}>{icon}{children}</button>;
};

const Bar = ({value, max, tone="green", height=8}) => {
  const pct = Math.min(100, (value/max)*100);
  const colors = {green:G, amber:"var(--amber)", rust:"var(--rust)"};
  return <div style={{height, background:"var(--soft)", borderRadius:999, overflow:"hidden"}}>
    <div style={{width:`${pct}%`, height:"100%", background:colors[tone], borderRadius:999, transition:"width .6s"}}/>
  </div>;
};

const Section = ({title, children, action, pad=true}) => (
  <div style={{padding:pad?"0 18px":0, marginTop:18}}>
    {title && <div style={{display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:10}}>
      <div style={{fontSize:13, fontWeight:600, color:INK2, letterSpacing:".02em", textTransform:"uppercase"}}>{title}</div>
      {action}
    </div>}
    {children}
  </div>
);

const Header = ({title, sub, right, back, onBack}) => (
  <div style={{padding:"56px 18px 6px", display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12}}>
    <div>
      {back && <button onClick={onBack} style={{display:"inline-flex", alignItems:"center", gap:4, background:"transparent", border:"none", color:G, fontSize:14, padding:0, marginBottom:8, cursor:"pointer"}}><IconBack size={18}/>Back</button>}
      <div style={{fontSize:30, fontWeight:600, letterSpacing:"-.025em", lineHeight:1.05}}>{title}</div>
      {sub && <div style={{fontSize:14, color:INK3, marginTop:6, maxWidth:300}}>{sub}</div>}
    </div>
    {right}
  </div>
);

// food image — real photo with subtle bottom-gradient
const FoodPic = ({h=140, label, src}) => (
  <div style={{
    height:h, borderRadius:14, position:"relative", overflow:"hidden",
    background:"#1f3b2f"
  }}>
    {src && <img src={src} alt="" style={{width:"100%", height:"100%", objectFit:"cover", display:"block"}}/>}
    <div style={{position:"absolute", inset:0, background:"linear-gradient(180deg, transparent 50%, rgba(0,0,0,.45))"}}/>
  </div>
);

const _R = (typeof window !== "undefined" && window.__resources) || {};
const FOOD_IMG = {
  paneer: _R.foodPaneer || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&q=70&auto=format&fit=crop",
  wrap:   _R.foodWrap   || "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=900&q=70&auto=format&fit=crop",
  dal:    _R.foodDal    || "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900&q=70&auto=format&fit=crop",
  fridge: _R.foodFridge || "https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=900&q=70&auto=format&fit=crop",
};

const COOK_IMG = {
  PS: _R.cookPS || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&q=70&auto=format&fit=crop&crop=faces",
  ML: _R.cookML || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&q=70&auto=format&fit=crop&crop=faces",
  SK: _R.cookSK || "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=240&q=70&auto=format&fit=crop&crop=faces",
};

// ---------- HOME ----------
function HomeScreen({nav}){
  const wordmark = (
    <div style={{display:"flex", alignItems:"center", gap:8}}>
      <span style={{
        display:"inline-flex", width:30, height:30, alignItems:"center", justifyContent:"center",
        background:G, color:"#fff", borderRadius:9
      }}><IconLeaf size={18}/></span>
      <span style={{fontSize:22, fontWeight:600, letterSpacing:"-.03em", color:G}}>nutrifix</span>
    </div>
  );
  return <div>
    <div style={{padding:"54px 18px 0", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
      {wordmark}
      <button style={{background:"#fff", border:"1px solid var(--line)", width:38, height:38, borderRadius:999, display:"grid", placeItems:"center", cursor:"pointer"}}><IconBell size={18} stroke={INK2}/></button>
    </div>

    <div style={{padding:"22px 18px 6px"}}>
      <div style={{fontSize:30, fontWeight:600, letterSpacing:"-.025em"}}>Hi Sam</div>
      <div style={{fontSize:14, color:INK3, marginTop:4}}>Tuesday <span className="serif" style={{fontSize:16}}>·</span> low effort day</div>
    </div>

    <Section title="Today's nutrition focus">
      <Card>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14}}>
          <div>
            <div style={{fontSize:13, color:INK3, marginBottom:2}}>On track for</div>
            <div style={{fontSize:22, fontWeight:600, letterSpacing:"-.02em"}}>Better recovery</div>
          </div>
          <Tag tone="mint" icon={<IconBolt size={12}/>}>Low effort</Tag>
        </div>

        <Macro name="Protein" v={42} max={75} unit="g" tone="green"/>
        <Macro name="Calories" v={1450} max={2200} unit="kcal" tone="green"/>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:14, padding:"12px 14px", background:"oklch(0.96 0.04 70)", borderRadius:12}}>
          <div style={{display:"flex", gap:10, alignItems:"center"}}>
            <span style={{color:"oklch(0.5 0.13 70)"}}><IconWarn size={18}/></span>
            <div>
              <div style={{fontSize:13, fontWeight:600}}>Iron running low</div>
              <div style={{fontSize:12, color:INK3}}>3rd day below target — prioritise tonight</div>
            </div>
          </div>
        </div>
      </Card>
    </Section>

    <Section title="Best meal from your fridge">
      <Card pad={0} onClick={()=>nav("meal")}>
        <div style={{padding:14, paddingBottom:0}}>
          <FoodPic h={150} src={FOOD_IMG.paneer}/>
        </div>
        <div style={{padding:16}}>
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8}}>
            <div style={{fontSize:18, fontWeight:600, letterSpacing:"-.015em"}}>Paneer chickpea bowl</div>
            <span style={{color:INK3}}><IconChev size={18}/></span>
          </div>
          <div style={{fontSize:13, color:INK3, marginTop:4}}>Uses 4 ingredients you already have</div>
          <div style={{display:"flex", gap:6, flexWrap:"wrap", marginTop:12}}>
            <Tag icon={<IconBolt size={11}/>}>32g protein</Tag>
            <Tag tone="soft" icon={<IconClock size={11}/>}>15 min</Tag>
            <Tag tone="soft">High iron</Tag>
          </div>
          <div style={{marginTop:14}}>
            <Btn icon={<IconBowl size={16}/>}>View meal</Btn>
          </div>
        </div>
      </Card>
    </Section>

    <Section title="Missing for tomorrow">
      <Card>
        <div style={{display:"flex", gap:14, alignItems:"flex-start"}}>
          <div style={{width:46, height:46, background:MINT, borderRadius:12, display:"grid", placeItems:"center", color:G, flexShrink:0}}>
            <IconCart size={22}/>
          </div>
          <div style={{flex:1, minWidth:0}}>
            <div style={{fontSize:15, fontWeight:600, lineHeight:1.3}}>Greek yoghurt for breakfast</div>
            <div style={{display:"flex", alignItems:"center", gap:6, fontSize:13, color:INK3, marginTop:4}}>
              <IconPin size={13}/> Tesco Express · 6 min walk
            </div>
          </div>
        </div>
        <div style={{marginTop:14, display:"flex", gap:8}}>
          <Btn variant="soft" size="sm" full={false}>Skip</Btn>
          <div style={{flex:1}}><Btn size="sm" icon={<IconPlus size={14}/>}>Add to grocery list</Btn></div>
        </div>
      </Card>
    </Section>

    <div style={{height:30}}/>
  </div>;
}

const Macro = ({name, v, max, unit, tone}) => (
  <div style={{marginTop:10}}>
    <div style={{display:"flex", justifyContent:"space-between", marginBottom:6}}>
      <span style={{fontSize:14, color:INK2}}>{name}</span>
      <span style={{fontSize:14}}><b>{v.toLocaleString()}</b><span style={{color:INK3}}> / {max.toLocaleString()} {unit}</span></span>
    </div>
    <Bar value={v} max={max} tone={tone}/>
  </div>
);

// ---------- FOOD LOG (localStorage) — individual items, editable ----------
const FOOD_LOG_KEY = "nutrifix_food_log";

function loadFoodLog(){
  try { return JSON.parse(localStorage.getItem(FOOD_LOG_KEY) || "[]"); }
  catch { return []; }
}

function appendToFoodLog(source, items){
  const now  = new Date().toISOString();
  const good = items.filter(it => it.conf > 0);
  if(!good.length) return;
  const newItems = good.map((it, i) => ({
    id:          Date.now() + i,
    name:        it.n,
    notes:       it.q || "",          // nutritional text for barcodes; category for AI
    healthScore: Math.round(Math.min(1, it.conf) * 10),
    isBarcode:   it.conf >= 0.98,     // barcode hits have conf 0.99
    source,
    ts:          now,
  }));
  try {
    const log = loadFoodLog();
    const updated = [...newItems, ...log].slice(0, 50);
    localStorage.setItem(FOOD_LOG_KEY, JSON.stringify(updated));
  } catch {}
}

function removeFoodLogItem(id){
  try {
    const log = loadFoodLog().filter(it => it.id !== id);
    localStorage.setItem(FOOD_LOG_KEY, JSON.stringify(log));
  } catch {}
}

function updateFoodLogItem(id, name, notes){
  try {
    const log = loadFoodLog().map(it => it.id === id ? {...it, name, notes} : it);
    localStorage.setItem(FOOD_LOG_KEY, JSON.stringify(log));
  } catch {}
}

function relTime(ts){
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.round(diff / 60000);
  if(mins < 2)  return "Just now";
  if(mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if(hrs < 24)  return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.round(hrs / 24);
  if(days === 1) return "Yesterday";
  return `${days} days ago`;
}

// ---------- SCAN ----------
// Layout is the original NutriFix design.
const H5QR_CDN    = "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js";
const H5QR_DIV_ID = "nutrifix-h5qr-reader";

// "Pantry shelf" gets an extra Barcode mode that uses html5-qrcode + OpenFoodFacts.
function ScanScreen({nav, scanState, setScanState}){
  const {stage, source, items} = scanState;
  const [showCam,     setShowCam]     = React.useState(false);
  const [scanMode,    setScanMode]    = React.useState("photo"); // "photo" | "barcode" | "live"
  const [camErr,      setCamErr]      = React.useState("");
  const [apiErr,      setApiErr]      = React.useState("");
  const [barcodeHits, setBarcodeHits] = React.useState([]);
  const [bcFlash,     setBcFlash]     = React.useState(false);
  const [bcLookup,    setBcLookup]    = React.useState(false);
  // ── Live fridge CV state ──
  const [liveItems,   setLiveItems]   = React.useState([]);   // [{n,q,conf}]
  const [liveScanning,setLiveScanning]= React.useState(false);// API call in flight
  const [livePulse,   setLivePulse]   = React.useState(false);// green flash
  const liveActiveRef  = React.useRef(false);
  const liveSeenRef    = React.useRef(new Set());             // dedup by lowercase name
  const videoRef       = React.useRef(null);
  const streamRef      = React.useRef(null);
  const fileRef        = React.useRef(null);
  const loopActiveRef  = React.useRef(false);
  const loopSessionRef = React.useRef(0);
  const scannedCodesRef= React.useRef(new Set());
  const h5qrRef        = React.useRef(null); // Html5Qrcode instance

  // ── Food log ─────────────────────────────────────────────────────────────────
  const [foodLog,     setFoodLog]     = React.useState(() => loadFoodLog());
  const [editingItem, setEditingItem] = React.useState(null); // item being edited
  const [editName,    setEditName]    = React.useState("");
  const [editNotes,   setEditNotes]   = React.useState("");

  React.useEffect(() => () => { loopActiveRef.current=false; stopHtml5QrScanner(); stopStream(); }, []);

  // Persist individual items to food log whenever a scan reaches "detected"
  React.useEffect(() => {
    if(stage !== "detected" || !source || !items.length) return;
    appendToFoodLog(source, items);
    setFoodLog(loadFoodLog());
  }, [stage, source]); // eslint-disable-line react-hooks/exhaustive-deps

  function openEdit(item){
    setEditName(item.name);
    setEditNotes(item.notes);
    setEditingItem(item);
  }

  function saveEdit(){
    if(!editingItem) return;
    updateFoodLogItem(editingItem.id, editName.trim() || editingItem.name, editNotes.trim());
    setFoodLog(loadFoodLog());
    setEditingItem(null);
  }

  function removeItem(id){
    removeFoodLogItem(id);
    setFoodLog(loadFoodLog());
  }

  function stopStream(){
    if(streamRef.current){ streamRef.current.getTracks().forEach(t=>t.stop()); streamRef.current=null; }
  }

  async function openCamera(sourceId, mode="photo"){
    setCamErr(""); setApiErr("");
    const defaultMode = sourceId === "shelf"  ? "barcode"
                      : sourceId === "fridge" ? "live"
                      : mode;
    setScanMode(defaultMode);
    setBarcodeHits([]); scannedCodesRef.current.clear();
    setLiveItems([]); liveSeenRef.current.clear(); liveActiveRef.current = false;
    loopActiveRef.current = false;
    setScanState({stage:"pick", source:sourceId, items:[]});
    setShowCam(true);

    if(defaultMode === "barcode"){
      // html5-qrcode manages its own camera — do not call getUserMedia
      // small delay so the container div is in the DOM
      setTimeout(()=> startHtml5QrScanner(), 120);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video:{facingMode:"environment", width:{ideal:1280}, height:{ideal:720}},
        audio:false
      });
      streamRef.current = stream;
      if(videoRef.current){
        videoRef.current.srcObject = stream;
        await new Promise(resolve => {
          const v = videoRef.current;
          if(v.readyState >= 2){ resolve(); return; }
          v.addEventListener("canplay", resolve, {once:true});
        });
      }
      if(defaultMode === "live") startLiveLoop();
    } catch(e){
      setCamErr(e.name==="NotAllowedError"
        ? "Camera access denied — use the upload button instead."
        : (e.message||"Camera unavailable"));
    }
  }

  function closeCam(){
    loopActiveRef.current = false;
    liveActiveRef.current = false;
    stopHtml5QrScanner();
    stopStream();
    setShowCam(false);
    setCamErr(""); setBcFlash(false);
    setLiveItems([]); liveSeenRef.current.clear();
  }

  // ── html5-qrcode scanner (works in Safari, Firefox, Chrome, Edge) ────────────
  function loadHtml5Qr(){
    return new Promise((resolve, reject)=>{
      if(window.Html5Qrcode){ resolve(); return; }
      if(document.getElementById("nf-h5qr-js")){
        const iv = setInterval(()=>{ if(window.Html5Qrcode){ clearInterval(iv); resolve(); } },50);
        return;
      }
      const s = document.createElement("script");
      s.id = "nf-h5qr-js"; s.src = H5QR_CDN; s.async = true;
      s.onload  = ()=> resolve();
      s.onerror = ()=> reject(new Error("Could not load barcode library"));
      document.head.appendChild(s);
    });
  }

  async function startHtml5QrScanner(){
    try {
      await loadHtml5Qr();
    } catch(e){
      setCamErr(e.message || "Barcode library failed to load");
      return;
    }
    const container = document.getElementById(H5QR_DIV_ID);
    if(!container){ setCamErr("Scanner container not found — please try again"); return; }

    if(h5qrRef.current){
      try { await h5qrRef.current.stop(); } catch(_){}
      h5qrRef.current.clear();
      h5qrRef.current = null;
    }

    const H = window.Html5Qrcode;
    const SF = window.Html5QrcodeSupportedFormats;
    const formats = SF ? [
      SF.EAN_13, SF.EAN_8, SF.UPC_A, SF.UPC_E,
      SF.CODE_128, SF.CODE_39, SF.QR_CODE,
    ] : undefined;

    const scanner = new H(H5QR_DIV_ID, { verbose: false });
    h5qrRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 160 }, formatsToSupport: formats },
        async (code)=>{
          if(scannedCodesRef.current.has(code)) return;
          scannedCodesRef.current.add(code);
          setBcFlash(true); setTimeout(()=>setBcFlash(false), 500);
          await lookupBarcode(code);
        },
        ()=>{ /* scan error — ignore, this fires on every frame with no barcode */ }
      );
    } catch(e){
      setCamErr(e && e.message ? e.message : "Camera unavailable for barcode scanning");
    }
  }

  function stopHtml5QrScanner(){
    if(!h5qrRef.current) return;
    const inst = h5qrRef.current;
    h5qrRef.current = null;
    inst.stop().catch(()=>{}).finally(()=>{ try { inst.clear(); } catch(_){} });
  }

  // ── Live fridge CV loop — grabs a frame every 4 s, sends to AI ──────────────
  function startLiveLoop(){
    liveActiveRef.current = true;
    async function tick(){
      if(!liveActiveRef.current || !videoRef.current || !streamRef.current) return;
      const video = videoRef.current;
      if(video.readyState < 2){ setTimeout(tick, 500); return; }
      const canvas = document.createElement("canvas");
      canvas.width  = Math.min(video.videoWidth  || 640, 1280);
      canvas.height = Math.min(video.videoHeight || 480, 960);
      canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL("image/jpeg", 0.75).split(",")[1];
      setLiveScanning(true);
      try {
        const res = await fetch("/api/meal-advisor/shelf", {
          method:"POST", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({base64, mime:"image/jpeg"}),
        });
        if(res.ok){
          const data = await res.json();
          const newItems = (data.items||[]).filter(it=>it.name);
          let added = false;
          setLiveItems(prev=>{
            const next = [...prev];
            newItems.forEach(it=>{
              const key = it.name.toLowerCase().trim();
              if(!liveSeenRef.current.has(key)){
                liveSeenRef.current.add(key);
                next.push({n:it.name, q:it.category||"ingredient", conf:Math.min(1,Math.max(0,(it.healthScore||7)/10))});
                added = true;
              }
            });
            return next;
          });
          if(added){ setLivePulse(true); setTimeout(()=>setLivePulse(false), 500); }
        }
      } catch(_){}
      setLiveScanning(false);
      if(liveActiveRef.current) setTimeout(tick, 4000);
    }
    // short initial delay so video stream is warm
    setTimeout(tick, 1200);
  }

  function doneLive(){
    liveActiveRef.current = false;
    stopStream(); setShowCam(false);
    const finalItems = liveItems.length
      ? liveItems
      : [{n:"Nothing detected",q:"Try pointing closer at food items",conf:0}];
    setScanState(s=>({...s, stage:"detected", items:finalItems}));
    setLiveItems([]); liveSeenRef.current.clear();
  }

  async function lookupBarcode(code){
    setBcLookup(true);
    try {
      const res  = await fetch(`/api/openfood/barcode/${encodeURIComponent(code)}`);
      const data = await res.json();
      const p    = data.product;
      if(!p || (!p.product_name && !p.abbreviated_product_name)) return;
      const name  = p.product_name || p.abbreviated_product_name || code;
      const brand = p.brands || "";
      const nm    = p.nutriments;
      const kcal  = nm?.["energy-kcal_serving"] || nm?.["energy-kcal_100g"] || null;
      const prot  = nm?.["proteins_serving"]    || nm?.["proteins_100g"]    || null;
      const label = [brand, kcal!=null?`${Math.round(kcal)} kcal`:"", prot!=null?`${Math.round(prot)}g protein`:""]
                    .filter(Boolean).join(" · ");
      setBarcodeHits(h=>[...h, {code, n:name, q:label||"packaged food", conf:0.99}]);
    } catch(_){}
    setBcLookup(false);
  }

  function doneBarcode(){
    loopActiveRef.current = false;
    stopHtml5QrScanner();
    stopStream(); setShowCam(false); setBcFlash(false);
    const finalItems = barcodeHits.length
      ? barcodeHits.map(h=>({n:h.n, q:h.q, conf:h.conf}))
      : [{n:"No barcodes detected",q:"Try holding the pack closer",conf:0}];
    setScanState(s=>({...s, stage:"detected", items:finalItems}));
    setBarcodeHits([]); scannedCodesRef.current.clear();
  }

  // ── Photo capture helpers ─────────────────────────────────────────────────
  async function captureAndAnalyze(){
    const video = videoRef.current;
    if(!video) return;
    const canvas = document.createElement("canvas");
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const base64 = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
    closeCam();
    await runAnalysis(base64, "image/jpeg");
  }

  async function analyzeFile(file){
    if(!file) return;
    const reader = new FileReader();
    reader.onload = async function(){
      const parts  = reader.result.split(",");
      const base64 = parts[1];
      const mime   = parts[0].match(/:(.*?);/)?.[1] || "image/jpeg";
      closeCam();
      await runAnalysis(base64, mime);
    };
    reader.readAsDataURL(file);
  }

  async function runAnalysis(base64, mime){
    setApiErr("");
    setScanState(s=>({...s, stage:"loading"}));
    try {
      // Route to the right endpoint based on what the user is scanning
      const currentSource = scanState.source;
      const endpoint = currentSource === "receipt"
        ? "/api/meal-advisor/receipt"
        : "/api/meal-advisor/shelf";

      const res = await fetch(endpoint, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({base64, mime}),
      });
      if(!res.ok){ const e=await res.json().catch(()=>({})); throw new Error(e.error||`Error ${res.status}`); }
      const data   = await res.json();
      const parsed = (data.items||[]).map(it=>({
        n: it.name||"Unknown", q: it.category||"food",
        conf: Math.min(1, Math.max(0, (it.healthScore||7)/10)),
      }));
      setScanState(s=>({...s, stage:"detected", items:parsed.length?parsed:[{n:"Nothing detected",q:"Try a clearer, well-lit photo",conf:0}]}));
    } catch(e){
      setApiErr(e.message||"Analysis failed");
      setScanState(s=>({...s, stage:"pick"}));
    }
  }

  const sources = [
    {id:"fridge",  icon:<IconFridge  size={22}/>, title:"Fridge photo",    sub:"What's on the shelves"},
    {id:"shelf",   icon:<IconCamera  size={22}/>, title:"Pantry shelf",     sub:"Dry goods + tins"},
    {id:"receipt", icon:<IconReceipt size={22}/>, title:"Grocery receipt",  sub:"OCR your shop"},
    {id:"meal",    icon:<IconBowl    size={22}/>, title:"Meal photo",       sub:"Log what you ate"},
  ];

  // ── Mode toggle ─────────────────────────────────────────────────────────────
  const isFridge = source === "fridge";
  const fridgeModes = [
    {id:"live",  label:"👁 Live detect"},
    {id:"photo", label:"📷 Single photo"},
  ];
  const shelfModes = [
    {id:"photo",   label:"📷  Shelf photo"},
    {id:"barcode", label:"▐█ Barcode scan"},
  ];

  const ModeToggle = () => {
    const modes = isFridge ? fridgeModes : shelfModes;
    return (
      <div style={{display:"flex",gap:6,padding:"10px 18px",background:"rgba(0,0,0,.7)"}}>
        {modes.map(m=>(
          <button key={m.id} onClick={async ()=>{
            if(m.id===scanMode) return;
            loopActiveRef.current=false;
            liveActiveRef.current=false;
            stopHtml5QrScanner();
            setScanMode(m.id);
            setBarcodeHits([]); scannedCodesRef.current.clear();
            if(m.id==="barcode"){
              stopStream();
              setTimeout(()=> startHtml5QrScanner(), 80);
            } else {
              try {
                const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
                streamRef.current=stream;
                if(videoRef.current) videoRef.current.srcObject=stream;
                if(m.id==="live") startLiveLoop();
              } catch(e){ setCamErr(e.message||"Camera unavailable"); }
            }
          }} style={{
            flex:1, padding:"8px 0", borderRadius:10, fontSize:13, fontWeight:600,
            background: m.id===scanMode ? "#fff" : "transparent",
            color:      m.id===scanMode ? "#111" : "rgba(255,255,255,.6)",
            border:     m.id===scanMode ? "none" : "1px solid rgba(255,255,255,.25)",
            cursor:"pointer", transition:"all .15s"
          }}>{m.label}</button>
        ))}
      </div>
    );
  };

  // ── Camera overlay ─────────────────────────────────────────────────────────
  const isShelf = source === "shelf";
  const camOverlay = showCam && (
    <div style={{position:"fixed",inset:0,zIndex:999,background:"#000",display:"flex",flexDirection:"column"}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 18px",background:"rgba(0,0,0,.7)"}}>
        <span style={{color:"#fff",fontSize:15,fontWeight:600}}>
          {sources.find(s=>s.id===source)?.title||"Take a photo"}
          {isShelf && scanMode==="barcode" && <span style={{fontSize:12,fontWeight:400,color:"rgba(255,255,255,.6)",marginLeft:8}}>Point at barcode</span>}
          {isFridge && scanMode==="live" && (
            <span style={{fontSize:12,fontWeight:400,marginLeft:8,color: liveScanning?"#4ade80":"rgba(255,255,255,.6)"}}>
              {liveScanning ? "● Scanning…" : liveItems.length>0 ? `${liveItems.length} item${liveItems.length!==1?"s":""} found` : "Point at your fridge"}
            </span>
          )}
        </span>
        <button onClick={closeCam} style={{background:"transparent",border:"none",color:"#fff",fontSize:24,cursor:"pointer",lineHeight:1}}>✕</button>
      </div>

      {/* Mode toggle — fridge and shelf */}
      {(isFridge || isShelf) && <ModeToggle/>}

      {/* Video / html5-qrcode container / error */}
      <div style={{flex:1,position:"relative",overflow:"hidden"}}>
        {camErr
          ? <div style={{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",padding:"0 32px",textAlign:"center",color:"#ff8a80",fontSize:14,lineHeight:1.5}}>{camErr}</div>
          : scanMode==="barcode"
            /* html5-qrcode renders its own <video> inside this div */
            ? <div id={H5QR_DIV_ID} style={{width:"100%",height:"100%",background:"#111"}}/>
            : <video ref={videoRef} autoPlay playsInline muted style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>
        }
        {/* Barcode scan line animation — only shown as a subtle hint when html5-qrcode is active */}
        {isShelf && scanMode==="barcode" && !camErr && (
          <div style={{position:"absolute",inset:0,pointerEvents:"none"}}>
            <div style={{
              position:"absolute",left:"10%",right:"10%",top:"50%",height:2,
              background: bcFlash ? "#4ade80" : "rgba(74,222,128,.5)",
              boxShadow: bcFlash ? "0 0 12px #4ade80" : "none",
              transition:"background .2s,box-shadow .2s",
              animation:"scanline 2s ease-in-out infinite"
            }}/>
            <div style={{
              position:"absolute",left:"10%",right:"10%",top:"30%",bottom:"30%",
              border:"2px solid rgba(74,222,128,.4)",borderRadius:8
            }}/>
          </div>
        )}
        {/* Flash overlay on barcode detect */}
        {bcFlash && <div style={{position:"absolute",inset:0,background:"rgba(74,222,128,.18)",pointerEvents:"none"}}/>}

        {/* Live CV overlay — corner badges for each detected item */}
        {isFridge && scanMode==="live" && !camErr && (
          <div style={{position:"absolute",inset:0,pointerEvents:"none"}}>
            {/* Scanning pulse ring */}
            <div style={{
              position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
              width:120,height:120,borderRadius:"50%",
              border:`2px solid ${liveScanning?"rgba(74,222,128,.7)":"rgba(74,222,128,.25)"}`,
              transition:"border-color .4s",
              boxShadow: liveScanning?"0 0 20px rgba(74,222,128,.3)":"none"
            }}/>
            <div style={{
              position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
              width:60,height:60,borderRadius:"50%",
              border:`2px solid ${liveScanning?"rgba(74,222,128,.5)":"rgba(74,222,128,.15)"}`,
              transition:"border-color .4s"
            }}/>
            {/* Detected item badges pinned to top-right */}
            <div style={{position:"absolute",top:12,right:12,display:"flex",flexDirection:"column",gap:6,maxWidth:160}}>
              {liveItems.slice(-5).map((it,i)=>(
                <div key={it.n+i} style={{
                  background:"rgba(0,0,0,.75)",borderRadius:8,padding:"5px 10px",
                  border:`1px solid ${livePulse && i===liveItems.slice(-5).length-1?"#4ade80":"rgba(255,255,255,.15)"}`,
                  backdropFilter:"blur(4px)", transition:"border-color .3s"
                }}>
                  <div style={{color:"#fff",fontSize:12,fontWeight:600}}>{it.n}</div>
                  <div style={{color:"rgba(255,255,255,.5)",fontSize:10}}>{it.q}</div>
                </div>
              ))}
            </div>
            {/* New item flash */}
            {livePulse && <div style={{position:"absolute",inset:0,background:"rgba(74,222,128,.1)",pointerEvents:"none"}}/>}
          </div>
        )}
      </div>

      {/* Live fridge CV bottom panel */}
      {isFridge && scanMode==="live" && (
        <div style={{background:"rgba(0,0,0,.88)",maxHeight:"38vh",display:"flex",flexDirection:"column"}}>
          <div style={{flex:1,overflowY:"auto",padding:"10px 18px 0"}}>
            {liveItems.length===0 && !liveScanning && (
              <div style={{textAlign:"center",color:"rgba(255,255,255,.45)",fontSize:13,padding:"12px 0",lineHeight:1.6}}>
                Point your camera at the fridge contents — food items appear here automatically every few seconds.
              </div>
            )}
            {liveScanning && liveItems.length===0 && (
              <div style={{display:"flex",alignItems:"center",gap:8,color:"rgba(255,255,255,.5)",fontSize:12,padding:"6px 0"}}>
                <span style={{width:8,height:8,borderRadius:999,background:"#4ade80",animation:"pulse 1s infinite",flexShrink:0}}/>
                Analysing frame…
              </div>
            )}
            {liveItems.map((it,i)=>(
              <div key={it.n+i} style={{
                display:"flex",alignItems:"center",gap:10,padding:"7px 0",
                borderBottom:i<liveItems.length-1?"1px solid rgba(255,255,255,.07)":"none"
              }}>
                <span style={{fontSize:16}}>🥦</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{color:"#fff",fontSize:13,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{it.n}</div>
                  <div style={{color:"rgba(255,255,255,.45)",fontSize:11,marginTop:1}}>{it.q}</div>
                </div>
                <div style={{flexShrink:0,width:36,height:6,borderRadius:3,background:"rgba(255,255,255,.1)",overflow:"hidden"}}>
                  <div style={{height:"100%",width:Math.round(it.conf*100)+"%",background:"#4ade80",borderRadius:3}}/>
                </div>
              </div>
            ))}
          </div>
          <div style={{padding:"12px 18px 28px",display:"flex",flexDirection:"column",gap:8}}>
            {liveScanning && liveItems.length>0 && (
              <div style={{display:"flex",alignItems:"center",gap:6,color:"rgba(255,255,255,.4)",fontSize:11,justifyContent:"center"}}>
                <span style={{width:6,height:6,borderRadius:999,background:"#4ade80",animation:"pulse 1s infinite"}}/>
                Scanning again in a moment…
              </div>
            )}
            <button onClick={doneLive} style={{
              width:"100%",height:46,borderRadius:999,fontWeight:600,fontSize:15,cursor:"pointer",
              background: liveItems.length ? "#fff" : "rgba(255,255,255,.15)",
              color: liveItems.length ? "#111" : "rgba(255,255,255,.5)",
              border:"none"
            }}>
              {liveItems.length ? `Done — ${liveItems.length} item${liveItems.length!==1?"s":""}` : "Done"}
            </button>
            <button onClick={()=>fileRef.current?.click()} style={{
              background:"transparent",border:"1px solid rgba(255,255,255,.25)",
              borderRadius:10,padding:"8px 0",color:"rgba(255,255,255,.6)",fontSize:13,cursor:"pointer"
            }}>Upload a photo instead</button>
            <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}}
              onChange={e=>analyzeFile(e.target.files?.[0])}/>
          </div>
        </div>
      )}

      {/* Barcode mode bottom panel */}
      {isShelf && scanMode==="barcode" && (
        <div style={{background:"rgba(0,0,0,.85)",maxHeight:"36vh",display:"flex",flexDirection:"column"}}>
          {/* Scanned items list */}
          <div style={{flex:1,overflowY:"auto",padding:"10px 18px 0"}}>
            {barcodeHits.length===0 && !bcLookup && (
              <div style={{textAlign:"center",color:"rgba(255,255,255,.45)",fontSize:13,padding:"10px 0"}}>
                {"Aim at a barcode on any snack pack or tin"}
              </div>
            )}
            {bcLookup && (
              <div style={{display:"flex",alignItems:"center",gap:8,color:"rgba(255,255,255,.5)",fontSize:12,padding:"4px 0"}}>
                <span style={{width:8,height:8,borderRadius:999,background:"#4ade80",animation:"pulse 1s infinite"}}/>
                Looking up product…
              </div>
            )}
            {barcodeHits.map((h,i)=>(
              <div key={h.code} style={{
                display:"flex",alignItems:"center",gap:10,padding:"8px 0",
                borderBottom:i<barcodeHits.length-1?"1px solid rgba(255,255,255,.08)":"none"
              }}>
                <span style={{fontSize:18}}>✅</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{color:"#fff",fontSize:13,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.n}</div>
                  <div style={{color:"rgba(255,255,255,.5)",fontSize:11,marginTop:1}}>{h.q}</div>
                </div>
              </div>
            ))}
          </div>
          {/* Done button */}
          <div style={{padding:"12px 18px 28px",display:"flex",flexDirection:"column",gap:8}}>
            <button onClick={doneBarcode} style={{
              width:"100%",height:46,borderRadius:999,fontWeight:600,fontSize:15,cursor:"pointer",
              background: barcodeHits.length ? "#fff" : "rgba(255,255,255,.15)",
              color: barcodeHits.length ? "#111" : "rgba(255,255,255,.5)",
              border:"none"
            }}>
              {barcodeHits.length ? `Done — ${barcodeHits.length} item${barcodeHits.length!==1?"s":""}` : "Done"}
            </button>
            <button onClick={()=>fileRef.current?.click()} style={{
              background:"transparent",border:"1px solid rgba(255,255,255,.3)",
              borderRadius:10,padding:"8px 0",color:"rgba(255,255,255,.7)",fontSize:13,cursor:"pointer"
            }}>Upload barcode image instead</button>
            <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}}
              onChange={e=>analyzeFile(e.target.files?.[0])}/>
          </div>
        </div>
      )}

      {/* Photo mode bottom panel */}
      {!(isShelf && scanMode==="barcode") && !(isFridge && scanMode==="live") && (
        <div style={{padding:"20px 18px 44px",background:"rgba(0,0,0,.7)",display:"flex",flexDirection:"column",alignItems:"center",gap:14}}>
          {!camErr && (
            <button onClick={captureAndAnalyze} style={{
              width:68,height:68,borderRadius:"50%",background:"#fff",
              border:"5px solid rgba(255,255,255,.4)",cursor:"pointer",flexShrink:0
            }}/>
          )}
          <button onClick={()=>fileRef.current?.click()} style={{
            background:"transparent",border:"1px solid rgba(255,255,255,.4)",
            borderRadius:10,padding:"9px 20px",color:"#fff",fontSize:13,cursor:"pointer"
          }}>Upload photo instead</button>
          <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}}
            onChange={e=>analyzeFile(e.target.files?.[0])}/>
        </div>
      )}
    </div>
  );

  // ── Pick stage ──────────────────────────────────────────────────────────────
  if(stage==="pick") return <div>
    {camOverlay}
    <Header title="Scan what you have" sub="We'll detect ingredients and surface meals you can already make."/>
    {apiErr && <div style={{margin:"0 18px 4px",padding:"10px 14px",background:"oklch(0.95 0.04 35)",borderRadius:10,fontSize:13,color:"oklch(0.45 0.12 35)"}}>{apiErr}</div>}
    <Section pad={false}>
      <div style={{padding:"0 18px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        {sources.map(s=>(
          <button key={s.id} onClick={()=>openCamera(s.id)} style={{
            background:"#fff",border:`1px solid ${LINE}`,borderRadius:18,padding:16,textAlign:"left",cursor:"pointer",
            display:"flex",flexDirection:"column",gap:30,height:128
          }}>
            <span style={{width:38,height:38,background:MINT,borderRadius:10,display:"grid",placeItems:"center",color:G}}>{s.icon}</span>
            <div>
              <div style={{fontSize:14,fontWeight:600}}>{s.title}</div>
              <div style={{fontSize:12,color:INK3,marginTop:2}}>
                {s.id==="shelf" ? "Photo or barcode scan" : s.sub}
              </div>
            </div>
          </button>
        ))}
      </div>
    </Section>

    {/* ── Edit item bottom sheet ───────────────────────────────────────────── */}
    {editingItem && (
      <div style={{
        position:"fixed", inset:0, zIndex:1100,
        background:"rgba(0,0,0,.45)", display:"flex", flexDirection:"column", justifyContent:"flex-end"
      }} onClick={()=>setEditingItem(null)}>
        <div onClick={e=>e.stopPropagation()} style={{
          background:"var(--bg,#fdfcf7)", borderRadius:"20px 20px 0 0",
          boxShadow:"0 -4px 40px rgba(0,0,0,.15)", padding:"0 18px 40px"
        }}>
          {/* Handle */}
          <div style={{display:"flex", justifyContent:"center", padding:"12px 0 16px"}}>
            <div style={{width:36, height:4, borderRadius:999, background:"rgba(0,0,0,.12)"}}/>
          </div>
          <div style={{fontSize:17, fontWeight:700, marginBottom:20}}>Edit food item</div>

          <div style={{marginBottom:14}}>
            <div style={{fontSize:12, fontWeight:600, color:INK3, marginBottom:6, textTransform:"uppercase", letterSpacing:".04em"}}>Name</div>
            <input
              value={editName}
              onChange={e=>setEditName(e.target.value)}
              style={{
                width:"100%", boxSizing:"border-box",
                padding:"12px 14px", border:`1.5px solid ${LINE}`,
                borderRadius:12, fontSize:15, color:INK,
                background:"#fff", outline:"none", fontFamily:"inherit"
              }}
            />
          </div>

          <div style={{marginBottom:20}}>
            <div style={{fontSize:12, fontWeight:600, color:INK3, marginBottom:6, textTransform:"uppercase", letterSpacing:".04em"}}>Nutritional notes</div>
            <textarea
              value={editNotes}
              onChange={e=>setEditNotes(e.target.value)}
              placeholder="e.g. 120 kcal · 8g protein · 4g fat"
              rows={3}
              style={{
                width:"100%", boxSizing:"border-box",
                padding:"12px 14px", border:`1.5px solid ${LINE}`,
                borderRadius:12, fontSize:14, color:INK,
                background:"#fff", outline:"none",
                fontFamily:"inherit", resize:"vertical", lineHeight:1.5
              }}
            />
          </div>

          <Btn onClick={saveEdit}>Save changes</Btn>
        </div>
      </div>
    )}

    {foodLog.length > 0 && (
      <Section title="Recently scanned">
        <div style={{display:"flex", flexDirection:"column", gap:8}}>
          {foodLog.slice(0,15).map(item=>{
            const hColor = item.healthScore >= 7 ? G : item.healthScore >= 4 ? "#b45309" : "#dc2626";
            const srcIcon = {fridge:<IconFridge size={14}/>, shelf:<IconCamera size={14}/>, receipt:<IconReceipt size={14}/>, meal:<IconBowl size={14}/>}[item.source] || <IconCamera size={14}/>;
            return (
              <div key={item.id} style={{
                background:"#fff", border:`1px solid ${LINE}`, borderRadius:16,
                padding:"14px 14px 12px", margin:"0 18px"
              }}>
                {/* Row 1: name + action buttons */}
                <div style={{display:"flex", alignItems:"flex-start", gap:8, marginBottom:6}}>
                  <div style={{flex:1, minWidth:0}}>
                    <div style={{fontSize:15, fontWeight:600, color:INK, lineHeight:1.3}}>{item.name}</div>
                  </div>
                  {/* Edit */}
                  <button onClick={()=>openEdit(item)} style={{
                    background:MINT, border:"none", borderRadius:8,
                    width:30, height:30, display:"grid", placeItems:"center",
                    cursor:"pointer", flexShrink:0, color:G
                  }} title="Edit">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  {/* Remove */}
                  <button onClick={()=>removeItem(item.id)} style={{
                    background:"oklch(0.95 0.04 35)", border:"none", borderRadius:8,
                    width:30, height:30, display:"grid", placeItems:"center",
                    cursor:"pointer", flexShrink:0, color:"oklch(0.45 0.12 35)"
                  }} title="Remove">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                      <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                    </svg>
                  </button>
                </div>

                {/* Row 2: nutritional notes */}
                {item.notes ? (
                  <div style={{fontSize:12, color:INK2, marginBottom:8, lineHeight:1.45}}>{item.notes}</div>
                ) : (
                  <div style={{fontSize:12, color:INK3, marginBottom:8, fontStyle:"italic"}}>No nutritional info — tap ✎ to add</div>
                )}

                {/* Row 3: health score bar */}
                <div style={{display:"flex", alignItems:"center", gap:8, marginBottom:8}}>
                  <div style={{flex:1, height:4, background:"rgba(0,0,0,.07)", borderRadius:999, overflow:"hidden"}}>
                    <div style={{height:"100%", width:`${item.healthScore*10}%`, background:hColor, borderRadius:999}}/>
                  </div>
                  <span style={{fontSize:11, color:hColor, fontWeight:600, flexShrink:0}}>{item.healthScore}/10</span>
                </div>

                {/* Row 4: meta */}
                <div style={{display:"flex", alignItems:"center", gap:5, color:INK3, fontSize:11}}>
                  {srcIcon}
                  <span>{item.source}</span>
                  <span>·</span>
                  <span>{relTime(item.ts)}</span>
                </div>
              </div>
            );
          })}
        </div>
        {foodLog.length > 15 && (
          <div style={{textAlign:"center", padding:"10px 18px 0", fontSize:12, color:INK3}}>
            Showing 15 of {foodLog.length} items
          </div>
        )}
      </Section>
    )}
    <div style={{height:30}}/>
  </div>;

  // ── Loading stage ───────────────────────────────────────────────────────────
  if(stage==="loading") return <div>
    <Header title="Analysing photo" sub="AI is identifying ingredients…"/>
    <div style={{padding:"24px 18px"}}>
      <Card>
        <div className="stripe" style={{height:200,borderRadius:14,position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent)",animation:"shimmer 1.4s infinite"}}/>
          <div style={{position:"absolute",left:"30%",top:"40%",width:60,height:50,border:`2px dashed ${G}`,borderRadius:6}}/>
          <div style={{position:"absolute",left:"55%",top:"30%",width:40,height:55,border:`2px dashed ${G}`,borderRadius:6}}/>
          <div style={{position:"absolute",left:"15%",top:"65%",width:80,height:30,border:`2px dashed ${G}`,borderRadius:6}}/>
        </div>
        <div style={{marginTop:14,display:"flex",alignItems:"center",gap:10,color:INK2,fontSize:14}}>
          <span style={{width:10,height:10,borderRadius:999,background:G,animation:"pulse 1s infinite"}}/>
          Detecting items…
        </div>
      </Card>
    </div>
    <style>{`@keyframes shimmer{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}@keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}@keyframes scanline{0%,100%{top:35%}50%{top:65%}}`}</style>
  </div>;

  // ── Detected stage ──────────────────────────────────────────────────────────
  return <div>
    <Header
      title={`${items.length} item${items.length!==1?"s":""} found`}
      sub="Tap to remove anything that's wrong."
      back onBack={()=>setScanState({stage:"pick",source:null,items:[]})}
    />
    <Section title="Detected">
      <Card pad={6}>
        {items.map((it,i)=>(
          <div key={it.n+i} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 12px",borderBottom:i<items.length-1?`1px solid ${LINE}`:"none"}}>
            <span style={{width:34,height:34,background:MINT,borderRadius:9,display:"grid",placeItems:"center",color:G}}><IconCheck size={16}/></span>
            <div style={{flex:1}}>
              <div style={{fontSize:15,fontWeight:500}}>{it.n}</div>
              <div style={{fontSize:12,color:INK3}}>{it.q}</div>
            </div>
            <button onClick={()=>setScanState(s=>({...s,items:s.items.filter((_,j)=>j!==i)}))}
              style={{background:"transparent",border:"none",color:INK3,cursor:"pointer",fontSize:13}}>
              Remove
            </button>
          </div>
        ))}
      </Card>
    </Section>
    <Section pad={true}>
      <button onClick={()=>setScanState({stage:"pick",source:null,items:[]})} style={{
        width:"100%",padding:"10px 0",background:"transparent",border:`1px dashed ${LINE}`,borderRadius:12,
        color:INK2,fontSize:13,cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6
      }}><IconPlus size={14}/> Scan another item</button>
    </Section>
    <div style={{padding:"22px 18px 30px"}}>
      <Btn icon={<IconSpark size={16}/>} onClick={()=>nav("plan")}>Generate nutrition plan</Btn>
    </div>
  </div>;
}

// ---------- Plan: Leaflet map + Overpass nearby search ----------
const _LF_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const _LF_JS  = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

function fmtDist(m){
  if (!m && m !== 0) return "";
  return m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1) + " km";
}

function haversineM(lat1, lon1, lat2, lon2){
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* XHR bypasses window.fetch interceptor → browser calls Overpass directly, never via server */
function fetchPlacesXHR(lat, lng, radiusM){
  return new Promise((resolve, reject)=>{
    /* Broad query: ALL restaurants, cafes, fast food + ALL supermarkets/convenience stores.
       No diet-tag filter — OSM rarely has diet:vegetarian on individual nodes. */
    const q = `[out:json][timeout:25];(
nwr["amenity"="restaurant"](around:${radiusM},${lat},${lng});
nwr["amenity"="cafe"](around:${radiusM},${lat},${lng});
nwr["amenity"="fast_food"](around:${radiusM},${lat},${lng});
nwr["amenity"="food_court"](around:${radiusM},${lat},${lng});
nwr["shop"="supermarket"](around:${radiusM},${lat},${lng});
nwr["shop"="convenience"](around:${radiusM},${lat},${lng});
nwr["shop"="grocery"](around:${radiusM},${lat},${lng});
nwr["shop"="health_food"](around:${radiusM},${lat},${lng});
nwr["shop"="organic"](around:${radiusM},${lat},${lng});
);out center tags;`;
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "https://overpass-api.de/api/interpreter");
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
    xhr.timeout = 28000;
    xhr.onload = ()=>{
      if (xhr.status >= 200 && xhr.status < 300){
        try { resolve(JSON.parse(xhr.responseText)); }
        catch(e){ reject(new Error("Overpass returned invalid JSON")); }
      } else { reject(new Error("Overpass API error (HTTP " + xhr.status + ")")); }
    };
    xhr.onerror   = ()=> reject(new Error("Network error — could not reach Overpass API"));
    xhr.ontimeout = ()=> reject(new Error("Overpass timed out after 28 s"));
    xhr.send("data=" + encodeURIComponent(q));
  });
}

function parsePlaces(elements, userLat, userLng){
  const SHOP_CATS = {supermarket:"supermarket",convenience:"supermarket",grocery:"supermarket",health_food:"supermarket",organic:"supermarket"};
  const AMENITY_CATS = {restaurant:"restaurant",cafe:"cafe",fast_food:"restaurant",food_court:"restaurant"};
  const seen = new Set(); const out = [];
  for (const el of elements){
    const tags = el.tags ?? {};
    const lat  = el.lat  ?? el.center?.lat;
    const lon  = el.lon  ?? el.center?.lon;
    if (lat == null || lon == null) continue;
    const name = tags.name ?? tags["name:en"];
    if (!name) continue;
    const id = String(el.id);
    if (seen.has(id)) continue;
    seen.add(id);
    const shopCat = SHOP_CATS[tags.shop];
    const amenCat = AMENITY_CATS[tags.amenity];
    const category = shopCat ?? amenCat ?? "restaurant";
    out.push({
      id, name, lat, lon, category,
      distanceM: Math.round(haversineM(userLat, userLng, lat, lon)),
      address: [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ") || undefined,
      cuisine: tags.cuisine,
    });
  }
  return out.sort((a,b)=>(a.distanceM??99999)-(b.distanceM??99999)).slice(0,40);
}

function PlanMapPanel(){
  const mapDivRef  = React.useRef(null);
  const mapRef     = React.useRef(null);
  const markersRef = React.useRef([]);

  const [libReady, setLibReady] = React.useState(false);
  const [center,   setCenter]   = React.useState(null);
  const [places,   setPlaces]   = React.useState([]);
  const [loadingP, setLoadingP] = React.useState(false);
  const [placeErr, setPlaceErr] = React.useState("");

  /* ── 1. Load Leaflet CSS + JS ───────────────────────────────────────── */
  React.useEffect(()=>{
    if (!document.getElementById("nf-lf-css")){
      const l = document.createElement("link");
      l.id="nf-lf-css"; l.rel="stylesheet"; l.href=_LF_CSS;
      document.head.appendChild(l);
    }
    if (window.L){ setLibReady(true); return; }
    if (document.getElementById("nf-lf-js")){
      const iv=setInterval(()=>{ if(window.L){clearInterval(iv);setLibReady(true);} },50);
      return ()=>clearInterval(iv);
    }
    const s=document.createElement("script");
    s.id="nf-lf-js"; s.src=_LF_JS; s.async=true;
    s.onload=()=>setLibReady(true);
    document.head.appendChild(s);
  },[]);

  /* ── 2. GPS location ────────────────────────────────────────────────── */
  React.useEffect(()=>{
    if (!navigator.geolocation){ setCenter({lat:51.5074,lng:-0.1278}); return; }
    navigator.geolocation.getCurrentPosition(
      p=>setCenter({lat:p.coords.latitude,lng:p.coords.longitude}),
      ()=>setCenter({lat:51.5074,lng:-0.1278}),
      {timeout:8000,maximumAge:60000}
    );
  },[]);

  /* ── 3. Init Leaflet map once lib + container are ready ─────────────── */
  React.useEffect(()=>{
    if (!libReady || !center || !mapDivRef.current) return;
    if (mapRef.current){ mapRef.current.setView([center.lat,center.lng],15); return; }
    const L=window.L;
    mapRef.current = L.map(mapDivRef.current,{zoomControl:true})
      .setView([center.lat,center.lng],15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
      attribution:'© <a href="https://openstreetmap.org">OpenStreetMap</a>',maxZoom:19
    }).addTo(mapRef.current);
    L.circleMarker([center.lat,center.lng],{
      radius:9,color:"#fff",weight:3,fillColor:"#1f3b2f",fillOpacity:1
    }).addTo(mapRef.current).bindPopup("📍 You");
  },[libReady, center && center.lat, center && center.lng]);

  /* ── 4. Fetch places (XHR bypasses fetch interceptor → direct Overpass) */
  React.useEffect(()=>{
    if (!center) return;
    setLoadingP(true); setPlaceErr(""); setPlaces([]);
    fetchPlacesXHR(center.lat, center.lng, 1500)
      .then(data=>{
        const parsed = parsePlaces(data.elements??[], center.lat, center.lng);
        setPlaces(parsed);
        if (parsed.length===0) setPlaceErr("No places found within 1.5 km. Nearby OSM data may be sparse.");
      })
      .catch(e=>setPlaceErr(e.message??"Could not load nearby places."))
      .finally(()=>setLoadingP(false));
  },[center && center.lat, center && center.lng]);

  /* ── 5. Drop markers when places + map both ready ───────────────────── */
  React.useEffect(()=>{
    if (!libReady || !mapRef.current || places.length===0) return;
    const L=window.L;
    markersRef.current.forEach(m=>m.remove());
    markersRef.current=[];
    const COLOR={restaurant:"#2d6a4f",cafe:"#4a7c59",supermarket:"#1d6fa4"};
    const EMOJI={restaurant:"🥗",cafe:"☕",supermarket:"🛒"};
    places.forEach(pl=>{
      const color=COLOR[pl.category]||"#2d6a4f";
      const emoji=EMOJI[pl.category]||"🏪";
      const dot=L.divIcon({
        className:"",
        html:`<div style="width:13px;height:13px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
        iconSize:[13,13],iconAnchor:[6,6],popupAnchor:[0,-8]
      });
      const popup=`<b>${emoji} ${pl.name}</b>`
        +(pl.cuisine?`<br><span style="font-size:11px;color:#555">${pl.cuisine}</span>`:"")
        +(pl.address?`<br><span style="font-size:11px;color:#777">${pl.address}</span>`:"")
        +(pl.distanceM!=null?`<br><span style="font-size:11px;color:#999">${fmtDist(pl.distanceM)} away</span>`:"");
      const m=L.marker([pl.lat,pl.lon],{icon:dot}).addTo(mapRef.current).bindPopup(popup);
      markersRef.current.push(m);
    });
  },[libReady, places]);

  /* ── Render ─────────────────────────────────────────────────────────── */
  return <Section title="Nearby map" pad={true}>
    <Card pad={0}>
      {/* Map */}
      <div ref={mapDivRef} style={{height:240,borderRadius:"14px 14px 0 0",overflow:"hidden",background:"#e8ede9"}}/>

      {/* Legend + status bar */}
      <div style={{padding:"7px 14px",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",borderBottom:`1px solid ${LINE}`}}>
        {[["You","#1f3b2f"],["Restaurant","#2d6a4f"],["Café","#4a7c59"],["Supermarket","#1d6fa4"]].map(([lbl,col])=>(
          <span key={lbl} style={{display:"flex",alignItems:"center",gap:4,fontSize:10,color:INK3}}>
            <span style={{width:9,height:9,borderRadius:"50%",background:col,display:"inline-block",flexShrink:0}}/>
            {lbl}
          </span>
        ))}
        <span style={{marginLeft:"auto",fontSize:10,color:INK3,fontStyle:"italic"}}>
          {loadingP?"Searching…":places.length>0?`${places.length} nearby`:placeErr?"":"Locating…"}
        </span>
      </div>

      {/* Error */}
      {placeErr && !loadingP && (
        <div style={{padding:"10px 14px",fontSize:12,color:INK3}}>{placeErr}</div>
      )}

      {/* Place list */}
      {places.length>0 && (
        <div style={{paddingBottom:4}}>
          {places.slice(0,7).map(pl=>{
            const EMOJI={restaurant:"🥗",cafe:"☕",supermarket:"🛒"};
            return (
              <div key={pl.id} style={{padding:"8px 14px",display:"flex",alignItems:"center",gap:10,borderTop:`1px solid ${LINE}`}}>
                <span style={{fontSize:16,flexShrink:0}}>{EMOJI[pl.category]||"🏪"}</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{pl.name}</div>
                  {(pl.cuisine||pl.address)&&(
                    <div style={{fontSize:11,color:INK3,marginTop:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                      {[pl.cuisine,pl.address].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </div>
                {pl.distanceM!=null&&<div style={{fontSize:11,color:INK3,flexShrink:0}}>{fmtDist(pl.distanceM)}</div>}
              </div>
            );
          })}
          {places.length>7&&(
            <div style={{padding:"6px 14px",fontSize:11,color:INK3,borderTop:`1px solid ${LINE}`}}>
              +{places.length-7} more shown on map
            </div>
          )}
        </div>
      )}

      {loadingP&&(
        <div style={{padding:"10px 14px",fontSize:12,color:INK3}}>Searching nearby places…</div>
      )}
    </Card>
  </Section>;
}

// ---------- COOK SCREEN ----------
function CookScreen({recipe, onBack, onDone}){
  const [checked, setChecked]   = React.useState([]);
  const [stepIdx, setStepIdx]   = React.useState(0);
  const [secs,    setSecs]      = React.useState(0);
  const [running, setRunning]   = React.useState(false);
  const [done,    setDone]      = React.useState(false);
  const timerRef                = React.useRef(null);

  // Timer logic
  React.useEffect(()=>{
    if(running){
      timerRef.current = setInterval(()=>setSecs(s=>s+1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return ()=>clearInterval(timerRef.current);
  },[running]);

  function fmtTime(s){ return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; }

  function toggleIngredient(name){
    setChecked(prev=> prev.includes(name) ? prev.filter(x=>x!==name) : [...prev,name]);
  }

  const allIngChecked = recipe.uses.every(u=>checked.includes(u));
  const step          = recipe.steps[stepIdx];
  const isLastStep    = stepIdx === recipe.steps.length - 1;

  if(done) return (
    <div style={{display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"60vh", padding:"0 32px", textAlign:"center", gap:16}}>
      <div style={{fontSize:56}}>🎉</div>
      <div style={{fontSize:24, fontWeight:700, letterSpacing:"-.02em"}}>{recipe.name}</div>
      <div style={{fontSize:15, color:INK2}}>Cooked in {fmtTime(secs)} · {recipe.protein}g protein · iron {recipe.iron}</div>
      <div style={{marginTop:8, padding:"14px 18px", background:MINT, borderRadius:14, fontSize:14, color:G, lineHeight:1.5}}>
        <strong>Enjoy your meal!</strong> This covers ~70% of today's iron gap.
      </div>
      <div style={{marginTop:8, width:"100%", display:"flex", flexDirection:"column", gap:10}}>
        <Btn onClick={onDone}>Log this meal →</Btn>
        <Btn variant="ghost" onClick={onBack}>Back to Plan</Btn>
      </div>
    </div>
  );

  return (
    <div>
      <Header title={recipe.name} sub={`${recipe.time} · ${recipe.protein}g protein · iron ${recipe.iron}`} back onBack={onBack}/>

      {/* Timer bar */}
      <div style={{margin:"10px 18px 0", padding:"12px 16px", background:"#f8faf8", border:`1px solid ${LINE}`, borderRadius:14, display:"flex", alignItems:"center", gap:14}}>
        <div style={{flex:1}}>
          <div style={{fontSize:11, color:INK3, marginBottom:2}}>Cooking time</div>
          <div style={{fontSize:28, fontWeight:700, letterSpacing:"-.03em", fontFamily:"ui-monospace,monospace", color:running?G:INK}}>{fmtTime(secs)}</div>
        </div>
        <button onClick={()=>setRunning(r=>!r)} style={{
          width:48, height:48, borderRadius:999,
          background: running?G:MINT, color:running?"#fff":G,
          border:"none", fontSize:20, cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center"
        }}>{running?"⏸":"▶"}</button>
      </div>

      {/* Ingredients checklist */}
      <Section title="Ingredients — tap to check off">
        <Card>
          {recipe.uses.map(u=>{
            const done = checked.includes(u);
            return (
              <button key={u} onClick={()=>toggleIngredient(u)} style={{
                width:"100%", display:"flex", alignItems:"center", gap:12,
                padding:"11px 0", background:"transparent", border:"none",
                borderBottom:`1px solid ${LINE}`, cursor:"pointer", textAlign:"left"
              }}>
                <div style={{
                  width:22, height:22, borderRadius:999, flexShrink:0,
                  border:`2px solid ${done?G:LINE}`,
                  background:done?G:"transparent",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  transition:"all .15s"
                }}>
                  {done && <span style={{color:"#fff", fontSize:12, fontWeight:700}}>✓</span>}
                </div>
                <span style={{fontSize:14, color:done?G:INK, textDecoration:done?"line-through":"none", transition:"color .15s"}}>{u}</span>
              </button>
            );
          })}
          {recipe.missing && (
            <div style={{marginTop:10, padding:"8px 10px", background:"oklch(0.97 0.03 70)", borderRadius:8, fontSize:13, color:"oklch(0.45 0.12 70)", display:"flex", gap:8}}>
              <IconCart size={14}/> Still need: {recipe.missing}
            </div>
          )}
        </Card>
      </Section>

      {/* Step-by-step */}
      <Section title={`Step ${stepIdx+1} of ${recipe.steps.length}`}>
        <Card style={{border:`2px solid ${G}22`}}>
          {/* Progress dots */}
          <div style={{display:"flex", gap:6, marginBottom:14}}>
            {recipe.steps.map((_,i)=>(
              <div key={i} onClick={()=>setStepIdx(i)} style={{
                height:4, flex:1, borderRadius:999, cursor:"pointer",
                background:i<=stepIdx?G:"var(--soft)", transition:"background .25s"
              }}/>
            ))}
          </div>

          <div style={{fontSize:13, color:INK3, marginBottom:6}}>
            {step.time && <span style={{marginRight:8}}>⏱ {step.time}</span>}
          </div>
          <div style={{fontSize:17, fontWeight:600, lineHeight:1.45, color:INK, marginBottom:10}}>
            {step.action}
          </div>
          {step.tip && (
            <div style={{padding:"8px 12px", background:MINT, borderRadius:10, fontSize:13, color:G, lineHeight:1.4}}>
              💡 {step.tip}
            </div>
          )}

          <div style={{marginTop:16, display:"flex", gap:8}}>
            {stepIdx > 0 && (
              <Btn variant="ghost" size="sm" full={false} onClick={()=>setStepIdx(i=>i-1)}>← Back</Btn>
            )}
            <div style={{flex:1}}>
              {isLastStep ? (
                <Btn size="sm" onClick={()=>{setRunning(false);setDone(true);}}>✓ Done cooking</Btn>
              ):(
                <Btn size="sm" onClick={()=>setStepIdx(i=>i+1)}>Next step →</Btn>
              )}
            </div>
          </div>
        </Card>
      </Section>

      <div style={{height:40}}/>
    </div>
  );
}

// ---------- PLAN ----------
function PlanScreen({nav}){
  const [filter,  setFilter]  = React.useState("nutrition");
  const [cooking, setCooking] = React.useState(null);   // key of recipe being cooked
  const [saved,   setSaved]   = React.useState([]);     // keys of saved recipes
  const [toast,   setToast]   = React.useState('');

  function showToast(msg){
    setToast(msg);
    setTimeout(()=>setToast(''), 2200);
  }

  function toggleSave(k){
    setSaved(prev=>{
      const next = prev.includes(k) ? prev.filter(x=>x!==k) : [...prev,k];
      showToast(next.includes(k) ? "Recipe saved ✓" : "Removed from saved");
      return next;
    });
  }

  const recs = {
    fastest:{
      name:"Yoghurt + chickpea wrap",
      time:"7 min", protein:28, iron:"med",
      benefit:"Fast & filling",
      bullet:"Most ingredients on hand — no cook",
      uses:["Greek yoghurt","Chickpeas","Spinach","Wrap"],
      missing:null, score:9.2, tone:"Fastest",
      steps:[
        {action:"Lay the wrap flat on a plate. Spread 3 tbsp Greek yoghurt evenly across the surface.", tip:"Leave a 2 cm border so it doesn't spill when you roll."},
        {action:"Scatter a handful of drained chickpeas and fresh spinach leaves on top.", time:"1 min"},
        {action:"Season with salt, pepper and a squeeze of lemon. Roll tightly and slice in half.", tip:"Pressing firmly while rolling keeps it together."},
        {action:"Serve immediately — no cooking needed!", time:"30 sec"},
      ]
    },
    nutrition:{
      name:"Paneer chickpea bowl",
      time:"15 min", protein:38, iron:"high",
      benefit:"Best for iron + protein",
      bullet:"Closes today's iron gap by 70%",
      uses:["Paneer","Chickpeas","Spinach","Basmati rice"],
      missing:null, score:9.6, tone:"Best match",
      steps:[
        {action:"Cook basmati rice according to packet (usually 10 min). Start this first.", time:"10 min", tip:"Use a 1:1.5 rice-to-water ratio for fluffy grains."},
        {action:"While rice cooks, cube 150g paneer and pan-fry in 1 tsp oil over medium-high heat until golden on each side.", time:"4 min"},
        {action:"Add drained chickpeas and 2 handfuls of spinach to the pan. Stir until spinach wilts.", time:"2 min", tip:"The spinach collapses quickly — don't overcook it."},
        {action:"Season with cumin, salt, and a pinch of chilli flakes. Serve over the rice.", time:"1 min"},
      ]
    },
    cheapest:{
      name:"Spinach dal & rice",
      time:"20 min", protein:24, iron:"high",
      benefit:"£1.80 per portion",
      bullet:"Pantry staples — no shop needed",
      uses:["Lentils","Spinach","Basmati rice","Onion"],
      missing:"1 onion", score:8.4, tone:"Cheapest",
      steps:[
        {action:"Rinse 100g red lentils until water runs clear. Cook rice separately.", time:"2 min"},
        {action:"Dice the onion and fry in oil over medium heat until soft and translucent.", time:"5 min", tip:"Patience here builds flavour — don't rush the onion."},
        {action:"Add lentils, 300ml water, ½ tsp turmeric, ½ tsp cumin, salt. Simmer until lentils are soft.", time:"10 min"},
        {action:"Stir in 2 handfuls of spinach. Cook 1 more minute, then serve over rice.", time:"2 min"},
      ]
    },
  };

  const order = ["fastest","nutrition","cheapest"];

  // Show cook screen if a recipe is active
  if(cooking){
    return <CookScreen
      recipe={recs[cooking]}
      onBack={()=>setCooking(null)}
      onDone={()=>{ showToast("Meal logged! 🌿"); setCooking(null); }}
    />;
  }

  return <div>
    {/* Toast */}
    {toast && (
      <div style={{
        position:"fixed", top:60, left:"50%", transform:"translateX(-50%)",
        background:G, color:"#fff", fontSize:13, fontWeight:600,
        padding:"10px 20px", borderRadius:999, zIndex:999,
        boxShadow:"0 4px 20px rgba(0,0,0,0.15)", transition:"opacity .3s"
      }}>{toast}</div>
    )}

    <Header title="Plan for tonight" sub="Three ways to cover your gaps. Same fridge, different priorities."/>

    <div style={{padding:"18px 18px 0", display:"flex", gap:8, overflowX:"auto"}}>
      {order.map(k=>{
        const active = filter===k;
        return <button key={k} onClick={()=>setFilter(k)} style={{
          padding:"8px 14px", borderRadius:999, border:`1px solid ${active?G:LINE}`,
          background: active?G:"#fff", color:active?"#fff":INK2, fontSize:13, fontWeight:500, cursor:"pointer", whiteSpace:"nowrap"
        }}>{recs[k].tone}</button>;
      })}
    </div>

    <PlanMapPanel/>

    <div style={{padding:"14px 18px 0"}}>
      {order.map((k,i)=>{
        const r      = recs[k];
        const active = filter===k;
        const isSaved = saved.includes(k);
        return <div key={k} style={{marginBottom:14, opacity:active?1:.55, transform:active?"scale(1)":"scale(0.99)", transition:"all .25s"}}>
          <Card pad={0}>
            <div style={{padding:14, paddingBottom:0, position:"relative"}}>
              <FoodPic h={140} src={k==="fastest"?FOOD_IMG.wrap:k==="nutrition"?FOOD_IMG.paneer:FOOD_IMG.dal}/>
              <div style={{position:"absolute", top:24, left:24, display:"flex", gap:6}}>
                <Tag tone="dark">{r.tone}</Tag>
              </div>
              {isSaved && (
                <div style={{position:"absolute", top:24, right:24, background:"#fff", borderRadius:999, width:30, height:30, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16}}>🔖</div>
              )}
            </div>
            <div style={{padding:"14px 16px 16px"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start"}}>
                <div>
                  <div style={{fontSize:18, fontWeight:600, letterSpacing:"-.015em"}}>{r.name}</div>
                  <div style={{fontSize:13, color:INK2, marginTop:3}}>{r.benefit}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:11, color:INK3, letterSpacing:".05em", textTransform:"uppercase"}}>Convenience</div>
                  <div style={{fontSize:20, fontWeight:600, color:G, letterSpacing:"-.02em"}}>{r.score}<span style={{fontSize:13, color:INK3, fontWeight:400}}>/10</span></div>
                </div>
              </div>

              <div style={{display:"flex", gap:6, flexWrap:"wrap", marginTop:12}}>
                <Tag tone="soft" icon={<IconClock size={11}/>}>{r.time}</Tag>
                <Tag icon={<IconBolt size={11}/>}>{r.protein}g protein</Tag>
                <Tag tone="soft">Iron · {r.iron}</Tag>
              </div>

              <div style={{marginTop:14, padding:"10px 12px", background:MINT, borderRadius:10, display:"flex", gap:8, alignItems:"flex-start"}}>
                <span style={{color:G, marginTop:1}}><IconSpark size={14}/></span>
                <div style={{fontSize:13, color:G, lineHeight:1.4}}>{r.bullet}</div>
              </div>

              <div style={{marginTop:14, fontSize:12, color:INK3, letterSpacing:".05em", textTransform:"uppercase"}}>From your fridge</div>
              <div style={{display:"flex", gap:6, flexWrap:"wrap", marginTop:8}}>
                {r.uses.map(u=> <span key={u} style={{fontSize:13, padding:"5px 10px", border:`1px solid ${LINE}`, borderRadius:999, color:INK2}}>{u}</span>)}
              </div>

              {r.missing && <div style={{marginTop:12, fontSize:13, color:"oklch(0.45 0.13 35)", display:"flex", alignItems:"center", gap:6}}>
                <IconCart size={14}/> Missing: {r.missing}
              </div>}

              {active && <div style={{marginTop:16, display:"flex", gap:8}}>
                <Btn variant={isSaved?"soft":"ghost"} size="sm" full={false} onClick={()=>toggleSave(k)}>
                  {isSaved?"🔖 Saved":"Save"}
                </Btn>
                <div style={{flex:1}}>
                  <Btn size="sm" icon={<IconArrow size={14}/>} onClick={()=>setCooking(k)}>Cook this</Btn>
                </div>
              </div>}
            </div>
          </Card>
        </div>;
      })}
    </div>
    <div style={{height:30}}/>
  </div>;
}

// ---------- PROGRESS ----------
function ProgressScreen(){
  const days = [4,5,3,5,4,2,5];
  const labels = ["M","T","W","T","F","S","S"];
  return <div>
    <Header title="Progress" sub="Patterns, not perfection."/>

    <Section title="This week">
      <Card>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"baseline"}}>
          <div>
            <div style={{fontSize:13, color:INK3}}>Protein consistency</div>
            <div style={{fontSize:32, fontWeight:600, letterSpacing:"-.02em"}}>5<span style={{color:INK3, fontSize:18, fontWeight:400}}>/7 days</span></div>
          </div>
          <Tag tone="mint" icon={<IconBolt size={11}/>}>+2 vs last wk</Tag>
        </div>
        <div style={{display:"flex", gap:8, marginTop:18, alignItems:"flex-end", height:90}}>
          {days.map((d,i)=>{
            const hit = d>=4;
            return <div key={i} style={{flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:6}}>
              <div style={{flex:1, width:"100%", display:"flex", alignItems:"flex-end"}}>
                <div style={{width:"100%", height:`${(d/5)*100}%`, background:hit?G:"var(--mint)", borderRadius:6}}/>
              </div>
              <div style={{fontSize:11, color:INK3}}>{labels[i]}</div>
            </div>;
          })}
        </div>
      </Card>
    </Section>

    <Section title="Wins">
      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, padding:"0 18px"}}>
        <StatCard val="4" unit="meals" label="Iron-supporting" hint="goal: 5/wk" pct={0.8}/>
        <StatCard val="2" unit="orders" label="Takeaway avoided" hint="saved ~£24" pct={0.66}/>
        <StatCard val="38%" label="Grocery waste cut" hint="vs your baseline" pct={0.38}/>
        <StatCard val="11" label="Meals generated" hint="this week" pct={1}/>
      </div>
    </Section>

    <Section title="Pattern">
      <Card>
        <div style={{display:"flex", gap:12, alignItems:"flex-start"}}>
          <span style={{width:34, height:34, background:MINT, borderRadius:9, display:"grid", placeItems:"center", color:G, flexShrink:0}}><IconSpark size={18}/></span>
          <div style={{fontSize:14, color:INK2, lineHeight:1.5}}>
            You eat noticeably better when meals take under 20 min. Your low-effort plan is keeping protein steady — keep prepping chickpeas on Sundays.
          </div>
        </div>
      </Card>
    </Section>
    <div style={{height:30}}/>
  </div>;
}

const StatCard = ({val, unit, label, hint, pct}) => (
  <div style={{background:"#fff", border:`1px solid ${LINE}`, borderRadius:18, padding:16}}>
    <div style={{fontSize:28, fontWeight:600, letterSpacing:"-.025em", color:INK}}>{val}{unit && <span style={{fontSize:13, color:INK3, fontWeight:400, marginLeft:4}}>{unit}</span>}</div>
    <div style={{fontSize:13, fontWeight:500, marginTop:2}}>{label}</div>
    <div style={{fontSize:12, color:INK3, marginTop:2}}>{hint}</div>
    <div style={{marginTop:10}}><Bar value={pct*100} max={100}/></div>
  </div>
);

// ---------- PROFILE + sub screens ----------
function ProfileScreen({nav}){
  const rows = [
    {k:"diet", title:"Dietary preferences", val:"Vegetarian, low-effort", icon:<IconLeaf size={18}/>},
    {k:"goals", title:"Nutrition goals", val:"Iron, protein, energy", icon:<IconBolt size={18}/>},
    {k:"cook", title:"Cooking tolerance", val:"Up to 20 min, 1 pan", icon:<IconClock size={18}/>},
    {k:"budget", title:"Weekly food budget", val:"£60", icon:<IconCart size={18}/>},
    {k:"shops", title:"Preferred supermarkets", val:"Tesco, M&S Food", icon:<IconPin size={18}/>},
    {k:"allergies", title:"Allergies", val:"None", icon:<IconWarn size={18}/>},
  ];
  return <div>
    <div style={{padding:"54px 18px 0"}}>
      <div style={{fontSize:30, fontWeight:600, letterSpacing:"-.025em"}}>Profile</div>
    </div>

    <Section pad={true}>
      <Card>
        <div style={{display:"flex", gap:14, alignItems:"center"}}>
          <div style={{width:54, height:54, borderRadius:999, background:`linear-gradient(135deg, ${G}, ${G2})`, color:"#fff", display:"grid", placeItems:"center", fontSize:20, fontWeight:600}}>SA</div>
          <div style={{flex:1}}>
            <div style={{fontSize:17, fontWeight:600}}>Sam Awasthi</div>
            <div style={{fontSize:13, color:INK3}}>Vegetarian · London · Week 6</div>
          </div>
          <button style={{background:"transparent", border:`1px solid ${LINE}`, borderRadius:999, padding:"7px 12px", fontSize:12, color:INK2, cursor:"pointer"}}>Edit</button>
        </div>
      </Card>
    </Section>

    <Section title="Preferences">
      <Card pad={6}>
        {rows.map((r,i)=>(
          <button key={r.k} style={{
            width:"100%", display:"flex", alignItems:"center", gap:12, padding:"14px 12px",
            background:"transparent", border:"none", textAlign:"left", cursor:"pointer",
            borderBottom: i<rows.length-1?`1px solid ${LINE}`:"none"
          }}>
            <span style={{width:34, height:34, background:MINT, borderRadius:9, display:"grid", placeItems:"center", color:G, flexShrink:0}}>{r.icon}</span>
            <div style={{flex:1, minWidth:0}}>
              <div style={{fontSize:14, fontWeight:500}}>{r.title}</div>
              <div style={{fontSize:12, color:INK3, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis"}}>{r.val}</div>
            </div>
            <span style={{color:INK3}}><IconChev size={16}/></span>
          </button>
        ))}
      </Card>
    </Section>

    <Section title="Advanced">
      <Card pad={6}>
        <button onClick={()=>nav("premium")} style={{width:"100%", display:"flex", alignItems:"center", gap:12, padding:"14px 12px", background:"transparent", border:"none", textAlign:"left", cursor:"pointer", borderBottom:`1px solid ${LINE}`}}>
          <span style={{width:34, height:34, background:G, borderRadius:9, display:"grid", placeItems:"center", color:"#fff", flexShrink:0}}><IconSpark size={18}/></span>
          <div style={{flex:1}}>
            <div style={{fontSize:14, fontWeight:500, display:"flex", alignItems:"center", gap:8}}>Premium Health Sync <Tag tone="mint">New</Tag></div>
            <div style={{fontSize:12, color:INK3}}>Bloodwork, wearables, GP export</div>
          </div>
          <span style={{color:INK3}}><IconChev size={16}/></span>
        </button>
        <button onClick={()=>nav("github")} style={{width:"100%", display:"flex", alignItems:"center", gap:12, padding:"14px 12px", background:"transparent", border:"none", textAlign:"left", cursor:"pointer"}}>
          <span style={{width:34, height:34, background:MINT, borderRadius:9, display:"grid", placeItems:"center", color:G, flexShrink:0}}><IconCode size={18}/></span>
          <div style={{flex:1}}>
            <div style={{fontSize:14, fontWeight:500}}>How NutriFix works</div>
            <div style={{fontSize:12, color:INK3}}>Architecture & technical demo</div>
          </div>
          <span style={{color:INK3}}><IconChev size={16}/></span>
        </button>
      </Card>
    </Section>

    <div style={{padding:"24px 18px", textAlign:"center"}}>
      <span className="serif" style={{fontSize:20, color:G, opacity:.6}}>nutrifix</span>
      <div style={{fontSize:11, color:INK3, marginTop:4}}>v0.4 — beta build</div>
    </div>
  </div>;
}

function PremiumScreen({nav}){
  const mods = [
    {title:"Bloodwork integration", partner:"Medichecks", desc:"Connect ferritin, B12, vitamin D and cholesterol results to tailor what NutriFix recommends.", icon:<IconHeart2 size={20}/>},
    {title:"Wearable data", partner:"Apple Health", desc:"Use sleep, activity and recovery to adjust meals to your real energy.", icon:<IconBolt size={20}/>},
    {title:"Nutritionist export", partner:null, desc:"Generate a clean weekly summary for your nutritionist or GP.", icon:<IconReceipt size={20}/>},
  ];
  const cooks = [
    {name:"Priya S.", initials:"PS", img:COOK_IMG.PS, spec:"Vegetarian & high-protein meals", rating:"4.9", dist:"12 mins away", price:"£18", desc:"Can prep 2–3 days of meals using ingredients already in your kitchen."},
    {name:"Maya L.", initials:"ML", img:COOK_IMG.ML, spec:"Quick low-effort meal prep", rating:"4.8", dist:"8 mins away", price:"£15", desc:"Great for busy professionals who want healthy meals without long cooking sessions."},
    {name:"Sofia K.", initials:"SK", img:COOK_IMG.SK, spec:"Mediterranean vegetarian cooking", rating:"5.0", dist:"15 mins away", price:"£20", desc:"Can help optimise meals around iron, protein, and energy-focused nutrition goals."},
  ];
  const extras = ["Grocery pickup","Fridge organisation","Batch meal prep","Ingredient replacement"];
  return <div>
    <Header title="Health Sync" sub="Connect optional health data to make NutriFix more personalised. Off by default — your data, your call." back onBack={()=>nav("profile")}/>

    <div style={{padding:"18px 18px 0"}}>
      <Card style={{background:"linear-gradient(150deg, var(--green), oklch(0.42 0.09 155))", color:"#fff", border:"none"}}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start"}}>
          <div>
            <div className="serif" style={{fontSize:30, lineHeight:1, color:"oklch(0.92 0.05 145)"}}>unlock</div>
            <div style={{fontSize:22, fontWeight:600, marginTop:4, letterSpacing:"-.02em"}}>Deeper personalisation</div>
            <div style={{fontSize:13, opacity:.85, marginTop:8, maxWidth:240}}>£4.99 / month after 14-day free trial</div>
          </div>
          <span style={{background:"rgba(255,255,255,.16)", padding:8, borderRadius:10}}><IconLock size={18}/></span>
        </div>
        <div style={{marginTop:18}}>
          <button style={{width:"100%", height:46, background:"#fff", color:G, border:"none", borderRadius:999, fontSize:14, fontWeight:600, cursor:"pointer"}}>Start free trial</button>
        </div>
      </Card>
    </div>

    <Section title="Cook Assist">
      <Card>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:10}}>
          <div style={{flex:1}}>
            <div style={{fontSize:17, fontWeight:600, letterSpacing:"-.015em"}}>Need help turning your nutrition plan into actual meals?</div>
            <div style={{fontSize:13, color:INK2, marginTop:6, lineHeight:1.45}}>Book trusted local home cooks who can help prepare meals using your ingredients and nutrition goals.</div>
          </div>
          <Tag tone="dark" icon={<IconLock size={11}/>}>Premium</Tag>
        </div>
      </Card>

      <div style={{display:"flex", flexDirection:"column", gap:10, marginTop:10}}>
        {cooks.map(c=>(
          <Card key={c.name} pad={14}>
            <div style={{display:"flex", gap:12, alignItems:"flex-start"}}>
              <div style={{
                width:56, height:56, borderRadius:14, flexShrink:0, overflow:"hidden",
                background:"var(--soft)", position:"relative"
              }}>
                <img src={c.img} alt={c.name} style={{width:"100%", height:"100%", objectFit:"cover", display:"block"}}/>
              </div>
              <div style={{flex:1, minWidth:0}}>
                <div style={{display:"flex", justifyContent:"space-between", gap:8, alignItems:"baseline"}}>
                  <div style={{fontSize:15, fontWeight:600}}>{c.name}</div>
                  <div style={{fontSize:14, fontWeight:600, color:G, letterSpacing:"-.01em"}}>{c.price}<span style={{fontSize:11, color:INK3, fontWeight:500}}>/hr</span></div>
                </div>
                <div style={{fontSize:13, color:INK2, marginTop:2}}>{c.spec}</div>
                <div style={{display:"flex", gap:10, alignItems:"center", marginTop:8, fontSize:12, color:INK3}}>
                  <span style={{display:"inline-flex", alignItems:"center", gap:3, color:INK2, fontWeight:500}}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="oklch(0.7 0.14 70)"><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.7 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z"/></svg>
                    {c.rating}
                  </span>
                  <span style={{width:3, height:3, borderRadius:999, background:LINE}}/>
                  <span style={{display:"inline-flex", alignItems:"center", gap:3}}><IconPin size={11}/>{c.dist}</span>
                </div>
              </div>
            </div>
            <div style={{fontSize:13, color:INK2, marginTop:12, lineHeight:1.45}}>"{c.desc}"</div>
            <div style={{marginTop:12}}>
              <Btn size="sm" icon={<IconArrow size={14}/>}>Book session</Btn>
            </div>
          </Card>
        ))}
      </div>

      <div style={{marginTop:12}}>
        <Card>
          <div style={{fontSize:12, color:INK3, letterSpacing:".05em", textTransform:"uppercase", marginBottom:10}}>Optional services</div>
          <div style={{display:"flex", flexDirection:"column", gap:2}}>
            {extras.map(e=>(
              <div key={e} style={{display:"flex", alignItems:"center", gap:10, padding:"8px 0"}}>
                <span style={{width:20, height:20, borderRadius:999, background:MINT, color:G, display:"grid", placeItems:"center", flexShrink:0}}><IconCheck size={12}/></span>
                <div style={{fontSize:14, color:INK2}}>{e}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div style={{marginTop:10, padding:"10px 14px", fontSize:12, color:INK3, lineHeight:1.5, display:"flex", gap:8, alignItems:"flex-start"}}>
        <span style={{color:INK3, marginTop:1, flexShrink:0}}><IconWarn size={13}/></span>
        <div>NutriFix connects users with independent home cooks. Availability varies by location.</div>
      </div>
    </Section>

    <Section title="Modules">
      <div style={{display:"flex", flexDirection:"column", gap:10}}>
        {mods.map((m,i)=>(
          <Card key={i}>
            <div style={{display:"flex", gap:14, alignItems:"flex-start"}}>
              <span style={{width:42, height:42, background:MINT, borderRadius:11, display:"grid", placeItems:"center", color:G, flexShrink:0}}>{m.icon}</span>
              <div style={{flex:1, minWidth:0}}>
                <div style={{display:"flex", justifyContent:"space-between", gap:6, alignItems:"flex-start"}}>
                  <div style={{fontSize:15, fontWeight:600}}>{m.title}</div>
                  <Tag tone="soft" icon={<IconLock size={11}/>}>Premium</Tag>
                </div>
                {m.partner && <div style={{fontSize:12, color:INK3, marginTop:2}}>via {m.partner}</div>}
                <div style={{fontSize:13, color:INK2, marginTop:8, lineHeight:1.45}}>{m.desc}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </Section>

    <Section title="Important">
      <Card style={{background:"var(--soft)"}}>
        <div style={{fontSize:12, color:INK2, lineHeight:1.55}}>
          NutriFix does not diagnose, prescribe, or replace medical advice. It helps you organise nutrition decisions and understand general wellness patterns. Always consult a clinician for medical concerns.
        </div>
      </Card>
    </Section>
    <div style={{height:30}}/>
  </div>;
}

function GithubScreen({nav}){
  const steps = [
    {n:"01", t:"Image capture", d:"User uploads a fridge, shelf, receipt or meal photo"},
    {n:"02", t:"Vision extraction", d:"Recognition model returns ingredients + estimated quantities"},
    {n:"03", t:"Goal merge", d:"User goals, dietary rules and budget are joined to ingredient data"},
    {n:"04", t:"Recommendation", d:"LLM generates candidate meals scored against the merged context"},
    {n:"05", t:"Ranking", d:"Results re-ranked by nutrition fit, time, cost and convenience"},
  ];
  return <div>
    <Header title="How it works" sub="A short tour of the NutriFix recommendation pipeline." back onBack={()=>nav("profile")}/>

    <Section title="Pipeline">
      <Card pad={4}>
        {steps.map((s,i)=>(
          <div key={s.n} style={{display:"flex", gap:14, padding:"14px 14px", borderBottom: i<steps.length-1?`1px solid ${LINE}`:"none", alignItems:"flex-start"}}>
            <div style={{flexShrink:0, width:38, height:38, background:MINT, color:G, borderRadius:10, display:"grid", placeItems:"center", fontWeight:600, fontSize:13, letterSpacing:".02em"}}>{s.n}</div>
            <div>
              <div style={{fontSize:14, fontWeight:600}}>{s.t}</div>
              <div style={{fontSize:13, color:INK3, marginTop:2, lineHeight:1.45}}>{s.d}</div>
            </div>
          </div>
        ))}
      </Card>
    </Section>

    <Section title="Stack">
      <Card>
        <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
          {["React / Next.js","OpenAI API","Image recognition","Nutrition DB","Google Maps · proximity","Supabase"].map(t=>(
            <span key={t} style={{fontSize:13, padding:"6px 10px", border:`1px solid ${LINE}`, borderRadius:999, color:INK2}}>{t}</span>
          ))}
        </div>
      </Card>
    </Section>

    <Section title="Repository">
      <Card>
        <div style={{display:"flex", gap:12, alignItems:"flex-start"}}>
          <span style={{width:42, height:42, background:"var(--ink)", color:"#fff", borderRadius:11, display:"grid", placeItems:"center"}}><IconCode size={20}/></span>
          <div style={{flex:1, minWidth:0}}>
            <div style={{fontSize:14, fontWeight:600}}>nutrifix / demo</div>
            <div style={{fontSize:12, color:INK3, fontFamily:"ui-monospace,Menlo,monospace", marginTop:2}}>github.com/nutrifix/demo</div>
          </div>
        </div>
        <div style={{marginTop:14}}>
          <Btn icon={<IconArrow size={16}/>}>View on GitHub</Btn>
        </div>
      </Card>
    </Section>
    <div style={{height:30}}/>
  </div>;
}

// ---------- BOTTOM NAV ----------
function BottomNav({active, onChange}){
  const items = [
    {k:"home", icon:IconHome, label:"Home"},
    {k:"scan", icon:IconScan, label:"Scan"},
    {k:"plan", icon:IconPlan, label:"Plan"},
    {k:"progress", icon:IconProgress, label:"Progress"},
    {k:"profile", icon:IconProfile, label:"Profile"},
  ];
  return <div style={{
    position:"absolute", bottom:0, left:0, right:0, zIndex:55,
    background:"rgba(255,255,255,.92)", backdropFilter:"blur(14px)",
    borderTop:`1px solid ${LINE}`, paddingBottom:24, paddingTop:8
  }}>
    <div style={{display:"flex", justifyContent:"space-around"}}>
      {items.map(it=>{
        const Icon = it.icon;
        const a = active===it.k;
        return <button key={it.k} onClick={()=>onChange(it.k)} style={{
          background:"transparent", border:"none", flex:1,
          display:"flex", flexDirection:"column", alignItems:"center", gap:3,
          color: a?G:INK3, cursor:"pointer", padding:"4px 0"
        }}>
          <Icon size={22}/>
          <span style={{fontSize:11, fontWeight: a?600:500}}>{it.label}</span>
        </button>;
      })}
    </div>
  </div>;
}

// ---------- MEAL DETAIL SCREEN ----------
// Shown when user taps "View meal" on the Home screen (nav("meal") in nutrifix-app.js).
function MealDetailScreen({back}){
  const [tab, setTab] = React.useState("overview");

  const meal = {
    name:"Paneer chickpea bowl",
    time:"15 min", protein:38, iron:"high",
    calories:485, carbs:48, fat:16,
    why:"Closes today's iron gap by ~70%. Paneer is a complete protein, chickpeas provide iron and fibre, and spinach boosts absorption with vitamin C.",
    uses:["Paneer","Chickpeas","Spinach","Basmati rice"],
    missing:["Greek yoghurt"],
    steps:[
      {action:"Cook basmati rice according to packet (usually 10 min). Start this first.", time:"10 min", tip:"Use a 1:1.5 rice-to-water ratio for fluffy, separate grains."},
      {action:"Cube 150 g paneer and pan-fry in 1 tsp oil over medium-high heat until golden on each side.", time:"4 min"},
      {action:"Add drained chickpeas and 2 handfuls of spinach to the pan. Stir until spinach wilts.", time:"2 min", tip:"The spinach collapses fast — 60 seconds is enough."},
      {action:"Season with ground cumin, salt and a pinch of chilli flakes. Serve over the rice.", time:"1 min"},
    ]
  };

  const tabBtn = (id) => ({
    flex:1, padding:"9px 0", border:"none", cursor:"pointer",
    background:tab===id ? G : "transparent",
    color:tab===id ? "#fff" : INK2,
    fontWeight:600, fontSize:13, borderRadius:999, transition:"all .15s"
  });

  return <div>
    <Header title={meal.name} sub={`${meal.time} \u00b7 ${meal.protein} g protein \u00b7 iron ${meal.iron}`} back onBack={back}/>

    {/* Benefit banner */}
    <div style={{margin:"0 18px 14px", padding:"10px 14px", background:MINT, borderRadius:12, display:"flex", gap:8, alignItems:"flex-start"}}>
      <span style={{color:G, marginTop:1}}><IconSpark size={14}/></span>
      <div style={{fontSize:13, color:G, lineHeight:1.4}}>{"\u2192"} {meal.why.split(".")[0]}.</div>
    </div>

    {/* Tab bar */}
    <div style={{margin:"0 18px 16px", background:"var(--soft,#f3f4f0)", borderRadius:999, padding:3, display:"flex"}}>
      <button onClick={()=>setTab("overview")} style={tabBtn("overview")}>Overview</button>
      <button onClick={()=>setTab("recipe")}   style={tabBtn("recipe")}>Full Recipe</button>
    </div>

    {/* OVERVIEW */}
    {tab==="overview" && <>
      <Section title="Nutrition per serving">
        <Card>
          <div style={{display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8, textAlign:"center"}}>
            {[[meal.calories,"Calories","kcal"],[meal.protein,"Protein","g"],[meal.carbs,"Carbs","g"],[meal.fat,"Fat","g"]].map(([v,l])=>(
              <div key={l}>
                <div style={{fontSize:22, fontWeight:700, letterSpacing:"-.02em", color:INK}}>{v}</div>
                <div style={{fontSize:11, color:INK3, marginTop:2}}>{l}</div>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section title="Ingredients">
        <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
          {meal.uses.map(u=>(
            <span key={u} style={{
              fontSize:13, padding:"5px 11px", borderRadius:999,
              background:MINT, color:G, display:"inline-flex", alignItems:"center", gap:5
            }}>{"\u2713"} {u}</span>
          ))}
          {meal.missing.map(u=>(
            <span key={u} style={{
              fontSize:13, padding:"5px 11px", borderRadius:999,
              background:"oklch(0.95 0.04 35)", color:"oklch(0.45 0.12 35)",
              display:"inline-flex", alignItems:"center", gap:5
            }}>{"\u2717"} {u}</span>
          ))}
        </div>
      </Section>

      <Section title="Why this meal">
        <Card>
          <div style={{fontSize:14, color:INK2, lineHeight:1.55}}>{meal.why}</div>
        </Card>
      </Section>
    </>}

    {/* FULL RECIPE — just the steps, no search panel */}
    {tab==="recipe" && (
      <div style={{padding:"0 18px"}}>
        <div style={{display:"flex", flexDirection:"column", gap:12, paddingTop:4}}>
          {meal.steps.map((step, i)=>(
            <div key={i} style={{
              background:"#fff", border:`1px solid ${LINE}`, borderRadius:16,
              padding:"14px 16px", borderLeft:`3px solid ${G}`
            }}>
              <div style={{display:"flex", alignItems:"center", gap:10, marginBottom:8}}>
                <div style={{
                  width:26, height:26, borderRadius:999, background:G, color:"#fff",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:12, fontWeight:700, flexShrink:0
                }}>{i+1}</div>
                {step.time && <span style={{fontSize:11, color:INK3}}>{"⏱"} {step.time}</span>}
              </div>
              <div style={{fontSize:14, color:INK, lineHeight:1.5}}>{step.action}</div>
              {step.tip && (
                <div style={{marginTop:10, padding:"8px 10px", background:MINT, borderRadius:8, fontSize:12, color:G, lineHeight:1.4}}>
                  {"💡"} {step.tip}
                </div>
              )}
            </div>
          ))}
        </div>
        <div style={{height:20}}/>
      </div>
    )}

    <div style={{height:40}}/>
  </div>;
}

Object.assign(window, {
  HomeScreen, ScanScreen, PlanScreen, CookScreen, ProgressScreen, ProfileScreen, PremiumScreen, GithubScreen,
  MealDetailScreen,
  BottomNav, Card, Tag, Btn, Bar, Section, Header
});
