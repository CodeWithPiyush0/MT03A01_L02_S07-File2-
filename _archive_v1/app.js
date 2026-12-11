/* [pause] user 2026-10-23: "when I switch tab or minimise the browser the game should be paused, and when I come back it
   should resume". While the page is hidden: every timer the game set is frozen with the time it had left (the steps of a
   page, its waits, its 7s reminders, the clip watchdogs), every animation (CSS and WAAPI) is paused, the voice, the sound
   effects and the music pause and WebAudio is suspended. Back on the page all of it carries on from where it stopped -
   the voice-synced steps follow the clip's own time, so they stay in sync. (setInterval is left alone: the blinks and
   twinkles it drives already skip a hidden page.) */
const GamePause = (function(){
  const _st = window.setTimeout.bind(window), _ct = window.clearTimeout.bind(window);
  const T = new Map(); let seq = 1e7, paused = false, anims = [], media = [], ctxs = [];
  const arm = (id, t)=>{ t.at = performance.now(); t.real = _st(()=>{ T.delete(id); t.fn(...t.args); }, t.ms); };
  window.setTimeout = function(fn, ms, ...args){
    if(typeof fn !== "function") return _st(fn, ms);
    const id = ++seq, t = { fn, args, ms: Math.max(0, +ms || 0), at: 0, real: 0 };
    T.set(id, t); if(!paused) arm(id, t); return id; };
  window.clearTimeout = function(id){ const t = T.get(id); if(t){ _ct(t.real); T.delete(id); } else _ct(id); };
  function pause(){
    if(paused) return; paused = true; const now = performance.now();
    T.forEach(t =>{ _ct(t.real); t.ms = Math.max(0, t.ms - (now - t.at)); });
    try{ anims = document.getAnimations().filter(a => a.playState === "running"); anims.forEach(a => a.pause()); }catch(e){ anims = []; }
    media = [...document.querySelectorAll("audio, video")].concat(typeof voEl !== "undefined" ? [voEl] : [],
              typeof _sfxPool !== "undefined" ? _sfxPool : [], (typeof BGM !== "undefined" && BGM.el) ? [BGM.el] : []);
    media = [...new Set(media)].filter(m => m && !m.paused && !m.ended); media.forEach(m =>{ try{ m.pause(); }catch(e){} });
    ctxs = [typeof _juiceAC !== "undefined" ? _juiceAC : null, typeof _actx !== "undefined" ? _actx : null].filter(c => c && c.state === "running");
    ctxs.forEach(c =>{ try{ c.suspend(); }catch(e){} });
  }
  function resume(){
    if(!paused) return; paused = false;
    ctxs.forEach(c =>{ try{ c.resume(); }catch(e){} }); ctxs = [];
    media.forEach(m =>{ try{ m.play().catch(()=>{}); }catch(e){} }); media = [];
    anims.forEach(a =>{ try{ if(a.playState === "paused") a.play(); }catch(e){} }); anims = [];
    T.forEach((t, id)=> arm(id, t));
  }
  document.addEventListener("visibilitychange", ()=>{ if(document.hidden) pause(); else resume(); });
  return { pause, resume, get paused(){ return paused; } };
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
  /* a phone/tablet browser: full screen, landscape-locked where the browser can (Android Chrome). Called from a tap.
     Never on a desktop, inside an embedding page, or in a host app's WebView - those run the screen themselves. */
  function fullscreen(){
    try{
      const bridge = window.SwiftPAL && window.SwiftPAL._platform;
      if(!touch() || window.self !== window.top || (bridge && bridge !== "web") || /; wv\)/.test(navigator.userAgent)) return;
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if(!req || document.fullscreenElement || document.webkitFullscreenElement) return;
      const lock = ()=>{ try{ screen.orientation.lock("landscape").catch(()=>{}); }catch(e){} };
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
    const cs = getComputedStyle(st), color = cs.backgroundColor;
    const css = "background-color:" + color + ";background-image:" + cs.backgroundImage + ";background-size:" + cs.backgroundSize +
                ";background-position:" + cs.backgroundPosition + ";background-repeat:" + cs.backgroundRepeat;
    wrap.style.setProperty("--stage-bg", color); wrap.classList.add("bg-under");
    if(b._css === css) return;
    b._css = css; b.dataset.bg = st.dataset.bg || "";
    for(const i of b.children) i.style.cssText = css;
  }
  function queueBleed(){ if(!bleedQueued){ bleedQueued = true; requestAnimationFrame(bleed); } }
  function watch(){
    const st = document.getElementById("stage");
    if(!st || !window.MutationObserver) return;
    const mo = new MutationObserver(queueBleed);
    mo.observe(st, { attributes: true, attributeFilter: ["class", "style", "data-bg"] });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    const ra = document.getElementById("rotateAsk"); if(ra) ra.addEventListener("click", fullscreen);   // Android: the tap itself turns the screen
    queueBleed();
  }
  window.addEventListener("resize", fit);
  window.addEventListener("load", fit);
  if(window.visualViewport) window.visualViewport.addEventListener("resize", fit);
  fit(); watch();
  return { fit: fit, fullscreen: fullscreen, bleed: queueBleed };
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
const XAPI_ANSWERABLE = ["PV_SUB","MENTAL_SUB","PV_ADD","MENTAL_ADD","ADD_GAME"];   /* slide types that send question_started */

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
  // the dynamic Swiftie sits header-left; the audio chips pulse to signal playback. r4/F1: share the
  // .playing toggle across the header chip AND the tut-card replay chip (the header is hidden in the
  // tut frame, so the in-card .tut-audio is the only visible affordance and must react to VO too).
  isPlaying=on;
  document.body.classList.toggle("vo-busy", !!on);   // user 2026-10-26: while a voice line plays nothing on the page takes a tap (style.css)
  /* user 2026-11-20 (as File6, File4's logic): every speaker - the cover's, the header chip, the teaching card's - is greyed and takes
     no tap while a voice plays (body.spk-busy), and stays so 0.7s after it stops, so it never flashes blue between two lines */
  clearTimeout(setPlaying._spkT);
  if(on) document.body.classList.add("spk-busy");
  else setPlaying._spkT = setTimeout(()=>{ if(!isPlaying) document.body.classList.remove("spk-busy"); }, 700);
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
  if(currentAudio){ try{ currentAudio.pause(); }catch(e){} currentAudio=null; }
  setPlaying(false);
}
/* play(src, onEnd): real clip if the path exists; silent beat if missing/blocked. */
function play(src, onEnd){
  stopAudio(); setPlaying(true);
  const tok = _playTok;
  let done=false; const fire=()=>{ if(done || tok !== _playTok) return; done=true; currentAudio=null; setPlaying(false); if(onEnd) onEnd(); };
  if(src){
    const a = voEl; currentAudio = a;
    let retried = false;
    a.onended = fire;
    /* the clip's blob: copy failed (Assets): the file's own URL, once; anything else - a silent beat, then on */
    a.onerror = ()=>{ if(tok !== _playTok) return;
      if(!retried && /^blob:/.test(a.src)){ retried = true; a.src = src; a.play().catch(()=>{ if(tok === _playTok) setTimeout(fire, 1200); }); return; }
      setTimeout(fire, 1200); };
    a.setAttribute("data-asset", src);
    a.src = Assets.url(src); setPlaying(true);   // re-apply now the src is known, so the right chip lights
    /* the browser refuses sound before the first tap (its autoplay policy - the live site, not the app): "vo-blocked",
       and the clip is over at once, so that first tap can start it again (live version: the cover's greeting never played) */
    a.play().catch(e =>{ if(tok !== _playTok) return;
      if(e && e.name === "NotAllowedError"){ document.dispatchEvent(new Event("vo-blocked")); fire(); return; }
      setTimeout(fire, 1200); });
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
let swMood = "point", _celebUrl = "", _celebKey = null;
function swApplyPose(){ /* [20a] retired: heads no longer couple to isPlaying (setSwMood drives them). */ }
function setSwMood(m){ swMood = m;
  const img = document.getElementById("swBuddyImg"), w = document.getElementById("swBuddy");
  if(!img) return;
  const expr = SW_POSE[m] || "talking";
  const animated = expr !== "talking" && !SW_STILL;   // resting face is the static talking head
  img.onerror = () => { img.onerror = null; img.src = "assets/mascot.webp"; };   // [mascot-10]
  const src = "assets/" + (animated ? "gif/" : "") + "sw_head_" + expr + (animated ? "_anim" : "") + ".webp";
  /* [mascot-08] replay play-once: a slide's first cheer plays from frame 0 - a fresh blob: URL of the one download
     ([loading]: it was "?r=<slide start>", a new 380KB download on every slide that cheered) */
  if(animated && expr === "celebrate"){
    if(_celebKey !== state.slideStart){ if(_celebUrl.indexOf("blob:") === 0) URL.revokeObjectURL(_celebUrl);
      _celebUrl = Assets.fresh(src); _celebKey = state.slideStart; }
    img.src = _celebUrl;
  } else img.src = src;
  if(w){ w.dataset.expr = expr; w.classList.toggle("anim", animated);
         w.classList.remove("react"); void w.offsetWidth; w.classList.add("react"); } }   // .react pop kept from MTG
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
function playChain(srcs, i, onDone){
  i = i || 0;
  if(i >= srcs.length){ if(onDone) onDone(); return; }
  play(srcs[i], () => playChain(srcs, i+1, onDone));
}
/* On slide mount, play prompt → phoneme/word_name → instruction in order.
   KG learners can't read prompt_hi — the chain gives them both the
   instruction AND the cue (letter sound or picture name) audibly.
   onDone fires after the whole chain finishes (used to gate the नav button). */
function autoPlayChain(slide, onDone){
  const order = ["prompt","phoneme","shape_name","word_name","instruction"];
  const chain = [];
  for(const k of order){
    const src = audioFor(slide, k);
    if(src) chain.push(src);
  }
  if(chain.length) playChain(chain, 0, onDone);
  else if(onDone) onDone();
}

/* nav button: enable/disable the kit-style pill. When it becomes active (the
   activity is done) but the child doesn't tap आगे, the hand-nudge points at it. */
function setNavActive(on){
  const btn = $("navBtn");
  btn.disabled = !on;
  btn.classList.toggle("active", on);
  /* user 2026-10-26 (page 1: the "?" and the next button pulsed together) - as HI02H11_L02_S02's r138: while the VISIBLE next
     button pulses, every other animation on the page is stopped (.nav-live in the styles) */
  document.body.classList.toggle("nav-live", !!on && btn.style.display !== "none");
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
function startNudge(slide, target){
  clearTimeout(state.nudgeTimer);
  if(!target) return;
  const ms = (CARD.scaffold_rules.nudge_timeout_ms || {})[slide.phase] || IDLE_MS;
  if(!ms) return;
  state.nudgeTimer = setTimeout(()=>{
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
function placeNudge(el, quiet){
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
  if(!nh.classList.contains("show") && !quiet) sfxNudge();   // QA checklist 2026-10-05: an encouraging SFX with every nudge (quiet: the hand only moving on - 2026-11-30)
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
  return function(el, quiet){
    const nh = $("nudgeHand"), host = document.querySelector(".slide-stage");
    if(!el || !nh || !host || !el.getBoundingClientRect) return base(el, quiet);
    const r = el.getBoundingClientRect(), sw = host.getBoundingClientRect();
    const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const w = r.width / scale, h = r.height / scale, cx = (r.left - sw.left) / scale + w / 2;
    const tipY = (r.top - sw.top) / scale + h - Math.min(h * 0.35, 26);
    const stageW = sw.width / scale, stageH = sw.height / scale;
    nh.style.left = Math.max(0, Math.min(stageW - NH.W, cx - NH.TIP_X)) + "px";
    nh.style.top = Math.max(0, Math.min(stageH - NH.H, tipY - NH.TIP_Y)) + "px";
    nh.style.clipPath = "";
    if(!nh.classList.contains("show") && !quiet) sfxNudge();   // (quiet: the hand only moving on to the next block - 2026-11-30)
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
    const end = ev =>{ if(!/^pv(Btn|Rod)?Pop$/.test(ev.animationName)) return; e.removeEventListener("animationend", end); e.classList.remove("pv-pop"); };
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
    const C = { slide, sc, STOP, cur: null,
      alive: ()=> CARD.slides[state.idx] === slide && sc.isConnected,
      guard(){ if(!C.alive()) throw STOP; },
      has: role => !!audioFor(slide, role),
      /* user 2026-10-28: "शाबाश" only for a first-try right answer - after a wrong one (C.late, set by mcq / numpad) the
         "correct" line is its "correct_late" twin, the same words without it */
      late: false,
      right: role => role === "correct" && C.late && audioFor(slide, "correct_late") ? "correct_late" : role,
      wait: ms => wait(ms).then(()=> C.guard()),
      say(role){ return C.cue(role, []); },
      cue(role, cues){
        cues = (cues || []).filter(p => typeof p[0] === "number" && isFinite(p[0])).sort((p, q)=> p[0] - q[0]);   // (a cue the card has no time for is left out - it would hold back every cue after it)
        let i = 0; const fireTo = f =>{ while(i < cues.length && cues[i][0] <= f){ try{ cues[i][1](); }catch(e){ console.error(e); } i++; } };
        role = C.right(role);
        return new Promise(res =>{
          if(!C.alive()) return res();
          const src = audioFor(slide, role);
          if(src) C.cur = role;
          fireTo(0);
          if(!src){ const t0 = performance.now(); const tick = ()=>{ if(!C.alive()) return res(); const f = (performance.now() - t0) / 700;
              fireTo(f); if(f >= 1) res(); else requestAnimationFrame(tick); }; if(cues.length) requestAnimationFrame(tick); else res(); return; }
          let raf = 0;
          const tick = ()=>{ if(!C.alive()) return; const d = voEl.duration;
            if(isFinite(d) && d > 0 && srcOf(voEl) === src) fireTo(voEl.currentTime / d); raf = requestAnimationFrame(tick); };
          play(src, ()=>{ cancelAnimationFrame(raf); fireTo(1); res(); });
          raf = requestAnimationFrame(tick);
        }).then(()=> C.guard());
      },
      sayNum(n){ return new Promise(r => play("assets/voiceover/vo_num_" + n + "." + AUDIO_EXT, r)).then(()=> C.guard()); }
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
      const from = xy(e), dx = to.x - from.x, dy = to.y - from.y;
      if(e._gl){ const old = e._gl; e._gl = null; old.cancel(); }
      if(reduce() || ms <= 0 || (Math.abs(dx) < .5 && Math.abs(dy) < .5)){ setXY(e, to.x, to.y); res(); return; }
      const up = arc ? -Math.min(90, 24 + Math.hypot(dx, dy) * 0.18) : 0;
      e.classList.add("moving");
      const a = e.animate([{ translate: "0px 0px" }, { translate: dx / 2 + "px " + (dy / 2 + up) + "px", offset: .5 }, { translate: dx + "px " + dy + "px" }],
                          { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)" });
      e._gl = a;
      const done = ()=>{ if(e._gl !== a) return res(); e._gl = null; setXY(e, to.x, to.y); e.classList.remove("moving"); res(); };
      a.onfinish = done; a.oncancel = done;
    });
  }
  const shift = (e, dx, dy, ms)=> glide(e, { x: e._x + dx, y: e._y + dy }, ms, false);

  /* ---- the demonstrating hand (the engine's nudge-hand art; its fingertip is NH.TIP_X / TIP_Y of its 86x108 box) ---- */
  function hand(sc){
    const el = add(sc, "img", "pv-hand"); el.src = "assets/nudge_hand_new.svg"; el.alt = "";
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

  /* [pv regroup add] a block changes size (the carry row's small rod and back), smoothly; its top-left stays the anchor */
  function resize(e, w, h, ms){ e.style.transition = "width " + (ms || 0) + "ms ease, height " + (ms || 0) + "ms ease";
    e.style.width = px(w); e.style.height = px(h); e._w = w; e._h = h; setTimeout(()=>{ e.style.transition = ""; }, (ms || 0) + 40); }
  return { resize, reduce, px, wait, ROD, CUBE, FIT, dashBox, kNow, add, setXY, xy, knock, pop, show, shake, repulse, softGlow, scene, ctx, run, block, glide, shift,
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
    T.addBlock = kind =>{ PVSFX.appear(); const list = T.list(kind), p = T.slot(kind, list.length, list.length + 1);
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
  const showTable = (T, on)=>{ T.el.classList.toggle("pv-hide", on === false); if(on !== false) pop(T.el); };

  /* a block flies from table A to the next place of its column in table S; a grey copy stays where it was
     (deck: "each tapped block moves to the sum card, leaving a greyed-out image behind") */
  function transfer(b, A, S, ms){
    const list = A.list(b._kind), i = list.indexOf(b); if(i >= 0) list.splice(i, 1);
    b.classList.remove("pv-tap", "pulse", "hl");
    const gh = b.cloneNode(false); gh.className = "pv-blk pv-ghost pv-" + (b._kind === "t" ? "rod" : "cube");
    setXY(gh, b._x, b._y); A.sc.insertBefore(gh, b); A.ghosts.push(gh);
    const dest = S.list(b._kind), p = S.slot(b._kind, dest.length, dest.length + 1); dest.push(b);
    /* [pv regroup add] a rod from the carry row is small: it grows to the row's rod size as it flies */
    if(b._kind === "t" && S.rH && Math.abs(b._h - S.rH) > 1) K.resize(b, S.rH / ROD.ar, S.rH, ms == null ? 620 : ms);
    b.style.zIndex = 30; S.relayout(ms == null ? 620 : ms, b);
    return glide(b, p, ms == null ? 620 : ms, true).then(()=>{ b.style.zIndex = ""; K.knock(); S.relayout(220); });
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
    /* [pv regroup add] the cubes take the rod's width as they stack (a stacked-table rod is shorter than ten of its row's
       cubes), so the ten they make is exactly the rod and stays inside its cell (user 2026-11-06: "it gets out of table") */
    const cw = S.rW || S.G, unit = cw * CUBE.pitch;                 // one cube's step = one tenth of the rod
    ring(S, false);
    await Promise.all(ten.map((c, j)=> wait(j * 45).then(()=>{
      c.style.zIndex = 30; if(Math.abs(c._w - cw) > .5) K.resize(c, cw, cw * CUBE.ar, 560);
      return glide(c, { x: rx, y: ry + (9 - j) * unit }, 560, true).then(()=> PVSFX.land());   // (each cube's knock as it lands - user 2026-11-30)
    })));
    await wait(140);
    const rod = K.block(sc, "t", rx, ry, S.rH); newTen(rod); pop(rod); PVSFX.magic();   // (the sparkle as the ten appears)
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
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || got >= n) return; K.repulse(btn); arm(); }, idleMs()); };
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
      const handOn = quiet =>{ if(C.alive() && !fin && pool()[0]) placeNudge(pool()[0], quiet); };
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin) return;
        pool().forEach(b => K.repulse(b)); handOn();
        if(tapLine && !saying){ saying = true; C.say(tapLine).then(()=>{ saying = false; if(!fin) arm(); }, ()=>{}); return; }
        arm(); }, idleMs()); };
      from.forEach(T => [...T.rods, ...T.cubes].forEach(b =>{
        if(kind && b._kind !== kind) return;
        b.classList.add("pv-tap");
        b.onclick = ()=>{
          if(!C.alive() || !b.classList.contains("pv-tap")) return;
          stopNudge(); b.onclick = null; flying++; PVSFX.tap();                     // (its tap sound at once - user 2026-11-30)
          pool().forEach(x => x.classList.remove("pulse"));
          const A = from.find(T => T.list(b._kind).includes(b));
          K.transfer(b, A, S).then(()=>{ flying--; GameBus.emit("pv_block_moved", { slide_id: C.slide.id, kind: b._kind }); done(); });
          setTimeout(()=> handOn(true), 400); arm();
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
  function makeBtn(sc, x, y){ const b = add(sc, "button", "pv-make pv-hide"); b.type = "button"; b.textContent = "दहाई बनाइए"; setXY(b, x, y); return b; }

  /* the child puts the new ten into the tens column: it pulses beside the table; drag it ANYWHERE onto the table's
     दहाई side (no target box - review 2026-10-14) and it settles on its place there (or tap it). cfg: { demo: the ghost drag once at the start, idle: ms before the ghost drag
     plays by itself (0 = never), wrongs: the Drag & Drop ladder - 1st miss "फिर से सोचिए...", then the ghost } */
  function placeRod(C, rod, S, cfg){
    cfg = cfg || {};
    return new Promise(res =>{
      const sc = C.sc, j = S.rods.length, p = S.tensXY(j, j + 1);
      S.rods.forEach((b, k)=> glide(b, S.tensXY(k, j + 1), 420, false));   // the rods there make room: the new place keeps the group centred
      const home = { x: rod._x, y: rod._y }, H = K.hand(sc);
      /* cfg.tile (File10 deck pages 4 / 7: "show a target tile in the Tens column"): a dotted green tile where it will stand */
      let tile = null;
      if(cfg.tile){ const tw = S.rW + 16, th = S.rH + 12; tile = add(sc, "div", "pv-target pv-tile", "width:" + px(tw) + ";height:" + px(th));
        K.dashBox(tile, tw, th, 3, 10, 8, 6, true); setXY(tile, p.x - 8, p.y - 6); pop(tile); }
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
      const finish = ()=>{ if(fin) return; fin = true; clearTimeout(idleT); ghosting++; H.off(); H.el.remove(); if(tile){ tile.classList.add("pv-gone"); setTimeout(()=> tile.remove(), 400); }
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
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin) return;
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
      const seen = mcq.last || (mcq.last = {}), key = "mcqLast:" + (CARD.skill_code || "") + ":" + slide.id;
      let was = seen[slide.id]; if(!was){ try{ was = localStorage.getItem(key) || undefined; }catch(e){} }   // (across reloads too - user 2026-11-30)
      let opts = mix(); for(let n = 0; n < 12 && was && opts.join() === was; n++) opts = mix();
      seen[slide.id] = opts.join(); try{ localStorage.setItem(key, opts.join()); }catch(e){}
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
          right.classList.add("hint-on"); K.softGlow(right); } };   // highlighted + the others faded (the decks' WA3) - no hand
      /* (user 2026-11-20, lead review as File6: "pulse animation on options") after the idle time the cards still in play breathe (slow, small - .mq-opt.idle-pulse)
         until one is tapped */
      const idlePulse = on => els.forEach(x => x.classList.toggle("idle-pulse", !!on && !x.classList.contains("locked") && !x.classList.contains("pv-gone")));
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{
        if(!C.alive() || busy || over) return;
        idlePulse(true);
        busy = true; const r = M.reask || cfg.reask || "ask";                    // (M.reask: the last help's line - SME 2026-12-01)
        Promise.resolve(typeof r === "function" ? r() : C.say(r)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
      async function onWrong(o){
        wrong++; busy = true; clearTimeout(idleT);
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0 }); }catch(e){}
        GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong });
        sfxWrongSoft(); setSwMood("tryagain");
        o.classList.add("wrong"); shake(o, 9); setTimeout(()=> o.classList.remove("wrong"), 900);
        await C.wait(450);
        /* (QA BUG_06: Swiftee stays sad through the whole wrong-answer sequence - the hint too; back to normal after it) */
        await cfg.ladder(wrong, M);
        if(C.alive() && !over){ busy = false; setSwMood("point"); arm(); }
      }
      async function onRight(o){
        over = true; state.locked = true; busy = true; stopNudge(); clearTimeout(idleT); idlePulse(false);
        o.classList.remove("hint-on"); o.classList.add("correct");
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
      const sbx = ()=> SPLIT ? T._boxes() : [], nb = ()=> sbx().length;
      const nextBox = ()=>{ for(let j = nb() - 1; j >= 0; j--) if(vals[j] == null) return j; return -1; };
      /* the written sum's two boxes fill from the ones (user 2026-10-29: "addition always starts from ones"): the first key
         goes into the ones box, the next into the tens; the keys to press (3rd help) come in that order too */
      /* cfg.ltr (File10 deck pages 10, 12, 13: "highlight the correct digit buttons in sequence (9, then 2)"): the boxes fill
         left to right - the tens box first - and the keys to press come in that order */
      const boxes = !!(T && T._boxes), rtl = boxes && !cfg.ltr, order = rtl ? digits.slice().reverse() : digits;
      const boxOf = j =>{ const bx = T._boxes(); return rtl ? bx[bx.length - 1 - j] : bx[j]; };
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
        if(SPLIT){ sbx().forEach((b, j)=>{ const act = ready && !over && !busy && !stepping && j === cur && vals[j] == null;
            b.innerHTML = vals[j] != null ? '<span class="pv-ch">' + vals[j] + '</span>' : act && open ? '<span class="pv-caret">|</span>' : "?";
            b.classList.toggle("pv-qd", vals[j] == null); b.classList.toggle("pv-cur", act); b.classList.toggle("pv-pl-done", vals[j] != null); });
          return; }
        if(T && !open && !typed.length){ if(ok) okState(); return; }          // (the "?" stays until the pad opens)
        if(boxes){ T._boxes().forEach((b, i, bx)=>{ const j = rtl ? bx.length - 1 - i : i, cur = open && !full && j === typed.length;   // the written sum's two boxes: a digit each, the ones first
            b.innerHTML = typed[j] != null ? '<span class="pv-ch">' + typed[j] + '</span>' : cur ? '<span class="pv-caret">|</span>' : "?";
            b.classList.toggle("pv-qd", typed[j] == null); b.classList.toggle("pv-cur", cur); });
          if(ok) okState(); return; }
        slot.innerHTML = typed.map(d => '<span class="pv-ch">' + d + '</span>').join("") + (full ? "" : '<span class="pv-caret">|</span>');
        slot.classList.toggle("on", open && !full); if(ok) okState(); };
      render();                                                    // the cursor shows from the start
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || busy || over) return;
        if(SPLIT){ if(stepping){ arm(); return; } if(guide != null) lightSplit(); else if(sbx()[cur]) K.repulse(sbx()[cur]); }   // (the keypad is open by itself: no hand on the box)
        else if(!open){ if(C.slide.type === "MENTAL_ADD") K.repulse(cfg.nudge || ans); else placeNudge(cfg.nudge || ans); }   // (user 2026-11-20, lead review as File6: no hand on the practice pages, the box pulses)
        else if(guide != null) lightKey(); else if(typed.length >= N) K.repulse(ok);   // the answer counter's hand (the decks); cfg.nudge: G4's one box (user 2026-11-02)
        busy = true; const r = P.reask || cfg.reask || "prompt";                // (P.reask: the last help's line - SME 2026-12-01)
        Promise.resolve(typeof r === "function" ? r() : C.say(r)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
      const openPad = ()=>{ if(open || over) return; open = true; stopNudge(); pad.classList.remove("pv-hide"); pop(pad); ans.classList.add("open"); render(); arm();
        if(SPLIT && guide != null) lightSplit();
        if(cfg.onOpen && !(SPLIT && opened)) cfg.onOpen(P); opened = true; };   // (cfg.onOpen: the page moves things as the keypad comes - P2/P3, the game; split: the 1st time only)
      /* [split] the box to fill: it pulses and the pad comes in beside it by itself */
      const cuePlace = ()=>{ cur = nextBox(); render(); if(cur < 0 || !C.alive() || over) return;
        /* (File8, user 2026-12-01: "hand nudge should show in each page where the keypad need to show, even though user does not have
           to tap on it") the hand on the box first, then the keypad opens by itself and the hand goes with it (openPad) */
        const nh = $("nudgeHand"), had = !!(nh && nh.classList.contains("show")), bx = sbx()[cur];   // (File10: the split boxes are sbx() - "boxes" is a flag here)
        if(!had && bx) placeNudge(bx);
        setTimeout(()=>{ if(C.alive() && ready && !open && !busy && !over && !stepping) openPad(); else if(!had) stopNudge(); }, had ? 260 : 1000); };
      ans.onclick = ()=>{ if(!C.alive() || busy) return; if(SPLIT){ if(ready && !open && !stepping) openPad(); return; } if(!open) PVSFX.tap(); openPad(); };
      P.open = SPLIT ? ()=>{} : openPad;                                 // (split: it opens when its box's turn comes - P.ready)
      async function check(){
        busy = true; clearTimeout(idleT); stopNudge(); okState();
        const v = SPLIT ? vals.join("") : (rtl ? typed.slice().reverse() : typed).join("");
        if(v === String(cfg.answer)){
          over = true; if(!cfg.keep) state.locked = true; Object.values(keys).forEach(b => b.classList.add("locked")); okState();
          if(SPLIT){ render(); const bx = sbx(); for(let j = bx.length - 1; j >= 0; j--){ bx[j].classList.add("pv-okc"); await K.wait(260); } }   // (File6: the ones box, then the tens box go green)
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
        sfxWrongSoft(); setSwMood("tryagain"); ans.classList.add("wrong"); shake(ans, 9);
        await C.wait(800); ans.classList.remove("wrong"); typed = []; vals = []; cur = nextBox(); render(); P.last = v;   // (P.last: what was typed - the game's column hints)
        /* (QA BUG_06: Swiftee stays sad through the whole wrong-answer sequence - the hint too; back to normal after it) */
        await cfg.ladder(wrong, P);
        if(C.alive() && !over){ busy = false; setSwMood("point"); render(); arm(); if(SPLIT) cuePlace(); }
      }
      Object.values(keys).forEach(b => b.addEventListener("click", ()=>{
        if(!C.alive() || busy || over || !open || b.classList.contains("locked")) return;
        stopNudge(); arm(); PVSFX.tap();
        if(SPLIT){ if(b._k === "⌫" || b._k === "✓" || stepping || cur < 0) return;
          vals[cur] = b._k; K.knock(); stepping = true; render(); pop(sbx()[cur]);
          Object.values(keys).forEach(x => x.classList.remove("hint-on"));
          if(guide != null){ guide++; if(P.onGuide) P.onGuide(guide); }
          setTimeout(()=>{ if(!C.alive() || over) return; open = false; pad.classList.add("pv-hide"); ans.classList.remove("open");
            setTimeout(()=>{ stepping = false; if(!C.alive() || over) return; if(nextBox() >= 0) cuePlace(); else check().catch(()=>{}); }, 380); }, 300);
          return; }
        if(b._k === "⌫"){ typed.pop(); render(); return; }
        if(b._k === "✓"){ if(!typed.length) return; K.knock(); check().catch(()=>{}); return; }   // the answer goes in on the tick only
        if(typed.length >= N) return;
        typed.push(b._k); K.knock(); render(); pop(boxes ? boxOf(typed.length - 1) : slot.querySelectorAll(".pv-ch")[typed.length - 1]);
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
    e.animate([{ scale: "1" }, { scale: "1.16" , offset: .32 }, { scale: ".96", offset: .62 }, { scale: "1.06", offset: .8 }, { scale: "1" }],
              { duration: 560, delay: i * (step == null ? 70 : step), easing: "ease-out" }); }); }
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
    all.forEach(e => e.animate([{ scale: "1" }, { scale: "1.06", offset: .35 }, { scale: ".985", offset: .7 }, { scale: "1" }], { duration: 520, easing: "ease-out" })); }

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
    for(let j = 0; j < n; j++){ await H.tap(K.centre(g.dot || g.plus, C.sc)); C.guard(); PVSFX.tap(); T.addBlock(kind); await C.wait(260); }
    g.classList.add("off");
  }
  /* SME review 5 (2026-10-26): the 7s inactivity reminder - after 7s with no action the step's own line ("अब दहाई बनाइए।",
     "अब इकाई हटाइए।" ...), said again every 7s while the child stays idle; any action restarts the 7s; never over another
     voice (it waits for a quiet moment). pick() -> the clip id for now, or null (nothing to remind of right now) */
  function idleVo(C, pick){
    let t = 0, on = true;
    const arm = ()=>{ clearTimeout(t); if(!on) return;
      t = setTimeout(()=>{ if(!on || !C.alive()) return; const id = pick();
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
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin) return; const k = next(); if(k){ K.repulse(S[k]); handOn(); } arm(); }, IDLE_MS); };
      const check = ()=>{ if(next() || fin) return; fin = true; clearTimeout(idleT); clearTimeout(handT); stopNudge(); vo.stop();
        ["t", "o"].forEach(k =>{ S[k].plus.onclick = null; S[k].classList.remove("pulse"); });
        setTimeout(res, 450); };
      ["t", "o"].forEach(k =>{ const g = S[k];
        g.plus.onclick = ()=>{ if(!C.alive() || fin || cnt(k) >= want[k] || (k === "o" && cnt("t") < want.t)) return; stopNudge(); PVSFX.tap(); T.addBlock(k);
          GameBus.emit("pv_block_added", { slide_id: C.slide.id, kind: k, count: cnt(k) }); sync(); check(); arm(); vo.arm();
          /* the hand goes while the child taps and is back on the + to press 1.5s after the last tap (File8, SME 2026-12-01); its
             column full: on the other + at once */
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
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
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
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin) return;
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
  /* o: { cx, y, G (a cube's width - a rod is ten of them), rowH, head, carry }. V.show(n): the frame shows its first n rows.
     [pv regroup add] File10 (user 2026-11-06): the cubes further apart (g: a cube's half, was a quarter) so eleven or more in the
     sum row still read as single blocks; o.carry: the head row can become the CARRY row - V.openCarry(): only when a new ten
     has to go up there, the दहाई / इकाई words fade, the head grows to o.carryHead and the rows move down; the new ten then
     stands there (small) over the tens column until the tens are added (V.carry: a row to the kit) */
  function vtable(sc, o){
    /* a rod a little shorter than its row (user 2026-10-29: "the tens block is touching the table border") */
    /* the ones (user 2026-11-30: "increase the size … specially ones blocks … and the space between ones … but not too big compared
       to the tens"): as big as lets the most ones this table will hold (o.maxOnes, rows of five) stand in a row with a margin all
       round (P1's 16 touched its border - user 2026-11-30), at most 1.45 x the rod's width, half their width apart */
    const G0 = o.G, rH = Math.min(G0 * K.ROD.ar, Math.round(o.rowH * .82)), rW = rH / K.ROD.ar, rg = Math.max(5, Math.round(G0 * .55));
    const rows1 = Math.max(2, Math.ceil((o.maxOnes || 15) / 5));
    const G = Math.round(Math.max(G0 * .9, Math.min(rW * 1.45, o.rowH * .76 / (rows1 * K.CUBE.ar + (rows1 - 1) * .5)))), g = Math.max(6, Math.round(G * .5)), cH = G * K.CUBE.ar;
    const head = o.head || 44, rowH = o.rowH, colW = Math.round(9 * G0 + 8 * rg + 24), W = 2 * colW, x = o.cx - W / 2, fs = Math.round(head * .6);
    const el = add(sc, "div", "pv-table pv-vt", "width:" + px(W) + ";height:" + px(head + 3 * rowH) + ";--head:" + px(head));
    const lab = { t: "दहाई", o: "इकाई" };
    el.innerHTML = '<div class="pv-th pv-th-t" style="width:' + px(colW) + ';height:' + px(head) + ';font-size:' + px(fs) + '"><span class="pv-hw pv-hw-t">' + lab.t + '</span></div>' +
      '<div class="pv-th pv-th-o" style="left:' + px(colW) + ';right:0;height:' + px(head) + ';font-size:' + px(fs) + '"><span class="pv-hw pv-hw-o">' + lab.o + '</span></div>' +
      [0, 1, 2].map(r => '<i class="pv-vt-row pv-vt-r' + r + '" style="top:' + px(head + r * rowH) + ';height:' + px(rowH) + '"></i>').join("") +
      '<i class="pv-div" style="left:' + px(colW - 1.5) + '"></i>';
    setXY(el, x, o.y);
    const V = { sc, el, x, y: o.y, W, H: head + 3 * rowH, head, head0: head, n: 3, canCarry: !!o.carry, rowH, colW, cx: o.cx, G: G0,
                th: el.querySelector(".pv-th-t"), oh: el.querySelector(".pv-th-o"), bands: [...el.querySelectorAll(".pv-vt-row")] };
    function row(r){
      const R = { sc, V, r, el: V.bands[r], x, y: o.y + head + r * rowH, W, H: rowH, G, g, rH, rW, rg, cH, pad: 0, head: 0, inH: rowH, tensW: colW, onesW: colW,
                  rods: [], cubes: [], ghosts: [], extra: [], th: V.th, oh: V.oh, laneRod: null };
      R.tensXY = (j, n)=>{ n = Math.max(n == null ? R.rods.length : n, j + 1, 1); const grp = n * rW + (n - 1) * rg;
        return { x: R.x + (colW - grp) / 2 + j * (rW + rg), y: R.y + (rowH - rH) / 2 }; };
      /* [pv regroup add] File10: a new ten forms IN the इकाई cell (File7's table lane): R.laneRod stands left of the cubes,
         the two centred together - onesBox(n, rod) is File7's table.onesBox for one row */
      R.onesBox = (n, rod)=>{ const cols = Math.min(n, 5), rows = Math.ceil(n / 5), bw = cols ? cols * G + (cols - 1) * g : 0,
        bh = rows ? rows * cH + (rows - 1) * g : 0, gap = rod && n ? Math.max(10, 2 * g) : 0, tw = (rod ? rW : 0) + gap + bw, x0 = R.x + colW + (colW - tw) / 2;
        return { rx: x0, ry: R.y + (rowH - rH) / 2, cx: x0 + (rod ? rW + gap : 0), cy: R.y + (rowH - bh) / 2 }; };
      R.onesXY = (i, n)=>{ n = Math.max(n == null ? R.cubes.length : n, i + 1); const b = R.onesBox(n, !!R.laneRod);
        return { x: b.cx + (i % 5) * (G + g), y: b.cy + Math.floor(i / 5) * (cH + g) }; };
      R.slot = (kind, i, n)=> kind === "t" ? R.tensXY(i, n) : R.onesXY(i, n);
      R.list = kind => kind === "t" ? R.rods : R.cubes;
      /* every block not in flight glides to its centred place; once all are still, once more (blocks added quickly) */
      R.relayout = (ms, skip)=>{ ms = ms == null ? 320 : ms; const go = (b, p, t)=>{ if(b !== skip && !b._gl) glide(b, p, t, false); };
        const lr = R.laneRod; if(lr && lr._kind === "t" && !lr.classList.contains("lift")){ const q = R.onesBox(R.cubes.length, true); go(lr, { x: q.rx, y: q.ry }, ms); }
        R.rods.forEach((b, j)=> go(b, R.tensXY(j), ms)); R.cubes.forEach((b, i)=> go(b, R.onesXY(i), ms));
        clearTimeout(R._settle); R._settle = setTimeout(function again(){ if(!sc.isConnected) return;
          if([...R.rods, ...R.cubes].some(b => b._gl)){ R._settle = setTimeout(again, 120); return; }
          R.rods.forEach((b, j)=> go(b, R.tensXY(j), 220)); R.cubes.forEach((b, i)=> go(b, R.onesXY(i), 220)); }, ms + 80); };
      R.addBlock = kind =>{ PVSFX.appear(); const list = R.list(kind), p = R.slot(kind, list.length, list.length + 1);
        const b = K.block(sc, kind, p.x, p.y, kind === "t" ? rH : G); b._row = r; list.push(b); pop(b); R.relayout(260, b); return b; };
      R.fill = async (n, step)=>{ for(let j = 0; j < Math.floor(n / 10); j++){ R.addBlock("t"); await wait(step == null ? 110 : step); }
        for(let i = 0; i < n % 10; i++){ R.addBlock("o"); await wait(step == null ? 90 : step * .8); } };
      R.all = ()=> [...R.rods, ...R.cubes];
      R.mid = ()=> R.y + rowH / 2;
      return R;
    }
    V.rows = [0, 1, 2].map(row);
    /* the thick line over the sum row (no "+" left of the table - user 2026-10-29: the "+" is only the written sum's) */
    V.line = add(sc, "i", "pv-vt-line pv-hide", "width:" + px(W - 6)); setXY(V.line, x + 3, o.y + head + 2 * rowH - 3);   // (inside the table's border - user 2026-10-29)
    V.show = n =>{ V.n = n; el.style.height = px(V.head + n * rowH); el.classList.toggle("pv-vt-2", n === 2);
      if(n >= 3) K.show(V.line); };
    V.lightRow = (r, on)=> V.bands[r].classList.toggle("on", on !== false);
    V.moveBy = (dy, ms)=>{ if(!dy) return K.wait(0); V.y += dy; PVSFX.move();
      [el, V.line].forEach(e => K.shift(e, 0, dy, ms));
      V.rows.forEach(R =>{ R.y += dy; R.ghosts.forEach(g => K.shift(g, 0, dy, ms)); R.relayout(ms); });
      if(V.carry){ V.carry.y += dy; V.carry.x = V.x; V.carry.ghosts.forEach(g => K.shift(g, 0, dy, ms)); V.carry.relayout(ms); }
      return K.wait(ms); };
    V.ghosts = ()=> V.rows.concat(V.carry ? [V.carry] : []).flatMap(R => R.ghosts);
    /* the carry row opens (only when a new ten has to go up): the words go, the head grows, everything under it moves down
       by the difference (the rows' blocks, grey copies, the line). The written sum is the page's to move (pvAddYs). */
    V.openCarry = ms =>{
      if(V.carry || !V.canCarry) return K.wait(0);
      ms = ms == null ? 500 : ms;
      const nh = o.carryHead || 80, dh = nh - V.head;
      el.classList.add("pv-vt-carry"); V.head = nh; el.style.setProperty("--head", px(nh));
      [V.th, V.oh].forEach(e => e.style.height = px(nh));
      V.bands.forEach((b, r)=> b.style.top = px(nh + r * rowH));
      el.style.height = px(nh + V.n * rowH); V.H = nh + 3 * rowH;
      K.shift(V.line, 0, dh, ms); PVSFX.move();
      V.rows.forEach(R =>{ R.y += dh; R.ghosts.forEach(g => K.shift(g, 0, dh, ms)); R.relayout(ms); });
      const cRH = Math.round(nh * .84), cRW = cRH / K.ROD.ar;   // (a little bigger - user 2026-11-30; the head is taller too)
      const Cr = { sc, V, r: "c", el: V.th, x: V.x, y: V.y, W, H: nh, G, g, rH: cRH, rW: cRW, rg, cH, pad: 0, head: 0, inH: nh, tensW: colW, onesW: colW,
                   rods: [], cubes: [], ghosts: [], extra: [], th: V.th, oh: V.oh, laneRod: null };
      Cr.tensXY = (j, n)=>{ n = Math.max(n == null ? Cr.rods.length : n, j + 1, 1); const grp = n * cRW + (n - 1) * rg;
        return { x: Cr.x + (colW - grp) / 2 + j * (cRW + rg), y: Cr.y + (nh - cRH) / 2 }; };
      Cr.onesXY = ()=> ({ x: Cr.x + colW * 1.5, y: Cr.y + nh / 2 });
      Cr.slot = (kind, i, n)=> kind === "t" ? Cr.tensXY(i, n) : Cr.onesXY(i, n);
      Cr.list = kind => kind === "t" ? Cr.rods : Cr.cubes;
      Cr.relayout = (ms2, skip)=>{ Cr.rods.forEach((b, j)=>{ if(b !== skip && !b._gl) glide(b, Cr.tensXY(j), ms2 == null ? 320 : ms2, false); }); };
      Cr.all = ()=> [...Cr.rods, ...Cr.cubes];
      V.carry = Cr;
      return K.wait(ms + 60);
    };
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
    /* [pv regroup add] the carried ten: its number over the first number's tens digit, in a green circle (File8's digit
       badges - user 2026-11-06), the moment the new ten goes into the carry row. A child of that digit's box - it moves and
       scales with it */
    W.carry = ()=>{ const dt = W.a.querySelector(".pv-dt"); if(!dt || dt.querySelector(".pv-carry")) return null;
      const c = document.createElement("span"); c.className = "pv-carry"; c.textContent = "1"; dt.appendChild(c); pop(c); return c; };
    W.lightCarry = ()=>{ const c = W.a.querySelector(".pv-carry"); if(!c) return; c.classList.remove("pv-say"); void c.offsetWidth; c.classList.add("pv-say"); };
    W.all = ()=> [W.a, W.plus, W.b, W.line, W.q];
    W.place(cx, ys, h, 0);
    return W;
  }
  /* a part of the written sum "says" (the File7 beat) */
  /* a number "says": P2/P3's highlight on every page, as File8 (SME 2026-12-01: "same highlight ka issue … orange cards") - its boxes
     yellow for 1.1s with a beat, the number lit before it off */
  const sayEl = (e, ms)=>{ if(!e) return; const P = e.parentNode;
    if(P) [...P.children].forEach(x =>{ if(x !== e && x.classList.contains("pv-lit")){ x.classList.remove("pv-lit"); clearTimeout(x._litT); } });
    e.classList.add("pv-lit"); K.beat([e], 0); clearTimeout(e._litT); e._litT = setTimeout(()=> e.classList.remove("pv-lit"), ms || 1100); };
  /* the child moves one kind (the ones, then the tens - deck: "Tens are disabled") from the first two rows into the sum
     row: those blocks pulse, each tapped one flies down and leaves its grey copy; the other kind is dimmed meanwhile */
  async function moveKind(C, V, kind){
    const [R0, R1, S] = V.rows, other = kind === "o" ? "t" : "o", dim = [...R0.list(other), ...R1.list(other)];
    let fin = false; (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> false });   // (waiting for the child: the speaker may replay)
    dim.forEach(b => b.classList.add("pv-dim"));
    /* [pv regroup add] the tens: the new ten in the carry row is tapped down with them (user 2026-11-06) */
    const from = kind === "t" && V.carry && V.carry.rods.length ? [V.carry, R0, R1] : [R0, R1];
    /* the hand: tapAcross puts it on the first block to tap - for the tens the new ten in the head row (it comes first) - every
       time they pulse (lead review 2026-11-27 in File8: on every pulse; it was the first time only - user 2026-11-06) */
    try{ await K.tapAcross(C, from, S, kind); } finally { fin = true; dim.forEach(b => b.classList.remove("pv-dim")); }
    C.guard(); await C.wait(250);
  }
  /* the game moves them by itself (the help ladder's last step): the ones, then the tens - [pv regroup add] File10: ten
     ones in the sum row are ringed and become one new rod there (File7's makeTen), which goes into the tens column, the
     red 1 coming over the written sum's tens (W) - and then the tens */
  async function autoMove(C, V, W, onTen){
    const [R0, R1, S] = V.rows;
    for(const kind of ["o", "t"]){ for(const R of [R0, R1]) for(const b of R.list(kind).slice()){ K.transfer(b, R, S, 560); await C.wait(kind === "o" ? 160 : 200); }
      await C.wait(600);
      if(kind === "o" && S.cubes.length >= 10){
        const said = onTen ? onTen() : null;                                  // (the help's line as the ten forms - user 2026-11-30)
        K.ring(S, true); await C.wait(700);
        const rod = await K.makeTen(S); C.guard(); rod._row = "new";
        await C.wait(250);
        if(V.canCarry){ await Promise.all([V.openCarry(500), W ? W.place(W.cx, pvAddYs(V), W.h, 500) : null]); C.guard(); }
        if(V.carry){ const Cr = V.carry, p = Cr.tensXY(Cr.rods.length, Cr.rods.length + 1); Cr.rods.push(rod); S.laneRod = null; S.relayout(560);
          rod.style.zIndex = 30; K.resize(rod, Cr.rW, Cr.rH, 620); await glide(rod, p, 620, true); rod.style.zIndex = ""; K.knock(); }
        else await K.putRod(S, rod);
        C.guard(); if(W) W.carry(); sfxPop(); await C.wait(450);
        if(said) await said.catch(()=>{});
      }
      if(kind === "t" && V.carry) for(const b of V.carry.rods.slice()){ K.transfer(b, V.carry, S, 560); await C.wait(300); }   // (the carried ten comes down with the tens)
    }
  }
  /* [pv regroup add] the CHILD puts the new ten in the carry row (user 2026-11-06: "the carry block should go inside the heading
     of table"): it pulses in the इकाई cell; drag it anywhere onto the carry row's tens side (or tap it) and it shrinks into
     its place there; a target tile marks the place. cfg: { say (role, said meanwhile), demo (the ghost drag with the hand
     once, after the line), idle (ms of no action before the ghost drag plays by itself), noHand (the ghost rod alone) } */
  function placeCarry(C, rod, V, cfg){
    cfg = cfg || {};
    const Cr = V.carry, S = V.rows[2];
    return new Promise(res =>{
      const sc = C.sc, j = Cr.rods.length, p = Cr.tensXY(j, j + 1), home = { x: rod._x, y: rod._y }, big = { w: rod._w, h: rod._h }, H = K.hand(sc);
      const tw = Cr.rW + 20, th = Cr.rH + 12, tile = add(sc, "div", "pv-target pv-tile", "width:" + px(tw) + ";height:" + px(th));
      K.dashBox(tile, tw, th, 3, 8, 7, 5, true); setXY(tile, p.x - 10, p.y - 6); pop(tile);
      rod.classList.add("pv-grab", "pulse");
      let idleT = 0, fin = false, ghosting = 0, drag = null;
      (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> false });
      const near = (x, y)=>{ const cx = x + rod._w / 2, cy = y + rod._h / 2, m = 34;
        return cx > Cr.x - m && cx < Cr.x + Cr.tensW + m && cy > Cr.y - m - 30 && cy < Cr.y + Cr.H + m; };
      async function ghost(){
        const t = ++ghosting, g = rod.cloneNode(false); g.className = "pv-blk pv-rod pv-ghostdrag"; setXY(g, home.x, home.y);
        g.style.width = px(big.w); g.style.height = px(big.h); g._w = big.w; g._h = big.h; sc.appendChild(g);
        H.on({ x: home.x + big.w / 2, y: home.y + big.h * .55 }); await wait(320);   // (always with the hand - user 2026-11-30)
        if(t === ghosting && !fin){ H.el.classList.add("press"); K.resize(g, Cr.rW, Cr.rH, 1100);
          await Promise.all([glide(g, p, 1100, true), H.to({ x: p.x + Cr.rW / 2, y: p.y + Cr.rH * .55 }, 1100)]); await wait(250); }
        g.remove(); H.off();
      }
      /* (user 2026-11-30: "hand nudge animation will show three times and after 12 second of inactivity … again … until user tap or
         drag it") */
      const thrice = async ()=>{ for(let k = 0; k < 3 && !fin && !drag && C.alive(); k++){ await ghost(); await wait(250); } };
      const arm = ()=>{ clearTimeout(idleT);
        idleT = setTimeout(()=>{ if(!C.alive() || fin || drag) return; thrice().then(arm); }, IDLE_MS); };
      const finish = ()=>{ if(fin) return; fin = true; clearTimeout(idleT); ghosting++; H.off(); H.el.remove();
        tile.classList.add("pv-gone"); setTimeout(()=> tile.remove(), 400);
        Cr.rods.push(rod); S.laneRod = null; S.relayout(420); rod.classList.remove("pv-grab", "pulse", "pv-new"); rod.onpointerdown = null;
        rod.style.zIndex = 30; K.resize(rod, Cr.rW, Cr.rH, 300);
        glide(rod, p, 300, false).then(()=>{ rod.style.zIndex = ""; K.knock(); try{ sfxCorrect(); }catch(e){} setTimeout(res, 200); }); };
      const miss = async ()=>{ K.shake(rod, 7); try{ sfxWrongSoft(); }catch(e){} await glide(rod, home, 380, false); ghost(); arm(); };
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
      (async ()=>{ if(cfg.say && C.has(cfg.say)) await C.say(cfg.say); if(!fin) await thrice(); arm(); })().catch(()=>{});
    });
  }
  /* [pv regroup add] the "दहाई बनाइए" button of a stacked table: shown greyed (deck pages 8-10: "Show the button from beginning"),
     a tap then only shakes it - it comes alive when ten ones are in the sum row */
  function makeButton(C, x, y){ const b = K.makeBtn(C.sc, x, y); b.classList.add("off"); b.onclick = ()=>{ if(C.alive()) K.shake(b, 7); }; return b; }
  /* the CHILD makes the ten: the button pulses with the hand on it (idle 12s: again - lead review 2026-11-27); a tap -
     the ten ringed cubes stack in the इकाई cell and become ONE rod there (File7's makeTen). Resolves with the rod */
  function childMake(C, btn, S){
    return new Promise(res =>{
      let idleT = 0, fin = false; (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> false });
      btn.classList.remove("off"); btn.classList.add("pulse");
      const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin) return; K.repulse(btn); placeNudge(btn); arm(); }, IDLE_MS); };   // (the hand with every pulse - lead review 2026-11-27)
      btn.onclick = async ()=>{ if(fin || !C.alive()) return; fin = true; clearTimeout(idleT); stopNudge(); PVSFX.tap();
        btn.onclick = null; btn.classList.remove("pulse"); btn.classList.add("off");
        try{ const rod = await K.makeTen(S); rod._row = "new";
          GameBus.emit("pv_ten_made", { slide_id: C.slide.id });
          btn.classList.add("pv-gone"); setTimeout(()=> btn.remove(), 450);
          res(rod); }catch(e){ if(e !== C.STOP) console.error(e); } };
      arm(); setTimeout(()=>{ if(C.alive() && !fin) placeNudge(btn); }, 350);   // (the hand on it as it starts to pulse - lead review 2026-11-27)
    });
  }
  /* the regrouping step of a stacked-table page, once the ones are down (deck pages 4, 7-10). o: { know (role: "जैसा कि हम
     जानते है 10 इकाइयाँ…" - the ring on "10 इकाइयाँ"), tap (role: "इस बटन पर टैप करिए…" - the ring on its start where no
     know line, the button on "इस बटन"), place (role: "नई दहाई को दहाई की जगह…"), demo (the ghost drag with the hand once, as
     the line is said), idle (ms before the ghost drag plays by itself), btn (a button already there) | bx, by (where to put
     it), fillOnes (the answer's ones digit comes in as the ten goes up) }. The ten goes to a tile in the tens column; the
     red 1 comes over the written sum's tens. */
  async function regroup(C, V, W, o){
    const S = V.rows[2], CU = C.slide.data.cues || {}, ct = CU.ten_tap || {};
    const btn = o.btn || K.makeBtn(C.sc, o.bx, o.by);
    const ringOn = ()=>{ K.ring(S, true); K.beat(S.cubes.slice(0, 10), 40); };
    const btnOn = ()=>{ if(btn.classList.contains("pv-hide")){ K.show(btn); sfxPop(); } btn.classList.remove("off"); };
    if(o.know) await C.cue(o.know, [[(CU.ten_know || {}).r != null ? CU.ten_know.r : .3, ringOn]]);
    if(o.tap) await C.cue(o.tap, (o.know ? [] : [[ct.r != null ? ct.r : .05, ringOn]]).concat([[ct.b != null ? ct.b : .5, btnOn]]));
    else { ringOn(); btnOn(); }
    const rod = await childMake(C, btn, S); C.guard();
    if(C.has("ten_made")) await C.cue("ten_made", [[.15, ()=>{ K.sweep([rod], 0); K.beat([rod], 0); }]]);   // (page 1's line, reused - user 2026-11-30)
    await C.wait(250);
    if(V.canCarry){ await Promise.all([V.openCarry(500), W.place(W.cx, pvAddYs(V), W.h, 500)]); C.guard(); }
    if(V.carry) await placeCarry(C, rod, V, { say: o.place });
    else await K.placeRod(C, rod, S, { say: o.place, demo: !!o.demo, idle: o.idle || IDLE_MS, noHand: !o.demo, tile: true });
    C.guard();
    W.carry(); sfxPop(); if(o.fillOnes) W.fillDigit("o", S.cubes.length);
    await C.wait(450);
  }
  /* the sum row alone, moved to (cx, y): the stacked table and its first two rows (blocks, grey copies, cards) go; a one-row
     table with the same head comes in there and the sum's blocks glide into it with the "?" (deck: "Move the sum PV
     table to the center, replacing the first two PV tables") */
  /* keep (G2/G3, SME 2026-10-30 "change screen"): the written sum stays - a / + b / line / ? beside it, smaller, its "?"
     level with the row */
  async function soloSum(C, V, W, cx, y, keep){
    const SH = V.head0;                                                   // (the solo row: the plain head with its words - no carry there)
    const S = V.rows[2], dx = cx - V.cx, dy = y + SH - S.y;
    [V.el, V.line, ...V.rows[0].all(), ...V.rows[1].all(), ...V.ghosts(), ...(keep ? [] : [W.a, W.b, W.plus, W.line])].forEach(e => e.classList.add("pv-gone"));
    PVSFX.move();
    const T = add(V.sc, "div", "pv-table pv-vt pv-vt-solo pv-hide", "width:" + px(V.W) + ";height:" + px(SH + V.rowH) + ";--head:" + px(SH));
    T.innerHTML = V.el.innerHTML; T.querySelectorAll(".pv-vt-r0, .pv-vt-r1").forEach(e => e.remove());
    T.querySelectorAll(".pv-th").forEach(e => e.style.height = px(SH)); T.classList.remove("pv-vt-carry");
    T.querySelector(".pv-vt-r2").style.top = px(SH);
    setXY(T, V.x + dx, y); await C.wait(260); K.show(T);
    S.th = T.querySelector(".pv-th-t"); S.oh = T.querySelector(".pv-th-o"); V.solo = T;
    S.x += dx; S.y += dy; S.relayout(620);
    if(keep){ const h = 62, qy = S.y + V.rowH / 2, st = h + 24; await W.place(W.cx + dx, [qy - 2 * st, qy - st, qy], h, 620); }
    else await glide(W.q, { x: W.q._x + dx, y: S.y + V.rowH / 2 - W.h / 2 }, 620, false);
    C.guard();
    await C.wait(250);
  }
  /* the sum row alone (soloSum) grows by s about (px0, its middle) - its table and blocks together, in one layer; the written sum
     stays where it is. Resolves with the table's new bottom (File8, SME 2026-12-01 - P1: "the final table seems small and there are
     some empty space") */
  async function growSolo(C, V, s, px0){
    const S = V.rows[2], py = S.y + V.rowH / 2;
    const g = add(V.sc, "div", "pv-grow", "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform-origin:" + px(px0) + " " + px(py));
    g.appendChild(V.solo); S.all().forEach(b => g.appendChild(b));
    if(K.reduce()) g.style.scale = String(s);
    else await g.animate([{ scale: "1" }, { scale: String(s) }], { duration: 560, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" }).finished.catch(()=>{});
    C.guard();
    return py + (S.y + V.rowH - py) * s;
  }
  return { vtable, vcards, sayEl, moveKind, autoMove, soloSum, makeButton, childMake, regroup, placeCarry, growSolo };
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
/* [pv regroup add] File10 page 2's one table (tutorial card): its centre, top, sizes; gap: the button / the 13 card below it */
const PV_TEN_LAY = { cx: 666, y: 176, G: 27, rowH: 210, head: 58, gap: 26, cardH: 80 };   // (the table in the card's middle - no heading, user 2026-11-06; taller, the ones bigger - user 2026-11-30)
const PV_ADD_LAY = {
  /* (user 2026-11-30: "wherever possible increase the size of blocks and table … too many whitespace") T3: a
     taller carry row (96, was 80 - its ten bigger) in the card's room, rows 140 (122), the written sum further right; G1-G4 / the P-helps:
     G 22 (18), rows 140 (122) - P1's 130 (112), the table a little
     left and the written sum a little right so the "+" clears it, the keypads clear of the sum (G4 x 1030, P2/P3 by the table 985) */
  tut:  { cx: 560, y: 100, G: 22, rowH: 126, head: 44, carry: true, carryHead: 96, cardX: 1000, cardH: 76 },   // (inside the card's top edge; ends at 574 with the carry row - clear of the → button at 599, user 2026-11-30)   // (File10: the carry row on top; the "दहाई बनाइए" button under the table)   // (T2 has no heading - user 2026-10-29: the table grows into its room; bottom 586, clear of the → button)
  main: { cx: 460, y: 150, G: 22, rowH: 140, head: 44, carry: true, carryHead: 96, cardX: 905, cardH: 78 }   // (the keypad ~45px from the sum on G4 - user 2026-11-30)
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
  /* [pv regroup add] File10: "3 इकाई और 8 इकाई मिलाकर हुई, 11 इकाई।" - the ones all beat, nothing is written yet (ten of them
     become the new ten first); "2 दहाई, 1 दहाई और 1 नई दहाई मिलाकर हुईं 4 दहाइयाँ।" - the new rod and the red 1 on "नई दहाई" */
  if(d.a % 10 + d.b % 10 >= 10){
    const cues = [[c.a, ()=>{ PVK.beat(from(0), 60); L(W.a, kind); }], [c.b, ()=>{ PVK.beat(from(1), 60); L(W.a, kind, false); L(W.b, kind); }]];
    if(kind === "t") cues.push([c.n != null ? c.n : .55, ()=>{ PVK.beat(from("new"), 0); L(W.b, kind, false); W.lightCarry(); }],
                               [c.s, ()=>{ PVK.beatCol(S, kind); W.fillDigit(kind, v); L(W.q, kind); sfxPop(); }]);
    else cues.push([c.s, ()=>{ PVK.beatCol(S, kind); L(W.b, kind, false); sfxPop(); }]);
    return C.cue(role, cues).finally(off);
  }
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
function pvReplay(C){ state.replayAudio = ()=>{ if(!isPlaying && C.cur && C.alive()) C.say(C.cur).catch(()=>{}); };
  if(C.seq === undefined) C.seq = true;   // (user 2026-11-20, as File6: the page is "talking" from its first frame - its speaker never blinks blue before its first line)
  /* [QA BUG_09 / 04 / 07, as HI02H11_L02_S02] the speaker of the page: it takes a tap only when the page is WAITING FOR THE CHILD
     (a build / take-away / cards / keypad step that is not itself talking) or its flow has ended - never while the page
     talks (its opening lines and the pauses between them, a hint sequence, the lines after a right answer), and never
     once the page is answered. While the page talks its chip pulses steadily (no on-off between two lines). */
  const sync = ()=>{ if(!C.alive()) return false;
    const waiting = (C.waits || []).some(w => w.live() && !w.busy());
    state.speakerLive = !state.slideDone && !state.locked && (!C.seq || waiting);
    state.seqTalk = !!C.seq && !waiting && !state.slideDone;
    pvChipPaint(); return true; };
  sync(); const iv = setInterval(()=>{ if(!sync()) clearInterval(iv); }, 120);
}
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
/* [pv regroup add] File8's keypad 3rd help (MENTAL_ADD WA3): only the right keys work, the ones first - "कुल 1 इकाई है, तो सही
   संख्या यह है।"; once that key is typed, the tens line; idle meanwhile "सही संख्या यह है।" */
async function pvKeysHelp(C, P){
  P.reask = "is_o"; P.guideKeys();                                        // (idle: the box's own line again - File8, user 2026-12-01)
  P.onGuide = g =>{ if(g === 1){ P.reask = "is_t"; C.say("is_t").catch(()=>{}); } };
  await C.say("is_o");
}
/* the cards' 3rd wrong answer: "सही जोड़ वाली संख्या यह है।" / "कुल 9 दहाई और 6 इकाई हैं, तो सही संख्या यह है।" - the hand comes on the
   right card on "यह है" and stays until it is tapped (SME 2026-12-01: "sahi jod wali snkhya yeh hain… to hand nudge ajaye") */
function pvReveal(C, M){
  const h = ((C.slide.data.cues || {}).reveal || {}).h, on = ()=>{ if(C.alive() && M.right && M.right.isConnected) placeNudge(M.right); };
  return h != null ? C.cue("reveal", [[h, on]]) : C.say("reveal").then(on);
}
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
  PV_MAKE_TEN: {
    /* [pv regroup add] File10 deck page 2 - "10 इकाइयाँ = 1 दहाई" on the tutorial card: File7's one table, 13 cubes in its इकाई
       column. "…गिनते हैं—एक, दो, … दस।" - the first ten light one by one as they are counted; on "दस" the dotted ring round
       them and the "दहाई बनाइए" button; "जैसा कि हम जानते हैं…" (the ring stays); "इस बटन पर टैप करिए…" - it pulses and the CHILD
       taps it: the ten stack into one rod in the इकाई column (File7's makeTen); "बहुत बढ़िया!…" - the new rod lit; "अब इस दहाई
       को…" - it goes to the दहाई column; "…एक, दो, तीन।" - the three left light one by one; "हमारे पास 1 दहाई और 3 इकाइयाँ…" -
       the rod, the cubes, then the 13 card just below the table (not to its right). data: { n, cues }. */
    mount(host, slide){
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {}, L = PV_TEN_LAY;
      state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
      /* (user 2026-11-06: the table and blocks the size of the other pages' - the stacked table, one row, its दहाई | इकाई words
         kept here: this page has no carry, and its line says "दहाई की जगह") */
      const V = K.vtable(sc, Object.assign({}, PV_ADD_LAY.tut, { cx: L.cx, y: L.y, G: L.G, rowH: L.rowH, head: L.head, carry: false })), T = V.rows[0];
      V.show(1); V.el.classList.add("pv-hide");
      const below = V.y + V.head + V.rowH + L.gap;
      const btn = K.makeBtn(sc, L.cx, below);
      const card = K.numCard(sc, d.n, L.cx, below, L.cardH); card.classList.add("pv-hide");
      const lit = i =>{ const b = T.cubes[i]; if(!b) return; b.classList.add("pv-on", "pv-counted"); PVSFX.tap();
        if(!K.reduce()) b.animate([{ scale: "1" }, { scale: "1.5", offset: .35 }, { scale: ".94", offset: .7 }, { scale: "1" }], { duration: 640, easing: "ease-out" }); };   // (a bigger pulse - SME 2026-12-01; it was 1.16)
      K.run(C, async ()=>{
        await C.wait(250); K.showTable({ el: V.el }); PVSFX.appear(); await C.wait(250);
        for(let i = 0; i < d.n; i++){ T.addBlock("o"); await C.wait(60); }
        await C.wait(600);
        await C.cue("count", (CU.count || []).map((f, i)=> [f, ()=>{ lit(i);
          if(i === 9){ K.ring(T, true); K.show(btn); sfxPop(); } }]));
        if(btn.classList.contains("pv-hide")){ K.ring(T, true); K.show(btn); }     // (no cue times: on the line's end)
        await C.say("know");
        const tb = (CU.tap || {}).b;
        let rodP = null;
        await C.cue("tap", [[tb != null ? tb : .3, ()=>{ rodP = K.childMake(C, btn, T); }]]);
        if(!rodP) rodP = K.childMake(C, btn, T);
        const rod = await rodP; C.guard();
        T.cubes.forEach(b => b.classList.remove("pv-on"));
        await C.cue("made", [[.15, ()=>{ K.sweep([rod], 0); K.beat([rod], 0); }]]);
        await C.cue("move", [[.3, ()=>{ K.putRod(T, rod); }]]);
        await C.wait(500);
        await C.cue("rest", (CU.rest || []).map((f, i)=> [f, ()=> lit(i)]));
        const ct = CU.total || { t: .25, o: .45, n: .8 };
        await C.cue("total", [[ct.t, ()=>{ T.cubes.forEach(b => b.classList.remove("pv-on", "pv-counted")); K.beat([T.th], 0); K.sweep(T.rods, 0); }],
                              [ct.o, ()=>{ K.beat([T.oh], 0); K.sweep(T.cubes, 90); }],
                              [ct.n, ()=>{ K.show(card); sfxPop(); K.sayEl(card); }]]);
        await C.wait(400);
        setNavActive(true);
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
      const Y = sum ? [190, 345, 500] : [298, 464, 600], AV = sum ? 130 : 124, BH = sum ? 138 : 146, PX = 350, GX = 570, CX = 900;   // (T3's kids and blocks bigger - user 2026-10-29)
      const person = (p, y)=>{ const e = K.person(sc, p.who, "", PX, y - AV / 2, AV); e.classList.add("pv-tag"); return e; };   // (no names on T1 / T3 - user 2026-10-29)
      const pA = person(P0, Y[0]), pB = person(P1, Y[1]);
      const gA = K.group(sc, d.a, GX, Y[0] + BH / 2, BH, 4).make(), gB = K.group(sc, d.b, GX, Y[1] + BH / 2, BH, 4).make();
      /* the written sum close together (user 2026-10-29 "reduce the space between 23 and 14"), centred on the rows */
      const CH = 84, cy = sum ? (Y[0] + Y[2]) / 2 : (Y[0] + Y[1]) / 2 + 50, W = K.vcards(sc, d.a, d.b, CX, [cy - CH - 16, cy, cy + CH + 26], CH);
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
          /* [pv regroup add] File10 (23 + 18): the ones are more than the pile keeps - the first ten of them fly onto the new
             rod's place, stacked as its ten cubes, and become that rod (it glows as it forms); the rest are the pile's ones */
          const extra = src.o.length - dst.o.length, newRod = extra > 0 ? dst.t[src.t.length] : null, made = [];
          const unit = gS.cs * K.CUBE.pitch, cH = gS.cs * K.CUBE.ar;
          ["t", "o"].forEach(k => src[k].forEach((x, i)=> K.wait(i * 70 + (k === "o" ? 160 : 0)).then(()=>{ if(!C.alive()) return;
            const inTen = k === "o" && newRod && i < 10;
            const to = inTen ? { _x: newRod._x, _y: newRod._y + newRod._h - cH - i * unit } : dst[k][newRod && k === "o" ? i - 10 : i];
            const c = K.block(sc, k, x._x, x._y, k === "t" ? BH : gS.cs); c.style.zIndex = 30 + (inTen ? i : 0); x.classList.add("pv-taken");
            K.glide(c, { x: to._x, y: to._y }, 620, true).then(()=>{ K.knock();
              if(!inTen){ c.remove(); to.classList.remove("pv-hide"); return; }
              made.push(c); if(made.length < 10) return;
              setTimeout(()=>{ if(!C.alive()) return; made.forEach(e => e.remove()); newRod.classList.remove("pv-hide"); K.newTen(newRod); K.pop(newRod);
                W.carry(); sfxPop();                                     // (the carried ten over the written sum - user 2026-11-06)
                try{ playSfxFile("sfx_correct", 0.5); }catch(e){} }, 260); }); }))); };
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
      const V = K.vtable(sc, Object.assign({}, L, { y: topFor(1), maxOnes: d.a % 10 + d.b % 10 })), [R0, R1, S] = V.rows; V.el.classList.add("pv-hide"); V.show(1);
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
        /* Swiftee's 23 with the + buttons, her hand tapping them (user 2026-11-30: "show the plus button with hand nudge showing how its
           been adding"); the buttons go after it and come back for the child's 18 */
        src.show(); [src.t, src.o].forEach(g => g.classList.add("demo", "off"));
        const dg = (role, k)=> CU[role] ? C.cue(role, [[CU[role][k], ()=> K.lightDigit(W.a, k, true, 1100)]]) : C.say(role);   // (SME 2026-12-01)
        await Promise.all([dg("tens", "t"), C.wait(600).then(()=> K.demoAdd(C, H, src.t, R0, A.t, "t"))]);
        await Promise.all([dg("ones", "o"), C.wait(600).then(()=> K.demoAdd(C, H, src.o, R0, A.o, "o"))]);
        H.off(); V.lightRow(0, false); src.show(false);
        await grow(2); C.guard(); V.lightRow(1); K.show(W.b); sfxPop();
        await digits(W.b, "r2");
        [src.t, src.o].forEach(g => g.classList.remove("demo", "off", "pv-done"));
        src.show(); await (CU.build ? C.cue("build", [[CU.build.n, ()=> K.sayEl(W.b)]]) : C.say("build"));   // (the + buttons back for the child's build; the 18 lit - SME 2026-12-01)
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
        /* [pv regroup add] deck page 4 VO10-12: the ring, the "दहाई बनाइए" button (the child taps it), the new ten to the
           tile in the tens column - the ghost drag shown once with the line, then the child drags it */
        await K.regroup(C, V, W, { know: "ten_know", tap: "ten_tap", place: "ten_place", demo: true, bx: V.cx, by: V.y + V.H + 14, fillOnes: true });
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
      const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), CU = d.cues || {}, L = PV_ADD_LAY.main, s = d.a + d.b;
      state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
      const A = pvSplit(d.a), B = pvSplit(d.b);
      const V = K.vtable(sc, Object.assign({}, L, { maxOnes: d.a % 10 + d.b % 10 })), [R0, R1, S] = V.rows; V.show(3);
      const W = K.vcards(sc, d.a, d.b, L.cardX, pvAddYs(V), L.cardH);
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
            const src = K.sources(sc, { x: V.x, W: V.W, G: V.G }, V.y + V.H + 10);   // (shown only for the build - user 2026-11-20, lead review as File6)
            const card = R.r ? W.b : W.a, c = CU[role] || { t: .2, o: .4 };
            const off = ()=> K.lightDigit(card, "o", false);                  // (SME 2026-10-30: off as "…4 इकाई हैं।" ends, not with the clip)
            await C.cue(role, [[c.t, ()=>{ K.lightDigit(card, "t", true, 1100); K.beatHead(V, "t"); }], [c.o, ()=>{ K.lightDigit(card, "t", false); K.lightDigit(card, "o", true, 1100); K.beatHead(V, "o"); }]]
              .concat(c.x ? [[c.x, off]] : [])
              .concat(c.n != null ? [[c.n, ()=> K.sayEl(card)], [c.t, ()=> card.classList.remove("pv-lit")]] : [])   // (the 28, off as its digits are named - SME 2026-12-01)
              .concat(c.m != null ? [[c.m, ()=> K.sayEl(card)]] : []));
            K.lightDigit(card, "o", false);
            src.show(); await C.wait(400);                                     // (the + buttons only now, to add the blocks)
            await K.childBuild(C, R, n, src); C.guard();
            src.fade(); V.lightRow(R.r, false); await C.wait(300);
          }
          GameBus.emit("pv_build_done", { slide_id: slide.id });
          await C.cue("go", [[(CU.go || { p: .45 }).p, plusIn]]);
          await C.say("o_add"); await K.moveKind(C, V, "o");
          await pvAddSumLine(C, V, W, "o", "o_sum");
          /* [pv regroup add] deck page 7 VO7-8: the ring + button with "10 इकाइयों से 1 दहाई बनती है। इस बटन पर…", the child
             makes the ten and drags it to the tile - the hand's drag three times, then again after 12 s idle (user 2026-11-30) */
          await K.regroup(C, V, W, { tap: "ten_tap", place: "ten_place", bx: V.cx, by: V.y + V.H + 14, fillOnes: true });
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
        /* (user 2026-11-30: the "दहाई बनाइए" button only when a ten is to be made - it was shown greyed from the start, deck pages 8-10)
           regroup brings it in then */
        const mk = null;
        await C.wait(250);
        const cpr = CU.prompt || { p: .45 };                                  // "35 और 25 को जोड़िए।": the "+" on "जोड़िए"; 35, 25 lit (SME 2026-12-01)
        await C.cue("prompt", [[cpr.p, plusIn]].concat(cpr.a != null ? [[cpr.a, ()=> K.sayEl(W.a)], [cpr.b, ()=> K.sayEl(W.b)]] : []));
        if(C.has("o_add")) await C.say("o_add");                          // («पहले इकाइयों को जोड़ते हैं।» - G1's, user 2026-11-30)
        await K.moveKind(C, V, "o");
        if(s % 10 < d.a % 10) await K.regroup(C, V, W, { btn: mk || undefined, tap: C.has("ten_tap") ? "ten_tap" : null, place: C.has("ten_place") ? "ten_place" : null, bx: V.cx, by: V.y + V.H + 14 });   // («10 इकाइयों से 1 दहाई बनती है। इस बटन पर…», «नई दहाई को दहाई की जगह रखिए।» - user 2026-11-30)
        else if(mk) mk.remove();
        if(C.has("t_add")) await C.say("t_add");                          // («अब दहाइयों को जोड़िए।» - G1's, user 2026-11-30)
        await K.moveKind(C, V, "t");
        if(d.answer === "numpad"){ await typeAll(); return; }
        GameBus.emit("pv_merge_done", { slide_id: slide.id });
        $("promptText").textContent = d.prompt2; K.pop($("promptText"));   // (only the text pops, not the band - user 2026-11-30)
        if(d.answer === "mcq"){
          const asking = C.say("ask");
          await K.soloSum(C, V, W, 560, 300, true);                     // (lower: the carry badge clears the band - user 2026-11-06)
          await K.growSolo(C, V, 1.2, 768);                                   // (bigger, into the room at its left - it felt small beside File8's; the written sum and the cards stay - user 2026-12-01)
          await K.mcq(C, { options: d.options, answer: s, y: 300 + L.head + L.rowH + 46, reask: "reask",
            onReady: M =>{ M.open(); asking.then(()=> M.ready(), ()=>{}); },
            onRight: o => K.flyToQ(C, o, W),
            sayCorrect: ()=> pvAddSay(C, W, "correct"),
            ladder: async (n, M)=>{ if(n === 1){ await C.say("h1"); M.reask = "h1"; } else if(n === 2){ await h2(); M.reask = h2; }
              else { M.lock(); await pvReveal(C, M); M.reask = ()=> pvReveal(C, M); } } });   // (WA3: the right card lit, the others faded + File8's "सही जोड़ वाली संख्या यह है।" - the hand on "यह है", 2026-12-01)
          return;
        }
      });
      /* [pv regroup add] G4 (deck page 10, user 2026-11-06 "follow the deck"): the blocks all down, ONE answer - the written
         sum's "?" (its two boxes; the hand on it after 7s), a tap opens the keypad, the number typed from the ones (user
         2026-11-06: "we always start adding from ones").
         Wrong: 1 "ब्लॉक्स को गिनिए और सही जोड़ टाइप करिए।"; 2 "ध्यान से देखिए, नई दहाई को मिलाकर कुल 9 दहाइयाँ और 2 इकाइयाँ हैं।"
         (the columns beat as named); 3 (File8) only the right keys work, the ones first - "कुल 2 इकाई हैं, तो सही संख्या यह
         है।", then "कुल 9 दहाई हैं, …"; idle meanwhile "सही संख्या यह है।". */
      async function typeAll(){
        GameBus.emit("pv_merge_done", { slide_id: slide.id });
        await K.numpad(C, { answer: s, x: W.cx, y: 0, reask: "reask", target: W.q, padAt: { x: 1030, y: 238 }, split: true,   // (File6's keypad, opening by itself - lead review 2026-11-27)
          onReady: P => P.ready(),
          onRight: ()=> W.fill(s),
          sayCorrect: ()=> pvAddSay(C, W, "correct"),
          ladder: async (n, P)=>{ if(n === 1){ await C.say("h1"); P.reask = "h1"; } else if(n === 2){ await h2(); P.reask = h2; } else await pvKeysHelp(C, P); } });   // (idle: the last help's line - 2026-12-01)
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
      let V = null;
      /* [pv regroup add] File10 deck pages 11-13. The help in blocks, in two steps:
         build (P1's WA1, "Show the tables with the numbers built using blocks one by one"): the stacked table at the left, the
         written sum glides beside its rows, a's and b's blocks come in one by one;
         merge (WA2, "Animate the blocks moving to a third table … remove the first two PV tables, center the sum PV table"):
         the sum row comes, the ones move down, ten of them are ringed and become one new rod that goes to the tens (the red
         1 over the written sum), the tens move down; only the sum row stays (File8's soloSum) with the sum's digits under its
         columns (File8's badges). Resolves with the y under those digits (P1: the cards go there) */
      async function build(before){
        if(V) return;
        const cx = pick ? L.cx : 410;
        V = K.vtable(sc, Object.assign({}, L, { cx, maxOnes: d.a % 10 + d.b % 10 }, pick ? { rowH: 130, G: 18 } : {})); V.el.classList.add("pv-hide"); V.el.style.height = PVK.px(V.head + 2 * V.rowH);
        V.cx0 = cx; if(before) before(pvAddYs(V));                            // (P1: the cards go down first - they crossed the sum for a moment, user 2026-11-30)
        await W.place(pick ? L.cardX + 50 : 850, pvAddYs(V), L.cardH, 520); C.guard();   // (P1: a little right of the table - File8; P2/P3 clear of the wider table)
        K.showTable({ el: V.el }); V.show(2); await C.wait(250);
        await V.rows[0].fill(d.a, 80); K.popTable(V.rows[0]); await V.rows[1].fill(d.b, 80); K.popTable(V.rows[1]); C.guard();
        await C.wait(300);
      }
      async function merge(hide){
        if(V && V.below) return V.below;
        await build(); hide(true);
        V.show(3); PVSFX.move(); await C.wait(450);
        await K.autoMove(C, V, W, ()=> C.has("merge") ? C.say("merge") : null); C.guard();   // («देखिए, 10 इकाइयाँ मिलकर…» once recorded)
        const ty = pick ? 330 : 320;                                          // (the written sum + its carry badge clear of the band - user 2026-11-06)
        await K.soloSum(C, V, W, V.cx0, ty, true); C.guard();
        /* (lead review 2026-11-27 in File8: "sirf animation … below the table number nahi likha aana chahiye") no digit badges under
           the columns any more */
        const S = V.rows[2];
        V.below = S.y + V.rowH + 28;
        if(pick) V.below = (await K.growSolo(C, V, 1.35, 450)) + 28;           // (P1: bigger, into the empty room - the written sum stays; SME 2026-12-01)
        const c = CU.h2;
        V.sayH2 = ()=> C.cue("h2", c ? [[c.t, ()=> K.beatCol(S, "t")], [c.o, ()=> K.beatCol(S, "o")]] : [[.3, ()=> K.popTable(S)]]);
        await V.sayH2();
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
              if(n === 1){ await build(ys => M.moveTo(Math.max(540, Math.round(ys[2] + L.cardH / 2 + 34))));   // (the cards under the written sum's "?" - user 2026-11-06; first - 2026-11-30)
                const h1 = ()=> C.cue("h1", [[.35, ()=> V.rows.slice(0, 2).forEach(R => K.beat(R.cubes, 50))]]);   // WA1: "…क्या इकाइयों से नई दहाई बन रही है?"
                await h1(); M.reask = h1; }                                      // (idle: the last help's line - SME 2026-12-01)
              else if(n === 2){ M.moveTo(await merge(on => M.hide(on))); M.hide(false); M.reask = V.sayH2; }   // WA2: the options hidden meanwhile, then under the table
              else { M.lock(); await pvReveal(C, M); M.reask = ()=> pvReveal(C, M); } } });   // WA3: the right card lit + «कुल 9 दहाई और 6 इकाई हैं…», the hand on "यह है" (2026-12-01)
          return;
        }
        await K.numpad(C, { answer: s, x: BIG.cx, y: 600, reask: "reask", target: W.q, padAt: PAD, split: true,   // (File6's keypad, opening by itself - lead review 2026-11-27)
          onReady: P =>{ P.hide(true);
            /* (user 2026-11-20, lead review as File6: "highlight the question's numbers") "76 और 22 को जोड़िए…" lights 76, then 22 - each 1.1s as it is said */
            const cp = CU.prompt || {}, lit = e =>{ [W.a, W.b].forEach(x => x.classList.remove("pv-lit")); e.classList.add("pv-lit"); K.beat([e], 0);
              clearTimeout(e._litT); e._litT = setTimeout(()=> e.classList.remove("pv-lit"), 1100); };
            const at = [cp.a != null ? [cp.a, ()=> lit(W.a)] : null, cp.b != null ? [cp.b, ()=> lit(W.b)] : null].filter(Boolean);
            (at.length ? C.cue("prompt", at) : C.say("prompt")).then(()=>{ P.hide(false); P.ready(); }, ()=>{}); },
          onOpen: P =>{ if(V) return; W.place(520, BIG.ys, BIG.h, 450); padTo(P, PAD.x); },   // (the sum to the left, the keypad beside it)
          onRight: ()=> W.fill(s),
          sayCorrect: ()=> pvAddSay(C, W, "correct"),
          /* WA1: the wiggle only (deck); WA2: the keypad to the right first (File8: it never covers the sum), the blocks built and
             merged + "ध्यान से देखिए, नई दहाई को मिलाकर कुल 8 दहाइयाँ और 1 इकाई हैं।"; WA3: the right keys in turn, 8 then 1 */
          ladder: async (n, P)=>{ if(n === 2){ await padTo(P, PAD_BY_TABLE_X, 450); await merge(()=>{}); await padTo(P, PAD_BY_TABLE_X, 520); P.reask = V.sayH2; }
            else if(n >= 3) await pvKeysHelp(C, P); } });
      });
    }
  },
  ADD_GAME: {
    /* the review deck's page 17 (MTG2A01_L03_S03_review.pptx, user 2026-10-29) - Rumi & Rohan on a plain lawn, no Swiftee;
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
      add(sc, "div", "gm-bg");
      const BX = 330, BY = 56, BW = 800, BH = 450;                            // the board (user 2026-10-29: higher - room above the buttons)
      let screen = [];                                                        // what the current screen put up
      const put = e =>{ screen.push(e); return e; };
      const clear = async ()=>{ const old = screen; screen = []; old.forEach(e => e.classList.add("pv-gone")); await C.wait(420); old.forEach(e => e.remove()); };
      const drop = e =>{ if(!e) return; e.classList.add("pv-gone"); setTimeout(()=> e.remove(), 450); };
      const hop = e =>{ if(e && !K.reduce()) e.animate([{ translate: "0 0" }, { translate: "0 -22px", offset: .4 }, { translate: "0 0", offset: .7 }, { translate: "0 0" }], { duration: 620, iterations: 2, easing: "ease-out" }); };
      /* a wrong column's blocks wiggle (user 2026-10-29: the blocks, not the check button) */
      const wig = e =>{ if(e && !K.reduce()) e.animate([{ rotate: "0deg" }, { rotate: "-10deg" }, { rotate: "10deg" }, { rotate: "-7deg" }, { rotate: "7deg" }, { rotate: "0deg" }], { duration: 560, easing: "ease-in-out" }); };
      const kid = (k, x, y, h, pose, still)=>{ const e = put(add(sc, "img", "gm-kid")); e.src = pvChar(k.who, pose || true) || pvChar(k.who); e.alt = ""; e.style.height = px(h); e._h = h;
        e._kid = k; setXY(e, x, y - h); if(!still) K.pop(e); return e; };
      /* a kid walks to x in side view (pvWalk); there the child turns to the front (its standing picture). Resolves there. */
      const walk = (e, x, ms)=> new Promise(r =>{ const dx = x - e._x, k = e._kid, S = k && k.side, src = k && pvChar(k.who, "side");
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
      const KX = 175, KF = 610, KH = 330;                                     // the make screen's kid: x, feet, height
      const walkIn = async k =>{ const x0 = edge(-1) - KH * .45, e = kid(k, x0, KF, KH, true, true); await walk(e, KX, pace(KX - x0)); return e; };
      const badge = (k, n, x, y)=>{ const e = put(add(sc, "div", "gm-badge")); e.innerHTML = '<b>' + k.name + '</b><span>' + n + '</span><i>ब्लॉक्स</i>'; setXY(e, x, y); K.pop(e); return e; };
      /* a column of one kind of block, centred in its box (x0, y0, w, h); its blocks are scene elements */
      const col = (kind, x0, y0, w, h, G)=>{
        /* (user 2026-11-20: "the changes you did for ones block ... make the same change ... in the game part") the ones are CG
           wide - 1.3 x the rod's width - and og apart (were G wide, gp apart) */
        const rH = G * K.ROD.ar, CG = Math.round(G * 1.3), og = Math.max(9, Math.round(CG * .42)), cH = CG * K.CUBE.ar, rg = Math.max(5, G * .3), Q = { kind, list: [], G };
        Q.size = kind === "t" ? rH : CG;
        Q.at = (i, n)=>{ if(kind === "t") return { x: x0 + (w - (n * G + (n - 1) * rg)) / 2 + i * (G + rg), y: y0 + (h - rH) / 2 };
          const cols = Math.min(n, 5), rows = Math.ceil(n / 5), bw = cols * CG + (cols - 1) * og, bh = rows * cH + (rows - 1) * og;
          return { x: x0 + (w - bw) / 2 + (i % 5) * (CG + og), y: y0 + (h - bh) / 2 + Math.floor(i / 5) * (cH + og) }; };
        Q.lay = ms => Q.list.forEach((b, i)=> glide(b, Q.at(i, Q.list.length), ms == null ? 240 : ms, false));
        Q.add = ()=>{ const n = Q.list.length + 1, p = Q.at(n - 1, n), b = put(K.block(sc, kind, p.x, p.y, Q.size));
          b.classList.add("gm-blk"); Q.list.push(b); K.pop(b); PVSFX.appear(); Q.lay(240); return b; };
        Q.remove = ()=>{ const b = Q.list.pop(); if(!b) return; PVSFX.unpop(); drop(b); Q.lay(240); };
        Q.fill = async n =>{ for(let i = 0; i < n; i++){ Q.add(); await wait(70); } };
        Q.empty = ()=>{ Q.list.splice(0).forEach(drop); };
        return Q;
      };
      /* the wooden board: a frame, its दहाई | इकाई heads; label: a first column (the add board's pictures). still: no pop
         (it is the table's top, already there - its heads fade in) */
      const board = (x, y, w, h, label, still)=>{ const e = put(add(sc, "div", "gm-board", "width:" + px(w) + ";height:" + px(h))); setXY(e, x, y);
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
          stopNudge(); PVSFX.tap(); dir > 0 ? Q.add() : Q.remove(); Z.sync(); Z.onTap && Z.onTap(); };
        pl.onclick = ()=> tap(1); mi.onclick = ()=> tap(-1);
        Z.reset = ()=>{ Q.empty(); Z.unguide(); Z.sync(); e.classList.remove("done"); };
        return Z; };
      const checkBtn = (x, y)=>{ const b = put(add(sc, "button", "gm-check off")); b.type = "button"; b.textContent = "जाँचें"; setXY(b, x, y); K.pop(b); return b; };
      let wrongs = 0;
      /* the child sets the counters and taps जाँचें until want. A wrong check: the wrong column's blocks wiggle (its number,
         when it has none). The 1st (SME 2026-10-30): "फिर से करिए।" and the board empties. From the 2nd: column by column,
         that column's line - "इसमें इकाई ज़्यादा है।" - and only its helping button shows (− or +); once the column is right
         its buttons go off (user 2026-10-29 / SME 2026-10-30). Resolves when right. */
      const solve = (ctrs, want, chk)=> new Promise(res =>{
        let n = 0, busy = false, fin = false, idleT = 0;
        (C.waits = C.waits || []).push({ live: ()=> !fin, busy: ()=> busy });
        const need = i => Math.sign(want[i] - ctrs[i].Q.list.length);       // +1: too few, -1: too many
        const ok = ()=> ctrs.every((z, i)=> !need(i));
        const pulse = ()=>{ let any = false; ctrs.forEach((z, i)=>{ const dn = need(i); if(dn){ any = true; K.repulse(z.btn(dn)); } }); if(!any) K.repulse(chk); };
        const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return; pulse(); arm(); }, IDLE_MS); };
        ctrs.forEach((z, i)=>{ z.live(true); z.onTap = arm; z.el.dataset.want = want[i]; });   // (data-want: for the automated play-through)
        const end = ()=>{ fin = true; clearTimeout(idleT); ctrs.forEach(z =>{ z.live(false); z.unguide(); z.onTap = null; }); chk.onclick = null; chk.classList.add("off"); res(); };
        const guide = (z, w, dn)=> new Promise(r =>{ z.guide(dn); K.repulse(z.btn(dn));
          const lock = ()=>{ z.live(false); z.el.classList.add("done"); z.unguide(); z.onTap = arm; r(); };
          if(z.Q.list.length === w) return lock();
          z.onTap = ()=>{ if(z.Q.list.length === w) lock(); else K.repulse(z.btn(dn)); }; });
        chk.classList.remove("off");
        chk.onclick = async ()=>{
          if(busy || fin || !C.alive()) return; stopNudge(); PVSFX.tap(); clearTimeout(idleT);
          const right = ok();
          GameBus.emit("game_check", { slide_id: slide.id, correct: right, attempt: n + 1 });
          if(right){ sfxCorrect(); return end(); }
          busy = true; n++; wrongs++; sfxWrongSoft();
          ctrs.forEach((z, i)=>{ if(need(i)) (z.Q.list.length ? z.Q.list : [z.n]).forEach(wig); });
          if(n === 1 && C.has("again")){ await C.say("again"); ctrs.forEach(z => z.reset()); busy = false; arm(); return; }
          for(let i = 0; i < ctrs.length; i++){ const dn = need(i); if(!dn) continue;
            const hint = ctrs[i].Q.kind + (dn > 0 ? "_less" : "_more");
            ctrs.forEach((z, j)=> z.live(j === i));                             // (the other column waits; only the helping button)
            const g = guide(ctrs[i], want[i], dn);                              // (armed before the line: a tap during it counts - user 2026-11-02)
            await C.say(hint);
            await g; C.guard(); }
          ctrs.forEach(z => z.live(false)); K.repulse(chk);                    // (all right now: their buttons off, the check pulses)
          busy = false; arm();
        };
        arm();
      });
      const shine = list =>{ list.forEach((b, i)=> setTimeout(()=>{ if(!b.isConnected) return; b.classList.remove("hl"); void b.offsetWidth; b.classList.add("hl"); }, i * 60)); };
      /* screen 1 - the two of them behind a table, their blocks lying on it (side by side, none on another); then the camera
         rises: the kids and the table's legs go out at the bottom and the top turns to face us - it is the board (returns it) */
      async function meet(i, a, b){
        const ka = kid(KA, edge(-1) - 200, 580, 420, true, true), kb = kid(KB, edge(1) + 200, 580, 420, true, true);
        const T3 = put(add(sc, "div", "gm-t3")), face = add(T3, "div", "gm-board gm-face", "width:" + px(BW) + ";height:" + px(BH));
        setXY(face, BX, BY); face.innerHTML = '<div class="gm-in"></div>';
        const TILT = "translateY(248px) rotateX(66deg) scale(.84)";
        face.style.transform = TILT; face.classList.add("gm-3d");
        /* the blocks lying on the table (user 2026-10-30: like the deck's picture - the rods flat, pointing away, side by
           side; the cubes in a little grid): real 3D boxes on the table's top (CSS preserve-3d), so they have a top, a front
           and sides and turn with the table */
        /* (SME 2026-11-05 "the blocks look like cuboids instead of cubes": the camera looks down at 66deg, which squeezes a
           top to ~.4 of its depth while a front stays ~.9 of its height - a block G tall read as a tall box. Built .55 G
           tall, a cube's outline comes out square, and a rod reads as ten such cubes) */
        const G = 30, BOXH = Math.round(G * .55), blocks = [];
        const box = (x, y, w, dd, kind)=>{ const e = add(face, "div", "gm-box gm-box-" + kind, "left:" + px(x) + ";top:" + px(y) + ";width:" + px(w) + ";height:" + px(dd) + ";--h:" + px(BOXH) + ";--g:" + px(G));
          e.innerHTML = '<i class="bx-t"></i><i class="bx-f"></i><i class="bx-l"></i><i class="bx-r"></i>'; blocks.push(e); return e; };
        const lay = (n, cx)=>{ const { t, o } = pvSplit(n), oc = Math.min(o, 3), orows = Math.ceil(o / 3), rg = 12, cg = 9;
          const w = t * (G + rg) - (t ? rg : 0) + (t && o ? 34 : 0) + (oc * (G + cg) - (oc ? cg : 0));
          let x = cx - w / 2;
          for(let j = 0; j < t; j++){ box(x, BH / 2 - 5 * G, G, 10 * G, "t"); x += G + rg; }
          x += t ? 34 - rg : 0;
          const oy = BH / 2 - (orows * (G + cg) - cg) / 2;
          for(let j = 0; j < o; j++) box(x + (j % 3) * (G + cg), oy + Math.floor(j / 3) * (G + cg), G, G, "o"); };
        lay(a, BW * .27); lay(b, BW * .73);
        /* the table's front edge and two legs hang from its top (3D too: user 2026-10-30 "fix the edge of the table") */
        const apron = add(face, "div", "gm-apron", "left:" + px(26) + ";top:" + px(BH - 2) + ";width:" + px(BW - 52));
        const legs = [56, BW - 56 - 38].map(x => add(face, "div", "gm-leg", "left:" + px(x) + ";top:" + px(BH - 46)));
        const ba = badge(KA, a, 190, 250), bb = badge(KB, b, 1143, 250); [ba, bb].forEach(e => e.classList.add("pv-hide"));
        await Promise.all([walk(ka, 470, pace(470 - ka._x)), walk(kb, 866, pace(kb._x - 866))]); C.guard();   // (they walk up to the table)
        const c = CU["intro" + i] || { a: .05, b: .45 };
        await C.cue("intro" + i, [[c.a, ()=>{ hop(ka); K.show(ba); sfxPop(); }], [c.b, ()=>{ hop(kb); K.show(bb); sfxPop(); }]]);
        await C.wait(600); C.guard();
        const ms = K.reduce() ? 0 : 1600;
        [ba, bb].forEach(drop);
        /* user 2026-11-02 ("its legs and characters fade away - this does not look good"): the kids walk off, Rumi to the
           left and Rohan to the right, as the camera rises; the legs and the front edge are not faded - they hang under
           the top in 3D and turn with it, so from above they are hidden under it */
        const off = [walk(ka, edge(-1) - 420 * .45, pace(ka._x - edge(-1) + 420 * .45)).then(()=> ka.remove()),
                     walk(kb, edge(1) + 420 * .45, pace(edge(1) + 420 * .45 - kb._x)).then(()=> kb.remove())];
        if(ms){ await C.wait(350);
          setTimeout(()=> blocks.forEach(drop), ms * .5);                     // (they go as it turns: the child makes them now)
          PVSFX.move();
          await face.animate([{ transform: TILT }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" }).finished; }
        await Promise.all(off);
        face.style.transform = "none"; C.guard();
        [ka, kb, apron, ...legs].forEach(e => e.isConnected && e.remove()); blocks.forEach(e => e.remove());
        screen = screen.filter(e => e !== T3);                               // (the top stays: the next screen's board takes its place)
        return T3;
      }
      /* screen 2 - Rumi's number, then (the board reset) Rohan's. table: the meet's table top (the board comes on it);
         onlyB: start with Rohan (the QA menu). Activity 1 says "पहले रूमी के लिए 25 बनाइए।" / "शाबाश! अब रोहन के लिए 12
         बनाइए।"; activity 2's one line came on screen 1 ("…दोनों संख्याएँ बनाइए।") - its kids just change over */
      async function make(i, a, b, table, onlyB){
        const B = board(BX, BY, BW, BH, 0, !!table), G = 33;
        if(table) setTimeout(()=> table.remove(), 520);
        const qt = col("t", B.x0, B.y0, B.cw, B.ih, G), qo = col("o", B.x0 + B.cw, B.y0, B.cw, B.ih, G);
        const cy = BY + BH + 22, ct = counter(qt, B.x0 + B.cw / 2, cy), co = counter(qo, B.x0 + B.cw * 1.5, cy), chk = checkBtn(B.x0 + B.cw, cy + 96);
        let kd, bd;
        if(!onlyB){
          kd = await walkIn(KA); bd = badge(KA, a, KX, 520);
          if(C.has("build_a" + i)) await C.say("build_a" + i);
          await solve([ct, co], [Math.floor(a / 10), a % 10], chk); C.guard();
          shine([...qt.list, ...qo.list]); K.beat([bd], 0); await C.wait(700);
        }
        /* Rumi walks off to the left, the board empties and Rohan walks in (activity 1: on "अब" of its line) */
        let came = Promise.resolve();
        const swap = ()=>{ const old = kd; drop(bd); ct.reset(); co.reset();
          came = (old ? walk(old, edge(-1) - KH * .45, pace(old._x - edge(-1) + KH * .45)).then(()=> old.remove()) : Promise.resolve()).then(()=> C.alive() && walkIn(KB))
            .then(e =>{ if(!e) return; kd = e; bd = badge(KB, b, KX, 520); }); };
        if(C.has("ok_a" + i)) await C.cue("ok_a" + i, [[((CU["ok_a" + i]) || { swap: .3 }).swap, swap]]); else swap();
        await came; C.guard();
        await solve([ct, co], [Math.floor(b / 10), b % 10], chk); C.guard();
        shine([...qt.list, ...qo.list]); K.beat([bd], 0); await C.wait(500);
        await C.say("add");                                                   // "अब दोनों के ब्लॉक्स जोड़िए।"
        await clear();
      }
      /* screen 3 - the board of three rows: the child taps the blocks down into the sum row, the ones, then the tens (no
         − / +, no check - user 2026-10-29). Activity 1: "पहले इकाइयाँ जोड़िए।", each column's digit goes into the sum's
         box when it is complete. typeIt (activity 2, deck: "Child enters 9 in the ones column and 5 in the tens column"):
         no lines - the blocks pulse - and then the child types the sum into its boxes on the keypad (the ones first) */
      async function total(i, a, b, typeIt){
        const s = a + b, A = pvSplit(a), Bn = pvSplit(b), S = pvSplit(s);
        const ka = kid(KA, 110, 600, 270), kb = kid(KB, 240, 610, 270);
        /* user 2026-11-02: no "एक्टिविटी" box and no portraits in the rows (the kids stand beside the board) - the numbers bigger */
        const LX = 360, LW = 180, B = board(LX, 40, 820, 640, LW), rowH = (B.ih - 8) / 3, G = 19;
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
        /* idle 7s: the blocks to tap pulse, "इकाई पर टैप करके जोड़िए।" / "दहाई पर…" (SME 2026-10-30, Global) and the hand on
           one of them (user 2026-11-02) - it goes on the next tap */
        const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || saying) return; left(kind).forEach(e => K.repulse(e));
          if(!typeIt && C.has("tap_" + kind)){ saying = true; if(left(kind)[0]) placeNudge(left(kind)[0]);
            C.say("tap_" + kind).then(()=>{ saying = false; arm(); }, ()=>{}); return; } arm(); }, IDLE_MS); };
        /* the tens tapped before the ones (user 2026-11-02): each time they wiggle and "पहले इकाइयाँ जोड़िए।"; from the 2nd
           time the hand is on a ones block too; at the 3rd the tens are disabled until the ones are down */
        let early = 0;
        [...left("t"), ...left("o")].forEach(e =>{ e.onclick = ()=>{
          if(!C.alive() || fin || e._moved) return;
          if(e._kind !== kind){
            if(saying || e.classList.contains("gm-off")) return; saying = true; early++; stopNudge(); PVSFX.tap(); wig(e); left("o").forEach(x => K.repulse(x));
            if(early >= 2 && left("o")[0]) placeNudge(left("o")[0]);
            if(early >= 3) left("t").forEach(x => x.classList.add("gm-off"));
            C.say("ones").finally(()=>{ saying = false; arm(); }); return; }
          stopNudge(); PVSFX.tap(); arm();
          e._moved = true; e.classList.remove("gm-tap", "pulse");
          const gh = put(K.block(sc, e._kind, e._x, e._y, e._kind === "t" ? e._h : e._w)); gh.classList.add("gm-ghost");   // its grey copy stays
          e._from = cols[0][e._kind].list.includes(e) ? 0 : 1;               // (its row: the completion line lights a's / b's blocks in the sum)
          const Q = cols[2][e._kind], p = Q.at(Q.list.length, S[e._kind]); Q.list.push(e);
          glide(e, p, 560, true).then(()=>{ K.knock(); if(Q.list.length === S[e._kind] && step){ const f = step; step = null; f(); } }); }; });
        const column = k => new Promise(r =>{ kind = k; step = r; left(k).forEach(e => e.classList.remove("gm-off")); mark(); left(k).forEach(e => e.classList.add("pulse")); arm(); });
        B.oh.classList.add("on"); K.beat([...cols[0].o.list, ...cols[1].o.list], 50);
        if(!typeIt) await C.say("ones");
        await column("o"); C.guard();
        B.oh.classList.remove("on"); shine(cols[2].o.list); if(!typeIt) fillD("o", S.o); await C.wait(500);
        B.th.classList.add("on"); K.beat([...cols[0].t.list, ...cols[1].t.list], 80);
        if(!typeIt){ saying = true; await C.say("tens"); saying = false; }
        await column("t"); C.guard();
        fin = true; clearTimeout(idleT); mark();
        B.th.classList.remove("on"); shine([...cols[2].t.list, ...cols[2].o.list]);
        const done = ()=>{ try{ confettiCannon(); }catch(e){} hop(ka); hop(kb); };
        /* "शाबाश! 25 और 12 जोड़ने पर 37 मिले।" (user 2026-11-02): on "25" its number and its blocks in the sum row light, on
           "12" the same for 12, on "37" the sum's digits and all its blocks */
        const say = (el, list)=>{ if(el){ el.classList.remove("gm-say"); void el.offsetWidth; el.classList.add("gm-say"); } shine(list); };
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
        const s = a + b;                                                      // (no heading in the game - user 2026-11-02)
        const YS = [214, 330, 466], CX = 690, W = K.vcards(sc, a, b, CX, YS, 100); W.all().forEach(e =>{ put(e); K.pop(e); }); sfxPop();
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
          const B = board(50, 112, 520, 545), rowH = (B.ih - 8) / 3, G = 16, S = pvSplit(s);
          const ys = [0, 1, 2].map(r => B.y0 + r * rowH + rowH / 2);
          const line = put(add(sc, "i", "gm-line")); setXY(line, 50 + 22, B.y0 + 2 * rowH - 2); line.style.width = px(520 - 44); K.pop(line);
          await Promise.all([W.place(805, ys, 92, 520), placeFaces(805, ys, 92, 520)]); C.guard();   // (805: the faces clear of the board's edge)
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
        await C.say("type" + i);
        /* the keypad's top row (1 2 3) level with the answer's boxes (SME 2026-11-05 "move the keypad slightly lower and align
           it"; user 2026-11-06 "its top row level with the sum box (or slightly upwards)"; kept on the screen) */
        const padTo = (P, ms, x)=> P.place(x || 880, W.ys[2] - P.rowY("2"), ms);   // (P.place: kept on the screen)
        const wrongKinds = v =>{ const w = String(s); v = v || ""; return ["o", "t"].filter(k => (k === "o" ? v.slice(-1) : (v.length > 1 ? v.slice(-2, -1) : "")) !== (k === "o" ? w[1] : w[0])); };
        wrongs += await K.numpad(C, { answer: s, x: CX, y: 600, reask: "type" + i, target: W.q, padAt: { x: 880, y: 168 }, keep: true,
          onReady: P => P.ready(),
          onOpen: P => padTo(P),
          onRight: ()=> W.fill(s),
          sayCorrect: ()=>{ const r = (C.late ? "late" : "done") + i, c = CU[r] || { a: .2, b: .4, n: .75 };   // (the numbers light as said - user 2026-11-02)
            return C.cue(r, [[c.a, ()=> K.sayEl(W.a)], [c.b, ()=> K.sayEl(W.b)], [c.n, ()=> K.sayEl(W.q)]]); },
          ladder: async (k, P)=>{ if(k === 1) await C.say("rewrite"); else if(k === 2){ await blocks(wrongKinds(P.last)); await padTo(P, 520, 915); } else P.guideKeys(); } }) || 0;
        sc.querySelectorAll(".pv-pad").forEach(e => put(e));
      }
      K.run(C, async ()=>{
        await C.wait(300);
        const n = d.acts.length, PARTS = ["meet", "make", "make_b", "total"], J = pvGameJump();
        const mode = i => (d.modes || [])[i - 1] || "blocks";
        let i0 = 1, p0 = 0;
        if(J){ if(J.part === "final") i0 = n + 1; else { i0 = Math.max(1, Math.min(n, J.i)); p0 = Math.max(0, PARTS.indexOf(J.part)); } }
        for(let i = i0; i <= n; i++){
          const [a, b] = d.acts[i - 1], from = i === i0 ? p0 : 0;
          if(mode(i) === "keypad") await keypad(i, a, b);
          else {
            const table = from === 0 ? await meet(i, a, b) : null;
            if(from <= 2) await make(i, a, b, table, from === 2);
            await total(i, a, b, mode(i) === "blocks_type");
          }
          if(i < n){ await C.wait(900); await clear(); }                      // (deck: "Move to the next screen.")
        }
        /* the final screen: both cheer */
        await clear();
        const fa = kid(KA, 500, 660, 470, "cheer"), fb = kid(KB, 840, 660, 470, "cheer");
        try{ confettiCannon(); }catch(e){} hop(fa); hop(fb);
        await C.say("final");
        recordResult(slide, wrongs === 0);
        await C.wait(600); completeSlide(wrongs === 0);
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
      const eb = $("endBtn"); eb.classList.add("show", "hint-glow");
      eb.tabIndex = -1;                                                       // (not tappable - it looks as it is, user 2026-12-01; style.css #endBtn)
      state.endBtnPending = false;
      if(new URLSearchParams(location.search).has("dev") && !$("dlResults")){
        const dl = document.createElement("button"); dl.id = "dlResults"; dl.textContent = "⬇ results JSON";
        dl.style.cssText = "position:absolute;bottom:20px;left:20px;z-index:5;font-family:var(--font-hi);font-weight:700;font-size:16px;padding:8px 16px;border-radius:12px;border:2px solid #B7DCFB;background:#fff;color:var(--navy);cursor:pointer;";
        dl.onclick = ()=> GameBus.downloadResults();
        es.appendChild(dl);
      }
      eb.onclick = ()=>{
        if(eb.dataset.done === "1") return;
        eb.dataset.done = "1"; eb.disabled = true;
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
        for(let row=0;row<4;row++)for(let col=-4;col<=4;col++){
          if(Math.abs(col)<=1&&row<2)continue;cells.push({col,row});
        }
        for(const row of [4,5])for(const col of [-4,-3,-2,2,3,4])cells.push({col,row});
        for(const col of [-4,4])cells.push({col,row:6});
        // 26 + 18: three existing tens and fourteen ones; ten ones make the fourth ten.
        return cells.map((cell,i)=>{const gold=i>=20&&i<26||i>=36;
          return ["img",M+cell.col*22,this.FEET-cell.row*22,22,22*30/28,"game-build-unit-"+(gold?"gold":"green")+".svg",i<h.a?0:1,i];});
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
        '<path id="sgArc"/></defs>' +
        '<text class="sgw-b" transform="translate(0 4.8)"><textPath href="#sgArc" startOffset="50%" text-anchor="middle"></textPath></text>' +
        '<text class="sgw-t"><textPath href="#sgArc" startOffset="50%" text-anchor="middle"></textPath></text></svg>' +
        '<span class="sr-only"></span>';
      ttl.querySelectorAll("textPath").forEach(p => p.textContent = txt); ttl.lastChild.textContent = txt;
      const fit = ()=>{ const svg = ttl.firstChild, t = svg.querySelector("text"), fs = parseFloat(getComputedStyle(ttl).fontSize) || 60;
        const len = t.getComputedTextLength() || txt.length * fs * .45, pad = 14, W = len + 2 * pad + 8, sag = Math.round(W * .045);
        const base = fs * 1.05 + sag + pad;                                     // the ends' baseline; the middle rises by sag
        svg.setAttribute("width", W.toFixed(0)); svg.setAttribute("height", (base + fs * .38 + pad).toFixed(0));
        svg.querySelector("#sgArc").setAttribute("d", "M " + pad + " " + base + " Q " + (W / 2) + " " + (base - 2 * sag) + " " + (W - pad) + " " + base); };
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
    const SIDE = ((CARD.landing_hero || {}).kids) || ((CARD.slides.find(x => x.type === "ADD_GAME") || {}).data || {}).kids || [];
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
    // All 26 + 18 carried bricks stay in the scene; ten ones regroup before the castle builds.
    const regroupCover=async still=>{
      const ids=[20,21,22,23,24,25,37,38,39,40];
      const active=()=>root.isConnected&&document.body.classList.contains("is-start");
      if(still){ids.forEach(i=>{pcs[i].querySelector("img").src="assets/game-build-unit-green.svg";pcs[i].dataset.regrouped="1";});return;}
      const group=document.createElement("div");group.className="sgp-regroup";
      Object.assign(group.style,{left:(L.MID-78)+"px",top:(L.FEET-104)+"px"});
      root.appendChild(group);   // (no words - the ten forms with the animation only: user 2026-11-30)
      await Promise.all(ids.map(async(i,n)=>{
        await wait(n*50);if(!active())return;
        const e=pcs[i],p=plan[i],rr=root.getBoundingClientRect(),r=e.getBoundingClientRect(),z=k_();
        const x=L.MID+(n-4.5)*13,y=L.FEET-70;
        const dx=(r.left+r.width/2-rr.left)/z-x,dy=(r.top+r.height/2-rr.top)/z-y;
        e.getAnimations().forEach(a=>a.cancel());root.appendChild(e);delete e.dataset.carried;
        e.classList.add("on");Object.assign(e.style,{left:(x-p[3]/2)+"px",top:(y-p[4]/2)+"px",scale:".55",translate:"0 0",rotate:"0deg",zIndex:110});
        await e.animate([{translate:dx+"px "+dy+"px",scale:String(SC)},{translate:"0 -12px",scale:".55",offset:.7},{translate:"0 0",scale:".55"}],{duration:420,easing:"ease-in-out",fill:"forwards"}).finished.catch(()=>{});
      }));
      if(!active()){group.remove();return;}await wait(450);
      group.classList.add("linked");sound(()=>PVSFX.magic());
      ids.forEach(i=>{pcs[i].querySelector("img").src="assets/game-build-unit-green.svg";pcs[i].dataset.regrouped="1";});
      await wait(700);group.classList.add("out");await wait(220);group.remove();
    };
    const assembleCover=async still=>{
      await regroupCover(still);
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
          from={x:(r.left+r.width/2-rr.left)/z,y:(r.top+r.height/2-rr.top)/z,s:e.dataset.regrouped?.55:SC,r:isRod(i)?90:0};}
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
        e.dataset.placed="1";if(i===22||i===28)e.dataset.window="1";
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
function clearHost(){
  document.body.classList.remove("is-end");   // r4: clear immersive end state when leaving celebration
  /* user 2026-10-23: going back from the celebration (dev menu) left its Swifty on screen - the end screen, its button and
     the kit's Swifty are put away whenever another page mounts */
  { const es = $("endScreen"); if(es) es.classList.remove("show", "hint-glow");
    const eb = $("endBtn"); if(eb){ eb.classList.remove("show", "hint-glow"); eb.disabled = false; delete eb.dataset.done; }
    const cb = document.getElementById("celBox"); if(cb) cb.innerHTML = "";
    const cf = $("confetti"); if(cf) cf.innerHTML = ""; state.endBtnPending = false; }
  $("slideHost").innerHTML = "";
  $("hintBtn").classList.remove("show");
  $("hintBtn").disabled = false;
  setNavActive(false);
  stopNudge();
  stopAudio();
}

/* [loading] a slide mounts once its own files are in (Assets.whenSlide: at once, same tick, when they already are).
   The token keeps the LAST request: two quick jumps never mount the older slide on top of the newer. */
let _mountTok = 0;
function mountSlide(idx){ const t = ++_mountTok; Assets.whenSlide(idx, ()=>{ if(t !== _mountTok) return;
    /* from one question to the next (guided / practice, same phase): the old screen slides out, the new one slides in */
    const cur = CARD.slides[state.idx], nx = CARD.slides[idx], host = $("slideHost");
    const q = s => s && (s.phase === "guided" || s.phase === "practice") && s.type !== "CELEBRATION";
    if(host && cur && q(cur) && q(nx) && idx === state.idx + 1 && cur.phase === nx.phase && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)){
      host.classList.remove("q-in"); host.classList.add("q-out"); try{ PVSFX.move(); }catch(e){}
      setTimeout(()=>{ if(t !== _mountTok) return; host.classList.remove("q-out"); window.__qIn = true; mountSlideNow(idx); }, 340);
    } else mountSlideNow(idx); }); }
function mountSlideNow(idx){
  state.idx = idx;
  state.slideStart = Date.now();
  state.attempts = 0; state.selectedKey = null; state.locked = false;
  state.hintUsed = false; state.nudgeUsed = false; state.scaffoldLevel = 0; state.hintActive = false;
  state.audioReplays = 0; state.gateNavUntilAudio = false; state.endBtnPending = false;
  state.speakerLive = undefined; state.seqTalk = false; state.slideDone = false;   // [QA BUG_09/07] the speaker, per page
  document.body.classList.remove("spk-done");
  state.replayAudio = null;   // a module may set a slide-specific replay (e.g. teach slides whose
                              // audio roles aren't in the autoPlayChain order); else the chip replays the chain
  state.ownsAudio = false;    // a module that drives its OWN audio sequence sets this → skip autoPlayChain
                              // (else the auto prompt-chain stomps/truncates the module's timed VO)
  const slide = CARD.slides[idx];
  bgmFor(slide.phase);        // QA checklist 2026-10-05: the practice game gets its own music (when shipped)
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
  // a slide's own backdrop (data.bg, CSS .stage[data-bg]) - only while that slide is up; its module sets --horizon
  $("stage").dataset.bg = (slide.data && slide.data.bg) || ""; $("stage").style.removeProperty("--horizon");
  let mountHost = $("slideHost");
  if(isTut){
    const card = document.createElement("div"); card.className = "tut-card";
    card.innerHTML = `<div class="tut-prompt">${slide.prompt_hi || ""}</div>` +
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
function phaseBlurTransition(cb, toPhase){
  const tok = ++_gateToken;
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
  let _gateDone = false, _capT = null, _capAt = 0;
  const finishGate = ()=>{
    if(_gateDone) return;                       // cb() must mount the next slide exactly once
    _gateDone = true;
    gate.classList.add("pg-sink");
    setTimeout(()=> _tearDownGate(), gate.classList.contains("pg-talk") ? 340 : 0);
  };
  const _tearDownGate = ()=>{
    gate.classList.remove("show", "pg-sink");
    clearTimeout(_capT); if(title){ title.textContent = ""; title.classList.remove("pg-pop"); }
    $("stage").classList.remove("blurred");
    if(cb && (_idxAtGateOpen < 0 || state.idx === _idxAtGateOpen)) cb();   // mounts the next slide
    $("stage").classList.remove("gating");      // header returns once the slide is in
    document.body.classList.remove("gating");
  };
  const GATE_WATCHDOG_MS = 12000;
  setTimeout(()=>{ if(tok === _gateToken) finishGate(); }, GATE_WATCHDOG_MS);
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
    if(tok !== _gateToken){ closeGate(); return; }               // a newer gate superseded us
    const PEEK_MS = 1200;                                          // he is shown at least this long
    const CAP_HOLD_MS = 1600;                                      // and the line whole for .7s (wipe .9s + .7s)
    (function waitPeek(){
      if(tok !== _gateToken){ closeGate(); return; }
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
  const fromIdx = state.idx, nextIdx = state.idx + 1;
  const next = CARD.slides[nextIdx];
  if(next && next.phase !== slide.phase && next.type !== "CELEBRATION" && next.type !== "PHASE_TRANSITION"
     && PHASE_GATE_TITLE[next.phase] && !_gatedPhases.has(next.phase)){
    _gatedPhases.add(next.phase);
    afterConfetti(()=>{ if(state.idx === fromIdx) Assets.whenSlide(nextIdx, ()=>{                   // [loading] the gate + that slide's files
      if(state.idx === fromIdx) phaseBlurTransition(()=> mountSlide(nextIdx), next.phase); }, next.phase); });
    return;
  }
  afterConfetti(()=>{ if(state.idx === fromIdx) mountSlide(nextIdx); });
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
/* @asset-sizes:begin (regenerated at build time from the files on disk) */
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
  "assets/char_ravi.webp": 14372,
  "assets/char_rohan.webp": 19818,
  "assets/char_rohan_blink.webp": 17330,
  "assets/char_rohan_carry.webp": 32880,
  "assets/char_rohan_carry_blink.webp": 31598,
  "assets/char_rohan_cheer.webp": 36794,
  "assets/char_rohan_cheer_blink.webp": 34898,
  "assets/char_rohan_full.webp": 35060,
  "assets/char_rohan_full_blink.webp": 33100,
  "assets/char_rohan_side.webp": 34152,
  "assets/char_rumi.webp": 17878,
  "assets/char_rumi_blink.webp": 15714,
  "assets/char_rumi_carry.webp": 29450,
  "assets/char_rumi_carry_blink.webp": 28038,
  "assets/char_rumi_cheer.webp": 32732,
  "assets/char_rumi_cheer_blink.webp": 31278,
  "assets/char_rumi_full.webp": 32072,
  "assets/char_rumi_full_blink.webp": 30892,
  "assets/char_rumi_side.webp": 31772,
  "assets/char_sona.webp": 17236,
  "assets/end_screen.webp": 33634,
  "assets/fonts/baloo2-600.woff2": 87020,
  "assets/fonts/baloo2-700.woff2": 86108,
  "assets/fonts/baloo2-800.woff2": 74512,
  "assets/game-build-unit-glass.svg": 1075,
  "assets/game-build-unit-gold.svg": 795,
  "assets/game-build-unit-green.svg": 795,
  "assets/gif/loader.webp": 137428,
  "assets/gif/new_landing_swiftee_anim.webp": 641710,
  "assets/gif/peeking_talk_up.webp": 1561680,
  "assets/gif/sw_head_celebrate_anim.webp": 293618,
  "assets/gif/sw_head_hint_anim.webp": 316076,
  "assets/gif/sw_head_tryagain_anim.webp": 313414,
  "assets/gif/sw_lg_celebrating_anim.webp": 681982,
  "assets/hto_hero.webp": 41480,
  "assets/mascot.webp": 8006,
  "assets/nudge_fx_ring_inner.svg": 786,
  "assets/nudge_fx_ring_outer.svg": 769,
  "assets/nudge_fx_sparks.svg": 2476,
  "assets/nudge_hand_new.svg": 6860,
  "assets/pv_cube10.webp": 15724,
  "assets/pv_cube4.webp": 9352,
  "assets/pv_flat_b.webp": 186408,
  "assets/pv_rod11.webp": 33128,
  "assets/sfx/bgm.ogg": 1443997,
  "assets/sfx/sfx_confetti.ogg": 11582,
  "assets/sfx/sfx_correct.ogg": 10099,
  "assets/sfx/sfx_gate_whoosh.ogg": 22384,
  "assets/sfx/sfx_next.ogg": 1538,
  "assets/sfx/sfx_nudge.ogg": 3537,
  "assets/sfx/sfx_play.ogg": 3094,
  "assets/sfx/sfx_whoosh.ogg": 3670,
  "assets/sfx/sfx_wrong.ogg": 6095,
  "assets/start_card.webp": 1024,
  "assets/start_mascot.webp": 18020,
  "assets/startnew_bg_plain.webp": 24446,
  "assets/sw_head_celebrate.webp": 41998,
  "assets/sw_head_hint.webp": 36812,
  "assets/sw_head_talking.webp": 37384,
  "assets/sw_head_tryagain.webp": 48836,
  "assets/voiceover/sfx_celebrate.ogg": 8344,
  "assets/voiceover/vo_cel.ogg": 12334,
  "assets/voiceover/vo_g1_build.ogg": 30428,
  "assets/voiceover/vo_g1_built.ogg": 18262,
  "assets/voiceover/vo_g1_correct.ogg": 21679,
  "assets/voiceover/vo_g1_correct_late.ogg": 18302,
  "assets/voiceover/vo_g1_h2.ogg": 26844,
  "assets/voiceover/vo_g1_prompt.ogg": 12910,
  "assets/voiceover/vo_g1_reveal.ogg": 26210,
  "assets/voiceover/vo_g1_rm_h.ogg": 17087,
  "assets/voiceover/vo_g1_rm_o.ogg": 22873,
  "assets/voiceover/vo_g1_rm_t.ogg": 16781,
  "assets/voiceover/vo_g1_sub.ogg": 25554,
  "assets/voiceover/vo_g2_build.ogg": 18002,
  "assets/voiceover/vo_g2_correct.ogg": 20868,
  "assets/voiceover/vo_g2_correct_late.ogg": 17431,
  "assets/voiceover/vo_g2_h2.ogg": 26979,
  "assets/voiceover/vo_g2_now_o.ogg": 8205,
  "assets/voiceover/vo_g2_opened_o.ogg": 11872,
  "assets/voiceover/vo_g2_prompt.ogg": 12580,
  "assets/voiceover/vo_g2_regroup_o.ogg": 29927,
  "assets/voiceover/vo_g2_reveal.ogg": 25198,
  "assets/voiceover/vo_g2_rm_o.ogg": 14919,
  "assets/voiceover/vo_g2_rm_t.ogg": 16615,
  "assets/voiceover/vo_g2_sub.ogg": 20017,
  "assets/voiceover/vo_g2_zero_h.ogg": 18208,
  "assets/voiceover/vo_g3_correct.ogg": 22809,
  "assets/voiceover/vo_g3_correct_late.ogg": 19382,
  "assets/voiceover/vo_g3_h2.ogg": 28165,
  "assets/voiceover/vo_g3_now_t.ogg": 8093,
  "assets/voiceover/vo_g3_opened_t.ogg": 12772,
  "assets/voiceover/vo_g3_prompt.ogg": 14196,
  "assets/voiceover/vo_g3_regroup_t.ogg": 26978,
  "assets/voiceover/vo_g3_reveal.ogg": 27358,
  "assets/voiceover/vo_g3_rm_h.ogg": 17580,
  "assets/voiceover/vo_g3_rm_o.ogg": 23698,
  "assets/voiceover/vo_g3_rm_t.ogg": 9212,
  "assets/voiceover/vo_g3_sub.ogg": 27231,
  "assets/voiceover/vo_g4_ask.ogg": 20859,
  "assets/voiceover/vo_g4_end.ogg": 25692,
  "assets/voiceover/vo_g4_find_hint.ogg": 19069,
  "assets/voiceover/vo_g4_fix_chk.ogg": 11562,
  "assets/voiceover/vo_g4_fix_hint.ogg": 11949,
  "assets/voiceover/vo_g4_found_o.ogg": 33360,
  "assets/voiceover/vo_g4_found_t.ogg": 30322,
  "assets/voiceover/vo_g4_intro.ogg": 15071,
  "assets/voiceover/vo_g4_more.ogg": 17098,
  "assets/voiceover/vo_g4_not_this.ogg": 14339,
  "assets/voiceover/vo_landing.ogg": 26750,
  "assets/voiceover/vo_num_1.ogg": 1923,
  "assets/voiceover/vo_num_2.ogg": 1923,
  "assets/voiceover/vo_num_3.ogg": 2279,
  "assets/voiceover/vo_num_4.ogg": 2658,
  "assets/voiceover/vo_num_5.ogg": 2736,
  "assets/voiceover/vo_num_6.ogg": 2398,
  "assets/voiceover/vo_num_7.ogg": 2511,
  "assets/voiceover/vo_num_8.ogg": 1879,
  "assets/voiceover/vo_num_9.ogg": 1961,
  "assets/voiceover/vo_p1_end.ogg": 16141,
  "assets/voiceover/vo_p1_h2.ogg": 26619,
  "assets/voiceover/vo_p1_intro.ogg": 35689,
  "assets/voiceover/vo_p2_end.ogg": 16268,
  "assets/voiceover/vo_p2_h2.ogg": 26216,
  "assets/voiceover/vo_p2_intro.ogg": 20675,
  "assets/voiceover/vo_p3_end.ogg": 15258,
  "assets/voiceover/vo_p3_h2.ogg": 27486,
  "assets/voiceover/vo_p3_intro.ogg": 21775,
  "assets/voiceover/vo_p4_end.ogg": 15986,
  "assets/voiceover/vo_p4_h2.ogg": 26932,
  "assets/voiceover/vo_p4_intro.ogg": 28747,
  "assets/voiceover/vo_p4_prompt.ogg": 19098,
  "assets/voiceover/vo_p4_reveal.ogg": 27046,
  "assets/voiceover/vo_p5_end.ogg": 16437,
  "assets/voiceover/vo_p5_h2.ogg": 26495,
  "assets/voiceover/vo_p5_intro.ogg": 21359,
  "assets/voiceover/vo_p5_prompt.ogg": 18650,
  "assets/voiceover/vo_p5_reveal.ogg": 26981,
  "assets/voiceover/vo_p6_end.ogg": 25332,
  "assets/voiceover/vo_p6_h2.ogg": 27128,
  "assets/voiceover/vo_p6_intro.ogg": 26246,
  "assets/voiceover/vo_p6_prompt.ogg": 19572,
  "assets/voiceover/vo_p6_reveal.ogg": 27757,
  "assets/voiceover/vo_pt_guided.ogg": 21018,
  "assets/voiceover/vo_pt_practice.ogg": 9534,
  "assets/voiceover/vo_pt_tutorial.ogg": 18083,
  "assets/voiceover/vo_t1_build_h.ogg": 11715,
  "assets/voiceover/vo_t1_build_o.ogg": 11110,
  "assets/voiceover/vo_t1_build_t.ogg": 10674,
  "assets/voiceover/vo_t1_built.ogg": 14906,
  "assets/voiceover/vo_t1_digits.ogg": 17131,
  "assets/voiceover/vo_t1_intro.ogg": 15743,
  "assets/voiceover/vo_t1_left_h.ogg": 16958,
  "assets/voiceover/vo_t1_left_o.ogg": 14998,
  "assets/voiceover/vo_t1_left_t.ogg": 20451,
  "assets/voiceover/vo_t1_rm_h.ogg": 18587,
  "assets/voiceover/vo_t1_rm_o.ogg": 18156,
  "assets/voiceover/vo_t1_rm_t.ogg": 17886,
  "assets/voiceover/vo_t1_sub.ogg": 30190,
  "assets/voiceover/vo_t1_total.ogg": 32939,
  "assets/voiceover/vo_t2_build_h.ogg": 11715,
  "assets/voiceover/vo_t2_build_o.ogg": 10472,
  "assets/voiceover/vo_t2_build_t.ogg": 11168,
  "assets/voiceover/vo_t2_built.ogg": 14189,
  "assets/voiceover/vo_t2_cant_o.ogg": 31187,
  "assets/voiceover/vo_t2_digits.ogg": 16656,
  "assets/voiceover/vo_t2_intro.ogg": 14212,
  "assets/voiceover/vo_t2_left_h.ogg": 16958,
  "assets/voiceover/vo_t2_left_o.ogg": 15974,
  "assets/voiceover/vo_t2_left_t.ogg": 19958,
  "assets/voiceover/vo_t2_now_o.ogg": 8186,
  "assets/voiceover/vo_t2_open_o.ogg": 25901,
  "assets/voiceover/vo_t2_rm_h.ogg": 18587,
  "assets/voiceover/vo_t2_rm_o.ogg": 9555,
  "assets/voiceover/vo_t2_rm_t.ogg": 17486,
  "assets/voiceover/vo_t2_rule.ogg": 26630,
  "assets/voiceover/vo_t2_sub.ogg": 31384,
  "assets/voiceover/vo_t2_total.ogg": 33013,
  "assets/voiceover/vo_t3_build_h.ogg": 11118,
  "assets/voiceover/vo_t3_build_o.ogg": 10463,
  "assets/voiceover/vo_t3_build_t.ogg": 9870,
  "assets/voiceover/vo_t3_built.ogg": 18498,
  "assets/voiceover/vo_t3_cant_t.ogg": 28421,
  "assets/voiceover/vo_t3_digits.ogg": 17528,
  "assets/voiceover/vo_t3_intro.ogg": 15827,
  "assets/voiceover/vo_t3_left_h.ogg": 16958,
  "assets/voiceover/vo_t3_left_o.ogg": 15493,
  "assets/voiceover/vo_t3_left_t.ogg": 21371,
  "assets/voiceover/vo_t3_now_t.ogg": 8307,
  "assets/voiceover/vo_t3_open_t.ogg": 27149,
  "assets/voiceover/vo_t3_rm_h.ogg": 18587,
  "assets/voiceover/vo_t3_rm_o.ogg": 18334,
  "assets/voiceover/vo_t3_rm_t.ogg": 10287,
  "assets/voiceover/vo_t3_sub.ogg": 30829,
  "assets/voiceover/vo_t3_total.ogg": 33165,
  "assets/voiceover/vo_vs_ask.ogg": 10911,
  "assets/voiceover/vo_vs_ask_type.ogg": 21194,
  "assets/voiceover/vo_vs_correct_m.ogg": 11309,
  "assets/voiceover/vo_vs_correct_m_late.ogg": 7895,
  "assets/voiceover/vo_vs_go_h.ogg": 6221,
  "assets/voiceover/vo_vs_go_o.ogg": 7238,
  "assets/voiceover/vo_vs_go_t.ogg": 6369,
  "assets/voiceover/vo_vs_great.ogg": 3571,
  "assets/voiceover/vo_vs_idle_build_h.ogg": 9733,
  "assets/voiceover/vo_vs_idle_build_o.ogg": 11180,
  "assets/voiceover/vo_vs_idle_build_t.ogg": 10167,
  "assets/voiceover/vo_vs_idle_open_o.ogg": 17920,
  "assets/voiceover/vo_vs_idle_open_t.ogg": 18797,
  "assets/voiceover/vo_vs_idle_rm_h.ogg": 18024,
  "assets/voiceover/vo_vs_idle_rm_o.ogg": 16310,
  "assets/voiceover/vo_vs_idle_rm_t.ogg": 17103,
  "assets/voiceover/vo_vs_keys.ogg": 8142,
  "assets/voiceover/vo_vs_lent_o.ogg": 13568,
  "assets/voiceover/vo_vs_lent_t.ogg": 14545,
  "assets/voiceover/vo_vs_need_o.ogg": 28187,
  "assets/voiceover/vo_vs_need_t.ogg": 28628,
  "assets/voiceover/vo_vs_none.ogg": 23727,
  "assets/voiceover/vo_vs_nope.ogg": 15838,
  "assets/voiceover/vo_vs_order.ogg": 13379,
  "assets/voiceover/vo_vs_recount.ogg": 18507
};
/* @asset-sizes:end */
const Assets = (function(){
  const CRIT = -3, GATE = -2, UI = -1, REST = 999;
  const CONCURRENCY = 5, STALL_MS = 15000, CAP_MS = 90000, CRIT_CAP_MS = 20000;
  let q; try{ q = new URLSearchParams(location.search); }catch(e){ q = { has: ()=> false }; }
  const OFF = q.has("noprefetch");
  const HTTP = /^https?:$/.test(location.protocol);           // file:// can't fetch(): every element loads its own file there
  const items = new Map(), perSlide = [], blobs = new Map(), urls = new Map();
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
    fetch(it.src, ctl ? { signal: ctl.signal } : undefined).then(r =>{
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
    if(s.type === "ADD_GAME"){ img("game_meadow"); (d.kids || []).forEach(k => [pvChar(k.who), pvChar(k.who, true), pvChar(k.who, "cheer"), pvChar(k.who, "side")].forEach(f => f && out.push(f))); }
    if(s.type === "CELEBRATION"){ img("end_screen"); out.push(art("sw_lg_celebrating_anim.webp")); out.push(vo("sfx_celebrate")); }
    if(s.phase === "tutorial" && s.type !== "CELEBRATION") img("start_mascot");      // the tutorial card's Swiftie
    return out;
  }
  const PEEK = art("peeking_talk_up.webp");
  const FONTS = ["assets/fonts/baloo2-800.woff2", "assets/fonts/baloo2-700.woff2", "assets/fonts/baloo2-600.woff2"];
  function gateFiles(phase){ return [PEEK, vo(PHASE_GATE_VO[phase])].filter(Boolean); }
  function init(){
    if(items.size) return;
    /* CRIT: the landing - what the boot loader waits for */
    ["startnew_bg_plain.webp", "start_card.webp", "bg_landing_game.webp", "pv_rod11.webp", "pv_cube4.webp", "pv_cube10.webp",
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
    const go = ()=>{ if(fired) return; fired = true; clearTimeout(t0); clearTimeout(t1); if(spun) spin(false); cb(); };
    const t1 = setTimeout(go, 8000);
    whenDone(pend, go);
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
  return { CRIT: CRIT, GATE: GATE, UI: UI, REST: REST, start: start, critical: critical, whenSlide: whenSlide,
           ready: ready, blob: src => blobs.get(src) || null, blobOf: blobOf, url: url, fresh: fresh };
})();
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
  const releaseStart = (force)=>{ if(!force && !window.__sgIntroDone){ _releasePending = true; return; }
    clearTimeout(_startWatchT); _releasePending = false; if(onLandingNow()) setStartBtnReady(true); };
  document.addEventListener("sg-intro-done", ()=>{ if(_releasePending) releaseStart(); });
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
  /* ---- [landing mascot player] (review 2026-09-29: "swifty is getting glitched ... at the starting only"). Measured
     on the landing with a frame-by-frame screen recording: in about half the loads Chrome paints NOTHING where Swifty
     is for 1-2 frames, exactly when the <img>'s animated WebP (alpha) steps to its next frame while the landing
     is busy starting up - with the original HI01 file too. A canvas cannot blink like that: it keeps its last picture
     until the next one is drawn. So where the browser can decode the file itself (WebCodecs ImageDecoder), Swifty is
     drawn on a canvas at its displayed size, the next frame always decoded ahead. Anything missing or failing (no
     ImageDecoder, a decode error, not ready when the loader lifts) keeps the plain <img> and its restart below.
     [loading] ONE download (2026-10-01): the clip used to be fetched for the decoder AND pulled by the <img src> beside
     it - 1.6MB twice on the landing's critical path, and once more by the ?r= restart. The <img> has only a data-src
     now: the file is fetched once (index.html starts it with the page, on http(s)), the decoder reads those bytes,
     and the <img> path shows them as a blob: URL. file:// can't fetch(): there the plain <img src>, as before.
     `ready` settles once Swiftee can be shown - one of the things the boot loader waits for. ---- */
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
        const cv = document.createElement("canvas"); cv.className = img.className; cv.width = W; cv.height = H;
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
    Assets.whenSlide(0, ()=>{
      _gatedPhases.add("tutorial");
      phaseBlurTransition(()=>{
        _starting = false;
        $("startGate").classList.add("hidden");
        document.body.classList.remove("is-start");   // blue bg only on the title screen
        mountSlide(0);
      }, "tutorial");
    }, "tutorial");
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
      avoid:".sg-card", avoidBox:[1114,456], avoidGap:24   // [landing card clear] design px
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
  const cur = ()=> (state && typeof state.idx === "number") ? state.idx : 0;
  const leaveStart = ()=>{ const sg = $("startGate"); if(sg) sg.classList.add("hidden"); document.body.classList.remove("is-start"); document.body.classList.add("loaded"); const bl = $("bootLoader"); if(bl) bl.remove(); };
  const sync = ()=>{ const i = cur(); const s = CARD.slides[i]; if(document.activeElement !== sel) sel.value = i;
    lbl.textContent = (i+1) + "/" + CARD.slides.length + (s ? " · " + s.id : ""); };
  const go = (i)=>{ i = Math.max(0, Math.min(i, CARD.slides.length - 1)); leaveStart(); mountSlide(i); sync(); };
  land.onclick = ()=>{ const sg = $("startGate"); if(sg){ sg.classList.remove("hidden"); document.body.classList.add("is-start"); } };
  first.onclick = ()=> go(0); prev.onclick = ()=> go(cur() - 1); next.onclick = ()=> go(cur() + 1); last.onclick = ()=> go(CARD.slides.length - 1);
  sel.onchange = ()=> go(parseInt(sel.value, 10));
  /* the game's parts (pvGameJump): start the game at any activity's table / building / adding, or its last screen */
  const gsel = document.createElement("select"); gsel.className = "dev-nav-sel dev-nav-game"; gsel.title = "game: start at a part";
  const gi = CARD.slides.findIndex(s => s.type === "ADD_GAME");
  if(gi >= 0){ const gd = CARD.slides[gi].data || {}, [ka, kb] = (gd.kids || []).map(k => k.name);
    gsel.add(new Option("खेल · भाग चुनें…", ""));
    (gd.acts || []).forEach((ab, k)=> ((gd.modes || [])[k] === "keypad" ? [["type", "टाइप करिए"]]
      : [["meet", "मेज़"], ["make", ka + " के ब्लॉक्स"], ["make_b", kb + " के ब्लॉक्स"], ["total", "जोड़िए"]])
      .forEach(([p, t])=> gsel.add(new Option("एक्टिविटी " + (k + 1) + " (" + ab[0] + " + " + ab[1] + ") · " + t, (k + 1) + "." + p))));
    gsel.add(new Option("अंतिम स्क्रीन", "final"));
    gsel.onchange = ()=>{ const v = gsel.value; if(!v) return; const [a, p] = v.split(".");
      window.PV_GAME_JUMP = a === "final" ? { part: "final" } : { i: +a, part: p }; gsel.value = ""; go(gi); }; }
  const mute = mk("", "mute / unmute all sound (dev only)"); mute.classList.add("dev-nav-mute");   // (as File8 / File6 - user 2026-11-20)
  const paintMute = ()=>{ mute.textContent = window.__devMute ? "\u{1F507}" : "\u{1F50A}"; mute.classList.toggle("on", !!window.__devMute); };
  mute.onclick = ()=>{ devSetMute(!window.__devMute); paintMute(); };
  devMuteInit(); paintMute();
  bar.append(land, first, prev, sel, lbl, next, last, mute);
  if(gi >= 0) bar.append(gsel);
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
    if(img) img.style.display = "none";
    box.innerHTML = "";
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
    const t0 = performance.now();
    (function jump(){
      if(!sp.isConnected || CARD.slides[state.idx] !== slide) return;
      const k = Math.floor((performance.now() - t0) / FMS);
      if(k < frames.length){ showF(frames[k]); requestAnimationFrame(jump); return; }
      /* the jump is over: the line starts, and the kit takes over the moment it is sounding */
      const src = (typeof audioFor === "function") ? audioFor(slide, "prompt") : null;
      if(src) play(src, ()=>{});
      const h = SwiftieCelebration.play({ host: box, meta: M, base: EA.base, bits: bits2, step_ms: step, audio: clock2 });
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
   (kit row MTG3A01_L02_S01, CBSE G3.09 "3-अंकीय संख्याओं की रचना और विघटन"). Added 2026-12-01.

   ISOLATED PATCH, appended after the live engine (mtg2ao1lo3so4): nothing above is touched, so
   merging it is a copy of this block + the [pv hto] rules in style.css. Every screen reuses the
   kit as it is — K.scene / K.ctx / K.run, the keypad (K.numpad, its boxes mode, left to right),
   the answer cards (K.mcq), the nudges, moods, scoring and signals — so it behaves like the
   sibling pages. What is new is the THIRD column: सैकड़ा, with a blue flat (ten rods side by side,
   assets/pv_flat_b.webp), and a candle-shop game drawn here in SVG.

     HTO_MEET      1 घन = 1 इकाई · 10 इकाई = 1 दहाई · 10 दहाई = 1 सैकड़ा (plays itself)
     HTO_MAT       the सैकड़ा | दहाई | इकाई mat with blocks, a digit box under each column, and the
                   number + its expansion (300 + 50 + 2).  mode: demo (dir compose | decompose),
                   read (blocks -> type the digits), build (number -> tap the blocks in)
     HTO_CONTRAST  402 / 420 / 42 on three small mats (the zero misconception; plays itself)
     HTO_SPLIT     no blocks. mode: split (a number -> type its सैकड़ा / दहाई / इकाई), pick (cards)
     HTO_STORE     the practice game: a candle shop. mode: pack (an order -> the child packs cartons
                   of 100, boxes of 10 and loose candles, then sends it), count (a packed order ->
                   type how many candles)
   ============================================================================================ */
const HTO = (function(){
  const K = PVK, { px, add, setXY, glide, wait, pop } = K;
  /* the hundred: ten of the engine's rods JOINED into one slab (SME 2026-12-01: "a proper hundred block, not rods placed
     together") - their front faces edge to edge as one 10 x 10 face, one continuous top, one right side, one outline.
     JOIN = how far apart the rods stand when they are joined: a rod's front-face width (105 of its 147 px) */
  const FLAT = { src: "assets/pv_flat_b.webp", ar: 997 / 1103, JOIN: 105 / 147 };   // h / w of the art
  const WORD = { h: "सैकड़ा", t: "दहाई", o: "इकाई" };
  const KINDS = ["h", "t", "o"];
  const split3 = n =>({ h: Math.floor(n / 100), t: Math.floor(n / 10) % 10, o: n % 10 });
  const placeVal = { h: 100, t: 10, o: 1 };

  /* sizes at scale s: a rod is ten cubes tall; a flat is ten rods wide and as tall as a rod. The cube is drawn a little
     bigger than a rod's width (as the kit does: ones must be countable at a glance) */
  function sizes(s){
    const rodH = Math.round(100 * s), rodW = rodH / K.ROD.ar, flatW = rodH / FLAT.ar, G = Math.round(24 * s);
    return { s, rodH, rodW, flatW, G, cH: G * K.CUBE.ar, gap: Math.round(10 * s), rg: Math.max(4, Math.round(rodW * .6)), pad: Math.round(14 * s) };
  }
  function blk(sc, kind, x, y, S){
    const e = add(sc, "img", "pv-blk pvh-blk pvh-" + kind);
    e.src = kind === "h" ? FLAT.src : kind === "t" ? K.ROD.src : K.CUBE.src; e.alt = ""; e.draggable = false;
    const w = kind === "h" ? S.flatW : kind === "t" ? S.rodW : S.G, h = kind === "o" ? S.cH : S.rodH;
    e.style.width = px(w); e.style.height = px(h); e._kind = kind; setXY(e, x, y); return e;
  }

  /* the सैकड़ा | दहाई | इकाई mat. o: { cx, y, s, hRow (flats per row, 3), hMax (flats the column is sized for) }.
     Blocks stand on the scene (not inside the mat) at their column's places, centred for however many there are.
     M.add(kind) / M.fill(n, step) / M.relayout(kind) / M.lightCol(kind, on) / M.beatCol(kind) / M.all() */
  function mat(sc, o){
    const S = sizes(o.s || 1), hRow = o.hRow || 3, hMax = Math.max(1, o.hMax || 3), hRows = Math.ceil(Math.min(hMax, 9) / hRow);
    const head = Math.round(46 * S.s), pad = S.pad;
    const hW = hRow * S.flatW + (hRow - 1) * S.gap + 2 * pad, tW = 9 * S.rodW + 8 * S.rg + 2 * pad, oW = 5 * S.G + 4 * S.gap + 2 * pad;
    const inH = Math.max(hRows * S.rodH + (hRows - 1) * S.gap, S.rodH), H = head + inH + 2 * pad, W = hW + tW + oW;
    const x = o.cx - W / 2, y = o.y;
    const colX = { h: x, t: x + hW, o: x + hW + tW }, colW = { h: hW, t: tW, o: oW };
    const el = add(sc, "div", "pv-table pvh-mat", "width:" + px(W) + ";height:" + px(H));
    el.innerHTML = KINDS.map(k => '<div class="pvh-th pvh-th-' + k + '" style="left:' + px(colX[k] - x) + ';width:' + px(colW[k]) +
      ';height:' + px(head) + ';font-size:' + px(Math.round(head * .56)) + '">' + WORD[k] + '</div>').join("") +
      '<i class="pvh-div" style="left:' + px(hW - 1.5) + ';top:0;bottom:0"></i><i class="pvh-div" style="left:' + px(hW + tW - 1.5) + ';top:0;bottom:0"></i>' +
      KINDS.map(k => '<i class="pvh-col pvh-col-' + k + '" style="left:' + px(colX[k] - x) + ';width:' + px(colW[k]) + ';top:' + px(head) + ';bottom:0"></i>').join("");
    setXY(el, x, y);
    const top = y + head + pad;
    const M = { sc, el, x, y, W, H, S, head, colX, colW, list: { h: [], t: [], o: [] },
                th: k => el.querySelector(".pvh-th-" + k), col: k => el.querySelector(".pvh-col-" + k) };
    M.cx = k => colX[k] + colW[k] / 2;
    M.slot = (k, i, n)=>{
      if(k === "h"){ const rows = Math.ceil(n / hRow), r = Math.floor(i / hRow), c = Math.min(hRow, n - r * hRow), gw = c * S.flatW + (c - 1) * S.gap;
        const y0 = top + (inH - (rows * S.rodH + (rows - 1) * S.gap)) / 2;
        return { x: colX.h + (hW - gw) / 2 + (i % hRow) * (S.flatW + S.gap), y: y0 + r * (S.rodH + S.gap) }; }
      if(k === "t"){ const gw = n * S.rodW + (n - 1) * S.rg; return { x: colX.t + (tW - gw) / 2 + i * (S.rodW + S.rg), y: top + (inH - S.rodH) / 2 }; }
      const rows = Math.ceil(n / 5), r = Math.floor(i / 5), c = Math.min(5, n - r * 5), gw = c * S.G + (c - 1) * S.gap;
      const y0 = top + (inH - (rows * S.cH + (rows - 1) * S.gap)) / 2;
      return { x: colX.o + (oW - gw) / 2 + (i % 5) * (S.G + S.gap), y: y0 + r * (S.cH + S.gap) };
    };
    M.relayout = (k, ms)=>{ const L = M.list[k]; L.forEach((b, i)=>{ const p = M.slot(k, i, L.length); ms ? glide(b, p, ms, false) : setXY(b, p.x, p.y); }); };
    /* a new block: it drops into its column and the column re-centres */
    M.add = (k, from)=>{ const L = M.list[k], p = M.slot(k, L.length, L.length + 1);
      const b = blk(sc, k, from ? from.x : p.x, from ? from.y : p.y - 26 * S.s, S); L.push(b);
      M.relayout(k, 0); setXY(b, from ? from.x : p.x, from ? from.y : p.y - 26 * S.s);
      L.forEach((e, i)=>{ if(e !== b) glide(e, M.slot(k, i, L.length), 220, false); });
      glide(b, M.slot(k, L.length - 1, L.length), from ? 520 : 240, !!from); pop(b); K.knock(); return b; };
    M.fill = async (n, step)=>{ const d = split3(n);
      for(const k of KINDS) for(let i = 0; i < d[k]; i++){ M.add(k); await wait(step == null ? 120 : step); } };
    M.lightCol = (k, on)=>{ const h = M.th(k), c = M.col(k); if(h) h.classList.toggle("hl", on !== false); if(c) c.classList.toggle("hl", on !== false); };
    M.beatCol = (k, step)=> K.beat ? K.beat(M.list[k], step == null ? 90 : step) : null;
    M.all = ()=> [el, ...M.list.h, ...M.list.t, ...M.list.o];
    M.fade = ()=> M.all().forEach(e => e.classList.add("pv-gone"));
    return M;
  }
  /* a digit box under each column (the keypad's own boxes mode reads them through D._boxes(), left to right) */
  function digitRow(sc, M, y, size){
    const sz = size || Math.round(70 * M.S.s);
    const D = add(sc, "div", "pvh-digrow", "width:" + px(M.W) + ";height:" + px(sz)); setXY(D, M.x, y);
    D.box = {};
    KINDS.forEach(k =>{ const b = add(D, "div", "pv-d pvh-dbox pvh-d" + k + " pv-qd", "width:" + px(sz * 1.05) + ";height:" + px(sz) +
        ";font-size:" + px(sz * .62) + ";left:" + px(M.cx(k) - M.x - sz * .525)); b.textContent = "?"; D.box[k] = b; });
    D._boxes = ()=> KINDS.map(k => D.box[k]);
    D.set = (k, v)=>{ const b = D.box[k]; b.innerHTML = '<span class="pv-ch">' + v + '</span>'; b.classList.remove("pv-qd"); b.classList.add("pvh-on"); pop(b); K.knock(); };
    return D;
  }
  /* a number in three coloured digits (a stand-alone card) */
  function num3(sc, n, cx, y, h, cls){
    const e = add(sc, "div", "pv-num pvh-num " + (cls || ""), "height:" + px(h) + ";font-size:" + px(h * .7) + ";border-radius:" + px(h * .26));
    const s = String(n), ks = s.length === 3 ? KINDS : s.length === 2 ? ["t", "o"] : ["o"];
    e.innerHTML = s.split("").map((c, i)=> '<span class="pvh-n pvh-n' + ks[i] + '">' + c + '</span>').join("");
    setXY(e, cx, y); e._n = n; return e;
  }
  /* "352 = 300 + 50 + 2": the value cards, one per place, in their column's colour */
  function expansion(sc, n, cx, y, h, withNum){
    const d = split3(n), row = add(sc, "div", "pvh-exp", "height:" + px(h) + ";--h:" + px(h)), parts = {};
    const card = (txt, cls)=>{ const e = add(row, "div", "pv-num pvh-vc " + cls, "height:" + px(h) + ";font-size:" + px(h * .62) + ";border-radius:" + px(h * .26)); e.textContent = txt; return e; };
    const sym = t =>{ const e = add(row, "span", "pv-op pvh-sym", "font-size:" + px(h * .72)); e.textContent = t; return e; };
    if(withNum){ parts.n = card(String(n), "pvh-vc-n"); parts.eq = sym("="); }
    parts.h = card(String(d.h * 100), "pvh-vc-h"); parts.p1 = sym("+");
    parts.t = card(String(d.t * 10), "pvh-vc-t"); parts.p2 = sym("+");
    parts.o = card(String(d.o), "pvh-vc-o");
    setXY(row, cx, y);
    Object.values(parts).forEach(e => e.classList.add("pv-hide"));
    row.parts = parts; return row;
  }
  /* push the speaker's "the page is waiting for the child" state while an interaction runs (QA BUG_09) */
  const waiting = (C, live, busy)=> (C.waits = C.waits || []).push({ live, busy });
  return { FLAT, WORD, KINDS, split3, placeVal, sizes, blk, mat, digitRow, num3, expansion, waiting };
})();
const HTO_JOIN = HTO.FLAT.JOIN;

/* the layout of one HTO screen: inside the tutorial card, or under the header band */
const HTO_LAY = {
  tut:  { top: 234, bottom: 590 },        // measured on the live card: its prompt ends at y 222, आगे starts at y 599
  main: { top: 150, bottom: 720 }
};

PVModules.HTO_MEET = {
  /* 1 घन = 1 इकाई (1) · ten of them stack and become a rod: 10 इकाई = 1 दहाई (10) · ten rods side by side become a
     flat: 10 दहाई = 1 सैकड़ा (100). Plays by itself; आगे when the recap is done. audio: head?, one, ten, hundred, recap */
  mount(host, slide){
    const K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), S = HTO.sizes(1.25);
    state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
    const X = { o: 300, t: 560, h: 930 }, base = 500;                    // the three stations, standing on one line
    const label = (cx, html, cls)=>{ const e = K.add(sc, "div", "pvh-label " + cls); e.innerHTML = html; K.setXY(e, cx, base + 22); e.classList.add("pv-hide"); return e; };
    const L1 = label(X.o, '<b class="pvh-n pvh-no">1</b> इकाई', "pvh-label-o");
    const L2 = label(X.t, '<b class="pvh-n pvh-nt">10</b> इकाई = <b class="pvh-n pvh-nt">1</b> दहाई', "pvh-label-t");
    const L3 = label(X.h, '<b class="pvh-n pvh-nh">10</b> दहाई = <b class="pvh-n pvh-nh">1</b> सैकड़ा = <b class="pvh-n pvh-nh">100</b>', "pvh-label-h");
    let cube = null, rod = null, flat = null;
    async function stackTen(){
      const step = S.cH * (K.CUBE.pitch ? K.CUBE.pitch * S.G / S.cH : .92), cubes = [];
      for(let i = 0; i < 10; i++){ const c = HTO.blk(sc, "o", X.t - S.G / 2, base - S.cH - i * step * .98, S); cubes.push(c); K.pop(c); K.knock(); await C.wait(110); }
      await C.wait(300);
      rod = HTO.blk(sc, "t", X.t - S.rodW / 2, base - S.rodH, S); rod.classList.add("pv-hide");
      cubes.forEach(c => c.classList.add("pv-gone")); K.show(rod); rod.classList.add("pvh-glow");
      try{ PVSFX.magic(); }catch(e){}
    }
    async function joinTen(){
      const rods = [], x0 = X.h - (10 * S.rodW + 9 * 8) / 2;
      for(let j = 0; j < 10; j++){ const r = HTO.blk(sc, "t", x0 + j * (S.rodW + 8), base - S.rodH, S); rods.push(r); K.pop(r); K.knock(); await C.wait(90); }
      await C.wait(250);
      /* they close up until each covers its neighbour's side face - exactly how the flat is built - then become it */
      await Promise.all(rods.map((r, j)=> K.glide(r, { x: X.h - S.flatW / 2 + j * S.rodW * HTO_JOIN, y: base - S.rodH }, 620, false)));
      flat = HTO.blk(sc, "h", X.h - S.flatW / 2, base - S.rodH, S); flat.classList.add("pv-hide");
      rods.forEach(r => r.classList.add("pv-gone")); K.show(flat); flat.classList.add("pvh-glow");
      try{ PVSFX.magic(); }catch(e){}
    }
    K.run(C, async ()=>{
      await C.wait(250);
      if(C.has("head")) await C.say("head");
      await C.cue("one", [[0.1, ()=>{ cube = HTO.blk(sc, "o", X.o - S.G / 2, base - S.cH, S); K.pop(cube); K.knock(); }], [0.55, ()=> K.show(L1)]]);
      let stacking = null;
      await C.cue("ten", [[0.05, ()=>{ stacking = stackTen(); }], [0.8, ()=> K.show(L2)]]);
      if(stacking) await stacking; C.guard(); K.show(L2);
      let joining = null;
      await C.cue("hundred", [[0.05, ()=>{ joining = joinTen(); }], [0.8, ()=> K.show(L3)]]);
      if(joining) await joining; C.guard(); K.show(L3);
      await C.cue("recap", [[0.08, ()=>{ K.pop(cube); K.pop(L1); }], [0.38, ()=>{ K.pop(rod); K.pop(L2); }], [0.68, ()=>{ K.pop(flat); K.pop(L3); }]]);
      GameBus.emit("hto_meet_done", { slide_id: slide.id });
      setNavActive(true);
    });
  }
};

PVModules.HTO_MAT = {
  /* data: { n, mode: "demo" | "read" | "build", dir: "compose" | "decompose" (demo), expand (demo: show 300 + 50 + 2) }
     demo compose   - the blocks go into their columns (सैकड़ा, then दहाई, then इकाई), each column's digit written under
                      it, then the number and its expansion. audio: head?, intro, h, t, o, zero_<k>?, num, expand?
     demo decompose - the number first; its digits go down into the boxes and each one brings its blocks.
                      audio: head?, intro (the number), h, t, o, zero_<k>?, expand
     read  - the blocks are there; the child types the three digits (left to right) and ✓.
             audio: prompt, try_again, hint, keys, correct, correct_late
     build - the number is given; the child taps flats, rods and cubes in with the + buttons (the column to do pulses,
             each + switches off when its column is done); the digits then write themselves.
             audio: prompt, go_h, go_t, go_o, idle_<k>, correct */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), n = d.n, D3 = HTO.split3(n);
    const tut = !!host.closest(".tut-card"), LY = tut ? HTO_LAY.tut : HTO_LAY.main, mode = d.mode || "demo";
    state.ownsAudio = true; state.locked = false; setNavActive(false); pvReplay(C);
    if(mode === "demo") setSwMood("teach"); else { $("navBtn").style.display = "none"; setSwMood("point"); }
    const s = tut ? .82 : .9, cx = mode === "read" ? 520 : 666;
    /* the number stands above the mat when it comes first (build; demo decompose) */
    const numFirst = mode === "build" || (mode === "demo" && d.dir === "decompose");
    const M = HTO.mat(sc, { cx, y: LY.top + (numFirst ? 74 : mode === "read" ? 60 : 0), s, hMax: Math.max(3, D3.h) });
    const digY = M.y + M.H + 12, D = HTO.digitRow(sc, M, digY, Math.round(64 * s));
    const expY = digY + Math.round(64 * s) + 18, expH = Math.round(58 * s);
    M.el.classList.add("pv-hide"); D.classList.add("pv-hide");

    if(mode === "demo"){
      const E = d.expand !== false ? HTO.expansion(sc, n, 666, expY, expH, true) : null;
      const top = numFirst ? HTO.num3(sc, n, 666, LY.top - 6, Math.round(70 * s), "pvh-top") : null;
      if(top) top.classList.add("pv-hide");
      /* one column: its blocks drop in, its digit goes into the box (a 0 is said and lit as "none here") */
      async function column(k){
        M.lightCol(k);
        let filling = null;
        await C.cue(k, [[0.12, ()=>{ filling = (async ()=>{ for(let i = 0; i < D3[k]; i++){ M.add(k); await K.wait(k === "o" ? 150 : 230); } })(); }],
                        [0.82, ()=> D.set(k, D3[k])]]);
        if(filling) await filling; C.guard();
        if(D.box[k].classList.contains("pv-qd")) D.set(k, D3[k]);
        if(D3[k] === 0 && C.has("zero_" + k)){ M.col(k).classList.add("pvh-empty"); await C.say("zero_" + k); }
        M.lightCol(k, false);
      }
      K.run(C, async ()=>{
        await C.wait(250);
        if(C.has("head")) await C.say("head");
        if(top) await C.cue("intro", [[0.15, ()=> K.show(top)]]);
        else await C.cue("intro", [[0.2, ()=>{ K.showTable({ el: M.el }); K.show(D); }]]);
        if(top){ K.showTable({ el: M.el }); K.show(D); await C.wait(300); }
        for(const k of HTO.KINDS) await column(k);
        if(E){
          const P = E.parts;
          if(!top){ await C.cue("num", [[0.1, ()=>{ K.show(P.n); }]]); }
          else { K.show(P.n); }
          await C.cue("expand", [[0.0, ()=> K.show(P.eq)], [0.15, ()=>{ K.show(P.h); M.lightCol("h"); }], [0.42, ()=>{ K.show(P.p1); K.show(P.t); M.lightCol("h", false); M.lightCol("t"); }],
                                 [0.68, ()=>{ K.show(P.p2); K.show(P.o); M.lightCol("t", false); M.lightCol("o"); }], [0.95, ()=> M.lightCol("o", false)]]);
          HTO.KINDS.forEach(k => M.lightCol(k, false));
        } else if(C.has("num")) await C.say("num");
        GameBus.emit("hto_demo_done", { slide_id: slide.id, n });
        setNavActive(true);
      });
      return;
    }

    if(mode === "read"){
      const card = HTO.num3(sc, n, 666, expY, Math.round(70 * s), "pvh-answer"); card.classList.add("pv-hide");
      K.run(C, async ()=>{
        K.showTable({ el: M.el }); await M.fill(n, 110); C.guard(); K.show(D); await C.wait(300);
        await K.numpad(C, { answer: n, target: D, ltr: true, padAt: { x: M.x + M.W + 46, y: M.y + 4 }, reask: "prompt",
          onReady: P =>{ C.say("prompt").then(()=>{ P.open(); P.ready(); }, ()=>{}); },
          onRight: async ()=>{ K.show(card); },
          ladder: async (w, P)=>{
            if(w === 1){ await C.say("try_again"); P.reask = "try_again"; return; }
            if(w === 2){ const h = ()=> C.cue("hint", [[0.08, ()=>{ M.lightCol("h"); M.beatCol("h"); }], [0.4, ()=>{ M.lightCol("h", false); M.lightCol("t"); M.beatCol("t"); }],
                                                         [0.7, ()=>{ M.lightCol("t", false); M.lightCol("o"); M.beatCol("o"); }], [0.98, ()=> M.lightCol("o", false)]]);
              await h(); P.reask = h; return; }
            P.guideKeys(); await C.say("keys"); P.reask = "keys"; } });
      });
      return;
    }

    /* build: the number on top, the + buttons for the three kinds under the mat */
    const top = HTO.num3(sc, n, 666, LY.top - 6, Math.round(66 * s), "pvh-target");
    const srcY = digY + Math.round(64 * s) + 22, bar = K.add(sc, "div", "pvh-srcs"); K.setXY(bar, 666, srcY);
    const S = M.S, btn = {};
    HTO.KINDS.forEach(k =>{ const b = K.add(bar, "button", "pvh-src pvh-src-" + k); b.type = "button"; b._k = k;
      b.innerHTML = '<img alt="" src="' + (k === "h" ? HTO.FLAT.src : k === "t" ? K.ROD.src : K.CUBE.src) + '"><span class="pv-plus">+</span>';
      b.setAttribute("aria-label", HTO.WORD[k]); btn[k] = b; });
    bar.classList.add("pv-hide");
    let fin = false, busy = true, idleT = 0;
    HTO.waiting(C, ()=> !fin, ()=> busy);
    const cnt = k => M.list[k].length, next = ()=> HTO.KINDS.find(k => cnt(k) < D3[k]) || null;
    const sync = ()=>{ const nx = next(); HTO.KINDS.forEach(k =>{ const full = cnt(k) >= D3[k];
        btn[k].classList.toggle("off", full || k !== nx); btn[k].classList.toggle("pv-done", full); btn[k].classList.toggle("pulse", k === nx); M.lightCol(k, k === nx); }); };
    const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return; const k = next(); if(!k) return;
        placeNudge(btn[k]); busy = true; C.say(C.has("idle_" + k) ? "idle_" + k : "prompt").then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
    const done = async ()=>{
      fin = true; clearTimeout(idleT); stopNudge(); bar.classList.add("pv-gone");
      for(const k of HTO.KINDS){ D.set(k, D3[k]); await C.wait(260); }
      recordResult(slide, true);
      GameBus.emit("hto_built", { slide_id: slide.id, phase: slide.phase, value: true, first_try: true, latency_ms: Date.now() - state.slideStart });
      sfxCorrect(); try{ confettiCannon(); }catch(e){} setSwMood("happy"); K.pop(top);
      await C.say("correct"); await C.wait(450); completeSlide(true);
    };
    HTO.KINDS.forEach(k => btn[k].addEventListener("click", ()=>{
      if(!C.alive() || fin || busy || btn[k].classList.contains("off")) return;
      stopNudge(); PVSFX.tap();
      const before = next();
      const r = btn[k].getBoundingClientRect(), st = sc.getBoundingClientRect(), kk = st.width / (sc.offsetWidth || 1) || 1;
      M.add(k, { x: (r.left - st.left) / kk + r.width / kk / 2 - (k === "h" ? S.flatW / 2 : k === "t" ? S.rodW / 2 : S.G / 2), y: (r.top - st.top) / kk - 10 });
      sync();
      if(!next()){ busy = true; setTimeout(()=> done().catch(()=>{}), 520); return; }
      if(before !== next() && C.has("go_" + next())){ busy = true; C.say("go_" + next()).then(()=>{ busy = false; arm(); }, ()=>{}); return; }
      arm();
    }));
    K.run(C, async ()=>{
      K.showTable({ el: M.el }); K.show(D); await C.wait(250);
      await C.say("prompt"); C.guard();
      K.show(bar); sync();
      if(C.has("go_h")) await C.say("go_h");
      busy = false; arm();
    });
  }
};

PVModules.HTO_CONTRAST = {
  /* three numbers with the same digits in different places - 402, 420, 42 - each built on its own small mat with its digits,
     one after another; then the zeros are lit. Plays by itself. data: { nums: [402, 420, 42] }. audio: head?, n0, n1, n2, note */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), tut = !!host.closest(".tut-card"), LY = tut ? HTO_LAY.tut : HTO_LAY.main;
    state.ownsAudio = true; setNavActive(false); setSwMood("teach"); pvReplay(C);
    const nums = d.nums || [402, 420, 42], rows = [], gapY = 12;
    let y = LY.top - 6;
    nums.forEach((n, i)=>{
      const M = HTO.mat(sc, { cx: 560, y, s: .56, hRow: 4, hMax: 4 }), D3 = HTO.split3(n);
      M.el.classList.add("pv-hide");
      const card = HTO.num3(sc, n, M.x + M.W + 120, y + M.H / 2 - 34, 68, "pvh-side");
      card.classList.add("pv-hide");
      rows.push({ n, M, D3, card }); y += M.H + gapY;
    });
    K.run(C, async ()=>{
      await C.wait(250);
      if(C.has("head")) await C.say("head");
      for(let i = 0; i < rows.length; i++){
        const R = rows[i]; let filling = null;
        await C.cue("n" + i, [[0.05, ()=>{ K.showTable({ el: R.M.el }); filling = R.M.fill(R.n, 60); }], [0.75, ()=> K.show(R.card)]]);
        if(filling) await filling; C.guard(); K.show(R.card);
      }
      /* the zeros: an empty column on its mat, a 0 in its number */
      await C.cue("note", [[0.1, ()=> rows.forEach(R => HTO.KINDS.forEach(k =>{ if(R.D3[k] === 0 && !(k === "h" && R.n < 100)) R.M.col(k).classList.add("pvh-empty"); }))],
                           [0.3, ()=> rows.forEach(R => R.card.querySelectorAll(".pvh-n").forEach(s =>{ if(s.textContent === "0") s.classList.add("pvh-zero"); }))]]);
      GameBus.emit("hto_demo_done", { slide_id: slide.id });
      setNavActive(true);
    });
  }
};

PVModules.HTO_SPLIT = {
  /* no blocks.
     split - data: { n, mode: "split" } the number, big, in its three colours; under it the boxes सैकड़ा | दहाई | इकाई - the
             child types the digits left to right and ✓; then "402 = 400 + 0 + 2" comes in.
             audio: prompt, try_again, hint, keys, correct, correct_late
     pick  - data: { mode: "pick", show: {h, t, o} (a place-value table) | stem: "text", options, answer }
             audio: prompt, try_again, hint, reveal, correct, correct_late */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), LY = HTO_LAY.main;
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    /* a stand-in mat (no blocks, short) gives the boxes their columns */
    const ghostMat = (cx, y, s)=>{ const M = HTO.mat(sc, { cx, y, s, hMax: 3 }); M.el.classList.add("pvh-thin"); return M; };

    if(d.mode === "split"){
      const n = d.n, D3 = HTO.split3(n);
      const big = HTO.num3(sc, n, 560, LY.top + 16, 110, "pvh-big");
      const M = ghostMat(560, LY.top + 160, .8); M.el.style.height = K.px(M.head + 8);
      const D = HTO.digitRow(sc, M, M.y + M.head + 16, 76);
      const E = HTO.expansion(sc, n, 560, M.y + M.head + 120, 62, true);
      const lit = k =>{ big.querySelectorAll(".pvh-n").forEach(s => s.classList.remove("pvh-lit")); const s = big.querySelector(".pvh-n" + k); if(s){ s.classList.add("pvh-lit"); K.pop(s); } M.lightCol(k); };
      K.run(C, async ()=>{
        await C.wait(250);
        await K.numpad(C, { answer: String(D3.h) + D3.t + D3.o, target: D, ltr: true, padAt: { x: 1000, y: LY.top + 70 }, reask: "prompt",
          onReady: P =>{ C.say("prompt").then(()=>{ P.open(); P.ready(); }, ()=>{}); },
          onRight: async ()=>{ const P = E.parts; K.show(P.n); K.show(P.eq);
            await K.wait(200); K.show(P.h); await K.wait(220); K.show(P.p1); K.show(P.t); await K.wait(220); K.show(P.p2); K.show(P.o); },
          ladder: async (w, P)=>{
            if(w === 1){ await C.say("try_again"); P.reask = "try_again"; return; }
            if(w === 2){ const h = async ()=>{ await C.cue("hint", [[0.1, ()=> lit("h")], [0.42, ()=>{ M.lightCol("h", false); lit("t"); }], [0.72, ()=>{ M.lightCol("t", false); lit("o"); }]]);
                HTO.KINDS.forEach(k => M.lightCol(k, false)); big.querySelectorAll(".pvh-n").forEach(s => s.classList.remove("pvh-lit")); };
              await h(); P.reask = h; return; }
            P.guideKeys(); await C.say("keys"); P.reask = "keys"; } });
      });
      return;
    }

    /* pick */
    let stemEl = null, cells = null;
    if(d.show){
      const M = ghostMat(666, LY.top + 20, .9); M.el.style.height = K.px(M.head + 92);
      cells = {}; HTO.KINDS.forEach(k =>{ const c = K.add(sc, "div", "pvh-cell pvh-c" + k); c.textContent = String(d.show[k]); K.setXY(c, M.cx(k), M.y + M.head + 10); cells[k] = c; });
      stemEl = M;
    } else {
      stemEl = K.add(sc, "div", "pvh-stem"); stemEl.innerHTML = d.stem_html || d.stem; K.setXY(stemEl, 666, LY.top + 40);
    }
    const beatCells = async role =>{ await C.cue(role, cells ? [[0.1, ()=> K.pop(cells.h)], [0.4, ()=> K.pop(cells.t)], [0.7, ()=> K.pop(cells.o)]] : [[0.2, ()=> K.pop(stemEl)]]); };
    K.run(C, async ()=>{
      await C.wait(300);
      await K.mcq(C, { options: d.options, answer: d.answer, y: LY.top + 230, reask: "prompt",
        onReady: M =>{ M.open(); C.say("prompt").then(()=> M.ready(), ()=>{}); },
        ladder: async (w, M)=>{
          if(w === 1){ await C.say("try_again"); M.reask = "try_again"; return; }
          if(w === 2){ const h = ()=> beatCells("hint"); await h(); M.reask = h; return; }
          M.lock(); await C.say(C.has("reveal") ? "reveal" : "hint"); M.reask = C.has("reveal") ? "reveal" : "hint"; } });
    });
  }
};

/* ---- the practice game: a candle shop (drawn here: no image model can be trusted to paint ten candles in a box) ---- */
const HTO_ART = {
  candle(w){ return '<svg class="pvh-art" viewBox="0 0 30 90" width="' + w + '" aria-hidden="true">' +
    '<path d="M15 4c5 7 6 11 0 17-6-6-5-10 0-17z" fill="#FFB020" stroke="#C26A00" stroke-width="1.6"/><path d="M15 10c2 4 2 6 0 9-2-3-2-5 0-9z" fill="#FFF0A8"/>' +
    '<rect x="14" y="20" width="2" height="6" fill="#3A2A1A"/><rect x="7" y="25" width="16" height="62" rx="4" fill="#FFF7E2" stroke="#B9895A" stroke-width="2"/>' +
    '<rect x="10" y="29" width="3" height="52" rx="1.5" fill="#fff" opacity=".8"/></svg>'; },
  /* a box of ten: ten candle tops in two rows of five, all visible - the count is on show */
  box10(w){ let tops = "";
    for(let r = 0; r < 2; r++) for(let i = 0; i < 5; i++){ const x = 16 + i * 17, y = 6 + r * 14;
      tops += '<rect x="' + (x - 4) + '" y="' + (y + 6) + '" width="8" height="22" rx="2" fill="#FFF7E2" stroke="#B9895A" stroke-width="1.4"/>' +
              '<path d="M' + x + ' ' + (y - 2) + 'c3 4 3 6 0 9-3-3-3-5 0-9z" fill="#FFB020" stroke="#C26A00" stroke-width="1"/>'; }
    return '<svg class="pvh-art" viewBox="0 0 110 80" width="' + w + '" aria-hidden="true">' + tops +
      '<path d="M4 34h102l-6 42H10z" fill="#D9A066" stroke="#8A5A2B" stroke-width="2.4" stroke-linejoin="round"/><path d="M4 34h102v6H4z" fill="#C88A4E"/>' +
      '<rect x="36" y="46" width="38" height="22" rx="6" fill="#fff" stroke="#3E9B16" stroke-width="2.4"/>' +
      '<text x="55" y="63" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="19" fill="#2E7D0F">10</text></svg>'; },
  carton100(w){ return '<svg class="pvh-art" viewBox="0 0 120 96" width="' + w + '" aria-hidden="true">' +
    '<path d="M6 22l22-16h88l-22 16z" fill="#E2B07A" stroke="#8A5A2B" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M94 22l22-16v68l-22 18z" fill="#B97C43" stroke="#8A5A2B" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<rect x="6" y="22" width="88" height="70" fill="#D9A066" stroke="#8A5A2B" stroke-width="2.4"/><path d="M42 6l-14 16h18l14-16z" fill="#C8A27A" opacity=".9"/>' +
    '<rect x="44" y="22" width="14" height="70" fill="#C8A27A" opacity=".75"/>' +
    '<rect x="16" y="40" width="68" height="36" rx="8" fill="#fff" stroke="#1E56B8" stroke-width="2.6"/>' +
    '<text x="50" y="68" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="27" fill="#1E56B8">100</text></svg>'; }
};

PVModules.HTO_STORE = {
  /* data: { mode: "pack", n } - an order for n candles: the child taps the shelf's cartons (100), boxes (10) and candles (1)
           into the order tray (a tap on a packed item takes it back), then "भेजिए". Wrong -> 1 try_again; 2 the order's digits
           and the tray's three bins light together ("2 सैकड़े - 2 बड़े डिब्बे"); 3 the tray puts itself right and the hand goes
           on भेजिए. audio: prompt, try_again, hint, keys, correct, correct_late, idle
         { mode: "count", h, t, o } - a packed order: how many candles? the keypad. audio: prompt, try_again, hint, keys,
           correct, correct_late
     the shop: a back wall, a shelf with the stock, the counter with the tray; customer i of k (data.customer, data.of) */
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc);
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    /* the room (wall, garland, counter) is the stage's own backdrop - card data.bg "shop", style.css .stage[data-bg="shop"] -
       so the engine's side bands mirror it on wide screens; only the shelf is drawn here */
    const shop = K.add(sc, "div", "pvh-shop"); shop.innerHTML = '<i class="pvh-shelf"></i>';
    if(d.customer){ const c = K.add(sc, "div", "pvh-cust"); c.innerHTML = '<span>ग्राहक</span> <b>' + d.customer + '</b> / ' + (d.of || d.customer); K.setXY(c, 1180, 150); }
    /* the tray: three bins */
    const BIN = { h: { cx: 762, w: 244 }, t: { cx: 992, w: 196 }, o: { cx: 1186, w: 172 } }, binY = 440, binH = 186;
    const bins = {}, packed = { h: [], t: [], o: [] };
    HTO.KINDS.forEach(k =>{ const b = K.add(sc, "div", "pvh-bin pvh-bin-" + k, "width:" + K.px(BIN[k].w) + ";height:" + K.px(binH));
      b.innerHTML = '<div class="pvh-bin-h">' + (k === "h" ? "100 वाले" : k === "t" ? "10 वाले" : "एक-एक") + '</div><div class="pvh-bin-n">0</div>';
      K.setXY(b, BIN[k].cx - BIN[k].w / 2, binY); bins[k] = b; });
    const art = { h: w => HTO_ART.carton100(w), t: w => HTO_ART.box10(w), o: w => HTO_ART.candle(w) };
    const itemW = { h: 66, t: 56, o: 18 }, perRow = { h: 3, t: 3, o: 9 };
    const slot = (k, i)=>{ const b = BIN[k], c = perRow[k], r = Math.floor(i / c), j = i % c, step = k === "o" ? 18 : itemW[k] + 8;
      return { x: b.cx - (c * step - 8) / 2 + j * step, y: binY + 44 + r * (k === "h" ? 54 : k === "t" ? 46 : 70) }; };
    const count = k =>{ bins[k].querySelector(".pvh-bin-n").textContent = String(packed[k].length); };
    const putIn = (k, from)=>{ const e = K.add(sc, "div", "pvh-item pvh-item-" + k); e.innerHTML = art[k](itemW[k]); e._k = k;
      const p = slot(k, packed[k].length); packed[k].push(e); K.setXY(e, from ? from.x : p.x, from ? from.y : p.y);
      if(from) K.glide(e, p, 480, true); K.pop(e); K.knock(); count(k); return e; };
    const takeOut = e =>{ const k = e._k, L = packed[k], i = L.indexOf(e); if(i < 0) return; L.splice(i, 1);
      e.classList.add("pv-gone"); setTimeout(()=> e.remove(), 350); L.forEach((x, j)=> K.glide(x, slot(k, j), 220, false)); try{ PVSFX.unpop(); }catch(_){} count(k); };

    if(d.mode === "count"){
      const n = d.h * 100 + d.t * 10 + d.o;
      const slip = K.add(sc, "div", "pvh-slip"); slip.innerHTML = '<div class="pvh-slip-h">पैक किया हुआ ऑर्डर</div><div class="pvh-slip-q">कुल कितनी मोमबत्तियाँ?</div>'; K.setXY(slip, 980, 186);
      const vals = {}; HTO.KINDS.forEach(k =>{ const v = K.add(sc, "div", "pvh-binval pvh-binval-" + k); v.textContent = String((d[k] || 0) * HTO.placeVal[k]); K.setXY(v, BIN[k].cx, binY + binH + 10); v.classList.add("pv-hide"); vals[k] = v; });
      K.run(C, async ()=>{
        for(const k of HTO.KINDS) for(let i = 0; i < (d[k] || 0); i++){ putIn(k); await C.wait(90); }
        await C.wait(250);
        await K.numpad(C, { answer: n, x: 150, y: 300, padAt: { x: 268, y: 200 }, reask: "prompt",
          onReady: P =>{ C.say("prompt").then(()=>{ P.open(); P.ready(); }, ()=>{}); },
          ladder: async (w, P)=>{
            if(w === 1){ await C.say("try_again"); P.reask = "try_again"; return; }
            if(w === 2){ const h = ()=> C.cue("hint", [[0.1, ()=>{ K.show(vals.h); bins.h.classList.add("hl"); }], [0.42, ()=>{ K.show(vals.t); bins.h.classList.remove("hl"); bins.t.classList.add("hl"); }],
                                                         [0.72, ()=>{ K.show(vals.o); bins.t.classList.remove("hl"); bins.o.classList.add("hl"); }], [0.98, ()=> bins.o.classList.remove("hl")]]);
              await h(); P.reask = h; return; }
            P.guideKeys(); await C.say("keys"); P.reask = "keys"; } });
      });
      return;
    }

    /* pack */
    const n = d.n, D3 = HTO.split3(n);
    const slip = K.add(sc, "div", "pvh-slip"); slip.innerHTML = '<div class="pvh-slip-h">ग्राहक का ऑर्डर</div>'; K.setXY(slip, 300, 172);
    const want = HTO.num3(slip, n, 0, 0, 80, "pvh-slip-n"); want.style.position = "relative"; want.style.left = "auto"; want.style.top = "auto"; want.style.transform = "none";
    slip.insertAdjacentHTML("beforeend", '<div class="pvh-slip-q">मोमबत्तियाँ</div>');
    const SH = { h: 120, t: 290, o: 440 }, shelfY = 470, stock = {};
    HTO.KINDS.forEach(k =>{ const b = K.add(sc, "button", "pvh-stock pvh-stock-" + k); b.type = "button"; b._k = k;
      b.innerHTML = art[k](k === "h" ? 120 : k === "t" ? 104 : 34) + (k === "o" ? art.o(34) + art.o(34) : "") + '<span class="pvh-tag pvh-tag-' + k + '">' + (k === "h" ? "100" : k === "t" ? "10" : "1") + '</span>';
      b.setAttribute("aria-label", k === "h" ? "100 वाला डिब्बा" : k === "t" ? "10 वाला डिब्बा" : "एक मोमबत्ती");
      K.setXY(b, SH[k], shelfY); stock[k] = b; });
    const send = K.add(sc, "button", "pvh-send off"); send.type = "button"; send.textContent = "भेजिए"; K.setXY(send, 992, 652);
    let fin = false, busy = true, wrong = 0, idleT = 0;
    HTO.waiting(C, ()=> !fin, ()=> busy);
    const firstOff = ()=> HTO.KINDS.find(k => packed[k].length !== D3[k]);
    const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
        const k = firstOff(); placeNudge(k ? (packed[k].length < D3[k] ? stock[k] : packed[k][packed[k].length - 1]) : send);
        busy = true; C.say(C.has("idle") ? "idle" : "prompt").then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
    const anyPacked = ()=> HTO.KINDS.some(k => packed[k].length);
    const syncSend = ()=>{ send.classList.toggle("off", !anyPacked()); send.classList.toggle("pulse", anyPacked()); };
    HTO.KINDS.forEach(k => stock[k].addEventListener("click", ()=>{
      if(!C.alive() || fin || busy) return; if(packed[k].length >= 9){ K.shake(stock[k], 6); return; }
      stopNudge(); PVSFX.tap();
      const r = stock[k].getBoundingClientRect(), st = sc.getBoundingClientRect(), kk = st.width / (sc.offsetWidth || 1) || 1;
      const e = putIn(k, { x: (r.left - st.left) / kk + 10, y: (r.top - st.top) / kk });
      e.addEventListener("click", ()=>{ if(!C.alive() || fin || busy) return; stopNudge(); takeOut(e); syncSend(); arm(); });
      syncSend(); arm(); }));
    async function check(){
      busy = true; clearTimeout(idleT); stopNudge();
      const ok = HTO.KINDS.every(k => packed[k].length === D3[k]);
      if(ok){
        fin = true; state.locked = true; send.classList.add("pv-gone");
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrong + 1, score: wrong === 0 ? 1 : 0, response: HTO.KINDS.map(k => packed[k].length).join("") }); }catch(e){}
        recordResult(slide, wrong === 0);
        GameBus.emit("hto_order_sent", { slide_id: slide.id, phase: slide.phase, value: wrong === 0, first_try: wrong === 0, attempts: wrong + 1, latency_ms: Date.now() - state.slideStart });
        sfxCorrect(); try{ confettiCannon(); }catch(e){} setSwMood("happy");
        HTO.KINDS.forEach(k => bins[k].classList.add("pvh-ok"));
        C.late = wrong > 0;
        await C.say("correct"); await C.wait(400);
        completeSlide(wrong === 0); return;
      }
      wrong++;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0, response: HTO.KINDS.map(k => packed[k].length).join("") }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong });
      sfxWrongSoft(); setSwMood("tryagain");
      HTO.KINDS.forEach(k =>{ if(packed[k].length !== D3[k]){ bins[k].classList.add("pvh-off"); K.shake(bins[k], 8); } });
      await C.wait(650); HTO.KINDS.forEach(k => bins[k].classList.remove("pvh-off")); setSwMood("hint");
      if(wrong === 1) await C.say("try_again");
      else if(wrong === 2){
        const lit = k =>{ want.querySelectorAll(".pvh-n").forEach(s => s.classList.remove("pvh-lit")); HTO.KINDS.forEach(x => bins[x].classList.remove("hl"));
          if(!k) return; const s = want.querySelector(".pvh-n" + k); if(s) s.classList.add("pvh-lit"); bins[k].classList.add("hl"); stock[k].classList.add("pulse"); setTimeout(()=> stock[k].classList.remove("pulse"), 900); };
        await C.cue("hint", [[0.1, ()=> lit("h")], [0.42, ()=> lit("t")], [0.72, ()=> lit("o")], [0.99, ()=> lit(null)]]);
      } else {
        /* the third layer: the tray puts itself right, then the child sends it */
        for(const k of HTO.KINDS){ while(packed[k].length > D3[k]){ takeOut(packed[k][packed[k].length - 1]); await C.wait(160); }
          while(packed[k].length < D3[k]){ const e = putIn(k); e.addEventListener("click", ()=>{ if(!C.alive() || fin || busy) return; takeOut(e); syncSend(); arm(); }); await C.wait(160); } }
        syncSend(); placeNudge(send); await C.say("keys");
      }
      if(C.alive() && !fin){ busy = false; setSwMood("point"); arm(); }
    }
    send.addEventListener("click", ()=>{ if(!C.alive() || fin || busy || send.classList.contains("off")) return; PVSFX.tap(); check().catch(()=>{}); });
    K.run(C, async ()=>{
      await C.wait(250);
      await C.cue("prompt", [[0.2, ()=> K.pop(want)]]); C.guard();
      busy = false; arm();
    });
  }
};

/* ============================================================================================
   [pv hto power] "POWER BLOCKS FOR SKY CITY" — the practice game of MT03A01_L01_S05 (SME design sheet
   "Power Blocks for Sky City_MT03A01_L01.xlsx", LBD sheet; machine idea from Starfall's Candy Machine).
   Added 2026-12-03, appended after patch_HTO.js (uses HTO.*). Isolated: .pvw-* only.

   One robot per screen (LBD S1-S9):
     S1      the robot needs N power blocks (the Power-Maker's order screen shows N)
     S2-S4   the child types the सैकड़ा, दहाई, इकाई digits into the machine's three windows, one at a time;
             each digit is checked on its own: right -> the window glows + "426 में चार सैकड़े हैं";
             wrong -> 1 "426 में सैकड़े फिर से देखिए" (window wiggles amber), 2 the place's digit lights in N +
             "पहला अंक सैकड़े का होता है", 3 only the right key is live and glows
     build   mode "machine": pull the lever -> the blocks come out of the chute into the robot's chest slots
             mode "jam":     pull the lever -> it jams; MANUAL MODE; the child builds by hand (below)
             mode "manual":  the machine is in MANUAL MODE from the start; the child builds by hand
             by hand (LBD S5-S7): one kind at a time (big -> सैकड़ा, medium -> दहाई, tiny -> इकाई); drag a block
             from its pile into the robot's matching slot, or tap the pile; the pile stops at the digit; a block
             dropped on the wrong slot bounces back; a 0 place: tap its empty slot ("खाली रहेगा")
     S8      N = 100s + 10s + 1s appears (the value cards)
     S9      the robot powers up (bar 0 -> 100 %, eyes and antenna light) and rolls off on its delivery
   data: { n, mode: "machine"|"jam"|"manual", robot: 1..6, of: 6, tint }
   audio: intro, ask_h|t|o, ok_h|t|o, chk_h|t|o, hint_h|t|o, keys, lever, lever_idle, made, jam?, manual?,
          drag_h|t|o, zero_h|t|o?, wrong_drop, expand, power
   ============================================================================================ */
const HTO_ROBOT_SVG = tint => '<svg class="pvw-robot-art" viewBox="0 0 400 520" aria-hidden="true">' +
  '<line x1="200" y1="44" x2="200" y2="14" stroke="#3A4B63" stroke-width="6" stroke-linecap="round"/>' +
  '<circle class="pvw-bulb" cx="200" cy="12" r="11" fill="#8A97A8" stroke="#3A4B63" stroke-width="4"/>' +
  '<rect x="108" y="40" width="184" height="112" rx="32" fill="#E4ECF4" stroke="#3A4B63" stroke-width="5"/>' +
  '<rect x="108" y="40" width="184" height="26" rx="13" fill="' + tint + '" opacity=".9"/>' +
  '<rect x="128" y="64" width="144" height="72" rx="20" fill="#1E2A3A"/>' +
  '<rect class="pvw-eye" x="152" y="84" width="30" height="22" rx="11" fill="#4A5A70"/>' +
  '<rect class="pvw-eye" x="218" y="84" width="30" height="22" rx="11" fill="#4A5A70"/>' +
  '<path class="pvw-mouth" d="M176 120 q24 10 48 0" fill="none" stroke="#4A5A70" stroke-width="5" stroke-linecap="round"/>' +
  '<rect x="180" y="150" width="40" height="20" fill="#9AA9BB" stroke="#3A4B63" stroke-width="4"/>' +
  '<rect x="6" y="210" width="30" height="130" rx="15" fill="#C9D6E3" stroke="#3A4B63" stroke-width="5"/>' +
  '<rect x="364" y="210" width="30" height="130" rx="15" fill="#C9D6E3" stroke="#3A4B63" stroke-width="5"/>' +
  '<rect x="30" y="166" width="340" height="250" rx="40" fill="#D5E0EB" stroke="#3A4B63" stroke-width="5"/>' +
  '<rect x="44" y="190" width="312" height="168" rx="20" fill="#26364B" stroke="#3A4B63" stroke-width="4"/>' +
  '<rect x="80" y="372" width="240" height="26" rx="13" fill="#26364B" stroke="#3A4B63" stroke-width="4"/>' +
  '<rect class="pvw-power" x="84" y="376" width="0" height="18" rx="9" fill="#00C853"/>' +
  '<rect x="92" y="414" width="216" height="52" rx="20" fill="#9AA9BB" stroke="#3A4B63" stroke-width="5"/>' +
  '<circle cx="134" cy="476" r="34" fill="#3A4B63"/><circle cx="134" cy="476" r="14" fill="#C9D6E3"/>' +
  '<circle cx="266" cy="476" r="34" fill="#3A4B63"/><circle cx="266" cy="476" r="14" fill="#C9D6E3"/></svg>';

PVModules.HTO_POWER = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), n = d.n, D3 = HTO.split3(n), KINDS = HTO.KINDS;
    const mode = d.mode || "machine";
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    let fin = false, busy = true, wrong = 0, idleT = 0;
    HTO.waiting(C, ()=> !fin, ()=> busy);
    const sayIf = role => C.has(role) ? C.say(role) : Promise.resolve();

    /* ---------- the robot (left) ---------- */
    const RX = 36, RY = 162;                                             // robot box: 400 x 520 at (RX, RY)
    const robot = K.add(sc, "div", "pvw-robot"); robot.innerHTML = HTO_ROBOT_SVG(d.tint || "#7C5CFF"); K.setXY(robot, RX, RY);
    const tag = K.add(sc, "div", "pvw-rtag"); tag.innerHTML = 'रोबोट <b>' + (d.robot || 1) + '</b> / ' + (d.of || 6); K.setXY(tag, RX + 200, RY + 38);      // on the head's colour stripe
    /* the chest's three slots (stage px), labelled, in the column colours */
    const SL = { h: { x: RX + 52, w: 116 }, t: { x: RX + 176, w: 124 }, o: { x: RX + 304, w: 46 } }, SY = RY + 214, SH = 136;
    const slot = {}, inSlot = { h: [], t: [], o: [] };
    KINDS.forEach(k =>{ const e = K.add(sc, "div", "pvw-slot pvw-slot-" + k, "width:" + K.px(SL[k].w) + ";height:" + K.px(SH));
      e.innerHTML = '<span class="pvw-slot-l">' + HTO.WORD[k] + '</span>'; K.setXY(e, SL[k].x, SY); slot[k] = e; });
    const MINI = { h: { w: 33, h: 30, per: 3, gx: 4, gy: 4 }, t: { w: 12.5, h: 84, per: 9, gx: 1.2, gy: 0 }, o: { w: 13, h: 12.5, per: 3, gx: 3, gy: 3 } };
    const slotXY = (k, i)=>{ const m = MINI[k], r = Math.floor(i / m.per), c = i % m.per;
      const cols = k === "t" ? Math.max(1, D3.t) : Math.min(m.per, Math.max(1, D3[k]));
      const gw = cols * m.w + (cols - 1) * m.gx;
      return { x: SL[k].x + (SL[k].w - gw) / 2 + c * (m.w + m.gx), y: SY + 26 + r * (m.h + m.gy) }; };
    const miniBlk = (k, x, y)=>{ const S = { rodH: k === "h" ? MINI.h.h : MINI.t.h, rodW: MINI.t.w, flatW: MINI.h.w, G: MINI.o.w, cH: MINI.o.h };
      return HTO.blk(sc, k, x, y, S); };
    /* a block arrives in its slot, flying from (fx, fy) */
    const toSlot = (k, fx, fy)=>{ const i = inSlot[k].length, p = slotXY(k, i), b = miniBlk(k, fx, fy); b.classList.add("pvw-mini");
      inSlot[k].push(b); K.pop(b); return K.glide(b, p, 460, true).then(()=> K.knock()); };

    /* ---------- the Power-Maker (centre) ---------- */
    const MX = 500, MY = 160, MW = 400;
    const mach = K.add(sc, "div", "pvw-machine", "width:" + K.px(MW) + ";height:490px"); K.setXY(mach, MX, MY);
    mach.innerHTML = '<div class="pvw-screen"><span class="pvw-screen-l">ऑर्डर</span></div>' +
      '<div class="pvw-plate">पावर मशीन</div><div class="pvw-manual pv-hide">मैनुअल मोड</div>' +
      '<div class="pvw-chute"></div><div class="pvw-light"></div>';
    const order = HTO.num3(sc, n, MX + MW / 2 + 20, MY + 18, 66, "pvw-order");
    const WIN = { h: MX + 70, t: MX + 186, o: MX + 302 }, WY = MY + 196;
    const win = {}, head = {};
    KINDS.forEach(k =>{ const hd = K.add(sc, "div", "pvh-th pvw-whead pvh-th-" + k); hd.textContent = HTO.WORD[k]; K.setXY(hd, WIN[k] - 52, WY - 44); head[k] = hd;
      const w = K.add(sc, "div", "pvw-win pvh-d" + k); w.textContent = ""; K.setXY(w, WIN[k] - 46, WY); win[k] = w; });
    /* the lever on the machine's right side */
    const lever = K.add(sc, "div", "pvw-lever"); lever.innerHTML = '<i class="pvw-track"></i><i class="pvw-knob"></i>'; K.setXY(lever, MX + MW - 6, MY + 140);
    const knob = lever.querySelector(".pvw-knob");
    const manualSign = mach.querySelector(".pvw-manual");
    if(mode === "manual"){ manualSign.classList.remove("pv-hide"); lever.classList.add("pvw-broken"); }

    const exp = HTO.expansion(sc, n, 700, 664, 52, true);

    /* ---------- idle nudge ---------- */
    let reask = "intro", nudgeAt = null;
    const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
        if(nudgeAt) placeNudge(nudgeAt());
        busy = true; Promise.resolve(typeof reask === "function" ? reask() : C.say(reask)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
    const quiet = ()=>{ clearTimeout(idleT); stopNudge(); };
    const miss = async (el)=>{ wrong++;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrong, score: 0 }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrong });
      sfxWrongSoft(); setSwMood("tryagain"); if(el){ el.classList.add("pvw-amber"); K.shake(el, 8); setTimeout(()=> el.classList.remove("pvw-amber"), 700); }
      await C.wait(500); setSwMood("hint"); };

    /* ---------- S2-S4: the digits into the machine ---------- */
    const pad = K.add(sc, "div", "pv-pad pv-pad-3 pv-pad-digits pvw-pad pv-hide"); K.setXY(pad, 946, 186);
    const keys = {};
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].forEach(k =>{
      const b = K.add(pad, "button", "pv-key" + (k === "⌫" ? " pv-back" : k === "✓" ? " pv-ok" : "")); b.type = "button"; b.textContent = k; b._k = k; keys[k] = b; });
    function digit(k){
      return new Promise(res =>{
        const want = String(D3[k]); let misses = 0;
        win[k].classList.add("pvw-open"); head[k].classList.add("hl"); K.repulse(win[k]);
        const done = ()=>{ Object.values(keys).forEach(b => b.onclick = null); res(); };
        const lightDigit = on =>{ const s = order.querySelector(".pvh-n" + k); if(s) s.classList.toggle("pvh-lit", on !== false); };
        reask = "ask_" + k; nudgeAt = ()=> pad;
        Object.values(keys).forEach(b => b.onclick = async ()=>{
          if(!C.alive() || fin || busy || b.classList.contains("locked") || !/^[0-9]$/.test(b._k)) return;
          quiet(); PVSFX.tap(); busy = true;
          if(b._k === want){
            win[k].textContent = want; win[k].classList.remove("pvw-open"); win[k].classList.add("pvw-ok"); head[k].classList.remove("hl");
            Object.values(keys).forEach(x => x.classList.remove("hint-on", "locked")); lightDigit(false);
            K.pop(win[k]); try{ sfxCorrect(); }catch(e){} setSwMood("happy");
            await sayIf("ok_" + k); setSwMood("point"); busy = false; done(); return;
          }
          misses++; win[k].textContent = b._k; await miss(win[k]); win[k].textContent = "";
          if(misses === 1){ await sayIf("chk_" + k); reask = "chk_" + k; }
          else if(misses === 2){ lightDigit(true); await sayIf("hint_" + k); reask = "hint_" + k; }
          else { Object.values(keys).forEach(x => x.classList.add("locked")); keys[want].classList.remove("locked"); keys[want].classList.add("hint-on");
            nudgeAt = ()=> keys[want]; await sayIf("keys"); reask = "keys"; }
          setSwMood("point"); busy = false; arm();
        });
        busy = true; sayIf("ask_" + k).then(()=>{ busy = false; arm(); }, ()=>{});
      });
    }

    /* ---------- build: the lever ---------- */
    function pull(){
      return new Promise(res =>{
        lever.classList.add("pvw-live"); reask = "lever_idle"; nudgeAt = ()=> knob;
        let dragY = null;
        const go = ()=>{ if(!C.alive() || fin || busy) return; quiet(); lever.classList.remove("pvw-live"); knob.onpointerdown = null; lever.onclick = null; res(); };
        lever.onclick = ()=>{ if(dragY == null) go(); };
        knob.onpointerdown = ev =>{ if(busy || fin) return; dragY = ev.clientY; const k0 = K.kNow();
          const mv = e =>{ const dy = Math.max(0, Math.min(150, (e.clientY - dragY) / k0)); knob.style.translate = "0 " + dy + "px"; };
          const up = e =>{ document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
            const dy = (e.clientY - dragY) / k0; dragY = null; knob.style.translate = ""; if(dy > 40) go(); };
          document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); };
        busy = true; sayIf("lever").then(()=>{ busy = false; arm(); }, ()=>{});
      });
    }
    async function machineBuild(){
      knob.classList.add("pvw-pulled"); try{ PVSFX.whoosh(); }catch(e){} mach.classList.add("pvw-run");
      await C.wait(700); C.guard();
      const cx = MX + 60, cy = MY + 430;
      for(const k of KINDS){ const tasks = []; for(let i = 0; i < D3[k]; i++){ tasks.push(toSlot(k, cx, cy)); await C.wait(k === "h" ? 260 : 150); }
        await Promise.all(tasks); C.guard(); if(D3[k]) await C.wait(200); }
      mach.classList.remove("pvw-run"); knob.classList.remove("pvw-pulled");
      KINDS.forEach(k => slot[k].classList.add("pvw-filled"));
      await sayIf("made");
    }
    async function jam(){
      knob.classList.add("pvw-jam"); mach.classList.add("pvw-shake"); try{ PVSFX.unpop(); }catch(e){}
      await C.wait(600); mach.classList.remove("pvw-shake");
      manualSign.classList.remove("pv-hide"); K.pop(manualSign); lever.classList.add("pvw-broken");
      await sayIf("jam");
    }

    /* ---------- build by hand (LBD S5-S7) ---------- */
    const PILE = { h: { y: 190, label: "चटाई · 100" }, t: { y: 326, label: "डंडा · 10" }, o: { y: 462, label: "घन · 1" } };
    const pile = {};
    function showPiles(){
      KINDS.forEach(k =>{ const p = K.add(sc, "div", "pvw-pile pvw-pile-" + k);
        const S = { rodH: 70, rodW: 70 / K.ROD.ar, flatW: 70 / HTO.FLAT.ar, G: 34, cH: 34 * K.CUBE.ar };
        const art = k === "h" ? HTO.FLAT.src : k === "t" ? K.ROD.src : K.CUBE.src;
        const count = k === "h" ? 2 : k === "t" ? 4 : 4;
        p.innerHTML = '<div class="pvw-pile-art">' + Array.from({ length: count }, (_, i)=> '<img alt="" draggable="false" src="' + art + '" style="' +
          (k === "h" ? "height:58px" : k === "t" ? "height:76px" : "height:28px") + '">').join("") + '</div><div class="pvw-pile-l pvh-n' + k + '">' + PILE[k].label + '</div>';
        K.setXY(p, 946, PILE[k].y); p._k = k; p.classList.add("off"); pile[k] = p; K.pop(p); });
    }
    function byHand(k){
      return new Promise(res =>{
        const want = D3[k];
        slot[k].classList.add("pvw-want");
        const finish = async ()=>{ slot[k].classList.remove("pvw-want"); slot[k].classList.add("pvw-filled"); pile[k].classList.add("off"); pile[k].classList.remove("pulse");
          pile[k].onpointerdown = null; slot[k].onclick = null; K.pop(slot[k]); try{ sfxCorrect(); }catch(e){} setSwMood("happy");
          busy = true; await sayIf("ok_" + k); setSwMood("point"); busy = false; res(); };
        if(want === 0){                                              // a 0 place: its slot stays empty - tap it
          reask = C.has("zero_" + k) ? "zero_" + k : "drag_" + k; nudgeAt = ()=> slot[k];
          slot[k].classList.add("pvw-zero");
          slot[k].onclick = ()=>{ if(!C.alive() || fin || busy) return; quiet(); PVSFX.tap(); finish(); };
          busy = true; sayIf(reask).then(()=>{ busy = false; arm(); }, ()=>{});
          return;
        }
        pile[k].classList.remove("off"); pile[k].classList.add("pulse");
        reask = "drag_" + k; nudgeAt = ()=> pile[k];
        const add = async (fx, fy)=>{ if(inSlot[k].length >= want) return;
          await toSlot(k, fx, fy); if(inSlot[k].length >= want) finish(); };
        const stageXY = (cx, cy)=>{ const r = sc.getBoundingClientRect(), kk = r.width / (sc.offsetWidth || 1) || 1; return { x: (cx - r.left) / kk, y: (cy - r.top) / kk }; };
        const over = (el, cx, cy)=>{ const r = el.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };
        pile[k].onpointerdown = ev =>{
          if(!C.alive() || fin || busy || inSlot[k].length >= want) return;
          ev.preventDefault(); quiet();
          const start = stageXY(ev.clientX, ev.clientY), S = { rodH: 70, rodW: 70 / K.ROD.ar, flatW: 70 / HTO.FLAT.ar, G: 30, cH: 30 * K.CUBE.ar };
          const g = HTO.blk(sc, k, start.x - 20, start.y - 20, S); g.classList.add("pvw-drag");
          let moved = 0;
          const mv = e =>{ const p = stageXY(e.clientX, e.clientY); moved = Math.max(moved, Math.hypot(p.x - start.x, p.y - start.y)); K.setXY(g, p.x - 20, p.y - 20); };
          const up = async e =>{
            document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
            const p = stageXY(e.clientX, e.clientY);
            if(moved < 10 || over(slot[k], e.clientX, e.clientY)){ g.remove(); PVSFX.tap(); add(moved < 10 ? 960 : p.x, moved < 10 ? PILE[k].y + 30 : p.y); arm(); return; }
            const wrongSlot = KINDS.find(x => x !== k && over(slot[x], e.clientX, e.clientY));
            await K.glide(g, { x: 1000, y: PILE[k].y + 20 }, 360, true); g.remove();
            if(wrongSlot){ busy = true; await miss(slot[wrongSlot]); await sayIf("wrong_drop"); setSwMood("point"); busy = false; }
            arm(); };
          document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
        };
        busy = true; sayIf("drag_" + k).then(()=>{ busy = false; arm(); }, ()=>{});
      });
    }

    /* ---------- S8-S9 ---------- */
    async function powerUp(){
      const P = exp.parts;
      await C.cue("expand", [[0.0, ()=>{ K.show(P.n); K.show(P.eq); }], [0.2, ()=>{ K.show(P.h); slot.h.classList.add("pvw-glow"); }],
        [0.45, ()=>{ K.show(P.p1); K.show(P.t); slot.t.classList.add("pvw-glow"); }], [0.7, ()=>{ K.show(P.p2); K.show(P.o); slot.o.classList.add("pvw-glow"); }]]);
      KINDS.forEach(k => slot[k].classList.remove("pvw-glow"));
      fin = true; state.locked = true; quiet();
      const first = wrong === 0;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrong + 1, score: first ? 1 : 0, response: String(n) }); }catch(e){}
      recordResult(slide, first);
      GameBus.emit("hto_robot_powered", { slide_id: slide.id, phase: slide.phase, value: first, first_try: first, attempts: wrong + 1, latency_ms: Date.now() - state.slideStart });
      robot.classList.add("pvw-on"); try{ sfxCorrect(); confettiCannon(); }catch(e){} setSwMood("happy");
      const bar = robot.querySelector(".pvw-power"); if(bar) bar.animate([{ width: "0px" }, { width: "232px" }], { duration: 1200, fill: "forwards", easing: "ease-out" });
      const pw = sayIf("power");
      await C.wait(1300);
      [robot, tag, ...KINDS.map(k => slot[k]), ...inSlot.h, ...inSlot.t, ...inSlot.o].forEach(e => e.classList.add("pvw-zoom"));
      await pw; await C.wait(400);
      completeSlide(first);
    }

    K.run(C, async ()=>{
      await C.wait(250);
      await C.cue("intro", [[0.2, ()=> K.pop(order)], [0.5, ()=> K.repulse(robot)]]); C.guard();
      K.show(pad);
      for(const k of KINDS) await digit(k);
      pad.classList.add("pv-gone"); C.guard();
      if(mode === "machine"){ await pull(); C.guard(); busy = true; await machineBuild(); }
      else {
        if(mode === "jam"){ await pull(); C.guard(); busy = true; await jam(); }
        else { busy = true; await sayIf("manual"); }
        showPiles(); busy = false;
        for(const k of KINDS){ await byHand(k); C.guard(); }
        KINDS.forEach(k =>{ pile[k].classList.add("pv-gone"); });
      }
      C.guard(); busy = true;
      await powerUp();
    });
  }
};

/* ============================================================================================
   [pv hto vsub] SUBTRACT 3-DIGIT NUMBERS VERTICALLY, with and without regrouping — MT03A01_L02_S07
   (kit row MTG3A01_L05_S01, CBSE / ConGov G3.21 "पुनः समूहन (उधार) कर 3-अंकीय संख्याओं का लंबवत रूप से घटाव").
   Added 2026-12-07; v2 the same day. ISOLATED: appended after patch_HTO*.js; reuses HTO (the blue hundred, split3, the
   + buttons' look) and the kit (PVK, K.mcq).

   THE PICTURE (v3, user 2026-12-07: "remove the two rows and keep only the first row … removed will be grayish"):
   ONE table with ONE row — the सैकड़ा | दहाई | इकाई head over the blocks of the first number — and the written sum
   beside it (the first number, "−" the second, the line, the answer boxes). The blocks are taken away FROM THAT ROW and
   stay there grey; the coloured blocks left are the answer. (The stacked first number / second number / answer rows
   are the ADDITION picture.) No horizontal "a − b = ?" anywhere.

   THE PROCESS (v2, user 2026-12-07: "follow the two G2 subtraction games, File6 / File7, for 3 digits"):
     1 the first number is BUILT in the row with the + buttons (चटाई / डंडा / घन), सैकड़ा first — Swiftee's hand
       (tutorial), the child (later), or it is already there (practice);
     2 the second number is written below it ("… में एक सैकड़ा, पाँच दहाई और दो इकाई हैं" — its digits light);
     3 column by column, इकाई first: when there are too few ("दो इकाई में से छह इकाई नहीं घटाई जा सकतीं") ONE block of
       the next column is brought into this column and broken ("तो हम एक दहाई को यहाँ लाएँगे और इसको तोड़ेंगे") — a rod
       into ten cubes, a hundred into ten rods, ringed; the written sum records it (5̸ 4, 2̸ 12);
       then the blocks are taken away ONE BY ONE (each turns grey where it stands; the take-away stops at the second
       number's digit), and the coloured blocks left are counted (they pulse; the tutorial writes the digit);
     4 the answer: the tutorial says it ("… हमें मिले, दो सैकड़े, दो दहाई और छह इकाई, यानी दो सौ छब्बीस"); guided
       pages: three cards (help: recount → the columns named → the right card lit); practice: typed into the written
       answer boxes, इकाई first (help: recount → the columns named → only the right key).

     HTO_VSUB  data { a, b, mode: "tut" | "guided" | "practice", build: "hand" | "child" | false, hand: [columns the
               hand takes away in a tutorial; the rest are the child's], count (each block taken is counted aloud,
               count_clips vo_num_*), answer ("mcq" | "type"), options, story, tint, bg, cues: { digits, sub, total } }
               audio — tut: head?, intro, digits, build_h/t/o, built, sub, per column k: cant_k + open_k + now_k (where
               it must borrow), rm_k, left_k; total, rule? · guided: prompt, build?, build_k?, built?, sub, regroup_k +
               opened_k + now_k, rm_k | zero_k, left_k?, ask, recount, h2, reveal, correct, correct_late ·
               practice: intro, order, go_k, need_k, lent_k, nope, none, ask_type, recount, h2, keys, great, end ·
               shared idle lines idle_build_k, idle_rm_k, idle_open_k
     HTO_VMENTAL  practice, the end: NUMBERS ONLY (the abstract stage, File6/File7's MENTAL_SUB, written vertically):
               the written sum with the place words over it, three cards beside it. Help: 1 "पहले इकाई घटाइए, फिर दहाई,
               फिर सैकड़ा" (the columns light), 2 the exchanges appear in the written sum + the columns left are named,
               3 the right card lit. data { a, b, options, story, tint }. audio: intro?, prompt, order, h2, reveal,
               correct, correct_late, end?
     HTO_VFIX  ConGov pathway 3: the finished blocks (one row, the taken ones grey) beside a wrong written answer; the child taps the digits
               that do not match and writes them right. data { a, b, wrong }.
   ============================================================================================ */
const HTOS = (function(){
  const K = PVK, { px, add, setXY, glide, pop } = K, KINDS = HTO.KINDS, WORD = HTO.WORD;
  const LEFT = { o: "t", t: "h" }, RIGHT = { t: "o", h: "t" };
  const split = HTO.split3;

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
    return { a, b, A, B, R: split(a - b), steps, step: k => steps.find(s => s.k === k), bDigits: String(b).length };
  }

  /* the table's measures for a row height r (all in stage px): ONE row of blocks under the head */
  function geom(P, r, head){
    const rH = Math.round(r * .74), rW = rH / K.ROD.ar, fW = rH / HTO.FLAT.ar;
    const g = Math.max(4, Math.round(r * .07)), pad = Math.round(r * .14);
    /* the ones stand in rows of five: an opened ten adds two full rows, so a column of up to 19 needs four */
    const capO = Math.max(1, P.A.o, P.step("o").top), oRows = Math.max(2, Math.ceil(capO / 5));
    const G = Math.max(9, Math.round(Math.min(rW * 1.5, (r * .86 - 2 * g) / (oRows * K.CUBE.ar + (oRows - 1) * .45)))), cH = G * K.CUBE.ar;
    const capH = Math.max(1, P.A.h), capT = Math.max(1, P.A.t, P.step("t").top);
    const cg = Math.max(4, Math.round(G * .45)), rg = Math.max(3, Math.round(rW * (capT > 9 ? .32 : .55)));
    const colW = { h: capH * fW + (capH - 1) * g + 2 * pad, t: capT * rW + (capT - 1) * rg + 2 * pad, o: 5 * G + 4 * cg + 2 * pad };
    const minW = Math.round(head * 2.7);
    KINDS.forEach(k => colW[k] = Math.round(Math.max(colW[k], minW)));
    return { r, head, rH, rW, fW, g, pad, G, cH, cg, rg, colW, W: colW.h + colW.t + colW.o, H: head + r };
  }
  /* the largest row height whose table fits w x h */
  function fit(P, w, h, head, rMax){
    for(let r = rMax || 130; r > 50; r -= 2){ const m = geom(P, r, head); if(m.W <= w && m.H <= h) return m; }
    return geom(P, 50, head);
  }
  /* the written sum's measures for a digit size F: line pitch, its height (with room for the exchange marks over the
     first number), its width with the gap before it */
  const sumOf = F =>{ const bh = 1.4 * F, pitch = bh + Math.max(14, .3 * F);
    return { F, bh, pitch, gap: Math.max(44, F * 1.4), up: pitch + bh / 2 + .95 * F, down: pitch + bh / 2, W: 3.52 * F + 8 }; };
  /* the table and the written sum beside it, as one: the sum's middle line level with the row's middle; the largest row
     for which the pair fits the band (b: x0 x1 y0 y1), centred in it. -> { M, F, tx, ty, wx, ys } */
  function layout(P, b, head, rMax, Fmax){
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    let S = sumOf(Fmax); while(S.F > 30 && S.up + S.down > bh) S = sumOf(S.F - 2);
    const box = m =>{ const c = m.head + m.r / 2; return { top: Math.min(0, c - S.up), bot: Math.max(m.H, c + S.down), c }; };
    let M = null;
    for(let r = rMax; r >= 50; r -= 2){ const m = geom(P, r, head), q = box(m);
      if(m.W + S.gap + S.W <= bw && q.bot - q.top <= bh){ M = m; break; } }
    if(!M) M = geom(P, 50, head);
    const q = box(M), tx = b.x0 + (bw - M.W - S.gap - S.W) / 2, ty = b.y0 + (bh - (q.bot - q.top)) / 2 - q.top, c = ty + q.c;
    return { M, F: S.F, tx, ty, wx: tx + M.W + S.gap, ys: [c - S.pitch, c, c + S.pitch] };
  }

  /* ---- the table: the head, ONE row of blocks ---- */
  function table(sc, P, x, y, M){
    const { r, head, colW } = M, W = M.W, H = M.H;
    const colX = { h: x, t: x + colW.h, o: x + colW.h + colW.t };
    const el = add(sc, "div", "pv-table pv-vt pvs-vt", "width:" + px(W) + ";height:" + px(H));
    const fs = Math.round(head * .56);
    el.innerHTML = KINDS.map(k => '<div class="pvh-th pvh-th-' + k + '" style="left:' + px(colX[k] - x) + ';width:' + px(colW[k]) + ';height:' + px(head) +
        ';font-size:' + px(fs) + '">' + WORD[k] + '</div>').join("") +
      '<i class="pv-vt-row pv-vt-r0" style="top:' + px(head) + ';height:' + px(r) + '"></i>' +
      KINDS.map(k => '<i class="pvh-col pvh-col-' + k + '" style="left:' + px(colX[k] - x) + ';width:' + px(colW[k]) + ';top:' + px(head) + ';bottom:0"></i>').join("") +
      '<i class="pvh-div" style="left:' + px(colW.h - 1.5) + ';top:0;bottom:0"></i><i class="pvh-div" style="left:' + px(colW.h + colW.t - 1.5) + ';top:0;bottom:0"></i>';
    setXY(el, x, y);
    const T = Object.assign({ sc, el, x, y, colX, rows: [{ i: 0, y: y + head, list: { h: [], t: [], o: [] } }] }, M);
    T.cx = k => colX[k] + colW[k] / 2;
    T.mid = ()=> T.rows[0].y + r / 2;
    const size = k => k === "h" ? { w: M.fW, h: M.rH } : k === "t" ? { w: M.rW, h: M.rH } : { w: M.G, h: M.cH };
    T.size = size;
    T.slot = (i, k, j, n)=>{ const R = T.rows[0], s = size(k);
      if(k === "o"){ const rows = Math.ceil(n / 5), row = Math.floor(j / 5), c = Math.min(5, n - row * 5), gw = c * M.G + (c - 1) * M.cg,
          gh = rows * M.cH + (rows - 1) * M.cg;
        return { x: colX.o + (colW.o - gw) / 2 + (j % 5) * (M.G + M.cg), y: R.y + (r - gh) / 2 + row * (M.cH + M.cg) }; }
      const gap = k === "h" ? M.g : M.rg, gw = n * s.w + (n - 1) * gap;
      return { x: colX[k] + (colW[k] - gw) / 2 + j * (s.w + gap), y: R.y + (r - s.h) / 2 }; };
    T.blk = (k, bx, by)=>{ const s = size(k), e = add(sc, "img", "pv-blk pvh-blk pvh-" + k + " pvs-blk");
      e.src = k === "h" ? HTO.FLAT.src : k === "t" ? K.ROD.src : K.CUBE.src; e.alt = ""; e.draggable = false;
      e.style.width = px(s.w); e.style.height = px(s.h); e._kind = k; e._w = s.w; e._h = s.h; setXY(e, bx, by); return e; };
    T.relayout = (i, k, ms)=>{ const L = T.rows[0].list[k];
      L.forEach((b, j)=>{ const p = T.slot(0, k, j, L.length); ms ? glide(b, p, ms, false) : setXY(b, p.x, p.y); }); };
    /* the coloured (not taken) blocks of column k; all blocks; the taken (grey) ones */
    T.live = (i, k)=> T.rows[0].list[k].filter(b => !b._gone);
    T.all = ()=> KINDS.flatMap(k => T.rows[0].list[k]);
    T.taken = ()=> T.all().filter(b => b._gone);
    /* the row's blocks, one kind after the other, each dropping into its place */
    T.fill = async (i, n, step)=>{ const D = split(n);
      for(const k of KINDS) for(let j = 0; j < D[k]; j++){ const L = T.rows[0].list[k], b = T.blk(k, 0, 0); L.push(b); T.relayout(0, k, 0);
        if(step){ pop(b); K.knock(); await K.wait(step); } } };
    /* BUILD: one block from a + button (from: its centre) into the row: it flies to the column's end, the others make room */
    T.addFrom = (i, k, from)=>{ const L = T.rows[0].list[k], s = size(k), b = T.blk(k, from.x - s.w / 2, from.y - s.h / 2);
      b.style.zIndex = 30; L.push(b);
      L.forEach((x, j)=>{ const p = T.slot(0, k, j, L.length); if(x === b) glide(x, p, 430, true).then(()=>{ x.style.zIndex = ""; K.knock(); }); else glide(x, p, 300, false); });
      return b; };
    /* the state after the exchanges and the take-away, at once (HTO_VFIX shows the finished model) */
    T.finished = ()=>{
      const R0 = T.rows[0];
      P.steps.forEach(st =>{ if(st.lend){ const L = R0.list[st.from]; L.pop().remove(); const ten = []; for(let j = 0; j < 10; j++) ten.push(T.blk(st.k, 0, 0)); R0.list[st.k] = ten.concat(R0.list[st.k]); } });
      KINDS.forEach(k =>{ T.relayout(0, k, 0); const L = T.live(0, k); for(let j = 0; j < P.B[k]; j++){ const b = L[L.length - 1 - j]; b._gone = true; b.classList.add("pv-taken"); } });
    };
    T.light = (k, on)=>{ const h = el.querySelector(".pvh-th-" + k), c = el.querySelector(".pvh-col-" + k); if(h) h.classList.toggle("hl", on !== false); if(c) c.classList.toggle("hl", on !== false); };
    T.amber = k =>{ const c = el.querySelector(".pvh-col-" + k); if(c){ c.classList.remove("pvs-amber"); void c.offsetWidth; c.classList.add("pvs-amber"); setTimeout(()=> c.classList.remove("pvs-amber"), 900); }
      T.live(0, k).forEach(b => K.shake(b, 6)); };
    T.beat = (i, k, step)=> K.beat(T.live(0, k), step == null ? 110 : step);
    /* the dashed ring round an opened ten (File7: the ten cubes of a broken rod stay together, ringed) */
    T.ring = (k, on)=>{ T._ring = T._ring || {};
      if(T._ring[k]){ T._ring[k].remove(); delete T._ring[k]; }
      if(on === false) return;
      const all = T.rows[0].list[k], n = all.length; if(n < 10) return;
      const s = size(k), ps = all.slice(0, 10).map((b, j)=> T.slot(0, k, j, n)), m = 5;
      const x0 = Math.min(...ps.map(p => p.x)) - m, y0 = Math.min(...ps.map(p => p.y)) - m;
      const x1 = Math.max(...ps.map(p => p.x)) + s.w + m, y1 = Math.max(...ps.map(p => p.y)) + s.h + m;
      const e = add(sc, "i", "pvs-ring", "width:" + px(x1 - x0) + ";height:" + px(y1 - y0)); setXY(e, x0, y0); pop(e); T._ring[k] = e; };
    /* REGROUP, in two beats (File7: "तो हम 1 दहाई को यहाँ लाएँगे | और इसको तोड़ेंगे"): bring — the last block of column
       `from` slides into the column on its right; split — it breaks there into ten of that column's kind (a rod -> ten
       cubes, a hundred -> ten rods), which take their places FIRST in the column, ringed */
    T.bring = async from =>{
      const to = RIGHT[from], R0 = T.rows[0], L = R0.list[from], b = L.filter(x => !x._gone).pop();
      if(!b) return null;
      L.splice(L.indexOf(b), 1); T.relayout(0, from, 320);
      b.classList.remove("pulse"); b.style.zIndex = 30; try{ PVSFX.move(); }catch(e){}
      await glide(b, { x: T.cx(to) - b._w / 2, y: b._y }, 640, true);
      K.knock(); T.lane = b; return b;
    };
    T.split = async from =>{
      const to = RIGHT[from], b = T.lane; if(!b) return; T.lane = null;
      const R0 = T.rows[0], s = size(to), ten = [];
      for(let j = 0; j < 10; j++){
        const p = to === "o" ? { x: b._x + (b._w - s.w) / 2, y: b._y + b._h - s.h - j * (b._h - s.h) / 9 }
                             : { x: b._x + j * (b._w - s.w) / 9, y: b._y };
        const e = T.blk(to, p.x, p.y); e.style.zIndex = 31; ten.push(e); }
      try{ K.sparkles({ sc }, b._x + b._w / 2, b._y + b._h / 2, 10); }catch(e){}
      b.remove(); ten.forEach(e => pop(e)); try{ PVSFX.magic(); }catch(e){}
      await K.wait(420);
      R0.list[to] = ten.concat(R0.list[to]); T.relayout(0, to, 520);
      await K.wait(580); ten.forEach(e => e.style.zIndex = "");
      T.ring(to, true);
    };
    T.open = async from =>{ if(await T.bring(from)){ await K.wait(200); await T.split(from); } };
    /* TAKE AWAY one block: it turns grey where it stands (the G2 games) */
    T.takeOne = (k, b)=>{ gone(sc, b); };
    /* the block of column k nearest to a tap (a tap anywhere in the cell takes one - the rods are thin); none: the last */
    T.pick = (k, ev)=>{ const L = T.live(0, k); if(!L.length) return null;
      if(ev && (ev.clientX || ev.clientY)){
        const R = sc.getBoundingClientRect(), kk = R.width / (sc.offsetWidth || 1) || 1, x = (ev.clientX - R.left) / kk, y = (ev.clientY - R.top) / kk;
        let best = null, bd = Infinity;
        L.forEach(b =>{ const dx = b._x + b._w / 2 - x, dy = b._y + b._h / 2 - y, dd = dx * dx + dy * dy; if(dd < bd){ bd = dd; best = b; } });
        if(best) return best; }
      return L[L.length - 1]; };
    /* what is left of column k: the coloured blocks pulse one after another (they are the answer's digit) */
    T.left = async k =>{ T.ring(k, false); const L = T.live(0, k); if(!L.length) return;
      K.beat(L, k === "o" ? 70 : 110); try{ PVSFX.appear(); }catch(e){}
      await K.wait(Math.min(900, 250 + L.length * (k === "o" ? 70 : 110))); };
    /* a transparent tap target over column k of the row */
    T.hit = k =>{ const e = add(sc, "div", "pvs-hit pvs-hit-" + k, "width:" + px(colW[k] - 8) + ";height:" + px(r - 8));
      setXY(e, colX[k] + 4, T.rows[0].y + 4); return e; };
    return T;
  }
  /* the kit's take-away look for any kind (its own takeAway draws a flat as a cube): a bright copy swells and fades, the
     sparkles fly, the block stays as a grey copy */
  function gone(sc, b){
    b._gone = true; b.classList.remove("pulse"); try{ PVSFX.magic(); }catch(e){}
    if(!K.reduce()){
      const f = add(sc, "img", "pv-blk pvs-fly"); f.src = b.src; f.alt = ""; f.style.width = px(b._w); f.style.height = px(b._h); setXY(f, b._x, b._y);
      f.animate([{ scale: "1", opacity: 1, filter: "brightness(1)" }, { scale: "1.3", opacity: .95, filter: "brightness(1.7)", offset: .35 },
                 { scale: "1.55", opacity: 0, filter: "brightness(2)" }], { duration: 480, easing: "ease-out" }).onfinish = ()=> f.remove();
      try{ K.sparkles({ sc }, b._x + b._w / 2, b._y + b._h / 2, b._kind === "o" ? 5 : 8); }catch(e){}
    }
    b.classList.add("pv-taken");
  }

  /* ---- the written sum: the first number (digit boxes; an exchange puts the new value over a digit and strikes the old),
     "−" the second number, the line, the answer boxes. o: { x (left edge of the digit boxes), ys: [y of the three lines'
     middles], F (font size), heads (the place words over the columns, when there are no blocks) } ---- */
  function written(sc, P, o){
    const F = o.F, bw = 1.08 * F, gap = .14 * F, bh = 1.4 * F, W = 3 * bw + 2 * gap;
    const xs = { h: o.x, t: o.x + bw + gap, o: o.x + 2 * (bw + gap) };
    const mk = (digits, cls, q)=>{ const e = add(sc, "div", "pv-vc pvs-vc " + cls, "font-size:" + px(F) + ";height:" + px(bh) + ";width:" + px(W) + ";gap:" + px(gap));
      e.innerHTML = KINDS.map((k, i)=> '<span class="pv-d pvs-d pvs-d' + k + (digits[i] == null ? (q ? " pv-qd" : " pvs-blank") : "") + '">' +
        (digits[i] == null ? (q ? "?" : "") : '<b class="pvs-v">' + digits[i] + '</b>') + '</span>').join("");
      return e; };
    const dA = String(P.a).split(""), dB = String(P.b).padStart(3, " ").split("").map(c => c === " " ? null : c);
    const Wr = { F, bw, bh, x: o.x, W, xs,
      a: mk(dA, "pvs-a"), b: mk(dB, "pvs-b"), q: mk([null, null, null], "pvs-q", true) };
    Wr.minus = add(sc, "div", "pv-op pvs-minus", "font-size:" + px(F * 1.1)); Wr.minus.textContent = "−";
    Wr.line = add(sc, "i", "pv-vc-line pvs-wline", "width:" + px(W + F * 1.3));
    setXY(Wr.a, o.x, o.ys[0] - bh / 2); setXY(Wr.b, o.x, o.ys[1] - bh / 2); setXY(Wr.q, o.x, o.ys[2] - bh / 2);
    setXY(Wr.minus, o.x - F * 1.05, o.ys[1] - F * .62);
    setXY(Wr.line, o.x - F * 1.2, (o.ys[1] + o.ys[2]) / 2 - 3);
    if(o.heads){ Wr.heads = add(sc, "div", "pvs-heads", "width:" + px(W) + ";gap:" + px(gap));
      Wr.heads.innerHTML = KINDS.map(k => '<span class="pvh-th-' + k + '" style="width:' + px(bw) + ';font-size:' + px(Math.max(15, F * .3)) + '">' + WORD[k] + '</span>').join("");
      setXY(Wr.heads, o.x, o.ys[0] - bh / 2 - F * 2.05); }   // (room under the heads for a twice-changed digit's two marks)
    const box = (row, k)=> Wr[row].querySelector(".pvs-d" + k);
    Wr.box = box; Wr.ans = k => box("q", k); Wr.aBox = k => box("a", k);
    Wr.all = ()=> [Wr.a, Wr.b, Wr.q, Wr.minus, Wr.line].concat(Wr.heads ? [Wr.heads] : []);
    /* an exchange: the lender's shown value is struck and its new one goes above it; so is the borrower's */
    Wr.mark = (k, v)=>{ const d = box("a", k); let ex = d.querySelector(".pvs-ex");
      const cur = ex ? ex.lastElementChild : d.querySelector(".pvs-v"); if(cur) cur.classList.add("pvs-x");
      if(!ex){ ex = document.createElement("span"); ex.className = "pvs-ex"; d.appendChild(ex); }
      const n = document.createElement("b"); n.textContent = String(v); ex.appendChild(n); pop(ex); };
    Wr.exchange = st =>{ if(st._ex) return; st._ex = true; Wr.mark(st.from, st.fromTop); setTimeout(()=> Wr.mark(st.k, st.top), 260); try{ PVSFX.appear(); }catch(e){} };
    Wr.light = (k, on)=> ["a", "b", "q"].forEach(r =>{ const d = box(r, k); if(d) d.classList.toggle("pvs-on", on !== false); });
    Wr.amber = k =>{ ["a", "b"].forEach(r =>{ const d = box(r, k); if(!d) return; d.classList.remove("pvs-amb"); void d.offsetWidth; d.classList.add("pvs-amb"); setTimeout(()=> d.classList.remove("pvs-amb"), 900); }); };
    Wr.cur = (k, on)=>{ const d = Wr.ans(k); d.classList.toggle("pvs-cur", on !== false); if(d.classList.contains("pv-qd")) d.innerHTML = on !== false ? '<span class="pv-caret">|</span>' : "?"; };
    Wr.set = (k, v)=>{ const d = Wr.ans(k); d.classList.remove("pv-qd", "pvs-cur", "pvs-wr"); d.classList.add("pv-df"); d.textContent = String(v); pop(d); };
    Wr.show = (k, v, cls)=>{ const d = Wr.ans(k); d.classList.remove("pv-qd"); d.textContent = String(v); if(cls) d.classList.add(cls); };
    /* typing the answer: a digit in a box (not yet checked), a box back to "?" */
    Wr.type = (k, v)=>{ const d = Wr.ans(k); d.classList.remove("pv-qd", "pvs-cur"); d.classList.add("pvs-typed"); d.textContent = String(v); pop(d); };
    Wr.clear = k =>{ const d = Wr.ans(k); d.classList.remove("pv-df", "pvs-cur", "pvs-wr", "pvs-typed"); d.classList.add("pv-qd"); d.textContent = "?"; };
    Wr.flash = (k, v)=>{ const d = Wr.ans(k); d.textContent = String(v); d.classList.add("pvs-wr"); K.shake(d, 7);
      setTimeout(()=>{ if(!d.classList.contains("pv-df")){ d.classList.remove("pvs-wr"); d.innerHTML = d.classList.contains("pvs-cur") ? '<span class="pv-caret">|</span>' : "?"; } }, 750); };
    Wr.say = k =>{ ["a", "b"].forEach(r =>{ const d = box(r, k); if(d){ d.classList.remove("pvs-say"); void d.offsetWidth; d.classList.add("pvs-say"); } }); };
    return Wr;
  }

  /* ---- the digits pad: 1-5 / 6-0, no back key, no tick ---- */
  function keypad(sc, x, y){
    const el = add(sc, "div", "pv-pad pv-pad-3 pv-pad-digits pvs-pad pv-hide"), keys = {};
    "1234567890".split("").forEach(dg =>{ const b = add(el, "button", "pv-key"); b.type = "button"; b.textContent = dg; b._k = dg; keys[dg] = b; });
    setXY(el, x, y);
    return { el, keys,
      reset(){ Object.values(keys).forEach(b => b.classList.remove("locked", "hint-on")); },
      only(dg){ Object.values(keys).forEach(b =>{ b.classList.add("locked"); b.classList.remove("hint-on"); }); keys[dg].classList.remove("locked"); keys[dg].classList.add("hint-on"); },
      open(on){ el.classList.toggle("pv-hide", on === false); },
      on(fn){ Object.values(keys).forEach(b => b.onclick = ()=> fn(b._k, b)); } };
  }

  /* ---- BUILD: the three + buttons (S05's look - .pvh-src - a flat, a rod, a cube), centred at cx under the table ---- */
  function bar(sc, cx, y){
    const el = add(sc, "div", "pvh-srcs pvs-srcs pv-hide"), btn = {};
    KINDS.forEach(k =>{ const b = add(el, "button", "pvh-src pvh-src-" + k + " off"); b.type = "button"; b._k = k;
      b.innerHTML = '<img alt="" src="' + (k === "h" ? HTO.FLAT.src : k === "t" ? K.ROD.src : K.CUBE.src) + '"><span class="pv-plus">+</span>';
      b.setAttribute("aria-label", WORD[k]); btn[k] = b; });
    setXY(el, cx, y);
    return { el, btn, plus: k => btn[k].querySelector(".pv-plus"), img: k => btn[k].querySelector("img"),
      show(){ K.show(el); }, fade(){ el.classList.add("pv-gone"); setTimeout(()=> el.remove(), 500); } };
  }

  /* ---- the Sky City robot of the practice (the Power Blocks robot, smaller) ---- */
  function robot(sc, x, y, scale, tint){
    const box = add(sc, "div", "pvs-robot", "width:" + px(400 * scale) + ";height:" + px(520 * scale));
    const r = add(box, "div", "pvw-robot pvs-robot-in", "left:0;top:0;scale:" + scale + ";transform-origin:0 0");
    r.innerHTML = typeof HTO_ROBOT_SVG === "function" ? HTO_ROBOT_SVG(tint || "#7C5CFF") : "";
    setXY(box, x, y);
    return { box, r, cx: x + 200 * scale, cy: y + 290 * scale };
  }

  return { LEFT, RIGHT, plan, geom, fit, layout, table, gone, written, keypad, bar, robot };
})();

PVModules.HTO_VSUB = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), P = HTOS.plan(d.a, d.b), KINDS = HTO.KINDS;
    const tut = !!host.closest(".tut-card");
    const mode = d.mode || (slide.phase === "tutorial" ? "tut" : slide.phase === "guided" ? "guided" : "practice");
    const build = d.build || false, story = !!d.story, hands = d.hand || [], CU = d.cues || {};
    const answer = mode === "tut" ? "say" : (d.answer || (mode === "guided" ? "mcq" : "type"));
    state.ownsAudio = true; state.locked = false; setNavActive(false); pvReplay(C);
    if(mode === "tut") setSwMood("teach"); else { $("navBtn").style.display = "none"; setSwMood("point"); }
    const sayIf = role => C.has(role) ? C.say(role) : Promise.resolve();
    const cueIf = (role, cues)=> C.has(role) ? C.cue(role, cues) : Promise.resolve().then(()=> cues.forEach(c =>{ try{ c[1](); }catch(e){ console.error(e); } }));
    const safe = p => Promise.resolve(p).catch(e =>{ if(e !== C.STOP) console.error(e); });

    /* ---------- the layout: the table + the written sum; under the table the + buttons (build) or the cards (mcq) ---------- */
    const low = !!build || answer === "mcq";
    const band = tut ? { x0: 136, x1: 1084, y0: 198, y1: build ? 512 : 600 }
                     : { x0: story ? 196 : 44, x1: 1306, y0: 150, y1: low ? 466 : answer === "type" ? 500 : 560 };
    const head = tut ? 34 : 40, L = HTOS.layout(P, band, head, tut ? 150 : 176, tut ? 44 : 52), M = L.M;
    const T = HTOS.table(sc, P, L.tx, L.ty, M);
    const W = HTOS.written(sc, P, { x: L.wx, ys: L.ys, F: L.F });
    const under = Math.max(T.y + M.H, L.ys[2] + W.bh / 2);
    const S = build ? HTOS.bar(sc, T.x + M.W / 2, T.y + M.H + 12) : null;
    let pad = null;
    if(answer === "type"){ pad = HTOS.keypad(sc, 0, 0); const pw = 5 * 64 + 4 * 10 + 30;
      const pX = Math.min(1333 - pw - 12, Math.max(W.x - 40, W.x + W.W / 2 - pw / 2)), pY = Math.min(584, L.ys[2] + W.bh / 2 + 18);
      K.setXY(pad.el, pX, pX < T.x + M.W ? Math.max(pY, Math.min(596, T.y + M.H + 10)) : pY); }
    const bot = story ? HTOS.robot(sc, 8, 492, .4, d.tint) : null;
    [T.el].concat(W.all()).forEach(e => e.classList.add("pv-hide"));
    const showWritten = row =>{ K.show(W[row]); if(row === "b") K.show(W.minus); };
    const showRest = ()=>{ K.show(W.line); K.show(W.q); };
    const H = K.hand(sc);

    let wrongs = 0;
    const miss = async ()=>{ wrongs++; C.late = true;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrongs, score: 0 }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
      try{ sfxWrongSoft(); }catch(e){} setSwMood("tryagain"); await C.wait(450); setSwMood("hint"); };
    /* a VO line that names the three places: each column (written digits + table head) lights as it is said */
    const placeCues = at => [[at[0], ()=>{ T.light("h"); W.say("h"); }], [at[1], ()=>{ T.light("h", false); T.light("t"); W.say("t"); }],
                             [at[2], ()=>{ T.light("t", false); T.light("o"); W.say("o"); }], [Math.min(1, at[2] + .14), ()=> T.light("o", false)]];

    /* ---------- BUILD ---------- */
    /* Swiftee's hand presses each + as many times as the digit (the hand goes to the + once, then presses on) */
    async function handBuild(){
      for(const k of KINDS){ if(!P.A[k]) continue;
        S.btn[k].classList.remove("off"); S.btn[k].classList.add("pulse"); T.light(k);
        let pressing = null;
        await C.cue("build_" + k, [[.2, ()=>{ pressing = (async ()=>{
          for(let j = 0; j < P.A[k]; j++){
            if(j === 0) await H.tap(K.centre(S.plus(k), sc));
            else { H.el.classList.add("press"); await K.wait(120); H.el.classList.remove("press"); await K.wait(80); }
            C.guard(); try{ PVSFX.tap(); }catch(e){}
            T.addFrom(0, k, K.centre(S.img(k), sc)); await K.wait(160); }
          await K.wait(300); })(); }]]);
        if(pressing) await pressing; C.guard();
        S.btn[k].classList.remove("pulse"); S.btn[k].classList.add("off", "pv-done"); T.light(k, false);
      }
      H.off();
    }
    /* the child presses the + buttons: the column to do pulses (सैकड़ा first), the others are off; its own line first
       (build_k, when the card has one); the hand on the + to press; idle: idle_build_k */
    function childBuild(){
      return new Promise(res =>{
        const cnt = k => T.rows[0].list[k].length, next = ()=> KINDS.find(k => cnt(k) < P.A[k]) || null;
        let fin = false, busy = false, idleT = 0, handT = 0;
        const said = {};
        HTO.waiting(C, ()=> !fin, ()=> busy);
        const sync = ()=>{ const nx = next(); KINDS.forEach(k =>{ const full = cnt(k) >= P.A[k];
          S.btn[k].classList.toggle("off", full || k !== nx); S.btn[k].classList.toggle("pv-done", full); S.btn[k].classList.toggle("pulse", k === nx); T.light(k, k === nx); }); };
        const handOn = ()=>{ if(!C.alive() || fin || busy) return; const k = next(); if(k) placeNudge(S.plus(k)); };
        const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return; const k = next(); if(!k) return;
            handOn(); busy = true; sayIf("idle_build_" + k).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
        const step = async ()=>{ const k = next(); if(!k) return; sync();
          if(!said[k] && C.has("build_" + k)){ said[k] = true; busy = true; stopNudge(); await C.say("build_" + k); busy = false; }
          arm(); clearTimeout(handT); handT = setTimeout(handOn, 350); };
        KINDS.forEach(k => S.btn[k].onclick = ()=>{
          if(!C.alive() || fin || busy || k !== next()) return;
          stopNudge(); clearTimeout(handT); try{ PVSFX.tap(); }catch(e){}
          T.addFrom(0, k, K.centre(S.img(k), sc));
          GameBus.emit("pv_block_added", { slide_id: slide.id, kind: k, count: cnt(k) });
          sync(); arm();
          if(!next()){ fin = true; clearTimeout(idleT); KINDS.forEach(x => T.light(x, false)); setTimeout(res, 560); return; }
          if(next() !== k) safe(step()); else handT = setTimeout(handOn, 1500);
        });
        safe(step());
      });
    }

    /* ---------- REGROUP ---------- */
    /* the child brings the lender: the next column's blocks pulse; a tap there brings one over and breaks it.
       Idle: the hand on a block there + idle_open_k */
    function childOpen(st){
      return new Promise(res =>{
        const hit = T.hit(st.from), lenders = ()=> T.live(0, st.from);
        let fin = false, busy = false, idleT = 0;
        HTO.waiting(C, ()=> !fin, ()=> busy);
        hit.classList.add("lend"); lenders().forEach(b => b.classList.add("pulse"));
        const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
            const b = lenders().slice(-1)[0]; if(b) placeNudge(b);
            busy = true; sayIf("idle_open_" + st.k).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
        hit.onclick = ()=>{ if(!C.alive() || fin || busy) return; fin = true; clearTimeout(idleT); stopNudge(); try{ PVSFX.tap(); }catch(e){}
          hit.remove(); lenders().forEach(b => b.classList.remove("pulse"));
          safe((async ()=>{ await T.open(st.from); C.guard(); W.exchange(st); await C.wait(420);
            GameBus.emit("hto_regroup", { slide_id: slide.id, from: st.from, to: st.k }); res(); })()); };
        arm();
      });
    }

    /* ---------- TAKE AWAY ---------- */
    /* Swiftee's hand takes the blocks away one by one, the last first, counting aloud (File6 T2) */
    async function handRemove(st){
      for(let j = 0; j < st.bot; j++){ const Lv = T.live(0, st.k), b = Lv[Lv.length - 1]; if(!b) break;
        await H.tap(K.centre(b, sc)); C.guard(); T.takeOne(st.k, b);
        GameBus.emit("pv_block_removed", { slide_id: slide.id, kind: st.k, count: j + 1 });
        if(d.count) await C.sayNum(j + 1); else await C.wait(380); }
      H.off(); await C.wait(250);
    }
    /* the child takes st.bot blocks away from the column, one tap = one block (a tap anywhere in the cell takes the
       block nearest to it). opt.count: each one counted aloud (the next tap waits for it). opt.self (practice): a needed
       exchange is the child's to see - a take-away tried first is caught ("need_k", the next column's blocks pulse), a
       tap on the next column brings one over (or "nope" when none is needed). Idle: the hand on a block + idle_rm_k. */
    function removeCol(st, opt){
      return new Promise(res =>{
        const k = st.k, hit = T.hit(k), hitL = opt.self && st.from ? T.hit(st.from) : null;
        let taken = 0, lent = !(opt.self && st.lend), fin = false, busy = false, idleT = 0;
        let reask = "idle_rm_" + k, nudgeAt = ()=> T.live(0, k).slice(-1)[0];
        const lenders = ()=> st.from ? T.live(0, st.from) : [];
        HTO.waiting(C, ()=> !fin, ()=> busy);
        hit.classList.add("want");
        const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
            const at = nudgeAt(); if(at) placeNudge(at);
            busy = true; Promise.resolve(sayIf(reask)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
        const quiet = ()=>{ clearTimeout(idleT); stopNudge(); };
        const done = ()=>{ fin = true; quiet(); hit.remove(); if(hitL) hitL.remove(); lenders().forEach(b => b.classList.remove("pulse")); res(); };
        hit.onclick = ev => safe((async ()=>{
          if(!C.alive() || fin || busy) return;
          quiet();
          if(!lent){                                                   // (practice) the top is too few: bring one over first
            busy = true; try{ PVSFX.tap(); }catch(e){} await miss(); T.amber(k); W.amber(k);
            if(hitL) hitL.classList.add("lend"); lenders().forEach(b => b.classList.add("pulse"));
            reask = "need_" + k; nudgeAt = ()=> lenders().slice(-1)[0];
            await sayIf("need_" + k); setSwMood("point"); busy = false; arm(); return; }
          const b = T.pick(k, ev); if(!b) return;
          T.takeOne(k, b); taken++;
          GameBus.emit("pv_block_removed", { slide_id: slide.id, kind: k, count: taken });
          if(opt.count){ busy = true; await C.sayNum(taken); busy = false; }
          if(taken >= st.bot){ busy = true; await C.wait(320); done(); return; }
          arm();
        })());
        if(hitL) hitL.onclick = ()=> safe((async ()=>{
          if(!C.alive() || fin || busy) return;
          quiet(); try{ PVSFX.tap(); }catch(e){}
          if(lent){ busy = true; await sayIf(taken || !st.lend ? "nope" : "idle_rm_" + k); busy = false; arm(); return; }
          busy = true; lent = true; hitL.classList.remove("lend"); lenders().forEach(b => b.classList.remove("pulse"));
          await T.open(st.from); C.guard(); W.exchange(st); await C.wait(420);
          GameBus.emit("hto_regroup", { slide_id: slide.id, from: st.from, to: k });
          await sayIf("lent_" + k);
          reask = "idle_rm_" + k; nudgeAt = ()=> T.live(0, k).slice(-1)[0];
          setSwMood("point"); busy = false; arm(); })());
        if(opt.handNow) setTimeout(()=>{ if(!fin && !busy && C.alive()){ const at = nudgeAt(); if(at) placeNudge(at); } }, 300);
        arm();
      });
    }

    /* ---------- ONE COLUMN: (regroup) -> take away -> what is left (the coloured blocks) ---------- */
    async function column(st){
      const k = st.k;
      T.light(k); W.light(k);
      if(st.lend && mode !== "practice"){
        if(mode === "tut"){
          await C.cue("cant_" + k, [[.45, ()=>{ T.amber(k); W.amber(k); }]]);
          const lb = T.live(0, st.from).slice(-1)[0];
          if(lb){ await H.tap(K.centre(lb, sc)); C.guard(); }
          let bringing = null, opening = null;
          await C.cue("open_" + k, [[.08, ()=>{ H.off(); bringing = T.bring(st.from); }],
                                    [.5, ()=>{ opening = Promise.resolve(bringing).then(()=> C.alive() && T.split(st.from)).then(()=>{ if(C.alive()) W.exchange(st); }); }]]);
          await bringing; await opening; C.guard();
          if(T.lane) await T.split(st.from);
          W.exchange(st);
          GameBus.emit("hto_regroup", { slide_id: slide.id, from: st.from, to: k });
        } else {
          await C.cue("regroup_" + k, [[.4, ()=>{ T.amber(k); W.amber(k); }]]);
          await childOpen(st); C.guard();
          await sayIf("opened_" + k);
        }
        await cueIf("now_" + k, [[.3, ()=> T.beat(0, k, 50)]]);
      }
      if(!st.bot){                                                     // nothing below in this column ("शून्य यानी कुछ नहीं")
        await (C.has("zero_" + k) ? C.say("zero_" + k) : sayIf("none"));
      } else if(mode === "tut" && hands.includes(k)){
        await C.say("rm_" + k); await handRemove(st);
      } else {
        await sayIf(mode === "practice" ? "go_" + k : "rm_" + k);
        await removeCol(st, { count: !!d.count, self: mode === "practice", handNow: mode === "tut" });
      }
      C.guard();
      if(mode === "tut"){
        let dn = null;
        await C.cue("left_" + k, [[.35, ()=>{ dn = T.left(k); }], [.82, ()=> W.set(k, st.ans)]]);
        await dn; C.guard();
        if(!W.ans(k).classList.contains("pv-df")) W.set(k, st.ans);
      } else if(C.has("left_" + k)){
        let dn = null; await C.cue("left_" + k, [[.3, ()=>{ dn = T.left(k); }]]); await dn;
      } else await T.left(k);
      C.guard();
      T.light(k, false); W.light(k, false);
      await C.wait(200);
    }

    /* ---------- THE ANSWER ---------- */
    const recount = ()=> C.cue("recount", [[.15, ()=> T.beat(0, "h", 140)], [.42, ()=> T.beat(0, "t", 90)], [.68, ()=> T.beat(0, "o", 70)]]);
    const h2 = ()=>{ const c = CU.h2 || [.5, .66, .82];
      return C.cue("h2", [[c[0], ()=>{ T.light("h"); T.beat(0, "h", 120); }], [c[1], ()=>{ T.light("h", false); T.light("t"); T.beat(0, "t", 80); }],
                          [c[2], ()=>{ T.light("t", false); T.light("o"); T.beat(0, "o", 60); }], [.99, ()=> T.light("o", false)]]).then(()=> KINDS.forEach(k => T.light(k, false))); };
    const fillAnswer = ()=>{ const R = P.R, n = String(P.a - P.b).length; KINDS.forEach((k, i)=>{ if(i >= 3 - n) setTimeout(()=>{ if(C.alive()) W.set(k, R[k]); }, (2 - i) * 150); }); };
    const solved = ()=> GameBus.emit("hto_sub_solved", { slide_id: slide.id, phase: slide.phase, value: true, first_try: wrongs === 0 && !C.late,
      regroups: P.steps.filter(s => s.lend).length, latency_ms: Date.now() - state.slideStart });

    async function finishTut(){
      const c = CU.total || [.5, .64, .76, .9];
      await C.cue("total", [[c[0], ()=>{ T.light("h"); T.beat(0, "h", 120); }], [c[1], ()=>{ T.light("h", false); T.light("t"); T.beat(0, "t", 80); }],
                            [c[2], ()=>{ T.light("t", false); T.light("o"); T.beat(0, "o", 60); }], [c[3], ()=>{ T.light("o", false); W.q.classList.add("pvs-done"); K.pop(W.q); }]]);
      KINDS.forEach(k => T.light(k, false)); W.q.classList.add("pvs-done");
      if(C.has("rule")) await C.say("rule");
      GameBus.emit("hto_sub_demo_done", { slide_id: slide.id, a: d.a, b: d.b });
      setNavActive(true);
    }

    /* guided: three cards under the table (help: recount -> the columns named -> the right card lit) */
    function askMcq(){
      return K.mcq(C, { options: d.options, answer: P.a - P.b, y: under + 22, reask: "ask",
        onReady: Mq =>{ Mq.open(); C.say("ask").then(()=> Mq.ready(), ()=>{}); },
        onRight: async ()=>{ fillAnswer(); W.q.classList.add("pvs-done"); solved(); await C.wait(300); },
        ladder: async (n, Mq)=>{
          if(n === 1){ await recount(); Mq.reask = recount; }
          else if(n === 2){ await h2(); Mq.reask = h2; }
          else { Mq.lock(); await C.say("reveal"); Mq.reask = "reveal"; } } });
    }

    /* practice: the answer typed into the written sum's boxes, इकाई first (the column order); checked when all are in.
       Help: 1 recount (the coloured blocks beat) 2 the columns named (h2) 3 only the right key for each box */
    function askType(){
      return new Promise(res =>{
        const ans = P.a - P.b, n = String(ans).length, ks = ["o", "t", "h"].slice(0, n), R = P.R;
        let idx = 0, typed = {}, fin = false, busy = true, idleT = 0, reask = "ask_type", guide = false, tries = 0;
        HTO.waiting(C, ()=> !fin, ()=> busy);
        const cur = ()=> ks[idx];
        const showCur = ()=>{ ks.forEach(k => W.cur(k, k === cur())); if(guide && cur()) pad.only(String(R[cur()])); };
        const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
            if(cur()) K.repulse(W.ans(cur()));
            busy = true; Promise.resolve(typeof reask === "function" ? reask() : sayIf(reask)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
        pad.on((dg, key)=> safe((async ()=>{
          if(!C.alive() || fin || busy || key.classList.contains("locked") || !cur()) return;
          clearTimeout(idleT); stopNudge(); try{ PVSFX.tap(); }catch(e){}
          const k = cur(); W.type(k, dg); typed[k] = dg; idx++;
          if(idx < ks.length){ showCur(); arm(); return; }
          busy = true; ks.forEach(x => W.cur(x, false));
          const v = +ks.slice().reverse().map(x => typed[x]).join("");
          if(v === ans){ fin = true; pad.open(false); pad.reset(); res(); return; }
          tries++; ks.forEach(x =>{ W.ans(x).classList.add("pvs-wr"); K.shake(W.ans(x), 7); }); await miss();
          await C.wait(450); ks.forEach(x => W.clear(x)); idx = 0; typed = {};
          if(tries === 1){ await recount(); reask = recount; }
          else if(tries === 2){ await h2(); reask = h2; }
          else { guide = true; await sayIf("keys"); reask = "keys"; }
          setSwMood("point"); busy = false; showCur(); arm(); })()));
        pad.open(true); pad.reset(); showCur();
        C.say("ask_type").then(()=>{ busy = false; arm(); }, ()=>{});
      }).then(async ()=>{
        W.q.classList.add("pvs-done");
        recordResult(slide, wrongs === 0);
        solved();
        try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: true, attempt: wrongs + 1, score: wrongs === 0 ? 1 : 0 }); }catch(e){}
        try{ sfxCorrect(); confettiCannon(); }catch(e){} setSwMood("happy");
        if(bot){                                                       // the order goes to the robot: what was taken flies to it
          T.taken().forEach((g, j)=>{ const b = T.blk(g._kind, g._x, g._y); b.style.zIndex = 40;
            setTimeout(()=>{ K.glide(b, { x: bot.cx - b._w / 2, y: bot.cy - b._h / 2 }, 620, true).then(()=> b.classList.add("pv-gone")); }, j * 45); });
          await C.wait(700); bot.r.classList.add("pvw-on");
        }
        if(wrongs === 0) await sayIf("great");
        await sayIf("end");
        if(bot){ bot.r.classList.add("pvw-zoom"); await C.wait(1100); }
        await C.wait(300);
        completeSlide(wrongs === 0);
      });
    }

    /* ---------- the page ---------- */
    K.run(C, async ()=>{
      await C.wait(200);
      if(C.has("head")) await C.say("head");
      /* 1 the first number */
      if(build){
        if(mode !== "tut") await sayIf("prompt");
        await cueIf(mode === "tut" ? "intro" : "build", [[.15, ()=>{ K.show(T.el); S.show(); if(mode !== "tut") showWritten("a"); }]]);
        if(mode === "tut") await cueIf("digits", [[.04, ()=> showWritten("a")]].concat(placeCues(CU.digits || [.42, .62, .82])));
        showWritten("a");
        if(build === "hand") await handBuild(); else await childBuild();
        C.guard(); S.fade();
        GameBus.emit("hto_sub_built", { slide_id: slide.id, n: d.a });
        await cueIf("built", [[.3, ()=> KINDS.forEach(k => T.beat(0, k, 40))]]);
      } else {
        K.show(T.el); await T.fill(0, d.a, 0); showWritten("a");
        if(mode === "practice"){ showWritten("b"); showRest(); }
        await sayIf(mode === "practice" ? "intro" : "prompt");
      }
      C.guard();
      /* 2 the second number */
      if(mode !== "practice"){
        const c = CU.sub || [.25, .46, .96], cp = CU.subPlaces || [.62, .76, .88];
        await cueIf("sub", [[c[0], ()=> showWritten("b")], [c[1], showRest]].concat(placeCues(cp)));
        C.guard(); showWritten("b"); showRest();
      }
      if(mode === "practice") await sayIf("order");
      /* 3 column by column, इकाई first */
      for(const st of P.steps){ await column(st); C.guard(); }
      /* 4 the answer */
      if(answer === "say") return finishTut();
      if(answer === "mcq") return askMcq();
      return askType();
    });
  }
};

/* NUMBERS ONLY (practice, the end - File6/File7's MENTAL_SUB, written vertically): the written sum with the place words
   over it, three cards beside it */
PVModules.HTO_VMENTAL = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), P = HTOS.plan(d.a, d.b), KINDS = HTO.KINDS, story = !!d.story;
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    const sayIf = role => C.has(role) ? C.say(role) : Promise.resolve();
    const F = 72, x = story ? 476 : 420;
    const W = HTOS.written(sc, P, { x, ys: [358, 472, 598], F, heads: true });
    const bot = story ? HTOS.robot(sc, 34, 250, .56, d.tint) : null;
    W.all().forEach(e => e.classList.add("pv-hide"));
    const ans = d.a - d.b, R = P.R, n = String(ans).length;
    const fill = ()=> KINDS.forEach((k, i)=>{ if(i >= 3 - n) setTimeout(()=>{ if(C.alive()) W.set(k, R[k]); }, (2 - i) * 150); });
    const order = ()=> C.cue("order", [[.08, ()=> W.light("o")], [.4, ()=>{ W.light("o", false); W.light("t"); }], [.7, ()=>{ W.light("t", false); W.light("h"); }]])
      .then(()=> KINDS.forEach(k => W.light(k, false)));
    let exch = false;
    const h2 = async ()=>{
      if(!exch){ exch = true; for(const st of P.steps) if(st.lend){ W.light(st.k); W.amber(st.k); W.exchange(st); await C.wait(700); W.light(st.k, false); } }
      await C.cue("h2", [[.5, ()=> W.light("h")], [.66, ()=>{ W.light("h", false); W.light("t"); }], [.82, ()=>{ W.light("t", false); W.light("o"); }]]);
      KINDS.forEach(k => W.light(k, false)); };
    K.run(C, async ()=>{
      await C.wait(200);
      W.all().forEach(e => K.show(e));
      await C.wait(300);
      if(C.has("intro")) await C.say("intro");
      await K.mcq(C, { options: d.options, answer: ans, y: 288, reask: "prompt",
        onReady: Mq =>{ Mq.box.classList.add("pvs-mq"); Mq.box.style.width = "auto"; Mq.box.style.right = "auto"; Mq.box.style.left = (story ? 868 : 820) + "px";
          Mq.open(); C.say("prompt").then(()=> Mq.ready(), ()=>{}); },
        onRight: async ()=>{ fill(); W.q.classList.add("pvs-done");
          GameBus.emit("hto_sub_solved", { slide_id: slide.id, phase: slide.phase, value: true, first_try: !C.late, regroups: P.steps.filter(s => s.lend).length,
            latency_ms: Date.now() - state.slideStart, abstract: true });
          await C.wait(350); },
        after: async ()=>{ if(bot){ bot.r.classList.add("pvw-on"); await C.wait(500); } await sayIf("end"); if(bot){ bot.r.classList.add("pvw-zoom"); await C.wait(1100); } },
        ladder: async (k, Mq)=>{
          if(k === 1){ await order(); Mq.reask = order; }
          else if(k === 2){ await h2(); Mq.reask = h2; }
          else { Mq.lock(); await C.say("reveal"); Mq.reask = "reveal"; } } });
    });
  }
};

/* a tap target over a digit of the written sum (no blocks: the lender is the digit itself) */
function HTOS_hitDigit(W, k){
  const sc = W.a.parentNode, w = W.bw + 16, h = W.bh + W.F * .9;
  const e = PVK.add(sc, "div", "pvs-hit pvs-hit-d", "width:" + PVK.px(w) + ";height:" + PVK.px(h));
  PVK.setXY(e, W.xs[k] - 8, W.a._y - W.F * .9); return e;
}

PVModules.HTO_VFIX = {
  mount(host, slide){
    const d = slide.data, K = PVK, sc = K.scene(host), C = K.ctx(slide, sc), P = HTOS.plan(d.a, d.b), KINDS = HTO.KINDS;
    const WR = HTO.split3(d.wrong), bad = KINDS.filter(k => WR[k] !== P.R[k]);
    state.ownsAudio = true; state.locked = false; setNavActive(false); $("navBtn").style.display = "none"; setSwMood("point"); pvReplay(C);
    const sayIf = role => C.has(role) ? C.say(role) : Promise.resolve();
    const L = HTOS.layout(P, { x0: 44, x1: 1306, y0: 150, y1: 500 }, 40, 176, 52), M = L.M;
    const T = HTOS.table(sc, P, L.tx, L.ty, M), F = L.F;
    const W = HTOS.written(sc, P, { x: L.wx, ys: L.ys, F });
    const pad = HTOS.keypad(sc, 0, 0); { const pX = Math.min(1333 - 402, Math.max(W.x - 40, W.x + W.W / 2 - 195)), pY = Math.min(584, L.ys[2] + W.bh / 2 + 18);
      K.setXY(pad.el, pX, pX < T.x + M.W ? Math.max(pY, Math.min(596, T.y + M.H + 10)) : pY); }
    T.fill(0, d.a, 0); T.finished();
    KINDS.forEach(k => W.show(k, WR[k], "pvs-given"));
    let fin = false, busy = true, wrongs = 0, idleT = 0, reask = "ask", nudgeAt = null, fixing = null;
    const fixed = new Set();
    HTO.waiting(C, ()=> !fin, ()=> busy);
    const arm = ()=>{ clearTimeout(idleT); idleT = setTimeout(()=>{ if(!C.alive() || fin || busy) return;
        const at = nudgeAt && nudgeAt(); if(at) placeNudge(at);
        busy = true; Promise.resolve(typeof reask === "function" ? reask() : sayIf(reask)).then(()=>{ busy = false; arm(); }, ()=>{}); }, IDLE_MS); };
    const quiet = ()=>{ clearTimeout(idleT); stopNudge(); };
    const miss = async ()=>{ wrongs++; C.late = true;
      try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase }, { is_correct: false, attempt: wrongs, score: 0 }); }catch(e){}
      GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
      try{ sfxWrongSoft(); }catch(e){} setSwMood("tryagain"); await C.wait(450); setSwMood("hint"); };
    let findMiss = 0;
    const findHint = ()=> C.cue("find_hint", [[.2, ()=>{ const k = bad.find(x => !fixed.has(x)); if(k){ T.light(k); T.beat(0, k, 140); W.ans(k).classList.add("pvs-pick"); } }]]);
    /* the answer's digits are the tap targets */
    KINDS.forEach(k =>{ const e = W.ans(k); e.classList.add("pvs-tap"); e.onclick = async ()=>{
      if(!C.alive() || fin || busy || fixing || fixed.has(k)) return;
      quiet(); try{ PVSFX.tap(); }catch(e2){} busy = true;
      if(!bad.includes(k)){ findMiss++; await miss(); K.shake(e, 7); await sayIf("not_this");
        if(findMiss >= 2){ await findHint(); reask = findHint; } busy = false; arm(); return; }
      fixing = k; KINDS.forEach(x => W.ans(x).classList.remove("pvs-pick"));
      e.classList.remove("pvs-given"); e.classList.add("pvs-wr"); K.shake(e, 7); T.light(k); W.light(k);
      await sayIf("found_" + k);
      e.classList.remove("pvs-wr"); e.classList.add("pv-qd"); W.cur(k, true); pad.open(true); pad.reset();
      reask = "fix_chk"; nudgeAt = ()=> W.ans(k); busy = false; arm(); }; });
    let typeMiss = 0;
    pad.on(async (dg, key)=>{
      const k = fixing; if(!C.alive() || fin || busy || !k || key.classList.contains("locked")) return;
      quiet(); try{ PVSFX.tap(); }catch(e){} busy = true;
      if(+dg === P.R[k]){
        W.set(k, P.R[k]); fixed.add(k); fixing = null; typeMiss = 0; pad.reset(); pad.open(false); T.light(k, false); W.light(k, false);
        try{ sfxCorrect(); }catch(e){} setSwMood("happy");
        GameBus.emit("hto_sub_fixed", { slide_id: slide.id, kind: k });
        if(bad.every(x => fixed.has(x))){ busy = true; await finish(); return; }
        await C.wait(300); await sayIf("more"); setSwMood("point"); reask = C.has("more") ? "more" : "ask"; nudgeAt = null; busy = false; arm(); return; }
      typeMiss++; W.flash(k, dg); await miss();
      if(typeMiss === 1){ await sayIf("fix_chk"); reask = "fix_chk"; }
      else if(typeMiss === 2){ const h = ()=> C.cue("fix_hint", [[.15, ()=> T.beat(0, k, 160)]]); await h(); reask = h; }
      else { pad.only(String(P.R[k])); nudgeAt = ()=> pad.keys[String(P.R[k])]; await sayIf("keys"); reask = "keys"; }
      setSwMood("point"); busy = false; arm();
    });
    async function finish(){
      fin = true; quiet();
      /* the exchange the slip left out now appears in the written sum */
      for(const st of P.steps) if(st.lend){ W.exchange(st); T.amber(st.k); await C.wait(500); }
      W.q.classList.add("pvs-done");
      recordResult(slide, wrongs === 0);
      GameBus.emit("hto_sub_solved", { slide_id: slide.id, phase: slide.phase, value: true, first_try: wrongs === 0, regroups: P.steps.filter(s => s.lend).length,
        latency_ms: Date.now() - state.slideStart });
      try{ sfxCorrect(); confettiCannon(); }catch(e){} setSwMood("happy");
      await sayIf("end"); await C.wait(400);
      completeSlide(wrongs === 0);
    }
    [T.el].concat(W.all()).forEach(e => e.classList.add("pv-hide"));
    T.all().forEach(b => b.classList.add("pv-hide"));
    K.run(C, async ()=>{
      await C.wait(200);
      K.show(T.el); T.all().forEach(b => b.classList.remove("pv-hide"));
      W.all().forEach(e => K.show(e));
      await sayIf("intro"); await sayIf("ask");
      busy = false; arm();
    });
  }
};
