/* [pause] user 2026-10-23: "when I switch tab or minimise the browser the game should be paused, and when I come back it
   should resume". While the page is hidden: every timer the game set is frozen with the time it had left (the steps of a
   page, its waits, its 7s reminders, the clip watchdogs), every animation (CSS and WAAPI) is paused, the voice, the sound
   effects and the music pause and WebAudio is suspended. Back on the page all of it carries on from where it stopped -
   the voice-synced steps follow the clip's own time, so they stay in sync. (setInterval is left alone: the blinks and
   twinkles it drives already skip a hidden page.) */
const GamePause = (function(){
  const _st = window.setTimeout.bind(window), _ct = window.clearTimeout.bind(window);
  const T = new Map(); let seq = 1e7, paused = false, anims = [], media = [], ctxs = [];
  /* (round 36) who holds the pause: "tab" (the page hidden) and / or "dev" (the dev menu's pause button, DevPause below) - the game
     carries on only when neither does, so coming back to the tab never undoes a dev pause */
  const why = new Set();
  const arm = (id, t)=>{ t.at = performance.now(); t.real = _st(()=>{ T.delete(id); t.fn(...t.args); }, t.ms); };
  window.setTimeout = function(fn, ms, ...args){
    if(typeof fn !== "function") return _st(fn, ms);
    const id = ++seq, t = { fn, args, ms: Math.max(0, +ms || 0), at: 0, real: 0 };
    T.set(id, t); if(!paused) arm(id, t); return id; };
  window.clearTimeout = function(id){ const t = T.get(id); if(t){ _ct(t.real); T.delete(id); } else _ct(id); };
  function pause(by){
    why.add(by || "tab"); if(paused) return; paused = true; const now = performance.now();
    T.forEach(t =>{ _ct(t.real); t.ms = Math.max(0, t.ms - (now - t.at)); });
    try{ anims = document.getAnimations().filter(a => a.playState === "running"); anims.forEach(a => a.pause()); }catch(e){ anims = []; }
    media = [...document.querySelectorAll("audio, video")].concat(typeof voEl !== "undefined" ? [voEl] : [],
              typeof _sfxPool !== "undefined" ? _sfxPool : [], (typeof BGM !== "undefined" && BGM.el) ? [BGM.el] : []);
    media = [...new Set(media)].filter(m => m && !m.paused && !m.ended); media.forEach(m =>{ try{ m.pause(); }catch(e){} });
    ctxs = [typeof _juiceAC !== "undefined" ? _juiceAC : null, typeof _actx !== "undefined" ? _actx : null].filter(c => c && c.state === "running");
    ctxs.forEach(c =>{ try{ c.suspend(); }catch(e){} });
  }
  function resume(by){
    why.delete(by || "tab"); if(!paused || why.size) return; paused = false;
    ctxs.forEach(c =>{ try{ c.resume(); }catch(e){} }); ctxs = [];
    media.forEach(m =>{ try{ m.play().catch(()=>{}); }catch(e){} }); media = [];
    anims.forEach(a =>{ try{ if(a.playState === "paused") a.play(); }catch(e){} }); anims = [];
    T.forEach((t, id)=> arm(id, t));
  }
  document.addEventListener("visibilitychange", ()=>{ if(document.hidden) pause(); else resume(); });
  return { pause, resume, get paused(){ return paused; } };
})();
/* [dev pause] user 2026-12-23: "add a pause and resume button in the dev menu". Dev menu only (?dev=1 / ?nav=1) - without it this
   is null and nothing here runs, so a child never gets it. The button (buildDevNav) holds the whole game where it is: GamePause
   above (timers with the time they had left, CSS / WAAPI animations, the voice, the sounds, the music, WebAudio), plus what a
   hidden page stops by itself but a visible one does not:
   - animation-frame callbacks are held, and handed back on resume;
   - interval ticks (blinks, twinkles, clanks) are skipped;
   - the clock (performance.now, Date.now, the frame time) stops, so a frame-driven move or the idle reminder's count carries on
     from where it was instead of jumping by the paused time;
   - GSAP's timeline is paused (it keeps its own frame loop);
   - a clip asked to start waits for resume; CSS animations that start meanwhile wait (html.dev-paused, style.css);
   - taps, drags and keys on the game are ignored (the dev menu still works).
   Resume: everything carries on from where it stopped. A slide change from the dev menu resumes first. */
const DevPause = (function(){
  const q = new URLSearchParams(location.search); if(!(q.has("dev") || q.has("nav"))) return null;
  let held = false, t0p = 0, t0d = 0, off = 0, gs = false;
  const pn = performance.now.bind(performance), dn = Date.now;
  performance.now = ()=> (held ? t0p : pn()) - off;
  Date.now = ()=> Math.round((held ? t0d : dn()) - off);
  const _raf = window.requestAnimationFrame.bind(window), _caf = window.cancelAnimationFrame.bind(window);
  const R = new Map(); let rseq = 1e8;
  const armR = (id, r)=>{ r.real = _raf(ts =>{ if(held){ r.real = 0; return; } R.delete(id); r.cb(ts - off); }); };
  window.requestAnimationFrame = function(cb){ const id = ++rseq, r = { cb, real: 0 }; R.set(id, r); if(!held) armR(id, r); return id; };
  window.cancelAnimationFrame = function(id){ const r = R.get(id); if(r){ if(r.real) _caf(r.real); R.delete(id); } else _caf(id); };
  const _si = window.setInterval.bind(window);
  window.setInterval = function(fn, ms, ...args){ if(typeof fn !== "function") return _si(fn, ms); return _si(()=>{ if(!held) fn(...args); }, ms); };
  const _play = HTMLMediaElement.prototype.play, waiting = [];
  HTMLMediaElement.prototype.play = function(){ if(!held) return _play.apply(this, arguments);
    const m = this; return new Promise((ok, no)=> waiting.push(()=>{ try{ _play.call(m).then(ok, no); }catch(e){ no(e); } })); };
  const nav = e =>{ const n = document.getElementById("devNav"); return !!(n && e.target && e.target.nodeType === 1 && n.contains(e.target)); };
  ["pointerdown", "pointerup", "pointermove", "mousedown", "mouseup", "mousemove", "click", "dblclick", "contextmenu",
   "touchstart", "touchmove", "touchend", "keydown", "keyup", "keypress"].forEach(t => window.addEventListener(t, e =>{
    if(!held || nav(e)) return; e.stopImmediatePropagation(); if(e.cancelable && !/^key/.test(t)) e.preventDefault(); }, { capture: true, passive: false }));
  function hold(on){
    on = !!on; if(on === held) return held;
    if(on){ t0p = pn(); t0d = dn(); held = true; document.documentElement.classList.add("dev-paused"); GamePause.pause("dev");
      try{ gs = !!(window.gsap && !gsap.globalTimeline.paused()); if(gs) gsap.globalTimeline.pause(); }catch(e){ gs = false; } }
    else { off += pn() - t0p; held = false; document.documentElement.classList.remove("dev-paused"); GamePause.resume("dev");
      try{ if(gs) gsap.globalTimeline.resume(); }catch(e){} gs = false;
      waiting.splice(0).forEach(f => f());
      R.forEach((r, id)=>{ if(!r.real) armR(id, r); }); }
    return held; }
  return { hold, get held(){ return held; } };
})();
const CARD = JSON.parse(document.getElementById('cardData').textContent);
  const AUDIO_EXT = (CARD.assets && CARD.assets.audio_ext) || "ogg";  // Ogg/Opus (every lesson's audio since 2026-10-06; Chrome/Edge/Firefox, Safari 18.4+)
  const IMG_EXT   = (CARD.assets && CARD.assets.img_ext)   || "webp"; // WebP (all still art; Chrome/Edge/Firefox/Safari 14+) — twin of AUDIO_EXT (fixes A3)
  const ENGINE_VERSION = "2026.07.16i-r4-unified";  // ENGINE STAMP — the receipt (verify_bundle.py) asserts a built game carries THIS exact string; a stale/divergent engine → hard FAIL, so the wrong engine can never silently ship. BUMP IN LOCKSTEP with engine_guard.py + swiftpal_build.py + unified_build.py + verify_bundle.py on EVERY engine change (r2: drag/pattern feedback standard + PHASE_TRANSITION; r3c: off-white toybox bg, dual-coded counting options numeral+hand, full-body landing mascot, true-corner square/rect; r3d: Swiftie mouth-stops-when-silent (still frame), Arabic display numerals 1/2/3, landing shows full 1..n hand row, volume-chip aligned in header pill); r4: additive number-sequence path modules MEET_SEQUENCE + SEQUENCE_COMPLETE + SEQUENCE_NEXT (MTKGA01_L02_S04 "completes a number sequence within 20") — purely additive, existing lessons untouched. r4-landing (16c): landing recomposed to match reference — small corner mascot (230px, was 300), content re-centered (dropped padding-left:300 right-shift hack), VO chip moved from top-right to the mascot's shoulder (left:150/bottom:34, 58px). CSS-only; supersedes the 16b right-shift overlap fix.; 16d: TRUNK MERGE — unified the two diverged engine lines at base 12d: the 15e mechanics trunk (CONSERVE_COUNT + COUNT_ACTION + COUNT_DRAG_MATCH + ORDER_BY_WEIGHT + PICK_SET_BY_NUMBER, per_row/dense count-set grouping, bigNumCell numeral-only test options, title_first landing order) + the 16c r4 design trunk (boot loader, peek phase-transition, concept-strip landing, DS header, flat CTAs, sunburst/star-burst celebration, recomposed corner-mascot landing). Nothing dropped from either line. 16e: landing count-hero hand sizing FIXED — the .sg-hero sizing selectors never matched (template uses .sg-art); hands rendered natural-size, overflowing the card (title pushed outside the box, numeral-1 hidden behind the mascot — user-visible on MTKGA01_L02_S01). Retargeted to .sg-art .sg-hand/.sg-hand-cell/.sg-hand-num (112px; image-hero landings untouched). CSS-only. 16f: INTRO strip fit-or-wrap — old sizing assumed 1220px + a -100px breakout and punched wide strips (10 numerals, 7+ letters) through the tut-frame borders; now sized to the frame (960) and wrapping into two balanced rows below the 110px touch floor. Fixes MTKGA01_L02_S01 s00 (user-caught live) AND the HIKGH04_P2 letter-row daylight item.
  try { window.SWIFTPAL_ENGINE = ENGINE_VERSION; } catch(e){}
const $ = id => document.getElementById(id);

/* ---------- 1. SCALE THE 1333x750 STAGE - ON EVERY SCREEN ----------
   [responsive] (review 2026-10-01: "make my game all screen responsive"). The lesson is ONE fixed 1333x750 stage,
   scaled as a whole to the largest size the screen holds (contain-fit) and never re-laid-out: in a measuring game
   the sizes ARE the content (each object is exactly n blocks long), so nothing may reflow on a phone. Every other
   shape of screen is handled AROUND the stage:
   - viewport-fit=cover (index.html): the page fills the whole screen, notch and home bar included, and the STAGE is
     fitted inside the safe area (env(safe-area-inset-*)) - no button ever sits under a notch or the home bar.
   - the bands a stage leaves (above and below it on a 4:3 iPad, beside it on a 20:9 phone) show the slide's OWN
     backdrop, mirrored at the stage's edge (bleed below): the room, the yard, the fridge door simply carry on.
   - a phone or tablet held upright: a "turn it" card over the lesson (html.ask-rotate); a voice line that was
     speaking waits for the turn back, then goes on.
   - a phone/tablet BROWSER goes full screen on the play tap, and stays landscape where it can (Android).
   Pointer maths everywhere reads --scale at the moment it runs, so drags stay exact at every size. */
const Screen = (function(){
  const root = document.documentElement;
  let probe = null, asking = false, heldVO = false, bleedQueued = false;
  function safe(){
    if(!probe){ probe = document.createElement("div"); probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
        "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
      (document.body || root).appendChild(probe); }
    const cs = getComputedStyle(probe);
    return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  }
  function touch(){ try{ return matchMedia("(pointer: coarse)").matches; }catch(e){ return false; } }
  function fit(){
    const vw = (window.visualViewport ? window.visualViewport.width  : root.clientWidth)  || window.innerWidth;
    const vh = (window.visualViewport ? window.visualViewport.height : root.clientHeight) || window.innerHeight;
    const sa = safe(), aw = Math.max(1, vw - sa.l - sa.r), ah = Math.max(1, vh - sa.t - sa.b);
    // contain-fit, scaling UP to fill the screen (no 1x cap, no margin) so a 16:9 viewport is covered edge-to-edge
    const s = Math.min(aw / 1333, ah / 750);
    root.style.setProperty("--scale", s);
    root.style.setProperty("--safe-dx", (sa.l - sa.r) / 2 + "px");   // centred in the safe area, not the whole screen
    root.style.setProperty("--safe-dy", (sa.t - sa.b) / 2 + "px");
    root.classList.toggle("bands-x", vw - 1333 * s > 1);              // (QA hooks: which bands the bleed fills)
    root.classList.toggle("bands-y", vh - 750 * s > 1);
    rotate(touch() && vh > vw * 1.1);
  }
  function rotate(on){
    if(on === asking) return;
    asking = on; root.classList.toggle("ask-rotate", on);
    try{                                                              // (voEl: the one VO element, below - not there yet on the first fit)
      if(on && !voEl.paused && !voEl.ended){ voEl.pause(); heldVO = true; }
      else if(!on && heldVO){ heldVO = false; voEl.play().catch(()=>{}); }
    }catch(e){}
  }
  /* full screen, landscape-locked where the browser can (Android Chrome). Called from a tap (the Play button).
     (MT03A01_L02_S07 round 37, point 14: "when we click on play button the entire file should play in full screen mode") on a desktop
     browser too - was phones / tablets only. Never inside an embedding page, or in a host app's WebView - those run the screen
     themselves */
  function fullscreen(){
    try{
      const bridge = window.SwiftPAL && window.SwiftPAL._platform;
      if(window.self !== window.top || (bridge && bridge !== "web") || /; wv\)/.test(navigator.userAgent)) return;
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if(!req || document.fullscreenElement || document.webkitFullscreenElement) return;
      const lock = ()=>{ if(!touch()) return; try{ screen.orientation.lock("landscape").catch(()=>{}); }catch(e){} };
      const p = req.call(root, { navigationUI: "hide" });
      if(p && p.then) p.then(lock, ()=>{}); else lock();
    }catch(e){}
  }
  /* the bands: 8 mirrored copies of the stage's own backdrop around it (index.html #stageBleed), kept in step with every
     change of it - a slide's data-bg and --horizon, the tutorial's white, the landing's and the end's transparency.
     While a hint card dims the stage, they dim with it (.dim). */
  function bleed(){
    bleedQueued = false;
    const st = document.getElementById("stage"), b = document.getElementById("stageBleed");
    if(!st || !b) return;
    /* (review 2026-10-07 "fix these line cuts": at a fractional --scale the stage's background COLOUR was painted to its
       very edge but its picture stopped short of the last device column, so the colour - the floor's, under every room
       picture - showed as a 1px line down the stage's right side. The colour now lies on an underlay 1px inside the
       stage (.stage-wrap.bg-under::before, --stage-bg) and the stage's own is transparent: the edge column is picture
       + band only. The wrap is not observed, so toggling its class to read the slide's colour starts no loop.) */
    const wrap = st.parentElement; wrap.classList.remove("bg-under");
    const cs = getComputedStyle(st), factory = st.dataset.bg === "factory";
    /* The table veil temporarily hides the stage's wall to prevent an edge seam.
       Mirror the factory's actual wall, never that temporary transparent state. */
    const color = factory ? "rgb(248, 208, 143)" : cs.backgroundColor;
    const image = factory ? 'url("assets/game/bg_front.webp")' : cs.backgroundImage;
    const css = "background-color:" + color + ";background-image:" + image + ";background-size:" + cs.backgroundSize +
                ";background-position:" + cs.backgroundPosition + ";background-repeat:" + cs.backgroundRepeat;
    wrap.style.setProperty("--stage-bg", color); wrap.classList.add("bg-under");
    if(b._css === css) return;
    b._css = css; b.dataset.bg = st.dataset.bg || "";
    for(const i of b.children) i.style.cssText = css;
  }
  function queueBleed(){ if(!bleedQueued){ bleedQueued = true; requestAnimationFrame(bleed); } }
  /* Mirror the background-only camera frame, without copying the table or UI.
     At rest, matching CSS layers keep the outside panels in the same view. */
  function camera(t, frame){
    const st=$("stage"), b=$("stageBleed"); if(!st||!b)return;
    const on=t!=null; b.classList.toggle("camera-bleed",on);b.classList.toggle("camera-frame",on&&!!frame);st.classList.toggle("camera-bg-active",on);
    st.classList.toggle("camera-bg-top",on&&t>=1);
    if(!on)return;
    for(const panel of b.children)if(!panel.querySelector(".camera-garden-front")){
      for(const name of ["front","top"]){const layer=document.createElement("span");layer.className="camera-garden-"+name;panel.appendChild(layer);}
    }
    const values={"front-y":-470*t,"front-h":750+110*t,"top-x":-32*(1-t),"top-y":-90*(1-t),"top-w":1333+64*(1-t),"top-h":750+140*(1-t)};
    for(const [key,value] of Object.entries(values))root.style.setProperty("--camera-"+key,value+"px");
    root.style.setProperty("--camera-blend",Math.max(0,Math.min(1,(t-.08)/.78)));
    if(frame){
      const wide=root.classList.contains("bands-x"),tall=root.classList.contains("bands-y");
      for(const panel of b.children){
        const corner=/b-(tl|tr|bl|br)/.test(panel.className);
        const visible=corner?wide&&tall:(panel.classList.contains("b-l")||panel.classList.contains("b-r"))?wide:tall;
        if(!visible)continue;
        let copy=panel.querySelector(".camera-garden-frame");
        if(!copy){copy=document.createElement("canvas");copy.className="camera-garden-frame";copy.width=frame.width;copy.height=frame.height;panel.appendChild(copy);}
        const ctx=copy.getContext("2d");ctx.clearRect(0,0,copy.width,copy.height);ctx.drawImage(frame,0,0);
      }
    }
  }
  function watch(){
    const st = document.getElementById("stage");
    if(!st || !window.MutationObserver) return;
    const mo = new MutationObserver(queueBleed);
    mo.observe(st, { attributes: true, attributeFilter: ["class", "style", "data-bg"] });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    const ra = document.getElementById("rotateAsk"); if(ra) ra.addEventListener("click", fullscreen);   // Android: the tap itself turns the screen
    queueBleed();
  }
  window.addEventListener("resize", fit);
  window.addEventListener("load", fit);
  if(window.visualViewport) window.visualViewport.addEventListener("resize", fit);
  fit(); watch();
  return { fit: fit, fullscreen: fullscreen, bleed: queueBleed, camera };
})();

/* ---------- 2. SIGNAL BUS + OFFLINE TELEMETRY ---------- */
/* TELEMETRY: offline self-capture. Every signal is buffered to localStorage so
   the run survives a reload / works with NO host app. A full results record can
   be pulled via GameBus.downloadResults() (or the ?dev=1 button on the end
   screen). If `endpoint` is set AND the device is online, the final record is
   also POSTed — left null so the lesson is fully offline by default. */
const TELEMETRY = {
  endpoint: null,   // e.g. "https://lrs.example.com/swiftpal" — null = offline only
  storageKey: "swiftpal:run:" + CARD.skill_code + "_" + (CARD.part_label || "P1")
};
/* ===== QA CHECKLIST [14]: xAPI VERB LAYER =================================
   The engine emits 36 GameBus signals but none of the seven required xAPI
   verbs. This layer maps the ones that already have a signal and fires the
   rest explicitly. context echoes context_id / journey_id / medium straight
   off the launch URL and always carries skill_code. */
const XAPI = window.XAPI = (function(){
  var q; try{ q = new URLSearchParams(location.search); }catch(e){ q = { get:function(){ return null; } }; }
  var startedAt = Date.now();
  var ctx = { skill_code: CARD.skill_code, lo_code: CARD.lo_code,
              context_id: q.get("context_id"), journey_id: q.get("journey_id"),
              medium: q.get("medium") || CARD.medium || "hi" };
  /* [QA 14] question_format per answerable slide type (HI01's enum). */
  var QUESTION_FORMAT = { PV_SUB:"mcq", MENTAL_SUB:"mcq" };
  var log = [], fired = {};
  /* send(verb, object, result): builds the standard { verb, object, result, context } statement
     (HI01 shape) and hands it to the platform bridge - SwiftPAL.sendEvent -> Android / iOS / web.
     Falls back to a direct postMessage only if the bridge is absent (standalone dev).
     context echoes context_id / journey_id / medium off the launch URL, always carries skill_code,
     and on a slide-level verb adds question_id / question_index / template / question_format / phase. */
  function send(verb, object, result){
    var o = object || {}, sl = null;
    try{ if(o.slide_id) sl = CARD.slides.find(function(x){ return x.id === o.slide_id; }) || null; }catch(e){}
    var c = Object.assign({}, ctx, { session_ms: Date.now() - startedAt });
    if(sl){ Object.assign(c, { question_id: sl.id, question_index: CARD.slides.indexOf(sl), template: sl.type,
                               question_format: (sl.data && sl.data.answer === "numpad") ? "numeric_input" : (QUESTION_FORMAT[sl.type] || null), phase: sl.phase }); }
    var statement = { verb: verb, object: o, result: result || {}, context: c };
    log.push(Object.assign({ ts: Date.now() }, statement));
    try{
      if(window.SwiftPAL && typeof window.SwiftPAL.sendEvent === "function") window.SwiftPAL.sendEvent(statement);
      else window.parent && window.parent.postMessage({ type:"swiftpal:xapi", statement: statement }, "*");
    }catch(e){}
    try{ console.log("[xapi]", verb, statement); }catch(e){}
    return statement;
  }
  return { ctx:ctx, log:log, send:send,
           once:function(v,o,r){ if(fired[v]) return null; fired[v]=1; return send(v,o,r); },
           hasFired:function(v){ return !!fired[v]; } };
})();
/* signal -> verb, for the three that already have a 1:1 signal */
const XAPI_MAP = { slide_entered:"screen_viewed", hint_shown:"hint_used", audio_replay:"audio_replayed" };
const XAPI_ANSWERABLE = ["PV_SUB","MENTAL_SUB","PV_ADD","MENTAL_ADD","ADD_GAME","HTO_MAT","HTO_PICK","HTO_ORDERS","HTO_SWEETS","HTO_VSUB","HTO_VMENTAL","HTO_VFIX","HTO_ROCKET"];   /* slide types that send question_started */

/* [QA 01] The game's internal bus is GameBus (window.GameBus). The global SwiftPAL name belongs to
   the platform bridge (swiftpal-bridge.js, loaded first), which XAPI.send() hands each statement to.
   This bus used to be called SwiftPAL itself, which took the name the host bridge needs. */
const GameBus = window.GameBus = {
  signals: [],
  validatorReport: { missing_signals: [], errors: [], passed: false },
  firedSet: new Set(),
  startedAt: Date.now(),
  emit(name, payload){
    const evt = Object.assign({
      ts: Date.now(),
      skill_code: CARD.skill_code,
      lo_code: CARD.lo_code,
      signal: name
    }, payload || {});
    this.signals.push(evt);
    this.firedSet.add(name);
    /* [14] fan the mapped signals out as xAPI verbs */
    /* a MANUAL hint_shown is a bulb tap, whose hint_used the capture listener on #hintBtn already
       sent - mapping it too would log the verb twice ([QA 14] no duplicated verbs). */
    /* [QA 14] one verb per screen, as HI01 does: an answerable slide sends question_started
       (mountSlide), everything else screen_viewed - never both for the same slide. */
    try{ if(XAPI_MAP[name] && !(name === "hint_shown" && payload && payload.manual)
            && !(name === "slide_entered" && payload && XAPI_ANSWERABLE.indexOf(payload.type) >= 0))
           XAPI.send(XAPI_MAP[name], { slide_id: payload && payload.slide_id }, payload || {}); }catch(e){}
    try{ console.log("[signal]", name, evt); }catch(e){}
    /* [QA 14] NOISE CONTROL (as HI01): the raw signal firehose is DEV-ONLY. Production hosts receive
       only the 7 xAPI verbs through the bridge. */
    if(new URLSearchParams(location.search).has("dev")){
      try{ window.parent?.postMessage({type:"swiftpal:signal", payload: evt}, "*"); }catch(e){}
    }
    this.persist();
  },
  /* full results record (used for download / POST / end-of-lesson dump) */
  exportResults(){
    const ms = (typeof state!=="undefined") ? state.masteryAttempts : 0;
    const mh = (typeof state!=="undefined") ? state.masteryHits : 0;
    return {
      skill_code: CARD.skill_code, lo_code: CARD.lo_code, part: CARD.part_label || null,
      started_at: this.startedAt, exported_at: Date.now(),
      mastery: { hits: mh, attempts: ms, score: ms ? mh/ms : 0 },
      validatorReport: this.validatorReport,
      signals: this.signals
    };
  },
  /* silent: flush the running buffer to localStorage (survives reload / offline) */
  persist(){
    try{ localStorage.setItem(TELEMETRY.storageKey, JSON.stringify(this.exportResults())); }
    catch(e){ /* private mode / quota — non-fatal, postMessage + memory still work */ }
  },
  /* pull the run as a JSON file (teacher/dev; not in the child's flow) */
  downloadResults(){
    try{
      const blob = new Blob([JSON.stringify(this.exportResults(), null, 2)], {type:"application/json"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = CARD.skill_code + "_" + (CARD.part_label||"P1") + "_results.json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=> URL.revokeObjectURL(url), 1000);
    }catch(e){ console.error("[telemetry] download failed", e); }
  }
};

/* ---------- 3. AUDIO ---------- */
let isPlaying=false, currentAudio=null;
function setPlaying(on){
  if(isPlaying && !on) _voEndAt = performance.now();   // (the idle timers count from here - pvIdleT)
  // the dynamic Swiftie sits header-left; the audio chips pulse to signal playback. r4/F1: share the
  // .playing toggle across the header chip AND the tut-card replay chip (the header is hidden in the
  // tut frame, so the in-card .tut-audio is the only visible affordance and must react to VO too).
  isPlaying=on;
  document.body.classList.toggle("vo-busy", !!on);   // user 2026-10-26: while a voice line plays nothing on the page takes a tap (style.css)
  /* user 2026-11-20 (as File6, File4's logic): every speaker - the cover's, the header chip, the teaching card's - is greyed and takes
     no tap while a voice plays (body.spk-busy), and stays so 0.7s after it stops, so it never flashes blue between two lines */
  clearTimeout(setPlaying._spkT);
  if(on){ document.body.classList.add("spk-busy"); navHold(true); }
  else { const back = ()=>{ if(!isPlaying){ document.body.classList.remove("spk-busy"); navHold(false); } };
    setPlaying._spkT = setTimeout(back, 700);
    /* (round 30 - File1's QA 2026-12-17: "after wrong attempt swifty get sad … speaker button get disabled which is correct but
       there is slight delay in enabling speaker button") the line over and the page WAITING FOR THE CHILD (its build / cards /
       keypad step live and not busy - pvReplay's waits, read once the line's end work has run): the speaker is back at once,
       with Swiftie - not 0.7s after. Between two lines of a page (its step busy) the 0.7s hold as before, so it never flashes
       blue between them */
    setTimeout(()=>{ if(!isPlaying && state.pvWaiting && state.pvWaiting()){ clearTimeout(setPlaying._spkT); back(); if(state.pvSync) state.pvSync(); } }, 0); }
  bgmDuck();
  /* [QA 05] only the chip the audio is actually coming FROM animates, and only one at a time.
     It used to pulse every chip for every sound - option words, feedback, the count-aloud. */
  const src = on && currentAudio ? srcOf(currentAudio) : null;
  const from = on ? chipFor(src) : null;
  document.querySelectorAll(".audio-chip, .tut-audio, .sg-vo").forEach(c => c.classList.toggle("playing", c === from));
  const sgv = document.getElementById("sgVo"); if(sgv) sgv.setAttribute("aria-disabled", String(sgv === from));   // (QA checklist: disabled while the greeting speaks - .sg-vo.playing)
  if(typeof pvChipPaint === "function" && state && state.seqTalk) pvChipPaint();   // (the page still talking: the chip's pulse stays on)
  swApplyPose();   // freeze/unfreeze Swiftie's mouth: animate only while a clip is sounding
}
/* [QA 15] ONE reusable VO element, not a new Audio() per clip. Every clip used to get its own
   element and none was ever released: ~150 live media players by the last question, and the
   renderer crashed there on every full playthrough (Android WebViews cap players far lower).
   _playTok retires a superseded clip's callbacks, so a stopped clip can never fire onEnd late. */
const voEl = new Audio(); voEl.preload = "auto";
let _playTok = 0;
/* chipFor(src): the ONE chip a clip belongs to, or null. The landing greeting belongs to the
   landing chip; a slide's own lines (prompt / ask / conclude ...) to that slide's chip - the in-card
   tutorial chip when the tutorial frame is up, else the header chip. Feedback, option words and
   the count-aloud belong to no chip, so no chip moves for them. */
const _FEEDBACK_KEYS = { correct:1, try_again:1, hint:1, hint1:1, reveal:1, sfx:1 };
function chipFor(src){
  if(!src || typeof CARD === "undefined") return null;
  const gate = document.getElementById("startGate");
  if(gate && !gate.classList.contains("hidden")){
    const land = (CARD.assets && CARD.assets.audio && CARD.assets.audio.vo_landing) || "";
    return land && src.indexOf(land) >= 0 ? document.getElementById("sgVo") : null;
  }
  const sl = CARD.slides[state.idx];
  if(!sl || !sl.audio) return null;
  const own = Object.keys(sl.audio).some(k => !_FEEDBACK_KEYS[k] && src === audioFor(sl, k));
  if(!own) return null;
  return document.querySelector("#slideHost .tut-audio") || document.getElementById("audioChip");
}
/* [QA 11] replay-chip guard (HI01 [24a N8]): a replay tap while a clip is sounding is ignored.
   play() stops the current clip, and a paused clip never fires its end callback - so a replay
   mid-count froze DEMO_COUNT (आगे never unlocked) and mid-answer-word lost the auto-advance.
   The tap still reports audio_replayed (flagged ignored), so every tap is logged. */
function replayTap(slide, src){
  state.audioReplays++;
  const busy = isPlaying || state.speakerLive === false;
  GameBus.emit("audio_replay", { slide_id: slide ? slide.id : "landing", phase: slide ? slide.phase : "landing",
    count: state.audioReplays, src: src, ignored_while_playing: busy });
  return !busy;
}
function stopAudio(){
  _playTok++;
  voEl.onended = voEl.onerror = null;
  try{ voEl.pause(); }catch(e){}
  currentAudio=null;
  setPlaying(false);
}
/* play(src, onEnd): real clip if the path exists; silent beat if missing/blocked. */
function play(src, onEnd, owner, from){
  if(owner !== undefined && owner !== _mountTok) return;
  stopAudio(); setPlaying(true);
  const tok = _playTok, mount = _mountTok;
  let done=false; const fire=()=>{ if(done || tok !== _playTok || mount !== _mountTok) return; done=true; currentAudio=null; setPlaying(false); if(onEnd) onEnd(); };
  if(src){
    const a = voEl; currentAudio = a;
    let retried = false;
    a.onended = ()=>{ if(a.ended) fire(); };
    /* the clip's blob: copy failed (Assets): the file's own URL, once; anything else - a silent beat, then on */
    a.onerror = ()=>{ if(tok !== _playTok) return;
      if(!retried && /^blob:/.test(a.src)){ retried = true; a.src = src; a.play().catch(()=>{ if(tok === _playTok) setTimeout(fire, 1200); }); return; }
      setTimeout(fire, 1200); };
    a.setAttribute("data-asset", src);
    a.src = Assets.url(src); setPlaying(true);   // re-apply now the src is known, so the right chip lights
    /* the browser refuses sound before the first tap (its autoplay policy - the live site, not the app): "vo-blocked",
       and the clip is over at once, so that first tap can start it again (live version: the cover's greeting never played) */
    const start = ()=> a.play().catch(e =>{ if(tok !== _playTok) return;
      if(e && e.name === "NotAllowedError"){ document.dispatchEvent(new Event("vo-blocked")); fire(); return; }
      setTimeout(fire, 1200); });
    /* (round 21) from: the clip starts that many seconds in (an idle reminder's last sentence) - it is sought first, then played */
    if(from > 0){ const seek = ()=>{ if(tok !== _playTok) return; try{ a.currentTime = from; }catch(e){} start(); };
      if(a.readyState >= 1) seek(); else a.addEventListener("loadedmetadata", seek, { once: true }); }
    else start();
    /* WATCHDOG: whatever waits on this clip's end (आगे, the next line, the play button) can never be stranded by a clip
       that stalls mid-way or never reports `ended`: the clip's remaining length + 3s grace, re-armed while it is still
       really moving on. No length yet (metadata stuck): 15s. */
    let lastT = -1;
    const watch = ()=>{ if(done || tok !== _playTok) return;
      const left = isFinite(a.duration) && a.duration > 0 ? (a.duration - a.currentTime) / (a.playbackRate || 1) : 12;
      setTimeout(()=>{ if(done || tok !== _playTok) return;
        if(!a.paused && !a.ended && a.currentTime > lastT + 0.05){ lastT = a.currentTime; watch(); } else fire(); }, Math.max(0, left) * 1000 + 3000);
    };
    watch();
  } else { setTimeout(fire, 800); }
}
/* playSfx(id): fire-and-forget sound effect that can overlap the spoken VO (does NOT touch
   currentAudio / the play() chain). Two pooled elements, reused - never one per call.
   Silently no-ops if the file is missing or playback is blocked. */
const _sfxPool = [new Audio(), new Audio(), new Audio(), new Audio(), new Audio(), new Audio()]; let _sfxNext = 0;
const _swiftyLaughSfx = new Audio(); _swiftyLaughSfx.preload = "auto";
/* (user 2026-11-30: "many sfx is not playing") a player that is not sounding first - a new sound never cuts one that is */
const _sfxFree = ()=>{ for(let k = 0; k < _sfxPool.length; k++){ const a = _sfxPool[(_sfxNext + k) % _sfxPool.length];
    if(a.paused || a.ended){ _sfxNext += k + 1; return a; } }
  return _sfxPool[_sfxNext++ % _sfxPool.length]; };
function playSfx(id, onEnd){
  if(!id) return;
  try{
    const a = _sfxFree();
    a.pause(); a.volume = 0.7; a.onended = onEnd ? ()=>{ a.onended = null; onEnd(); } : null;
    const f = "assets/voiceover/" + id + "." + AUDIO_EXT;
    a.onerror = ()=>{ a.onerror = null; if(/^blob:/.test(a.src)){ a.src = f; a.play().catch(()=>{}); } };   // blob: copy failed - the file, once
    a.setAttribute("data-asset", f); a.src = Assets.url(f);
    a.play().catch(()=>{});
  }catch(e){}
}
/* ---------- game-feel: procedural SFX (no audio files) + success particle burst ----------
   WebAudio resumes on the first user tap (autoplay policy), so taps/answers always sound. */
let _juiceAC = null;
function _ac(){ if(window.__devMute) return null; if(!_juiceAC){ try{ _juiceAC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} }
  if(_juiceAC && _juiceAC.state === "suspended"){ try{ _juiceAC.resume(); }catch(e){} } return _juiceAC; }
function _tone(freqs, type, dur, vol){ const c = _ac(); if(!c) return; const t0 = c.currentTime;
  freqs.forEach((f, i)=>{ const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    const t = t0 + i*(dur/freqs.length); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur/freqs.length); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur/freqs.length); }); }
const sfxTap       = ()=> _tone([520], "sine", 0.09, 0.09);
/* ===== QA checklist 2026-10-05: the STANDARD SFX + background music, as files in assets/sfx/ =====
   sfx_correct / sfx_wrong (correct + incorrect feedback), sfx_confetti (with every confetti burst), sfx_play (the play
   button), sfx_nudge (a soft, encouraging chime with each nudge hand), bgm (the lesson's background track, from the play
   tap on) and bgm_game (the practice game's track - the lesson track carries on if it is not shipped). A file that
   is missing or blocked is silent; correct / wrong fall back to the old procedural tones so feedback is never mute. */
const SFX_DIR = "assets/sfx/";
function playSfxFile(name, vol, fallback){
  try{
    const a = _sfxFree();
    a.pause(); a.volume = vol == null ? 0.8 : vol;
    const f = SFX_DIR + name + "." + AUDIO_EXT;
    /* its blob: copy failed (Assets): the file's own URL, once; the file itself failed: the procedural fallback */
    a.onerror = ()=>{ if(/^blob:/.test(a.src)){ a.src = f; a.play().catch(()=>{}); return; } a.onerror = null; if(fallback) fallback(); };
    a.setAttribute("data-asset", f); a.src = Assets.url(f);
    a.play().catch(()=>{});
  }catch(e){ if(fallback) fallback(); }
}
const sfxCorrect   = ()=> playSfxFile("sfx_correct", 0.8, ()=> _tone([660, 880, 1180], "sine", 0.42, 0.13));
const sfxWrongSoft = ()=> playSfxFile("sfx_wrong", 0.6, ()=> _tone([300, 235], "triangle", 0.20, 0.08));   // gentle, never harsh
/* 2026-10-07: the team's Standard SFX pack (correct / incorrect / confetti / play / next). Its confetti is mastered
   ~8dB hotter than the kit's and lands on top of sfx_correct + the VO, so it plays lower to sit under them. */
const sfxConfetti  = ()=> playSfxFile("sfx_confetti", 0.45);
const sfxPlay      = ()=> playSfxFile("sfx_play", 0.9);
const sfxNext      = ()=> playSfxFile("sfx_next", 0.9);   // the आगे tap (a disabled आगे fires no click, so no sound)
let _nudgeAt = 0;   // (one chime for a pulse of many blocks - it was one per block, all at once)
const sfxNudge     = ()=>{ const t = performance.now(); if(t - _nudgeAt < 400) return; _nudgeAt = t; playSfxFile("sfx_nudge", 0.45); };
/* background music: one looping element, started by the play tap (never before it), ducked under every VO clip,
   paused while the app is in the background. bgmFor(phase) picks the track: the practice game has its own. */
/* 2026-10-07: bgm.ogg is the team's "Standard Background Music 2" (bouncy, seamless 4-min loop; "1" is an 18s lo-fi loop
   that would repeat ~30x a lesson). Its quietness is BAKED INTO THE FILE (-33 LUFS, ~14.5dB under the VO's -18.5): iOS
   Safari ignores media .volume, so a loud file would play at full VO level there. VOL/DUCK only add the dip under VO
   (0.35 = -9dB, ~24dB under the voice); the dip is a short fade, not a jump, so the bed never pumps. */
var BGM = { el: null, track: "", VOL: 0.3, DUCK: 0.1, raf: 0 };   // user 2026-10-23: the music at 30 % (was 100 %); under the voice 0.1 (was .35 of 1 - the same dip)   // (var: setPlaying, above, may reach it)
function bgmDuck(){
  if(!BGM || !BGM.el) return;
  const el = BGM.el, from = el.volume, to = isPlaying ? BGM.DUCK : BGM.VOL, ms = to < from ? 180 : 600, t0 = performance.now();
  cancelAnimationFrame(BGM.raf);
  const step = now =>{ if(BGM.el !== el) return; const k = Math.max(0, Math.min(1, (now - t0) / ms));   // (a frame's timestamp can be a little BEFORE t0: k < 0 set volume > 1 and threw - BGM duck clamp
    el.volume = from + (to - from) * k; if(k < 1) BGM.raf = requestAnimationFrame(step); };
  BGM.raf = requestAnimationFrame(step);
}
function bgmFor(phase){
  const want = phase === "practice" ? "bgm_game" : "bgm";
  if(!BGM.el || BGM.track === want) return;
  bgmPlay(want, ()=>{ if(want !== "bgm" && BGM.track !== "bgm") bgmPlay("bgm"); });          // no game track shipped: keep the lesson one
}
function bgmPlay(track, onMissing){
  /* only a track that ships (ASSET_SIZES = the files on disk): bgm.ogg / bgm_game.ogg are not in this lesson yet, and
     asking for them was a 404 on every play tap. Drop a file into assets/sfx/ and run tools/gen_asset_sizes.js. */
  if(!Object.prototype.hasOwnProperty.call(ASSET_SIZES, SFX_DIR + track + "." + AUDIO_EXT)){ if(onMissing) onMissing(); return; }
  try{
    const old = BGM.el; if(old){ old.pause(); old.onerror = null; }
    const a = new Audio(); a.loop = true; a.preload = "auto";
    a.onerror = ()=>{ a.onerror = null; if(BGM.el === a && onMissing) onMissing(); };
    a.src = Assets.url(SFX_DIR + track + "." + AUDIO_EXT);
    a.volume = isPlaying ? BGM.DUCK : BGM.VOL;   // start at the right level - a new track never fades in from 1
    BGM.el = a; BGM.track = track; bgmDuck();
    a.play().catch(()=>{});
  }catch(e){}
}
function bgmStart(){ if(!BGM.el) bgmPlay("bgm"); }
/* (the music pauses / resumes with the rest of the game while the page is hidden: GamePause, at the top) */
/* dynamic Swiftie buddy: swap pose + a little pop on every reaction (correct/wrong/explain/celebrate) */
// [20a mascot-01] moods -> production EXPRESSIONS (head webp), not idle-gif basenames.
//   Ported verbatim from HI01H01_L02_S04_dist (its app lines 2474-2493) together with the
//   .mascot-wrap > .mascot-circle > .mascot-img markup. The old sw_anim_*.gif scheme and the
//   isPlaying mouth-coupling go with it - heads are now driven by setSwMood alone.
const SW_POSE = { talk:"talking", point:"talking", idle:"talking", happy:"celebrate", celebrate:"celebrate",
                  hint:"hint", teach:"hint", idea:"hint", tryagain:"tryagain" };
const SW_STILL = (() => { try { const q=new URLSearchParams(location.search);
  return q.has("still") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch(e){ return false; } })();
let swMood = "point";
function swApplyPose(){ /* [20a] retired: heads no longer couple to isPlaying (setSwMood drives them). */ }
let _legacyCheerUrl = "";
function setSwMood(m){ swMood = m;
  const img = document.getElementById("swBuddyImg"), w = document.getElementById("swBuddy");
  if(!img) return;
  if(window.SwiftieSprites) SwiftieSprites.clear(img);
  const expr = SW_POSE[m] || "talking", animated = expr !== "talking" && !SW_STILL;
  const src = "assets/" + (animated ? "gif/" : "") + "sw_head_" + expr + (animated ? "_anim" : "") + ".webp";
  img.onerror = () => { img.onerror = null; img.src = "assets/mascot.webp"; };
  img.setAttribute("data-asset", src);
  img.dataset.legacyAnimation = animated ? expr : "still";
  if(animated && expr === "celebrate"){
    if(_legacyCheerUrl.startsWith("blob:")) URL.revokeObjectURL(_legacyCheerUrl);
    img.src = _legacyCheerUrl = Assets.fresh(src);
  }else img.src = Assets.url(src);
  if(w){ w.dataset.expr = expr; w.classList.toggle("anim", animated);
    w.classList.remove("react"); void w.offsetWidth; w.classList.add("react"); }
}
/* ===== FLN ANIMATION KIT: confetti (call site) BEGIN =====
   Recipe 7 REPLACES the correct-answer celebration rather than tuning it, so the
   two-sided .conf-shot cannon below is retired to _confettiCannonOld. The kit
   gates itself to guided/practice/mastery, so the phase of the live slide is
   passed through; in tutorial the tile-level confirm (recipe 19) is the feedback.
   The old function is kept, unreferenced, so the change is reversible in one line. */
function confettiCannon(){
  var sl = CARD.slides[state.idx] || {};
  /* [13] the kit's recipe 7 with its own shapes (star 40%, rectangle, line, square), sizes, depth and fall - review
     2026-09-30: "all square-shaped and not covering the full horizontal space". It falls over the WHOLE window
     (#fxLayer, body-level: the stage is letterboxed and clips at its edges), so ~100 pieces keep the density of the
     kit's 80 across the wider field. phases:[] because the checklist asks for confetti on every correct answer,
     including tutorial. The palette is the kit's own VIBGYOR pairs. */
  /* fall: seconds to cross the window, before the depth divisor - the kit's [1.1, 1.8] made ~40% slower (review
     2026-09-30: "reduce its speed a bit"); pieces cross in ~1.4-3.5s, the burst clears in ~3.8s */
  FLNMotion.confetti.burst({
    host: "#fxLayer", phase: sl.phase, phases: [], count: 100, fall: [1.6, 2.6]
  });
  sfxConfetti();   // QA checklist 2026-10-05: the standard confetti SFX with the standard confetti
}
// pitch climbs one step per block — HEAR the count
/* slide audio path: per slide, we look at slide.audio.prompt / .phoneme / etc.
   In this v0.1 the embedded card holds short ids; the compiler would replace
   them with base64 data URIs. We resolve to assets/voiceover/{id}.mp3 with fallback. */
function audioFor(slide, key){
  if(!slide.audio || !slide.audio[key]) return null;
  return "assets/voiceover/" + slide.audio[key] + "." + AUDIO_EXT;
}
/* Play a SEQUENCE of audio sources back-to-back. Each one finishes (or
   falls back to silent beat if missing) before the next starts. */
function playChain(srcs, i, onDone, owner = _mountTok){
  if(owner !== _mountTok) return;
  i = i || 0;
  if(i >= srcs.length){ if(onDone) onDone(); return; }
  play(srcs[i], () => playChain(srcs, i+1, onDone, owner), owner);
}
/* On slide mount, play prompt → phoneme/word_name → instruction in order.
   KG learners can't read prompt_hi — the chain gives them both the
   instruction AND the cue (letter sound or picture name) audibly.
   onDone fires after the whole chain finishes (used to gate the नav button). */
function autoPlayChain(slide, onDone){
  const owner = _mountTok;
  const done = ()=>{ if(owner === _mountTok && CARD.slides[state.idx] === slide && onDone) onDone(); };
  const order = ["prompt","phoneme","shape_name","word_name","instruction"];
  const chain = [];
  for(const k of order){
    const src = audioFor(slide, k);
    if(src) chain.push(src);
  }
  if(chain.length) playChain(chain, 0, done, owner);
  else done();
}

/* nav button: enable/disable the kit-style pill. When it becomes active (the
   activity is done) but the child doesn't tap आगे, the hand-nudge points at it. */
/* (user 2026-12-08) the → button is on screen and a voice plays (the speaker's replay, a reminder): the button is disabled -
   greyed, not pulsing, no tap (.vo-hold) - until the voice is over; it comes back with the speaker, 0.7s after (setPlaying) */
/* (user 2026-12-09: the speaker's replay plays its animation too) while the button is held it does not pulse, so the page's own
   animations run again (.nav-live off - it stops them only while the button pulses); back on when the button comes back */
function navHold(on){ const b = $("navBtn"); if(!b) return;
  if(on){ if(b.classList.contains("active")){ b.classList.add("vo-hold"); b.disabled = true; document.body.classList.remove("nav-live"); } }
  else if(b.classList.contains("vo-hold")){ b.classList.remove("vo-hold"); b.disabled = !b.classList.contains("active");
    document.body.classList.toggle("nav-live", b.classList.contains("active") && b.style.display !== "none"); } }
function setNavActive(on){
  const btn = $("navBtn");
  btn.disabled = !on;
  btn.classList.toggle("active", on);
  btn.classList.remove("vo-hold"); if(on && isPlaying) navHold(true);   // (turned on while a voice still plays: held until it ends)
  /* user 2026-10-26 (page 1: the "?" and the next button pulsed together) - as HI02H11_L02_S02's r138: while the VISIBLE next
     button pulses, every other animation on the page is stopped (.nav-live in the styles) */
  document.body.classList.toggle("nav-live", !!on && btn.style.display !== "none" && !btn.classList.contains("vo-hold"));   // (held: not pulsing - navHold)
  clearTimeout(state.navNudgeTimer);
  if(on) state.navNudgeTimer = setTimeout(nudgeNavBtn, 4500);
}
function nudgeNavBtn(){
  /* [04] QA CHECKLIST: "Nudge hand only ever points at interactive tiles/objects
     - never at आगे, शुरू करें, or any other button." This pointed it straight at
     #navBtn, so it is now a no-op. Kept as a function because setNavActive()
     schedules it and several modules clear its timer. */
  return;
  /* eslint-disable no-unreachable */
  const btn = $("navBtn");
  if(!btn.classList.contains("active") || state.hintActive) return;
  const nh = $("nudgeHand");
  const r = btn.getBoundingClientRect();
  const sw = document.querySelector(".slide-stage").getBoundingClientRect();
  const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
  nh.style.left = ((r.left - sw.left)/scale + r.width/scale/2 - 48) + "px";
  nh.style.top  = ((r.top  - sw.top )/scale + r.height/scale/2 - 6) + "px";
  nh.classList.add("show");
}

/* ---------- 4. STATE ---------- */
const state = {
  idx: 0,
  slideStart: Date.now(),
  attempts: 0,
  audioReplays: 0,
  hintUsed: false,
  nudgeUsed: false,
  scaffoldLevel: 0,   // 0 none, 1 nudge, 2 hint, 3 reveal
  selectedKey: null,
  locked: false,
  hintActive: false,
  masteryHits: 0,
  masteryAttempts: 0,
  nudgeTimer: null
};
/* [QA 06] SCORE = first-try correctness over every ANSWERABLE question (guided + practice here).
   It used to count only phase==="mastery" slides - this card has none, so hits/attempts stayed
   0/0 and every run scored 0. recordResult() is called once per question when it resolves
   (right tap, or the reveal), from COUNT_HOW_MANY and MAKE_SET alike; a slide can only be
   scored once, so a replayed/re-entered slide can never be double-counted (no off-by-one). */
function recordResult(slide, firstTry){
  state.scored = state.scored || {};
  if(!slide || Object.prototype.hasOwnProperty.call(state.scored, slide.id)) return;
  state.scored[slide.id] = !!firstTry;
  state.masteryAttempts++; if(firstTry) state.masteryHits++;
}

/* ---------- 5. NUDGE ----------
   target may be a CSS selector OR an element. Used ONLY for flow guidance
   (e.g. the "listen" button / prompt) — never to point at the correct answer. */
/* QA checklist 2026-10-05: "inactivity nudges are activated after 7 seconds" - one value for every idle nudge in the
   lesson (the card's nudge_timeout_ms, per phase, says the same); lead review 2026-11-27: "increase it to double … 12 sec" */
const IDLE_MS = 12000;
/* (MT03A01_L02_S07 round 21, SME: "Inactivity me jo last sentence ho, wo play ho … To inactivity me sirf play ho «सही संख्या चुनिए।»")
   an idle reminder passes this to its line (C.cue(role, cues, PV_IDLE)): the line plays from its last sentence (CARD.assets.audio_last) */
const PV_IDLE = Object.freeze({ idle: true });
/* (user 2026-12-04: "if I tap on speaker button in 5th second the VO repeats and plus the inactive VOs also repeats so it clashes")
   every inactivity timer counts QUIET time only: when it is due while a voice plays it waits for it, and a voice that ended
   lately (the speaker's replay, a hint, the page's own line) restarts the count - the reminder comes IDLE_MS after the last
   voice, never on top of one. The handle works with clearTimeout (its valueOf is the live timer). */
var _voEndAt = 0;   // (var: setPlaying, above, may run before this line)
/* (user build 4: "the inactive VO keep playing even if we're adding block … it should only play when user are completely
   inactive for 12 second or more") - every touch / key also restarts the quiet count, on every screen. */
var _tapAt = 0;
["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, ()=>{ _tapAt = performance.now(); }, true));
/* (user 2026-12-08: «for inactivity nudge follow the checklist») the reminders of one idle spell, counted: the 1st (12s quiet) is the
   step's line ONLY; the 2nd (12s later) the line WITH its visual nudge (the hand / the pulse); from the 3rd on both together every 12s,
   until the child interacts. Any touch or key, or a new screen, starts the count again. pvIdleVisual(): may this reminder show its
   visual nudge? (the loops ask it before their hand / pulse) */
var _idleN = 0, _idleFireAt = 0, _idleSlide = -1;
function pvIdleCount(){ const now = performance.now(), si = (typeof state !== "undefined" && state) ? state.idx : -1;
  if(_tapAt > _idleFireAt || si !== _idleSlide) _idleN = 0;
  if(now - _idleFireAt > 1500 || _idleN === 0) _idleN++;        // (two timers of one step firing together count once)
  _idleFireAt = now; _idleSlide = si; return _idleN; }
function pvIdleVisual(){ return _idleN >= 2; }
function pvIdleT(fn, ms){
  const h = { id: 0, valueOf(){ return h.id; } }, mt = _mountTok;
  const tick = ()=>{ if(mt !== _mountTok) return;   // (its page has gone - user 2026-12-09)
    if(isPlaying){ h.id = setTimeout(tick, 300); return; }
    const since = performance.now() - Math.max(_voEndAt, _tapAt);
    if(since < ms - 30){ h.id = setTimeout(tick, Math.max(50, ms - since)); return; }
    pvIdleCount(); fn(); };
  h.id = setTimeout(tick, ms); return h;
}
function startNudge(slide, target){
  clearTimeout(state.nudgeTimer);
  if(!target) return;
  const ms = (CARD.scaffold_rules.nudge_timeout_ms || {})[slide.phase] || IDLE_MS;
  if(!ms) return;
  state.nudgeTimer = pvIdleT(()=>{
    if(state.locked || state.hintActive) return;
    const el = (typeof target === "string") ? document.querySelector(target) : target;
    if(!el) return;
    if(!placeNudge(el)) return;
    state.nudgeUsed = true;
    state.scaffoldLevel = Math.max(state.scaffoldLevel, 1);
    GameBus.emit("nudge_invoked", { slide_id: slide.id, phase: slide.phase });
  }, ms);
}
function stopNudge(){
  clearTimeout(state.nudgeTimer);
  $("nudgeHand").classList.remove("show");
}
/* [QA 12] THE HAND SITS BELOW ITS TARGET, NEVER ON IT, NEVER ON A BUTTON.
   #nudgeHand is 86x108 and nudge_hand_new.svg (75x94) fills it at scale 1.1467, which puts the
   fingertip at (34.2, 15.8) inside the box (kit recipe 4 geometry). The old code dropped the box
   -56px / -30px INTO the target, i.e. the fingertip 24-50px inside the tile and the hand over it.
   Now the FINGERTIP lands 8px below the target's bottom edge, and, as HI01 [28j] does, below any
   label text sitting under the target in the same column. It is clamped inside the stage
   (never flipped above - it points UP, so above a target it would point away), and if the box
   would still overlap any button other than its own target it is not shown at all.
   References .slide-stage (the nudge's positioning context), not .stage (~140px header off). */
const NH = { W:86, H:108, TIP_X:34.2, TIP_Y:15.8, GAP:8 };
function placeNudge(el){
  const nh = $("nudgeHand"), host = document.querySelector(".slide-stage");
  if(!el || !nh || !host || !el.getBoundingClientRect) return false;
  const r = el.getBoundingClientRect(), sw = host.getBoundingClientRect();
  const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
  const cx = (r.left - sw.left)/scale + r.width/scale/2;
  let tipY = (r.bottom - sw.top)/scale + NH.GAP;
  const tile = el.closest(".opt-cell, .count-item, .ms-item, .q-cell, .tut-card") || el.parentElement;
  if(tile){
    tile.querySelectorAll(".lbl, .opt-label, .count-badge, .pic-label").forEach(t => {
      const tr = t.getBoundingClientRect();
      if(tr.width < 2 || tr.height < 2 || tr.right < r.left || tr.left > r.right) return;
      const tb = (tr.bottom - sw.top)/scale + NH.GAP;
      if(tb > tipY) tipY = tb;
    });
  }
  const stageW = sw.width/scale, stageH = sw.height/scale;
  const left = Math.max(0, Math.min(stageW - NH.W, cx - NH.TIP_X));
  const top  = Math.max(0, Math.min(stageH - NH.H, tipY - NH.TIP_Y));
  nh.style.left = left + "px"; nh.style.top = top + "px";
  // never covering a button: test the hand's final box against every button except its target
  const hr = { l: sw.left + left*scale, t: sw.top + top*scale, r: sw.left + (left + NH.W)*scale, b: sw.top + (top + NH.H)*scale };
  /* A button in the hand's box: the hand is CUT OFF 4px above that button's top edge (clip-path),
     so it reads as tucked behind the button and never draws over it. On the tutorial slides आगे
     sits right under the unit row, so a plain "hide if it overlaps" rule hid the tutorial hand
     entirely. If the cut would leave less than 40% of the hand (fingertip + finger), it is hidden. */
  let cutTop = Infinity;
  [...document.querySelectorAll("button, .nav-btn, .audio-chip, .tut-audio, .hint-btn")].forEach(b => {
    if(b === el || b.contains(el) || el.contains(b)) return;
    const br = b.getBoundingClientRect();
    if(br.width < 2 || br.height < 2 || getComputedStyle(b).visibility === "hidden") return;
    if(br.left < hr.r && br.right > hr.l && br.top < hr.b && br.bottom > hr.t) cutTop = Math.min(cutTop, br.top);
  });
  nh.style.clipPath = "";
  if(cutTop !== Infinity){
    const keep = (cutTop - 4 - hr.t) / scale;                 // design px of the hand left visible
    if(keep < NH.H * 0.4){ nh.classList.remove("show"); return false; }
    /* only the BOTTOM is cut: the tap ripple (kit recipe 4) spreads up to ~55px above and around the box */
    nh.style.clipPath = "inset(-60px -60px " + Math.max(0, NH.H - keep).toFixed(1) + "px -60px)";
  }
  if(!nh.classList.contains("show")) sfxNudge();   // QA checklist 2026-10-05: an encouraging SFX with every nudge
  nh.classList.add("show");
  return true;
}

/* ---------- 8. TAP-OPTION HELPER (shared by 5 slide types) ---------- */
function mountTapOptions({slide, host, signalName, stimulus, options, isCorrect, optionRenderer, columnsHint, mastery, hintAction, nudgeTarget, shuffle, onCorrect, onWrong, reask}){
  state.attempts = 0; state.selectedKey = null; state.locked = false;
  state.audioReplays = 0; state.hintUsed = false; state.nudgeUsed = false; state.scaffoldLevel = 0;
  // idle hand-nudge target: defaults to the stimulus (re-listen), but a slide can pass
  // nudgeTarget:null to suppress it entirely (e.g. "how many?" — nothing to re-tap).
  const _nudge = (nudgeTarget !== undefined) ? nudgeTarget : (stimulus || null);
  // optional custom hint (runs on the live slide instead of a text popup), e.g. a
  // count-demonstration. Wrapped to block option taps while it plays.
  const runHint = hintAction ? (after)=>{ state.hintActive = true; hintAction(()=>{ state.hintActive = false; if(after) after(); }); } : null;

  // Shuffle options once so the correct answer isn't pinned to one position (engine-wide anti
  // positional-bias — otherwise "always tap the same spot" can pass mastery). Opt out with
  // shuffle:false for inherently-ordered options (e.g. a number line).
  const _opts = (shuffle === false) ? options.slice()
    : (function(a){ a = a.slice(); for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; })(options);

  const wrap = document.createElement("div"); wrap.className = "q-row";
  if(stimulus){ wrap.appendChild(stimulus); }
  const grid = document.createElement("div");
  const cols = columnsHint || (_opts.length <= 2 ? 2 : _opts.length <= 3 ? 3 : 4);
  grid.className = "opt-grid cols-" + cols;
  _opts.forEach((opt, i) => {
    const cell = optionRenderer(opt, i);
    cell.classList.add("opt-cell");
    cell.dataset.key = String(i);
    cell.onclick = ()=>{
      /* [10] a wrong card must stay tappable - the .crossed early-return is gone.
         .correct still blocks, because the slide is locked once it is answered. */
      if(state.locked || state.hintActive || cell.classList.contains("correct")) return;
      stopNudge();
      // SME rule: SPEAK THE TAPPED WORD on EVERY tap (right or wrong), then the feedback — never two
      // voices at once (buzz/confetti are sfx, they ride alongside the word). opt.audio = word clip id.
      // Fallback wiring for LETTER options (SME: the tapped item's own sound speaks EVERYWHERE): options
      // authored as {letter:"आ"} carry no audio id, but the slide's data.phonemes map has each letter's
      // clip — derive it here centrally so every TAP_LETTER_* / mastery module inherits speak-on-tap
      // without per-module or per-card changes. Explicit opt.audio always wins.
      const _aid = opt.audio ||
                   (opt.letter && slide.data && slide.data.phonemes && slide.data.phonemes[opt.letter]) || null;
      const _word = _aid ? ("assets/voiceover/" + _aid + "." + AUDIO_EXT) : null;
      const _afterWord = (cb)=>{ if(_word) play(_word, cb); else cb(); };
      if(isCorrect(opt, i)){
        state.locked = true; cell.classList.add("correct"); FLNMotion.correctSelect.play(cell);
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase },
             { is_correct:true, attempt: state.attempts + 1, score: state.attempts === 0 ? 1 : 0 }); }catch(e){}   /* kit recipe 19 - tile-level confirm; runs WITH the confetti, not instead of it */
        sfxCorrect(); confettiCannon(); setSwMood("happy");
        if(onCorrect) onCorrect(opt, cell);      // [kit] slide-level flourish (e.g. the result plate)
        recordResult(slide, state.attempts === 0);   // [QA 06] every answerable slide scores, not only "mastery"
        GameBus.emit(signalName, { slide_id: slide.id, phase: slide.phase, value: true,
          first_try: state.attempts === 0, attempts: state.attempts + 1,
          scaffold_level: state.scaffoldLevel, latency_ms: Date.now()-state.slideStart });
        _afterWord(()=> setTimeout(()=> completeSlide(true), 700));   // speak the word → then advance (confetti is the reward)
      } else {
        state.attempts++; cell.classList.add("crossed");
        /* [10] QA CHECKLIST: the wrong card auto-reverts after ~900ms and STAYS
           TAPPABLE, so this is the kit's transient .play() (release), no longer
           .out() (elimination). .play() releases at dur*1500+40 then fades over
           260ms = ~900ms at the default .4s beat, which is the spec figure.
           The .crossed class is left on only so existing logic still reads it;
           its dim/lock/cross are neutralised in style.css. */
        FLNMotion.wrongSelect.play(cell, { then: function(){ cell.classList.remove("crossed"); } });
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase },
             { is_correct:false, attempt: state.attempts, score: 0 }); }catch(e){}
        sfxWrongSoft(); setSwMood("tryagain");
        if(onWrong) onWrong(opt, cell);          // [kit] slide-level cue (e.g. gap vs overlap)
        // (do NOT count masteryAttempts here — the correct branch counts one attempt PER ITEM.)
        GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: state.attempts });
        // LAYERED SCAFFOLD (A1): L1 re-listen → L2 hint → L3 REVEAL at max_attempts (never stuck).
        const _maxA = (CARD.scaffold_rules && CARD.scaffold_rules.max_attempts) || 3;
        $("hintBtn").classList.add("show","hint-glow");
        _afterWord(()=>{   // speak the tapped word FIRST, then the layered feedback VO (no overlap)
          if(state.attempts >= _maxA){ revealAnswer("wrong"); }
          else if(state.attempts >= 2){ state.scaffoldLevel = Math.max(state.scaffoldLevel, 2);
            GameBus.emit("hint_shown", { slide_id: slide.id, manual: false });   // [QA 14] auto hint -> hint_used
            if(runHint) runHint(); else play(audioFor(slide, "hint") || audioFor(slide, "try_again") || null, ()=>{}); }
          else { state.scaffoldLevel = Math.max(state.scaffoldLevel, 1);
            /* [QA 05] rung 1 = RE-LISTEN: the try-again line, then the question itself again
               (reask:false = the try-again line only, where the deck's incorrect feedback is just that line) */
            play(audioFor(slide, "try_again") || null, ()=>{ if(reask !== false && !state.locked && !state.hintActive) play(audioFor(slide, "prompt") || null, ()=>{}); }); }
        });
      }
    };
    grid.appendChild(cell);
  });
  wrap.appendChild(grid);
  host.appendChild(wrap);

  // ---- layered-hint helpers (A1/B2): reveal-on-max + a wired manual hint button ----
  function _correctCell(){ return [...grid.querySelectorAll(".opt-cell")].find(c => isCorrect(_opts[+c.dataset.key], +c.dataset.key)); }
  function revealAnswer(reason){
    if(state.locked) return; state.locked = true; state.scaffoldLevel = 3; setSwMood("hint");
    const el = _correctCell();
    [...grid.querySelectorAll(".opt-cell")].forEach(c => { if(c !== el) c.classList.add("faded"); });
    if(el) el.classList.add("correct", "ck-correct", "reveal-pulse");   // [QA 10] the spec green border, never the tick badge
    recordResult(slide, false);
    GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: state.attempts, reason });
    play(audioFor(slide, "reveal") || audioFor(slide, "correct") || audioFor(slide, "try_again") || null,
      ()=> setTimeout(()=> completeSlide(false), 800));
  }
  $("hintBtn").onclick = ()=>{ if(state.locked || state.hintActive) return;
    state.hintUsed = true; if(state.attempts < 1) state.attempts = 1;
    GameBus.emit("hint_shown", { slide_id: slide.id, manual: true });
    if(runHint) runHint(); else play(audioFor(slide, "hint") || audioFor(slide, "try_again") || null, ()=>{}); };

  startNudge(slide, _nudge);
  // Tap-to-answer standard (lead review): a WRONG tap = soft buzz + ✕ + that card LOCKS (can't re-tap);
  // a RIGHT tap = confetti cannons + Swiftie cheer, then auto-advance. No select-then-आगे for pick questions.
  $("navBtn").style.display = "none"; setNavActive(false);
}

/* ---------- 10. RENDER HELPERS ---------- */
/* Render a picture as the real PNG (assets/<key>.png); if the file is
   missing it falls back to the emoji. Pass the image id (e.g. "pic_anaar"). */
function imgOrEmoji(imgKey, emoji, imgClass, emojiClass){
  if(imgKey){
    const fb = String(emoji||"❓").replace(/'/g,"");
    return `<img class="${imgClass}" src="assets/${imgKey}.${IMG_EXT}" alt="" `+
      `onerror="var s=document.createElement('span');s.className='${emojiClass}';s.textContent='${fb}';this.replaceWith(s);">`;
  }
  return `<span class="${emojiClass}">${emoji||"❓"}</span>`;
}
/* ordering/seriation render (MTKGA02_L02_S02): an object at a given magnitude. by="size" scales the
   picture uniformly; by="length" draws a content-true rounded bar of width∝mag; by="weight" shows the
   picture at a uniform size (weight is not visual — the child uses known heaviness / the balance cue). */
function imgOrEmojiSized(img, emoji, px){
  const fb = String(emoji||"❓").replace(/'/g,"");
  if(img) return `<img class="ord-obj-img" style="width:${px}px;height:${px}px" src="assets/${img}.${IMG_EXT}" alt="" `+
    `onerror="var s=document.createElement('span');s.className='ord-obj-emoji';s.style.fontSize='${Math.round(px*0.82)}px';s.textContent='${fb}';this.replaceWith(s);">`;
  return `<span class="ord-obj-emoji" style="font-size:${Math.round(px*0.82)}px">${emoji||"❓"}</span>`;
}
function renderOrdObj(o, by){
  if(by === "length"){ const w = {1:130,2:210,3:300}[o.mag] || 200;
    return `<div class="ord-bar" style="width:${w}px;background:${o.color||"#F5A623"}"></div>`; }
  // size AND weight scale the picture by visual magnitude — so a BIG-but-LIGHT balloon looks big and
  // tempts the child (bigger=heavier misconception), while the small stone is the correct heaviest pick.
  const px = {1:80, 2:116, 3:154}[o.mag] || 116;
  return imgOrEmojiSized(o.img, o.emoji, px);
}

/* shape helpers (maths): render circle/square/triangle/rectangle as inline SVG in
   any colour / size / rotation (LO: recognise regardless of orientation or size).
   No image assets needed — shapes are pure geometry, so the sample renders offline. */
function shapeSVG(shape, opts){
  opts = opts || {};
  const color = opts.color || "#386AF6";
  const size  = opts.size  || 120;
  const rot   = opts.rotate || 0;
  let inner = "";
  if(shape === "circle")         inner = `<circle cx="50" cy="50" r="42" fill="${color}"/>`;
  else if(shape === "square")    inner = `<rect x="12" y="12" width="76" height="76" rx="0" fill="${color}"/>`;   // TRUE corners — teachable geometry is never rounded
  else if(shape === "triangle")  inner = `<polygon points="50,9 91,89 9,89" fill="${color}"/>`;
  else if(shape === "rectangle") inner = `<rect x="6" y="28" width="88" height="44" rx="0" fill="${color}"/>`;    // TRUE corners
  const g = rot ? `<g transform="rotate(${rot} 50 50)">${inner}</g>` : inner;
  return `<svg class="shape-svg" viewBox="0 0 100 100" width="${size}" height="${size}" `+
         `xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${g}</svg>`;
}

/* VISUAL-FIRST quantity: a HAND showing n fingers up (assets/hand_1..5) — pre-reader,
   NO number-word text. Falls back to the numeral only if n is outside 1..5 or the art is missing. */
function fingerCount(n, cls){ cls = cls || "finger-hand";
  if(!(n>=1 && n<=5)) return `<span class="num-glyph">${n}</span>`;
  return `<img class="${cls}" src="assets/hand_${n}.png" alt="" ` +
    `onerror="var s=document.createElement('span');s.className='num-glyph';s.textContent='${n}';this.replaceWith(s);">`;
}
/* DISPLAY numeral: ALWAYS Arabic (1 2 3) on screen — kids learn the universal digit.
   Spoken VO stays Hindi (एक/दो/तीन) via the separate vo_num_/vo_total_ audio files. */
function devNumeral(n){ return String(n); }

/* ---------- 10b. DEVANAGARI GLYPH INK-CENTERING ----------
   Devanagari glyphs carry matras above (ओ, औ, अं) and below (ऋ) the shirorekha,
   so plain flex `align-items:center` leaves them sitting high with a gap below —
   and the offset differs per glyph. Measure each glyph's real ink box (canvas
   actualBoundingBox) + its baseline in the DOM, then translateY so the INK is
   truly centred in its tile/box. Font-agnostic; recomputed on mount + fonts.ready. */
let _inkCtx = null;
function centerInkGlyph(span){
  if(!span || !span.parentElement) return;
  const glyph = (span.textContent || "").trim();
  if(!glyph) return;
  const box = span.parentElement;
  const cs = getComputedStyle(span);
  const fpx = parseFloat(cs.fontSize);
  if(!fpx) return;
  _inkCtx = _inkCtx || document.createElement("canvas").getContext("2d");
  _inkCtx.font = `${cs.fontWeight} ${fpx}px ${cs.fontFamily}`;
  const m = _inkCtx.measureText(glyph);
  const a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
  if(!isFinite(a) || !isFinite(d)) return;
  const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
  span.style.transform = "";   // reset before measuring baseline
  const probe = document.createElement("span");
  probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;";
  span.appendChild(probe);
  const baseScreen = probe.getBoundingClientRect().top;
  span.removeChild(probe);
  const br = box.getBoundingClientRect();
  if(br.height < 5) return;    // not laid out yet
  const boxCenter = br.top + br.height/2;
  const inkCenter = baseScreen + ((d - a)/2) * scale;   // screen px
  const dy = (boxCenter - inkCenter) / scale;           // css px to move glyph down
  span.style.transform = `translateY(${dy}px)`;
}
function centerAllGlyphs(root){
  (root || document).querySelectorAll(".ink-glyph").forEach(centerInkGlyph);
}


/* ---------- 12. SLIDE MODULES ---------- */
/* ---------- [pv kit] PVK - the place-value addition kit, shared by every slide of MTG2A01_L03_S01 (without
   regrouping) and MTG2A01_L03_S02 (with regrouping). The SME decks draw one model on every page: a दहाई | इकाई
   place-value table per number, a green rod for each ten (assets/pv_rod11.webp, ten of the cubes) and an orange
   cube for each one (assets/pv_cube10.webp), and a third table below for the sum. Everything here is placed in STAGE
   px (1333 x 750): the scene's 0,0 is put on the stage's 0,0 whatever host it is mounted in (the tutorial card or
   the slide host). Moves animate the `translate` property, never `transform` (as MDK in MTG2A04 - a CSS `scale`
   on a pulsing block would multiply anything in `transform`). CSS [pv kit]. ---------- */
/* the idle hand TOUCHES what it points at (user 2026-10-15: "the hand nudges are not correct"): the engine's
   placeNudge stood the fingertip 8px below the target, pointing up at it - under a + button, a block or the answer
   box it read as pointing at nothing, and its tap ripple broke out beside the target. Same hand, same clamping into
   the stage; the fingertip now lands on the target's lower part, where a finger would press it. */
placeNudge = (function(base){
  return function(el){
    const nh = $("nudgeHand"), host = document.querySelector(".slide-stage");
    if(!el || !nh || !host || !el.getBoundingClientRect) return base(el);
    const r = el.getBoundingClientRect(), sw = host.getBoundingClientRect();
    const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const w = r.width / scale, h = r.height / scale, cx = (r.left - sw.left) / scale + w / 2;
    /* (user 2026-12-03: "the hand nudge on the plus button … hiding the plus icon") a + / − button: the fingertip on its lower rim,
       under the sign - elsewhere on the target's lower part, as before */
    const sign = el.classList && (el.classList.contains("pv-plus") || el.classList.contains("gm-pm"));
    const tipY = (r.top - sw.top) / scale + h - (sign ? 6 : Math.min(h * 0.35, 26));
    const stageW = sw.width / scale, stageH = sw.height / scale;
    nh.style.left = Math.max(0, Math.min(stageW - NH.W, cx - NH.TIP_X)) + "px";
    nh.style.top = Math.max(0, Math.min(stageH - NH.H, tipY - NH.TIP_Y)) + "px";
    nh.style.clipPath = "";
    if(!nh.classList.contains("show")) sfxNudge();
    nh.classList.add("show");
    return true;
  };
})(placeNudge);
/* a character's picture: the supplied art (assets/char_<who>.webp - pv-addition-kit/make_characters.py, from the
   character sheets, e.g. Pari and Aaru 2026-10-08) when the lesson ships it, else the drawn portrait (char_<who>.svg,
   tools/make_avatars.py). full: the whole figure (the first screen), null when there is none; full "cheer": the whole
   figure cheering (char_<who>_cheer.webp), "carry": carrying blocks (char_<who>_carry.webp) - null when there is none. */
function pvChar(w, full){
  const has = f => Object.prototype.hasOwnProperty.call(ASSET_SIZES, f), base = "assets/char_" + w;
  if(full){ const f = base + (full === true ? "_full" : "_" + full) + ".webp"; return has(f) ? f : null; }
  return has(base + ".webp") ? base + ".webp" : base + ".svg";
}
/* blinks (user 2026-10-15: "make the characters' eyes blink throughout the game"): every character picture on screen
   (the story pages' portraits, the first screen's figures) that has an eyes-shut copy (char_<...>_blink.webp,
   make_blinks.py - only the eyes differ) shows it for a moment every 2.5-6s, each on its own clock, now and then twice.
   The copy is decoded before its first use, so the swap is instant; the shadows' copies (.sgp-cast) do not blink. */
const PVBlink = (function(){
  const ready = {}, SEL = ".pv-av, .sgp-fw .sgp-pose, .gm-kid, .gm-lab img";   // (+ the game's children and its table's portraits)
  const shut = src =>{ const f = src.replace(/(\.webp)(\?.*)?$/, "_blink$1"); return Object.prototype.hasOwnProperty.call(ASSET_SIZES, f) ? f : null; };
  /* the boot loader shows its pictures from blob: URLs (Assets) and keeps the file in data-asset - and it swaps any
     file path an <img> is given for its blob. So the shut copy is shown by the very URL that was decoded for it (its
     blob when fetched), and the open one comes back by the blob it had, with data-asset put back */
  const load = f =>{ if(!ready[f]){ const u = (Assets.blob(f) && Assets.url(f)) || f, im = new Image(); ready[f] = "loading"; im.src = u;
    (im.decode ? im.decode() : Promise.resolve()).then(()=>{ ready[f] = { u, im }; }, ()=>{ delete ready[f]; }); } return ready[f] && ready[f] !== "loading"; };
  const shown = im => im.isConnected && im.getClientRects().length && getComputedStyle(im).opacity !== "0";
  const blink = (im, f, open, file)=>{ const u = ready[f].u; im.dataset.blinking = 1; im.src = u;
    setTimeout(()=>{ const s = im.getAttribute("src");
      if(s === u || im.dataset.asset === f){ im.src = open; im.setAttribute("data-asset", file); } delete im.dataset.blinking; }, 130); };
  setInterval(()=>{
    if(document.hidden || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const now = Date.now();
    document.querySelectorAll(SEL).forEach(im =>{
      if(im.dataset.blinking) return;
      const open = im.getAttribute("src"), file = (im.dataset.asset || open || "").replace("_blink.webp", ".webp"), f = open && shut(file); if(!f) return;
      if(!im.dataset.next){ im.dataset.next = now + 1200 + Math.random() * 3500; load(f); return; }
      if(now < +im.dataset.next || !shown(im) || !load(f)) return;
      im.dataset.next = now + 2500 + Math.random() * 3500;
      blink(im, f, open, file); if(Math.random() < .18) setTimeout(()=>{ if(!im.dataset.blinking) blink(im, f, im.getAttribute("src"), file); }, 300);   // now and then twice
    });
  }, 100);
  return { shut };
})();
const PVSFX = (function(){
  /* the block sounds, made in WebAudio and throttled (a row of blocks added at once is a patter, not a roar):
     tap   - the + button, the number pad's keys          appear - a block comes into a table: a round "bloop"
     magic - a block popped out (taken away): a sparkle   move   - blocks / a table glide: a short soft swish
     land  - a block set down                                                                                       */
  const last = {}, ok = (k, ms)=>{ const t = performance.now(); if(last[k] && t - last[k] < ms) return false; last[k] = t; return true; };
  function tone(f0, f1, dur, vol, type, at){ const c = _ac(); if(!c) return; const t0 = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.03); }
  function noise(dur, f0, f1, vol, type, at){ const c = _ac(); if(!c) return; const t0 = c.currentTime + (at || 0), n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = type || "bandpass"; f.Q.value = 1.1;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * .25); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(c.destination); s.start(t0); s.stop(t0 + dur + 0.02); }
  return {
    tap(){ if(!ok("tap", 40)) return; tone(1500, 950, .05, .13, "triangle"); noise(.03, 3400, 2600, .12); },
    /* a + button tap: MTG2A01_L03_S01's (Ananya's) own sound, assets/sfx/sfx_block (lead review 2026-12-03) - the tap tone if it fails */
    plus(){ if(!ok("plus", 40)) return; playSfxFile("sfx_block", 0.7, ()=> this.tap()); },
    /* a block tapped / moved: the same file, as Ananya's transfer() plays it the moment the block goes (user 2026-12-03) */
    block(){ if(!ok("block", 40)) return; playSfxFile("sfx_block", 0.7, ()=> this.land()); },
    appear(){ if(!ok("appear", 55)) return; tone(240, 560, .11, .16, "sine"); tone(480, 1120, .09, .05, "triangle", .01); },
    pop(){ this.appear(); },
    magic(){ if(!ok("magic", 70)) return;
      tone(520, 180, .09, .12, "sine");                                              // the pop
      [1568, 2093, 2637, 3136].forEach((f, i)=> tone(f, f * 1.02, .12, .05, "sine", .04 + i * .035));   // the sparkle
      noise(.32, 5200, 1800, .05, "highpass", .03); },                              // the shimmer
    move(){ if(!ok("move", 150)) return; noise(.22, 700, 2300, .09, "bandpass"); },
    whoosh(){ this.move(); },
    unpop(){ tone(700, 300, .1, .12, "sine"); },
    land(){ if(!ok("land", 45)) return; tone(300, 170, .08, .15, "triangle"); noise(.04, 1000, 700, .1, "bandpass"); },
    assemble(duration, alive){
      let timer=0,stopped=false,step=0;const start=performance.now(),notes=[523.25,659.25,783.99,1046.5,1174.66,1318.51];
      const tick=()=>{
        if(stopped||!alive()||performance.now()-start>=duration)return;
        if(!document.hidden){const v=isPlaying ? .035 : .065,n=notes[Math.floor(step/4)%notes.length];
          tone(230+(step%3)*45,110,.075,v,"triangle");noise(.035,1800,650,v*.65,"bandpass");
          tone(n*1.5,n,.065,v*.4,"sine",.035);
          if(step%4===0){noise(.12,650,2600,v*.3,"bandpass");tone(n,n,.16,v*.45,"sine",.04);}
        }
        step++;timer=setTimeout(tick,130);
      };
      tick();return ()=>{stopped=true;clearTimeout(timer);};
    },
    buildFinish(){if(!ok("buildFinish",500))return;
      [523.25,659.25,783.99,1046.5].forEach((n,i)=>{tone(n,n,.3,.065,"sine",i*.065);tone(n*2,n*2,.19,.022,"sine",i*.065+.035);});
      noise(.28,2400,6800,.035,"highpass",.12);
    }
  };
})();
const PVK = (function(){
  const reduce = ()=> !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const px = v => (Math.round(v * 10) / 10) + "px";
  const wait = ms => new Promise(r => setTimeout(r, reduce() ? Math.min(ms, 60) : ms));
  /* the blocks are the user's front-on cubes (make_blocks.py, review 2026-10-14): the green rod and the orange cube are
     drawn at one proportion, so a rod is as wide as a cube and ten cubes stacked at its step ARE the rod. pitch = how far
     up the next cube in a stack sits, as a share of the cube's width. */
  const ROD = { src: "assets/pv_rod11.webp", ar: 987 / 147 };       // h / w of the art
  const CUBE = { src: "assets/pv_cube10.webp", ar: 289 / 300, pitch: 93.2 / 147 };
  /* front-on cubes are taller per cube than the old isometric ones (a rod 6.7 widths tall, was 5.2): the layouts keep
     every rod at its old height and the blocks get narrower to match (user's choice 2026-10-14: "smaller blocks, same
     layout"). A table's `cube` stays its layout size; its blocks are FIT of it. */
  const FIT = (1559 / 300) / ROD.ar;
  const kNow = ()=> parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
  function add(parent, tag, cls, css){ const e = document.createElement(tag); if(cls) e.className = cls; if(css) e.style.cssText = css; parent.appendChild(e); return e; }
  const setXY = (e, x, y)=>{ e._x = x; e._y = y; e.style.left = px(x); e.style.top = px(y); };
  const xy = e => ({ x: e._x, y: e._y });
  const knock = ()=> PVSFX.land();      // a block set down (was a soft sine, too quiet - user 2026-10-18)
  /* the pop-in plays once and its class goes: left on, any later animation on the element (a pulse, a highlight)
     would replace it and, when that one ends, bring the pop back - replayed from nothing */
  const pop = e =>{ if(!e) return; e.classList.remove("pv-pop"); void e.offsetWidth; e.classList.add("pv-pop");
    const end = ev =>{ if(!/^pv(Btn|Rod|Chk)?Pop$/.test(ev.animationName)) return;   /* (round 53: pvChkPop - the Check button's) */ e.removeEventListener("animationend", end); e.classList.remove("pv-pop"); };
    e.addEventListener("animationend", end); };
  const show = (e, on)=>{ if(!e) return; const was = e.classList.contains("pv-hide"); e.classList.toggle("pv-hide", on === false); if(on !== false && was) pop(e); };   // (only what was hidden pops in - an equation already up never blinks when the line changes; as File6, user 2026-11-20)
  /* the lateral buzz of the FLN kit (recipes 11/20): +-9px decaying, .4s, on `translate` */
  /* the decks' idle cue ("if idle, pulsate again"): the pulse restarts from its start, with the nudge chime - no hand
     (user 2026-10-15: match the decks; their hand nudges are only the answer counter's and the ghost drags) */
  function repulse(el){ if(!el) return; el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse"); try{ sfxNudge(); }catch(e){} }
  function shake(el, amp){ if(!el || reduce()) return; const a = amp || 9;
    el.animate([{ translate: "0 0" }, { translate: -a + "px 0" }, { translate: a + "px 0" }, { translate: -a * .67 + "px 0" },
                { translate: a * .67 + "px 0" }, { translate: "0 0" }], { duration: 400, easing: "ease-in-out" }); }
  /* the kit's hint glow (recipe 12): a green ring, three soft pulses */
  function softGlow(el){
    if(!el) return null;
    const own = getComputedStyle(el).boxShadow, b = own && own !== "none" ? own + ", " : "";
    return el.animate([{ boxShadow: b + "0 0 0 0 rgba(0,177,50,0), 0 0 0 0 rgba(0,177,50,0)" },
                       { boxShadow: b + "0 0 0 8px rgba(0,177,50,.32), 0 10px 26px rgba(0,177,50,.34)" },
                       { boxShadow: b + "0 0 0 0 rgba(0,177,50,0), 0 0 0 0 rgba(0,177,50,0)" }],
                      { duration: 1100, iterations: reduce() ? 1 : 3, easing: "ease-in-out" });
  }

  /* ---- the scene: absolute, stage px, 0,0 = the stage's top-left. Only its children take pointer events. ---- */
  function scene(host){
    host.style.position = "relative";
    const sc = add(host, "div", "pv-stage");
    /* the host's place in the stage from the LAYOUT (offsetLeft / offsetTop up to the stage), not from the screen: a page
       that mounts while it slides in (the q-in between two questions: shifted and a little smaller on its first frame) was
       measured off by its animation, and everything on it stood ~8px left and ~20px high (user 2026-10-24: "P2 is not the
       same as P1"). The screen measure stays as the fallback when the stage is not in the host's offsetParent chain. */
    const stage = $("stage"); let x = 0, y = 0, e = host;
    while(e && e !== stage){ x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    if(e !== stage){ const st = stage.getBoundingClientRect(), hr = host.getBoundingClientRect(), k = kNow(); x = (hr.left - st.left) / k; y = (hr.top - st.top) / k; }
    sc.style.left = px(-x); sc.style.top = px(-y);
    const card = host.closest(".tut-card"); if(card) card.classList.add("tc-pv");
    return sc;
  }

  /* ---- a slide's run context: alive / guard, its VO (one role at a time), cued VO, waits ----
     say(role): the slide's clip for that role (silent beat when it has none); cue(role, [[fraction, fn], ...]): the
     same, with each fn fired when the clip reaches that fraction of its length (in sync with the VO). A slide that
     is left throws C.STOP out of every await, so its run simply ends. */
  function ctx(slide, sc){
    const STOP = {};
    const mtok = _mountTok;   // (user 2026-12-09: a page asked for after this one kills it at once - mountSlide)
    const C = { slide, sc, STOP, cur: null,
      alive: ()=> CARD.slides[state.idx] === slide && sc.isConnected && mtok === _mountTok,
      guard(){ if(!C.alive()) throw STOP; },
      has: role => !!audioFor(slide, role),
      /* user 2026-10-28: "शाबाश" only for a first-try right answer - after a wrong one (C.late, set by mcq / numpad) the
         "correct" line is its "correct_late" twin, the same words without it */
      late: false,
      right: role => role === "correct" && C.late && audioFor(slide, "correct_late") ? "correct_late" : role,
      wait: ms => wait(ms).then(()=> C.guard()),
      say(role){ return C.cue(role, []); },
      cue(role, cues, o){
        cues = (cues || []).filter(p => typeof p[0] === "number" && isFinite(p[0])).sort((p, q)=> p[0] - q[0]);   // (a cue the card has no time for is left out - it would hold back every cue after it)
        let i = 0; const fireTo = f =>{ while(i < cues.length && cues[i][0] <= f){ try{ cues[i][1](); }catch(e){ console.error(e); } i++; } };
        role = C.right(role);
        return new Promise(res =>{
          if(!C.alive()) return res();
          const src = audioFor(slide, role);
          /* (round 21, row 2) o.idle - an idle reminder: only the line's last sentence (CARD.assets.audio_last[clip]: where it starts,
             s); the cues before it are passed over, the rest fire as usual */
          const id = src && o && o.idle ? (src.split("/").pop() || "").replace(/\.[^.]+$/, "") : "";
          const from = id && CARD.assets && CARD.assets.audio_last ? +CARD.assets.audio_last[id] || 0 : 0;
          let skipped = !from;
          const skip = d =>{ if(skipped || !(d > 0)) return; skipped = true; const f0 = from / d - .01; while(i < cues.length && cues[i][0] < f0) i++; };
          if(src) C.cur = role;
          if(!from) fireTo(0);
          if(!src){ const t0 = performance.now(); const tick = ()=>{ if(!C.alive()) return res(); const f = (performance.now() - t0) / 700;
              fireTo(f); if(f >= 1) res(); else requestAnimationFrame(tick); }; if(cues.length) requestAnimationFrame(tick); else res(); return; }
          let raf = 0;
          const tick = ()=>{ if(!C.alive()) return; const d = voEl.duration;
            if(isFinite(d) && d > 0 && srcOf(voEl) === src){ if(!skipped && voEl.currentTime >= from - .05) skip(d); if(skipped) fireTo(voEl.currentTime / d); }
            raf = requestAnimationFrame(tick); };
          play(src, ()=>{ cancelAnimationFrame(raf); skip(voEl.duration); if(C.alive()) fireTo(1); res(); }, mtok, from);
          raf = requestAnimationFrame(tick);
        }).then(()=> C.guard());
      },
      sayNum(n){ C.guard(); return new Promise(r => play("assets/voiceover/vo_num_" + n + "." + AUDIO_EXT, r, mtok)).then(()=> C.guard()); }
    };
    return C;
  }
  /* [QA BUG_09 / 04 / 07] the page's own flow is "talking" while it runs (C.seq); the child-input steps (build, take away,
     cards, keypad) put themselves in C.waits while they wait for the child - see pvSpeaker */
  const run = (C, fn)=>{ C.seq = true;
    return fn().catch(e =>{ if(e !== C.STOP) console.error("[pv]", e); }).finally(()=>{ C.seq = false; }); };

  /* ---- blocks: a rod (kind "t", size = its height) or a cube (kind "o", size = its side) ---- */
  function block(sc, kind, x, y, size){
    const e = add(sc, "img", "pv-blk pv-" + (kind === "t" ? "rod" : "cube"));
    e.src = kind === "t" ? ROD.src : CUBE.src; e.alt = ""; e.draggable = false;
    const w = kind === "t" ? size / ROD.ar : size, h = kind === "t" ? size : size * CUBE.ar;
    e.style.width = px(w); e.style.height = px(h); e._w = w; e._h = h; e._kind = kind;
    setXY(e, x, y); return e;
  }
  /* move an element (a block, a card, the hand) along a gentle arc or straight; resolves when it is there */
  function glide(e, to, ms, arc){
    return new Promise(res =>{
      /* (user build 4: "jittery") a glide that is cut short hands over from where the element IS, not from where it set out */
      if(e._gl){ const old = e._gl, tr = ()=> ((getComputedStyle(e).translate || "") + " 0 0").split(" ").map(v => parseFloat(v) || 0);
        e._gl = null; const t1 = tr(); old.oncancel = old.onfinish = null; old.cancel(); const t0 = tr();   // (t0: its own resting translate, if any)
        setXY(e, e._x + t1[0] - t0[0], e._y + t1[1] - t0[1]); e.classList.remove("moving"); if(old._res) old._res(); }
      const from = xy(e), dx = to.x - from.x, dy = to.y - from.y;
      if(reduce() || ms <= 0 || (Math.abs(dx) < .5 && Math.abs(dy) < .5)){ setXY(e, to.x, to.y); res(); return; }
      const up = arc ? -Math.min(typeof arc === "number" ? arc : 90, 24 + Math.hypot(dx, dy) * 0.18) : 0;   // (a number: the most it may rise - build 4, kept inside the card)
      e.classList.add("moving");
      const a = e.animate([{ translate: "0px 0px" }, { translate: dx / 2 + "px " + (dy / 2 + up) + "px", offset: .5 }, { translate: dx + "px " + dy + "px" }],
                          { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
      e._gl = a; a._res = res;
      /* fill holds the end until the new place is written - then the two swap in one go, no frame back at the start */
      const done = ()=>{ a.onfinish = a.oncancel = null; if(e._gl !== a) return res(); e._gl = null; setXY(e, to.x, to.y); a.cancel(); e.classList.remove("moving"); res(); };
      a.onfinish = done; a.oncancel = done;
    });
  }
  const shift = (e, dx, dy, ms)=> glide(e, { x: e._x + dx, y: e._y + dy }, ms, false);

  /* ---- the demonstrating hand (the engine's nudge-hand art; its fingertip is NH.TIP_X / TIP_Y of its 86x108 box) ---- */
  /* (MT03A01_L02_S07 round 37, point 2: "t1 to t3, hand nudge is getting cut") on the tutorial card the scene layer is clipped to the
     card's inside (user build 4) - Swiftee's hand on a + box under the table reached past its bottom edge and was cut. The hand goes
     in an unclipped twin of the scene layer (same place, same size), so it shows whole */
  const freeLayer = sc =>{ if(!sc.closest(".tut-card") || !sc.parentElement) return sc;
    if(!sc._free || !sc._free.isConnected){ const f = add(sc.parentElement, "div", "pv-stage pv-free"); f.style.left = sc.style.left; f.style.top = sc.style.top; sc._free = f; }
    return sc._free; };
  function hand(sc){
    const el = add(freeLayer(sc), "img", "pv-hand"); el.src = "assets/nudge_hand_new.svg"; el.alt = "";
    const at = p =>({ x: p.x - NH.TIP_X, y: p.y - NH.TIP_Y });
    return { el,
      on(p){ setXY(el, at(p).x, at(p).y); el.classList.add("on"); },
      off(){ el.classList.remove("on", "press"); },
      to(p, ms){ return glide(el, at(p), ms == null ? 420 : ms, false); },
      async tap(p){ if(!el.classList.contains("on")) this.on({ x: p.x + 40, y: p.y + 60 }); await this.to(p, 380);
        el.classList.add("press"); await wait(150); el.classList.remove("press"); await wait(90); } };
  }
  const centre = (e, sc)=>{ const r = e.getBoundingClientRect(), s = sc.getBoundingClientRect(), k = kNow();
    return { x: (r.left - s.left + r.width / 2) / k, y: (r.top - s.top + r.height / 2) / k }; };

  /* ---- numbers: each digit its own span (tens .pv-dt, ones .pv-do) so the VO can light the digit it names ---- */
  function numHTML(n){
    const s = String(n);
    if(s.length === 2) return '<span class="pv-d pv-dt">' + s[0] + '</span><span class="pv-d pv-do">' + s[1] + '</span>';
    if(s.length === 1) return '<span class="pv-d pv-do">' + s + '</span>';
    return '<span class="pv-d">' + s + '</span>';
  }
  function numCard(sc, n, cx, y, h, cls){
    const e = add(sc, "div", "pv-num " + (cls || ""), "height:" + px(h) + ";font-size:" + px(h * .7) + ";min-width:" + px(h * 1.55) + ";border-radius:" + px(h * .28));
    e.innerHTML = n == null ? "?" : numHTML(n); setXY(e, cx, y); e._n = n; return e;
  }
  /* (user 2026-11-20, as File6: the ones digit stayed lit to the end of its line - 1.6s against the tens' 1.1s) a digit lit with ms
     goes off by itself after ms; an explicit off still turns it off at once */
  const lightDigit = (card, which, on, ms)=>{ if(!card) return; const d = card.querySelector(which === "t" ? ".pv-dt" : ".pv-do");
    if(!d) return; clearTimeout(d._hlT); d.classList.toggle(which === "t" ? "hl-t" : "hl-o", on !== false);
    if(on !== false && ms) d._hlT = setTimeout(()=> d.classList.remove(which === "t" ? "hl-t" : "hl-o"), ms); };
  /* the equation row "a + b = ?" (one flex row, centred on cx) */
  /* ---- a dotted outline (the ten's ring, the drop target) with ONE dot missing: the gap travels round the shape a dot at a
     time while the dots stay put (review 2026-10-14). An SVG rect over the box: w x h its size, sw the line, r the corner,
     dash / gap the dot and space in px; one more than "dash" is left out so the pattern goes exactly round. ---- */
  /* still: an even dotted line that does not move - no missing dot, no travel (S02's ten-frame ring, user 2026-10-27) */
  function dashBox(el, w, h, sw, r, dash, gap, still){
    const NS = "http://www.w3.org/2000/svg", i = sw / 2, iw = w - sw, ih = h - sw, rr = Math.max(0, Math.min(r - i, iw / 2, ih / 2));
    const per = 2 * (iw + ih) - 8 * rr + 2 * Math.PI * rr, n = Math.max(6, Math.round(per / (dash + gap)));
    const d = 10 * dash / (dash + gap), g = 10 - d, pat = [];
    for(let k = 0; k < n - (still ? 0 : 2); k++) pat.push(d, g);
    if(!still) pat.push(d, g + d + g);                              // the missing dot
    const svg = document.createElementNS(NS, "svg"), rc = document.createElementNS(NS, "rect");
    svg.setAttribute("class", "pv-dash"); svg.setAttribute("width", w); svg.setAttribute("height", h);
    [["x", i], ["y", i], ["width", iw], ["height", ih], ["rx", rr], ["pathLength", n * 10], ["stroke-dasharray", pat.map(v => +v.toFixed(3)).join(" ")]]
      .forEach(([k, v])=> rc.setAttribute(k, v));
    svg.appendChild(rc); el.appendChild(svg);
    if(!reduce() && !still) rc.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -n * 10 }],
                             { duration: n * 85, iterations: Infinity, easing: "steps(" + n + ")" });
    return svg;
  }
  /* (op: the sign, "+" by default - this lesson's "−") */
  function equation(sc, a, b, cx, y, h, op){
    const row = add(sc, "div", "pv-eq", "height:" + px(h) + ";--h:" + px(h));
    const box = (n, cls)=>{ const e = add(row, "div", "pv-num " + cls, "height:" + px(h) + ";font-size:" + px(h * .7) + ";min-width:" + px(h * 1.55) + ";border-radius:" + px(h * .28) + ";position:relative");
      e.innerHTML = n == null ? "?" : numHTML(n); return e; };
    const sym = t =>{ const e = add(row, "span", "pv-op", "font-size:" + px(h * .78)); e.textContent = t; return e; };
    const E = { el: row, a: box(a, "pv-ea"), op: sym(op || "+"), b: box(b, "pv-eb"), eq: sym("="), q: box(null, "pv-q") }; E.plus = E.op;
    E.fill = n =>{ E.q.innerHTML = numHTML(n); E.q.classList.add("filled"); pop(E.q); };
    setXY(row, cx, y); return E;
  }
  /* the equation spread out (the sibling's number-pad page): each part placed by its own centre - xs { a, op, b, eq, q } */
  function spreadEq(sc, a, b, op, xs, y, h){
    const sym = (t, x)=>{ const e = add(sc, "div", "pv-op pv-sym", "font-size:" + px(h * .73)); e.textContent = t; setXY(e, x, y + h / 2 - h * .35); return e; };
    const E = { a: numCard(sc, a, xs.a, y, h, "pv-ea"), op: sym(op || "+", xs.op), b: numCard(sc, b, xs.b, y, h, "pv-eb"), eq: sym("=", xs.eq), q: numCard(sc, null, xs.q, y, h, "pv-q") };
    E.plus = E.op; E.spread = true;
    E.fill = n =>{ E.q.innerHTML = numHTML(n); E.q.classList.add("filled"); pop(E.q); };
    return E;
  }
  /* ---- one person of a story page: the round portrait and the name under it ---- */
  function person(sc, who, name, cx, y, size){
    const list = Array.isArray(who) ? who : [who];
    const e = add(sc, "div", "pv-person", "width:" + px(size * (list.length > 1 ? 1.55 : 1)));
    e.innerHTML = '<div class="pv-avs">' + list.map((w, i)=> '<img class="pv-av" alt="" src="' + pvChar(w) + '" style="width:' +
      px(list.length > 1 ? size * .82 : size) + (i ? ';margin-left:' + px(-size * .2) : '') + '">').join("") + '</div>' +
      (name ? '<div class="pv-name">' + name + '</div>' : "");
    setXY(e, cx, y); return e;
  }

  return { reduce, px, wait, ROD, CUBE, FIT, dashBox, kNow, add, setXY, xy, knock, pop, show, shake, repulse, softGlow, scene, ctx, run, block, glide, shift,
           hand, centre, numHTML, numCard, lightDigit, equation, spreadEq, person };
})();

/* ---- [pv kit] the place-value table, block groups, moving blocks between tables, making a ten ---- */
Object.assign(PVK, (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop, ROD, CUBE } = K;
  /* a दहाई | इकाई table. o: { cx, y, cube (a cube's side - a rod is ten of them, as wide as one), tensMax (rod places the column is wide for),
     tensFinal (the rods it will hold - they stand centred in their column), onesMax (cube places: rows of 5, the
     first two rows a ten-frame) }. Blocks are NOT children of the table: they are scene elements standing on its
     places, so they can fly from one table to another. T.rods / T.cubes = what stands on it now, in place order. */
  function table(sc, o){
    /* Q: the table's layout size; G: its blocks - o.blk (each screen's layout sets it as big as its room allows, review
       2026-10-14 "make the cubes look bigger"), else core FIT of Q. o.pad: the inner margin (tight screens trim it) */
    const Q = o.cube, G = o.blk || Q * K.FIT;
    const g = Math.max(4, Math.round(Q * .2)), rW = G, rH = G * ROD.ar, rg = Math.max(6, Math.round(rW * .5));
    const pad = o.pad != null ? o.pad : Math.round(Q * .45) + 4, head = Math.round(Q * .55 + 30), cH = G * CUBE.ar;   // (+8: room for bigger words, user 2026-10-22)
    const rows = Math.max(2, Math.ceil((o.onesMax || 9) / 5)), tSlots = Math.max(o.tensMax || 5, 3);
    /* the two columns are always the same width: the wider one's need sets both (blocks centre in their column) */
    /* a table that can reach ten ones keeps a rod lane at the right of its इकाई column: the new ten forms there,
       inside the table, and waits there until it is put in the tens column */
    const lane = (o.onesMax || 9) >= 10 ? rW + 2 * g : 0;
    const onesNeed = 5 * G + 4 * g + lane + 2 * pad, colW = Math.max(onesNeed, tSlots * rW + (tSlots - 1) * rg + 2 * pad);
    const onesW = colW, tensW = colW, onesIn = (colW - onesNeed) / 2;
    /* rows after the first two (the ten-frame) stand TF lower, so they clear its dashed ring (review 2026-10-14) */
    const TF = 12, rowsH = r => r ? r * cH + (r - 1) * g + (r > 2 ? TF : 0) : 0;
    const inH = Math.max(rH, rowsH(rows)), H = head + inH + 2 * pad, W = tensW + onesW;
    const x = o.cx - W / 2, y = o.y, fs = Math.round(head * .6);
    const el = add(sc, "div", "pv-table", "width:" + px(W) + ";height:" + px(H) + ";--head:" + px(head));
    el.innerHTML = '<div class="pv-th pv-th-t" style="width:' + px(tensW) + ';height:' + px(head) + ';font-size:' + px(fs) + '">दहाई</div>' +
                   '<div class="pv-th pv-th-o" style="left:' + px(tensW) + ';right:0;height:' + px(head) + ';font-size:' + px(fs) + '">इकाई</div>' +
                   '<i class="pv-div" style="left:' + px(tensW - 1.5) + '"></i>';
    setXY(el, x, y);
    const T = { sc, el, x, y, W, H, G, g, rH, rW, rg, pad, head, inH, tensW, onesW, cH, rods: [], cubes: [], ghosts: [], extra: [],
                th: el.querySelector(".pv-th-t"), oh: el.querySelector(".pv-th-o") };
    /* every group stands in the CENTRE of its column (review 2026-10-14), for the blocks there NOW (n, default the list's
       length): the rods side by side; the cubes in rows of five (the first two a ten-frame); a new ten waiting in the
       इकाई column (T.laneRod) stands left of its cubes, the two centred together. T.relayout() re-centres after a change. */
    T.tensXY = (j, n)=>{ n = Math.max(n == null ? T.rods.length : n, j + 1, 1); const grp = n * rW + (n - 1) * rg;
      return { x: T.x + (tensW - grp) / 2 + j * (rW + rg), y: T.y + head + pad + (inH - rH) / 2 }; };
    T.onesBox = (n, rod)=>{ const cols = Math.min(n, 5), rows = Math.ceil(n / 5), bw = cols ? cols * G + (cols - 1) * g : 0,
      bh = rowsH(rows), gap = rod && n ? Math.max(10, 2 * g) : 0, tw = (rod ? rW : 0) + gap + bw,
      x0 = T.x + tensW + (onesW - tw) / 2, top = T.y + head + pad;
      return { rx: x0, ry: top + (inH - rH) / 2, cx: x0 + (rod ? rW + gap : 0), cy: top + (inH - bh) / 2 }; };
    T.onesXY = (i, n)=>{ const b = T.onesBox(Math.max(n == null ? T.cubes.length : n, i + 1), !!T.laneRod);
      const r = Math.floor(i / 5); return { x: b.cx + (i % 5) * (G + g), y: b.cy + r * (cH + g) + (r >= 2 ? TF : 0) }; };
    T.laneRod = null;
    T.slot = (kind, i, n)=> kind === "t" ? T.tensXY(i, n) : T.onesXY(i, n);
    /* glide every block not in flight to its centred place (one in flight re-settles when it lands) */
    T.relayout = (ms, skip, settling)=>{ ms = ms == null ? 320 : ms; const go = (b, p)=>{ if(b !== skip && !b._gl) glide(b, p, ms, false); };
      T.rods.forEach((b, j)=> go(b, T.tensXY(j))); T.cubes.forEach((b, i)=> go(b, T.onesXY(i)));
      if(T.laneRod){ const q = T.onesBox(T.cubes.length, true); go(T.laneRod, { x: q.rx, y: q.ry }); }
      /* blocks added quickly one after another were in flight just now: once things are still, settle them all */
      if(!settling){ clearTimeout(T._settle); T._settle = setTimeout(function again(){ if(!T.el.isConnected) return;
        if([...T.rods, ...T.cubes].some(b => b._gl)){ T._settle = setTimeout(again, 120); return; } T.relayout(220, null, true); }, ms + 80); } };
    T.list = kind => kind === "t" ? T.rods : T.cubes;
    /* a new block on the next place of its column, popping in */
    T.addBlock = (kind, quiet)=>{ if(!quiet) PVSFX.appear(); const list = T.list(kind), p = T.slot(kind, list.length, list.length + 1);   // (quiet: a + tap - its own sound)
      const b = K.block(sc, kind, p.x, p.y, kind === "t" ? rH : G); list.push(b); pop(b); T.relayout(260, b); return b; };
    /* the number built "one by one" (deck: "Show the PV tables with the numbers built using blocks one by one") */
    T.fill = async (n, step)=>{ const t = Math.floor(n / 10), u = n % 10;
      for(let j = 0; j < t; j++){ T.addBlock("t"); await wait(step == null ? 110 : step); }
      for(let i = 0; i < u; i++){ T.addBlock("o"); await wait(step == null ? 90 : step * .8); } };
    /* the column digits under the table (the place value written out): tens green, ones orange */
    T.digits = (tens, ones)=>{
      T.extra.filter(e => e.classList.contains("pv-dig")).forEach(e => e.remove());
      const mk = (cls, v, cx)=>{ const d = add(sc, "div", "pv-dig " + cls); d.textContent = String(v); setXY(d, cx, T.y + H); T.extra.push(d); pop(d); return d; };
      return { t: mk("pv-dig-t", tens, T.x + tensW / 2), o: mk("pv-dig-o", ones, T.x + tensW + onesW / 2) };
    };
    T.lightHead = (which, on)=> (which === "t" ? T.th : T.oh).classList.toggle("hl", on !== false);
    /* the whole table with everything standing on it (blocks, digits, its number card) */
    T.all = ()=> [T.el, ...T.rods, ...T.cubes, ...T.extra];
    T.move = (dx, dy, ms)=>{ if(ms && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) PVSFX.move(); T.x += dx; T.y += dy; return Promise.all(T.all().map(e => K.shift(e, dx, dy, ms))); };
    T.fade = ()=>{ [...T.all(), ...T.ghosts].forEach(e => e.classList.add("pv-gone")); };
    return T;
  }
  /* (user build 4: "table feels resetting sometimes") a table already up never pops again */
  const showTable = (T, on)=>{ const was = T.el.classList.contains("pv-hide"); T.el.classList.toggle("pv-hide", on === false); if(on !== false && was) pop(T.el); };

  /* a block flies from table A to the next place of its column in table S; a grey copy stays where it was
     (deck: "each tapped block moves to the sum card, leaving a greyed-out image behind") */
  function transfer(b, A, S, ms){
    const list = A.list(b._kind), i = list.indexOf(b); if(i >= 0) list.splice(i, 1);
    b.classList.remove("pv-tap", "pulse", "hl");
    const gh = b.cloneNode(false); gh.className = "pv-blk pv-ghost pv-" + (b._kind === "t" ? "rod" : "cube");
    setXY(gh, b._x, b._y); A.sc.insertBefore(gh, b); A.ghosts.push(gh);
    const dest = S.list(b._kind), p = S.slot(b._kind, dest.length, dest.length + 1); dest.push(b);
    b.style.zIndex = 30; S.relayout(ms == null ? 620 : ms, b);
    PVSFX.block();                                                           // (Ananya's block sound as it goes - no knock on landing, user 2026-12-03)
    return glide(b, p, ms == null ? 620 : ms, true).then(()=>{ b.style.zIndex = ""; S.relayout(220); });
  }
  /* highlight a set one after another (the VO naming them) */
  /* a new ten blinks twice as it forms; .pv-new then goes, or the blink would play again whenever a later highlight
     (.hl, a sweep) ends and hands the animation back to it (user 2026-10-14: "the last green stick was blinking") */
  function newTen(rod){ rod.classList.add("pv-new");
    const off = ()=> rod.classList.remove("pv-new");
    rod.addEventListener("animationend", e =>{ if(e.animationName === "pvInnerBlink") off(); });
    setTimeout(off, 2500); }
  function sweep(list, step){ (list || []).forEach((e, i)=> setTimeout(()=>{ if(!e.isConnected) return;
    e.classList.remove("hl"); void e.offsetWidth; e.classList.add("hl"); setTimeout(()=> e.classList.remove("hl"), 1900); }, i * (step == null ? 110 : step))); }
  /* the dashed ring round the first ten cubes of a table (the ten-frame's two rows) */
  function ring(T, on){
    if(!T._ring){ const w = 5 * T.G + 4 * T.g + 14, h = 2 * T.cH + T.g + 14;
      T._ring = add(T.sc, "div", "pv-ring pv-hide", "width:" + px(w) + ";height:" + px(h)); K.dashBox(T._ring, w, h, 4, 14, 11, 8, true);
      T.extra.push(T._ring); }
    if(on !== false){ const p = T.onesXY(0); setXY(T._ring, p.x - 7, p.y - 7); }      // round the first ten where they stand now
    T._ring.classList.toggle("pv-hide", on === false);                                 // (no pop, no moving dots - user 2026-10-27)
    return T._ring;
  }
  /* MAKE A TEN: the first ten cubes of table S stack into one column in their इकाई column - left of the cubes left over, the
     two centred together - (each one on its place in the rod - a rod is ten cubes), and become ONE rod (a "new ten", glowing); the cubes left over move up to the first places.
     Resolves with that rod - not yet in S.rods: it waits in the lane until it is put in the tens column. */
  async function makeTen(S){
    const ten = S.cubes.slice(0, 10), rest = S.cubes.slice(10);
    S.cubes = rest; S.laneRod = ten[9];                               // (a stand-in until the rod is made: the layout leaves its place)
    const q = S.onesBox(rest.length, true), rx = q.rx, ry = q.ry, sc = S.sc;
    rest.forEach((c, i)=> glide(c, S.onesXY(i), 560, false));
    const unit = S.G * CUBE.pitch;                                 // one cube's step = one tenth of the rod
    ring(S, false);
    await Promise.all(ten.map((c, j)=> wait(j * 45).then(()=>{
      c.style.zIndex = 30;
      return glide(c, { x: rx, y: ry + (9 - j) * unit }, 560, true);
    })));
    await wait(140);
    const rod = K.block(sc, "t", rx, ry, S.rH); newTen(rod); pop(rod);
    ten.forEach(c =>{ c.classList.add("pv-gone"); setTimeout(()=> c.remove(), 400); });
    try{ playSfxFile("sfx_correct", 0.5); }catch(e){}
    S.laneRod = rod;
    await wait(420);
    return rod;
  }
  /* a person's blocks on a story page: the rods side by side, then the cubes in columns of five, bottom-aligned.
     g.add(blocks) re-lays a set of blocks (another group's, flying in) into this group's places */
  function group(sc, n, cx, bottom, H, gap){
    const G = { sc, n, cx, bottom, H, rods: [], cubes: [] };
    const rW = H / ROD.ar, cs = rW, cH = cs * CUBE.ar, fH = cs * CUBE.pitch;   // a cube = one of the rod's ten
    /* the cubes stack like the rod's (each one's top face under the next one), so five of them are half a rod */
    G.layout = (t, u)=>{ const cols = Math.ceil(u / 5), rw = t ? t * rW + (t - 1) * 5 : 0, cw = cols ? cols * cs + (cols - 1) * 3 : 0;
      const W = rw + (t && cols ? 10 : 0) + cw, x0 = cx - W / 2, cx0 = x0 + rw + (t && cols ? 10 : 0);
      return { rod: j =>({ x: x0 + j * (rW + 5), y: bottom - H }), cube: i =>({ x: cx0 + Math.floor(i / 5) * (cs + 3), y: bottom - cH - (i % 5) * (gap != null ? cH + gap : fH) }) }; };   // (gap: each cube apart, else stacked like the rod's)
    G.make = ()=>{ const t = Math.floor(n / 10), u = n % 10, L = G.layout(t, u);
      for(let j = 0; j < t; j++){ const p = L.rod(j); G.rods.push(K.block(sc, "t", p.x, p.y, H)); }
      for(let i = 0; i < u; i++){ const p = L.cube(i); G.cubes.push(K.block(sc, "o", p.x, p.y, cs)); } return G; };
    G.all = ()=> [...G.rods, ...G.cubes];
    G.cs = cs; G.rW = rW;
    return G;
  }
  return { table, showTable, transfer, newTen, sweep, ring, makeTen, group };
})());

/* ---- [pv kit] what the child does: add blocks with the + buttons, tap blocks across into the sum table, make a
   ten and drag it to the tens column; and the same moves played by the game (Swifty's demo, the hints) ---- */
Object.assign(PVK, (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop, shake } = K;
  const idleMs = ()=> IDLE_MS;

  /* the two source buttons under a table being built: [rod +] (दहाई) and [cube +] (इकाई); centred on mid (stage x)
     when given - the screen's centre, review 2026-10-14 - else under the table */
  function sources(sc, T, y, mid){
    const mk = (kind, cx)=>{ const b = add(sc, "button", "pv-src pv-hide"); b.type = "button";
      b.innerHTML = '<img alt="" src="' + (kind === "t" ? K.ROD.src : K.CUBE.src) + '"><span class="pv-plus">+</span>';
      b.setAttribute("aria-label", kind === "t" ? "दहाई" : "इकाई"); setXY(b, cx, y); b._kind = kind; return b; };
    const cx = mid != null ? mid : T.x + T.W / 2, S = { t: mk("t", cx - 74), o: mk("o", cx + 74) };
    S.show = on =>{ K.show(S.t, on); K.show(S.o, on); };
    S.remove = ()=>{ S.t.remove(); S.o.remove(); };
    return S;
  }
  /* the child adds n blocks of one kind with its + button: it pulses, each tap adds one, it switches off at n.
     Idle 7s: it pulses again (the decks: "if idle after 1 tap, pulsate again"). */
  function childAdd(C, btn, T, n, kind){
    return new Promise(res =>{
      if(!n) return res();
      let got = 0, idleT = 0;
      btn.classList.remove("off"); btn.classList.add("pulse");
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || got >= n) return; K.repulse(btn); arm(); }, idleMs()); };
      btn.onclick = ()=>{
        if(!C.alive() || got >= n) return;
        stopNudge(); got++; T.addBlock(kind); K.knock();
        GameBus.emit("pv_block_added", { slide_id: C.slide.id, kind, count: got });
        if(got >= n){ clearTimeout(idleT); btn.onclick = null; btn.classList.remove("pulse"); btn.classList.add("off"); setTimeout(res, 380); }
        else arm();
      };
      arm();
    });
  }
  /* Swifty's hand taps a + button n times (the deck: "Swiftee adds 2 rods by tapping on plus") */
  async function demoAdd(C, H, btn, T, n, kind){
    for(let j = 0; j < n; j++){
      await H.tap(K.centre(btn.querySelector(".pv-plus"), C.sc)); C.guard();
      T.addBlock(kind); K.knock(); await C.wait(260);
    }
  }
  /* the child taps blocks of one kind (or any kind, kind null) in the addend tables: each flies to the sum table.
     Resolves when none are left. Other blocks are not tappable meanwhile. Idle 7s: they pulse + the hand. */
  function tapAcross(C, from, S, kind){
    return new Promise(res =>{
      const pool = ()=> from.flatMap(T => kind ? T.list(kind) : [...T.rods, ...T.cubes]);
      if(!pool().length) return res();
      let flying = 0, idleT = 0, fin = false, saying = false;
      const done = ()=>{ if(fin || pool().length || flying) return; fin = true; clearTimeout(idleT); res(); };
      /* the decks: "pulsate the blocks until all are tapped"; and the line for the kind to tap - "इकाई पर टैप करके जोड़िए।"
         (SME 2026-10-30: a VO after 7s of inactivity, by the pending step) */
      const tapLine = kind && C.has("tap_" + kind) ? "tap_" + kind : null;
      /* (lead review 2026-11-27: "jahan bhi pulsate kar rahe hain … hand nudge bhi ayega", every page) the hand on a block to
         tap while they pulse: as the step starts, on the next one after each tap, and again with the idle pulse */
      const handOn = ()=>{ if(C.alive() && !fin && pool()[0]) placeNudge(pool()[0]); };
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin) return;
        pool().forEach(b => K.repulse(b)); handOn();
        if(tapLine && !saying){ saying = true; C.say(tapLine).then(()=>{ saying = false; if(!fin) arm(); }, ()=>{}); return; }
        arm(); }, idleMs()); };
      from.forEach(T => [...T.rods, ...T.cubes].forEach(b =>{
        if(kind && b._kind !== kind) return;
        b.classList.add("pv-tap");
        b.onclick = ()=>{
          if(!C.alive() || !b.classList.contains("pv-tap")) return;
          stopNudge(); b.onclick = null; flying++;
          pool().forEach(x => x.classList.remove("pulse"));
          const A = from.find(T => T.list(b._kind).includes(b));
          K.transfer(b, A, S).then(()=>{ flying--; GameBus.emit("pv_block_moved", { slide_id: C.slide.id, kind: b._kind }); done(); });
          setTimeout(handOn, 400); arm();
        };
      }));
      from.forEach(T => T.list(kind || "t").forEach(b => b.classList.add("pulse")));
      if(!kind) from.forEach(T => T.cubes.forEach(b => b.classList.add("pulse")));
      arm(); setTimeout(handOn, 350);
    });
  }
  /* Swifty's hand taps every block of one kind across, one after another (PV_DEMO auto) */
  async function demoAcross(C, H, from, S, kind){
    for(const T of from) for(const b of T.list(kind).slice()){
      await H.tap(K.centre(b, C.sc)); C.guard();
      K.transfer(b, T, S); GameBus.emit("pv_block_moved", { slide_id: C.slide.id, kind });
      await C.wait(380); C.guard();
    }
    await C.wait(400);
  }
  /* the game moves every block across by itself (a hint, or the S02 story): ones first, the ten made if the ones
     reach ten, then the tens */
  async function autoMerge(C, from, S, opt){
    opt = opt || {};
    for(const T of from) for(const b of T.cubes.slice()){ K.transfer(b, T, S, 520); await C.wait(opt.step || 150); }
    await C.wait(560);
    if(S.cubes.length >= 10){
      K.ring(S, true); await C.wait(700);
      const rod = await K.makeTen(S); C.guard();
      await C.wait(250); await putRod(S, rod);
    }
    for(const T of from) for(const b of T.rods.slice()){ K.transfer(b, T, S, 560); await C.wait(opt.step || 170); }
    await C.wait(640);
  }
  /* the new ten goes into the tens column's next place */
  function putRod(S, rod){ const p = S.tensXY(S.rods.length, S.rods.length + 1); S.rods.push(rod); S.laneRod = null; rod.classList.remove("pv-grab", "pulse", "pv-new");
    rod.style.zIndex = 30; S.relayout(620, rod); return glide(rod, p, 620, true).then(()=>{ rod.style.zIndex = ""; K.knock(); }); }

  /* the "दहाई बनाओ" button (gold, the game's button style); .off = not yet (fewer than ten ones) */
  function makeBtn(sc, x, y){ const b = add(sc, "button", "pv-make pv-hide"); b.type = "button"; b.textContent = "दहाई बनाओ"; setXY(b, x, y); return b; }

  /* the child puts the new ten into the tens column: it pulses beside the table; drag it ANYWHERE onto the table's
     दहाई side (no target box - review 2026-10-14) and it settles on its place there (or tap it). cfg: { demo: the ghost drag once at the start, idle: ms before the ghost drag
     plays by itself (0 = never), wrongs: the Drag & Drop ladder - 1st miss "फिर से सोचिए...", then the ghost } */
  function placeRod(C, rod, S, cfg){
    cfg = cfg || {};
    return new Promise(res =>{
      const sc = C.sc, j = S.rods.length, p = S.tensXY(j, j + 1);
      S.rods.forEach((b, k)=> glide(b, S.tensXY(k, j + 1), 420, false));   // the rods there make room: the new place keeps the group centred
      const home = { x: rod._x, y: rod._y }, H = K.hand(sc);
      rod.classList.add("pv-grab", "pulse");
      let misses = 0, idleT = 0, fin = false, ghosting = 0, drag = null;
      /* on the दहाई side: the rod's centre over the tens column (a little slack round it) */
      const near = (x, y)=>{ const cx = x + S.rW / 2, cy = y + S.rH / 2, m = 24;
        return cx > S.x - m && cx < S.x + S.tensW + m && cy > S.y - m && cy < S.y + S.H + m; };
      async function ghost(){
        const t = ++ghosting, g = rod.cloneNode(false); g.className = "pv-blk pv-rod pv-ghostdrag"; setXY(g, home.x, home.y); sc.appendChild(g);
        if(!cfg.noHand) H.on({ x: home.x + S.rW / 2, y: home.y + S.rH * .55 }); await wait(320);   // noHand: the ghost rod glides alone
        if(t === ghosting && !fin){ H.el.classList.add("press");
          await Promise.all([glide(g, p, 1100, true), H.to({ x: p.x + S.rW / 2, y: p.y + S.rH * .55 }, 1100)]); await wait(250); }
        g.remove(); H.off();
      }
      const arm = ()=>{ clearTimeout(idleT); if(!cfg.idle) return;
        idleT = setTimeout(()=>{ if(!C.alive() || fin || drag) return; ghost().then(arm); }, cfg.idle); };
      const finish = ()=>{ if(fin) return; fin = true; clearTimeout(idleT); ghosting++; H.off(); H.el.remove();
        S.rods.push(rod); S.laneRod = null; S.relayout(420, rod); rod.classList.remove("pv-grab", "pulse", "pv-new"); rod.onpointerdown = null;
        rod.style.zIndex = 30; glide(rod, p, 260, false).then(()=>{ rod.style.zIndex = ""; K.knock(); try{ sfxCorrect(); }catch(e){} setTimeout(res, 200); }); };
      const miss = async ()=>{ misses++; shake(rod, 7); try{ sfxWrongSoft(); }catch(e){}
        await glide(rod, home, 380, false);
        if(misses === 1 && C.has("dd_try")) await C.say("dd_try"); else { ghost(); if(C.has("place")) await C.say("place"); }
        arm(); };
      rod.onpointerdown = ev =>{
        if(fin || !C.alive() || drag) return; ev.preventDefault(); stopNudge(); clearTimeout(idleT); ghosting++;
        const k = K.kNow(); drag = { sx: ev.clientX, sy: ev.clientY, x0: rod._x, y0: rod._y, moved: 0 };
        rod.classList.add("lift"); rod.style.zIndex = 31;
        try{ rod.setPointerCapture(ev.pointerId); }catch(e){}
        const mv = e =>{ const dx = (e.clientX - drag.sx) / k, dy = (e.clientY - drag.sy) / k; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
          setXY(rod, drag.x0 + dx, drag.y0 + dy); };
        const up = ()=>{ rod.removeEventListener("pointermove", mv); rod.removeEventListener("pointerup", up); rod.removeEventListener("pointercancel", up);
          rod.classList.remove("lift"); const d = drag; drag = null;
          if(d.moved < 8 || near(rod._x, rod._y)) finish(); else miss().catch(()=>{}); };
        rod.addEventListener("pointermove", mv); rod.addEventListener("pointerup", up); rod.addEventListener("pointercancel", up);
      };
      (async ()=>{ if(cfg.say && C.has(cfg.say)) await C.say(cfg.say); if(cfg.demo && !fin) await ghost(); arm(); })().catch(()=>{});
    });
  }

  /* GUIDED merge (deck pages 6-8 / S02 7-9): the child taps ANY block across; with regrouping the दहाई बनाओ button
     (shown from the start) comes alive once the sum has ten ones; the new ten then goes to the tens column.
     Done when every block is across, the ones are fewer than ten and no ten is waiting. Idle 7s - the visual hint
     that fits: the waiting ten's ghost drag, else the live button, else the blocks pulse (+ the hand). */
  function mergeChild(C, from, S, btn, opt){
    opt = opt || {}; const point = el => K.repulse(el);   // the decks (pages 6-9): "if inactive for 7 seconds, pulsate" - no hand
    return new Promise(res =>{
      const pool = ()=> from.flatMap(T => [...T.rods, ...T.cubes]);
      let flying = 0, pending = null, idleT = 0, fin = false, making = false;
      const ready = ()=> S.cubes.length >= 10 && !pending && !making && !flying;
      const sync = ()=>{ if(!btn) return; btn.classList.toggle("off", !ready()); btn.classList.toggle("pulse", ready()); };
      const done = ()=>{ sync(); if(fin || pool().length || flying || pending || making || S.cubes.length >= 10) return; fin = true; clearTimeout(idleT); res(); };
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin) return;
        if(pending){ arm(); return; }                                   // (placeRod runs its own idle ghost)
        if(ready()){ point(btn); arm(); return; }
        pool().forEach(b => point(b)); arm(); }, idleMs()); };
      pool().forEach(b =>{
        b.classList.add("pv-tap");
        b.onclick = ()=>{
          if(!C.alive() || fin || !b.classList.contains("pv-tap")) return;
          if(pending || making){ shake(pending || b, 6); return; }
          stopNudge(); b.onclick = null; flying++;
          pool().forEach(x => x.classList.remove("pulse"));
          const A = from.find(T => T.list(b._kind).includes(b));
          K.transfer(b, A, S).then(()=>{ flying--; GameBus.emit("pv_block_moved", { slide_id: C.slide.id, kind: b._kind }); done(); });
          sync(); arm();
        };
      });
      if(btn) btn.onclick = async ()=>{
        if(!C.alive() || fin) return;
        if(!ready()){ shake(btn, 7); return; }
        stopNudge(); making = true; sync();
        K.ring(S, true); await wait(500);
        const rod = await K.makeTen(S); making = false; pending = rod; sync();
        GameBus.emit("pv_ten_made", { slide_id: C.slide.id });
        await placeRod(C, rod, S, { idle: idleMs(), noHand: true });   // the guided ghost drag: the ghost rod alone (user 2026-10-15)
        pending = null; done(); arm();
      };
      sync(); arm();
    });
  }
  return { sources, childAdd, demoAdd, tapAcross, demoAcross, autoMerge, putRod, makeBtn, placeRod, mergeChild };
})());

/* ---- [pv kit] answering: the three answer cards and the number pad. One behaviour on every answer screen, as in
   MTG2A04 (QA checklist 2026-10-05 / review 2026-10-06): a wrong card shakes with its amber rim and returns; three
   layers of help (the slide's own ladder, cfg.ladder(n)); the right card turns green, the others dim, SFX + confetti
   + Swiftie cheers + the deck's correct VO, and the answer flies into the equation's "?" ---- */
Object.assign(PVK, (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop, shake } = K;

  /* cfg: { options, answer, y, ladder: async n => (help after the n-th wrong tap), reask: role, onRight: async card =>,
     after: async => (once the correct line has played) } */
  function mcq(C, cfg){
    return new Promise(res =>{
      const slide = C.slide, sc = C.sc;
      const box = add(sc, "div", "mq-opts"); box.style.top = px(cfg.y); box.style.width = "1333px";
      /* a new order every time the page opens (user 2026-10-16: the right card was always in the same place) */
      /* user 2026-10-23: never the same order as the last visit to this page (a plain shuffle can repeat it) */
      const mix = ()=>{ const o = cfg.options.slice(); for(let i = o.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
      const seen = mcq.last || (mcq.last = {}), was = seen[slide.id];
      let opts = mix(); for(let n = 0; n < 12 && was && opts.join() === was; n++) opts = mix();
      seen[slide.id] = opts.join();
      const els = opts.map(v =>{ const o = add(box, "button", "mq-opt"); o.type = "button"; o.textContent = devNumeral(v); o._v = v; return o; });
      const right = els.find(o => o._v === cfg.answer);
      let wrong = 0, busy = true, idleT = 0, layer3 = false, over = false;
      (C.waits = C.waits || []).push({ live: ()=> !over, busy: ()=> busy });
      const M = { box, els, right,
        open(){ box.classList.add("in"); els.forEach((o, i)=> setTimeout(()=>{ if(C.alive()) sfxPop(); }, i * 120)); },   // (each option's pop as it comes in - .12s apart, as the styles - QA checklist, user 2026-11-02)
        hide(on){ box.classList.toggle("pv-hide", on !== false); },
        moveTo(y){ box.style.top = px(y); },
        ready(){ busy = false; arm(); },
        lock(){ layer3 = true; els.forEach(x =>{ if(x !== right){ x.classList.add("faded", "locked"); x.disabled = true; } });
          right.classList.add("hint-on"); K.softGlow(right); },   // highlighted + the others faded (the decks' WA3) - no hand
        /* (MT03A01_L02_S07, deck WR3: "auto-reveal, card green, answer filled, distractors disabled; no 4th try") the right card
           answers itself after the reveal line: green, the others off; no "correct" line, no confetti; the page moves on */
        win(){ return onRight(right, true); } };
      /* (user 2026-11-20, lead review as File6: "pulse animation on options") after the idle time the cards still in play breathe (slow, small - .mq-opt.idle-pulse)
         until one is tapped */
      const idlePulse = on => els.forEach(x => x.classList.toggle("idle-pulse", !!on && !x.classList.contains("locked") && !x.classList.contains("pv-gone")));
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{
        if(!C.alive() || busy || over) return;
        /* (MT03A01_L02_S07 round 22, row 2: "after 12 seconds of inactivity, we repeat the VO, I want in all the screen where we have
           options, the options will have pulse animation just like my file1") from the 1st reminder, with its line - as File1 now does */
        idlePulse(true);
        /* (MT03A01_L02_S07 round 45) cfg.idleVo(wrong): false - the pulse alone, no line (the rocket pages until the 3rd wrong try) */
        if(cfg.idleVo && !cfg.idleVo(wrong)) return;
        busy = true; const r = M.reask || cfg.reask || "ask";                    // (M.reask: the last help's line - SME 2026-12-01)
        /* (round 21, row 2) PV_IDLE: the line from its last sentence (a one-sentence line plays whole) */
        Promise.resolve(typeof r === "function" ? r(PV_IDLE) : C.cue(r, [], PV_IDLE)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
      async function onWrong(o){
        wrong++; busy = true; clearTimeout(idleT);
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0 }); }catch(e){}
        GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong });
        sfxWrongSoft(); setSwMood("tryagain");
        if(cfg.onWrong){ try{ cfg.onWrong(o, wrong); }catch(e){ console.error(e); } }   // (MT03A01_L02_S07 round 3: the bot errs)
        o.classList.add("wrong"); shake(o, 9); setTimeout(()=> o.classList.remove("wrong"), 900);
        if(cfg.amber){ o.classList.remove("pvh-amber"); void o.offsetWidth; o.classList.add("pvh-amber"); setTimeout(()=> o.classList.remove("pvh-amber"), 1000); }   // (MT03A01_L02_S07: the wrong card wiggles amber - never red)
        await C.wait(450);
        /* (QA BUG_06: Swiftee stays sad through the whole wrong-answer sequence - the hint too; back to normal after it) */
        await cfg.ladder(wrong, M);
        if(C.alive() && !over){ busy = false; setSwMood("point"); arm(); }
      }
      async function onRight(o, auto){
        if(over) return; over = true; state.locked = true; busy = true; stopNudge(); clearTimeout(idleT); idlePulse(false);
        o.classList.remove("hint-on"); o.classList.add("correct");
        if(auto){                                                        // (M.win: revealed - the distractors stay, off)
          els.forEach(x =>{ if(x !== o){ x.classList.add("faded", "locked"); x.disabled = true; } });
          try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0, revealed: true }); }catch(e){}
          recordResult(slide, false);
          GameBus.emit("mcq_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrong, latency_ms: Date.now() - state.slideStart });
          C.late = true; setSwMood("point");
          if(cfg.onRight) await cfg.onRight(o, true);
          if(cfg.after) await cfg.after(true);
          await C.wait(900);
          completeSlide(false);
          res(); return;
        }
        els.forEach(x =>{ if(x !== o) x.classList.add("pv-gone"); });   // the other two go completely as the right one goes up (review 2026-10-14)
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrong + 1, score: wrong === 0 ? 1 : 0 }); }catch(e){}
        recordResult(slide, wrong === 0);
        GameBus.emit("mcq_correct", { slide_id: slide.id, phase: slide.phase, value: wrong === 0, first_try: wrong === 0, attempts: wrong + 1, latency_ms: Date.now() - state.slideStart });
        sfxCorrect(); try{ confettiCannon(); }catch(e){} setSwMood("happy");
        C.late = wrong > 0;                                              // (no "शाबाश" after a wrong answer - ctx right())
        if(cfg.onRight) await cfg.onRight(o);
        els.forEach(x => x.classList.add("pv-gone"));   // the answer now stands in the equation: the cards below go
        await (cfg.sayCorrect ? cfg.sayCorrect() : C.say("correct"));   // (S02: "शाबाश! 53 घटा 14 बराबर 39।" - the equation lit in sync)
        if(cfg.after) await cfg.after();
        await C.wait(500);
        completeSlide(wrong === 0);
        res();
      }
      els.forEach(o => o.addEventListener("click", ()=>{
        if(busy || over || !C.alive() || o.classList.contains("locked")) return;
        stopNudge(); clearTimeout(idleT);
        idlePulse(false);   // (round 22, row 2) the pulse is the inactivity cue: a tap ends it (no pulse under the help lines or on the cards a 3rd try fades); the next reminder starts it again
        if(o === right) onRight(o).catch(()=>{}); else onWrong(o).catch(()=>{});
      }));
      C.mcq = M;
      cfg.onReady && cfg.onReady(M);
    });
  }
  /* the right card's number flies into the equation's "?" box */
  async function flyToQ(C, from, E){
    const a = K.centre(from, C.sc), b = K.centre(E.q, C.sc);
    const f = add(C.sc, "div", "pv-num pv-fly", "height:64px;font-size:44px;min-width:96px;border-radius:18px");
    f.textContent = from.textContent; setXY(f, a.x, a.y - 32);
    from.style.visibility = "hidden";   // the card itself goes up: no second box left behind (review 2026-10-14)
    await glide(f, { x: b.x, y: b.y - 32 }, 620, true);
    f.remove(); E.fill(+from.textContent);
  }

  /* the number pad (deck pages 9-10: "an answer counter below with a hand nudge. On tap, open the number pad"):
     the answer box - ONE box with a blinking typing cursor "|" (review 2026-10-14), centred on x - and beside it a 1-9 / 0
     pad with a back key and a tick: the answer is checked when the tick is tapped (review 2026-10-14).
     cfg: { answer, x (the answer box's centre), y, ladder: async n =>, onRight: async => } */
  function numpad(C, cfg){
    return new Promise(res =>{
      const slide = C.slide, sc = C.sc, digits = String(cfg.answer).split(""), N = digits.length;
      const slotW = Math.max(120, N * 30 + 60), ansW = slotW + 26;
      const x0 = cfg.x - ansW / 2;                                   // the answer box stands at the centre
      /* cfg.target (the sibling's layout, user 2026-10-22): no answer box - the child types into the equation's "?" */
      const T = cfg.target;
      const ans = T || add(sc, "div", "pv-ans"); if(!T) setXY(ans, x0, cfg.y + 40);
      const slot = T || add(ans, "div", "pv-slot pv-slot-one", "width:" + px(slotW));
      if(T) T.classList.add("pv-typein");
      /* the pad: the sibling's 3 x 4 phone pad (MTG2A01_L03_S01, user 2026-10-22) - 1-9, then back 0 tick. It is tall
         (4 rows), so it stands beside the table column (cfg.padAt), else beside the box, level with its middle */
      const pad = add(sc, "div", "pv-pad pv-pad-3 pv-hide");
      const keys = {};
      /* review 2026-10-14: a backspace ARROW (the ⌫ glyph read as a cross) and a green tick that sends the answer */
      const ICON = { "⌫": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5.5M11 5.5 4.5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                     "✓": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
      ICON["⌫"] = '<svg viewBox="0 0 40 26" aria-hidden="true"><path d="M13 2h23a2.5 2.5 0 0 1 2.5 2.5v17A2.5 2.5 0 0 1 36 24H13L2 13z" fill="#fff" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M19 8.5l9 9M28 8.5l-9 9" stroke="#E5282E" stroke-width="3.4" stroke-linecap="round"/></svg>';
      ["1","2","3","4","5","6","7","8","9","⌫","0","✓"].forEach(k =>{
        const b = add(pad, "button", "pv-key" + (k === "⌫" ? " pv-back" : k === "✓" ? " pv-ok off" : "")); b.type = "button";
        if(ICON[k]){ b.innerHTML = ICON[k]; b.setAttribute("aria-label", k === "⌫" ? "मिटाएँ" : "जाँचें"); } else b.textContent = k;
        b._k = k; keys[k] = b; });
      const ok = keys["✓"];
      /* [split] cfg.split (lead review 2026-11-27: "extract the same logic of keypad and keypad design from … File6"): File6's
         numpad (MTG2A01_L03_S01's) on the written sum's own boxes (T._boxes(), the tens box then the ones box) - the ones box
         first: it pulses, the digits-only pad opens beside it BY ITSELF (user 2026-11-27: "keypad should automatically open,
         user should not be tapping on it"), a digit fills it and the pad goes; then the tens box the same; all in: checked
         (no ⌫, no tick). 3rd layer: the pad opens with only that box's digit lit (no hand, as File6) */
      const SPLIT = !!(cfg.split && T && T._boxes);
      if(SPLIT){ pad.classList.add("pv-pad-digits"); T.classList.add("pv-split"); }
      /* the keypad never goes under the instruction band or off the screen (user 2026-11-05: "it gets hidden behind the
         instruction panel") - every placement is kept inside: below the band, above the bottom edge */
      const safe = (x, y)=>{ const sr = sc.getBoundingClientRect(), k = sr.width / (sc.offsetWidth || 1) || 1, band = document.querySelector(".prompt-band");
        const br = band && band.getClientRects().length && getComputedStyle(band).visibility !== "hidden" ? band.getBoundingClientRect() : null;
        const top = br ? (br.bottom - sr.top) / k + 12 : 12, bot = sc.offsetHeight - pad.offsetHeight - 12, right = sc.offsetWidth - pad.offsetWidth - 12;
        return { x: Math.max(12, Math.min(right, x)), y: Math.max(top, Math.min(bot, y)) }; };
      const place = (x, y, ms)=>{ const p = safe(x, y); return ms ? glide(pad, p, ms, false) : (setXY(pad, p.x, p.y), Promise.resolve()); };
      if(cfg.padAt) place(cfg.padAt.cx != null ? cfg.padAt.cx - pad.offsetWidth / 2 : cfg.padAt.x, cfg.padAt.y);
      else place(x0 + ansW + 40, cfg.y + 40 + ans.offsetHeight / 2 - pad.offsetHeight / 2);
      let typed = [], wrong = 0, busy = false, open = false, over = false, idleT = 0, guide = null, ready = false;
      let vals = [], cur = 0, stepping = false, opened = false;                // [split] the boxes' digits; the box to fill (the ones first)
      const boxes = ()=> SPLIT ? T._boxes() : [], nb = ()=> boxes().length;
      /* [split] cfg.ltr (MT03A01_L01_S05 G1, deck slide 7: सैकड़ा -> दहाई -> इकाई): the boxes fill from the left */
      const nextBox = ()=>{ if(cfg.ltr){ for(let j = 0; j < nb(); j++) if(vals[j] == null) return j; return -1; }
        for(let j = nb() - 1; j >= 0; j--) if(vals[j] == null) return j; return -1; };
      /* the written sum's two boxes fill from the ones (user 2026-10-29: "addition always starts from ones"): the first key
         goes into the ones box, the next into the tens; the keys to press (3rd help) come in that order too */
      const rtl = !!(T && T._boxes), order = rtl ? digits.slice().reverse() : digits;
      const boxOf = j =>{ const bx = T._boxes(); return bx[bx.length - 1 - j]; };
      (C.waits = C.waits || []).push({ live: ()=> ready && !over, busy: ()=> busy });
      const P = { ans, pad, place,
        rowY: (k = "0")=> pad.clientTop + keys[k].offsetTop + keys[k].offsetHeight / 2,   // (key k's row middle, from the pad's top - to centre that row on a box row)
        hide(on){ if(!T) ans.classList.toggle("pv-hide", on !== false); pad.classList.toggle("pv-hide", on !== false || !open); },
        guideKeys(){ guide = 0; Object.values(keys).forEach(b => b.classList.add("locked")); if(SPLIT) lightSplit(); else lightKey(); } };
      /* [split] the third layer: only the digit for the box to fill is live and lit */
      const lightSplit = ()=>{ Object.values(keys).forEach(b =>{ b.classList.remove("hint-on"); b.classList.add("locked"); });
        if(guide == null || over || cur < 0) return; const b = keys[digits[N - nb() + cur]]; if(b){ b.classList.remove("locked"); b.classList.add("hint-on"); } };
      /* the third layer: the right digit keys light one after the other, then the tick */
      /* every key locked but the one to tap now (user 2026-10-22: 45 - first only 4, then only 5, then the tick) */
      const lightKey = ()=>{ Object.values(keys).forEach(b =>{ b.classList.remove("hint-on"); if(guide != null) b.classList.add("locked"); });
        if(guide == null || guide > N) return; const b = guide < N ? keys[order[guide]] : ok; b.classList.remove("locked"); b.classList.add("hint-on"); };
        /* (user 2026-10-26: no yellow ring round the key to press - the others are off, it pulses) */   // the key lights (the decks' WA3 "highlight the correct digit buttons in sequence") - no hand
      /* the tick: dim until a digit is in, pulsing once the box holds the whole answer */
      const okState = ()=>{ ok.classList.toggle("off", !typed.length); ok.classList.toggle("pulse", typed.length >= N && !over && !busy); };
      const render = ()=>{ const full = typed.length >= N || over;
        if(SPLIT){ boxes().forEach((b, j)=>{ const act = ready && !over && !busy && !stepping && j === cur && vals[j] == null;
            b.innerHTML = vals[j] != null ? '<span class="pv-ch">' + vals[j] + '</span>' : act && open ? '<span class="pv-caret">|</span>' : "?";
            b.classList.toggle("pv-qd", vals[j] == null); b.classList.toggle("pv-cur", act); b.classList.toggle("pv-pl-done", vals[j] != null); });
          return; }
        if(cfg.onInput)cfg.onInput(typed.length,N,open);
        if(T && !open && !typed.length){ if(ok) okState(); return; }          // (the "?" stays until the pad opens)
        if(rtl){ T._boxes().forEach((b, i, bx)=>{ const j = bx.length - 1 - i, cur = open && !full && j === typed.length;   // the written sum's two boxes: a digit each, the ones first
            b.innerHTML = typed[j] != null ? '<span class="pv-ch">' + typed[j] + '</span>' : cur ? '<span class="pv-caret">|</span>' : "?";
            b.classList.toggle("pv-qd", typed[j] == null); b.classList.toggle("pv-cur", cur); });
          if(ok) okState(); return; }
        slot.innerHTML = typed.map(d => '<span class="pv-ch">' + d + '</span>').join("") + (full ? "" : '<span class="pv-caret">|</span>');
        slot.classList.toggle("on", open && !full); if(ok) okState(); };
      render();                                                    // the cursor shows from the start
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || busy || over) return;
        const vis = pvIdleVisual();                                                // (checklist: the 1st reminder is the line only)
        if(SPLIT){ if(stepping){ arm(); return; } if(!open && ready && cur >= 0) openPad();   // (user build 4, G1: "the keypad does not opens but the inactivity VO keep playing" - a shut keypad opens)
          if(vis || cfg.idlePad){ if(guide != null) lightSplit(); else if(cfg.idlePad && open) K.repulse(pad); else if(boxes()[cur]) K.repulse(boxes()[cur]); } }   // (the keypad is open by itself: no hand on the box; cfg.idlePad - MT03A01_L01_S05 G1, lead 2026-12-14: the keypad pulses; SME 2026-12-15: "It should pulsate from the first inactivity trigger itself" - from the 1st reminder, not the 2nd)
        else if(!vis){}
        else if(!open){ if(C.slide.type === "MENTAL_ADD") K.repulse(cfg.nudge || ans); else placeNudge(cfg.nudge || ans); }   // (user 2026-11-20, lead review as File6: no hand on the practice pages, the box pulses)
        else if(guide != null) lightKey(); else if(typed.length >= N) K.repulse(ok);   // the answer counter's hand (the decks); cfg.nudge: G4's one box (user 2026-11-02)
        busy = true; const r = P.reask || cfg.reask || "prompt";                // (P.reask: the last help's line - SME 2026-12-01)
        Promise.resolve(typeof r === "function" ? r() : C.say(r)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
      const openPad = ()=>{ if(open || over) return; open = true; stopNudge(); pad.classList.remove("pv-hide"); pop(pad); ans.classList.add("open"); render(); arm();
        if(SPLIT && guide != null) lightSplit();
        if(cfg.onOpen && !(SPLIT && opened)) cfg.onOpen(P); opened = true; };   // (cfg.onOpen: the page moves things as the keypad comes - P2/P3, the game; split: the 1st time only)
      /* [split] the box to fill: it pulses and the pad comes in beside it by itself */
      const cuePlace = ()=>{ cur = nextBox(); render(); if(cur < 0 || !C.alive() || over || open) return;
        /* (cfg.padUnder - MT03A01_L01_S05 G1: the keypad comes in under the box to fill) */
        if(cfg.padUnder){ const c = K.centre(boxes()[cur], sc), bh = boxes()[cur].offsetHeight || 60; place(c.x - pad.offsetWidth / 2, c.y + bh / 2 + 14); }
        /* (user 2026-12-01: "hand nudge should show in each page where the keypad need to show, even though user does not have to
           tap on it") the hand on the box first, then the keypad opens by itself and the hand goes with it (openPad); a hand
           already on it (G4's "अब इस डिब्बे में…") - at once */
        const nh = $("nudgeHand"), had = !!(nh && nh.classList.contains("show")), bx = boxes()[cur];
        if(!had && bx) placeNudge(bx);
        /* (user build 4) the keypad MUST come: while something holds it (a line, a step) it tries again, never gives up */
        const tryOpen = ()=>{ if(!C.alive() || over || open) return; if(ready && !busy && !stepping) openPad(); else setTimeout(tryOpen, 300); };
        setTimeout(tryOpen, had ? 260 : 1000); };
      ans.onclick = ()=>{ if(!C.alive() || busy) return; if(SPLIT){ if(ready && !open && !stepping) openPad(); return; } if(!open) PVSFX.tap(); openPad(); };
      P.open = SPLIT ? ()=>{} : openPad;                                 // (split: it opens when its box's turn comes - P.ready)
      /* (build 4, cfg.teach) the first box's keypad open at once, for a page that shows how it works before the child's turn */
      P.openFirst = ()=>{ if(!SPLIT || over) return; ready = true; cur = nextBox(); openPad(); };
      async function check(){
        busy = true; clearTimeout(idleT); stopNudge(); okState();
        const v = SPLIT ? vals.join("") : (rtl ? typed.slice().reverse() : typed).join("");
        if(v === String(cfg.answer)){
          over = true; if(!cfg.keep) state.locked = true; Object.values(keys).forEach(b => b.classList.add("locked")); okState();
          if(SPLIT){ render(); const bx = boxes(); for(let j = bx.length - 1; j >= 0; j--){ bx[j].classList.add("pv-okc"); await K.wait(260); } }   // (File6: the ones box, then the tens box go green)
          ans.classList.add("ok"); settleGreen(ans);
          try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrong + 1, score: wrong === 0 ? 1 : 0, response: v }); }catch(e){}
          if(!cfg.keep) recordResult(slide, wrong === 0);
          GameBus.emit("numpad_correct", { slide_id: slide.id, phase: slide.phase, value: wrong === 0, first_try: wrong === 0, attempts: wrong + 1, latency_ms: Date.now() - state.slideStart });
          sfxCorrect(); if(!cfg.quiet){ try{ confettiCannon(); }catch(e){} } setSwMood("happy");   // (cfg.quiet: one column of an answer - G4)
          pad.classList.add("pv-gone");   // the keypad goes as the answer goes up (review 2026-10-14)
          C.late = wrong > 0;                                            // (no "शाबाश" after a wrong answer - ctx right())
          if(cfg.onRight) await cfg.onRight(ans);
          await (cfg.sayCorrect ? cfg.sayCorrect() : C.say("correct")); if(cfg.after) await cfg.after(); await C.wait(500);
          if(cfg.keep){ res(wrong); return; }                            // (cfg.keep: one step of a page - the game's keypad activities - the page goes on)
          completeSlide(wrong === 0); res(); return;
        }
        wrong++;
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0, response: v }); }catch(e){}
        GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong });
        sfxWrongSoft(); setSwMood("tryagain"); if(!cfg.noShake){ ans.classList.add("wrong"); shake(ans, 9); }   // (cfg.noShake: the page wiggles the wrong box itself)
        /* (cfg.keepRight - MT03A01_L01_S05 G1: the right digits stay, only the wrong boxes empty) */
        const kept = SPLIT && cfg.keepRight ? vals.map((x, j)=> x === digits[N - nb() + j] ? x : undefined) : [];
        await C.wait(800); ans.classList.remove("wrong"); typed = []; vals = kept; cur = nextBox(); render(); P.last = v;   // (P.last: what was typed - the game's column hints)
        /* (QA BUG_06: Swiftee stays sad through the whole wrong-answer sequence - the hint too; back to normal after it) */
        await cfg.ladder(wrong, P);
        if(C.alive() && !over){ busy = false; setSwMood("point"); render(); arm(); if(SPLIT) cuePlace(); }
      }
      /* [colCheck] a wrong digit in box j: the wrong sound, the box shakes, it empties; cfg.ladder(that column's wrong count, P, j) -
         its help (three levels a column); then the same box again */
      const colW = [];
      async function colWrong(j){
        busy = true; clearTimeout(idleT); stopNudge(); colW[j] = (colW[j] || 0) + 1; wrong++;
        const v = vals.map((x, i)=> i === j ? x : (x == null ? "?" : x)).join("");
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0, response: v }); }catch(e){}
        GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong, column: j });
        sfxWrongSoft(); setSwMood("tryagain"); const bx = boxes()[j]; if(bx) shake(bx, 9);
        await C.wait(700); vals[j] = undefined; cur = j; render(); P.last = v; P.col = j;
        await cfg.ladder(colW[j], P, j);
        if(C.alive() && !over){ busy = false; setSwMood("point"); render(); arm(); cuePlace(); }
      }
      Object.values(keys).forEach(b => b.addEventListener("click", ()=>{
        if(!C.alive() || busy || over || !open || b.classList.contains("locked")) return;
        stopNudge(); pad.classList.remove("pulse"); arm(); PVSFX.tap();
        if(SPLIT){ if(b._k === "⌫" || b._k === "✓" || stepping || cur < 0) return;
          vals[cur] = b._k; K.knock(); stepping = true; render(); pop(boxes()[cur]);
          /* (QA sheet, Sheet1 BUG_07) the last box is in - the answer is complete: busy from this tap (no speaker replay, no
             reminder) until its check has run - its feedback frees it again (a wrong digit's help), a right answer ends the page */
          if(nextBox() < 0){ busy = true; pvSpeakerOff(); }
          Object.values(keys).forEach(x => x.classList.remove("hint-on"));
          if(guide != null){ guide++; if(P.onGuide) P.onGuide(guide); }
          setTimeout(()=>{ if(!C.alive() || over) return; open = false; pad.classList.add("pv-hide"); ans.classList.remove("open");
            setTimeout(()=>{ stepping = false; if(!C.alive() || over) return;
              /* [colCheck] (MT03A01_L01_S05 G1, SME 2026-12-09 point 5) the box is checked at once: wrong - its own feedback now, the
                 next box waits; right - it goes green and the next box comes (a 3rd-help key light ends with its column) */
              if(cfg.colCheck){ const j = cur; if(vals[j] !== digits[N - nb() + j]){ colWrong(j).catch(()=>{}); return; }
                boxes()[j].classList.add("pv-okc"); P.reask = null;   // (its help line was for that column)
                if(guide != null){ guide = null; Object.values(keys).forEach(x => x.classList.remove("locked", "hint-on")); } }
              if(nextBox() >= 0) cuePlace(); else check().catch(()=>{}); }, 380); }, 300);
          return; }
        if(b._k === "⌫"){ typed.pop(); render(); return; }
        if(b._k === "✓"){ if(!typed.length) return; K.knock(); check().catch(()=>{}); return; }   // the answer goes in on the tick only
        if(typed.length >= N) return;
        typed.push(b._k); K.knock(); render(); pop(rtl ? boxOf(typed.length - 1) : slot.querySelectorAll(".pv-ch")[typed.length - 1]);
        if(guide != null){ guide++; lightKey(); if(P.onGuide) P.onGuide(guide); }
      }));
      P.ready = ()=>{ ready = true; arm(); if(SPLIT) cuePlace(); };   // the box pulses its cursor; the hand only after 7s idle (user 2026-10-15: "comes too early")
      cfg.onReady && cfg.onReady(P);
    });
  }
  /* the answer box's digits fly into the "?" */
  async function flyAnsToQ(C, ans, E, n){
    const a = K.centre(ans, C.sc), b = K.centre(E.q, C.sc);
    const f = add(C.sc, "div", "pv-num pv-fly", "height:64px;font-size:44px;min-width:96px;border-radius:18px");
    f.textContent = String(n); setXY(f, a.x, a.y - 32);
    ans.style.visibility = "hidden";    // the answer box goes up itself (review 2026-10-14)
    await glide(f, { x: b.x, y: b.y - 32 }, 620, true); f.remove(); E.fill(n);
  }
  return { mcq, flyToQ, numpad, flyAnsToQ };
})());

/* ---- [pv sub] the take-away kit (MTG2A01_L04_S01, review 2): build a number with the -/+ buttons, take blocks
   away (each taken block flies to the number being taken away and leaves a grey copy behind), the blocks that are
   left copied into the answer table, and the column-by-column help ladder. CSS [pv sub]. ---- */
/* a soft pop as a box / the equation comes in */
const sfxPop      = ()=> _tone([620, 930], "sine", 0.12, 0.10);

Object.assign(PVK, (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop, shake } = K;
  const W_ = { t: "दहाई", o: "इकाई" };

  /* the table heads can carry a count: "दहाई" -> "3 दहाई" (deck page 11: "the table and the text header will reflect
     the correct remaining numbers"; page 3: "1 दहाई" / "2 इकाई" on the answer table) */
  /* the table heads show their word only (SME review 3: "remove the numerals written in the cell") - n is ignored */
  function headCount(T, kind, n){ const h = kind === "t" ? T.th : T.oh, w = h.querySelector(".pv-hw") || h; if(w.textContent !== W_[kind]) w.textContent = W_[kind]; }
  const left = (T, kind)=> T.list(kind).filter(b => !b._removed);
  function liveHeads(T){ T.counts = ()=>{}; headCount(T, "t"); headCount(T, "o"); }
  function dropBlock(T, kind){ const b = T.list(kind).pop(); if(!b) return; PVSFX.unpop(); b.classList.add("pv-gone"); setTimeout(()=> b.remove(), 450); if(T.relayout) T.relayout(260); }
  /* a beat, no glow (SME review 3: "remove the shining/glow effect - pop up and pulsate in sync with the VO") */
  function beat(list, step){ (list || []).forEach((e, i)=>{ if(!e || !e.isConnected || K.reduce()) return;
    /* (user build 4: zoom in / out "feels jittery") one soft swell, no wobble */
    e.animate([{ scale: "1" }, { scale: "1.12", offset: .45 }, { scale: "1" }],
              { duration: 640, delay: i * (step == null ? 70 : step), easing: "ease-in-out" }); }); }
  /* a column of a table beats: its head and the blocks still standing in it */
  /* (user 2026-11-20, lead review as File6: "only the दहाई / इकाई labels should pulsate, not the entire table cell") the head's WORD glows and pops; the strip
     stays as it is. beatHead: the word alone - a line that names the column ("… 2 दहाई और 3 इकाई …") */
  const headWord = h => (h && h.querySelector(".pv-hw")) || h;
  function beatHead(T, kind){ const w = headWord(kind === "t" ? T.th : T.oh); if(!w) return; w.classList.remove("pv-hw-hl"); void w.offsetWidth; w.classList.add("pv-hw-hl"); beat([w], 0); }
  function beatCol(T, kind){ beatHead(T, kind); beat(left(T, kind), kind === "t" ? 90 : 60); }
  /* the whole table pops (it and every block on it, together) */
  /* the whole table lights (its frame glows a moment) and pops - "इसमें" (SME review 4) */
  function hlTable(T){ T.el.classList.remove("pv-table-hl"); void T.el.offsetWidth; T.el.classList.add("pv-table-hl");
    setTimeout(()=> T.el.classList.remove("pv-table-hl"), 1600); popTable(T); }
  function popTable(T){ if(K.reduce()) return; const all = [T.el, ...T.rods, ...T.cubes].filter(e => !e.classList.contains("pv-gone"));
    all.forEach(e => e.animate([{ scale: "1" }, { scale: "1.04", offset: .45 }, { scale: "1" }], { duration: 620, easing: "ease-in-out" })); }

  /* the + buttons under a table being built: MTG2A01_L03_S01's source box, exactly (her 4c368fb, user 2026-10-26) - ONE white
     box, two halves [rod +] (दहाई) | [cube +] (इकाई), each half its own button (pulse / off / demo), the same width, a thin
     line between them; its block on the left upright in the table's own ratio (the rod drawn smaller, the cube a little
     bigger), the + on the right. y: the box's top, under the table. g.plus = the half itself (the whole half is the button) */
  function sources(sc, T, y){
    const G = Math.round(T.G * .45), rodL = G * K.ROD.ar, GC = Math.round(T.G * .72), H = Math.round(rodL + 24);   // G: the rod's width, GC: the cube's
    const bar = add(sc, "div", "pv-src-bar pv-hide", "height:" + px(H));
    const mk = kind =>{ const b = add(bar, "button", "pv-src"); b.type = "button";
      b.innerHTML = '<span class="pv-src-blk"><img alt="" src="' + (kind === "t" ? K.ROD.src : K.CUBE.src) + '" style="width:' + px(kind === "t" ? G : GC) + ';height:' +
        px(kind === "t" ? rodL : GC * K.CUBE.ar) + '"></span><span class="pv-plus">+</span>';
      b.setAttribute("aria-label", W_[kind]); b._kind = kind; b.plus = b; b.dot = b.querySelector(".pv-plus"); return b; };
    const S = { t: mk("t") }; add(bar, "i", "pv-src-div"); S.o = mk("o");
    const w = Math.max(S.t.offsetWidth, S.o.offsetWidth); [S.t, S.o].forEach(b => b.style.width = px(w));
    setXY(bar, T.x + T.W / 2 - bar.offsetWidth / 2, y);
    S.bar = bar;
    S.show = on =>{ bar.classList.toggle("pv-hide", on === false); if(on !== false) pop(bar); };
    S.fade = ()=>{ bar.classList.add("pv-gone"); setTimeout(()=> bar.remove(), 500); };
    return S;
  }
  /* Swiftee's hand taps a + button n times - her demo: that half lit for its turn, the other grey */
  async function demoAdd(C, H, g, T, n, kind){
    g.classList.remove("off");
    for(let j = 0; j < n; j++){ await H.tap(K.centre(g.dot || g.plus, C.sc)); C.guard(); PVSFX.plus(); T.addBlock(kind, true); await C.wait(260); }
    g.classList.add("off");
  }
  /* SME review 5 (2026-10-26): the 7s inactivity reminder - after 7s with no action the step's own line ("अब दहाई बनाइए।",
     "अब इकाई हटाइए।" ...), said again every 7s while the child stays idle; any action restarts the 7s; never over another
     voice (it waits for a quiet moment). pick() -> the clip id for now, or null (nothing to remind of right now) */
  function idleVo(C, pick){
    let t = 0, on = true;
    const arm = ()=>{ clearTimeout(t); if(!on) return;
      t = pvIdleT(()=>{ if(!on || !C.alive()) return; const id = pick();
        if(!id || isPlaying){ arm(); return; }
        play("assets/voiceover/" + id + "." + AUDIO_EXT, ()=>{ if(on && C.alive()) arm(); }); }, IDLE_MS); };
    return { arm, stop(){ on = false; clearTimeout(t); } };
  }
  /* the child builds n with the + buttons: the column still to do pulses (tens first); each + stops (greys) when its
     column holds its number (SME review 3: "when the child adds the required number of blocks the buttons become
     inactive"); when both do, it is built. Idle 7s: the button to press pulses again. */
  function childBuild(C, T, n, S){
    const want = { t: Math.floor(n / 10), o: n % 10 };
    return new Promise(res =>{
      let idleT = 0, fin = false, handT = 0;
      (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> false });
      const cnt = k => T.list(k).length;
      const next = ()=> cnt("t") < want.t ? "t" : (cnt("o") < want.o ? "o" : null);
      const vo = idleVo(C, ()=>{ const k = fin ? null : next(); return k ? "vo_idle_build_" + k : null; });
      const sync = ()=>{ const nx = next();
        /* (SME 2026-12-01: "Plus button for 10 and ones ka deactive") the ones + stays inactive until the tens are made */
        ["t", "o"].forEach(k =>{ const g = S[k], full = cnt(k) >= want[k], wait = k === "o" && cnt("t") < want.t;
          g.plus.classList.toggle("off", full || wait); g.classList.toggle("pv-done", full);
          g.classList.toggle("pulse", k === nx); }); };
      /* (user 2026-11-20, lead review as File6: "a hand on the + buttons") the hand on the + to press as the step starts, on the other + once its column is
         full, and again on inactivity (it was on inactivity only) */
      const handOn = ()=>{ if(!C.alive() || fin) return; const k = next(); if(k) placeNudge(S[k].dot || S[k].plus); };
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin) return; const k = next(); if(k){ K.repulse(S[k]); handOn(); } arm(); }, IDLE_MS); };
      const check = ()=>{ if(next() || fin) return; fin = true; clearTimeout(idleT); clearTimeout(handT); stopNudge(); vo.stop();
        ["t", "o"].forEach(k =>{ S[k].plus.onclick = null; S[k].classList.remove("pulse"); });
        setTimeout(res, 450); };
      ["t", "o"].forEach(k =>{ const g = S[k];
        g.plus.onclick = ()=>{ if(!C.alive() || fin || cnt(k) >= want[k] || (k === "o" && cnt("t") < want.t)) return; stopNudge(); PVSFX.plus(); T.addBlock(k, true);
          GameBus.emit("pv_block_added", { slide_id: C.slide.id, kind: k, count: cnt(k) }); sync(); check(); arm(); vo.arm();
          /* the hand goes while the child taps and is back on the + to press after 1.5s without a tap (SME 2026-12-01: "click kare
             tab na rhe, lekin 1-2 second ki inactivity pe ajaye"); its column full: on the other + at once */
          clearTimeout(handT); handT = setTimeout(handOn, cnt(k) >= want[k] && next() ? 350 : 1500); };
      });
      sync(); arm(); vo.arm(); check(); setTimeout(handOn, 350);
    });
  }

  /* TAKE AWAY one block (SME review 3 + user 2026-10-19): it pops out where it stands with a sparkle - a bright copy
     swells and fades, stars fly out - and its grey copy stays in its place. Nothing flies to the numbers. */
  function sparkles(C, x, y, n){
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + Math.random() * .5, r = 26 + Math.random() * 22;
      const e = add(C.sc, "i", "pv-spark" + (i % 3 ? "" : " pv-spark-w")); setXY(e, x, y);
      e.animate([{ translate: "0 0", scale: ".2", rotate: "0deg", opacity: 1 },
                 { translate: (Math.cos(a) * r).toFixed(1) + "px " + (Math.sin(a) * r).toFixed(1) + "px", scale: "1", rotate: "90deg", opacity: 1, offset: .55 },
                 { translate: (Math.cos(a) * r * 1.3).toFixed(1) + "px " + (Math.sin(a) * r * 1.3 + 8).toFixed(1) + "px", scale: ".3", rotate: "180deg", opacity: 0 }],
                { duration: 620 + Math.random() * 180, easing: "cubic-bezier(.2,.8,.4,1)" }).onfinish = ()=> e.remove(); }
  }
  function takeAway(C, b){
    b._removed = true; b.classList.remove("pv-tap", "pulse", "hl", "pv-allowed"); PVSFX.magic();
    if(K.reduce()){ b.classList.add("pv-taken"); return Promise.resolve(); }
    const f = add(C.sc, "img", "pv-blk pv-" + (b._kind === "t" ? "rod" : "cube") + " pv-flyaway"); f.src = b.src; f.alt = "";
    f.style.width = px(b._w); f.style.height = px(b._h); setXY(f, b._x, b._y);
    f.animate([{ scale: "1", opacity: 1, filter: "brightness(1)" }, { scale: "1.32", opacity: .95, filter: "brightness(1.7)", offset: .35 },
               { scale: "1.6", opacity: 0, filter: "brightness(2)" }], { duration: 480, easing: "ease-out" }).onfinish = ()=> f.remove();
    b.classList.add("pv-taken");
    b.animate([{ scale: ".6", opacity: 0 }, { scale: "1", opacity: .3, offset: .7 }, { scale: "1" }], { duration: 520, easing: "ease-out" });
    sparkles(C, b._x + b._w / 2, b._y + b._h / 2, b._kind === "t" ? 9 : 6);
    return K.wait(480);
  }
  /* PUT BACK (the help ladder's reset: "all the blocks should return"): the grey copy comes back to colour with a pop */
  function putBack(C, b){
    b._removed = false; b.classList.remove("pv-taken"); PVSFX.appear(); pop(b);
    return Promise.resolve();
  }
  /* Swiftee's hand takes n blocks of one kind away, the last ones first (onEach(j) after each: the count VO) */
  async function demoRemove(C, H, T, kind, n, to, onEach){
    const list = left(T, kind);
    for(let j = 0; j < n; j++){
      const b = list[list.length - 1 - j]; await H.tap(K.centre(b, C.sc)); C.guard();
      takeAway(C, b); if(onEach) await onEach(j); else await C.wait(360);
    }
  }
  /* the CHILD takes need.t tens and need.o ones away from T (deck pages 3, 7-11). Ones first: a ten tapped
     while ones are still to go, or one block more than needed, is a wrong move - the move shows, then every block flies
     back and the line for that column plays (1st time); the 2nd time the guide line, and from then on only the blocks
     to take are tappable (the others dimmed) - "इनमें से इतने हटाइए।". Done when exactly need is taken and stays so for
     a moment (cfg.settle ms; 0 = at once). cfg: { to (centre the taken blocks fly to), onOnes (async, when the ones are
     done - the step VO), only ("t": the ones are not the child's to take), idle (ms) }.
     Resolves with the number of wrong moves. */
  function removeChild(C, T, need, cfg){
    cfg = cfg || {};
    return new Promise(res =>{
      (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> busy });
      let wrongs = 0, guided = { o: false, t: false }, wrongsBy = { o: 0, t: 0 }, busy = false, fin = false, idleT = 0, settleT = 0, onesSaid = false;
      const gone = k => T.list(k).filter(b => b._removed).length;
      const all = ()=> [...T.rods, ...T.cubes];
      const ok = ()=> gone("t") === need.t && gone("o") === need.o;
      const vo = idleVo(C, ()=> (fin || busy) ? null : "vo_idle_rm_" + (cfg.only || (gone("o") < need.o ? "o" : "t")));
      const tappable = b =>{
        if(fin || busy || b._removed) return false;
        if(cfg.only && b._kind !== cfg.only) return false;
        if(b._kind === "o" && gone("o") >= need.o) return false;                       // the ones taken: the others stay put (SME review 5)
        if(cfg.onesFirst && b._kind === "t" && gone("o") < need.o) return false;      // the ones first, always
        if(guided[b._kind]) return !!b._allowed && (b._kind === "o" || gone("o") >= need.o);
        return true;
      };
      /* the guide (2nd mistake) shows ONE column at a time - the ones until they are done, then the tens (user 2026-10-22):
         only that column's blocks to take are marked, the rest of it dimmed; the other column is left as it is */
      const active = ()=> gone("o") < need.o ? "o" : "t";
      const sync = ()=>{ const k = active(); all().forEach(b =>{ const can = tappable(b); b.classList.toggle("pv-tap", can);
          b.classList.toggle("pv-dim", guided[k] && b._kind === k && !b._allowed && !b._removed);
          b.classList.toggle("pv-allowed", guided[k] && b._kind === k && !!b._allowed && !b._removed); });
        if(T.counts) T.counts(); };
      const nextBlock = ()=>{ const k = gone("o") < need.o ? "o" : (gone("t") < need.t ? "t" : null); if(!k) return null;
        const l = left(T, k).filter(tappable); return l[l.length - 1] || null; };
      const pulseNext = ()=>{ const b = nextBlock(); if(!b) return;
        (guided[b._kind] ? left(T, b._kind).filter(x => x._allowed) : left(T, b._kind)).forEach(x => x.classList.add("pulse")); return b; };
      const unpulse = ()=> all().forEach(b => b.classList.remove("pulse"));
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin || busy) return;
        const b = nextBlock(); if(b){ (guided[b._kind] ? left(T, b._kind).filter(x => x._allowed) : left(T, b._kind)).forEach(x => K.repulse(x)); if(cfg.hand) placeNudge(b); }
        arm(); }, cfg.idle || IDLE_MS); };
      const done = ()=>{ fin = true; clearTimeout(idleT); clearTimeout(settleT); stopNudge(); unpulse(); sync(); vo.stop();
        all().forEach(b =>{ b.onclick = null; b.classList.remove("pv-dim", "pv-allowed"); });
        GameBus.emit("pv_remove_done", { slide_id: C.slide.id, wrongs }); res(wrongs); };
      const settle = ()=>{ clearTimeout(settleT); if(!ok()) return;
        if(!cfg.settle) return done();
        settleT = setTimeout(()=>{ if(C.alive() && !fin && !busy && ok()) done(); }, cfg.settle); };
      /* user 2026-10-26 (G1): on a page with one take-away line (cfg.sayStep) the step is said at once - "अब इकाई हटाइए।" right
         after that line, "अब दहाई हटाइए।" (the tens pulsing) the moment the ones are done; the 7s reminder repeats it */
      const sayId = id => new Promise(r => play("assets/voiceover/" + id + "." + AUDIO_EXT, r));
      const onesStep = async ()=>{ if(onesSaid || gone("o") < need.o || !(cfg.onOnes || (cfg.sayStep && need.t > 0))) return; onesSaid = true;
        busy = true; sync(); try{ await C.wait(350); if(cfg.onOnes) await cfg.onOnes(); else { pulseNextT(); await sayId("vo_idle_rm_t"); } } finally { busy = false; }
        if(!C.alive()) return; sync(); unpulse(); pulseNext(); arm(); vo.arm(); };
      const pulseNextT = ()=> left(T, "t").filter(x => !guided.t || x._allowed).forEach(x => x.classList.add("pulse"));
      async function wrong(b, role){
        busy = true; clearTimeout(idleT); clearTimeout(settleT); stopNudge(); unpulse(); wrongs++; wrongsBy[b._kind]++;
        takeAway(C, b, cfg.to); sync();
        GameBus.emit("answer_wrong", { slide_id: C.slide.id, phase: C.slide.phase, attempts: wrongs, step: "remove", why: role });
        try{ sfxWrongSoft(); }catch(e){} setSwMood("tryagain");
        await C.wait(650);
        /* only the column of the wrong tap goes back (user 2026-10-22: a mistake in the tens never undoes the ones) */
        const back = all().filter(x => x._removed && x._kind === b._kind && !(cfg.only && x._kind !== cfg.only));
        back.forEach((x, i)=> setTimeout(()=>{ if(C.alive()) putBack(C, x, cfg.to); }, i * 70));
        await C.wait(back.length * 70 + 600);
        if(T.counts) T.counts();
        /* (QA BUG_06: Swiftee stays sad through the whole wrong-answer sequence - the hint too; back to normal after it) */
        /* the guide is the column's own (user 2026-10-23): two mistakes in the ones guide the ones only - the tens are
           then taken as usual, unless they too get two mistakes */
        const k = b._kind;
        if(wrongsBy[k] >= 2){
          if(!guided[k]){ guided[k] = true;
            const l = left(T, k); l.slice(l.length - need[k]).forEach(x =>{ x._allowed = true; }); }
          sync();
          await C.say("rm_guide");
        } else await C.say(role);
        if(b._kind === "o") onesSaid = false;                               // (the ones still done: their step line is not said again)
        busy = false; setSwMood("point"); sync(); pulseNext(); arm();
        if(need.o === 0) onesStep();
      }
      all().forEach(b =>{
        b.onclick = ()=>{
          if(cfg.onesFirst && b._kind === "t" && gone("o") < need.o) return;   // the ones first: a ten is not tappable yet - nothing happens (user 2026-10-23)
          if(!C.alive() || fin || busy || b._removed || !b.classList.contains("pv-tap")) return;
          stopNudge(); unpulse(); clearTimeout(settleT); vo.arm();
          const k = b._kind;
          if(k === "o" && gone("o") >= need.o) return void wrong(b, "rm_ones_more").catch(()=>{});
          if(k === "t" && gone("o") < need.o) return void wrong(b, "rm_ones_less").catch(()=>{});
          if(k === "t" && gone("t") >= need.t) return void wrong(b, "rm_tens_more").catch(()=>{});
          takeAway(C, b, cfg.to); sync();
          GameBus.emit("pv_block_removed", { slide_id: C.slide.id, kind: k });
          /* S02 (deck pages 4-7: "1, 2, 3, ... 7"): each one taken is counted aloud; the next tap waits for the count */
          if(cfg.count && k === "o"){ busy = true; sync(); clearTimeout(idleT);
            C.sayNum(gone("o")).catch(()=>{}).then(()=>{ busy = false; if(!C.alive() || fin) return; sync();
              if(ok()) settle(); else { onesStep(); arm(); } }); return; }
          if(ok()) settle(); else { onesStep(); arm(); }
        };
      });
      sync(); pulseNext(); arm(); vo.arm();
      if(cfg.sayStep && need.o > 0){ busy = true; sync();
        sayId("vo_idle_rm_o").then(()=>{ busy = false; if(!C.alive() || fin) return; sync(); pulseNext(); arm(); vo.arm(); }); }
      if(need.o === 0) onesStep();
      if(ok()) settle();
    });
  }
  /* the blocks LEFT in T are copied, one by one, into the answer table S (deck: "the remaining blocks move here") */
  async function copyLeft(C, T, S, kind, step){
    for(const b of left(T, kind)){
      const p = S.slot(kind, S.list(kind).length, S.list(kind).length + 1);
      const c = K.block(C.sc, kind, b._x, b._y, kind === "t" ? T.rH : T.G); S.list(kind).push(c);
      c.style.zIndex = 30; S.relayout(620, c); PVSFX.move(); glide(c, p, 620, true).then(()=>{ c.style.zIndex = ""; K.knock(); S.relayout(220); });
      await C.wait(step || 170);
    }
    await C.wait(650);
  }
  /* light the equation's parts one after another as the VO names them ("इसलिए 34 घटा 21 बराबर 13" - deck:
     "[Number Sync with VO]"). The starts are spread by the words' spoken weight. */
  function eqSync(C, E, role, weights){
    const parts = [E.a, E.op, E.b, E.eq, E.q], w = weights || [3, 3, 2, 3, 3, 2];   // इसलिए | a | घटा | b | बराबर | c
    const tot = w.reduce((s, x)=> s + x, 0); let acc = w[0];
    const cues = parts.map((el, i)=>{ const f = .08 + .9 * acc / tot; acc += w[i + 1]; return [f, ()=>{ el.classList.remove("pv-say"); void el.offsetWidth; el.classList.add("pv-say"); }]; });
    return C.cue(role, cues);
  }

  /* the equation lit part by part at the card's own times (lessons.py eq_cues: "… a घटा b बराबर n", measured from the clip) */
  function eqSyncAt(C, E, role, fr, eqs){
    if(eqs && C.right(role) !== role && eqs[C.right(role)]){ fr = eqs[C.right(role)]; role = C.right(role); }   // (the late line's own times)
    const parts = [E.a, E.op, E.b, E.eq, E.q];
    return C.cue(role, parts.map((el, i)=> [fr[i], ()=>{ el.classList.remove("pv-say"); void el.offsetWidth; el.classList.add("pv-say"); }]));
  }

  /* ---- [pv regroup] OPEN A TEN (MTG2A01_L04_S02): the ones are too few, so one rod of the दहाई column is brought into the
     इकाई column (it stands left of the cubes there, the two centred together - the table's laneRod place) and opens into ten
     cubes: they fill the ten-frame's two rows (the dashed ring round them, as the deck's mockups) and the ones that were
     there move below. The rod is gone - it IS those ten cubes now. ---- */
  function bringTen(C, T, rod){
    rod = rod || left(T, "t").slice(-1)[0]; if(!rod) return Promise.resolve(null);
    T.rods.splice(T.rods.indexOf(rod), 1); T.laneRod = rod;
    rod.classList.remove("pv-tap", "pulse", "pv-dim"); rod.onclick = null; rod.style.zIndex = 30;
    const q = T.onesBox(T.cubes.length, true);
    PVSFX.move(); T.relayout(560, rod);
    return glide(rod, { x: q.rx, y: q.ry }, 760, true).then(()=>{ rod.style.zIndex = ""; K.knock(); return rod; });
  }
  async function splitTen(C, T){
    const rod = T.laneRod; if(!rod) return;
    const unit = T.G * K.CUBE.pitch, ten = [];
    for(let j = 0; j < 10; j++){ const c = K.block(T.sc, "o", rod._x, rod._y + (9 - j) * unit, T.G); c.style.zIndex = 30; ten.push(c);
      if(!K.reduce()) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: j * 20, fill: "backwards" }); }
    sparkles(C, rod._x + rod._w / 2, rod._y + rod._h / 2, 10); PVSFX.magic();
    rod.classList.add("pv-gone"); setTimeout(()=> rod.remove(), 450);
    T.laneRod = null; const old = T.cubes.slice(); T.cubes = ten.concat(old);
    await wait(520);
    old.forEach((c, i)=> glide(c, T.onesXY(i + 10), 560, false));
    await Promise.all(ten.map((c, i)=> wait(i * 45).then(()=> glide(c, T.onesXY(i), 560, true)).then(()=>{ c.style.zIndex = ""; })));
    K.knock(); K.ring(T, true); T.relayout(220);
    GameBus.emit("pv_ten_opened", { slide_id: C.slide.id });
    await wait(300);
  }
  /* the game opens a ten by itself (the help's blocks, a demo without cues) */
  async function openTen(C, T){ await bringTen(C, T); C.guard(); await wait(200); await splitTen(C, T); C.guard(); }
  /* the CHILD opens a ten (user 2026-10-26): every rod pulses and is tappable; the one tapped comes into the इकाई column and
     opens. The ones cannot be taken meanwhile (they are not tappable yet). Idle 7s: the rods pulse again and the reminder
     "अब 1 दहाई को इकाई में लाइए।" (again every 7s while idle). cfg.hand: the hand on a rod too. */
  function openChild(C, T, cfg){
    cfg = cfg || {};
    return new Promise(res =>{
      const rods = left(T, "t"); let idleT = 0, fin = false;
      (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> false });   // [QA BUG_09] waiting for the child: the speaker may replay
      const vo = idleVo(C, ()=> fin ? null : "vo_idle_open");
      const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin) return;
        rods.forEach(r => K.repulse(r)); if(cfg.hand) placeNudge(rods[rods.length - 1]); arm(); }, cfg.idle || IDLE_MS); };
      rods.forEach(r =>{ r.classList.add("pv-tap", "pulse");
        r.onclick = async ()=>{ if(fin || !C.alive()) return; fin = true; clearTimeout(idleT); vo.stop(); stopNudge(); PVSFX.tap();
          rods.forEach(x =>{ x.onclick = null; x.classList.remove("pv-tap", "pulse"); });
          try{ await bringTen(C, T, r); C.guard(); await wait(200); await splitTen(C, T); C.guard(); res(); }catch(e){ if(e !== C.STOP) console.error(e); } };
      });
      arm(); vo.arm();
    });
  }

  return { headCount, liveHeads, dropBlock, beat, beatHead, beatCol, popTable, hlTable, sparkles, sources, demoAdd, childBuild, takeAway, putBack, demoRemove, removeChild, copyLeft,
           eqSync, eqSyncAt, left, bringTen, splitTen, openTen, openChild };
})());

/* ---- [pv add] MTG2A01_L03_S03 (adds vertically without regrouping): the sum written one under the other. The stacked
   table - ONE दहाई | इकाई head over three rows: the first number, "+" the second, a thick line, the sum (shaded) - and
   beside it the written sum, each card level with its row (a / + b / a line / ?), so the blocks and the written sum are
   one picture. Each row is a table to the rest of the kit (rods / cubes / slot / relayout / addBlock / ghosts), so
   transfer(), childBuild(), the sources and the beats work on it as on File7's one table. CSS [pv add]. ---- */
Object.assign(PVK, (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop } = K;
  /* o: { cx, y, G (a cube's width - a rod is ten of them), rowH, head }. V.show(n): the frame shows its first n rows */
  function vtable(sc, o){
    /* a rod a little shorter than its row (user 2026-10-29: "the tens block is touching the table border") */
    /* (user 2026-11-20, lead review as File6: "increase the size of ones blocks ... increase the space between ones blocks") the ones are CG wide - 1.3 x the
       rod's width - and og apart (was G wide, g apart) */
    const G = o.G, g = Math.max(3, Math.round(G * .24)), rH = Math.min(G * K.ROD.ar, Math.round(o.rowH * .82)), rW = rH / K.ROD.ar, rg = Math.max(5, Math.round(G * .55));
    const CG = Math.round(rW * 1.1), og = Math.max(9, Math.round(CG * .42)), cH = CG * K.CUBE.ar;   // (a cube 1.1 x the rod's width - similar size, user 2026-12-03; it was 1.3 x G, bigger-looking than the rods)
    const head = o.head || 44, rowH = o.rowH, colW = Math.round(9 * G + 8 * rg + 24), W = 2 * colW, x = o.cx - W / 2, fs = Math.round(head * .6);
    const el = add(sc, "div", "pv-table pv-vt", "width:" + px(W) + ";height:" + px(head + 3 * rowH) + ";--head:" + px(head));
    el.innerHTML = '<div class="pv-th pv-th-t" style="width:' + px(colW) + ';height:' + px(head) + ';font-size:' + px(fs) + '"><span class="pv-hw pv-hw-t">दहाई</span></div>' +
      '<div class="pv-th pv-th-o" style="left:' + px(colW) + ';right:0;height:' + px(head) + ';font-size:' + px(fs) + '"><span class="pv-hw pv-hw-o">इकाई</span></div>' +
      [0, 1, 2].map(r => '<i class="pv-vt-row pv-vt-r' + r + '" style="top:' + px(head + r * rowH) + ';height:' + px(rowH) + '"></i>').join("") +
      '<i class="pv-div" style="left:' + px(colW - 1.5) + '"></i>';
    setXY(el, x, o.y);
    const V = { sc, el, x, y: o.y, W, H: head + 3 * rowH, head, rowH, colW, cx: o.cx, G,
                th: el.querySelector(".pv-th-t"), oh: el.querySelector(".pv-th-o"), bands: [...el.querySelectorAll(".pv-vt-row")] };
    function row(r){
      const R = { sc, V, r, el: V.bands[r], x, y: o.y + head + r * rowH, W, H: rowH, G: CG, g: og, rH, rW, rg, cH, pad: 0, head: 0, inH: rowH, tensW: colW, onesW: colW,
                  rods: [], cubes: [], ghosts: [], extra: [], th: V.th, oh: V.oh, laneRod: null };
      R.tensXY = (j, n)=>{ n = Math.max(n == null ? R.rods.length : n, j + 1, 1); const grp = n * rW + (n - 1) * rg;
        return { x: R.x + (colW - grp) / 2 + j * (rW + rg), y: R.y + (rowH - rH) / 2 }; };
      R.onesXY = (i, n)=>{ n = Math.max(n == null ? R.cubes.length : n, i + 1); const cols = Math.min(n, 5), rows = Math.ceil(n / 5);
        const bw = cols * CG + (cols - 1) * og, bh = rows * cH + (rows - 1) * og;
        return { x: R.x + colW + (colW - bw) / 2 + (i % 5) * (CG + og), y: R.y + (rowH - bh) / 2 + Math.floor(i / 5) * (cH + og) }; };
      R.slot = (kind, i, n)=> kind === "t" ? R.tensXY(i, n) : R.onesXY(i, n);
      R.list = kind => kind === "t" ? R.rods : R.cubes;
      /* every block not in flight glides to its centred place; once all are still, once more (blocks added quickly) */
      R.relayout = (ms, skip)=>{ ms = ms == null ? 320 : ms; const go = (b, p, t)=>{ if(b !== skip && !b._gl) glide(b, p, t, false); };
        R.rods.forEach((b, j)=> go(b, R.tensXY(j), ms)); R.cubes.forEach((b, i)=> go(b, R.onesXY(i), ms));
        clearTimeout(R._settle); R._settle = setTimeout(function again(){ if(!sc.isConnected) return;
          if([...R.rods, ...R.cubes].some(b => b._gl)){ R._settle = setTimeout(again, 120); return; }
          R.rods.forEach((b, j)=> go(b, R.tensXY(j), 220)); R.cubes.forEach((b, i)=> go(b, R.onesXY(i), 220)); }, ms + 80); };
      R.addBlock = (kind, quiet)=>{ if(!quiet) PVSFX.appear(); const list = R.list(kind), p = R.slot(kind, list.length, list.length + 1);   // (quiet: a + tap - its own sound)
        const b = K.block(sc, kind, p.x, p.y, kind === "t" ? rH : CG); b._row = r; list.push(b); pop(b); R.relayout(260, b); return b; };
      R.fill = async (n, step)=>{ for(let j = 0; j < Math.floor(n / 10); j++){ R.addBlock("t"); await wait(step == null ? 110 : step); }
        for(let i = 0; i < n % 10; i++){ R.addBlock("o"); await wait(step == null ? 90 : step * .8); } };
      R.all = ()=> [...R.rods, ...R.cubes];
      R.mid = ()=> R.y + rowH / 2;
      return R;
    }
    V.rows = [0, 1, 2].map(row);
    /* the thick line over the sum row (no "+" left of the table - user 2026-10-29: the "+" is only the written sum's) */
    V.line = add(sc, "i", "pv-vt-line pv-hide", "width:" + px(W - 6)); setXY(V.line, x + 3, o.y + head + 2 * rowH - 3);   // (inside the table's border - user 2026-10-29)
    V.show = n =>{ el.style.height = px(head + n * rowH); el.classList.toggle("pv-vt-2", n === 2);
      if(n >= 3) K.show(V.line); };
    V.lightRow = (r, on)=> V.bands[r].classList.toggle("on", on !== false);
    V.moveBy = (dy, ms)=>{ if(!dy) return K.wait(0); V.y += dy; PVSFX.move();
      [el, V.line].forEach(e => K.shift(e, 0, dy, ms));
      V.rows.forEach(R =>{ R.y += dy; R.ghosts.forEach(g => K.shift(g, 0, dy, ms)); R.relayout(ms); });
      return K.wait(ms); };
    V.ghosts = ()=> V.rows.flatMap(R => R.ghosts);
    return V;
  }
  /* the written sum: a / + b / a line / ? - placed (and moved, resized) by place(cx, ys = the three rows' middles, h) */
  function vcards(sc, a, b, cx, ys, h){
    const mk = (n, cls)=> K.numCard(sc, n, 0, 0, h, "pv-vc " + cls);
    const W = { a: mk(a, "pv-ea"), b: mk(b, "pv-eb"), q: mk(null, "pv-q") };
    W.plus = add(sc, "div", "pv-op pv-vc-plus"); W.plus.textContent = "+";
    W.line = add(sc, "i", "pv-vc-line");
    W.place = (cx, ys, h, ms)=>{ W.cx = cx; W.ys = ys; W.h = h;
      const w = h * 1.55, size = e =>{ e.style.height = px(h); e.style.fontSize = px(h * .7); e.style.minWidth = px(w); e.style.borderRadius = px(h * .28); };
      const to = (e, x, y)=> ms ? glide(e, { x, y }, ms, false) : (setXY(e, x, y), Promise.resolve());
      [W.a, W.b, W.q].forEach(size); W.plus.style.fontSize = px(h * .78); W.line.style.width = px(w + 64);
      return Promise.all([to(W.a, cx, ys[0] - h / 2), to(W.b, cx, ys[1] - h / 2), to(W.q, cx, ys[2] - h / 2),
                          to(W.plus, cx - w / 2 - h * .62, ys[1] - h * .42), to(W.line, cx - w / 2 - 56, (ys[1] + ys[2]) / 2 - 3)]); };
    /* the answer: two empty boxes with a "?", tens and ones (user 2026-10-29), each filled when its digit is known */
    W.q.innerHTML = '<span class="pv-d pv-dt pv-qd">?</span><span class="pv-d pv-do pv-qd">?</span>';
    W.q._boxes = ()=> [...W.q.querySelectorAll(".pv-d")];
    W.fillDigit = (kind, v)=>{ const e = W.q.querySelector(kind === "t" ? ".pv-dt" : ".pv-do"); if(!e) return;
      e.textContent = String(v); e.classList.remove("pv-qd"); e.classList.add("pv-df"); pop(e); settleGreen(e);
      if(!W.q.querySelector(".pv-qd")) W.q.classList.add("filled"); };
    W.fill = n =>{ W.q.innerHTML = K.numHTML(n); W.q.classList.add("filled"); W.q.classList.remove("pv-typein"); pop(W.q); settleGreen(W.q); };
    W.all = ()=> [W.a, W.plus, W.b, W.line, W.q];
    W.place(cx, ys, h, 0);
    return W;
  }
  /* a number of the written sum "says": P2/P3's highlight on every page (SME 2026-12-01: "highlight alag alag hain … sabme
     kardo") - its boxes yellow for 1.1s with a beat, the number lit before it off */
  const sayEl = (e, ms)=>{ if(!e) return; const P = e.parentNode;
    if(P) [...P.children].forEach(x =>{ if(x !== e && x.classList.contains("pv-lit")){ x.classList.remove("pv-lit"); clearTimeout(x._litT); } });
    e.classList.add("pv-lit"); K.beat([e], 0); clearTimeout(e._litT); e._litT = setTimeout(()=> e.classList.remove("pv-lit"), ms || 1100); };
  /* the child moves one kind (the ones, then the tens - deck: "Tens are disabled") from the first two rows into the sum
     row: those blocks pulse, each tapped one flies down and leaves its grey copy; the other kind is dimmed meanwhile */
  async function moveKind(C, V, kind){
    const [R0, R1, S] = V.rows, other = kind === "o" ? "t" : "o", dim = [...R0.list(other), ...R1.list(other)];
    let fin = false; (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> false });   // (waiting for the child: the speaker may replay)
    dim.forEach(b => b.classList.add("pv-dim"));
    try{ await K.tapAcross(C, [R0, R1], S, kind); } finally { fin = true; dim.forEach(b => b.classList.remove("pv-dim")); }
    C.guard(); await C.wait(250);
  }
  /* the game moves them by itself (the help ladder's last step): the ones, then the tens */
  async function autoMove(C, V){
    const [R0, R1, S] = V.rows;
    for(const kind of ["o", "t"]){ for(const R of [R0, R1]) for(const b of R.list(kind).slice()){ K.transfer(b, R, S, 560); await C.wait(kind === "o" ? 160 : 200); }
      await C.wait(600); }
  }
  /* the sum row alone, moved to (cx, y): the stacked table and its first two rows (blocks, grey copies, cards) go; a one-row
     table with the same head comes in there and the sum's blocks glide into it with the "?" (deck: "Move the sum PV
     table to the center, replacing the first two PV tables") */
  /* keep (G2/G3, SME 2026-10-30 "change screen"): the written sum stays - a / + b / line / ? beside it, smaller, its "?"
     level with the row */
  async function soloSum(C, V, W, cx, y, keep){
    const S = V.rows[2], dx = cx - V.cx, dy = y + V.head - S.y;
    [V.el, V.line, ...V.rows[0].all(), ...V.rows[1].all(), ...V.ghosts(), ...(keep ? [] : [W.a, W.b, W.plus, W.line])].forEach(e => e.classList.add("pv-gone"));
    PVSFX.move();
    const T = add(V.sc, "div", "pv-table pv-vt pv-vt-solo pv-hide", "width:" + px(V.W) + ";height:" + px(V.head + V.rowH) + ";--head:" + px(V.head));
    T.innerHTML = V.el.innerHTML; T.querySelectorAll(".pv-vt-r0, .pv-vt-r1").forEach(e => e.remove());
    T.querySelector(".pv-vt-r2").style.top = px(V.head);
    setXY(T, V.x + dx, y); await C.wait(260); K.show(T);
    S.th = T.querySelector(".pv-th-t"); S.oh = T.querySelector(".pv-th-o"); V.solo = T;
    S.x += dx; S.y += dy; S.relayout(620);
    if(keep){ const h = 62, qy = S.y + V.rowH / 2, st = h + 24; await W.place(W.cx + dx, [qy - 2 * st, qy - st, qy], h, 620); }
    else await glide(W.q, { x: W.q._x + dx, y: S.y + V.rowH / 2 - W.h / 2 }, 620, false);
    C.guard();
    await C.wait(250);
  }
  /* the sum row alone (soloSum) grows by s about (px0, its middle) - its table and blocks together, in one layer; the written sum
     stays where it is. Resolves with the table's new bottom (SME 2026-12-01, P1: "the final table seems small and there are some
     empty space") */
  async function growSolo(C, V, s, px0){
    const S = V.rows[2], py = S.y + V.rowH / 2;
    const g = add(V.sc, "div", "pv-grow", "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform-origin:" + px(px0) + " " + px(py));
    g.appendChild(V.solo); S.all().forEach(b => g.appendChild(b));
    if(K.reduce()) g.style.scale = String(s);
    else await g.animate([{ scale: "1" }, { scale: String(s) }], { duration: 560, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" }).finished.catch(()=>{});
    C.guard();
    return py + (S.y + V.rowH - py) * s;
  }
  /* a layer for a stacked table and its written sum that can be shown smaller for a while (user 2026-12-03: "when adding the
     blocks the table should get little smaller to adjust the plus buttons and after adding all the blocks, the table size gets
     increase"): whatever is made in Z.el scales together about (cx, y) - the table's top middle. Z.to(s, ms) */
  function zoomLayer(sc, cx, y){
    const el = add(sc, "div", "pv-zoom", "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform-origin:" + px(cx) + " " + px(y));
    const Z = { el, s: 1, to(s, ms){ Z.s = s; ms = K.reduce() ? 0 : (ms == null ? 600 : ms);
      el.style.transition = ms ? "scale " + ms + "ms cubic-bezier(.3,.7,.3,1)" : "none"; el.style.scale = String(s);
      return new Promise(r => setTimeout(r, ms + 40)); },
      move(dx, dy, s, ms){ Z.s = s; ms = K.reduce() ? 0 : (ms == null ? 600 : ms); const e = " " + ms + "ms cubic-bezier(.3,.7,.3,1)";
        el.style.transition = ms ? "scale" + e + ", translate" + e : "none"; el.style.translate = px(dx) + " " + px(dy); el.style.scale = String(s);
        return new Promise(r => setTimeout(r, ms + 40)); } };
    return Z;
  }
  /* the sum row alone (soloSum) moves so its top-left is (x, y), s times its size - its table and blocks together, in one layer
     (P2 / P3's 2nd help, the sketch - user 2026-12-03) */
  async function moveSolo(C, V, x, y, s){
    const S = V.rows[2], T = V.solo, ox = T._x, oy = T._y;
    const g = add(V.sc, "div", "pv-grow", "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform-origin:" + px(ox) + " " + px(oy));
    g.appendChild(T); S.all().forEach(b => g.appendChild(b));
    const to = "translate(" + px(x - ox) + "," + px(y - oy) + ") scale(" + s.toFixed(3) + ")";
    if(K.reduce()) g.style.transform = to;
    else await g.animate([{ transform: "none" }, { transform: to }], { duration: 600, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" }).finished.catch(()=>{});
    C.guard();
  }
  return { vtable, vcards, sayEl, moveKind, autoMove, soloSum, growSolo, moveSolo, zoomLayer };
})());
/* the stacked table's sizes: inside the tutorial card / under the header band (the three rows, a rod tall each, in the
   room each screen has); cards: the written sum's column (x, card height) */
/* QA (user 2026-10-29: "add submenu for game part … I have to play the entire game to test one part"): where the game
   starts - the ?dev=1 menu's game list (window.PV_GAME_JUMP, used once) or ?gm=2.total in the address. part: meet | make |
   make_b (Rohan's number) | total; a keypad activity: meet | type; or final. null: from the start. */
function pvGameJump(){
  let j = window.PV_GAME_JUMP; window.PV_GAME_JUMP = null;
  if(!j){ const q = new URLSearchParams(location.search).get("gm");
    if(q){ const [a, p] = q.split("."); j = a === "final" ? { part: "final" } : { i: parseInt(a, 10) || 1, part: p || "meet" }; } }
  return j || null;
}
/* a child walking in side view, as a cut-out puppet (user 2026-10-30: "the walking does not feel good") - the game's
   walks and the cover's (user 2026-11-02). Its side picture (char_<who>_side, facing right, legs apart) is three layers:
   the body, and each leg turning on the hip (S = the card's kids[].side, tools/make_walk.py) - the legs swing through each
   other step after step (easing at each end, as a pendulum), the body rises a little as they pass, and the step is timed
   to the ground covered so the feet do not slide; mirrored when walking left. H its height, (x, foot) its foot point, dx
   the way it walks in ms; dress(bob, W, H): adds what the child carries (it bobs with them - the cover's blocks). Resolves
   when there (the puppet gone). */
function pvWalk(parent, cls, src, S, H, x, foot, dx, ms, dress){
  const { add, px, setXY } = PVK, W = H * S.ar, P = add(parent, "div", cls, "width:" + px(W) + ";height:" + px(H));
  setXY(P, x - W / 2, foot - H); P.style.scale = dx < 0 ? "-1 1" : "";
  const bob = add(P, "div", "gm-walk-in"), hip = S.px * 100 + "% " + S.py * 100 + "%", c = S.cut * 100, t = c - 12, sp = S.split * 100;
  const part = (css, turn)=>{ const im = add(bob, "img", "", "width:" + px(W) + ";height:" + px(H) + ";" + css + (turn ? ";transform-origin:" + hip : "")); im.src = src; im.alt = ""; return im; };
  /* each leg reaches up under the body, narrowing to the middle of the hips there - a full-width top would swing out
     past the body's outline as the leg turns */
  const back = part("clip-path:polygon(" + (sp - 6) + "% " + t + "%," + sp + "% " + t + "%," + sp + "% 100%,0 100%,0 " + (c - 1) + "%)", true),
        front = part("clip-path:polygon(" + sp + "% " + t + "%," + (sp + 6) + "% " + t + "%,100% " + (c - 1) + "%,100% 100%," + sp + "% 100%)", true);
  /* the body over the legs' tops - its lower edge fades out across the hips (a straight cut showed as a seam) */
  const fade = "linear-gradient(to bottom,#000 " + (c - 3) + "%,transparent " + (c + .5) + "%)";
  part("-webkit-mask-image:" + fade + ";mask-image:" + fade);
  if(dress) dress(bob, W, H);
  const leg = (1 - S.py) * H, stride = 2 * leg * Math.sin(S.a * Math.PI / 360);   // (the feet's distance apart)
  const T = Math.max(380, 2 * stride / (Math.abs(dx) / ms)), it = ms / T;      // one cycle = two steps over the ground they cover
  front.animate([{ rotate: "0deg" }, { rotate: S.a + "deg" }, { rotate: "0deg" }], { duration: T, iterations: it, easing: "ease-in-out" });
  back.animate([{ rotate: "0deg" }, { rotate: -S.a + "deg" }, { rotate: "0deg" }], { duration: T, iterations: it, easing: "ease-in-out" });
  bob.animate([{ translate: "0 0" }, { translate: "0 " + (-S.bob * H) + "px" }, { translate: "0 0" }], { duration: T / 2, iterations: it * 2, easing: "ease-in-out" });
  const a = P.animate([{ translate: "0 0" }, { translate: dx + "px 0" }], { duration: ms, easing: "linear" });
  return new Promise(r =>{ a.onfinish = a.oncancel = ()=>{ P.remove(); r(); }; });
}
const PV_ADD_LAY = {
  tut:  { cx: 560, y: 104, G: 22, rowH: 176, head: 48, cardX: 1020, cardH: 84, onesK: 1.15 },   // (the taller card - lead review 2026-12-03: rods 144 tall (were 111), the ones as before; bottom 612, clear of the → button)   // (T2 has no heading - user 2026-10-29: the table grows into its room; bottom 586, clear of the → button)
  main: { cx: 480, y: 146, G: 19, rowH: 150, head: 44, cardX: 890, cardH: 74 },   // (G1, the + buttons under it: rows 150 - were 136; rods 123 tall - were 111 - user 2026-12-03)
  /* (user 2026-11-20, lead review as File6: "increase the size of table where it's possible") G2 - G4 - no + box under the table: bigger rows and blocks,
     the table a little left so it clears the written sum */
  big:  { cx: 568, y: 146, G: 22, rowH: 178, head: 48, cardX: 1018, cardH: 80 },   // (G1-G3: centred - user 2026-12-03)
  bigPad: { cx: 395, y: 146, G: 22, rowH: 178, head: 48, cardX: 845, cardH: 80 }    // (G4: the table, written sum and keypad centred together)   // (G2-G4: rows 178 - were 150; rods 146 tall - were 123 - user 2026-12-03)
};
/* the rows' middles of a stacked table (where the written sum's cards stand) */
const pvAddYs = V => V.rows.map(R => R.mid());
/* "3 इकाई और 4 इकाई मिलाकर हुई, 7 इकाई।" - the sum's blocks of that kind from the first row beat on "3 इकाई", the second's on
   "4 इकाई", all of them and the column's head on "7 इकाई" (deck: "Highlights the blocks on the sum card in sync") - and on
   "7 इकाई" the 7 goes into the answer's ones box (user 2026-10-29) */
/* SME 2026-10-30: and the written sum's digits glow in sync - the first number's on "3 इकाई", the second's on "4 इकाई",
   the answer's on "7 इकाई"; the glow goes when the line ends */
function pvAddSumLine(C, V, W, kind, role){
  const d = C.slide.data, S = V.rows[2], c = ((d.cues || {})[role]) || { a: .1, b: .35, s: .75 }, from = r => S.list(kind).filter(b => b._row === r);
  const v = pvSplit(d.a + d.b)[kind], L = PVK.lightDigit, off = ()=> [W.a, W.b, W.q].forEach(e => L(e, kind, false));
  return C.cue(role, [[c.a, ()=>{ PVK.beat(from(0), 60); L(W.a, kind); }],
                      [c.b, ()=>{ PVK.beat(from(1), 60); L(W.a, kind, false); L(W.b, kind); }],
                      [c.s, ()=>{ PVK.beatCol(S, kind); L(W.b, kind, false); W.fillDigit(kind, v); L(W.q, kind); sfxPop(); }]]).finally(off);
}
/* "अब हमारे पास कुल 3 दहाइयाँ और 7 इकाइयाँ हैं, यानी 37": on "3 दहाइयाँ" the rods beat and the sum's card gets its number (its
   tens digit lit), on "7 इकाइयाँ" the cubes and its ones digit, on "37" the card (deck: "Highlight the rods, blocks, digits
   on the card and the number 37 in sync with the VO") */
function pvAddTotal(C, V, W){
  const d = C.slide.data, S = V.rows[2], c = (d.cues || {}).total || { t: .35, o: .55, n: .85 }, K = PVK;
  return C.cue("total", [[c.t, ()=>{ K.beatCol(S, "t"); if(!W.q.classList.contains("filled")) W.fill(d.a + d.b); K.lightDigit(W.q, "t", true, 1100); }],
                         [c.o, ()=>{ K.beatCol(S, "o"); K.lightDigit(W.q, "t", false); K.lightDigit(W.q, "o", true, 1100); }],
                         [c.n, ()=>{ K.lightDigit(W.q, "o", false); K.sayEl(W.q); }]]);
}
/* the cards' 3rd wrong answer: "सही जोड़ वाली संख्या यह है।" / "सही संख्या यह है।" - the hand comes on the right card on "यह है" and stays
   until it is tapped (SME 2026-12-01: "sahi jod wali snkhya yeh hain… to hand nudge ajaye") */
function pvReveal(C, M){
  const h = ((C.slide.data.cues || {}).reveal || {}).h, on = ()=>{ if(C.alive() && M.right && M.right.isConnected) placeNudge(M.right); };
  return h != null ? C.cue("reveal", [[h, on]]) : C.say("reveal").then(on);
}
/* a line naming a, b and the sum ("इसलिए, 23 और 14 को जोड़ने पर 37 मिलता है।", "शाबाश! 42 और 35 का जोड़ 77 है।"): each card says its number */
function pvAddSay(C, W, role){
  const c = ((C.slide.data.cues || {})[C.right(role)]) || ((C.slide.data.cues || {})[role]) || { a: .2, b: .4, n: .75 }, K = PVK;
  return C.cue(role, [[c.a, ()=> K.sayEl(W.a)], [c.b, ()=> K.sayEl(W.b)], [c.n, ()=> K.sayEl(W.q)]]);
}

const PV_LAY = {
  /* blk / pad: the blocks' width and the tables' inner margin - as big as each screen's two rows of tables allow
     (the sibling's review 2026-10-14 "make the cubes look bigger"; a rod is 6.7 blocks tall). eqY / eqH: this lesson's
     take-away row on the tutorial card stands where its number cards do */
  tut:  { numY: 142, numH: 84, eqY: 142, eqH: 84, tableY: 250, sumY: 476, cube: 29, blk: 28, pad: 10, cxL: 451, cxR: 881, cx: 666 },   // inside the tutorial card
  main: { eqY: 166, eqH: 62, tableY: 254, sumY: 466, cube: 29, blk: 28, pad: 10, cxL: 410, cxR: 922, cx: 666 }    // under the header band
};
const pvSplit = n =>({ t: Math.floor(n / 10), o: n % 10 });
/* user 2026-11-20: "the sum number box gets green after adding but it remains green ... it should be normal" - an answer box (or
   digit) turned green as its number comes in goes back to the normal box after a moment (.pv-settled - style.css) */
function settleGreen(el, ms){ if(!el) return; clearTimeout(el._sgT); el.classList.remove("pv-settled");
  el._sgT = setTimeout(()=>{ if(el.isConnected) el.classList.add("pv-settled"); }, ms || 1200); }
/* the keypad pages (P1, P4) in the sibling's layout (MTG2A01_L03_S01 PV_NUMPAD, user 2026-10-22): the one table on the left,
   level with the 3 x 4 pad's middle; the pad on the right under the "?"; the equation spread over them - a over the दहाई
   column, b over the इकाई column, the − between, the "=" midway to the "?" - and the child types into the "?" */
const PV_PADL = { eqY: 162, eqH: 100, tcx: 470, qx: 1100, padY: 296, padH: 356 };
function pvPadPage(sc, L, d, hidden){
  const K = PVK, P = PV_PADL, T = pvTable(sc, L, P.tcx, L.tableY);
  if(hidden) T.el.classList.add("pv-hide");      // (before anything is measured: no fade-out flash - user 2026-10-23)
  T.move(0, Math.round(P.padY + P.padH / 2 - T.H / 2) - T.y, 0);
  const mid = h => T.x + h.offsetLeft + h.offsetWidth / 2, ca = mid(T.th), cb = mid(T.oh);   // (layout sizes: right during a slide-in too)
  const E = K.spreadEq(sc, d.a, d.b, "−", { a: ca, op: (ca + cb) / 2, b: cb, eq: 0, q: P.qx }, P.eqY, P.eqH);
  K.setXY(E.eq, (cb + E.b.offsetWidth / 2 + P.qx - E.q.offsetWidth / 2) / 2, E.eq._y);
  return { T, E, padAt: { cx: P.qx, y: P.padY } };
}
/* every table of the lesson is the same size (SME review 3): its tens column is wide enough for nine rods */
const pvTable = (sc, L, cx, y)=> PVK.table(sc, { cx, y, cube: L.cube, blk: L.blk, pad: L.pad, tensMax: 9, tensFinal: 0, onesMax: 9 });
/* (user 2026-12-09: "when we click on speaker button the last VO plays which is correct but I want the last animation also plays")
   the speaker replays the page's last line WITH its animation where the page has given one (C.fx[role] - HTO.fx); C.replayAs: a page
   whose screen has moved past its last line says a line of its own for it (T4's three tables) */
function pvReplay(C){ state.replayAudio = ()=>{ if(isPlaying || !C.alive()) return; const r = C.replayAs || C.cur; if(!r) return;
    const f = C.fx && (C.fx[r] || C.fx[String(r).replace(/_late$/, "")]);
    try{ Promise.resolve(f ? f() : C.say(r)).catch(()=>{}); }catch(e){ console.error(e); } };
  if(C.seq === undefined) C.seq = true;   // (user 2026-11-20, as File6: the page is "talking" from its first frame - its speaker never blinks blue before its first line)
  /* [QA BUG_09 / 04 / 07, as HI02H11_L02_S02] the speaker of the page: it takes a tap only when the page is WAITING FOR THE CHILD
     (a build / take-away / cards / keypad step that is not itself talking) or its flow has ended - never while the page
     talks (its opening lines and the pauses between them, a hint sequence, the lines after a right answer), and never
     once the page is answered. While the page talks its chip pulses steadily (no on-off between two lines). */
  const waits = ()=> (C.waits || []).some(w => w.live() && !w.busy());
  const sync = ()=>{ if(!C.alive()) return false;
    const waiting = waits();
    state.speakerLive = !state.slideDone && !state.locked && (!C.seq || waiting);
    state.seqTalk = !!C.seq && !waiting && !state.slideDone;
    pvChipPaint(); return true; };
  /* (round 30) for setPlaying: is this page waiting for the child right now (a line just over) - then its speaker comes back at
     once; and the chip repainted then, not at the next tick */
  state.pvWaiting = ()=> C.alive() && !state.slideDone && !state.locked && waits(); state.pvSync = sync;
  sync(); const iv = setInterval(()=>{ if(!sync()) clearInterval(iv); }, 120);
}
/* (round 26 - File1 2026-12-14, the QA sheet's Sheet1 BUG_07: "There should be no ability to play the sound after answer is chosen") the
   answer is in: the speaker takes no tap from this very tap - the right digit on P1-P3 - not only at the next state check (pvReplay's
   sync, up to 0.12 s later). The page's own state keeps it so; this does it at once */
function pvSpeakerOff(){ state.speakerLive = false; pvChipPaint(); }
function pvChipPaint(){
  const chip = document.querySelector("#slideHost .tut-audio") || document.getElementById("audioChip"); if(!chip) return;
  chip.classList.toggle("chip-wait", state.speakerLive === false);
  if(state.seqTalk) chip.classList.add("playing");
  else if(!isPlaying) chip.classList.remove("playing");
}
/* two tables side by side, as far apart as they need to be (an 8-rod table is wider than a 3-rod one) */
function pvPair(TA, TB, cx, gap, minHalf){
  const half = Math.max(Math.max(TA.W, TB.W) / 2 + (gap || 34), minHalf || 0);
  return Promise.all([TA.move(cx - half - (TA.x + TA.W / 2), 0, 650), TB.move(cx + half - (TB.x + TB.W / 2), 0, 0)]);
}
/* the end screen's arrow: tappable (and glowing) once the celebration line has ended (user 2026-12-02) */
function pvEndReady(){ const eb = $("endBtn"); if(!eb || !eb.classList.contains("show") || eb.dataset.done === "1") return; eb.disabled = false; eb.classList.add("hint-glow"); }
function pvCelebrate(){ sfxCorrect(); try{ confettiCannon(); }catch(e){} setSwMood("happy"); }
/* the story screen of T1 (deck page 2): the two people's portraits over their blocks - Meera's 25, Aman's own 13 in grey -
   and the cards under them, 25 − 13 = ?. gR: the blocks of the answer (a group under the "?", not made yet) */
/* the story screen of T1 (and T2's end) - user 2026-10-23, after the reference picture: ONE ROW - Meera's portrait on the left,
   her 25 blocks beside her (the cubes a little apart), some space, then Aman's portrait with no blocks; the equation
   25 − 13 = ? under the row, in the middle. gB: the places beside Aman where blocks given to him stand (made, hidden). */
function pvStoryScene(sc, d, dy){
  dy = dy || 0;                                                 // (T2's ending stands dy higher - SME review 5)
  const K = PVK, AV = 124, MIDY = 318 + dy, BH = 190, BOT = MIDY + BH / 2, GAP = 6, EY = 452 + dy, EH = 72;   // (user 2026-10-23: up - the equation was on the next button)
  const XA = 400, XB = 830, BX = 150;                       // the two portraits' centres; their blocks BX to the right
  const [P0, P1] = d.people, diff = d.a - d.b;
  const S = { BOT, BH, diff, amanAt: { x: XB, y: MIDY } };
  S.pA = K.person(sc, P0.who, P0.name, XA, MIDY - AV / 2, AV); S.pB = K.person(sc, P1.who, P1.name, XB, MIDY - AV / 2, AV);
  S.gA = K.group(sc, d.a, XA + BX, BOT, BH, GAP).make();
  S.gB = K.group(sc, d.b, XB + BX, BOT, BH, GAP);
  S.gAm = S.gB.make(); S.gAm.all().forEach(x => x.style.visibility = "hidden");      // (Aman has no blocks of his own)
  S.cs = S.gA.cs;
  const E = K.equation(sc, d.a, d.b, 666, EY, EH, "−");
  S.E = E; S.cA = E.a; S.minus = E.op; S.cB = E.b; S.eqs = E.eq; S.cQ = E.q;
  S.parts = ()=> [S.pA, S.pB, ...S.gA.all(), S.cA, S.minus, S.cB, S.eqs, S.cQ];
  /* user 2026-10-23: when the VO says "मीरा" / "अमन" that child's portrait lights (a ring of light, a beat) */
  S.hl = who =>{ const e = who === P1.who ? S.pB : S.pA; if(!e) return; e.classList.remove("pv-person-hl"); void e.offsetWidth; e.classList.add("pv-person-hl"); };
  /* the card's name cues for a role, added to that role's own cues */
  S.names = (cues, role, list)=> (list || []).concat(((cues && cues.names) || {})[role] ? cues.names[role].map(([f, who])=> [f, ()=> S.hl(who)]) : []);
  return S;
}
const PVModules = {
  STORY_SUB: {
    /* deck page 2 / "Appear the first screen" - "कितने बचे?", in the sibling's STORY page: the two people's round
       portraits over their blocks and the number cards under them (its COL / sizes). Meera (the sibling's girl, Tara's art)
       has 25 blocks; on "उनमें से तेरह ब्लॉक्स मीरा ने अमन को दिए हैं।" Aman's 13 (1 rod + 3 cubes) come in under him, grey,
       and Meera keeps all her 25 in view (SME review 3); the cards follow the VO ("Sync the numbers and signs with the VO"): 25, − 13, = ?.
       mode "answer": the page as it was left; "…तो बचे 12।" lights Meera's blocks; on "अब इस डिब्बे में 12 आएगा।" a copy of
       them moves into the third column and the "?" becomes 12. data: { mode, a, b, people:[{who}, {who}], fill_at }.
       audio: a, b, ask, learn | a, b, c. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc);
      state.ownsAudio = true; setNavActive(false); pvReplay(C);
      const S = pvStoryScene(sc, d), { pA, pB, gA, cA, minus, cB, eqs, cQ } = S, CU = d.cues || {};
      const say = e =>{ e.classList.remove("pv-say"); void e.offsetWidth; e.classList.add("pv-say"); };
      S.parts().forEach(e => e.classList.add("pv-hide"));
      K.run(C, async ()=>{
        await C.wait(250);
        await C.cue("a", S.names(CU, "a", [[0.05, ()=>{ K.show(pA); gA.all().forEach((x, i)=> setTimeout(()=>{ if(C.alive()){ K.show(x); if(i % 3 === 0) PVSFX.appear(); } }, 120 + i * 55)); }],
                          [0.6, ()=>{ K.show(cA); sfxPop(); }]]));
        await C.cue("b", S.names(CU, "b", [[0.05, ()=>{ K.show(pB); sfxPop(); }], [0.72, ()=>{ K.show(minus); K.show(cB); sfxPop(); }]]));
        C.guard();
        await C.cue("ask", S.names(CU, "ask", [[0.15, ()=> K.show(eqs)], [0.6, ()=>{ K.show(cQ); cQ.classList.add("pulse"); }]]));
        const cl = CU.learn || { a: .3, b: .5, q: .8 };                      // (S02: the times measured from the clip)
        if(C.has("learn"))                                                   // (the second story page has no "learn" line - user 2026-10-27)
          await C.cue("learn", [[cl.a, ()=> say(cA)], [cl.b, ()=> say(cB)], [cl.q, ()=>{ cQ.classList.remove("pulse"); void cQ.offsetWidth; cQ.classList.add("pulse"); }]]);
        setNavActive(true);
      });
    }
  },
  PV_SUB_DEMO: {
    /* deck page 3 (+ page 3 folded in) - one table throughout (SME review 3): Swiftee's hand builds 25 with the + buttons
       (each pulses as its column is named); the table pops; then 25 − 13 in the same table: Swiftee takes 3 ones away
       (each pops out where it stands, a grey copy stays), the CHILD takes the ten (idle 3s: the hand); the columns beat as
       the VO names what is left; "= 12" beside the table; on "12 आएगा" it goes into the "?", the table goes and the
       equation grows into the card's middle. No glow anywhere - beats. data: { a, b, idle_ms, fill_at, cues }. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), L = PV_LAY.tut, CU = d.cues || {};
      state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
      const A = pvSplit(d.a), B = pvSplit(d.b), R = pvSplit(d.a - d.b);
      const prompt = host.closest(".tut-card").querySelector(".tut-prompt");
      const card = K.numCard(sc, d.a, L.cx, L.numY, L.numH);
      const TA = pvTable(sc, L, L.cx, L.tableY); TA.el.classList.add("pv-hide");
      const E = K.equation(sc, d.a, d.b, L.cx, L.eqY, L.eqH, "−"); E.el.classList.add("pv-hide");
      const say = e =>{ e.classList.remove("pv-say"); void e.offsetWidth; e.classList.add("pv-say"); };
      K.run(C, async ()=>{
        await C.wait(250);
        await C.cue("head", [[0.2, ()=> K.pop(card)]]);
        const src = K.sources(sc, TA, TA.y + TA.H + 14);
        await C.cue("intro", [[0.45, ()=>{ K.showTable(TA); src.show(); }]]);
        [src.t, src.o].forEach(g => g.classList.add("demo", "off"));
        const cd = CU.digits || { t: .3, o: .6 };
        await C.cue("digits", [[cd.t, ()=>{ K.lightDigit(card, "t", true, 1100); K.beat([src.t], 0); }],
                               [cd.o, ()=>{ K.lightDigit(card, "t", false); K.lightDigit(card, "o", true, 1100); K.beat([src.o], 0); }]]);
        await C.wait(200); K.lightDigit(card, "o", false);
        const H = K.hand(sc);
        await Promise.all([C.say("tens"), C.wait(700).then(()=> K.demoAdd(C, H, src.t, TA, A.t, "t"))]);
        await Promise.all([C.say("ones"), C.wait(700).then(()=> K.demoAdd(C, H, src.o, TA, A.o, "o"))]);
        H.off();
        await C.cue("built", [[0.15, ()=> K.popTable(TA)]]);
        GameBus.emit("pv_build_done", { slide_id: slide.id });
        /* the take-away, in the same table */
        src.fade(); card.classList.add("pv-gone"); prompt.classList.add("pv-gone");
        await C.wait(350);
        /* each part of 25 − 13 = ? comes in as it is said: 25 on "25", − on "में से", 13 on "13", = ? on "घटाते"; then the 13's
           tens / ones digits light on "1 दहाई" / "3 इकाई" */
        const eqP = [E.a, E.op, E.b, E.eq, E.q]; eqP.forEach(e => e.classList.add("pv-hide")); K.show(E.el);
        const inn = (...els)=>{ els.forEach(e => K.show(e)); sfxPop(); };
        const cs = CU.sub || { a: .12, op: .2, b: .3, q: .4, t: .62, o: .8 };
        await C.cue("sub", [[cs.a, ()=> inn(E.a)], [cs.op, ()=> inn(E.op)], [cs.b, ()=> inn(E.b)], [cs.q, ()=> inn(E.eq, E.q)],
                            [cs.t, ()=> K.lightDigit(E.b, "t", true, 1100)], [cs.o, ()=>{ K.lightDigit(E.b, "t", false); K.lightDigit(E.b, "o", true, 1100); }]]);
        eqP.forEach(e => K.show(e));
        K.lightDigit(E.b, "o", false);
        TA.rods.forEach(x => x.classList.add("pv-dim"));                       // "Tens are disabled"
        await C.say("rm_ones");                                               // SME review 5: then a count on each of her taps
        await K.demoRemove(C, H, TA, "o", B.o, null, j => C.sayNum(j + 1));
        H.off(); TA.rods.forEach(x => x.classList.remove("pv-dim"));
        await C.cue("ones_left", [[(CU.ones_left || { o: .8 }).o, ()=> K.beatCol(TA, "o")]]);
        await C.say("rm_tens");
        await K.removeChild(C, TA, { t: B.t, o: B.o }, { only: "t", idle: d.idle_ms || 3000, settle: 0, hand: true }); C.guard();
        await C.cue("tens_left", [[(CU.tens_left || { t: .8 }).t, ()=> K.beatCol(TA, "t")]]);
        const midY = TA.y + TA.head + TA.pad + TA.inH / 2;
        const eqS = K.add(sc, "div", "pv-op pv-sym pv-hide", "font-size:46px"); eqS.textContent = "="; K.setXY(eqS, TA.x + TA.W + 32, midY - 26);
        const tot = K.numCard(sc, d.a - d.b, TA.x + TA.W + 100, midY - 28, 56); tot.classList.add("pv-hide", "pv-total");
        TA.extra.push(eqS, tot);
        const ct = CU.total || { t: .5, o: .7, n: .85 };
        await C.cue("total", [[ct.t, ()=> K.beatCol(TA, "t")], [ct.o, ()=> K.beatCol(TA, "o")], [ct.n, ()=>{ K.show(eqS); K.show(tot); sfxPop(); }]]);
        H.el.remove();
        await C.wait(500);
        /* SME review 4: "at the end of T2 bring back the last visual from T1": the table and the equation go, T1's screen (the
           people, Meera's 25, Aman's 13 in grey, 25 − 13 = ?) comes back; "…तो बचे 12।" - the 12 come in under the "?";
           "अब इस डिब्बे में 12 आएगा।" - the "?" becomes 12; "यानी मीरा के पास कुल 12 ब्लॉक्स बचे।" - the 12 beat */
        const SD = (CARD.slides.find(x => x.type === "STORY_SUB") || {}).data;
        if(SD && C.has("story_a")){
          TA.fade(); E.el.classList.add("pv-gone"); PVSFX.move();
          await C.wait(550); C.guard();
          /* user 2026-10-23: the T1 row - Aman has no blocks; on "तेरह घटाए" 13 of Meera's 25 (1 rod, 3 cubes) go over to him
             (copies) and hers turn grey where they stand; on "बचे 12" her 12 left beat; "12 आएगा" fills the "?" */
          const S = pvStoryScene(sc, SD, -34), aman = S.gAm.all();
          const all = S.parts(); all.forEach(e => e.classList.add("pv-hide"));
          all.forEach((e, i)=> setTimeout(()=>{ if(C.alive()){ K.show(e); if(i % 4 === 0) PVSFX.appear(); } }, i * 30));
          await C.wait(all.length * 30 + 450); C.guard();
          const RR = pvSplit(d.a - d.b), BB = pvSplit(d.b);
          const rods = S.gA.all().filter(x => x._kind === "t"), cubes = S.gA.all().filter(x => x._kind === "o");
          const goR = rods.slice(rods.length - BB.t), goC = cubes.slice(cubes.length - BB.o);
          const kept = [...rods.slice(0, rods.length - BB.t), ...cubes.slice(0, cubes.length - BB.o)];
          const toA = { t: aman.filter(x => x._kind === "t"), o: aman.filter(x => x._kind === "o") };
          /* (user 2026-10-23: they do not leave her 25 - a copy of each goes to Aman, and hers turns grey where it stands, so
             it reads as "taken out of the 25") */
          const give = ()=>{ PVSFX.move();
            [...goR.map((x, j)=> [x, toA.t[j]]), ...goC.map((x, j)=> [x, toA.o[j]])].forEach(([x, to], n)=>
              K.wait(n * 90).then(()=>{ if(!to || !C.alive()) return; const c = K.block(sc, x._kind, x._x, x._y, x._kind === "t" ? S.BH : S.cs);
                x.classList.add("pv-taken");
                /* SME review 5: each goes into Aman's picture and is gone (he holds no blocks on the screen) */
                const at = S.amanAt;
                K.glide(c, { x: at.x - c._w / 2, y: at.y - c._h / 2 }, 650, true).then(()=>{
                  c.animate([{ scale: "1", opacity: 1 }, { scale: ".2", opacity: 0 }], { duration: 260, easing: "ease-in" }).onfinish = ()=> c.remove();
                  if(n === 0 || n === goR.length + goC.length - 1) K.beat([S.pB], 0); }); })); };
          const cy = CU.story || { a: .25, b: .45, n: .78, c: .55 };
          await C.cue("story_a", [[cy.a, ()=>{ say(S.cA); K.beat(S.gA.all(), 25); }], [cy.b, ()=>{ say(S.cB); give(); }],
                                  [cy.n, ()=> K.beat(kept, 60)]]);
          await C.cue("story_b", [[0.12, ()=> S.cQ.classList.add("pulse")],
                                  [d.fill_at || 0.5, ()=>{ S.cQ.classList.remove("pulse"); S.cQ.innerHTML = K.numHTML(d.a - d.b); S.cQ.classList.add("filled"); K.pop(S.cQ); sfxCorrect(); }]]);
          C.guard(); try{ confettiCannon(); }catch(e){} setSwMood("happy");
          if(C.has("story_c")) await C.cue("story_c", S.names(CU, "story_c", [[cy.c, ()=>{ K.beat(kept, 60); say(S.cQ); }]]));
        }
        await C.wait(600);
        setNavActive(true);
      });
    }
  },
  PV_REGROUP_DEMO: {
    /* S02 deck pages 3 and 4 - subtraction WITH regrouping, in one table (as S01's T2). data.demo true (page 3, 25 − 6): Swiftee's
       hand builds 25; "5 इकाई में से 6 इकाई नहीं घटाई जा सकती…"; on "हम 1 दहाई को यहाँ लाएँगे" a rod moves into the इकाई
       column and on "तोड़ेंगे" it opens into ten cubes (15 इकाई); Swiftee takes 6 away, counting; "= 19" beside the table; then
       the first screen comes back (deck: "Appear the first screen") and 19 lands in its "?" on "19 आएगा".
       data.demo false (page 4, 30 − 17): 30 − 17 = ? is asked first; the CHILD builds 30 (the + of the rods; the ones' + is off -
       0 ones); the ten opens with the VO as above; the child takes 7 ones (each counted) and 1 ten (idle 3s: the hand);
       "…यानी 13" fills the equation's "?". Beats, no glow. data: { a, b, demo, idle_ms, cues }. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {};
      const L = PV_LAY.tut;                                      // (pages 3 and 4 laid out alike - user 2026-10-27)
      state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
      const A = pvSplit(d.a), B = pvSplit(d.b), R = pvSplit(d.a - d.b), diff = d.a - d.b;
      const prompt = host.closest(".tut-card").querySelector(".tut-prompt");
      const card = K.numCard(sc, d.a, L.cx, L.numY, L.numH);
      if(audioFor(slide, "sub0")) card.classList.add("pv-hide");   // page 4 opens on the question: the card hidden from the first frame (it flashed - user 2026-10-27)
      const TA = pvTable(sc, L, L.cx, L.tableY); TA.el.classList.add("pv-hide");
      const E = K.equation(sc, d.a, d.b, L.cx, L.eqY, L.eqH, "−"); E.el.classList.add("pv-hide");
      const eqP = [E.a, E.op, E.b, E.eq, E.q];
      const say = e =>{ e.classList.remove("pv-say"); void e.offsetWidth; e.classList.add("pv-say"); };
      const inn = (...els)=>{ els.forEach(e => K.show(e)); sfxPop(); };
      const bT = ()=> K.beatCol(TA, "t"), bO = ()=> K.beatCol(TA, "o");
      /* each part of "a − b = ?" in as it is said (S01's T2): a, − on "में से", b, "= ?" on "घटाते" */
      const eqIn = async role =>{ eqP.forEach(e => e.classList.add("pv-hide")); K.show(E.el);
        const cs = CU[role] || { a: .12, op: .2, b: .3, q: .4 };
        await C.cue(role, [[cs.a, ()=> inn(E.a)], [cs.op, ()=> inn(E.op)], [cs.b, ()=> inn(E.b)], [cs.q, ()=> inn(E.eq, E.q)],
                           [cs.o, ()=> K.lightDigit(E.b, "o", true, 1100)]]);
        eqP.forEach(e => K.show(e)); K.lightDigit(E.b, "o", false); };
      K.run(C, async ()=>{
        await C.wait(250);
        const H = K.hand(sc);
        if(C.has("sub0")){ card.classList.add("pv-hide"); await eqIn("sub0"); await C.wait(300); }   // page 4: the question first
        else K.pop(card);                                                       // page 3: "On screen, only 25 is shown"
        const src = K.sources(sc, TA, TA.y + TA.H + 14), ci = CU.intro || { n: .5 };
        await C.cue("intro", [[0.05, ()=>{ if(!E.el.classList.contains("pv-hide")){ E.el.classList.add("pv-hide"); card.classList.remove("pv-hide"); K.pop(card); } }],
                              [Math.max(.45, ci.n), ()=>{ K.showTable(TA); src.show(); }]]);
        if(d.demo) [src.t, src.o].forEach(g => g.classList.add("demo", "off"));
        const cd = CU.digits || { t: .3, o: .6 };
        await C.cue("digits", [[cd.t, ()=>{ K.lightDigit(card, "t", true, 1100); K.beat([src.t], 0); }],
                               [cd.o, ()=>{ K.lightDigit(card, "t", false); K.lightDigit(card, "o", true, 1100); K.beat([src.o], 0); }]]);
        await C.wait(200); K.lightDigit(card, "o", false);
        if(d.demo){
          await Promise.all([C.say("tens"), C.wait(700).then(()=> K.demoAdd(C, H, src.t, TA, A.t, "t"))]);
          await Promise.all([C.say("ones"), C.wait(700).then(()=> K.demoAdd(C, H, src.o, TA, A.o, "o"))]);
          H.off();
        } else {
          await C.say("tens");                                                  // "आप दहाई के ब्लॉक्स बनाइए।" - the child taps the rods' + three times
          await K.childBuild(C, TA, d.a, src); C.guard();
        }
        await C.cue("built", [[0.15, ()=> K.popTable(TA)]]);
        GameBus.emit("pv_build_done", { slide_id: slide.id });
        src.fade(); card.classList.add("pv-gone"); prompt.classList.add("pv-gone");
        await C.wait(350);
        await eqIn("sub");
        /* "5 इकाई में से 6 इकाई नहीं घटाई जा सकती…": the 5 of 25 lights on "5 इकाई", the 6 on "6 इकाई"; both stay lit through the
           line (user 2026-10-27) */
        if(C.has("cant")){ const c = CU.cant || { o: .05, b: .25 };
          await C.cue("cant", [[c.o, ()=>{ K.lightDigit(E.a, "o", true, 1100); bO(); }], [c.b, ()=> K.lightDigit(E.b, "o", true, 1100)]]);
          K.lightDigit(E.a, "o", false); K.lightDigit(E.b, "o", false); }
        /* the ten: brought in on "हम 1 दहाई को यहाँ लाएँगे", opened on "तोड़ेंगे" */
        const co = CU.open || { bring: .3, split: .55 };
        let opening = null;
        await C.cue("open", [[co.o, bO], [co.bring, ()=>{ opening = K.bringTen(C, TA); }],
                             [co.split, ()=>{ opening = (opening || K.bringTen(C, TA)).then(()=> C.alive() && K.splitTen(C, TA)); }]]);
        if(opening) await opening; C.guard();
        if(TA.laneRod) await K.splitTen(C, TA);
        if(C.has("ones_now")) await C.cue("ones_now", [[(CU.ones_now || { o: .5 }).o, bO]]);
        if(d.demo){
          await C.say("rm_ones");                                               // "अब इसमें से 6 इकाई को हटाते हैं," - then her count
          await K.demoRemove(C, H, TA, "o", B.o, null, j => C.sayNum(j + 1));
          H.off();
        } else {
          await C.cue("rm_ones", [[0.4, bO]]);
          await K.removeChild(C, TA, { t: 0, o: B.o }, { only: "o", count: true, settle: 0, idle: d.idle_ms || 3000, hand: true }); C.guard();
        }
        K.ring(TA, false);
        await C.cue("ones_left", [[(CU.ones_left || { o: .8 }).o, bO]]);
        if(C.has("tens_note")) await C.cue("tens_note", [[(CU.tens_note || { t: .7 }).t, bT]]);
        if(C.has("both_left")){ const c = CU.both_left || { t: .4, o: .7 }; await C.cue("both_left", [[c.t, bT], [c.o, bO]]); }
        if(C.has("rm_tens")){
          await C.cue("rm_tens", [[(CU.rm_tens || { t: .7 }).t, bT]]);
          await K.removeChild(C, TA, { t: B.t, o: B.o }, { only: "t", idle: d.idle_ms || 3000, settle: 0, hand: true }); C.guard();
          await C.cue("tens_left", [[(CU.tens_left || { t: .8 }).t, bT]]);
        }
        H.el.remove();
        const ct = CU.total || { t: .5, o: .7, n: .85 };
        if(d.demo){
          /* "= 19" beside the table (S01's T2) */
          const midY = TA.y + TA.head + TA.pad + TA.inH / 2;
          const eqS = K.add(sc, "div", "pv-op pv-sym pv-hide", "font-size:46px"); eqS.textContent = "="; K.setXY(eqS, TA.x + TA.W + 32, midY - 26);
          const tot = K.numCard(sc, diff, TA.x + TA.W + 100, midY - 28, 56); tot.classList.add("pv-hide", "pv-total");
          TA.extra.push(eqS, tot);
          await C.cue("total", [[ct.t, bT], [ct.o, bO], [ct.n, ()=>{ K.show(eqS); K.show(tot); sfxPop(); }]]);
        } else {
          /* page 4's last mockup: "30 − 17 = 13" over the table */
          await C.cue("total", [[ct.t, bT], [ct.o, bO], [ct.n, ()=>{ E.fill(diff); sfxCorrect(); }]]);
          C.guard(); if(!C.has("story_a")){ try{ confettiCannon(); }catch(e){} setSwMood("happy"); }   // (with the story ending the confetti comes with its "?")
        }
        await C.wait(500);
        /* page 3's end - "Appear the first screen", as File6's T2 ends (user 2026-10-27): the table and the equation go, T1's
           story row comes back (Madhav, his 25, Aanya with none, 25 − 6 = ?). "…पच्चीस में से छः घटाए…" - his 25 beat; on "छः"
           one of his rods opens into ten cubes (he has only 5 ones), then 6 of them go into Aanya's picture and his turn grey;
           "बचे 19" - his 19 left beat; "अब इस डिब्बे में 19 आएगा।" - the "?" becomes 19; "यानी माधव के पास कुल 19 ब्लॉक्स बचे।"
           Page 4 ends the same way (user 2026-10-27): the second story row (Madhav's 30, Pari), 17 go to Pari, 13 in the "?". */
        const SD = (CARD.slides.find(x => x.type === "STORY_SUB" && x.data.a === d.a && x.data.b === d.b) || {}).data;   // (the story page of the same numbers)
        if(SD && C.has("story_a")){
          TA.fade(); E.el.classList.add("pv-gone"); PVSFX.move();
          await C.wait(550); C.guard();
          const S = pvStoryScene(sc, SD, -34), all = S.parts();
          all.forEach(e => e.classList.add("pv-hide"));
          all.forEach((e, i)=> setTimeout(()=>{ if(C.alive()){ K.show(e); if(i % 4 === 0) PVSFX.appear(); } }, i * 30));
          await C.wait(all.length * 30 + 450); C.guard();
          const G = S.gA, BB = pvSplit(d.b);
          /* her rod opens: the rod goes (a sparkle), ten cubes come out of it and take their places beside her own five */
          const openRod = async ()=>{
            const rod = G.rods.pop(); if(!rod) return;
            const LO = G.layout(G.rods.length, G.cubes.length + 10), cs = S.cs, cH = cs * K.CUBE.ar;
            K.sparkles(C, rod._x + rod._w / 2, rod._y + rod._h / 2, 10); PVSFX.magic();
            rod.classList.add("pv-gone"); setTimeout(()=> rod.remove(), 450);
            const ten = []; for(let j = 0; j < 10; j++) ten.push(K.block(sc, "o", rod._x + (rod._w - cs) / 2, rod._y + j * (rod._h - cH) / 9, cs));
            G.rods.forEach((r, j)=> K.glide(r, LO.rod(j), 560, false));
            G.cubes.forEach((c, i)=> K.glide(c, LO.cube(i), 560, false));
            const n0 = G.cubes.length; G.cubes.push(...ten);
            await Promise.all(ten.map((c, j)=> K.wait(j * 40).then(()=> K.glide(c, LO.cube(n0 + j), 600, true))));
            K.knock(); };
          let kept = [];
          /* (File6: a copy of each goes to the one on the right - into the picture and gone - and the giver's turn grey where they stand) */
          const give = async ()=>{
            const goR = G.rods.slice(G.rods.length - BB.t), goC = G.cubes.slice(G.cubes.length - BB.o);
            kept = [...G.rods.slice(0, G.rods.length - BB.t), ...G.cubes.slice(0, G.cubes.length - BB.o)];
            PVSFX.move(); const at = S.amanAt;
            await Promise.all([...goR, ...goC].map((x, n)=> K.wait(n * 90).then(()=>{ if(!C.alive()) return;
              const c = K.block(sc, x._kind, x._x, x._y, x._kind === "t" ? S.BH : S.cs); x.classList.add("pv-taken");
              return K.glide(c, { x: at.x - c._w / 2, y: at.y - c._h / 2 }, 650, true).then(()=>{
                c.animate([{ scale: "1", opacity: 1 }, { scale: ".2", opacity: 0 }], { duration: 260, easing: "ease-in" }).onfinish = ()=> c.remove();
                if(n === 0 || n === goR.length + goC.length - 1) K.beat([S.pB], 0); }); }))); };
          let giving = null;
          const cy = CU.story || { a: .25, b: .45, n: .78, fill: .5, c: .6 };
          await C.cue("story_a", S.names(CU, "story_a", [[cy.a, ()=>{ say(S.cA); K.beat(S.gA.all(), 25); }],
                                  [cy.b, ()=>{ say(S.cB); giving = (A.o < B.o ? openRod() : Promise.resolve()).then(()=> C.alive() && give()); }],
                                  [cy.n, ()=>{ (giving || Promise.resolve()).then(()=>{ if(C.alive()) K.beat(kept, 60); }); }]]));
          if(giving) await giving; C.guard();
          await C.cue("story_b", [[0.12, ()=> S.cQ.classList.add("pulse")],
                                  [cy.fill, ()=>{ S.cQ.classList.remove("pulse"); S.cQ.innerHTML = K.numHTML(diff); S.cQ.classList.add("filled"); K.pop(S.cQ); sfxCorrect(); }]]);
          C.guard(); try{ confettiCannon(); }catch(e){} setSwMood("happy");
          if(C.has("story_c")) await C.cue("story_c", S.names(CU, "story_c", [[cy.c, ()=>{ K.beat(kept, 60); say(S.cQ); }]]));
        }
        await C.wait(600);
        setNavActive(true);
      });
    }
  },
  PV_SUB: {
    /* deck pages 7-11 - "संख्याएँ घटाइए।", "a − b = ?": the child BUILDS a with the -/+ buttons (or it is given: data.build
       false, the heads counting), TAKES b away (ones first; the help ladder of removeChild), the blocks left move into
       the answer table (data.right_table), then answers: "fill" (the answer comes by itself into the "?"), "mcq"
       (three cards) or "numpad". The answer's ladder (user 2026-10-16): 1 recount (the answer table's tens, then ones
       light as they are named), 2 h2 ("a में से b घटाने पर ..." - a, then b light), 3 the column digits under the blocks,
       then the reveal (the right card glows / the right keys light one by one, the rest locked; G2: + the hand). The
       options come in a new order each time. data.ones_first: the tens stay locked until the ones are taken (practice).
       After the right answer: correct, then eq (in sync).
       data: { a, b, answer, options, build, steps, right_table }. audio: prompt, build, sub, remove | rm_ones + rm_tens,
       ask, try_again, reveal, correct, eq + rm_ones_more, rm_ones_less, rm_tens_more, rm_guide. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), L = PV_LAY.main, PAD = d.answer === "numpad" ? pvPadPage(sc, L, d) : null;
      state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
      const A = pvSplit(d.a), B = pvSplit(d.b), diff = d.a - d.b, R = pvSplit(diff);
      const E = PAD ? PAD.E : K.equation(sc, d.a, d.b, L.cx, L.eqY, L.eqH, "−");
      const TA = PAD ? PAD.T : pvTable(sc, L, L.cx, L.tableY), TB = null;     // one table throughout (SME review 3)
      const GAP = 26, ansY = d.answer === "numpad" ? L.tableY + TA.H + GAP - 13 : L.tableY + TA.H + GAP;   // the pad stands 13px above its y
      const AT = ()=> TB || TA;                                            // the table that holds the answer
      const say = e =>{ e.classList.remove("pv-say"); void e.offsetWidth; e.classList.add("pv-say"); };
      const CU = d.cues || {}, EQS = CU.eqs || {};
      const lightT = T => K.beatCol(T, "t"), lightO = T => K.beatCol(T, "o");          // beats, no glow (SME review 3)
      const recount = async ()=>{ const T = AT(), c = CU.recount || { t: .22, o: .46 };
        await C.cue("recount", [[c.t, ()=> lightT(T)], [c.o, ()=> lightO(T)]]);
      };
      /* 6) "79 में से 34 घटाने पर, 4 दहाई और 5 इकाई बचती हैं।": 79, 34 light; then the tens and the ones that are left */
      const sayH2 = async ()=>{ const T = AT(), c = CU.h2 || { a: .06, b: .27, t: .55, o: .75 };
        await C.cue("h2", [[c.a, ()=> say(E.a)], [c.b, ()=> say(E.b)], [c.t, ()=> lightT(T)], [c.o, ()=> lightO(T)]]); };
      /* 4, 7) the digits stand under the table, clear of its edge */
      /* the digits under the table; the answer below moves down to make room for them (shift) */
      const digitsUnder = async shift =>{ if(slide.phase === "practice") return;   // P1-P5: no digits under the table (user 2026-10-26)
        if(shift) shift(36); const g = AT().digits(R.t, R.o);   /* 36: clear of the digits by 10px */ [g.t, g.o].forEach(e => K.setXY(e, e._x, e._y + 28)); await C.wait(800); };
      const down = els => dy => els.forEach(e => K.glide(e, { x: e._x, y: e._y + dy }, 420, false));
      async function finale(fillNow){
        if(fillNow) await C.cue("correct", [[0.88, ()=> E.fill(diff)]]); else await C.say("correct");
        if(C.has("eq")) await K.eqSync(C, E, "eq");
      }
      K.run(C, async ()=>{
        if(!d.build){ await TA.fill(d.a, 70); K.popTable(TA); }
        await C.wait(250);
        await C.cue("prompt", [[0.1, ()=> K.pop(E.a)], [0.45, ()=> K.pop(E.b)]]);
        if(d.build){
          const src = K.sources(sc, TA, TA.y + TA.H + 14), cb = CU.build || { t: .62, o: .82 };
          /* "…जिसमें 3 दहाई और 4 इकाई होते हैं": the rod + pops on "3 दहाई", the cube + on "4 इकाई" (SME review 3) */
          await C.cue("build", [[0.12, ()=> src.show()], [cb.t, ()=>{ K.lightDigit(E.a, "t", true, 1100); K.beat([src.t], 0); }],
                                [cb.o, ()=>{ K.lightDigit(E.a, "t", false); K.lightDigit(E.a, "o", true, 1100); K.beat([src.o], 0); }]]);
          K.lightDigit(E.a, "o", false);
          await K.childBuild(C, TA, d.a, src); C.guard();
          GameBus.emit("pv_build_done", { slide_id: slide.id });
          src.fade(); await C.wait(300); K.popTable(TA);
        }
        const to = K.centre(E.b, sc);
        let cfg = { to, settle: 1100, onesFirst: true, sayStep: !d.steps };   // (every page: only the ones can be tapped until they are done - SME review 4)
        if(C.has("sub")){ const c = CU.sub || { b: .05, t: .6, o: .82 };
          await C.cue("sub", [...(c.this != null ? [[c.this, ()=> K.hlTable(TA)]] : []), [c.b, ()=> K.pop(E.b)],
                              [c.t, ()=> K.lightDigit(E.b, "t", true, 1100)], [c.o, ()=>{ K.lightDigit(E.b, "t", false); K.lightDigit(E.b, "o", true, 1100); }]]); }
        K.lightDigit(E.b, "o", false);
        const sweepO = ()=> K.beatCol(TA, "o"), sweepT = ()=> K.beatCol(TA, "t");
        /* S02 - the ones are too few: the child opens a ten first (taps a rod: it comes into the इकाई column and opens into
           ten cubes). G1 says why ("2 इकाई में से 7 इकाई नहीं घटाई जा सकती। तो आप 1 दहाई को यहाँ लाइए।") and what it became */
        if(A.o < B.o){
          if(C.has("regroup")){ const c = CU.regroup || {}; await C.cue("regroup", [[c.o, sweepO], [c.t, sweepT]]); }
          await K.openChild(C, TA, {}); C.guard();
          if(C.has("opened")) await C.say("opened");
          if(C.has("ones_now")) await C.cue("ones_now", [[(CU.ones_now || { o: .5 }).o, sweepO]]);
        }
        if(d.count) cfg.count = true;                                          // "1, 2, 3, ..." on each one taken (deck pages 5-7)
        if(d.steps){ await C.cue("rm_ones", CU.rm_ones ? [[CU.rm_ones.o, sweepO]] : []);
          if(B.o === 0 && C.has("zero")) await C.say("zero");                // SME review 5: "शून्य यानी कुछ नहीं।"
          cfg.onOnes = async ()=>{ if(TA._ring) K.ring(TA, false);
            if(C.has("ones_left")) await C.cue("ones_left", [[(CU.ones_left || { o: .8 }).o, sweepO]]);
            await C.cue("rm_tens", CU.rm_tens ? [[CU.rm_tens.t, sweepT]] : []); }; }
        else if(C.has("remove")) await C.cue("remove", CU.remove ? [[CU.remove.o, sweepO], [CU.remove.t, sweepT]] : []);
        const wrongMoves = await K.removeChild(C, TA, { t: B.t, o: B.o }, cfg); C.guard();
        state.removeWrongs = wrongMoves;
        await C.wait(300);                                                     // (the blocks that are left stay where they are)
        if(d.answer === "fill"){
          recordResult(slide, wrongMoves === 0);
          pvCelebrate();
          await finale(true);
          await C.wait(400); completeSlide(wrongMoves === 0); return;
        }
        if(d.answer === "mcq"){
          await K.mcq(C, { options: d.options, answer: diff, y: ansY, reask: "ask",
            onReady: M =>{ M.open(); C.say("ask").then(()=> M.ready(), ()=>{}); },
            onRight: o => K.flyToQ(C, o, E),
            sayCorrect: EQS.correct ? ()=> K.eqSyncAt(C, E, "correct", EQS.correct, EQS) : null,
            after: ()=> C.has("eq") ? (EQS.eq ? K.eqSyncAt(C, E, "eq", EQS.eq) : K.eqSync(C, E, "eq")) : null,
            ladder: async (n, M)=>{ if(n === 1) await recount(); else if(n === 2) await sayH2();
              else { await digitsUnder(dy => M.moveTo(ansY + dy)); M.lock(); if(d.reveal_hand) setTimeout(()=>{ if(C.alive()) placeNudge(M.right); }, 300); await C.say("reveal"); } } });
          return;
        }
        await K.numpad(C, { answer: diff, x: L.cx, y: ansY, reask: "ask", target: E.q, padAt: PAD.padAt,
          onReady: P =>{ P.hide(true); C.cue("ask", [[0.55, ()=>{ P.hide(false); P.open(); }]]).then(()=> P.ready(), ()=>{}); },
          onRight: ()=> E.fill(diff),
          ladder: async (n, P)=>{ if(n === 1) await recount(); else if(n === 2) await sayH2();
            else { await digitsUnder(); P.guideKeys(); await C.say("reveal"); } } });
      });
    }
  },
  MENTAL_SUB: {
    /* deck pages 13 and 15 - only "a − b = ?" and the answer: three cards (data.answer "mcq") or the number pad
       ("numpad": the sibling's keypad layout, pvPadPage - the child types into the "?", user 2026-10-22). The ladder (user 2026-10-16/17):
       1 "संख्याओं में से पहले इकाई घटाइए, फिर दहाई घटाइए।" - the ones digits light on "इकाई", the tens digits on "दहाई";
       2 the blocks, told by "a में से b घटाने पर, x दहाई और y इकाई बचती हैं।": on "a" a's blocks light, on "b" b is taken away
       (ones, then tens - grey copies, each flying to b), on "x दहाई" / "y इकाई" the tens / ones left light; the table stays
       (its heads count what is left); 3 the column digits under the table, then the right answer is shown (+ the reveal).
       data: { a, b, answer, options, cues }. audio: prompt, order, h2, reveal, correct. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {};
      state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
      const diff = d.a - d.b, pad = d.answer === "numpad", A = pvSplit(d.a), B = pvSplit(d.b), R = pvSplit(diff);
      const L = PV_LAY.main, PAD = pad ? pvPadPage(sc, L, d, true) : null;    // the keypad page: the sibling's layout (its table hidden till the 2nd help)
      const GAP = 26, Y0 = 452;                                                // the cards' first place
      /* the table of the 2nd help: a number pad under its box needs a shorter table (90 = nine rods) */
      const TY = L.tableY;
      const E = PAD ? PAD.E : K.equation(sc, d.a, d.b, L.cx, 282, L.eqH, "−"); if(!PAD) E.el.classList.add("big");
      const say = e =>{ e.classList.remove("pv-say"); void e.offsetWidth; e.classList.add("pv-say"); };
      const order = async ()=>{ const c = CU.order || { o: .36, t: .68 };
        await C.cue("order", [[c.o, ()=>{ K.lightDigit(E.a, "o", true, 1100); K.lightDigit(E.b, "o", true, 1100); }],
                              [c.t, ()=>{ K.lightDigit(E.a, "o", false); K.lightDigit(E.b, "o", false); K.lightDigit(E.a, "t", true, 1100); K.lightDigit(E.b, "t", true, 1100); }]]);
        K.lightDigit(E.a, "t", false); K.lightDigit(E.b, "t", false); };
      let T = null;
      /* the blocks: the answer hidden, the equation up, a's blocks, then the line - b taken away as it is said */
      async function blocks(hide, moveTo){
        if(T) return;
        hide(true);
        if(PAD) T = PAD.T;
        else { E.el.classList.remove("big"); await K.glide(E.el, { x: L.cx, y: L.eqY }, 500, false); C.guard(); T = pvTable(sc, L, L.cx, TY); }
        K.showTable(T); await C.wait(250);
        await T.fill(d.a, 90); C.guard(); K.popTable(T); await C.wait(300);
        let taking = null;
        /* S02: the ones are too few - a ten is opened first (the deck's help tables: "7 दहाई | 14 इकाई"), then b is taken */
        const takeAll = async ()=>{ if(A.o < B.o){ await K.openTen(C, T); await K.wait(250); }
          const take = [];
          for(const [k, n] of [["o", B.o], ["t", B.t]]){ const l = K.left(T, k); for(let j = 0; j < n; j++) take.push(l[l.length - 1 - j]); }
          for(const x of take){ K.takeAway(C, x); await K.wait(320); }
          if(T._ring) K.ring(T, false); };
        const c = CU.h2 || { a: .06, b: .27, t: .55, o: .75 };
        await C.cue("h2", [[c.a, ()=>{ say(E.a); K.popTable(T); }], [c.b, ()=>{ say(E.b); taking = takeAll(); }],
                           [c.t, ()=> K.beatCol(T, "t")], [c.o, ()=> K.beatCol(T, "o")]]);
        if(taking) await taking; C.guard();
        await C.wait(300);
        moveTo(TY + T.H + GAP); hide(false);                        // the box / the cards GAP under the table
      }
      /* the digits under the table, clear of its edge */
      const digitsUnder = async shift =>{ if(slide.phase === "practice") return;   // P1-P5: no digits under the table (user 2026-10-26)
        if(shift) shift(26); const g = T.digits(R.t, R.o); [g.t, g.o].forEach(e => K.setXY(e, e._x, e._y + 28)); await C.wait(800); };
      let optY = Y0;
      K.run(C, async ()=>{
        await C.wait(300);
        if(!pad){
          await K.mcq(C, { options: d.options, answer: diff, y: Y0, reask: "prompt",
            onReady: M =>{ M.open(); C.say("prompt").then(()=> M.ready(), ()=>{}); },
            onRight: o => K.flyToQ(C, o, E),
            sayCorrect: (CU.eqs || {}).correct ? ()=> K.eqSyncAt(C, E, "correct", CU.eqs.correct, CU.eqs) : null,
            ladder: async (n, M)=>{
              if(n === 1) await order();
              else if(n === 2) await blocks(on => M.hide(on), y =>{ optY = y; M.moveTo(y); });
              else { await blocks(on => M.hide(on), y =>{ optY = y; M.moveTo(y); }); await digitsUnder(dy => M.moveTo(optY + dy + 10)); M.lock(); await C.say("reveal"); }
            } });
          return;
        }
        await K.numpad(C, { answer: diff, x: L.cx, y: Y0, reask: "prompt", target: E.q, padAt: PAD.padAt,
          onReady: P =>{
            P.hide(true); C.cue("prompt", [[0.6, ()=>{ P.hide(false); P.open(); }]]).then(()=> P.ready(), ()=>{}); },
          onRight: ()=> E.fill(diff),
          ladder: async (n, P)=>{
            const moveTo = ()=>{};                                        // (the "?" and the pad stay where they are)
            if(n === 1) await order();
            else if(n === 2) await blocks(on => P.hide(on), moveTo);
            else { await blocks(on => P.hide(on), moveTo); await digitsUnder(); P.guideKeys(); await C.say("reveal"); }
          } });
      });
    }
  },
  STORY_ADD: {
    /* MTG2A01_L03_S03 deck pages 2 and 4 - "कुल कितने ब्लॉक्स?": Akash and Moni (round portraits, their names) with their blocks
       and, at the right, the sum written one under the other. mode "ask" (page 2): the portraits light on their names, the
       blocks come in on "ये सारे ब्लॉक्स", 23 on "23", + 14 on "14", the line on "कुल". mode "sum" (page 4): "23 जोड़ 14 बराबर 37" -
       23 and Akash, +, 14 and Moni, then on "बराबर" a copy of each of their blocks flies down into one pile (theirs turn grey)
       and on "37" the card fills; "आकाश और मोनी के पास कुल मिलाकर 37 ब्लॉक्स हैं।" - the names, the pile, the 37.
       data: { mode, a, b, people:[{who, name}, ...], cues }. audio: a, b, ask | eq, tot. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {};
      state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
      const sum = d.mode === "sum", s = d.a + d.b, [P0, P1] = d.people;
      /* (the taller card: bigger kids and blocks - lead review 2026-12-03) the scene's y is the card's (stage y + 68 on this card) */
      const Y = sum ? [188, 403, 618] : [198, 418, 613], AV = sum ? 150 : 150, BH = sum ? 172 : 180, PX = 377, GX = 597, CX = 927;   /* (centred in the card - user 2026-12-03) */   // (T3's kids and blocks bigger - user 2026-10-29)
      const person = (p, y)=>{ const e = K.person(sc, p.who, "", PX, y - AV / 2, AV); e.classList.add("pv-tag"); return e; };   // (no names on T1 / T3 - user 2026-10-29)
      const pA = person(P0, Y[0]), pB = person(P1, Y[1]);
      const gA = K.group(sc, d.a, GX, Y[0] + BH / 2, BH, 4).make(), gB = K.group(sc, d.b, GX, Y[1] + BH / 2, BH, 4).make();
      /* the written sum close together (user 2026-10-29 "reduce the space between 23 and 14"), centred on the rows */
      const CH = 96, W = K.vcards(sc, d.a, d.b, CX, Y, CH);                    // (each number on its row of blocks; the answer on the third - lead review 2026-12-03)
      /* a name said: that child's portrait lights (and comes in, the first time) */
      const hl = who =>{ const e = who === P1.who ? pB : pA; if(e.classList.contains("pv-hide")){ K.show(e); sfxPop(); }
        e.classList.remove("pv-person-hl"); void e.offsetWidth; e.classList.add("pv-person-hl"); };
      const names = (role, list)=> (list || []).concat(((CU.names || {})[role] || []).map(([f, who])=> [f, ()=> hl(who)]));
      const drop = g => g.all().forEach((x, i)=> setTimeout(()=>{ if(C.alive()){ K.show(x); if(i % 3 === 0) PVSFX.appear(); } }, i * 60));
      [pA, pB, ...gA.all(), ...gB.all(), ...W.all()].forEach(e => e.classList.add("pv-hide"));
      K.run(C, async ()=>{
        await C.wait(250);
        if(!sum){
          await C.cue("a", names("a", [[(CU.a || { bld: .5 }).bld, ()=>{ [pA, pB].forEach(e =>{ if(e.classList.contains("pv-hide")) K.show(e); });
                                         drop(gA); setTimeout(()=> C.alive() && drop(gB), 300); }]]));
          const cb = CU.b || { a: .2, b: .7 };
          await C.cue("b", names("b", [[cb.a, ()=>{ K.show(W.a); sfxPop(); K.beat(gA.all(), 30); K.sayEl(W.a); }],
                                       [cb.b, ()=>{ K.show(W.b); sfxPop(); K.beat(gB.all(), 30); K.sayEl(W.b); }]]));
          /* "…दोनों के पास मिलाकर…": the "+" on "दोनों", the line and the two empty boxes on "मिलाकर" (user 2026-10-29) */
          const ca = CU.ask || { p: .4, q: .55 };
          await C.cue("ask", [[ca.p, ()=>{ K.show(W.plus); sfxPop(); }],
                              [ca.q, ()=>{ K.show(W.line); K.show(W.q); sfxPop(); K.beat([...gA.all(), ...gB.all()], 25); }]]);
          setNavActive(true); return;
        }
        /* page 4: the pile of the two together under them (made, hidden; each piece shown as its copy lands) */
        const gS = K.group(sc, s, GX, Y[2] + BH / 2, BH, 4).make(); gS.all().forEach(e => e.classList.add("pv-hide"));
        const fly = ()=>{ PVSFX.move();
          const src = { t: [...gA.rods, ...gB.rods], o: [...gA.cubes, ...gB.cubes] }, dst = { t: gS.rods, o: gS.cubes };
          ["t", "o"].forEach(k => src[k].forEach((x, i)=> K.wait(i * 70 + (k === "o" ? 160 : 0)).then(()=>{ if(!C.alive()) return;
            const to = dst[k][i], c = K.block(sc, k, x._x, x._y, k === "t" ? BH : gS.cs); c.style.zIndex = 30; x.classList.add("pv-taken");
            K.glide(c, { x: to._x, y: to._y }, 620, true).then(()=>{ c.remove(); to.classList.remove("pv-hide"); K.knock(); }); }))); };
        const ce = CU.eq || { a: .1, op: .3, b: .45, eq: .65, n: .85 };
        await C.cue("eq", [[ce.a, ()=>{ K.show(pA); gA.all().forEach(x => K.show(x)); K.show(W.a); sfxPop(); K.sayEl(W.a); }],
                           [ce.op, ()=>{ K.show(W.plus); }],
                           [ce.b, ()=>{ K.show(pB); gB.all().forEach(x => K.show(x)); K.show(W.b); sfxPop(); K.sayEl(W.b); }],
                           [ce.eq, ()=>{ K.show(W.line); K.show(W.q); fly(); }],
                           [ce.n, ()=>{ W.fill(s); sfxCorrect(); K.sayEl(W.q); }]]);
        await C.wait(500);
        try{ confettiCannon(); }catch(e){} setSwMood("happy");
        await C.cue("tot", names("tot", [[(CU.tot || { n: .7 }).n, ()=>{ K.beat(gS.all(), 30); K.sayEl(W.q); }]]));
        setNavActive(true);
      });
    }
  },
  PV_ADD_DEMO: {
    /* deck page 3 - "आइए, 23 और 14 को जोड़ते हैं।" in the stacked table: Swiftee's hand taps the first row - the table comes in
       with it and the 23 beside it, its digits lit as the VO names them; she builds 23 with the + buttons (under the table, where
       the sum row will be); the second row and + 14 come in; the CHILD builds 14 (the tens + first, then the ones +); the
       buttons go and the sum row shows; the child moves the ones down (the tens dimmed), then the tens - each tapped block
       flies into the sum row and leaves its grey copy; the lines light the blocks and the 37 in sync. data: { a, b }. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {}, L = PV_ADD_LAY.tut;
      state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
      const A = pvSplit(d.a), B = pvSplit(d.b);
      /* the table stays centred on MID (user 2026-10-29): it starts in the middle with its first row and moves up as each row
         is added below it - the written sum and the + buttons move with it */
      const MID = L.y + (L.head + 3 * L.rowH) / 2, topFor = n => Math.round(MID - (L.head + n * L.rowH) / 2);
      const V = K.vtable(sc, Object.assign({}, L, { y: topFor(1) })), [R0, R1, S] = V.rows; V.el.classList.add("pv-hide"); V.show(1);
      const W = K.vcards(sc, d.a, d.b, L.cardX, pvAddYs(V), L.cardH); W.all().forEach(e => e.classList.add("pv-hide"));
      let src = null;
      const grow = n =>{ const dy = topFor(n) - V.y; V.show(n);
        if(src && src.bar.isConnected) K.glide(src.bar, { x: src.bar._x, y: topFor(n) + L.head + n * L.rowH + 16 }, 600, false);   // (the + buttons stay under the table)
        return Promise.all([V.moveBy(dy, 600), W.place(L.cardX, pvAddYs(V), L.cardH, 600)]); };
      const digits = (card, role)=>{ const c = CU[role] || { t: .4, o: .7 };
        return C.cue(role, [[c.t, ()=>{ card.classList.remove("pv-lit"); K.lightDigit(card, "t", true, 1100); K.beatHead(V, "t"); }], [c.o, ()=>{ K.lightDigit(card, "t", false); K.lightDigit(card, "o", true, 1100); K.beatHead(V, "o"); }]]
          .concat(c.n != null ? [[c.n, ()=> K.sayEl(card)]] : []))   // (the number, off as its digits are named - SME 2026-12-01)
          .then(()=>{ K.lightDigit(card, "o", false); }); };
      K.run(C, async ()=>{
        await C.wait(250);
        await C.say("head");
        await C.say("intro");
        const H = K.hand(sc);
        /* the table comes in, then 23 beside it (no hand tapping where no table is yet - user 2026-10-29) */
        K.show(V.el); V.lightRow(0); PVSFX.appear(); await C.wait(300); K.show(W.a); sfxPop();
        await digits(W.a, "r1");
        src = K.sources(sc, { x: V.x, W: V.W, G: V.G }, V.y + V.head + V.rowH + 16);
        src.show(); [src.t, src.o].forEach(g => g.classList.add("demo", "off"));
        const dg = (role, k)=> CU[role] ? C.cue(role, [[CU[role][k], ()=> K.lightDigit(W.a, k, true, 1100)]]) : C.say(role);   // (SME 2026-12-01)
        await Promise.all([dg("tens", "t"), C.wait(600).then(()=> K.demoAdd(C, H, src.t, R0, A.t, "t"))]);
        await Promise.all([dg("ones", "o"), C.wait(600).then(()=> K.demoAdd(C, H, src.o, R0, A.o, "o"))]);
        H.off(); V.lightRow(0, false); src.show(false);                       // (user 2026-11-20, lead review as File6: the + buttons only while blocks are added)
        await grow(2); C.guard(); V.lightRow(1); K.show(W.b); sfxPop();
        await digits(W.b, "r2");
        [src.t, src.o].forEach(g => g.classList.remove("demo", "off", "pv-done"));
        src.show(); await (CU.build ? C.cue("build", [[CU.build.n, ()=> K.sayEl(W.b)]]) : C.say("build"));   // (the + buttons back for the child's build; the 14 lit - SME 2026-12-01)
        await K.childBuild(C, R1, d.b, src); C.guard();
        GameBus.emit("pv_build_done", { slide_id: slide.id });
        V.lightRow(1, false);
        /* "अब दोनों संख्याओं को जोड़ते हैं।": the + buttons go, the "+" comes in on "दोनों", the sum row with the line and the two
           empty boxes on "जोड़ते" (user 2026-10-29) */
        const cg = CU.go || { p: .45, s: .75 };
        await C.cue("go", [[0.3, ()=>{ src.fade(); }], [cg.p, ()=>{ K.show(W.plus); sfxPop(); }],
                           [cg.s, ()=>{ grow(3).then(()=>{ if(C.alive()){ K.show(W.line); K.show(W.q); sfxPop(); } }); }]]);
        await C.wait(650); C.guard();
        await C.say("o_add"); await K.moveKind(C, V, "o");
        await pvAddSumLine(C, V, W, "o", "o_sum");
        await C.say("t_add"); await K.moveKind(C, V, "t");
        await pvAddSumLine(C, V, W, "t", "t_sum");
        await pvAddTotal(C, V, W);
        H.el.remove();
        pvCelebrate();
        await pvAddSay(C, W, "done");
        await C.wait(500);
        setNavActive(true);
      });
    }
  },
  PV_ADD: {
    /* deck pages 6-8 (+ slide 9) - "संख्याएँ जोड़िए।", the stacked table with the written sum beside it.
       data.build (page 6, 34 + 25): Swiftee's hand taps a row, the child builds that number with the + buttons (the tens first);
       then the child moves the ones, then the tens; the lines light the blocks and the 59 in sync; the completion line.
       Else the two numbers come in built, block by block; "42 और 35 को जोड़िए।" - the child moves the ones, then the tens (idle
       7s: they pulse); the heading becomes data.prompt2; answer "mcq": "बहुत बढ़िया! अब सही जोड़ चुनिए।" - the sum row moves to
       the middle (the first two rows go) and three cards come under it; "numpad": an answer box under the table (the hand on
       it), the keypad on a tap; the answer flies into the "?". Help: 1 h1, 2 h2 (the blocks beat as named), 3 the right card lit /
       the right keys in turn. data: { a, b, build, answer, options, prompt2, cues }. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {}, L = PV_ADD_LAY.big, s = d.a + d.b;
      state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
      const A = pvSplit(d.a), B = pvSplit(d.b);
      /* (user 2026-12-03: "when adding the blocks the table should get little smaller to adjust the plus buttons and after adding
         all the blocks, the table size gets increase … blocks become tapable") G1: the table - G2-G4's size - and its written sum
         in a layer shown at sB while the + buttons stand under it: room for them and for the hand under the "+"; then full size */
      const Z = d.build || d.answer === "numpad" ? K.zoomLayer(sc, L.cx, L.y) : null, zs = Z ? Z.el : sc;   // (G4 too - user 2026-12-03)
      const V = K.vtable(zs, L), [R0, R1, S] = V.rows; V.show(3);
      const W = K.vcards(zs, d.a, d.b, L.cardX, pvAddYs(V), L.cardH);
      const barH = Math.round(Math.round(V.G * .45) * K.ROD.ar + 24), sB = Math.min(1, (748 - 86 - (barH + 56) / 2 - 10 - V.y) / V.H);
      if(Z && d.build) Z.to(sB, 0);                                         // (G1 only - G4's layer starts full size)
      const h2 = ()=>{ const c = CU.h2 || { t: .45, o: .7 }; return C.cue("h2", [[c.t, ()=> K.beatCol(S, "t")], [c.o, ()=> K.beatCol(S, "o")]]); };
      W.plus.classList.add("pv-hide");          // the "+" comes in when the VO says to add them (user 2026-10-29)
      const plusIn = ()=>{ K.show(W.plus); sfxPop(); };
      K.run(C, async ()=>{
        if(d.build){
          await C.wait(300);
          await C.say("intro");
          for(const [R, n, role] of [[R0, d.a, "r1"], [R1, d.b, "r2"]]){
            /* "[Auto tap on the row]" - the row lights by itself, no hand on the table (user 2026-10-29); then the child
               builds it - the tens + pulsing first */
            await C.wait(250); V.lightRow(R.r); PVSFX.tap();
            const src = K.sources(sc, { x: V.x, W: V.W, G: V.G }, V.y + V.H * sB + 10);   // (shown only for the build - user 2026-11-20, lead review as File6; under the smaller table - 2026-12-03)
            const card = R.r ? W.b : W.a, c = CU[role] || { t: .2, o: .4 };
            const off = ()=> K.lightDigit(card, "o", false);                  // (SME 2026-10-30: off as "…4 इकाई हैं।" ends, not with the clip)
            await C.cue(role, [[c.t, ()=>{ K.lightDigit(card, "t", true, 1100); K.beatHead(V, "t"); }], [c.o, ()=>{ K.lightDigit(card, "t", false); K.lightDigit(card, "o", true, 1100); K.beatHead(V, "o"); }]]
              .concat(c.x ? [[c.x, off]] : [])
              .concat(c.n != null ? [[c.n, ()=> K.sayEl(card)], [c.t, ()=> card.classList.remove("pv-lit")]] : [])   // (the 34, off as its digits are named - SME 2026-12-01)
              .concat(c.m != null ? [[c.m, ()=> K.sayEl(card)]] : []));
            K.lightDigit(card, "o", false);
            src.show(); await C.wait(400);                                     // (the + buttons only now, to add the blocks)
            await K.childBuild(C, R, n, src); C.guard();
            src.fade(); V.lightRow(R.r, false); await C.wait(300);
          }
          GameBus.emit("pv_build_done", { slide_id: slide.id });
          PVSFX.move(); await Z.to(1, 650); C.guard();                          // (both built: the table grows to its full size - user 2026-12-03)
          await C.cue("go", [[(CU.go || { p: .45 }).p, plusIn]]);
          await C.say("o_add"); await K.moveKind(C, V, "o");
          await pvAddSumLine(C, V, W, "o", "o_sum");
          await C.say("t_add"); await K.moveKind(C, V, "t");
          await pvAddSumLine(C, V, W, "t", "t_sum");
          await pvAddTotal(C, V, W);
          recordResult(slide, true); pvCelebrate();
          await pvAddSay(C, W, "correct");
          await C.wait(500); completeSlide(true); return;
        }
        /* the numbers built one by one, each card with its row */
        [W.a, W.b].forEach(e => e.classList.add("pv-hide"));
        await C.wait(200);
        K.show(W.a); await R0.fill(d.a, 80); K.popTable(R0);
        K.show(W.b); await R1.fill(d.b, 80); K.popTable(R1);
        await C.wait(250);
        const cpr = CU.prompt || { p: .45 };                                  // "42 और 35 को जोड़िए।": the "+" on "जोड़िए"; 42, 35 lit (SME 2026-12-01)
        await C.cue("prompt", [[cpr.p, plusIn]].concat(cpr.a != null ? [[cpr.a, ()=> K.sayEl(W.a)], [cpr.b, ()=> K.sayEl(W.b)]] : []));
        if(d.answer === "numpad"){ await typeCols(); return; }
        await K.moveKind(C, V, "o");
        await K.moveKind(C, V, "t");
        GameBus.emit("pv_merge_done", { slide_id: slide.id });
        $("promptText").textContent = d.prompt2; K.pop(document.querySelector(".prompt-band"));
        if(d.answer === "mcq"){
          const asking = C.say("ask");
          await K.soloSum(C, V, W, 560, 244, true);
          await K.mcq(C, { options: d.options, answer: s, y: 244 + L.head + L.rowH + 46, reask: "reask",
            onReady: M =>{ M.open(); asking.then(()=> M.ready(), ()=>{}); },
            onRight: o => K.flyToQ(C, o, W),
            sayCorrect: ()=> pvAddSay(C, W, "correct"),
            ladder: async (n, M)=>{ if(n === 1){ await C.say("h1"); M.reask = "h1"; } else if(n === 2){ await h2(); M.reask = h2; }
              else { M.lock(); await pvReveal(C, M); M.reask = ()=> pvReveal(C, M); } } });   // ("सही जोड़ वाली संख्या यह है।" - SME 2026-10-30; the hand on "यह है" - 2026-12-01)
          return;
        }
      });
      /* G4 (SME 2026-10-30): each column typed as soon as its blocks are down - the ones, then the tens. The hand on that
         column's box of the "?" and "अब इस डिब्बे पर टैप करके इसमें कुल इकाई की संख्या टाइप करिए।" (again after 7s); a tap
         opens the keypad. Wrong: 1 the box wiggles, "कुल इकाई फिर से गिनिए।"; 2 it wiggles, "कुल 8 इकाई हैं, तो सही संख्या यह
         है।" and only the right key works. Then the completion line. */
      async function typeCols(){
        let wrong = 0; const all = W.q._boxes, S2 = pvSplit(s);
        for(const kind of ["o", "t"]){
          await K.moveKind(C, V, kind);
          /* the keypad's room, once - as the first keypad comes (the ones tapped): the table + sum slide left, 0.9x, centred with it;
             they stay so for the tens (user 2026-12-03) */
          if(Z.s === 1){ PVSFX.move(); await Z.move(-163, 8, .9, 600); C.guard(); }
          if(kind === "o"){ $("promptText").textContent = d.prompt2; K.pop(document.querySelector(".prompt-band")); }
          const box = W.q.querySelector(kind === "t" ? ".pv-dt" : ".pv-do"), v = S2[kind];
          W.q._boxes = ()=> [box]; W.q.dataset.want = v;                     // (the keypad types into this box only; data-want: the automated play-through)
          wrong += await K.numpad(C, { answer: v, x: W.cx, y: 0, reask: "type_" + kind, target: W.q, padAt: { x: 899, y: 238 }, keep: true, quiet: true, split: true,
            onReady: P =>{ const cb = (CU["type_" + kind] || {}).box;         // (lead review 2026-11-27: File6's keypad, opening by itself after the line)
              (cb != null ? C.cue("type_" + kind, [[cb, ()=> placeNudge(box)]]) : C.say("type_" + kind)).then(()=> P.ready(), ()=>{}); },   // (the hand on "डिब्बे" - SME 2026-12-01)
            onRight: ()=>{ W.q.classList.remove("pv-typein", "open", "ok", "pv-split"); box.classList.remove("pv-cur", "pv-okc", "pv-pl-done"); W.fillDigit(kind, v); },
            sayCorrect: ()=> Promise.resolve(),
            ladder: async (n, P)=>{ if(n === 1){ await C.say("again_" + kind); P.reask = "again_" + kind; } else { P.guideKeys(); P.reask = "is_" + kind; await C.say("is_" + kind); } } }) || 0;
          C.guard(); sc.querySelectorAll(".pv-pad").forEach(e => e.remove());
        }
        W.q._boxes = all; delete W.q.dataset.want;
        GameBus.emit("pv_merge_done", { slide_id: slide.id });
        C.late = wrong > 0; state.locked = true;
        recordResult(slide, wrong === 0); pvCelebrate();
        await pvAddSay(C, W, "correct");
        await C.wait(500); completeSlide(wrong === 0);
      }
    }
  },
  MENTAL_ADD: {
    /* deck pages 9-11 - only the sum, written one under the other (61 / + 20 / ?), and the answer: three cards under it, or
       typed into the "?" (the keypad at the right, opened by a tap on the "?"; idle 7s: the hand on it). Help:
       1 "ध्यान से देखिए— 1 इकाई और 0 इकाई; 6 दहाई और 2 दहाई…" - the ones digits, then the tens digits light as they are named;
       2 the numbers in blocks on the stacked table's first two rows, the cards moving beside them; "ब्लॉक्स को गिनिए…";
       3 cards: the blocks move into the sum row (the cards hidden meanwhile), the first two rows go, the cards come back
       under it with only the right one lit; keypad: the right keys light in turn. data: { a, b, answer, options, cues }. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {}, L = PV_ADD_LAY.main, s = d.a + d.b;
      const pick = d.answer === "mcq";
      state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
      const BIG = { cx: 666, ys: [222, 330, 452], h: 92 };                 // (P2/P3 too: the sum in the middle until the keypad comes - SME 2026-11-05)
      const PAD = { x: 700, y: 164 }, PAD_BY_TABLE_X = 985;               // (the keypad beside the sum; beside the table once it comes)
      /* the keypad's top row (1 2 3) level with the answer's boxes (SME 2026-11-05 "align it better with the answer box"; user
         2026-11-06 "move it more down, so its top row sits level with the sum box (or slightly upwards)") - P.place keeps it
         on the screen, so where it would run off the bottom it stops a little higher */
      const padTo = (P, x, ms)=> P.place(x, W.ys[2] - P.rowY("2"), ms);   // (P.place: kept below the band, on the screen)
      const W = K.vcards(sc, d.a, d.b, BIG.cx, BIG.ys, BIG.h);
      const h1 = async ()=>{ const c = CU.h1 || { ao: .2, bo: .35, at: .55, bt: .7 };
        await C.cue("h1", [[c.ao, ()=> K.lightDigit(W.a, "o", true, 1100)], [c.bo, ()=> K.lightDigit(W.b, "o", true, 1100)],
                           [c.at, ()=>{ K.lightDigit(W.a, "o", false); K.lightDigit(W.b, "o", false); K.lightDigit(W.a, "t", true, 1100); }], [c.bt, ()=> K.lightDigit(W.b, "t", true, 1100)]]);
        K.lightDigit(W.a, "t", false); K.lightDigit(W.b, "t", false); };
      let V = null;
      /* 2nd help (SME 2026-10-30 "animation of addition", as File6/File7 - user 2026-11-02): the stacked table at the left,
         the written sum glides beside its rows; a's and b's blocks; the sum row comes and the blocks move down into it (the
         ones, then the tens); then only that row stays (the first two go, the written sum beside it) and the sum's digits
         come under its columns; "ब्लॉक्स को गिनिए…". Resolves with the y just under those digits (P1: the cards go there) */
      async function blocks(hide){
        if(V) return V.below; hide(true);
        const cx = pick ? L.cx + 100 : 430;                                  // (P1: centred - user 2026-12-03)
        V = K.vtable(sc, Object.assign({}, L, { cx }, pick ? { rowH: 112, G: 16 } : {})); V.el.classList.add("pv-hide"); V.el.style.height = PVK.px(V.head + 2 * V.rowH);
        await W.place(pick ? L.cardX + 50 + 100 : 830, pvAddYs(V), L.cardH, 520); C.guard();   // (+100: centred - user 2026-12-03)   // (P1: a little right of the table - user 2026-10-29)
        K.showTable({ el: V.el }); V.show(2); await C.wait(250);
        await V.rows[0].fill(d.a, 80); K.popTable(V.rows[0]); await V.rows[1].fill(d.b, 80); K.popTable(V.rows[1]); C.guard();
        await C.wait(300); V.show(3); PVSFX.move(); await C.wait(450);
        await K.autoMove(C, V); C.guard();
        const ty = pick ? 272 : 262;                                          // (the written sum above clear of the heading)
        await K.soloSum(C, V, W, cx, ty, true); C.guard();
        /* (lead review 2026-11-27: "sirf animation aana chahiye … below the table number nahi likha aana chahiye") no digit
           badges under the columns any more (they were File6/File7's - user 2026-11-02) */
        const S = V.rows[2];
        V.below = S.y + V.rowH + 28;
        if(pick) V.below = (await K.growSolo(C, V, 1.4, 740)) + 28;           // (P1: bigger, into the empty room - the written sum stays)
        else {
          /* (user 2026-12-03, the screenshot) the table ~613 wide; its right edge 24 before the line (which starts 117 left of the
             answer's middle SX), the keypad 39 after it (49 right of SX) - the whole centred; the table's and the keypad's tops on the line */
          const ys = [190, 276, 380], h = 66, lineY = ys[2] - h / 2 - 20, s = 613 / V.W, Wt = V.W * s;
          const L0 = Math.round((1333 - (Wt + 141 + 95 + 316)) / 2), SX = Math.round(L0 + Wt + 141);
          await W.place(SX, ys, h, 520); C.guard();
          await K.moveSolo(C, V, L0, lineY, s);
          V.qTop = lineY; V.padX = SX + 95;
        }
        await C.say("h2");
        return V.below;
      }
      K.run(C, async ()=>{
        await C.wait(300);
        if(pick){
          const Y0 = 540;
          await K.mcq(C, { options: d.options, answer: s, y: Y0, reask: "reask",
            onReady: M =>{ M.open(); C.say("prompt").then(()=> M.ready(), ()=>{}); },
            onRight: o => K.flyToQ(C, o, W),
            sayCorrect: ()=> pvAddSay(C, W, "correct"),
            ladder: async (n, M)=>{
              if(n === 1){ await h1(); M.reask = h1; }                               // (idle: the last help's line, its digits lit again - SME 2026-12-01)
              else if(n === 2){ M.moveTo(await blocks(on => M.hide(on))); M.hide(false); M.reask = "h2"; }   // (under the table)
              else { M.lock(); await pvReveal(C, M); M.reask = ()=> pvReveal(C, M); } } });   // (WA3: the others off, "सही संख्या यह है।" - SME 2026-10-30; the hand on "यह है" - 2026-12-01)
          return;
        }
        await K.numpad(C, { answer: s, x: BIG.cx, y: 600, reask: "reask", target: W.q, padAt: PAD, split: true,   // (File6's keypad, opening by itself - lead review 2026-11-27)
          onReady: P =>{ P.hide(true);
            /* (user 2026-11-20, lead review as File6: "highlight the question's numbers") "76 और 22 को जोड़िए…" lights 76, then 22 - each 1.1s as it is said */
            const cp = CU.prompt || {}, lit = e =>{ [W.a, W.b].forEach(x => x.classList.remove("pv-lit")); e.classList.add("pv-lit"); K.beat([e], 0);
              clearTimeout(e._litT); e._litT = setTimeout(()=> e.classList.remove("pv-lit"), 1100); };
            const at = [cp.a != null ? [cp.a, ()=> lit(W.a)] : null, cp.b != null ? [cp.b, ()=> lit(W.b)] : null].filter(Boolean);
            (at.length ? C.cue("prompt", at) : C.say("prompt")).then(()=>{ P.hide(false); P.ready(); }, ()=>{}); },
          onOpen: P =>{ if(V) return; W.place(475, BIG.ys, BIG.h, 450); padTo(P, PAD.x - 45); },   // (centred together - user 2026-12-03)   // (the sum to the left, the keypad beside it)
          onRight: ()=> W.fill(s),
          sayCorrect: ()=> pvAddSay(C, W, "correct"),
          /* 2nd help: the keypad goes to the right first, so the sum never passes under it (user 2026-11-05: "the keypad is
             hiding the box where the number is written") */
          ladder: async (n, P)=>{ if(n === 1){ await h1(); P.reask = h1; } else if(n === 2){ await padTo(P, PAD_BY_TABLE_X, 450); await blocks(()=>{}); await P.place(V.padX, V.qTop, 520); P.reask = "h2"; }   // (the keypad's top level with the answer boxes - the sketch, 2026-12-03)
            else {
              /* WA3 (SME 2026-10-30; user 2026-11-02 "one by one"): only the right keys work, the ones first -
                 "कुल 8 इकाई हैं, तो सही संख्या यह है।"; once the ones key is typed, "कुल 9 दहाई हैं, …". Idle meanwhile:
                 "सही संख्या यह है।" */
              P.reask = "is_o"; P.guideKeys();                                  // (idle: the box's own line again - user 2026-12-01, it was «सही संख्या यह है।» alone)
              P.onGuide = g =>{ if(g === 1){ P.reask = "is_t"; C.say("is_t").catch(()=>{}); } };   // (user 2026-11-02: the tens line after the ones are typed - always)
              await C.say("is_o");
            } } });
      });
    }
  },
  ADD_GAME: {
    /* the review deck's page 17 (MTG2A01_L03_S03_review.pptx, user 2026-10-29) - Rumi & Rohan on a plain lawn, no Swiftee;
       2026-11-12: same SME maths and keypad rounds; a four-stop building journey,
       shared block artwork, camera orbit above the same table, earned creations and final gallery.
       four questions. 1 (25 + 12) and 2 (34 + 25) "make and add blocks": screen 1 the two behind a table, their blocks
       lying on it, "रूमी को 25 और रोहन को 12 ब्लॉक्स मिले हैं।" - then the camera rises and the table's top becomes the
       दहाई | इकाई board; Rumi walks in and the child makes her number with − / + and जाँचें, she walks off and Rohan
       walks in (1: "पहले रूमी के लिए 25 बनाइए।" / "शाबाश! अब रोहन के लिए 12 बनाइए।"; 2: its one line "…दोनों संख्याएँ
       बनाइए।"); "अब दोनों के ब्लॉक्स जोड़िए।" - the three-row board, the child taps the ones, then the tens down into the
       sum row (1: "पहले इकाइयाँ जोड़िए।", the digits go in by themselves; 2: the child then types them on the keypad);
       "शाबाश! 25 और 12 जोड़ने पर 37 मिले।". 3 (41 + 30) and 4 (62 + 17) "direct vertical addition + keypad" - see keypad().
       Wrong check while making: the wrong column's blocks wiggle and only its line is said ("इसमें इकाई कम है।"), its
       helping button pulsing; from the 2nd only that button works until it is right.
       data: { acts: [[a, b], ...], modes: ["blocks" | "blocks_type" | "keypad", ...], kids: [{who, name}, {who, name}], cues }.
       QA: ?dev=1's game menu (or ?slide=N&gm=2.total) starts at a question's part - see pvGameJump. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {};
      state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; pvReplay(C);
      const { px, add, setXY, glide, wait } = K, [KA, KB] = d.kids;
      sc.classList.add("gm");
      const view = overhead=>{sc.classList.toggle("gm-view-overhead",overhead);Screen.camera(overhead?1:0);};
      view(false);
      add(sc, "div", "gm-bg");
      const projects = ["ब्लॉक घर", "पुल", "मीनार", "किला"];
      /* the four things built (lead review 2026-11-27: the models' hundreds of bricks did not make sense for 20-30 blocks; user
         2026-11-27: "keep the current art (cube/block) but use the same number that was made … front view"): each is made of
         exactly its round's sum of the game's toy bricks (game-build-unit-*.svg, the cover castle's) - 37, 59, 71, 79 - seen
         straight from the front. A plan's rows go from the ground up: G a green brick, Y a gold one, . a gap. A round whose sum
         is not its plan's count (other numbers) gets a plain wall of that many bricks: rows of ten, then the ones */
      const PLANS = [
        ["GG..GG", "GG..GG", "GGGGGG", "G.GG.G", "GGGGGG", "YYYYYY", ".YYYY.", "..YYG."],                                   // घर 37
        ["GGG..GGG..GGG", "GGG..GGG..GGG", "GGGG.GGG.GGGG", "GGGGGGGGGGGGG", "YYYYYYYYYYYYY", "Y...Y...Y...Y"],                // पुल 59
        ["GG.GG", "GG.GG", "GGGGG", "GGGGG", "GG.GG", "GGGGG", "GG.GG", "GGGGG", "GG.GG", "GGGGG", "GG.GG", "GGGGG", "GG.GG", "GGGGG", "YYYYY", "Y.Y.Y"],   // मीनार 71
        ["GGGG...GGGG", "GGGG...GGGG", "GGGGG.GGGGG", "GGGGGGGGGGG", "GGGGGGGGGGG", "GGGY.Y.YGGG", "GGG.....GGG", "GGG.....GGG", "GGG.....GGG", "Y.Y.....Y.Y"]];   // किला 79
      const bricksIn = rows => rows.join("").replace(/[^GY]/g, "").length;
      const planFor = j =>{ const n = d.acts[j][0] + d.acts[j][1], P = PLANS[j];
        if(P && bricksIn(P) === n) return P;
        const rows = []; for(let t = 0; t < Math.floor(n / 10); t++) rows.push("GGGGGGGGGG"); if(n % 10) rows.push("Y".repeat(n % 10)); return rows; };
      /* the model of round j in a w x h room: .built resolves when it stands (animate: the bricks land one by one from the
         ground up, onBrick(count) as each lands); .n its bricks */
      const model = (parent, j, w, h, animate, onBrick)=>{
        const rows = planFor(j), R = rows.length, Cn = Math.max(...rows.map(r => r.length)), c = Math.min(w / Cn, h / (R + .1), 46), bh = c * 30 / 28;
        const el = add(parent, "div", "gm-model", "width:" + px(Cn * c) + ";height:" + px((R - 1) * c + bh));
        const bricks = [];
        rows.forEach((row, r)=> [...row].forEach((ch, k)=>{ if(ch !== "G" && ch !== "Y") return;
          bricks.push(add(el, "i", "gm-brick gm-brick-" + (ch === "G" ? "green" : "gold"), "left:" + px(k * c) + ";top:" + px((R - 1 - r) * c) + ";width:" + px(c) + ";height:" + px(bh))); }));
        el.n = bricks.length; el.setAttribute("aria-label", projects[j] + ": " + el.n);
        if(!animate || K.reduce()){ if(onBrick) onBrick(el.n); el.built = Promise.resolve(); return el; }
        const N = bricks.length, span = 3400;
        bricks.forEach((b, q)=>{ const at = 150 + span * q / Math.max(1, N - 1);
          b.animate([{ opacity: 0, translate: "0 -60px" }, { opacity: 1, offset: .12 }, { translate: "0 2px", offset: .75 }, { opacity: 1, translate: "0 0" }],
                    { duration: 450, delay: at, fill: "backwards", easing: "cubic-bezier(.2,.75,.3,1.15)" });
          if(onBrick) setTimeout(()=>{ if(el.isConnected && C.alive()) onBrick(q + 1); }, at + 380); });
        const stop = PVSFX.assemble(span + 600, ()=> C.alive() && el.isConnected);
        el.built = C.wait(span + 650).finally(stop);
        return el; };
      /* the strip at the top (lead review 2026-11-27: "yeh 1, 2, 3, 4 … hata dena … chote chote circles me wo object daal do jo ban
         rahe hain grey me"): the four things in small circles, grey until made; the one being made ringed */
      const journey = add(sc, "div", "gm-journey");
      journey.setAttribute("role", "status"); journey.setAttribute("aria-live", "polite");
      const stops = add(journey, "div", "gm-stops");
      const markers = d.acts.map((_, j)=>{ const e = add(stops, "span", "gm-stop"); model(e, j, 36, 36, false); return e; });
      const completed = new Set();
      const progress = current =>{
        markers.forEach((e, j)=>{ e.classList.toggle("done", completed.has(j)); e.classList.toggle("current", j === current && !completed.has(j));
          e.setAttribute("aria-label", projects[j] + (completed.has(j) ? " पूरा" : j === current ? " अभी बनाएँ" : " बाकी")); });
      };
      progress(0);
      /* «…ब्लॉक्स से कुछ चीज़ें बनानी हैं» (lead review 2026-11-27): the four pop and show their colours one after another, then go
         grey again */
      const lightStrip = ()=> markers.forEach((e, j)=> setTimeout(()=>{ if(!C.alive()) return; e.classList.add("lit"); K.pop(e); sfxPop();
        setTimeout(()=> e.classList.remove("lit"), 1900 - j * 180); }, j * 180));
      const continueFrom = async (parent, label)=>{
        const btn = put(add(parent, "button", "gm-reward-next")); btn.type = "button"; btn.setAttribute("aria-label", label);   // (the arrow alone, as the pages' next button - user 2026-11-30)
        let next = false; btn.onclick = ()=>{ next = true; PVSFX.tap(); btn.disabled = true; };
        btn.focus({ preventScroll: true });
        while(!next){ await C.wait(100); C.guard(); }
        btn.onclick = null;
      };
      const BX = 377, BY = 56, BW = 800, BH = 450;   /* (377: the make screen - kid + board - centred, user 2026-12-03; was 330) */                            // the board (user 2026-10-29: higher - room above the buttons)
      let screen = [];                                                        // what the current screen put up
      const put = e =>{ screen.push(e); return e; };
      const clear = async ()=>{ const old = screen; screen = []; old.forEach(e => e.classList.add("pv-gone")); await C.wait(420); old.forEach(e => e.remove()); };
      const drop = e =>{ if(!e) return; e.classList.add("pv-gone"); setTimeout(()=> e.remove(), 450); };
      const hop = e =>{ if(e && !K.reduce()) e.animate([{ translate: "0 0" }, { translate: "0 -22px", offset: .4 }, { translate: "0 0", offset: .7 }, { translate: "0 0" }], { duration: 620, iterations: 2, easing: "ease-out" }); };
      /* a wrong column's blocks wiggle (user 2026-10-29: the blocks, not the check button) */
      const wig = e =>{ if(e && !K.reduce()) e.animate([{ rotate: "0deg" }, { rotate: "-10deg" }, { rotate: "10deg" }, { rotate: "-7deg" }, { rotate: "7deg" }, { rotate: "0deg" }], { duration: 560, easing: "ease-in-out" }); };
      const kid = (k, x, y, h, pose, still)=>{
        if(sc.classList.contains("gm-view-overhead")){
          const e=put(add(sc,"div","gm-kid gm-guide")), image=add(e,"img");
          image.src=pvChar(k.who);image.alt=k.name;e._h=104;e._kid=k;
          setXY(e,x,y-h);if(!still)K.pop(e);return e;
        }
        const e = put(add(sc, "img", "gm-kid")); e.src = pvChar(k.who, pose || true) || pvChar(k.who); e.alt = ""; e.style.height = px(h); e._h = h;
        e._kid = k; setXY(e, x, y - h); if(!still) K.pop(e); return e; };
      /* a kid walks to x in side view (pvWalk); there the child turns to the front (its standing picture). Resolves there. */
      const walk = (e, x, ms)=> new Promise(r =>{ const dx = x - e._x, k = e._kid, S = k && k.side, src = k && pvChar(k.who, "side");
        if(e.classList.contains("gm-guide"))return r();
        if(K.reduce() || !S || !src){ setXY(e, x, e._y); return r(); }
        e.style.visibility = "hidden";
        pvWalk(sc, "gm-walk", src, S, e._h * S.h, e._x, e._y + e._h, dx, ms).then(()=>{ setXY(e, x, e._y); e.style.visibility = "";
          if(e.isConnected) e.animate([{ scale: ".5 1" }, { scale: "1 1" }], { duration: 220, easing: "ease-out" });   // (the turn to the front)
          r(); }); });
      /* the screen's own left / right edge in stage px (the lawn goes on beyond the stage on a wide screen - the kids come
         from out there: user 2026-10-30 "they should come from out of the screen") */
      const edge = side =>{ const r = $("stage").getBoundingClientRect(), k = r.width / 1333 || 1, vw = window.innerWidth || r.right;
        return side < 0 ? -r.left / k : 1333 + (vw - r.right) / k; };
      const pace = d => Math.max(900, Math.abs(d) / .34);                    // (a child's pace: ~340 px a second)
      const KX = 222, KF = 610, KH = 330;   /* (with the board - centred, user 2026-12-03) */                                     // the make screen's kid: x, feet, height
      const walkIn = async k =>{ if(sc.classList.contains("gm-view-overhead"))return kid(k,KX,KF,KH,true);
        const x0 = edge(-1) - KH * .45, e = kid(k, x0, KF, KH, true, true); await walk(e, KX, pace(KX - x0)); return e; };
      const badge = (k, n, x, y)=>{ const e = put(add(sc, "div", "gm-badge")); e.innerHTML = '<span>' + n + '</span>'; e.setAttribute("aria-label", k.name + " " + n); setXY(e, x, y); K.pop(e); return e; };   // (only the number, big - lead review 2026-11-27)
      /* a column of one kind of block, centred in its box (x0, y0, w, h); its blocks are scene elements */
      const col = (kind, x0, y0, w, h, G)=>{
        /* (user 2026-11-20: "the changes you did for ones block ... make the same change ... in the game part") the ones are CG
           wide - 1.3 x the rod's width - and og apart (were G wide, gp apart) */
        const rH = G * K.ROD.ar, CG = Math.round(G * 1.1), og = Math.max(9, Math.round(CG * .42)), cH = CG * K.CUBE.ar, rg = Math.max(5, G * .3), Q = { kind, list: [], G };
        Q.size = kind === "t" ? rH : CG;
        Q.at = (i, n)=>{ if(kind === "t") return { x: x0 + (w - (n * G + (n - 1) * rg)) / 2 + i * (G + rg), y: y0 + (h - rH) / 2 };
          const cols = Math.min(n, 5), rows = Math.ceil(n / 5), bw = cols * CG + (cols - 1) * og, bh = rows * cH + (rows - 1) * og;
          return { x: x0 + (w - bw) / 2 + (i % 5) * (CG + og), y: y0 + (h - bh) / 2 + Math.floor(i / 5) * (cH + og) }; };
        Q.lay = ms => Q.list.forEach((b, i)=> glide(b, Q.at(i, Q.list.length), ms == null ? 240 : ms, false));
        Q.add = quiet =>{ const n = Q.list.length + 1, p = Q.at(n - 1, n), b = put(K.block(sc, kind, p.x, p.y, Q.size));
          b.classList.add("gm-blk"); Q.list.push(b); K.pop(b); if(quiet !== true) PVSFX.appear(); Q.lay(240); return b; };
        Q.remove = ()=>{ const b = Q.list.pop(); if(!b) return; PVSFX.unpop(); drop(b); Q.lay(240); };
        Q.fill = async n =>{ for(let i = 0; i < n; i++){ Q.add(); await wait(70); } };
        Q.empty = ()=>{ Q.list.splice(0).forEach(drop); };
        return Q;
      };
      /* the wooden board: a frame, its दहाई | इकाई heads; label: a first column (the add board's pictures). still: no pop
         (it is the table's top, already there - its heads fade in) */
      const board = (x, y, w, h, label, still)=>{ const e = still && still.nodeType ? still : put(add(sc, "div", "gm-board", "width:" + px(w) + ";height:" + px(h))); setXY(e, x, y);
        const L = label || 0, cw = (w - 44 - L) / 2;
        e.innerHTML = '<div class="gm-in">' + (L ? '<div class="gm-hd gm-hd-l" style="width:' + px(L) + '"></div>' : "") +
          '<div class="gm-hd gm-hd-t" style="left:' + px(L) + ';width:' + px(cw) + '">दहाई</div><div class="gm-hd gm-hd-o" style="left:' + px(L + cw) + ';width:' + px(cw) + '">इकाई</div>' +
          '<i class="gm-vl" style="left:' + px(L + cw) + '"></i>' + (L ? '<i class="gm-vl" style="left:' + px(L) + '"></i>' : "") + '</div>';
        if(still){ if(!K.reduce()) [...e.querySelectorAll(".gm-hd, .gm-vl")].forEach(c => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" })); }
        else K.pop(e);
        return { el: e, x0: x + 22 + L, y0: y + 22 + 54, cw, ih: h - 44 - 54, th: e.querySelector(".gm-hd-t"), oh: e.querySelector(".gm-hd-o") }; };
      /* − n + (deck: "Child uses + / −"); its column fills / empties with it. Z.only: only that button works (2nd wrong check) */
      const counter = (Q, x, y)=>{ const e = put(add(sc, "div", "gm-ctr off")); setXY(e, x, y);
        e.innerHTML = '<button class="gm-pm" type="button" aria-label="कम करें">−</button><span class="gm-n">0</span><button class="gm-pm" type="button" aria-label="बढ़ाएँ">+</button>';
        const [mi, pl] = e.querySelectorAll(".gm-pm"), n = e.querySelector(".gm-n"), Z = { el: e, Q, n, only: null };
        Z.btn = dir => dir > 0 ? pl : mi;
        Z.sync = ()=>{ n.textContent = String(Q.list.length); };
        Z.live = on =>{ e.classList.toggle("off", !on); };
        Z.guide = dir =>{ Z.only = dir; mi.classList.toggle("dis", dir > 0); pl.classList.toggle("dis", dir < 0); };   // (the other button disabled, not removed - user 2026-11-02)
        Z.unguide = ()=>{ Z.only = null; mi.classList.remove("dis"); pl.classList.remove("dis"); };
        const tap = dir =>{ if(e.classList.contains("off") || !C.alive()) return;
          if(Z.only != null && dir !== Z.only) return;
          if(dir > 0 ? Q.list.length >= 9 : !Q.list.length) return;
          stopNudge(); if(dir > 0){ PVSFX.plus(); Q.add(true); } else { PVSFX.tap(); Q.remove(); } Z.sync(); Z.onTap && Z.onTap(); };   // (+: Ananya's sound - 2026-12-03)
        pl.onclick = ()=> tap(1); mi.onclick = ()=> tap(-1);
        Z.reset = ()=>{ Q.empty(); Z.unguide(); Z.sync(); e.classList.remove("done"); };
        return Z; };
      const checkBtn = (x, y)=>{ const b = put(add(sc, "button", "gm-check off")); b.type = "button"; b.setAttribute("aria-label", "जाँचें");
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        setXY(b, x, y); K.pop(b); return b; };
      let wrongs = 0;
      /* the child sets the counters and taps the tick until want. A wrong check: the wrong column's blocks wiggle (its number,
         when it has none). The 1st: "ध्यान से देखिए।" - the board stays as it is (lead review + SME 2026-11-27: no reset). From
         the 2nd: column by column, that column's line - "इसमें इकाई ज़्यादा है।" - and only its helping button shows (− or +);
         once the column is right its buttons go off (user 2026-10-29 / SME 2026-10-30). The tick is off while both columns
         are empty (lead review 2026-11-27, the whole game). Every pulse brings the hand (user 2026-11-27); led (activity 1's
         Rumi - "sikhaya nahi hai game kaise khelna hai"): from the start the hand and the pulse on the button to press next -
         the tens +, the ones +, then the tick. Resolves when right. */
      const solve = (ctrs, want, chk, led)=> new Promise(res =>{
        let n = 0, busy = false, fin = false, idleT = 0, at = 0;
        (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> busy });
        const need = i => Math.sign(want[i] - ctrs[i].Q.list.length);       // +1: too few, -1: too many
        const ok = ()=> ctrs.every((z, i)=> !need(i));
        const nudge = el =>{ K.repulse(el); placeNudge(el); };
        /* (SME 2026-12-01: "jo snkhya add karrhe hain using buttons, woi clickable ho … check button enable only when user add even
           one block of ones") one column at a time: only the tens counter works until the tens are made - it then locks - then
           only the ones counter; the ✓ once a ones block is down (at once for a number with no ones) */
        const last = ctrs.length - 1;
        const stage = ()=>{ while(at < last && !need(at)){ ctrs[at].live(false); ctrs[at].el.classList.add("done"); at++; }
          const lockLast = led && at === last && !need(last);                // (led: the ones lock too once right - user 2026-12-03)
          if(lockLast) ctrs[last].el.classList.add("done");
          ctrs.forEach((z, i)=> z.live(!fin && i === at && !lockLast)); };
        const chkReady = ()=> led ? ok() : at === last && (ctrs[last].Q.list.length > 0 || !want[last]);   // (led: the ✓ only once both are made)
        /* the pulse (and the hand) never tells what is wrong before the ✓ is tapped (user 2026-11-30: "it shows me hand nudge to
           remove it … hint should only show when I click on check button"): led - the + of the first column still short (the
           tutorial's forward steps), else the ✓; idle - the tens + while nothing is built, else the ✓. Never a − */
        /* (one column at a time) the tens: its + - or its − if there are too many, the only way on to the ones; the ones: its +
           while it has none (led: while short), else the ✓ */
        const pulse = ()=>{ const z = ctrs[at];
          if(at < last) nudge(z.btn(need(at) < 0 ? -1 : 1));
          else if(led ? need(at) > 0 : (!z.Q.list.length && want[at])) nudge(z.btn(1));
          else nudge(chk); };
        const chkSync = ()=> chk.classList.toggle("off", fin || !chkReady());
        /* (user 2026-12-04: "there is no VO for inactivity" on the make screen) with the idle pulse and hand, one timer: the step's line -
           «अब दहाई बनाइए।» while the tens are made, «अब इकाई बनाइए।» while the ones are (until the ✓ lights - then the hand on it only);
           after a wrong ✓, its last hint line («ध्यान से देखिए।» …) - never over another voice */
        let lastLine = null, saying = false;
        const idleLine = ()=> lastLine || (at < last ? "idle_t" : (!chkReady() ? "idle_o" : null));
        const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin || busy || saying) return; pulse();
          const ln = idleLine();
          if(ln && C.has(ln) && !isPlaying){ saying = true; C.say(ln).then(()=>{ saying = false; arm(); }, ()=>{ saying = false; }); return; }
          arm(); }, IDLE_MS); };
        const tapped = ()=>{ if(!busy) stage(); chkSync(); arm(); if(led && !busy) setTimeout(()=>{ if(C.alive() && !fin && !busy) pulse(); }, 300); };
        ctrs.forEach((z, i)=>{ z.onTap = tapped; z.el.dataset.want = want[i]; });   // (data-want: for the automated play-through)
        stage();
        const end = ()=>{ fin = true; clearTimeout(idleT); stopNudge(); ctrs.forEach(z =>{ z.live(false); z.unguide(); z.onTap = null; }); chk.onclick = null; chk.classList.add("off"); res(); };
        const guide = (z, w, dn)=> new Promise(r =>{ z.guide(dn); nudge(z.btn(dn));
          const lock = ()=>{ z.live(false); z.el.classList.add("done"); z.unguide(); z.onTap = tapped; chkSync(); r(); };
          if(z.Q.list.length === w) return lock();
          z.onTap = ()=>{ chkSync(); if(z.Q.list.length === w) lock(); else nudge(z.btn(dn)); }; });
        chkSync();
        chk.onclick = async ()=>{
          if(busy || fin || !C.alive() || chk.classList.contains("off")) return; stopNudge(); PVSFX.tap(); clearTimeout(idleT);
          const right = ok();
          GameBus.emit("game_check", { slide_id: slide.id, correct: right, attempt: n + 1 });
          if(right){ sfxCorrect(); return end(); }
          busy = true; n++; wrongs++; sfxWrongSoft();
          ctrs.forEach((z, i)=>{ if(need(i)) (z.Q.list.length ? z.Q.list : [z.n]).forEach(wig); });
          await C.wait(750); C.guard();                                        // (the wrong sound heard alone first)
          if(n === 1 && C.has("look")){ await C.say("look"); lastLine = "look"; busy = false; chkSync(); arm(); return; }   // (the board stays - lead review + SME 2026-11-27; idle: this line again)
          for(let i = 0; i < ctrs.length; i++){ const dn = need(i); if(!dn) continue;
            const hint = ctrs[i].Q.kind + (dn > 0 ? "_less" : "_more");
            ctrs.forEach((z, j)=> z.live(j === i));                             // (the other column waits; only the helping button)
            const g = guide(ctrs[i], want[i], dn);                              // (armed before the line: a tap during it counts - user 2026-11-02)
            lastLine = hint; await C.say(hint);                                // (idle meanwhile: this line again)
            await g; C.guard(); }
          lastLine = null;                                                     // (all right now: idle - the hand on the ✓ only)
          ctrs.forEach(z => z.live(false)); nudge(chk);                        // (all right now: their buttons off, the tick pulses with the hand)
          busy = false; arm();
        };
        arm(); if(led) setTimeout(()=>{ if(C.alive() && !fin) pulse(); }, 350);
      });
      const shine = list =>{ list.forEach((b, i)=> setTimeout(()=>{ if(!b.isConnected) return; b.classList.remove("hl"); void b.offsetWidth; b.classList.add("hl"); }, i * 60)); };
      /* a number said: P2/P3's yellow for 1.1s (SME 2026-12-01) - a badge, or the board's written number */
      const glit = el =>{ if(!el) return; el.classList.add("gm-lit"); clearTimeout(el._litT); el._litT = setTimeout(()=> el.classList.remove("gm-lit"), 1100); };
      /* Scene camera: the garden, ground details, shadows and stationary table
         share the front-to-overhead move. The tabletop uses the original board
         finish and dimensions, rather than a replacement table design. */
      function tableCamera(canvas, a, b){
        canvas.width = 1600; canvas.height = 900;
        const ctx = canvas.getContext("2d"), boxes = [];
        const garden=document.createElement("canvas");garden.width=1600;garden.height=900;const gardenCtx=garden.getContext("2d");
        const wood = ["#C9874A", "#A8662E", "#7A4519"], green = ["#8BE653", "#65BF35", "#3C9223"], gold = ["#FFE875", "#F6BF2B", "#D99716"];
        const front = new Image(), overhead = new Image();
        front.src = "assets/game_meadow.webp"; overhead.src = "assets/game_meadow_overhead.svg";
        let isBlock = false;
        const box = (x,y,z,w,h,depth,c)=> boxes.push({x,y,z,w,h,depth,c,isBlock});
        // Original shallow apron and short legs; the board surface is never resized.
        box(-374,-25,202,748,25,23,wood);
        for(const x of [-344,306]) for(const z of [-175,137]) box(x,-205,z,38,180,38,wood);
        isBlock = true;
        // Physical pieces remain stationary on the tabletop throughout the orbit.
        for(const [n,cx] of [[a,-190],[b,190]]){
          const t = Math.floor(n / 10), o = n % 10, totalW = t * 38 + (o ? 100 : 0);
          const left = cx - totalW / 2;
          for(let j=0;j<t;j++) for(let k=0;k<10;k++) box(left+j*38,2,-140+k*28,28,20,27.5,green);
          for(let j=0;j<o;j++) box(left+t*38+12+(j%3)*33,2,-45+Math.floor(j/3)*33,28,25,28,gold);
        }
        let piecesAlpha = 1;
        const draw = t =>{
          const pitch = (18 + 72*t) * Math.PI / 180, sn = Math.sin(pitch), cs = Math.cos(pitch);
          const distance = 1750 - 150*t, focal = 1600, cy = 452 - 171*t;
          const ox = 702 + ((BX + BW / 2) - 702) * t;   // (the table between the kids at the front - user 2026-12-03 - on the board's centre overhead)
          const project = ([x,y,z])=>{const depth=distance-y*sn-z*cs;return [ox+focal*x/depth,cy-focal*(y*cs-z*sn)/depth,depth];};
          ctx.setTransform(1.2,0,0,1.2,0,0); ctx.clearRect(0,0,1333,750);
          gardenCtx.setTransform(1.2,0,0,1.2,0,0);gardenCtx.clearRect(0,0,1333,750);
          // The skyline leaves the frame as the camera looks down at the lawn.
          // Both garden views move, rather than leaving a fixed front-view sky.
          if(front.complete&&front.naturalWidth)gardenCtx.drawImage(front,0,-470*t,1333,750+110*t);
          const blend=Math.max(0,Math.min(1,(t-.08)/.78));
          if(overhead.complete&&overhead.naturalWidth){gardenCtx.globalAlpha=blend;gardenCtx.drawImage(overhead,-32*(1-t),-90*(1-t),1333+64*(1-t),750+140*(1-t));gardenCtx.globalAlpha=1;}
          const ground=(x,z)=>project([x,-205,z]);
          Screen.camera(t,garden);ctx.drawImage(garden,0,0,1333,750);
          const shadow=ground(0,0); ctx.fillStyle="rgba(37,57,20,.13)";ctx.beginPath();ctx.ellipse(shadow[0],shadow[1],375,38+105*t,0,0,Math.PI*2);ctx.fill();
          const faces=[];
          for(const q of boxes){
            const {x,y,z,w,h,depth:d,c}=q;
            const p=[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]];
            for(const [ids,color,normal] of [[[4,5,6,7],c[0],[0,1,0]],[[3,2,6,7],c[1],[0,0,1]],[[0,4,7,3],c[2],[-1,0,0]],[[1,2,6,5],c[1],[1,0,0]],[[0,1,5,4],c[2],[0,0,-1]]]){
              const centre=ids.reduce((r,i)=>r.map((v,k)=>v+p[i][k]/4),[0,0,0]);
              if(normal[0]*-centre[0]+normal[1]*(distance*sn-centre[1])+normal[2]*(distance*cs-centre[2])<=0) continue;
              const points=ids.map(i=>project(p[i])); faces.push({points,color,layer:q.isBlock?1:0,alpha:q.isBlock?piecesAlpha:1,d:points.reduce((v,p)=>v+p[2]/4,0)});
            }
          }
          faces.sort((a,b)=>a.layer-b.layer || b.d-a.d);
          ctx.lineJoin="round";ctx.lineWidth=.65;
          const paintFaces = list=>{for(const f of list){ctx.globalAlpha=f.alpha;ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle="rgba(73,48,16,.26)";ctx.stroke();}ctx.globalAlpha=1;};
          paintFaces(faces.filter(f=>f.layer===0));
          // Project the original rounded board geometry directly. This keeps
          // its finish continuous, with no texture-mesh seams during the move.
          const rounded=(x,y,w,h,r)=>{
            ctx.beginPath();
            const corners=[[x+w-r,y+r,-Math.PI/2],[x+w-r,y+h-r,0],[x+r,y+h-r,Math.PI/2],[x+r,y+r,Math.PI]];
            corners.forEach(([cx,cy,start],j)=>{for(let n=0;n<=8;n++){
              const angle=start+n*Math.PI/16,p=project([cx+r*Math.cos(angle)-BW/2,0,cy+r*Math.sin(angle)-BH/2]);
              if(j===0&&n===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
            }});ctx.closePath();
          };
          const from=project([-400,0,-225]),to=project([400,0,225]);
          const finish=ctx.createLinearGradient(from[0],from[1],to[0],to[1]);
          finish.addColorStop(0,"#C9874A");finish.addColorStop(.45,"#A8662E");finish.addColorStop(1,"#C27B3D");
          rounded(0,0,BW,BH,30);ctx.fillStyle=finish;ctx.fill();
          rounded(2,2,BW-4,BH-4,28);ctx.strokeStyle="rgba(255,255,255,.18)";ctx.lineWidth=3;ctx.stroke();
          rounded(22,22,BW-44,BH-44,14);ctx.fillStyle="#FFF8EC";ctx.fill();
          ctx.lineWidth=.65;paintFaces(faces.filter(f=>f.layer===1));
        };
        draw(0);
        return { clearPieces: async ()=>{
          if(K.reduce()){piecesAlpha=0;draw(1);return;}
          await new Promise(resolve=>{let start;const frame=now=>{if(!C.alive()){resolve();return;}if(start===undefined)start=now;const t=Math.min(1,(now-start)/350);piecesAlpha=1-t;draw(1);if(t<1)requestAnimationFrame(frame);else resolve();};requestAnimationFrame(frame);});C.guard();
        }, orbit: async ()=>{
          if(K.reduce()){draw(1);return;}
          PVSFX.move();
          await new Promise(resolve=>{let start;
            const frame=now=>{if(!C.alive()){resolve();return;}if(start===undefined)start=now;
              const t=Math.min(1,(now-start)/2300), eased=t*t*(3-2*t);draw(eased);
              if(t<1)requestAnimationFrame(frame);else resolve();};requestAnimationFrame(frame);
          }); C.guard();
        }};
      }
      async function meet(i, a, b){
        view(false);
        const ka=kid(KA,edge(-1)-200,680,330,true,true), kb=kid(KB,edge(1)+200,680,330,true,true);
        const canvas=put(add(sc,"canvas","gm-camera-view")), camera=tableCamera(canvas,a,b);
        const ba=badge(KA,a,175,140), bb=badge(KB,b,1230,140); [ba,bb].forEach(e=>e.classList.add("pv-hide"));
        // Keep the whole figures outside the table silhouette during the intro.
        await Promise.all([walk(ka,175,pace(175-ka._x)),walk(kb,1230,pace(kb._x-1230))]);C.guard();
        const c=CU["intro"+i]||{a:.05,b:.45};
        await C.cue("intro"+i,[[c.a,()=>{hop(ka);K.show(ba);sfxPop();glit(ba);}],[c.b,()=>{hop(kb);K.show(bb);sfxPop();glit(bb);}]].concat(c.things!=null?[[c.things,lightStrip]]:[]));
        await C.wait(450);[ba,bb].forEach(drop);
        const off=[walk(ka,edge(-1)-190,pace(ka._x-edge(-1)+190)),walk(kb,edge(1)+190,pace(edge(1)+190-kb._x))];
        await Promise.all(off);C.guard();[ka,kb].forEach(e=>e.remove());
        await camera.orbit();C.guard();view(true);
        await C.wait(450);await camera.clearPieces();
        return canvas;
      }
      /* screen 2 - Rumi's number, then (the board reset) Rohan's. table: the meet's table top (the board comes on it);
         onlyB: start with Rohan (the QA menu). Activity 1 says "पहले रूमी के लिए 25 बनाइए।" / "शाबाश! अब रोहन के लिए 12
         बनाइए।"; activity 2's one line came on screen 1 ("…दोनों संख्याएँ बनाइए।") - its kids just change over */
      async function make(i, a, b, table, onlyB){
        view(true);
        // The camera has settled overhead. Place-value labels are an overlay on
        // the fixed tabletop, with identical bounds; they do not reshape it.
        const B = board(BX, BY, BW, BH, 0, !!table), G = 33;
        if(table){ B.el.classList.add("gm-overhead-board"); table.classList.add("gm-camera-settled"); }
        const qt = col("t", B.x0, B.y0, B.cw, B.ih, G), qo = col("o", B.x0 + B.cw, B.y0, B.cw, B.ih, G);
        const cy = BY + BH + 22, ct = counter(qt, B.x0 + B.cw / 2, cy), co = counter(qo, B.x0 + B.cw * 1.5, cy), chk = checkBtn(B.x0 + B.cw, cy + 96);
        let kd, bd;
        if(!onlyB){
          kd = await walkIn(KA); bd = badge(KA, a, KX, 435);
          if(C.has("build_a" + i)) await (CU["build_a" + i] ? C.cue("build_a" + i, [[CU["build_a" + i].n, ()=> glit(bd)]]) : C.say("build_a" + i));   // (her 25 lit - SME 2026-12-01)
          await solve([ct, co], [Math.floor(a / 10), a % 10], chk, i === 1); C.guard();   // (activity 1's 25: led - lead review 2026-11-27)
          shine([...qt.list, ...qo.list]); K.beat([bd], 0); hop(kd); await C.wait(700);
        }
        /* Rumi walks off to the left, the board empties and Rohan walks in (activity 1: on "अब" of its line) */
        let came = Promise.resolve();
        const swap = ()=>{ const old = kd; drop(bd); ct.reset(); co.reset();
          came = (old ? walk(old, edge(-1) - KH * .45, pace(old._x - edge(-1) + KH * .45)).then(()=> old.remove()) : Promise.resolve()).then(()=> C.alive() && walkIn(KB))
            .then(e =>{ if(!e) return; kd = e; bd = badge(KB, b, KX, 435); }); };
        if(C.has("ok_a" + i)) await C.cue("ok_a" + i, [[((CU["ok_a" + i]) || { swap: .3 }).swap, swap]]); else swap();
        await came; C.guard();
        await solve([ct, co], [Math.floor(b / 10), b % 10], chk); C.guard();
        shine([...qt.list, ...qo.list]); K.beat([bd], 0); hop(kd); await C.wait(500);
        await C.say("add");                                                   // "अब दोनों के ब्लॉक्स जोड़िए।"
        await clear();
      }
      /* screen 3 - the board of three rows: the child taps the blocks down into the sum row, the ones, then the tens (no
         − / +, no check - user 2026-10-29). Activity 1: "पहले इकाइयाँ जोड़िए।", each column's digit goes into the sum's
         box when it is complete. typeIt (activity 2, deck: "Child enters 9 in the ones column and 5 in the tens column"):
         no lines - the blocks pulse - and then the child types the sum into its boxes on the keypad (the ones first) */
      async function total(i, a, b, typeIt){
        view(true);
        const s = a + b, A = pvSplit(a), Bn = pvSplit(b), S = pvSplit(s);
        const LX = 318, LW = 180, B = board(LX, 40, 820, 640, LW), rowH = (B.ih - 8) / 3, G = 23;   // (rods 154 tall - were 127 - user 2026-12-03)
        // Each face sits beside its own addend, on that row's centre line.
        const ka=kid(KA,LX-72,B.y0+rowH/2+52,104), kb=kid(KB,LX-72,B.y0+rowH*1.5+52,104);
        const lab = (k, n, r, plus)=>{ const e = put(add(sc, "div", "gm-lab gm-lab-sum")); setXY(e, LX + 22, B.y0 + r * rowH); e.style.width = px(LW); e.style.height = px(rowH);   // (all centred: the boxes one column)
          e.innerHTML = (plus ? '<i class="gm-plus">+</i>' : '') + (k ? '<span class="gm-sum gm-nums">' + String(n).split("").map(c => '<b class="gm-d">' + c + '</b>').join("") + '</span>'
            : '<span class="gm-sum"><b class="gm-d gm-dt">?</b><b class="gm-d gm-do">?</b></span>'); return e; };   // (every number in boxes, a digit each - SME 2026-11-05)
        const la = lab(KA, a, 0), lb = lab(KB, b, 1, true), ls = lab(null, 0, 2);
        const fillD = (kind, v)=>{ const e = ls.querySelector(kind === "t" ? ".gm-dt" : ".gm-do"); e.textContent = String(v); e.classList.add("on"); K.pop(e); sfxPop(); settleGreen(e); };
        const line = put(add(sc, "i", "gm-line")); setXY(line, LX + 22, B.y0 + 2 * rowH - 2); line.style.width = px(820 - 44);
        const cols = [0, 1, 2].map(r => ({ t: col("t", B.x0, B.y0 + r * rowH, B.cw, rowH, G), o: col("o", B.x0 + B.cw, B.y0 + r * rowH, B.cw, rowH, G) }));
        await Promise.all([cols[0].t.fill(A.t), cols[0].o.fill(A.o), cols[1].t.fill(Bn.t), cols[1].o.fill(Bn.o)]);
        const left = kind => [...cols[0][kind].list, ...cols[1][kind].list].filter(e => !e._moved);
        let kind = "o", saying = false, fin = false, idleT = 0, step = null;
        (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> saying });
        const mark = ()=> ["t", "o"].forEach(k => left(k).forEach(e => e.classList.toggle("gm-tap", !fin && k === kind)));
        /* (lead review 2026-11-27: "tutorial me bata dia ki pehle ikai phir dahai … simply, pulsate ikai first and dahai is
           untappable. inactivity ho toh VO") no lines: the blocks to tap pulse with the hand on one (on the next after each tap
           - user 2026-11-27 "hand nudge immediately on every pulse"), the other kind waits, untappable; idle: "इकाई पर टैप
           करके जोड़िए।" / "दहाई पर…" with the pulse and the hand */
        const handOn = ()=>{ if(C.alive() && !fin && left(kind)[0]) placeNudge(left(kind)[0]); };
        const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin || saying) return; left(kind).forEach(e => K.repulse(e)); handOn();
          if(!typeIt && C.has("tap_" + kind)){ saying = true;
            C.say("tap_" + kind).then(()=>{ saying = false; arm(); }, ()=>{}); return; } arm(); }, IDLE_MS); };
        left("t").forEach(e => e.classList.add("gm-off"));
        [...left("t"), ...left("o")].forEach(e =>{ e.onclick = ()=>{
          if(!C.alive() || fin || e._moved || e._kind !== kind) return;
          stopNudge(); PVSFX.block(); arm(); setTimeout(handOn, 400);   // (Ananya's block sound - 2026-12-03)
          e._moved = true; e.classList.remove("gm-tap", "pulse");
          const gh = put(K.block(sc, e._kind, e._x, e._y, e._kind === "t" ? e._h : e._w)); gh.classList.add("gm-ghost");   // its grey copy stays
          e._from = cols[0][e._kind].list.includes(e) ? 0 : 1;               // (its row: the completion line lights a's / b's blocks in the sum)
          const Q = cols[2][e._kind], p = Q.at(Q.list.length, S[e._kind]); Q.list.push(e);
          glide(e, p, 560, true).then(()=>{ if(Q.list.length === S[e._kind] && step){ const f = step; step = null; f(); } }); }; });
        const column = k => new Promise(r =>{ kind = k; step = ()=>{ hop(k === "o" ? ka : kb); r(); }; left(k).forEach(e => e.classList.remove("gm-off")); mark(); left(k).forEach(e => e.classList.add("pulse")); arm(); setTimeout(handOn, 350); });
        B.oh.classList.add("on"); K.beat([...cols[0].o.list, ...cols[1].o.list], 50);
        await column("o"); C.guard(); stopNudge();
        B.oh.classList.remove("on"); shine(cols[2].o.list); if(!typeIt) fillD("o", S.o); await C.wait(500);
        B.th.classList.add("on"); K.beat([...cols[0].t.list, ...cols[1].t.list], 80);
        await column("t"); C.guard();
        fin = true; clearTimeout(idleT); stopNudge(); mark();
        B.th.classList.remove("on"); shine([...cols[2].t.list, ...cols[2].o.list]);
        const done = ()=>{ try{ confettiCannon(); }catch(e){} hop(ka); hop(kb); };
        /* "शाबाश! 25 और 12 जोड़ने पर 37 मिले।" (user 2026-11-02): on "25" its number and its blocks in the sum row light, on
           "12" the same for 12, on "37" the sum's digits and all its blocks */
        const say = (el, list)=>{ glit(el); shine(list); };                  // (P2/P3's yellow - SME 2026-12-01; it was a light bounce)
        const inSum = r => [...cols[2].t.list, ...cols[2].o.list].filter(e => r == null || e._from === r);
        const doneLine = ()=>{ const c = CU["done" + i] || { a: .25, b: .45, n: .8 };
          return C.cue("done" + i, [[c.a, ()=> say(la.querySelector(".gm-nums"), inSum(0))], [c.b, ()=> say(lb.querySelector(".gm-nums"), inSum(1))],
                                    [c.n, ()=> say(ls.querySelector(".gm-sum"), inSum())]]); };
        if(!typeIt){ fillD("t", S.t); done(); await doneLine(); return; }
        /* the child types the sum into the two boxes: the keypad stands where the kids were (they step aside meanwhile) */
        const T = ls.querySelector(".gm-sum"); T._boxes = ()=> [...T.querySelectorAll(".gm-d")];
        T.dataset.want = s;                                                   // (for the automated play-through)
        [ka, kb].forEach(e => e.classList.add("pv-hide"));
        await C.wait(300);
        wrongs += await K.numpad(C, { answer: s, x: 175, y: 600, reask: "-", target: T, padAt: { x: 24, y: 236 }, keep: true,
          onReady: P =>{ P.open(); P.ready(); },
          onRight: ()=>{ T._boxes().forEach((e, j)=>{ e.textContent = String(j ? S.o : S.t); e.classList.add("on"); });
            [ka, kb].forEach(e =>{ e.classList.remove("pv-hide"); K.pop(e); }); done(); },
          sayCorrect: doneLine,
          ladder: async (k, P)=>{ if(k >= 3){ P.guideKeys(); return; }
            if(k === 2) K.beat([...cols[2].t.list, ...cols[2].o.list], 60);   // the sum row's blocks, counted again
            await C.say("rewrite"); } }) || 0;
        sc.querySelectorAll(".pv-pad").forEach(e => put(e));                  // (the keypad goes with the screen)
      }
      /* activities 3-4 (deck: "Add Vertically" - no blocks): the sum one under the other, two empty boxes under its line;
         a tap on them opens the keypad (the ones box first). Wrong: 1 the boxes wiggle, "फिर से लिखिए।"; 2 the boxes wiggle
         and the two numbers are added with blocks beside the sum - the total's blocks stay; 3 only the right key works.
         Right: "शाबाश! 41 और 30 का जोड़ 71 होता है।" - after a wrong answer the same without "शाबाश!" */
      async function keypad(i, a, b){
        view(false);
        const s = a + b;                                                      // (no heading in the game - user 2026-11-02)
        const YS = [214, 330, 466], CX = 529, W = K.vcards(sc, a, b, CX, YS, 100); W.all().forEach(e =>{ put(e); K.pop(e); }); sfxPop();
        /* their faces (user + SME 2026-11-05: "show the characters' faces in the last two levels - it feels empty"): Rumi's
           left of her number, Rohan's left of his "+", one column; they move with the sum */
        const faces = [KA, KB].map(k =>{ const e = put(add(sc, "img", "gm-kidface")); e.src = pvChar(k.who); e.alt = k.name; K.pop(e); return e; });
        const placeFaces = (cx, ys, h, ms)=>{ const fs = Math.round(h * .8), x = cx - h * 1.55 / 2 - h * .62 - fs - 12;
          return Promise.all(faces.map((e, r)=>{ e.style.width = e.style.height = px(fs); const p = { x, y: ys[r] - fs / 2 };
            return ms ? glide(e, p, ms, false) : (setXY(e, p.x, p.y), Promise.resolve()); })); };
        placeFaces(CX, YS, 100);
        W.q.dataset.want = s;                                                 // (for the automated play-through)
        let shown = false;
        /* the 2nd help (user 2026-10-30: "show it in the table"): the three-row दहाई | इकाई board comes in at the left and
           the written sum glides beside its rows; a's blocks fill the first row, b's the second, then they all go down
           into the sum's row (the ones, then the tens), leaving grey copies - the total's blocks stay */
        /* kinds (SME 2026-11-05 "display only the hint relevant to the student's current progress"): only the column(s)
           typed wrong get their blocks and are added - the other column stays empty */
        const blocks = async kinds =>{ if(shown) return; shown = true; kinds = kinds && kinds.length ? kinds : ["o", "t"];
          const B = board(76, 112, 520, 545), rowH = (B.ih - 8) / 3, G = 20, S = pvSplit(s);   // (rods 134 tall - were 107 - user 2026-12-03)
          const ys = [0, 1, 2].map(r => B.y0 + r * rowH + rowH / 2);
          const line = put(add(sc, "i", "gm-line")); setXY(line, 76 + 22, B.y0 + 2 * rowH - 2); line.style.width = px(520 - 44); K.pop(line);
          await Promise.all([W.place(831, ys, 92, 520), placeFaces(831, ys, 92, 520)]); C.guard();   // (805: the faces clear of the board's edge)
          const cols = [0, 1, 2].map(r => ({ t: col("t", B.x0, B.y0 + r * rowH, B.cw, rowH, G), o: col("o", B.x0 + B.cw, B.y0 + r * rowH, B.cw, rowH, G) }));
          const A = pvSplit(a), Bn = pvSplit(b);
          const has = k => kinds.includes(k);
          await Promise.all([has("t") && cols[0].t.fill(A.t), has("o") && cols[0].o.fill(A.o)]); await C.wait(250);
          await Promise.all([has("t") && cols[1].t.fill(Bn.t), has("o") && cols[1].o.fill(Bn.o)]); await C.wait(500);
          for(const k of ["o", "t"].filter(has)){ B[k === "o" ? "oh" : "th"].classList.add("on");
            for(const e of [...cols[0][k].list, ...cols[1][k].list]){ const Q = cols[2][k], p = Q.at(Q.list.length, S[k]); Q.list.push(e);
              const gh = put(K.block(sc, k, e._x, e._y, k === "t" ? e._h : e._w)); gh.classList.add("gm-ghost");
              glide(e, p, 520, true).then(()=> K.knock()); await C.wait(150); }
            await C.wait(550); B[k === "o" ? "oh" : "th"].classList.remove("on"); }
          shine([...cols[2].t.list, ...cols[2].o.list]); C.guard(); };
        await C.wait(300);
        const sayType = ()=> CU["type" + i] ? C.cue("type" + i, [[CU["type" + i].a, ()=> K.sayEl(W.a)], [CU["type" + i].b, ()=> K.sayEl(W.b)]]) : C.say("type" + i);
        await sayType();                                                      // (41, 30 lit - SME 2026-12-01)
        /* the keypad's top row (1 2 3) level with the answer's boxes (SME 2026-11-05 "move the keypad slightly lower and align
           it"; user 2026-11-06 "its top row level with the sum box (or slightly upwards)"; kept on the screen) */
        const padTo = (P, ms, x)=> P.place(x || 719, W.ys[2] - P.rowY("2"), ms);   // (P.place: kept on the screen)
        const wrongKinds = v =>{ const w = String(s); v = v || ""; return ["o", "t"].filter(k => (k === "o" ? v.slice(-1) : (v.length > 1 ? v.slice(-2, -1) : "")) !== (k === "o" ? w[1] : w[0])); };
        const missed = new Set();                                             // (every column typed wrong so far - SME 2026-12-01)
        wrongs += await K.numpad(C, { answer: s, x: CX, y: 600, reask: sayType, target: W.q, padAt: { x: 719, y: 168 }, keep: true, split: true,
          onReady: P => P.ready(),
          onOpen: P => padTo(P),
          onRight: ()=>{ W.fill(s); faces.forEach(hop); PVSFX.magic(); },
          sayCorrect: ()=>{ const r = (C.late ? "late" : "done") + i, c = CU[r] || { a: .2, b: .4, n: .75 };   // (the numbers light as said - user 2026-11-02)
            return C.cue(r, [[c.a, ()=> K.sayEl(W.a)], [c.b, ()=> K.sayEl(W.b)], [c.n, ()=> K.sayEl(W.q)]]); },
          ladder: async (k, P)=>{ wrongKinds(P.last).forEach(x => missed.add(x));
            if(k === 1){ await C.say("rewrite"); P.reask = "rewrite"; } else if(k === 2){ await blocks([...missed]); await padTo(P, 520, 941); }
            else {
              /* (user 2026-12-01: "third wrong attempt … VO does not says «kul X ikai hai to sahi sankhya ye hai» … feels silent") as
                 P2/P3: only the right keys work, the ones first - "कुल 1 इकाई है, तो सही संख्या यह है।"; once the ones digit is in,
                 "कुल 7 दहाई हैं, …" (lessons.py: «सही संख्या यह है।» for the ones until the new clips are recorded) */
              P.guideKeys();
              if(C.has("is_t" + i)) P.onGuide = g =>{ if(g === 1){ P.reask = "is_t" + i; C.say("is_t" + i).catch(()=>{}); } };
              if(C.has("is_o" + i)){ P.reask = "is_o" + i; await C.say("is_o" + i); }
            } } }) || 0;
        sc.querySelectorAll(".pv-pad").forEach(e => put(e));
      }
      async function reward(i){
        await clear(); C.guard();
        view(false);
        progress(i - 1);
        /* (user 2026-11-30: no heading - "we don't need heading …"; the panel hugs the model, no empty space round it) */
        const panel = put(add(sc, "section", "gm-reward")); panel.setAttribute("aria-label", projects[i - 1] + " पूरा हुआ");
        /* the bricks counted as they land: the model is as many bricks as the sum made (lead review 2026-11-27) */
        const count = add(panel, "div", "gm-count"); count.textContent = "0";   // (inside the panel, at its top - user 2026-11-30)
        const room = add(panel, "div", "gm-creation gm-reward-room"), built = model(room, i - 1, 380, 340, true, q =>{ count.textContent = String(q); });
        const ka = kid(KA, 230, 650, 330, "cheer"), kb = kid(KB, 1100, 650, 330, "cheer");
        [ka,kb].forEach(e=>e.classList.add("gm-cheering"));sfxCorrect();
        await built.built;C.guard(); count.textContent = String(built.n); K.pop(count);
        [ka,kb].forEach(e=>e.classList.remove("gm-cheering"));
        hop(ka);hop(kb);
        PVSFX.buildFinish();
        try{confettiCannon();}catch(e){}
        await C.wait(K.reduce()?150:650);C.guard();
        await continueFrom(sc, i < d.acts.length ? "अगला बनाएँ" : "सब देखें");   // (under the panel, outside it - user 2026-11-30)
        await flyHome(built, i - 1);
        await clear();
      }
      /* (lead review 2026-11-27: "jab complete hota jaye each object toh it can come at the centre") the finished model, at the
         centre, goes up into its circle in the strip, which takes its colours */
      async function flyHome(el, j){
        const m = markers[j], from = K.centre(el, sc), to = K.centre(m, sc);
        const w = el.offsetWidth, h = el.offsetHeight, s = Math.min(46 / w, 46 / h);
        sc.appendChild(el); el.classList.add("gm-model-fly"); setXY(el, from.x - w / 2, from.y - h / 2);
        [...sc.querySelectorAll(".gm-reward, .gm-reward-next")].forEach(e => e.classList.add("pv-gone"));
        if(!K.reduce()){ PVSFX.move();
          await el.animate([{ transform: "none" }, { transform: "translate(" + (to.x - from.x) + "px," + (to.y - from.y) + "px) scale(" + s + ")" }],
                           { duration: 800, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" }).finished.catch(()=>{}); }
        el.remove(); completed.add(j); progress(j + 1); K.pop(m); sfxPop(); C.guard();
        await C.wait(K.reduce() ? 100 : 450);
      }
      K.run(C, async ()=>{
        await C.wait(300);
        const n = d.acts.length, PARTS = ["meet", "make", "make_b", "total"], J = pvGameJump();
        const mode = i => (d.modes || [])[i - 1] || "blocks";
        let i0 = 1, p0 = 0;
        if(J){ if(J.part === "final") i0 = n + 1; else { i0 = Math.max(1, Math.min(n, J.i)); p0 = Math.max(0, PARTS.indexOf(J.part)); } }
        // Direct QA jumps represent earlier stops as complete, just like normal play.
        for(let j = 0; j < i0 - 1; j++) completed.add(j);
        for(let i = i0; i <= n; i++){
          progress(i - 1);
          const [a, b] = d.acts[i - 1], from = i === i0 ? p0 : 0;
          if(mode(i) === "keypad") await keypad(i, a, b);
          else {
            const table = from === 0 ? await meet(i, a, b) : null;
            if(from <= 2) await make(i, a, b, table, from === 2);
            await total(i, a, b, mode(i) === "blocks_type");
          }
          await reward(i);
        }
        /* Keep the complete collection visible until the child chooses to leave. */
        await clear();
        view(false);
        progress(n); journey.classList.add("gm-journey-finished");
        const gallery = put(add(sc, "section", "gm-gallery"));
        const heading = add(gallery, "h2", "gm-gallery-title"); heading.textContent = "मिलकर सब बना लिया!";
        const collection = add(gallery, "div", "gm-collection");
        d.acts.forEach((_, j)=>{ const card = add(collection, "div", "gm-project-card");
          model(add(card, "div", "gm-creation"), j, 300, 170, false); const name = add(card, "h3"); name.textContent = projects[j];
        });
        const fa = kid(KA, 118, 670, 350, "cheer"), fb = kid(KB, 1215, 670, 350, "cheer");
        try{ confettiCannon(); }catch(e){} hop(fa); hop(fb);
        await Promise.all([C.say("final"), C.wait(5000)]); C.guard();   // (user 2026-11-30: no "आगे" - on to the celebration 5s after the collection)
        recordResult(slide, wrongs === 0);
        completeSlide(wrongs === 0);
      });
    }
  },
  CELEBRATION: {
    /* the end screen of File4 (MTG2A04_L01_S01, user 2026-11-02 "use the same end screen swifty animation, buttons"):
       no text, the sunburst and the star burst, the celebration sound, the arrow there from the start (one hintPop);
       Swiftee is the celebration kit's (below - the stock gif/sw_lg_celebrating_anim.webp it replaces, as there): she
       jumps and cheers first, then says the line, lip-synced, then idles. Our line and the arrow's hand-off stay. */
    mount(host, slide){
      playSfx(slide.audio && slide.audio.sfx ? slide.audio.sfx : "sfx_celebrate");
      const et = $("endTitle"); if(et) et.textContent = "";
      const st = $("endSubtitle"); if(st) st.textContent = "";
      const es = $("endScreen"); es.classList.add("show", "hint-glow");
      document.body.classList.add("is-end");
      const c = $("confetti"); c.innerHTML = "";
      starBurst();
      const masteryScore = state.masteryAttempts ? (state.masteryHits / state.masteryAttempts) : 0;
      GameBus.emit("mastery_score", { value: masteryScore, hits: state.masteryHits, attempts: state.masteryAttempts });
      GameBus.emit("lesson_completed", { skill_code: CARD.skill_code, total_signals: GameBus.signals.length });
      runValidator();
      setNavActive(false);
      /* (user 2026-12-09: "next button of endscreen should not be grayed out, it should be normal state … enabled all the time")
         the arrow is in its normal look from the start and stays so (it hands off once); pvEndReady() adds its glow as the line ends */
      const eb = $("endBtn"); eb.classList.add("show"); eb.disabled = false;
      const endMountToken = _mountTok;
      setTimeout(()=>{ if(endMountToken === _mountTok && document.body.classList.contains("is-end") && CARD.slides[state.idx] === slide) pvEndReady(); }, 15000);
      state.endBtnPending = false;
      if(new URLSearchParams(location.search).has("dev") && !$("dlResults")){
        const dl = document.createElement("button"); dl.id = "dlResults"; dl.textContent = "⬇ results JSON";
        dl.style.cssText = "position:absolute;bottom:20px;left:20px;z-index:5;font-family:var(--font-hi);font-weight:700;font-size:16px;padding:8px 16px;border-radius:12px;border:2px solid #B7DCFB;background:#fff;color:var(--navy);cursor:pointer;";
        dl.onclick = ()=> GameBus.downloadResults();
        es.appendChild(dl);
      }
      eb.onclick = ()=>{
        if(eb.dataset.done === "1") return;
        eb.dataset.done = "1";   // (once - the button itself stays in its normal look, user 2026-12-09)
        const firstTryScore = state.masteryAttempts ? (state.masteryHits / state.masteryAttempts) : 0;
        XAPI.once("activity_completed",
          { skill_code: CARD.skill_code, part: CARD.part_label },
          { completed: true, completion: true, progress: 100, score: firstTryScore,
            first_try_correct: state.masteryHits, questions: state.masteryAttempts,
            duration_ms: Date.now() - GameBus.startedAt });
        GameBus.emit("proceed_next", { skill_code: CARD.skill_code, part: CARD.part_label });
        try{ window.parent?.postMessage({type:"swiftpal:proceed", skill_code:CARD.skill_code, part:CARD.part_label}, "*"); }catch(e){}
      };
    }
  }
};
const SlideModules = PVModules;


/* ---------- [landing pv] the first screen's picture (both decks, page 1: "Visual: <the two children> playing with
   blocks"): the two children finish a build together. No equation (user, 2026-10-13).
   User, 2026-10-14 ("like Chhota Bheem's title"): in the middle stands a half-built castle (S01) / house (S02), its
   missing blocks shown as pale outlines; the children zip in from both sides with a swoosh, a block in each hand
   (motion blur, speed lines, a skid and a puff of dust as they stop), put their blocks into the gaps in turns - each
   leans, each block hops from the hand into its place - the flag goes up (castle) / the roof lands and the chimney smokes (house), a
   burst of sparkles, and they cheer (their cheering pose, a jump). Then the play button arrives ("sg-intro-done").
   While the screen waits they keep playing: they breathe, one at a time leans in to admire the build, a sparkle
   twinkles on it; the flag waves, the chimney smokes.
   Poses (make_characters.py, one scale - shown height = 224px x file height / 640): carry (char_<who>_carry, else the
   cheering pose) -> idle (char_<who>_full) -> cheer (char_<who>_cheer, else idle) -> idle. HANDS: where the carry
   pose's two hands are (fractions of its picture), each holding one block.
   card: landing_hero { kind:"pv_story", people:[left, right], build:"castle"|"house" }. */
const PVLanding = {
  /* the stage: .sgp's own px (772 x 96; the children's soles on FEET, the build stands on BASE, further back) */
  FEET: 202, BASE: 130, MID: 386, KID_X: [208, 564], FIG_H: 224, FILE_H: 640,
  HANDS: { kabir: [[.099, .19], [.896, .185]], tara: [[.118, .18], [.905, .13]], aman: [[.099, .19], [.896, .185]], meera: [[.118, .18], [.905, .13]], aaru: [[.125, .127], [.917, .49]], pari: [[.07, .40], [.84, .54]],
           madhav: [[.153, .091], [.846, .085]], aanya: [[.205, .065], [.805, .087]], akash: [[.153, .091], [.846, .085]], moni: [[.205, .065], [.805, .087]] },   // (S02's cover, user 2026-10-27: the raised palms in char_<who>_cheer - tools/make_poses.py)
  /* where the blocks rest when carried (user 2026-11-02 "feel like the blocks are on the kids hand"): front - the top of the
     two palms held together in char_<who>_carry (make_poses.py POSES=carry prints it); side - the top of the hands held
     forward in char_<who>_side (the walk). Shares of the picture's width / height */
  PALMS: { rumi: { front: [.488, .466], side: [.756, .441] }, rohan: { front: [.492, .468], side: [.745, .486] } },
  /* the user's drawings (make_house.py / make_castle.py, 2026-10-15), cut into pieces, each where it is in the drawing:
     boxes in the drawing's px; the build's middle at x WX, its foot at FOOT (on BASE + DY); S stage px per drawing px. order: the
     pieces bottom up, [name, who brings it, the order]. */
  ART: {
    /* a house of cubes only (user 2026-10-15, 18:39 - make_house.py): yellow walls with two blue windows and a doorway
       under a stepped red roof; all of it stands but the roof's two eave cubes - each child brings ONE (Aaru the left,
       Pari the right) and they put them in together */
    house: { S: .125, WX: 628, FOOT: 1145,                                       // (user 2026-10-15 18:39: the house of image 2 - yellow walls, blue windows, a doorway, a stepped red roof; FOOT = its lowest cubes, not the picture's edge - house_blocks.webp has 109px of empty canvas under them, which floated the house over its shadow: user 2026-10-16)
      order: [["block_l", 0, 1], ["block_r", 1, 1], ["blocks"]],   // (each child brings one roof eave cube; they go in BEHIND the rest)
      blocks: [33, 33, 1224, 1254], block_l: [83, 458, 268, 677], block_r: [986, 463, 1170, 677],
      carry: "block_top" },   // (what the children carry: a whole clean cube - house_block_top.webp; it becomes its eave piece as it lands)
    /* a castle of cubes only (user, 2026-10-15): all of it stands but the red cube on top of each tower - each child
       brings ONE (Kabir the left, Tara the right) and they put them on together */
    /* MTG2A01_L04_S01 (subtraction, user 2026-10-22): take - the castle stands WHOLE, its two red tops on; each child
       lifts one off and holds it up (the sibling's addition cover the other way round) */
    castle: { take: true, S: .1106, WX: 768, FOOT: 992, DY: -30,     // (DY -30: a little further back, clear of the play button - user 2026-10-16) (the size of S02's house - user 2026-10-16 "replicate the size of the house exactly": as wide as it (1346 x .1106 = 149 stage px), standing on the same BASE, the children stopping where they stop there)
      KIDY: 168.3,   // where the children's soles are: S01's arched title is 67.4px taller than S02's, so this whole picture sits 33.7px lower - the children stand exactly where S02's do (user 2026-10-19 "the standing position of all four characters should be the same in both games"); the castle stays where it was
      order: [["cubes"], ["cube_l", 0, 1], ["cube_r", 1, 1]],
      cubes: [95, 190, 1441, 992], cube_l: [220, 41, 439, 220], cube_r: [1096, 41, 1315, 220] },
    /* MTG2A01_L04_S02 (subtraction WITH regrouping, user 2026-10-27 "according to this file and some better animation"): the
       lesson's own blocks, told by the greeting word by word (SME review 2026-10-28 "align the visuals with the narration";
       card landing_hero.beats = the words' times in vo_landing): "नमस्ते दोस्त" - the children glide in; "मैं हूँ स्विफ्टी" -
       three green rods and two orange cubes drop in; "आज हम" - Madhav leans in; "दहाई" - the rod beside the cubes rises,
       glows and wobbles; "खोलकर" - it breaks into its ten cubes, eight of which hop off and stack with the two into a
       4-3-2-1 pyramid; "घटाना" - the last two fly into the children's hands, held up; "सीखेंगे" - a burst, the chime, the
       cheer; the play button as the line ends. Built in build() (no drawing to cut): RH the rod's height in stage px. */
    tens: { take: true, drop: true, RH: 150, DY: -30, KIDY: 168.3, PX: 50 },
    /* MTG2A01_L03_S03 (deck page 1: the two children with their blocks, "23 + 14 = ?" written one under the other between
       them): "नमस्ते दोस्त" - Akash and Moni glide in; "मैं हूँ स्विफ्टी" - his 23 (2 rods, 3 cubes) drop in at his left, her 14 at
       her right; "आज हम" - 23, "संख्याओं" - + 14, "जोड़ना" - the line and the "?"; "सीखेंगे" - the cheer. RH: a rod's height. */
    addv: { take: true, drop: true, RH: 118, DY: -30, KIDY: 168.3, GROUPS: [[124, "a"], [646, "b"]] }
  },
  /* the build, bottom up: [type, x of centre, y of bottom, w, h, picture, who brings it (0 left child, 1 right; none:
     already standing; "pop": goes up at the end), the order it is put in] */
  build(kind, M, B){ const A = this.ART[kind]; B += A.DY || 0;
    if(kind === "tens"){       // [type, x, y, w, h, picture, by, order, from the rod, its place in the rod (0 = the bottom cube)]
      const w = A.RH * 147 / 987, c = w, ch = c * 289 / 300, step = c * 93.2 / 147, out = [], RX = M - 100 + 2 * (w + 5);
      for(let j = 0; j < 3; j++) out.push(["img", M - 100 + j * (w + 5), B, w, A.RH, "pv_rod11", undefined, 0, 0]);
      let n = 0;
      [4, 3, 2, 1].forEach((cnt, r)=>{ for(let k = 0; k < cnt; k++){ const own = r === 0 && k < 2;
        out.push(["img", M + A.PX + (k - (cnt - 1) / 2) * (c + 1), B - r * step, c, ch, "pv_cube10", undefined, own ? 0 : ++n, own ? 0 : 1, own ? -1 : 10 - n]); } });
      /* the rod's two bottom cubes go to the children (they stand in the rod till then) */
      out.push(["img", RX, B - step, c, ch, "pv_cube10", 0, 9, 1, 1], ["img", RX, B, c, ch, "pv_cube10", 1, 10, 1, 0]);
      return out; }
    if(kind === "addv"){      // [type, x, y, w, h, picture] - each child's number: the rods side by side, the cubes stacked beside them
      const h = (CARD.landing_hero || {}), w = A.RH * 147 / 987, ch = w * 289 / 300, out = [];
      if(h.construct){
        const cells=[];
        for(let row=0;row<3;row++)for(let col=-4;col<=4;col++){
          if(Math.abs(col)<=1&&row<2)continue;
          cells.push({col,row,color:row===2&&Math.abs(col)===3?"glass":"green"});
        }
        for(const row of [3,4])for(const col of [-4,-3,-2,2,3,4])cells.push({col,row,color:row===4?"gold":"green"});
        for(const col of [-4,-2,2,4])cells.push({col,row:5,color:"gold"});
        return cells.map((cell,i)=>["img",M+cell.col*22,this.FEET-cell.row*22,22,22*30/28,"game-build-unit-"+cell.color+".svg",i<h.a?0:1,i]);
      }
      A.GROUPS.forEach(([gx, k])=>{ const n = +h[k] || 0, t = Math.floor(n / 10), u = n % 10;
        for(let j = 0; j < t; j++) out.push(["img", gx + j * (w + 4), B, w, A.RH, "pv_rod11"]);
        for(let i = 0; i < u; i++) out.push(["img", gx + t * (w + 4) + 6, B - i * (ch + 2), w, ch, "pv_cube10"]); });
      return out; }
    return A.order.map(([k, by, seq])=>{ const [x0, y0, x1, y1] = A[k];
      return ["img", M + ((x0 + x1) / 2 - A.WX) * A.S, B + (y1 - A.FOOT) * A.S, (x1 - x0) * A.S, (y1 - y0) * A.S, kind + "_" + k, by, seq || 0]; }); },
  /* the build's pictures, for the boot loader (the landing waits for them) */
  files(h){ const A = h && this.ART[h.build];
    const files=A&&!A.order?["pv_rod11.webp","pv_cube10.webp"]:A?A.order.map(([k])=>h.build+"_"+k+".webp").concat(A.carry?[h.build+"_"+A.carry+".webp"]:[]):[];
    if(h&&h.construct){
      ["green","gold","glass"].forEach(c=>files.push("game-build-unit-"+c+".svg"));
      (h.people||[]).forEach(w=>["carry","cheer","side"].forEach(p=>{const f=pvChar(w,p);if(f)files.push(f.slice(7));}));}
    return files;
  },
  piece(type, c){ return '<img alt="" src="assets/' + c + (c.endsWith(".svg")?"":".webp") + '" class="sgp-im">'; },
  html(h){
    const L = this, kind = L.ART[h.build] ? h.build : "house";
    L.KID_X = L.ART[kind].KIDX || [208, 564];                                  // where the children stop (by the build's width)
    // Fit the scene above the original centred play button, without moving it.
    L.FEET = (L.ART[kind].KIDY || 202)-(h.construct?54:0);
    L.FIG_H=h.construct?178:224;
    const plan=L.build(kind,L.MID,L.BASE);
    const box = (cls, p, i, extra)=> '<div class="' + cls + '" data-i="' + i + '" style="left:' + (p[1] - p[3] / 2) + 'px;top:' + (p[2] - p[4]) + 'px;width:' +
      p[3] + 'px;height:' + p[4] + 'px;z-index:' + (20 + i) + ';' + (extra || "") + '">';
    const brought = p => p[6] === 0 || p[6] === 1, take = !!L.ART[kind].take;   // (take: the brought pieces stand from the start)
    /* a brought piece's carried look (ART.carry): a whole cube in the hands and in the air (user 2026-10-16) */
    const cy = p => (L.ART[kind].carry && brought(p)) ? '<img alt="" src="assets/' + kind + '_' + L.ART[kind].carry + '.webp" class="sgp-im sgp-cy">' : "";
    const stand = p => (p[6] === undefined || take) && !L.ART[kind].drop;      // (drop: everything comes in - the tens cover)
    const pieces = plan.map((p, i)=> box("sgp-pc sgp-" + p[0] + (stand(p) ? " sgp-stand" : "") + (cy(p) ? " has-cy" : ""), p, i, "--d:" + (i * .03).toFixed(2) + "s") +
      L.piece(p[0], p[5]) + cy(p) + '</div>' + (brought(p) && !take ? box("sgp-ghost", p, i) + L.piece(p[0], p[5]) + '</div>' : "")).join("");
    const kid = (w, s)=>{
      const idle = pvChar(w, true) || pvChar(w), cheer = pvChar(w, "cheer") || idle, carry = pvChar(w, "carry") || cheer;
      const poses = {}; [["idle", idle], ["carry", carry], ["cheer", cheer]].forEach(([n, f])=>{ (poses[f] = poses[f] || []).push(n); });
      const imgs = Object.keys(poses).map(f => '<img class="sgp-pose' + (pvChar(w, true) ? "" : " sgp-round") + '" alt="" data-for="' + poses[f].join(" ") + '" src="' + f + '">').join("");
      const held = plan.map((p, i)=> p[6] === s ? '<div class="sgp-held" data-i="' + i + '" style="width:' + p[3] + 'px;height:' + p[4] + 'px' + (take ? ';visibility:hidden' : '') + '">' + (cy(p) || L.piece(p[0], p[5])) + '</div>' : "").join("");
      return '<div class="sgp-kid sgp-' + (s ? "r" : "l") + '" data-who="' + w + '" style="left:' + L.KID_X[s] + 'px;top:' + L.FEET + 'px"><div class="sgp-move">' +
        '<div class="sgp-cast">' + imgs + '</div><i class="sgp-shd"></i><i class="sgp-lines"><b></b><b></b><b></b></i><div class="sgp-fw"><div class="sgp-tilt">' + imgs + held + '</div></div></div></div>'; };
    /* shadows by the scene's light (user 2026-10-15 "as per physics"): the sun is outside, beyond the veranda at the back and a
       little to the right (the bright patches on the floor run from back right to front left), so every shadow starts dark
       where the thing meets the floor and falls TOWARD the viewer and to the LEFT, long and soft - the thing's own
       silhouette laid flat (.sgp-cast / .sgp-bcast: flipped about the floor line, foreshortened, sheared left) */
    const casts = plan.map((p, i)=> box("sgp-pcs" + (stand(p) ? " sgp-stand" : ""), p, i) + L.piece(p[0], p[5]) + '</div>').join("");
    const xs = plan.map(p => [p[1] - p[3] / 2, p[1] + p[3] / 2]), bx0 = Math.min(...xs.map(x => x[0])), bx1 = Math.max(...xs.map(x => x[1]));
    const foot = L.BASE + (L.ART[kind].DY || 0);                                // (the build's foot line: a castle stands DY lower)
    return '<div class="sgp sgp-' + kind + (h.construct ? ' sgp-build-story' : '') + '" id="sgp">' +
      '<div class="sgp-bcast" style="transform-origin:' + L.MID + 'px ' + foot + 'px">' + casts + '</div>' +
      '<i class="sgp-bshd" style="left:' + (bx0 - 6) + 'px;width:' + (bx1 - bx0 + 12) + 'px;top:' + (foot - 7) + 'px"></i>' +
      pieces + kid(h.people[0], 0) + kid(h.people[1], 1) +
      (kind === "addv" && !h.pile ? '<div class="sgp-vsum"><span class="vs-n">' + [...String(h.a)].map(c => '<b>' + c + '</b>').join("") + '</span><span class="vs-n"><i>+</i>' +
        [...String(h.b)].map(c => '<b>' + c + '</b>').join("") + '</span><i class="vs-line"></i><span class="vs-n vs-q"><b>?</b><b>?</b></span></div>' : "") +   // (each digit its own box; the answer two "?" boxes - user 2026-10-29)
      '</div>';
  },
  intro(){
    const L = this, root = document.getElementById("sgp");
    const done = ()=>{ if(!window.__sgIntroDone){ window.__sgIntroDone = true; document.dispatchEvent(new Event("sg-intro-done")); } };
    if(!root){ done(); return; }
    /* title_look "wall": the title is painted on the courtyard wall behind it (S01; user 2026-10-13) */
    const ttl = document.getElementById("sgTitle");
    if(ttl && CARD.landing_hero && CARD.landing_hero.title_look === "wall"){ ttl.classList.add("sg-wall");
      if(CARD.landing_hero.title_paint) ttl.classList.add("sg-paint-" + CARD.landing_hero.title_paint);   // ("meadow": the game's purple - user 2026-11-02)
      /* user 2026-10-16 "shift the title a little up and make it a little circular with white outline": the words
         ride a gentle arc (an SVG textPath - Devanagari stays shaped, its top bar unbroken), in the brush-streaked
         terracotta paint, edged like S02's title (user 2026-10-16 "just the 2 outline effect"): a white ring and,
         under it, a dark one dropped 4.8px (.sgw-b - S02's text-shadow rings, in deep brown here; pv.css). The arc is sized to the words once the font is in. */
      const txt = ttl.textContent.trim(), NS = "http://www.w3.org/2000/svg";
      ttl.innerHTML = '<svg class="sgw-arc" xmlns="' + NS + '" aria-hidden="true"><defs>' +
        '<pattern id="sgPaint" patternUnits="userSpaceOnUse" width="21" height="80" patternTransform="rotate(7)">' +
        '<rect width="7" height="80" fill="#A93816"/><rect x="7" width="3" height="80" fill="#932C10"/>' +
        '<rect x="10" width="7" height="80" fill="#B4421C"/><rect x="17" width="4" height="80" fill="#9E3214"/></pattern>' +
        '</defs><g class="sgw-words"></g></svg>' +
        '<span class="sr-only"></span>';
      ttl.lastChild.textContent = txt;
      /* (user 2026-12-03: "no gap between any text … all the text should be under the shiro rekha") each WORD is one straight run of
         text - shaped whole, its top line unbroken - set on the arc at its own point and turned to its slope; only the words have gaps
         between them (a textPath placed each letter on the curve by itself, and the top line broke between them) */
      const words = txt.split(/\s+/).filter(Boolean);
      const fit = ()=>{ const svg = ttl.firstChild, G = svg.querySelector(".sgw-words"), fs = parseFloat(getComputedStyle(ttl).fontSize) || 60;
        G.innerHTML = words.map(w => '<g><text class="sgw-b" text-anchor="middle">' + w + '</text><text class="sgw-t" text-anchor="middle">' + w + '</text></g>').join("");
        const ws = [...G.querySelectorAll(".sgw-t")].map((t, i)=> t.getComputedTextLength() || words[i].length * fs * .45);
        const sp = fs * .38, len = ws.reduce((x, y)=> x + y, 0) + sp * (words.length - 1), pad = 14, W = len + 2 * pad + 8, sag = Math.round(W * .045);
        const base = fs * 1.05 + sag + pad;                                     // the ends' baseline; the middle rises by sag
        svg.setAttribute("width", W.toFixed(0)); svg.setAttribute("height", (base + fs * .38 + pad).toFixed(0));
        let x = W / 2 - len / 2;
        [...G.children].forEach((g, i)=>{ const cx = x + ws[i] / 2; x += ws[i] + sp;
          const u = (cx - pad) / (W - 2 * pad), y = base - 4 * sag * u * (1 - u), ang = Math.atan2(-4 * sag * (1 - 2 * u), W - 2 * pad) * 180 / Math.PI;
          g.children[0].setAttribute("transform", "translate(" + cx.toFixed(1) + " " + (y + 4.8).toFixed(1) + ") rotate(" + ang.toFixed(2) + ")");
          g.children[1].setAttribute("transform", "translate(" + cx.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + ang.toFixed(2) + ")"); }); };
      fit(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit); }
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const kids = [...root.querySelectorAll(".sgp-kid")], pcs = [...root.querySelectorAll(".sgp-pc")];
    const KIND = ["castle", "tens", "addv"].find(c => root.classList.contains("sgp-" + c)) || "house", TAKE = !!L.ART[KIND].take;
    const plan = L.build(KIND, L.MID, L.BASE);
    /* TEMPO: every move of the children x this (user 2026-10-15: "the motion of the characters on the first screen is too
       fast") - the swoosh in, the leans, the hops, a block's hop into place and the gaps between them */
    const T = 2.2;   // (1.7 still read as fast - user 2026-10-15 "they are more faster now, reduce their speed")
    const q = (e, s)=> e.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
    const dir = s => s ? -1 : 1;                                                // toward the middle: the left child faces right
    const sound = f =>{ try{ f(); }catch(e){} };
    /* each pose picture at the one scale, standing on the child's foot point; the blocks in the carry pose's hands */
    const layout = k =>{
      const ims = [...k.querySelectorAll(".sgp-pose")];
      ims.forEach(im =>{ const H = im.classList.contains("sgp-round") ? 118 : L.FIG_H * (im.naturalHeight || L.FILE_H) / L.FILE_H;
        im.style.height = H.toFixed(1) + "px"; im.dataset.w = ((im.naturalWidth || 120) * H / (im.naturalHeight || 224)).toFixed(1); im.dataset.h = H.toFixed(1); });
      const carry = ims.find(im => im.dataset.for.split(" ").includes("carry")), idle = ims.find(im => im.dataset.for.split(" ").includes("idle"));
      const W = +carry.dataset.w, H = +carry.dataset.h, s = k.classList.contains("sgp-r") ? 1 : 0;
      const hands = (L.HANDS[k.dataset.who] || [[.2, .55], [.8, .55]]).slice();
      if(!s) hands.reverse();                                                   // the hand nearer the build gives first
      [...k.querySelectorAll(".sgp-held")].forEach((b, j)=>{ const [fx, fy] = hands[j % 2], w = parseFloat(b.style.width), h = parseFloat(b.style.height);
        b.style.scale = Math.min(1, 34 / w).toFixed(3);
        b.style.left = ((fx - .5) * W - w / 2).toFixed(1) + "px"; b.style.top = (-H + fy * H - h / 2).toFixed(1) + "px"; });
      const sh = q(k, ".sgp-shd"), iw = +idle.dataset.w * .92;                 // the contact shadow: the feet and a little round them
      sh.style.width = iw.toFixed(0) + "px"; sh.style.left = (-iw / 2).toFixed(0) + "px"; };
    /* a pose change is a cut, not a cross-fade (two half-seen poses read as a double child), hidden by a quick squash */
    const pose = (k, n, pop)=>{ k.querySelectorAll(".sgp-pose").forEach(im => im.classList.toggle("on", im.dataset.for.split(" ").includes(n)));
      if(pop) q(k, ".sgp-fw").animate([{ scale: "1.07 .93" }, { scale: ".98 1.03", offset: .55 }, { scale: "1 1" }], { duration: 220, easing: "ease-out" }); };
    const sides = (CARD.landing_hero || {}).walk ? kids.map(k => pvChar(k.dataset.who, "side")).filter(Boolean).map(f =>{ const im = new Image(); im.src = f; return im; }) : [];
    const ready = Promise.all([...root.querySelectorAll(".sgp-pose"), ...sides].map(im => (im.decode ? im.decode() : Promise.resolve()).catch(()=>{})))
      .then(()=>{ kids.forEach(k =>{ layout(k); pose(k, reduce || TAKE ? "idle" : "carry"); }); });   // (take: they come empty-handed)
    /* the moves */
    const tilt = k => q(k, ".sgp-tilt"), fw = k => q(k, ".sgp-fw"), move = k => q(k, ".sgp-move");
    /* the shadow moves with the child (user 2026-10-15 "when they are dancing their shadow is not changing"): a lean swings
       it the same way (it lies flipped on the floor, so its rotation is the mirror one); in a hop it stays on the floor
       and shrinks and fades while the child is up, darkest again as they land */
    const cast = k => q(k, ".sgp-cast"), contact = k => q(k, ".sgp-shd");
    const lean = (s, deg, ms)=>{ const d = dir(s) * deg, o = { duration: ms * T, easing: "ease-in-out" };
      cast(kids[s]).animate([{ rotate: "0deg" }, { rotate: -d * 1.6 + "deg", offset: .4 }, { rotate: -d * 1.6 + "deg", offset: .6 }, { rotate: "0deg" }], o);
      return tilt(kids[s]).animate([{ rotate: "0deg" }, { rotate: d + "deg", offset: .4 }, { rotate: d + "deg", offset: .6 }, { rotate: "0deg" }], o); };
    const hop = (s, n, hgt)=>{ const k = kids[s], h = hgt || 18, o = { duration: 560 * T, iterations: n, easing: "ease-out" };
      const up = (el, sc, f)=>{ const b = parseFloat(getComputedStyle(el).opacity) || 1;   // from its own resting darkness
        el.animate([{ scale: "1", opacity: b }, { scale: sc, opacity: b * f, offset: .4, easing: "ease-in" }, { scale: "1", opacity: b, offset: .62 }, { scale: "1", opacity: b }], o); };
      up(cast(k), (1 - h / 90).toFixed(2), .55); up(contact(k), (1 - h / 45).toFixed(2), .35);
      return fw(k).animate([{ translate: "0 0" }, { translate: "0 " + -h + "px", offset: .4, easing: "ease-in" }, { translate: "0 0", offset: .62 },
        { translate: "0 2px", offset: .74 }, { translate: "0 0" }], o); };
    const fx = (cls, x, y, frames, ms)=>{ const e = document.createElement("i"); e.className = cls; e.style.left = x + "px"; e.style.top = y + "px"; root.appendChild(e);
      e.animate(frames, { duration: ms, easing: "cubic-bezier(.2,.8,.4,1)" }).onfinish = ()=> e.remove(); };
    const sparkle = (x, y, big)=> fx("sgp-spk" + (big ? " big" : ""), x, y,
      [{ scale: "0", rotate: "0deg", opacity: 1 }, { scale: "1", rotate: "45deg", opacity: 1, offset: .45 }, { scale: "0", rotate: "90deg", opacity: 0 }], big ? 900 : 760);
    const burst = (x, y)=>{ for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2 + Math.random() * .3, r = 70 + Math.random() * 50;
      fx("sgp-spk conf c" + (i % 4), x, y, [{ translate: "0 0", scale: ".3", opacity: 1 }, { translate: Math.cos(a) * r + "px " + (Math.sin(a) * r * .7 - 20) + "px", scale: "1", opacity: 1, offset: .55 },
        { translate: Math.cos(a) * r * 1.15 + "px " + (Math.sin(a) * r * .7 + 14) + "px", scale: ".6", opacity: 0 }], 1100); } };
    /* the dust a skidding child kicks up behind their feet */
    const dust = s =>{ const x0 = L.KID_X[s] - dir(s) * 26;
      for(let i = 0; i < 7; i++){ const dx = -dir(s) * (14 + Math.random() * 44), dy = -(6 + Math.random() * 22);
        fx("sgp-dust", x0 + (Math.random() - .5) * 24, L.FEET - 6, [{ translate: "0 0", scale: ".4", opacity: .85 }, { translate: dx + "px " + dy + "px", scale: (1.2 + Math.random() * .8).toFixed(2), opacity: 0 }],
           520 + Math.random() * 260); } };
    /* the entrance: a calm glide in (user 2026-10-15: the dash in from beyond the card's edge read as too fast) - each child
       fades in ~200px out from their spot, glides over leaning a little into it, a small settle, still */
    const zoom = s =>{ const k = kids[s], d = dir(s), far = 200;
      sound(()=> playSfxFile("sfx_whoosh", .75));
      move(k).animate([{ translate: -d * far + "px 0", opacity: 0 }, { translate: -d * far * .8 + "px 0", opacity: 1, offset: .15 },
        { translate: d * 6 + "px 0", opacity: 1, offset: .75, easing: "ease-in-out" }, { translate: "0 0", opacity: 1 }],
        { duration: 680 * T, easing: "cubic-bezier(.12,.62,.3,1)", fill: "both" });
      tilt(k).animate([{ rotate: d * 5 + "deg", filter: "blur(2px)" }, { rotate: d * 4 + "deg", filter: "blur(1px)", offset: .45 },
        { rotate: -d * 3 + "deg", filter: "blur(0px)", offset: .7 }, { rotate: "0deg", filter: "blur(0px)" }],
        { duration: 680 * T, easing: "ease-out" });
      q(k, ".sgp-lines").animate([{ opacity: 0, scale: ".3 1" }, { opacity: .5, scale: "1 1", offset: .3 }, { opacity: 0, scale: "1.2 1", offset: .65 }, { opacity: 0 }],
        { duration: 680 * T, easing: "ease-out" });
      setTimeout(()=> dust(s), 400 * T); };
    const k_ = ()=> root.getBoundingClientRect().width / 772 || 1;
    const ctr = (e, o)=>{ const r = e.getBoundingClientRect(), z = k_(); return { x: (r.left + r.width / 2 - o.left) / z, y: (r.bottom - o.top) / z }; };
    /* a block from the hand into its place: the child leans in, the block hops across in a small arc, lands, settles */
    const put = async i =>{
      const p = plan[i], s = p[6], kd = kids[s], held = q(kd, '.sgp-held[data-i="' + i + '"]'), pc = pcs[i], gh = q(root, '.sgp-ghost[data-i="' + i + '"]');
      lean(s, 7, 620); await wait(150 * T);
      const o = root.getBoundingClientRect(), a = ctr(held, o), sc = parseFloat(held.style.scale) || 1;
      const dx = a.x - p[1], dy = a.y - p[2], apex = Math.min(a.y, p[2] - p[4]) - 34 - p[2], F = [];
      held.style.visibility = "hidden"; pc.classList.add("on");
      const pcs_ = q(root, '.sgp-pcs[data-i="' + i + '"]'); if(pcs_) setTimeout(()=> pcs_.classList.add("on"), 470 * T);   // its shadow, as it lands
      for(let j = 0; j <= 10; j++){ const t = j / 10, y = (1 - t) * (1 - t) * dy + 2 * (1 - t) * t * (2 * apex - dy / 2);
        F.push({ translate: (dx * (1 - t)).toFixed(1) + "px " + y.toFixed(1) + "px", rotate: (dir(s) * -24 * (1 - t)).toFixed(1) + "deg",
                 scale: (sc + (1 - sc) * t).toFixed(3), offset: t * .76 }); }
      F.push({ translate: "0 0", rotate: "0deg", scale: "1.14 .84", offset: .87 }, { translate: "0 0", rotate: "0deg", scale: "1 1" });
      pc.animate(F, { duration: 640 * T, easing: "linear" });
      setTimeout(()=> pc.classList.add("landed"), 640 * T * .76);   // (in its gap: the carried cube becomes the drawing's own piece)
      setTimeout(()=>{ if(gh) gh.classList.add("gone"); sparkle(p[1] + (Math.random() - .5) * 10, p[2] - p[4] * .7);
        sound(()=> _tone([700, 470], "triangle", .1, .07)); }, 500 * T);
      if(![...kd.querySelectorAll(".sgp-held")].some(e => e.style.visibility !== "hidden")) setTimeout(()=> pose(kd, "idle", true), 420 * T); };
    /* take (subtraction): the child leans in, the red top hops off the tower in a small arc into their hands */
    const take = async i =>{
      const p = plan[i], s = p[6], kd = kids[s], held = q(kd, '.sgp-held[data-i="' + i + '"]'), pc = pcs[i];
      lean(s, 7, 620); await wait(150 * T);
      const o = root.getBoundingClientRect(), a = ctr(held, o), sc = parseFloat(held.style.scale) || 1;
      const dx = a.x - p[1], dy = a.y - p[2], apex = Math.min(a.y, p[2] - p[4]) - 34 - p[2];
      const F = [{ translate: "0 0", rotate: "0deg", scale: "1 1", offset: 0 }, { translate: "0 0", rotate: "0deg", scale: "1.14 .84", offset: .12 }];
      for(let j = 1; j <= 10; j++){ const t = j / 10, y = 2 * (1 - t) * t * (2 * apex - dy / 2) + t * t * dy;
        F.push({ translate: (dx * t).toFixed(1) + "px " + y.toFixed(1) + "px", rotate: (dir(s) * -24 * t).toFixed(1) + "deg",
                 scale: (1 + (sc - 1) * t).toFixed(3), offset: .12 + t * .88 }); }
      sparkle(p[1] + (Math.random() - .5) * 10, p[2] - p[4] * .7); sound(()=> _tone([470, 700], "triangle", .1, .07));
      const sh = q(root, '.sgp-pcs[data-i="' + i + '"]'); if(sh) setTimeout(()=>{ sh.style.transition = "opacity .25s"; sh.style.opacity = "0"; }, 120 * T);   // its shadow, as it lifts
      await pc.animate(F, { duration: 640 * T, easing: "linear" }).finished.catch(()=>{});
      pc.style.visibility = "hidden"; held.style.visibility = "visible"; pose(kd, "carry", true); };
    const twinkle = ()=>{ const p = pcs[Math.floor(Math.random() * pcs.length)], b = plan[+p.dataset.i];
      sparkle(b[1] + (Math.random() - .5) * b[3] * .6, b[2] - b[4] * (.4 + Math.random() * .5)); };
    /* while the screen waits: one child at a time leans in to admire it, now and then a hop; a twinkle on the build */
    const play = ()=>{ let n = 0;
      const iv = setInterval(()=>{
        if(!root.isConnected){ clearInterval(iv); return; }
        if(!root.getClientRects().length) return;                                 // (the landing is not showing)
        const s = n++ % 2; lean(s, 2, 1100); if(n % 3 === 0) hop(s, 1, 10); twinkle(); }, 2400 * T); };
    const top = Math.min(...plan.map(p => p[2] - p[4]));
    /* the tens cover (ART.tens), in step with the greeting: each beat waits for its word in the clip (landing_hero.beats);
       if the clip is not playing (blocked, or over) the clock from the greeting's start stands in, a second late at most */
    const shadow = (i, on)=>{ const e = q(root, '.sgp-pcs[data-i="' + i + '"]'); if(e) e.classList.toggle("on", on); };
    const BT = (CARD.landing_hero || {}).beats || { glide: .3, drop: 1.3, lean: 2.6, rise: 2.9, open: 3.7, take: 4.2, cheer: 4.7, end: 5 };
    const until = t => new Promise(r =>{ const t0 = window.__sgT0 || Date.now(), tick = ()=>{
      const a = typeof currentAudio !== "undefined" ? currentAudio : null;
      if((a && !a.paused && a.currentTime >= t) || (Date.now() - t0) / 1000 >= t + 1) return r();
      setTimeout(tick, 25); }; tick(); });
    const tens = async ()=>{
      const idx = plan.map((p, i)=> i), own = idx.filter(i => !plan[i][8]), out = idx.filter(i => plan[i][8]);
      const pile = out.filter(i => plan[i][6] === undefined).sort((a, b)=> plan[a][7] - plan[b][7]), mine = out.filter(i => plan[i][6] !== undefined);
      const rods = own.filter(i => plan[i][5] === "pv_rod11"), ri = rods[rods.length - 1], rp = plan[ri], rod = pcs[ri];
      root.classList.add("go"); window.__sgT0 = window.__sgT0 || Date.now();   // (no greeting: the clock from now)
      /* "नमस्ते दोस्त" - the children glide in */
      await until(BT.glide); zoom(0); setTimeout(()=> zoom(1), 160);
      /* "मैं हूँ स्विफ्टी" - the blocks drop in one by one: a squash as each lands, a knock */
      await until(BT.drop); root.classList.add("dropped");
      own.forEach((i, n)=> setTimeout(()=>{ pcs[i].classList.add("on");
        pcs[i].animate([{ translate: "0 -90px", scale: "1", opacity: 0, easing: "cubic-bezier(.55,0,1,.6)" }, { translate: "0 0", scale: "1", opacity: 1, offset: .55 },
          { translate: "0 0", scale: "1.16 .84", offset: .7 }, { translate: "0 -5px", scale: ".96 1.05", offset: .85 }, { translate: "0 0", scale: "1 1" }], { duration: 520, easing: "ease-out" });
        setTimeout(()=>{ shadow(i, true); sound(()=> PVSFX.land()); }, 290); }, n * 110));
      /* "आज हम" - Madhav leans in toward the rods */
      await until(BT.lean); lean(0, 8, 520);
      /* "दहाई" - the rod beside the cubes rises, glows, sparkles and wobbles, till ... */
      await until(BT.rise);
      const LIFT = 18, cx = rp[1], cy = rp[2] - LIFT - rp[4] / 2, wob = Math.max(400, (BT.open - BT.rise) * 1000);
      sound(()=> PVSFX.move()); rod.classList.add("sgp-glow");
      const spk = setInterval(()=> sparkle(cx + (Math.random() - .5) * 34, cy + (Math.random() - .5) * rp[4] * .9), 130);
      rod.animate([{ translate: "0 0", rotate: "0deg" }, { translate: "0 " + -LIFT + "px", rotate: "0deg", offset: .25 },
        { translate: "0 " + -LIFT + "px", rotate: "-6deg", offset: .42 }, { translate: "0 " + -LIFT + "px", rotate: "6deg", offset: .6 },
        { translate: "0 " + -LIFT + "px", rotate: "-4deg", offset: .78 }, { translate: "0 " + -LIFT + "px", rotate: "0deg", scale: "1.1 1", offset: .92 },
        { translate: "0 " + -LIFT + "px", rotate: "0deg", scale: "1 1" }], { duration: wob, easing: "ease-in-out", fill: "forwards" });
      /* "खोलकर" - it breaks: in its place its ten cubes, stacked as it was (the burst) ... */
      await until(BT.open); clearInterval(spk);
      const c = plan[out[0]][3], step = c * 93.2 / 147, rodBot = rp[2] - LIFT;
      const at = j => ({ x: cx, y: rodBot - j * step });                       // the rod's j-th cube from the bottom (its foot point)
      rod.style.visibility = "hidden"; shadow(ri, false);
      burst(cx, cy); sound(()=> PVSFX.magic()); sparkle(cx, cy, true);
      const hold = {};
      out.forEach(i =>{ const p = plan[i], f = at(p[9]);
        pcs[i].classList.add("on"); pcs[i].style.zIndex = 50 + p[9];
        hold[i] = pcs[i].animate([{ translate: (f.x - p[1]).toFixed(1) + "px " + (f.y - p[2]).toFixed(1) + "px" }], { duration: 1, fill: "forwards" }); });
      /* ... and eight of them hop off, top first, in tumbling arcs, and stack with the two into the pyramid */
      await wait(140);
      pile.forEach((i, n)=> setTimeout(()=>{
        const p = plan[i], f = at(p[9]), dx = f.x - p[1], dy = f.y - p[2], apex = Math.min(dy, 0) - 40 - n * 2, F = [];
        for(let j = 0; j <= 10; j++){ const t = j / 10, y = (1 - t) * (1 - t) * dy + 2 * (1 - t) * t * apex;
          F.push({ translate: (dx * (1 - t)).toFixed(1) + "px " + y.toFixed(1) + "px", rotate: (-200 * (1 - t) * (1 - t)).toFixed(0) + "deg", scale: "1 1", offset: t * .78 }); }
        F.push({ translate: "0 0", rotate: "0deg", scale: "1.18 .8", offset: .88 }, { translate: "0 0", rotate: "0deg", scale: "1 1" });
        hold[i].cancel(); sound(()=> PVSFX.appear());
        pcs[i].animate(F, { duration: 440, easing: "linear" });
        setTimeout(()=>{ pcs[i].style.zIndex = 20 + i; shadow(i, true); sound(()=> PVSFX.land()); if(n % 3 === 2) sparkle(p[1], p[2] - p[4]); }, 440 * .78); }, n * 45));
      setTimeout(()=> rod.classList.remove("sgp-glow"), 300);
      /* "घटाना" - the last two fly out of it into the children's hands, held up */
      await until(BT.take);
      const o = root.getBoundingClientRect();
      const took = Promise.all(mine.map(i =>{ const p = plan[i], s = p[6], kd = kids[s], held = q(kd, '.sgp-held[data-i="' + i + '"]');
        const f = at(p[9]), a = ctr(held, o), sc = parseFloat(held.style.scale) || 1;
        const x0 = f.x - p[1], y0 = f.y - p[2], x1 = a.x - p[1], y1 = a.y - p[2], apex = Math.min(y0, y1) - 34, F = [];
        for(let j = 0; j <= 10; j++){ const t = j / 10, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * apex + t * t * y1;
          F.push({ translate: (x0 + (x1 - x0) * t).toFixed(1) + "px " + y.toFixed(1) + "px", rotate: (dir(s) * -24 * t).toFixed(1) + "deg", scale: (1 + (sc - 1) * t).toFixed(3) }); }
        hold[i].cancel(); lean(s, 5, 300); sound(()=> _tone([470, 700], "triangle", .1, .07));
        return pcs[i].animate(F, { duration: 360, easing: "ease-in-out" }).finished.catch(()=>{}).then(()=>{
          pcs[i].style.visibility = "hidden"; held.style.visibility = "visible"; pose(kd, "carry", true); }); }));
      /* "सीखेंगे" - the cheer (on its word, not on the flight's end) */
      await until(BT.cheer);
      root.classList.add("built");
      const tp = Math.min(...pile.map(i => plan[i][2] - plan[i][4]));
      burst(L.MID + L.ART.tens.PX, tp); sparkle(L.MID - 60, top + 10, true); sparkle(L.MID + 90, tp - 10, true);
      sound(()=> _tone([660, 880, 1180], "sine", .5, .1));
      kids.forEach(kd => pose(kd, "cheer", true)); hop(0, 1, 14); setTimeout(()=> hop(1, 1, 16), 110);
      await took; await until(BT.end); await wait(500); };
    /* landing_hero.walk (user 2026-11-02 - the cover after the game): each child walks in side-on from beyond the card's
       edge, as in the game (pvWalk, its kids[].side), and turns to the front at their spot. The walkers move in a layer
       the size of the card's picture that clips them, so they come out from behind its rounded edge. */
    const SIDE = ((CARD.slides.find(x => x.type === "ADD_GAME") || {}).data || {}).kids || [];
    /* carry (user 2026-11-02 "both will have their blocks in their hands, walk in, stop, then all the blocks get added";
       "feel like the blocks are on the kids hand"): each child's blocks, small (SC), resting on their hands as one would
       carry them - the rods lying across, the cubes in a row on top (bundle: each piece's middle from the hands' point, and
       its turn). In the walker on the side picture's hands (dress: they bob with the steps); standing, the child holds
       them out in the carry pose (char_<who>_carry) on its palms (L.PALMS) - the cover's own pieces there (held[i]) */
    const SC = (CARD.landing_hero||{}).construct ? .26 : .5, held = {};
    const bundle = s =>{ const own = plan.map((p, i)=> i).filter(i => mine(i) === s), rods = own.filter(isRod), cubes = own.filter(i => !isRod(i)), out = {};
      if((CARD.landing_hero||{}).construct){const cols=Math.min(5,own.length),cw=plan[own[0]][3]*SC+.4,ch=plan[own[0]][4]*SC-.4;
        own.forEach((i,j)=>out[i]={x:(j%cols-(cols-1)/2)*cw,y:-(Math.floor(j/cols)+.5)*ch,r:0});return out;}
      const th = plan[rods[0] || own[0]][3] * SC + 1;                           // (a lying rod's thickness)
      rods.forEach((i, j)=>{ out[i] = { x: 0, y: -(j + .5) * th, r: 90 }; });
      cubes.forEach((i, j)=>{ const c = plan[i][3] * SC + 1.5, ch = plan[i][4] * SC;
        out[i] = { x: (j + .5 - cubes.length / 2) * c, y: -rods.length * th - ch / 2, r: 0 }; });
      return out; };
    const palm = (s, side)=> (L.PALMS[kids[s].dataset.who] || {})[side] || (side === "side" ? [.75, .45] : [.5, .47]);
    const dress = s => (bob, W, H)=>{ const b = bundle(s), [fx, fy] = palm(s, "side"), ax = W * fx, ay = H * fy + 2;
      Object.keys(b).forEach(i =>{ const p = plan[i], o = b[i], im = document.createElement("img"); im.src = "assets/" + p[5] + (p[5].endsWith(".svg")?"":".webp"); im.alt = "";
        Object.assign(im.style, { left: (ax + o.x - p[3] * SC / 2) + "px", top: (ay + o.y - p[4] * SC / 2) + "px", width: p[3] * SC + "px", height: p[4] * SC + "px", rotate: o.r + "deg" });
        bob.appendChild(im); }); };
    const hold = s =>{ const b = bundle(s), im = q(kids[s], '.sgp-pose[data-for~="carry"]') || q(kids[s], '.sgp-pose[data-for~="idle"]');
      const Hc = +im.dataset.h || L.FIG_H, Wc = +im.dataset.w || Hc * .35, [fx, fy] = palm(s, "front");
      const ax = L.KID_X[s] + (fx - .5) * Wc, ay = L.FEET - Hc + fy * Hc + 3;
      pose(kids[s], "carry");
      Object.keys(b).forEach(i =>{ const p = plan[i], o = b[i], e = pcs[i];
        const h = held[i] = { x: ax + o.x - p[1], y: ay + o.y - (p[2] - p[4] / 2), s: SC, r: o.r };   // (about the piece's middle)
        // The carried pieces belong to the figure's movement layer, so its
        // hands, leaning body and blocks always move together.
        tilt(kids[s]).appendChild(e);e.dataset.carried="1";
        Object.assign(e.style,{left:(ax-L.KID_X[s]+o.x-p[3]/2)+"px",top:(ay-L.FEET+o.y-p[4]/2)+"px",transformOrigin:"50% 50%",translate:"0 0",scale:String(SC),rotate:o.r+"deg",zIndex:50+ +i});e.classList.add("on"); }); };
    const walkIn = (s, carry)=>{ const k = kids[s], who = k.dataset.who, S = (SIDE.find(x => x.who === who) || {}).side, src = pvChar(who, "side"), card = root.closest(".sg-card");
      if(!S || !src || !card){ zoom(s); return Promise.resolve(); }
      const z = k_(), rr = root.getBoundingClientRect(), cr = card.getBoundingClientRect(), B = 9;   // (9: the picture's inset in the card)
      const cl = { x: (cr.left + B - rr.left) / z, y: (cr.top + B - rr.top) / z, w: (cr.width - 2 * B) / z, h: (cr.height - 2 * B) / z };
      const clip = document.createElement("div"); clip.className = "sgp-clip";
      Object.assign(clip.style, { left: cl.x + "px", top: cl.y + "px", width: cl.w + "px", height: cl.h + "px", borderRadius: (37 / z) + "px" }); root.appendChild(clip);
      const idle = q(k, '.sgp-pose[data-for~="idle"]'), H = (+idle.dataset.h || L.FIG_H) * S.h, W = H * S.ar;
      const x1 = L.KID_X[s], x0 = s ? cl.x + cl.w + W * .6 : cl.x - W * .6, d = x1 - x0;
      return pvWalk(clip, "gm-walk", src, S, H, x0 - cl.x, L.FEET - cl.y, d, Math.abs(d) / .3, carry ? dress(s) : null).then(()=>{ clip.remove();
        move(k).style.opacity = "1"; if(carry) hold(s); fw(k).animate([{ scale: ".5 1" }, { scale: "1 1" }], { duration: 220, easing: "ease-out" });   // (the turn to the front)
        dust(s); }); };
    const enter = (s, carry)=> (CARD.landing_hero || {}).walk ? walkIn(s, carry) : (zoom(s), Promise.resolve());
    /* landing_hero.pile (user 2026-11-02 "simplify - just blocks with animation that summarise this file"): no written sum.
       The two numbers' blocks come together into one pile in the middle - the ones first, then the tens (the lesson's
       rule) - each child leaning in as theirs hop over; the pile glows; the cheer. kind: "o" | "t" */
    const isRod = i => plan[i][5] === "pv_rod11", mine = i => plan[i][6]===0||plan[i][6]===1?plan[i][6]:plan[i][1] < L.MID ? 0 : 1;
    const slots = (()=>{ const h = CARD.landing_hero || {}, n = (+h.a || 0) + (+h.b || 0), t = Math.floor(n / 10), u = n % 10;
      const r = plan.find((p, i)=> isRod(i)) || plan[0], w = r[3], ch = (plan.find((p, i)=> !isRod(i)) || r)[4], B = r[2];
      const W = t * (w + 4) + (u ? 8 + Math.ceil(u / 5) * (w + 2) : 0), x0 = L.MID - W / 2;
      return { t: [...Array(t)].map((_, j)=> ({ x: x0 + j * (w + 4) + w / 2, y: B })),
               o: [...Array(u)].map((_, j)=> ({ x: x0 + t * (w + 4) + 8 + Math.floor(j / 5) * (w + 2) + w / 2, y: B - (j % 5) * (ch + 2) })) }; })();
    const gather = async kind =>{
      const list = plan.map((p, i)=> i).filter(i => isRod(i) === (kind === "t")).sort((a, b)=> mine(a) - mine(b));
      [0, 1].forEach(s => list.some(i => mine(i) === s) && setTimeout(()=> lean(s, 7, 520), s * 300));
      await Promise.all(list.map((i, n)=> wait(n * 90).then(()=>{ const p = plan[i], to = slots[kind][n]; if(!to) return;
        if(pcs[i].dataset.carried){const rr=root.getBoundingClientRect(),r=pcs[i].getBoundingClientRect(),z=k_();
          held[i]={x:(r.left+r.width/2-rr.left)/z-p[1],y:(r.top+r.height/2-rr.top)/z-(p[2]-p[4]/2),s:SC,r:isRod(i)?90:0};
          root.appendChild(pcs[i]);Object.assign(pcs[i].style,{left:(p[1]-p[3]/2)+"px",top:(p[2]-p[4])+"px"});delete pcs[i].dataset.carried;
        }
        const h = held[i] || { x: 0, y: 0, s: 1, r: 0 }, dx = to.x - p[1], dy = to.y - p[2], apex = Math.min(h.y, dy) - 46, F = [];   // (from the hands, when held)
        for(let j = 0; j <= 10; j++){ const t = j / 10, sc = (h.s + (1 - h.s) * t).toFixed(3);
          F.push({ translate: (h.x + (dx - h.x) * t).toFixed(1) + "px " + ((1 - t) * (1 - t) * h.y + 2 * (1 - t) * t * apex + t * t * dy).toFixed(1) + "px",
                   scale: sc + " " + sc, rotate: (h.r * (1 - t)).toFixed(1) + "deg", offset: t * .8 }); }
        F.push({ translate: dx + "px " + dy + "px", scale: "1.16 .84", rotate: "0deg", offset: .9 }, { translate: dx + "px " + dy + "px", scale: "1 1", rotate: "0deg" });
        shadow(i, false); pcs[i].style.zIndex = 60 + n; sound(()=> PVSFX.appear());
        return pcs[i].animate(F, { duration: 480, easing: "linear", fill: "forwards" }).finished.catch(()=>{}).then(()=>{
          sound(()=> PVSFX.land()); if(n % 2 === 0) sparkle(to.x, to.y - p[4] * .6); }); })));
      await wait(250); };
    // The cover uses the game's toy-brick palette and one continuous build.
    // All 25 + 12 carried bricks stay in the scene and form a front-facing castle.
    const assembleCover=async still=>{
      const active=()=>root.isConnected&&document.body.classList.contains("is-start");
      const order=plan.map((p,i)=>i),targets=new Map(plan.map((p,i)=>[i,{x:p[1],y:p[2]-p[4]/2,s:1,r:0}]));
      const delays=order.map((_,i)=>i*3400/Math.max(1,order.length-1));
      const roofTop=Math.min(...plan.map(p=>p[2]-p[4]));
      root.classList.add("sgp-front-build");root.style.setProperty("--sg-feet",L.FEET+"px");
      root.dataset.buildTotal=String(order.length);
      const ground=document.createElement("i");ground.className="sgp-front-ground";
      Object.assign(ground.style,{left:(L.MID-112)+"px",top:(L.FEET-3)+"px"});root.appendChild(ground);
      const doorway=document.createElement("div");doorway.className="sgp-front-door";
      Object.assign(doorway.style,{left:(L.MID-32)+"px",top:(L.FEET-44)+"px"});
      doorway.innerHTML='<svg viewBox="0 0 64 44" aria-hidden="true"><defs><linearGradient id="coverGateDepth" x2="1" y2="1"><stop stop-color="#193F37" stop-opacity=".65"/><stop offset="1" stop-color="#386845" stop-opacity=".32"/></linearGradient></defs><path d="M2 44V26C2 11 15 2 32 2s30 9 30 24v18" fill="url(#coverGateDepth)"/><path d="M8 44V27C8 15 18 8 32 8" fill="none" stroke="#173D33" stroke-opacity=".22" stroke-width="3"/></svg>';
      root.appendChild(doorway);
      root.querySelectorAll(".sgp-pcs").forEach(e=>e.style.opacity="0");
      const place=async(i,n)=>{
        if(!still)await wait(delays[n]);if(!active())return;
        const e=pcs[i],p=plan[i],to=targets.get(i),owner=mine(i);
        let from={x:to.x,y:to.y,s:to.s,r:to.r};
        if(!still){const rr=root.getBoundingClientRect(),r=e.getBoundingClientRect(),z=k_();
          from={x:(r.left+r.width/2-rr.left)/z,y:(r.top+r.height/2-rr.top)/z,s:SC,r:isRod(i)?90:0};}
        e.getAnimations().forEach(a=>a.cancel());root.appendChild(e);delete e.dataset.carried;
        Object.assign(e.style,{left:(to.x-p[3]/2)+"px",top:(to.y-p[4]/2)+"px",translate:"0 0",scale:String(to.s),rotate:to.r+"deg",transformOrigin:"50% 50%",zIndex:50+n});
        e.classList.add("on","sgp-front-piece");e.dataset.buildOrder=String(n);
        if(!still){
          lean(owner,4,260);const apex=Math.min(from.y,to.y)-35,F=[];
          for(let j=0;j<=12;j++){const t=j/12,x=from.x+(to.x-from.x)*t,y=(1-t)*(1-t)*from.y+2*(1-t)*t*apex+t*t*to.y;
            F.push({translate:(x-to.x)+"px "+(y-to.y)+"px",scale:String(from.s+(to.s-from.s)*t),rotate:(from.r+(to.r-from.r)*t)+"deg",offset:t*.86});}
          F.push({translate:"0 0",scale:(to.s*1.06)+" "+(to.s*.95),rotate:to.r+"deg",offset:.94},{translate:"0 0",scale:String(to.s),rotate:to.r+"deg"});
          if(!kids[owner].querySelector(".sgp-pc[data-carried]"))pose(kids[owner],"cheer",true);
          await e.animate(F,{duration:620,easing:"linear",fill:"forwards"}).finished.catch(()=>{});
          if(!active())return;sound(()=>PVSFX.land());sparkle(to.x,to.y, false);
        }
        e.dataset.placed="1";
      };
      const stop=still?()=>{}:PVSFX.assemble(4100,active);
      try{await Promise.all(order.map(place));}finally{stop();}
      if(!active())return;root.classList.add("built");
      doorway.classList.add("on");
      kids.forEach(k=>pose(k,"cheer",!still));
      if(!still){burst(L.MID,roofTop+34);sound(()=>PVSFX.buildFinish());hop(0,2,14);hop(1,2,16);await wait(650);}
    };
    /* the addition cover (ART.addv), in step with the greeting as the tens cover is */
    const addv = async ()=>{
      const idx = plan.map((p, i)=> i), vs = q(root, ".sgp-vsum"), ln = vs ? [...vs.children] : [], PILE = !!(CARD.landing_hero || {}).pile;
      const CARRY = PILE && !!(CARD.landing_hero || {}).walk;                  // (they bring their blocks in their hands)
      root.classList.add("go"); window.__sgT0 = window.__sgT0 || Date.now();
      await until(BT.glide); const came = Promise.all([enter(0, CARRY), wait(160).then(()=> enter(1, CARRY))]);
      await until(BT.drop); await came; root.classList.add("dropped");          // (the blocks once the children are in place - not under their feet)
      if(!CARRY) idx.forEach((i, n)=> setTimeout(()=>{ pcs[i].classList.add("on");
        pcs[i].animate([{ translate: "0 -90px", opacity: 0, easing: "cubic-bezier(.55,0,1,.6)" }, { translate: "0 0", opacity: 1, offset: .55 },
          { translate: "0 0", scale: "1.16 .84", offset: .7 }, { translate: "0 -5px", scale: ".96 1.05", offset: .85 }, { translate: "0 0", scale: "1 1" }], { duration: 520, easing: "ease-out" });
        setTimeout(()=>{ shadow(i, true); sound(()=> PVSFX.land()); }, 290); }, n * 110));
      if(PILE){ await wait(CARRY ? 850 : idx.length * 110 + 600);
        if((CARD.landing_hero||{}).construct){await assembleCover(false);return;}
        await until(BT.a); await gather("o");                                   // "आज हम" - the ones together
        await until(BT.b); await gather("t");                                   // "संख्याओं" - then the tens
        if(CARRY) kids.forEach(kd => pose(kd, "idle", true));                   // (their hands empty now)
        await until(BT.q);                                                      // "जोड़ना" - the pile: one number now
        idx.forEach((i, n)=> setTimeout(()=> pcs[i].classList.add("sgp-glow"), n * 40));
        sparkle(L.MID - 30, slots.t.length ? slots.t[0].y - 90 : 20, true); sparkle(L.MID + 40, slots.t.length ? slots.t[0].y - 60 : 40, true);
        await Promise.all([until(BT.cheer), wait(800)]); idx.forEach(i => pcs[i].classList.remove("sgp-glow"));   // (the glow seen a moment)
        root.classList.add("built"); burst(L.MID, (slots.t[0] || { y: 100 }).y - 70); sound(()=> _tone([660, 880, 1180], "sine", .5, .1));
        kids.forEach(kd => pose(kd, "cheer", true)); hop(0, 1, 14); setTimeout(()=> hop(1, 1, 16), 110);
        await until(BT.end); await wait(500); return; }
      const line = (e, big)=>{ if(!e) return; e.classList.add("on"); sparkle(386 + (Math.random() - .5) * 40, e.offsetTop + 10, big); sound(()=> PVSFX.appear()); };
      await until(BT.a); line(ln[0]);
      await until(BT.b); line(ln[1]);
      await until(BT.q); line(ln[2]); line(ln[3], true);
      await until(BT.cheer);
      root.classList.add("built"); burst(386, 40); sound(()=> _tone([660, 880, 1180], "sine", .5, .1));
      kids.forEach(kd => pose(kd, "cheer", true)); hop(0, 1, 14); setTimeout(()=> hop(1, 1, 16), 110);
      await until(BT.end); await wait(500); };
    let started = false;
    const go = async ()=>{ if(started) return; started = true;
      await ready;
      if(reduce){ root.classList.add("go", "still", "built"); pcs.forEach(p => p.classList.add("on", "landed")); root.querySelectorAll(".sgp-pcs").forEach(p => p.classList.add("on"));
        if((CARD.landing_hero||{}).construct){kids.forEach(k=>move(k).style.opacity="1");await assembleCover(true);}done();return; }
      if(KIND === "addv"){ await addv(); done(); return; }
      if(L.ART[KIND].drop){ await tens(); done(); return; }
      if(TAKE){                                                                  // subtraction: the whole castle; each child takes a top away
        root.classList.add("go");
        await wait(380);
        zoom(0); await wait(240 * T); zoom(1); await wait(860 * T);
        await Promise.all(plan.map((p, i)=> i).filter(i => plan[i][6] === 0 || plan[i][6] === 1).map(i => take(i)));
        await wait(380);
        /* they stay (user 2026-10-22), each with their red top held up - the sibling's cheer: hops, sparkles, the chime */
        root.classList.add("built"); await wait(260);
        sparkle(L.MID - 44, top + 14, true); sparkle(L.MID + 50, top + 40, true);
        sound(()=> _tone([660, 880, 1180], "sine", .5, .1));
        kids.forEach(kd => pose(kd, "cheer", true)); hop(0, 2, 14); setTimeout(()=> hop(1, 2, 16), 110 * T);
        await wait(1300 * T);
        done(); return; }
      root.classList.add("go");                                                   // the half-built castle / house and its gaps
      await wait(380);
      zoom(0); await wait(240 * T); zoom(1); await wait(860 * T);
      const order = plan.map((p, i)=> i).filter(i => plan[i][6] === 0 || plan[i][6] === 1).sort((a, b)=> plan[a][7] - plan[b][7]);
      const steps = [...new Set(order.map(k => plan[k][7]))];                    // (pieces of the same order go in together)
      order.forEach(i => setTimeout(()=> put(i), 560 * T * steps.indexOf(plan[i][7])));
      await wait(560 * T * steps.length);
      await wait(380);
      plan.forEach((p, i)=>{ if(p[6] !== "pop") return; pcs[i].classList.add("on");               // the flag goes up
        const sh = q(root, '.sgp-pcs[data-i="' + i + '"]'); if(sh) setTimeout(()=> sh.classList.add("on"), 300 * T);
        pcs[i].animate([{ translate: "0 -24px", scale: ".4", opacity: 0 }, { translate: "0 2px", scale: "1.1", opacity: 1, offset: .6 }, { translate: "0 0", scale: "1" }],
                       { duration: 480 * T, easing: "cubic-bezier(.3,1.4,.5,1)" });
        sparkle(p[1] + 10, p[2] - 26, true); });
      root.classList.add("built");
      await wait(260);
      burst(L.MID, top + 34); sparkle(L.MID - 44, top + 14, true); sparkle(L.MID + 50, top + 40, true);
      sound(()=> _tone([660, 880, 1180], "sine", .5, .1));
      kids.forEach(kd => pose(kd, "cheer", true)); hop(0, 2, 14); setTimeout(()=> hop(1, 2, 16), 110 * T);
      await wait(1300 * T);
      kids.forEach(kd => pose(kd, "idle", true));
      await wait(250);
      done(); };   // then they stand still (user 2026-10-15: the idle leans / hops / twinkles distracted) - only their blinks
    /* the picture comes in on the greeting's "आज हम ... सीखेंगे" (user 2026-10-15), not on its "नमस्ते": card
       landing_hero.start_at = that word's time in vo_landing (s); it waits for the clip itself to reach it, so a slow
       start never puts it early. Never stranded: 2.5s past that time it comes in anyway. */
    const AT = +((CARD.landing_hero || {}).start_at) || 0;
    let greeted = false;
    /* the tens cover runs WITH the greeting (its beats are the greeting's words): it starts when the clip is really
       playing, its clock set from the clip. Sound refused (the live site, autoplay policy - the boot loader's tap
       normally unlocks it first): nothing moves yet, and the next "sg-greeting-start" (a tap) starts the greeting and the
       picture with it. A clip that cannot play at all (a missing file): the picture on its own clock, 4s on. */
    const withVoice = ()=>{ const t0 = Date.now(); let blocked = false;
      const onB = ()=>{ blocked = true; }; document.addEventListener("vo-blocked", onB, { once: true });
      const tick = ()=>{ if(started) return;
        const a = typeof currentAudio !== "undefined" ? currentAudio : null;
        if(a && !a.paused && a.currentTime > 0){ document.removeEventListener("vo-blocked", onB);
          window.__sgT0 = Date.now() - a.currentTime * 1000; go(); return; }
        if(blocked) return;                                                    // (the next "sg-greeting-start" tries again)
        if(Date.now() - t0 > 4000){ document.removeEventListener("vo-blocked", onB); go(); return; }
        setTimeout(tick, 30); };
      tick(); };
    document.addEventListener("sg-greeting-start", ()=>{ greeted = true; window.__sgT0 = Date.now();
      if(L.ART[KIND].drop){ withVoice(); return; }
      if(!AT){ go(); return; }
      const t0 = Date.now(), tick = ()=>{ if(started) return;
        const a = typeof currentAudio !== "undefined" ? currentAudio : null;
        if((a && !a.paused && a.currentTime >= AT) || Date.now() - t0 > AT * 1000 + 2500){ go(); return; }
        setTimeout(tick, 40); };
      tick(); });
    setTimeout(()=>{ if(!greeted) go(); }, 6000);          // (no greeting at all: the picture still comes in)
  }
};


/* VACHAN (एकवचन/बहुवचन) + any 2-category attribute reuse the GENERIC gender modules — identical
   mechanic, just different labels. A vachan game authors these types with the category in the
   "gender" field (e.g. "S"/"P"), the two labels, and (for pairs) f=singular / m=plural; it then
   inherits immediate tap-to-answer feedback, speak-word-on-tap, layered hints, and the engine
   guard for free. Named *_VACHAN (not *_NUMBER) to avoid colliding with MEET_NUMBER = counting. */

/* ---------- 13. CONTROLLER ---------- */
/* ===== FLN ANIMATION KIT: star-burst (call site) BEGIN =====
   Recipe 8 is a RETUNE of the function below, which was already the shipped
   HI01H05 original: fewer and slower (150 ticks / decay .975 / startV 14 /
   32 stars + 8 circles / spin .18 / shots 0-220-440, against 100 / .96 / 22 /
   80 + 20 / .3 / 0-150-300). Travel distance is held at ~547px so it still
   fills the same area - only the density and pace change.
   The original is kept as _starBurstOld, unreferenced, to make this reversible. */
function starBurst(){ FLNMotion.starBurst.fire({ host: "#confetti" }); }
function clearCelebration(){
  const cb = document.getElementById("celBox");
  if(cb){ if(cb._stopFun) cb._stopFun(); if(cb._stopCelebration) cb._stopCelebration(); cb.replaceChildren(); cb.hidden = true; delete cb.dataset.state; }
  const es = $("endScreen"); if(es) es.classList.remove("show", "hint-glow");
  const eb = $("endBtn"); if(eb){ eb.classList.remove("show", "hint-glow"); eb.disabled = false; delete eb.dataset.done; }
  const cf = $("confetti"); if(cf) cf.replaceChildren();
  state.endBtnPending = false;
  document.body.classList.remove("is-end");
}
function clearHost(){
  clearCelebration();
  $("slideHost").innerHTML = "";
  { const bl = document.documentElement; try{ if(window.gsap) gsap.killTweensOf(bl, "--sf-veil"); }catch(e){} bl.style.removeProperty("--sf-veil"); bl.classList.remove("sf-veiled"); }   // (the game's veil on the bands - user 2026-12-09)
  $("hintBtn").classList.remove("show");
  $("hintBtn").disabled = false;
  setNavActive(false);
  stopNudge();
  stopAudio();
}

/* [loading] a slide mounts once its own files are in (Assets.whenSlide: at once, same tick, when they already are).
   The token keeps the LAST request: two quick jumps never mount the older slide on top of the newer. */
let _mountTok = 0;
let _pendingMountCancel = null;
function beginNavigation(){
  const token = ++_mountTok;
  if(_pendingMountCancel){ _pendingMountCancel(); _pendingMountCancel = null; }
  Assets.cancelWaits();
  cancelPhaseTransition();
  stopAudio(); stopNudge(); clearCelebration();
  state.replayAudio = null; state.seqTalk = false; state.speakerLive = false;
  setNavActive(false);
  const host = $("slideHost"); if(host) host.classList.remove("q-out", "q-in", "slide-in", "pv-mounting");
  window.__qIn = false;
  document.dispatchEvent(new Event("lesson-navigation"));
  return token;
}
/* (user 2026-12-09: "when I move forward and backward using devmenu the VO of previous page clash with the current page or sometime VO of
   last page plays") the page being left is stopped the moment another is asked for - its voice cut, its hand gone, and its context
   dead (K.ctx's alive() checks this token), so nothing of it can start a line while the next page's files come in or it slides out;
   window.__reqIdx: the page asked for (the dev menu's ◀ ▶ count from it, not from the page still on screen) */
function mountSlide(idx){ const t = beginNavigation(); window.__reqIdx = idx;
  _pendingMountCancel = Assets.whenSlide(idx, ()=>{ if(t !== _mountTok) return;
    _pendingMountCancel = null;
    /* from one question to the next (guided / practice, same phase): the old screen slides out, the new one slides in */
    const cur = CARD.slides[state.idx], nx = CARD.slides[idx], host = $("slideHost");
    const q = s => s && (s.phase === "guided" || s.phase === "practice") && s.type !== "CELEBRATION";
    const flight = cur && nx && cur.type === "HTO_ROCKET" && nx.type === "HTO_ROCKET";   // (MT03A01_L02_S07 round 4, point 10: one smooth flight - no fade between)
    if(host && cur && q(cur) && q(nx) && !flight && idx === state.idx + 1 && cur.phase === nx.phase && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)){
      host.classList.remove("q-in"); host.classList.add("q-out"); try{ PVSFX.move(); }catch(e){}
      setTimeout(()=>{ if(t !== _mountTok) return; host.classList.remove("q-out"); window.__qIn = true; mountSlideNow(idx); }, 340);
    } else mountSlideNow(idx); }); }
function mountSlideNow(idx){
  Screen.camera(null);
  state.idx = idx;
  state.slideStart = Date.now();
  state.attempts = 0; state.selectedKey = null; state.locked = false;
  state.hintUsed = false; state.nudgeUsed = false; state.scaffoldLevel = 0; state.hintActive = false;
  state.audioReplays = 0; state.gateNavUntilAudio = false; state.endBtnPending = false;
  state.speakerLive = undefined; state.seqTalk = false; state.slideDone = false; state.pvWaiting = state.pvSync = null;   // [QA BUG_09/07] the speaker, per page
  document.body.classList.remove("spk-done");
  state.replayAudio = null;   // a module may set a slide-specific replay (e.g. teach slides whose
                              // audio roles aren't in the autoPlayChain order); else the chip replays the chain
  state.ownsAudio = false;    // a module that drives its OWN audio sequence sets this → skip autoPlayChain
                              // (else the auto prompt-chain stomps/truncates the module's timed VO)
  const slide = CARD.slides[idx];
  bgmFor(slide.type === "CELEBRATION" ? "end" : slide.phase);   // QA checklist 2026-10-05: the practice game gets its own music (when shipped);
                              // (SME 2026-12-09, point 14: the end screen is the lesson's - its music, not the game's)
  /* [14] question_started - only on slides that actually ask something */
  try{ if(XAPI_ANSWERABLE.indexOf(slide.type) >= 0)
         XAPI.send("question_started", { slide_id: slide.id, type: slide.type, phase: slide.phase }); }catch(e){}
  clearHost();

  // header prompt
  $("promptText").textContent = slide.prompt_hi || "";

  // Hint button stays HIDDEN until the learner makes a wrong attempt, then it is
  // exposed (graduated scaffold). Mastery uses the SAME scaffold — not excluded.
  $("hintBtn").classList.remove("show");
  $("hintBtn").style.display = "";
  $("navBtn").style.display = "";        // restored by default; tap-to-answer slides hide it themselves
  $("navBtn").style.left = "";           // (T3 sets its own place for it: beside the door - every other slide, bottom centre)
  // [16i] DEFAULT nav wiring — a module that enables आगे without overriding onclick still advances.
  // (DEMO_COUNT shipped an enabled-but-dead button; auto-INTRO inherited an unfulfillable tap guard.)
  /* one tap completes the slide: a 2nd tap while the confetti lands (before the next slide mounts) sent slide_completed again */
  { let navDone = false; $("navBtn").onclick = ()=>{ if(navDone || state.idx !== idx) return; navDone = true; setNavActive(false); completeSlide(true); }; }
  setSwMood("point");                    // Swiftie turns to present each new slide

  GameBus.emit("slide_entered", { slide_id: slide.id, phase: slide.phase, eis: slide.eis, type: slide.type, idx });

  // audio chip = replay the slide audio. Prefer a module-supplied replay (teach slides own their
  // count_intro/explain sequence, which autoPlayChain deliberately skips), else replay the chain.
  $("audioChip").onclick = ()=>{
    if(!replayTap(slide, "header_chip")) return;
    if(state.replayAudio) state.replayAudio(); else autoPlayChain(slide);
  };

  // mount the type
  const mod = SlideModules[slide.type];
  if(!mod){ console.error("[engine] no module for", slide.type); return; }
  // [engine JS] r4/F1 TEACHING FRAME: tutorial slides mount inside a grid-paper .tut-card (header hidden,
  // prompt in-card, standing Swiftie bottom-left + shoulder audio chip). Type-agnostic — any tutorial-phase
  // module renders into the card. Non-tutorial slides mount bare into slideHost as before.
  const isTut = (slide.phase === "tutorial" && slide.type !== "PHASE_TRANSITION" && slide.type !== "CELEBRATION");
  $("stage").classList.toggle("tut", isTut);
  // data.no_head: no header band / Swiftie on this slide - its instruction is its VO only (P4, review 2026-10-07)
  $("stage").classList.toggle("no-head", !!(slide.data && slide.data.no_head));
  document.body.classList.toggle("tut-page", isTut);
  /* (MT03A01_L02_S07 round 2, point 8) a page that closes its instruction band (body.band-mini - HTOS.closeBand) does it for itself: every page opens with the band open */
  document.body.classList.remove("band-mini", "no-band");   // (round 4, point 10: Swiftie back in her corner unless the page says she is in the rocket; round 37: the game pages' no-band)
  /* (round 38: "in the game part, no need to show swifty outside of rocket") a rocket page keeps her away from the first moment: taking
     sw-away off and the page putting it back showed her corner self for a frame, fading out (its transition lives in sw-away) */
  document.body.classList.toggle("sw-away", slide.type === "HTO_ROCKET");
  // a slide's own backdrop (data.bg, CSS .stage[data-bg]) - only while that slide is up; its module sets --horizon
  $("stage").dataset.bg = (slide.data && slide.data.bg) || ""; $("stage").style.removeProperty("--horizon");
  /* (round 5, point 11 - codex.md) the workshop's painted wall, once Codex's file is in ASSET_SIZES; until then the CSS one */
  $("stage").classList.toggle("ws-art", $("stage").dataset.bg === "workshop" && typeof ASSET_SIZES !== "undefined" && Object.prototype.hasOwnProperty.call(ASSET_SIZES, "assets/codex/bg_workshop.webp"));
  let mountHost = $("slideHost");
  if(isTut){
    const card = document.createElement("div"); card.className = "tut-card";
    card.innerHTML = `<div class="tut-prompt${slide.prompt_hi ? "" : " tut-noprompt"}">${slide.prompt_hi || ""}</div>` +
      `<img class="tut-mascot" src="assets/start_mascot.webp" alt="" onerror="this.style.display='none'">` +
      /* [05][11] QA CHECKLIST: the in-slide speaker chip is the inline SVG -
         gradient + white ring + wave arcs - never a flat PNG. Verbatim HI01. */
      `<span class="tut-audio" role="button" aria-label="फिर से सुनो"><svg viewBox="0 0 62 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Audio"><g filter="url(#tutChipShadow)"><rect x="8" y="4" width="46" height="44" rx="22" fill="url(#tutChipGrad)"/><rect x="6" y="2" width="50" height="48" rx="24" stroke="white" stroke-width="4"/><path d="M29.8466 19.0574C29.8804 19.0524 29.9145 19.0496 29.9487 19.0488C30.6094 19.0317 31.0021 19.5124 31.0015 20.1414C31.0008 20.9661 31.0003 21.7911 31.0005 22.6158L31.001 27.7212L31.0009 30.5591C31.0009 31.0364 31.0122 31.5472 30.9863 32.0228C30.9662 32.2709 30.902 32.4608 30.7251 32.643C30.3831 32.9952 29.8337 33.0842 29.4386 32.7671C29.0784 32.4781 28.7473 32.1159 28.4181 31.7862L26.4414 29.8087C26.1771 29.5426 25.9071 29.2636 25.6339 29.0081C25.0227 28.9649 24.3645 29.017 23.7487 28.9979C23.445 28.9885 23.1625 29.0211 22.8589 28.9606C22.3751 28.8616 22.0618 28.4823 22.0642 27.9824C22.0706 26.5937 22.0287 25.1949 22.0828 23.8081C22.0884 23.6626 22.2302 23.4334 22.3309 23.3252C22.454 23.1907 22.6146 23.0963 22.792 23.0543C23.0567 22.9904 23.5328 23.016 23.8224 23.0128C24.4143 23.0063 25.0171 23.0277 25.609 23.0073C25.6794 22.9529 25.8505 22.7743 25.919 22.706L26.5305 22.0945L28.5396 20.0838C28.9157 19.7059 29.3217 19.1749 29.8466 19.0574Z" fill="white"/><path class="wv wv2" d="M36.2367 18.6905C36.8783 18.6449 37.3041 19.231 37.6725 19.6829C38.7675 21.0046 39.4982 22.5894 39.7923 24.2804C40.2503 26.8763 39.6548 29.5478 38.1378 31.7035C37.8393 32.1274 37.508 32.5324 37.149 32.9063C36.9404 33.1236 36.7646 33.2558 36.4622 33.3081C36.2013 33.3412 35.9378 33.2717 35.7272 33.1144C35.5185 32.9615 35.3816 32.7298 35.3483 32.4733C35.2786 31.9235 35.5696 31.6821 35.8914 31.3297C36.0448 31.1639 36.1901 30.9908 36.3269 30.811C38.3669 28.136 38.4986 24.4654 36.6555 21.6511C36.4826 21.3899 36.2966 21.1376 36.0984 20.8951C35.8252 20.5652 35.3947 20.2691 35.3472 19.8184C35.2845 19.2225 35.6439 18.768 36.2367 18.6905Z" fill="white"/><path class="wv wv1" d="M33.3868 21.5044C33.9769 21.4549 34.2563 21.7845 34.5981 22.1981C35.1982 22.924 35.6149 23.7691 35.8211 24.6886C36.171 26.2384 35.8867 27.8637 35.0314 29.2026C34.7421 29.6568 34.2333 30.3745 33.6937 30.4946C33.1633 30.5437 32.6759 30.2927 32.5495 29.7376C32.3921 29.0462 32.9849 28.6956 33.3274 28.1763C34.2088 26.833 34.1932 25.0908 33.288 23.7635C33.0747 23.4522 32.6159 23.0564 32.5518 22.7133C32.4377 22.1027 32.7745 21.619 33.3868 21.5044Z" fill="white"/></g><defs><filter id="tutChipShadow" x="0" y="0" width="62" height="60" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/><feOffset dy="4"/><feGaussianBlur stdDeviation="2"/><feComposite in2="hardAlpha" operator="out"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/><feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow"/><feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow" result="shape"/></filter><linearGradient id="tutChipGrad" x1="8" y1="26" x2="54" y2="26" gradientUnits="userSpaceOnUse"><stop stop-color="#1987FC"/><stop offset="1" stop-color="#1565F4"/></linearGradient></defs></svg></span>`;
    const inner = document.createElement("div"); inner.className = "tut-content";
    card.insertBefore(inner, card.querySelector(".tut-mascot"));
    card.querySelector(".tut-audio").onclick = ()=>{
      if(!replayTap(slide, "tut_chip")) return;
      if(state.replayAudio) state.replayAudio(); else autoPlayChain(slide);
    };
    $("slideHost").appendChild(card);
    mountHost = inner;
  }
  /* (SME 2026-12-09, point 12: "the next screen's table appears for a fraction of second") a page's pieces are made, measured
     (a layout read) and only then hidden - with .pv-table's opacity transition they FADED out over .35s. No transitions while
     the page is being built: what is hidden at mount is hidden at once */
  const _mh = $("slideHost"); _mh.classList.add("pv-mounting");
  requestAnimationFrame(()=> requestAnimationFrame(()=> _mh.classList.remove("pv-mounting")));
  mod.mount(mountHost, slide);
  // game-feel: animate the slide content in on every mount
  { const _sh = $("slideHost"), qi = !!window.__qIn; window.__qIn = false; _sh.classList.remove("slide-in", "q-in"); void _sh.offsetWidth; _sh.classList.add(qi ? "q-in" : "slide-in"); }

  // vertically ink-centre every Devanagari glyph once the slide has laid out
  requestAnimationFrame(()=> centerAllGlyphs($("slideHost")));

  // play the full VO chain automatically (prompt → phoneme/word_name → instruction).
  // If the slide gated its nav button on audio, enable it once the chain finishes
  // (so students can't skip before hearing it). SKIP when the module owns its audio
  // (state.ownsAudio) — else this chain stomps/truncates the module's own timed VO.
  if(!state.ownsAudio){
    autoPlayChain(slide, ()=>{
      if(state.gateNavUntilAudio) setNavActive(true);
      if(state.endBtnPending){ $("endBtn").classList.add("show"); state.endBtnPending = false; }
    });
  }
}

/* ---------- [engine JS] r4/P1 PHASE-TRANSITION PEEK GATE (Shruti's peek beat) ----------
   An automatic interstitial fired ON A PHASE BOUNDARY (not a slide type): blur the stage, Swiftie
   peeks up from the bottom under a big headline, hold ≥2s, then mount the next slide. Kept ALONGSIDE
   our journey-map PHASE_TRANSITION module (a distinct, author-placed slide type) — the gate below
   skips PHASE_TRANSITION + CELEBRATION so the two never double-fire. */
function afterConfetti(fn){
  /* ===== FLN ANIMATION KIT: confetti (advance gate) BEGIN =====
     Recipe 7 renders into .fx-confetti, not the retired .conf-shot, so this gate
     was about to poll for an element that can no longer exist and wave every
     slide straight through mid-celebration. FLNMotion.confetti.after() is the
     kit's own version of this poll, with the same 8s cap. */
  FLNMotion.confetti.after(fn);
  /* ===== FLN ANIMATION KIT: confetti (advance gate) END ===== */
}
/* onscreen headline per gate (display only; distinct from any narration). Eligibility = phase IN this map. */
const PHASE_GATE_TITLE = { tutorial:"चलिए, शुरू करें!", guided:"चलिए, साथ में करें!", practice:"अब आपकी बारी!" };   // HI02H11_L02_S02's headlines (user 2026-10-23: "exact same")   // QA checklist 2026-10-05: the headlines are exactly the lines Swiftie speaks (each VO is now that line alone), so the text appears only as she says it
const PHASE_GATE_VO    = { tutorial:"vo_pt_tutorial", guided:"vo_pt_guided", practice:"vo_pt_practice" };
const ANIM_ASSETS = ["loader.webp", "new_landing_swiftee_anim.webp", "peeking_talk_up.webp", "sw_head_celebrate_anim.webp", "sw_head_hint_anim.webp", "sw_head_tryagain_anim.webp", "sw_lg_celebrating_anim.webp"];
/* [gate] THE THREE TRANSITION SCREENS OF HI02H11_L02_S02 (its r142 - Hindi-game-gender-identify's screen), user 2026-10-23:
   "extract the same all three transition". Rule for rule:
   - Swifty is peeking_talk_up.webp (900x900, already up and talking), bottom-anchored, square, 52.8% of the window's
     height (max 624px, never wider than the screen); a .3s lift in (pgUpIn); on the first screen he sinks out (pgPeekDown).
   - a soft whoosh as the screen opens (its sfx_gate_whoosh).
   - the magenta headline with the white stroke is blank until Swifty says it, then wipes in left to right (pgWipe, .9s):
     PHASE_GATE_CUE_MS = where the line starts in OUR clips (each is the line alone: speech at 0.28s), counted from when
     the clip is heard; _fitGateTitle keeps it off his head on any screen.
   - the screen lets go when the line ends (he is shown at least 1.2s, the line whole for at least .7s), with a 12s
     watchdog; the next button is off while it is up; no remount if the child has moved on.
   Our lines (PHASE_GATE_TITLE) and clips (vo_pt_*) are unchanged. Every screen starts the bird from frame 0: a fresh
   blob: URL of the one download (Assets.fresh). */
const PEEK_UP_SRC = "assets/gif/peeking_talk_up.webp";
const PHASE_GATE_CUE_MS = { tutorial: 3075, guided: 3575, practice: 925 };   // HI02H11's title_cue_ms - where the headline is said in its clips (copied as they are)
function _fitGateTitle(){
  try{
    const t = $("phaseGateTitle"), im = $("phaseGateImg"), g = $("phaseGate");
    if(!t || !im || !t.textContent || !g || !g.classList.contains("show")){ window.removeEventListener("resize", _fitGateTitle); return; }
    t.style.removeProperty("top"); t.style.scale = "";
    const ir = im.getBoundingClientRect(); if(!ir.height) return;
    const crest = ir.top + ir.height * 0.38, GAP = 12, EDGE = 8, W = window.innerWidth;
    const tr = t.getBoundingClientRect();
    let sc = Math.min(1, (W - 2 * EDGE) / tr.width);                   // never wider than the screen
    if(tr.top + tr.height * sc > crest - GAP){                          // reaches the bird: lift it
      const room = crest - GAP - EDGE;
      sc = Math.min(sc, room / tr.height);
      sc = Math.max(0.35, sc);
      const top = Math.max(EDGE, crest - GAP - tr.height * sc);
      t.style.setProperty("top", top + "px", "important");
    }
    if(sc < 0.999){ t.style.transformOrigin = "50% 0"; t.style.scale = String(sc); }
  }catch(e){}
}
let _peekUrl = "";
const _gatedPhases = new Set();   // each phase gate plays ONCE (Start→tutorial, →guided, →practice)
let _gateToken = 0;
let _cancelPhaseGate = null;
function cancelPhaseTransition(){
  ++_gateToken;
  if(_cancelPhaseGate){ _cancelPhaseGate(); _cancelPhaseGate = null; }
  const gate = $("phaseGate"); if(gate) gate.classList.remove("show", "pg-up", "pg-talk", "pg-sink");
  const title = $("phaseGateTitle"); if(title){ title.textContent = ""; title.classList.remove("pg-pop"); }
  const img = $("phaseGateImg"); if(img) img.onload = null;
  $("stage").classList.remove("blurred", "gating"); document.body.classList.remove("gating");
  window.removeEventListener("resize", _fitGateTitle);
}
function phaseBlurTransition(cb, toPhase){
  cancelPhaseTransition();
  const tok = ++_gateToken;
  const mount = _mountTok;
  const _idxAtGateOpen = (typeof state !== "undefined") ? state.idx : -1;
  stopNudge(); stopAudio();
  const gate = $("phaseGate"), img = $("phaseGateImg"), cv = $("phaseGateCv");
  if(cv) cv.style.display = "none";
  let _peekStart = Date.now();
  gate.classList.toggle("pg-talk", toPhase === "tutorial");   /* carries the sink on the first gate */
  gate.classList.add("pg-up");
  if(img){ img.style.display = ""; img.removeAttribute("src"); void img.offsetWidth;
           img.onload = function(){ _peekStart = Date.now(); };
           const old = _peekUrl; img.src = _peekUrl = Assets.fresh(PEEK_UP_SRC);
           if(old && old.indexOf("blob:") === 0) setTimeout(()=> URL.revokeObjectURL(old), 1000); }
  const title = $("phaseGateTitle");
  if(title){ title.textContent = ""; title.classList.remove("pg-pop"); title.style.removeProperty("top"); title.style.scale = ""; }
  $("stage").classList.add("blurred", "gating");
  document.body.classList.add("gating");
  gate.classList.add("show");
  playSfxFile("sfx_gate_whoosh", 0.7);   /* the screen changes - a soft swish, well before Swifty speaks */
  GameBus.emit("phase_transition", { to: toPhase });
  const closeGate = ()=>{ gate.classList.remove("show"); $("stage").classList.remove("blurred", "gating"); document.body.classList.remove("gating"); };
  setNavActive(false);
  let _gateDone = false, _capT = null, _capAt = 0, _watchT = null, _sinkT = null;
  _cancelPhaseGate = ()=>{ clearTimeout(_capT); clearTimeout(_watchT); clearTimeout(_sinkT); if(!_gateDone) _gatedPhases.delete(toPhase); _gateDone = true; };
  const finishGate = ()=>{
    if(_gateDone || tok !== _gateToken || mount !== _mountTok) return;
    _gateDone = true;
    gate.classList.add("pg-sink");
    _sinkT = setTimeout(()=> _tearDownGate(), gate.classList.contains("pg-talk") ? 340 : 0);
  };
  const _tearDownGate = ()=>{
    if(tok !== _gateToken || mount !== _mountTok) return;
    gate.classList.remove("show", "pg-sink");
    clearTimeout(_capT); if(title){ title.textContent = ""; title.classList.remove("pg-pop"); }
    $("stage").classList.remove("blurred");
    $("stage").classList.remove("gating");      // header returns once the slide is in
    document.body.classList.remove("gating");
    clearTimeout(_watchT); _cancelPhaseGate = null; window.removeEventListener("resize", _fitGateTitle);
    if(cb && (_idxAtGateOpen < 0 || state.idx === _idxAtGateOpen)) cb();
  };
  const GATE_WATCHDOG_MS = 12000;
  _watchT = setTimeout(()=>{ if(tok === _gateToken && mount === _mountTok) finishGate(); }, GATE_WATCHDOG_MS);
  const voId = PHASE_GATE_VO[toPhase];
  const voSrc = (voId && CARD.assets && CARD.assets.audio && CARD.assets.audio[voId]) || null;
  /* the headline arrives with its words: PHASE_GATE_CUE_MS into the clip, counted from when it is heard */
  const _cue = PHASE_GATE_CUE_MS[toPhase];
  const _capText = PHASE_GATE_TITLE[toPhase] || "";
  const _armCaption = ()=>{
    if(!title || !_capText) return;
    const show = ()=>{
      if(tok !== _gateToken || _gateDone) return;
      _capAt = Date.now();
      title.textContent = _capText; title.classList.remove("pg-pop"); void title.offsetWidth; title.classList.add("pg-pop");
      _fitGateTitle(); window.addEventListener("resize", _fitGateTitle);
    };
    if(_cue == null || !voSrc){ _capT = setTimeout(show, 0); return; }
    const t0 = performance.now();
    (function waitVoice(){
      if(tok !== _gateToken) return;
      const on = !!(currentAudio && !currentAudio.paused && currentAudio.currentTime > 0);
      if(on || performance.now() - t0 > 1500){ _capT = setTimeout(show, _cue); return; }
      requestAnimationFrame(waitVoice);
    })();
  };
  _armCaption();
  play(voSrc, ()=>{
    if(tok !== _gateToken || mount !== _mountTok) return;
    const PEEK_MS = 1200;                                          // he is shown at least this long
    const CAP_HOLD_MS = 1600;                                      // and the line whole for .7s (wipe .9s + .7s)
    (function waitPeek(){
      if(tok !== _gateToken || mount !== _mountTok) return;
      const left = Math.max(PEEK_MS - (Date.now() - _peekStart), _capAt ? CAP_HOLD_MS - (Date.now() - _capAt) : 0);
      if(left > 0){ setTimeout(waitPeek, Math.min(left, 120)); return; }
      finishGate();
    })();
  });
}

function completeSlide(success){
  state.slideDone = true; state.speakerLive = false; state.seqTalk = false;   // [QA BUG_07] answered: the speaker takes no tap
  document.body.classList.add("spk-done");                                       // (and looks it - File4's body.spk-done)
  const slide = CARD.slides[state.idx];
  GameBus.emit("slide_completed", {
    slide_id: slide.id, phase: slide.phase, success: !!success,
    attempts: state.attempts + (success ? 1 : 0), latency_ms: Date.now()-state.slideStart,
    scaffold_level: state.scaffoldLevel, hint_used: state.hintUsed,
    nudge_used: state.nudgeUsed, audio_replays: state.audioReplays
  });
  if(state.idx >= CARD.slides.length - 1){
    // last slide is CELEBRATION; nothing more
    return;
  }
  // advance only AFTER the correct-answer confetti has landed (to the gate AND to the next slide alike).
  const fromIdx = state.idx, nextIdx = state.idx + 1, mt = _mountTok;
  const next = CARD.slides[nextIdx];
  if(next && next.phase !== slide.phase && next.type !== "CELEBRATION" && next.type !== "PHASE_TRANSITION"
     && PHASE_GATE_TITLE[next.phase] && !_gatedPhases.has(next.phase)){
    _gatedPhases.add(next.phase);
    afterConfetti(()=>{ if(state.idx === fromIdx && mt === _mountTok) Assets.whenSlide(nextIdx, ()=>{                   // [loading] the gate + that slide's files
      if(state.idx === fromIdx && mt === _mountTok) phaseBlurTransition(()=>{ if(mt === _mountTok) mountSlide(nextIdx); }, next.phase); }, next.phase); });
    return;
  }
  afterConfetti(()=>{ if(state.idx === fromIdx && mt === _mountTok) mountSlide(nextIdx); });   // (mt: no dev-menu jump meanwhile)
}

/* ---------- 14. VALIDATOR (runtime self-check) ---------- */
function runValidator(){
  const missing = (CARD.signals_expected || []).filter(s => !GameBus.firedSet.has(s));
  GameBus.validatorReport.missing_signals = missing;
  GameBus.validatorReport.passed = missing.length === 0;
  console.log("[validator]", GameBus.validatorReport);
  try{ window.parent?.postMessage({type:"swiftpal:lesson_complete", signals: GameBus.signals, validatorReport: GameBus.validatorReport}, "*"); }catch(e){}
  // offline self-capture: write the final record to localStorage; optionally POST
  // it to a learning-record endpoint if one is configured AND the device is online.
  GameBus.persist();
  if(TELEMETRY.endpoint && navigator.onLine){
    try{ fetch(TELEMETRY.endpoint, {method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify(GameBus.exportResults()), keepalive:true}).catch(()=>{}); }catch(e){}
  }
  // dev banner
  if(new URLSearchParams(location.search).has("dev")){
    const b = $("devBanner");
    if(missing.length === 0){ b.textContent = "✓ all expected signals fired"; b.className = "dev-banner show ok"; }
    else { b.textContent = "✗ missing signals: " + missing.join(", "); b.className = "dev-banner show"; }
  }
}

/* ---------- [engine JS] r4/#2 DATA-DRIVEN LANDING CONCEPT STRIP ----------
   A landing_hero of kind "concept_strip" renders N visual-example tiles from card data, so any game
   declares its landing preview in card.json instead of hand-editing HTML. Tile types: discs (size),
   bars (length), balance (weight — equal-size objects, heavier lower, never a size cue), image. */
const SG_BALANCE_SVG =
  '<svg viewBox="0 0 124 112" xmlns="http://www.w3.org/2000/svg">' +
  '<line x1="62" y1="30" x2="62" y2="86" stroke="#8AA0C8" stroke-width="6" stroke-linecap="round"/>' +
  '<polygon points="62,60 44,100 80,100" fill="#8AA0C8"/>' +
  '<g transform="rotate(-13 62 34)">' +
  '<rect x="14" y="30" width="96" height="11" rx="5.5" fill="#4EA3F0"/>' +
  '<circle cx="22" cy="20" r="14" fill="#FBD24B" stroke="#D9A21A" stroke-width="2.5"/>' +
  '<circle cx="102" cy="20" r="14" fill="#98A2B3" stroke="#5B6577" stroke-width="2.5"/>' +
  '</g></svg>';
function conceptTileHTML(c){
  const lbl = c && c.label ? ` aria-label="${c.label}"` : "";   // a11y only; not shown (pre-reader → visual+VO)
  switch(c && c.type){
    case "discs": {
      const sizes = c.sizes || [34, 54, 76];
      return `<div class="sg-ex sg-ex-size" role="img"${lbl}>` +
        sizes.map(s => `<span class="sg-disc" style="width:${s}px;height:${s}px"></span>`).join("") + `</div>`;
    }
    case "bars": {
      const widths = c.widths || [42, 72, 102];
      return `<div class="sg-ex sg-ex-len" role="img"${lbl}>` +
        widths.map(w => `<span class="sg-bar" style="width:${w}px"></span>`).join("") + `</div>`;
    }
    case "balance":
      return `<div class="sg-ex sg-ex-wt" role="img"${lbl}>` + SG_BALANCE_SVG + `</div>`;
    case "image":
      return `<div class="sg-ex" role="img"${lbl}><img src="${c.src}" alt="${c.label || ''}"></div>`;
    default:
      return "";
  }
}

/* ---------- 14b. ASSETS: THE LANDING FIRST, THEN EVERY FILE OF THE LESSON ----------
   The white boot loader holds only until the LANDING's own files are in (tag CRIT: its art, the title font, the play
   button, the greeting + Swiftee's wave) - so the first screen comes up fast. Then every other file in ASSET_SIZES (all
   shipped files, generated from disk) streams in behind the landing while the greeting plays, so nothing loads
   mid-lesson. (A loading bar in the play button's place was tried on 2026-10-06 and taken out at review: "remove this
   loader". The play tap needs no gate of its own - slide 0 mounts through whenSlide, below, which waits for its files.)
     - queue: the landing's files first (nothing else starts until they are in), then SMALLEST FIRST - pictures,
       backdrops and clips land in the first seconds and never wait behind the big animated WebPs. 5 at a time.
     - a fetched file is kept as a Blob: an <img> / <audio> that is later given that file's path gets a blob: URL of it
       instead (the MutationObserver below; play() for the voice element), so "loaded" really means local. A blob: URL
       that fails falls back, once, to the file's own URL. CSS url() backgrounds read the same bytes from the HTTP
       cache the fetch just filled.
     - NEVER BLOCKS: a failed, stalled (STALL_MS without a byte) or over-long (CAP_MS) transfer is aborted and counts as
       done - the element keeps its original src and loads it the normal way. file:// (fetch blocked) is done at once.
   Assets.whenSlide(i, fn): fn runs once slide i's own files are in (same tick when they already are - almost always, as
   the files arrive while the greeting plays); a spinner shows after 300ms and after 8s fn runs anyway. Animations that must restart from frame 0
   (the peeking gate, the cheers) get a fresh blob: URL per restart (Assets.fresh) - no ?r= re-downloads.
   ?noprefetch (QA only) turns the queue off, so a slide's own requests can be watched.
   Formats (2026-10-06): images WebP, audio Ogg/Opus, fonts WOFF2 - Chrome / Edge / Firefox, and Safari 17+ (Ogg Opus
   from Safari 18.4). */
/* @asset-sizes:begin (generated by tools/gen_asset_sizes.js - do not edit by hand) */
const ASSET_SIZES = {
  "assets/bg_landing_game.webp": 13874,
  "assets/bg_landing_soft2.webp": 60972,
  "assets/bgdeco_spark.svg": 220,
  "assets/bgdeco_star.svg": 391,
  "assets/bgdeco_star_o.svg": 448,
  "assets/btn-play-round-waiting.svg": 2655,
  "assets/btn-play-round.svg": 2645,
  "assets/celebration/cel_idle.webp": 651146,
  "assets/celebration/cel_shabaash.webp": 684852,
  "assets/celebration/cel_talk.webp": 650742,
  "assets/codex/bg_workshop.webp": 21600,
  "assets/codex/cover_board.webp": 25516,
  "assets/codex/cover_scene.webp": 56502,
  "assets/codex/rk_can.webp": 8710,
  "assets/codex/rk_can_ok.webp": 8722,
  "assets/codex/rk_can_space.webp": 7956,
  "assets/codex/rk_cloudsea.webp": 60040,
  "assets/codex/rk_earth.webp": 112510,
  "assets/codex/rk_ground.webp": 108242,
  "assets/codex/rk_nebula.webp": 202152,
  "assets/codex/rk_pad.webp": 17914,
  "assets/codex/rk_planet_ring.webp": 19760,
  "assets/codex/rk_planet_small.webp": 8160,
  "assets/codex/rk_rocket.webp": 129310,
  "assets/codex/rk_rocket_lit.webp": 134290,
  "assets/codex/rk_skydock.webp": 21218,
  "assets/codex/rk_station.webp": 31638,
  "assets/codex/rk_tower.webp": 13346,
  "assets/codex/ts_bag.webp": 13466,
  "assets/codex/ts_ball.webp": 5068,
  "assets/codex/ts_block.webp": 3670,
  "assets/codex/ts_car.webp": 4520,
  "assets/codex/ts_shop.webp": 151716,
  "assets/codex/ts_teddy.webp": 5744,
  "assets/codex/vb_cell.webp": 10998,
  "assets/codex/vb_cell_ok.webp": 10736,
  "assets/cover25/girl.webp": 89030,
  "assets/cover25/room.webp": 69282,
  "assets/end_screen.webp": 33634,
  "assets/fonts/baloo2-600.woff2": 87020,
  "assets/fonts/baloo2-700.woff2": 86108,
  "assets/fonts/baloo2-800.woff2": 74512,
  "assets/game-build-unit-glass.svg": 1075,
  "assets/game-build-unit-gold.svg": 795,
  "assets/game-build-unit-green.svg": 795,
  "assets/game/factory-speech-cues.js": 4696,
  "assets/gif/loader.webp": 137428,
  "assets/gif/new_landing_swiftee_anim.webp": 641710,
  "assets/gif/peeking_talk_up.webp": 1561680,
  "assets/gif/sw_head_celebrate_anim.webp": 293618,
  "assets/gif/sw_head_hint_anim.webp": 316076,
  "assets/gif/sw_head_tryagain_anim.webp": 313414,
  "assets/gif/sw_lg_celebrating_anim.webp": 681982,
  "assets/lib/gsap.min.js": 72214,
  "assets/mascot.webp": 8006,
  "assets/nudge_fx_ring_inner.svg": 786,
  "assets/nudge_fx_ring_outer.svg": 769,
  "assets/nudge_fx_sparks.svg": 2476,
  "assets/nudge_hand_new.svg": 6860,
  "assets/pv_cube10.webp": 15724,
  "assets/pv_cube4.webp": 9352,
  "assets/pv_flat_b.webp": 186408,
  "assets/pv_flat_matched.webp": 93384,
  "assets/pv_rod11.webp": 33128,
  "assets/sfx/bgm.ogg": 1443997,
  "assets/sfx/sfx_block.ogg": 2961,
  "assets/sfx/sfx_confetti.ogg": 11582,
  "assets/sfx/sfx_correct.ogg": 10099,
  "assets/sfx/sfx_gate_whoosh.ogg": 22384,
  "assets/sfx/sfx_next.ogg": 1538,
  "assets/sfx/sfx_nudge.ogg": 3537,
  "assets/sfx/sfx_play.ogg": 3094,
  "assets/sfx/sfx_swifty_giggle.ogg": 32987,
  "assets/sfx/sfx_whoosh.ogg": 3670,
  "assets/sfx/sfx_wrong.ogg": 6095,
  "assets/sfx/tt_bubble_pop.ogg": 2544,
  "assets/sfx/tt_celebrate.ogg": 37026,
  "assets/sfx/tt_correct_tap.ogg": 9904,
  "assets/sfx/tt_machine_happy.ogg": 7137,
  "assets/sfx/tt_machine_sad.ogg": 16383,
  "assets/sfx/tt_panel_open.ogg": 9118,
  "assets/sfx/tt_success_chime.ogg": 23400,
  "assets/sfx/tt_tray_fly.ogg": 2620,
  "assets/sfx/tt_wrong_tap.ogg": 10909,
  "assets/start_card.webp": 1024,
  "assets/start_mascot.webp": 18020,
  "assets/startnew_bg_plain.webp": 24446,
  "assets/sw_head_celebrate.webp": 41998,
  "assets/sw_head_hint.webp": 36812,
  "assets/sw_head_talking.webp": 37384,
  "assets/sw_head_tryagain.webp": 48836,
  "assets/swifty/cel_idle.webp": 1484264,
  "assets/swifty/cel_jump.webp": 1568376,
  "assets/swifty/cel_talk.webp": 1467892,
  "assets/swifty/cheer-cutout.webp": 979832,
  "assets/swifty/hint-cutout.webp": 947670,
  "assets/swifty/idle-cutout.webp": 18826,
  "assets/swifty/laugh.webp": 738324,
  "assets/swifty/rest.webp": 76858,
  "assets/swifty/sheets.js": 4025,
  "assets/swifty/tryagain-cutout.webp": 811698,
  "assets/swifty/wave-soft.webp": 2101024,
  "assets/voiceover/sfx_celebrate.ogg": 8344,
  "assets/voiceover/vo_ask_h.ogg": 12833,
  "assets/voiceover/vo_ask_o.ogg": 15001,
  "assets/voiceover/vo_ask_t.ogg": 14486,
  "assets/voiceover/vo_cel.ogg": 14332,
  "assets/voiceover/vo_g1_build.ogg": 28304,
  "assets/voiceover/vo_g1_built.ogg": 4587,
  "assets/voiceover/vo_g1_correct.ogg": 27546,
  "assets/voiceover/vo_g1_correct_late.ogg": 19699,
  "assets/voiceover/vo_g1_h2.ogg": 19151,
  "assets/voiceover/vo_g1_prompt.ogg": 15760,
  "assets/voiceover/vo_g1_reveal.ogg": 10846,
  "assets/voiceover/vo_g1_rm_h.ogg": 11027,
  "assets/voiceover/vo_g1_rm_h_wa.ogg": 7920,
  "assets/voiceover/vo_g1_rm_o.ogg": 11354,
  "assets/voiceover/vo_g1_rm_o_wa.ogg": 8293,
  "assets/voiceover/vo_g1_rm_t.ogg": 10850,
  "assets/voiceover/vo_g1_rm_t_wa.ogg": 6942,
  "assets/voiceover/vo_g1_sub.ogg": 31336,
  "assets/voiceover/vo_g2_correct.ogg": 23159,
  "assets/voiceover/vo_g2_correct_late.ogg": 19109,
  "assets/voiceover/vo_g2_h2.ogg": 19674,
  "assets/voiceover/vo_g2_now_o.ogg": 9784,
  "assets/voiceover/vo_g2_opened_o.ogg": 13802,
  "assets/voiceover/vo_g2_prompt.ogg": 12976,
  "assets/voiceover/vo_g2_regroup_o.ogg": 23779,
  "assets/voiceover/vo_g2_reveal.ogg": 11333,
  "assets/voiceover/vo_g2_rm_o.ogg": 11737,
  "assets/voiceover/vo_g2_rm_t.ogg": 12241,
  "assets/voiceover/vo_g2_sub.ogg": 17155,
  "assets/voiceover/vo_g2_zero_h.ogg": 19600,
  "assets/voiceover/vo_g3_correct.ogg": 24632,
  "assets/voiceover/vo_g3_correct_late.ogg": 22844,
  "assets/voiceover/vo_g3_h2.ogg": 20003,
  "assets/voiceover/vo_g3_prompt.ogg": 14582,
  "assets/voiceover/vo_g3_regroup_t.ogg": 24339,
  "assets/voiceover/vo_g3_reveal.ogg": 10247,
  "assets/voiceover/vo_g3_rm_h.ogg": 12064,
  "assets/voiceover/vo_g3_rm_o.ogg": 7800,
  "assets/voiceover/vo_g3_rm_t.ogg": 11899,
  "assets/voiceover/vo_landing.ogg": 24193,
  "assets/voiceover/vo_mk_h.ogg": 5505,
  "assets/voiceover/vo_mk_o.ogg": 5465,
  "assets/voiceover/vo_mk_t.ogg": 5818,
  "assets/voiceover/vo_num_1.ogg": 3106,
  "assets/voiceover/vo_num_2.ogg": 2638,
  "assets/voiceover/vo_num_3.ogg": 3182,
  "assets/voiceover/vo_num_4.ogg": 3570,
  "assets/voiceover/vo_num_5.ogg": 3782,
  "assets/voiceover/vo_num_6.ogg": 3110,
  "assets/voiceover/vo_num_7.ogg": 3494,
  "assets/voiceover/vo_num_8.ogg": 3171,
  "assets/voiceover/vo_num_9.ogg": 3203,
  "assets/voiceover/vo_p1_correct.ogg": 26185,
  "assets/voiceover/vo_p1_correct_late.ogg": 20380,
  "assets/voiceover/vo_p1_intro.ogg": 14122,
  "assets/voiceover/vo_p1_lent_o.ogg": 12506,
  "assets/voiceover/vo_p1_need_o.ogg": 11813,
  "assets/voiceover/vo_p1_wr2_h.ogg": 8349,
  "assets/voiceover/vo_p1_wr2_o.ogg": 8737,
  "assets/voiceover/vo_p1_wr2_t.ogg": 9276,
  "assets/voiceover/vo_p2_correct.ogg": 12954,
  "assets/voiceover/vo_p2_correct_late.ogg": 8425,
  "assets/voiceover/vo_p2_go_o.ogg": 8286,
  "assets/voiceover/vo_p2_go_t.ogg": 8510,
  "assets/voiceover/vo_p2_intro.ogg": 12853,
  "assets/voiceover/vo_p2_wr2_h.ogg": 8965,
  "assets/voiceover/vo_p2_wr2_o.ogg": 8769,
  "assets/voiceover/vo_p2_wr2_t.ogg": 9890,
  "assets/voiceover/vo_p3_correct.ogg": 12509,
  "assets/voiceover/vo_p3_correct_late.ogg": 8710,
  "assets/voiceover/vo_p3_go_h.ogg": 7180,
  "assets/voiceover/vo_p3_go_o.ogg": 6937,
  "assets/voiceover/vo_p3_intro.ogg": 14625,
  "assets/voiceover/vo_p3_now_t.ogg": 8082,
  "assets/voiceover/vo_p3_regroup_t.ogg": 14280,
  "assets/voiceover/vo_p3_wr2_h.ogg": 8769,
  "assets/voiceover/vo_p3_wr2_o.ogg": 10409,
  "assets/voiceover/vo_p3_wr2_t.ogg": 9744,
  "assets/voiceover/vo_p4_correct.ogg": 13020,
  "assets/voiceover/vo_p4_correct_late.ogg": 8370,
  "assets/voiceover/vo_p4_game.ogg": 32067,
  "assets/voiceover/vo_p4_prompt.ogg": 25559,
  "assets/voiceover/vo_p4_reveal.ogg": 7929,
  "assets/voiceover/vo_p5_prompt.ogg": 10828,
  "assets/voiceover/vo_p5_reveal.ogg": 7946,
  "assets/voiceover/vo_p6_launch.ogg": 11101,
  "assets/voiceover/vo_p6_prompt.ogg": 10756,
  "assets/voiceover/vo_p6_reveal.ogg": 8418,
  "assets/voiceover/vo_pt_guided.ogg": 18905,
  "assets/voiceover/vo_pt_practice.ogg": 8463,
  "assets/voiceover/vo_pt_tutorial.ogg": 18776,
  "assets/voiceover/vo_t1_build_h.ogg": 8641,
  "assets/voiceover/vo_t1_build_o.ogg": 14744,
  "assets/voiceover/vo_t1_build_t.ogg": 13331,
  "assets/voiceover/vo_t1_built.ogg": 16710,
  "assets/voiceover/vo_t1_digits.ogg": 24140,
  "assets/voiceover/vo_t1_intro.ogg": 16702,
  "assets/voiceover/vo_t1_left_h.ogg": 15769,
  "assets/voiceover/vo_t1_left_o.ogg": 16160,
  "assets/voiceover/vo_t1_left_t.ogg": 17324,
  "assets/voiceover/vo_t1_rm_h.ogg": 12600,
  "assets/voiceover/vo_t1_rm_o.ogg": 24897,
  "assets/voiceover/vo_t1_rm_t.ogg": 23623,
  "assets/voiceover/vo_t1_story.ogg": 37091,
  "assets/voiceover/vo_t1_story1.ogg": 27550,
  "assets/voiceover/vo_t1_sub.ogg": 16827,
  "assets/voiceover/vo_t1_total.ogg": 41886,
  "assets/voiceover/vo_t2_build.ogg": 19786,
  "assets/voiceover/vo_t2_built.ogg": 18350,
  "assets/voiceover/vo_t2_cant_o.ogg": 37646,
  "assets/voiceover/vo_t2_intro.ogg": 15988,
  "assets/voiceover/vo_t2_left_h.ogg": 7532,
  "assets/voiceover/vo_t2_left_o.ogg": 7941,
  "assets/voiceover/vo_t2_left_t.ogg": 8505,
  "assets/voiceover/vo_t2_now_o.ogg": 10127,
  "assets/voiceover/vo_t2_rm_h.ogg": 9413,
  "assets/voiceover/vo_t2_rm_o.ogg": 12286,
  "assets/voiceover/vo_t2_rm_t.ogg": 10601,
  "assets/voiceover/vo_t2_sub.ogg": 15938,
  "assets/voiceover/vo_t2_tap_t.ogg": 14567,
  "assets/voiceover/vo_t2_task.ogg": 25679,
  "assets/voiceover/vo_t2_total.ogg": 38976,
  "assets/voiceover/vo_t3_build.ogg": 22718,
  "assets/voiceover/vo_t3_built.ogg": 19550,
  "assets/voiceover/vo_t3_cant_t.ogg": 21532,
  "assets/voiceover/vo_t3_intro.ogg": 17252,
  "assets/voiceover/vo_t3_left_h.ogg": 7632,
  "assets/voiceover/vo_t3_left_o.ogg": 8258,
  "assets/voiceover/vo_t3_left_t.ogg": 7464,
  "assets/voiceover/vo_t3_now_t.ogg": 9644,
  "assets/voiceover/vo_t3_opened_t.ogg": 14184,
  "assets/voiceover/vo_t3_rm_h.ogg": 11481,
  "assets/voiceover/vo_t3_rm_o.ogg": 20794,
  "assets/voiceover/vo_t3_rm_t.ogg": 12152,
  "assets/voiceover/vo_t3_sub.ogg": 16716,
  "assets/voiceover/vo_t3_tap_h.ogg": 15902,
  "assets/voiceover/vo_t3_task.ogg": 21708,
  "assets/voiceover/vo_t3_total.ogg": 39581,
  "assets/voiceover/vo_vs_ask.ogg": 11638,
  "assets/voiceover/vo_vs_go_h.ogg": 6785,
  "assets/voiceover/vo_vs_go_t.ogg": 8258,
  "assets/voiceover/vo_vs_wr1.ogg": 10493,
  "assets/voiceover/vo_vs_wr3_digit.ogg": 7903,
  "assets/voiceover/vo_wa1_h.ogg": 12035,
  "assets/voiceover/vo_wa1_o.ogg": 12004,
  "assets/voiceover/vo_wa1_t.ogg": 12485,
  "assets/voiceover/vo_zero_h.ogg": 15860
};
/* @asset-sizes:end */
/* (round 12, point 1) a Codex picture once it ships (listed in ASSET_SIZES - codex.md), else null: the drawn stand-in stays */
const codexArt = n =>{ const f = "assets/codex/" + n + ".webp"; return Object.prototype.hasOwnProperty.call(ASSET_SIZES, f) ? f : null; };
/* (MT03A01_L02_S07 round 37, point 7: "the option's number is appearing first then battery image shows which is bug") a picture a
   stylesheet shows (a background) is only fetched when its element first needs it - the cards' numbers came up on their own and the
   power cell a moment later. pvWarm: the files fetched and decoded ahead (the same URLs the stylesheet uses); resolves when they
   are, or after ms at the most (never holds a page up) */
const pvWarm = (function(){ const got = {};
  const one = f => got[f] || (got[f] = new Promise(r =>{ const im = new Image(); im.decoding = "async";
    im.onload = ()=> (im.decode ? im.decode() : Promise.resolve()).then(r, r); im.onerror = r; im.src = f; }));
  return (files, ms)=> Promise.race([Promise.all(files.filter(Boolean).map(one)), new Promise(r => setTimeout(r, ms || 1500))]);
})();
const Assets = (function(){
  const CRIT = -3, GATE = -2, UI = -1, REST = 999;
  const CONCURRENCY = 5, STALL_MS = 15000, CAP_MS = 90000, CRIT_CAP_MS = 20000;
  let q; try{ q = new URLSearchParams(location.search); }catch(e){ q = { has: ()=> false }; }
  const OFF = q.has("noprefetch");
  const HTTP = /^https?:$/.test(location.protocol);           // file:// can't fetch(): every element loads its own file there
  const items = new Map(), perSlide = [], blobs = new Map(), urls = new Map(), pendingWaits = new Set();
  let seq = 0, active = 0, started = false, hold = false;
  const A = (CARD.assets || {});
  const known = src => Object.prototype.hasOwnProperty.call(ASSET_SIZES, src);
  const vo = id => (A.audio && typeof A.audio[id] === "string" && A.audio[id].indexOf("assets/") === 0) ? A.audio[id]
                                                                                                      : "assets/voiceover/" + id + "." + AUDIO_EXT;
  const art = f => "assets/" + (ANIM_ASSETS.indexOf(f) >= 0 ? "gif/" : "") + f;
  const TYPES = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", ogg: "audio/ogg", woff2: "font/woff2" };
  const typeOf = src => TYPES[(src.split("?")[0].split(".").pop() || "").toLowerCase()] || "";
  /* a font file is "in" once the face is ready to draw too (fetched bytes + document.fonts.load: no swap later) */
  const faceOf = src =>{ const m = /baloo2-(\d+)\.woff2$/.exec(src); return m ? m[1] + " 1em 'Baloo 2'" : null; };
  function add(src, tag){
    if(!src || !known(src)) return null;                       // not shipped: never requested (no 404s)
    let it = items.get(src);
    if(it){ if(tag < it.tag) it.tag = tag; return it; }
    it = { src: src, tag: tag, n: seq++, st: 0, size: ASSET_SIZES[src] || 1, cbs: [] };   // st: 0 queued, 1 loading, 2 in
    items.set(src, it); return it;
  }
  function ready(){ if(OFF) return true; if(!items.size) return false; for(const it of items.values()) if(it.st !== 2) return false; return true; }
  function finish(it){
    if(it.st === 2) return;
    if(it.st === 1) active--;
    it.st = 2;
    /* an <img data-src> in index.html that only needs its picture later gets it now (it used to start downloading
       with the page, ahead of the landing's own files) */
    document.querySelectorAll('img[data-src="' + it.src + '"]').forEach(im =>{ im.src = it.src; im.removeAttribute("data-src"); });
    it.cbs.splice(0).forEach(f =>{ try{ f(); }catch(e){} });
    pump();
  }
  function load(it){
    it.st = 1; active++;
    if(!HTTP){ finish(it); return; }
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    let stallT = 0, capT = 0, over = false;
    const end = blob =>{
      if(over) return; over = true; clearTimeout(stallT); clearTimeout(capT);
      if(blob) blobs.set(it.src, blob);
      const face = faceOf(it.src);
      if(!face || !document.fonts || !document.fonts.load) return finish(it);
      const t = setTimeout(()=> finish(it), 3000);
      document.fonts.load(face).then(()=>{ clearTimeout(t); finish(it); }, ()=>{ clearTimeout(t); finish(it); });
    };
    const abort = ()=>{ try{ if(ctl) ctl.abort(); }catch(e){} end(null); };   // stalled / too long: counts as done
    const arm = ()=>{ clearTimeout(stallT); stallT = setTimeout(abort, STALL_MS); };
    capT = setTimeout(abort, it.tag <= CRIT ? CRIT_CAP_MS : CAP_MS); arm();
    /* (user 2026-12-11: "in live version its playing the old generic VOs") a re-recorded clip keeps its name, so a browser
       that had the old one kept playing it from its cache (assets were cached a day, then up to a week while revalidating).
       "no-cache": every file is checked with the server on each load - an unchanged one is a 304 (no download), a changed
       one comes fresh, and the browser's cache is updated with it too */
    fetch(it.src, ctl ? { signal: ctl.signal, cache: "no-cache" } : { cache: "no-cache" }).then(r =>{
      if(!r.ok) throw new Error("HTTP " + r.status);
      const len = +r.headers.get("content-length");
      if(len > 0 && !r.headers.get("content-encoding")) it.size = len;
      const type = typeOf(it.src) || r.headers.get("content-type") || "";
      if(!r.body || !r.body.getReader) return r.blob().then(b => new Blob([b], { type: type }));
      const rd = r.body.getReader(), parts = [];
      const next = ()=> rd.read().then(c =>{
        if(c.done) return new Blob(parts, { type: type });
        parts.push(c.value); arm();
        return next();
      });
      return next();
    }).then(end, ()=> end(null));
  }
  function pump(){
    if(OFF || !started) return;
    let crit = false;
    for(const it of items.values()) if(it.tag <= CRIT && it.st !== 2){ crit = true; break; }
    /* the landing's files (CRIT) and anything a waiting slide asked for (GATE) by tag; the rest smallest first */
    const rank = it => it.tag <= GATE ? it.tag : 0;
    while(active < CONCURRENCY){
      let best = null;
      for(const it of items.values())
        if(it.st === 0 && (!best || rank(it) < rank(best) || (rank(it) === rank(best) && (it.size < best.size || (it.size === best.size && it.n < best.n))))) best = it;
      if(!best || ((crit || hold) && best.tag > CRIT)) return;   // the landing's own files have the line to themselves
      load(best);
    }
  }
  function whenDone(srcs, cb){
    const pend = srcs.map(s => items.get(s)).filter(it => it && it.st !== 2);
    let left = pend.length;
    if(!left){ cb(); return; }
    pend.forEach(it => it.cbs.push(()=>{ if(--left === 0) cb(); }));
  }
  /* the engine art a slide's KIND draws, which its card data does not name: the blocks, the people, the end screen */
  function slideArt(s){
    const d = s.data || {}, out = [], img = f => out.push("assets/" + f + "." + IMG_EXT);
    if(s.type !== "CELEBRATION"){ img("pv_rod11"); img("pv_cube10"); out.push("assets/nudge_hand_new.svg"); }
    [].concat(...(d.people || []).map(p => p.who), ...(d.total ? [d.total.who] : [])).forEach(w => out.push(pvChar(w)));
    (d.count_clips || []).forEach(id => out.push(vo(id)));
    if(s.type === "ADD_GAME"){ ["green", "gold"].forEach(k => out.push("assets/game-build-unit-" + k + ".svg")); out.push("assets/game_meadow_overhead.svg"); img("game_meadow"); (d.kids || []).forEach(k => [pvChar(k.who), pvChar(k.who, true), pvChar(k.who, "cheer"), pvChar(k.who, "side")].forEach(f => f && out.push(f))); }
    if(s.type === "CELEBRATION"){ img("end_screen"); out.push(art("sw_lg_celebrating_anim.webp")); out.push(vo("sfx_celebrate"));
      ["cel_jump","cel_talk","cel_idle","rest","laugh"].forEach(k=>out.push("assets/swifty/"+k+".webp")); out.push("assets/sfx/sfx_swifty_giggle.ogg"); }
    /* (round 13) Codex's rocket and can (P4-P6), the bot's shell and power cells (its pages) - only those that exist */
    if(s.type === "HTO_ROCKET") ["rk_rocket", "rk_rocket_lit", "rk_can", "rk_can_ok"].forEach(n =>{ const f = codexArt(n); if(f) out.push(f); });
    if(d.bot || s.type === "HTO_VFIX")   // (round 15: + the bot's parts; G4's bot too)
      ["vb_body", "vb_cell", "vb_cell_ok", "vb_jet", "vb_arm", "vb_antenna", "vb_antenna_on", "vb_slot", "vb_screen", "vb_screen_on", "vb_meter"]
        .forEach(n =>{ const f = codexArt(n); if(f) out.push(f); });
    /* The story scene uses optional images named in code, not in the card. */
    if(s.type === "HTO_VSUB" && s.audio && s.audio.story)
      ["ts_shop", "ts_bag", "ts_teddy", "ts_ball", "ts_block", "ts_car"]
        .forEach(n =>{ const f = codexArt(n); if(f) out.push(f); });
    if(s.phase === "tutorial" && s.type !== "CELEBRATION") img("start_mascot");      // the tutorial card's Swiftie
    if(/^HTO_/.test(s.type)) img("pv_flat_matched");                                        // the hundreds (build 4: the softer-edged flat)
    if(s.type === "HTO_PICK" && ["expand","sentence"].includes(d.mode))
      ["number_machine_body","number_funnel_blue","number_funnel_green","number_funnel_amber","number_gear"].forEach(f=>out.push("assets/number_machine/"+f+".webp"));
    if(s.type === "HTO_SWEETS"){                                                       // (build 6) the sweet factory: wall, belt, machine, sweets, Swiftie
      ["bg_front", "bubble", "sf_machine", "sf_machine_inside", "sf_pole", "belt_slat", "belt_roller", "belt_leg", "sweet_hundred_baked", "sweet_ten_horizontal", "sweet_ten_vertical", "mithai_one",
       "box4_back", "box5_insert", "box3_front", "box2_lid", "box2_ribbon", "gift_icon", "order_ticket",
       "sw_front", "sw_front_talk1", "sw_front_talk2", "sw_stand", "sw_stand_talk1", "sw_stand_talk2", "sw_wave", "sw_wave_talk1", "sw_wave_talk2", "sw_peek", "sw_walk1", "sw_walk2", "sw_walk3", "sw_walk4", "sw_cheer"]
        .forEach(f => out.push("assets/game/" + f + "." + IMG_EXT));
      out.push("assets/nudge_hand_new.svg"); }
    if(s.type === "HTO_ORDERS"){                                                       // (build 4) the game's own art: Swiftie, his heads, the candies
      ["bg_front", "machine_front", "bubble", "bg_top", "belt_top", "belt_moving", "machine_top", "candy_h", "candy_t", "candy_o", "candy_tray"].forEach(f => out.push("assets/game/" + f + "." + IMG_EXT));
      ["sw_head_talking", "sw_head_tryagain", "sw_head_celebrate", "sw_head_hint"].forEach(img);
      out.push(art("new_landing_swiftee_anim.webp"), art("sw_lg_celebrating_anim.webp"), art("peeking_talk_up.webp"), "assets/nudge_hand_new.svg"); }
    return out;
  }
  const PEEK = art("peeking_talk_up.webp");
  const FONTS = ["assets/fonts/baloo2-800.woff2", "assets/fonts/baloo2-700.woff2", "assets/fonts/baloo2-600.woff2"];
  function gateFiles(phase){ return [PEEK, vo(PHASE_GATE_VO[phase])].filter(Boolean); }
  function init(){
    if(items.size) return;
    /* CRIT: the landing - what the boot loader waits for */
    /* the cover: its room (or, round 9, the Codex scene) and the two children */
    const BRK = !!(CARD.landing_hero && CARD.landing_hero.kind === "hto_break");   // (round 9: its own scene once Codex has made it)
    const WRT = !!(CARD.landing_hero && CARD.landing_hero.kind === "hto_write");   // (round 12: the chalkboard - no room, no children)
    const COVER = WRT ? (Object.prototype.hasOwnProperty.call(ASSET_SIZES, "assets/codex/cover_board.webp") ? ["codex/cover_board.webp"] : [])   // (round 20, point 3: no boy)
                : [BRK && Object.prototype.hasOwnProperty.call(ASSET_SIZES, "assets/codex/cover_scene.webp") ? "codex/cover_scene.webp" : "cover25/room.webp",
                   "cover25/girl.webp", "cover25/boy.webp"];
    [...COVER, "startnew_bg_plain.webp", "start_card.webp", "bg_landing_game.webp", "pv_rod11.webp", "pv_cube4.webp", "pv_cube10.webp", "pv_flat_matched.webp",
     "btn-play-round-waiting.svg", "btn-play-round.svg", "bgdeco_star.svg", "bgdeco_star_o.svg", "bgdeco_spark.svg",
     ...((CARD.landing_hero && CARD.landing_hero.people) || []).map(w => (pvChar(w, true) || pvChar(w)).slice(7)),
     ...PVLanding.files(CARD.landing_hero)].forEach(f => add("assets/" + f, CRIT));
    add(art("new_landing_swiftee_anim.webp"), CRIT);                                // Swiftee's wave (sgMascotPlayer reads its Blob)
    add(FONTS[0], CRIT);                                                            // the title's weight; the others next
    add(vo("vo_landing"), CRIT);
    /* each slide, in lesson order: whenSlide's lists */
    const ids = Object.keys(A.audio || {});
    (CARD.slides || []).forEach((s, i)=>{
      const t = JSON.stringify(s), list = FONTS.slice();                            // (every slide: no text in a fallback face)
      (t.match(/assets\/[\w\/.\-]+\.(?:webp|png|svg|jpg|gif|ogg|mp3)/g) || []).forEach(src => list.push(src));
      ids.forEach(k =>{ if(t.indexOf('"' + k + '"') >= 0) list.push(vo(k)); });
      slideArt(s).forEach(src => list.push(src));
      const prev = CARD.slides[i - 1];
      if(PHASE_GATE_TITLE[s.phase] && (!prev || prev.phase !== s.phase)) gateFiles(s.phase).forEach(src => list.push(src));
      perSlide[i] = [...new Set(list)].filter(known);
      perSlide[i].forEach(src => add(src, i));
    });
    ["hint","tryagain","celebrate"].forEach(k=>add("assets/gif/sw_head_"+k+"_anim.webp", UI));
    ["talking","hint","tryagain","celebrate"].forEach(k=>add("assets/sw_head_"+k+".webp", UI));
    /* ...and EVERY other shipped file: the bar reaches 100% only when the whole lesson is local */
    Object.keys(ASSET_SIZES).forEach(src => add(src, REST));
  }
  /* the spinner: a slide that is still waiting for its own files */
  let waiting = 0;
  function spin(on){
    let el = document.getElementById("assetWait");
    if(!el){ el = document.createElement("div"); el.id = "assetWait"; el.className = "asset-wait"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
    waiting = Math.max(0, waiting + (on ? 1 : -1));
    el.classList.toggle("show", waiting > 0);
  }
  function whenSlide(i, cb, phase){
    if(OFF || !perSlide[i]){ cb(); return; }
    const srcs = perSlide[i].concat(phase ? gateFiles(phase) : []);
    const pend = srcs.filter(s =>{ const it = items.get(s); return it && it.st !== 2; });
    if(!pend.length){ cb(); return; }
    pend.forEach(s =>{ const it = items.get(s); if(it.st === 0 && it.tag > GATE) it.tag = GATE; });   // jump the queue
    start();
    let fired = false, spun = false;
    const t0 = setTimeout(()=>{ if(!fired){ spun = true; spin(true); } }, 300);
    const cancel = ()=>{ if(fired) return; fired = true; clearTimeout(t0); clearTimeout(t1); if(spun) spin(false); pendingWaits.delete(cancel); };
    const go = ()=>{ if(fired) return; fired = true; clearTimeout(t0); clearTimeout(t1); if(spun) spin(false); pendingWaits.delete(cancel); cb(); };
    const t1 = setTimeout(go, 8000);
    pendingWaits.add(cancel);
    whenDone(pend, go);
    return cancel;
  }
  function start(){ if(!started){ started = true; init(); } pump(); }
  /* critical(extra, cb): cb once the landing's own files are in, and the extra promise (Swiftee's wave) has settled */
  function critical(extra, cb){
    init(); hold = true; start();
    const crit = [...items.values()].filter(it => it.tag <= CRIT).map(it => it.src);
    let left = 2; const one = ()=>{ if(--left === 0) release(); };
    const release = ()=>{ if(!hold) return; hold = false; pump(); cb(); };
    whenDone(crit, one);
    if(extra && extra.then) extra.then(one, one); else one();
    setTimeout(release, 10000);                                  // (the boot loader's own watchdog lifts it then too)
  }
  /* blobOf(src): a promise of the file's Blob (null when it could not be fetched) - sgMascotPlayer's one download */
  function blobOf(src){
    return new Promise(res =>{
      if(!HTTP || !known(src)) return res(null);
      init(); const it = items.get(src);
      const give = ()=> res(blobs.get(src) || null);
      if(!it || it.st === 2) give(); else it.cbs.push(give);
    });
  }
  /* url(src): one shared blob: URL of a fetched file, else the file's own path */
  function url(src){
    if(!blobs.has(src)) return src;
    if(!urls.has(src)) urls.set(src, URL.createObjectURL(blobs.get(src)));
    return urls.get(src);
  }
  /* a fresh blob: URL of a fetched animation (it plays from frame 0), else the file with a cache-bust (file://) */
  function fresh(src){ const b = blobs.get(src); return b ? URL.createObjectURL(b) : src + "?r=" + Date.now(); }
  /* ---- blob: swap: an <img>/<audio>/<video> given a fetched file's path shows the local copy instead. Only at the
     moment it is given the path (never a picture already on screen: no flash), and not on the landing card, whose
     pencil rules match its src. data-asset keeps the path (srcOf). A blob: URL that errors goes back, once, to the
     file's own URL (and a playing clip resumes). */
  function swap(el){
    if(!el || el._noBlob || !el.getAttribute) return;
    const s = el.getAttribute("src");
    if(!s || !blobs.has(s) || (el.closest && el.closest("#startGate"))) return;
    el.setAttribute("data-asset", s);
    if(!el._blobFallback){
      el._blobFallback = true;
      el.addEventListener("error", function onErr(){
        if(!/^blob:/.test(el.getAttribute("src") || "")) return;
        el.removeEventListener("error", onErr); el._noBlob = true;
        const playing = el.tagName !== "IMG" && el._wantPlay;
        el.setAttribute("src", el.getAttribute("data-asset"));
        if(playing && el.play) el.play().catch(()=>{});
      });
      if(el.tagName !== "IMG"){ el.addEventListener("play", ()=>{ el._wantPlay = true; }); el.addEventListener("pause", ()=>{ el._wantPlay = false; }); }
    }
    el.setAttribute("src", url(s));
  }
  const SWAP_SEL = "img[src],audio[src],video[src],source[src]";
  if(HTTP && !OFF && typeof MutationObserver === "function"){
    new MutationObserver(recs =>{
      for(const r of recs){
        if(r.type === "attributes"){ if(r.target.matches && r.target.matches(SWAP_SEL)) swap(r.target); continue; }
        r.addedNodes.forEach(n =>{
          if(n.nodeType !== 1) return;
          if(n.matches(SWAP_SEL)) swap(n);
          if(n.firstElementChild) n.querySelectorAll(SWAP_SEL).forEach(swap);
        });
      }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src"] });
  }
  return { CRIT: CRIT, GATE: GATE, UI: UI, REST: REST, start: start, critical: critical, whenSlide: whenSlide, cancelWaits(){ [...pendingWaits].forEach(cancel=>cancel()); },
           ready: ready, blob: src => blobs.get(src) || null, blobOf: blobOf, url: url, fresh: fresh };
})();
/* (user 2026-12-09: "why machine's assets are not loading in live version") a picture whose file fails - a stale cached "not found"
   of its path, kept by the browser / CDN from before the file shipped (vercel.json lets /assets/ be kept a day) - asks again,
   twice, at a fresh address no cache holds. Any <img> in the page; a blob: copy's own fallback (Assets.swap) goes first */
document.addEventListener("error", e =>{
  const im = e.target; if(!im || im.tagName !== "IMG") return;
  const now = im.getAttribute("src") || ""; if(!now || /^(blob|data):/.test(now)) return;
  const path = im._retryPath || (im._retryPath = now.split("?")[0]), n = im._retries = (im._retries || 0) + 1;
  if(n > 2 || !/^assets\//.test(path)) return;
  setTimeout(()=>{ if(im.isConnected && (im.getAttribute("src") || "").split("?")[0] === path) im.setAttribute("src", path + "?r=" + Date.now() + n); }, 150 * n);
}, true);
/* srcOf(el): the file an element shows - its path, even while it plays a blob: URL of it (Assets) */
function srcOf(el){ return el ? (el.getAttribute("data-asset") || el.getAttribute("src") || "") : ""; }

/* ---------- 15. BOOT ---------- */
function boot(){
  /* [14] activity_launched - once, at mount */
  try{ XAPI.once("activity_launched", { skill_code: CARD.skill_code, title: (CARD.title&&CARD.title.en)||"" }); }catch(e){}
  // god-mode visual theme (opt-in via CARD.theme) — warms the whole stage; scoped CSS under .thm-*
  if(CARD.theme) $("stage").classList.add("thm-" + CARD.theme);
  // banner title = skill name only (strip "(भाग…)" and the ": letters" list)
  $("sgTitle").textContent = (CARD.title.hi || "").split(/[:：(]/)[0].trim();
  // VISUAL-FIRST landing hero: SHOW the concept (shapes row / a finger-hand / an image), not just the title text
  (function(){ const hero = CARD.landing_hero, el = $("sgHero"); if(!hero || !el) return;
    if(hero.kind === "concept_strip"){
      // r4/#2: each cell is a .sg-acell (keeps the staggered fingerPop pop-in) wrapping a visual example.
      el.innerHTML = (hero.cells || []).map(c => `<div class="sg-acell">${conceptTileHTML(c)}</div>`).join("");
      /* HI01 PARITY: the early `return` here kept MTG's own landing type scale - 60px title and a
         150px content margin - by skipping the .compact / .has-hero classes every other hero kind
         adds. That is the whole remaining title-size and spacing gap against HI01, which runs the
         42px compact title and a 120px has-hero margin. Falling through instead of returning. */
    }
    if(hero.kind === "shapes" && typeof shapeSVG === "function")
      el.innerHTML = (hero.shapes||[]).map(s=> shapeSVG(s.shape, {color:s.color, size:104, rotate:s.rotate||0})).join("");
    else if(hero.kind === "count"){
      // counting game: preview the WHOLE 1..n sequence — a row of hands (1,2,3…), each with its Arabic numeral
      const hi = Math.min(Math.max(parseInt(hero.n,10)||3, 1), 5);   // clamp to available hand art (1..5)
      let cells = "";
      for(let i=1;i<=hi;i++){
        cells += `<div class="sg-hand-cell">${fingerCount(i, "sg-hand")}<span class="sg-hand-num">${devNumeral(i)}</span></div>`;
      }
      el.innerHTML = cells;
    }
    else if(hero.kind === "image") el.innerHTML = `<img src="${hero.src}" alt="">`;
    else if(hero.kind === "pv_story" || hero.kind === "pv_eq") el.innerHTML = PVLanding.html(hero);   // [landing pv]
    /* MTG2A01_L04_S01: the deck's page 1 shows "20 − 10 = ?" - a small equation pill over the sibling's castle scene
       (landing_hero.eq: [a, op, b]); it pops in with the greeting, before the children arrive */
    if(hero.kind === "pv_story" && hero.eq && el.innerHTML){ const sg = el.querySelector("#sgp");
      const n = (v, c)=> '<span class="sgq-n ' + (c || "") + '">' + v + '</span>', o = t => '<span class="sgq-op">' + t + '</span>';
      if(sg) sg.insertAdjacentHTML("afterbegin", '<div class="sgq">' + n(hero.eq[0]) + o(hero.eq[1]) + n(hero.eq[2]) + o("=") + n("?", "sgq-q") + '</div>');  const ct = el.closest(".sg-content"); if(ct) ct.classList.add("has-eq"); }
    if(el.innerHTML){ el.classList.add("show"); $("sgTitle").classList.add("compact");
      const c = el.closest && el.closest(".sg-content"); if(c){ c.classList.add("has-hero");
        // SME (S01 review deck): landing reads TITLE first, image BELOW it, image smaller.
        if(hero.title_first) c.classList.add("title-first"); } }
  })();

  // ----- landing-screen welcome VO (lead review) -----
  // A warm greeting on the title screen. Autoplay is often blocked before a gesture, so we also
  // (a) expose a pulsing 🔊 "listen" button, and (b) fire it on the first pointer-down. The whole
  // greeting lives HERE now (not on slide 0), which also kills the old overlap glitch where the
  // landing VO and slide-0 VO could talk over each other.
  const landSrc = (CARD.assets && CARD.assets.audio && CARD.assets.audio["vo_landing"]) || ("assets/voiceover/vo_landing." + AUDIO_EXT);
  /* ---- PLAY BUTTON WAITS FOR THE GREETING, THEN POPS (as HI02H11_L01_S01, the reference game) ----
     While the landing greeting speaks, the play button is shown but DISABLED in its grey waiting art
     (btn-play-blob-waiting.svg) - a bright button that ignores taps reads as broken. When the greeting
     ENDS it swaps to the gold art with a one-shot pop + gold ring (.sg-pop), and becomes tappable.
     If the child then does nothing for 5s it starts the strong idle pulse (.idle-pulse, the reference's
     sgBtnPulseStrong); any tap on the landing restarts that 5s timer.
     "Heard" means the clip really played to its end (voEl.ended). When the browser BLOCKS autoplay the
     button stays grey and the child's first tap - anywhere, the grey button included - starts the
     greeting, so the pop still lands exactly when the greeting ends. Never strands the child: an 18s
     watchdog releases the button even if the greeting never reports back at all.
     NB the waiting state is .sg-waiting + aria-disabled, NOT the disabled attribute - a disabled
     button swallows the tap that has to start a blocked greeting. */
  let _greetingHeard = false, _startIdleT = 0, _startWatchT = 0, _starting = false;
  document.addEventListener("lesson-navigation", ()=>{ _starting = false; clearTimeout(_startIdleT); clearTimeout(_startWatchT); });
  const onLandingNow = ()=> { const g = $("startGate"); return g && !g.classList.contains("hidden"); };
  const startWaiting = ()=>{ const b = $("sgBtn"); return !b || b.classList.contains("sg-waiting"); };
  const disarmStartPulse = ()=>{ clearTimeout(_startIdleT); _startIdleT = 0; const b = $("sgBtn"); if(b) b.classList.remove("idle-pulse"); };
  const armStartPulse = ()=>{
    disarmStartPulse();
    /* QA checklist 2026-10-05: "the Play button pulsates immediately after the VO is complete" - it starts pulsing as
       its one-shot pop settles (was: only after 5s untouched) */
    _startIdleT = setTimeout(()=>{ const b = $("sgBtn"); if(b && !startWaiting() && onLandingNow()) b.classList.add("idle-pulse"); }, 600);
  };
  const setStartBtnReady = (ready)=>{
    const b = $("sgBtn"); if(!b) return;
    const img = b.querySelector("img");
    const was = !startWaiting();
    b.disabled = false;
    b.classList.toggle("sg-waiting", !ready);
    b.setAttribute("aria-disabled", ready ? "false" : "true");
    if(img) img.src = ready ? "assets/btn-play-round.svg" : "assets/btn-play-round-waiting.svg";   // HI02H11_L01_S01's round play button (review 2026-10-06)
    if(!ready){ disarmStartPulse(); b.classList.remove("sg-pop"); return; }
    b.classList.add("sg-shown");   // (user 2026-11-20, as File6 / File4: once it has been shown it stays on screen - a replay greys it)
    if(!was){ b.classList.remove("sg-pop"); void b.offsetWidth; b.classList.add("sg-pop");
      setTimeout(()=> b.classList.remove("sg-pop"), 900); }
    armStartPulse();
  };
  setStartBtnReady(false);   // grey + disabled from first paint, until the greeting has been heard
  /* [landing intro] the gold pop waits for the whole intro too (title words -> cubes -> lines, "sg-intro-done"),
     so the button is the LAST thing to arrive (review 2026-09-29). The 18s watchdog still forces it - never stranded. */
  let _releasePending = false;
  /* (user 2026-12-08, build 16: «once all blocks formation complete make it static as then play button appears») where the
     block-building cover is on the card, the button also waits for its formation to finish ("sg-cover-built") */
  const coverBuilding = ()=> !!document.querySelector(".cb-scene") && !window.__sgCoverBuilt;
  const releaseStart = (force)=>{ if(!force && (!window.__sgIntroDone || coverBuilding())){ _releasePending = true; return; }
    clearTimeout(_startWatchT); _releasePending = false; if(onLandingNow()) setStartBtnReady(true); };
  document.addEventListener("sg-intro-done", ()=>{ if(_releasePending) releaseStart(); });
  document.addEventListener("sg-cover-built", ()=>{ if(_releasePending) releaseStart(); });
  const playLanding = ()=>{
    if(!onLandingNow()) return;
    document.dispatchEvent(new Event("sg-greeting-start"));                  // (the cube row's watchdog counts from here)
    clearTimeout(_startWatchT); _startWatchT = setTimeout(()=> releaseStart(true), 18000);   // watchdog (forces it; 18s: the intro now starts on "आज", ends ~13.5s)
    /* released only when the greeting was really heard; a blocked/failed start leaves it grey for the
       child's first tap (or the watchdog) */
    /* review 2026-10-05: "why is the sound box getting disabled - this should not happen anywhere in the game": the
       speaker is never greyed out (the QA checklist's disabled-while-the-greeting-speaks state is gone). A tap while the
       greeting is still playing is ignored, as on every speaker (replayTap), so it never restarts the line mid-way. */
    /* user 2026-11-20 (as File6 / File4 MTG204_L01_S01, its round 26): a replay of the greeting from the speaker turns the play button
       into the grey disabled disc (on screen, no tap, no pulse) until the line ends; then it is live again */
    if(_greetingHeard) setStartBtnReady(false);
    play(landSrc, ()=>{ if(voEl.ended){ _greetingHeard = true; releaseStart(); } });
  };
  // any tap on the landing restarts the 5s idle timer (only once the button is live)
  window.addEventListener("pointerdown", ()=>{ if(onLandingNow() && !startWaiting()) armStartPulse(); }, true);
  const sgVo = $("sgVo"); if(sgVo) sgVo.onclick = (e)=>{ e.stopPropagation();
    if(replayTap(null, "landing_chip")) playLanding(); };   // [QA 11] the landing chip reports audio_replayed too
  /* Original animated cover clip; decode its original frames when supported. */
  const sgMascotPlayer = (()=>{
    const img = document.querySelector(".sg-mascot");
    if(!img) return null;
    const url = img.getAttribute("data-src") || (img.getAttribute("src") || "").split("?")[0], TYPE = "image/webp";
    let dec = null, count = 0, first = null, ok = false, dead = false, blob = null, blobUrl = "", pending = true;
    const shown = ()=> new Promise(res =>{
      if(img.complete && img.naturalWidth) return res();
      img.onload = ()=> res(); img.onerror = ()=>{ img.style.display = "none"; res(); };
    });
    const show = src =>{ img.removeAttribute("data-src"); img.src = src; return shown(); };
    const ready = (async ()=>{                                     // fetch + decode start at once, under the loader
      let buf = null;
      try{ const b = await Assets.blobOf(url); if(b){ blob = new Blob([b], { type: TYPE }); buf = await blob.arrayBuffer(); } }catch(e){}   // the loader's one download (Assets, CRIT)
      if(!buf){ pending = false; return show(url); }
      try{
        if(typeof ImageDecoder !== "undefined" && !(ImageDecoder.isTypeSupported && !(await ImageDecoder.isTypeSupported(TYPE)))){
          dec = new ImageDecoder({ data: buf, type: TYPE });
          await dec.tracks.ready; count = dec.tracks.selectedTrack.frameCount;
          first = (await dec.decode({ frameIndex: 0 })).image;
          ok = count > 0 && !dead;
        }
      }catch(e){ ok = false; }
      pending = false;
      if(!ok) return show(blobUrl = URL.createObjectURL(blob));
    })().catch(()=>{ ok = false; pending = false; });
    function start(){                                              // the loader lifting; false = keep the <img>
      if(!ok || !img.isConnected){ dead = true; return false; }
      try {
        const r = img.getBoundingClientRect(), W = Math.max(1, Math.round(r.width * (window.devicePixelRatio || 1)));
        const H = Math.max(1, Math.round(W * first.displayHeight / first.displayWidth));
        const cv = document.createElement("canvas"); cv.className = img.className; cv.dataset.legacyAnimation = "wave"; cv.width = W; cv.height = H;
        cv.setAttribute("role", "img"); cv.setAttribute("aria-label", img.getAttribute("alt") || "");
        const ctx = cv.getContext("2d"); ctx.imageSmoothingQuality = "high";
        const draw = f => { ctx.clearRect(0, 0, W, H); ctx.drawImage(f, 0, 0, W, H); };   // one task: never shown half-drawn
        draw(first); img.replaceWith(cv);
        let i = 0, cur = first, due = performance.now() + (cur.duration || 90000) / 1000;   // VideoFrame.duration is in us
        let next = count > 1 ? dec.decode({ frameIndex: 1 }) : null;
        const step = async ()=>{
          if(!next){ cur.close(); dec.close(); return; }             // plays once: the last frame stays drawn
          let n; try { n = (await next).image; } catch(e){ return; }  // a failed decode: the frame on show simply stays
          const wait = due - performance.now();
          if(wait > 1) await new Promise(res => setTimeout(res, wait));
          draw(n); cur.close(); cur = n; i++;
          due = Math.max(due, performance.now() - 30) + (n.duration || 90000) / 1000;
          next = i + 1 < count ? dec.decode({ frameIndex: i + 1 }) : null;   // decoded while this one is on show
          step();
        };
        step();
        return true;
      } catch(e){ dead = true; return false; }
    }
    /* the plain <img>: the wave from frame 0 again - a fresh blob: URL of the same bytes (file://: a cache-bust of the
       local file). Still downloading (the watchdog lifted the loader first): it shows from frame 0 when it lands. */
    function restart(){
      if(!img.isConnected || pending) return;
      const old = blobUrl;
      if(blob){ img.src = blobUrl = URL.createObjectURL(blob); if(old) URL.revokeObjectURL(old); }
      else img.src = url + "?r=" + Date.now();
    }
    return { start, restart, ready };
  })();
  // ---- [engine JS] r4/P2 boot loader: the loader until the LANDING's own files are in (Assets: CRIT + Swiftee's wave),
  // then it dismisses ITSELF into the landing (NO tap gate) - the rest of the lesson keeps loading behind the landing.
  // A 10s watchdog never strands the child; .done dedups the two. The same handler adds body.loaded (unblocks the
  // concept-strip stagger) and fires the landing VO. play() absorbs an autoplay block; the pulsing 🔊 chip is the fallback.
  // ===== QA CHECKLIST [02]: PRELOAD BEFORE THE START SCREEN - since 2026-10-01 only what the START SCREEN shows. It
  // used to be every image and clip of the lesson ([loading], Assets); each slide now waits for its own files instead
  // (mountSlide), so art and VO still never pop in mid-lesson. A FAILED ASSET COUNTS AS DONE: a 404 never strands. ----
  /* User fix 2026-10-28 ("bring back the loader"): the loader shows at least BL_MIN_MS (the cover's files are small, so
     it used to flash for ~0.4s), then lifts into the cover by itself - no button of its own (user: "I don't need 2 play
     buttons"). Where the browser refuses sound before a tap (the live site), a tap anywhere on the cover starts it. */
  const BL_MIN_MS = 1500;
  (function(){
    const bl = $("bootLoader");
    if(!bl){ document.body.classList.add("loaded"); playLanding(); Assets.start(); return; }
    let settled = false;
    const ready = ()=>{
      if(settled) return;                          // the files + the watchdog both land here → dedup
      settled = true;
      setTimeout(lift, Math.max(0, BL_MIN_MS - performance.now()));
    };
    const lift = ()=>{
      if(bl.classList.contains("done")) return;
      bl.classList.add("done");
      document.body.classList.add("loaded");       // starts the .sg-acell pop chain
      /* [QA 03] the landing wave plays ONCE (the .webp's loop count is 1). It decodes under the loader, so without a
         restart the one wave would be spent before the child sees it: the moment the loader lifts it starts again
         from frame 0 - on the canvas player, or a fresh blob: URL of the same bytes (no second download). */
      if(sgMascotPlayer && !sgMascotPlayer.start()) sgMascotPlayer.restart();
      playLanding();
      setTimeout(()=> bl.remove(), 450);
    };
    Assets.critical(sgMascotPlayer && sgMascotPlayer.ready, ready);
    setTimeout(ready, 10000);   // hard watchdog: never strand the child on the loader
  })();
  // landing VO best-effort on first interaction too (some browsers block autoplay pre-gesture)
  /* ...but not when the greeting has already been heard or is playing now, and never on the play button
     itself - tapping the live gold button used to restart the greeting a split second before its click
     silenced it again. */
  /* (click, not pointerdown: a finger's pointerdown does not count as the tap that lets sound play - on a phone the
     greeting was refused again) */
  window.addEventListener("click", function tapStart(ev){
    if(_greetingHeard || !onLandingNow()){ window.removeEventListener("click", tapStart, true); return; }
    if(ev && ev.target && ev.target.closest && ev.target.closest("#sgBtn, #sgVo, #bootLoader")) return;   // (they start it themselves)
    if(!isPlaying) playLanding(); }, true);   // (any tap until the greeting has really been heard - the live site refuses sound before one)

  $("sgBtn").onclick = ()=>{
    if(startWaiting()){                 // still waiting for the greeting: a tap can only START it
      if(!_greetingHeard && !isPlaying) playLanding();
      return;
    }
    if(_starting) return;  // a second tap while slide 0's files finish loading
    disarmStartPulse(); clearTimeout(_startWatchT);
    stopAudio();          // silence the landing greeting BEFORE slide 0 speaks (no VO overlap)
    sfxPlay();            // QA checklist 2026-10-05: the standard play button SFX
    bgmStart();           // ...and the background music starts on this tap (never before it)
    _ac();                // unlock/resume WebAudio on the start gesture so the first clip never clips
    Screen.fullscreen();  // [responsive] a phone/tablet browser: the whole screen, held in landscape (Android)
    // [engine JS] r4/P1: peek gate into the tutorial. The landing stays visible-and-BLURRED behind the
    // peeking Swiftie + "चलिए शुरू करें"; it hides once the tutorial mounts (in the callback).
    // [loading] the gate's Swiftie and slide 0 are almost always in long before this tap; if not, a spinner holds here.
    _starting = true;
    const startOwner = _mountTok;
    /* (round 26 - File1's lead review 2026-12-14: "the play button should have a sfx" - it has one, but the whoosh, the music and the
       first screen's line started with it and covered it) the Play sound on its own first; the whoosh and the first screen 0.3 s later */
    setTimeout(()=> Assets.whenSlide(0, ()=>{
      if(startOwner !== _mountTok || !onLandingNow()){ _starting = false; return; }
      _gatedPhases.add("tutorial");
      phaseBlurTransition(()=>{
        if(startOwner !== _mountTok || !onLandingNow()) return;
        _starting = false;
        $("startGate").classList.add("hidden");
        document.body.classList.remove("is-start");   // blue bg only on the title screen
        mountSlide(0);
      }, "tutorial");
    }, "tutorial"), 300);
  };

  // tapping आगे clears any pending nav-nudge, and sounds the standard next-button SFX
  $("navBtn").addEventListener("click", ()=>{ clearTimeout(state.navNudgeTimer); stopNudge(); sfxNext(); });
  /* [12][14] QA CHECKLIST: "hint_used event fires on every bulb tap." Each slide
     module rebinds $("hintBtn").onclick with its own `if(state.locked ...) return`
     guard, and only two of those seven handlers ever emitted hint_shown - so most
     bulb taps sent nothing. This capture-phase listener sits ahead of all of them
     and is the single place the verb is raised. */
  $("hintBtn").addEventListener("click", ()=>{
    const sl = CARD.slides[state.idx] || {};
    state.hintUsed = true;
    try{ XAPI.send("hint_used", { slide_id: sl.id, phase: sl.phase, type: sl.type },
                   { attempt: state.attempts }); }catch(e){}
  }, true);
  // [engine JS] r4 dev jump: ?slide=N skips the loader+gate and mounts slide N directly (QA/capture only)
  (function(){
    const j = parseInt(new URLSearchParams(location.search).get("slide"), 10);
    if(isNaN(j)) return;
    const bl = $("bootLoader"); if(bl) bl.remove();
    document.body.classList.add("loaded");
    $("startGate").classList.add("hidden");
    document.body.classList.remove("is-start");
    mountSlide(Math.max(0, Math.min(j, CARD.slides.length - 1)));
  })();
  // when the web font finishes loading, re-centre glyphs (metrics change vs fallback)
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(()=> centerAllGlyphs()); }
  // dev banner if ?dev=1 — show empty initially
  /* [QA 01] ?dev=1 JUMP PANEL. This engine revision shipped the dev BANNER but
     never the slide navigator - HI01 gained it in a later block (its line 7503)
     that MTG predates, which is why ?dev=1 looked like it "did nothing" here.
     buildDevNav() is ported verbatim; ?nav=1 is accepted too, as in HI01. */
  if(new URLSearchParams(location.search).has("dev") || new URLSearchParams(location.search).has("nav")){
    $("devBanner").textContent = "engine ready · slides=" + CARD.slides.length;
    $("devBanner").className = "dev-banner show";
    buildDevNav();
  }
}
/* ===== FLN ANIMATION KIT: core BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion = window.FLNMotion || {};
  M.still = function(){
    try{ return document.documentElement.classList.contains("no-anim") ||
      (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
    catch(_){ return false; }
  };
  M.scale = function(){
    try{ return parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue("--scale")) || 1; }catch(_){ return 1; }
  };
  M.rect = function(r, sw){                    // screen rect -> stage coords (R1/R2)
    var s = M.scale();
    if(document.documentElement.classList.contains("rotated")){
      return { left:(r.top - sw.top)/s, top:(sw.right - r.right)/s, w:r.height/s, h:r.width/s };
    }
    return { left:(r.left - sw.left)/s, top:(r.top - sw.top)/s, w:r.width/s, h:r.height/s };
  };
  M.guard = function(fn){                      // R4
    try{ fn(); }catch(e){ try{ console.warn("[animation-kit]", e && e.message); }catch(_){} }
  };
  var _actx = null;
  M.audio = function(){
    if(window.__devMute) return null;   // dev nav mute
    try{
      var AC = window.AudioContext || window.webkitAudioContext; if(!AC) return null;
      _actx = _actx || new AC();
      if(_actx.state === "suspended") _actx.resume();
      return _actx;
    }catch(_){ return null; }
  };
  M.ready = function(fn){
    if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  };
})();
/* ===== FLN ANIMATION KIT: core END ===== */

/* ===== FLN ANIMATION KIT: sky-drift BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;

  function build(o){
    var sky = typeof o.container === "string" ? document.querySelector(o.container) : o.container;
    if(!sky) return null;
    sky.textContent = "";
    var maxSize = 0, frag = document.createDocumentFragment();

    /* [landing card clear] every lane STARTS just outside the centre card, never behind it.
       The sky and the card share the viewport centre (body flex-centres the stage, the gate
       flex-centres the card), so per lane: distance from centre to where the ray leaves the
       card box (1114x456 design px x --scale) + the element's half-size + a gap, in vmax.
       Before this every star launched at a flat r0 = 22vmax - well inside the card - and slid
       out from under it. */
    var clear = null;
    if(o.avoid && document.querySelector(o.avoid)){
      var sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
      var vmaxPx = Math.max(document.documentElement.clientWidth, document.documentElement.clientHeight) / 100 || 1;
      clear = { hw:(o.avoidBox[0] / 2) * sc / vmaxPx, hh:(o.avoidBox[1] / 2) * sc / vmaxPx, gap:o.avoidGap * sc / vmaxPx };
    }
    function startR(cos, sin, size){
      if(!clear) return o.r0;
      var t = Math.min(Math.abs(cos) > 1e-6 ? clear.hw / Math.abs(cos) : Infinity,
                       Math.abs(sin) > 1e-6 ? clear.hh / Math.abs(sin) : Infinity);
      return Math.max(o.r0, t + size * 0.75 + clear.gap);   // 0.75: half-size + the glow halo
    }

    o.layers.forEach(function(L, li){
      for(var i = 0; i < o.lanes; i++){
        var a = ((360 / o.lanes) * i + L.rot) * Math.PI / 180;
        var cos = Math.cos(a), sin = Math.sin(a);
        var size = +((o.size[0] + Math.random() * (o.size[1] - o.size[0])) * L.scale).toFixed(2);
        if(size > maxSize) maxSize = size;
        var dur = +(o.dur[0] + Math.random() * (o.dur[1] - o.dur[0])).toFixed(1);
        var el = document.createElement("i"), r0 = startR(cos, sin, size);
        el.className = o.shapes[(i + li) % o.shapes.length];
        el.style.cssText =
          "--s:"  + size + "vmax;" +
          "--x1:" + (r0 * cos).toFixed(2) + "vmax;--y1:" + (r0 * sin).toFixed(2) + "vmax;" +
          "--x2:" + (o.r1 * cos).toFixed(2) + "vmax;--y2:" + (o.r1 * sin).toFixed(2) + "vmax;" +
          "--t:"  + dur + "s;" +
          "--d:-" + (Math.random() * dur).toFixed(1) + "s;" +     // negative = de-sync
          "--g:"  + (o.glow[0] + Math.random() * (o.glow[1] - o.glow[0])).toFixed(1) + "s;" +
          "--gd:-" + (Math.random() * 4).toFixed(1) + "s;" +
          "--o:"  + (o.opacity[0] + Math.random() * (o.opacity[1] - o.opacity[0])).toFixed(2) + ";";
        frag.appendChild(el);
      }
    });
    sky.appendChild(frag);

    // collision proof: lane arc at the tightest radius must be >= 1.5x the largest element
    var arc = (2 * Math.PI * o.r0) / o.lanes, ok = arc >= maxSize * 1.5;
    if(!ok && o.warn !== false){
      console.warn("[animation-kit] sky lanes too tight: arc " + arc.toFixed(2) +
        "vmax vs element " + maxSize.toFixed(2) + "vmax. Reduce lanes or size.");
    }
    return { arc:arc, maxSize:maxSize, safe:ok, count:sky.children.length };
  }

  M.sky = {
    defaults: {
      container:".sg-sky", lanes:29,
      layers:[{rot:0,scale:1},{rot:6.2,scale:0.62},{rot:-6.2,scale:0.55}],
      r0:22, r1:72, size:[0.8,2.6], dur:[18,34], glow:[3.0,4.8],
      opacity:[0.62,0.92], shapes:["s1","s2","s3","s4","s5"], warn:true,
      avoid:".sg-card", avoidBox:[1229,646], avoidGap:24   // [landing card clear] design px (user 2026-12-10: the cover card is now 1229 x 646, was 1114 x 456 - stars drifted over it)
    },
    init: function(opts){
      var o = Object.assign({}, this.defaults, opts || {}), res = null;
      this._last = opts;
      M.guard(function(){ res = build(o); });
      return res;
    }
  };
  M.ready(function(){ M.guard(function(){ if(!window.__skyManual) M.sky.init(); }); });
  /* the card's size in vmax changes with aspect ratio (rotation, split-screen), so re-plan the
     lanes after a resize settles - otherwise start points drift back inside the card. */
  var skyRz = 0;
  window.addEventListener("resize", function(){
    clearTimeout(skyRz);
    skyRz = setTimeout(function(){ M.guard(function(){ if(!window.__skyManual) M.sky.init(M.sky._last); }); }, 250);
  });
})();
/* ===== FLN ANIMATION KIT: sky-drift END ===== */

/* ===== FLN ANIMATION KIT: sky-burst BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;

  function boom(o){                      // sine thud + noise tail + square crackles
    var actx = M.audio(); if(!actx) return;
    try{
      var t = actx.currentTime, out = actx.createGain();
      out.gain.value = o.volume; out.connect(actx.destination);

      var tg = actx.createGain();
      tg.gain.setValueAtTime(0.9, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      tg.connect(out);
      var osc = actx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.16);
      osc.connect(tg); osc.start(t); osc.stop(t + 0.18);

      var n = actx.sampleRate * 0.45;
      var buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
      for(var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
      var src = actx.createBufferSource(); src.buffer = buf;

      for(var c = 0; c < o.crackles; c++){
        var cg = actx.createGain(), ct = t + 0.10 + Math.random() * 0.30;
        cg.gain.setValueAtTime(0.0001, ct);
        cg.gain.exponentialRampToValueAtTime(0.18, ct + 0.006);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.07);
        cg.connect(out);
        var co = actx.createOscillator();
        co.type = "square";
        co.frequency.setValueAtTime(1500 + Math.random() * 2200, ct);
        co.connect(cg); co.start(ct); co.stop(ct + 0.08);
      }
      var bp = actx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 3400; bp.Q.value = 0.8;
      var ng = actx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      src.connect(bp); bp.connect(ng); ng.connect(out); src.start(t + 0.02);
    }catch(_){}
  }

  function pop(el, r, o){
    el.classList.add("popped");
    // respawn on the next FLIGHT lap - the glow cycle is much shorter, so filter by name
    el.addEventListener("animationiteration", function back(e){
      if(e.animationName !== "sgFly") return;
      el.classList.remove("popped");
      el.removeEventListener("animationiteration", back);
    });

    var kind = "k-dot", cls = el.classList;
    for(var ci = 0; ci < cls.length; ci++){ if(o.kind[cls[ci]]) kind = o.kind[cls[ci]]; }

    var bs = Math.max(11, r.width);
    var b = document.createElement("div");
    b.className = "sg-burst " + kind;
    b.style.left = (r.left + r.width / 2) + "px";
    b.style.top  = (r.top  + r.height / 2) + "px";
    b.style.setProperty("--bs", bs + "px");
    b.appendChild(document.createElement("div")).className = "fl";

    var k = 0;
    for(var g = 0; g < o.rings.length; g++){
      var R = o.rings[g], off = Math.random() * Math.PI * 2;
      for(var i = 0; i < R.n; i++, k++){
        var a = off + i / R.n * Math.PI * 2;
        var dist = bs * R.rad * (0.78 + Math.random() * 0.44);
        var p = document.createElement("i");
        p.style.cssText =
          "--ps:"  + (bs * R.size * (0.8 + Math.random() * 0.5)).toFixed(1) + "px;" +
          "--dx:"  + (Math.cos(a) * dist).toFixed(1) + "px;" +
          "--dy:"  + (Math.sin(a) * dist).toFixed(1) + "px;" +
          "--gy:"  + (dist * o.gravity).toFixed(1) + "px;" +
          "--sd:"  + (R.dur + Math.random() * 0.22).toFixed(2) + "s;" +
          "--sdl:" + (Math.random() * 0.06).toFixed(3) + "s;" +
          "color:" + o.hues[k % o.hues.length];
        b.appendChild(p);
      }
    }
    document.body.appendChild(b);
    if(o.sound) boom(o);
    setTimeout(function(){ b.remove(); }, o.life);
  }

  M.skyBurst = {
    defaults: {
      container:".sg-sky", when:["is-start","is-end"],
      rings:[{n:9,rad:3.1,size:.58,dur:.80},{n:7,rad:1.8,size:.78,dur:.62}],
      hues:["#FCB717","#3B7DD8","#21A74A","#E5484D","#7048D6","#F1781D"],
      kind:{s1:"k-star",s2:"k-star",s3:"k-spark",s4:"k-dot",s5:"k-dot"},
      gravity:0.42, pad:12, padRatio:0.7, minAlpha:0.08, life:1200,
      sound:true, volume:0.22, crackles:4
    },
    init: function(opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        var sky = typeof o.container === "string"
          ? document.querySelector(o.container) : o.container;
        if(!sky) return;
        // capture phase: .sg-sky is pointer-events:none, so hit-test by rect (R6)
        document.addEventListener("pointerdown", function(e){
          if(M.still()) return;
          if(!o.when.some(function(c){ return document.body.classList.contains(c); })) return;
          /* (user 2026-12-10: "it should remain in the bg and not come in main rectangular area") - a tap on the cover
             card (or Swiftie / the speaker on its border) never pops a star; it goes to the card as usual */
          var card = document.querySelector(".sg-card");
          if(card){ if(card.contains(e.target)) return;
            var cr = card.getBoundingClientRect();
            if(e.clientX >= cr.left && e.clientX <= cr.right && e.clientY >= cr.top && e.clientY <= cr.bottom) return; }
          var els = sky.querySelectorAll("i:not(.popped)");
          for(var i = 0; i < els.length; i++){
            var el = els[i], r = el.getBoundingClientRect();
            if(r.width < 2) continue;
            var pad = Math.max(o.pad, r.width * o.padRatio);   // ~4px targets need slack
            if(e.clientX < r.left - pad || e.clientX > r.right  + pad ||
               e.clientY < r.top  - pad || e.clientY > r.bottom + pad) continue;
            if(parseFloat(getComputedStyle(el).opacity) < o.minAlpha) continue;
            // claim the tap, or it also fires the button under the star
            e.stopPropagation(); e.preventDefault();
            pop(el, r, o);
            return;
          }
        }, true);
      });
    }
  };
  M.ready(function(){ M.guard(function(){ M.skyBurst.init(); }); });
})();
/* ===== FLN ANIMATION KIT: sky-burst END ===== */

/* ===== FLN ANIMATION KIT: still-switch BEGIN ===== */
/* R5, second half. The kit's M.still() and the shipped starBurst both READ
   html.no-anim, but nothing in this activity ever SET it and there was no
   ?still=1 handler at all - so the kill-switch was unreachable. */
(function(){ "use strict";
  try{
    var q = new URLSearchParams(location.search);
    if(q.has("still") || (window.matchMedia &&
       matchMedia("(prefers-reduced-motion: reduce)").matches)){
      document.documentElement.classList.add("no-anim");
    }
  }catch(_){}
})();
/* ===== FLN ANIMATION KIT: still-switch END ===== */

/* ===== FLN ANIMATION KIT: nudge BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;
  function place(el, o){
    var nh = document.getElementById(o.hand); if(!nh || !el) return;
    var host = document.querySelector(o.host); if(!host) return;
    var r = el.getBoundingClientRect(), sw = host.getBoundingClientRect(), s = M.scale();
    nh.style.left = ((r.left - sw.left)/s + r.width/s/2 + o.dx) + "px";
    nh.style.top  = ((r.top  - sw.top )/s + r.height/s   + o.dy) + "px";
    nh.classList.add("show");
  }
  M.nudge = {
    defaults:{ hand:"nudgeHand", host:".slide-stage", dx:-34.2, dy:-7.8, oneHand:true },   /* [QA 12] fingertip 8px below target */
    pointAt: function(el, opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        if(M.still()) return;
        if(o.oneHand) document.querySelectorAll(".demo-hand").forEach(function(h){ h.remove(); });
        place(el, o);
      });
    },
    after: function(target, ms, opts){            // returns cancel()
      var o = Object.assign({}, this.defaults, opts || {}), t = null;
      M.guard(function(){
        if(!ms || M.still()) return;
        t = setTimeout(function(){
          var el = (typeof target === "string") ? document.querySelector(target) : target;
          if(el) place(el, o);
        }, ms);
      });
      return function(){ clearTimeout(t); };
    },
    hide: function(opts){
      var o = Object.assign({}, this.defaults, opts || {});
      var nh = document.getElementById(o.hand); if(nh) nh.classList.remove("show");
    }
  };
})();
/* ===== FLN ANIMATION KIT: nudge END ===== */

/* ===== FLN ANIMATION KIT: confetti BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;
  function rnd(a, b){ return a + Math.random() * (b - a); }

  M.confetti = {
    defaults: {
      host:".stage-inner", count:80, stagger:0.35,
      fall:[1.1,1.8], drift:45, sway:[10,34], bob:[3,7],
      rockT:[0.6,1.2], tumbleT:[0.75,1.5], tumbleShare:0.22,
      amp:[28,52], yaw:30, depth:[0.75,1.15], tilt:25,
      /* weighted: star 40%, rectangle 20%, line 20%, square 20%.
         Repeat an entry to weight it - the array is sampled uniformly. */
      shapes:["st","st","st","st","rc","rc","ln","ln","sq","sq"],
      /* VIBGYOR. Front/back pairs - the back is the SAME hue darkened, never a
         different hue, or it reads as two pieces flickering instead of one turning. */
      colors:[["#8B2FC9","#5E1C8C"],   /* violet */
              ["#3F51B5","#27358A"],   /* indigo */
              ["#1E88E5","#135FA6"],   /* blue   */
              ["#22B24C","#157A34"],   /* green  */
              ["#FFD21E","#D9A800"],   /* yellow */
              ["#FF8A1E","#C75F00"],   /* orange */
              ["#E5322D","#A81F1B"]],  /* red    */
      phases:["guided","practice","mastery"]   /* [] disables phase gating */
    },
    burst: function(opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        if(M.still()) return;
        /* confetti ONLY on activity phases - never tutorials, demos, landing, transitions */
        if(o.phases.length && o.phase && o.phases.indexOf(o.phase) < 0) return;
        var host = document.querySelector(o.host); if(!host) return;

        var dist = host.clientHeight + 60, maxLife = 0;
        var wrap = document.createElement("div");
        wrap.className = "fx-confetti";

        for(var i = 0; i < o.count; i++){
          var z     = rnd(o.depth[0], o.depth[1]);        /* depth */
          var fall  = rnd(o.fall[0], o.fall[1]) / z;      /* nearer = bigger = faster */
          var delay = rnd(0, o.stagger);
          if(fall + delay > maxLife) maxLife = fall + delay;
          var pair = o.colors[i % o.colors.length];
          /* most pieces flutter (face stays visible); a minority go end-over-end */
          /* Two regimes, and a real plate moves DIFFERENTLY in each:
             flutter = zigzags hard, almost no net sideways drift;
             tumble  = autorotation gives a steady lateral force, so it barely
                       zigzags but drifts consistently to one side. */
          var flutter = Math.random() > o.tumbleShare;
          var rockT   = flutter ? rnd(o.rockT[0], o.rockT[1])
                                : rnd(o.tumbleT[0], o.tumbleT[1]);
          var sway    = flutter ? rnd(o.sway[0], o.sway[1]) : rnd(2, 8);
          var drift   = flutter ? rnd(-o.drift/2.5, o.drift/2.5) : rnd(-o.drift, o.drift);
          var bob     = flutter ? rnd(o.bob[0], o.bob[1]) : rnd(2, 4);

          /* set every property once - they inherit down to .w and .f */
          var p = document.createElement("i"); p.className = "p";
          p.style.cssText =
            "--x:"     + rnd(-2, 98).toFixed(1) + "%;" +
            "--dist:"  + dist + "px;" +
            "--fall:"  + fall.toFixed(2) + "s;" +
            "--delay:" + delay.toFixed(2) + "s;" +
            "--drift:" + drift.toFixed(0) + "px;" +
            "--sway:"  + sway.toFixed(0) + "px;" +
            "--bob:"   + bob.toFixed(1) + "px;" +
            "--rockT:" + rockT.toFixed(2) + "s;" +
            /* capped short of 90deg: even at max tilt the face still reads */
            "--amp:"   + Math.round(rnd(o.amp[0], o.amp[1])) + "deg;" +
            "--yaw:"   + Math.round(rnd(-o.yaw, o.yaw)) + "deg;" +
            "--tilt:"  + Math.round(rnd(-o.tilt, o.tilt)) + "deg;" +
            "--z:"     + z.toFixed(2) + ";" +
            "--dim:"   + (0.72 + (z - o.depth[0]) /
                          (o.depth[1] - o.depth[0]) * 0.28).toFixed(2) + ";" +
            /* shapes stay legible by ASPECT RATIO, not size - see the shape table */
            "--c:"     + pair[0] + ";--c2:" + pair[1] + ";";

          var w = document.createElement("i"); w.className = "w";
          var f = document.createElement("i");
          f.className = "f " + o.shapes[Math.floor(Math.random() * o.shapes.length)] +
                        (flutter ? "" : " tum");
          w.appendChild(f); p.appendChild(w); wrap.appendChild(p);
        }
        host.appendChild(wrap);
        /* lifetime is computed, not hard-coded - a longer fall cannot be cut off */
        setTimeout(function(){ wrap.remove(); }, (maxLife + 0.3) * 1000);
      });
    },
    /* stops a slide advancing mid-celebration. 8s safety cap. */
    after: function(fn){
      var started = Date.now();
      (function check(){
        if(!document.querySelector(".fx-confetti") || Date.now() - started > 8000){ fn(); return; }
        setTimeout(check, 200);
      })();
    }
  };
})();
/* ===== FLN ANIMATION KIT: confetti END ===== */

/* ===== FLN ANIMATION KIT: star-burst BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;
  M.starBurst = {
    defaults:{ host:"#confetti", w:1333, h:750,
      colors:["#FFE400","#FFBD00","#E89400","#FFCA6C","#FDFFB8"],
      /* retuned: fewer, slower, longer. Travel distance is held at ~547px so the
         burst still fills the same area - only the density and pace changed. */
      ticks:150, decay:0.975, startV:14, shots:[0,220,440], spin:0.18,
      stars:32, starScale:1.8, circles:8, circleScale:1.0 },
    fire: function(opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        if(M.still()) return;
        var host = document.querySelector(o.host); if(!host) return;
        var cv = document.createElement("canvas");
        cv.width = o.w; cv.height = o.h;                 // design grid, scaled by CSS
        cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;";
        host.appendChild(cv);
        var ctx = cv.getContext("2d"), parts = [];

        function starPath(r){
          ctx.beginPath();
          for(var i = 0; i < 10; i++){
            var rad = (i % 2 === 0) ? r : r/2, a = Math.PI/5*i - Math.PI/2;
            ctx[i === 0 ? "moveTo" : "lineTo"](Math.cos(a)*rad, Math.sin(a)*rad);
          }
          ctx.closePath();
        }
        function add(n, scalar, shape){
          for(var i = 0; i < n; i++){
            var a = Math.random()*Math.PI*2;
            parts.push({ x:cv.width/2, y:cv.height/2, ax:Math.cos(a), ay:Math.sin(a),
              vel:o.startV*(0.5 + Math.random()), tick:0, scalar:scalar, shape:shape,
              color:o.colors[Math.floor(Math.random()*o.colors.length)],
              rot:Math.random()*Math.PI*2, spin:(Math.random()-.5)*o.spin });
          }
        }
        function shoot(){ add(o.stars, o.starScale, "star"); add(o.circles, o.circleScale, "circle"); }
        o.shots.forEach(function(ms){ ms ? setTimeout(shoot, ms) : shoot(); });

        /* derived from the LAST shot, so retiming the shots cannot end the loop
           before they have all fired. A hard-coded 30 breaks if shots move later. */
        var minFrames = Math.max.apply(null, o.shots) / 16 + 20;
        var frames = 0;
        (function frame(){
          ctx.clearRect(0, 0, cv.width, cv.height);
          var alive = false;
          for(var i = 0; i < parts.length; i++){
            var p = parts[i];
            if(p.tick >= o.ticks) continue;
            alive = true;
            p.x += p.ax*p.vel; p.y += p.ay*p.vel; p.vel *= o.decay;
            p.rot += p.spin; p.tick++;
            ctx.globalAlpha = 1 - p.tick/o.ticks;
            ctx.fillStyle = p.color;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            if(p.shape === "star"){ starPath(8*p.scalar); ctx.fill(); }
            else { ctx.beginPath(); ctx.arc(0, 0, 6*p.scalar, 0, Math.PI*2); ctx.fill(); }
            ctx.restore();
          }
          frames++;
          if(alive || frames < minFrames) requestAnimationFrame(frame);  // survive delayed shots
          else setTimeout(function(){ cv.remove(); }, 300);
        })();
      });
    }
  };
})();
/* ===== FLN ANIMATION KIT: star-burst END ===== */

/* ===== FLN ANIMATION KIT: correct-select BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;
  function rnd(a, b){ return a + Math.random() * (b - a); }
  function mk(cls){ var i = document.createElement("i"); i.className = cls; return i; }

  /* Every deferred step is parked ON THE TILE so clear() can cancel it. Without this
     a second play inherits the FIRST play's pending timers and they strip the state
     off the new beat part-way through. Owning the timers is what makes these safely
     re-fireable, which the 2-attempt ladder needs. */
  function later(el, fn, ms){ (el._selT = el._selT || []).push(setTimeout(fn, ms)); }

  /* Tempo lives in CSS (--fx-beat / --fx-reward) so the two effects cannot drift
     apart. JS reads it rather than keeping a second copy, and only writes --ckT or
     --wgT when a caller explicitly passes `dur`. Custom properties do not resolve
     calc(), so the two numbers are read and multiplied here rather than reading
     the composed value. */
  function tempo(el){
    var cs = getComputedStyle(el);
    function num(p, d){
      var v = parseFloat(cs.getPropertyValue(p));
      if(!v && v !== 0) return d;
      return v > 20 ? v / 1000 : v;              /* tolerate ms as well as s */
    }
    var beat = num("--fx-beat", 0.4);
    return { beat: beat, reward: beat * (parseFloat(cs.getPropertyValue("--fx-reward")) || 2) };
  }

  M.answer = {
    clear: function(el){
      if(!el) return;
      if(el._selT){ for(var j = 0; j < el._selT.length; j++) clearTimeout(el._selT[j]); }
      el._selT = [];
      el.classList.remove("ck-correct", "wg-wrong", "wg-out", "wg-rel");
      var fx = el.querySelectorAll(".ck-fx,.wg-fx");
      for(var i = 0; i < fx.length; i++) fx[i].remove();
    }
  };

  M.correctSelect = {
    defaults:{ crown:5 },      /* dur comes from CSS unless you pass one */
    play: function(el, opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        if(!el) return;
        M.answer.clear(el);
        void el.offsetWidth;                 /* forced reflow - restarts the pop */
        var dur = o.dur || tempo(el).reward;            /* CSS owns the tempo */
        if(o.dur) el.style.setProperty("--ckT", dur + "s");

        var fx = mk("ck-fx");

        if(o.crown && !M.still()){
          var cr = mk("ck-crown");
          /* clientWidth is layout px INSIDE the scaled stage - design px already.
             getBoundingClientRect() would come back multiplied by --scale (R1). */
          var w = el.clientWidth || 96, h = el.clientHeight || 96;
          var rx = w * 0.46, ry = h * 0.46;               /* the tile's own edge */
          for(var i = 0; i < o.crown; i++){
            var t  = (o.crown === 1) ? 0.5 : i / (o.crown - 1);
            var a  = (-158 + t * 136 + rnd(-7, 7)) * Math.PI / 180;   /* TOP arc */
            var x0 = Math.cos(a) * rx, y0 = Math.sin(a) * ry;
            var out = rnd(.20, .34);
            var s = mk("");
            s.style.cssText =
              "--ss:" + rnd(7, 12).toFixed(1) + "px;" +
              "--x0:" + x0.toFixed(1) + "px;" +
              "--y0:" + y0.toFixed(1) + "px;" +
              "--sx:" + (x0 + Math.cos(a) * w * out).toFixed(1) + "px;" +
              "--sy:" + (y0 + Math.sin(a) * h * out).toFixed(1) + "px;" +
              "--sr:" + Math.round(rnd(-140, 140)) + "deg;";
            cr.appendChild(s);
          }
          fx.appendChild(cr);
        }

        /* class FIRST: the border and the pop are the feedback, and they must not
           wait on ~9 nodes of decoration being built. Measured 45ms of dead time
           before any pixel moved when this ran the other way round. */
        el.classList.add("ck-correct");
        el.appendChild(fx);
        /* Only the TRANSIENT layers are swept. .ck-correct stays: the green outline
           is the correct-mark and it belongs to the tile until the slide advances. */
        later(el, function(){
          var t = fx.querySelectorAll(".ck-crown");
          for(var i = 0; i < t.length; i++) t[i].remove();
        }, dur * 1050);
      });
    }
  };
})();
/* ===== FLN ANIMATION KIT: correct-select END ===== */

/* ===== FLN ANIMATION KIT: wrong-select BEGIN ===== */
/* needs the `later`, `tempo` and `M.answer.clear` helpers from recipe 19 */
(function(){ "use strict";
  var M = window.FLNMotion;
  function mk(cls){ var i = document.createElement("i"); i.className = cls; return i; }
  function later(el, fn, ms){ (el._selT = el._selT || []).push(setTimeout(fn, ms)); }
  /* ---- KIT PATCH (install-time), not part of the published block ----------
     Recipe 20's header says it "needs the `later`, `tempo` and `M.answer.clear`
     helpers from recipe 19". It re-declares `mk` and `later` in this IIFE but not
     `tempo`, which is local to recipe 19's IIFE - so both play() and out() threw
     `ReferenceError: tempo is not defined`. M.guard swallows it, so the wrong
     answer beat was silently DEAD rather than visibly broken. Verified with node
     before patching. Remove this once the kit block carries the helper itself. */
  function tempo(el){
    var cs = getComputedStyle(el);
    function num(p, d){
      var v = parseFloat(cs.getPropertyValue(p));
      if(!v && v !== 0) return d;
      return v > 20 ? v / 1000 : v;              /* tolerate ms as well as s */
    }
    var beat = num("--fx-beat", 0.4);
    return { beat: beat, reward: beat * (parseFloat(cs.getPropertyValue("--fx-reward")) || 2) };
  }

  M.wrongSelect = {
    defaults:{},               /* dur comes from CSS unless you pass one */

    /* transient: shakes, holds red, then RELEASES */
    play: function(el, opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        if(!el) return;
        M.answer.clear(el);
        void el.offsetWidth;
        var dur = o.dur || tempo(el).beat;              /* CSS owns the tempo */
        if(o.dur) el.style.setProperty("--wgT", dur + "s");
        el.classList.add("wg-wrong");          /* class first - see recipe 19 */
        var fx = mk("wg-fx"); fx.appendChild(mk("wg-pulse"));
        el.appendChild(fx);
        /* RELEASE on a timeout, never on animationend: under the reduced-motion kill
           switch animationend never fires and the tile would stay red forever - on
           exactly the devices least able to recover from it. (R5, second half.)
           .wg-rel goes on BEFORE .wg-wrong comes off so the border has something to
           transition with. */
        later(el, function(){
          el.classList.add("wg-rel");
          el.classList.remove("wg-wrong");
          var f = el.querySelector(".wg-fx"); if(f) f.remove();
          later(el, function(){
            el.classList.remove("wg-rel");
            if(o.then) o.then();
          }, 260);
        }, dur * 1500 + 40);
      });
    },

    /* elimination: shakes once, recedes, and STAYS recessed. No auto-clear. */
    out: function(el, opts){
      var o = Object.assign({}, this.defaults, opts || {});
      M.guard(function(){
        if(!el) return;
        M.answer.clear(el);
        void el.offsetWidth;
        var dur = o.dur || tempo(el).beat;
        if(o.dur) el.style.setProperty("--wgT", dur + "s");
        el.classList.add("wg-out");
        var fx = mk("wg-fx"); fx.appendChild(mk("wg-pulse"));
        el.appendChild(fx);
      });
    }
  };
})();
/* ===== FLN ANIMATION KIT: wrong-select END ===== */

/* ===== FLN ANIMATION KIT: object-outline BEGIN ===== */
(function(){ "use strict";
  var M = window.FLNMotion;
  var ST = ["is-correct", "is-wrong", "is-muted"];

  M.objectOutline = {
    /* state is just a class - both engines read the same ones */
    set: function(el, state){
      M.guard(function(){
        if(!el) return;
        for(var i = 0; i < ST.length; i++) el.classList.remove(ST[i]);
        void el.offsetWidth;                  /* restart - as in recipe 19 */
        if(state) el.classList.add("is-" + state);
      });
    },
    correct: function(el){ this.set(el, "correct"); },
    muted:   function(el){ this.set(el, "muted"); },
    reset:   function(el){ if(el && el._olT) clearTimeout(el._olT); this.set(el, ""); },

    /* wrong RELEASES back to idle white - the child has another attempt, exactly
       as the tile does in recipe 20. Timeout, never animationend: under the
       reduced-motion kill-switch animationend never fires. */
    wrong: function(el, opts){
      var o = opts || {}, self = this;
      M.guard(function(){
        if(!el) return;
        self.set(el, "wrong");
        var v = parseFloat(getComputedStyle(el).getPropertyValue("--olT")) || 0.4;
        if(v > 20) v = v / 1000;
        if(el._olT) clearTimeout(el._olT);
        el._olT = setTimeout(function(){
          el.classList.remove("is-wrong");
          if(o.then) o.then();
        }, v * 1500 + 40);
      });
    },

    /* OPTIONAL, and read the caveat. A rectangular hit box over an irregular sprite
       steals taps meant for whatever is behind it - two overlapping characters and
       the child taps the wrong one. This tests the tap against the sprite's ALPHA.
       It FAILS OPEN: reading pixels back taints the canvas on file://, which is how
       the activities ship, so there it always returns true and you are back to the
       bounding box. Treat it as a dev-server nicety, not a guarantee - the reliable
       fix is z-order and not overlapping the tappable parts in the first place. */
    alphaHit: function(img, clientX, clientY){
      var r = img.getBoundingClientRect();
      if(clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom)
        return false;
      if(img._olA === undefined){
        try{
          var w = Math.min(img.naturalWidth, 256);
          var h = Math.round(img.naturalHeight * w / img.naturalWidth);
          var c = document.createElement("canvas"); c.width = w; c.height = h;
          var x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
          img._olA = x.getImageData(0, 0, w, h);
        }catch(e){ img._olA = null; }         /* tainted - fail OPEN */
      }
      if(!img._olA) return true;
      var d = img._olA;
      var px = Math.floor((clientX - r.left) / r.width  * d.width);
      var py = Math.floor((clientY - r.top)  / r.height * d.height);
      return d.data[(py * d.width + px) * 4 + 3] > 24;
    }
  };
})();
/* ===== FLN ANIMATION KIT: object-outline END ===== */

/* [engine JS] DEV NAV — a review/QA slide navigator. Shows ONLY with ?dev=1 or ?nav=1 (children never
   see it). Jump to any slide by dropdown, step ◀▶, first/last, or back to the landing. Uses the
   engine's own mountSlide + state.idx; a light poll keeps the label synced when the game self-advances. */
/* user 2026-11-20 (as File6): a MUTE button on the dev nav, for testing in silence. Every clip still PLAYS (muted), so the VO-driven
   flow, its cues and the lip-sync keep their timing; only the speaker is off. Covers the VO, the SFX pool, the music and any other
   <audio>/Audio (play() is wrapped), and the two WebAudio tone makers (_ac, FLNMotion.audio). Remembered across reloads
   (localStorage "devMute"). Dev nav only: without ?dev=1 / ?nav=1 none of this runs. */
const _devMedia = new Set();
function devMuteInit(){
  if(devMuteInit.done) return; devMuteInit.done = true;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(){ _devMedia.add(this); this.muted = !!window.__devMute; return play.apply(this, arguments); };
  let on = false; try{ on = localStorage.getItem("devMute") === "1"; }catch(e){}
  if(on) devSetMute(true);
}
function devSetMute(on){
  window.__devMute = !!on;
  try{ localStorage.setItem("devMute", on ? "1" : ""); }catch(e){}
  const all = new Set(_devMedia);
  try{ all.add(voEl); _sfxPool.forEach(m => all.add(m)); }catch(e){}
  try{ if(typeof BGM !== "undefined" && BGM && BGM.el) all.add(BGM.el); }catch(e){}
  document.querySelectorAll("audio,video").forEach(m => all.add(m));
  all.forEach(m =>{ try{ if(m) m.muted = !!on; }catch(e){} });
}
function buildDevNav(){
  if(document.getElementById("devNav")) return;
  const bar = document.createElement("div"); bar.id = "devNav"; bar.className = "dev-nav";
  const mk = (txt, title)=>{ const b = document.createElement("button"); b.className = "dev-nav-btn"; b.textContent = txt; if(title) b.title = title; return b; };
  const land = mk("⌂", "landing"), first = mk("⏮", "first"), prev = mk("◀", "prev"), next = mk("▶", "next"), last = mk("⏭", "last");
  const sel = document.createElement("select"); sel.className = "dev-nav-sel"; sel.title = "jump to slide";
  CARD.slides.forEach((s, i)=>{ const o = document.createElement("option"); o.value = i; o.textContent = (i+1) + ". " + s.id + " · " + s.type; sel.appendChild(o); });
  const lbl = document.createElement("span"); lbl.className = "dev-nav-lbl";
  const cur = ()=> typeof window.__reqIdx === "number" ? window.__reqIdx : (state && typeof state.idx === "number") ? state.idx : 0;
  const leaveStart = ()=>{ const sg = $("startGate"); if(sg) sg.classList.add("hidden"); document.body.classList.remove("is-start"); document.body.classList.add("loaded"); const bl = $("bootLoader"); if(bl) bl.remove(); };
  const sync = ()=>{ const i = cur(); const s = CARD.slides[i]; if(document.activeElement !== sel) sel.value = i;
    lbl.textContent = (i+1) + "/" + CARD.slides.length + (s ? " · " + s.id : ""); };
  /* (round 36) a slide change from the menu resumes a dev pause first (DevPause, at the top), so the new slide plays */
  const unhold = ()=>{ if(DevPause && DevPause.held){ DevPause.hold(false); paintPause(); } };
  const go = (i)=>{ unhold(); i = Math.max(0, Math.min(i, CARD.slides.length - 1)); leaveStart(); mountSlide(i); sync(); };
  land.onclick = ()=>{ unhold(); beginNavigation(); clearHost(); state.replayAudio = null;
    const sg = $("startGate"); if(sg){ sg.classList.remove("hidden"); document.body.classList.add("is-start"); } };
  first.onclick = ()=> go(0); prev.onclick = ()=> go(cur() - 1); next.onclick = ()=> go(cur() + 1); last.onclick = ()=> go(CARD.slides.length - 1);
  /* Game parts are nested in the main slide menu, not a second toolbar. */
  const gi = CARD.slides.findIndex(s => s.type === "ADD_GAME");
  if(gi >= 0){ const gd = CARD.slides[gi].data || {}, [ka, kb] = (gd.kids || []).map(k => k.name);
    const afterGame=sel.options[gi+1]||null;
    (gd.acts || []).forEach((ab, k)=>{const group=document.createElement("optgroup");
      group.label="खेल · एक्टिविटी "+(k+1)+" ("+ab[0]+" + "+ab[1]+")";
      (((gd.modes || [])[k] === "keypad" ? [["type", "टाइप करिए"]]
      : [["meet", "मेज़"], ["make", ka + " के ब्लॉक्स"], ["make_b", kb + " के ब्लॉक्स"], ["total", "जोड़िए"]])
      .forEach(([p, t])=>group.appendChild(new Option(t,"game:"+(k+1)+"."+p))));sel.insertBefore(group,afterGame);});
    const end=document.createElement("optgroup");end.label="खेल · समापन";end.appendChild(new Option("अंतिम स्क्रीन","game:final"));sel.insertBefore(end,afterGame);
  }
  /* the sweet factory game (HTO_SWEETS, build 8): a part per level, to test each one straight away (window.SF_JUMP) */
  const si = CARD.slides.findIndex(s => s.type === "HTO_SWEETS");
  if(si >= 0){ const g = document.createElement("optgroup"); g.label = "मिठाई फ़ैक्टरी · लेवल";
    g.appendChild(new Option("परिचय (intro)", "sf:intro"));
    ((CARD.slides[si].data || {}).rounds || []).forEach((r, k)=> g.appendChild(new Option("लेवल " + (k + 1) + " · " + r.n, "sf:" + (k + 1))));
    g.appendChild(new Option("अंतिम स्क्रीन (end)", "sf:end"));
    sel.insertBefore(g, sel.querySelector(':scope > option[value="' + (si + 1) + '"]')); }
  sel.onchange = ()=>{const value=sel.value;if(value.startsWith("sf:")){
    const p=value.slice(3);window.SF_JUMP=p==="intro"?{intro:true}:p==="end"?{end:true}:{lvl:+p};go(si);return;}
    if(value.startsWith("game:")){
    const [a,p]=value.slice(5).split(".");window.PV_GAME_JUMP=a==="final"?{part:"final"}:{i:+a,part:p};go(gi);
  }else go(parseInt(value,10));};
  /* (user 2026-12-23: "add a pause and resume button in the dev menu") ⏸ holds the game where it is - voice, steps, timers,
     animations, sounds - and the game ignores taps; "▶ resume" carries on from there (DevPause, at the top). Not remembered:
     a reload always starts running */
  const pauseB = mk("", ""); pauseB.classList.add("dev-nav-pause");
  function paintPause(){ const on = !!(DevPause && DevPause.held); pauseB.textContent = on ? "\u25B6 resume" : "\u23F8";
    pauseB.title = on ? "resume the game from where it stopped (dev only)" : "pause the game where it is (dev only)";
    pauseB.classList.toggle("on", on); pauseB.setAttribute("aria-pressed", on ? "true" : "false"); }
  pauseB.onclick = ()=>{ if(DevPause) DevPause.hold(!DevPause.held); paintPause(); };
  paintPause();
  const mute = mk("", "mute / unmute all sound (dev only)"); mute.classList.add("dev-nav-mute");
  const paintMute = ()=>{ mute.textContent = window.__devMute ? "\u{1F507}" : "\u{1F50A}"; mute.classList.toggle("on", !!window.__devMute); };
  mute.onclick = ()=>{ devSetMute(!window.__devMute); paintMute(); };
  devMuteInit(); paintMute();
  /* (user 2026-12-08) the dark 16:9 frame - everything outside the stage darkened - as a dev toggle, OFF by default, to show the
     SME the usable room when needed. Remembered across reloads (localStorage "devFrame169"); never on without the dev nav. */
  const frame = mk("16:9", "show / hide the dark frame outside the 16:9 area (dev only)"); frame.classList.add("dev-nav-frame");
  const setFrame = on =>{ document.documentElement.classList.toggle("dev-frame169", on); frame.classList.toggle("on", on);
    frame.setAttribute("aria-pressed", on ? "true" : "false"); try{ localStorage.setItem("devFrame169", on ? "1" : ""); }catch(e){} };
  frame.onclick = ()=> setFrame(!document.documentElement.classList.contains("dev-frame169"));
  { let on = false; try{ on = localStorage.getItem("devFrame169") === "1"; }catch(e){} setFrame(on); }
  bar.append(land, first, prev, sel, lbl, next, last, pauseB, mute, frame);
  document.body.appendChild(bar);
  setInterval(sync, 300); sync();
}

boot();

/* ---------- [landing dust] sunlit dust motes on the first screen ----------
   Real dust in a sunbeam, not sprites on rails:
   - VISIBLE ONLY WHERE LIT. Each speck's brightness = the sunlight at its position:
     a falloff spilling down-right from the sun (.sg-sun, read live), so motes
     glint near the window and fade out toward the shaded right side.
   - DRIFTS ON AIR, NOT ON THE LIGHT. Light does not push dust: motion = a slow room
     draught from the window (down-right) + smooth per-particle turbulence + a tiny
     gravity settle + damping (dust is light, drag dominates). No straight paths.
   - TUMBLES. Flakes glint as they rotate to face the sun: brightness pulses ^3.
   - DEPTH. z 0..1: far = tiny, sharp, slow, dim; near = larger, softer (out of
     focus), faster across the screen (parallax). Most dust is far.
   - COMES FROM THE WINDOW (review 2026-09-29: "the particles coming from the direction of
     sunlight?" - 80 dim specks drifting ~5px/s were too faint to see): the draught blows ALONG the
     light (26deg, down-right), most specks re-enter in the sunlit window and fade in there, and
     there are more, slightly larger, brighter specks.
   Pauses off the landing and when the tab is hidden; one static frame under
   prefers-reduced-motion. Coordinates are .sg-fx-local design px (1096x438). */
(function(){
  const cv = document.getElementById("sgDust"); if(!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d"), W = 1096, H = 438, N = 120;
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // soft round sprite (one draw per mote); small sizes read as crisp points
  const spr = document.createElement("canvas"); spr.width = spr.height = 32;
  (function(){ const g = spr.getContext("2d"), r = g.createRadialGradient(16,16,0,16,16,16);
    r.addColorStop(0, "rgba(255,251,236,1)"); r.addColorStop(.45, "rgba(255,244,215,.75)");
    r.addColorStop(1, "rgba(255,236,196,0)"); g.fillStyle = r; g.fillRect(0,0,32,32); })();

  /* light field = the sun (the .sg-sun anchor, read live) spilling into the room: an
     elongated falloff pointing down-right from the window (~26deg, the angle of the
     painted wall streak) - bright near the window, gone by the shaded right side. */
  let sun = { x:170, y:70 };
  const LA = 26 * Math.PI / 180, LC = Math.cos(LA), LS = Math.sin(LA);
  function readSun(){
    const f = document.querySelector(".sg-fx .sg-sun");
    if(f) sun = { x:f.offsetLeft, y:f.offsetTop };            // .sg-sun is a 0x0 anchor AT the sun
  }
  function light(x, y){
    const dx = x - sun.x, dy = y - sun.y;
    const s = dx * LC + dy * LS, c = -dx * LS + dy * LC;       // along / across the spill
    const sa = s >= 0 ? s / 520 : s / 150;                     // reaches far into the room, little behind the sun
    return Math.exp(-(sa * sa + (c / 230) * (c / 230)));
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(p, fresh){
    p.z = Math.pow(Math.random(), 1.8);                        // bias far
    // start anywhere on screen the first time; later mostly re-enter IN the sunlit window (fading in there,
    // so they visibly come out of the light), the rest from the window-side edges
    const r0 = Math.random();
    if(fresh){ p.x = rnd(-20, W * .75); p.y = rnd(-10, H); }
    else if(r0 < .7){ p.x = sun.x + rnd(-130, 70); p.y = sun.y + rnd(-60, 90); }
    else if(r0 < .85){ p.x = rnd(-30, -5); p.y = rnd(0, H * .6); }
    else { p.x = rnd(0, W * .4); p.y = rnd(-30, -5); }
    p.vx = rnd(-2, 2); p.vy = rnd(-2, 2);
    p.r  = 1.1 + p.z * 3.4;                                    // radius px
    p.f1 = rnd(.07, .19); p.f2 = rnd(.11, .27); p.ph1 = rnd(0, 6.3); p.ph2 = rnd(0, 6.3);
    p.spin = rnd(.6, 2.2); p.sph = rnd(0, 6.3);
    p.fade = fresh ? 1 : 0;                                    // ease in after respawn
    return p;
  }
  const P = Array.from({length:N}, () => spawn({}, true));

  function fit(){
    const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const k = Math.min(sc * (window.devicePixelRatio || 1), 2);  // cap backing store for low-end GPUs
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    readSun();
    if(reduce) draw(8);                                        // resizing clears the canvas
  }

  function step(p, t, dt){
    const par = .45 + p.z * .9;                                // parallax: near crosses faster
    // room draught from the window, ALONG the light (LA) + slow global gusts
    const ws = 13 + 4 * Math.sin(t * .09);
    const wx = ws * LC, wy = ws * LS + 1.2 * Math.sin(t * .07 + 1.3);
    // smooth turbulence (two incommensurate sines per axis = no visible loop)
    const tx = 7 * Math.sin(t * p.f1 + p.ph1) + 4 * Math.sin(t * p.f2 * 1.7 + p.ph2);
    const ty = 6 * Math.cos(t * p.f2 + p.ph2) + 3 * Math.sin(t * p.f1 * 2.3 + p.ph1);
    const g  = .8 + p.z * .9;                                  // settling: heavier near flakes sink a touch faster
    // drag toward the local air velocity (dust has almost no inertia) + Brownian jitter
    const k = 1 - Math.exp(-1.6 * dt);
    p.vx += ((wx + tx) - p.vx) * k + rnd(-1, 1) * 6 * dt;
    p.vy += ((wy + ty + g) - p.vy) * k + rnd(-1, 1) * 6 * dt;
    p.x += p.vx * par * dt; p.y += p.vy * par * dt;
    if(p.fade < 1) p.fade = Math.min(1, p.fade + dt / 1.5);
    if(p.x > W + 20 || p.y > H + 20 || p.x < -40 || p.y < -40) spawn(p, false);
  }

  function draw(t){
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for(const p of P){
      const L = light(p.x, p.y);
      if(L < .02) continue;                                    // in shade: invisible, like real dust
      const glint = .5 + .5 * Math.pow(Math.max(0, Math.sin(t * p.spin + p.sph)), 3);
      const depth = .45 + .55 * (1 - Math.abs(p.z - .35));     // far dim, very near slightly defocused
      const a = Math.min(1, L * 1.7) * glint * depth * p.fade;
      if(a < .02) continue;
      const d = p.r * 2 * (p.z > .7 ? 1.35 : 1);               // near = out-of-focus blur disc
      ctx.globalAlpha = p.z > .7 ? a * .6 : a;
      ctx.drawImage(spr, p.x - d / 2, p.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  let last = 0, t = 0;
  function frame(now){
    requestAnimationFrame(frame);
    if(!document.body.classList.contains("is-start")){ last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now; t += dt;
    for(const p of P) step(p, t, dt);
    draw(t);
  }

  fit();
  window.addEventListener("resize", () => { clearTimeout(fit._t); fit._t = setTimeout(fit, 200); });
  window.addEventListener("load", fit);
  if(reduce){ for(let i = 0; i < 240; i++) for(const p of P) step(p, i / 30, 1 / 30); draw(8); }
  else requestAnimationFrame(frame);
})();

PVLanding.intro();   // [landing pv] the picture comes in with the greeting

/* ==== HI02H11_L02_S02's celebration Swiftie (user 2026-10-23): its kit player + its wrapper, as they are ==== */
/* ============================================================================================
   SWIFTIE CELEBRATION KIT — player (framework-free, no dependencies)
   ============================================================================================
   Plays the three celebration sheets (cel_shabaash / cel_talk / cel_idle) lip-synced to a voice-over.

     SwiftieCelebration.play({
       host:     <element>,                 // where Swiftie goes (she fills its height)
       meta:     <cel_meta.json object>,    // frame size, grid, open-mouth frames, roles
       base:     "assets/UI/celebration/",  // folder the three .webp sheets are served from
       bits:     "0001111...",              // lip-sync track from make_lipsync.py (25 ms per char)
       step_ms:  25,
       // THE CLOCK — give ONE of these:
       audio:    <HTMLAudioElement>,        // best: time = audio.currentTime
       isSounding: ()=> bool                // or: true while the VO is sounding (timer starts then)
     })  -> { stop() }

   Timeline (all from the VO clock):
     before the first sound   shabaash 0-5    standing, mouth shut
     first word («शाबाश!»)    shabaash 6-29   the jump, mouth open — stretched to that word
     the pause after it       shabaash 30-35  lands, mouth shut
     rest of the line         talk sheet: a cursor walks the sheet forward (so the body keeps moving)
                              but only lands on frames whose mouth matches the track at that instant
     after the VO             idle sheet, mouth-shut frames only, looping
   Measured on MTG2A04_L01_S01: mouth = VO in 99.6-100 % of samples; every miss within one paint.
   ============================================================================================ */
(function(global){
  "use strict";
  function play(o){
    const M = o.meta, base = (o.base || "").replace(/\/?$/, "/");
    const bits = o.bits || "", step = o.step_ms || 25;
    const S = M.shabaash, T = M.talk, I = M.idle, COLS = M.cols || 6, N = M.frames || 36;
    const OPEN = new Set(T.open);
    let stopped = false;

    const sp = document.createElement("div");
    sp.className = "swc-sprite";
    sp.innerHTML = '<div class="swc-art"></div>';
    o.host.appendChild(sp);
    const art = sp.firstChild;
    art.style.aspectRatio = M.fw + " / " + M.fh;
    [S, T, I].forEach(s => { const i = new Image(); i.src = base + s.src; });   /* warm all three */

    let cur = "";
    const show = (sheet, i)=>{
      const url = base + sheet.src;
      if(url !== cur){ art.style.backgroundImage = 'url("' + url + '")'; cur = url; }
      const c = i % COLS, r = Math.floor(i / COLS);
      art.style.backgroundPosition = (c * 100 / (COLS - 1)) + "% " + (r * 100 / (COLS - 1)) + "%";
      sp.dataset.sheet = sheet === S ? "shabaash" : (sheet === I ? "idle" : "talk"); sp.dataset.f = i;
    };
    show(S, S.pre[0]);

    const loud = (t)=> bits.charAt(Math.floor(t / step)) === "1";
    const GAP = Math.round(200 / step);                       /* a 200 ms silence ends the first word */
    let s0 = bits.indexOf("1"), e0 = s0, gap = 0;
    for(let k = s0; k >= 0 && k < bits.length; k++){ if(bits[k] === "1"){ e0 = k; gap = 0; } else if(++gap >= GAP) break; }
    const speechStart = Math.max(0, s0) * step, wordEnd = (e0 + 1) * step;
    const ns = bits.indexOf("1", e0 + GAP), nextStart = ns < 0 ? wordEnd : ns * step;
    const lenMs = bits.length * step;
    const seg = (list, t, a, b)=> list[Math.min(list.length - 1, Math.max(0, Math.floor((t - a) / Math.max(1, b - a) * list.length)))];

    const idle = ()=>{ let j = 0; (function tick(){ if(stopped || !sp.isConnected) return;
      show(I, I.loop[j % I.loop.length]); j++; setTimeout(tick, 110); })(); };

    /* the clock */
    let t0 = 0, started = false;
    /* audio.currentTime advances in coarse steps in some browsers, so it only ANCHORS a smooth clock:
       t0 is set once from it when the clip starts; after that time is performance.now() - t0 */
    const t_now = ()=> performance.now() - t0;
    const sounding = ()=> o.audio ? (!o.audio.paused && !o.audio.ended) : !!(o.isSounding && o.isSounding());
    const waitStart = performance.now();
    let cursor = 0, curOpen = null, lastStep = 0;
    (function frame(){
      if(stopped || !sp.isConnected) return;
      const now = performance.now();
      if(!started){
        if(sounding() && (!o.audio || o.audio.currentTime > 0)){ started = true; t0 = now - (o.audio ? o.audio.currentTime * 1000 : 0); }
        else if(now - waitStart > 1800){ idle(); return; }            /* the VO never started */
        else { requestAnimationFrame(frame); return; }
      }
      const t = t_now(); sp.dataset.t = Math.round(t);
      if(!sounding() || t > lenMs + 400){ idle(); return; }
      if(t < speechStart) show(S, seg(S.pre, t, 0, speechStart));
      else if(t < wordEnd) show(S, seg(S.word, t, speechStart, wordEnd));
      else if(t < nextStart) show(S, seg(S.post, t, wordEnd, nextStart));
      else {
        const want = loud(t + 16);                        /* one paint ahead: the frame shows on the NEXT paint */
        if(want !== curOpen || now - lastStep > 80){      /* at once on a mouth change, else every 80 ms */
          let k = 1;
          while(k < N && OPEN.has((cursor + k) % N) !== want) k++;
          cursor = (cursor + k) % N; show(T, cursor); curOpen = want; lastStep = now;
        }
      }
      requestAnimationFrame(frame);
    })();
    return { el: sp, stop(){ stopped = true; } };
  }
  global.SwiftieCelebration = { play };
})(window);


/* [r85] THE CELEBRATION SWIFTIE - the kit's README wrapper, verbatim in intent. The engine's
   CELEBRATION module is wrapped, not edited: it still does everything it did (sfx, sunburst, stars,
   the arrow), then the stock .end-mascot is hidden and a 300x358 host takes its place - the mascot's
   own 358 px layout height, so the arrow below it keeps its exact size and position.
   The clock is the clip's own - see THE CLOCK below. */
(function(){
  if(typeof SlideModules === "undefined" || !SlideModules.CELEBRATION || typeof CARD === "undefined"
     || !CARD.end_anim || typeof SwiftieCelebration === "undefined") return;
  const EA = CARD.end_anim;
  // Original PNG frames at higher resolution, with padded and repaired hands.
  EA.base = "assets/swifty/";
  EA.meta.fw = 720; EA.meta.fh = 585;
  EA.meta.shabaash.src = "cel_jump.webp";
  EA.meta.talk.src = "cel_talk.webp"; EA.meta.idle.src = "cel_idle.webp";

  function endFun(box){
    let stopped=false,raf=0,laughAt=0,laughT0=0,blinkingUntil=0,nextBlink=performance.now()+3200;
    /* (user 2026-12-11: «"E" but trim starting part, and reuse it with sync of visuals») the giggle is a recorded cartoon giggle
       (Freesound 243378, CC0), its lead-in cut; Swiftie's frames follow its bursts: the open-beak frames (2, 5, 8, 10) on the
       loud "ha"s, the smaller ones between, the smile as it fades, then she settles. LAUGH_AT: [frame, ms into the sound];
       the clock is the sound's own (so a late start never puts them out of step), the wall clock when there is no sound */
    const sound=_swiftyLaughSfx, soundFile="assets/sfx/sfx_swifty_giggle.ogg";
    const LAUGH_AT=[[1,0],[2,280],[3,400],[4,540],[5,720],[6,880],[7,1060],[8,1330],[9,1430],[10,1480],[11,1620],[5,1780],[9,1930],[12,2080],[13,2280],[14,2480],[15,2630]],
          LAUGH_END=2780;
    sound.pause(); sound.volume=.65; sound.setAttribute('data-asset',soundFile); sound.src=Assets.url(soundFile); sound.load();
    const stopLaughSound=()=>{sound.pause();try{sound.currentTime=0;}catch(e){}};
    box.innerHTML='<div class="swc-sprite"><div class="swc-art"></div></div>';
    const art=box.querySelector('.swc-art'); art.style.aspectRatio='720 / 585';
    box.firstChild.style.animation='none';
    box.dataset.state='rest'; box.classList.add('swc-playful');
    box.setAttribute('role','button');box.setAttribute('aria-label','Swifty को हँसाने के लिए दबाएँ');box.setAttribute('aria-disabled','false');box.tabIndex=0;
    function show(key,i){const m=SWIFTY_SHEETS[key];art.style.backgroundImage='url("'+m.src+'")';
      art.style.backgroundSize=(m.cols*100)+'% '+(m.rows*100)+'%';
      art.style.backgroundPosition=(m.cols===1?0:i%m.cols*100/(m.cols-1))+'% '+(m.rows===1?0:Math.floor(i/m.cols)*100/(m.rows-1))+'%';
      box.dataset.funFrame=i;
    }
    const laugh=()=>{if(stopped||laughAt||isPlaying||box.dataset.state!=='rest')return;
      laughAt=laughT0=performance.now();box.dataset.state='laugh';box.setAttribute('aria-disabled','true');
      stopLaughSound();
      // Start within the tap/key gesture, including browsers with strict audio activation.
      sound.play().catch(()=>{});
    };
    box.onclick=e=>{e.stopPropagation();laugh();};
    box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();laugh();}};
    const stop=()=>{stopped=true;cancelAnimationFrame(raf);stopLaughSound();box.onclick=box.onkeydown=null;box.classList.remove('swc-playful');box.removeAttribute('role');box.removeAttribute('aria-label');box.removeAttribute('aria-disabled');box.removeAttribute('tabindex');delete box.dataset.state;delete box.dataset.funFrame;box._stopFun=null;window.removeEventListener('pagehide',stop);};
    box._stopFun=stop;window.addEventListener('pagehide',stop);
    function tick(now){if(stopped||!box.isConnected||!document.body.classList.contains('is-end')){stop();return;}
      if(laughAt){if(!sound.paused&&sound.currentTime>0)laughT0=now-sound.currentTime*1000;
        const e=now-laughT0;let f=LAUGH_AT[0][0];for(const [k,t] of LAUGH_AT){if(e>=t)f=k;else break;}
        if(e<LAUGH_END)show('laugh',f);else{stopLaughSound();laughAt=0;nextBlink=now+3200;box.dataset.state='rest';box.setAttribute('aria-disabled','false');show('rest',0);}
      }else{if(now>=nextBlink){blinkingUntil=now+130;nextBlink=now+3200+Math.random()*1800;}show('rest',now<blinkingUntil?1:0);}
      raf=requestAnimationFrame(tick);
    }
    show('rest',0);raf=requestAnimationFrame(tick);
  }
  /* the three sheets (~2 MB) are fetched quietly 12 s after the lesson loads, so on a first visit
     they are in the cache long before the last page: the kit only starts loading them when the
     celebration mounts, and on a slow connection the jump (350 ms in) would play before its sheet
     had arrived. Kept referenced so the cached copies are not dropped. */
  const _warm = [];
  const warm = ()=> [EA.meta.shabaash, EA.meta.talk, EA.meta.idle].forEach(s => {
    const i = new Image(); i.decoding = "async"; i.src = EA.base + s.src; _warm.push(i); });
  const arm = ()=> setTimeout(warm, 12000);
  if(document.readyState === "complete") arm(); else window.addEventListener("load", arm);
  /* THE CLOCK. The kit takes `audio` - anything with paused / ended / currentTime - and anchors
     itself as  t0 = now - currentTime  the first time it sees the clip sounding. Measured here: the
     celebration mounts in a burst of work (sunburst, stars, sound), the page's main thread stalls
     150-330 ms right as the clip starts, and a yes/no "sounding" signal is only noticed on the first
     frame AFTER the stall - which put the whole lip-sync 170-1470 ms late when opened as a file.
     So the clock below reports how long the clip has really been audible, from the moment it
     became so, however late the next frame runs:
       · Web Audio (served): when the engine started the source, + the context's output latency
       · <audio> (opened as a file): the element's own "playing" event timestamp */
  const _st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function(when){
    try{ const c = this.context;
      this.__swcAt = performance.now() + ((when && when > c.currentTime) ? (when - c.currentTime) * 1000 : 0)
                     + ((c.baseLatency || 0) + (c.outputLatency || 0)) * 1000; }catch(e){}
    return _st.apply(this, arguments);
  };
  const heardAt = ()=>{
    const a = currentAudio;
    if(a){
      if(!a.__swc){ a.__swc = true;
        a.addEventListener("playing", (e)=>{ a.__swcAt = e.timeStamp - a.currentTime * 1000; }); }
      return a.paused ? null : (a.__swcAt != null ? a.__swcAt
                               : (a.currentTime > 0 ? performance.now() - a.currentTime * 1000 : null));
    }
    return (typeof currentVoiceSource !== "undefined" && currentVoiceSource) && currentVoiceSource.__swcAt != null ? currentVoiceSource.__swcAt : null;
  };
  const clock = {
    get paused(){ return !isPlaying || heardAt() == null; },
    get ended(){ return !isPlaying; },
    get currentTime(){ const t = heardAt(); return t == null ? 0 : Math.max(0, performance.now() - t) / 1000; }
  };
  const _cel = SlideModules.CELEBRATION.mount;
  SlideModules.CELEBRATION.mount = function(host, slide){
    const r = _cel.apply(this, arguments);
    const img = document.querySelector("#endScreen .end-mascot");
    let box = document.getElementById("celBox");
    if(!box && img){ box = document.createElement("div"); box.id = "celBox";
      /* the stock mascot's OWN layout height, measured before it is hidden: 330 px wide at its
         516x476 art is 357.72 px, not the kit's 358 - and 0.28 px is a whole screen pixel of arrow
         movement at 1920x1080. Falls back to the kit's 358 if the stock art never loaded. */
      const h = (img.naturalWidth && img.offsetWidth) ? img.offsetWidth * img.naturalHeight / img.naturalWidth : 358;   // (File4's: the stock mascot's own layout height)
      box.style.cssText = "width:300px;height:" + h + "px;position:relative;z-index:2";
      img.parentNode.insertBefore(box, img); }
    if(!box) return r;
    box.hidden = false;
    if(img) img.style.display = "none";
    if(box._stopFun) box._stopFun();
    box.innerHTML = "";box.dataset.state='celebrating';
    /* [r106] SHE JUMPS AND CELEBRATES FIRST, THEN SPEAKS. Yasir: "in the last celebration screen Swifty
       jumps and celebrates, then starts speaking - the VO should only play when she starts speaking".
       So the line is NOT played by the page on arrival (ownsAudio): the jump - the kit's own शाबाश
       sheet, its standing frames and its jump frames - plays first, silent but for the celebration
       sound; then the line starts and the kit's player takes over, with a track arranged so that it
       finishes the landing over the clip's lead-in and then lip-syncs the WHOLE line on the talk
       sheet (a 25 ms stand-in "first word" stops the kit spending the real first words on a jump). */
    state.ownsAudio = true;
    const M = EA.meta, S = M.shabaash, COLS = M.cols || 6;
    const sp = document.createElement("div"); sp.className = "swc-sprite";
    sp.innerHTML = '<div class="swc-art"></div>'; box.appendChild(sp);
    const art = sp.firstChild; art.style.aspectRatio = M.fw + " / " + M.fh;
    art.style.backgroundImage = 'url("' + EA.base + S.src + '")';
    const showF = (i)=>{ const c = i % COLS, rr = Math.floor(i / COLS);
      art.style.backgroundPosition = (c * 100 / (COLS - 1)) + "% " + (rr * 100 / (COLS - 1)) + "%";
      sp.dataset.sheet = "shabaash"; sp.dataset.f = i; };
    const frames = S.pre.concat(S.word), FMS = 45;          /* ~22 fps: 30 frames, 1.35 s */
    showF(frames[0]);
    const bits = EA.track.bits, lead = Math.max(0, bits.indexOf("1"));
    const step = EA.track.step_ms || 25;
    const bits2 = "1" + "00000000" + bits.slice(lead);      /* stand-in word, 200 ms gap, the line */
    const shift = (9 - lead) * step / 1000;                 /* keeps the line on the clip's clock */
    const clock2 = {
      get paused(){ return clock.paused; }, get ended(){ return clock.ended; },
      get currentTime(){ const t = clock.currentTime; return t > 0 ? Math.max(0.001, t + shift) : 0; }
    };
    const t0 = performance.now(), mt = _mountTok;
    let celebrationStopped = false, voicePlayer = null;
    box._stopCelebration = ()=>{ celebrationStopped = true; if(voicePlayer) voicePlayer.stop(); box._stopCelebration = null; };
    (function jump(){
      if(celebrationStopped || !sp.isConnected || CARD.slides[state.idx] !== slide || mt !== _mountTok) return;
      const k = Math.floor((performance.now() - t0) / FMS);
      if(k < frames.length){ showF(frames[k]); requestAnimationFrame(jump); return; }
      /* the jump is over: the line starts, and the kit takes over the moment it is sounding */
      const src = (typeof audioFor === "function") ? audioFor(slide, "prompt") : null;
      let h=null;
      const finish=()=>{if(celebrationStopped||CARD.slides[state.idx]!==slide||mt!==_mountTok)return;pvEndReady();
        Promise.all([SwiftieSprites.prepare('rest'),SwiftieSprites.prepare('laugh')]).then(loaded=>{
          if(celebrationStopped||!loaded.every(Boolean)||!box.isConnected||mt!==_mountTok||CARD.slides[state.idx]!==slide)return;
          if(h)h.stop();endFun(box);
        });
      };
      box.dataset.state='speaking';
      if(src) play(src,finish); else finish();
      h = SwiftieCelebration.play({ host: box, meta: M, base: EA.base, bits: bits2, step_ms: step, audio: clock2 });
      voicePlayer = h;
      h.el.style.animation = "none"; h.el.style.position = "absolute"; h.el.style.inset = "0";
      h.el.style.visibility = "hidden";
      (function swap(){
        if(!h.el.isConnected) return;
        if(h.el.dataset.t !== undefined || h.el.dataset.sheet === "idle"){ h.el.style.visibility = ""; sp.remove(); return; }
        requestAnimationFrame(swap);
      })();
    })();
    return r;
  };
})();


/* ============================================================================================
   [pv hto] HUNDREDS, TENS, ONES — MT03A01_L01_S05 "Composes & decomposes 3-digit numbers"
   SME feedback deck MT03A01_L01_S05_Feedback PPT_V2.pptx (build 2, 2026-12-07) + the user's review of build 2 (build 3,
   2026-12-08: blocks as big as the room allows - a tablet, a child's finger; every screen centred on both axes, the rest
   moving aside when something new comes in; nothing takes a tap while a line plays; File8's yellow light on a number
   said; T1's copies; T4's number above its table; G1's keypad at one fixed place on the right; G2's + box as the
   Grade 2 files, a new check button; the game: candy orders). Appended after the Grade 2 engine of MTG2A01_L03_S03
   (File8): nothing above is changed for it but the keypad's [split] options (ltr / keepRight / padUnder / noShake) and
   the answerable types.

     HTO_MEET      T1   a cube; its copies stack into a rod; the rod's copies join into a hundred
     HTO_MAT       mode compose (T2) · decompose (T3) · read (G1, the keypad on the right) · build (G2, the + box)
     HTO_CONTRAST  T4   402, 420, 42 - the number above its table, one at a time, then all three
     HTO_PICK      mode blocks (G3, G4) · expand (G5-G7) · sentence (G8, G9)
     HTO_ORDERS    the game: Treat Town's candy orders - build each order on the tray, pack it
   Cue times (card data.cues[role][name], shares of the clip) are measured by tools/lessons.py.
   ============================================================================================ */
const HTO = (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop } = K;
  /* the hundred: ten of the engine's rods JOINED into one slab. JOIN = how far apart the rods stand when joined */
  const FLAT = { src: "assets/pv_flat_matched.webp", ar: 499 / 552, JOIN: 105 / 147 };   // h / w of the art
  const WORD = { h: "सैकड़ा", t: "दहाई", o: "इकाई" };
  const KINDS = ["h", "t", "o"];
  const split3 = n =>({ h: Math.floor(n / 100), t: Math.floor(n / 10) % 10, o: n % 10 });
  const placeVal = { h: 100, t: 10, o: 1 };
  const SRC = k => k === "h" ? FLAT.src : k === "t" ? K.ROD.src : K.CUBE.src;
  /* the room of a screen (stage px): inside the tutorial card (above its → button), or under the header band */
  /* tut.sw: Swiftie's corner of the tutorial card (his right edge, the top of his head) - nothing grows into it */
  /* tut: inside the tutorial card (52 px from every stage edge, 10 px border - style.css .tut-card.tc-pv), 20 px clear of
     the border; its bottom stays above the → button. sw: Swiftie's corner (his right edge, the top of his head) */
  const AREA = { tut: { x0: 82, x1: 1251, y0: 80, y1: 590, sw: { x: 214, y: 505 } }, main: { x0: 40, x1: 1293, y0: 146, y1: 735 } };
  Object.values(AREA).forEach(a =>{ a.w = a.x1 - a.x0; a.h = a.y1 - a.y0; a.cx = (a.x0 + a.x1) / 2; a.cy = (a.y0 + a.y1) / 2; });

  function sizes(s){
    /* a cube is exactly as wide as a rod (File8's table) - ten cubes stacked at the cube's pitch ARE the rod, the flat is
       ten rods joined; cg: the gap between cubes */
    const rodH = Math.round(100 * s), rodW = rodH / K.ROD.ar, flatW = rodH / FLAT.ar, G = rodW;
    return { s, rodH, rodW, flatW, G, cH: G * K.CUBE.ar, cg: Math.max(3, Math.round(5 * s)), gap: Math.round(10 * s), rg: Math.max(4, Math.round(rodW * .6)), pad: Math.round(14 * s) };
  }
  function blk(par, kind, x, y, S){
    const e = add(par, "img", "pv-blk pvh-blk pvh-" + kind);
    e.src = SRC(kind); e.alt = ""; e.draggable = false;
    const w = kind === "h" ? S.flatW : kind === "t" ? S.rodW : S.G, h = kind === "o" ? S.cH : S.rodH;
    e.style.width = px(w); e.style.height = px(h); e._kind = kind; e._w = w; e._h = h; setXY(e, x, y); return e;
  }

  /* ---- the सैकड़ा | दहाई | इकाई table, its columns sized for the blocks it is to hold (o.cap: how many of each - user
     2026-12-08: the blocks as big as possible), at scale s. hRow: hundreds per row ---- */
  function geom(o, s){
    const S = sizes(s), cap = Object.assign({ h: 3, t: 9, o: 9 }, o.cap || {});
    /* (MT03A01_L02_S07 round 2, point 4: "increase little space between the ones blocks") o.cgK: the gap between cubes as a share
       of a cube; o.tExtra: room in the दहाई column for the gap round a broken hundred's ten rods (point 6) */
    if(o.cgK) S.cg = Math.max(S.cg, Math.round(S.G * o.cgK));
    const hc0 = Math.max(cap.h, 1), hRow = Math.max(1, Math.min(o.hRow || Math.min(hc0, 3), hc0)), hRows = Math.max(1, Math.ceil(cap.h / hRow));
    const oRow = o.oRow || 5, oRows = Math.max(1, Math.ceil(cap.o / oRow));
    const head = Math.round(Math.min(64, Math.max(34, 46 * s))), pad = S.pad, minC = Math.max(head * 2.7, 96 * s);
    const oc = Math.min(Math.max(cap.o, 1), oRow), tc = Math.max(cap.t, 1);
    /* (MT03A01_L02_S07 round 6, point 3: "arrange hundred blocks in two row ... I don't need whitespace") o.tRows 2: the tens stand in
       two rows as well (a broken hundred's ten rods the first row, the rest under them) - the column as tall as the hundreds' two
       rows, half as wide; a broken hundred's ten rods stand 5 + 5 (one ring) first, the rest in two rows beside them */
    const tRows = o.tRows > 1 && tc > 1 ? 2 : 1, tPer = tRows > 1 ? (tc > 10 ? 5 + Math.ceil((tc - 10) / 2) : Math.ceil(tc / 2)) : tc;
    let hW = Math.max(minC, hRow * S.flatW + (hRow - 1) * S.gap + 2 * pad);
    let tW = Math.max(minC, tPer * S.rodW + (tPer - 1) * S.rg + 2 * pad + (tRows > 1 && tc <= 10 ? 0 : (o.tExtra || 0)));
    let oW = Math.max(minC, oc * S.G + (oc - 1) * S.cg + 2 * pad);
    let inH = Math.max(hRows * S.rodH + (hRows - 1) * S.gap, oRows * S.cH + (oRows - 1) * S.cg, S.rodH, tRows * S.rodH + (tRows - 1) * S.gap);
    /* (MT03A01_L02_S07 round 37, point 4) o.frame { W, H }: the table drawn that size - the room over its blocks' own shared equally by
       the three columns, the height to the columns' insides (the blocks stay centred in them) */
    if(o.frame){ const dx = Math.max(0, o.frame.W - (hW + tW + oW)) / 3; hW += dx; tW += dx; oW += dx; inH += Math.max(0, o.frame.H - (head + inH + 2 * pad)); }
    return { S, cap, hRow, hRows, oRow, tRows, tExtra: o.tExtra || 0, head, pad, hW, tW, oW, inH, W: hW + tW + oW, H: head + inH + 2 * pad };
  }
  /* the biggest s whose table fits w x h - the best of a few hundreds-per-row */
  function fit(o, w, h, sMax){
    const hc = Math.max(1, (o.cap && o.cap.h) || 1);
    const rows = o.hRow ? [o.hRow] : [...new Set([hc, Math.ceil(hc / 2), Math.min(3, hc)])];
    let best = { s: .3, hRow: rows[0] };
    rows.forEach(r =>{ let lo = .2, hi = sMax || 3;
      for(let i = 0; i < 26; i++){ const m = (lo + hi) / 2, g = geom(Object.assign({}, o, { hRow: r }), m); if(g.W <= w && g.H <= h) lo = m; else hi = m; }
      if(lo > best.s) best = { s: lo, hRow: r }; });
    return best;
  }
  function mat(par, o){
    const g = geom(o, o.s || 1), S = g.S, { head, pad, hW, tW, oW, inH, W, H } = g;
    const x = o.cx - W / 2, y = o.y;
    const colX = { h: x, t: x + hW, o: x + hW + tW }, colW = { h: hW, t: tW, o: oW };
    const el = add(par, "div", "pv-table pvh-mat", "width:" + px(W) + ";height:" + px(H));
    /* (round 5, point 7 "when we highlight ones column in table, its border from right side get cut") the boxes are placed from
       the padding edge, so the ones column (and its head) ends at right:0 - inside the border - not at its width */
    const wOf = k => k === "o" ? "right:0" : "width:" + px(colW[k]);
    el.innerHTML = KINDS.map(k => '<div class="pvh-th pvh-th-' + k + '" style="left:' + px(colX[k] - x) + ';' + wOf(k) +
      ';height:' + px(head) + ';font-size:' + px(Math.round(head * .56)) + '"><span class="pv-hw">' + WORD[k] + '</span></div>').join("") +
      '<i class="pvh-div" style="left:' + px(hW - 1.5) + ';top:0;bottom:0"></i><i class="pvh-div" style="left:' + px(hW + tW - 1.5) + ';top:0;bottom:0"></i>' +
      KINDS.map(k => '<i class="pvh-col pvh-col-' + k + '" style="left:' + px(colX[k] - x) + ';' + wOf(k) + ';top:' + px(head) + ';bottom:0"></i>').join("");
    setXY(el, x, y);
    const top = y + head + pad;
    const M = { par, el, x, y, W, H, S, g, head, colX, colW, list: { h: [], t: [], o: [] },
                th: k => el.querySelector(".pvh-th-" + k), col: k => el.querySelector(".pvh-col-" + k) };
    M.cx = k => colX[k] + colW[k] / 2;
    /* a block's place: centred in its column for however many there are; more than the column was sized for close up */
    M.oPer = Math.min(g.oRow, Math.max(1, Math.floor((oW - 2 * pad + S.cg) / (S.G + S.cg) + 1e-6)));   // (round 33) the ones per row
    M.slot = (k, i, n)=>{
      if(k === "h"){ const fitRow = Math.max(1, Math.floor((hW - 2 * pad + S.gap) / (S.flatW + S.gap))), per = Math.max(Math.min(g.hRow, fitRow), Math.ceil(n / g.hRows));
        const rows = Math.ceil(n / per), r = Math.floor(i / per), c = Math.min(per, n - r * per);
        const step = c > 1 ? Math.min(S.flatW + S.gap, (hW - 2 * pad - S.flatW) / (c - 1)) : 0, gw = (c - 1) * step + S.flatW;
        const rh = rows > 1 ? Math.min(S.rodH + S.gap, (inH - S.rodH) / (rows - 1)) : 0, gh = (rows - 1) * rh + S.rodH;
        return { x: colX.h + (hW - gw) / 2 + (i % per) * step, y: top + (inH - gh) / 2 + r * rh }; }
      if(k === "t" && g.tRows > 1 && n > 1){
        /* two rows: up to ten, half in each row; more than ten (a hundred broken): its ten rods 5 + 5 on the left (their ring round
           them), a gap, the rest in two rows on the right */
        const big = n > 10, rest = n - 10, perR = big ? Math.ceil(rest / 2) : 0, per = big ? 5 + perR : Math.ceil(n / 2), gx = big ? g.tExtra : 0;
        const r = big ? (i < 10 ? Math.floor(i / 5) : (i - 10 < perR ? 0 : 1)) : Math.floor(i / per);
        const col = big ? (i < 10 ? i % 5 : 5 + (i - 10) % perR) : i % per;
        const step = per > 1 ? Math.min(S.rodW + S.rg, (tW - 2 * pad - gx - S.rodW) / (per - 1)) : 0, gw = (per - 1) * step + S.rodW + gx;
        const rh = Math.min(S.rodH + S.gap, inH - S.rodH), gh = rh + S.rodH;
        const c0 = big ? 0 : (per - Math.min(per, n - r * per)) * step / 2;   // (a short row centred)
        return { x: colX.t + (tW - gw) / 2 + c0 + col * step + (big && col >= 5 ? gx : 0), y: top + (inH - gh) / 2 + r * rh }; }
      if(k === "t"){ const step = n > 1 ? Math.min(S.rodW + S.rg, (tW - 2 * pad - S.rodW) / (n - 1)) : 0, gw = (n - 1) * step + S.rodW;
        return { x: colX.t + (tW - gw) / 2 + i * step, y: top + (inH - S.rodH) / 2 }; }
      /* (MT03A01_L02_S07 round 33: "the ones blocks is overlapping the dotted lines") the ones per row with a tolerance: T2's
         column is exactly five cubes wide, but the division gave 4.999999999999999 - four to a row */
      const per = M.oPer;
      const rows = Math.ceil(n / per), r = Math.floor(i / per), c = Math.min(per, n - r * per), gw = c * S.G + (c - 1) * S.cg;
      const rh = rows > 1 ? Math.min(S.cH + S.cg, (inH - S.cH) / (rows - 1)) : 0, gh = (rows - 1) * rh + S.cH;
      return { x: colX.o + (oW - gw) / 2 + (i % per) * (S.G + S.cg), y: top + (inH - gh) / 2 + r * rh };
    };
    M.relayout = (k, ms)=>{ const L = M.list[k]; L.forEach((b, i)=>{ const p = M.slot(k, i, L.length); ms ? glide(b, p, ms, false) : setXY(b, p.x, p.y); }); };
    /* a new block: it drops into its column (or flies in from `from`) and the column re-centres */
    /* (SME 2026-12-09, point 11: "when we add the block it should be same as file8, currently it feels like its moving from plus
       button") as File8's addBlock: the new block pops in AT its place in the column (no flight from the button); the others
       close up around it. `from` is no longer used */
    M.add = (k, from, quiet)=>{ const L = M.list[k], p = M.slot(k, L.length, L.length + 1);
      const b = blk(par, k, p.x, p.y, S); L.push(b);
      L.forEach((e, i)=>{ if(e !== b) glide(e, M.slot(k, i, L.length), 300, false); });
      pop(b); if(M._lit[k]){ inStep(b); b.classList.add("pvh-lc"); } if(!quiet) K.knock(); if(M.onAdd) M.onAdd(b); return b; };
    /* a block goes (the last one, or the one tapped) and the column closes up */
    M.removeAt = b =>{ if(!b) return; const L = M.list[b._kind], i = L.indexOf(b); if(i < 0) return; L.splice(i, 1);
      b.classList.add("pvh-out"); setTimeout(()=> b.remove(), 420); M.relayout(b._kind, 240); };
    M.remove = k => M.removeAt(M.list[k][M.list[k].length - 1]);
    M.fill = async (n, step)=>{ const d = split3(n);
      for(const k of KINDS) for(let i = 0; i < d[k]; i++){ M.add(k, null, step === 0); if(step) await wait(step); } };
    /* all of n's blocks at once, standing in their places (no drop, no sound) */
    M.put = n =>{ const d = split3(n); KINDS.forEach(k =>{ for(let i = 0; i < d[k]; i++) M.list[k].push(blk(par, k, 0, 0, S)); M.relayout(k); }); };
    M.fillKind = async (k, c, step)=>{ for(let i = 0; i < c; i++){ M.add(k); if(step) await wait(step); } };
    /* (user build 4: "the current highlight of blocks (table column) does not looks good … highlight only the blocks") the column's
       blocks glow softly (a block that comes while it is lit glows too); the head's word alone glows, no box, no tint */
    M._lit = {};
    /* (SME 2026-12-09, point 8) every lit block on one shared beat (a block lit later joins it in step, no stagger) */
    const inStep = b =>{ b.style.setProperty("--ph", -(performance.now() % 1200) + "ms"); };   // (the pulse's own delay - the pop keeps its own)
    M.lightCol = (k, on)=>{ on = on !== false; M._lit[k] = on; const h = M.th(k); if(h) h.classList.toggle("hl", on);
      M.list[k].forEach(b =>{ if(on && !b.classList.contains("pvh-lc")) inStep(b); b.classList.toggle("pvh-lc", on); }); };
    /* (user 2026-12-09: "when we highlight (pulse) the blocks the header of the table should also highlight just like File8") as File8's
       beatHead: the head's WORD glows and pops (.pv-hw-hl + a beat) - the strip stays as it is; a lit column's word stays up (.hl, above) */
    M.beatHead = k =>{ const h = M.th(k), w = h && h.querySelector(".pv-hw"); if(!w) return; w.classList.remove("pv-hw-hl"); void w.offsetWidth; w.classList.add("pv-hw-hl");
      if(K.beat) K.beat([w], 0); };
    /* (point 8) a block already pulsing is left to its pulse - a beat on top of it made it jump */
    M.beatCol = (k, step)=>{ M.beatHead(k); return K.beat ? K.beat(M.list[k].filter(b => !b.classList.contains("pvh-lc")), step == null ? 90 : step) : null; };
    M.wiggleCol = k => M.list[k].forEach(b => K.shake(b, 7));   // (build 4: the blocks alone - no amber column)
    /* an empty column (T4): a dashed box in the column's colour, centred in what shows of the column (the table's 3px border and the
       3px dividers taken off - user build 4: "remove 0 number from the table column and the card made inside it should be in the center");
       bump() - it swells once as the line says «कोई … नहीं» */
    M.zero = k =>{ const c = M.col(k); if(!c || c._z) return c && c._z;
      const BW = 3, IN = 10, l = colX[k] - x + (k === "h" ? 0 : 1.5), r = k === "o" ? W - 2 * BW : colX[k] - x + colW[k] - 1.5;
      const z = add(el, "div", "pvh-vbox pvh-vbox-" + k, "left:" + px(l + IN) + ";width:" + px(r - l - 2 * IN) + ";top:" + px(head + IN) + ";height:" + px(H - 2 * BW - head - 2 * IN));
      c._z = z; return z; };
    /* (user 2026-12-10: T4's gold frame "its border from left is missing in case of ikai") the frame is its own box, fitted INSIDE
       what shows of the column - clear of the dividers and of the table's border, which clipped the column's own edges */
    M.frame = (k, on)=>{ const c = M.col(k); if(!c) return; if(c._fr){ c._fr.remove(); c._fr = null; } if(on === false) return;
      const BW = 3, l = colX[k] - x + (k === "h" ? 0 : 1.5), r = k === "o" ? W - 2 * BW : colX[k] - x + colW[k] - 1.5;
      c._fr = add(el, "div", "pvh-zframe", "left:" + px(l) + ";width:" + px(r - l) + ";top:" + px(head) + ";height:" + px(H - 2 * BW - head)); };
    M.bumpZero = k =>{ const z = M.col(k) && M.col(k)._z; if(!z || K.reduce()) return;
      z.animate([{ scale: "1" }, { scale: "1.05", offset: .45 }, { scale: "1" }], { duration: 700, easing: "ease-in-out" }); z.classList.add("pvh-vlit"); setTimeout(()=> z.classList.remove("pvh-vlit"), 1400); };
    M.all = ()=> [el, ...M.list.h, ...M.list.t, ...M.list.o];
    M.fade = ()=> M.all().forEach(e => e.classList.add("pv-gone"));
    /* (SME 2026-12-10, round 2, T4: "when 0 is removed from 042 and it becomes 42, the table should display only Tens and Ones,
       and the Hundreds box should be removed") the सैकड़ा head and column fade, the table closes up to दहाई | इकाई and slides
       (with its blocks) to stay centred where it was */
    /* stay: no slide - दहाई | इकाई keep their places (T4's last screen, the three tables one above the other); ms 0: at once */
    M.dropHundreds = async (ms, stay)=>{ ms = ms == null ? 1100 : ms; const fadeMs = ms * .45, moveMs = ms - fadeMs;
      const gone = [M.th("h"), M.col("h"), el.querySelector(".pvh-div")].filter(Boolean);
      gone.forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fadeMs, easing: "ease-out", fill: "forwards" }));
      await wait(fadeMs); gone.forEach(e => e.remove());
      [...el.children].forEach(c =>{ const l = parseFloat(c.style.left); if(!isNaN(l)) c.style.left = px(l - hW); });
      el.style.width = px(W - hW); setXY(el, el._x + hW, el._y);
      M.x += hW; M.W = W - hW;
      if(stay) return;
      const dx = -hW / 2;
      await Promise.all([el, ...M.list.t, ...M.list.o].map(e => glide(e, { x: e._x + dx, y: e._y }, moveMs, false)));
      M.x += dx; };
    return M;
  }
  /* a digit box under each column (the keypad's boxes mode reads them through D._boxes(), left to right) */
  function digitRow(par, M, y, size, wide){
    const sz = size || 70, wf = wide || 1.05;   // (wide: T2's boxes hold 300 / 50 / 2 - SME 2026-12-10, round 2)
    const D = add(par, "div", "pvh-digrow", "width:" + px(M.W) + ";height:" + px(sz)); setXY(D, M.x, y);
    D.box = {};
    KINDS.forEach(k =>{ const b = add(D, "div", "pv-d pvh-dbox pvh-d" + k + " pv-qd", "width:" + px(sz * wf) + ";height:" + px(sz) +
        ";font-size:" + px(sz * .62) + ";left:" + px(M.cx(k) - M.x - sz * wf / 2)); b.textContent = "?"; D.box[k] = b; });
    D._boxes = ()=> KINDS.map(k => D.box[k]);
    D.set = (k, v)=>{ const b = D.box[k]; b.innerHTML = '<span class="pv-ch">' + v + '</span>'; b.classList.remove("pv-qd"); b.classList.add("pvh-on"); pop(b); K.knock(); };
    return D;
  }
  /* a number in its column colours (a stand-alone card); n may be a string ("042": T4's 42 with its 0 still shown) */
  function num3(par, n, cx, y, h, cls){
    const e = add(par, "div", "pv-num pvh-num " + (cls || ""), "height:" + px(h) + ";font-size:" + px(h * .7) + ";border-radius:" + px(h * .26));
    const s = String(n), ks = s.length === 3 ? KINDS : s.length === 2 ? ["t", "o"] : ["o"];
    e.innerHTML = s.split("").map((c, i)=> '<span class="pvh-n pvh-n' + ks[i] + '">' + c + '</span>').join("");
    setXY(e, cx, y); e._n = n; e.digit = k => e.querySelector(".pvh-n" + k); return e;
  }
  const digitsHTML = s => String(s).split("").map((c, i)=> '<span class="pvh-dg pvh-dg' + i + '">' + c + '</span>').join("");
  /* "352 = 300 + 50 + 2": one card per place in its column's colour (each digit its own span). withNum: the number and "=" first */
  function expansion(par, n, cx, y, h, withNum){
    const d = split3(n), row = add(par, "div", "pvh-exp", "height:" + px(h) + ";--h:" + px(h)), parts = {};
    const card = (txt, cls)=>{ const e = add(row, "div", "pv-num pvh-vc " + cls, "height:" + px(h) + ";font-size:" + px(h * .62) + ";border-radius:" + px(h * .26)); e.innerHTML = txt; return e; };
    const sym = t =>{ const e = add(row, "span", "pv-op pvh-sym", "font-size:" + px(h * .72)); e.textContent = t; return e; };
    if(withNum){ const s = String(n), ks = s.length === 3 ? KINDS : s.length === 2 ? ["t", "o"] : ["o"];
      parts.n = card(s.split("").map((c, i)=> '<span class="pvh-n pvh-n' + ks[i] + '">' + c + '</span>').join(""), "pvh-vc-n"); parts.eq = sym("="); }
    parts.h = card(digitsHTML(d.h * 100), "pvh-vc-h"); parts.p1 = sym("+");
    parts.t = card(digitsHTML(d.t * 10), "pvh-vc-t"); parts.p2 = sym("+");
    parts.o = card(digitsHTML(d.o), "pvh-vc-o");
    setXY(row, cx, y);
    Object.values(parts).forEach(e => e.classList.add("pv-hide"));
    row.parts = parts; return row;
  }
  /* (user 2026-12-09: "apart from the question and options the complete pages feels empty" - chose the NUMBER MACHINE) G5-G9:
     a machine with a funnel for each place (सैकड़ा | दहाई | इकाई, in the places' colours), a screen with a window for each place,
     gold gears turning and lights blinking. W: its width; H = .61 W. mouth(k): the top of k's funnel (the group's px);
     roll(k, v): k's window spins through digits and stops at v; show(n): n in the windows; run(ms): it whirs */
  function machine(par, cx, y, W){
    /* (user 2026-12-09: "remove ikai, dahai and saikra text and add some cool animation … add some cool sfx") the funnels carry no
       words - a funnel lit for a place GLOWS and hops (lab(k) is the funnel now). While the child thinks: the gears turn, the
       lights chase, the funnels bob and the ? ? ? twinkle. A part fed in: a glowing orb in its place's colour drops down the
       pipe into its window, the window spins like a slot machine (ticks) and lands with a ding and a sparkle; the run: gears
       race, lights flash, the screen sweeps, steam puffs and a happy machine sound. sfx(kind, i) - the machine's sounds: the
       game's own files (tt_*) and short WebAudio ticks / dings / whistles */
    const fH = Math.round(W * .22), bH = Math.round(W * .36), fT = Math.round(W * .03), H = fH + bH + fT, X = { h: .27, t: .5, o: .73 };
    const m = add(par, "div", "pvm pvm-art", "width:" + px(W) + ";height:" + px(H) + ";--W:" + px(W)); setXY(m, cx - W / 2, y);
    const art = "assets/number_machine/";
    const gear = (gx, gy, r, rev)=> '<img alt="" class="pvm-gear' + (rev ? " rev" : "") + '" src="' + art + 'number_gear.webp" style="left:' + px(gx - r) + ';top:' + px(gy - r) + ';width:' + px(2 * r) + ';height:' + px(2 * r) + '">';
    const sW = W * .66, sL = W * .17, wW = W * .17, sT = bH * .2, sH = bH * .56;
    m.innerHTML = KINDS.map((k, i) => '<div class="pvm-fun pvm-fun-' + k + '" style="left:' + px(W * X[k] - W * .1) + ';width:' + px(W * .2) + ';height:' + px(fH) + ';--i:' + i + '">' +
        '<img alt="" class="pvm-funnel-art" src="' + art + 'number_funnel_' + ({ h: "blue", t: "green", o: "amber" }[k]) + '.webp"></div>').join("") +
      '<div class="pvm-body" style="top:' + px(fH) + ';height:' + px(bH) + ';border-radius:' + px(W * .05) + '">' +
        '<img class="pvm-body-art" alt="" src="' + art + 'number_machine_body.webp">' +
        '<div class="pvm-bulbs">' + [0, 1, 2].map(i => '<i style="--i:' + i + '"></i>').join("") + '</div>' +
        '<div class="pvm-screen" style="left:' + px(sL) + ';width:' + px(sW) + ';top:' + px(sT) + ';height:' + px(sH) + '">' +
          KINDS.map((k, i) => '<div class="pvm-win pvm-win-' + k + '" style="left:' + px((X[k] - .17) * W - wW / 2) + ';width:' + px(wW) + ';--i:' + i + '"><span class="pvm-dg">?</span></div>').join("") + '</div>' +
        gear(W * .07, bH * .53, W * .04, false) + gear(W * .93, bH * .53, W * .04, true) + '</div>';
    /* the funnel art (4:3) stands on the body, 120% of its box wide: its mouth (the gold rim) ~.075 W below the machine's top */
    const fun = { w: W * .24, h: W * .18 }, fTop = fH * 1.06 - fun.h, mouthY = fTop + fun.h * .12, winY = fH + sT + sH / 2;
    const COL = { h: "#4D9BFF", t: "#5BD13A", o: "#FF9F1C" };
    const tone = (ac, f, to, delay, length, volume, type)=>{
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + length);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + length + .02); o.onended = ()=>{ o.disconnect(); g.disconnect(); }; };
    const file = (nm, v)=>{ try{ playSfxFile(nm, v); }catch(e){} };
    const noise = (ac, dur, f0, f1, vol)=>{ const t = ac.currentTime, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .2); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + dur + .02); s.onended = ()=>{ s.disconnect(); f.disconnect(); g.disconnect(); }; };
    const sfx = (kind, i = 0)=>{
      if(!m.isConnected || document.hidden || (typeof GamePause !== "undefined" && GamePause.paused)) return;
      const ac = _ac(); if(!ac) return;
      m.dataset.soundEvents = String(+(m.dataset.soundEvents || 0) + 1);
      const lo = isPlaying ? .6 : 1;                                     // (under a line, a little softer)
      if(kind === "appear"){ file("tt_panel_open", .45 * lo); }
      if(kind === "fly"){ file("tt_tray_fly", .55 * lo); }
      if(kind === "gulp"){ file("tt_bubble_pop", .6 * lo); tone(ac, 260 - i * 30, 120, .05, .18, .09 * lo, "sine"); }
      if(kind === "drop"){ tone(ac, 1100 - i * 120, 330, 0, .3, .05 * lo, "sine"); }            // the orb down the pipe: a falling whistle
      if(kind === "rise"){ tone(ac, 330, 1100 + i * 120, 0, .3, .05 * lo, "sine"); }
      if(kind === "tick"){ tone(ac, 2100 + i * 60, 1500, 0, .035, .05 * lo, "square"); }        // the window's slot-machine tick
      if(kind === "ding"){ const f = [1047, 1319, 1568][i] || 1319; tone(ac, f, f, 0, .45, .08 * lo, "sine"); tone(ac, f * 2, f * 2, .01, .25, .03 * lo, "sine"); }
      if(kind === "run"){ file("tt_machine_happy", .7 * lo); [0, .12, .24, .36, .48, .6].forEach((d, j)=> tone(ac, 180 + j * 25, 120, d, .1, .045 * lo, "triangle")); }
      if(kind === "pop"){ file("tt_bubble_pop", .55 * lo); file("tt_tray_fly", .4 * lo); }
      /* (user 2026-12-09: "only the number be broke and goes inside the funnel and add some cool sfx there") the number cracks out of
         its card (a snap and a pop), each digit pings as it drops into the funnel (a note up the scale), the funnel swallows */
      if(kind === "crack"){ noise(ac, .07, 3800, 1600, .16 * lo); tone(ac, 950, 380, 0, .09, .09 * lo, "triangle"); tone(ac, 1600, 1200, .03, .05, .04 * lo, "square"); }
      if(kind === "plink"){ const f = [1175, 1397, 1760][i % 3]; tone(ac, f * 1.5, f, 0, .09, .06 * lo, "sine"); tone(ac, f, f, .05, .22, .05 * lo, "sine"); tone(ac, 520, 170, .08, .14, .05 * lo, "sine"); }
      if(kind === "swallow"){ tone(ac, 340, 90, 0, .26, .11 * lo, "sine"); noise(ac, .18, 900, 250, .05 * lo); }
      if(kind === "shatter"){ noise(ac, .12, 4200, 2200, .14 * lo); [0, .03, .06, .1].forEach((d, j)=> tone(ac, 2400 + j * 380, 1900, d, .05, .035 * lo, "square")); tone(ac, 700, 240, 0, .12, .08 * lo, "triangle"); }
      if(kind === "crunch"){ noise(ac, .07, 1500, 600, .07 * lo); tone(ac, 300 - i * 20, 140, 0, .07, .04 * lo, "triangle"); }
      /* (user 2026-12-09: "in case of wrong attempt the machine will shake … like tom and jerry cartoon") a cartoon fit: the game's sad
         machine, a wobbling boing and a rattle of loose parts */
      if(kind === "tantrum"){ file("tt_machine_sad", .55 * lo);
        const o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(), t = ac.currentTime;
        o.type = "triangle"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + .18); o.frequency.exponentialRampToValueAtTime(150, t + .75);
        v.frequency.value = 14; vg.gain.value = 40; v.connect(vg).connect(o.frequency);
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09 * lo, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .8);
        o.connect(g).connect(ac.destination); o.start(t); v.start(t); o.stop(t + .85); v.stop(t + .85); o.onended = ()=>{ o.disconnect(); g.disconnect(); v.disconnect(); vg.disconnect(); };
        for(let j = 0; j < 12; j++) tone(ac, 260 + (j % 3) * 70, 150, .05 + j * .055, .04, .045 * lo, "square"); }
      if(kind === "clank"){ tone(ac, 190 + (i % 2) * 40, 110, 0, .05, .05 * lo, "square"); noise(ac, .03, 2600, 1800, .04 * lo); }
    };
    const M = { el: m, W, H, fH, sfx };
    m._numberMachine = M;
    M.win = k => m.querySelector(".pvm-win-" + k);
    M.fun = k => m.querySelector(".pvm-fun-" + k);
    M.lab = k => M.fun(k);                                                // (the words are gone: the funnel itself lights)
    /* (user 2026-12-09: the funnel's movement "makes it look fake") a lit funnel only GLOWS - it never moves (no beat, no hop):
       glow(k, ms) for a while, glow(k, true / false) on / off */
    M.glow = (k, v)=>{ const f = M.fun(k); if(!f) return; clearTimeout(f._gT); f.classList.toggle("pvh-lit", v !== false);
      if(typeof v === "number") f._gT = setTimeout(()=> f.classList.remove("pvh-lit"), v); };
    M.screen = ()=> m.querySelector(".pvm-screen");
    M.mouth = k =>({ x: m._x + W * X[k], y: m._y + mouthY });
    M.set = (k, v)=>{ const w = M.win(k); w.querySelector(".pvm-dg").textContent = String(v); w.classList.add("on"); };
    M.show = n =>{ const d = split3(n); KINDS.forEach(k => M.set(k, d[k])); };
    /* a glowing orb in k's colour down k's pipe into its window (up: from the window out of the funnel) */
    M.orb = (k, up)=>{ const r = W * .035, x = W * X[k] - r, y0 = fH * .9 - r, y1 = winY - r;
      sfx(up ? "rise" : "drop", KINDS.indexOf(k));
      if(K.reduce()) return wait(60);
      const o = add(m, "i", "pvm-orb", "width:" + px(2 * r) + ";height:" + px(2 * r) + ";left:" + px(x) + ";top:" + px(up ? y1 : y0) + ";--c:" + COL[k]);
      const a = o.animate([{ translate: "0 0", scale: ".6", opacity: .2 }, { opacity: 1, scale: "1", offset: .2 }, { translate: "0 " + px(up ? y0 - y1 : y1 - y0), scale: ".7", opacity: .9 }],
                          { duration: 340, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards" });
      return a.finished.catch(()=>{}).then(()=> o.remove()); };
    M.sparkle = k =>{ if(K.reduce()) return; const w = M.win(k), b = add(m, "div", "pvm-spark", "left:" + px(W * X[k]) + ";top:" + px(winY) + ";--c:" + COL[k]);
      for(let i = 0; i < 8; i++){ const s = add(b, "i", ""); s.style.setProperty("--a", (i * 45 + 20) + "deg"); }
      w.classList.remove("land"); void w.offsetWidth; w.classList.add("land"); setTimeout(()=> b.remove(), 800); };
    M.roll = async (k, v, ms)=>{ const w = M.win(k), g = w.querySelector(".pvm-dg"), i0 = KINDS.indexOf(k); w.classList.add("on", "rolling");
      const t0 = performance.now(); let i = 0;
      while(m.isConnected && !K.reduce() && performance.now() - t0 < (ms || 520)){ g.textContent = String((v + 3 + i * 7) % 10); sfx("tick", i); i++; await wait(60 + i * 4); }
      g.textContent = String(v); w.classList.remove("rolling"); pop(g); sfx("ding", i0); M.sparkle(k); };
    /* the funnel swallows: its rim flashes (the art does not squash) */
    /* (user 2026-12-09: "the number does not feels like its going inside the funnel") the funnel's opening: a box over the dark oval of
       the art (240 x 180: the oval x 10..229, y 6..34), its bottom rounded as the oval - what drops into it is cut off by the front
       rim, so it goes IN; sink(el, k, c) - el (its middle at c, the group's px) drops into k's opening; rise(el, k) - el comes up
       out of it (left in the opening; the page takes it out) */
    const s1 = W / 1000, hrx = 106 * s1, hry = 13 * s1, hcy = fTop + 20 * s1, HOLE_UP = 600;
    M.hole = k =>{ const h0 = m.querySelector(".pvm-hole-" + k); if(h0) return h0;
      const h = add(m, "div", "pvm-hole pvm-hole-" + k, "width:" + px(2 * hrx) + ";height:" + px(HOLE_UP + hry) + ";border-radius:0 0 " + px(hrx) + " " + px(hrx) + " / 0 0 " + px(hry) + " " + px(hry));
      h._l = W * X[k] - hrx; h._t = hcy - HOLE_UP; setXY(h, h._l, h._t); return h; };
    M.above = (k, hh)=>({ x: m._x + W * X[k], y: m._y + hcy - hh / 2 - 2 });   // where a thing hh high stands, its bottom at the oval's middle
    M.sink = async (el, k, c, ms)=>{ const h = M.hole(k), cs = getComputedStyle(el), rot = cs.rotate, scl = cs.scale;
      el.getAnimations().forEach(a => a.cancel()); el.style.rotate = rot; el.style.scale = scl; el.style.zIndex = "1";
      h.appendChild(el); const w = el.offsetWidth, hh = el.offsetHeight, lx = c.x - m._x - h._l, ly = c.y - m._y - h._t;
      if(el.classList.contains("pvh-fly")) setXY(el, lx, ly); else setXY(el, lx - w / 2, ly - hh / 2);
      const k1 = parseFloat(scl) || 1, drop = hh * k1 + 2 * hry + 8;
      if(!K.reduce()) await el.animate([{ translate: "0 0", filter: "brightness(1)" }, { translate: "0 " + px(drop), filter: "brightness(.45)" }],
                                        { duration: ms || 280, easing: "cubic-bezier(.55,0,.9,.45)", fill: "forwards" }).finished.catch(()=>{});
      el.remove(); };
    M.rise = async (el, k)=>{ const h = M.hole(k), w = el.offsetWidth, hh = el.offsetHeight;
      el.getAnimations().forEach(a => a.cancel()); el.style.scale = ".5"; el.style.zIndex = "1"; h.appendChild(el);
      setXY(el, hrx - w / 2, HOLE_UP + hry + 4);                                   // (under the front rim: out of sight)
      if(!K.reduce()) await el.animate([{ translate: "0 0" }, { translate: "0 " + px(-(hh * .5 + 2 * hry + 30)) }], { duration: 320, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }).finished.catch(()=>{}); };
    /* (user 2026-12-09: "in case of wrong attempt the machine will shake with some animation, (like tom and jerry cartoon)") a cartoon
       fit: it jumps, squashes and wobbles side to side, the gears spin backwards, the lights flash amber, the ? ? ? rattle in their
       windows, smoke puffs out of the top - with its sounds; then it settles (wrong answers are never red - QA) */
    M.tantrum = ()=>{ sfx("tantrum"); if(K.reduce()) return; m.classList.remove("tantrum"); void m.offsetWidth; m.classList.add("tantrum");
      M.puff(true); clearTimeout(m._tT); m._tT = setTimeout(()=> m.classList.remove("tantrum"), 1150); };
    /* the machine grows (k) about its middle - the page has room once what stood above it has gone */
    M.grow = (k, ms)=>{ m.style.transformOrigin = "50% 50%"; if(!K.reduce()) m.animate([{ scale: "1" }, { scale: String(k) }], { duration: ms || 600, easing: "cubic-bezier(.3,1.25,.5,1)" }); m.style.scale = String(k); };
    M.gulp = (k, quiet)=>{ const f = M.fun(k); f.classList.remove("gulp"); void f.offsetWidth; f.classList.add("gulp"); if(!quiet) sfx("gulp", KINDS.indexOf(k)); };
    /* (user 2026-12-09: "add sfx for machine") the machine's motor while it works: a low hum with a wobble, the gears clanking;
       rev() - it speeds up for the run; off with motor(false) (or by itself when the page goes) */
    M.motor = on =>{ const ac = _ac();
      if(on === false){ if(m._mot) m._mot.stop(); m._mot = null; return; }
      if(!ac || m._mot || document.hidden || (typeof GamePause !== "undefined" && GamePause.paused)) return;
      m.dataset.soundEvents = String(+(m.dataset.soundEvents || 0) + 1);
      const t = ac.currentTime, out = ac.createGain(), lp = ac.createBiquadFilter(), o1 = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      lp.type = "lowpass"; lp.frequency.value = 380; o1.type = "sawtooth"; o1.frequency.value = 55; o2.type = "square"; o2.frequency.value = 82.5; g2.gain.value = .3;
      lfo.frequency.value = 6; lg.gain.value = .012; out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(.045, t + .35);
      lfo.connect(lg).connect(out.gain); o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(out).connect(ac.destination);
      [o1, o2, lfo].forEach(o => o.start(t));
      let n = 0; const iv = setInterval(()=>{ if(!m.isConnected || document.hidden){ M.motor(false); return; } sfx("clank", n++); }, 240);
      m._mot = { o1, lp, stop(){ clearInterval(iv); const e = ac.currentTime; try{ out.gain.cancelScheduledValues(e); out.gain.setValueAtTime(out.gain.value || .04, e); out.gain.exponentialRampToValueAtTime(.0001, e + .4);
        [o1, o2, lfo].forEach(o => o.stop(e + .45)); }catch(err){} setTimeout(()=>{ try{ out.disconnect(); }catch(err){} }, 600); } }; };
    M.rev = ()=>{ const ac = _ac(), mo = m._mot; if(!ac || !mo) return; const t = ac.currentTime;
      mo.o1.frequency.cancelScheduledValues(t); mo.o1.frequency.setValueAtTime(55, t); mo.o1.frequency.exponentialRampToValueAtTime(95, t + .5); mo.o1.frequency.exponentialRampToValueAtTime(60, t + 1.4);
      mo.lp.frequency.setValueAtTime(380, t); mo.lp.frequency.linearRampToValueAtTime(900, t + .5); mo.lp.frequency.linearRampToValueAtTime(400, t + 1.4); };
    M.puff = smoke =>{ if(K.reduce()) return; [[.1, -1], [.9, 1], [.16, -1], [.84, 1]].forEach(([fx, dir], i)=>{
      const p = add(m, "i", "pvm-puff" + (smoke ? " pvm-smoke" : ""), "left:" + px(W * fx) + ";top:" + px(fH + bH * .05) + ";--dx:" + px(dir * W * .05) + ";animation-delay:" + (i * 160) + "ms");
      setTimeout(()=> p.remove(), 1400 + i * 160); }); };
    M.run = ms =>{ m.classList.add("run"); m.classList.remove("rumble"); void m.offsetWidth; m.classList.add("rumble");
      sfx("run"); M.rev(); M.puff(); clearTimeout(m._runT); m._runT = setTimeout(()=> m.classList.remove("run", "rumble"), ms || 1500); };
    return M;
  }
  /* ---- a screen's content in one layer that moves as a whole: centred on both axes, it moves aside (glides) when a
     new row comes in (user 2026-12-08). Its children are placed in its own px; local() turns stage px into them ---- */
  function group(par){ const G = add(par, "div", "pvh-grp"); setXY(G, 0, 0);
    G.local = p =>({ x: p.x - G._x, y: p.y - G._y });
    G.moveTo = (y, ms)=> glide(G, { x: G._x, y }, ms == null ? 520 : ms, false);
    /* centre the span top..bottom (its own px) on the area's middle */
    G.centre = (A, top, bot, ms)=>{ const y = A.cy - (top + bot) / 2; if(!ms) { setXY(G, G._x, y); return Promise.resolve(); } PVSFX.move(); return G.moveTo(y, ms); };
    return G; }
  /* the tutorial card's scene stands off by the card's border / margin (its layout offsets miss them): put it right */
  function scene(host){ const sc = K.scene(host);
    if(host.closest(".tut-card")){ const fix = ()=>{ if(!sc.isConnected) return; const st = $("stage").getBoundingClientRect(), r = sc.getBoundingClientRect(), k = st.width / 1333 || 1;
        const dx = (r.left - st.left) / k, dy = (r.top - st.top) / k;
        if(Math.abs(dx) > .5 || Math.abs(dy) > .5){ sc.style.left = px(parseFloat(sc.style.left || 0) - dx); sc.style.top = px(parseFloat(sc.style.top || 0) - dy); } };
      requestAnimationFrame(fix); [120, 450, 900].forEach(ms => setTimeout(fix, ms)); }
    return sc; }
  /* push the speaker's "the page is waiting for the child" state while an interaction runs (QA BUG_09) */
  const waiting = (C, live, busy)=> (C.waits = C.waits || []).push({ live, busy });
  /* a role's clip with its words' cues: fns[name] runs when the clip reaches data.cues[role][name] */
  const cu = (C, role, fns, fb)=>{ const all = C.slide.data.cues || {}, T = all[C.right(role)] || all[role] || {};
    return C.cue(role, Object.keys(fns).map(k => [T[k] != null ? T[k] : (fb && fb[k] != null ? fb[k] : .5), fns[k]])); };
  /* (user 2026-12-09) a line's replay WITH its animation, for the speaker (pvReplay): fns / fb as cu (only the effects that can run
     again - lights, beats, flashes, a hand), end() puts the page back as it was; or a function that plays the line its own way */
  const fx = (C, role, fns, fb, end)=>{ (C.fx = C.fx || {})[role] = typeof fns === "function" ? fns :
    ()=> cu(C, role, fns, fb).then(()=>{ if(end) end(); }, e =>{ try{ if(end) end(); }catch(_){} throw e; }); };
  /* the amber wiggle of a wrong box / card (QA checklist: wrong answers are never red) */
  const amber = el =>{ if(!el) return; el.classList.remove("pvh-amber"); void el.offsetWidth; el.classList.add("pvh-amber"); K.shake(el, 9);
    setTimeout(()=> el.classList.remove("pvh-amber"), 1000); };
  /* File8's light on a number being said (user 2026-12-08: "the same as file8 - yellow"): lit (on / off) or flash (on, off
     after ms); a beat with it. Cards, boxes, labels and the digits inside a card all take it */
  const lit = (el, on)=>{ if(!el) return; clearTimeout(el._litT); el.classList.toggle("pvh-lit", on !== false); if(on !== false && K.beat) K.beat([el], 0); };
  const flash = (el, ms)=>{ if(!el) return; lit(el); el._litT = setTimeout(()=> el.classList.remove("pvh-lit"), ms || 1200); };
  const pulse = el => flash(el, 1300);
  /* sounds: a rising note per copy, and the "it became one" sparkle */
  const note = i =>{ try{ const f = 523.25 * Math.pow(2, i / 6); _tone([f, f * 1.5], "triangle", .16, .07); }catch(e){} };
  const fuseSfx = big =>{ try{ playSfxFile("sfx_whoosh", .45); PVSFX.magic(); setTimeout(()=> _tone(big ? [784, 988, 1175, 1568] : [784, 1047, 1319], "sine", big ? .6 : .45, .08), 140); }catch(e){} };
  /* the flash where blocks become one: a soft light and ten little stars flying out */
  function burst(par, cx, cy, r){ const b = add(par, "div", "pvh-burst", "left:" + px(cx) + ";top:" + px(cy) + ";--r:" + px(r));
    for(let i = 0; i < 10; i++){ const s = add(b, "i", ""); s.style.setProperty("--a", (i * 36 + 8) + "deg"); s.style.setProperty("--d", px(r * (.95 + (i % 3) * .22))); }
    setTimeout(()=> b.remove(), 1100); }
  /* the + box of the Grade 2 files (File6 / 7 / 8 / 10: ONE white box, halves [block +] with a thin line between, each half
     its own button) - here a half for each kind asked; h: its height */
  /* opt.minus (G2 - SME 2026-12-09, point 6: "add minus button which is missing"): each half is [− block +], two buttons of the
     same make (b.mi, b.dot); the half itself is no button then */
  /* opt.split (MT03A01_L02_S07 round 25 - the user 2026-12-16, after File1's G2 / T3: "do the same in file2 as well where we have
     buttons"): one box per kind, each its own .pv-src-bar (S[k].bar; S.bars all of them) - placed one by one by the page */
  function sources(par, kinds, h, opt){
    const pm = !!(opt && opt.minus);
    if(opt && opt.split){ const S = { bars: [] };
      kinds.forEach(k =>{ const s = sources(par, [k], h, { minus: pm }); s.bar.classList.add("pvh-one"); S[k] = s[k]; S[k].bar = s.bar; S.bars.push(s.bar); });
      return S; }
    const bar = add(par, "div", "pv-src-bar pvh-srcbar pv-hide" + (pm ? " pvh-pm" : ""), "height:" + px(h)), S = {};
    kinds.forEach((k, i)=>{ if(i) add(bar, "i", "pv-src-div");
      const b = add(bar, pm ? "div" : "button", "pv-src pvh-src-" + k); if(!pm) b.type = "button"; b._kind = k;
      const ih = k === "o" ? h * .36 : h * .7, iw = k === "h" ? ih / FLAT.ar : k === "t" ? ih / K.ROD.ar : ih / K.CUBE.ar;
      const blkH = '<span class="pv-src-blk" style="width:' + px(Math.max(iw, 26)) + '"><img alt="" src="' + SRC(k) + '" style="width:' + px(iw) + ';height:' + px(ih) + '"></span>';
      b.innerHTML = pm ? '<button type="button" class="pv-plus pvh-mi" aria-label="' + WORD[k] + ' हटाइए">−</button>' + blkH + '<button type="button" class="pv-plus pvh-pl" aria-label="' + WORD[k] + ' जोड़िए">+</button>'
                       : blkH + '<span class="pv-plus">+</span>';
      if(!pm) b.setAttribute("aria-label", WORD[k]); b.dot = b.querySelector(pm ? ".pvh-pl" : ".pv-plus"); b.mi = b.querySelector(".pvh-mi"); S[k] = b; });
    S.bar = bar; S.place = (cx, y)=> setXY(bar, cx - bar.offsetWidth / 2, y); return S;
  }
  /* the check button (user 2026-12-08: a new design) - the lesson's gold pill (as the → button) with a tick and its word */
  function checkBtn(par, label){ const b = add(par, "button", "pvh-check off"); b.type = "button"; b.setAttribute("aria-label", label);
    /* (user build 4: "remove the circle and text inside the check button, keep only the check icon and the design of button should be same as next button") */
    b.innerHTML = '<svg class="pvh-chk-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.8l4.8 4.7L19.5 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return b; }
  /* nothing takes a tap while a line plays (user 2026-12-08) - the styles stop the pointer (body.vo-busy); this the rest */
  const quiet = ()=> !isPlaying;
  /* the group (its own span 0..hC, W wide) grows into the room left when the + box goes (user 2026-12-08), centred on the
     area - by up to 1.32; on the tutorial card never into Swiftie's corner (smaller, or moved right just enough) */
  function grow(G, A, hC, W, ms, lc, kMax){ ms = ms || 620; lc = lc == null ? A.cx : lc;     // lc: the content's middle in the group's own px
    let k = Math.max(1, Math.min(kMax || 1.32, (A.h - 24) / hC, (A.w - 24) / W)), cx = A.cx;
    if(A.sw && A.cy + k * hC / 2 > A.sw.y){ k = Math.max(1, Math.min(k, (A.x1 - 24 - A.sw.x) / W)); if(cx - k * W / 2 < A.sw.x) cx = A.sw.x + k * W / 2; }
    G.style.transformOrigin = px(lc) + " " + px(hC / 2);
    G.animate([{ scale: "1" }, { scale: String(k) }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)" }); G.style.scale = String(k);   // (build 4: the move's own ease - no overshoot)
    PVSFX.move(); return glide(G, { x: cx - lc, y: A.cy - hC / 2 }, ms, false).catch(()=>{}); }

  /* (round 25) the per-column boxes (sources opt.split): each at its column's middle (xOf(k), the layer's px = the stage's), inside
     the stage, neighbours 14 px apart - a narrow column's box pushes the one on its left over */
  function placeBoxes(B, xOf, y){ const GAP = 14, ks = KINDS.filter(k => B[k]), bw = {}, bx = {};
    ks.forEach(k =>{ bw[k] = B[k].bar.offsetWidth; bx[k] = Math.max(12, Math.min(1321 - bw[k], xOf(k) - bw[k] / 2)); });
    for(let i = ks.length - 1; i > 0; i--){ const a = ks[i - 1], b = ks[i]; if(bx[a] + bw[a] + GAP > bx[b]) bx[a] = bx[b] - GAP - bw[a]; }
    ks.forEach(k => setXY(B[k].bar, bx[k], y)); }

  return { FLAT, WORD, KINDS, SRC, AREA, split3, placeVal, sizes, blk, geom, fit, mat, digitRow, num3, expansion, machine, group, scene, waiting, cu, fx,
           amber, lit, flash, pulse, note, fuseSfx, burst, sources, checkBtn, quiet, grow, placeBoxes };
})();
const HTO_JOIN = HTO.FLAT.JOIN;


PVModules.HTO_MEET = {
  /* deck slide 3 + user 2026-12-08: "first the ones block appears, then its copies move and make the tens block, the tens
     block's copies move and make 100, with a cool animation and sfx, in sync with the VO; while the ones line plays only the
     ones is lit, and so on". One cube pops in in the middle; it moves aside and ten copies of it fly up into a stack (a
     rising note each) that becomes one rod in a burst of light; the two move aside and ten copies of the rod fly in side by
     side, close up and become the hundred. The recap lights each in turn - only the one being said */
  mount(host, slide){
    const K = PVK, sc = HTO.scene(host), C = K.ctx(slide, sc), A = HTO.AREA.tut, cu = (r, f, fb)=> HTO.cu(C, r, f, fb);
    state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
    const mk = (html, cls)=>{ const e = K.add(sc, "div", "pvh-label " + cls); e.innerHTML = html; e.classList.add("pv-hide"); return e; };
    /* (SME 2026-12-10: "In T1, Replace text with: 1 सैकड़ा = 100   1 दहाई = 10   1 इकाई = 1") */
    const L = [mk('<b class="pvh-n pvh-no">1</b> इकाई = <b class="pvh-n pvh-no">1</b>', "pvh-label-o"),
               mk('<b class="pvh-n pvh-nt">1</b> दहाई = <b class="pvh-n pvh-nt">10</b>', "pvh-label-t"),
               mk('<b class="pvh-n pvh-nh">1</b> सैकड़ा = <b class="pvh-n pvh-nh">100</b>', "pvh-label-h")];
    const lw = L.map(e => e.offsetWidth || 200), lh = L[0].offsetHeight || 62, GAP = 54, gapS = 6, LG = 24;
    const rodH = Math.max(180, Math.min(330, Math.floor((A.w - lw[0] - lw[1] - 2 * GAP - 9 * gapS) * K.ROD.ar / 10), A.h - LG - lh - 20));
    const S = HTO.sizes(rodH / 100);
    /* the ten rods' row never runs off the area (under Swiftie): as wide as the room left beside the cube and the rod, at most
       a gap apart, at least the hundred's own width (then they touch, as the flat is built) */
    const SW = A.sw.x;                                  // Swiftie's right edge (stage px) - nothing slides under him
    const room = A.x1 - SW - Math.max(S.G, lw[0]) - Math.max(S.rodW, lw[1]) - 2 * GAP;
    const spreadW = Math.max(S.flatW, Math.min(10 * S.rodW + 9 * gapS, room)), stepR = (spreadW - S.rodW) / 9;
    const base = A.y0 + (A.h - (rodH + LG + lh)) / 2 + rodH;
    const wOf = (i, wide)=> i === 0 ? Math.max(S.G, lw[0]) : i === 1 ? Math.max(S.rodW, lw[1]) : Math.max(wide ? spreadW : S.flatW, lw[2]);
    /* (SME 2026-12-09, point 2: "swap the position of blocks (hundred, then tens, then ones), animation starting with ones") the
       stations stand hundred | ten | one from the LEFT - item i (0 the one, 1 the ten, 2 the hundred) is laid out right to left;
       the one still comes first, then the ten made beside it (on its left), then the hundred */
    const centres = (n, wide)=>{ const ws = Array.from({ length: n }, (_, i)=> wOf(i, wide)), tw = ws.reduce((a, b)=> a + b, 0) + (n - 1) * GAP;
      let x = A.cx - tw / 2; if(x < SW) x = Math.min(SW, A.x1 - tw);   /* centred; nudged right only as far as clears Swiftie */
      const out = new Array(n); for(let i = n - 1; i >= 0; i--){ out[i] = x + ws[i] / 2; x += ws[i] + GAP; } return out; };
    let cube = null, rod = null, flat = null, X = centres(1).concat([A.cx, A.cx]);
    const ROOF = A.y0 - 8;   // (build 4) a flight's arc never rises past this - the card's inner top edge is ~18px above it
    const item = i => [[cube, L[0]], [rod, L[1]], [flat, L[2]]][i];
    const bw = i => i === 0 ? S.G : i === 1 ? S.rodW : S.flatW;
    const placeLabel = (i, ms)=> ms ? K.glide(L[i], { x: X[i], y: base + LG }, ms, false) : (K.setXY(L[i], X[i], base + LG), Promise.resolve());
    /* the stations move apart, centred as a whole, to make room for the next */
    async function layout(n, wide, ms){ X = centres(n, wide).concat(X.slice(n)); const mv = [];
      for(let i = 0; i < n; i++){ const [b, l] = item(i); if(b) mv.push(K.glide(b, { x: X[i] - bw(i) / 2, y: b._y }, ms, false));
        if(!l.classList.contains("pv-hide")) mv.push(placeLabel(i, ms)); }
      if(mv.length){ PVSFX.move(); await Promise.all(mv); } }
    /* only the one being said is lit (its label yellow, the block glowing) */
    const focus = i =>{ for(let j = 0; j < 3; j++){ const [b, l] = item(j); if(b) b.classList.toggle("pvh-glow", j === i); HTO.lit(l, false); }
      if(i == null) return; const [b, l] = item(i); if(!l.classList.contains("pv-hide")) HTO.lit(l); if(b && K.beat) K.beat([b], 0); };
    const showLabel = i =>{ placeLabel(i); K.show(L[i]); focus(i); };
    K.run(C, async ()=>{
      await C.wait(250);
      await C.say("intro");
      /* «यह एक इकाई है» - one cube, in the middle */
      const putCube = ()=>{ if(cube) return; cube = HTO.blk(sc, "o", X[0] - S.G / 2, base - S.cH, S); K.pop(cube); HTO.burst(sc, X[0], base - S.cH / 2, 70); PVSFX.appear(); PVSFX.land(); focus(0); };
      await cu("one", { cube: putCube, label: ()=> showLabel(0) }, { cube: .1, label: .6 });
      putCube(); showLabel(0);
      /* «दस इकाइयाँ एक के ऊपर एक रखें» - the cube moves aside, ten copies of it fly up into a stack; «तो बन गई एक दहाई» - a rod */
      focus(null); await layout(2, false, 520); C.guard();
      const step = K.CUBE.pitch * S.G, cubes = [];
      const stackTen = async ()=>{ for(let i = 0; i < 10; i++){ const c = HTO.blk(sc, "o", cube._x, cube._y, S); c.classList.add("pvh-copy"); cubes.push(c);
          const ty = base - S.cH - i * step;
          HTO.note(i); K.glide(c, { x: X[1] - S.G / 2, y: ty }, 440, Math.max(.01, Math.min(cube._y, ty) - ROOF)).then(()=> PVSFX.land()); await C.wait(165); }
        await C.wait(460); };
      let stacking = null, fused = false;
      const toRod = ()=>{ if(fused || !C.alive()) return; fused = true; rod = HTO.blk(sc, "t", X[1] - S.rodW / 2, base - S.rodH, S);
        cubes.forEach(c => c.remove()); K.pop(rod); HTO.burst(sc, X[1], base - S.rodH / 2, S.rodH * .5); HTO.fuseSfx(false); focus(1); };
      await cu("ten", { go: ()=>{ stacking = stackTen(); focus(null); }, rod: ()=>{ (stacking || Promise.resolve()).then(toRod, ()=>{}); }, label: ()=>{ (stacking || Promise.resolve()).then(()=>{ toRod(); showLabel(1); }, ()=>{}); } },
               { go: .02, rod: .55, label: .8 });
      if(stacking) await stacking; C.guard(); toRod(); showLabel(1);
      /* «अब दस दहाइयों को एक साथ रखें» - the two move aside, ten copies of the rod fly in side by side; «तो बन गया एक सैकड़ा» - they
         close up (each over its neighbour's side face, exactly how the flat is built) and become the hundred */
      focus(null); await layout(3, true, 520); C.guard();
      const rods = [], x0 = X[2] - spreadW / 2;
      const layTen = async ()=>{ for(let j = 0; j < 10; j++){ const r = HTO.blk(sc, "t", rod._x, rod._y, S); r.classList.add("pvh-copy"); rods.push(r);
          HTO.note(j); K.glide(r, { x: x0 + j * stepR, y: base - S.rodH }, 470, Math.max(.01, base - S.rodH - ROOF)).then(()=> PVSFX.land()); await C.wait(150); }
        await C.wait(480); };
      let laying = null, joined = null;
      const join = ()=> joined || (joined = (async ()=>{ if(laying) await laying; if(!C.alive()) return; PVSFX.move();
        await Promise.all(rods.map((r, j)=> K.glide(r, { x: X[2] - S.flatW / 2 + j * S.rodW * HTO_JOIN, y: base - S.rodH }, 560, false)));
        if(!C.alive()) return;
        flat = HTO.blk(sc, "h", X[2] - S.flatW / 2, base - S.rodH, S); rods.forEach(r => r.remove()); K.pop(flat);
        HTO.burst(sc, X[2], base - S.rodH / 2, S.rodH * .75); HTO.fuseSfx(true); focus(2); })());
      await cu("hundred", { go: ()=>{ laying = layTen(); focus(null); }, join: ()=>{ join(); }, label: ()=>{ join().then(()=> showLabel(2), ()=>{}); } }, { go: .02, join: .5, label: .85 });
      await join(); C.guard(); showLabel(2);
      await layout(3, false, 520); C.guard();
      /* the recap: each lit as it is said, the others not */
      focus(null);
      const recapFx = { o: ()=> focus(0), t: ()=> focus(1), h: ()=> focus(2) }, recapFb = { o: .05, t: .38, h: .7 };
      HTO.fx(C, "recap", recapFx, recapFb, ()=> focus(null));   // (user 2026-12-09: the speaker replays the recap with its lights)
      await cu("recap", recapFx, recapFb);
      focus(null);
      GameBus.emit("hto_demo_done", { slide_id: slide.id });
      setNavActive(true);
    });
  }
};

PVModules.HTO_MAT = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = HTO.scene(host), C = K.ctx(slide, sc), n = d.n, D3 = HTO.split3(n), cu = (r, f, fb)=> HTO.cu(C, r, f, fb);
    const tut = !!host.closest(".tut-card"), A = tut ? HTO.AREA.tut : HTO.AREA.main, mode = d.mode, G = HTO.group(sc);
    state.ownsAudio = true; state.locked = false; setNavActive(false); pvReplay(C);
    if(tut) setSwMood("teach"); else { $("navBtn").style.display = "none"; setSwMood("point"); }
    const toLocal = el => G.local(K.centre(el, sc));

    /* ---- deck slide 4: compose 352 - the table alone in the middle; its boxes come under it (all of it moving up to
       stay centred) with 300, 50, 2; then they become the number 352 (SME 2026-12-10, round 2: no "352 = 300 + 50 + 2" at the end) ---- */
    if(mode === "compose"){
      const dz = 76, gD = 18, cardH = 86;
      const F = HTO.fit({ cap: D3 }, A.w, A.h - (gD + cardH + 8), 2.6);   // (one row under the table now - the digits, then the number in their place)
      const M = HTO.mat(G, { cx: A.cx, y: 0, s: F.s, hRow: F.hRow, cap: D3 });
      /* (SME 2026-12-09, point 3: "the below number will form one number") the three digit boxes slide together and become ONE
         number card where they stand; it then moves left to start "352 = 300 + 50 + 2" on the same row */
      const D = HTO.digitRow(G, M, M.H + gD, dz, 1.75), yCard = M.H + gD + (dz - cardH) / 2;
      const card = HTO.num3(G, n, A.cx, yCard, cardH, "pvh-answer");
      const PV = { h: 100, t: 10, o: 1 };   // (SME 2026-12-10, round 2: "replace 3 -> 300, 5 -> 50, 2 -> 2")
      [M.el, D, card].forEach(e => e.classList.add("pv-hide"));
      G.centre(A, 0, M.H);
      const join = async ()=>{
        PVSFX.move();
        const mv = HTO.KINDS.map(k =>{ const b = D.box[k], a = toLocal(b), c = toLocal(card.digit(k));
          return b.animate([{ translate: "0px 0px" }, { translate: (c.x - a.x) + "px " + (c.y - a.y) + "px" }], { duration: 560, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }).finished.catch(()=>{}); });
        await Promise.all(mv);
        K.show(card); card.classList.remove("pv-pop"); D.classList.add("pv-hide"); PVSFX.appear(); HTO.burst(G, A.cx, yCard + cardH / 2, 90);
        card.animate([{ scale: ".9" }, { scale: "1.08", offset: .55 }, { scale: "1" }], { duration: 460, easing: "ease-out" }); };
      K.run(C, async ()=>{
        await C.wait(250);
        await cu("intro", { table: ()=> K.showTable({ el: M.el }) }, { table: .1 });
        K.showTable({ el: M.el });
        await cu("count", { h: ()=> M.fillKind("h", D3.h, 140), t: ()=> M.fillKind("t", D3.t, 110), o: ()=> M.fillKind("o", D3.o, 120) }, { h: .2, t: .45, o: .7 });
        await G.centre(A, 0, M.H + gD + dz, 520); K.show(D);
        for(const k of HTO.KINDS){
          M.lightCol(k);
          await cu(k, { beat: ()=> M.beatCol(k, k === "o" ? 80 : 100), digit: ()=>{ D.set(k, D3[k] * PV[k]); HTO.flash(D.box[k], 1100); } }, { beat: .3, digit: .75 });
          if(D.box[k].classList.contains("pv-qd")) D.set(k, D3[k] * PV[k]);
          M.lightCol(k, false);
        }
        let joining = null;
        await cu("num", { h: ()=> HTO.flash(D.box.h, 900), t: ()=> HTO.flash(D.box.t, 900), o: ()=> HTO.flash(D.box.o, 900), card: ()=>{ joining = join(); } }, { h: .1, t: .2, o: .3, card: .45 });
        if(joining) await joining; C.guard(); K.show(card); HTO.flash(card, 1200);
        GameBus.emit("hto_demo_done", { slide_id: slide.id, n });
        setNavActive(true);
      });
      return;
    }

    /* ---- deck slide 5: decompose 231 - the number alone in the middle; it BREAKS into "200 + 30 + 1" where it stands (user
       2026-12-10: "first we show 231 and then it will be broken down to 200 + 30 + 1 with some cool animation and sfx" - after the
       SME's "not 231 = 200 + 30 + 1"); the table and the + box come in under it (all of it centred again); the hand builds the hundreds, the child the tens and
       the ones (only that half of the box live); the box goes, the rest centres; the number and its parts lit as said ---- */
    if(mode === "decompose"){
      const rowH = 82, gT = 22, gB = 20, barH = 104, topH = rowH;
      const F = HTO.fit({ cap: D3 }, A.w, A.h - (topH + gT + gB + barH), 2.6);
      const E = HTO.expansion(G, n, A.cx, 0, rowH, false), P = E.parts;
      const top = HTO.num3(G, n, A.cx, 0, rowH, "pvh-top");
      const M = HTO.mat(G, { cx: A.cx, y: topH + gT, s: F.s, hRow: F.hRow, cap: D3 });
      const yBar = M.y + M.H + gB;
      const B = HTO.sources(G, HTO.KINDS, barH); B.place(A.cx, yBar);
      const btn = B; HTO.KINDS.forEach(k => btn[k].classList.add("off"));
      [top, M.el].forEach(e => e.classList.add("pv-hide"));
      G.centre(A, 0, rowH);
      const S = M.S, cnt = k => M.list[k].length;
      const fromBtn = k =>{ const c = toLocal(btn[k].dot); return { x: c.x - (k === "h" ? S.flatW / 2 : k === "t" ? S.rodW / 2 : S.G / 2), y: c.y - (k === "o" ? S.cH : S.rodH) / 2 }; };
      let live = null, fin = false, busy = true;
      HTO.waiting(C, ()=> !fin && !!live, ()=> busy);
      const sync = ()=> HTO.KINDS.forEach(k =>{ btn[k].classList.toggle("off", k !== live); btn[k].classList.toggle("pulse", k === live); });
      const childStep = k => new Promise(res =>{
        let idleT = 0, said = null, hand = false;
        const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || live !== k) return; if(pvIdleVisual()) placeNudge(btn[k].dot); busy = true;
          said = C.say(k).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
        btn[k].onclick = ()=>{ if(!C.alive() || live !== k || !hand || !HTO.quiet()) return;
          stopNudge(); PVSFX.plus(); M.add(k, fromBtn(k));
          if(cnt(k) >= D3[k]){ clearTimeout(idleT); live = null; sync(); M.lightCol(k, false);
            Promise.resolve(said).then(()=> C.wait(500)).then(res, ()=>{}); }
          else arm(); };
        live = k; sync(); M.lightCol(k);
        HTO.fx(C, k, { hand: ()=>{ if(live === k) placeNudge(btn[k].dot); } }, { hand: .05 });   // (user 2026-12-09: the speaker - the hand on the button again)
        said = HTO.cu(C, k, { hand: ()=>{ hand = true; placeNudge(btn[k].dot); } }, { hand: .05 })
          .then(()=>{ said = null; busy = false; if(live === k) arm(); }, ()=>{});
      });
      K.run(C, async ()=>{
        await C.wait(250);
        await C.say("intro");
        await cu("num", { card: ()=>{ K.show(top); HTO.flash(top, 1200); } }, { card: .1 });
        K.show(top);
        /* it breaks: the number swells and trembles (a rising buzz), cracks with a flash and a whoosh, its card is gone and its
           three digits spring apart to where 200, 30 and 1 will stand. Then, as the line says each part, the digit grows into it:
           its card pops round it and its zeros tumble in one by one (a pop each); a + pops in before 30 and before 1 */
        const loose = {}, fs = parseFloat(top.style.fontSize) || rowH * .7, fsP = rowH * .62;
        const breakUp = async ()=>{
          const shiver = top.animate([{ scale: "1", rotate: "0deg" }, { scale: "1.08", rotate: "-2deg", offset: .25 }, { scale: "1.1", rotate: "2deg", offset: .5 },
            { scale: "1.12", rotate: "-2deg", offset: .75 }, { scale: "1.14", rotate: "0deg" }], { duration: 700, easing: "ease-in", fill: "forwards" });
          try{ _tone([330, 392, 494, 587], "triangle", .5, .05); }catch(e){}
          await shiver.finished.catch(()=>{}); C.guard();
          HTO.KINDS.forEach(k =>{ const c = toLocal(top.digit(k));
            const d = K.add(G, "span", "pvh-loose pvh-n pvh-n" + k, "left:" + K.px(c.x) + ";top:" + K.px(c.y) + ";font-size:" + K.px(fs * 1.14));
            d.textContent = top.digit(k).textContent; d._x = c.x; d._y = c.y; loose[k] = d; });
          const cc = toLocal(top); HTO.burst(G, cc.x, cc.y, 120);
          try{ playSfxFile("sfx_whoosh", .45); PVSFX.magic(); }catch(e){}
          top.animate([{ opacity: 1, scale: "1.14" }, { opacity: 0, scale: "1.5" }], { duration: 260, easing: "ease-out", fill: "forwards" });
          setTimeout(()=> top.classList.add("pv-hide"), 270);
          await Promise.all(HTO.KINDS.map((k, j)=>{ const d = loose[k], to = toLocal(P[k].querySelector(".pvh-dg0"));
            return d.animate([{ translate: "0px 0px", scale: "1", rotate: "0deg" },
                              { translate: (to.x - d._x) * .55 + "px " + (-34 - (j === 1 ? 14 : 0)) + "px", scale: "1.15", rotate: (j - 1) * 14 + "deg", offset: .5 },
                              { translate: (to.x - d._x) + "px " + (to.y - d._y) + "px", scale: String(fsP / (fs * 1.14)), rotate: "0deg" }],
              { duration: 620, delay: j * 60, easing: "cubic-bezier(.3,.7,.35,1)", fill: "forwards" }).finished.catch(()=>{}); }));
          C.guard(); };
        const grow = k =>{ const d = loose[k]; if(!d) return; loose[k] = null;
          const zs = [...P[k].querySelectorAll(".pvh-dg")].slice(1);
          zs.forEach(z => z.style.opacity = "0");
          K.show(P[k]); d.remove(); try{ PVSFX.appear(); }catch(e){}
          zs.forEach((z, i)=> setTimeout(()=>{ z.style.opacity = "";
            z.animate([{ scale: "0", translate: "-0.4em 0", rotate: "-90deg" }, { scale: "1.25", offset: .6 }, { scale: "1", translate: "0 0", rotate: "0deg" }],
                      { duration: 380, easing: "cubic-bezier(.3,1.4,.5,1)" }); try{ PVSFX.pop(); }catch(e){} }, 220 + i * 200)); };
        await breakUp();
        const sayP = k => HTO.KINDS.forEach(x => HTO.lit(P[x], x === k));
        await cu("sent", { h: ()=>{ grow("h"); sayP("h"); }, t: ()=>{ K.show(P.p1); grow("t"); sayP("t"); }, o: ()=>{ K.show(P.p2); grow("o"); sayP("o"); } }, { h: .4, t: .62, o: .85 });
        HTO.KINDS.forEach(grow);
        HTO.KINDS.forEach(k =>{ K.show(P[k]); HTO.lit(P[k], false); }); K.show(P.p1); K.show(P.p2);
        /* (user build 5: "the plus button should appear when we have to make blocks, so first numbers will appear then table
           then buttons") the table comes in as the sentence moves up to make room; the + box only when the blocks are to be made */
        let moving = null;
        const comeIn = ()=>{ if(moving) return; moving = G.centre(A, 0, M.y + M.H, 700); K.showTable({ el: M.el }); };
        /* (user 2026-12-09: «यह एक सैकड़ा, दहाई और इकाई की तालिका है» - "the header of table should pulse with sync of VO … same as file8")
           each head's word glows and pops as the line names it (File8's beatHead) */
        await cu("table", { in: comeIn, h: ()=> M.beatHead("h"), t: ()=> M.beatHead("t"), o: ()=> M.beatHead("o") }, { in: .05, h: .19, t: .37, o: .53 });
        comeIn(); await moving; C.guard();
        await C.wait(300); K.show(B.bar); await G.centre(A, 0, yBar + barH, 700); C.guard();
        /* the hundreds by the hand (the deck: "auto tapping using hand nudge"); the other two halves stay off */
        const H = K.hand(sc); let tapping = null;
        btn.h.classList.remove("off"); M.lightCol("h");
        await cu("h", { tap: ()=>{ tapping = (async ()=>{ for(let i = 0; i < D3.h; i++){ await H.tap(K.centre(btn.h.dot, sc)); PVSFX.plus(); M.add("h", fromBtn("h")); await K.wait(420); } H.off(); })(); } }, { tap: .45 });
        if(tapping) await tapping; C.guard(); H.off(); btn.h.classList.add("off"); M.lightCol("h", false);
        await C.say("you");
        busy = false;
        await childStep("t"); C.guard();
        await childStep("o"); C.guard();
        fin = true; busy = true; stopNudge(); B.bar.classList.add("pv-gone");
        /* the box goes; the sentence and the table grow into the room it leaves (as G2), centred */
        await HTO.grow(G, A, M.y + M.H, M.W); C.guard();
        const doneFx = { num: ()=>{ HTO.KINDS.forEach(k => HTO.flash(P[k], 1100)); setSwMood("happy"); },
                         h: ()=>{ HTO.flash(P.h, 900); M.beatCol("h", 120); }, t: ()=>{ HTO.flash(P.t, 900); M.beatCol("t", 90); }, o: ()=>{ HTO.flash(P.o, 900); M.beatCol("o", 80); } },
              doneFb = { num: .15, h: .32, t: .45, o: .56 };
        HTO.fx(C, "done", doneFx, doneFb, ()=> setSwMood("teach"));   // (user 2026-12-09: the speaker - with its lights)
        await cu("done", doneFx, doneFb);
        GameBus.emit("hto_demo_done", { slide_id: slide.id, n });
        setSwMood("teach"); setNavActive(true);
      });
      return;
    }

    /* ---- deck slide 7: count the blocks of 153, type the digits. The keypad stands at ONE place on the right (user
       2026-12-08: the table bigger on the left, the digits under it as before); the boxes fill सैकड़ा -> दहाई -> इकाई; a
       wrong box wiggles with its own line (WR1 / WR2 / WR3 + only the right keys); the right digits stay ---- */
    if(mode === "read"){
      const PADW = 316, PADH = 356, padX = A.x1 - PADW, L = { x0: A.x0, x1: padX - 36 }, cx = (L.x0 + L.x1) / 2;
      const dz = 80, gD = 18, cardH = 76, gC = 22;
      const F = HTO.fit({ cap: D3 }, L.x1 - L.x0, A.h - (gD + dz + gC + cardH), 2.8);
      const M = HTO.mat(G, { cx, y: 0, s: F.s, hRow: F.hRow, cap: D3 });
      /* (user 2026-12-09: "after correct attempt, the number (digit) below should be forming the number, currently new number gets formed
         using the digit but three digit still remain below the table") the card stands ON the digits' row: the three boxes slide
         together into it and go (as T2) - nothing left under the table */
      const D = HTO.digitRow(G, M, M.H + gD, dz), yCard = M.H + gD + (dz - cardH) / 2;
      const card = HTO.num3(G, n, cx, yCard, cardH, "pvh-answer"); card.classList.add("pv-hide");
      M.el.classList.add("pv-hide"); D.classList.add("pv-hide");
      G.centre(A, 0, M.H + gD + dz);
      const wrongOf = v => HTO.KINDS.filter((k, j)=> String(v || "")[j] !== String(D3[k]));
      /* (user build 4: «ध्यान से देखिए कितने … हैं» - "highlight the blocks as well so that kid got attention and count it") every level */
      /* (user 2026-12-09: "in case of wrong attempt the relevant blocks should also wiggle") the column's blocks wiggle with its box */
      const say = async (ks, lvl)=>{ for(const k of ks){ HTO.amber(D.box[k]); M.lightCol(k); M.beatCol(k, 90); M.wiggleCol(k);
          HTO.fx(C, (lvl >= 2 ? "w2_" : "w1_") + k, ()=> say([k], lvl));   // (the speaker: this line with its wiggle again)
          await C.say((lvl >= 2 ? "w2_" : "w1_") + k).finally(()=> M.lightCol(k, false)); } };
      /* (user 2026-12-09: «पहले सैकड़ा, फिर दहाई, फिर इकाई» - "its blocks should pulse with sync of VO") each column's blocks and its
         head pulse as the line names it */
      const pulse = k =>{ HTO.KINDS.forEach(x => M.lightCol(x, x === k)); M.beatCol(k, 90); };
      const unlit = ()=> HTO.KINDS.forEach(x => M.lightCol(x, false));
      const PFB = { h: .66, t: .79, o: .9 };
      HTO.fx(C, "prompt", { h: ()=> pulse("h"), t: ()=> pulse("t"), o: ()=> pulse("o") }, PFB, unlit);
      /* (user 2026-12-09: "after correct attempt the numbers below the table will combine and make one number 153") the three digits
         fly out of their boxes into the number card (as T2), then it lights. toG: a point on screen in the (grown) group's own px */
      const toG = el =>{ const c = K.centre(el, sc), k = parseFloat(G.style.scale) || 1, o = (G.style.transformOrigin || "0px 0px").split(" ").map(parseFloat);
        return { x: o[0] + (c.x - G._x - o[0]) / k, y: o[1] + (c.y - G._y - o[1]) / k }; };
      let joined = null;
      const join = ()=> joined || (joined = (async ()=>{
        const mv = HTO.KINDS.map(k =>{ const b = D.box[k], a = toG(b), c = toG(card.digit(k));
          return b.animate([{ translate: "0px 0px" }, { translate: (c.x - a.x) + "px " + (c.y - a.y) + "px" }], { duration: 560, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }).finished.catch(()=>{}); });
        PVSFX.move(); await Promise.all(mv);
        K.show(card); card.classList.remove("pv-pop"); D.classList.add("pv-hide"); PVSFX.appear();
        const cc = toG(card); HTO.burst(G, cc.x, cc.y, 90);
        card.animate([{ scale: ".9" }, { scale: "1.08", offset: .55 }, { scale: "1" }], { duration: 460, easing: "ease-out" });
        HTO.flash(card, 1400); })());
      HTO.fx(C, "correct", { card: ()=> HTO.flash(card, 1400) }, { card: .45 });
      /* (user build 4: "first time we introduce the keypad … teach the kid what to do with hand nudge") the keypad opens for
         the first box and a hand shows the way as the line says it: the hundreds blocks (count them) -> the keypad -> the box.
         It presses nothing - the number is the child's */
      const teach = async P =>{ P.openFirst(); stopNudge(); await C.wait(450); C.guard();
        HTO.fx(C, "teach", ()=> teachLine(P));   // (user 2026-12-09: the speaker - the hand shows the way again)
        await teachLine(P); };
      const teachLine = async P =>{
        const H = K.hand(sc), at = e => K.centre(e, sc), blk = M.list.h[0] || M.col("h");
        const key = i => P.pad.querySelectorAll(".pv-key")[i], below = (e, dy)=>{ const c = at(e); return { x: c.x, y: c.y + dy }; };
        try{
          await cu("teach", {
            count: ()=>{ H.on(at(blk)); M.lightCol("h"); M.beatCol("h", 0); },
            /* along the keypad's top row, 1 -> 3: "these keys" - no key pressed, none singled out, never resting on one */
            pad: ()=>{ M.lightCol("h", false); H.to(below(key(0), 16), 600).then(()=> C.alive() && H.to(below(key(2), 16), 1500)); },   // (still moving when the line reaches «इस डिब्बे»)
            box: ()=>{ H.to(at(D.box.h), 700).then(()=>{ if(C.alive()) HTO.flash(D.box.h, 1100); }); } },
            { count: .08, pad: .43, box: .75 });
        } finally { M.lightCol("h", false); H.off(); setTimeout(()=> H.el.remove(), 400); } };
      K.run(C, async ()=>{
        await C.wait(200);
        await K.numpad(C, { answer: n, target: D, split: true, ltr: true, keepRight: true, noShake: true, colCheck: true, reask: "prompt",
          padAt: { x: padX, y: A.cy - PADH / 2 },
          onReady: P =>{ P.place(padX, A.cy - (P.pad.offsetHeight || PADH) / 2);
            cu("prompt", { show: ()=>{ K.showTable({ el: M.el }); M.fill(n, 120); }, boxes: ()=> K.show(D), h: ()=> pulse("h"), t: ()=> pulse("t"), o: ()=> pulse("o") },
               Object.assign({ show: .04, boxes: .5 }, PFB))
              .finally(unlit)
              .then(()=>{ K.showTable({ el: M.el }); K.show(D); return d.teach && C.has("teach") ? teach(P) : null; })
              .then(()=>{ if(C.alive()) P.ready(); }, ()=>{}); },
          onRight: async ()=>{ D.classList.add("ok"); },
          /* the keypad gone: the table, its digits and the number card centred in the whole area, grown into the room */
          sayCorrect: ()=> HTO.grow(G, A, M.H + gD + dz, M.W, 560, cx, 1.25).then(()=> cu("correct", { card: join }, { card: .45 })).then(()=> join()),
          /* (SME 2026-12-09, point 5) one column at a time: its own three levels - «ध्यान से देखिए, कितने …», then «यहाँ … है», then
             that line with only the right key lit; the next column only once this one is right */
          ladder: async (w, P, j)=>{
            const ks = j != null ? [HTO.KINDS[j]] : wrongOf(P.last);
            if(w >= 3) P.guideKeys();
            await say(ks, w);
            P.reask = ()=> say(ks, w); } });
      });
      return;
    }

    /* ---- deck slide 8: build 356 with the Grade 2 + box (user 2026-12-08: "the same as file 6, 7, 8 and 10").
       (SME 2026-12-09, point 6) every half live from the start, each [− block +]: + adds, − takes one away (a block tapped in the
       table goes back too); a kind stops at its target + 1 (4 hundreds, 6 tens, 7 ones); nothing tappable and no hand while a
       line plays - the hand only after it ends. Idle: the last line again, the top number's digits lighting as it names them
       (no wiggle, no pulsing blocks). Wrong (File8's game): 1st - the wrong columns wiggle with «ध्यान से देखिए…»; from the 2nd -
       one wrong column at a time, «इसमें सैकड़ा कम / ज़्यादा है।» with only the button that puts it right live, pulsing, the hand on
       it; right, it locks and the next; then the check pulses. Right: the box and the button go and the table grows ---- */
    const tH = 78, gT = 18, gB = 22, barH = 104, dz = 76, gD = 16;
    const cap = { h: D3.h + 1, t: D3.t + 1, o: D3.o + 1 }, MAX = cap;
    const F = HTO.fit({ cap }, A.w, A.h - (tH + gT + gB + barH), 2.4);
    const top = HTO.num3(G, n, A.cx, 0, tH, "pvh-target");
    const M = HTO.mat(G, { cx: A.cx, y: tH + gT, s: F.s, hRow: F.hRow, cap });
    const yBar = M.y + M.H + gB;
    const B = HTO.sources(G, HTO.KINDS, barH, { minus: true }), chk = HTO.checkBtn(G, "जाँचें");
    const D = HTO.digitRow(G, M, M.y + M.H + gD, dz); D.classList.add("pv-hide");
    /* the + box and the button, side by side, centred */
    { const bw = B.bar.offsetWidth, cw = chk.offsetWidth || 170, gap = 28, x = A.cx - (bw + gap + cw) / 2;
      K.setXY(B.bar, x, yBar); K.setXY(chk, x + bw + gap, yBar + (barH - (chk.offsetHeight || 62)) / 2); }
    [top, M.el, chk].forEach(e => e.classList.add("pv-hide"));
    G.centre(A, 0, yBar + barH);
    const cnt = k => M.list[k].length;
    let guided = null, solving = false, wrong = 0, fin = false, busy = true, idleT = 0, last = "prompt";
    const locked = new Set();
    HTO.waiting(C, ()=> !fin, ()=> busy || isPlaying);
    const right = k => cnt(k) === D3[k];
    /* what a kind's buttons may do now */
    const live = k => !busy && !fin && (guided ? guided === k : !solving && !locked.has(k));
    const canAdd = k => live(k) && cnt(k) < (guided ? D3[k] : MAX[k]);
    const canTake = k => live(k) && cnt(k) > (guided ? D3[k] : 0);
    const sync = ()=>{
      HTO.KINDS.forEach(k =>{ const b = B[k];
        b.dot.classList.toggle("off", !canAdd(k)); b.mi.classList.toggle("off", !canTake(k));
        b.dot.disabled = !canAdd(k); b.mi.disabled = !canTake(k);
        b.dot.classList.toggle("pulse", guided === k && canAdd(k)); b.mi.classList.toggle("pulse", guided === k && canTake(k));
        b.classList.toggle("done", locked.has(k) && !fin);
        M.lightCol(k, guided === k && !busy);
        M.list[k].forEach(x => x.classList.toggle("pvh-tap", canTake(k))); });
      const can = !busy && !fin && !guided && HTO.KINDS.some(k => cnt(k) > 0);
      chk.classList.toggle("off", !can); chk.disabled = !can; chk.classList.toggle("pulse", can && solving); };
    M.onAdd = b => b.addEventListener("click", ()=> tapBlock(b));
    /* where the hand goes when the child waits */
    const target = ()=>{ if(guided) return cnt(guided) < D3[guided] ? B[guided].dot : B[guided].mi;
      if(solving) return chk;
      const k = HTO.KINDS.find(x => !right(x)); if(!k) return chk;
      return cnt(k) < D3[k] ? B[k].dot : B[k].mi; };
    /* the top number's digits light as the line names its places (3 सैकड़े, 5 दहाइयाँ, 6 इकाइयाँ); wig: the wrong columns'
       blocks shake too (the 1st wrong check only) */
    const digits = (role, wig)=> HTO.cu(C, role, Object.fromEntries(HTO.KINDS.map(k => [k, ()=>{ HTO.flash(top.digit(k), 1100); if(wig && !right(k)) M.wiggleCol(k); }])),
                                        { h: .25, t: .5, o: .75 });
    const play = (role, wig)=> role === "prompt" || role === "wr1" ? digits(role, wig) : C.say(role);
    HTO.fx(C, "prompt", ()=> digits("prompt").finally(()=> sync()));
    HTO.fx(C, "wr1", ()=> digits("wr1").finally(()=> sync()));
    /* a line: nothing takes a tap and no hand until it ends (SME 2026-12-09) */
    const speak = async (role, wig)=>{ stopNudge(); clearTimeout(idleT); busy = true; sync(); last = role;
      try{ await play(role, wig); } finally { busy = false; } if(!C.alive()) return; sync(); arm(); };
    const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || fin || busy) return;
        const vis = pvIdleVisual();   // (checklist: the 1st reminder is the line only)
        speak(last).then(()=>{ if(vis && C.alive() && !fin && !busy) placeNudge(target()); }, ()=>{}); }, IDLE_MS); };
    /* File8's solve: the next wrong column, its line, only its helping button; none left - the check pulses */
    const step = async ()=>{
      guided = HTO.KINDS.find(k => !right(k) && !locked.has(k)) || null;
      if(!guided){ last = "prompt"; sync(); placeNudge(chk); arm(); return; }
      const k = guided; await speak(k + (cnt(k) < D3[k] ? "_less" : "_more"));
      if(C.alive() && guided === k) placeNudge(target()); };
    const changed = k =>{
      if(guided === k && right(k)){ locked.add(k); stopNudge(); try{ _tone([660, 990], "sine", .25, .07); }catch(e){} guided = null; sync(); step().catch(()=>{}); return; }
      sync(); arm(); if(guided) placeNudge(target()); };
    const take = k =>{ const L = M.list[k]; if(!L.length) return; stopNudge(); PVSFX.unpop(); M.removeAt(L[L.length - 1]); changed(k); };
    const tapBlock = b =>{ if(!C.alive() || !HTO.quiet() || !canTake(b._kind)) return;
      stopNudge(); PVSFX.unpop(); M.removeAt(b); changed(b._kind); };
    HTO.KINDS.forEach(k =>{
      B[k].dot.addEventListener("click", ()=>{ if(!C.alive() || !HTO.quiet() || !canAdd(k)) return;
        stopNudge(); PVSFX.plus(); M.add(k); changed(k); });
      B[k].mi.addEventListener("click", ()=>{ if(!C.alive() || !HTO.quiet() || !canTake(k)) return; take(k); }); });
    chk.addEventListener("click", async ()=>{
      if(!C.alive() || fin || busy || chk.disabled || !HTO.quiet()) return;
      stopNudge(); clearTimeout(idleT); PVSFX.tap();
      if(HTO.KINDS.every(right)){
        fin = true; busy = true; sync(); HTO.KINDS.forEach(k => M.lightCol(k, false));
        recordResult(slide, wrong === 0);
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrong + 1, score: wrong === 0 ? 1 : 0, response: String(n) }); }catch(e){}
        GameBus.emit("hto_built", { slide_id: slide.id, phase: slide.phase, value: wrong === 0, first_try: wrong === 0, attempts: wrong + 1, latency_ms: Date.now() - state.slideStart });
        sfxCorrect(); try{ confettiCannon(); }catch(e){} setSwMood("happy"); C.late = wrong > 0;
        /* the box and the button go; the table grows into the room they leave */
        B.bar.classList.add("pv-gone"); chk.classList.add("pv-gone"); K.show(D);
        await HTO.grow(G, A, D._y + dz, M.W);
        const say = x =>{ HTO.KINDS.forEach(j => M.lightCol(j, j === x)); D.set(x, D3[x]); HTO.flash(D.box[x], 1000); HTO.flash(top.digit(x), 1000); M.beatCol(x, 90); };
        await HTO.cu(C, "correct", { h: ()=> say("h"), t: ()=> say("t"), o: ()=> say("o"), n: ()=>{ M.lightCol("o", false); HTO.flash(top, 1400); } },
                     { h: .2, t: .4, o: .6, n: .8 }).catch(()=>{});
        HTO.KINDS.forEach(k =>{ M.lightCol(k, false); if(D.box[k].classList.contains("pv-qd")) D.set(k, D3[k]); });
        await C.wait(500); completeSlide(wrong === 0); return;
      }
      wrong++; busy = true; sync();
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0 }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong });
      sfxWrongSoft(); setSwMood("tryagain"); K.shake(chk, 7);
      await C.wait(350).catch(()=>{});
      if(!C.alive()) return;
      setSwMood("point");
      if(wrong === 1){ await speak("wr1", true).catch(()=>{}); return; }
      /* the 2nd wrong check on: the columns put right one at a time; those already right are done */
      solving = true; HTO.KINDS.forEach(k =>{ if(right(k)) locked.add(k); });
      await step().catch(()=>{});
    });
    K.run(C, async ()=>{
      K.show(top); K.showTable({ el: M.el }); K.show(B.bar); K.show(chk); await C.wait(250);
      await speak("prompt");
    });
  }
};

PVModules.HTO_CONTRAST = {
  /* deck slide 6 + user 2026-12-08: the number ABOVE its table (not beside it), the blocks bigger, a new look for the empty
     column. 402, 420, 42 one at a time: each digit comes in as the line names its place; an empty column gets a big soft
     0 (no hatching); on «शून्य बताता है» the 0 in the number lights and the column's 0 hops (42: the 0 then drops out of
     the number); the pair moves out to the left, the next comes in from the right; at the end all three side by side. आगे 5s later */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = HTO.scene(host), C = K.ctx(slide, sc), cu = (r, f, fb)=> HTO.cu(C, r, f, fb);
    /* the tables are full width, so they stay above Swiftie's head (centred in the card's room above it) */
    const T = HTO.AREA.tut, A = { x0: T.x0, x1: T.x1, y0: T.y0 - 8, y1: T.sw.y }; A.w = A.x1 - A.x0; A.h = A.y1 - A.y0; A.cx = (A.x0 + A.x1) / 2; A.cy = (A.y0 + A.y1) / 2;
    state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
    const nums = d.nums || [402, 420, 42], OFF = 1400, cap = { h: 4, t: 4, o: 2 };
    /* (SME 2026-12-09, point 4: "no need to show empty box in the table, need to arrange the tables vertically (stack one upon
       another) and number will be in the right side of table") - the LAST screen only (user 2026-12-09): the three tables one above
       the other, each number to the RIGHT of its table, level with its middle; an empty column there shows nothing (no dashed box) */
    const cardH = 92, gR = 40;
    const cw0 = (()=>{ const t = HTO.num3(sc, "402", 0, -999, cardH, "pvh-side"); const w = t.offsetWidth || 190; t.remove(); return w; })();
    const gC = 20, F = HTO.fit({ cap }, A.w, A.h - cardH - gC, 2.4);   // (the one-at-a-time screens: number above, as before)
    const zeroOf = n =>{ const D3 = HTO.split3(n); return n < 100 ? "h" : HTO.KINDS.find(k => D3[k] === 0); };
    const tint = (M, k, ms)=>{ const c = M.col(k); if(!c) return; c.classList.add("pvh-col-lit"); clearTimeout(c._tt); c._tt = setTimeout(()=> c.classList.remove("pvh-col-lit"), ms || 1500); };
    /* a table at (tx = its middle, y) with its number on the right, level with the table's body */
    const pair = (G, n, s3, tx, y, s, hRow, h)=>{ const M = HTO.mat(G, { cx: tx, y, s, hRow, cap });
      const card = HTO.num3(G, s3, 0, 0, h, "pvh-side"); K.setXY(card, M.x + M.W + gR + card.offsetWidth / 2, y + M.head + (M.H - M.head) / 2 - h / 2);
      return { M, card }; };
    /* (user 2026-12-09, on the SME's point 4: "all 3 the table and number should be like it was earlier, just at last when we show
       all the table together … vertically") 402, 420, 42 one at a time exactly as before - the number above its table */
    async function one(i, n){
      const G = HTO.group(sc), D3 = HTO.split3(n), s3 = n < 100 ? "0" + n : String(n);
      const card = HTO.num3(G, s3, A.cx, 0, cardH, "pvh-side");
      const M = HTO.mat(G, { cx: A.cx, y: cardH + gC, s: F.s, hRow: F.hRow, cap });
      card.querySelectorAll(".pvh-n").forEach(e => e.classList.add("pvh-ghost"));
      G.centre(A, 0, M.y + M.H);
      /* in from the right / out to the left, fading - never drawn over the card's border */
      /* (user build 5: "too fast make it little slow and smooth") 1.1 s in and out, the fade spread over the move */
      if(i > 0){ K.setXY(G, OFF * .45, G._y); PVSFX.move(); G.animate([{ opacity: 0 }, { opacity: 0, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 1 }], { duration: 1100, easing: "ease-in-out" }); await K.glide(G, { x: 0, y: G._y }, 1100, false); C.guard(); }
      else { K.showTable({ el: M.el }); K.show(card); }
      const put = k =>{ const dg = card.digit(k); dg.classList.remove("pvh-ghost"); HTO.flash(dg, 1000);
        if(D3[k] > 0) M.fillKind(k, D3[k], 300); };   // (build 5: one by one, slower; user 2026-12-10: "remove the box from the column where we have no blocks" - an empty column stays empty)
      await cu("n" + i, { h: ()=> put("h"), t: ()=> put("t"), o: ()=> put("o") }, { h: .15, t: .4, o: .7 });
      HTO.KINDS.forEach(k =>{ const dg = card.digit(k); if(dg && dg.classList.contains("pvh-ghost")) put(k); });
      const z = zeroOf(n);
      /* (SME 2026-12-10, round 2: "When the VO plays «… शून्य बताता है कि …», the corresponding place value box should be
         highlighted") on «शून्य» its column lights (head and box) and stays lit to the end of the line */
      const zcol = on =>{ M.lightCol(z, on); M.frame(z, on); if(on) M.beatHead(z); };
      await cu("z" + i, { zero: ()=>{ const dg = card.digit(z); HTO.lit(dg); zcol(true); M.bumpZero(z); try{ _tone([660, 990], "sine", .3, .08); }catch(e){} } }, { zero: .35 });
      if(n < 100){ const dg = card.digit("h"); await C.wait(300); zcol(false); HTO.lit(dg, false); dg.classList.add("pvh-drop"); PVSFX.unpop(); await C.wait(700); dg.remove(); await C.wait(200);
        PVSFX.move(); await M.dropHundreds(1100); C.guard(); await C.wait(700); }
      else { await C.wait(500); zcol(false); HTO.lit(card.digit(z), false); }
      PVSFX.move(); G.animate([{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: 0, offset: .8 }, { opacity: 0 }], { duration: 1100, easing: "ease-in-out", fill: "forwards" }); await K.glide(G, { x: -OFF * .45, y: G._y }, 1100, false); C.guard();
      G.remove();
    }
    K.run(C, async ()=>{
      await C.wait(250);
      await C.say("intro");
      for(let i = 0; i < nums.length; i++) await one(i, nums[i]);
      /* all three one above the other (SME 2026-12-09, point 4), each number on its right, in from the right. They use the whole
         card's height, so they stand right of Swiftie's corner */
      const T3 = HTO.AREA.tut, R = { x0: T3.sw.x + 12, x1: T3.x1, y0: T3.y0 - 8, y1: T3.y1 + 6 }; R.w = R.x1 - R.x0; R.h = R.y1 - R.y0; R.cx = (R.x0 + R.x1) / 2; R.cy = (R.y0 + R.y1) / 2;
      const gV = 14, ch = 74, cw3 = cw0 * ch / cardH;
      const F3 = HTO.fit({ cap, hRow: 4 }, R.w - gR - cw3, (R.h - 2 * gV) / 3, 1.6);
      const G = HTO.group(sc);
      let bottom = 0; const three = [];
      const rowH = HTO.geom({ cap, hRow: 4 }, F3.s).H;
      nums.forEach((n, j)=>{
        const { M, card } = pair(G, n, String(n), R.cx - (gR + cw3) / 2, j * (rowH + gV), F3.s, 4, ch);
        card.querySelectorAll(".pvh-n").forEach(s =>{ if(s.textContent === "0") s.classList.add("pvh-lit"); });
        M.put(n);
        /* (SME 2026-12-10: "T4 ki last screen me jaha 3 tables aati hain… 42 wali me saikra wala column hatado") 42's table has
           no सैकड़ा column - its दहाई | इकाई stay under the other two tables' (on «बयालीस में कोई सैकड़ा नहीं» its number lights) */
        if(n < 100) M.dropHundreds(0, true);
        three.push({ card, M, z: zeroOf(n) });
        bottom = Math.max(bottom, M.y + M.H); });
      /* (user 2026-12-09: "for page4, we need to think of some other VO when we click on speaker button") the speaker on this screen
         says a line of its own about the three tables (vo_t4_recap: «चार सौ दो में कोई दहाई नहीं, चार सौ बीस में कोई इकाई नहीं, और
         बयालीस में कोई सैकड़ा नहीं है।»), each number and its empty place lit as it is said */
      const hit = j =>{ const { card, M, z } = three[j]; HTO.flash(card, 1300); M.beatHead(z); tint(M, z); M.lightCol(z); setTimeout(()=> M.lightCol(z, false), 1500); };
      if(C.has("recap")){ C.replayAs = "recap"; HTO.fx(C, "recap", { n0: ()=> hit(0), n1: ()=> hit(1), n2: ()=> hit(2) }, { n0: .03, n1: .33, n2: .66 },
                                                     ()=> three.forEach(t => t.M.lightCol(t.z, false))); }
      G.centre(R, 0, bottom); K.setXY(G, OFF * .45, G._y);
      PVSFX.move(); G.animate([{ opacity: 0 }, { opacity: 0, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 1 }], { duration: 1100, easing: "ease-in-out" }); await K.glide(G, { x: 0, y: G._y }, 1100, false); C.guard();
      GameBus.emit("hto_demo_done", { slide_id: slide.id });
      await C.wait(d.next_after_ms || 5000);
      setNavActive(true);
    });
  }
};

PVModules.HTO_PICK = {
  /* the answer cards (K.mcq: a wrong card wiggles amber, the right one goes green, confetti), three layers of help:
     blocks   (deck slides 9, 10) - the table in the middle, its blocks as the line goes, then the cards come in under it
              (the table moving up). WR1 «ध्यान से देखिए।» · WR2 the columns glow as the line names them · WR3 only the
              right card. Right: "305 = 300 + 0 + 5" builds where the cards were, each part lit as it is said.
     expand   (deck slides 11-13) - "400 + 60 + 2 = _ _ _": each part lit as the line says its place (user 2026-12-08);
              WR1 the parts lit with their place; WR2 only the first digit of each; WR3 «सही संख्या यह है।»
     sentence (deck slides 14, 15) - the number; its number sentences one under the other; its digits lit as said. */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = HTO.scene(host), C = K.ctx(slide, sc), A = HTO.AREA.main, cu = (r, f, fb)=> HTO.cu(C, r, f, fb), n = d.n, D3 = HTO.split3(n);
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    const G = HTO.group(sc), OPT = 104, toLocal = el => G.local(K.centre(el, sc));
    /* the cards' row joins the group (it moves with it) */
    const adopt = (Q, y)=>{ G.appendChild(Q.box); Q.box.style.top = K.px(y); };

    if(d.mode === "blocks"){
      /* (SME 2026-12-09, point 7: "in g4 the table gets cut from top") the page's clip starts at y 150 - the area's top 4 px above
         it cut the tall table's head; these pages keep 12 px clear of it */
      const A = Object.assign({}, HTO.AREA.main); A.y0 += 16; A.h = A.y1 - A.y0; A.cy = (A.y0 + A.y1) / 2;
      const gO = 40;
      const F = HTO.fit({ cap: D3 }, A.w, A.h - gO - OPT, 2.6);
      const M = HTO.mat(G, { cx: A.cx, y: 0, s: F.s, hRow: F.hRow, cap: D3 });
      const optY = M.H + gO, eH = 84;
      const E = HTO.expansion(G, n, A.cx, optY + (OPT - eH) / 2, eH, true), P = E.parts;
      M.el.classList.add("pv-hide");
      G.centre(A, 0, M.H);
      const lights = role => cu(role, Object.fromEntries(HTO.KINDS.map(k => [k, ()=>{ HTO.KINDS.forEach(x => M.lightCol(x, x === k)); M.beatCol(k, 80); }])), { h: .2, t: .45, o: .7 })
                         .then(()=> HTO.KINDS.forEach(x => M.lightCol(x, false)));
      const sayP = k =>{ HTO.KINDS.forEach(x =>{ M.lightCol(x, x === k); HTO.lit(P[x], x === k); }); };
      const sayRight = ()=> cu("correct", { n: ()=>{ K.show(P.n); K.show(P.eq); HTO.flash(P.n._card || P.n, 1000); },
                                            h: ()=>{ K.show(P.h); sayP("h"); }, t: ()=>{ K.show(P.p1); K.show(P.t); sayP("t"); }, o: ()=>{ K.show(P.p2); K.show(P.o); sayP("o"); } },
                                    { n: .15, h: .35, t: .7, o: .55 })
                         .then(()=>{ HTO.KINDS.forEach(x =>{ M.lightCol(x, false); HTO.lit(P[x], false); }); Object.values(P).forEach(e => K.show(e)); });
      K.run(C, async ()=>{
        await C.wait(250);
        K.showTable({ el: M.el }); await C.wait(350);
        await K.mcq(C, { options: d.options, answer: d.answer, y: optY, reask: "prompt",
          onReady: Q =>{ adopt(Q, optY);
            const open = ()=>{ if(Q._open) return; Q._open = true; G.centre(A, 0, optY + OPT, 480).then(()=> Q.open()); };
            HTO.fx(C, "prompt", ()=> lights("prompt"));   // (user 2026-12-09: the speaker - each column pulsing as the line names it)
            cu("prompt", { h: ()=> M.fillKind("h", D3.h, 140), t: ()=> M.fillKind("t", D3.t, 110), o: ()=> M.fillKind("o", D3.o, 110), opts: open },
               { h: .08, t: .25, o: .4, opts: .72 }).then(()=>{ open(); setTimeout(()=>{ if(C.alive()) Q.ready(); }, 500); }, ()=>{}); },
          /* (SME 2026-12-09, point 7: "after selecting the correct option the option will not disappear and the equation will be
             formed from that option") the chosen card stays: it slides into the equation's first place, its size, and «= 300 + 0 + 5»
             builds after it as the line says each part */
          onRight: async o =>{ const r = o.getBoundingClientRect(), k = (r.width / (o.offsetWidth || r.width)) || 1, w = r.width / k, h = r.height / k, a = toLocal(o);
            const f = o.cloneNode(true); f.classList.remove("pv-gone", "hint-on", "idle-pulse"); f.classList.add("pvh-keep");
            f.style.cssText = "position:absolute;margin:0;opacity:1;scale:1;transition:none;animation:none;width:" + K.px(w) + ";height:" + K.px(h);
            G.appendChild(f); K.setXY(f, a.x - w / 2, a.y - h / 2); o.style.visibility = "hidden";
            P.n.style.visibility = "hidden"; K.show(P.n); P.n._card = f;            // the card stands in the number's place
            const s = Math.min((P.n.offsetHeight || eH) / h, 1.2);
            P.n.style.boxSizing = "border-box"; P.n.style.width = K.px(w * s); P.n.style.minWidth = K.px(w * s);   // (the row makes room for it)
            const b = toLocal(P.n);
            f.animate([{ scale: "1" }, { scale: String(s) }], { duration: 560, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
            PVSFX.move(); await K.glide(f, { x: b.x - w / 2, y: b.y - h / 2 }, 560, false); },
          sayCorrect: sayRight,
          ladder: async (w, Q)=>{
            if(w === 1){ await C.say("try_again"); Q.reask = "try_again"; return; }
            HTO.fx(C, "wr2", ()=> lights("wr2"));   // (user 2026-12-09: the speaker - with its lights)
            if(w === 2){ const h = ()=> lights("wr2"); await h(); Q.reask = h; return; }
            Q.lock(); await C.say("wr3"); Q.reask = "wr3"; } });
      });
      return;
    }

    /* a card's copy that can fly (the card stays where it is): in the group, its own size, at its own place */
    const flyCopy = src =>{ const w = src.offsetWidth, h = src.offsetHeight, a = toLocal(src), f = src.cloneNode(true);
      f.classList.remove("pv-hide", "pvh-lit", "pv-pop"); f.style.cssText = src.style.cssText + ";position:absolute;margin:0;transform:none;transition:none;animation:none;opacity:1;z-index:14;width:" + K.px(w) + ";height:" + K.px(h);
      G.appendChild(f); K.setXY(f, a.x - w / 2, a.y - h / 2); f._w = w; f._h = h; return f; };

    if(d.mode === "expand"){
      /* (SME 2026-12-09, point 9: "remove \"= ?\"") "400 + 60 + 2" alone; (user 2026-12-09: "we won't show the blocks in g5, g6
         and g7") no blocks. (User 2026-12-09: "the complete pages feels empty" - chose the NUMBER MACHINE) the machine under the
         parts - its funnels सैकड़ा / दहाई / इकाई, its screen ? ? ?, its gears turning while the child thinks; each part's funnel
         lights with it as the line says it. Right: each part flies into its own funnel and its digit rolls up in that place's
         window - 4, 6, 2 - then the machine whirs and the number shines on its screen */
      /* (as G3 / G4 - SME point 7) the page's clip starts at y 150: the parts row keeps 12 px clear of it */
      const A = Object.assign({}, HTO.AREA.main); A.y0 += 16; A.h = A.y1 - A.y0; A.cy = (A.y0 + A.y1) / 2;
      const eH = 90, g1 = 22, g2 = 26;
      const W = Math.round(Math.min(600, (A.h - eH - g1 - g2 - OPT - 6) / .61)), mY = eH + g1;
      const E = HTO.expansion(G, n, A.cx, 0, eH, false), P = E.parts;
      Object.values(P).forEach(e => e.classList.remove("pv-hide"));
      E.classList.add("pv-hide");
      const MC = HTO.machine(G, A.cx, mY, W), mB = mY + MC.H, optY = mB + g2;
      MC.el.classList.add("pv-hide");
      G.centre(A, 0, mB);
      const both = (el, k, ms)=>{ HTO.flash(el, ms); MC.glow(k, ms); };
      const parts = role => cu(role, { h: ()=> both(P.h, "h", 950), t: ()=> both(P.t, "t", 950), o: ()=> both(P.o, "o", 950) }, { h: .4, t: .6, o: .8 });
      const firsts = role => cu(role, { h: ()=> both(P.h.querySelector(".pvh-dg0"), "h", 950), t: ()=> both(P.t.querySelector(".pvh-dg0"), "t", 950), o: ()=> both(P.o.querySelector(".pvh-dg0"), "o", 950) }, { h: .15, t: .45, o: .75 });
      /* (user 2026-12-09: "only the number be broke and goes inside the funnel"; then "the card also should be broken down, also the
         number does not feels like its going inside the funnel") right: the card cracks and shatters into five pieces, its digits
         jump free; the digits, then the pieces (smaller), drop one after another into the place's funnel - each goes down INTO the
         opening, cut off by the front rim (MC.sink), a ping for a digit, a crunch for a piece - and the funnel swallows. The cards
         come back (pop in) when the machine has made the number */
      const SHARDS = ["0 0,38% 0,30% 45%,0 55%", "38% 0,70% 0,62% 50%,30% 45%", "70% 0,100% 0,100% 60%,62% 50%", "0 55%,30% 45%,62% 50%,55% 100%,0 100%", "62% 50%,100% 60%,100% 100%,55% 100%"];
      const SH_OUT = [[-1, -1], [0, -1.2], [1, -1], [-1, .8], [1, .8]];
      const broken = [];
      const breakIn = async (k, i)=>{
        const card = P[k], ds = [...card.querySelectorAll(".pvh-dg")], fs = parseFloat(card.style.fontSize) || eH * .62, nd = ds.length;
        if(!K.reduce()) await card.animate([{ translate: "0 0" }, { translate: "-3px 1px" }, { translate: "3px -1px" }, { translate: "-2px 0" }, { translate: "0 0" }], { duration: 200 }).finished.catch(()=>{});
        MC.sfx("crack", i); MC.sfx("shatter");
        const bits = ds.map(dg =>{ const a = toLocal(dg), b = K.add(G, "span", "pvh-n pvh-n" + k + " pvh-fly pvm-bit", "font-size:" + K.px(fs) + ";line-height:1");
          b.textContent = dg.textContent; K.setXY(b, a.x, a.y); return b; });
        const shards = SHARDS.map(poly =>{ const sh = flyCopy(card); sh.classList.add("pvm-shard"); sh.style.clipPath = "polygon(" + poly + ")";
          sh.querySelectorAll(".pvh-dg").forEach(d => d.style.visibility = "hidden"); return sh; });
        card.style.visibility = "hidden"; broken.push(card);
        /* (user 2026-12-09: "why the plus icon still remain after going inside the funnel") the + after the card pops away with it */
        const plus = k === "h" ? P.p1 : k === "t" ? P.p2 : null;
        if(plus){ try{ PVSFX.unpop(); }catch(e){} if(!K.reduce()) plus.animate([{ scale: "1", opacity: 1 }, { scale: "1.35", opacity: 1, offset: .35 }, { scale: "0", opacity: 0 }], { duration: 300, easing: "ease-in", fill: "forwards" });
          setTimeout(()=> plus.classList.add("pv-gone"), 300); }
        /* the break: the pieces spring apart a little, tilting; the digits jump up out of them */
        await Promise.all([
          ...shards.map((sh, j)=>{ if(!K.reduce()) sh.animate([{ rotate: "0deg" }, { rotate: (SH_OUT[j][0] || .5) * 9 + "deg" }], { duration: 200, easing: "ease-out", fill: "forwards" });
            return K.glide(sh, { x: sh._x + SH_OUT[j][0] * 10, y: sh._y + SH_OUT[j][1] * 8 }, 200, false); }),
          ...bits.map((b, j)=> K.glide(b, { x: b._x + (j - (nd - 1) / 2) * 14, y: b._y - 30 }, 200, false)) ]);
        MC.motor(); MC.sfx("fly"); await C.wait(80);
        /* into the funnel: the digits first, then the pieces, each over the opening and down into it */
        const all = [...bits.map(e => ({ e, bit: true })), ...shards.map(e => ({ e, bit: false }))];
        await Promise.all(all.map(({ e, bit }, j)=> C.wait(j * 115).then(async ()=>{
          const hh = e.offsetHeight, ks = bit ? 1 : .38, to = MC.above(k, hh * ks);
          if(!K.reduce()){ e.animate([{ rotate: getComputedStyle(e).rotate === "none" ? "0deg" : getComputedStyle(e).rotate }, { rotate: (j % 2 ? 1 : -1) * (bit ? 30 : 160) + "deg" }], { duration: 520, easing: "ease-in", fill: "forwards" });
            if(!bit) e.animate([{ scale: "1" }, { scale: String(ks) }], { duration: 520, easing: "ease-in", fill: "forwards" }); }
          await K.glide(e, bit ? to : { x: to.x - e._w / 2, y: to.y - e._h / 2 }, 520, 70);
          if(bit) MC.sfx("plink", j); else MC.sfx("crunch", j);
          MC.glow(k, 240);
          await MC.sink(e, k, toLocal(e), bit ? 260 : 220); })));
        MC.gulp(k, true); MC.sfx("swallow"); };
      const feed = async ()=>{
        for(const [i, k] of HTO.KINDS.entries()){
          await breakIn(k, i);
          await MC.orb(k);                                                // (a glowing orb in its colour down the pipe into its window)
          await MC.roll(k, D3[k], 520); HTO.flash(MC.win(k), 900); await C.wait(120); }
        /* (user 2026-12-09: "after going inside the funnel no need to show the equation above as we're already showing the number inside
           the machine, and machine will get little bigger") the parts stay gone; as the machine runs it grows a little and moves to
           the middle of the page */
        MC.run(1800); MC.grow(1.25, 600); await G.centre(A, mY, mB, 600);
        const c = toLocal(MC.screen()); HTO.burst(G, c.x, c.y, W * .4);
        await C.wait(700); MC.motor(false); };
      K.run(C, async ()=>{
        await C.wait(250);
        K.show(E); await C.wait(250); K.show(MC.el); MC.sfx("appear"); await C.wait(300);
        await K.mcq(C, { options: d.options, answer: d.answer, y: optY, reask: "prompt",
          onReady: Q =>{ Q.box.classList.add("pvh-wide"); adopt(Q, optY);
            const open = ()=>{ if(Q._open) return; Q._open = true; G.centre(A, 0, optY + OPT, 480).then(()=> Q.open()); };
            /* (user 2026-12-08) «चार सैकड़े, 6 दहाइयाँ और दो इकाइयाँ» - 400, 60, 2 lit as each is said (and its funnel) */
            HTO.fx(C, "prompt", { h: ()=> both(P.h, "h", 1000), t: ()=> both(P.t, "t", 1000), o: ()=> both(P.o, "o", 1000) }, { h: .05, t: .2, o: .35 });   // (the speaker - user 2026-12-09)
            HTO.fx(C, "try_again", ()=> parts("try_again")); HTO.fx(C, "wr2", ()=> firsts("wr2"));
            cu("prompt", { h: ()=> both(P.h, "h", 1000), t: ()=> both(P.t, "t", 1000), o: ()=> both(P.o, "o", 1000), opts: open }, { h: .05, t: .2, o: .35, opts: .7 })
              .then(()=>{ open(); setTimeout(()=>{ if(C.alive()) Q.ready(); }, 500); }, ()=>{}); },
          onRight: async ()=>{ if(C.mcq) C.mcq.els.forEach(x => x.classList.add("pv-gone")); await G.centre(A, 0, mB, 420); await feed(); },
          sayCorrect: ()=>{ HTO.KINDS.forEach(k => HTO.flash(MC.win(k), 1400)); return C.say("correct"); },
          ladder: async (w, Q)=>{ MC.tantrum();
            if(w === 1){ await parts("try_again"); Q.reask = ()=> parts("try_again"); return; }
            if(w === 2){ await firsts("wr2"); Q.reask = ()=> firsts("wr2"); return; }
            Q.lock(); await C.say("wr3"); Q.reask = "wr3"; } });
      });
      return;
    }

    /* sentence: the number, then its number sentences one under the other. (User 2026-12-09: "the complete pages feels empty" -
       chose the NUMBER MACHINE) the number stands on the machine's screen (a window for each place), the sentences beside it.
       Right: the chosen sentence stays; the machine whirs and each place comes out of its own funnel as its part - 600, 0, 7 -
       lining up above the machine with their + signs: 600 + 0 + 7 */
    const optH = 3 * 92 + 2 * 18, optW = 600, gx = 70, eH = 84, gR = 30;
    const W = Math.round(Math.min(520, A.w - optW - gx - 40, (A.h - eH - gR) / .61));
    const left = A.cx - (W + gx + optW) / 2, mcx = left + W / 2, ocx = left + W + gx + optW / 2, mY = eH + gR;
    const MC = HTO.machine(G, mcx, mY, W), mB = mY + MC.H; MC.show(n); MC.el.classList.add("pv-hide");
    const E = HTO.expansion(G, n, mcx, 0, eH, false), P = E.parts;
    const optY = mY + (MC.H - optH) / 2;
    G.centre(A, mY, mB);
    const big = { digit: k => MC.win(k) };
    const digits = role => cu(role, Object.fromEntries(HTO.KINDS.map(k => [k, ()=>{ HTO.KINDS.forEach(x =>{ HTO.lit(big.digit(x), x === k); MC.glow(x, x === k); }); }])), { h: .3, t: .55, o: .8 })
      .then(()=> HTO.KINDS.forEach(x =>{ HTO.lit(big.digit(x), false); MC.glow(x, false); }));
    const split = async ()=>{
      MC.motor(); MC.run(3400); await G.centre(A, 0, mB, 480);
      for(const [i, k] of HTO.KINDS.entries()){
        HTO.flash(MC.win(k), 800); await MC.orb(k, true);                // (the orb rises from its window up the pipe)
        /* (user 2026-12-09: "the number does not feels like its going inside the funnel") the part comes UP out of the funnel's opening
           (from behind its front rim), then flies to its place */
        const t = P[k], f = flyCopy(t), to = { x: f._x, y: f._y };
        MC.gulp(k); MC.sfx("pop"); await MC.rise(f, k);
        const c = toLocal(f); f.getAnimations().forEach(x => x.cancel()); f.style.zIndex = ""; G.appendChild(f); f.style.scale = ".5"; K.setXY(f, c.x - f._w / 2, c.y - f._h / 2);
        if(!K.reduce()) f.animate([{ scale: ".5" }, { scale: "1" }], { duration: 520, easing: "cubic-bezier(.3,1.4,.5,1)", fill: "forwards" });
        await K.glide(f, to, 520, 60); f.remove(); t.classList.remove("pv-hide"); PVSFX.land();
        if(k === "h") K.show(P.p1); if(k === "t") K.show(P.p2);
        await C.wait(160); }
      await C.wait(250); MC.motor(false); };
    K.run(C, async ()=>{
      await C.wait(250);
      K.show(MC.el); MC.sfx("appear"); await C.wait(250);
      await K.mcq(C, { options: d.options, answer: d.answer, y: optY, reask: "prompt",
        onReady: Q =>{ Q.box.classList.add("pvh-vert"); adopt(Q, optY); Q.box.style.left = K.px(ocx - 1333 / 2);
          const open = ()=>{ if(Q._open) return; Q._open = true; Q.open(); };
          HTO.fx(C, "prompt", { num: ()=> HTO.flash(MC.screen(), 1200) }, { num: .2 });   // (the speaker - user 2026-12-09)
          HTO.fx(C, "try_again", ()=> digits("try_again")); HTO.fx(C, "wr2", ()=> digits("wr2"));
          cu("prompt", { num: ()=>{ HTO.flash(MC.screen(), 1200); try{ sfxPop(); }catch(e){} }, opts: open }, { num: .2, opts: .55 }).then(()=>{ open(); setTimeout(()=>{ if(C.alive()) Q.ready(); }, 500); }, ()=>{}); },
        /* the right sentence stays (it settles level with the machine's middle; the other cards go), then the machine splits the number */
        onRight: async o =>{ const r = o.getBoundingClientRect(), k = (r.width / (o.offsetWidth || r.width)) || 1, w = r.width / k, h = r.height / k, a = toLocal(o);
          const f = o.cloneNode(true); f.classList.remove("pv-gone", "hint-on"); f.classList.add("pvh-keep"); f.style.cssText = "margin:0;opacity:1;scale:1;transition:none;animation:none;width:" + K.px(w) + ";height:" + K.px(h);   // (out of the cards' box: its open state pinned)
          G.appendChild(f); K.setXY(f, a.x - w / 2, a.y - h / 2); o.style.visibility = "hidden";
          await K.glide(f, { x: ocx - w / 2, y: mY + (MC.H - h) / 2 }, 520, false);
          await C.wait(120); await split(); },
        sayCorrect: ()=>{ HTO.KINDS.forEach(k => HTO.flash(P[k], 1400)); return C.say("correct"); },
        ladder: async (w, Q)=>{ MC.tantrum();
          if(w === 1){ await digits("try_again"); Q.reask = ()=> digits("try_again"); return; }
          if(w === 2){ await digits("wr2"); Q.reask = ()=> digits("wr2"); return; }
          Q.lock(); await C.say("wr3"); Q.reask = "wr3"; } });
    });
  }
};

PVModules.HTO_ORDERS = {
  /* the practice game (ours - the SME described it in person; user 2026-12-08 chose "candy orders"): Trouble-In-Treat
     Town's sweet shop. (User build 4: Swiftie in the chef's place, the factory dimmed while the child builds, and on a right
     pack the blocks go into the machine and candies come out - one per block, in its colour - see feed / candies.)
     Swiftie has many orders (front view). On the belt (top view) an order ticket and an empty tray;
     the child builds the order's number on the tray with the + box (a block tapped on the tray goes back) and packs it;
     right: the tray rides into the machine, the next order and tray come in. Four orders - two as numbers, two as number
     sentences. Help: WR1 «ऑर्डर फिर से देखिए…» the wrong columns wiggle · WR2 the order's places said one by one, the
     ticket's digit and the column lit together · WR3 only the place to put right is live, the hand on it.
     Treat Town's art, music and sounds (assets/game/, assets/sfx/tt_*.ogg, bgm_game.ogg - tools/make_game_assets.py).
     The world is Treat Town's own 1920 x 1080 stage, scaled into ours: every position below is that game's. */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), A = "assets/game/", rounds = d.rounds || [], WK = .69427;
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; pvReplay(C);
    const W = K.add(sc, "div", "tt-world");
    const im = (p, src, cls, css)=>{ const e = K.add(p, "img", cls, css); e.src = A + src; e.alt = ""; e.draggable = false; return e; };
    const sfx = (nm, v)=>{ try{ playSfxFile("tt_" + nm, v == null ? .7 : v); }catch(e){} };
    const toW = el =>{ const c = K.centre(el, sc); return { x: c.x / WK, y: c.y / WK }; };

    /* ---- the front view: Swiftie and the machine (user build 4: "the character is overlapping the main machine … instead of
       that use swifty") - the machine and its belt smaller on the right, Swiftie on the left clear of them ---- */
    const Fv = K.add(W, "div", "tt-view tt-front");
    im(Fv, "bg_front.webp", "tt-bg");
    const MF = K.add(Fv, "div", "tt-mf");
    im(MF, "machine_front.webp", "tt-mfront");
    const face = K.add(MF, "div", "tt-face pv-hide");
    face.innerHTML = '<svg viewBox="0 0 209.5 117" fill="none"><path d="M38 54 Q60 28 82 54" stroke="#35E4EF" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M127 54 Q149 28 171 54" stroke="#35E4EF" stroke-width="8" stroke-linecap="round"/><path d="M68 74 Q104.75 104 141 74" stroke="#35E4EF" stroke-width="8" stroke-linecap="round"/></svg>';
    const sw = K.add(Fv, "img", "tt-sw"); sw.src = "assets/gif/new_landing_swiftee_anim.webp"; sw.alt = ""; sw.draggable = false;
    const bub = K.add(Fv, "div", "tt-bubble pv-hide"); im(bub, "bubble.webp", "");
    const bubP = K.add(bub, "p", "");
    const lines = d.lines || {};
    const tell = async role =>{ bubP.textContent = lines[role] || ""; K.show(bub); K.pop(bub); sfx("bubble_pop", .5); await C.say(role); };

    /* ---- the top view: the belt, the machine, the order ticket, the tray, the + box, the question banner ---- */
    const T = K.add(W, "div", "tt-view tt-top pv-hide");
    im(T, "bg_top.webp", "tt-bg");
    const belt = im(T, "belt_top.webp", "tt-belt tt-belt-big");
    const LAY = K.add(T, "div", "tt-layer");                     // the tray and its blocks (it rides along the belt)
    const MW = K.add(T, "div", "tt-mwrap"); im(MW, "machine_top.webp", "tt-mtop");
    /* (user build 4: "when we're making block the background should get blurred or dark") - over the factory, under the tray,
       the ticket and the buttons */
    const VEIL = K.add(T, "div", "tt-veil"), focus = on => VEIL.classList.toggle("on", !!on);
    const CT = K.add(T, "div", "tt-candies");                    // the candies the machine makes, on their tray
    const TK = K.add(T, "div", "tt-ticket pv-hide");
    const UI = K.add(T, "div", "tt-ui");                         // the + box and the pack button
    const QB = K.add(T, "div", "tt-qb");
    im(QB, "banner.svg", "tt-qb-bar");
    /* the banner's head: Swiftie's (build 4) - his own moods */
    const HEAD = { idle: "sw_head_talking", talking: "sw_head_talking", confused: "sw_head_tryagain", celebrate: "sw_head_celebrate", hint: "sw_head_hint" };
    const QC = K.add(QB, "div", "tt-qb-char"); const head = K.add(QC, "img", ""); head.src = "assets/sw_head_talking.webp"; head.alt = ""; head.dataset.mood = "idle";
    const QT = K.add(QB, "div", "tt-qb-text"); QT.textContent = slide.prompt_hi || "";
    const chip = K.add(QB, "span", "tut-audio tt-chip"); chip.setAttribute("role", "button"); chip.setAttribute("aria-label", "फिर से सुनो");
    chip.innerHTML = ($("audioChip") || {}).innerHTML || "";
    chip.onclick = ()=>{ if(!replayTap(slide, "game_chip")) return; if(state.replayAudio) state.replayAudio(); };
    const mood = m =>{ if(head.dataset.mood === m) return; head.dataset.mood = m; QC.dataset.mood = m; head.src = "assets/" + (HEAD[m] || HEAD.idle) + ".webp"; };

    /* the room on the belt for the tray (world px) and the + box under it */
    const R = { x0: 450, x1: 1545, y0: 228, y1: 842 }, barH = 150, barY = 878;
    const B = HTO.sources(UI, HTO.KINDS, barH), pack = HTO.checkBtn(UI, "पैक करें");
    /* the + box and the button side by side, centred under the tray - measured once the top view is showing */
    const placeBar = ()=>{ const bw = B.bar.offsetWidth, cw = pack.offsetWidth || 245, gap = 36, x = (R.x0 + R.x1) / 2 - (bw + gap + cw) / 2;
      K.setXY(B.bar, x, barY); K.setXY(pack, x + bw + gap, barY + (barH - (pack.offsetHeight || 89)) / 2); };
    K.show(B.bar); pack.classList.remove("pv-hide"); HTO.KINDS.forEach(k => B[k].classList.add("off")); pack.classList.add("off");

    let M = null, D3 = null, live = false, busy = true, fin = false, wr = 0, wrongAll = 0, guided = null, idleT = 0, last = "ask", done = null, ri = 0;
    HTO.waiting(C, ()=> live && !fin, ()=> busy || isPlaying);
    const cnt = k => M.list[k].length, right = k => cnt(k) === D3[k];
    const isOn = k => live && !busy && (!guided || guided === k);
    const sync = ()=>{
      HTO.KINDS.forEach(k =>{ const on = live && !busy && (!guided || guided === k);   // (off while a line plays - user 2026-12-08)
        B[k].classList.toggle("off", !on || (M && cnt(k) >= 9)); B[k].classList.toggle("pulse", on && !!guided && cnt(k) < D3[k]);
        if(M){ M.lightCol(k, !!guided && guided === k); M.list[k].forEach(x => x.classList.toggle("pvh-tap", on)); } });
      const can = live && !busy && !guided && M && HTO.KINDS.some(k => cnt(k) > 0);
      pack.classList.toggle("off", !can); pack.disabled = !can; pack.classList.toggle("pulse", !!can && HTO.KINDS.every(right)); };
    const target = ()=>{ if(guided) return cnt(guided) < D3[guided] ? B[guided].dot : M.list[guided][M.list[guided].length - 1];
      if(HTO.KINDS.every(right)) return pack; const k = HTO.KINDS.find(x => cnt(x) < D3[x]); return k ? B[k].dot : pack; };
    const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || !live || busy || fin) return;
        placeNudge(target()); busy = true; sync(); mood("talking");
        (last === "hint" ? hint() : C.say(last)).then(()=>{ mood("idle"); busy = false; sync(); arm(); }, ()=>{}); }, IDLE_MS); };
    /* the order ticket: its number (in the columns' colours) or its number sentence */
    const colour = (s, k)=> '<span class="pvh-n pvh-n' + k + '">' + s + '</span>';
    function ticket(Rd){ const n = Rd.n, dd = HTO.split3(n);
      TK.innerHTML = '<div class="tt-tk-head">ऑर्डर</div><div class="tt-tk-body ' + (Rd.show === "exp" ? "tt-tk-exp" : "tt-tk-num") + '">' +
        (Rd.show === "exp" ? colour(dd.h * 100, "h") + '<i>+</i>' + colour(dd.t * 10, "t") + '<i>+</i>' + colour(dd.o, "o")
                           : String(n).split("").map((c, i)=> colour(c, HTO.KINDS[i])).join("")) + '</div><div class="tt-tk-stamp">✓</div>';
      TK.piece = k => TK.querySelector(".pvh-n" + k); }   /* (not TK.part - Element.part is the DOM's own: a function set on it is lost) */
    /* WR2: the order's places said one by one - the ticket's part and its column lit together */
    const hint = ()=> HTO.cu(C, "hint" + (ri + 1), Object.fromEntries(HTO.KINDS.map(k => [k, ()=>{ HTO.KINDS.forEach(x =>{ M.lightCol(x, x === k); HTO.lit(TK.piece(x), x === k); }); }])),
                             { h: .3, t: .55, o: .8 }).then(()=> HTO.KINDS.forEach(x =>{ M.lightCol(x, false); HTO.lit(TK.piece(x), false); }));
    const fromBtn = k =>{ const c = toW(B[k].dot), S = M.S; return { x: c.x - (k === "h" ? S.flatW / 2 : k === "t" ? S.rodW / 2 : S.G / 2), y: c.y - (k === "o" ? S.cH : S.rodH) / 2 }; };
    const changed = ()=>{ if(guided && right(guided)){ const q = HTO.KINDS.filter(x => !right(x)); guided = q[0] || null; } sync(); arm(); };
    HTO.KINDS.forEach(k => B[k].addEventListener("click", ()=>{
      if(!C.alive() || !M || !isOn(k) || !HTO.quiet() || cnt(k) >= 9) return;
      stopNudge(); PVSFX.plus(); M.add(k, fromBtn(k)); changed(); }));
    const tapBlock = b =>{ if(!C.alive() || !isOn(b._kind) || !HTO.quiet()) return; stopNudge(); PVSFX.unpop(); M.removeAt(b); changed(); };
    pack.addEventListener("click", async ()=>{
      if(!C.alive() || !live || busy || pack.disabled || !HTO.quiet()) return;
      stopNudge(); clearTimeout(idleT); sfx("panel_open", .5);
      const ok = HTO.KINDS.every(right), Rd = rounds[ri];
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase, round: ri + 1 },
                     { is_correct: ok, attempt: wr + 1, score: ok && !wr ? 1 : 0, response: String(cnt("h") * 100 + cnt("t") * 10 + cnt("o")) }); }catch(e){}
      if(ok){ live = false; busy = true; sync(); done && done(); return; }
      busy = true; wr++; wrongAll++; sync();
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wr, round: ri + 1 });
      sfx("wrong_tap"); K.shake(pack, 8); MW.classList.remove("tt-sad"); void MW.offsetWidth; MW.classList.add("tt-sad"); sfx("machine_sad", .45); mood("confused");
      try{
        await C.wait(450);
        HTO.KINDS.forEach(k =>{ if(!right(k)) M.wiggleCol(k); });
        if(wr === 1){ last = "w1"; mood("talking"); await C.say("w1"); }
        else if(wr === 2){ last = "hint"; mood("hint"); await hint(); }
        else { guided = HTO.KINDS.find(k => !right(k)) || null; sync(); last = "w3"; mood("talking"); placeNudge(target()); await C.say("w3"); }
      }catch(e){ if(!C.alive()) return; }   // (a line cut short must never leave the tray locked)
      mood("idle"); busy = false; sync(); arm();
      if(guided) placeNudge(target());
    });
    const view = async top =>{ sfx("camera_move", .6); (top ? Fv : T).classList.add("tt-fade"); await C.wait(450);
      (top ? Fv : T).classList.add("pv-hide"); (top ? Fv : T).classList.remove("tt-fade"); const v = top ? T : Fv; v.classList.remove("pv-hide"); v.classList.add("tt-in");
      await C.wait(500); v.classList.remove("tt-in"); };
    const run = on =>{ belt.src = A + (on ? "belt_moving.webp" : "belt_top.webp"); };
    /* (build 4) where the belt goes into the machine (world px, the top view) */
    const MOUTH = { x: 1650, y: 545 };
    const reduce = ()=> K.reduce();
    /* the blocks, one after another, up off the tray and into the machine; then the empty tray goes */
    const feed = async ()=>{ const all = HTO.KINDS.flatMap(k => M.list[k]);
      run(true); MW.classList.add("tt-chug"); sfx("machine_happy", .6); PVSFX.move();
      const last = all.map((b, i)=>{ b.classList.remove("pvh-tap", "pvh-lc"); if(reduce()){ b.style.opacity = "0"; return Promise.resolve(); }
        const cx = b._x + b.offsetWidth / 2, cy = b._y + b.offsetHeight / 2, dx = MOUTH.x - cx, dy = MOUTH.y - cy, up = -Math.min(170, 60 + Math.abs(dx) * .12);
        const a = b.animate([{ translate: "0px 0px", scale: "1", opacity: 1 },
                             { translate: dx * .5 + "px " + (dy * .5 + up) + "px", scale: ".75", opacity: 1, offset: .5 },
                             { translate: dx + "px " + dy + "px", scale: ".25", opacity: 0 }],
                            { duration: 700, delay: i * 75, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
        return new Promise(r =>{ a.onfinish = r; a.oncancel = r; }); });
      M.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: Math.max(0, all.length * 75 - 100), easing: "ease-out", fill: "forwards" });
      await Promise.all(last); await C.wait(350); };
    /* the candies: out of the machine one by one, in an arc, onto the tray - a row for each place (big blue, green, small orange) */
    const candies = async d3 =>{ CT.innerHTML = ""; const TC = { x: 997, y: 560 }, TW = 640;
      const tray = im(CT, "candy_tray.webp", "tt-ctray"); K.setXY(tray, TC.x - 380, TC.y - 220);
      const rows = HTO.KINDS.filter(k => d3[k] > 0), SZ = { h: 118, t: 98, o: 82 }, RH = 104, y0 = TC.y - 8 - (rows.length - 1) * RH / 2;
      const out = [];
      rows.forEach((k, r)=>{ const n = d3[k], sz = Math.min(SZ[k], (TW / n) * .94), step = Math.min(sz * 1.06, TW / n), x0 = TC.x - (n - 1) * step / 2;
        for(let i = 0; i < n; i++) out.push({ k, x: x0 + i * step, y: y0 + r * RH, sz }); });
      await C.wait(200);
      const done = out.map((c, i)=>{ const e = im(CT, "candy_" + c.k + ".webp", "tt-candy", "width:" + K.px(c.sz) + ";height:" + K.px(c.sz)); K.setXY(e, c.x - c.sz / 2, c.y - c.sz / 2);
        if(reduce()) return Promise.resolve();
        const dx = MOUTH.x - c.x, dy = MOUTH.y - 40 - c.y;
        const a = e.animate([{ translate: dx + "px " + dy + "px", scale: ".3", rotate: "0deg", opacity: 0 },
                             { translate: dx * .55 + "px " + (dy * .55 - 210) + "px", scale: ".9", rotate: "-160deg", opacity: 1, offset: .5 },
                             { translate: "0px 0px", scale: "1", rotate: "-320deg", opacity: 1 }],
                            { duration: 760, delay: i * 120, easing: "cubic-bezier(.4,0,.3,1)", fill: "backwards" });
        return new Promise(r =>{ a.onfinish = ()=>{ try{ PVSFX.land(); }catch(err){} r(); }; a.oncancel = r; }); });
      await Promise.all(done); };
    /* the order done: the candies and their tray go off to the left; the ticket with them */
    const clearOrder = async ()=>{ const ms = reduce() ? 0 : 700; PVSFX.move();
      [CT, TK].forEach(e => e.animate([{ translate: "0px 0px", opacity: 1 }, { translate: "-700px 0px", opacity: 0 }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }));
      await C.wait(ms + 50); TK.classList.add("pv-hide"); CT.innerHTML = ""; CT.getAnimations().forEach(a => a.cancel()); TK.getAnimations().forEach(a => a.cancel()); };
    const ride = (dx, ms)=> new Promise(r =>{ const a = LAY.animate([{ translate: "0 0" }, { translate: dx + "px 0" }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }); a.onfinish = r; a.oncancel = r; });

    K.run(C, async ()=>{
      /* Swiftie: many orders today */
      await C.wait(400);
      for(const r of ["intro1", "intro2", "intro3"]) await tell(r);
      bub.classList.add("pv-hide");
      await view(true); placeBar();
      for(ri = 0; ri < rounds.length; ri++){
        const Rd = rounds[ri]; D3 = HTO.split3(Rd.n); wr = 0; guided = null; last = "ask";
        /* a new tray, its columns sized for the order (a block more of each, room to get it wrong) */
        LAY.getAnimations().forEach(a => a.cancel()); LAY.innerHTML = "";
        const cap = { h: Math.max(D3.h + 1, 2), t: Math.max(D3.t + 1, 2), o: Math.max(D3.o + 1, 2) };
        const Fz = HTO.fit({ cap }, R.x1 - R.x0, R.y1 - R.y0, 2.6);
        const g = HTO.geom({ cap, hRow: Fz.hRow }, Fz.s);
        M = HTO.mat(LAY, { cx: (R.x0 + R.x1) / 2, y: R.y0 + (R.y1 - R.y0 - g.H) / 2, s: Fz.s, hRow: Fz.hRow, cap });
        M.el.classList.add("tt-traymat");
        M.onAdd = b => b.addEventListener("click", ()=> tapBlock(b));
        ticket(Rd); TK.classList.remove("tt-done");
        /* the ticket drops in; the tray rides in on the belt */
        K.show(TK); sfx("bubble_pop", .5);
        run(true); sfx("belt_strain", .4); LAY.style.translate = "-1500px 0"; await ride(1500, 1500); LAY.getAnimations().forEach(a => a.cancel()); LAY.style.translate = ""; run(false);
        C.guard();
        focus(true); QB.classList.add("tt-open"); sfx("panel_open", .45);
        mood("talking"); await C.say("ask"); mood("idle");
        await new Promise(res =>{ done = res; live = true; busy = false; sync(); arm(); });
        clearTimeout(idleT); stopNudge(); done = null;
        GameBus.emit("hto_order_round", { slide_id: slide.id, phase: slide.phase, round: ri + 1, n: Rd.n, first_try: wr === 0, attempts: wr + 1 });
        /* right (user build 4: "instead of that blocks table getting inside the machine we need to think of other relevant
           item getting inside the machine"): the veil lifts, the blocks fly into the machine, it chugs, and out come the
           candies - one for each block, in its colour - onto a tray; the ticket is stamped */
        sfx("correct_tap"); mood("celebrate"); HTO.KINDS.forEach(k =>{ M.lightCol(k, false); M.beatCol(k, 60); });
        await C.wait(500); C.guard();
        QB.classList.remove("tt-open"); focus(false); await feed(); C.guard();
        const line = C.say(wr ? "ok" + (ri + 1) + "_late" : "ok" + (ri + 1));
        await candies(D3); C.guard();
        TK.classList.add("tt-done"); sfx("success_chime", .5);
        await line; C.guard(); await C.wait(400);
        MW.classList.remove("tt-chug"); run(false); mood("idle");
        await clearOrder(); C.guard(); TK.classList.add("pv-hide");
      }
      /* every order packed: Swiftie cheers */
      fin = true; LAY.innerHTML = "";
      await view(false);
      K.show(face); sw.src = "assets/gif/sw_lg_celebrating_anim.webp"; sw.classList.add("tt-sw-cel"); sfx("celebrate", .6); try{ confettiCannon(); }catch(e){}
      await tell("end"); await C.wait(700);
      recordResult(slide, wrongAll === 0);
      completeSlide(wrongAll === 0);
    });
  }
};

PVModules.HTO_SWEETS = {
  /* THE GAME - «मिठाई फ़ैक्टरी». Build 6 (user 2026-12-08: the demo chosen in compare.html (the demos: F:\CG Game\FLN\Game_Demos_Place_Value_HTO), made simple: a clean
     factory; build the order's number in a big sweet box - a box of 100 = सैकड़ा, a pack of 10 = दहाई, one sweet = इकाई - then
     the belt takes the box through the machine, it comes out packed, «शाबाश! आपने एक ऑर्डर पूरा कर लिया!»).
     Build 7: the table in focus on a dark factory; Treat Town's intro and candy-swirl wipe; a belt whose slats and rollers
     move with the box (.sf-bl, --o / --r); a machine with a round window to watch the wrapping.
     Build 8 (user 2026-12-08, 12 points): the machine only has its round window (the box goes in behind its body); no speaker;
     the factory darker behind the table; a − next to each +; on the first order Swiftie fills the hundreds himself, counting
     (the demo), then hands over; the bubble smaller, its text centred; a short intro (one line, no sweets on the belt); a
     richer box (a gold-trimmed mithai box, ribbon tags, a plaque); no tick on the box; a new progress bar; more sounds (sfx(),
     SND - WebAudio, made here); a dev-menu entry per level (window.SF_JUMP, or ?sf=1..4 / ?sf=end in the URL).
     Build 9 (user 2026-12-08: "codex has generated assets now use it"): the machine, the belt's slats / rollers / legs, the
     sweets, the box (open, closed, ribbon), the ticket and the progress gift are Codex's art (assets/game/*.webp, sources in
     art_source/codex/); the coded ones are gone.
     Build 10 (user 2026-12-08, 7 points): a gate on each side of the machine (hoods with swinging strips); the bubble next
     to Swiftie; no Swiftie on the table screen (the demo is the hand alone); the hand's fingertip on the button; every
     order a plain number; no tick; no word on the box.
     Build 11 (user 2026-12-08: "codex has generated assets now use it"): Swiftie's poses (assets/game/sw_*.webp: he peeks,
     walks in, waves and talks - his beak moves with the voice - and cheers); the box in layers seen from the front (back,
     front wall, lid, ribbon - box2_*), the sweets standing in it in rows, the front wall hiding their feet, the lid
     dropping on; the sweets one family (sweet2_10: a roll of 10 swirl candies; sweet2_100: a crate of 10 rolls); the gates
     are Codex's arch (sf_gate) with the strips.
     The world (.sf-cam) is stage px; the camera only pans. The box is ONE element: the table (scale 1, above the veil) and
     the parcel on the belt (scale PS, behind the machine's front). Help: WR1 «ऑर्डर फिर से देखिए…», the wrong places wiggle ·
     WR2 the order's places said one by one, the ticket's digit and its place lit together · WR3 only the place to put right is
     live, the hand on it. Motion: GSAP (assets/lib/gsap.min.js). */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), rounds = d.rounds || [], GA = "assets/game/";
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; pvReplay(C);
    const KS = HTO.KINDS, lines = d.lines || {}, red = ()=> K.reduce(), dur = s => red() ? .01 : s;
    const sfx = (nm, v)=>{ try{ playSfxFile(nm, v == null ? .7 : v); }catch(e){} };
    const el = (par, tag, cls, html)=>{ const e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; if(par) par.appendChild(e); return e; };
    const img = (par, src, cls)=>{ const e = el(par, "img", cls); e.src = src; e.alt = ""; e.draggable = false; return e; };
    const tlDone = tl => new Promise(r =>{ if(red()) tl.timeScale(4); tl.eventCallback("onComplete", r); });

    /* which part to start at: the dev menu (SF_JUMP) or ?sf=N / ?sf=end */
    let J = window.SF_JUMP || null; window.SF_JUMP = null;
    if(J && J.intro) J = null;
    else if(!J){ const q = new URLSearchParams(location.search).get("sf"); if(q) J = q === "end" ? { end: true } : q === "intro" ? null : { lvl: Math.max(1, Math.min(rounds.length, +q || 1)) }; }

    /* ---- the factory's own sounds (WebAudio, quiet under the voice) ---- */
    const SND = (function(){
      const tone = (f0, f1, len, vol, type, at)=>{ const c = _ac(); if(!c) return; const t0 = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
        o.type = type || "sine"; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + len);
        g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + len);
        o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + len + .03); };
      const noise = (len, f0, f1, vol, type, at, q)=>{ const c = _ac(); if(!c) return; const t0 = c.currentTime + (at || 0), n = Math.floor(c.sampleRate * len);
        const buf = c.createBuffer(1, n, c.sampleRate), dd = buf.getChannelData(0); for(let i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1;
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = type || "bandpass"; f.Q.value = q || 1.1;
        f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + len);
        g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + len * .25); g.gain.exponentialRampToValueAtTime(.0001, t0 + len);
        s.connect(f).connect(g).connect(c.destination); s.start(t0); s.stop(t0 + len + .02); };
      const v = x => isPlaying ? x * .55 : x;                                     // softer while Swiftie talks
      return {
        click(){ noise(.035, 2400, 1500, v(.05), "bandpass", 0, 3); tone(900, 600, .03, v(.025), "triangle"); },   // a roller under the box
        boing(){ tone(260, 780, .16, v(.12), "sine"); tone(780, 520, .14, v(.05), "triangle", .12); },          // Swiftie pops in
        whoom(){ noise(.7, 300, 90, v(.09), "lowpass"); tone(110, 55, .7, v(.05), "sine"); },                   // the lights go down
        bright(){ noise(.6, 600, 3600, v(.06), "bandpass"); [523, 784, 1047].forEach((f, i)=> tone(f, f, .25, v(.035), "sine", .1 + i * .07)); },
        stamp(){ tone(150, 55, .22, v(.2), "sine"); noise(.08, 1600, 500, v(.12), "bandpass"); },              // the ticket stamped
        lid(){ tone(210, 90, .18, v(.16), "triangle"); noise(.06, 900, 400, v(.1), "bandpass", .02); },
        motor(len){ const c = _ac(); if(!c) return; const t0 = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
          o.type = "sawtooth"; o.frequency.setValueAtTime(62, t0); o.frequency.linearRampToValueAtTime(96, t0 + len * .4); o.frequency.linearRampToValueAtTime(70, t0 + len);
          l.frequency.value = 9; lg.gain.value = 14; l.connect(lg).connect(o.frequency); f.type = "lowpass"; f.frequency.value = 420;
          g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v(.07), t0 + .2); g.gain.setValueAtTime(v(.07), t0 + len - .3); g.gain.exponentialRampToValueAtTime(.0001, t0 + len);
          o.connect(f).connect(g).connect(c.destination); o.start(t0); l.start(t0); o.stop(t0 + len + .05); l.stop(t0 + len + .05); },
        zip(){ noise(.55, 500, 5200, v(.08), "bandpass", 0, 2); },                                            // the ribbon goes round
        bow(){ tone(380, 1100, .12, v(.1), "sine"); tone(1100, 900, .2, v(.04), "sine", .1); },
        ding(){ [1568, 2349].forEach((f, i)=> tone(f, f * .995, 1.1, v(i ? .03 : .06), "sine", 0)); tone(3136, 3130, .5, v(.015), "sine", .01); },
        tada(){ [523.25, 659.25, 783.99, 1046.5].forEach((f, i)=>{ tone(f, f, .32, v(.07), "triangle", i * .09); tone(f * 2, f * 2, .2, v(.02), "sine", i * .09 + .03); }); },
        tick(){ tone(1800, 1700, .04, v(.04), "square"); }
      };
    })();

    /* ---- the world's geometry (stage px at camera x = 0) ---- */
    const MX = 880, MY = 110;                          // the machine (660 x 580); its body 900-1520, the window at 1210
    const BASE = 574;                                  // where a box stands on the belt
    const TB = { x: 146, y: 150, w: 1040, h: 450 }, PS = .24;   // the table on the stage (box2_* at half size); the parcel's scale
    const FOOT = 20;                                   // the box art's empty strip under it (box px)
    const CAM_PASS = 336 - MX, CAM_PEEK = -120, CAM_INTRO = 60; // the machine centred · Treat Town's first view · machine aside
    const TBX = TB.x - CAM_PASS;                       // the table's x in the world
    const SPAWN = -330 - CAM_PASS, PARK_IN = 60 - CAM_PASS, INSIDE = MX + 330 - TB.w * PS / 2, PARK_OUT = 1030 - CAM_PASS, GONE = 1500 - CAM_PASS;
    const BL0 = 270, VEIL_ON = .92;                    // the belt's left end (world x) · how dark the factory goes behind the table

    /* ---- layers: wall · camera (machine back, belt, things on it, boxes, machine front, veil) · UI · wipe ---- */
    const root = el(sc, "div", "sf");
    const BG = el(root, "div", "sf-bg"); img(BG, GA + "bg_front.webp", "");
    const CAM = el(root, "div", "sf-cam");
    const M = { PC: [330, 412] };                       // the round window's centre in the machine's own px
    const MB = el(CAM, "div", "sf-mb", '<img alt="" draggable="false" src="' + GA + 'sf_machine_inside.webp"><i class="sf-m-glow"></i>');
    const BELT = el(CAM, "div", "sf-bl"); el(BELT, "div", "sf-bl-top"); const BSIDE = el(BELT, "div", "sf-bl-side");
    for(let x = 46; x < 3300; x += 92) el(BSIDE, "i", "sf-rl").style.left = x + "px";
    for(let x = 140; x < 3300; x += 290){ if(BL0 + x > MX - 30 && BL0 + x < MX + 690) continue; el(BELT, "i", "sf-lg").style.left = x + "px"; }
    const DECO = el(CAM, "div", "sf-deco");
    const BOXES = el(CAM, "div", "sf-boxes");
    const MF = el(CAM, "div", "sf-mf", '<img alt="" draggable="false" src="' + GA + 'sf_machine.webp"><i class="sf-lamp sf-l1"></i><i class="sf-lamp sf-l2"></i><i class="sf-lamp sf-l3"></i><i class="sf-lamp sf-l4"></i>');
    const FACE = el(MF, "div", "sf-face", '<svg viewBox="0 0 400 110" aria-hidden="true">' +
      '<g class="f-idle"><path d="M92 62 l16-16 16 16 16-16 16 16" /><path d="M244 62 l16-16 16 16 16-16 16 16" /><path d="M176 86 h48" /></g>' +
      '<g class="f-work"><circle cx="124" cy="52" r="20"/><circle cx="276" cy="52" r="20"/><path d="M168 88 q32 -14 64 0" /></g>' +
      '<g class="f-happy"><path d="M96 64 q28 -36 56 0" /><path d="M248 64 q28 -36 56 0" /><path d="M150 76 q50 40 100 0" /></g></svg>');
    const STEAM = el(MF, "div", "sf-steam");
    const VEIL = el(CAM, "div", "sf-veil");
    const face = m =>{ FACE.dataset.m = m; };
    face("idle");

    const UI = el(root, "div", "sf-ui");
    /* the progress: four orders on a track - the one being made glows, a packed one is a little gift */
    /* (user 2026-12-10: "remove the progress bar") the «ऑर्डर 1-2-3-4» pill is gone */
    const TK = el(UI, "div", "sf-ticket sf-hide");
    /* Swiftie (Codex's poses, build 11): one frame, a picture per pose; pose() shows one. While talkBase is set and the voice
       plays, his beak goes closed / half / open (the talk pictures differ from their pose only in the beak); walk() loops
       the four walking steps */
    const SW = el(UI, "div", "sf-sw sf-hide"), SWP = {};
    /* (user 2026-12-09: "swifty is peeking … we can add a pole … pink and white … so swifty is peeking from the pole not in the air")
       a candy pole at the stage's left edge, in front of him; he is cut off left of it (clip-path, POLE_X) so on a screen wider
       than 16:9 he comes out from behind the pole, not out of the air */
    const POLE = el(UI, "div", "sf-pole sf-hide"), POLE_X = 8;
    const swClip = ()=>{ const x = +gsap.getProperty(SW, "x") || 0; SW.style.clipPath = x < POLE_X ? "inset(-80px -80px -80px " + (POLE_X - x) + "px)" : ""; };
    ["front", "front_talk1", "front_talk2", "stand", "stand_talk1", "stand_talk2", "wave", "wave_talk1", "wave_talk2", "peek", "walk1", "walk2", "walk3", "walk4", "cheer"]
      .forEach(p =>{ SWP[p] = img(SW, GA + "sw_" + p + ".webp", ""); });
    let swNow = null, talkBase = null, walkT = 0;
    const pose = p =>{ if(swNow === p) return; if(swNow) SWP[swNow].classList.remove("on"); SWP[p].classList.add("on"); swNow = p; };
    // The VO's own currentTime selects a mouth cue measured from its waveform.
    // Silence, pause, buffering, completion and tab hiding always close the beak.
    const mouthFrame = ()=>{
      if(!C.alive()) return;
      if(!walkT && talkBase){
        const a = currentAudio;
        const cue = a && (window.SF_SPEECH_CUES || {})[srcOf(a)];
        const speaking = isPlaying && a && !a.paused && !a.ended && a.readyState >= 3 && !document.hidden && !GamePause.paused;
        const level = speaking && cue ? +(cue.levels[Math.floor(a.currentTime * 1000 / cue.step_ms)] || 0) : 0;
        pose(level ? "front_talk" + level : "front");
      }else if(!walkT && swNow && swNow.startsWith("front_talk")) pose("front");
      requestAnimationFrame(mouthFrame);
    };
    requestAnimationFrame(mouthFrame);
    const walk = on =>{ clearInterval(walkT); walkT = 0; if(!on) return; let f = 0; pose("walk1");
      walkT = setInterval(()=>{ if(!C.alive()){ clearInterval(walkT); return; } f = (f + 1) % 4; pose("walk" + (f + 1)); }, 125); };
    const HAND = el(UI, "div", "sf-hand sf-hide"); img(HAND, "assets/nudge_hand_new.svg", "");
    const BUB = el(UI, "div", "sf-bubble sf-hide"); img(BUB, GA + "bubble.webp", ""); const bubP = el(BUB, "p", "");

    /* ---- the belt: its slats (--o) and rollers (--r) move exactly as far as the box on it; a soft click per roller ---- */
    let beltO = 0, crawl = null, lastClick = 0, clicky = false;
    const setBelt = o =>{ BELT.style.setProperty("--o", o.toFixed(1) + "px"); BELT.style.setProperty("--r", (o * 3.58).toFixed(1) + "deg");
      if(clicky && Math.floor(o / 92) !== lastClick){ lastClick = Math.floor(o / 92); SND.click(); } };
    const crawlOn = (on, v)=>{ if(crawl){ gsap.ticker.remove(crawl); crawl = null; }
      if(on && !red()) gsap.ticker.add(crawl = (t, dt)=>{ if(!C.alive()){ gsap.ticker.remove(crawl); crawl = null; return; } beltO += (v || 40) * dt / 1000; setBelt(beltO); }); };

    /* the machine at work: lights, the glow inside, steam from its chimney */
    const working = on =>{ root.classList.toggle("sf-working", !!on); };
    const puff = n =>{ for(let i = 0; i < n; i++){ const p = el(STEAM, "i", ""); gsap.fromTo(p, { x: 0, y: 0, scale: .35, opacity: .95 },
      { x: 20 + i * 14, y: -150 - i * 16, scale: 1.5, opacity: 0, duration: dur(1.6), delay: i * .22, ease: "power1.out", onComplete: ()=> p.remove() }); } };

    /* Complete generated raster sprites; each pack already contains its mithai. */
    const unit = k =>{ const u = el(null, "div", "sf-u sf-u-" + k);
      u._k = k; return u; };
    const WORD = { h: "सैकड़ा", t: "दहाई", o: "इकाई" };

    /* the sources: each sweet with a − and a +, and the pack button */
    const BAR = el(UI, "div", "sf-bar"), B = {};
    KS.forEach(k =>{ const b = el(BAR, "div", "sf-src sf-src-" + k);
      b.minus = el(b, "button", "sf-mi", "−"); b.minus.type = "button"; b.minus.setAttribute("aria-label", WORD[k] + " हटाइए");
      const f = el(b, "button", "sf-src-face"); f.type = "button"; f.setAttribute("aria-label", WORD[k]);
      const ic = el(f, "span", "sf-src-ic"); ic.appendChild(unit(k)); el(f, "span", "sf-src-lbl", WORD[k]);
      b.plus = el(b, "button", "sf-pl", "+"); b.plus.type = "button"; b.plus.setAttribute("aria-label", WORD[k] + " जोड़िए");
      b.face = f; B[k] = b; });
    const pack = HTO.checkBtn(BAR, "पैक करें"); pack.classList.add("sf-pack");

    /* ---- geometry: an element's box in the root's own (stage) px ---- */
    const rk = ()=> (root.getBoundingClientRect().width / 1333) || 1;
    const at = e =>{ const r = e.getBoundingClientRect(), R = root.getBoundingClientRect(), k = rk(); return { x: (r.left - R.left) / k, y: (r.top - R.top) / k, w: r.width / k, h: r.height / k }; };

    /* ---- the order ticket ---- */
    const colour = (s, k)=> '<span class="pvh-n pvh-n' + k + '">' + s + '</span>';
    function ticket(Rd){ const dd = HTO.split3(Rd.n);
      TK.innerHTML = '<div class="sf-tk-head">ऑर्डर</div><div class="sf-tk-body ' + (Rd.show === "exp" ? "sf-tk-exp" : "sf-tk-num") + '">' +
        (Rd.show === "exp" ? colour(dd.h * 100, "h") + '<i>+</i>' + colour(dd.t * 10, "t") + '<i>+</i>' + colour(dd.o, "o")
                           : String(Rd.n).split("").map((c, i)=> colour(c, KS[i])).join("")) + '</div>';
      TK.piece = k => TK.querySelector(".pvh-n" + k); }
    const tkDrop = Rd =>{ ticket(Rd); gsap.killTweensOf(TK); TK.classList.remove("sf-hide", "sf-done");
      gsap.fromTo(TK, { y: -260, rotation: -6, opacity: 1, scale: 1 }, { y: 0, rotation: 0, duration: dur(.9), ease: "elastic.out(1, .6)" }); sfx("tt_bubble_pop", .5); };

    /* ---- the big sweet box: three places; a lid with the number closes it; the ribbon and bow it gets inside the machine ---- */
    let BOX = null, list = { h: [], t: [], o: [] };
    const TABLE = { x: 0, y: 0, scale: 1 };
    const parcel = wx => ({ x: wx - TBX, y: BASE - (TB.h - FOOT) * PS - TB.y, scale: PS });
    /* (SME 2026-12-10, "it should look realistic, the way it looks in a real box of sweets - each should fit there perfectly")
       a moulded insert in the box: every sweet has its own hollow, cut to fit, and the hollows fill their place edge to edge -
       the hundreds 3 square bays, the tens 9 long channels (left to right), the ones 10 round cups in 2 x 5 like a ten-frame.
       (user 2026-12-10: "in hundred blocks first we fill the slot then it will stack one upon another, in ones filling will
       start from bottom") the hundreds: one box in each bay first, then a 2nd on each, then a 3rd; the ones: the front
       (bottom) row first, left to right, then the row behind it. The insert is Codex's picture box5_insert (made on the guide
       art_source/sweet_insert/insert_guide.png, i.e. on HOLE below); the empty hollows stay in sight; a sweet settles into
       the next one with a little bounce.
       FL: each place's floor measured on box4_back (compartment px) - from the back wall's foot (y 13) to the front lip
       (y 192); its left and right edges at the back (b) and at the front (f); the side walls lean in perspective */
    const FL = { h: { b: [32.5, 500], f: [-5.7, 500] }, t: { b: [-4, 250], f: [-3, 261] }, o: { b: [-19.7, 88.4], f: [-2.3, 129.6] } };
    const FY0 = 13, FY1 = 192;
    const fx = (k, u, y)=>{ const F = FL[k], v = (y - FY0) / (FY1 - FY0), L = F.b[0] + (F.f[0] - F.b[0]) * v, R = F.b[1] + (F.f[1] - F.b[1]) * v; return L + (R - L) * u; };
    /* the lean of a line on the floor from y a (back) to y b (front), as a skewX about its foot */
    const lean = (k, u, a, b)=> Math.atan((fx(k, u, b) - fx(k, u, a)) / (b - a)) * 180 / Math.PI;
    /* the hollows (x: the middle of the foot, y: the foot, w/h, sk: the lean) */
    const HOLE = {
      /* (user 2026-12-10: "make the hundred and tens compartment little bigger as the box added is bigger than compartment") the
         shelf behind them thinner, the bays and channels deeper: 55 -> 190 (were 80 / 86 -> 190), so a box of 100 (top at 57) and a
         pack of 10 (top at 57) sit inside them. tools/insert_tens_shelf.py re-shapes Codex's picture so (split row 316) */
      h: { n: 3, at: j =>{ const u = (j + .5) / 3; return { x: fx("h", u, 190), y: 190, w: 166, h: 135, sk: lean("h", u, 55, 190) }; } },
      /* (SME 2026-12-10, round 2, their picture of the box: the tens as the hundreds - a flat shelf at the back, the 9 channels
         short in front of it, level with the bays: 86 -> 190, was 16 -> 190. box5_insert's tens re-made so by
         tools/insert_tens_shelf.py from Codex's picture, art_source/sweet_insert/box5_insert_tens_shelf.png) */
      t: { n: 9, at: j =>{ const u = (j + .5) / 9; return { x: fx("t", u, 190), y: 190, w: 24, h: 135, sk: lean("t", u, 55, 190) }; } },
      o: { n: 10, at: j =>{ const r = Math.floor(j / 2), cy = 32 + r * 34.5; return { x: fx("o", j % 2 ? .72 : .28, cy), y: cy + 9, w: 34, h: 18, sk: 0, r }; } } };
    /* (SME 2026-12-10: "the sweets' size looks comparatively inconsistent - ones bigger, tens a little smaller, hundreds the
       smallest ... adjust it up to some extent") one mithai inside each, on screen: was about 13 px in a box of 100, 21 px in
       a pack of 10, 43 px loose (1 : 1.6 : 3.2); now about 14.5 / 20.5 / 29 px (1 : 1.4 : 2) - the box of 100 as wide as its
       bay allows, the pack of 10 at its picture's own proportions, the loose one smaller in a smaller cup. (Fully equal is not
       possible in this box: 3 boxes of 100 must fit side by side in the hundreds place.) */
    /* the i-th sweet of a place, sitting in its hollow */
    const SEAT = {
      h: i =>{ const bay = i % 3, lv = Math.floor(i / 3), H = HOLE.h.at(bay);
        return { x: H.x + lv * [3, 0, -2][bay], y: 190 - lv * 27, w: 164, h: 133, z: lv + 1, sk: H.sk }; },
      /* (user 2026-12-10: "the tens slot is not in the level of hundred, and tens sweet looks smaller") a pack of 10 stands as tall
         as a box of 100 (its top level with theirs, y 57) in its channel - as a box of 100 stands up out of its bay - and as wide
         as its picture's proportions (88 x 600) allow: 20 x 134 (was 16 x 108) */
      t: i =>{ const H = HOLE.t.at(i); return { x: H.x, y: 191, w: 20, h: 134, z: 1, sk: H.sk }; },
      o: i =>{ const H = HOLE.o.at((4 - Math.floor(i / 2)) * 2 + i % 2); return { x: H.x, y: H.y - 3, w: 26, h: 22, z: 2 + H.r, sk: 0 }; } };
    /* (user 2026-12-10: "make the ones block little smaller as it still looks bigger") a loose one 31 -> 26 px wide (its mithai
       about 24 px - next to 20.5 in a pack of 10 and 14.5 in a box of 100); it sits inside its cup, the cup's rim round it */
    const place = k =>{
      list[k].forEach((u, i)=>{ const p = SEAT[k](i);
        Object.assign(u.style, { width: p.w + "px", height: p.h + "px", left: (p.x - p.w / 2) + "px", top: (p.y - p.h) + "px", zIndex: p.z });
        const seat = u.querySelector(".sf-seat-art");
        if(seat) seat.style.transform = Math.abs(p.sk) > .05 ? "skewX(" + p.sk.toFixed(2) + "deg)" : "none";
      });
    };
    /* re-place a place's sweets; the ones that move glide from where they were */
    const relayout = (k, skip)=>{ const was = list[k].map(u => u === skip ? null : at(u)); place(k);
      list[k].forEach((u, i)=>{ if(!was[i]) return; const n = at(u); if(Math.abs(was[i].x - n.x) + Math.abs(was[i].y - n.y) < 1) return;
        gsap.fromTo(u, { x: was[i].x - n.x, y: was[i].y - n.y }, { x: 0, y: 0, duration: .35, ease: "power2.out" }); }); };
    function makeBox(n){
      const b = el(BOXES, "div", "sf-box"); b.style.left = TBX + "px"; b.style.top = TB.y + "px";
      const pic = (f, c)=> '<img class="' + c + '" alt="" draggable="false" src="' + GA + f + '.webp">';
      b.innerHTML = pic("box4_back", "sf-bk") + pic("box5_insert", "sf-insert") +
        KS.map(k => '<div class="sf-comp sf-c-' + k + '"><span class="sf-tag">' + WORD[k] + '</span><div class="sf-slots"></div></div>').join("") +
        pic("box3_front", "sf-fw") + pic("box2_lid", "sf-lid") +
        '<div class="sf-ribbon">' + pic("box2_ribbon", "") + '</div><span class="sf-num">' + n + '</span>';
      b.comp = {}; b.slots = {}; KS.forEach(k =>{ b.comp[k] = b.querySelector(".sf-c-" + k); b.slots[k] = b.comp[k].querySelector(".sf-slots"); });
      gsap.set(b, { transformOrigin: "0 0" });
      list = { h: [], t: [], o: [] }; return b; }
    const onTop = on =>{ BOXES.classList.toggle("sf-top", !!on); };
    /* the box rides the belt to world x wx; the belt moves exactly as far (and clicks over its rollers) */
    function ride(wx, s, ease){
      let last = gsap.getProperty(BOX, "x"); clicky = true;
      return tlDone(gsap.timeline({ onComplete: ()=>{ clicky = false; } }).to(BOX, { x: wx - TBX, duration: dur(s), ease: ease || "power1.inOut", onUpdate: ()=>{
        const x = gsap.getProperty(BOX, "x"); beltO += x - last; last = x; setBelt(beltO); } })); }

    /* ---- state ---- */
    let D3 = null, live = false, busy = true, fin = false, wr = 0, wrongAll = 0, guided = null, idleT = 0, last = "ask", done = null, ri = 0;
    /* (SME 2026-12-09, point 13: "hint logic will be same as file8's game") solving: from the 2nd wrong pack the places are put right
       one at a time - only the guided place's helping button (+ or −) is live; once all are right only the pack button */
    let solving = false, ask = "ask";
    HTO.waiting(C, ()=> live && !fin, ()=> busy || isPlaying);
    const cnt = k => list[k].length, right = k => cnt(k) === D3[k];
    const isOn = k => live && !busy && (guided ? guided === k : !solving);
    const canAdd = k => isOn(k) && cnt(k) < (guided ? D3[k] : 9), canTake = k => isOn(k) && cnt(k) > (guided ? D3[k] : 0);
    window.__sf = { get s(){ return { live, busy, fin, ri, wr, guided, last, n: D3 && KS.map(cnt), box: !!BOX, alive: C.alive() }; } };   // (a test hook)
    const sync = ()=>{
      KS.forEach(k =>{ const on = isOn(k), b = B[k];
        b.classList.toggle("off", !on); b.plus.classList.toggle("off", !canAdd(k)); b.minus.classList.toggle("off", !canTake(k));
        b.plus.classList.toggle("pulse", guided === k && canAdd(k)); b.minus.classList.toggle("pulse", guided === k && canTake(k));
        list[k].forEach(u => u.classList.toggle("sf-tap", canTake(k))); });
      const can = live && !busy && !guided && KS.some(k => cnt(k) > 0);
      pack.classList.toggle("off", !can); pack.disabled = !can; pack.classList.toggle("pulse", !!can && (solving || KS.every(right))); };
    const target = ()=>{ if(guided) return cnt(guided) < D3[guided] ? B[guided].plus : B[guided].minus;
      if(solving || KS.every(right)) return pack; const k = KS.find(x => cnt(x) !== D3[x]); return !k ? pack : cnt(k) < D3[k] ? B[k].plus : B[k].minus; };
    /* a compartment wiggles (a wrong pack; the hint naming it) */
    const wig = k => BOX && BOX.comp[k] && gsap.fromTo(BOX.comp[k], { rotation: 0 }, { keyframes: [{ rotation: -2.2 }, { rotation: 2.2 }, { rotation: -1.4 }, { rotation: 1.4 }, { rotation: 0 }], duration: .55, ease: "none" });
    /* (user 2026-12-09: "we don't need to make square outline on the ones, tens and hundred row, just wiggle is enough") the place
       named wiggles - no yellow square round it (.sf-lit is no longer put on); the ticket's digit still lights with it */
    const hint = ()=> HTO.cu(C, "hint" + (ri + 1), Object.fromEntries(KS.map(k => [k, ()=>{ wig(k); KS.forEach(x => HTO.lit(TK.piece(x), x === k)); }])),
                             { h: .3, t: .5, o: .72 }).then(()=> KS.forEach(x =>{ HTO.lit(TK.piece(x), false); }));
    /* the idle / help hand: the engine's, but its fingertip on the button's middle (the buttons sit at the stage's foot,
       so the engine's "under the button" spot is clamped up and lands beside it - build 10, user point 5) */
    const nudge = b =>{ if(!b) return; placeNudge(b); const nh = $("nudgeHand"), host = document.querySelector(".slide-stage"); if(!nh || !host) return;
      const r = b.getBoundingClientRect(), sw = host.getBoundingClientRect(), k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
      nh.style.left = ((r.left - sw.left + r.width / 2) / k - NH.TIP_X) + "px"; nh.style.top = ((r.top - sw.top + r.height * .55) / k - NH.TIP_Y) + "px";
      nh.style.clipPath = ""; nh.classList.add("show"); };
    const arm = ()=>{ clearTimeout(idleT); idleT = pvIdleT(()=>{ if(!C.alive() || !live || busy || fin) return;
        if(pvIdleVisual()) nudge(target()); busy = true; sync();   // (checklist: the 1st reminder is the line only)
        (last === "hint" ? hint() : C.say(last)).then(()=>{ busy = false; sync(); arm(); }, ()=>{}); }, IDLE_MS); };
    /* File8's solve: the next wrong place - it wiggles, «इसमें सैकड़ा कम / ज़्यादा है।», only its helping button live, the hand on it
       once the line ends; none left - the pack button pulses, the hand on it (the order's line for the idle reminder) */
    const step = async ()=>{ guided = KS.find(k => !right(k)) || null;
      if(!guided){ last = ask; busy = false; sync(); arm(); nudge(pack); return; }
      const k = guided; last = k + (cnt(k) < D3[k] ? "_less" : "_more"); busy = true; sync(); wig(k);
      try{ await C.say(last); }catch(e){ if(!C.alive()) return; }
      busy = false; sync(); arm(); if(guided === k) nudge(target()); };
    const changed = ()=>{ if(guided && right(guided)){ guided = null; stopNudge(); try{ PVSFX.magic(); }catch(e){} step().catch(()=>{}); return; }
      sync(); arm(); if(guided) nudge(target()); };

    /* a sweet into its place: it flies from its button to its slot in the box */
    function addUnit(k){
      const u = unit(k); u.style.visibility = "hidden"; BOX.slots[k].appendChild(u); list[k].push(u);
      const seated = el(u,"i","sf-seat-art"); seated.setAttribute("aria-hidden","true");
      u.addEventListener("click", e =>{ e.stopPropagation(); if(canTake(k) && HTO.quiet()) takeUnit(u); });
      relayout(k, u);
      const a = at(B[k].face.querySelector(".sf-u")), b = at(u), f = unit(k); f.classList.add("sf-fly"); UI.appendChild(f);
      const turn = k === "t";
      gsap.set(f, { left: 0, top: 0, x: a.x + a.w / 2 - b.w / 2, y: a.y + a.h / 2 - b.h / 2,
        width: b.w, height: b.h, scaleX: (turn ? a.h : a.w) / b.w, scaleY: (turn ? a.w : a.h) / b.h,
        rotation: turn ? -90 : 0, transformOrigin: "50% 50%" });
      const tl = gsap.timeline({ onComplete: ()=>{ f.remove(); u.style.visibility = "";
        /* it settles into its hollow: a short drop, a little squash, then still */
        gsap.timeline().fromTo(u, { y: -7 }, { y: 0, duration: dur(.12), ease: "power2.in" })
          .fromTo(u, { scaleX: 1.07, scaleY: .9 }, { scaleX: 1, scaleY: 1, duration: dur(.42), ease: "elastic.out(1.1, .45)", clearProps: "scaleX,scaleY" }); } });
      tl.to(f, { x: b.x, duration: dur(.5), ease: "power1.inOut" }, 0)
        .to(f, { y: Math.min(a.y, b.y) - 90, duration: dur(.24), ease: "power2.out" }, 0)
        .to(f, { y: b.y, duration: dur(.26), ease: "power2.in" }, dur(.24))
        .to(f, { scaleX: 1, scaleY: 1, rotation: 0, duration: dur(.5), ease: "power1.inOut" }, 0);
      try{ PVSFX.plus(); }catch(e){}
    }
    /* a sweet out of the box (its −, or tapped in the box): it flies back to its button; the others close up */
    function takeUnit(u){
      const k = u._k; stopNudge(); try{ PVSFX.unpop(); }catch(e){}
      const a = at(u), b = at(B[k].face.querySelector(".sf-u"));
      list[k] = list[k].filter(x => x !== u); u.remove(); relayout(k);
      const f = unit(k); f.classList.add("sf-fly"); UI.appendChild(f);
      const turn = k === "t";
      gsap.set(f, { left: 0, top: 0, x: a.x, y: a.y, width: a.w, height: a.h, transformOrigin: "50% 50%" });
      gsap.to(f, { x: b.x + b.w / 2 - a.w / 2, y: b.y + b.h / 2 - a.h / 2,
        scaleX: (turn ? b.h : b.w) / a.w, scaleY: (turn ? b.w : b.h) / a.h, rotation: turn ? -90 : 0,
        opacity: 0, duration: .45, ease: "power2.in", onComplete: ()=> f.remove() });
      changed();
    }
    const press = b => gsap.fromTo(b, { scale: .86 }, { scale: 1, duration: .3, ease: "back.out(3)" });
    KS.forEach(k =>{
      const add = e =>{ if(e) press(e.currentTarget); if(!C.alive() || !BOX || !canAdd(k) || !HTO.quiet()) return; stopNudge(); addUnit(k); changed(); };
      B[k].plus.addEventListener("click", add); B[k].face.addEventListener("click", add);
      B[k].minus.addEventListener("click", e =>{ press(e.currentTarget); if(!C.alive() || !BOX || !canTake(k) || !HTO.quiet()) return; takeUnit(list[k][list[k].length - 1]); }); });

    pack.addEventListener("click", async ()=>{
      if(!C.alive() || !live || busy || pack.disabled || !HTO.quiet()) return;
      stopNudge(); clearTimeout(idleT);
      const ok = KS.every(right);
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase, round: ri + 1 },
                     { is_correct: ok, attempt: wr + 1, score: ok && !wr ? 1 : 0, response: String(cnt("h") * 100 + cnt("t") * 10 + cnt("o")) }); }catch(e){}
      if(ok){ live = false; busy = true; sync(); done && done(); return; }
      busy = true; wr++; wrongAll++; sync();
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wr, round: ri + 1 });
      sfxWrongSoft(); K.shake(pack, 8);   // (user 2026-12-09: "the incorrect sfx should be same as the file" - the lesson's sfx_wrong, not tt_wrong_tap)
      try{
        KS.forEach(k =>{ if(!right(k)) wig(k); });
        await C.wait(450);
        if(wr === 1){ last = "w1"; await C.say("w1"); }
        else { solving = true; await step(); return; }   // (point 13 - File8: the places one at a time)
      }catch(e){ if(!C.alive()) return; }   // (a line cut short must never leave the box locked)
      busy = false; sync(); arm();
    });

    /* ---- the UI in and out; Swiftie's bubble ---- */
    const barIn = on => tlDone(gsap.timeline().to(BAR, { y: on ? 0 : 200, opacity: on ? 1 : 0, duration: dur(.5), ease: on ? "power3.out" : "power2.in" }));
    const bubble = role =>{ bubP.innerHTML = ""; el(bubP, "span", "").textContent = lines[role] || ""; BUB.classList.remove("sf-hide");
      gsap.fromTo(BUB, { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: dur(.45), ease: "back.out(1.7)" }); sfx("tt_bubble_pop", .5); };
    const bubbleOut = ()=> gsap.to(BUB, { scale: .7, opacity: 0, duration: dur(.3), onComplete: ()=> BUB.classList.add("sf-hide") });
    const camTo = (x, s)=> tlDone(gsap.timeline().to(CAM, { x, duration: dur(s || 1.2), ease: "power2.inOut" }));   // (the wall stays: it is far)
    /* (user 2026-12-09: "when the table opens the outside of the 16:9 ratio is not dark as rest of screen") the bands outside the stage
       (#stageBleed - the factory's wall mirrored) darken with the veil, the same colour and the same amount (--sf-veil, style.css) */
    const BLEED = document.documentElement;   // (--sf-veil on <html>: the bands and the stage's edge colour both read it)
    const veil = (on, s)=>{ (on ? SND.whoom : SND.bright)(); if(BLEED) gsap.to(BLEED, { "--sf-veil": on ? VEIL_ON : 0, duration: dur(s || 1), ease: "power2.inOut" });
      document.documentElement.classList.toggle("sf-veiled", !!on);   // (the page behind the stage dark too - no light seam at its edge)
      return gsap.to(VEIL, { opacity: on ? VEIL_ON : 0, duration: dur(s || 1), ease: "power2.inOut" }); };
    if(BLEED){ gsap.killTweensOf(BLEED, "--sf-veil"); gsap.set(BLEED, { "--sf-veil": 0 }); }


    /* the first table, at once (under the wipe, or a dev jump) */
    const firstTable = ()=>{ gsap.set(CAM, { x: CAM_PASS }); gsap.set(VEIL, { opacity: VEIL_ON }); if(BLEED) gsap.set(BLEED, { "--sf-veil": VEIL_ON }); document.documentElement.classList.add("sf-veiled");
      D3 = HTO.split3(rounds[0].n); BOX = makeBox(rounds[0].n); onTop(true); gsap.set(BOX, TABLE); };
    /* a new, empty box rides in on the belt, then comes up to be the table; the factory goes dark */
    async function nextBox(Rd){
      BOX = makeBox(Rd.n); onTop(false); gsap.set(BOX, parcel(SPAWN));
      sfx("tt_belt_strain", .3); await ride(PARK_IN, 2.4, "power2.out"); C.guard();
      onTop(true); sfx("sfx_whoosh", .4); veil(true, 1.1);
      await tlDone(gsap.timeline().to(BOX, { ...TABLE, duration: dur(1.2), ease: "power2.inOut" })); C.guard();
      tkDrop(Rd); await C.wait(600); C.guard(); }

    /* the first order: the hand puts the three boxes of 100 in, on «एक, दो, तीन», then hands over (Swiftie stays off the
       table screen - build 10, user point 4). The hand's fingertip (NH.TIP_X / TIP_Y of its 86 x 108) on the + */
    async function demo(){
      const b = at(B.h.plus), hx = b.x + b.w / 2 - NH.TIP_X, hy = b.y + b.h * .55 - NH.TIP_Y;
      HAND.classList.remove("sf-hide"); gsap.fromTo(HAND, { x: hx + 160, y: hy + 220, opacity: 0 }, { x: hx, y: hy, opacity: 1, duration: dur(.8), ease: "power2.out" });
      const tap = ()=>{ gsap.timeline().to(HAND, { scale: .82, duration: .1 }).to(HAND, { scale: 1, duration: .18, ease: "back.out(3)" });
        press(B.h.plus); if(cnt("h") < 3) addUnit("h"); };
      await HTO.cu(C, "demo", { "1": tap, "2": tap, "3": tap }, { "1": .86, "2": .9, "3": .94 }); C.guard();
      while(cnt("h") < 3){ tap(); await C.wait(380); }
      gsap.to(HAND, { opacity: 0, y: "+=120", duration: dur(.4), onComplete: ()=> HAND.classList.add("sf-hide") });
      await C.say("demo2"); C.guard(); }

    /* the order right: the ticket stamped; the box closes and goes back to the belt (the factory lights up); the belt takes it
       in behind the machine; through the round window it is wrapped; it comes out of the other side packed - the chime,
       confetti, «शाबाश! …» - and rides on */
    async function packIt(){
      TK.classList.add("sf-done"); SND.stamp(); sfx("tt_correct_tap", .5);
      KS.forEach((k, i)=> list[k].forEach((u, j)=> gsap.fromTo(u, { scale: 1 }, { scale: 1.12, yoyo: true, repeat: 1, duration: .16, delay: i * .12 + j * .02 })));
      await C.wait(650); C.guard(); barIn(false); stopNudge();
      const lid = BOX.querySelector(".sf-lid"), num = BOX.querySelector(".sf-num");
      sfx("tt_panel_open", .45); BOX.classList.add("sf-closed");
      await tlDone(gsap.timeline()                                  // the lid drops on from above, lands with a bump
        .fromTo(lid, { y: -190, opacity: 0 }, { y: 0, opacity: 1, duration: dur(.5), ease: "power2.in" })
        .add(()=>{ BOX.classList.add("sf-shut"); SND.lid(); })
        .to(lid, { y: -12, duration: dur(.12), ease: "power1.out" }).to(lid, { y: 0, duration: dur(.18), ease: "bounce.out" })
        .fromTo(num, { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: dur(.4), ease: "back.out(2)" }, "-=.1")); C.guard();
      await C.wait(350); C.guard();
      gsap.to(TK, { y: -280, rotation: 8, opacity: 0, duration: dur(.6), ease: "power2.in", onComplete: ()=> TK.classList.add("sf-hide") });   /* fades as it leaves: on tall screens the band above the stage is visible */
      /* back onto the belt, the factory lights up */
      sfx("sfx_whoosh", .4); veil(false, 1.2);
      await tlDone(gsap.timeline().to(BOX, { ...parcel(PARK_IN), duration: dur(1.4), ease: "power2.inOut" })); C.guard();
      onTop(false); await C.wait(400); C.guard();
      /* the belt takes it in, behind the machine */
      sfx("tt_belt_strain", .3); face("work");
      await ride(INSIDE, 3.6, "power1.inOut"); C.guard();
      /* inside: the machine works; through the window the ribbon goes round the box and the bow pops on */
      working(true); SND.motor(2.8); sfx("tt_machine_happy", .45); puff(4);
      const shake = gsap.timeline().to([MB, MF], { keyframes: [{ x: -4 }, { x: 4 }, { x: -3 }, { x: 3 }, { x: -2 }, { x: 2 }, { x: 0 }], duration: dur(1.1), ease: "none" });
      const rb = BOX.querySelector(".sf-ribbon"); gsap.set(rb, { opacity: 1 });
      const spark = ()=>{ for(let i = 0; i < 7; i++){ const s = el(MF, "i", "sf-spk", "✦"); const a = i / 7 * Math.PI * 2;
        gsap.fromTo(s, { x: M.PC[0] + Math.cos(a) * 30, y: M.PC[1] + Math.sin(a) * 30, scale: 0, opacity: 1 },
          { x: M.PC[0] + Math.cos(a) * 78, y: M.PC[1] + Math.sin(a) * 66, scale: 1.3, opacity: 0, duration: dur(.9), delay: i * .05, ease: "power2.out", onComplete: ()=> s.remove() }); } };
      await tlDone(gsap.timeline()
        .add(()=> SND.zip(), .3)
        .fromTo(rb, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: dur(1.3), ease: "power1.inOut" }, .3)
        .add(()=> SND.zip(), 1)
        .fromTo(rb, { scale: 1 }, { scale: 1.07, yoyo: true, repeat: 1, duration: dur(.2), ease: "power1.out", transformOrigin: "50% 30%" }, 1.65)
        .add(()=>{ spark(); SND.bow(); try{ PVSFX.magic(); }catch(e){} }, 1.75)
        .add(()=> SND.ding(), 2.1)
        .to({}, { duration: dur(.6) })); await shake; C.guard();
      BOX.classList.add("sf-wrapped"); working(false);
      /* out of the other side: packed */
      sfx("tt_belt_strain", .3);
      await ride(PARK_OUT, 3, "power1.inOut"); C.guard();
      face("happy");
      gsap.fromTo(BOX, { y: parcel(0).y }, { y: parcel(0).y - 34, yoyo: true, repeat: 1, duration: dur(.22), ease: "power1.out" });
      sfx("tt_success_chime", .7); SND.tada(); try{ confettiCannon(); }catch(e){}
      await C.say(wr ? "ok_late" : "ok"); C.guard();
      /* it rides on, off the belt */
      sfx("sfx_whoosh", .35);
      await ride(GONE, 2.4, "power2.in"); C.guard();
      BOX.remove(); BOX = null; face("idle");
    }

    async function endScene(){
      fin = true; TK.classList.add("sf-hide");
      sfx("tt_camera_move", .45); await camTo(CAM_INTRO, 1.4); C.guard();
      face("happy");
      /* (SME 2026-12-09, point 13: "at last the same box will be on the conveyor belt currently its another box") the four orders'
         own boxes - closed, wrapped, their numbers on the lids - in two stacks of two on the belt, dropping in one by one */
      const ES = .25, EW = TB.w * ES, ESTEP = (430 - 82) * ES, ECX = 587, EG = 16;
      const pic = (f, c)=> '<img class="' + c + '" alt="" draggable="false" src="' + GA + f + '.webp">';
      const ends = rounds.map((r, i)=>{ const b = el(DECO, "div", "sf-box sf-closed sf-shut sf-wrapped sf-endbox");
        b.innerHTML = pic("box4_back", "sf-bk") + pic("box3_front", "sf-fw") + pic("box2_lid", "sf-lid") +
                      '<div class="sf-ribbon">' + pic("box2_ribbon", "") + '</div><span class="sf-num">' + r.n + '</span>';
        const col = i % 2, lvl = Math.floor(i / 2);
        gsap.set(b, { transformOrigin: "0 0", left: 0, top: 0, x: ECX - EW - EG / 2 + col * (EW + EG), y: BASE - (TB.h - FOOT) * ES - lvl * ESTEP, scale: ES });
        return b; });
      gsap.from(ends, { y: "-=480", opacity: 0, duration: dur(.8), stagger: .18, ease: "bounce.out" });
      SW.classList.remove("sf-hide"); talkBase = null; walk(true);                // he walks in, jumps for joy, then talks
      await tlDone(gsap.timeline().fromTo(SW, { x: -420, y: 0 }, { x: 30, duration: dur(1.2), ease: "power1.out" })); walk(false); C.guard();
      const jump = ()=>{ pose("cheer"); return tlDone(gsap.timeline().to(SW, { y: -56, duration: dur(.26), ease: "power2.out" }).to(SW, { y: 0, duration: dur(.42), ease: "bounce.out" })); };
      sfx("tt_celebrate", .6); SND.tada(); try{ confettiCannon(); }catch(e){}
      await jump(); C.guard(); await C.wait(300);
      talkBase = "front"; pose("front");
      BUB.classList.add("sf-b-end"); bubble("end"); await C.say("end"); talkBase = null;
      await jump(); await C.wait(500);
      recordResult(slide, wrongAll === 0);
      completeSlide(wrongAll === 0);
    }

    K.run(C, async ()=>{
      gsap.set(BAR, { y: 200, opacity: 0 }); gsap.set([MB, MF], { x: 0 }); setBelt(0);
      let start = 0;
      if(J && J.end){ gsap.set(CAM, { x: CAM_PASS }); await endScene(); return; }
      if(J){ start = J.lvl - 1; gsap.set(CAM, { x: CAM_PASS }); if(!start) firstTable(); }
      else {
        /* ---- the intro (Treat Town's, short): the factory at work; Swiftie peeks in, steps in, says hello ---- */
        gsap.set(CAM, { x: CAM_PEEK }); POLE.classList.remove("sf-hide");   // the pole is part of the scene from the start
        crawlOn(true, 46); puff(2);
        await C.wait(700); C.guard();
        SW.classList.remove("sf-hide"); pose("peek"); SND.boing();      // he peeks in from behind the pole
        gsap.fromTo(SW, { x: -260 }, { x: 0, duration: dur(.7), ease: "back.out(1.6)", onUpdate: swClip, onStart: swClip });
        await C.wait(1300); C.guard();
        /* he walks in; the machine and belt slide aside */
        crawlOn(false); walk(true); sfx("tt_camera_move", .4);
        await Promise.all([camTo(CAM_INTRO, 1.3), tlDone(gsap.timeline().fromTo(SW, { x: -200 }, { x: 30, duration: dur(1.3), ease: "power1.out", onUpdate: swClip, onStart: swClip }))]); C.guard();
        SW.style.clipPath = "";
        walk(false); talkBase = "front"; pose("front"); SND.boing();
        bubble("intro"); await C.say("intro"); C.guard(); talkBase = null;
        /* ---- to the first box (user 2026-12-10: "remove the swirl transition" - the scene changes straight to the table) ---- */
        SW.classList.add("sf-hide"); POLE.classList.add("sf-hide"); BUB.classList.add("sf-hide"); firstTable();
      }

      for(ri = start; ri < rounds.length; ri++){
        const Rd = rounds[ri]; D3 = HTO.split3(Rd.n); wr = 0; guided = null; solving = false; last = ask = ri ? "next" : "ask";
        if(ri){ await nextBox(Rd); C.guard(); }
        else { tkDrop(Rd); await C.wait(700); C.guard(); }
        await barIn(true); C.guard();
        if(ri) await C.say(last);
        else await demo();                               // (the first order: Swiftie shows how - «ask» stays for the replay / idle)
        C.guard();
        await new Promise(res =>{ done = res; live = true; busy = false; sync(); arm(); });
        clearTimeout(idleT); stopNudge(); done = null;
        GameBus.emit("hto_order_round", { slide_id: slide.id, phase: slide.phase, round: ri + 1, n: Rd.n, first_try: wr === 0, attempts: wr + 1 });
        await packIt(); C.guard();
      }
      await endScene();
    });
  }
};


/* ---- 2.5D cover (build 16, user 2026-12-08 «first the ones appear, then the ones make the tens, then the tens make 100 -
   like page 1, not exactly the same; the blocks feel like they are on the edge of the table, they should be ON the table»).
   As on T1 the piece stays and its copies make the next: one cube; ten copies of it hop into a stack that becomes a rod;
   ten copies of the rod hop into a row that closes up into the hundred - and the three stay side by side (1, 10, 100),
   still, once it is done (it plays once).
   They stand well onto the tabletop (not on its back edge), each on a soft contact shadow, landing with a small squash.
   The Play button keeps its place in front of them. ---- */
(function(){
  const hero=CARD.landing_hero,gate=$("startGate");
  if(!hero||hero.kind!=="hto_gift"||!gate)return;
  const card=gate.querySelector(".sg-card");if(!card)return;
  gate.classList.add("sg-tt","sg-story");
  const scene=document.createElement("div");scene.className="cb-scene";
  scene.setAttribute("role","img");scene.setAttribute("aria-label",CARD.title.hi);
  scene.innerHTML='<img class="cb-art" src="assets/cover25/room.webp" alt="">'+
    '<img class="cb-child cb-girl" src="assets/cover25/girl.webp" alt="">'+
    '<img class="cb-child cb-boy" src="assets/cover25/boy.webp" alt="">'+
    '<i class="cb-ring"></i>';
  card.insertBefore(scene,card.firstChild);
  /* scene px (1213x630): the tabletop runs from its back edge (y 449) to its front lip (~591); the Play button is a circle
     at (606,548) r70. B, the blocks' base line, is on the tabletop and the stations keep clear of the button. */
  const S=HTO.sizes(1.9),B=488,G=S.G,CH=S.cH,RW=S.rodW,RH=S.rodH,FW=S.flatW;
  /* (SME 2026-12-09, point 1: "swap the position of blocks (hundred, then tens, then ones), animation starting with ones") the three
     stand hundred | ten | one from the left - the old places mirrored about the card's middle - and the one cube still comes
     first, now out of the BOY's open hand (on the right, next to the one's place) */
  const X1=818,X10=728,X100=453,PALM={x:950,y:352};
  const step=PVK.CUBE.pitch*G,spreadW=FW+36,stepS=(spreadW-RW)/9,joinS=RW*HTO_JOIN;
  const sprite=(kind,cls,z)=>{const im=document.createElement("img");im.className="cb-block "+cls;im.src=HTO.SRC(kind);im.alt="";
    im.dataset.kind=kind;im.style.zIndex=String(z);scene.appendChild(im);return im;};
  const foot=()=>{const e=document.createElement("i");e.className="cb-foot";scene.appendChild(e);return e;};
  const feet={o:foot(),t:foot(),h:foot()};
  const one=sprite("o","cb-unit",20),ones=Array.from({length:10},(_,i)=>sprite("o","cb-unit cb-copy",21+i));
  const ten=sprite("t","cb-rod",32),tens=Array.from({length:10},(_,j)=>sprite("t","cb-rod cb-copy",40+j));
  const hundred=sprite("h","cb-flat",52),all=[one,...ones,ten,...tens,hundred];
  const girl=scene.querySelector(".cb-girl"),boy=scene.querySelector(".cb-boy"),ring=scene.querySelector(".cb-ring");
  const glints=Array.from({length:6},()=>{const e=document.createElement("i");e.className="cb-glint";scene.appendChild(e);return e;});
  /* plays ONCE (user 2026-12-08 «do not repeat the animation, once all blocks formation complete make it static as then play
     button appears»): it ends on 1, 10, 100 side by side and stays there */
  const built=()=>{if(!window.__sgCoverBuilt){window.__sgCoverBuilt=true;document.dispatchEvent(new Event("sg-cover-built"));}};   /* the Play button waits for this */
  const tl=gsap.timeline({paused:true,onComplete:built});scene._coverTimeline=tl;
  const at={o:[X1-G/2,B-CH],t:[X10-RW/2,B-RH]};
  tl.set(all,{opacity:0,scale:1,scaleX:1,scaleY:1,rotation:0},0)
    .set([girl,boy],{rotation:0,scale:1},0)
    .set([ring,...glints,feet.o,feet.t,feet.h],{opacity:0},0)
    .set([one,...ones],{width:G,height:CH,x:at.o[0],y:at.o[1]},0)
    .set([ten,...tens],{width:RW,height:RH,x:at.t[0],y:at.t[1]},0)
    .set(hundred,{width:FW,height:RH,x:X100-FW/2,y:B-RH},0)
    .set(one,{x:PALM.x-G/2,y:PALM.y-CH,scale:.4},0)
    .set(feet.h,{transformOrigin:"100% 50%"},0);   /* (the rods come in from the ten, on its right) */
  /* a hop in an arc: x eases across, y rises to the peak and falls; it lands with a small squash */
  const hop=(im,t,tx,ty,peak,d,land)=>{tl.to(im,{x:tx,duration:d,ease:"sine.inOut"},t)
    .to(im,{y:peak,duration:d*.45,ease:"power2.out"},t).to(im,{y:ty,duration:d*.55,ease:"power2.in"},t+d*.45)
    .fromTo(im,{scaleX:1+.12*land,scaleY:1-.16*land},{scaleX:1,scaleY:1,duration:.28,ease:"back.out(3)",immediateRender:false},t+d);};
  const fh=w=>Math.max(20,Math.min(32,w*.13));   /* a wider block, a deeper shadow: it shows in front of the hundred too */
  const shadow=(e,cx,w,t)=>tl.set(e,{x:cx-w/2+4,y:B+2-fh(w)/2,width:w,height:fh(w)},t)
    .fromTo(e,{opacity:0,scaleX:.4},{opacity:1,scaleX:1,duration:.3,ease:"power2.out",immediateRender:false},t);
  const beat=(im,t)=>tl.to(im,{y:"-=14",duration:.18,yoyo:true,repeat:1,ease:"power1.out"},t);
  function burst(cx,cy,t,k){
    tl.fromTo(ring,{x:cx-100,y:cy-70,scale:.3*k,opacity:.75},{scale:1.5*k,opacity:0,duration:.7,ease:"power2.out",immediateRender:false},t);
    glints.forEach((e,i)=>{const a=i*Math.PI/3;
      tl.fromTo(e,{x:cx,y:cy,scale:.2,opacity:0,rotation:45},{x:cx+Math.cos(a)*110*k,y:cy+Math.sin(a)*95*k,opacity:1,scale:1,duration:.3,immediateRender:false},t)
        .to(e,{opacity:0,scale:.2,duration:.35},t+.3);});
  }
  /* 1 - one cube comes out of the boy's open hand and lands on the table */
  tl.to(one,{opacity:1,scale:1,duration:.3,ease:"back.out(2)"},.2)
    .to(boy,{rotation:-2,duration:.5,ease:"sine.inOut",yoyo:true,repeat:1},.15);
  hop(one,.35,at.o[0],at.o[1],PALM.y-CH-70,.8,1);
  shadow(feet.o,X1,G*2.3,1.1);
  beat(one,1.6);
  /* 10 - ten copies of it hop one by one into a stack beside it; the stack becomes a rod */
  ones.forEach((c,i)=>{const t=2.1+i*.17,ty=B-CH-i*step;
    tl.to(c,{opacity:1,duration:.1},t);hop(c,t,X10-G/2,ty,Math.min(at.o[1],ty)-55,.46,.6);});
  shadow(feet.t,X10,RW*2.3,2.56);
  tl.to(ones,{opacity:0,duration:.15},4.3)
    .fromTo(ten,{opacity:0,scale:.85},{opacity:1,scale:1,duration:.45,ease:"back.out(2)",immediateRender:false},4.3)
    .to(girl,{rotation:2,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},4.4);
  burst(X10,B-RH/2,4.3,.8);
  /* 100 - ten copies of the rod hop into a row, close up side to side, and become the hundred */
  const x0=X100-spreadW/2;
  tens.forEach((r,j)=>{const t=5.3+j*.15;tl.to(r,{opacity:1,duration:.1},t);hop(r,t,x0+j*stepS,B-RH,B-RH-60,.5,.35);});
  tl.set(feet.h,{x:x0-spreadW*.08+4,y:B+2-fh(spreadW*1.16)/2,width:spreadW*1.16,height:fh(spreadW*1.16)},5.8)
    .fromTo(feet.h,{opacity:0,scaleX:.1},{opacity:1,scaleX:1,duration:1.35,ease:"none",immediateRender:false},5.8);
  tens.forEach((r,j)=>tl.to(r,{x:X100-FW/2+j*joinS,duration:.5,ease:"power2.inOut"},7.35));
  tl.to(feet.h,{x:X100-FW*.58+4,width:FW*1.16,duration:.5,ease:"power2.inOut"},7.35)
    .to(tens,{opacity:0,duration:.15},7.95)
    .fromTo(hundred,{opacity:0,scale:.85},{opacity:1,scale:1,duration:.5,ease:"back.out(1.7)",immediateRender:false},7.95)
    .to(girl,{rotation:2,scale:1.02,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},8.05)
    .to(boy,{rotation:-2,scale:1.02,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},8.15);
  burst(X100,B-RH/2,7.95,1.2);
  /* the three side by side: each hops in turn - one, ten, hundred - and then they stay (no fade, no loop) */
  beat(one,8.9);beat(ten,9.4);beat(hundred,9.9);
  let restart=true;
  document.addEventListener("sg-greeting-start",()=>{if(tl.progress()<1)restart=true;});   /* once built, it stays built */
  document.addEventListener("visibilitychange",()=>{if(document.hidden)tl.pause();});
  const tick=()=>{
    if(!scene.isConnected){tl.kill();return;}
    const active=document.body.classList.contains("is-start")&&!gate.classList.contains("hidden")&&!document.getElementById("bootLoader");
    if(scene._reviewHold||!active||document.hidden||(typeof GamePause!=="undefined"&&GamePause.paused))tl.pause();
    else if(matchMedia("(prefers-reduced-motion:reduce)").matches){tl.pause().seek(tl.duration());restart=false;built();}
    else {if(restart){tl.restart();restart=false;}else tl.play();}
    const t=tl.time();scene.dataset.phase=t<2.1?"seed":t<4.3?"units-stack":t<5.3?"ten":t<7.35?"tens-row":t<7.95?"join":t<8.9?"hundred":tl.progress()<1?"recap":"done";
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

/* [cover hto_sub] (MT03A01_L02_S07 round 2, point 1: "extract the same size of rectangular area from file1 and change the cover
   page, it's too basic") File1's cover card - its room, its two children, its size - telling THIS lesson: the blocks of 245
   drop onto the table; then 123 is taken away the way the lesson does it - the इकाई first, then the दहाई, then the सैकड़ा -
   and what is left beats once (122). Round 3, point 1: "remove numbers, keep only blocks" - no sum on the board. Plays once. */
(function(){
  const hero=CARD.landing_hero,gate=$("startGate");
  if(!hero||hero.kind!=="hto_sub"||!gate||typeof gsap==="undefined")return;
  const card=gate.querySelector(".sg-card");if(!card)return;
  gate.classList.add("sg-tt","sg-story");
  const A=hero.a||245,Bn=hero.b||123,D=HTO.split3(A),E=HTO.split3(Bn);
  const scene=document.createElement("div");scene.className="cb-scene";
  scene.setAttribute("role","img");scene.setAttribute("aria-label",CARD.title.hi);
  scene.innerHTML='<img class="cb-art" src="assets/cover25/room.webp" alt="">'+
    '<img class="cb-child cb-girl" src="assets/cover25/girl.webp" alt="">'+
    '<img class="cb-child cb-boy" src="assets/cover25/boy.webp" alt="">'+
    '<i class="cb-ring"></i>';
  card.insertBefore(scene,card.firstChild);
  /* scene px (1213x630): tabletop y 449-591, the Play button a circle at (606,548) r70 - the blocks stand on B, above it */
  const S=HTO.sizes(1.35),B=470,G=S.G,CH=S.cH,RW=S.rodW,RH=S.rodH,FW=S.flatW;
  const sprite=(kind,z)=>{const im=document.createElement("img");im.className="cb-block";im.src=HTO.SRC(kind);im.alt="";im.style.zIndex=String(z);scene.appendChild(im);return im;};
  const hx0=354,tx0=hx0+D.h*FW+(D.h-1)*10+22,ox0=tx0+D.t*RW+(D.t-1)*9+22;
  const flats=Array.from({length:D.h},(_,i)=>({im:sprite("h",20+i),x:hx0+i*(FW+10),y:B-RH,w:FW,h:RH}));
  const rods=Array.from({length:D.t},(_,j)=>({im:sprite("t",30+j),x:tx0+j*(RW+9),y:B-RH,w:RW,h:RH}));
  const cubes=Array.from({length:D.o},(_,i)=>{const r=Math.floor(i/3),c=i%3;return {im:sprite("o",40+i),x:ox0+c*(G+6),y:B-CH-r*(CH+6),w:G,h:CH};});
  const all=[...flats,...rods,...cubes];
  const girl=scene.querySelector(".cb-girl"),boy=scene.querySelector(".cb-boy"),ring=scene.querySelector(".cb-ring");
  const glints=Array.from({length:6},()=>{const e=document.createElement("i");e.className="cb-glint";scene.appendChild(e);return e;});
  const built=()=>{if(!window.__sgCoverBuilt){window.__sgCoverBuilt=true;document.dispatchEvent(new Event("sg-cover-built"));}};
  const tl=gsap.timeline({paused:true,onComplete:built});scene._coverTimeline=tl;
  tl.set(all.map(b=>b.im),{opacity:0,scale:1,rotation:0},0);
  all.forEach(b=>tl.set(b.im,{x:b.x,y:b.y,width:b.w,height:b.h},0));
  tl.set([ring,...glints],{opacity:0},0).set([girl,boy],{rotation:0,scale:1},0);
  const drop=(b,t)=>tl.fromTo(b.im,{y:b.y-240,opacity:0},{y:b.y,opacity:1,duration:.55,ease:"bounce.out",immediateRender:false},t);
  const beat=(ims,t)=>tl.to(ims,{y:"-=12",duration:.16,yoyo:true,repeat:1,ease:"power1.out",stagger:.06},t);
  function burst(cx,cy,t,k){
    tl.fromTo(ring,{x:cx-100,y:cy-70,scale:.3*k,opacity:.8},{scale:1.3*k,opacity:0,duration:.6,ease:"power2.out",immediateRender:false},t);
    glints.forEach((e,i)=>{const a=i*Math.PI/3;
      tl.fromTo(e,{x:cx,y:cy,scale:.2,opacity:0,rotation:45},{x:cx+Math.cos(a)*80*k,y:cy+Math.sin(a)*70*k,opacity:1,scale:1,duration:.28,immediateRender:false},t)
        .to(e,{opacity:0,scale:.2,duration:.3},t+.28);});
  }
  /* the blocks of A drop in, column by column */
  flats.forEach((b,i)=>drop(b,.3+i*.2));
  rods.forEach((b,j)=>drop(b,1.0+j*.13));
  cubes.forEach((b,i)=>drop(b,1.7+i*.09));
  tl.to(girl,{rotation:2,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},2.2);
  /* take away: इकाई, दहाई, सैकड़ा - each block taken hops up and goes in a poof; what is left of the column beats once */
  let t=3.0;
  [["o",cubes],["t",rods],["h",flats]].forEach(([k,L])=>{
    beat(L.map(b=>b.im),t-.45);
    for(let n=0;n<E[k];n++){const b=L[L.length-1-n];
      tl.to(b.im,{y:b.y-46,scale:1.15,opacity:0,duration:.42,ease:"power2.out"},t);burst(b.x+b.w/2,b.y+b.h/2,t+.05,k==="o"?.45:.75);t+=.32;}
    const left=L.slice(0,L.length-E[k]).map(b=>b.im);if(left.length)beat(left,t+.1);
    t+=.95;});
  tl.to(boy,{rotation:-2,scale:1.03,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},t).to(girl,{rotation:2,scale:1.03,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},t+.1);
  const kept=[...flats.slice(0,D.h-E.h),...rods.slice(0,D.t-E.t),...cubes.slice(0,D.o-E.o)].map(b=>b.im);
  tl.to(kept,{y:"-=10",duration:.2,yoyo:true,repeat:1,ease:"power1.out",stagger:.03},t+.25);
  let restart=true;
  document.addEventListener("sg-greeting-start",()=>{if(tl.progress()<1)restart=true;});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)tl.pause();});
  const tick=()=>{
    if(!scene.isConnected){tl.kill();return;}
    const active=document.body.classList.contains("is-start")&&!gate.classList.contains("hidden")&&!document.getElementById("bootLoader");
    if(scene._reviewHold||!active||document.hidden||(typeof GamePause!=="undefined"&&GamePause.paused))tl.pause();
    else if(matchMedia("(prefers-reduced-motion:reduce)").matches){tl.pause().seek(tl.duration());restart=false;built();}
    else {if(restart){tl.restart();restart=false;}else tl.play();}
    const tt=tl.time();scene.dataset.phase=tt<2.6?"build":tl.progress()<1?"take":"done";
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

/* ============================================================================================
   [pv hto vsub v4] SUBTRACT 3-DIGIT NUMBERS VERTICALLY - MT03A01_L02_S07 (File2), round 2 (user 2026-12-11, 13 points).
   v3 (the SME deck's build) rebuilt for a Grade-3 child on a tablet:
   - ONE world layer per page (Wd, in stage px). In it the table (TG, its own layer: File1's HTO.mat) and the written sum.
     The table gets the whole width; the written sum stands UNDER it (point 6): before the 2nd number the first number
     stands ABOVE the table and glides below it when the 2nd number comes. The + box shows only while the blocks are being
     built (point 4) - the table moves up to make room for it and back after. Answer cards / the keypad stand to the RIGHT
     of the sum (point 9). Phases: A0 [number, table] · A [number, table, + box] · B [table, sum | cards / keypad]
   - guided / practice pages: after the first line the instruction band closes into Swiftie's circle (point 8); the content
     is laid out for the closed band and shown smaller under the open one, then grows into place.
   - a tap on a block takes THAT block, one per tap (point 12); each block has a tap area bigger than itself.
   - numbers light as File6 (the whole box yellow) as a line says them («X में से Y …», points 5 / 6); blocks + heads as File1.
   - a regroup: the next column's blocks move aside first, the ten lands in the room made and breaks there; its ring keeps
     clear of the other blocks (point 6). A struck digit: a diagonal navy line, not red.
   - the speaker: the latest line WITH its animation (File1's HTO.fx, point 7); the idle reminders the same.
   - cards: a wrong card wiggles with the wrong sound (no amber); the 3rd wrong turns the right card green and WAITS for the
     child's tap (point 8). Keypad: File1's 3 x 4 pad; the 3rd wrong leaves only the right key, the child taps it (point 11).
     HTO_VSUB    data { a, b, mode tut|guided|practice, build hand|child|false, hand [tutorial columns the hand takes],
                 count, answer mcq|type, options, cues }
     HTO_VFIX    the finished blocks over a wrong written answer: tap the digit that does not match, type it right
     HTO_ROCKET  P4-P6: «स्विफ्टी का रॉकेट» - the written sum on the rocket's control panel, three fuel cans (point 13)
   No score, no timer; «शाबाश» only on a first-try answer (C.late / correct_late).
   ============================================================================================ */
const HTOS = (function(){
  const K = PVK, { px, add, setXY, glide, pop } = K, KINDS = HTO.KINDS, WORD = HTO.WORD;
  const LEFT = { o: "t", t: "h" }, RIGHT = { t: "o", h: "t" }, split = HTO.split3;
  const area = (x0, x1, y0, y1, o)=> Object.assign({ x0, x1, y0, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }, o || {});
  /* tut: File1's tutorial card with no heading (point 3); sw: Swiftie's corner. main: the whole stage below the closed band -
     ex: Swiftie's circle (and its speaker) at the top left; band: the open band's bottom */
  /* (round 3, point 2: "nothing should touch/overlap next button") the tutorial room ends 26 px above the → button (top 610) */
  /* (round 4, point 2: "the next button appear at last when VO ends so before that we can use that space there increase the
     size of table and when next button appear the table get smaller") tutFull: the room down to the card's bottom while the
     page plays; tut: above the → button, where everything shrinks to as the button comes */
  const AREA = { tut: area(76, 1257, 70, 584, { sw: { x: 222, y: 505 } }), tutFull: area(76, 1257, 70, 676, { sw: { x: 222, y: 505 } }),
                 main: area(34, 1299, 30, 716, { ex: { x: 172, y: 166 }, band: 146 }) };
  /* (round 5, point 2: "when dragged blocks broken down, there is more space between new blocks and older blocks reduce space
     there") the broken ten's ring margin 8 → 6 and the gap that keeps it clear 28 → 12 */
  const BAR_H = 76, PLUS_W = 600, RING_M = 6, RG = RING_M + 6, CG_K = .5;   // (round 25) BAR_H 76: the per-column boxes, 56 px buttons (were one bar 104 tall)
  const MCQ = { w: 200, h: 96, gap: 22 }, PAD = { w: 508, h: 192 };   // (round 32, point 3) PAD: the two-row keypad (PADS)

  /* the plan of a subtraction: column by column (इकाई first) the top digit once any exchange is made, the bottom digit,
     what is left, and whether the column borrows (and the lender's digit after it) */
  function plan(a, b){
    const A = split(a), B = split(b), top = Object.assign({}, A), steps = [];
    for(const k of ["o", "t", "h"]){
      const lend = top[k] < B[k], st = { k, lend, from: LEFT[k] || null };
      if(lend){ top[LEFT[k]] -= 1; top[k] += 10; st.fromTop = top[LEFT[k]]; }
      st.top = top[k]; st.bot = B[k]; st.ans = top[k] - B[k];
      steps.push(st);
    }
    return { a, b, A, B, R: split(a - b), steps, step: k => steps.find(s => s.k === k) };
  }
  const caps = P =>({ h: Math.max(1, P.A.h), t: Math.max(1, P.A.t, P.step("t").top), o: Math.max(1, P.A.o, P.step("o").top) });
  /* the written sum at digit size F: a digit box bw x bh, the row pitch, the minus' lead, the room over the first number
     (an exchange's marks), its whole height H */
  /* (round 3, point 2: "add some space below both the number and that blue line, currently its touching it") p1: first ->
     second number; p2: second number -> answer, the line in the middle of a gap of .62 F (was .26 F) */
  const sumOf = (F, ex)=>{ const bw = 1.08 * F, gap = .14 * F, bh = 1.4 * F, p1 = bh + Math.max(12, .24 * F), p2 = bh + Math.max(30, .62 * F), lead = 1.22 * F, dw = 3 * bw + 2 * gap, up = bh / 2 + (ex === false ? 10 : 1.0 * F);
    return { F, bw, gap, bh, pitch: p1, p1, p2, lead, dw, W: lead + dw + 6, up, H: up + p1 + p2 + bh / 2, ys: y => [y, y + p1, y + p1 + p2] }; };
  /* a column of items centred on the area's middle: the top that keeps every item clear of Swiftie's circle (ex) and his
     corner (sw), centred when it can be */
  function stack(A, items, gap){
    let H = 0; const off = items.map((it, i)=>{ const y = H; H += it.h + (i < items.length - 1 ? gap[i] : 0); return y; });
    let lo = A.y0, hi = A.y1 - H;
    items.forEach((it, i)=>{ const left = A.cx - it.w / 2;
      if(A.ex && left < A.ex.x) lo = Math.max(lo, A.ex.y - off[i]);
      if(A.sw && left < A.sw.x) hi = Math.min(hi, A.sw.y - off[i] - it.h); });
    const top = Math.max(lo, Math.min(hi, A.y0 + (A.h - H) / 2));
    return { ok: items.every(it => it.w <= A.w) && lo <= hi + .5, top, ys: off.map(y => top + y), H };
  }
  /* the page's layout: the biggest table scale for which every phase it goes through fits (o.phases), and each phase's places.
     o.right: "mcq" | "pad" | null - beside the sum in phase B */
  function layout(P, A, o){
    const cap = caps(P), hc = cap.h, rows = [...new Set([hc, Math.ceil(hc / 2), Math.min(3, hc)])].filter(r => r >= 1);
    const tExtra = cap.t > 10 ? RG : 0, phases = o.phases || ["B"];
    const right = o.right === "mcq" ? { w: 3 * MCQ.w + 2 * MCQ.gap, h: MCQ.h } : o.right === "pad" ? { w: PAD.w, h: PAD.h } : null;
    /* the written sum's digit size follows the blocks' (a third of a rod) - the table gets the height it needs (point 4) */
    const Fof = g => Math.max(o.Fmin || 40, Math.min(o.Fmax || 58, Math.round(g.S.rodH * .32))), EX = P.steps.some(s => s.lend);
    const GN = 30, GT = 22, GR = right ? 60 : 0;
    const try1 = (r, s)=>{
      const g = HTO.geom({ cap, hRow: r, cgK: CG_K, tExtra }, s), S = sumOf(Fof(g), EX), tb = { w: g.W, h: g.H }, num = { w: S.dw + 20, h: S.bh };
      const row = { w: S.W + GR + (right ? right.w : 0), h: Math.max(S.H, right ? right.h : 0) };
      const st = { A0: stack(A, [num, tb], [GN]), A: stack(A, [num, tb, { w: PLUS_W, h: BAR_H }], [GN, GT]), B: stack(A, [tb, row], [GT]) };
      return { ok: phases.every(p => st[p].ok), g, S, st, row };
    };
    let best = null;
    rows.forEach(r =>{ let lo = .3, hi = o.sMax || 2.4;
      if(!try1(r, lo).ok) return;
      for(let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if(try1(r, m).ok) lo = m; else hi = m; }
      if(!best || lo > best.s + 1e-6) best = { s: lo, r }; });
    if(!best) best = { s: .3, r: rows[rows.length - 1] };
    const R = try1(best.r, best.s), g = R.g, S = R.S, st = R.st, tx = A.cx - g.W / 2, ph = {};
    const numAt = y =>({ x: A.cx - S.dw / 2, y: y + S.bh / 2 });
    ph.A0 = { top: st.A0.top, table: { x: tx, y: st.A0.ys[1] }, num: numAt(st.A0.ys[0]) };
    ph.A = { top: st.A.top, table: { x: tx, y: st.A.ys[1] }, num: numAt(st.A.ys[0]), plus: { cx: A.cx, y: st.A.ys[2] } };
    { const y = st.B.ys[1], left = A.cx - R.row.w / 2, sy = y + (R.row.h - S.H) / 2 + S.up;
      ph.B = { top: st.B.top, table: { x: tx, y: st.B.ys[0] }, sum: { x: left + S.lead, ys: S.ys(sy) } };
      if(right) ph.B.right = { x: left + S.W + GR, y: y + (R.row.h - right.h) / 2, w: right.w, h: right.h }; }
    return { cap, s: best.s, hRow: best.r, g, F: S.F, sum: S, tExtra, ph, A };
  }

  /* (round 32, point 2: "in t1, t2, t3 we'll need to show the number in the left of the table, maintaining consistency as later
     pages we have numbers on the left, currently we show it on the top and then bottom") the tutorials laid out as G1-P3: the
     written sum on the LEFT (where the bot stands there), the table in the room right of it. The first number stands at its place
     in the sum from the start and the second is written under it - nothing goes round the table any more. The sum level with the
     table's middle, clear of Swiftie's corner (sw). Phases: A0 [table] · A [table, + boxes under it - the table smaller (k) to
     make room] · B [table] · E [the → comes: the table fits above it (o.endY)]. Hundreds in one row, or two (the tens fold into
     two rows with them, as on the bot pages) - whichever makes the blocks bigger */
  function layoutSide(P, A, o){
    const cap = caps(P), hc = cap.h, tExtra = cap.t > 10 ? RG : 0, EX = P.steps.some(s => s.lend);
    const S = sumOf(o.F || 58, EX), GS = 48, GT = 22, sx0 = A.x0 + 8, x0 = sx0 + S.W + GS, w = A.x1 - x0;
    /* a plan's table: its hundreds per row r (the tens fold into two rows with them) at block size s - the biggest that fits W x H */
    const geoC = (c, r, s, fr)=> HTO.geom({ cap: c, hRow: r, tRows: r < c.h ? 2 : 1, cgK: CG_K, tExtra: c.t > 10 ? RG : 0, frame: fr }, s);
    const bestOf = (c, W, H)=>{ let b = null;
      [...new Set([c.h, Math.ceil(c.h / 2)])].filter(r => r >= 1).forEach(r =>{ let lo = .3, hi = o.sMax || 2.4; const ok = s =>{ const g = geoC(c, r, s); return g.W <= W && g.H <= H; };
        if(!ok(lo)) return; for(let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if(ok(m)) lo = m; else hi = m; }
        if(!b || lo > b.s + 1e-6) b = { s: lo, r }; });
      return b || { s: .3, r: c.h }; };
    const yE = o.endY || A.y1;
    /* (round 37, point 4: "the table size of t1, t3 should be exactly same as t1, no need to move or resize the table in t1 and t2, and
       t3") o.ref: T1's plan. ONE frame for T1-T3, through every phase: T1's table as it stood with the + boxes under it (its phase A,
       clear of the → too) - same size, same place; T2 / T3 draw their blocks as big as fits inside it and their columns fill it */
    if(o.ref){
      const cR = caps(o.ref), bR = bestOf(cR, w, A.h), gR = geoC(cR, bR.r, bR.s), kR = Math.min(1, (A.h - GT - BAR_H) / gR.H, (yE - A.y0) / gR.H);
      const fr = { W: gR.W * kR, H: gR.H * kR }, b = bestOf(cap, fr.W, fr.H), g = geoC(cap, b.r, b.s, fr), ph = {};
      const tB = { x: x0 + (w - g.W) / 2, y: A.y0, k: 1 }, swY = A.sw ? A.sw.y - 8 : A.y1;
      const c0 = Math.max(A.y0 + S.up, Math.min(swY - S.p1 - S.p2 - S.bh / 2, tB.y + g.H / 2 - S.H / 2 + S.up));
      const sum = { x: sx0 + S.lead, ys: S.ys(c0) }, num = { x: sum.x, y: c0 }, top = Math.min(tB.y, c0 - S.up);
      ph.B = { top, table: tB, num, sum }; ph.A0 = { top, table: tB, num }; ph.E = ph.B;
      ph.A = { top, table: tB, num, plus: { cx: tB.x + g.W / 2, y: tB.y + g.H + GT } };
      return { cap, s: b.s, hRow: b.r, tRows: b.r < cap.h ? 2 : 1, g, F: S.F, sum: S, tExtra, frame: fr, ph, A, side: true };
    }
    const rows = [...new Set([hc, Math.ceil(hc / 2)])].filter(r => r >= 1), tRowsOf = r => r < hc ? 2 : 1;
    const geo = (r, s)=> geoC(cap, r, s);
    const best = bestOf(cap, w, A.h);
    const g = geo(best.r, best.s), ph = {};
    const at = (k, y0, h)=>({ x: x0 + (w - g.W * k) / 2, y: y0 + Math.max(0, (h - g.H * k) / 2), k });
    const tB = at(1, A.y0, A.h), swY = A.sw ? A.sw.y - 8 : A.y1;
    const c0 = Math.max(A.y0 + S.up, Math.min(swY - S.p1 - S.p2 - S.bh / 2, tB.y + g.H / 2 - S.H / 2 + S.up));
    const sum = { x: sx0 + S.lead, ys: S.ys(c0) }, num = { x: sum.x, y: c0 }, top = c0 - S.up;
    ph.B = { top: Math.min(tB.y, top), table: tB, num, sum };
    ph.A0 = { top: ph.B.top, table: tB, num };
    const kA = Math.min(1, (A.h - GT - BAR_H) / g.H), tA = at(kA, A.y0, A.h - GT - BAR_H);
    ph.A = { top: Math.min(tA.y, top), table: tA, num, plus: { cx: x0 + w / 2, y: tA.y + g.H * kA + GT } };
    const kE = Math.min(1, (yE - A.y0) / g.H);
    ph.E = tB.y + g.H <= yE ? ph.B : { top: ph.B.top, table: at(kE, A.y0, yE - A.y0), num, sum };
    return { cap, s: best.s, hRow: best.r, tRows: tRowsOf(best.r), g, F: S.F, sum: S, tExtra, ph, A, side: true };
  }

  /* ---- the table: HTO.mat in its layer TG, ONE row of blocks; the take-away, the regroup and the taps on it ---- */
  function table(TG, P, L, sc){
    const M = HTO.mat(TG, { cx: L.g.W / 2, y: 0, s: L.s, hRow: L.hRow, tRows: L.tRows, cap: L.cap, cgK: CG_K, tExtra: L.tExtra, frame: L.frame }), S = M.S, g = M.g;
    const T = { M, TG, el: M.el, S, ringOn: {}, active: null };
    const size = k => k === "h" ? { w: S.flatW, h: S.rodH } : k === "t" ? { w: S.rodW, h: S.rodH } : { w: S.G, h: S.cH };
    const inStep = b => b.style.setProperty("--ph", -(performance.now() % 1200) + "ms");   // (File1: every lit block on one beat)
    const sparkle = (b, n)=>{ try{ const c = K.centre(b, sc); K.sparkles({ sc }, c.x, c.y, n); }catch(e){} };
    T.size = size;
    T.live = k => M.list[k].filter(b => !b._gone);
    T.all = ()=> KINDS.flatMap(k => M.list[k]);
    T.taken = ()=> T.all().filter(b => b._gone);
    /* a block's place: File1's slot, but with a broken ten in the column (point 6) the ten stands first and a gap of RG keeps
       its ring clear of the others - the ones' two rows above the rest, the tens' ten rods to the left of the rest */
    T.slot = (k, i, n)=>{
      if(!T.ringOn[k] || n <= 10 || k === "h" || (k === "t" && g.tRows > 1)) return M.slot(k, i, n);   // (round 6: two tens rows - the gap is between them)
      /* (round 33: "the ones blocks is overlapping the dotted lines") the broken ten's ten ones fill their own rows and the others
         start on the next row - with four to a row the ten took rows of 4, 4, 2 and the next two shared that last row, on the ring */
      if(k === "o"){ const per = M.oPer || 5, rr = Math.ceil(10 / per), nv = rr * per + (n - 10), p = M.slot(k, i < 10 ? i : rr * per + (i - 10), nv);
        return { x: p.x, y: p.y + (i < 10 ? -RG / 2 : RG / 2) }; }
      const w = M.colW.t - 2 * g.pad - RG, step = Math.min(S.rodW + S.rg, (w - S.rodW) / (n - 1)), gw = (n - 1) * step + S.rodW + RG;
      return { x: M.colX.t + (M.colW.t - gw) / 2 + i * step + (i >= 10 ? RG : 0), y: M.y + M.head + g.pad + (g.inH - S.rodH) / 2 };
    };
    T.relayout = (k, ms)=>{ const L = M.list[k]; L.forEach((b, i)=>{ const p = T.slot(k, i, L.length); ms ? glide(b, p, ms, false) : setXY(b, p.x, p.y); }); };
    T.put = n =>{ M.put(n); T.all().forEach(b => pop(b)); };
    /* BUILD: (round 37, point 2: "block appearance should be same as file1 (file8)"; the user: "when we add the block, its goes from the
       the plus button instead it should just appear on the table, just like my file1") as File1's T.addBlock: the new block pops in AT
       its place at the column's end (no flight from the + button); the others close up around it */
    T.addHere = k =>{ const L = M.list[k], p = T.slot(k, L.length, L.length + 1), b = HTO.blk(TG, k, p.x, p.y, S);
      L.push(b); L.forEach((x, j)=>{ if(x !== b) glide(x, T.slot(k, j, L.length), 260, false); });
      pop(b); if(M._lit[k]){ inStep(b); b.classList.add("pvh-lc"); }
      return b; };
    /* a column lit: its head's word glows, its coloured blocks pulse (File1's lightCol - the grey ones stay still) */
    T.light = (k, on)=>{ on = on !== false; M._lit[k] = on; const h = M.th(k); if(h) h.classList.toggle("hl", on);
      /* (round 20, point 6) T.only { k, list }: in that column just the blocks to take away pulse */
      M.list[k].forEach(b =>{ const want = on && !b._gone && (!T.only || T.only.k !== k || T.only.list.includes(b)); if(want && !b.classList.contains("pvh-lc")) inStep(b); b.classList.toggle("pvh-lc", want); }); };
    T.unlit = ()=> KINDS.forEach(k => T.light(k, false));
    /* (round 3, point 3: "when it says «X इकाई/दहाई/सैकड़ा में से …» highlight/pulse the X blocks") ALL the column's blocks -
       the ones already taken (grey) too, when the line counts them */
    T.lx = (k, on)=>{ const t = -(performance.now() % 1200) + "ms";
      M.list[k].forEach(b =>{ if(on !== false){ b.style.setProperty("--ph", t); b.classList.add("pvs-lx"); } else b.classList.remove("pvs-lx"); }); };
    /* (point 6: "after removing the blocks the rest still pulse") the column at rest: no glow, no pulse, nothing left running */
    T.calm = k =>{ T.light(k, false); T.lx(k, false); M.list[k].forEach(b =>{ b.classList.remove("pulse", "hl");
      b.getAnimations().forEach(a =>{ if(a !== b._gl && !(a instanceof CSSAnimation)) try{ a.finish(); }catch(e){} }); }); };
    T.beat = (k, step)=>{ M.beatHead(k); K.beat(T.live(k).filter(b => !b.classList.contains("pvh-lc")), step == null ? 90 : step); };
    /* too few to take from: the column flashes amber and its blocks wiggle */
    T.amber = k =>{ const c = M.col(k); if(c){ c.classList.remove("pvs-amber"); void c.offsetWidth; c.classList.add("pvs-amber"); setTimeout(()=> c.classList.remove("pvs-amber"), 950); }
      T.live(k).forEach(b => K.shake(b, 7)); };
    /* the dashed ring round the ten an opened block became - clear of every other block (the RG gap) */
    T._ring = {};
    T.ring = (k, on)=>{ if(T._ring[k]){ T._ring[k].remove(); delete T._ring[k]; } if(on === false) return;
      const L = M.list[k], n = L.length; if(n < 10) return;
      const s = size(k), ps = L.slice(0, 10).map((b, j)=> T.slot(k, j, n)), m = RING_M;
      const x0 = Math.min(...ps.map(p => p.x)) - m, y0 = Math.min(...ps.map(p => p.y)) - m;
      const x1 = Math.max(...ps.map(p => p.x)) + s.w + m, y1 = Math.max(...ps.map(p => p.y)) + s.h + m;
      const e = add(TG, "i", "pvs-ring", "width:" + px(x1 - x0) + ";height:" + px(y1 - y0)); setXY(e, x0, y0); pop(e); T._ring[k] = e; };
    /* REGROUP in two beats (File7: «तो हम एक दहाई को यहाँ लाएँगे | और इसको तोड़ेंगे»). bring: the blocks already in the next
       column move to where they will stand behind the ten (point 6: never hidden), then the lender (the block tapped, or the
       last) flies into the room made - a rod turns flat and fits the ones' two rows; split: it breaks there into ten */
    const roomOf = to =>{ const n = M.list[to].length + 10, s = size(to), ps = [...Array(10)].map((_, j)=> T.slot(to, j, n));
      const x0 = Math.min(...ps.map(p => p.x)), y0 = Math.min(...ps.map(p => p.y)), x1 = Math.max(...ps.map(p => p.x)) + s.w, y1 = Math.max(...ps.map(p => p.y)) + s.h;
      return { n, ps, x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; };
    T.bring = async (from, pick)=>{
      const to = RIGHT[from], L = M.list[from], lv = T.live(from), b = pick && lv.includes(pick) ? pick : lv[lv.length - 1]; if(!b) return null;
      L.splice(L.indexOf(b), 1);
      T.ringOn[to] = true; const R = roomOf(to);
      M.list[to].forEach((x, i)=> glide(x, T.slot(to, i + 10, R.n), 420, false));
      T.relayout(from, 320);
      b.classList.remove("pvh-lc"); b.style.zIndex = 30; try{ PVSFX.move(); }catch(e){}
      await K.wait(260);
      const flat = to === "o", k = flat ? Math.min(1, R.w / b._h) : Math.min(1, R.w / b._w, R.h / b._h);
      /* (round 5, point 2: "When we move blocks from one column to another, it should be visible its moving from one column to
         another") it is lifted (bigger, glowing), carried in an arc high over the line between the columns, and set down in the
         room made - turning flat / shrinking only as it lands */
      const end = { x: R.cx - b._w / 2, y: R.cy - b._h / 2 };
      if(!K.reduce() && typeof gsap !== "undefined"){
        const x0 = b._x, y0 = b._y, top = Math.min(y0, end.y) - Math.max(70, b._h * .35), mid = { x: (x0 + end.x) / 2, y: top };
        b.classList.add("pvs-carry");
        await new Promise(r => gsap.to(b, { scale: 1.14, top: y0 - 18, duration: .26, ease: "power2.out", onComplete: r }));
        try{ playSfxFile("tt_tray_fly", .45); }catch(e){}
        await new Promise(r => gsap.to(b, { keyframes: [{ left: mid.x, top: mid.y, duration: .55, ease: "sine.out" }, { left: end.x, top: end.y, duration: .55, ease: "sine.in" }], onComplete: r }));
        b.animate([{ rotate: "0deg", scale: "1.14" }, { rotate: flat ? "90deg" : "0deg", scale: String(k) }], { duration: 420, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
        gsap.set(b, { scale: 1, clearProps: "transform" }); setXY(b, end.x, end.y);
        await K.wait(430); b.classList.remove("pvs-carry");
      } else {
        if(!K.reduce()) b.animate([{ rotate: "0deg", scale: "1" }, { rotate: flat ? "90deg" : "0deg", scale: String(k) }], { duration: 640, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
        await glide(b, end, 640, true); }
      K.knock(); T.lane = { b, R, flat, k }; return b; };
    T.split = async from =>{
      const to = RIGHT[from], ln = T.lane; if(!ln) return; T.lane = null;
      const { b, R, flat } = ln, s = size(to), ten = [];
      for(let j = 0; j < 10; j++){
        /* each piece starts where it is in the block (along the flat rod / across the hundred), then takes its place */
        const p = flat ? { x: R.cx - R.w / 2 + j * (R.w - s.w) / 9, y: R.cy - s.h / 2 } : { x: R.cx - R.w / 2 + j * (R.w - s.w) / 9, y: R.cy - s.h / 2 };
        const e = HTO.blk(TG, to, p.x, p.y, S); e.style.zIndex = 31; ten.push(e); }
      sparkle(b, 10); b.remove(); ten.forEach(e => pop(e)); try{ PVSFX.magic(); }catch(e){}
      await K.wait(380);
      M.list[to] = ten.concat(M.list[to]);
      ten.forEach((e, j)=> glide(e, R.ps[j], 520, false));
      await K.wait(560); ten.forEach(e => e.style.zIndex = "");
      T.ring(to, true); };
    T.open = async (from, pick)=>{ if(await T.bring(from, pick)){ await K.wait(200); await T.split(from); } };
    /* TAKE AWAY one block: a soft bright copy swells a little and fades (it never covers its neighbours), the block stays grey */
    T.take = b =>{ b._gone = true; b.classList.remove("pvh-lc", "pulse"); try{ PVSFX.magic(); }catch(e){}
      if(!K.reduce()){ const f = add(TG, "img", "pv-blk pvs-fly"); f.src = b.src; f.alt = ""; f.style.width = px(b._w); f.style.height = px(b._h); setXY(f, b._x, b._y);
        f.animate([{ scale: "1", opacity: 1, filter: "brightness(1)" }, { scale: "1.12", opacity: .9, filter: "brightness(1.5)", offset: .4 },
                   { scale: "1.2", opacity: 0, filter: "brightness(1.8)" }], { duration: 420, easing: "ease-out" }).onfinish = ()=> f.remove();
        sparkle(b, b._kind === "o" ? 4 : 7); }
      b.classList.add("pv-taken"); };
    /* (round 52, the Lead, G1: "Incorrect removal: Restore all blocks to their original positions") a block taken (grey) back in
       colour, where it stands - a small pop */
    T.untake = b =>{ if(!b._gone) return; b._gone = false; b.classList.remove("pv-taken");
      if(!K.reduce()) b.animate([{ scale: ".82", filter: "brightness(1.45)" }, { scale: "1", filter: "brightness(1)" }], { duration: 340, easing: "cubic-bezier(.3,1.5,.5,1)" }); };
    /* (round 2, point 12 / round 3, point 7: "sometime even I tap on one blocks it automatically break more than 1 blocks")
       ONE tap layer over the column. A tap goes to the block nearest the finger - the one under it, or the nearest within a
       small reach (half the gap + up to a 44 px target). When that nearest block is one already taken (grey), the tap does
       NOTHING: the overlapping per-block areas of round 2 let a tap on a grey block (or a second tap on the same spot) take
       its neighbour. fn(block) */
    T.zones = (k, fn)=>{
      const x0 = M.colX[k], y0 = M.y + M.head, w = M.colW[k], h = M.H - M.head;
      const z = add(TG, "div", "pvs-bz pvs-bz-" + k, "width:" + px(w) + ";height:" + px(h)); setXY(z, x0, y0);
      const reach = b => Math.max((k === "o" ? S.cg : k === "t" ? S.rg : S.gap) / 2, (44 - Math.min(b._w, b._h)) / 2, 6);
      const dist = (b, x, y)=> Math.hypot(Math.max(b._x - x, 0, x - b._x - b._w), Math.max(b._y - y, 0, y - b._y - b._h));
      z.addEventListener("click", ev =>{ ev.stopPropagation();
        const r = z.getBoundingClientRect(), x = x0 + (ev.clientX - r.left) * w / r.width, y = y0 + (ev.clientY - r.top) * h / r.height;
        let best = null, bd = 1e9; M.list[k].forEach(b =>{ const d = dist(b, x, y); if(d < bd - .01 || (d < .01 && bd < .01)){ bd = d; best = b; } });
        if(!best || best._gone || bd > reach(best)) return;
        fn(best, ev); });
      return { drop(){}, off(){ z.remove(); } }; };
    /* (round 47, point 2: "When we move a block from one column to another it broken down and a dotted border is made, and when VO says
       «ab yaha X ikai/dahai ho gyi...» then remove that dotted line so that it feels all blocks are all together and user can tap any of
       it") the ring goes and its gap closes: the ten that came over and the blocks already there stand as one group */
    T.unring = (k, ms)=>{ if(!T.ringOn[k] && !T._ring[k]) return false; T.ring(k, false); T.ringOn[k] = false; T.relayout(k, ms == null ? 420 : ms); return true; };
    /* (round 47, point 3: "after removing the blocks from all the column, when says «X me se Y ghatane par, ab bachi …» then there we
       don't need that removed blocks (grayed) so when this vo starts remove it so that all blocks looks clean without some random
       removal") the grey blocks fade away and each column closes up into its neat rows - only the blocks left stay */
    /* (round 52, the Lead, Global 2: "Once the removal process is complete, the greyed-out blocks should disappear, and the remaining
       blocks should be center-aligned") only: one column, as soon as its take-away is done (the slots centre what is left) */
    T.clean = (ms, only) =>{ ms = ms == null ? 480 : ms; let any = false;
      KINDS.filter(k => !only || k === only).forEach(k =>{ const L = M.list[k], gone = L.filter(b => b._gone); if(!gone.length && !T.ringOn[k] && !T._ring[k]) return; any = true;
        gone.forEach(b =>{ if(K.reduce()){ b.remove(); return; }
          b.animate([{ opacity: 1, scale: "1" }, { opacity: 0, scale: ".7" }], { duration: 300, easing: "ease-in", fill: "forwards" }).onfinish = ()=> b.remove(); });
        for(let i = L.length - 1; i >= 0; i--) if(L[i]._gone) L.splice(i, 1);
        T.ring(k, false); T.ringOn[k] = false;
        if(K.reduce()) T.relayout(k); else setTimeout(()=> T.relayout(k, ms), 220); });
      return any; };
    /* what is left of column k: the gap round the ten closes, its coloured blocks beat ONCE one after another */
    T.left = async k =>{ T.calm(k); if(T.unring(k, 320)) await K.wait(340);
      const Lv = T.live(k); M.beatHead(k); if(!Lv.length){ await K.wait(300); return; }
      K.beat(Lv, k === "o" ? 70 : 110); try{ PVSFX.appear(); }catch(e){}
      await K.wait(Math.min(1000, 300 + Lv.length * (k === "o" ? 70 : 110))); };
    /* the blocks after the exchanges and the take-away, at once (HTO_VFIX shows the finished model) */
    T.finished = ()=>{
      P.steps.forEach(st =>{ if(!st.lend) return; const L = M.list[st.from], b = L.pop(); if(b) b.remove();
        const ten = []; for(let j = 0; j < 10; j++) ten.push(HTO.blk(TG, st.k, 0, 0, S)); M.list[st.k] = ten.concat(M.list[st.k]); });
      KINDS.forEach(k =>{ T.relayout(k); const Lv = T.live(k); for(let j = 0; j < P.B[k]; j++){ const b = Lv[Lv.length - 1 - j]; if(b){ b._gone = true; b.classList.add("pv-taken"); } } }); };
    return T;
  }

  /* ---- the written sum: the first number (an exchange puts the new value over a digit and strikes the old), "−" the second
     number, the line, the answer boxes. o: { x (the digit boxes' left edge), ys (the three rows' middles), F, heads } ---- */
  function written(par, P, o){
    const F = o.F, bw = 1.08 * F, gap = .14 * F, bh = 1.4 * F, W = 3 * bw + 2 * gap;
    const mk = (digits, cls, q)=>{ const e = add(par, "div", "pv-vc pvs-vc " + cls, "font-size:" + px(F) + ";height:" + px(bh) + ";width:" + px(W) + ";gap:" + px(gap));
      e.innerHTML = KINDS.map((k, i)=> '<span class="pv-d pvs-d pvs-d' + k + (digits[i] == null ? (q ? " pv-qd" : " pvs-blank") : "") + '">' +
        (digits[i] == null ? (q ? "?" : "") : '<b class="pvs-v">' + digits[i] + '</b>') + '</span>').join("");
      return e; };
    const dA = String(P.a).split(""), dB = String(P.b).padStart(3, " ").split("").map(c => c === " " ? null : c);
    /* (round 31: "in t1, t2, t3, no need to color the numbers in the starting, it will be normal blue color text just like other
       text, it will get colored when the VO says") o.plain: the two numbers start navy; a digit takes its place's colour (.pvs-said)
       the first time it is lit on its own - as a line names its place (litOne) - and keeps it */
    /* (round 37, point 10: "use the same color (only one color for different digit) for text") o.mono: every digit navy for good - no
       place colours, not even as a line names a place (the game pages) */
    const pl = (o.plain ? " pvs-plain" : "") + (o.mono ? " pvs-mono" : "");
    const Wr = { F, bw, bh, W, a: mk(dA, "pvs-a" + pl), b: mk(dB, "pvs-b" + pl), q: mk([null, null, null], "pvs-q" + (o.mono ? " pvs-mono" : ""), true) };
    Wr.minus = add(par, "div", "pv-op pvs-minus", "font-size:" + px(F * 1.1)); Wr.minus.textContent = "−";
    Wr.line = add(par, "i", "pv-vc-line pvs-wline", "width:" + px(W + F * 1.25));
    /* the rows at x, ys (a - b - answer); aTo: the first number alone (above the table, then into the sum) */
    Wr.at = (x, ys)=>{ setXY(Wr.a, x, ys[0] - bh / 2); setXY(Wr.b, x, ys[1] - bh / 2); setXY(Wr.q, x, ys[2] - bh / 2);
      setXY(Wr.minus, x - F * 1.02, ys[1] - F * .62); setXY(Wr.line, x - F * 1.15, (ys[1] + ys[2]) / 2 - 3); };
    Wr.aTo = (x, y, ms)=> ms ? glide(Wr.a, { x, y: y - bh / 2 }, ms, true) : (setXY(Wr.a, x, y - bh / 2), Promise.resolve());
    Wr.at(o.x, o.ys);
    if(o.heads){ Wr.heads = add(par, "div", "pvs-heads", "width:" + px(W) + ";gap:" + px(gap));
      Wr.heads.innerHTML = KINDS.map(k => '<span class="pvh-th-' + k + '" style="width:' + px(bw) + ';font-size:' + px(Math.max(18, F * .36)) + '">' + WORD[k] + '</span>').join("");
      setXY(Wr.heads, o.x, o.ys[0] - bh / 2 - F * 2.05); }
    const box = (row, k)=> Wr[row].querySelector(".pvs-d" + k);
    Wr.box = box; Wr.ans = k => box("q", k);
    Wr.all = ()=> [Wr.a, Wr.b, Wr.q, Wr.minus, Wr.line].concat(Wr.heads ? [Wr.heads] : []);
    /* an exchange: the lender's shown value is struck (a diagonal cut) and its new one goes above it; so is the borrower's */
    /* (round 3, point 2: "the cut should be little bigger almost touching the corner border of that number's box") the box's
       own digit is cut corner to corner of its box (.pvs-cut); a mark above that is struck again keeps its small cut */
    /* (round 6, point 1: "When we show cutting the number show with animation so that kid know how it get cut and how the borrow
       appears") anim: the cut DRAWS across (corner to corner), the old digit greys as it passes, the new value pops up above
       once the line is through */
    Wr.mark = (k, v, anim)=>{ const d = box("a", k); let ex = d.querySelector(".pvs-ex");
      const cur = ex ? ex.lastElementChild : d.querySelector(".pvs-v"); if(cur) cur.classList.add("pvs-x"); if(!ex) d.classList.add("pvs-cut");
      if(anim){ const t = ex ? cur : d; if(t){ t.classList.remove("pvs-cutin"); void t.offsetWidth; t.classList.add("pvs-cutin"); setTimeout(()=> t.classList.remove("pvs-cutin"), 900); } }
      if(!ex){ ex = document.createElement("span"); ex.className = "pvs-ex"; d.appendChild(ex); }
      const n = document.createElement("b"); n.textContent = String(v); ex.appendChild(n);
      if(anim){ n.classList.add("pvs-exin"); setTimeout(()=> n.classList.remove("pvs-exin"), 1000); } else pop(ex); return n; };
    /* the cut's sound: a quick pencil swish (filtered noise sliding down) */
    const cutSfx = ()=>{ try{ const a = _ac(); if(!a) return; const t = a.currentTime, n = Math.floor(a.sampleRate * .26), buf = a.createBuffer(1, n, a.sampleRate), dd = buf.getChannelData(0);
        for(let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
        const sr = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); sr.buffer = buf; f.type = "bandpass"; f.Q.value = 1.4;
        f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1400, t + .24); g.gain.value = .3;
        sr.connect(f).connect(g).connect(a.destination); sr.start(t); }catch(e){} };
    /* the borrowed ten travels: a "+10" chip leaves the lender's new value, arcs over to the borrower's digit and drops on it */
    const at = d =>({ x: (d.parentElement._x || 0) + d.offsetLeft + d.offsetWidth / 2, y: (d.parentElement._y || 0) + d.offsetTop });
    Wr.carry = async (from, to)=>{ const p0 = at(box("a", from)), p1 = at(box("a", to)), fs = Math.round(F * .5);
      const c = add(par, "b", "pvs-ten", "font-size:" + px(fs)); c.textContent = "+10"; setXY(c, p0.x, p0.y - F * 1.25);   // (above the new value - never over it)
      try{ playSfxFile("tt_tray_fly", .45); }catch(e){}
      if(typeof gsap === "undefined" || K.reduce()){ await K.wait(300); c.remove(); return; }
      const dx = p1.x - p0.x, lift = -F * .35;
      await new Promise(r => gsap.timeline({ onComplete: r })
        .fromTo(c, { scale: .2, opacity: 0 }, { scale: 1.15, opacity: 1, duration: .26, ease: "back.out(3)" })
        .to(c, { keyframes: [{ x: dx * .5, y: lift, rotation: dx > 0 ? 10 : -10, duration: .34, ease: "power1.out" }, { x: dx, y: F * .6, rotation: 0, scale: .9, duration: .3, ease: "power2.in" }] })
        .to(c, { scale: 1.3, opacity: 0, duration: .2, ease: "power1.out" }));
      c.remove(); try{ _tone([784, 1175], "sine", .16, .07); }catch(e){} };
    /* (round 5, point 3: "both get updated at the same time") - (round 6, point 1: "how the borrow appears / how borrow works") the
       exchange as a little story the child can follow: the lender is cut and its new value comes up, the borrowed "+10" travels
       across to the next digit, that digit is cut and ITS new value comes up. It returns its promise (callers wait on it) */
    Wr.exchange = st =>{ if(st._exP) return st._exP; st._ex = true;
      return st._exP = (async ()=>{
        if(typeof gsap === "undefined" || K.reduce()){ Wr.mark(st.from, st.fromTop); Wr.mark(st.k, st.top); try{ PVSFX.appear(); }catch(e){} return; }
        cutSfx(); Wr.mark(st.from, st.fromTop, true); await K.wait(300); try{ PVSFX.appear(); }catch(e){} await K.wait(260);
        await Wr.carry(st.from, st.k);
        cutSfx(); Wr.mark(st.k, st.top, true); await K.wait(300); try{ _tone([988, 1319], "triangle", .18, .06); }catch(e){} await K.wait(320);
      })(); };
    Wr.settle = ()=> false;
    /* (points 5 / 6) File6's light on a number being said: the whole box yellow - a row (the number) or one digit */
    /* (round 3, point 2: "when we highlight the numbers do not highlight the cut number as we subtract from the number above")
       a digit that has been exchanged lights its NEW value (the mark above it), never the struck one */
    const realD = r => [...Wr[r].querySelectorAll(".pv-d")].filter(d => !d.classList.contains("pvs-blank"));
    const litEl = d =>{ const ex = d.querySelector(".pvs-ex"); return ex && ex.lastElementChild ? ex.lastElementChild : d; };
    const litOne = (d, on)=>{ const ex = d.querySelector(".pvs-ex"); if(ex) [...ex.children].forEach(b => b.classList.remove("pvs-lit"));
      d.classList.remove("pvs-lit"); if(on !== false){ litEl(d).classList.add("pvs-lit"); d.classList.add("pvs-said"); } };
    /* (round 4, point 3: "when it says «X में से Y घटाने पर Z बचे» highlight the main number not the borrowed number, the
       borrowed number will only get highlight when we have to subtract") a whole number lights its digits as written; a
       digit lit alone (its column being subtracted) lights its new value */
    const litMain = (d, on)=>{ const ex = d.querySelector(".pvs-ex"); if(ex) [...ex.children].forEach(b => b.classList.remove("pvs-lit")); d.classList.toggle("pvs-lit", on !== false); };
    Wr.lit = (r, on)=> realD(r).forEach(d => litMain(d, on));
    Wr.litD = (r, k, on)=>{ const d = box(r, k); if(d && !d.classList.contains("pvs-blank")) litOne(d, on); };
    Wr.unlit = ()=>{ ["a", "b", "q"].forEach(r => Wr.lit(r, false)); Wr[ "a" ].querySelectorAll(".pvs-warn").forEach(e => e.classList.remove("pvs-warn")); Wr.b.querySelectorAll(".pvs-warn").forEach(e => e.classList.remove("pvs-warn")); };
    /* a target of a line's light (data.cues.lit_<role>): "a" | "b" | "q" a number, "a.o" a digit (its new value), "a.o.old"
       the digit's box as first written (struck); a final "!" lights it amber (too few) instead of yellow */
    Wr.mk = (tg, on)=>{ const warn = tg.endsWith("!"), t = tg.replace("!", "").split(".");
      if(t.length === 1){ Wr.lit(t[0], on); return; }
      const d = box(t[0], t[1]); if(!d || d.classList.contains("pvs-blank")) return;
      if(warn || t[2] === "old"){ d.classList.toggle(warn ? "pvs-warn" : "pvs-lit", on !== false); return; }
      litOne(d, on); };
    Wr.amber = k =>{ ["a", "b"].forEach(r =>{ const d = box(r, k); if(!d) return; d.classList.remove("pvs-amb"); void d.offsetWidth; d.classList.add("pvs-amb"); setTimeout(()=> d.classList.remove("pvs-amb"), 900); }); };
    Wr.cur = (k, on)=>{ const d = Wr.ans(k); d.classList.toggle("pvs-cur", on !== false); if(d.classList.contains("pv-qd")) d.innerHTML = on !== false ? '<span class="pv-caret">|</span>' : "?"; };
    /* (round 20, point 1: "The answer digit cards remain green throughout. Instead, they should turn green only when the correct
       digit/number is placed in its correct position, and then revert to their normal color") green as it lands, then the
       normal box (File1's settleGreen / .pv-settled) */
    Wr.set = (k, v)=>{ const d = Wr.ans(k); d.classList.remove("pv-qd", "pvs-cur", "pvs-wr", "pvs-given", "pvs-typed", "pvs-lit"); d.classList.add("pv-df"); d.textContent = String(v); pop(d); settleGreen(d); };
    /* a whole answer just put in (a card's / a can's number, the last digit typed): its digits green once more, then normal */
    Wr.done = ()=> realD("q").forEach(d =>{ if(d.classList.contains("pv-df")) settleGreen(d, 1300); });
    Wr.show = (k, v, cls)=>{ const d = Wr.ans(k); d.classList.remove("pv-qd"); d.textContent = String(v); if(cls) d.classList.add(cls); };
    /* a wrong digit: shown amber for a moment (File1's keypad box), then the box is back to its caret / "?" */
    Wr.flash = (k, v)=>{ const d = Wr.ans(k); d.textContent = String(v); d.classList.add("pvs-wr"); K.shake(d, 7);
      setTimeout(()=>{ if(!d.classList.contains("pv-df")){ d.classList.remove("pvs-wr"); d.innerHTML = d.classList.contains("pvs-cur") ? '<span class="pv-caret">|</span>' : "?"; } }, 800); };
    return Wr;
  }

  /* ---- File1's keypad (point 9): its 3 x 4 pad - 1-9, then 0 in the middle (no back key, no tick: each digit is checked as
     it is typed) ---- */
  /* (round 8: "bring back the old keypad, I don't need 5x2 keypad"; round 9: "the design would be same as it was earlier, just we'll
     play with size of table") File1's 3 x 4 pad exactly as before (1-9, then 0; keys 84 x 70) */
  /* (round 32, point 3: "In the pages where we have keypad, we need to change the layout of keypad, it will be two row keypad 1-5
     and 6-0 so that in the right of keypad more space can be utilized, currently it feels bit empty in the right side") two rows -
     1 2 3 4 5 / 6 7 8 9 0 - of the same keys (84 x 70, the same look); the hidden back / tick keys are gone. PADS: its size at
     scale 1 */
  const PADS = { w: 5 * 84 + 4 * 12 + 2 * 16 + 2 * 4, h: 2 * 70 + 12 + 2 * 16 + 2 * 4 };
  function keypad(par){
    const el = add(par, "div", "pv-pad pv-pad-3 pv-pad-digits pvs-pad3 pvs-pad5 pv-hide"), keys = {};
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].forEach(dg =>{ const b = add(el, "button", "pv-key"); b.type = "button"; b.textContent = dg; b._k = dg; keys[dg] = b; });
    return { el, keys,
      place(R){ const w = el.offsetWidth || PADS.w, h = el.offsetHeight || PADS.h; el.style.scale = R.k ? String(R.k) : ""; el.style.setProperty("--pk", R.k ? String(R.k) : "1"); setXY(el, R.x + (R.w - w) / 2, R.y + (R.h - h) / 2); },
      reset(){ Object.values(keys).forEach(b => b.classList.remove("locked", "hint-on")); },
      only(dg){ Object.values(keys).forEach(b =>{ b.classList.add("locked"); b.classList.remove("hint-on"); }); keys[dg].classList.remove("locked"); keys[dg].classList.add("hint-on"); },
      open(on){ const was = el.classList.contains("pv-hide"); el.classList.toggle("pv-hide", on === false); if(on !== false && was) pop(el); },
      on(fn){ Object.values(keys).forEach(b => b.onclick = ()=> fn(b._k, b)); } };
  }


  /* ---- (round 3, point 6) THE BOT of G1-G3 / P1-P3: "some kind of bot that will be discharged, in which the number that needs
     to be subtracted will be there and after correct attempt the numbers will be goes there with cool animation and sfx and
     bot will be charged, and in wrong attempt it bot will wiggle/or show some error with sfx, also the bot's design will be
     simple so that main focus will be on the numbers, and numbers will be bigger". A plain rounded body whose screen IS the
     written sum (big digits); two eyes and a battery on its top bezel, a short antenna, two stubby arms. Discharged: eyes shut,
     battery empty (its first cell blinking), screen dim. Each right answer sends a spark into the battery; full: it wakes
     (eyes open, antenna lit, a hop). A wrong answer: it shakes, its screen edge flashes, a short buzz. ---- */
  /* (round 21, row 9: "increase its eyes area so that its visible") top 46 -> 58: room for eyes 40 px tall */
  const BOT_K = { side: 14, top: 58, bot: 16, padX: 18, padT: 10, padB: 16 };
  const botBox = S =>{ const sw = S.lead + S.dw + .25 * S.F + 2 * BOT_K.padX, sh = BOT_K.padT + S.H + BOT_K.padB;
    return { w: sw + 2 * BOT_K.side, h: BOT_K.top + sh + BOT_K.bot, sw, sh, sx: BOT_K.side + BOT_K.padX + 1.18 * S.F, sy: BOT_K.top + BOT_K.padT + S.up }; };
  function bot(par, B, cells){
    /* (round 12, point 1) Codex's shell: .vb-art. (round 15: "Why didn't you added instruction to generate bot assets?") and its
       parts, each only when its picture ships (codex.md): jet boots, arms, antenna (+ lit), head slot, screen (+ lit), and the
       battery meter (drawn for 3 cells, so only then). Eyes, flames, shadow and the meter's cells stay drawn: they move */
    const PARTS = [["vb_body", "vb-art"], ["vb_arm", "vb-art-arm"], ["vb_antenna", "vb-art-ant"], ["vb_antenna_on", "vb-art-anton"],
                   ["vb_slot", "vb-art-slot"], ["vb_screen", "vb-art-scr"], ["vb_screen_on", "vb-art-scron"]];
    const artCls = PARTS.filter(([n])=> codexArt(n)).map(([, c])=> " " + c).join("") + (cells === 3 && codexArt("vb_meter") ? " vb-art-meter" : "");
    const el = add(par, "div", "vb-bot vb-off pv-hide" + artCls, "width:" + px(B.w) + ";height:" + px(B.h));
    /* (round 5, point 4: "the bot should have jet (something that iron man has in his leg) so that it look like its floating")
       two jet boots under it with flickering flames and a soft shadow on the floor far below; a slot on its head takes the
       battery (feed) */
    /* (round 21, row 7: "instead of flame in the bot add wheel" - the wheel picture: a blue base, two wheels with glowing hubs) the jet
       boots and their flames are gone: it stands on a wheel base, its shadow on the floor under the wheels */
    el.innerHTML = '<i class="vb-shadow"></i><i class="vb-wheels"><i class="vb-wheel vb-wheel-l"><i></i></i><i class="vb-wheel vb-wheel-r"><i></i></i></i>' +   // (round 22, row 1: "remove that blue part below the bot") .vb-wheels only places the two wheels - no base
      '<i class="vb-slot"></i><i class="vb-ant"><b></b></i><i class="vb-arm vb-arm-l"></i><i class="vb-arm vb-arm-r"></i>' +
      '<div class="vb-body"><div class="vb-face"><i class="vb-eye"></i><i class="vb-eye"></i></div>' +
      '<div class="vb-batt" aria-hidden="true">' + Array.from({ length: cells }, ()=> '<i class="vb-cell"></i>').join("") + '</div>' +
      '<div class="vb-screen" style="left:' + px(BOT_K.side) + ';top:' + px(BOT_K.top) + ';width:' + px(B.sw) + ';height:' + px(B.sh) + '"></div></div>';
    const cl = [...el.querySelectorAll(".vb-cell")]; let lv = 0;
    const cls = (c, ms)=>{ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); if(ms) setTimeout(()=> el.classList.remove(c), ms); };
    /* (MT03A01_L02_S07 round 27: "Jab correct battery yani answer select krte hain to robot ke pas jata hain, jisme answer jata h (answer
       slot on the top of bot), wo wahi rehta hain movement ni hoti usme but robot hilta h") two of the bot's beats are CSS on the bot
       alone - the gulp as the battery goes in (vbGulp - the whole bot since round 29) and the hop when it is full (vbHop) - while its sum (this.ride) is
       separate boxes over its screen, so the answer boxes stood still as the bot squashed and hopped (measured: up to 20 px off it).
       The sum now plays the same keyframes (style.css vbGulp / vbHop - keep the two in step), each box scaled about the bot's middle,
       so it moves as part of the bot. Reduced motion stops the bot's beats (style.css), so nothing moves here either */
    const RIDE = {
      "vb-gulp": { ms: 500, ease: "cubic-bezier(.3,1.5,.5,1)", kf: [{ scale: "1" }, { scale: "1.04 .95", offset: .3 }, { scale: ".98 1.03", offset: .6 }, { scale: "1" }] },
      "vb-hop": { ms: 900, ease: "cubic-bezier(.3,1.4,.5,1)", kf: [{ translate: "0 0", scale: "1 1" }, { translate: "0 6px", scale: "1.04 .95", offset: .18 },
        { translate: "0 -22px", scale: ".98 1.03", offset: .45 }, { translate: "0 0", scale: "1.02 .98", offset: .7 }, { translate: "0 0", scale: "1 1" }] } };
    const rideAlong = (c, ride)=>{ const R = RIDE[c]; if(!R || !ride || !ride.length || K.reduce()) return;
      const cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
      ride.forEach(e =>{ if(!e || !e.isConnected) return; const o = px(cx - e.offsetLeft) + " " + px(cy - e.offsetTop);
        try{ e.animate(R.kf.map(k => Object.assign({ transformOrigin: o, easing: R.ease }, k)), { duration: R.ms }); }catch(x){} }); };
    return { el, cells, get level(){ return lv; },
      place(x, y){ setXY(el, x, y); },
      /* it rolls in from the left */
      show(){ if(!el.classList.contains("pv-hide")) return Promise.resolve(); el.classList.remove("pv-hide"); try{ playSfxFile("tt_panel_open", .45); }catch(e){}
        if(K.reduce()) return Promise.resolve();
        el.classList.add("vb-drive");   // (round 21: on its wheels now - they turn as it rolls in)
        return el.animate([{ translate: "-480px 0", rotate: "-10deg", opacity: 0 }, { translate: "16px 0", rotate: "3deg", opacity: 1, offset: .7 }, { translate: "0 0", rotate: "0deg", opacity: 1 }],
                          { duration: 720, easing: "cubic-bezier(.3,1.1,.5,1)" }).finished.catch(()=>{}).then(()=> el.classList.remove("vb-drive")); },
      /* (round 21, row 8: "its wheels will glow in case of success") the hubs light up and pulse, a bright rising chime */
      glow(){ el.classList.add("vb-glow"); try{ [880, 1109, 1319, 1760].forEach((f, i)=> setTimeout(()=> _tone([f], "sine", .22, .05), i * 70)); }catch(e){} },
      /* (round 21, row 10: "in case of success the bot will go right from left (out of screen) this will add fun element") a rev, a
         short roll back, then off to the right past the stage edge, the wheels turning; its sum (this.ride) goes with it. It stays
         out there (fill) until the page changes */
      async leave(){
        el.classList.add("vb-drive"); revSfx();
        const dx = 1333 - (el._x || 0) + 80;
        if(K.reduce()){ [el].concat(this.ride || []).forEach(e => e.style.visibility = "hidden"); return; }
        const kf = [{ translate: "0 0" }, { translate: "-22px 0", offset: .16 }, { translate: "-22px -3px", offset: .24 }, { translate: Math.round(dx * .3) + "px -2px", offset: .58 }, { translate: dx + "px 0" }];
        setTimeout(()=>{ try{ playSfxFile("sfx_whoosh", .55); }catch(e){} }, 420);
        await Promise.all([el].concat(this.ride || []).map(e => e.animate(kf, { duration: 1500, easing: "cubic-bezier(.45,0,.75,.35)", fill: "forwards" }).finished.catch(()=>{}))); },
      /* n sparks from p (stage px) into the battery, a cell each; the last cell - the bot wakes up */
      async charge(n, p, sc){
        for(let i = 0; i < n && lv < cells; i++){ const c = cl[lv];
          if(p && sc && typeof gsap !== "undefined" && !K.reduce()){ const z = add(sc, "i", "vb-zap"), to = K.centre(c, sc); setXY(z, p.x - 12, p.y - 12);
            try{ playSfxFile("tt_tray_fly", .35); }catch(e){}
            await new Promise(r => gsap.to(z, { keyframes: [{ x: (to.x - p.x) * .45, y: Math.min(to.y, p.y) - p.y - 80, scale: 1.5, duration: .26, ease: "power1.out" },
                                                           { x: to.x - p.x, y: to.y - p.y, scale: .55, duration: .22, ease: "power2.in" }], onComplete: r }));
            z.remove(); }
          c.classList.add("on"); lv++; cls("vb-zing", 520);
          try{ const f = 523.25 * Math.pow(2, (lv - 1) / 3); _tone([f, f * 1.25, f * 1.5], "triangle", .26, .07); }catch(e){}
          await K.wait(120); }
        if(lv >= cells && el.classList.contains("vb-off")){ el.classList.remove("vb-off"); el.classList.add("vb-on"); cls("vb-hop", 950); rideAlong("vb-hop", this.ride);
          try{ playSfxFile("tt_machine_happy", .7); }catch(e){}
          if(sc){ const c = K.centre(el, sc); try{ K.sparkles({ sc }, c.x, c.y - B.h * .42, 16); }catch(e){} }
          await K.wait(650); } },
      /* (round 5, point 4: "The bot is doing overacting, its wiggle too much ... we're not using red color") a small "oops": a
         dip and two soft side-shakes, dizzy amber eyes, an amber screen edge; the sum on its screen (this.ride) shakes with it */
      ride: [],
      err(){ cls("vb-ouch", 900); ouchSfx();
        if(K.reduce()) return;
        const kf = [{ translate: "0 0" }, { translate: "-5px 2px", offset: .2 }, { translate: "5px 0", offset: .45 }, { translate: "-3px 0", offset: .7 }, { translate: "0 0" }];
        [el].concat(this.ride || []).forEach(e =>{ try{ e.animate(kf, { duration: 480, easing: "ease-in-out" }); }catch(x){} }); },
      /* (round 5, point 4: "in right selection of option, the battery will go inside the bot and battery will break and number
         will go inside the answer box") the card flies up to the slot on the bot's head and slides in, a clunk; it cracks
         inside (the screen); returns the screen's middle - where the digits fly out from.
         (round 37, point 7: "in case of correct option the battery goes inside the bot and the number will break with animation at their
         required palces, currently its breaking on the center of bot") whole: false - the battery goes in without its number (the
         digits have left it for their boxes) and nothing breaks in the screen; returns the slot's middle */
      async feed(card, sc, whole){
        const slot = el.querySelector(".vb-slot"), scr = el.querySelector(".vb-screen"), s0 = K.centre(slot, sc), c0 = K.centre(card, sc);
        const w = card.offsetWidth, h = card.offsetHeight, k = Math.min(.5, slot.offsetWidth * .92 / w);
        const cl = card.cloneNode(true); cl.removeAttribute("id"); cl.classList.add("vb-feed");
        Object.assign(cl.style, { position: "absolute", left: px(c0.x - w / 2), top: px(c0.y - h / 2), width: px(w), height: px(h), margin: "0", visibility: "visible" });
        const fb = cardBox(sc, card); fb.appendChild(cl); card.style.visibility = "hidden";
        if(typeof gsap !== "undefined" && !K.reduce()){
          try{ playSfxFile("tt_tray_fly", .5); }catch(e){}
          const dx = s0.x - c0.x, dy = s0.y - c0.y - h * k * .55;
          await new Promise(r => gsap.to(cl, { keyframes: [{ x: dx * .5, y: Math.min(0, dy) - 90, scale: (1 + k) / 2, rotation: -8, duration: .34, ease: "power1.out" },
                                                          { x: dx, y: dy, scale: k, rotation: 0, duration: .3, ease: "power2.inOut" }], onComplete: r }));
          await new Promise(r => gsap.to(cl, { y: "+=" + (h * k * 1.1), clipPath: "inset(0% 0% 100% 0%)", duration: .26, ease: "power2.in", onComplete: r }));
        }
        fb.remove(); cls("vb-gulp", 520); rideAlong("vb-gulp", this.ride);
        try{ _tone([98, 74], "square", .12, .05); _tone([196], "triangle", .14, .05); }catch(e){}
        if(whole === false){ await K.wait(200); return s0; }
        await K.wait(260);
        const p = K.centre(scr, sc); shatter(sc, card, { x: p.x, y: p.y, k: .55 });
        await K.wait(320); return p; } };
  }
  /* (round 21) the bot's motor as it drives off: a low buzz that climbs, through a soft filter */
  function revSfx(){ try{ const c = _ac(); if(!c) return; const t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(110, t + .35); o.frequency.exponentialRampToValueAtTime(260, t + 1.2);
      f.type = "lowpass"; f.frequency.value = 900; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .08); g.gain.setValueAtTime(.07, t + .9);
      g.gain.exponentialRampToValueAtTime(.0001, t + 1.4); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + 1.45); }catch(e){} }
  /* the bot's "ouch": a cartoon boing (a sine sliding up and back down) under a short buzz */
  function ouchSfx(){ try{ const c = _ac(); if(!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = "sine";
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(620, t + .12); o.frequency.exponentialRampToValueAtTime(160, t + .42);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .5);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + .55); }catch(e){}
    try{ setTimeout(()=> _tone([150, 112], "square", .22, .026), 380); }catch(e){} }
  /* (round 4, point 6: "after correct selection of option the option card will break") the card cracks into shards from its
     middle: each piece flies out and falls, spinning, as a flash rings out - a crack and a glassy tinkle */
  /* (round 5) a copy of a card keeps its look only inside its row's classes (.mq-opts.vb-cards …): a 0-size box at the
     scene's corner that carries them - the copies inside are placed in scene px */
  function cardBox(sc, el){ const b = add(sc, "div", ((el.parentElement && el.parentElement.className) || "") + " vb-feedbox"); return b; }
  function shatter(sc, el, at){
    /* at { x, y, k }: (round 5) break it there, at scale k (inside the bot) - not where it stands */
    const c = at ? { x: at.x, y: at.y } : K.centre(el, sc), w = el.offsetWidth, h = el.offsetHeight, x0 = c.x - w / 2, y0 = c.y - h / 2, sk = at && at.k || 1;
    try{ const a = _ac(); if(a){ const t = a.currentTime, n = Math.floor(a.sampleRate * .22), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
        for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; f.type = "highpass"; f.frequency.value = 1800; g.gain.value = .22;
        s.connect(f).connect(g).connect(a.destination); s.start(t); } }catch(e){}
    [2093, 2637, 3136, 2349].forEach((f, i)=> setTimeout(()=>{ try{ _tone([f], "sine", .16, .035); }catch(e){} }, 60 + i * 70));
    const fl = add(sc, "i", "vb-flash", "left:" + px(c.x) + ";top:" + px(c.y)); setTimeout(()=> fl.remove(), 600);
    try{ K.sparkles({ sc }, c.x, c.y, 14); }catch(e){}
    if(K.reduce() || typeof gsap === "undefined") return;
    const box = cardBox(sc, el); setTimeout(()=> box.remove(), 1400);
    const wrap = at ? add(box, "div", "vb-shwrap", "left:" + px(x0) + ";top:" + px(y0) + ";width:" + px(w) + ";height:" + px(h) + ";scale:" + sk) : null;
    const ring = [[0, 0], [34, 0], [68, 0], [100, 0], [100, 50], [100, 100], [66, 100], [33, 100], [0, 100], [0, 50]];
    const m = [48 + Math.random() * 6, 44 + Math.random() * 10];
    ring.forEach((p, i)=>{ const q = ring[(i + 1) % ring.length], cxp = (m[0] + p[0] + q[0]) / 3, cyp = (m[1] + p[1] + q[1]) / 3;
      const sh = el.cloneNode(true); sh.className = el.className + " vb-shard"; sh.removeAttribute("id"); sh.style.cssText = "";
      Object.assign(sh.style, { position: "absolute", left: px(x0), top: px(y0), width: px(w), height: px(h), margin: "0", visibility: "visible",
        clipPath: "polygon(" + m[0] + "% " + m[1] + "%," + p[0] + "% " + p[1] + "%," + q[0] + "% " + q[1] + "%)", transformOrigin: cxp + "% " + cyp + "%" });
      if(wrap){ sh.style.left = "0px"; sh.style.top = "0px"; wrap.appendChild(sh); } else box.appendChild(sh);
      const dx = (cxp - 50) / 50, dy = (cyp - 50) / 50;
      gsap.to(sh, { x: dx * (120 + Math.random() * 90), y: dy * 70 - 40, rotation: (Math.random() - .5) * 220, duration: .32, ease: "power2.out" });
      gsap.to(sh, { y: "+=" + (220 + Math.random() * 120), opacity: 0, scale: .7, duration: .7, delay: .3, ease: "power2.in", onComplete: ()=> sh.remove() }); }); }

  /* ---- (round 3, points 4 / 6 / 9) the layout of the bot pages: the bot (the sum on its screen) stands on the left under
     Swiftie's circle, the table takes ALL the room to its right - as big as it fits (point 9: "the table looks too small,
     make it big enough so that it remain visible and tappable"). The cards come under the table, the table a little smaller
     and higher (point 4: "when options appears, then make the table little smaller so that it can move little above so that
     there sould some space below"); the keypad comes right of the sum, the table smaller beyond it. Before the bot (G1-G3,
     the band still open): the number over the table in the middle (A0), the + box under them (A).
     Phases: A0 · A · B [bot | table] · C [bot | table over the cards] · K [bot | keypad | table] ---- */
  /* (round 4, points 7 / 9 / 11: "the table looks too small, too much whitespace" · "when the keypad appears the table gets too
     small ... use the upper space as the instruction panel is closed" · "utilise max space") the bot a little narrower
     (digits 58 px), the gaps tighter, every hundreds-per-row choice tried (G3: one per row is 20% bigger), and the table's
     second phase scored too: K the table ON TOP of the right side, the keypad (x .88) under it; C the table over the cards */
  /* (round 6, point 3: "when keypad appear the table get more smaller not even visible clearly") a smaller keypad (x .72, its
     keys still 64 px) so the table keeps most of its size beside / above it */
  /* (round 9: "just we'll play with size of table") the pad at its own File1 size (x 1, keys 84 x 70 px - round 6 had x .72), up to
     x 1.15 where the table leaves room; the TABLE is what gives way while it is up, and grows back after each digit */
  /* (round 10: "move the keypad little down (little) and make it slightly smaller and put near the bot, then make the table
     slightly bigger (as bigger as possible)") the pad at x .9 (keys ~76 x 63 px), right beside the bot, its foot PAD_DROP px below
     the content area (into the floor strip); the table takes the bigger room left: the whole width above the pad, or right of it */
  /* (round 32, point 3) the two-row pad: keys x 1.1 (about 92 x 77 px, were 76 x 63) - only 211 px tall, so the table above it
     keeps nearly its whole size; it stands centred under the table, across the room right of the bot */
  /* (round 33: "the keypad can get little smaller and it will just beside the the bot and we can increase the table siez as there
     is space") x .95 (keys about 80 x 67 px, 483 x 182 in all), right beside the bot again (as round 10); the table above it */
  /* (round 35: "move the keypad little upwards, just like uploaded reference") the pad no longer reaches into the floor strip: its
     foot is level with the foot of the bot's wheels (JET under the bot), as in the user's picture - 112 px higher than round 34 */
  const PADK = .95;
  function layoutBot(P, A, o){
    /* (round 5, point 6 "I said one row in hundred, I meant horizontally not vertically") the hundreds stand side by side in one
       row; (round 6, point 3: "In g1, g3, P1, P2, P3 ... arrange hundred blocks in two row, and make the blocks as big as possible")
       four or more hundreds go in two rows (3 + 2, 2 + 2) - the table is then tall enough to fill the height beside the bot */
    /* (round 7, point 2: "In all the pages where we have three hundred blocks ... arrange hundred blocks in two row") 3 hundreds
       go 2 + 1 as well (G2, G4) */
    /* (round 10: "if putting hundred blocks in one horizontal row will make the table bigger then go ahead (specially in g4) ...
       otherwise keep it in two row") keypad pages try one row too; it is taken only when it is clearly bigger (score x .95) */
    /* (round 34: "do not make the blocks in three rows it look worse") round 33's third row of hundreds is gone again: the hundreds
       stand as in round 32 (five: 3 + 2) */
    const cap = caps(P), hc = cap.h, rows = [hc >= 3 ? Math.ceil(hc / 2) : hc];
    if(o.right === "pad" && rows[0] < hc) rows.push(hc);
    const tExtra = cap.t > 10 ? RG : 0, EX = P.steps.some(s => s.lend);
    let F = o.F || 58, S = null, B = null; const yTop = A.ex.y + 12;
    /* (round 5, point 4) JET: the room under it - (round 21, row 7) now its wheel base and wheels (they reach 40 px below it) */
    const JET = 44;
    for(; F >= 44; F -= 2){ S = sumOf(F, EX); B = botBox(S); if(B.h + JET <= A.y1 - yTop) break; }
    /* (round 34: "revert the table style, like it was earlier, just make the table little bigger") the table itself as in round 32;
       on the keypad pages it gets the spare margins: the bot 8 px further left (its handle 18 px from the stage edge, level with
       Swiftie's circle), the table 8 px nearer the bot's handle and out to 18 px from the right edge (was 34) - 32 px more width */
    const KP = o.right === "pad", bx = A.x0 + (KP ? -2 : 6), by = Math.max(yTop, Math.min(A.y1 - B.h - JET, A.cy - (B.h + JET) / 2));
    const R = { x0: bx + B.w + (KP ? 22 : 30), x1: A.x1 + (KP ? 16 : 0) }; R.w = R.x1 - R.x0;
    const tRowsOf = r => r < hc ? 2 : 1;   // (round 6) two rows of hundreds - two rows of tens
    const geo = (r, s)=> HTO.geom({ cap, hRow: r, tRows: tRowsOf(r), cgK: CG_K, tExtra }, s);
    const pw = PADS.w * PADK, phh = PADS.h * PADK, GAPK = 20, cw = 3 * MCQ.w + 2 * MCQ.gap, GAPC = 30, ROOMC = 40;
    /* the second phase's size, as a share of the table at its B scale */
    /* (round 6) the keypad phase: the keypad beside the bot, the table either right of it (full height) or above it (full width) */
    const PX0 = bx + B.w + 24, WB = R.x1 - PX0, PY = by + B.h + JET - phh;
    const kAbove = g => Math.min(1, (PY - GAPK - A.y0) / g.H, WB / g.W), kRight = g => Math.min(1, A.h / g.H, (WB - pw - GAPK) / g.W);
    const kPad = g => Math.max(kAbove(g), kRight(g));
    const k2 = g => o.right === "pad" ? kPad(g)
                  : o.right === "mcq" ? Math.min(1, (A.h - ROOMC - GAPC - MCQ.h) / g.H, R.w / g.W) : 1;
    let best = null;
    rows.forEach(r =>{ let lo = .3, hi = o.sMax || 2.1; const ok = s =>{ const g = geo(r, s); return g.W <= R.w && g.H <= A.h; };
      if(!ok(lo)) return; for(let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if(ok(m)) lo = m; else hi = m; }
      /* (round 4, point 9 "when the keypad appear the table get too small ... make it bigger") the keypad phase counts
         double: P3's five hundreds go 3 + 2, so the table by the keypad is 866 px wide, not 612 */
      const sc2 = lo * k2(geo(r, lo)), score = (lo + (o.right === "pad" ? 2 : 1) * sc2) * (r === rows[0] ? 1 : .95);
      if(!best || score > best.score + 1e-6) best = { s: lo, r, score }; });
    if(!best) best = { s: .3, r: rows[0] };
    const tRows = tRowsOf(best.r);
    /* (round 5, points 6 / 11: one row of hundreds makes the table wide and low - beside the bot it left big empty bands) STACKED:
       the table across the top, right of Swiftie's circle, the bot under it on the left and the cards / keypad beside the bot -
       taken when it makes the table clearly bigger */
    const X0s = (A.ex ? A.ex.x : A.x0) + 12, Rsw = A.x1 - X0s, byS = A.y1 - B.h - JET, Hs = byS - 18 - A.y0;
    const need = o.right === "mcq" ? cw : o.right === "pad" ? pw : 0, fitsRight = bx + B.w + 30 + need <= A.x1;
    let sS = 0; { let lo = .3, hi = o.sMax || 2.1; const ok = s =>{ const q = geo(best.r, s); return q.W <= Rsw && q.H <= Hs; };
      if(ok(lo)){ for(let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if(ok(m)) lo = m; else hi = m; } sS = lo; } }
    const wK = o.right === "pad" ? 2 : 1, sideScore = best.s + wK * best.s * k2(geo(best.r, best.s)), stack = fitsRight && sS * (1 + wK) > sideScore * 1.05;
    /* (round 20, point 8: "G1, G2, G3: show the bot from the beginning with both numbers; no number on top of the table") BP, the
       build phase: the bot (the whole sum on its screen) where it stands, the table in the room right of it, the + box under it */
    const bpOf = (g, botAt, sum)=>{ const x0 = bx + B.w + 30, w = A.x1 - x0, GT = 22, k = Math.min(1, w / g.W, (A.h - GT - BAR_H) / g.H);
      const t = A.y0 + Math.max(0, (A.h - g.H * k - GT - BAR_H) / 2), table = { x: x0 + (w - g.W * k) / 2, y: t, k };
      return { top: Math.min(t, botAt.y), table, bot: botAt, sum, plus: { cx: x0 + w / 2, y: t + g.H * k + GT } }; };
    if(stack){
      const g = geo(best.r, sS), ph = {}, by2 = byS, sum = { x: bx + B.sx, ys: S.ys(by2 + B.sy) }, botAt = { x: bx, y: by2 };
      const table = { x: X0s + (Rsw - g.W) / 2, y: A.y0 + Math.max(0, (Hs - g.H) / 2), k: 1 }, rx = bx + B.w + 30, rw = A.x1 - rx;
      ph.B = { top: Math.min(table.y, by2), table, bot: botAt, sum };
      if(o.right === "mcq") ph.C = { top: ph.B.top, table, bot: botAt, sum, right: { x: rx + (rw - cw) / 2, y: by2 + B.h / 2 - MCQ.h / 2, w: cw, h: MCQ.h } };
      if(o.right === "pad") ph.K = { top: ph.B.top, table, bot: botAt, sum, right: { x: rx + 10, y: Math.max(table.y + g.H + 14, Math.min(A.y1 - phh, sum.ys[2] - phh / 2)), w: pw, h: phh, k: PADK } };
      const t0 = o.closedA ? A.y0 + 8 : A.band + 16, H0 = A.y1 - t0, GN = 30, GT = 22;
      const mid = (extra, gaps)=>{ const k = Math.min(1, (H0 - S.bh - gaps - extra) / g.H, A.w / g.W), blk = S.bh + gaps + g.H * k + extra, t = t0 + Math.max(0, (H0 - blk) / 2);
        return { t, num: { x: A.cx - S.dw / 2, y: t + S.bh / 2 }, table: { x: A.cx - g.W * k / 2, y: t + S.bh + GN, k } }; };
      const a0 = mid(0, GN), a1 = mid(BAR_H, GN + GT);
      ph.A0 = { top: a0.t, table: a0.table, num: a0.num };
      ph.A = { top: a1.t, table: a1.table, num: a1.num, plus: { cx: A.cx, y: a1.table.y + g.H * a1.table.k + GT } };
      ph.BP = bpOf(g, botAt, sum);
      return { cap, s: sS, hRow: best.r, tRows, g, F, sum: S, tExtra, ph, A, bot: B, bx, by: by2, stack: true };
    }
    const g = geo(best.r, best.s), ph = {}, cx = R.x0 + R.w / 2;
    const sum = { x: bx + B.sx, ys: S.ys(by + B.sy) }, botAt = { x: bx, y: by };
    { const ty = Math.max(A.y0, Math.min(A.y1 - g.H, A.cy - g.H / 2)); ph.B = { top: Math.min(by, ty), table: { x: cx - g.W / 2, y: ty, k: 1 }, bot: botAt, sum }; }
    if(o.right === "mcq"){ const k = k2(g), blk = g.H * k + GAPC + MCQ.h, top = A.y0 + Math.max(0, (A.h - ROOMC - blk) / 2);
      ph.C = { top, table: { x: cx - g.W * k / 2, y: top, k }, bot: botAt, sum, right: { x: cx - cw / 2, y: top + g.H * k + GAPC, w: cw, h: MCQ.h } }; }
    /* (round 5, point 8: "move the keypad near the bot as we write we should see where its been written") the keypad stands right
       beside the bot, level with its answer row; while it is up the table fits the room to its right */
    /* (round 6, point 3: "there is too many whitespace that can be utilize") the table takes the bigger of the two rooms: right of
       the keypad (the whole height) or above it (the whole width right of the bot) */
    /* (round 7, point 1: "use as much space as possible and make it as big as possible ... when numpad appear it overlaps the
       table") the table above keeps the biggest size that still leaves room for the keypad, which takes the room left under it,
       centred under the table - never over it. (round 8) the 3 x 4 pad: under the table is still the bigger room for the table
       (G4 / P1: 70% under it, 64% beside it) */
    /* (round 10) the keypad right beside the bot, a little lower; the table in the bigger room: above the pad (the whole width) or
       right of it (the whole height) */
    if(o.right === "pad"){ const ka = kAbove(g), kr = kRight(g);
      const table = ka >= kr ? { x: PX0 + (WB - g.W * ka) / 2, y: A.y0 + Math.max(0, (PY - GAPK - A.y0 - g.H * ka) / 2), k: ka }
                             : { x: PX0 + pw + GAPK + (WB - pw - GAPK - g.W * kr) / 2, y: A.cy - g.H * kr / 2, k: kr };
      ph.K = { top: ph.B.top, table, bot: botAt, sum, right: { x: PX0, y: PY, w: pw, h: phh, k: PADK } }; }
    /* before the bot (G1-G3): the number over the table in the middle (A0), the + box under them (A) - under the open band, or
       (round 4, point 5: G1 / G2 "the instruction panel will close after introduction so that we can have space for table at
       top") the whole height once it has closed */
    const t0 = o.closedA ? A.y0 + 8 : A.band + 16, H0 = A.y1 - t0, GN = 30, GT = 22;
    const mid = (extra, gaps)=>{ const k = Math.min(1, (H0 - S.bh - gaps - extra) / g.H, A.w / g.W), blk = S.bh + gaps + g.H * k + extra, t = t0 + Math.max(0, (H0 - blk) / 2);
      return { t, num: { x: A.cx - S.dw / 2, y: t + S.bh / 2 }, table: { x: A.cx - g.W * k / 2, y: t + S.bh + GN, k } }; };
    const a0 = mid(0, GN), a1 = mid(BAR_H, GN + GT);
    ph.A0 = { top: a0.t, table: a0.table, num: a0.num };
    ph.A = { top: a1.t, table: a1.table, num: a1.num, plus: { cx: A.cx, y: a1.table.y + g.H * a1.table.k + GT } };
    ph.BP = bpOf(g, botAt, sum);
    return { cap, s: best.s, hRow: best.r, tRows, g, F, sum: S, tExtra, ph, A, bot: B, bx, by };
  }

  /* ---- (round 3, point 5: "after correct attempt, the option's number will fly and goes inside the answer box with some cool
     animation and sfx") the digits of `v` leave `from` (a card / a key), rise, swing over the answer row and drop each into
     its box - a pop of sparkles and a rising chime as each lands. land(k, digit) writes it ---- */
  async function flyDigits(sc, from, v, W, land){
    const ds = String(v).split(""), ks = KINDS.slice(3 - ds.length);
    if(K.reduce() || typeof gsap === "undefined"){ ks.forEach((k, i)=> land(k, ds[i])); await K.wait(300); return; }
    const a = K.centre(from, sc), fs = Math.max(40, Math.min(64, parseFloat(getComputedStyle(from).fontSize) || 56)), cw = fs * .64;
    const tg = ks.map(k => K.centre(W.ans(k), sc)), mx = tg.reduce((s, p)=> s + p.x, 0) / tg.length, my = Math.min(...tg.map(p => p.y)) - W.bh * 1.2;
    try{ playSfxFile("tt_tray_fly", .6); K.sparkles({ sc }, a.x, a.y, 10); }catch(e){}
    const els = ds.map((dg, i)=>{ const e = add(sc, "div", "vb-fly", "font-size:" + px(fs)); e.textContent = dg;
      setXY(e, a.x + (i - (ds.length - 1) / 2) * cw - cw / 2, a.y - fs * .6); return e; });
    const tl = gsap.timeline(), k1 = W.F / fs;
    els.forEach((e, i)=>{ const sx = e._x + cw / 2, sy = e._y + fs * .6, t = .26 + i * .1;
      tl.to(e, { y: -40, scale: 1.3, duration: .24, ease: "back.out(3)" }, i * .05)
        .to(e, { keyframes: [{ x: mx + (i - (ds.length - 1) / 2) * cw * 1.5 - sx, y: my - sy, rotation: (i - 1) * 14, scale: 1.15, duration: .48, ease: "power2.out" },
                             { x: tg[i].x - sx, y: tg[i].y - sy, rotation: 0, scale: k1, duration: .3, ease: "power2.in" }] }, t)
        .call(()=>{ e.remove(); land(ks[i], ds[i]); try{ K.sparkles({ sc }, tg[i].x, tg[i].y, 8); const f = 659.25 * Math.pow(2, i / 4); _tone([f, f * 1.5], "sine", .2, .08); }catch(_){} }, null, t + .78); });
    await new Promise(r => tl.eventCallback("onComplete", r));
    try{ playSfxFile("tt_success_chime", .45); }catch(e){}
  }

  /* the right answer, a digit at a time into the answer boxes (green), इकाई first */
  const fill = (C, W, P)=>{ const n = String(P.a - P.b).length;
    KINDS.forEach((k, i)=>{ if(i >= 3 - n) setTimeout(()=>{ if(C.alive()) W.set(k, P.R[k]); }, (2 - i) * 150); }); };

  /* (point 8) the instruction band closes into Swiftie's circle; the page's layer, shown smaller under the open band
     (intro), grows into its place */
  function intro(Wd, A, top){ if(!A.band || document.body.classList.contains("band-mini")) return 1;
    const k = Math.min(1, (A.y1 - A.band) / Math.max(1, A.y1 - top)); if(k < .999){ Wd.style.transformOrigin = px(A.cx) + " " + px(A.y1); Wd.style.scale = String(k); } return k; }
  async function closeBand(C, Wd){ if(document.body.classList.contains("band-mini") && (!Wd || !Wd.style.scale || Wd.style.scale === "1")) return;
    document.body.classList.add("band-mini"); try{ PVSFX.move(); }catch(e){}
    const k = Wd ? parseFloat(Wd.style.scale || "1") : 1;
    if(Wd && k < .999){ if(!K.reduce()) Wd.animate([{ scale: String(k) }, { scale: "1" }], { duration: 560, easing: "cubic-bezier(.45,.05,.35,1)" }); Wd.style.scale = "1"; }
    await C.wait(600); }

  return { LEFT, RIGHT, AREA, BAR_H, MCQ, PAD, plan, caps, sumOf, botBox, layout, layoutSide, layoutBot, bot, table, written, keypad, fill, flyDigits, shatter, intro, closeBand };
})();

/* a page's idle reminder: after IDLE_MS of quiet the last line plays again (with its animation). (user 2026-12-14: «for the
   inactivity VOs, nudges rule follow my file1») File1's rule, as its pages run it: the 1st reminder is the line only; from the 2nd
   on the hand points at at() AS the line starts (the visual and the line together, its nudge sound with the hand's first show),
   again every IDLE_MS of quiet until the child acts - it was put up only once the line had ended */
function HTOS_idle(C, I){
  let t = 0;
  I = Object.assign({ on: false, busy: false, line: null, at: null, now: false, pulse: null }, I || {});
  I.arm = ()=>{ clearTimeout(t); if(!I.on) return;
    t = pvIdleT(()=>{ if(!I.on || !C.alive() || I.busy) return;
      /* (checklist: the 1st reminder is the line only) - I.now (round 20, point 7, T3: "Add a hand nudge on blocks after 12 seconds
         of inactivity"): the hand with the 1st reminder too */
      if(I.now || pvIdleVisual()){ const a = I.at && I.at(); if(a) placeNudge(a); }
      /* (round 26 - File1 G1, SME 2026-12-15: "It should pulsate from the first inactivity trigger itself") I.pulse: what pulses with
         every reminder, the 1st too (P1-P3: the open keypad) */
      { const p = I.pulse && I.pulse(); if(p) PVK.repulse(p); }
      I.busy = true;
      /* (round 21, row 2) PV_IDLE: the last line from its last sentence (its lights from there on) */
      Promise.resolve(typeof I.line === "function" ? I.line(PV_IDLE) : I.line ? C.cue(I.line, [], PV_IDLE) : null)
        .then(()=>{ I.busy = false; I.arm(); }, ()=>{}); }, IDLE_MS); };
  I.start = ()=>{ I.on = true; I.arm(); };
  I.stop = ()=>{ I.on = false; clearTimeout(t); stopNudge(); };
  return I;
}

/* the lines of a page: say / cue as the context's, plus (point 7) each line's replay WITH its lights for the speaker and the
   idle reminders (C.fx), and (points 5 / 6) the numbers lit as a «X में से Y» line says them (data.cues.ab_<role>) */
/* (round 39: "in t1, for context we added story, but there is no visuals, only text present there, I want to present it visually, we
   can show toy's shop, to make it more better, with proper animation, and no need text other than numbers there") T1's story as a
   picture: a toy shop, drawn in CSS (style.css .ts-*) until Codex's pictures (codex.md: ts_shop, ts_bag, ts_teddy / ball / block /
   car) are in ASSET_SIZES. Its numbers are its only text. (round 40: "I want image in full screen (full rectangular area) and smooth
   animation/transition also the scene should not be cluttered so make it in a good way") the scene fills the card's whole inside;
   it holds a calm sky, one hill, the pavement, one shop (its sign carries only the number), 18 bigger toys on 3 shelves, and the
   bag. Everything moves by transform and opacity only, on soft easings. The page plays it in step with the story's sentences:
   open - the scene fades in and settles, the shop rises, the awning unrolls, the sign comes down;
   fill - «दो सौ छियासी खिलौने थे»: the toys come onto the shelves one by one and the first number comes up on the sign;
   bagIn - «उनमें से …»: a shopping bag glides in;
   sell - «एक सौ बावन खिलौने बिक गए»: the bag's label shows the second number and the toys sold (N b / a of them, from the right of
          each shelf) arc over, one after another, and drop into it;
   ask - «अब कितने खिलौने बचे?»: the toys left hop, and a "?" asks;
   out(to, land) - «आइए, इसे घटाते हैं।»: each digit of the two numbers glides down into its own box of the sum (land(r) as a
          row's digits come in) while the scene fades away.
   Each step first brings the one before to its end (a line's cues can come close together: no audio, a short clip); finish() leaves
   it all done. make(par, o): o = { x, y, w, h, a, b, sc }, the scene w x h at (x, y) in par's px (par at the stage's 0, 0).
   (round 45, point 3: "we need to show the number of toys in a way that feels they are too many without making it look clutterd as
   currently the toys are countable so it might create confusion for kid, also only number will highlight on the shop and that cart
   (bag), no need of extra box on number") the shelves are stocked full - one kind of toy to a shelf (teddies, balls, cars in front of
   blocks), two rows deep (the back row smaller, a little shaded, between the front ones): about 90 toys, too many to count, in tidy
   rows. fill: they come on in one sweep from the left; sell: the right half of every shelf (N b / a of each row) streams into the
   bag. The numbers stand on the sign and on the bag themselves - no plate, no label, no box when lit: lit, the digits turn yellow
   and glow */
const TOYSHOP = (function(){
  const K = PVK, { px, add } = K;
  const G = ()=> typeof gsap !== "undefined" && !K.reduce();
  /* a shelf's two rows: the toys' height h (the drawing's 52 px x ts), the step between their left edges, the back row lifted */
  const FRONT = { h: 60, step: 36 }, BACK = { h: 50, step: 32, lift: 11 };
  const SHELF_KIND = [["teddy", "teddy"], ["ball", "ball"], ["car", "block"]];   // [front, back] per shelf, top to bottom
  const TINT = { teddy: ["#C98A4B", "#E0A262"], ball: ["#FF5A5A", "#4C8DFF", "#2BB673"], block: ["#4C8DFF", "#9B6BFF", "#FF9F1C", "#2BB673"], car: ["#FF5A5A", "#4C8DFF", "#FFB300"] };
  const PARTS = { teddy: ["e1", "e2", "hd", "bd"], ball: ["b"], block: ["k"], car: ["cc", "cb", "w1", "w2"] };
  /* a toy: the outer box (what moves) at its shown size, the drawing inside it at ts times 46 x 52 (a car 52 x 52) */
  const toy = (par, kind, c, ts)=>{ const w0 = kind === "car" ? 52 : 46, e = add(par, "div", "ts-toy ts-" + kind,
      "width:" + px(Math.round(w0 * ts)) + ";height:" + px(Math.round(52 * ts)) + ";--ts:" + ts);
    const tb = add(e, "div", "ts-tb"); tb.style.setProperty("--c", c);
    const art = codexArt("ts_" + kind);
    tb.innerHTML = art ? '<img src="' + art + '" alt="" draggable="false">' : PARTS[kind].map(q => '<i class="' + q + '"></i>').join("");
    e._w = Math.round(w0 * ts); e._h = Math.round(52 * ts); return e; };
  /* the scene's plan (its px; Swiftie stands in its bottom-left corner, about x < 160, y > 450, so all of it keeps to her right):
     the pavement from y GY; the shop 640 x 470 standing on it at x SX; its window's inside (66, 182) in the shop, 508 x 260, three
     even rows of PER places: the toys stand FLOOR px down it (two shelves, SHELF, and the window's own frame under the third); the
     bag 170 x 190 at (BX, BY), the toys dropping into it at MOUTH (where a toy's foot goes); the "?" (QX, QY) in the middle of what
     the sold toys leave empty (the right half of the shelves) */
  const GY = 500, SX = 230, SY = GY - 470, WX = SX + 66, WY = SY + 182, WW = 508, SHELF = [75, 167], FLOOR = [75, 167, 260];
  const BX = 955, BY = GY + 14 - 190, MOUTH = { x: BX + 85, y: BY + 62 }, QX = WX + Math.round(WW * .75), QY = WY + 130;
  function make(par, o){
    const root = add(par, "div", "ts-scene", "left:" + px(o.x) + ";top:" + px(o.y) + ";width:" + px(o.w) + ";height:" + px(o.h));
    add(root, "i", "ts-cloud", "left:70px;top:56px;width:150px"); add(root, "i", "ts-cloud", "left:980px;top:44px;width:124px;animation-delay:-7s");
    add(root, "i", "ts-hill", "top:" + px(GY - 172)); add(root, "i", "ts-ground", "top:" + px(GY));
    const shop = add(root, "div", "ts-shop", "left:" + px(SX) + ";top:" + px(SY)), art = codexArt("ts_shop");
    if(art){ shop.classList.add("ts-art"); shop.style.backgroundImage = 'url("' + art + '")'; }
    add(shop, "i", "ts-wall"); const awn = add(shop, "i", "ts-awn"), win = add(shop, "div", "ts-win"), sign = add(shop, "div", "ts-sign");
    SHELF.forEach(y => add(win, "i", "ts-shelf", "top:" + px(y)));
    const A = add(add(sign, "div", "ts-plate"), "b", "ts-num");
    const digits = (el, n)=>{ el.innerHTML = String(n).split("").map(c => "<i>" + c + "</i>").join(""); };   // (one <i> a digit: each flies to its box)
    /* the toys: in the scene itself (not the window), so they can fly out to the bag. Each shelf: its back row first (under), then
       its front row; each row as many as fit across the window at its step, centred. A row's sold ones: its right N b / a */
    const toys = [], sold = [], left = [], share = Math.max(.1, Math.min(.9, o.b / o.a));
    SHELF_KIND.forEach((kinds, r)=>{
      [[BACK, kinds[1], 1], [FRONT, kinds[0], 0]].forEach(([R, kind, back])=>{
        const ts = R.h / 52, w = Math.round((kind === "car" ? 52 : 46) * ts), n = Math.floor((WW - 12 - w) / R.step) + 1;
        const x0 = WX + (WW - ((n - 1) * R.step + w)) / 2 + (back ? R.step / 2 - 2 : 0), tints = TINT[kind], cut = n - Math.round(n * share);
        for(let i = 0; i < n; i++){ const e = toy(root, kind, tints[(i + r) % tints.length], ts);
          if(back){ e.classList.add("ts-back"); if(x0 + i * R.step + w > WX + WW - 4) { e.remove(); continue; } }
          const x = Math.round(x0 + i * R.step), y = WY + FLOOR[r] - e._h - (back ? R.lift : 0);
          e.style.left = px(x); e.style.top = px(y); e._x = x; e._y = y; e._r = r; e._i = i; e._b = back; toys.push(e);
          (i >= cut ? sold : left).push(e); } }); });
    /* the stream to the bag: the nearest first (the right ends), the front row a beat before the back one */
    sold.sort((p, q)=> (q._x + (q._b ? 0 : 6)) - (p._x + (p._b ? 0 : 6)));
    const bag = add(root, "div", "ts-bag", "left:" + px(BX) + ";top:" + px(BY)), bart = codexArt("ts_bag");
    bag.innerHTML = bart ? '<img src="' + bart + '" alt="" draggable="false">' : '<i class="h"></i><i class="bb"></i>';
    const B = add(add(bag, "div", "ts-label"), "b", "ts-num");
    const q = add(root, "div", "ts-q", "left:" + px(QX - 52) + ";top:" + px(QY - 52)); q.textContent = "?";
    let tls = [], flies = [], landed = {}, outP = null, hush = false;
    /* (round 53, the user: "I need sfx when toys appears and when removed") the toys' sounds ride their timelines - none when a
       timeline is run to its end at once (fin) or the scene is gone */
    const sfx = (n, v)=>{ if(hush || !root.isConnected) return; try{ playSfxFile(n, v); }catch(e){} };
    const fin = ()=>{ const t = tls; tls = []; hush = true; t.forEach(x =>{ try{ x.progress(1); }catch(e){} }); hush = false; };
    const run = t =>{ tls.push(t); return t; };
    const S = { root, sold, left };
    S.lit = (r, on)=> (r === "a" ? A : B).classList.toggle("on", on !== false);
    S.open = ()=>{ fin(); root.style.opacity = "1";
      if(G()) run(gsap.timeline()
        .fromTo(root, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: .9, ease: "power2.out" })
        .from(shop, { y: 36, opacity: 0, duration: .8, ease: "power3.out" }, .15)
        .fromTo(awn, { scaleY: 0 }, { scaleY: 1, duration: .6, ease: "power2.out" }, .5)
        .from(sign, { y: -36, opacity: 0, rotation: -4, duration: .8, ease: "back.out(1.4)" }, .62)); };
    /* (round 45) one sweep across the shelves from the left - every shelf at once - about a second for all of them */
    /* (round 53) the toys come in to a patter of soft pops, 7 in the sweep's second, in step with it (was one faint bloop) */
    S.fill = ()=>{ fin(); toys.forEach(e => e.style.visibility = "visible"); digits(A, o.a);
      if(!G()){ sfx("tt_bubble_pop", .32); return; }
      const t = gsap.timeline()
        .from(toys.slice().sort((p, q)=> p._x - q._x), { opacity: 0, scale: .5, y: -14, duration: .45, ease: "back.out(1.5)", stagger: { amount: 1 } })
        .from(A, { opacity: 0, scale: .6, duration: .55, ease: "back.out(1.8)" }, 0);
      for(let i = 0; i < 7; i++) t.call(()=> sfx("tt_bubble_pop", i % 2 ? .24 : .3), null, .05 + i * .15);
      run(t); };
    S.bagIn = ()=>{ fin(); bag.style.visibility = "visible"; try{ PVSFX.move(); }catch(e){}
      if(G()) run(gsap.timeline()
        .from(bag, { x: 260, opacity: 0, rotation: 6, duration: .85, ease: "power3.out" })
        .fromTo(bag, { scaleY: .95, scaleX: 1.03 }, { scaleY: 1, scaleX: 1, duration: .4, ease: "power2.out", immediateRender: false }, .7)); };
    /* each toy flies on an arc: across at an even pace, up then down (y on its own easings), turning a little, and goes into the
       bag (behind its front, fading) - one after another, the last in well before «अब कितने …» */
    S.sell = ()=>{ fin(); bag.style.visibility = "visible"; digits(B, o.b);
      if(!G()){ sold.forEach(e => e.style.opacity = "0"); sfx("tt_tray_fly", .5); return; }
      /* (round 45) a stream: about half the shop's toys, 0.03 s apart, each on its arc - the bag gives a little every 6th */
      const t = gsap.timeline(), D = .7, gap = .03;
      t.from(B, { opacity: 0, scale: .6, duration: .5, ease: "back.out(1.8)" }, 0);
      /* (round 53) the toys going: the lesson's fly sound as the stream lifts off and again half-way, a soft plop at each give of the bag */
      t.call(()=> sfx("tt_tray_fly", .5), null, .3).call(()=> sfx("tt_tray_fly", .4), null, .3 + sold.length * gap / 2);
      sold.forEach((e, i)=>{ const dx = MOUTH.x - (e._x + e._w / 2), dy = MOUTH.y - (e._y + e._h), at = .3 + i * gap, up = Math.min(0, dy) - 60 - (i % 3) * 10;
        t.to(e, { x: dx, duration: D, ease: "power1.inOut" }, at)
         .to(e, { y: up, duration: D * .45, ease: "power2.out" }, at)
         .to(e, { y: dy, duration: D * .55, ease: "power2.in" }, at + D * .45)
         .to(e, { rotation: i % 2 ? 12 : -12, scale: .55, duration: D, ease: "sine.inOut" }, at)
         .to(e, { opacity: 0, duration: .14, ease: "power1.in" }, at + D - .1);
        if(i % 6 === 5 || i === sold.length - 1){ t.fromTo(bag, { scaleY: .965, scaleX: 1.02 }, { scaleY: 1, scaleX: 1, duration: .22, ease: "power2.out", immediateRender: false }, at + D - .04);
          t.call(()=> sfx("sfx_block", .3), null, at + D - .04); } });
      run(t); };
    /* (round 52, the Lead, T1: "When the VO says «आइए, पता करते हैं।» Highlight the complete equation 286 − 152 = ?") the sign's number,
       the bag's and the "?" light together where they stand (the user: "Do not change the position of any text in T1") */
    S.hl = ()=>{ A.classList.add("on"); B.classList.add("on"); q.style.opacity = "1"; q.classList.add("on"); };
    S.ask = ()=>{ fin(); q.style.opacity = "1"; try{ PVSFX.appear(); }catch(e){}
      if(!G()){ q.classList.add("in"); return; }
      run(gsap.timeline()
        .fromTo(q, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .55, ease: "back.out(1.7)", onComplete: ()=> q.classList.add("in") }, 0)
        .to(left.slice().sort((p, q)=> p._x - q._x), { y: -12, duration: .22, ease: "power2.out", yoyo: true, repeat: 1, stagger: { amount: .5 } }, .1)); };
    /* to: { a: [...], b: [...] } - the sum's digits (its rows' .pvs-v, in order) that the shop's digits go to; land(r) shows a row.
       Each digit glides by transform (x, y, scale) from the shop to the middle of its own digit, at that digit's size; its row is
       shown (its boxes pop in round the digits) a little before they arrive, and the flying digits fade on the shown ones - while
       the scene fades out under them */
    S.out = (to, land)=>{ if(outP) return outP; fin();
      const one = r =>{ if(landed[r]) return; landed[r] = true; try{ land(r); }catch(e){ console.error(e); } };
      if(!G()){ one("a"); one("b"); root.remove(); return outP = Promise.resolve(); }
      const D = .95;
      outP = new Promise(res =>{
        let n = 0; const done = ()=>{ if(++n === 2) res(); };
        [["a", A], ["b", B]].forEach(([r, el], i)=>{
          const src = [...el.querySelectorAll("i")], dst = to[r] || [], fs = parseFloat(getComputedStyle(el).fontSize) || 50, at = i * .16;
          if(!src.length || src.length !== dst.length){ el.style.visibility = "hidden"; gsap.delayedCall(at + D, ()=>{ one(r); done(); }); return; }
          const tl = gsap.timeline({ delay: at, onComplete: done });
          src.forEach((sEl, j)=>{
            const c = K.centre(sEl, o.sc), e = K.centre(dst[j], o.sc), tf = parseFloat(getComputedStyle(dst[j]).fontSize) || fs;
            const f = add(par, "b", "ts-fly ts-fly-from"); f.textContent = sEl.textContent; f.style.fontSize = px(fs); f.style.left = px(c.x); f.style.top = px(c.y); flies.push(f);
            if(r === "b") f.style.setProperty("--tse", "#6A3A12");
            gsap.set(f, { xPercent: -50, yPercent: -50 });
            tl.call(()=> f.classList.remove("ts-fly-from"), null, j * .05 + .08)   // (round 45: white with its edge -> the sum's navy, on the way)
              .to(f, { x: e.x - c.x, y: e.y - c.y, scale: tf / fs, duration: D, ease: "power3.inOut" }, j * .05)
              .to(f, { opacity: 0, duration: .3, ease: "power1.out" }, j * .05 + D); });
          el.style.visibility = "hidden";
          tl.call(()=> one(r), null, D * .72); });
        gsap.to(root, { opacity: 0, duration: .8, delay: .1, ease: "power1.inOut" });
      });
      return outP; };
    S.finish = ()=>{ fin(); flies.forEach(f => f.remove()); flies = []; if(typeof gsap !== "undefined") gsap.killTweensOf(root); root.remove(); };
    return S;
  }
  return { make };
})();

function HTOS_lines(C, CU, W, T){
  const L = { last: null };
  /* «X में से Y …»: X lights, then Y; Y goes dark once it has been said (round 3, point 2: "386 me se 152 ghatane pe… the 152
     remain highlighted") - and when X is a place («छह इकाइयों में से …») its X blocks pulse until Y comes (round 3, point 3) */
  L.ab = role =>{ const c = CU["ab_" + C.right(role)] || CU["ab_" + role]; if(!c || !W) return []; const [ta, tb, col, te, tz] = c;
    const on = (r, v)=> col === "n" ? W.lit(r, v) : W.litD(r, col, v), blk = T && col !== "n" && T.M.list[col].length;
    const off = Math.min(.985, (te != null ? te : .955) + .03);
    const out = [[ta, ()=>{ on("a", true); if(blk) T.lx(col, true); }], [tb, ()=>{ on("a", false); on("b", true); if(blk) T.lx(col, false); }],
                 [off, ()=>{ on("a", false); on("b", false); if(blk) T.lx(col, false); }]];
    /* (round 4, points 3 / 8) «… घटाने पर Z बचे»: the answer lights as Z is said */
    if(tz != null) out.push([tz, ()=> W.lit("q", true)], [.985, ()=> W.lit("q", false)]);
    return out; };
  /* data.cues.lit_<role>: [[from, to, target], ...] - a number / digit (W.mk) or a table column ("col.t") lit while words are said */
  L.lit = role =>{ const c = CU["lit_" + C.right(role)] || CU["lit_" + role]; if(!c) return [];
    const one = (tg, v)=>{ if(tg.startsWith("col.")){ if(T){ const k = tg.slice(4); T.light(k, v); if(v) T.beat(k, k === "o" ? 60 : 90); } } else if(W) W.mk(tg, v); };
    return c.flatMap(([a, b, tg])=> [[a, ()=> one(tg, true)], [Math.min(.985, b + .04), ()=> one(tg, false)]]); };
  /* (round 3, point 8) a line that answers a wrong tap («अभी इसकी ज़रूरत नहीं …») is not the page's instruction: the idle
     reminder / speaker keep the last instruction */
  const NOLAST = /^(nope)$/;
  /* lights: cues that only light (safe to play again); acts: the page's one-time steps */
  /* o: C.cue's options - (round 21) PV_IDLE from an idle reminder: the line from its last sentence */
  L.cue = (role, lights, acts, o)=>{ lights = (lights || []).concat(L.ab(role), L.lit(role));
    if(C.has(role) && !NOLAST.test(role)){ L.last = role; const lt = lights.slice(); HTO.fx(C, role, q => C.cue(role, lt, q).finally(()=>{ if(W) W.unlit(); if(T && T.active) T.light(T.active, true); })); }
    return C.cue(role, lights.concat(acts || []), o); };
  L.say = (role, o)=> L.cue(role, [], [], o);
  L.sayIf = role => C.has(role) ? L.say(role) : Promise.resolve();
  L.cueIf = (role, lights, acts)=> C.has(role) ? L.cue(role, lights, acts) : Promise.resolve().then(()=> (lights || []).concat(acts || []).forEach(c =>{ try{ c[1](); }catch(e){ console.error(e); } }));
  L.replay = o =>{ const r = L.last; if(!r) return null; const f = C.fx && C.fx[r]; return f ? f(o) : C.cue(r, [], o); };
  return L;
}

PVModules.HTO_VSUB = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = HTO.scene(host), C = K.ctx(slide, sc), P = HTOS.plan(d.a, d.b), KINDS = HTO.KINDS;
    const tut = !!host.closest(".tut-card");
    const mode = d.mode || (slide.phase === "tutorial" ? "tut" : slide.phase === "guided" ? "guided" : "practice");
    const build = d.build || false, hands = d.hand || [], CU = d.cues || {};
    const answer = mode === "tut" ? "say" : (d.answer || (mode === "guided" ? "mcq" : "type"));
    state.ownsAudio = true; state.locked = false; setNavActive(false); pvReplay(C);
    if(tut) setSwMood("teach"); else { $("navBtn").style.display = "none"; setSwMood("point"); }
    const safe = p => Promise.resolve(p).catch(e =>{ if(e !== C.STOP) console.error(e); });
    const at = (role, i, fb)=>{ const c = CU[role]; return c && c[i] != null ? c[i] : fb; };

    /* ---------- the layout (see [pv hto vsub v4]): the phases this page goes through ---------- */
    /* (round 5, point 1: "In t3, the numbers looks small, make it bigger") a tutorial's written sum is never under 56 px digits -
       T3's wide table (12 tens) had left it at 40; the table gives up the height */
    const A = tut ? HTOS.AREA.tutFull : HTOS.AREA.main;
    const phases = mode === "practice" ? ["B"] : build ? ["A0", "A", "B"] : ["A0", "B"];
    const BOT = !!d.bot && !tut, right = answer === "mcq" ? "mcq" : answer === "type" ? "pad" : null;   // (round 3, point 6)
    /* (round 32, point 2) the tutorials: the sum on the left of the table (layoutSide) */
    /* (round 37, point 4) the tutorials' one table frame: T1's (the first tutorial page of the card) */
    const T1 = tut ? (CARD.slides.find(x => x.type === "HTO_VSUB" && x.data && x.data.mode === "tut") || slide).data : null;
    const L = BOT ? HTOS.layoutBot(P, A, { right, closedA: !!build }) : tut ? HTOS.layoutSide(P, A, { phases, F: 58, endY: HTOS.AREA.tut.y1, ref: HTOS.plan(T1.a, T1.b) })
            : HTOS.layout(P, A, { phases, right, Fmax: 60, Fmin: 40 }), PH = L.ph;
    const GB = BOT && mode === "guided";   // (round 20, point 8: G1-G3 - the bot and the whole sum from the start)
    const Wd = HTO.group(sc), TG = HTO.group(Wd); Wd.style.zIndex = "0"; TG.style.transformOrigin = "0 0";
    const T = HTOS.table(TG, P, L, sc), M = T.M;
    const BT = BOT ? HTOS.bot(Wd, L.bot, String(P.a - P.b).length) : null; if(BT) BT.place(L.bx, L.by);
    const W = HTOS.written(Wd, P, { x: PH.B.sum.x, ys: PH.B.sum.ys, F: L.F, plain: mode === "tut" }); if(BT) BT.ride = W.all();   // (round 5: the sum shakes with the bot; round 31: T1-T3 start navy)
    const V = HTOS_lines(C, CU, W, T), cue = V.cue, say = V.say, sayIf = V.sayIf, cueIf = V.cueIf, replay = V.replay;
    const S = build ? HTO.sources(Wd, KINDS, HTOS.BAR_H, { split: true }) : null;   // (round 25) one [block +] box per column
    const pad = answer === "type" ? HTOS.keypad(Wd) : null;
    /* a phase: the table glides (and on the bot pages grows / shrinks - Q.table.k), the first number goes where the phase has it */
    const tgK = ()=> parseFloat(TG.style.scale || "1");
    const go = (ph, ms)=>{ const Q = PH[ph], mv = [], k0 = tgK(), k1 = Q.table.k || 1;
      mv.push(ms ? K.glide(TG, Q.table, ms, false) : (K.setXY(TG, Q.table.x, Q.table.y), null));
      if(Math.abs(k1 - k0) > .002){ if(ms && !K.reduce()) TG.animate([{ scale: String(k0) }, { scale: String(k1) }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)" }); TG.style.scale = String(k1); }
      /* (point 6) the first number's way from above the table to below it goes BEHIND the table - never over its blocks; on the
         bot pages it flies (over everything) into the bot's screen */
      const under = !BOT && ms && !Q.num && W.a._y + W.bh / 2 < Q.table.y + 1;
      if(under) W.a.style.zIndex = "-1"; else if(BOT && ms && !Q.num) W.a.style.zIndex = "30";
      mv.push((Q.num ? W.aTo(Q.num.x, Q.num.y, ms) : W.aTo(PH.B.sum.x, PH.B.sum.ys[0], ms)).then(()=>{ W.a.style.zIndex = ""; }));
      if(BT && Q.bot) mv.push(BT.show());
      if(ms){ try{ PVSFX.move(); }catch(e){} } return Promise.all(mv).catch(()=>{}); };
    const first = GB ? (build ? "BP" : "B") : phases[0]; go(first, 0);
    /* (round 25: the user, after File1's G2 and T3 - "do the same in file2 as well where we have buttons") each box under its
       column's middle (the table's layer may be scaled on the bot pages - Q.table.k), the row where the one bar stood */
    if(S){ const Q = GB ? PH.BP : PH.A, k = Q.table.k || 1; HTO.placeBoxes(S, x => Q.table.x + M.cx(x) * k, Q.plus.y); }
    if(pad) pad.place((PH.K || PH.B).right);
    HTOS.intro(Wd, A, PH[first].top);
    const toLocal = el =>{ const c = K.centre(el, sc), k = tgK(); return { x: (c.x - TG._x) / k, y: (c.y - TG._y) / k }; };
    [T.el].concat(W.all()).forEach(e => e.classList.add("pv-hide"));
    const showTable = ()=> K.showTable({ el: T.el });
    const showWritten = row =>{ K.show(W[row]); if(row === "b"){ K.show(W.minus); W.b.classList.remove("pvs-dim"); } };
    const showRest = ()=>{ K.show(W.line); K.show(W.q); };
    /* a line that names the three places: each column lights as it is said (File1: its blocks and its head) and its digit in
       the rows named turns yellow (File6); blocks: false - the head only (the second number has no blocks) */
    const placeCues = (at3, rows, blocks)=>{ const out = [];
      KINDS.forEach((k, i)=>{ if(at3[i] == null) return; out.push([at3[i], ()=>{ KINDS.forEach(x =>{ const on = x === k;
          if(blocks !== false && T.live(x).length) T.light(x, on); else { const h = M.th(x); if(h) h.classList.toggle("hl", on); }
          rows.forEach(r => W.litD(r, x, on)); }); M.beatHead(k); }]); });
      const endAt = Math.min(.985, Math.max(...at3.filter(v => v != null)) + .16);
      out.push([endAt, ()=> KINDS.forEach(x =>{ T.light(x, false); rows.forEach(r => W.litD(r, x, false)); })]);
      return out; };

    let wrongs = 0;
    const miss = async ()=>{ wrongs++; C.late = true;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrongs, score: 0 }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
      try{ sfxWrongSoft(); }catch(e){} if(BT) BT.err(); setSwMood("tryagain"); await C.wait(450); };
    const solved = first => GameBus.emit("hto_sub_solved", { slide_id: slide.id, phase: slide.phase, value: !!first, first_try: !!first,
      regroups: P.steps.filter(s => s.lend).length, latency_ms: Date.now() - state.slideStart });

    /* ---------- BUILD (the + box only now - point 4: the table and its number move up for it, back after) ---------- */
    const plusIn = async ()=>{ await go(GB ? "BP" : "A", 480); S.bars.forEach(b => K.show(b)); KINDS.forEach(k => S[k].classList.add("off")); try{ PVSFX.appear(); }catch(e){} await C.wait(320); };
    const plusOut = async ()=>{ S.bars.forEach(b => b.classList.add("pv-gone")); stopNudge(); await C.wait(320); await go(GB ? "B" : "A0", GB ? 560 : 480); };
    /* Swiftee's hand presses each + as many times as the digit, in step with its line */
    async function handBuild(){
      const Hd = K.hand(sc);
      for(const k of KINDS){ if(!P.A[k]) continue;
        S[k].classList.remove("off"); S[k].classList.add("pulse"); T.light(k);
        let pressing = null;
        const press = ()=>{ pressing = pressing || (async ()=>{
          for(let j = 0; j < P.A[k]; j++){
            if(j === 0) await Hd.tap(K.centre(S[k].dot, sc));
            else { Hd.el.classList.add("press"); await K.wait(110); Hd.el.classList.remove("press"); await K.wait(70); }
            C.guard(); try{ PVSFX.plus(); }catch(e){}
            T.addHere(k); await K.wait(k === "o" ? 150 : 190); }
          await K.wait(320); })(); };
        if(C.has("build_" + k)) await cue("build_" + k, [], [[at("build_" + k, 0, .15), press]]); else press();
        if(pressing) await pressing; C.guard();
        S[k].classList.remove("pulse"); S[k].classList.add("off"); T.calm(k);
      }
      Hd.off(); setTimeout(()=> Hd.el.remove(), 400);
    }
    /* the child presses the + buttons: सैकड़ा first, then दहाई, then इकाई; one block a tap */
    function childBuild(){
      return new Promise(res =>{
        const cnt = k => M.list[k].length, next = ()=> KINDS.find(k => cnt(k) < P.A[k]) || null;
        let fin = false, lockT = 0;
        /* (round 37, points 5 / 8: "for inactivity VO while adding blocks should be «ikai/dahai/saikra bnaiye»") the reminder names the
           column the next block goes in - «सैकड़ा / दहाई / इकाई बनाइए।» (data audio mk_h / mk_t / mk_o) - its + box pulsing with it */
        const mk = o =>{ const k = next(); if(!k) return null; S[k].classList.remove("pulse"); void S[k].offsetWidth; S[k].classList.add("pulse");
          return C.has("mk_" + k) ? C.cue("mk_" + k, [], o) : replay(o); };
        const I = HTOS_idle(C, { line: mk, at: ()=>{ const k = next(); return k && S[k].dot; } });
        HTO.waiting(C, ()=> !fin, ()=> I.busy);
        const sync = ()=>{ const nx = next(); KINDS.forEach(k =>{ S[k].classList.toggle("off", k !== nx); S[k].classList.toggle("pulse", k === nx); T.light(k, k === nx); }); };
        KINDS.forEach(k => S[k].onclick = ()=>{
          if(!C.alive() || fin || I.busy || k !== next() || !HTO.quiet() || lockT > performance.now()) return;
          lockT = performance.now() + 160; stopNudge(); try{ PVSFX.plus(); }catch(e){}
          T.addHere(k);
          GameBus.emit("pv_block_added", { slide_id: slide.id, kind: k, count: cnt(k) });
          sync();
          if(!next()){ fin = true; I.stop(); KINDS.forEach(x => T.calm(x)); setTimeout(res, 620); return; }
          I.arm(); });
        sync(); placeNudge(S[next()].dot); I.start();
      });
    }

    /* ---------- REGROUP: the child taps a block of the next column; THAT block comes over and breaks ---------- */
    /* now (round 37, point 5: "for carry show the hand nudge on the blocks that needs to be transferred to next column"): T2 / T3 - the
       hand on that block with every idle reminder, the 1st too */
    function childOpen(st, now){
      return new Promise(res =>{
        let fin = false;
        const I = HTOS_idle(C, { line: replay, at: ()=> T.live(st.from).slice(-1)[0], now: !!now });
        HTO.waiting(C, ()=> !fin, ()=> I.busy);
        T.active = st.from; T.light(st.from, true);
        const Z = T.zones(st.from, b =>{ if(!C.alive() || fin || I.busy || !HTO.quiet()) return;
          fin = true; I.stop(); Z.off(); try{ PVSFX.tap(); }catch(e){}
          T.active = null; T.calm(st.from);
          safe((async ()=>{ await T.open(st.from, b); C.guard(); await W.exchange(st); C.guard(); st._opened = true; await C.wait(200);
            GameBus.emit("hto_regroup", { slide_id: slide.id, from: st.from, to: st.k }); res(); })()); });
        const b = T.live(st.from).slice(-1)[0]; if(b) placeNudge(b);
        I.start();
      });
    }

    /* (round 45, point 4: "for removing the blocks from g3 to last page … I want user can tap ny other blocks also, but only required
       column's blocks will pulse … in first two wrong tap of block, the blocks will wiggle, in 3rd wrong attempt the VO will play
       «ikai/dahai/saikra hataiye» (which is currently play in case of inactivity)"; the user's answers: the tapped block wiggles; after
       the 3rd the other columns take no more taps, as before; corrected the same day: in a borrowing the column to borrow from is
       the one to tap - its block comes over and breaks - and on the 3rd wrong tap it comes over by itself)
       d.anyBlock (G3, P1-P3): tap layers on every column but k - a tap on one of their blocks is a wrong one. 1st / 2nd: that block
       wiggles, the soft wrong sound, Swiftie's try-again face; 3rd: the reminder (replay(PV_IDLE) - the idle reminder's own line),
       those layers go, then after3() (a break step: the block comes over by itself). The count is the step's own. live(): the step
       is still on */
    function wrongZones(k, I, live, after3, skip){
      let n = 0, lockT = 0; const zs = {};
      const off = ()=>{ Object.keys(zs).forEach(x =>{ zs[x].off(); delete zs[x]; }); };
      const wrong = b => safe((async ()=>{
        if(n >= 3 || !C.alive() || !live() || I.busy || lockT > performance.now() || !HTO.quiet() || b._gone) return;
        lockT = performance.now() + 400; stopNudge(); n++;
        K.shake(b, 9); try{ sfxWrongSoft(); }catch(e){} setSwMood("tryagain");
        GameBus.emit("pv_block_wrong", { slide_id: slide.id, want: k, attempt: n });
        if(n < 3){ setTimeout(()=>{ if(C.alive() && !isPlaying) setSwMood("point"); }, 900); I.arm(); return; }
        I.busy = true; off(); await C.wait(420); C.guard();
        await replay(PV_IDLE); C.guard(); setSwMood("point");
        if(after3) await after3(); C.guard();
        I.busy = false; I.arm(); })());
      KINDS.forEach(x =>{ if(x !== k && !(skip || []).includes(x)) zs[x] = T.zones(x, wrong); });
      return { off, hit: wrong, get n(){ return n; } };
    }
    /* (round 45, point 4; corrected the same day - user: "in p3, when we have to take borrow from hundred then why hand nudge appears
       on the tens block, we must bring from hudnred so hand nudge will be on the hundred blocks") a break step on an anyBlock page
       (G3, P3 - after «… दहाइयों में बदलिए»): as childOpen - st.from (the column to borrow from) pulses, the hand on its last block, a
       tap on one of its blocks brings it over and breaks it - and a tap on any other column is a wrong one (wrongZones); the 3rd
       brings the block over by itself */
    function childOpenAny(st){
      return new Promise(res =>{
        const f = st.from; let fin = false, Z = null, WZ = null;
        const I = HTOS_idle(C, { line: replay, at: ()=> T.live(f).slice(-1)[0] });
        HTO.waiting(C, ()=> !fin, ()=> I.busy);
        T.active = f; T.light(f, true);
        const open = async pick =>{ if(fin) return; fin = true; I.stop(); if(Z) Z.off(); if(WZ) WZ.off(); T.active = null; T.calm(f);
          await T.open(f, pick || T.live(f).slice(-1)[0]); C.guard(); await W.exchange(st); C.guard(); st._opened = true; await C.wait(200);
          GameBus.emit("hto_regroup", { slide_id: slide.id, from: f, to: st.k }); res(); };
        Z = T.zones(f, b =>{ if(!C.alive() || fin || I.busy || !HTO.quiet()) return; stopNudge(); try{ PVSFX.tap(); }catch(e){} safe(open(b)); });
        WZ = wrongZones(f, I, ()=> !fin, ()=> open());
        const b = T.live(f).slice(-1)[0]; if(b) placeNudge(b);
        I.start();
      });
    }

    /* ---------- TAKE AWAY ---------- */
    async function handRemove(st){
      const Hd = K.hand(sc);
      for(let j = 0; j < st.bot; j++){ const b = T.live(st.k).slice(-1)[0]; if(!b) break;
        await Hd.tap(K.centre(b, sc)); C.guard(); T.take(b); if(j === st.bot - 1) T.calm(st.k);   // (round 3, point 2: no pulse after the last)
        GameBus.emit("pv_block_removed", { slide_id: slide.id, kind: st.k, count: j + 1 });
        if(d.count) await C.sayNum(j + 1); else await C.wait(380); }
      Hd.off(); setTimeout(()=> Hd.el.remove(), 400); await C.wait(250);
    }
    /* (round 20, point 5, T1: «पहले इकाइयाँ घटाते हैं, छह में से दो इकाइयाँ हटाते हैं, एक, दो।») the hand takes a block on each
       counted word of the line itself (data.cues.taps_<k>: when each move starts) - no counting clips */
    async function handRemoveOn(st){
      const Hd = K.hand(sc), ts = CU["taps_" + st.k] || []; let chain = Promise.resolve(), n = 0;
      const one = ()=>{ chain = chain.then(async ()=>{ const b = T.live(st.k).slice(-1)[0]; if(!b || !C.alive() || n >= st.bot) return;
          await Hd.tap(K.centre(b, sc)); if(!C.alive()) return; T.take(b); n++; if(n >= st.bot) T.calm(st.k);
          GameBus.emit("pv_block_removed", { slide_id: slide.id, kind: st.k, count: n }); }); };
      await cue("rm_" + st.k, [], ts.slice(0, st.bot).map(t => [t, one]));
      await chain; C.guard();
      while(n < st.bot && C.alive()){ const was = n; one(); await chain; if(n === was) break; }   // (any beat the line did not reach)
      Hd.off(); setTimeout(()=> Hd.el.remove(), 400); await C.wait(250);
    }
    /* the blocks a column gives up: its last st.bot (the hand points at the last) */
    const targets = st => T.live(st.k).slice(-st.bot).reverse();
    /* the child takes st.bot blocks away - a tap on a block takes THAT block, one per tap (point 12); after the last the column
       takes no more taps. opt.count: each counted aloud. opt.self (practice): a needed exchange is the child's to see - a
       take-away tried first is caught (amber + «एक दहाई के बंडल को इधर लाइए।»), a tap on a block of the next column brings it */
    function removeCol(st, opt){
      return new Promise(res =>{
        const k = st.k, ANY = !!d.anyBlock; let taken = 0, lent = !(opt.self && st.lend && !st._opened), fin = false, lockT = 0, Z = null, ZL = null, WZ = null, needSaid = false;
        /* (round 52, the Lead, G1 / G2 / G4 / G5, notes 2-5: "a Check button should become active below that column … as soon as the
           child removes at least one block") d.check (G1-G6): the child takes as many of the column's blocks as they like and taps the
           Check button under it. Right: the step is done. Wrong: the blocks of that try come back, the button goes, the hint (G1: the
           SME's short line wa_<k>; G2-G6: the step's own line again - the user's answer), then any of the column's blocks take taps,
           as many as are to be taken, and the step ends as the last is taken (retry; round 53, the user: "the user should be able to
           remove any blocks, not specific one but after fixed number of removal the tapping on blocks will be disabled"). A column with none to take (G2 / G5 hundreds): the button is live from
           the start - with some taken, the zero line (zw_<k>), the blocks back, the step over. tryTaken: this try's blocks */
        const CK = !!d.check, zero = CK && !st.bot; let retry = false, tryTaken = [], chk = null;
        /* (round 20, point 6, T2: "Only the required blocks are tappable") d.only: just the blocks to take away pulse and take taps */
        T.only = d.only && !opt.self ? { k, list: targets(st) } : null;
        const next1 = ()=> T.only ? T.only.list.find(b => !b._gone) : T.live(k).slice(-1)[0];
        /* (round 20, point 7, T3) d.idle1: the hand comes with the 1st reminder */
        /* before a needed borrowing the hand points at the column to borrow from (round 45, corrected: on anyBlock pages too) */
        /* (round 52) with the Check button: the hand only on a block before any is taken (never on the button - it would tell the
           count); the reminders pulse the live button */
        const I = HTOS_idle(C, { line: replay, at: ()=> CK && !retry && (taken > 0 || zero) ? null : lent ? next1() : T.live(st.from).slice(-1)[0],
          now: !!d.idle1 && !opt.self, pulse: ()=> chk && !chk.classList.contains("off") ? chk : null });
        HTO.waiting(C, ()=> !fin, ()=> I.busy);
        /* (round 52) none to take: the column's head lights, its blocks keep still (a pulse would ask for a tap) */
        const head = on =>{ const h = M.th(k); if(h) h.classList.toggle("hl", on); };
        if(zero){ T.active = null; head(true); } else { T.active = k; T.light(k, true); }
        const locked = ()=> lockT > performance.now();
        /* (round 53, the user: "glitch … on check button, it gets dark gray when appear then its shade changes") the first block
           wakes the button: its colour comes in (.off's fade) with a bounce - it no longer fades out and in again (K.pop) */
        const wake = c =>{ c.classList.remove("off", "pv-pop"); c.disabled = false; c.classList.add("pvs-wake");
          const end = ev =>{ if(ev.animationName !== "pvBtnPop") return; c.removeEventListener("animationend", end); c.classList.remove("pvs-wake"); };
          c.addEventListener("animationend", end); };
        const chkGo = ()=>{ if(!chk) return; const c = chk; chk = null; c.disabled = true; c.classList.add("pv-gone"); setTimeout(()=> c.remove(), 420); };
        const done = ()=>{ fin = true; I.stop(); chkGo(); if(Z) Z.off(); if(ZL) ZL.off(); if(WZ) WZ.off(); T.active = null; T.only = null; T.calm(k); if(zero) head(false); if(st.from) T.calm(st.from); res(); };
        /* the block from st.from comes over and breaks (pick: which one); then the column's line after it, and k takes taps again */
        const lend = async pick =>{ I.busy = true; lent = true; if(ZL) ZL.off(); if(Z) Z.off(); T.calm(st.from); T.light(k, false);
          await T.open(st.from, pick || T.live(st.from).slice(-1)[0]); C.guard(); await W.exchange(st); C.guard(); st._opened = true; await C.wait(200);
          GameBus.emit("hto_regroup", { slide_id: slide.id, from: st.from, to: k });
          if(C.has("lent_" + k)) await cue("lent_" + k, [], [[.04, ()=> T.unring(k)]]); else T.unring(k);   // (round 47, point 2: the ring goes with the line after the break)
          /* (round 45) anyBlock: the take-away after the borrowing is a step of its own, as on G3 - a fresh count, every column
             taking taps again */
          if(ANY){ if(WZ) WZ.off(); WZ = wrongZones(k, I, ()=> !fin, null); T.active = k; }
          T.light(k, true); zonesK(); setSwMood("point"); I.busy = false; I.arm(); };
        const onBlock = b => safe((async ()=>{
          if(!C.alive() || fin || I.busy || locked() || !HTO.quiet() || b._gone || (T.only && !T.only.list.includes(b))) return;
          lockT = performance.now() + 380; stopNudge();
          if(!lent){                                                     // (practice) too few: bring one over first
            /* (round 45, corrected - user: "we need to take borrow from tens but when I tap on tens block then it trigger wrong
               attempt") anyBlock: the 1st tap here says «एक दहाई के बंडल को इधर लाइए।» and hands the pulse to the tens (the column to
               borrow from - a tap there brings the ten); after it a tap here is a wrong one */
            if(ANY && needSaid){ if(WZ) WZ.hit(b); return; }
            I.busy = true; try{ PVSFX.tap(); }catch(e){} await miss(); T.amber(k); W.amber(k);
            if(ANY){ T.light(k, false); T.active = st.from; } T.light(st.from, true);
            await sayIf("need_" + k); needSaid = true; setSwMood("point"); I.busy = false; I.arm(); return; }
          /* (round 52) before the Check: any block of the column, as many as the child likes; the first one makes the button live */
          if(CK && !retry){
            T.take(b); if(Z) Z.drop(b); tryTaken.push(b); taken++;
            if(chk && chk.classList.contains("off")) wake(chk);
            GameBus.emit("pv_block_removed", { slide_id: slide.id, kind: k, count: taken });
            I.arm(); return; }
          if(taken >= st.bot) return;
          T.take(b); if(Z) Z.drop(b); taken++;
          /* (round 3, point 2: "after removing the required blocks the blocks still have pulse animation, it should instantly
             stop") the last one taken: the column stops there and then, before it is counted */
          if(taken >= st.bot){ T.active = null; T.calm(k); if(st.from) T.calm(st.from); if(Z) Z.off(); }
          GameBus.emit("pv_block_removed", { slide_id: slide.id, kind: k, count: taken });
          if(opt.count){ I.busy = true; await C.sayNum(taken); I.busy = false; }
          if(taken >= st.bot){ I.busy = true; await C.wait(320); done(); return; }
          I.arm(); })());
        const zonesK = ()=>{ if(Z) Z.off(); Z = T.zones(k, onBlock); };
        zonesK();
        /* (round 52) the Check button: right - the step is done; wrong - this try's blocks back, the button gone, the hint, the retry */
        const check = ()=> safe((async ()=>{
          if(!chk || chk.disabled || !C.alive() || fin || retry || I.busy || !HTO.quiet()) return;
          /* a tap on the button within a block's 380 ms (the last block, then straight to Check) waits that out - it was lost */
          chk.disabled = true; I.busy = true;
          if(locked()){ await C.wait(Math.max(0, lockT - performance.now()) + 20); C.guard(); }
          lockT = performance.now() + 600; stopNudge();
          const ok = taken === st.bot;
          GameBus.emit("pv_check", { slide_id: slide.id, kind: k, taken, want: st.bot, correct: ok });
          I.busy = true; chkGo();
          if(ok){ try{ PVSFX.tap(); _tone([660, 990], "sine", .22, .06); }catch(e){} T.active = null; T.calm(k); await C.wait(320); done(); return; }
          await miss(); C.guard();
          tryTaken.forEach(x => T.untake(x)); tryTaken = []; taken = 0; try{ PVSFX.appear(); }catch(e){}
          await C.wait(450); C.guard();
          if(zero){ await sayIf("zw_" + k); C.guard(); setSwMood("point"); done(); return; }
          retry = true; T.only = null; T.active = k; T.light(k, true);   // (round 53: any of the column's blocks, not the last ones)
          await (C.has("wa_" + k) ? say("wa_" + k) : (replay() || Promise.resolve())); C.guard();
          setSwMood("point"); I.busy = false; I.arm(); })());
        if(CK){
          chk = HTO.checkBtn(Wd, "जाँचें"); chk.classList.add("pvs-chk");
          const kk = tgK(), cw = chk.offsetWidth || 170;
          K.setXY(chk, TG._x + M.cx(k) * kk - cw / 2, TG._y + (M.y + M.H) * kk + 14);
          chk.classList.toggle("off", !zero); chk.disabled = !zero; if(zero) chk.classList.add("pulse");
          chk.addEventListener("click", check); K.pop(chk); }
        /* (round 45, point 4) anyBlock: the other columns take taps too - wrong ones (wrongZones), but before a needed borrowing
           the column to borrow from brings its block over (as before); the 3rd wrong one brings it over by itself. After the
           borrowing a tap on the column that has lent is a plain wrong one (no «अभी इसकी ज़रूरत नहीं हैं।») */
        if(ANY){
          /* while a borrowing is needed the column to borrow from is not a wrong one: a tap on its block brings it over */
          WZ = wrongZones(k, I, ()=> !fin, ()=> lent ? null : lend(), lent ? null : [st.from]);
          if(!lent && st.from) ZL = T.zones(st.from, b => safe((async ()=>{
            if(!C.alive() || fin || lent || I.busy || locked() || !HTO.quiet()) return;
            lockT = performance.now() + 600; stopNudge(); try{ PVSFX.tap(); }catch(e){}
            await lend(b); })()));
        }
        else if(opt.self && st.from){
          ZL = T.zones(st.from, b => safe((async ()=>{
            if(!C.alive() || fin || I.busy || locked() || !HTO.quiet()) return;
            lockT = performance.now() + 600; stopNudge(); try{ PVSFX.tap(); }catch(e){}
            if(lent){ I.busy = true; await sayIf("nope"); I.busy = false; I.arm(); return; }
            await lend(b); })()));
        }
        I.start();
      });
    }

    /* ---------- PRACTICE: the column's answer digit - the hand taps the box, the keypad opens to the right of the sum. Per box:
       1 amber + «बचे हुए ब्लॉक्स दोबारा गिनिए।», 2 the place's blocks lit + «यहाँ … बचे हैं।», 3 only the right key is left
       + «सही अंक यह है।» and the child taps it (point 11 - no auto-fill) ---------- */
    function typeBox(k){
      return new Promise(res =>{
        const want = String(P.R[k]); let tries = 0, fin = false;
        /* (round 37, point 9: "In all the pages where we have keypad, in these pages in case of inactivity no need to show hand nudge
           pulse of keypad is enough") no hand with the reminders: the keypad pulses (round 26); after the 3rd try its one key */
        const I = HTOS_idle(C, { line: replay, at: null,
          pulse: ()=> pad.el.classList.contains("pv-hide") ? null : tries < 3 ? pad.el : pad.keys[want] || null });
        I.busy = true;
        HTO.waiting(C, ()=> !fin, ()=> I.busy);
        const close = ()=>{ fin = true; I.stop(); W.cur(k, false); pad.open(false); pad.reset(); T.active = null; T.calm(k); };
        pad.on((dg, key)=> safe((async ()=>{
          if(!C.alive() || fin || I.busy || key.classList.contains("locked") || !HTO.quiet()) return;
          stopNudge(); pad.el.classList.remove("pulse"); try{ PVSFX.tap(); }catch(e){}
          if(dg === want){ I.busy = true; pvSpeakerOff(); key.classList.add("vb-keyok");   // (round 26, QA BUG_07: the speaker off in this very tap)
            if(BT){ await HTOS.flyDigits(sc, key, want, { ans: ()=> W.ans(k), F: W.F, bh: W.bh }, (kk, v)=> W.set(k, v)); key.classList.remove("vb-keyok"); close();
              await BT.charge(1, K.centre(W.ans(k), sc), sc); }
            else { W.set(k, want); try{ _tone([660, 990], "sine", .25, .07); }catch(e){} close(); key.classList.remove("vb-keyok"); }
            await C.wait(300); res(); return; }
          /* (round 31: "in the numpad screens, in case of wrong attempt, the respective incorrect blocks/column should also highlgihted so
             that kid focus where he need to make correct") from the wrong tap its column lights - what is left of it pulses, its head
             word glows - and stays lit (T.active: a line's replay lights it again) until the right digit is in (close) */
          I.busy = true; tries++; W.flash(k, dg); T.active = k; T.light(k, true); await miss();
          /* (round 46: "P1/P2/P3: WA1") the column's own line - «ध्यान से देखिए, कितनी इकाइयाँ बची हैं?» - its blocks beat as it names them */
          const r1 = C.has("wr1_" + k) ? "wr1_" + k : "wr1";
          if(tries === 1) await cue(r1, [[r1 === "wr1" ? .2 : at(r1, KINDS.indexOf(k), .2), ()=> T.beat(k, k === "o" ? 70 : 100)]]);
          else if(tries === 2) await cue("wr2_" + k, [[at("wr2_" + k, KINDS.indexOf(k), .25), ()=>{ T.light(k, true); T.beat(k, k === "o" ? 70 : 100); }]]);
          else { pad.only(want); await cue("wr3", [[.3, ()=> K.repulse(pad.keys[want])]]); }
          setSwMood("point"); I.busy = false; W.cur(k, true); I.arm(); })()));
        W.cur(k, true);
        const Hd = K.hand(sc);
        /* (round 37, point 12: "the Standardised VO will be «कितनी इकाइयाँ बचीं? सही अंक पर टैप कीजिए।» …") the column's own line;
           (round 52, the Lead: "The hand nudge should appear only after the instructional VO finishes") the hand taps the answer box
           once it is over, then the keypad opens */
        cue("ask_" + k)
          .then(()=> C.alive() && !fin ? Hd.tap(K.centre(W.ans(k), sc)) : null)
          .then(()=>{ Hd.off(); setTimeout(()=> Hd.el.remove(), 400); if(!C.alive() || fin) return; pad.open(true); I.busy = false; I.start(); }, ()=>{ Hd.el.remove(); });
      });
    }

    /* ---------- ONE COLUMN: (regroup) -> take away -> what is left (-> its answer digit) ---------- */
    const amberCue = k =>()=>{ T.amber(k); W.amber(k); };
    async function column(st){
      const k = st.k;
      /* (round 4, point 1) this column lent to the one before: its new value is written now, as it is subtracted */
      if(W.settle(k)){ W.litD("a", k, true); T.light(k, true); await C.wait(750); W.litD("a", k, false); T.light(k, false); }
      if(st.lend && mode === "tut" && C.has("tap_" + k)){
        /* (round 37, point 3: "in t2, every action will be performed by kid, and when we break tens blocks to ones then show hand nudge
           and kid will tap on it and then it will go inside ones column and break"; the user: T3 too) «… नहीं घटाई जा सकतीं» ->
           «तो एक दहाई पर टैप करके उसे इकाइयों में बदलिए।» with the hand on the block to bring at once; the child's tap brings THAT block
           over and it breaks (as G2's); «ये एक दहाई, दस इकाइयों में बदल गई।»; «अब यहाँ बारह इकाइयाँ हो गईं।» */
        await cue("cant_" + k, [], [[at("cant_" + k, 0, .45), amberCue(k)]]);
        /* (round 52, the Lead: "The hand nudge should appear only after the instructional VO finishes") the column to tap lights with
           the line; the hand comes after it (childOpen) */
        await cue("tap_" + k, [], [[.02, ()=> T.light(st.from, true)]]);
        await childOpen(st, true); C.guard();
        await sayIf("opened_" + k);
        await cueIf("now_" + k, [[.3, ()=> T.beat(k, 40)]], [[.04, ()=> T.unring(k)]]);   // (round 47, point 2: «अब यहाँ … हो गईं» - the ring goes)
      } else if(st.lend && mode === "tut"){
        await cue("cant_" + k, [], [[at("cant_" + k, 0, .45), amberCue(k)]]);
        const Hd = K.hand(sc), lb = T.live(st.from).slice(-1)[0];
        if(lb){ await Hd.tap(K.centre(lb, sc)); C.guard(); }
        let bringing = null, opening = null;
        await cue("open_" + k, [], [[at("open_" + k, 0, .05), ()=>{ Hd.off(); bringing = T.bring(st.from, lb); }],
                                    [at("open_" + k, 1, .4), ()=>{ opening = Promise.resolve(bringing).then(()=> C.alive() && T.split(st.from)).then(()=> C.alive() ? W.exchange(st) : null); }]]);
        Hd.off(); setTimeout(()=> Hd.el.remove(), 400);
        await bringing; await opening; C.guard();
        if(T.lane) await T.split(st.from);
        await W.exchange(st); C.guard(); st._opened = true;   // (round 6: the cut / carry animation runs to its end)
        GameBus.emit("hto_regroup", { slide_id: slide.id, from: st.from, to: k });
        await cueIf("now_" + k, [[.3, ()=> T.beat(k, 40)]], [[.04, ()=> T.unring(k)]]);   // (round 47, point 2: «अब यहाँ … हो गईं» - the ring goes)
      } else if(st.lend && (mode === "guided" || C.has("regroup_" + k))){
        await cue("regroup_" + k, [], [[at("regroup_" + k, 0, .4), amberCue(k)]]);
        await (d.anyBlock ? childOpenAny(st) : childOpen(st)); C.guard();   // (round 45, point 4: G3, P3)
        await sayIf("opened_" + k);
        /* (round 47, point 2: «अब यहाँ … हो गईं» - the ring goes; round 52, the Lead, Global 1: "When the VO explains the total, the
           dotted rectangle should disappear") G3 has no such line: its ring stays until the step's own line names the total
           («तेरह में से आठ दहाइयाँ घटाइए।» - st._ringLate) - it went at once */
        if(C.has("now_" + k)) await cue("now_" + k, [[.3, ()=> T.beat(k, 40)]], [[.04, ()=> T.unring(k)]]);
        else st._ringLate = true;
      }
      C.guard();
      if(!st.bot && !d.check){                                         // nothing below in this column («शून्य यानी कुछ नहीं»)
        await cue(C.has("zero_" + k) ? "zero_" + k : "none", [[.05, ()=>{ T.light(k, true); W.litD("b", k, true); }], [.985, ()=>{ T.light(k, false); W.litD("b", k, false); }]]);
      } else if(!st.bot){
        /* (round 52, the Lead, G2 / G5: "The Check button should be active from the beginning because no hundreds need to be removed")
           the column's line (G2 «… शून्य यानी कुछ नहीं।», G5 «अब सैकड़े घटाइए।» - the user's answer), then the step with its live
           Check button (removeCol) */
        const r = C.has("zero_" + k) ? "zero_" + k : mode === "practice" ? "go_" + k : "rm_" + k;
        if(C.has(r)) await cue(r, [[.05, ()=> W.litD("b", k, true)], [.985, ()=> W.litD("b", k, false)]]);
        await removeCol(st, { count: false, self: mode === "practice" });
      } else if(mode === "tut" && hands.includes(k)){
        if(CU["taps_" + k]) await handRemoveOn(st); else { await say("rm_" + k); await handRemove(st); }
      } else {
        /* (round 20, point 5, T1: "The hand nudge for removing tens should appear immediately when that step begins, not after 12
           seconds of inactivity. (Only on this screen.)") d.nudge: the hand on the column's blocks as its line starts - it goes
           with the first tap */
        /* (round 52, the Lead, T1: "the hand nudge should appear on the Tens bundles only after the VO is completed") the hand once
           the line is over (it came as it began); st._ringLate: G3's ring goes as this line names the total */
        const r = mode === "practice" ? "go_" + k : "rm_" + k, late = st._ringLate ? [[.04, ()=> T.unring(k)]] : [];
        if(C.has(r)) await cue(r, [], late); else late.forEach(a => a[1]());
        C.guard();
        if(mode !== "practice" && (d.nudge || []).includes(k)){ const b = targets(st)[0]; if(b) placeNudge(b); }
        await removeCol(st, { count: !!d.count && mode !== "practice", self: mode === "practice" });
      }
      C.guard(); T.calm(k);
      /* (round 52, the Lead, Global 2 / G1 / G4: "Once the removal process is complete, the greyed-out blocks should disappear, and the
         remaining blocks should be center-aligned" - "Before the answer cards/options appear", "Then display the keypad") the column's
         grey blocks fade and the rest close up in its middle, before its «… बचीं» line, the keypad, the next column or the cards
         (round 47 waited for the total / right-answer line) */
      if(T.clean(null, k)){ await C.wait(640); C.guard(); }
      if(C.has("left_" + k)){
        let dn = null;
        await cue("left_" + k, [], [[.3, ()=>{ dn = T.left(k); }], [.8, ()=>{ if(mode === "tut") W.set(k, st.ans); }]]);
        await dn;
      } else await T.left(k);
      C.guard();
      if(mode === "tut" && !W.ans(k).classList.contains("pv-df")) W.set(k, st.ans);
      if(mode === "practice"){
        /* (round 3) the keypad's phase: the keypad right of the sum, the table smaller beyond it; back for the next column */
        if(PH.K) await go("K", 560); C.guard();
        await typeBox(k); C.guard();
        if(PH.K) await go("B", 560);   // (round 6, point 3: "after removal of keypad we can increase the table size") - the last column too
      }
      C.guard(); T.calm(k); W.unlit();
      await C.wait(200);
    }

    /* ---------- THE ANSWER ---------- */
    async function finishTut(){
      const c = CU.total || [.5, .62, .74, .9];
      await cue("total", [[c[0], ()=>{ T.light("h"); T.beat("h", 120); W.litD("q", "h", true); }], [c[1], ()=>{ T.light("h", false); W.litD("q", "h", false); T.light("t"); T.beat("t", 80); W.litD("q", "t", true); }],
                          [c[2], ()=>{ T.light("t", false); W.litD("q", "t", false); T.light("o"); T.beat("o", 60); W.litD("q", "o", true); }],
                          [c[3], ()=>{ T.light("o", false); W.unlit(); W.lit("q", true); K.pop(W.q); }], [.99, ()=>{ T.unlit(); W.unlit(); }]],
                    [[.02, ()=> T.clean()]]);   // (round 47, point 3: «… घटाने पर …» - the grey blocks go as the line starts)
      T.unlit(); W.unlit();   // (round 20, point 1: no green here - each digit was green as it was put in)
      if(C.has("rule")) await say("rule");
      GameBus.emit("hto_sub_demo_done", { slide_id: slide.id, a: d.a, b: d.b });
      /* (round 4, point 2) the → comes last: the page shrinks above it first */
      /* (round 32, point 2) the sum on the left stays where it is; the table, on the right over the →, fits above it (phase E) */
      if(L.side){ if(PH.E !== PH.B){ await go("E", 520); C.guard(); } }
      else { const top = Math.min(PH.B.top, PH.B.table.y), bot = PH.B.sum.ys[2] + W.bh / 2 + 10, lim = HTOS.AREA.tut.y1;
        if(bot > lim){ const k = (lim - top) / (bot - top); Wd.style.transformOrigin = K.px(A.cx) + " " + K.px(top);
          if(!K.reduce()) Wd.animate([{ scale: "1" }, { scale: String(k) }], { duration: 520, easing: "cubic-bezier(.45,.05,.35,1)" });
          Wd.style.scale = String(k); try{ PVSFX.move(); }catch(e){} await C.wait(560); } }
      setNavActive(true);
    }
    /* (round 21, rows 8 / 10-12) the bot pages' end, once the right answer is in and every line and animation is over ("this all will
       happen when all VOs and animation ends so that teaching does not affects"): the wheels glow; the table goes (row 11: "table
       will be removed with some cool animation" - it squashes, swells and twists away to nothing in a burst of sparkles, a whoosh);
       then the bot drives off to the right, out of the screen, with its sum */
    async function tableOut(){
      const el = T.el, c = K.centre(el, sc), cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
      try{ playSfxFile("sfx_whoosh", .5); PVSFX.magic(); }catch(e){}
      setTimeout(()=>{ try{ K.sparkles({ sc }, c.x, c.y, 24); }catch(e){} }, 300);
      if(K.reduce()){ TG.style.visibility = "hidden"; return; }
      const a = "translate(" + cx + "px," + cy + "px) ", z = " translate(" + (-cx) + "px," + (-cy) + "px)";
      await TG.animate([{ transform: a + "scale(1) rotate(0deg)" + z, opacity: 1, filter: "brightness(1)" },
                        { transform: a + "scale(1.05,.93) rotate(0deg)" + z, opacity: 1, offset: .18 },
                        { transform: a + "scale(1.09) rotate(-4deg)" + z, opacity: 1, filter: "brightness(1.2)", offset: .34 },
                        { transform: a + "translate(0px,-36px) scale(.04) rotate(18deg)" + z, opacity: 0, filter: "brightness(1.7)" }],
                       { duration: 860, easing: "cubic-bezier(.5,0,.75,.2)", fill: "forwards" }).finished.catch(()=>{});
      TG.style.visibility = "hidden"; }
    async function botExit(){
      if(!BT || !C.alive()) return;
      stopNudge(); BT.glow(); await C.wait(750);
      await tableOut(); C.guard(); await C.wait(150);
      await BT.leave(); C.guard(); }
    /* guided: three cards right of the sum. 1 «बचे हुए ब्लॉक्स दोबारा गिनिए।» (the card wiggles, the wrong sound, the blocks beat);
       2 «… बची हैं।» (the blocks left lit in order); 3 «सही उत्तर … है।» - the right card green, the others off; the child taps
       it (point 8: the page does not move on by itself) */
    const cells = BT && answer === "mcq" ? pvWarm([codexArt("vb_cell"), codexArt("vb_cell_ok")], 2500) : Promise.resolve();
    function askMcq(){
      /* (round 21, row 2) o: PV_IDLE when one of these is the idle reminder */
      const wr1 = o => cue("wr1", [[.12, ()=> T.beat("h", 120)], [.35, ()=> T.beat("t", 90)], [.6, ()=> T.beat("o", 70)]], [], o);
      const h2 = o =>{ const c = CU.h2 || [.1, .35, .6];
        return cue("h2", [[c[0], ()=>{ T.unlit(); T.light("h"); }], [c[1], ()=>{ T.light("h", false); T.light("t"); }], [c[2], ()=>{ T.light("t", false); T.light("o"); }], [.985, ()=> T.unlit()]], [], o).finally(()=> T.unlit()); };
      return K.mcq(C, { options: d.options, answer: P.a - P.b, y: 0, reask: "ask",
        /* (round 3, point 4) the cards' phase: the table a little smaller and higher, the cards under it, room below */
        onReady: Mq =>{ const R = (PH.C || PH.B).right; Wd.appendChild(Mq.box); Mq.box.classList.add("pvs-mqrow");
          /* (round 4, point 6: "redesign the options as well to make it relevant to robot") each card a power cell for the bot */
          /* (round 12, point 1) Codex's power cell (vb_cell.webp; vb_cell_ok.webp, green, on the right one) behind the number */
          if(BT){ Mq.box.classList.add("vb-cards"); if(codexArt("vb_cell")) Mq.box.classList.add("vb-art"); if(codexArt("vb_cell_ok")) Mq.box.classList.add("vb-art-ok"); Mq.els.forEach(o =>{ const v = o.textContent; o.innerHTML = '<i class="vb-cbolt" aria-hidden="true"></i><span class="vb-cnum">' + v + '</span>'; }); } Mq.box.style.left = K.px(R.x); Mq.box.style.top = K.px(R.y); Mq.box.style.width = K.px(R.w); Mq.box.style.right = "auto";
          /* (round 37, point 7) the cards open once their power-cell picture is in (pvWarm, started at the page's mount): number and
             battery come up together */
          Mq.hide(true); Promise.all([PH.C ? go("C", 600) : Promise.resolve(), cells]).then(()=>{ if(!C.alive()) return; Mq.hide(false); Mq.open(); say("ask").then(()=> Mq.ready(), ()=>{}); }); },
        onWrong: ()=>{ if(BT) BT.err(); },
        sayCorrect: ()=> cue("correct", [], [[.02, ()=> T.clean()]]),    // (round 4, point 8: the numbers lit as it is said; round 47, point 3: «… घटाने पर … बचे» - the grey blocks go)
        after: async auto =>{ if(!auto) await botExit(); },               // (round 21: after the correct line - the glow, the table, the bot off)
        /* (round 3, points 5 / 6) the card's number flies into the answer boxes; the bot charges */
        onRight: async o =>{
          /* (round 4, point 6) the cell breaks and its number flies into the bot's answer boxes */
          /* (round 5, point 4) the battery goes into the bot first and breaks inside; the digits come out of its screen */
          /* (round 37, point 7) the number breaks off the battery where it stands - its digits fly each to its own answer box - and
             the battery, empty, goes into the bot at the same time; nothing breaks in the bot's screen any more */
          if(BT){ const num = o.querySelector(".vb-cnum") || o;
            const fly = HTOS.flyDigits(sc, num, P.a - P.b, W, (k, v)=> W.set(k, v)); num.style.visibility = "hidden";
            await C.wait(180); await BT.feed(o, sc, false); await fly; C.guard(); W.done(); K.pop(W.q);
            await BT.charge(BT.cells, K.centre(W.q, sc), sc); }
          else { HTOS.fill(C, W, P); W.done(); }
          solved(!C.late); await C.wait(300); },
        ladder: async (n, Mq)=>{
          if(n === 1){ await wr1(); Mq.reask = wr1; }
          else if(n === 2){ await h2(); Mq.reask = h2; }
          else { Mq.lock(); Mq.right.classList.add("pvs-reveal"); const rv = o => say("reveal", o); await rv(); Mq.reask = rv; } } });
    }
    async function finishPractice(){
      W.done(); K.pop(W.q);
      const first = wrongs === 0; C.late = !first;
      recordResult(slide, first); solved(first);
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrongs + 1, score: first ? 1 : 0, response: String(P.a - P.b) }); }catch(e){}
      try{ sfxCorrect(); confettiCannon(); }catch(e){} setSwMood("happy");
      { const r = C.right("correct"), lit = CU["ab_" + r] || CU["lit_" + r];   // (round 4: the numbers lit as said - ab / lit cues)
        await cue("correct", lit ? [[.985, ()=> W.unlit()]] : [[.05, ()=> W.lit("q", true)], [.985, ()=> W.unlit()]], [[.02, ()=> T.clean()]]); }   // (correct_late after a wrong try - C.right; round 47, point 3: the grey blocks go)
      await C.wait(300);
      if(BT) await botExit();   // (round 21: once the correct line is over - the glow, the table, the bot off)
      completeSlide(first);
    }

    /* ---------- the page ---------- */
    /* (round 20, point 4: "full screen message" - "first show both numbers that need to be subtracted (with the message VO); then the
       below number is wiped/removed, and the top number remains, for which the blocks are made in the table") the sum big in the
       middle of the card (a, −, b and the line), the line «… में से … घटाना है।» lighting each number as it is said; then the
       second number, its minus and the line wipe away and the first shrinks to its place over the table - the page goes on there */
    async function task(){
      /* (round 37, point 13) T1 opens on its story. (round 39: "… I want to present it visually, we can show toy's shop … with proper
         animation, and no need text other than numbers there") the story is the toy shop (TOYSHOP), in step with the line's sentences
         (cues.story_beats) and its two numbers (cues.lit_story: each lights yellow on the shop as it is said); at «आइए, इसे घटाते हैं।»
         the numbers fly down from the shop into the sum's rows, the minus and the line come, and the shop goes. The page goes on
         from the sum as before (the wipe) */
      const story = C.has("story"), role = story ? "story" : "task";
      const F0 = 100, S0 = HTOS.sumOf(F0, false), bh0 = S0.bh, top0 = A.cy - (bh0 / 2 + S0.p1 + S0.p2 / 2) / 2;
      const ys0 = S0.ys(top0 + bh0 / 2), x0 = A.cx - (S0.dw - 1.05 * F0) / 2;
      const W0 = HTOS.written(Wd, P, { x: x0, ys: ys0, F: F0, plain: true }); W0.q.remove();   // (round 31: navy - no place is named here)
      const parts = [W0.a, W0.minus, W0.b, W0.line]; parts.forEach(e => e.classList.add("pv-hide", "pvs-task"));
      let lights, acts, shop = null, outP = null, flyOut = null;
      if(story){
        /* (round 40: "I want image in full screen (full rectangular area)") the scene fills the card's inside: the card's frame is
           (52, 52) 1229 x 646 with a 10 px border, so its inside is (62, 62) 1209 x 626 - the page's own clip (inset 62 px, round
           24 px) gives it the card's round corners */
        shop = TOYSHOP.make(Wd, { x: 62, y: 62, w: 1209, h: 626, a: d.a, b: d.b, sc });
        const ls = CU.lit_story || [], la = ls.find(c => c[2] === "a"), lb = ls.find(c => c[2] === "b"), bt = CU.story_beats || [];
        const land = r => K.show(r === "a" ? W0.a : W0.b), digs = row => [...row.querySelectorAll(".pvs-v")];
        lights = [];
        if(la) lights.push([la[0], ()=> shop.lit("a", true)], [lb ? lb[0] : Math.min(.985, la[1] + .04), ()=> shop.lit("a", false)]);
        if(lb) lights.push([lb[0], ()=> shop.lit("b", true)], [Math.min(.985, lb[1] + .08), ()=> shop.lit("b", false)]);
        acts = [[.02, shop.open], [la ? la[0] : .1, shop.fill], [bt[0] != null ? bt[0] : .33, shop.bagIn], [lb ? lb[0] : .38, shop.sell],
                [bt[1] != null ? bt[1] : .62, shop.ask],
                [bt[2] != null ? bt[2] : .81, shop.hl]];
        /* (round 52, the Lead, T1: "Once the VO finishes, transition to the next screen") the numbers fly down into the sum once the
           line is over (they flew as «आइए …» began) */
        flyOut = ()=>{ outP = shop.out({ a: digs(W0.a), b: digs(W0.b) }, land).then(()=>{ K.show(W0.minus); K.show(W0.line); }); };
      } else {
        const ab = CU.ab_task, off = ab ? Math.min(.985, (ab[3] != null ? ab[3] : .6) + .03) : .6;
        lights = ab ? [[ab[0], ()=> W0.lit("a", true)], [ab[1], ()=>{ W0.lit("a", false); W0.lit("b", true); }], [off, ()=> W0.lit("b", false)]] : [];
        acts = [[.02, ()=> parts.forEach(e => K.show(e))]]; }
      await cue(role, lights, acts);
      if(shop){ if(flyOut) flyOut(); await Promise.race([outP || Promise.resolve(), C.wait(1400)]); shop.finish(); }
      parts.forEach(e => K.show(e)); W0.unlit(); C.guard(); await C.wait(story ? 500 : 300);
      /* (round 45, point 3: "Need new VO when we show the table (numbers) after wiping the shop scene") the shop gone and the sum in
         its place: «बचे हुए खिलौनों की संख्या पता करने के लिए, हमें दो सौ छियासी में से एक सौ बावन घटाने होंगे।», each number lit
         as it is said (cues.lit_story1); then the wipe */
      if(story && C.has("story1")){
        const l1 = (CU.lit_story1 || []).flatMap(([a, b, tg])=> [[a, ()=> W0.lit(tg, true)], [Math.min(.985, b + .04), ()=> W0.lit(tg, false)]]);
        await cue("story1", l1); W0.unlit(); C.guard(); await C.wait(350); }
      /* the wipe, left to right: the second number, its minus and the line go */
      try{ PVSFX.move(); }catch(e){}
      const wipe = [W0.minus, W0.b, W0.line];
      if(!K.reduce()) await Promise.all(wipe.map((e, i)=> e.animate([{ clipPath: "inset(0 0 0 0)", opacity: 1 }, { clipPath: "inset(0 0 0 100%)", opacity: .3 }],
        { duration: 560, delay: i * 70, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }).finished.catch(()=>{})));
      wipe.forEach(e => e.remove()); C.guard(); await C.wait(150);
      /* the first number to its place over the table, where the page's own first number takes over */
      const Q = PH[first], k = L.F / F0, tx = Q.num ? Q.num.x : W.a._x, ty = Q.num ? Q.num.y - W.bh / 2 : W.a._y;
      showTable(); try{ PVSFX.move(); }catch(e){}
      if(!K.reduce()){ W0.a.style.transformOrigin = "0 0";
        await W0.a.animate([{ translate: "0 0", scale: "1" }, { translate: K.px(tx - W0.a._x) + " " + K.px(ty - W0.a._y), scale: String(k) }],
          { duration: 680, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }).finished.catch(()=>{}); }
      W.a.classList.remove("pv-hide"); W0.a.remove(); C.guard(); await C.wait(200);
    }

    K.run(C, async ()=>{
      await C.wait(200);
      /* 0 (round 20, point 4) the tutorials open on the whole task */
      if(mode === "tut" && (C.has("task") || C.has("story"))) await task();
      /* 1 the first number, above the table */
      if(GB){
        /* (round 20, point 8) the bot holds the whole sum from the start; the table beside it (G3: already built), no number over it */
        const up = ()=>{ showTable(); if(!build && !T.all().length) T.put(d.a); showWritten("a"); showWritten("b"); showRest(); };
        await cueIf("prompt", [], [[.05, up]]); up(); C.guard();
        await HTOS.closeBand(C, Wd); C.guard();
        if(build){
          /* (round 20, point 9, G1: "Display the subtraction expression (469 − 215) on screen, then fade 215 when the child needs to
             create the required blocks") - it comes back as «… दो सौ पंद्रह घटाते हैं» is said */
          const dim = ()=>{ if(d.dimB) W.b.classList.add("pvs-dim"); };
          await cueIf("build", [], [[.02, dim]]); dim();
          await plusIn(); C.guard();
          await childBuild();
          C.guard(); await plusOut(); C.guard();
          GameBus.emit("hto_sub_built", { slide_id: slide.id, n: d.a });
          if(C.has("built")) await cue("built", [[.3, ()=> KINDS.forEach(k => T.beat(k, 40))]]);
        }
      } else if(build){
        if(mode === "tut"){
          await cueIf("intro", [], [[.12, ()=>{ showTable(); showWritten("a"); }]]);
          showTable(); showWritten("a");
          if(C.has("digits")) await cue("digits", placeCues(CU.digits || [.42, .62, .82], ["a"]));
          if(build === "child") await sayIf("build");
        } else {
          await cueIf("prompt", [], [[.05, ()=>{ showTable(); showWritten("a"); }]]);
          showTable(); showWritten("a");
          /* (round 3, point 4: "close it when we need to adjust something at that place") the number, the table and the + box
             fit under the open band; it closes when the bot and the sum need its room (step 2) */
          /* (round 4, point 5: "In g1, g2, the instruction panel will close after introduction so that we can have space for
             table at top") */
          await HTOS.closeBand(C, Wd);
          await sayIf("build");
        }
        await plusIn(); C.guard();
        if(build === "hand") await handBuild(); else await childBuild();
        C.guard(); await plusOut(); C.guard();
        GameBus.emit("hto_sub_built", { slide_id: slide.id, n: d.a });
        if(C.has("built")) await cue("built", [[.3, ()=> KINDS.forEach(k => T.beat(k, 40))]]);
      } else {
        showTable(); T.put(d.a); showWritten("a");
        if(mode === "practice"){ showWritten("b"); showRest(); }
        await sayIf(mode === "practice" ? "intro" : "prompt");
        if(!tut && (!BOT || mode === "practice")) await HTOS.closeBand(C, Wd);   // (practice: the whole page from the start needs it)
        if(mode === "practice") await sayIf("order");
      }
      C.guard();
      /* 2 the second number: the first glides below the table and the second is written under it (point 6) */
      if(mode !== "practice"){
        const c = CU.sub || [.25, .46], ab = CU.ab_sub, bAt = ab ? Math.max(.02, Math.min(c[0], ab[1] - .03)) : c[0];
        let moving = null;
        await cueIf("sub", placeCues(CU.subPlaces || [.62, .76, .88], ["b"], false),
                    [[.01, ()=>{ moving = go("B", 620); if(BOT) safe(HTOS.closeBand(C, null)); }], [bAt, ()=> showWritten("b")], [c[1], showRest]]);
        await moving; C.guard(); showWritten("b"); showRest();
      }
      /* 3 column by column, इकाई first */
      for(const st of P.steps){ await column(st); C.guard(); }
      /* 4 the answer */
      if(answer === "say") return finishTut();
      if(answer === "mcq") return askMcq();
      return finishPractice();
    });
  }
};

/* FIND & FIX (deck page 9): the finished blocks of 342 − 128 (the taken ones grey) over a written answer with two slips (226),
   the keypad to the right of the sum (point 9). The hand shows where to tap (point 9: the answer's digits, all three - it
   never shows which). The child taps a digit that does not match the blocks: its box opens and the keypad comes. Per digit:
   1 the digit wiggles amber + «बचे हुए ब्लॉक्स दोबारा गिनिए।», 2 «सही उत्तर के लिए …» with the blocks lit as named, 3 only the
   right key is left + «सही अंक यह है।» - the child taps it (point 11). Both fixed: the missing exchange appears */
PVModules.HTO_VFIX = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), P = HTOS.plan(d.a, d.b), KINDS = HTO.KINDS, CU = d.cues || {};
    const WR = HTO.split3(d.wrong), bad = KINDS.filter(k => WR[k] !== P.R[k]);
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    /* (round 4, point 6: "also add the bot and bg in g4 as well") the bot holds the sum (one cell per digit to fix), the
       table on the right; the keypad comes under the table (phase K) while a digit is fixed */
    const A = HTOS.AREA.main, L = HTOS.layoutBot(P, A, { right: "pad" }), PH = L.ph;
    const Wd = HTO.group(sc), TG = HTO.group(Wd); TG.style.transformOrigin = "0 0";
    const T = HTOS.table(TG, P, L, sc);
    const BT = HTOS.bot(Wd, L.bot, bad.length); BT.place(L.bx, L.by);
    const W = HTOS.written(Wd, P, { x: PH.B.sum.x, ys: PH.B.sum.ys, F: L.F }); if(BT) BT.ride = W.all();   // (round 5: the sum shakes with the bot)
    K.setXY(TG, PH.B.table.x, PH.B.table.y);
    const V = HTOS_lines(C, CU, W, T), sayIf = V.sayIf;
    const pad = HTOS.keypad(Wd); pad.place(PH.K.right);
    const go = (ph, ms)=>{ const Q = PH[ph], k0 = parseFloat(TG.style.scale || "1"), k1 = Q.table.k || 1;
      const mv = ms ? K.glide(TG, Q.table, ms, false) : (K.setXY(TG, Q.table.x, Q.table.y), null);
      if(Math.abs(k1 - k0) > .002){ if(ms && !K.reduce()) TG.animate([{ scale: String(k0) }, { scale: String(k1) }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)" }); TG.style.scale = String(k1); }
      if(ms){ try{ PVSFX.move(); }catch(e){} } return Promise.resolve(mv).catch(()=>{}); };
    HTOS.intro(Wd, A, PH.B.top);
    T.put(d.a); T.finished();
    KINDS.forEach(k => W.show(k, WR[k], "pvs-given"));
    let fin = false, wrongs = 0, fixing = null, pickMiss = 0, keyMiss = 0, started = false;
    const fixed = new Set();
    /* the hand sweeps the answer's three digits («उत्तर का जो अंक …, उस पर टैप कीजिए») - where to tap, not which */
    const sweep = async ()=>{ const Hd = K.hand(sc);
      try{ for(const k of KINDS){ if(fixed.has(k)) continue; await Hd.to(K.centre(W.ans(k), sc), Hd.el.classList.contains("on") ? 420 : 0); if(!Hd.el.classList.contains("on")) Hd.on(K.centre(W.ans(k), sc));
          Hd.el.classList.add("press"); await K.wait(160); Hd.el.classList.remove("press"); await K.wait(260); C.guard(); } }
      finally{ Hd.off(); setTimeout(()=> Hd.el.remove(), 400); } };
    const I = HTOS_idle(C, { line: ()=> fixing ? V.replay() : V.replay(), at: ()=> fixing ? W.ans(fixing) : null });
    HTO.waiting(C, ()=> started && !fin, ()=> I.busy);
    const miss = async ()=>{ wrongs++; C.late = true;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrongs, score: 0 }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
      try{ sfxWrongSoft(); }catch(e){} BT.err(); setSwMood("tryagain"); await C.wait(450); };
    /* «सही उत्तर के लिए दो सैकड़े, एक दहाई और चार इकाइयाँ बची हैं।» - each column's blocks lit as it is named */
    const wr2 = ()=>{ const c = CU.wr2 || [.3, .47, .63];
      return V.cue("wr2", [[c[0], ()=>{ T.unlit(); T.light("h"); }], [c[1], ()=>{ T.light("h", false); T.light("t"); }], [c[2], ()=>{ T.light("t", false); T.light("o"); }], [.985, ()=> T.unlit()]]).finally(()=> T.unlit()); };
    const wr1 = k => V.cue("wr1", [[.2, ()=> k ? T.beat(k, k === "o" ? 70 : 100) : KINDS.forEach(x => T.beat(x, 60))]]);
    /* the answer's digits are the tap targets */
    const open = async k =>{
      fixing = k; keyMiss = 0; KINDS.forEach(x => W.ans(x).classList.remove("pvs-pick"));
      const e = W.ans(k); e.classList.remove("pvs-given"); e.classList.add("pvs-wr"); K.shake(e, 7); HTO.amber(e); T.light(k); W.litD("a", k, true); W.litD("b", k, true);
      await sayIf("found_" + k); T.light(k, false); W.unlit();
      e.classList.remove("pvs-wr"); e.classList.add("pv-qd"); W.cur(k, true); await go("K", 560); pad.open(true); pad.reset();
      await V.sayIf("fix_chk"); };
    KINDS.forEach(k =>{ const e = W.ans(k); e.classList.add("pvs-tap"); e.onclick = ()=> (async ()=>{
      if(!C.alive() || fin || !started || I.busy || fixing || fixed.has(k) || !HTO.quiet()) return;
      stopNudge(); try{ PVSFX.tap(); }catch(e2){} I.busy = true;
      if(!bad.includes(k)){ pickMiss++; await miss(); K.shake(e, 9);
        if(pickMiss === 1) await wr1(null);
        else if(pickMiss === 2) await wr2();
        else { const b = bad.find(x => !fixed.has(x)); if(b){ W.ans(b).classList.add("pvs-pick"); placeNudge(W.ans(b)); } await wr1(null); }
        setSwMood("point"); I.busy = false; I.arm(); return; }
      pickMiss = 0; await open(k); setSwMood("point"); I.busy = false; I.arm(); })().catch(e2 =>{ if(e2 !== C.STOP) console.error(e2); }); });
    pad.on((dg, key)=> (async ()=>{
      const k = fixing; if(!C.alive() || fin || I.busy || !k || key.classList.contains("locked") || !HTO.quiet()) return;
      stopNudge(); try{ PVSFX.tap(); }catch(e){} I.busy = true;
      const want = String(P.R[k]);
      if(dg === want){
        key.classList.add("vb-keyok");
        await HTOS.flyDigits(sc, key, want, { ans: ()=> W.ans(k), F: W.F, bh: W.bh }, ()=> W.set(k, want)); key.classList.remove("vb-keyok");
        fixed.add(k); fixing = null; keyMiss = 0; pad.reset(); pad.open(false); T.unlit(); setSwMood("happy");
        await BT.charge(1, K.centre(W.ans(k), sc), sc); await go("B", 560);
        GameBus.emit("hto_sub_fixed", { slide_id: slide.id, kind: k });
        if(bad.every(x => fixed.has(x))){ await finish(); return; }
        await C.wait(300); await sayIf("more"); setSwMood("point"); I.busy = false; I.arm(); return; }
      keyMiss++; W.flash(k, dg); await miss();
      if(keyMiss === 1) await wr1(k);
      else if(keyMiss === 2) await wr2();
      else { pad.only(want); await V.cue("wr3", [[.3, ()=> K.repulse(pad.keys[want])]]); }     // (point 11) the child taps the one key left
      W.cur(k, true); setSwMood("point"); I.busy = false; I.arm(); })().catch(e =>{ if(e !== C.STOP) console.error(e); }));
    async function finish(){
      fin = true; I.stop();
      for(const st of P.steps) if(st.lend){ W.litD("a", st.k, true); T.amber(st.k); await W.exchange(st, true); await C.wait(250); W.litD("a", st.k, false); }
      W.done(); K.pop(W.q);
      recordResult(slide, wrongs === 0);
      GameBus.emit("hto_sub_solved", { slide_id: slide.id, phase: slide.phase, value: wrongs === 0, first_try: wrongs === 0, regroups: P.steps.filter(s => s.lend).length,
        latency_ms: Date.now() - state.slideStart });
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrongs + 1, score: wrongs === 0 ? 1 : 0, response: String(P.a - P.b) }); }catch(e){}
      try{ sfxCorrect(); confettiCannon(); }catch(e){} setSwMood("happy");
      await V.cue("end", [[.05, ()=> W.lit("q", true)], [.985, ()=> W.unlit()]]); await C.wait(400);
      completeSlide(wrongs === 0);
    }
    [T.el].concat(W.all(), T.all()).forEach(e => e.classList.add("pv-hide"));
    K.run(C, async ()=>{
      await C.wait(200);
      K.showTable({ el: T.el }); T.all().forEach(b =>{ b.classList.remove("pv-hide"); K.pop(b); });
      W.all().forEach(e => K.show(e)); BT.show();
      await sayIf("intro");
      await HTOS.closeBand(C, Wd);
      let sw = null;
      await V.cue("ask", [], [[.62, ()=>{ sw = sweep().catch(()=>{}); }]]); await sw;
      started = true; I.start();
    });
  }
};

/* ---- P4-P6 (round 3, point 10: "From p4, p5, and p6 remove progress bar, moon, and after correct feedback the rocket will be
   fly ... use parallax effect, GSAP and relvant tool and make this game to next level best, and here the concept will be we'll
   add fuel to the rocket in each pages one by one") «स्विफ्टी का रॉकेट» - ONE flight over three pages.
   The world is a tall sky in parallax layers - the sky itself, the stars, far planets, passing clouds, the near ground and
   the docks - seen from a camera height c (one level = 750 px): P4 on the launch pad, P5 on a dock above the clouds, P6 on a
   space station at the edge of space. Each layer moves at its own speed (f) as the camera climbs, and a little sideways
   with the finger / pointer (dx). Each page: the rocket stands on its dock (P5, P6: it comes down and lands there first),
   the sum is on the control panel, three fuel cans float on the right. The right can: its number flies into the answer
   boxes (point 5), then the can flies into the rocket - the fuel goes in, the rocket lights up. After the «शाबाश» line the
   engine roars, the rocket lifts off, the camera climbs one level and the rocket leaves the top of the screen - to land on
   the next page's dock. P6: it climbs on into deep space (the stars streak) and floats there. No gauge, no moon.
   Help as before: 1 «फिर से सोचिए।» (the can wiggles, the engine coughs), 2 the exchanges shown + the columns lit with
   «इसमें … बचती हैं।», 3 «सही उत्तर … है।» - the right can glows green and waits for the child's tap.
   Art: assets/codex/rk_*.webp when it ships (codex.md - ASSET_SIZES), else the drawn stand-ins below. ---- */
const HTO_CAN_SVG = '<svg class="rk-can-art" viewBox="0 0 120 150" aria-hidden="true">' +
  '<rect x="40" y="4" width="40" height="20" rx="6" fill="#3A4B63"/><rect x="30" y="18" width="60" height="14" rx="5" fill="#5C6F88"/>' +
  '<rect class="rk-can-body" x="10" y="28" width="100" height="116" rx="22" stroke-width="5"/>' +
  '<path d="M10 120 h100 v6 a18 18 0 0 1 -18 18 h-64 a18 18 0 0 1 -18 -18z" fill="#000" opacity=".12"/>' +
  '<path d="M26 44 L26 128" stroke="#ffffff" stroke-opacity=".45" stroke-width="9" stroke-linecap="round"/></svg>';
const RK2_SVG = '<svg class="rk2-svg" viewBox="0 0 220 420" aria-hidden="true">' +
  '<defs><linearGradient id="rk2Body" x1="0" x2="1"><stop offset="0" stop-color="#DCE6F2"/><stop offset=".45" stop-color="#FFFFFF"/><stop offset="1" stop-color="#BACBDF"/></linearGradient>' +
  '<linearGradient id="rk2Red" x1="0" x2="1"><stop offset="0" stop-color="#FF6A5C"/><stop offset="1" stop-color="#D6302A"/></linearGradient>' +
  '<radialGradient id="rk2Fire" cx=".5" cy=".1" r=".9"><stop offset="0" stop-color="#FFFBE0"/><stop offset=".35" stop-color="#FFE45C"/><stop offset=".7" stop-color="#FF9F1C"/><stop offset="1" stop-color="#FF5A1F" stop-opacity="0"/></radialGradient>' +
  '<clipPath id="rk2Win"><circle cx="110" cy="148" r="39"/></clipPath></defs>' +
  '<g class="rk2-flame"><path class="rk2-f1" d="M70 350 Q110 520 150 350 Z" fill="url(#rk2Fire)"/><path class="rk2-f2" d="M86 350 Q110 460 134 350 Z" fill="#FFF3A8"/></g>' +
  '<path d="M60 248 L16 330 L16 354 L66 324 Z" fill="url(#rk2Red)" stroke="#9E1E18" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M160 248 L204 330 L204 354 L154 324 Z" fill="url(#rk2Red)" stroke="#9E1E18" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M110 12 C162 60 172 140 168 250 L164 340 L56 340 L52 250 C48 140 58 60 110 12 Z" fill="url(#rk2Body)" stroke="#47607E" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M110 12 C140 38 155 68 161 96 L59 96 C65 68 80 38 110 12 Z" fill="url(#rk2Red)" stroke="#9E1E18" stroke-width="4" stroke-linejoin="round"/>' +
  '<rect class="rk2-stripe" x="55" y="226" width="110" height="18" rx="4"/>' +
  '<circle class="rk2-port" cx="84" cy="276" r="7"/><circle class="rk2-port" cx="110" cy="280" r="7"/><circle class="rk2-port" cx="136" cy="276" r="7"/>' +
  '<rect x="74" y="336" width="72" height="22" rx="6" fill="#5C6F88" stroke="#3A4B63" stroke-width="4"/>' +
  '<circle cx="110" cy="148" r="47" fill="#3A4B63"/><circle cx="110" cy="148" r="40" fill="#BFE6FF"/>' +
  '<image class="rk2-face" href="assets/sw_head_talking.webp" x="66" y="102" width="88" height="96" clip-path="url(#rk2Win)" preserveAspectRatio="xMidYMid slice"/>' +
  '<path d="M84 122 A34 34 0 0 1 128 116" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".75"/>' +
  '<circle class="rk2-inlet" cx="110" cy="206" r="11" fill="#FFD54A" stroke="#B07A00" stroke-width="4"/></svg>';

/* (round 12, point 1: "Why you didn't added to generate bot, rocket, fuel box, battery") Codex's rocket, rk_rocket.webp, painted on
   the SVG's own 220 x 420 grid at 2x: the picture is the body; the flame stays drawn under it, Swiftie's face in its window
   and the (unseen) fuel inlet over it. rk_rocket_lit.webp - the same rocket, its stripe and portholes lit - fades in when it is
   fuelled. Without the picture: RK2_SVG as before */
const RK2_ART = ()=>{ const a = codexArt("rk_rocket"); if(!a) return RK2_SVG; const lit = codexArt("rk_rocket_lit"), s = RK2_SVG;
  const head = s.slice(0, s.indexOf("</defs>") + 7).replace('class="rk2-svg"', 'class="rk2-l"'), pick = re => (s.match(re) || [""])[0];
  return '<div class="rk2-svg rk2-artw">' + head + pick(/<g class="rk2-flame">[\s\S]*?<\/g>/) + '</svg>' +
    '<img class="rk2-pic" src="' + a + '" alt="" draggable="false">' + (lit ? '<img class="rk2-pic rk2-pic-lit" src="' + lit + '" alt="" draggable="false">' : '') +
    head + pick(/<image class="rk2-face"[^>]*\/>/) + pick(/<path d="M84 122[^>]*\/>/) + pick(/<circle class="rk2-inlet"[^>]*\/>/).replace("<circle", '<circle opacity="0"') + '</svg></div>'; };
/* (round 12, point 1) Codex's fuel can, rk_can.webp (120 x 150 at 2x), its number written on it as before; rk_can_ok.webp (the
   same can, green) shows on the right one */
const HTO_CAN = ()=>{ const a = codexArt("rk_can"); if(!a) return HTO_CAN_SVG; const ok = codexArt("rk_can_ok");
  return '<span class="rk-can-art rk-can-pic" aria-hidden="true"><img src="' + a + '" alt="" draggable="false">' + (ok ? '<img class="rk-can-ok" src="' + ok + '" alt="" draggable="false">' : '') + '</span>'; };

const RK2 = (function(){
  /* (round 12, point 2: "the tower and lonch pad feels floating in the air in p4") DOCK (where the rocket stands, so where its
     pad / dock / station is) was 600: with Codex's pad lifted under the nozzle (round 11) its feet stood on the horizon, the sky
     behind its legs. 56 px lower they stand in the front grass, the tower's foot beside them; every page moves with it */
  /* (round 38: "also we can increase rocket size") RW 190 -> 250. The pad, the tower, the sky dock, the station and their shadows
     grow with it (SC, SZ) and keep their places on the rocket's centre line XC; (round 38: "the tower and lounchpad are
     overlapping") the tower stands clear of the pad on its left (TC: its lattice's centre line; the pad's left edge PL a gap to its
     right). PR: the pad's right edge - the game page puts its panel and cans in the room right of it */
  const K = PVK, { px, add, setXY } = K, VH = 750, DOCK = 656, RW = 250, RH = Math.round(RW * 420 / 220), SC = RW / 190, SZ = v => Math.round(v * SC);
  const TC = 36, PL = TC + SZ(26), XC = PL + SZ(153), RX = XC - RW / 2, PR = PL + SZ(330);
  const ART = n =>{ const f = "assets/codex/" + n + ".webp"; return Object.prototype.hasOwnProperty.call(ASSET_SIZES, f) ? f : null; };
  /* an object of a layer at (x, y) in the layer's own px (= stage px when the camera is at 0): Codex's picture, or the stand-in */
  const obj = (par, n, x, y, w, h, fb)=>{ const s = ART(n), e = add(par, s ? "img" : "div", "rk2-o rk2-" + n, "left:" + px(x) + ";top:" + px(y) + ";width:" + px(w) + ";height:" + px(h));
    if(s){ e.src = s; e.alt = ""; e.draggable = false; } else if(fb) e.innerHTML = typeof fb === "function" ? fb() : fb; return e; };
  const rnd = seed =>()=>{ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const cloud = (w, tint)=> '<svg viewBox="0 0 220 110" preserveAspectRatio="none" style="width:100%;height:100%"><g fill="' + (tint || "#FFFFFF") + '">' +
    '<ellipse cx="60" cy="74" rx="52" ry="30"/><ellipse cx="110" cy="56" rx="54" ry="44"/><ellipse cx="164" cy="72" rx="48" ry="32"/><rect x="18" y="72" width="186" height="32" rx="16"/></g>' +
    '<path d="M24 92 H196" stroke="#C9DDF3" stroke-width="10" stroke-linecap="round" opacity=".6"/></svg>';
  const GROUND = ()=>{ const r = rnd(7); let city = "";
    for(let x = 470; x < 1333; x += 26 + Math.floor(r() * 30)){ const w = 26 + Math.floor(r() * 34), h = 40 + Math.floor(r() * 90);
      city += '<rect x="' + x + '" y="' + (128 - h) + '" width="' + w + '" height="' + (h + 40) + '" rx="3"/>';
      for(let wy = 136 - h; wy < 118; wy += 16) for(let wx = x + 6; wx < x + w - 8; wx += 12) if(r() > .55) city += '<rect x="' + wx + '" y="' + wy + '" width="5" height="7" fill="#E8F3FF"/>'; }
    let trees = ""; for(let i = 0; i < 16; i++){ const x = 30 + i * 84 + r() * 30, y = 168 + r() * 24, s = 14 + r() * 12;
      trees += '<rect x="' + (x - 3) + '" y="' + y + '" width="6" height="' + (s + 6) + '" fill="#6B4B2A"/><circle cx="' + x + '" cy="' + y + '" r="' + s + '" fill="#3E9A44"/>'; }
    return '<svg viewBox="0 0 1333 230" preserveAspectRatio="none" style="width:100%;height:100%"><g fill="#A9C3E2">' + city + '</g>' +
      '<path d="M0 118 Q 220 52 450 112 T 900 96 T 1333 88 V230 H0Z" fill="#8FD07F"/>' + trees +
      '<path d="M0 176 Q 280 128 560 168 T 1100 160 T 1333 166 V230 H0Z" fill="#5DB85B"/><rect y="206" width="1333" height="24" fill="#49A148"/></svg>'; };
  const PAD = '<svg viewBox="0 0 330 150" preserveAspectRatio="none" style="width:100%;height:100%">' +
    '<rect x="30" y="34" width="22" height="116" fill="#5E6B80"/><rect x="278" y="34" width="22" height="116" fill="#5E6B80"/>' +
    '<rect x="10" y="0" width="310" height="34" rx="8" fill="#8A97AB"/><rect x="10" y="0" width="310" height="9" rx="4" fill="#B6C1D1"/>' +
    '<g fill="#FFC93C">' + Array.from({ length: 10 }, (_, i)=> '<path d="M' + (22 + i * 30) + ' 34 l14 -14 h12 l-14 14z"/>').join("") + '</g></svg>';
  const TOWER = '<svg viewBox="0 0 46 420" preserveAspectRatio="none" style="width:100%;height:100%"><g stroke="#C2372E" stroke-width="5" fill="none">' +
    '<path d="M6 420 V0 M40 420 V0"/>' + Array.from({ length: 14 }, (_, i)=> '<path d="M6 ' + (i * 30) + ' L40 ' + (i * 30 + 30) + ' M40 ' + (i * 30) + ' L6 ' + (i * 30 + 30) + '"/>').join("") +
    '</g><rect x="0" y="0" width="46" height="14" rx="4" fill="#E8EEF6"/><circle cx="23" cy="-6" r="7" fill="#FF5A4E" class="rk2-beacon"/></svg>';
  const CLOUDSEA = ()=>{ const r = rnd(11); let c = ""; for(let i = 0; i < 26; i++){ const x = i * 56 + r() * 30, y = 60 + r() * 60, rr = 50 + r() * 40; c += '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '"/>'; }
    return '<svg viewBox="0 0 1413 220" preserveAspectRatio="none" style="width:100%;height:100%"><g fill="#E6F1FC">' + c + '</g><g fill="#FFFFFF" transform="translate(20 26)">' + c + '</g><rect y="140" width="1413" height="80" fill="#FFFFFF"/></svg>'; };
  const SKYDOCK = '<svg viewBox="0 0 330 140" preserveAspectRatio="none" style="width:100%;height:100%">' +
    '<path d="M60 40 L270 40 L240 92 L90 92 Z" fill="#5C6F88"/><rect x="10" y="0" width="310" height="40" rx="12" fill="#9DB0C8"/><rect x="10" y="0" width="310" height="10" rx="5" fill="#C9D6E6"/>' +
    '<g fill="#7FE3FF" class="rk2-thr"><rect x="104" y="92" width="26" height="12" rx="4"/><rect x="200" y="92" width="26" height="12" rx="4"/></g>' +
    '<g fill="#FFFFFF" opacity=".95"><ellipse cx="165" cy="118" rx="130" ry="22"/><ellipse cx="90" cy="110" rx="60" ry="26"/><ellipse cx="240" cy="110" rx="64" ry="24"/></g></svg>';
  const EARTH = '<svg viewBox="0 0 1733 320" preserveAspectRatio="none" style="width:100%;height:100%"><defs>' +
    '<radialGradient id="rk2Earth" cx=".5" cy="1.9" r="1.9"><stop offset=".86" stop-color="#2E7BD6"/><stop offset=".93" stop-color="#4FA7F0"/><stop offset=".97" stop-color="#9FE0FF" stop-opacity=".9"/><stop offset="1" stop-color="#9FE0FF" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="1733" height="320" fill="url(#rk2Earth)"/><g fill="#5BC06A" opacity=".85"><ellipse cx="420" cy="250" rx="160" ry="40"/><ellipse cx="1180" cy="230" rx="210" ry="46"/><ellipse cx="820" cy="300" rx="140" ry="30"/></g>' +
    '<g fill="#FFFFFF" opacity=".55"><ellipse cx="640" cy="210" rx="120" ry="14"/><ellipse cx="1420" cy="250" rx="90" ry="12"/></g></svg>';
  const STATION = '<svg viewBox="0 0 350 140" preserveAspectRatio="none" style="width:100%;height:100%">' +
    '<g fill="#2D4E8F" stroke="#9DBBE0" stroke-width="3">' + [0, 1, 2].map(i => '<rect x="' + (2 + i * 22) + '" y="54" width="20" height="44"/><rect x="' + (284 + i * 22) + '" y="54" width="20" height="44"/>').join("") + '</g>' +
    '<rect x="66" y="70" width="220" height="12" fill="#7D8EA6"/><rect x="20" y="0" width="310" height="40" rx="14" fill="#C9D6E6" stroke="#7D8EA6" stroke-width="4"/>' +
    '<path d="M110 40 L240 40 L222 84 L128 84 Z" fill="#7D8EA6"/><circle cx="175" cy="100" r="16" fill="#FFD54A" class="rk2-beacon"/></svg>';
  const PLANET = (c1, c2, ring)=> '<svg viewBox="0 0 240 240" style="width:100%;height:100%;overflow:visible"><defs><radialGradient id="rk2P' + c1.slice(1) + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + c2 + '"/><stop offset="1" stop-color="' + c1 + '"/></radialGradient></defs>' +
    (ring ? '<ellipse cx="120" cy="120" rx="150" ry="34" fill="none" stroke="#FFD9A8" stroke-width="12" opacity=".8" transform="rotate(-16 120 120)"/>' : '') +
    '<circle cx="120" cy="120" r="92" fill="url(#rk2P' + c1.slice(1) + ')"/>' +
    (ring ? '<path d="M-24 150 A150 34 0 0 0 264 90" fill="none" stroke="#FFD9A8" stroke-width="12" opacity=".9" transform="rotate(-16 120 120)"/>' : '<circle cx="90" cy="96" r="14" fill="#000" opacity=".12"/><circle cx="150" cy="150" r="20" fill="#000" opacity=".1"/>') + '</svg>';

  /* ---- the sounds of the flight (WebAudio, quiet under the VO) ----
     (round 12, point 5: "when I move forward and backward using devmenu, it plays previous/next page's VO or clashes") they all
     go through one bus; a page change (lesson-navigation) fades it out and drops it, and a sound queued for later by the page
     that was left (gen) is never made - the roar of a lift-off never runs on into the next page */
  let bus = null, gen = 0;
  const out = c =>{ if(!bus || bus.context !== c){ bus = c.createGain(); bus.connect(c.destination); } return bus; };
  const later = (fn, ms)=>{ const g = gen; setTimeout(()=>{ if(g === gen) fn(); }, ms); };
  document.addEventListener("lesson-navigation", ()=>{ gen++; if(!bus) return; const b = bus; bus = null;
    try{ const t = b.context.currentTime; b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + .08); setTimeout(()=>{ try{ b.disconnect(); }catch(e){} }, 200); }catch(e){} });
  function noise(dur, f0, f1, vol, type){ const c = _ac(); if(!c) return; const t0 = c.currentTime, n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = type || "lowpass";
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(.35, dur * .25)); g.gain.setValueAtTime(vol, t0 + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f).connect(g).connect(out(c)); s.start(t0); s.stop(t0 + dur + .05); }
  /* (round 6, point 5: "add some more cool sfx in game part for rocket, flying and other element") a sliding oscillator */
  function sweep(type, f0, f1, dur, vol, delay){ const c = _ac(); if(!c) return; const t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(.06, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g).connect(out(c)); o.start(t0); o.stop(t0 + dur + .05); }
  const S2 = f =>{ try{ f(); }catch(e){} };
  const SFX = {
    /* ignition: a spark crackle, a low thump, the rumble building before the roar */
    ignite(){ S2(()=>{ [0, 60, 130, 210, 260].forEach(t => later(()=> noise(.05, 3800, 2400, .07, "highpass"), t)); sweep("sine", 70, 42, .5, .22, .28); noise(1.1, 90, 260, .1, "lowpass"); }); },
    /* the climb: wind rising past the rocket, then easing off */
    climb(d){ S2(()=>{ d = d || 3; noise(d, 300, 1800, .05, "bandpass"); sweep("sawtooth", 55, 90, d * .8, .025); }); },
    /* deep space: the stars streak - a shimmering rising swoosh */
    warp(){ S2(()=>{ sweep("sine", 220, 1760, 1.4, .07); sweep("triangle", 330, 2640, 1.4, .035, .08); noise(1.4, 600, 5200, .04, "bandpass"); }); },
    /* the retro burn before touch-down, then a metallic clank of the feet on the dock */
    retro(){ S2(()=> noise(.9, 1400, 500, .06, "bandpass")); },
    clank(){ S2(()=>{ sweep("square", 330, 250, .16, .05); sweep("triangle", 990, 760, .3, .05, .01); sweep("sine", 1480, 1320, .45, .03, .02); }); },
    /* Swiftie flying in / out of the window: a quick slide whistle */
    whee(up){ S2(()=> sweep("sine", up ? 520 : 1250, up ? 1250 : 520, .38, .07)); },
    /* the camera moving (crane / push in): a soft air swish */
    swish(d){ S2(()=> noise(d || 1.1, 500, 1500, .035, "bandpass")); },
    /* the cans come on: a bloop each */
    bloop(i){ S2(()=> sweep("sine", 300 + i * 90, 760 + i * 120, .16, .08, i * .14)); },
    /* fuelled: a power-up arpeggio, the rocket humming awake */
    powerUp(){ S2(()=>{ [523, 659, 784, 1047, 1319].forEach((f, i)=> sweep("square", f, f * 1.01, .1, .03, i * .07)); sweep("sawtooth", 80, 160, .9, .03, .1); }); },
    /* the last fly-off: a jet zoom passing and fading */
    zoom(){ S2(()=>{ sweep("sawtooth", 140, 520, 1.2, .04); noise(1.3, 400, 3200, .07, "bandpass"); }); },
    roar(d){ noise(d || 3, 160, 520, .16, "lowpass"); noise(d || 3, 900, 2400, .025, "bandpass"); try{ playSfxFile("sfx_whoosh", .55); }catch(e){} },
    land(){ noise(1.5, 420, 140, .1, "lowpass"); },
    cough(){ [0, 170, 330].forEach(t => later(()=> noise(.12, 700, 300, .08, "bandpass"), t)); },
    glug(){ [330, 392, 494, 587].forEach((f, i)=> later(()=>{ try{ _tone([f, f * 1.12], "triangle", .14, .07); }catch(e){} }, i * 110)); },
    fuel(){ try{ playSfxFile("tt_success_chime", .5); }catch(e){} }
  };

  /* ---- the world: build it at camera height c0, in par (the camera layer) ----
     round 4, point 10: no clouds drifting by ("remove cloud so that it does not distract"), the planets only out in deep
     space ("in p5, remove planet as its distracting"), and the world carries on past the 16:9 stage ("fill the same bg
     outside the 16:9 ratio, that is used in the game") - the stage does not clip it there (.stage[data-bg="space"]) */
  function world(par, c0){
    const W = { c: c0, mx: 0, layers: [] }, root = add(par, "div", "rk2-world");
    /* a layer's offset at camera height c: f c (f = 1 the near things, smaller the farther), or its own function */
    const layer = (cls, f, dx)=>{ const el = add(root, "div", "rk2-layer " + cls); W.layers.push({ el, f, dx }); return el; };
    const sky = layer("rk2-sky", 1, 0);
    const stars = add(root, "div", "rk2-stars"); W.stars = stars;
    { const r = rnd(3); let h = ""; for(let i = 0; i < 200; i++){ const s = (.5 + r() * 1.3).toFixed(2);
        h += '<i style="left:' + Math.round(-1400 + r() * 4133) + 'px;top:' + Math.round(-500 + r() * 1750) + 'px;scale:' + s + ';animation-delay:' + (r() * 3).toFixed(2) + 's"></i>'; }
      stars.innerHTML = h; }
    W.layers.push({ el: stars, f: .03, dx: .06 });
    const far = layer("rk2-far", .35, .18);
    obj(far, "rk_planet_ring", 1010, 120 - 2770 * .35, 230, 230, PLANET("#C0573E", "#FFB37A", true));
    obj(far, "rk_planet_small", 250, 120 - 2250 * .35, 120, 120, PLANET("#5B4BC4", "#A99BFF", false));
    obj(far, "rk_nebula", 520, 40 - 2250 * .35, 620, 320, "");
    /* the Earth's curve comes up from below as the rocket climbs (it is under us at the edge of space, P6) and falls away
       again when the rocket goes on into deep space */
    const earth = layer("rk2-earthL", 0, .3); earth.fn = c => -0.4 * Math.min(c, 2 * VH) + 1.4 * Math.max(0, c - 2 * VH);
    /* (round 11) with Codex's Earth the ocean below starts under the picture and is its bottom colour; the picture's lower edge
       fades into it (CSS .rk2-earth-art), so the land does not end in a straight cut on a tall screen */
    const EA = !!ART("rk_earth");
    const ofill = add(earth, "i", "rk2-fill rk2-fill-ocean", "left:-1700px;top:" + px(470 + 0.4 * 2 * VH + (EA ? 220 : 300)) + ";width:4733px;height:1200px");
    if(EA) ofill.style.background = "#1A71C3";
    const eimg = obj(earth, "rk_earth", -200, 470 + 0.4 * 2 * VH, 1733, 320, EARTH);
    if(EA) eimg.classList.add("rk2-earth-art");
    const near = layer("rk2-near", 1, .8);
    /* the ground and the cloud sea carry on beyond the stage's sides and below it */
    const gfill = add(near, "i", "rk2-fill rk2-fill-grass", "left:-1700px;top:744px;width:4733px;height:1200px");
    if(ART("rk_ground")) gfill.style.background = "#428A19";   /* (round 11) the colour along the bottom of Codex's ground */
    /* (round 4, point 10 "fill the same bg outside the 16:9") the land runs on past both edges: the ground mirrored, so the
       hills meet it without a step */
    for(const x of [-1333, 1333]) obj(near, "rk_ground", x, 520, 1333, 230, GROUND).style.transform = "scaleX(-1)";
    obj(near, "rk_ground", 0, 520, 1333, 230, GROUND);
    /* (round 11) Codex's decks are drawn a little from above, so the deck's top face sits lower in the picture than the stand-in's
       (whose top edge is the deck): each picture is lifted until the middle of its top face is under the rocket's nozzle (FOOT).
       DECK = that row in the picture's own px (the files are drawn at 2x). The tower's lattice is drawn thin: it is shown twice
       as wide, on the same centre line, so it reads as a launch tower and not an aerial. */
    const FOOT = DOCK - RH + 6 + Math.round(RH * 358 / 420) + 2, DECK = { rk_pad: 104, rk_skydock: 116, rk_station: 114 };
    const deckY = n => ART(n) ? FOOT - Math.round(DECK[n] / 2 * SC) : DOCK;
    /* (round 12) a soft shadow on the grass under the pad's feet and the tower's foot: they stand on the field. (round 38) every size
       scaled (SZ); the tower's foot TB a little below the pad's feet, as before */
    const padY = deckY("rk_pad"), TB = padY + SZ(158);
    if(ART("rk_pad")){ add(near, "i", "rk2-shadow", "left:" + px(PL + SZ(10)) + ";top:" + px(padY + SZ(128)) + ";width:" + px(SZ(330)) + ";height:" + px(SZ(26)));
      add(near, "i", "rk2-shadow", "left:" + px(TC - SZ(29)) + ";top:" + px(TB - SZ(14)) + ";width:" + px(SZ(58)) + ";height:" + px(SZ(16))); }
    if(ART("rk_tower")) obj(near, "rk_tower", TC - SZ(46), TB - SZ(420), SZ(92), SZ(420), TOWER); else obj(near, "rk_tower", TC - SZ(23), TB - SZ(420), SZ(46), SZ(420), TOWER);
    obj(near, "rk_pad", PL, padY, SZ(330), SZ(150), PAD);
    const cfill = add(near, "i", "rk2-fill rk2-fill-cloud", "left:-1700px;top:" + px(540 - VH + 150) + ";width:4733px;height:900px");
    const sea = obj(near, "rk_cloudsea", -40, 540 - VH, 1413, 210, CLOUDSEA);
    const sky2 = obj(near, "rk_skydock", XC - SZ(165), deckY("rk_skydock") - VH, SZ(330), SZ(140), SKYDOCK);
    const st3 = obj(near, "rk_station", XC - SZ(173), deckY("rk_station") - 2 * VH, SZ(350), SZ(140), STATION);
    /* (round 54, the user: "in the game part when first level loads bottom part of level 2 visible which should not happen") a level
       above the page's own is not shown until the rocket climbs to it (W.reveal at lift-off): level 2's cloud sea starts right at
       level 1's top edge, so it and its dock showed above the stage on a screen taller than 16:9 (the world runs on past the stage,
       round 4, point 10), and in P4's crane shot; the same for level 3's station above P5 */
    const LV = [[2, [sea, sky2]], [3, [st3]]];
    LV.forEach(([, els])=> els.forEach(e => e.classList.add("rk2-lv")));
    W.upTo = Math.floor(c0 / VH) + 1;
    W.root = root;
    W.apply = ()=>{ W.layers.forEach(l => l.el.style.translate = px(W.mx * l.dx) + " " + px(l.el.fn ? l.el.fn(W.c) : W.c * l.f));
      stars.style.opacity = String(Math.max(0, Math.min(1, (W.c - 300) / 900)));
      cfill.style.opacity = W.c > 700 ? "1" : "0";   /* (under the cloud sea - only once the camera is up there) */
      LV.forEach(([n, els])=> els.forEach(e => e.style.opacity = n <= W.upTo ? "" : "0")); };
    W.reveal = n =>{ if(n <= W.upTo) return; LV.forEach(([, els])=> els.forEach(e => e.classList.add("rk2-lv-fade"))); W.upTo = n; W.apply(); };
    W.apply();
    /* (round 37, point 10: "due to parallax effect when I move mouse the background also move which should not happen") the layers no
       longer lean with the pointer (W.mx stays 0) */
    return W;
  }
  return { VH, DOCK, RX, RW, RH, PR, world, SFX };
})();

/* (round 4, point 10) the rocket pages as one smooth flight:
   - P4: the camera cranes down onto the launch pad and zooms out while Swiftie introduces the game ("add some camera
     movement animation while introducing");
   - every page: after the question she closes the panel and flies into the rocket's window ("after introduction close the
     instruction panel and swifty will come inside the rocket");
   - a wrong can: the rocket coughs and wiggles, cartoon-style ("in case of wrong attempt the rocket will also wiggle");
   - the right can: fuel in, lift-off, the camera climbs one level and the rocket LANDS on the next page's dock ("the rocket
     will go up to then next station and will stay on the launch pad");
   - P5 / P6 open exactly as the page before ended (no fade between them): the camera pushes in, Swiftie comes out of the
     rocket and the panel opens from her ("swifty will come out of rocket and will form the instruction panel and after
     completing the intro she will again go inside the rocket");
   - P6: on into deep space (the stars streak), the rocket floats there.
   (round 38: "in the game part, no need to show swifty outside of rocket") Swiftie is at the rocket's window from the first frame
   on all three pages - she no longer flies in from her corner after the question (P4) nor comes out at the start (P5 / P6), and
   the camera's push-in on the window that went with that is gone. */
PVModules.HTO_ROCKET = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), P = HTOS.plan(d.a, d.b), KINDS = HTO.KINDS, CU = d.cues || {};
    const of = d.of || 3, stage = d.stage || 1, last = stage >= of, G = typeof gsap !== "undefined" && !K.reduce();
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    const safe = p => Promise.resolve(p).catch(e =>{ if(e !== C.STOP) console.error(e); });
    const { VH, DOCK, RX, RW, RH, SFX } = RK2;
    /* the camera: the world and the rocket in one layer (it zooms / pushes in); the panel and the cans stay put over it */
    const cam = K.add(sc, "div", "rk2-cam");
    const Wo = RK2.world(cam, (stage - 1) * VH);
    const rk = K.add(cam, "div", "rk2-rocket", "width:" + K.px(RW) + ";height:" + K.px(RH)); rk.innerHTML = RK2_ART(); K.setXY(rk, RX, DOCK - RH + 6);
    const face = rk.querySelector(".rk2-face");
    /* (round 37, point 10: "In game part, remove instruction, panel") no instruction band on these pages (body.no-band). (round 38)
       Swiftie in the window from the start, her corner self away (sw-away) on every page */
    document.body.classList.add("no-band", "band-mini", "sw-away");
    if(face) face.style.opacity = "1";
    /* (round 37, points 10 / 11: "make the main addition box bigger, remove label (ikai, dahai), and decorative element(dot) of the
       box/table, utilize as much space as possible, the option will be below the table, use the same color (only one color for
       different digit) for text" · "The table should look like this (uploaded image)") the panel fills the room right of the rocket
       down to the cans' row under it; the sum in it as big as fits (one size on P4-P6: the room for the most borrow marks any of
       them shows, P6's two); no place words, no dots, every digit navy (written mono). The answer row shows its known digits and a
       "?" in the asked column (data.ask); the cans carry one digit each */
    const ASK = d.ask || "o", rkMK = p => Math.max(0, ...KINDS.map(k => p.steps.filter(st => st.lend && (st.k === k || st.from === k)).length));
    const MKX = Math.max(1, ...CARD.slides.filter(x => x.type === "HTO_ROCKET" && x.data).map(x => rkMK(HTOS.plan(x.data.a, x.data.b)))), MK = rkMK(P);
    /* (round 38: "the options are touching the table and table size will be dynamic, it will resize as per need, when carry/borrow
       come it should get bigger, there are whitespace in the table so we can reduce it") the panel hugs the sum - PADX at its sides,
       PADY above and below - and stands on PB; the cans' row is GAP clear of its 10 px base (TH) even at the top of their 8 px bob.
       When the borrowing is shown (WA2) it grows upward by the marks' height (grow) - its base, the rows and the cans stay put. F:
       as big as the tallest grown panel of P4-P6 lets it be (one size on all three). The panel and the cans share one centre line
       (CX) in the room right of the launch pad (RK2.PR) */
    /* (round 45, point 5: "increase space between table and options, also move the options litle upwards as its nearly touching
       the ground") the cans stand FOOT px clear of the screen's foot (was 8) and GAP px under the panel's base (was 28); the sum
       gives up the height (F) */
    const CANH = 150, GAP = 56, TH = 10, BOB = 8, FOOT = 36, PB = 750 - FOOT - CANH - BOB - GAP - TH, PTMIN = 10, PADX = 40, PADY = 22, SH = 6;
    const markH = (f, n)=> n ? Math.ceil(.56 * f * (1.4 * n + .04)) + 8 : 0;
    const F = Math.min(96, Math.floor((PB - PTMIN - 2 * PADY - SH - 9) / (5.06 + .56 * (1.4 * MKX + .04)))), SU = HTOS.sumOf(F, false);
    const rowsH = SU.bh + SU.p1 + SU.p2, h0 = 2 * PADY + SH + rowsH, top = PB - PADY - SH - rowsH;
    const PW = Math.round(SU.dw + 1.25 * F) + 2 * PADX, CX = Math.round((RK2.PR + 20 + 1317) / 2), PX = CX - PW / 2;
    const panel = K.add(sc, "div", "rk-panel rk2-panel rk3-panel"); K.setXY(panel, PX, PB - h0); panel.style.width = K.px(PW); panel.style.height = K.px(h0);
    const grow = ()=>{ const h1 = h0 + markH(F, MK); if(h1 === h0) return Promise.resolve();
      if(!G){ panel.style.top = K.px(PB - h1); panel.style.height = K.px(h1); return Promise.resolve(); }
      return new Promise(r => gsap.to(panel, { top: PB - h1, height: h1, duration: .5, ease: "back.out(1.3)", onComplete: r })); };
    const W = HTOS.written(sc, P, { x: CX - (SU.dw - 1.05 * F) / 2, ys: SU.ys(top + SU.bh / 2), F, plain: true, mono: true });
    KINDS.forEach(k =>{ if(k !== ASK) W.show(k, P.R[k], "pvs-known"); });
    const V = HTOS_lines(C, CU, W, null);
    W.all().concat([panel]).forEach(e => e.classList.add("pv-hide"));
    let exch = false, Mq = null;
    /* the borrowing shown on the sum (WA2) - every exchange the sum needs, as the pages show it */
    const showEx = async ()=>{ if(exch) return; exch = true; await grow(); await C.wait(150);
      for(const st of P.steps) if(st.lend){ W.litD("a", st.k, true); W.amber(st.k); await W.exchange(st, true); await C.wait(300); W.litD("a", st.k, false); } };
    /* (round 37, point 11: "WA2 - see the screenshot") the 2nd wrong try: the borrowing on the sum, and the "?" column's two digits
       lit yellow - its top one as it stands after the borrowing - until the next tap. (round 45, point 5: "in game, 2nd wrong attempt
       me no vo should play") no line - «फिर से सोचिए।» is gone */
    const litAsk = ()=>{ W.unlit(); W.litD("a", ASK, true); W.litD("b", ASK, true); };
    const wa2 = async ()=>{ await showEx(); litAsk(); };
    const puffs = (n, y, big)=>{ for(let i = 0; i < n; i++){ const p = K.add(sc, "i", "rk-smoke rk2-smoke");
      K.setXY(p, RX + RW / 2 - 35 + (i - (n - 1) / 2) * (big ? 34 : 18), y + (i % 2) * 10); p.style.animationDelay = (i * .06) + "s"; if(big) p.style.setProperty("--s", "2.8"); setTimeout(()=> p.remove(), 2300); } };
    const tweens = (fn)=> new Promise(r => fn(r));

    /* ---- the camera ---- */
    const camAt = (x, y)=>{ if(G) gsap.set(cam, { transformOrigin: K.px(x) + " " + K.px(y) }); };
    /* P4: a crane shot - from above the pad, zoomed in on the rocket, down and out to the whole launch site */
    const craneIn = ()=>{ if(!G) return Promise.resolve(); const c0 = Wo.c; camAt(RX + RW / 2, DOCK - RH * .45);
      gsap.fromTo(cam, { scale: 1.24 }, { scale: 1, duration: 3.8, ease: "power2.inOut" }); SFX.swish(2.6);
      return tweens(r => gsap.fromTo(Wo, { c: c0 + 240 }, { c: c0, duration: 3.8, ease: "power2.inOut",
        onUpdate: ()=>{ if(!sc.isConnected) return; Wo.apply(); gsap.set(rk, { y: Wo.c - c0 }); }, onComplete: r })); };

    /* (round 5, point 10: "in case of wrong attempt swifty expression will change just like in the rest of the file") her face in
       the window turns to the try-again one for a moment (the corner's setSwMood("tryagain") look), then back */
    let moodT = 0;
    const faceMood = (name, ms)=>{ if(!face) return; clearTimeout(moodT); face.setAttribute("href", "assets/sw_head_" + name + ".webp");
      if(ms) moodT = setTimeout(()=>{ if(sc.isConnected && !rk.classList.contains("rk2-fuel")) face.setAttribute("href", "assets/sw_head_talking.webp"); }, ms); };
    /* a wrong can: the engine coughs and the rocket wiggles - squashed, a hop, a wobble */
    const cough = ()=>{ SFX.cough(); puffs(3, DOCK - 40, false); faceMood("tryagain", 2200);
      if(!G) return; gsap.killTweensOf(rk); gsap.set(rk, { transformOrigin: "50% 100%" });
      gsap.timeline({ onComplete: ()=> gsap.set(rk, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 }) })
        .to(rk, { scaleY: .84, scaleX: 1.12, duration: .09, ease: "power2.out" })
        .to(rk, { y: -22, scaleY: 1.08, scaleX: .94, rotation: -4, duration: .15, ease: "power2.out" })
        .to(rk, { y: 0, scaleY: .94, scaleX: 1.05, rotation: 3, duration: .12, ease: "power2.in" })
        .to(rk, { keyframes: [{ rotation: -9, x: -7, scaleY: 1, scaleX: 1, duration: .07 }, { rotation: 8, x: 6, duration: .07 }, { rotation: -6, x: -4, duration: .07 },
                              { rotation: 4, x: 3, duration: .07 }, { rotation: -2, x: -1, duration: .07 }, { rotation: 0, x: 0, duration: .08 }], ease: "sine.inOut" }); };
    /* the right can: its number into the answer (point 5), then the can into the rocket - the fuel goes in, the rocket lights up */
    const fuel = async can =>{
      /* (round 37) the can's one digit into the "?" box */
      await HTOS.flyDigits(sc, can.querySelector(".rk-num") || can, P.R[ASK], { ans: ()=> W.ans(ASK), F: W.F, bh: W.bh }, ()=> W.set(ASK, P.R[ASK])); W.done(); K.pop(W.q);
      const a = K.centre(can, sc), b = K.centre(rk.querySelector(".rk2-inlet"), sc), f = can.cloneNode(true);
      f.classList.add("rk-fly"); f.classList.remove("mq-opt", "correct", "pvs-reveal", "hint-on"); sc.appendChild(f);
      const w = can.offsetWidth, h = can.offsetHeight; f.style.width = K.px(w); f.style.height = K.px(h); K.setXY(f, a.x - w / 2, a.y - h / 2);
      can.style.visibility = "hidden"; try{ playSfxFile("tt_tray_fly", .6); }catch(e){}
      if(G) await tweens(r => gsap.to(f, { keyframes: [{ x: (b.x - a.x) * .5, y: -170, rotation: -200, scale: .85, duration: .45, ease: "power1.out" },
                                                     { x: b.x - a.x, y: b.y - a.y, rotation: -380, scale: .16, duration: .4, ease: "power2.in" }], onComplete: r }));
      f.remove(); SFX.glug();
      rk.classList.add("rk2-fuel"); if(face) face.setAttribute("href", "assets/sw_head_celebrate.webp");
      try{ const c = K.centre(rk, sc); K.sparkles({ sc }, c.x, c.y, 16); }catch(e){}
      if(G) gsap.fromTo(rk, { scale: 1 }, { scale: 1.05, duration: .18, yoyo: true, repeat: 1, ease: "power1.out", transformOrigin: "50% 100%" });
      SFX.fuel(); SFX.powerUp(); await C.wait(500); };
    /* lift-off: the engine roars, smoke, the panel and the cans go, the rocket climbs and the camera with it - one level -
       and it comes down on the next dock (P6: on into deep space) */
    const liftoff = async ()=>{
      SFX.ignite(); await C.wait(320);
      rk.classList.add("rk2-burn"); SFX.roar(last ? 4.2 : 3.6); puffs(9, DOCK - 30, true); setTimeout(()=>{ if(sc.isConnected) SFX.climb(3); }, 700);
      if(G) gsap.fromTo(Wo.root, { x: -3 }, { x: 3, duration: .05, repeat: 15, yoyo: true, ease: "none", onComplete: ()=> gsap.set(Wo.root, { x: 0 }) });
      await C.wait(850);
      const gone = [panel].concat(W.all(), Mq ? [Mq.box] : []);
      if(!G){ gone.forEach(e => e.style.opacity = "0"); Wo.reveal(stage + 1); Wo.c = stage * VH; Wo.apply(); if(last) rk.style.opacity = "0"; else rk.classList.remove("rk2-burn", "rk2-fuel"); await C.wait(400); return; }
      gsap.to(gone, { opacity: 0, y: 70, duration: .5, ease: "power2.in", stagger: .03 });
      sc.classList.add("rk2-flying");
      const tl = gsap.timeline();
      tl.to(rk, { y: -300, duration: 1.5, ease: "power2.in" }, 0)
        .call(()=> Wo.reveal(stage + 1), null, .2)   /* (round 54) the next level comes into view as the camera starts to climb */
        .to(Wo, { c: stage * VH, duration: 3.1, ease: "power2.inOut", onUpdate: ()=>{ if(!sc.isConnected){ tl.kill(); return; } Wo.apply(); } }, .2)
        .to(rk, { rotation: 2.5, duration: .35, yoyo: true, repeat: 5, ease: "sine.inOut" }, .6);
      if(!last){
        /* the next dock comes down under it as the camera slows: it lands */
        tl.call(()=>{ sc.classList.remove("rk2-flying"); SFX.retro(); }, null, 2.2)
          .to(rk, { y: 0, rotation: 0, duration: 1.45, ease: "power2.out" }, 1.85);
      } else {
        /* P6: on into deep space - the stars streak, the rocket comes to the middle and floats there */
        tl.call(()=>{ Wo.stars.classList.add("rk2-warp"); SFX.warp(); }, null, 2.2)
          .to(Wo, { c: stage * VH + 520, duration: 1.6, ease: "power1.inOut", onUpdate: Wo.apply }, 3.3)
          .to(rk, { x: 666 - RX - RW / 2, y: 375 - (DOCK - RH) - RH / 2, scale: 1.12, rotation: 0, duration: 1.5, ease: "power2.inOut" }, 3.3)
          .call(()=>{ Wo.stars.classList.remove("rk2-warp"); rk.classList.remove("rk2-burn"); rk.classList.add("rk2-idle", "rk2-float"); }, null, 4.8);
      }
      await new Promise(r => tl.eventCallback("onComplete", r));
      sc.classList.remove("rk2-flying");
      if(!last){
        /* touch-down: the flame out, a puff, a squash; the fuel spent, Swiftie smiling in the window - P5 / P6 open on this */
        rk.classList.remove("rk2-burn", "rk2-fuel"); if(face) face.setAttribute("href", "assets/sw_head_talking.webp");
        SFX.land(); SFX.clank(); puffs(4, DOCK - 26, false); try{ PVSFX.land(); }catch(e){}
        await tweens(r => gsap.fromTo(rk, { scaleY: .92 }, { scaleY: 1, duration: .55, ease: "elastic.out(1.4,.35)", transformOrigin: "50% 100%", onComplete: r }));
        await C.wait(250);
      } else { try{ confettiCannon(); }catch(e){} try{ const c = K.centre(rk, sc); K.sparkles({ sc }, c.x, c.y, 22); }catch(e){} setSwMood("happy"); await V.sayIf("launch");
        /* (round 5, point 10: "and at last the rocket will fly and get out of screen") the engine lights again and it shoots up
           and away off the top of the screen */
        rk.classList.remove("rk2-float", "rk2-idle"); SFX.ignite(); await C.wait(300); rk.classList.add("rk2-burn"); SFX.roar(1.8); SFX.zoom();
        if(G){ await tweens(r => gsap.to(rk, { keyframes: [{ y: "+=26", scaleY: .94, duration: .28, ease: "power2.out" },
                                                        { y: "-=" + (DOCK + 700), scaleX: .8, scaleY: .88, duration: 1.25, ease: "power3.in" }], onComplete: r })); }
        rk.style.opacity = "0"; await C.wait(300); }
    };
    K.run(C, async ()=>{
      let crane = null;
      /* (round 38) P4: the crane shot, Swiftie already at the window; P5 / P6 open as the page before ended (no push-in, she stays in) */
      if(stage === 1){ crane = craneIn(); await C.wait(1600); }
      else await C.wait(450);
      K.show(panel); await C.wait(150); W.all().forEach(e => K.show(e));
      if(C.has("game")) await V.say("game");
      await crane; await C.wait(150);
      /* (round 45, point 5: "no need of VO for inactive in game, but only in case of 3rd wrong ateempt, then only can play inactive
         VO") idleVo: the cans still breathe after the idle time, but the reminder line plays only from the 3rd wrong try (the reveal) */
      await K.mcq(C, { options: d.options, answer: P.R[ASK], y: 0, reask: "prompt", idleVo: n => n >= 3,
        /* (round 37, point 10: "the option will be below the table") the cans in a row under the panel */
        onReady: M =>{ Mq = M; M.box.classList.add("rk-cans", "rk-row"); M.box.style.top = K.px(PB + TH + GAP + BOB); M.box.style.left = K.px(CX - 320); M.box.style.right = "auto"; M.box.style.width = "640px";
          /* (round 45, point 5: "for options font size will same as table's text") each can's digit at the sum's own size (F) */
          M.els.forEach((o, i)=>{ const v = o.textContent; o.innerHTML = HTO_CAN() + '<span class="rk-num" style="font-size:' + K.px(F) + '">' + v + '</span>'; o.style.setProperty("--bob", (i * .45) + "s"); SFX.bloop(i);
            /* (round 39: "in the game part at p6, there is blue fuel box which is matching with the sky/space color") out in space the
               cans are warm orange (style.css .rk-warm; Codex's rk_can_space once delivered) */
            if(stage >= 3){ o.classList.add("rk-warm"); const own = codexArt("rk_can_space"), im = o.querySelector(".rk-can-pic > img");
              if(own && im){ im.src = own; im.parentElement.classList.add("rk-own"); } } });
          M.open(); V.say("prompt").then(()=>{ if(C.alive()) M.ready(); }, ()=>{}); },   // (round 38: she is in the rocket already - no fly-in)
        onWrong: ()=> cough(),
        onRight: async o =>{
          GameBus.emit("hto_sub_solved", { slide_id: slide.id, phase: slide.phase, value: !C.late, first_try: !C.late, regroups: P.steps.filter(s => s.lend).length,
            latency_ms: Date.now() - state.slideStart, abstract: true });
          await fuel(o); },
        sayCorrect: ()=>{ W.unlit(); return V.cue("correct", [[.05, ()=> W.lit("q", true)], [.985, ()=> W.unlit()]]); },
        after: async ()=>{ await liftoff(); await C.wait(200); },
        /* (round 37, point 11) WA1 the wiggle and the wrong sound only (onWrong / the card's shake - no line); WA2 above; WA3 «सही उत्तर
           … है।» - the right can glows, the others off; the child taps it */
        ladder: async (k, M)=>{
          if(k === 1){ W.unlit(); }
          else if(k === 2){ await wa2(); }
          else { W.unlit(); M.lock(); M.right.classList.add("pvs-reveal"); const rv = o => V.say("reveal", o); await rv(); M.reask = rv; } } });
    });
  }
};

/* [cover hto_break] (MT03A01_L02_S07 round 9: "simplify the cover page more, as if you see my file1 cover page its too simple yet
   attractive") File1's kind of cover: one illustrated scene, the two children at the table, and only a few blocks telling THIS
   lesson's one idea - borrowing. One hundred drops onto the table; it breaks into ten tens (1 सैकड़ा = 10 दहाई); three tens are
   taken away; the seven left close up and hop, and the children cheer. Then the Play button. Played once, no sounds.
   Art: assets/codex/cover_scene.webp (codex.md) when it exists, else the room from round 2 (assets/cover25/room.webp);
   the children: assets/cover25/girl.webp, boy.webp. */
(function(){
  const hero=CARD.landing_hero,gate=$("startGate");
  if(!hero||hero.kind!=="hto_break"||!gate||typeof gsap==="undefined")return;
  const card=gate.querySelector(".sg-card");if(!card)return;
  gate.classList.add("sg-tt","sg-story");
  const TAKE=hero.take||3;
  const has=f=>Object.prototype.hasOwnProperty.call(ASSET_SIZES,f);
  const bg=has("assets/codex/cover_scene.webp")?"assets/codex/cover_scene.webp":"assets/cover25/room.webp";
  const scene=document.createElement("div");scene.className="cb-scene cb-break";
  scene.setAttribute("role","img");scene.setAttribute("aria-label",CARD.title.hi);
  scene.innerHTML='<img class="cb-art" src="'+bg+'" alt="">'+
    '<img class="cb-child cb-girl" src="assets/cover25/girl.webp" alt="">'+
    '<img class="cb-child cb-boy" src="assets/cover25/boy.webp" alt="">'+
    '<i class="cb-ring"></i>';
  card.insertBefore(scene,card.firstChild);
  /* scene px (1213 x 630): the tabletop from y 449, the children left / right (x < 345, x > 920), the Play button a circle at
     (606,548) r70 - the blocks stand on B, in the middle */
  const S=HTO.sizes(1.8),B=470,RW=S.rodW,RH=S.rodH,FW=S.flatW,CX=606,GAP=12;
  const sprite=(kind,z)=>{const im=document.createElement("img");im.className="cb-block";im.src=HTO.SRC(kind);im.alt="";im.style.zIndex=String(z);scene.appendChild(im);return im;};
  const flat={im:sprite("h",20),x:CX-FW/2,y:B-RH,w:FW,h:RH};
  const W10=10*RW+9*GAP,x0=CX-W10/2;
  const rods=Array.from({length:10},(_,j)=>({im:sprite("t",30+j),x:x0+j*(RW+GAP),y:B-RH,w:RW,h:RH}));
  const left=rods.slice(0,10-TAKE),shift=(W10-((10-TAKE)*RW+(9-TAKE)*GAP))/2;
  const girl=scene.querySelector(".cb-girl"),boy=scene.querySelector(".cb-boy"),ring=scene.querySelector(".cb-ring");
  const glints=Array.from({length:6},()=>{const e=document.createElement("i");e.className="cb-glint";scene.appendChild(e);return e;});
  const built=()=>{if(!window.__sgCoverBuilt){window.__sgCoverBuilt=true;document.dispatchEvent(new Event("sg-cover-built"));}};
  const tl=gsap.timeline({paused:true,onComplete:built});scene._coverTimeline=tl;
  tl.set([flat,...rods].map(b=>b.im),{opacity:0,scale:1,rotation:0},0);
  [flat,...rods].forEach(b=>tl.set(b.im,{x:b.x,y:b.y,width:b.w,height:b.h},0));
  tl.set([ring,...glints],{opacity:0},0).set([girl,boy],{rotation:0,scale:1},0);
  function burst(cx,cy,t,k){
    tl.fromTo(ring,{x:cx-100,y:cy-70,scale:.3*k,opacity:.8},{scale:1.3*k,opacity:0,duration:.6,ease:"power2.out",immediateRender:false},t);
    glints.forEach((e,i)=>{const a=i*Math.PI/3;
      tl.fromTo(e,{x:cx,y:cy,scale:.2,opacity:0,rotation:45},{x:cx+Math.cos(a)*80*k,y:cy+Math.sin(a)*70*k,opacity:1,scale:1,duration:.28,immediateRender:false},t)
        .to(e,{opacity:0,scale:.2,duration:.3},t+.28);});
  }
  /* 1 - one hundred drops onto the table; the girl looks */
  tl.fromTo(flat.im,{y:flat.y-260,opacity:0},{y:flat.y,opacity:1,duration:.6,ease:"bounce.out",immediateRender:false},.4)
    .to(girl,{rotation:2,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},1.0);
  /* 2 - it wobbles and breaks into ten tens, which fan out along the table */
  tl.to(flat.im,{keyframes:[{rotation:-4,duration:.09},{rotation:4,duration:.09},{rotation:-3,duration:.09},{rotation:0,duration:.09}]},1.8)
    .to(flat.im,{scale:1.12,opacity:0,duration:.22,ease:"power2.in"},2.2);
  burst(CX,flat.y+RH/2,2.2,1.1);
  rods.forEach((b,j)=>tl.fromTo(b.im,{x:CX-RW/2,scale:.4,opacity:0},{x:b.x,scale:1,opacity:1,duration:.5,ease:"back.out(1.6)",immediateRender:false},2.3+j*.05));
  /* 3 - three tens are taken away, one by one, each in a poof */
  let t=3.6;
  for(let n=0;n<TAKE;n++){const b=rods[9-n];
    tl.to(b.im,{y:b.y-46,scale:1.15,opacity:0,duration:.42,ease:"power2.out"},t);burst(b.x+b.w/2,b.y+b.h/2,t+.05,.7);t+=.36;}
  /* 4 - the seven left close up to the middle and hop; the children cheer */
  t+=.35;
  tl.to(left.map(b=>b.im),{x:"+="+shift,duration:.45,ease:"power2.inOut"},t)
    .to(left.map(b=>b.im),{y:"-=14",duration:.18,yoyo:true,repeat:1,ease:"power1.out",stagger:.04},t+.55)
    .to(boy,{rotation:-2,scale:1.03,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},t+.55)
    .to(girl,{rotation:2,scale:1.03,duration:.4,yoyo:true,repeat:1,ease:"sine.inOut"},t+.65);
  let restart=true;
  document.addEventListener("sg-greeting-start",()=>{if(tl.progress()<1)restart=true;});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)tl.pause();});
  const tick=()=>{
    if(!scene.isConnected){tl.kill();return;}
    const active=document.body.classList.contains("is-start")&&!gate.classList.contains("hidden")&&!document.getElementById("bootLoader");
    if(scene._reviewHold||!active||document.hidden||(typeof GamePause!=="undefined"&&GamePause.paused))tl.pause();
    else if(matchMedia("(prefers-reduced-motion:reduce)").matches){tl.pause().seek(tl.duration());restart=false;built();}
    else {if(restart){tl.restart();restart=false;}else tl.play();}
    const tt=tl.time();scene.dataset.phase=tt<1.8?"drop":tt<3.6?"break":tl.progress()<1?"take":"done";
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
/* [cover hto_write] (MT03A01_L02_S07 round 12, point 4: "in cover page, we don't need the similar bg of file1, as intro says
   «3 अंको की संख्या ऊपर नीचे लिख के घटाना सीखेंगे…» so we need something relevant to that and if kids are not needed then
   don't use it") a chalkboard, and on it the lesson's own written sum (HTOS.written: the same digit boxes as the pages), written
   in step with the greeting (vo_landing, 9.8 s: «नमस्ते दोस्तों! मैं हूँ स्विफ्टी! तीन-अंकीय संख्याओं का घटाव। आज हम इन्हें
   ऊपर-नीचे लिखकर घटाना सीखेंगे।»; its words' times: नमस्ते .28, मैं 2.0, तीन-अंकीय 3.84, घटाव 5.23, ऊपर-नीचे 7.16, घटाना 8.25,
   end 9.46 s). (round 20, point 3) no column bands, no boy; Swiftie keeps the left corner.
   (round 32, point 1: "In cover page we don't need to show the numbers horizontally, and don't need to show the carry/borrow and
   its animaition, we will simply show the numbers and subtraction, also how more creative we can go in the cover page and make it
   interesting") the sum is written straight into its columns - never side by side - and needs no exchange (586 − 234, the card's
   landing_hero): no cut, no "+10". A chalk stick from the board's ledge writes it, each digit wiping in under the chalk with a puff
   of chalk dust; the board's corner doodles draw themselves first:
     नमस्ते दोस्तों - 586 · मैं हूँ स्विफ्टी - "−" and 234 under it, digit under digit · तीन-अंकीय - each column's two digits nod ·
     घटाव - the minus nods, the chalk draws the line, the answer boxes come · ऊपर-नीचे - a chalk arrow from the top number down to
     the bottom one · घटाना सीखेंगे - column by column, ones first: its two digits nod and the chalk writes the answer digit · the
     answer turns green in a burst of light, the chalk goes back to the ledge, the doodle star twinkles.
   (round 37, point 1: "cover page, use only one color of text, and keep the answer as "?"") the digits are all navy (the pages'
   plain sum - no place colours) and the answer is never written: at «घटाना सीखेंगे» each column's two digits nod and then its "?",
   ones first; no green, no burst - the chalk goes back to the ledge and the star twinkles.
   It restarts with the greeting, plays once, no sounds. Art: assets/codex/cover_board.webp (codex.md) when it exists, else the
   board drawn in style.css (.cw-*).
   (round 45, point 1: "In cover page, no need of box for text, just white text will be written with chowk animation") no digit
   boxes: the sum is chalk on the board - each numeral, the minus, the line and the three "?" hand-written stroke by stroke (one
   path a stroke, drawn by its dash; a chalk-grain filter), the chalk stick's tip on the stroke as it goes, a puff of dust after
   each. (round 45, point 2: the SME's new greeting, 6.1 s: «नमस्ते दोस्तों! मैं हूँ स्विफ्टी! आज हम तीन-अंकीय संख्याओं को घटाना
   सीखेंगे।» - its speech: नमस्ते .28-1.2, मैं 1.4-2.4, आज हम 2.94-3.43, तीन-अंकीय 3.58, घटाना ~4.9, सीखेंगे ~5.3, end 5.75 s; no
   «ऊपर-नीचे» now, so no arrow): नमस्ते दोस्तों - 586 · मैं हूँ स्विफ्टी - "−" and 234 under it · तीन-अंकीय - each column's two digits
   nod · घटाना - the minus nods, the chalk draws the line · सीखेंगे - the "?" under each column, ones first · the chalk back on the
   ledge, the star twinkles.
   (round 49: "bring back the old cover page, we need to make that cover page interesting" - the round-47 game cover is gone, this
   chalkboard is back as it was, with more life around it; the sum itself is unchanged) each "?" is written in a burst of yellow
   sparkles. Once it is all written the cover keeps moving until Play: the three "?" bob one after another (ones first), the doodle
   star twinkles, and a few stars twinkle in the card's empty corners.
   (round 50: "remove blocks and at the bottom") round 49's blocks beside the board are gone. (round 50, the user's pick of four
   ideas: "Chalk rocket") once the "?" are written, a small chalk rocket draws itself right of the sum, by the star doodle; it lifts
   off in a puff of chalk dust, zooms once around the sum (up, over the top, down the left, under the "?", up the right) leaving chalk
   stars that fade, and lands back by the star, which twinkles. While the cover waits for Play it wiggles now and then. */
(function(){
  const hero=CARD.landing_hero,gate=$("startGate");
  if(!hero||hero.kind!=="hto_write"||!gate||typeof gsap==="undefined")return;
  const card=gate.querySelector(".sg-card");if(!card)return;
  gate.classList.add("sg-tt","sg-story");
  const K=PVK,has=f=>Object.prototype.hasOwnProperty.call(ASSET_SIZES,f),ART="assets/codex/cover_board.webp",art=has(ART),NS="http://www.w3.org/2000/svg";
  const scene=document.createElement("div");scene.className="cb-scene cw-scene cw-chalk-sum"+(art?" cw-art":"");
  scene.setAttribute("role","img");scene.setAttribute("aria-label",CARD.title.hi);
  /* the board's chalk doodles in its corners (face px 701 x 358): a plus, a dash, a star, a smile and its eyes, two strokes -
     each one draws itself (pathLength 1: the dash offset 1 -> 0) */
  const DOODLE='<svg viewBox="0 0 701 358" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".26">'+
    '<path pathLength="1" d="M44 58h30M59 43v30"/><path pathLength="1" d="M98 58h26"/>'+
    '<path class="cw-star" pathLength="1" d="M626 54l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"/>'+
    '<path pathLength="1" d="M44 282q36 26 72 0"/><path pathLength="1" d="M62 268v-7M98 268v-7"/><path pathLength="1" d="M612 292h40M612 306h40"/></g></svg>';
  scene.innerHTML=(art?'<img class="cb-art" src="'+ART+'" alt="">':'<i class="cw-board"></i><i class="cw-tray"><b class="cw-chalk cw-chalk2"></b><b class="cw-duster"></b></i>')+
    '<i class="cw-doodle">'+DOODLE+'</i>';
  card.insertBefore(scene,card.firstChild);
  /* (round 49) small stars twinkle in the card's empty corners (scene px; CSS .cw-tw - they run while the cover is live: .cw-live) */
  [[62,94,18,"#FFC93C",0],[1148,72,22,"#F29A2E",.8],[204,250,14,"#4A8BE6",1.6],[1166,248,16,"#59B54A",2.3],[110,402,14,"#F29A2E",1.2]].forEach(([x,y,s,col,d])=>
    K.add(scene,"i","cw-tw","left:"+x+"px;top:"+y+"px;width:"+s+"px;height:"+s+"px;background:"+col+";animation-delay:"+d+"s"));
  const doodles=[...scene.querySelectorAll(".cw-doodle path")],star=scene.querySelector(".cw-star");
  /* the chalk's own layer at the scene's size (1213 x 630): the strokes (one svg) and the stick, the dust */
  const stg=K.add(scene,"div","pv-stage cw-sum");
  /* each numeral as a hand's strokes in a 60 x 90 box (one path a stroke, in writing order) */
  const GLYPH={"0":["M30 6C11 6 6 28 6 45C6 63 12 84 30 84C48 84 54 63 54 45C54 28 49 6 30 6"],"1":["M15 22L33 7L33 84"],
    "2":["M8 27C10 13 19 6 31 6C44 6 52 15 52 27C52 42 39 53 8 84L55 84"],
    "3":["M9 17C15 9 23 6 31 6C44 6 51 14 51 25C51 37 41 43 27 43C43 43 54 51 54 64C54 77 43 85 30 85C20 85 12 80 7 72"],
    "4":["M39 6L6 58L56 58","M40 32L40 85"],"5":["M50 7L15 7L11 40C18 35 25 33 32 33C45 33 54 43 54 57C54 73 43 84 29 84C19 84 11 79 7 72"],
    "6":["M47 12C41 7 36 6 30 6C15 6 7 24 7 48C7 70 16 84 31 84C45 84 53 73 53 60C53 47 44 38 31 38C20 38 11 45 8 55"],"7":["M7 7L53 7L24 85"],
    "8":["M30 44C16 44 10 36 10 25C10 13 19 6 30 6C41 6 50 13 50 25C50 36 44 44 30 44C14 44 6 54 6 65C6 77 16 85 30 85C44 85 54 77 54 65C54 54 46 44 30 44"],
    "9":["M52 33C49 44 41 50 30 50C17 50 8 41 8 28C8 15 18 6 30 6C44 6 52 16 52 34C52 60 46 84 26 84C19 84 13 81 9 76"],
    "?":["M12 24C12 12 21 6 31 6C42 6 50 13 50 24C50 34 44 39 37 44C32 48 30 52 30 61","M30 79L30 81"],"-":["M4 45L48 45"]};
  /* scene px: the board's face x 270-943, y 137-464 (the title over y 29-118, the Play button under the ledge). The three rows and
     the line between the second and third, centred on the face; the columns pitch PX apart, the minus to the left of the second */
  const A=+hero.a||586,B=+hero.b||234,GH=80,SC=GH/90,GW=60*SC,PX=74,GAP=16,LG=14,LW=6;
  const total=3*GH+GAP+2*LG+LW,y1=(137+464)/2-total/2,y2=y1+GH+GAP,ly=y2+GH+LG+LW/2,y3=ly+LW/2+LG;
  const MW=48*SC,MG=26,bw=MW+MG+2*PX+GW,x0=606-bw/2,cx=[0,1,2].map(i=>x0+MW+MG+i*PX);
  const svg=document.createElementNS(NS,"svg");svg.setAttribute("class","cw-ink");svg.setAttribute("viewBox","0 0 1213 630");svg.setAttribute("aria-hidden","true");
  svg.innerHTML='<defs><filter id="cwChalkF" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">'+
    '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/>'+
    '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>'+
    '<feTurbulence type="fractalNoise" baseFrequency="1.7" numOctaves="1" seed="9" result="g"/>'+
    '<feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2.4 0 0 0 2.05" result="ga"/>'+
    '<feComposite in="d" in2="ga" operator="in"/></filter></defs><g class="cw-chalkg" filter="url(#cwChalkF)"></g>';
  stg.appendChild(svg);const ink=svg.querySelector(".cw-chalkg");
  /* a glyph at (x, y) (its box's top left): an outer group places it, the inner one (its centre the origin) nods */
  const glyph=(ch,x,y)=>{const o=document.createElementNS(NS,"g");o.setAttribute("transform","translate("+x.toFixed(1)+" "+y.toFixed(1)+") scale("+SC.toFixed(4)+")");
    const g=document.createElementNS(NS,"g");g.setAttribute("class","cw-g");o.appendChild(g);ink.appendChild(o);
    const ps=(GLYPH[ch]||[]).map(d=>{const p=document.createElementNS(NS,"path");p.setAttribute("d",d);if(ch==="\u25A1")p.setAttribute("class","cw-box");g.appendChild(p);return p;});
    return {g,ps,x,y,s:SC};};
  /* (round 52, the Lead: "Replace the question mark (?) with a dotted box"; the user: "keep the current title screen just remove ? and
     put box there") the "?" under each column is a chalk box of short dashes (as the pages' answer boxes), 60 x 82 in a glyph's box,
     its strokes the dashes in order round from its top - drawn dash after dash (writeBox) */
  GLYPH["\u25A1"]=(()=>{const w=60,h=82,y0=4,r=11,N=20,tmp=document.createElementNS(NS,"path");
    tmp.setAttribute("d","M"+r+" "+y0+"H"+(w-r)+"A"+r+" "+r+" 0 0 1 "+w+" "+(y0+r)+"V"+(y0+h-r)+"A"+r+" "+r+" 0 0 1 "+(w-r)+" "+(y0+h)+
      "H"+r+"A"+r+" "+r+" 0 0 1 0 "+(y0+h-r)+"V"+(y0+r)+"A"+r+" "+r+" 0 0 1 "+r+" "+y0+"Z");
    svg.appendChild(tmp);let P=0;try{P=tmp.getTotalLength();}catch(e){}const out=[];
    for(let i=0;i<N&&P>0;i++){const s=(i+.5)*P/N-P/N*.12,e=s+P/N*.24,q=[0,1,2].map(j=>tmp.getPointAtLength((s+(e-s)*j/2+P)%P));
      out.push("M"+q.map(z=>z.x.toFixed(1)+" "+z.y.toFixed(1)).join("L"));}
    tmp.remove();return out;})();
  const digits=n=>String(n).padStart(3," ").slice(-3).split("");
  const rowA=digits(A).map((c,i)=>c===" "?null:glyph(c,cx[i],y1)),rowB=digits(B).map((c,i)=>c===" "?null:glyph(c,cx[i],y2));
  const minus=glyph("-",x0,y2),qs=[0,1,2].map(i=>glyph("\u25A1",cx[i],y3));   // (round 52: boxes, were "?")
  const line=(()=>{const p=document.createElementNS(NS,"path");p.setAttribute("class","cw-line");
    p.setAttribute("d","M"+(x0-8).toFixed(1)+" "+ly.toFixed(1)+"L"+(cx[2]+GW+10).toFixed(1)+" "+ly.toFixed(1));ink.appendChild(p);return {g:null,ps:[p],x:0,y:0,s:1};})();
  /* (round 50: "Chalk rocket") the rocket's route, scene px, counter-clockwise around the sum from its place by the star (RX, RY - its
     middle; nose up) and back; its trail's chalk stars (12, evenly along the route), then the rocket itself (nose up at the origin,
     its size RS): body, porthole, two fins, flame - chalk strokes, drawn by their dash like the numerals */
  const RX=812,RY=262,RS=.85,RPATH="M812 262C812 190 770 155 700 155C600 155 470 151 410 192C370 220 372 300 392 350C410 400 420 446 520 448C600 450 700 450 760 430C820 410 812 330 812 262";
  const route=document.createElementNS(NS,"path");route.setAttribute("d",RPATH);route.setAttribute("style","fill:none;stroke:none");svg.appendChild(route);
  let RL=0;try{RL=route.getTotalLength();}catch(e){}if(!(RL>0))RL=1;
  const TRAIL=[...Array(12)].map((_,i)=>{const f=(i+.5)/12,q=route.getPointAtLength(f*RL),o=document.createElementNS(NS,"g"),p=document.createElementNS(NS,"path");
    o.setAttribute("transform","translate("+q.x.toFixed(1)+" "+q.y.toFixed(1)+")");p.setAttribute("class","cw-trail");p.setAttribute("d","M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z");
    o.appendChild(p);ink.appendChild(o);return {p,f};});
  const RK=(()=>{const o=document.createElementNS(NS,"g"),g=document.createElementNS(NS,"g");o.setAttribute("class","cw-rk");o.appendChild(g);ink.appendChild(o);
    const ps=["M0 -32C11 -22 13 -6 11 14L-11 14C-13 -6 -11 -22 0 -32Z","M-5 -14A5 5 0 1 0 5 -14A5 5 0 1 0 -5 -14","M-11 2L-19 18L-11 14","M11 2L19 18L11 14","M-6 18L-3 28L0 21L3 30L6 18"]
      .map(d=>{const p=document.createElementNS(NS,"path");p.setAttribute("d",d);g.appendChild(p);return p;});
    return {o,g,ps,flame:ps[4]};})();
  /* the rocket at share f of its route, its nose along the way; in flight it is a little smaller (it zooms away - and fits between
     the board's top edge and the numerals: 18 px) */
  const place=f=>{f=Math.max(0,Math.min(1,f));const L=f*RL,sc=RS*(1-.22*Math.max(0,Math.min(1,f/.08,(1-f)/.08))),q=route.getPointAtLength(L),a=route.getPointAtLength(Math.min(RL,L+1)),b=route.getPointAtLength(Math.max(0,L-1)),
      ang=Math.atan2(a.y-b.y,a.x-b.x)*180/Math.PI+90;
    RK.o.setAttribute("transform","translate("+q.x.toFixed(1)+" "+q.y.toFixed(1)+") rotate("+ang.toFixed(1)+") scale("+sc.toFixed(3)+")");};
  const prog={f:0};
  const stick=K.add(stg,"b","cw-stick");
  const REST={x:836,y:469,rotation:-4},ASIDE={x:872,y:300,rotation:-30},TIP={dx:22,dy:-15,rot:-52};
  const all=rowA.concat(rowB,[minus],qs,[line]).filter(Boolean),paths=all.flatMap(G=>G.ps).concat(RK.ps);
  const lenOf=p=>{let L=0;try{L=p.getTotalLength();}catch(e){}return L>0?L:120;};
  /* (a stroke not yet written sits wholly in its dash's gap - offset L + 1 - so its round ends draw no dot) */
  paths.forEach(p=>{p._L=lenOf(p);p.style.strokeDasharray=p._L+" "+(p._L+4);});
  let tl=null,idle=null,finished=false,seed=1;
  const built=()=>{finished=true;if(!window.__sgCoverBuilt){window.__sgCoverBuilt=true;document.dispatchEvent(new Event("sg-cover-built"));}};
  const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
  /* a few specks of chalk dust from (cx, cy): out a little, then falling as they fade */
  const dust=(x,y,t)=>{for(let i=0;i<4;i++){const e=K.add(stg,"i","cw-dust"),dx=(rnd()-.5)*36,s=.5+rnd()*.7,fall=18+rnd()*16;
    tl.fromTo(e,{x,y,opacity:0,scale:s},{x:x+dx,y:y+10+rnd()*14,opacity:.9,duration:.22,ease:"power1.out",immediateRender:false},t+i*.05)
      .to(e,{y:"+="+fall,opacity:0,duration:.5,ease:"power1.in"},t+.22+i*.05);}};
  /* where a stroke is at length l, scene px */
  const at=(G,p,l)=>{const q=p.getPointAtLength(l);return {x:G.x+q.x*G.s,y:G.y+q.y*G.s};};
  /* the chalk writes glyph G from time t over dur s: its strokes one after another (each by its share of the length), the stick's tip
     on the stroke's end as it is drawn - a quick reach to each stroke's start - and a puff of dust at the end */
  const write=(G,t,dur)=>{const Ls=G.ps.map(p=>p._L),sum=Ls.reduce((a,b)=>a+b,0)||1,hop=G.ps.length>1?.06:0;let tt=t;
    G.ps.forEach((p,j)=>{const d=Math.max(.06,(dur-hop*(G.ps.length-1))*Ls[j]/sum),s0=at(G,p,0);
      tl.to(stick,{x:s0.x+TIP.dx,y:s0.y+TIP.dy,rotation:TIP.rot,duration:j?hop:.2,ease:"power2.out"},tt-(j?hop:.2))
        .fromTo(p,{strokeDashoffset:p._L+1},{strokeDashoffset:0,duration:d,ease:"none",immediateRender:false,
          onUpdate(){const q=at(G,p,p._L*this.progress());gsap.set(stick,{x:q.x+TIP.dx,y:q.y+TIP.dy,rotation:TIP.rot});}},tt);
      tt+=d+hop;});
    const e=at(G,G.ps[G.ps.length-1],G.ps[G.ps.length-1]._L);dust(e.x+4,e.y+10,t+dur-.05);};
  /* (round 52) a dashed box from time t over dur s: the dashes one after another, no pause between, the stick's tip on each */
  const writeBox=(G,t,dur)=>{const n=G.ps.length,d=dur/Math.max(1,n);
    G.ps.forEach((p,j)=>{const tt=t+j*d,s0=at(G,p,0);
      tl.to(stick,{x:s0.x+TIP.dx,y:s0.y+TIP.dy,rotation:TIP.rot,duration:j?d:.2,ease:j?"none":"power2.out"},tt-(j?d:.2))
        .fromTo(p,{strokeDashoffset:p._L+1},{strokeDashoffset:0,duration:d,ease:"none",immediateRender:false},tt);});
    const e=at(G,G.ps[n-1],G.ps[n-1]._L);dust(e.x+4,e.y+10,t+dur-.05);};
  /* (round 49) a burst of yellow sparkles from (x, y) at time t: out, turning, then gone */
  const burst=(x,y,t)=>{for(let i=0;i<7;i++){const e=K.add(stg,"i","cw-spark"),a=i/7*Math.PI*2+.4,r=30+rnd()*16,s=.6+rnd()*.6;
    tl.fromTo(e,{x,y,scale:0,opacity:1,rotation:0},{x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,scale:s,rotation:90,duration:.4,ease:"power2.out",immediateRender:false},t)
      .to(e,{opacity:0,scale:0,duration:.3,ease:"power1.in"},t+.32);}};
  const nod=(Gs,t,k)=>tl.to(Gs.filter(Boolean).map(G=>G.g),{scale:k||1.16,svgOrigin:"30 45",duration:.14,yoyo:true,repeat:1,ease:"power1.out"},t);
  function build(){
    if(tl)tl.kill();if(idle){idle.kill();idle=null;}
    stg.querySelectorAll(".cw-dust,.cw-spark").forEach(e=>e.remove());seed=1;
    paths.forEach(p=>gsap.set(p,{strokeDashoffset:p._L+1}));gsap.set(all.filter(G=>G.g).map(G=>G.g),{scale:1,y:0,svgOrigin:"30 45"});
    gsap.set(doodles,{strokeDasharray:1,strokeDashoffset:1});gsap.set(stick,REST);
    prog.f=0;place(0);gsap.set(RK.g,{x:0,y:0,scaleX:1,scaleY:1,rotation:0,svgOrigin:"0 0"});gsap.set(RK.flame,{scaleY:1,svgOrigin:"0 18"});
    TRAIL.forEach(T=>gsap.set(T.p,{opacity:0,scale:0,transformOrigin:"50% 50%"}));
    finished=false;
    tl=gsap.timeline({paused:true,onComplete:built});scene._coverTimeline=tl;
    /* the doodles draw themselves */
    doodles.forEach((p,i)=>tl.to(p,{strokeDashoffset:0,duration:.45,ease:"power1.inOut"},.05+i*.1));
    /* «नमस्ते दोस्तों» (.28-1.2 s): 586, numeral by numeral */
    rowA.filter(Boolean).forEach((G,i)=>write(G,.36+i*.38,.33));
    /* «मैं हूँ स्विफ्टी» (1.4-2.4 s): the minus, then 234 under it - numeral under numeral */
    write(minus,1.48,.18);
    rowB.filter(Boolean).forEach((G,i)=>write(G,1.72+i*.36,.31));
    tl.to(stick,Object.assign({duration:.3,ease:"power2.inOut"},ASIDE),2.86);
    /* «तीन-अंकीय» (3.58 s): each column's two numerals nod in turn */
    [0,1,2].forEach(i=>nod([rowA[i],rowB[i]],3.6+i*.22));
    /* «घटाना» (~4.9 s): the minus nods and the chalk draws the line under the sum */
    nod([minus],4.7,1.3);
    write(line,4.92,.38);
    /* «सीखेंगे» (~5.3 s): the "?" under each column, ones first (round 37, point 1: the answer stays "?") */
    [2,1,0].forEach((i,n)=>{writeBox(qs[i],5.42+n*.3,.26);burst(cx[i]+GW/2,y3+GH/2,5.64+n*.3);});   // (round 49: each in a burst of sparkles; round 52: a box, was "?")
    /* the end: the chalk back on the ledge */
    tl.to(stick,Object.assign({duration:.5,ease:"power2.inOut"},REST),6.4);
    /* (round 50: "Chalk rocket") the rocket draws itself by the star (from 6.32 s, stroke by stroke), lifts off in a puff of dust (Z0),
       zooms once around the sum over ZD s (slow start, fast, slow landing), its flame flickering; each trail star comes as it passes
       (the ease's inverse: its time on the route) and fades; it lands with a squash, and the star twinkles */
    let rt=6.32;RK.ps.forEach((p,j)=>{const d=[.24,.1,.08,.08,.1][j];
      tl.fromTo(p,{strokeDashoffset:p._L+1},{strokeDashoffset:0,duration:d,ease:"none",immediateRender:false},rt);rt+=d+.02;});
    const Z0=7.0,ZD=1.25,inv=f=>f<.5?Math.sqrt(f/2):1-Math.sqrt((1-f)/2);
    dust(RX,RY+30*RS,Z0-.08);
    tl.to(RK.flame,{scaleY:1.55,svgOrigin:"0 18",duration:.07,yoyo:true,repeat:2*Math.round(ZD/.14)-1,ease:"none"},Z0-.06)
      .fromTo(prog,{f:0},{f:1,duration:ZD,ease:"power1.inOut",immediateRender:false,onUpdate:()=>place(prog.f)},Z0);
    TRAIL.forEach(T=>{const t=Z0+ZD*inv(T.f)+.05;
      tl.fromTo(T.p,{opacity:0,scale:0},{opacity:1,scale:1,transformOrigin:"50% 50%",duration:.12,ease:"back.out(3)",immediateRender:false},t)
        .to(T.p,{opacity:0,scale:.4,duration:.4,ease:"power1.in"},t+.35);});
    tl.to(RK.g,{scaleX:1.1,scaleY:.86,svgOrigin:"0 18",duration:.08,yoyo:true,repeat:1,ease:"power1.out"},Z0+ZD)
      .to(star,{scale:1.35,rotation:20,transformOrigin:"50% 50%",duration:.25,yoyo:true,repeat:1,ease:"power1.out"},Z0+ZD+.05)
      .to({},{duration:.35},Z0+ZD+.35);
    /* (round 49) after it is all written, until Play (tick plays it): the "?" bob in turn (ones first), (round 50) the rocket wiggles
       with its flame flickering, the star twinkles; again every ~3.6 s. Only .to tweens, so its time 0 is the finished board */
    idle=gsap.timeline({paused:true,repeat:-1,repeatDelay:1.4});
    [2,1,0].forEach((i,n)=>idle.to(qs[i].g,{y:-9,scale:1.1,svgOrigin:"30 45",duration:.28,yoyo:true,repeat:1,ease:"sine.inOut"},.5+n*.16));
    [[10,.1],[-10,.16],[6,.12],[0,.1]].reduce((t,[r,d])=>{idle.to(RK.g,{rotation:r,svgOrigin:"0 14",duration:d,ease:"sine.inOut"},t);return t+d;},1.2);
    idle.to(RK.flame,{scaleY:1.55,svgOrigin:"0 18",duration:.08,yoyo:true,repeat:5,ease:"none"},1.2);
    idle.to(star,{scale:1.35,rotation:20,transformOrigin:"50% 50%",duration:.25,yoyo:true,repeat:1,ease:"power1.out"},1.8);
  }
  /* reduced motion: the finished board at once */
  const final=()=>{if(tl)tl.kill();if(idle){idle.kill();idle=null;}stg.querySelectorAll(".cw-dust,.cw-spark").forEach(e=>e.remove());
    paths.forEach(p=>gsap.set(p,{strokeDashoffset:0}));gsap.set(doodles,{strokeDashoffset:0});gsap.set(stick,REST);
    prog.f=1;place(1);TRAIL.forEach(T=>gsap.set(T.p,{opacity:0}));built();};   // (round 50: the rocket parked by the star)
  build();
  let restart=false;
  document.addEventListener("sg-greeting-start",()=>{if(!finished)restart=true;});
  const tick=()=>{
    if(!scene.isConnected){if(tl)tl.kill();return;}
    const active=document.body.classList.contains("is-start")&&!gate.classList.contains("hidden")&&!document.getElementById("bootLoader");
    const live=!(scene._reviewHold||!active||document.hidden||(typeof GamePause!=="undefined"&&GamePause.paused)),
      still=matchMedia("(prefers-reduced-motion:reduce)").matches;
    scene.classList.toggle("cw-live",live&&!still);   // (round 49: the corner twinkles run only now)
    if(finished){if(idle){if(live&&!still)idle.play();else idle.pause();}}   // (round 49: the waiting cover's bobbing)
    else if(!live)tl.pause();
    else if(still)final();
    else {if(restart){restart=false;build();}tl.play();}
    if(!finished){const tt=tl.time();scene.dataset.phase=tt<1.45?"first":tt<2.9?"second":tt<4.6?"columns":tt<5.35?"line":tt<6.32?"subtract":"rocket";}else scene.dataset.phase="done";
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
