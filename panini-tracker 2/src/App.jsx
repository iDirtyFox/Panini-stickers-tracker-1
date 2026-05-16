import { useState, useEffect, useMemo, useRef } from "react";

// ─── Data ────────────────────────────────────────────────────────────────────

const TEAM_NAMES = {
  FWC:"FIFA World Cup", MEX:"Mexico", RSA:"South Africa", KOR:"Korea Republic",
  CZE:"Czech Republic", CAN:"Canada", BIH:"Bosnia & Herzegovina", QAT:"Qatar",
  SUI:"Switzerland", BRA:"Brazil", MAR:"Morocco", HAI:"Haiti", SCO:"Scotland",
  USA:"USA", PAR:"Paraguay", AUS:"Australia", TUR:"Turkey", GER:"Germany",
  CUW:"Curaçao", CIV:"Côte d'Ivoire", ECU:"Ecuador", NED:"Netherlands",
  JPN:"Japan", SWE:"Sweden", TUN:"Tunisia", BEL:"Belgium", EGY:"Egypt",
  IRN:"Iran", NZL:"New Zealand", ESP:"Spain", CPV:"Cape Verde", KSA:"Saudi Arabia",
  URU:"Uruguay", FRA:"France", SEN:"Senegal", IRQ:"Iraq", NOR:"Norway",
  ARG:"Argentina", ALG:"Algeria", AUT:"Austria", JOR:"Jordan", POR:"Portugal",
  COD:"DR Congo", UZB:"Uzbekistan", COL:"Colombia", ENG:"England", CRO:"Croatia",
  GHA:"Ghana", PAN:"Panama", CC:"Sponsors / Specials",
};

const FLAGS = {
  FWC:"🏆",MEX:"🇲🇽",RSA:"🇿🇦",KOR:"🇰🇷",CZE:"🇨🇿",CAN:"🇨🇦",BIH:"🇧🇦",QAT:"🇶🇦",
  SUI:"🇨🇭",BRA:"🇧🇷",MAR:"🇲🇦",HAI:"🇭🇹",SCO:"🏴󠁧󠁢󠁳󠁣󠁴󠁿",USA:"🇺🇸",PAR:"🇵🇾",AUS:"🇦🇺",
  TUR:"🇹🇷",GER:"🇩🇪",CUW:"🇨🇼",CIV:"🇨🇮",ECU:"🇪🇨",NED:"🇳🇱",JPN:"🇯🇵",SWE:"🇸🇪",
  TUN:"🇹🇳",BEL:"🇧🇪",EGY:"🇪🇬",IRN:"🇮🇷",NZL:"🇳🇿",ESP:"🇪🇸",CPV:"🇨🇻",KSA:"🇸🇦",
  URU:"🇺🇾",FRA:"🇫🇷",SEN:"🇸🇳",IRQ:"🇮🇶",NOR:"🇳🇴",ARG:"🇦🇷",ALG:"🇩🇿",AUT:"🇦🇹",
  JOR:"🇯🇴",POR:"🇵🇹",COD:"🇨🇩",UZB:"🇺🇿",COL:"🇨🇴",ENG:"🏴󠁧󠁢󠁥󠁮󠁧󠁿",CRO:"🇭🇷",GHA:"🇬🇭",
  PAN:"🇵🇦",CC:"⭐",
};

const TEAM_ORDER = [
  "FWC","MEX","RSA","KOR","CZE","CAN","BIH","QAT","SUI","BRA","MAR",
  "HAI","SCO","USA","PAR","AUS","TUR","GER","CUW","CIV","ECU","NED",
  "JPN","SWE","TUN","BEL","EGY","IRN","NZL","ESP","CPV","KSA","URU",
  "FRA","SEN","IRQ","NOR","ARG","ALG","AUT","JOR","POR","COD","UZB",
  "COL","ENG","CRO","GHA","PAN","CC"
];

function buildStickers() {
  const map = {}; // teamCode -> [sticker ids]
  // FWC: 00, FWC1-FWC8 (top), FWC9-FWC19 (bottom)
  map["FWC"] = ["00", ...Array.from({length:19},(_,i)=>`FWC${i+1}`)];
  // Standard teams 1-20
  for (const t of TEAM_ORDER) {
    if (t === "FWC") continue;
    if (t === "CC") { map["CC"] = Array.from({length:14},(_,i)=>`CC${i+1}`); continue; }
    map[t] = Array.from({length:20},(_,i)=>`${t}${i+1}`);
  }
  return map;
}

const STICKER_MAP = buildStickers();
const ALL_STICKERS = TEAM_ORDER.flatMap(t => STICKER_MAP[t] || []);
const TOTAL = ALL_STICKERS.length;
const STORAGE_KEY = "panini_wc2026_v2";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getTeamCode(s) {
  if (s === "00") return "FWC";
  const m = s.match(/^([A-Z]+)/);
  return m ? m[1] : "";
}

function loadOwned() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch { return new Set(); }
}

function saveOwned(set) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...set])); } catch {}
}

// ─── Install Banner Component ────────────────────────────────────────────────

function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [show, setShow] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [dismissed, setDismissed] = useState(() => !!localStorage.getItem("pwa_dismissed"));

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
    const standalone = window.navigator.standalone === true;
    if (ios && !standalone && !dismissed) setIsIOS(true);

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!dismissed) setShow(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [dismissed]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") setShow(false);
      setDeferredPrompt(null);
    }
  };

  const dismiss = () => {
    setShow(false);
    setIsIOS(false);
    localStorage.setItem("pwa_dismissed", "1");
    setDismissed(true);
  };

  if (dismissed) return null;

  if (isIOS) return (
    <div style={bannerStyle}>
      <span style={{fontSize:22}}>📲</span>
      <div style={{flex:1}}>
        <div style={{fontFamily:"'Bebas Neue'",fontSize:16,letterSpacing:2,color:"#f5c518"}}>INSTALL ON YOUR IPHONE</div>
        <div style={{fontSize:12,color:"#aaa",marginTop:2}}>Tap <strong style={{color:"#f5c518"}}>Share</strong> → <strong style={{color:"#f5c518"}}>Add to Home Screen</strong></div>
      </div>
      <button onClick={dismiss} style={dismissBtn}>✕</button>
    </div>
  );

  if (show) return (
    <div style={bannerStyle}>
      <span style={{fontSize:22}}>📲</span>
      <div style={{flex:1}}>
        <div style={{fontFamily:"'Bebas Neue'",fontSize:16,letterSpacing:2,color:"#f5c518"}}>INSTALL AS APP</div>
        <div style={{fontSize:12,color:"#aaa",marginTop:2}}>Works offline · Saves to home screen</div>
      </div>
      <button onClick={handleInstall} style={{...dismissBtn, background:"rgba(245,197,24,0.2)", color:"#f5c518", border:"1px solid rgba(245,197,24,0.4)", padding:"6px 14px", borderRadius:6}}>Install</button>
      <button onClick={dismiss} style={dismissBtn}>✕</button>
    </div>
  );

  return null;
}

const bannerStyle = {
  position:"sticky", top:0, zIndex:100,
  display:"flex", alignItems:"center", gap:12,
  background:"rgba(13,27,42,0.97)", backdropFilter:"blur(12px)",
  borderBottom:"1px solid rgba(245,197,24,0.2)",
  padding:"12px 16px",
};
const dismissBtn = {
  background:"transparent", border:"none", color:"#666",
  cursor:"pointer", fontSize:16, padding:"4px 8px",
};

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [owned, setOwned] = useState(loadOwned);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [openTeams, setOpenTeams] = useState(new Set());
  const [showComplete, setShowComplete] = useState(false);
  const prevSize = useRef(owned.size);

  useEffect(() => { saveOwned(owned); }, [owned]);

  useEffect(() => {
    if (owned.size === TOTAL && prevSize.current < TOTAL) setShowComplete(true);
    prevSize.current = owned.size;
  }, [owned.size]);

  const toggle = (s) => setOwned(prev => {
    const next = new Set(prev);
    next.has(s) ? next.delete(s) : next.add(s);
    return next;
  });

  const markTeam = (team, val) => setOwned(prev => {
    const next = new Set(prev);
    (STICKER_MAP[team] || []).forEach(s => val ? next.add(s) : next.delete(s));
    return next;
  });

  const toggleTeam = (code) => setOpenTeams(prev => {
    const next = new Set(prev);
    next.has(code) ? next.delete(code) : next.add(code);
    return next;
  });

  const missing = useMemo(() => ALL_STICKERS.filter(s => !owned.has(s)), [owned]);
  const pct = Math.round((owned.size / TOTAL) * 100);

  const visibleTeams = useMemo(() => {
    const q = search.trim().toUpperCase();
    return TEAM_ORDER.filter(code => {
      const stickers = STICKER_MAP[code] || [];
      if (!q) {
        if (filter === "owned") return stickers.some(s => owned.has(s));
        if (filter === "missing") return stickers.some(s => !owned.has(s));
        return true;
      }
      return stickers.some(s => {
        if (!s.includes(q) && !TEAM_NAMES[code]?.toUpperCase().includes(q)) return false;
        if (filter === "owned") return owned.has(s);
        if (filter === "missing") return !owned.has(s);
        return true;
      });
    });
  }, [filter, search, owned]);

  const getFilteredStickers = (code) => {
    const q = search.trim().toUpperCase();
    return (STICKER_MAP[code] || []).filter(s => {
      const matchQ = !q || s.includes(q) || TEAM_NAMES[code]?.toUpperCase().includes(q);
      if (!matchQ) return false;
      if (filter === "owned") return owned.has(s);
      if (filter === "missing") return !owned.has(s);
      return true;
    });
  };

  return (
    <div style={{minHeight:"100vh", background:"linear-gradient(160deg,#060612 0%,#0d1b2a 60%,#060612 100%)", fontFamily:"'Barlow Condensed',sans-serif", color:"#e8e0d0"}}>
      <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@300;400;600;700;900&family=Bebas+Neue&display=swap" rel="stylesheet" />

      {/* Grid bg */}
      <div style={{position:"fixed",inset:0,zIndex:0,backgroundImage:"linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px)",backgroundSize:"32px 32px",pointerEvents:"none"}} />

      <InstallBanner />

      {/* Completion overlay */}
      {showComplete && (
        <div onClick={() => setShowComplete(false)} style={{position:"fixed",inset:0,zIndex:999,background:"rgba(0,0,0,0.9)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:20,cursor:"pointer"}}>
          <div style={{fontSize:80, animation:"pulse 1s infinite"}}>🏆</div>
          <div style={{fontFamily:"'Bebas Neue'",fontSize:48,color:"#f5c518",letterSpacing:4,textAlign:"center",padding:"0 24px"}}>COLLECTION COMPLETE!</div>
          <div style={{color:"#888",fontSize:16}}>Tap to close</div>
          <style>{`@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}`}</style>
        </div>
      )}

      <div style={{position:"relative",zIndex:1,maxWidth:680,margin:"0 auto",padding:"0 12px 100px"}}>

        {/* Header */}
        <div style={{textAlign:"center",padding:"28px 0 20px"}}>
          <div style={{display:"inline-block",background:"linear-gradient(135deg,#c8a600,#f5c518,#c8a600)",borderRadius:3,padding:"3px 14px",marginBottom:10,fontFamily:"'Bebas Neue'",fontSize:11,letterSpacing:5,color:"#0a0a1a"}}>PANINI OFFICIAL</div>
          <h1 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(34px,9vw,64px)",margin:0,letterSpacing:3,background:"linear-gradient(180deg,#fff 0%,#c8a600 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",lineHeight:1}}>FIFA WORLD CUP 2026</h1>
          <div style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(14px,4vw,22px)",letterSpacing:7,color:"#555",marginTop:4}}>STICKER TRACKER</div>
        </div>

        {/* Progress */}
        <div style={{background:"rgba(255,255,255,0.04)",borderRadius:14,padding:"18px 20px",marginBottom:16,border:"1px solid rgba(255,255,255,0.07)"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:10}}>
            <div>
              <span style={{fontFamily:"'Bebas Neue'",fontSize:30,color:"#f5c518",letterSpacing:1}}>{owned.size}</span>
              <span style={{color:"#444",fontSize:20}}> / {TOTAL}</span>
            </div>
            <span style={{fontSize:13,color:"#555"}}>{missing.length} needed</span>
            <span style={{fontFamily:"'Bebas Neue'",fontSize:34,color:pct===100?"#4caf50":"#f5c518"}}>{pct}%</span>
          </div>
          <div style={{height:6,background:"rgba(255,255,255,0.07)",borderRadius:3,overflow:"hidden"}}>
            <div style={{height:"100%",borderRadius:3,width:`${pct}%`,background:"linear-gradient(90deg,#c8a600,#f5c518)",transition:"width 0.5s ease"}} />
          </div>
        </div>

        {/* Filters */}
        <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
          <input
            value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Search… e.g. ARG, BRA10"
            style={{flex:1,minWidth:140,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"9px 14px",color:"#e8e0d0",fontFamily:"'Barlow Condensed'",fontSize:15,outline:"none"}}
          />
          {["all","missing","owned"].map(f => (
            <button key={f} onClick={()=>setFilter(f)} style={{
              padding:"9px 16px",borderRadius:8,border:"none",cursor:"pointer",
              fontFamily:"'Bebas Neue'",fontSize:14,letterSpacing:2,
              background:filter===f?"#f5c518":"rgba(255,255,255,0.05)",
              color:filter===f?"#0a0a1a":"#666",transition:"all 0.2s",
            }}>
              {f==="all"?"ALL":f==="missing"?`NEED (${missing.length})`:`HAVE (${owned.size})`}
            </button>
          ))}
        </div>

        {/* Expand / Collapse all */}
        <div style={{display:"flex",gap:8,marginBottom:16}}>
          <button onClick={()=>setOpenTeams(new Set(TEAM_ORDER))} style={{fontSize:12,color:"#555",background:"transparent",border:"none",cursor:"pointer",fontFamily:"'Barlow Condensed'",letterSpacing:1}}>EXPAND ALL</button>
          <span style={{color:"#333"}}>·</span>
          <button onClick={()=>setOpenTeams(new Set())} style={{fontSize:12,color:"#555",background:"transparent",border:"none",cursor:"pointer",fontFamily:"'Barlow Condensed'",letterSpacing:1}}>COLLAPSE ALL</button>
        </div>

        {/* Team rows */}
        {visibleTeams.map(code => {
          const allStickers = STICKER_MAP[code] || [];
          const filtered = getFilteredStickers(code);
          const teamOwned = allStickers.filter(s=>owned.has(s)).length;
          const complete = teamOwned === allStickers.length;
          const isOpen = openTeams.has(code);

          return (
            <div key={code} style={{
              marginBottom:10,
              background:"rgba(255,255,255,0.025)",
              border:`1px solid ${complete?"rgba(245,197,24,0.25)":"rgba(255,255,255,0.06)"}`,
              borderRadius:12,overflow:"hidden",
              transition:"border-color 0.3s",
            }}>
              <div onClick={()=>toggleTeam(code)} style={{
                display:"flex",alignItems:"center",gap:10,padding:"11px 14px",cursor:"pointer",
                background:complete?"rgba(245,197,24,0.06)":"transparent",
              }}>
                <span style={{fontSize:20,flexShrink:0}}>{FLAGS[code]||"🏳️"}</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontFamily:"'Bebas Neue'",fontSize:16,letterSpacing:1.5,color:complete?"#f5c518":"#e8e0d0",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                    {TEAM_NAMES[code]||code} {complete&&"✓"}
                  </div>
                  <div style={{fontSize:11,color:"#555"}}>{teamOwned}/{allStickers.length}</div>
                </div>
                {/* Progress pip */}
                <div style={{width:60,height:3,background:"rgba(255,255,255,0.06)",borderRadius:2,overflow:"hidden",flexShrink:0}}>
                  <div style={{height:"100%",borderRadius:2,width:`${(teamOwned/allStickers.length)*100}%`,background:complete?"#4caf50":"#f5c518",transition:"width 0.3s"}} />
                </div>
                {/* Quick actions */}
                <button onClick={e=>{e.stopPropagation();markTeam(code,true);}} style={{background:"rgba(76,175,80,0.12)",border:"1px solid rgba(76,175,80,0.25)",borderRadius:5,padding:"3px 8px",cursor:"pointer",color:"#4caf50",fontFamily:"'Barlow Condensed'",fontSize:11,flexShrink:0}} title="Mark all owned">All</button>
                <button onClick={e=>{e.stopPropagation();markTeam(code,false);}} style={{background:"rgba(244,67,54,0.08)",border:"1px solid rgba(244,67,54,0.18)",borderRadius:5,padding:"3px 8px",cursor:"pointer",color:"#f44336",fontFamily:"'Barlow Condensed'",fontSize:11,flexShrink:0}} title="Clear all">✕</button>
                <span style={{color:"#444",fontSize:14,transition:"transform 0.25s",transform:isOpen?"rotate(180deg)":"rotate(0deg)",flexShrink:0}}>▾</span>
              </div>

              {isOpen && (
                <div style={{display:"flex",flexWrap:"wrap",gap:5,padding:"0 14px 14px"}}>
                  {filtered.map(s => {
                    const has = owned.has(s);
                    return (
                      <button key={s} onClick={()=>toggle(s)} style={{
                        padding:"5px 9px",borderRadius:5,cursor:"pointer",
                        border:has?"1.5px solid rgba(245,197,24,0.55)":"1.5px solid rgba(255,255,255,0.09)",
                        background:has?"rgba(245,197,24,0.12)":"rgba(255,255,255,0.02)",
                        color:has?"#f5c518":"#555",
                        fontFamily:"'Barlow Condensed'",fontSize:12,fontWeight:has?700:400,
                        transition:"all 0.12s",minWidth:46,textAlign:"center",letterSpacing:0.3,
                      }}>
                        {has?"✓ ":""}{s}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Missing list */}
        {filter!=="owned" && missing.length>0 && search==="" && (
          <div style={{marginTop:20,background:"rgba(244,67,54,0.04)",border:"1px solid rgba(244,67,54,0.18)",borderRadius:12,padding:"18px 20px"}}>
            <div style={{fontFamily:"'Bebas Neue'",fontSize:18,letterSpacing:3,color:"#f44336",marginBottom:10}}>
              📋 SHOPPING LIST — {missing.length} STICKERS
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
              {missing.map(s=>(
                <span key={s} onClick={()=>toggle(s)} style={{
                  background:"rgba(244,67,54,0.08)",border:"1px solid rgba(244,67,54,0.2)",
                  borderRadius:5,padding:"3px 8px",fontFamily:"'Barlow Condensed'",
                  fontSize:12,color:"#ef9a9a",cursor:"pointer",
                }}>{s}</span>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
