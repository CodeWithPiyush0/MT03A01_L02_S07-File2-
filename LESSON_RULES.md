# SwiftPAL FLN lesson rules (the File1 / File2 shell)

Every lesson built on this shell must follow these rules: File1, File2, File3 and every later file.

**Sources** (compiled 2026-12-18; merged from four full read-throughs):
- File1 `MT03A01_L01_S05`: CHANGES.md, README.md, CODEX_ASSETS.md and the rules cited in its code comments.
- File2 `MT03A01_L02_S07`: CHANGES.md (rounds 1–30) and the rules cited in its code comments.
- The QA checklist *HTML_FLN Self Review Checklist* (`Downloads\Checklist.pdf`, rows CL-01…CL-80), plus the older numbered checklist [02]–[14] that is quoted in File8/File9 code.
- The QA bug sheets: *Bugs Sheets* (tabs Sheet1, Money file, Subtraction files) and *Horizontal-Subtraction-Bug-Sheet*, plus the bug-sheet screenshot in `Downloads\qa-tool-deck.pptx`.

Where sources disagreed, the latest decision is the one given. The disagreements still open are in §14.

## How to use this file
- **Read it before changing any lesson.** Port code from the reference files; don't re-invent it. The Appendix says where each piece lives.
  - **File2** `F:\CG Game\FLN\Grade3\MT03A01_L02_S07 (File2)`: the newest reference.
  - **File1** `F:\CG Game\FLN\Grade3\MT03A01_L01_S05_Compose and Decompose`: **read only, never edit**. Its README.md is out of date on the cover and on the yellow `.pvh-lit` box for digits; trust its CHANGES.md.
- **A request for one lesson wins over this file for that lesson.** That covers the SME's deck, the lead's review and the user's message. When such a request breaks a rule here, say so before building, and record it in that lesson's CHANGES.md.
- **When a new standing rule is decided in any file, add it here** with its date and who decided it, so every file inherits it.
- **Rule IDs** (P3, L7, B13 …) are for citing in CHANGES.md. Tags in [brackets] say who asked, and when. R1–R30 are File2's rounds and F1 is File1. Dates are 2026.

---

## 0. Process (P)
- **P1.** Never commit, stage or push. The user does all git.
- **P2.** Never modify File1 or any lesson other than the one you were asked to change. Reading them is fine.
- **P3.** Change only what was asked. Anything else you notice goes in "Observations: noticed, NOT changed", which is mandatory even when it says "none".
  - "Make it next level" means making the art land properly. It is not licence to change the maths, mechanics, VO or text. [R11]
- **P4.** When a point leaves room for interpretation, state your reading ("How I read the point") and flag any conflict before building. Never pick silently. If an earlier round misread something, say so openly. [R29]
- **P5.** Keep a CHANGES.md scorecard, one section per round, newest first:
  - the heading `# <CODE> — round N: <title> (date)`;
  - Source, with the ask quoted word for word;
  - a checklist table: `# | page | change (verbatim) | status | proof`;
    - status is ✅ / ⚑ / ⏳ / N/C, or SKIP for one the user skipped;
    - the proof gives measured px / ms and screenshots;
  - How I read the point;
  - Decisions, each one undoable on its own, including the cache version; a trial change gets a "TO REVERT" note;
  - Card diff: every difference maps to a row, and the section ends "Changed beyond the point: none";
  - EAR-CHECK;
  - Verification, ending with Limits;
  - Observations.
- **P6.** On every change, bump `style.css?v=` and `app.js?v=` (e.g. `20261217r30`) in **both** HTML files.
- **P7.** Keep `index.html` and `<CODE>.html` byte-identical, with the card embedded.
  - Build with `PYTHONUTF8=1 python tools/lessons.py`. It also writes `card.json` and `tools/vo_script.json`.
  - Check the pair with `cmp`.
  - Never hand-edit `card.json`.
- **P8.** Line endings:
  - `app.js`, `style.css` and `card.json` are CRLF with 0 bare LF; CHANGES.md and the HTML files are LF. Check with `git ls-files --eol`.
  - Edit a CRLF file with a script: normalise, replace (assert exactly one match), write back as CRLF.
  - Re-check after running `gen_asset_sizes.js` and after any restore.
- **P9.** After every JS edit, run a syntax check: `node --check app.js` or `new Function(src)`.
- **P10.** After adding or removing assets, run `node tools/gen_asset_sizes.js`.
  - The page must request no missing file (0 4xx).
  - Every script the HTML references must exist.
  - Every VO id in the card exists on disk, and no VO file is unused.
- **P11.** Move unused assets; don't delete them.
  - They go to `_archive_v1/` or `vo_source/replaced_rNN/`, and are not preloaded. Delete only when nothing uses them.
  - Before removing a folder, check that every file reached its new home.
  - Try placeholder pictures only in a scratch copy, never in the real `assets/`.
  - Raw recordings never go in `assets/`, because everything there is preloaded.
- **P12.** Delivery:
  - The HTML bundle stays under 10 MB. [CL-31]
  - Host it on Vercel as a static site.
    - `vercel.json` has no build step and outputs `.`.
    - `.vercelignore` drops `tools/ vo_source/ _archive_v1/ *.md *.pptx *.xlsx`.
    - Upload: both HTML files, `app.js`, `style.css`, `swiftpal-bridge.js`, `vercel.json` and `assets/`.
  - Fetch assets with `cache:"no-cache"`, and set `vercel.json` `/assets/` to `max-age=0, must-revalidate`, so a re-recorded file with the same name is fetched fresh. [R14]
  - Retry a failed `<img>` twice at a fresh address (`?r=`), so a cached "not found" can't stick. [F1]
- **P13.** The lesson must work from `file://` and from http. For example, embed SVG masks in the CSS, to avoid local-file CORS errors. [F1 build 12]
- **P14.** Verify before reporting:
  - a mount sweep of every slide in both HTML files (`?dev=1&slide=N`): 0 page errors, 0 4xx;
  - scripted play-throughs of the right path, the wrong paths, idle waits and speaker replays;
    - run them muted (`--mute-audio` plus the page mute);
    - the dev mute keeps every clip playing silently, so timings stay true;
  - measured px / ms probes;
  - screenshots read by eye;
  - a dev-menu jump test, with rapid jumps in the middle of a VO: no VO from the wrong page;
  - sprite and mascot checks at 1333×750, 1920×1080 and 750×1000;
  - File1 also checks its protected cover layout against a baseline (`tools/qa_cover.cjs`);
  - state the Limits: scripted, headless Chrome at 1333×750, not a person on a device.
  - Before sign-off, a person plays the whole lesson on a device.
- **P15.** When File1 or any other file gets a fix, check the other files for the same cause and port only what applies. [R26, R30]
  - Keep shared engine helpers identical across files.
  - The engine only grows: add new behaviour behind additive flags, so older lessons and Grade 2 behaviour stay the same. Unused modules stay. [F1 build 2]
- **P16.** API keys live in `.env` and are never written into files.
- **P17.** Telemetry: [QA 01, QA 14]
  - Register every answerable slide type in `XAPI_ANSWERABLE`.
  - Send the 7 xAPI verbs through the SwiftPAL bridge, one verb per screen (`question_started` or `screen_viewed`), never duplicated.
  - The internal bus is named `GameBus`, and raw signals are dev-only.

## 1. Stage and the 16:9 rule (S)
- **S1.** Build on one fixed **1333×750** stage, in stage px (0,0 is the top-left).
  - Scale it as a whole: `s = min(aw/1333, ah/750)`, no 1× cap, never re-laid-out.
  - Measure positions from layout (`offsetLeft/Top`), not from screen rects.
- **S2.** Centre the stage inside the safe area (`env(safe-area-inset-*)`), so no control sits under a notch.
- **S3.** **Outside the stage is bleed, never blank bars.**
  - Fill it with the page's own backdrop, mirrored (`#stageBleed`); never another scene's picture.
  - Fill colours match the art's edges, picture edges fade into the fill, and wide ground is mirrored so hills join without a step.
  - No seams:
    - each mirrored copy reaches 1 px under the stage edge;
    - the stage colour sits on an underlay 1 px inside;
    - at fractional scales, the in-stage wall stops 1 px short of each edge, and the page behind is painted dark when darkened.
- **S4.** When the stage dims (veil), the bleed and the page behind it dim by the same amount (`--sf-veil`, `html.sf-veiled`, `#291C30`).
- **S5.** A full-scene game world may run past 16:9 (`overflow:visible`); scene wipes cover the whole screen.
  - Anything that flies off-stage fades and hides.
  - A character entering at the edge comes from behind an object.
- **S6.** Interactive elements stay inside the stage, at least 12 px from every edge (the keypad foot too).
- **S7.** Test at 1333×750, at a wide window (≥1920×750, 2:1) and at a tall one (4:3, 1000×1000).
  - Nothing may be cropped, stretched or overlapping. [CL-32]
- **S8.** Portrait on a touch device (height > 1.1 × width): show the "turn it" card and pause the VO.
  - Go fullscreen with a landscape lock on the Play tap, on phone or tablet browsers only: never on desktop, in an iframe or in a host WebView.
- **S9.** On a hidden tab or minimised window, pause everything: timers, CSS / WAAPI animations, VO, SFX and music. Resume exactly where it stopped. [QA S1-BUG_02]
- **S10.** Block browser translation: `<html translate="no" class="notranslate">` and `<meta name="google" content="notranslate">`. [QA S1-BUG_01]
- **S11.** Loading:
  - Preload only what the start screen needs. Each slide waits for its own files, with a spinner after 300 ms. A failed asset counts as done. [QA 02]
  - The loader shows for at least 1.5 s and has no Play button of its own. [CL-01]
  - Fonts load as files the loader waits for, so the cover never swaps fonts.
  - If the browser blocks autoplay, the first tap anywhere starts the greeting.
  - Audio is Ogg/Opus; still art is WebP.
- **S12.** The dev-only 16:9 frame is off by default and has no outline. [F1 12-08/09]
  - It exists only with `?dev=1` / `?nav=1`.
  - It only darkens outside the stage, and its state is remembered in `devFrame169`.
- **S13.** A fixed full-stage view gets `overflow:clip` while it is active, so button focus can't scroll it. [F1 build 12]

## 2. Screen frames (F)
- **F1. The main rectangle (tutorial card)** sits **52 px from every stage edge**: 1229×646 at (52, 52).
  - Look: 10 px `#50AAF2` border, radius 34, background `#F2F7FA`, with a faint 46 px grid.
  - The cover card follows the same 52 px rule (8 px white border, radius 40).
  - [user 12-07: "final for later files"; CL-02/34]
- **F2.** Nothing leaves the main rectangle during an animation.
  - Clip only the scene layer to the card's inner edge: `clip-path: inset(62px round 24px)`. Flying arcs are capped at the card's top.
  - The card itself stays `overflow:visible`, so Swiftie and the speaker on its border are never cut. [F1 build 4/5]
- **F3. Content room inside the card:** x 82–1251, y 80–590 (20 px inside the border, above the → button). Keep Swiftie's corner empty (out to x ≈ 214, y ≈ 505).
  - File2's subtraction pages use x 76–1257, y 70–584: 26 px above the top of → at y 610, with the corner at (222, 505).
  - Until → shows, content may use its strip, down to y 676 (L6).
- **F4. Tutorial pages:**
  - The header band is hidden.
  - Swiftie (`.tut-mascot`: left −34, bottom −14, height 190) stands on the card's bottom-left border. Her 58 px speaker chip sits at left 78, bottom −16.
  - No heading unless the deck shows one; an empty prompt collapses to 0 height.
  - A prompt, when present, is 52 px, weight 800, navy, and wraps (the checklist's 64 px no-wrap was reverted). While it is spoken it gets an 8 px white stroke and a soft blue glow.
  - **The demo:**
    - Swiftie's hand shows the action in step with the lines (presses each +, takes items one by one).
    - Taken items grey; the rest pulse as they are named; the controls fade after.
    - Where the child takes part, the hand does the first column, then only the child's column is live, with the hand on it.
- **F5. The header band** (guided and practice pages):
  - Pill: top 46, left 76.5, 1214.59×84, `#CBE8FF` with a 3 px white border, radius 999. Never recolour it. [R6]
  - Text: Baloo 2, weight 800, 36 px, `#0B3D8C`, left-aligned, line-height 1.15, padding 110 left and 150 right.
  - Swiftie's circle: 132 px at (16.5, 18), `#9DDBF5`, 4 px white border.
  - Speaker: 66 px at (100, 84).
  - No bounce or enlarge animation anywhere in the header. The hint bulb is hidden everywhere (the element stays, because code uses it).
  - A full-scene game page hides the band and the header Swiftie (`slide.data.no_head`).
- **F6.** Content stays 12–16 px clear below the band (its bottom is about y 146–150). [R5]
  - Nothing is cut at the top: the slide box clips sideways only.
- **F7.** Every page opens with the band open: mounting removes `band-mini`.
- **F8. Phase gates** are File1's, and play straight after the Play tap or the page before. [CL-33/40/67]
  - A veil `#39373799` with 15.8 px blur, and a peeking Swiftie (52.8% of the window height, at most 624 px).
  - A typed title that is exactly the spoken line: «चलिए, शुरू करें!» / «चलिए, साथ में करें!» / «अब आपकी बारी!». [CL-35/41/68]
    - The text appears only as it is said, with a .9 s wipe.
    - Swiftie peeks for at least 1.2 s; the full title holds for at least 1.6 s; a 12 s watchdog ends the gate.
  - Each gate plays once, with `sfx_gate_whoosh` (0.7).
- **F9. Cover:**
  - The title, and Swiftie bottom-left waving while she greets, with her 70 px speaker. [CL-07]
    - Both sit on the card's border: Swiftie 24 px past its left edge and 12 px below it, the speaker 90 px in and 22 px below.
    - Play sits on the card, `bottom: 4.3px`.
  - A small animation of the lesson's one key idea.
    - Its beats follow the greeting's words.
    - It plays **once** and ends still, and a greeting replay doesn't rebuild it.
  - Minimal and relevant: no character that isn't used elsewhere in the lesson, and not another lesson's background.
  - Background stars stay clear of the card. A tap on the card, Swiftie or the speaker never pops one.
  - Title style [F1 12-15]:
    - one thin white stroke (6 px), not two or a thick 3D edge;
    - a fill that suits the scene;
    - a soft shadow;
    - a playful font that a child can still read.
- **F10. End screen:**
  - The standard Swiftie end animation and confetti. [CL-79]
  - A standard end line (CL-80), played as the screen loads: `sfx_celebrate` → a jump → the line, with her lip-sync frames → idle.
  - No headline text, no score, no timer. The backdrop is `#FDE9A8`, and the lesson's own music plays (not the game's).
  - → (a gold pill, 4 px white border, 88 px tall):
    - enabled from the start, never greyed;
    - glows when the line ends (15 s fallback);
    - acts once.
  - Once the line ends, Swiftie becomes tappable (`sfx_swifty_giggle.ogg`, the CC0 cartoon giggle):
    - a tap plays the giggle once, and her frames follow the sound's clock;
    - repeated taps don't restart or layer it, and leaving the screen stops it;
    - she returns to rest after about 2.4 s.
- **F11. Lesson shape:** cover → T (tutorial) → G (guided) → P (practice; the last pages are a game) → celebration.
  - Questions go from easier to harder, and questions of one type are grouped together. [CL-64/65]

## 3. Layout and space (L)
- **L1. Use as much space as possible on every page, without disturbing other elements.** No wasted whitespace. [R2, R4, R6, R7; CL-27]
- **L2. Size the main object with a solver; don't guess.**
  - Find the largest scale that fits every phase of the page (a binary search). Keypad phases count double.
  - Try every arrangement and keep the biggest:
    - hundreds in 1 row or 2 (3 → 2+1, 4 → 2+2, 5 → 3+2);
    - one row only if it is clearly bigger (score × 0.95).
  - With two rows, the height sets the scale. The table is no wider than its blocks need, and each column is at least its control box + 24 px. [F1 12-16]
  - Keep the same table size on every page of a lesson where possible.
- **L3. One centred group per page, centred on X and Y.**
  - When a new element arrives, the others **glide** (about 520 ms) to make room.
  - When it leaves, they glide back and grow into the freed space: at most ×1.32, over 620 ms, no overshoot, never into Swiftie's corner.
  - A moving element never passes over another: it glides behind (e.g. a number gliding past the table).
  - [user 12-08; R2]
- **L4. Show a control only while it is needed,** in order: number / sentence → table → controls, 300 ms apart.
  - The + box, keypad and options arrive when the child needs them and leave after. [R2, F1 build 5]
- **L5. Size elements by what the child is doing.** What the child is acting on is big; helpers shrink to make room.
  - Keypad up: the table takes the bigger of two rooms (full width above the pad, or full height beside it). It grows back after each digit.
  - Options in: the table shrinks (scale ≤ .86) and moves up, leaving 46 px free under the cards.
  - ± buttons up: the table shrinks; it grows back when building ends.
  - Something not in use yet may dim (to about 30%) and come back when it is needed. [R20 SME]
  - Resize one element between roles rather than swapping it for another. [F1 build 7]
- **L6. The → button:**
  - Content uses its strip until the page's closing VO has ended.
  - When → appears, the content scales down over 520 ms to clear it.
  - Nothing touches or overlaps → (keep at least 26 px clear). [R3, R4]
- **L7. Close the instruction panel when its place is needed, after its line.**
  - The band clips into Swiftie's circle (`body.band-mini`; `closeBand`). The circle and the speaker stay.
    - The clip is `inset(0 100% 0 0 round 999px)`, .5 s `cubic-bezier(.45,.05,.35,1)`, then a .35 s fade.
  - Lay the page out for the closed band. While the line plays, show it scaled down under the open band (about its bottom middle). Grow it into place over 560 ms as the band goes, then wait 600 ms.
  - Never clip content at the band's line while the band is closed.
  - Room once the band is closed:
    - File2: x 34–1299, y 30–716, keeping clear of Swiftie's circle (around x 172, y 166).
    - File1: x 40–1293, y 62–735; full-width content starts at y 152 or lower.
  - [R2, R3, R4; F1 12-16]
- **L8.** Use spare room at the top (for example, the number beside Swiftie's head) before shrinking the main object.
  - Don't move anything the user has already called OK. [R7, F1 12-16]
- **L9. The keypad:**
  - One fixed place, next to the answer it writes into: 24 px from the answer row, level with it.
  - Never over the table or over what is being counted, never under the band, always inside the stage.
  - It appears at its final size. [R5, R7, R10]
  - On the right answer, the keypad goes and the result centres and grows. [F1 build 3]
- **L10.** Centre each element in its own free space, and each item in its cell. Measure against the drawn art, not the code box (to about 1 px).
- **L11. Labels and rows:**
  - Labels never touch numbers, but stay close (about 16 px).
  - Lay out with the real rendered heights.
  - Rows of a written sum never touch: gap ≥ max(12, .24F) between rows, ≥ max(30, .62F) above the answer row.
- **L12.** A panel grows only when its content needs it (e.g. room for borrow marks only when there is a borrow, sized to the most marks in one column). [R20]
- **L13.** Use fixed slots: placed items never shrink or rearrange when more are added. Centre a partly filled row. No scrolling areas.
- **L14.** Hide the next page's content until its own pop-in, so nothing flashes.
- **L15. Big numbers:**
  - a tutorial written sum has digits of at least 56 px;
  - a sum on a character's screen starts at 58 px and drops to 44 px only if it can't fit;
  - option numbers are about 72 px on art cards (58 on plain cards);
  - keypad digits are 58 px.
- **L16.** Keep the chosen answer on screen and turn it into the result: it flies into the answer or the sentence. Never just make it vanish.
- **L17.** Never leave a page feeling empty, and never fill it with decoration either: no clouds, planets, progress bars, dotted frames or extra characters. [CL-28]
  - Don't show the same information twice (e.g. drop an equation once the number shows on the machine). [F1 12-09]
- **L18. Attached things move together.** Animate the whole group, never the body alone: the sum on a character's screen, the slot on its head, its antenna and arms. [R28, R29]
  - If an animation is copied into JS, keep it in step with its CSS keyframes.
  - Linked parts move exactly together (belt slats and rollers move as far as the box).
  - Don't make a character bob if what sits on it would drift.
- **L19.** Panels hug their content: centred, with → under the panel, outside it. [F2 user 11-30]
- **L20.** On a full-scene game's build screen, focus on the work: Swiftie leaves, the background darkens under a veil, and only the object, the question and the controls stay. [F1 build 7/10]

## 4. Buttons (B)

**Play**
- **B1.** The standard round gold Play: 140×140, bottom centre, clearly visible against its background. [CL-03/05/06]
  - Hidden until the greeting **and** the cover animation have both finished (an 18 s watchdog releases it).
  - Then it pops in (`ltPlayIn`, .45 s) and goes straight into its pulse (`ltPlayPulse`): 1.3 s, scale 1 → 1.09, with no halo beam.
  - Any tap on the cover restarts its pulse timer.
  - While it pulses, everything else is still (subtle background motion aside). [CL-04/12/13]
- **B2.** A speaker replay on the cover greys Play until the line ends. A replay never hides Play, and once shown, Play stays. [QA MF-BUG_01; CL-11]
- **B3.** On the Play tap, `sfx_play` plays alone; the first screen (whoosh, music, line) starts 300 ms later.
  - Background music starts on this tap, never before, and no SFX plays on the cover before the first tap. [lead 12-14; CL-14/16]

**Next (→)**
- **B4.** Look: pill 170×62, `#FCB717`, 3 px white border, a navy "→" at 52 px, no word, bevel shadows.
  - Place: bottom centre, **32 px** from the bottom on main pages and **76 px** on tutorial pages (inside the card).
- **B5.** → stays hidden (it keeps its place) until the activity, every VO and the last animation have all ended.
  - Then it goes live and pulses (1.3 s, 1 → 1.09), with no pop first.
  - While it pulses, every other motion on the page stops (`body.nav-live`).
- **B6.** If a voice plays while → is live (a replay or a reminder), → stays visible but greyed and untappable (`.vo-hold`: grayscale .85, opacity .5, no pulse).
  - The page's own animations run again during the replay.
  - → comes back live at the same moment as the speaker.
- **B7.** It takes one tap only (double taps are ignored), with `sfx_next`.
- **B8.** Pick questions are answered by the tap itself; never select-then-→.

**Speaker**
- **B9.** The speaker belongs to Swiftie (cover 70 px, header 66 px, tutorial chip 58 px) and is always visible. [CL-25]
  - It is an inline-SVG chip (gradient `#1987FC` → `#1565F4`, 4 px white ring, wave arcs), never a flat PNG, in a transparent container. [QA 05/11]
  - It doesn't move or throb while playing.
- **B10.** It replays the page's **latest line, whole, with its lights and animation**. [CL-36]
  - Only the current item: never an earlier question, never an idle reminder. [QA S1-BUG_10, SUB-BUG_02/07]
  - A line that answers a wrong tap (e.g. «अभी इसकी ज़रूरत नहीं …») is not an instruction; the speaker keeps the last instruction. [R3]
  - In guided practice it replays without restarting the screen. [CL-66]
  - Other controls are locked while it replays, and taps on it while a clip sounds are ignored.
- **B11.** It is disabled (greyed: opacity .45, grayscale .75, no taps):
  - while any VO plays;
  - **from page mount until the opening VO ends** [QA S1-BUG_09];
  - through the pauses between lines of one step, using a 0.7 s hold, so it never flickers blue. [QA S1-BUG_04; CL-26]
- **B12.** When a line ends and the page is waiting for the child, it comes back **at once**, together with Swiftie's normal face (no 0.7 s hold; `state.pvWaiting`). [QA 12-17]
- **B13.** It turns off **in the very tap that completes the answer** (`pvSpeakerOff()`) and stays off on a solved page (`body.spk-done`). [QA S1-BUG_07]
  - The page locks (`state.locked`), and a keypad stays busy until its check has run.
- **B14.** It hides with Swiftie when she leaves her circle. [R5]
- **B15.** It never shows a "playing" state while the browser is still blocking sound. [QA MF-BUG_01]

**Check (✓)**
- **B16.** The same pill as → (170×62, `#FCB717`, white border, bevel), with only a 46 px navy tick: no text, no circle.
  - It sits under the per-column boxes, centred.
  - Greyed (opacity .45, grayscale .9) while a tap would do nothing [QA MF-BUG_04]; live once anything is built.
  - It pulses (1.3 s, 1 → 1.08) when the build is right, or once every column has been fixed.
  - A pulse never shifts a button from its place.

**+/− boxes**
- **B17.** One `[− block +]` (or `[block +]`) box per column, centred under the column and inside the stage.
  - The box is 76 px tall, with 56 px buttons. [F1 12-16, R25]
  - Inside a box, −, picture and + are 12 px apart.
  - Neighbouring boxes are at least 14 px apart; a + and the next control are 88–108 px apart.
- **B18.** Only the ± buttons act; the block picture between them is a label.
  - A box whose buttons are all off greys as a whole, block picture included.
  - − is off at 0. + is off at the maximum: the target count (File2) or the target + 1 (File1's lesson pages).
- **B19.** In a guided help step, only the one right button is live and pulsing, with the hand on it.
  - A finished column locks grey. The boxes leave at the end.
  - Whether every + is live during free building is per lesson; see §14.

**Keypad**
- **B20.** File1's 3×4 pad: 1–9, then ⌫ 0 ✓; keys 84×70 with 58 px digits; never a 5×2 pad. [R8]
  - In digits-only mode, ⌫ and ✓ are hidden and each digit is checked as it is typed. The next box waits until this one is right.
  - It may be scaled to ×0.9 when room is tight.
  - It opens by itself, with its own pop-in at its final size. A shared scale-pop must never override its size. [R7]
  - It retries until it opens, and an idle reminder reopens a closed pad. [F1 build 4]
  - How its first use is introduced differs between the files; see §14.

**Options (MCQ)**
- **B21.** Cards pop in one by one, .12 s apart, each with the option SFX. A tap plays the option SFX too. [CL-42]
  - Every card has the same width, whatever its number:
    - 224×104 at 58 px (File2's row layout: 200×96 at 56 px);
    - radius 20, white, 2.69 px `#D5D8DF` border, a `0 4px 0 #D9D9D9` ledge.
  - Shuffle the order on every visit, and never repeat the last visit's order.
  - Fit the card design to the page's theme where the deck asks (e.g. power cells for a robot).
    - On theme art, the number sits on the art, white with an outline, with no label plate.
    - Centre it by its ink on the object's visible body.

**Taps**
- **B22. Tap areas:**
  - Larger than the art: cubes +7 px, blocks +10 px, ones +16 px; at least 44–50 px.
  - One tap = one item:
    - one hit layer per column, taking the nearest live item within 44 px;
    - a 380 ms lock between taps;
    - a tap on a taken (grey) item does nothing.
  - Only the required items take taps and pulse. [R2, R3, R20; CL-29/78]
- **B23. Nothing is tappable while a line plays** (`body.vo-busy`): blocks, boxes, cards, keys, the answer box, → and ✓. [F1 build 3, user]
- **B24. Disable, don't remove.** A disabled control is grey and faded (opacity .35–.45, grayscale .85–.9).
- **B25.** Art that isn't interactive can't be dragged or copied (`user-select:none`, `-webkit-user-drag:none`, `draggable=false`). A drag only ever picks up an item meant to be dragged. [QA deck]
- **B26.** Buttons arrive with `pvBtnPop` (.6 s: 1 → 1.2 → .93 → 1.05 → 1), scaled from their visual centre, as a copy of the Play pop.

## 5. Voice-over, audio and SFX (A)
- **A1. One voice for every line.**
  - Until recordings arrive, the Edge stand-in voice `hi-IN-SwaraNeural` (rate −8%) is allowed.
  - Mark stand-ins STAND-IN in `lesson_vo_manifest.xlsx` (`tools/gen_vo_manifest.py`).
  - Compare the manifest with the SME's sheet cell by cell, and mark a row RECORDED only when no stand-in remains.
- **A2. Finish every clip with `tools/build_vo.py --from <dir>`:**
  - trim; pauses inside a line ≤ 0.4 s; speed ×1.028; 0.28 s lead and 0.36 s tail;
  - **−18.5 LUFS** (the installed set must measure between −21 and −18); peaks ≤ −1.5 dB; Ogg/Opus 32k mono.
  - For a very short clip, measure the speech looped and apply the gain as a plain volume change. Never use loudnorm's dynamic mode. [R21]
- **A3. After any VO change:**
  - re-measure the cues (`tools/lessons.py`) and the lip-sync track;
  - match takes by their words, not their file names (transcribe them, e.g. with faster-whisper);
  - set the text to what is actually said, and flag anything you can't hear clearly;
  - a changed line never keeps its old take.
  - Never play a line that asks for an action the page no longer has; flag it back instead. [R1]
- **A4. Never two voices at once.**
  - A reminder never lands on top of a voice.
  - Use one reusable VO element, with a token that retires old callbacks. [QA 15]
  - Clip watchdog: the remaining length + 3 s (15 s without metadata). A missing clip becomes an 800 ms silent beat, and an error waits 1.2 s.
- **A5. Leaving a page kills it:** its VO, handlers, waits, hand and timers, its synth and looping sounds (with a 0.08 s fade) and its celebration callbacks.
  - VO belongs to the page that started it. [R12]
- **A6.** Never start two sounds in the same instant if one would hide the other. [B3]
- **A7. Title VO:**
  - «नमस्ते दोस्तों», Swiftie's self-intro, the on-screen title, and the lesson in one sentence, all in **≤ 10 s**;
  - it starts as the title screen loads;
  - greet only once per lesson. [CL-08/09]
- **A8. End VO:** one of the standard lines. [CL-80]
- **A9. Standard SFX** (in `assets/sfx/`):
  - volumes: `sfx_correct` .8, `sfx_wrong` .6 (the lesson's own, gentle), `sfx_confetti` .45, `sfx_play` .9, `sfx_next` .9, `sfx_nudge` .45, plus an option-pop SFX;
  - correct and wrong fall back to synth tones, so feedback is never mute;
  - a pool of 6, so a new sound never cuts one still playing;
  - SFX play softer under VO. [CL-47/48/50]
- **A10. Background music:**
  - a standard track at **30%**, ducked to 10% under VO (180 ms down, 600 ms back up); [QA S1-BUG_03]
  - it starts on Play;
  - a change of track is smooth, with no gap [QA deck];
  - a practice game may use its own track (`bgm_game`) that suits it; the end screen uses the lesson's music. [CL-15/73]
- **A11.** Game pages give a positive SFX for every interaction, nudge and click. [CL-74]
  - Every synthesized sound goes on the EAR-CHECK list for a person to hear.
- **A12.** Swiftie's mouth moves only while audio is sounding, following the clip's own clock.
  - File1: 25 ms cues, with the clip's `currentTime` picking the frame; silence, pauses, buffering and the end close the mouth.
  - Rebuild the lip-sync track after replacing a VO.
- **A13.** Every idle state has a VO line.
- **A14.** Raw recordings go in `vo_source/` (gitignored); replaced clips go in `vo_source/replaced_rNN/`.
- **A15.** Where the options are words, a tap speaks the tapped word first, then the feedback. ("SME rule" in the engine.)

## 6. Idle and inactivity (I)
- **I1. `IDLE_MS = 12000`: 12 s of full quiet** (no voice, no tap, no key) on every screen. [lead 11-27; CL-19]
  - The count starts from the later of the last voice ending and the last tap or key anywhere (`pointerdown` / `keydown`).
  - Any tap, key or new screen restarts it from reminder 1.
  - It never fires during a voice, or while the child is busy (e.g. adding blocks).
  - The card's `nudge_timeout_ms` is 12000 in every phase.
  - One counter serves every loop (`pvIdleT`, `pvIdleCount`).
- **I2. The ladder:**
  - Reminder 1: the line, plus the option or keypad pulse (I4).
  - Reminder 2 on: the line plus a visual nudge (the hand), **appearing as the line starts**, with `sfx_nudge` the first time.
  - It repeats every 12 s until the child acts. [CL-20/21; R18]
  - A page gets the hand from reminder 1, or as soon as its step starts, only when the SME asks for that page. [R20]
- **I3. What the reminder says:**
  - It is the **current step's** instruction, and only its **last sentence**.
    - Split at । ? !.
    - Snap the start to a real pause within 0.35 s. If there is none, play the whole line, so a reminder never starts mid-word.
    - Replay that sentence with its own lights and animation only.
  - The speaker still replays the whole line.
  - Lines that answer a wrong tap are not instructions (B10).
  - After a wrong try, the reminder is that try's help line.
  - After the reveal, it is the reveal line alone. Never ask the question again after a reveal.
  - Once every column has been put right, it goes back to the prompt.
  - [SME R21; QA SUB-BUG_03]
- **I4. Pulse from the 1st reminder:**
  - Options:
    - `idle-pulse`, 2.2 s, scale 1 → 1.04;
    - a tap ends it, and the next reminder starts it again;
    - no pulse under think, help or reveal lines, and none on faded cards;
    - a revealed card keeps its reveal glow.
  - The keypad:
    - 3 beats of `pvPadPulse` (1.15 s each) about its own scale, while the child has fewer than 3 wrong tries; a key tap ends it;
    - from reminder 2, the hand also goes to the answer box, so the pulse adds to the hand rather than replacing it;
    - after the 3rd wrong try, only the right key is lit, and the hand goes to it.
  - [R22, R26; F1 12-15]
- **I5. The hand** is the standard `nudge_hand_new.svg` (86×108, fingertip at 34.2 / 15.8), with the `nhTapNew` press (1.3 s) and a ripple.
  - Its fingertip touches the target's lower part, `min(35% of the height, 26 px)` up from the bottom.
    - On a ± button it sits 6 px up on the lower rim, so the sign stays visible.
    - Measure the fingertip against the button's centre.
    - It stays inside the stage.
  - `sfx_nudge` plays at most once per 400 ms.
  - It shows **where** to tap, never **which** answer, so there is no hand on MCQ inactivity. A nudge may sweep all the answer digits; if any visual would give the answer away, show none. [CL-22/23]
  - **Never on →, Play, शुरू करें or any navigation button.** [checklist [04], QA 12-17]
  - No hand while a wrong-answer line plays.
  - Where it can't sit well (e.g. on ✓), drop the hand and keep the pulse. [F1 12-16]
- **I6.** Whenever the system asks for one specific tap (other than an MCQ answer), the pulse comes with the hand. [CL-23; lead 11-27]
  - A line that says «इस पर टैप …» gets the hand on the button it means. [QA S1-BUG_05]
  - On a build step, the step's opening hand shows the live + while the step's line plays.
- **I7.** Make sure the pulse wins over other animations on the same element, by specificity or by combining the animations. Check the rendered scale, not just the class. [R18, R26]
- **I8.** With reduced motion, no pulses; use steady outlines instead.

## 7. Answer flow and feedback (R)
- **R1. A right answer:**
  - `sfx_correct`, then confetti, once per **completed activity**, not once per step. [QA S1-BUG_08]
    - Kit recipe 7: 100 pieces, falling 1.6–2.6 s, size ×1.5, over the whole window, with `sfx_confetti`.
  - Swiftie looks happy only for a completed, correct question. [QA MF-BUG_03]
  - The card turns green (5 px `#00B132`, background `#EFFBF2`) with no tick badge or ring, and the others go.
  - The number flies into the answer: a 620 ms arc, or digit by digit with sparkles and a chime per digit.
  - The result builds in step with the correct line, which plays with its lights.
  - Then 500 ms; the page auto-advances once the confetti has landed (8 s cap).
- **R2. «शाबाश!» only on a first-try right answer.** After any wrong try, play the `_late` line (the same words without शाबाश).
  - Every correct line needs its late version.
  - A wrong tap on an earlier step of the question also counts as a wrong try.
- **R3.** A correct digit or box turns green as it lands, then settles back to normal after about 1.2 s (`settleGreen`). [SME R20]
- **R4. A wrong answer:**
  - The option **only wiggles** (±9 px, .4 s), with the gentle wrong SFX. Its colour doesn't change, and it stays tappable. [R6]
  - **Never red, anywhere.** Amber `#F5A524` is the only wrong / warn colour: for a character's "ouch", a column flash, or a tap made too early. [CL-52/71]
  - A struck digit is grey, with one navy diagonal cut that stays inside its box.
  - A character's reaction stays small: a 0.48 s side-shake of ±5 px, with what sits on it shaking too; no squash, jump, stars or smoke. A cartoon reaction only if the deck asks for one. [R5]
- **R5.** Swiftie shows "try again" through the **whole** wrong sequence (sound, line, hint) and is normal the moment it ends. [QA S1-BUG_06]
  - The speaker comes back at that same moment (B12).
  - Every button is off during a wrong line.
- **R6. Three feedback layers, no 4th try:** [CL-53–59, 62]
  - **1st:** a meaningful refocus.
    - Clarify, repeat the prompt (a short try-again line, then the question again), or point at what to look at.
    - Never a generic line on its own («फिर से करिए», «दोबारा कोशिश कीजिए»). [CL-55/63]
    - Every option stays live.
  - **2nd:** a strong, explicit hint. In maths, show the procedure and light each part as it is said.
  - **3rd:** the reveal.
    - The wrong options fade and lock, and the panel keeps its size.
    - The right one glows on its own outline (see §14 on a hand here).
    - The **page waits for the child's tap**, and the reveal line is the idle reminder.
  - Each layer adds support.
  - A two-option screen uses layers 2 and 3.
  - Guided practice gives support from the 1st wrong try.
- **R7.** On a keypad, after the 3rd wrong try, every other key is off and the right key is lit. The child taps it; there is no auto-fill. [R2]
- **R8. Build pages:**
  - No hint before ✓ is tapped.
  - The board stays as it is (no reset).
  - Help goes column by column, with only that column's button live.
  - Columns are independent of each other.
- **R9.** A glow or highlight follows the object's own outline (`drop-shadow`). Never a rectangular ring round a button box wider than the art. [R27]
- **R10.** Stop a pulse the instant its job is done. [R3]
- **R11.** Celebration and exit animations run only after every VO and teaching animation has ended, and only for a real success (not a reveal). [R21]
- **R12.** The score is telemetry only (first-try correctness, once per slide). Never show a score, a timer or a progress bar.
- **R13.** Independent practice is a game: [CL-69/70/72/75–77]
  - it reacts in the game to wrong answers too;
  - its background is an environment, kept minimal, with no colour that hides what is on top of it.
- **R14.** Feedback lines are specific to the question and the concept. [CL-61–63]
- **R15.** If the child acts before a needed step (e.g. taps a cube before bringing a rod over): amber, a guidance line, and a pulse on the needed item. [R1 deck]

## 8. Lighting what is said (H)
- **H1.** Every spoken item lights **as it is said**, and is never lit before or after its phrase.
  - Take the cues from the real clip, using the pauses nearest the sentence marks, so a breath inside a clause can't move a light early. [R3, R4, SME R21]
- **H2.** A column lights as one beat:
  - its blocks pulse (`pvhPulse` 1.2 s, 1 → 1.08; ones to 1.24), in one shared phase per column, and blocks added while it is lit are lit too;
  - its head word glows and pops (`pvHwOn`);
  - no box, tint or border.
- **H3.** A spoken digit glows and breathes (1 s, between 1.04 and 1.16), with no box. A digit lit for a set time turns itself off after 1.1 s.
  - A whole number may light as File6's yellow card (`#F5B301` / `#FFF6D6`).
- **H4.** Light the main number, not a borrowed or struck one. Light the new value above a struck digit.
  - In «X में से Y», X lights, then Y, and Y goes dark once it has been said.
- **H5.** Time the hand's taps to the spoken count words, about 0.05 s after each word.
- **H6.** Light the thing itself, never a box, ring or square round it: a spoken digit glows, a named compartment wiggles. (H3's yellow card is the one exception.) [F1 SME 12-09]
- **H7.** Labels pop in on their own word (e.g. «1 इकाई» on «एक इकाई»). [F1 lead 12-14]
- **H8.** A highlight ring always closes fully inside its border. [R5]

## 9. Visual style (V)
- **V1. Tokens** (`:root`):
  - backgrounds: `#FFFFFF` on lesson pages, `#F2F7FA` on the cover, `#FDE9A8` on the end screen. No theme may override the stage background.
  - navy `#0B3D8C` (dark `#072A6A`, pv text `#012F76`); band `#CBE8FF` with a white edge;
  - correct `#00B132` / `#CCF8D8`; wrong (amber) `#F5A524` / `#FFF4DD`; selected `#386AF6` / `#E6F0FF`;
  - cream `#FFF6D8` / `#F0E5C8`; picture `#F4F8FE` / `#7DA8DA`; drag `#D9ECFF` / `#8BBFFF`;
  - font: Baloo 2 at 600 / 700 / 800, never "Baloo Bhai 2"; fallback Noto Sans Devanagari.
- **V2. Place value:**
  - head colours: सैकड़ा blue `#1E56B8` on `#E3EEFF`; दहाई green `#2E7D0F` on `#E7F6DC`; इकाई orange `#B35A00` on `#FFF1D8`;
  - blocks (File8's art): hundred blue, ten green, one orange; a cube is as wide as a rod, 10 cubes make 1 rod, and the gap between ones is ½ a cube;
  - borrow marks take their place's colour;
  - the table is white with a 3 px `#B7DCFB` border and radius 18; the + box matches it (radius 26–30);
  - the active input box gets a `#1987FC` border with a 5 px soft ring.
- **V3.** Taken or used-up items share **one grey** across all kinds: `grayscale(1)`, 30% opacity, 75% when lit. Tune per-art filters until the greys match. [R23]
- **V4. Swiftie:**
  - original 2D art only: replacement art, 3D shading and simplified movement were all rejected;
  - every mood is clipped to her blue circle with the white border;
    - the circle and border are still CSS layers, and only her frames move;
    - every mood uses the same canvas and head size;
  - animated WebP for wave / hint / try-again / cheer, static frames for rest;
  - use File1's latest sheets, and copy only the files the code loads;
  - every sprite scales uniformly only (a 9.9% stretch was once caught);
  - talk frames are identical except for the beak, so she doesn't flicker.
- **V5.** Backgrounds are minimal (plain white only on the main lesson pages), with no distracting props.
  - Objects stand on their surface, with a soft shadow and a small squash on landing. A stacked object rests on the one below. Nothing floats.
- **V6.** Give an item a thin white edge when it matches its background.
- **V7.** Assets are crisp, never pixelated, blurred or stretched. [CL-30]
  - Prefer CSS when a bitmap adds nothing.
  - Ask for new art in the lesson's art brief (File1 `CODEX_ASSETS.md`, File2 `codex.md`). Prefer reshaping existing art with a script.
    - Briefs ask for a transparent PNG at exactly 2× its shown size, soft light from the top left, no text, and a style that matches the scene.
    - Layered pieces are drawn on one canvas. A prop a character stands behind is its own picture.
  - Every picture is optional and falls back to the code drawing. Moving parts stay in code.
  - Store the PNG originals in `art_source/` and the WebP files in `assets/`. Layout guides go in `codex_guides/`, which the page never loads.
- **V8.** Buttons are flat pills with a bevel, never gradients.
  - z-index ladder:
    - → 10, + box 8, keypad 12, MCQ 20;
    - hand 40, header Swiftie 40, speaker chip 41;
    - gates 80/85, end 90, confetti 5000;
    - asset spinner 99990, dev nav 99999, rotate card 200000.
- **V9.** Never mirror drawn people (it swaps details such as a bindi or a ponytail). [R13]
  - Related pieces keep the same apparent unit size.
  - A piece uses the same artwork in its control, in flight and in place. [F1 12-09/10]

## 10. Motion (M)
- **M1.** When an element both moves and pulses, give each job its own property (`translate` for the move, `scale` for the pulse), so the two don't override each other. A fixed button may pulse with `transform`, as → and Play do.
- **M2. Easing:**
  - default `cubic-bezier(.45,.05,.35,1)`, no overshoot;
  - content pops in over .55 s `cubic-bezier(.22,1,.36,1)` from scale .8, with no bounce (buttons use B26);
  - only hidden things pop in;
  - a glide holds its end and, if cut short, carries on from where it is.
- **M3. Show a transformation step by step,** so the child sees how it happens.
  - Example, the borrow: the strike draws across, the new value pops up, and "+10" arcs to the next column.
  - A move between places is visible: the item lifts (×1.14), arcs over (1.1–1.4 s) and lands.
  - Items already there move aside; they are never hidden. [R5, R6]
- **M4.** Slow and smooth enough for a child to follow. [F1 build 5]
  - A table slides in or out over 1.1 s, and blocks arrive 300 ms apart.
  - A block glides in 420 ms when dropped (from 10 px up), 520 ms from a button, and 340 ms when re-centring.
  - Characters move at a slow tempo (×2.2).
- **M5.** The cover animation plays once and ends still. Covers pause when inactive.
- **M6.** No fake idle motion on static props: a lit prop glows rather than moves. Characters stand still after their intro (their eyes blink every 2.5–6 s).
- **M7.** Buttons pop with `pvBtnPop` (B26).
- **M8.** With reduced motion (or `?still`), show the final frame, with steady glows and no movement.
- **M9.** Slide transitions:
  - between questions of the same phase, `qOut` .34 s, then `qIn` .62 s;
  - otherwise `slideIn` .34 s;
  - nothing transitions while a page is being built.
- **M10.** Things that go into an opening are masked by its front rim, so they really go in. [F1 12-09]

## 11. Text and language (T)
- **T1. Numbers:**
  - All content is in Hindi.
  - On screen, numerals are Arabic digits.
  - Spoken numbers are Hindi words (`vo_num_*` clips), so VO text writes them in words (254 → दो सौ चौवन).
  - "=" is said «बराबर».
- **T2.** Shown text equals spoken text: phase gates, speech bubbles, headings.
  - A speech bubble holds exactly the spoken words, centred in its body, not its tail. It sits beside Swiftie, with its tail at her head.
- **T3.** Use one register per lesson (आप in these files). Flag any clash.
- **T4. Spelling:**
  - छह (not छः / छ:, and a colon also breaks the cue timing), ब्लॉक्स, में से, सैकड़े, दहाइयाँ, यानी, इन्हें, लाइए, लाएँगे; no trailing spaces.
  - Fix slips in the deck and list them, including agreement («एक सैकड़ा है») and visuals, VO or titles copied from a neighbouring slide.
  - Record grammar doubts as Observations; don't fix them silently.
- **T5. Devanagari:**
  - no letter-spacing (use word-spacing .12em), so the shirorekha stays unbroken;
  - centre by ink only for digits and Latin;
  - when animating by akshar, never split a conjunct or a vowel sign.
- **T6.** A blank is "?" in a box as wide as the answer's digits, so the answer drops in without the line moving.
- **T7. Sizes:**
  - header 36 px;
  - tutorial prompt 52 px;
  - option labels 23.84 px / 600 / `#012F76`;
  - gate headline 96 px in 'Lilita One', `#CD0FD5`, with a 10 px white stroke.
- **T8.** Reword any VO line that can be heard with a double meaning. [R7]
- **T9.** One digit per box, with tens over tens and ones over ones.
- **T10.** A label that overflows its box may shorten (सै., द., इ.); spoken names stay in full. [F1 12-15]

## 12. QA bug register (Q): never ship these again
| Bug | What went wrong | Rule |
|---|---|---|
| S1-BUG_01 | Google Translate pop-up; Play vanished after translating | S10 |
| S1-BUG_02 | audio kept playing after a tab switch | S9 |
| S1-BUG_03 | background music too loud | A10 (30%, ducked) |
| S1-BUG_04 | speaker flickered blue / grey between lines | B11 |
| S1-BUG_05 | «इस पर टैप कीजिए» unclear; speaker didn't replay | I6, B10 |
| S1-BUG_06 | Swiftie returned to normal before the wrong line ended | R5 |
| S1-BUG_07 | speaker still live after the answer | B13 |
| S1-BUG_08 | confetti on every step; wrong targets still accepted after the 3rd try | R1, R6 |
| S1-BUG_09 | speaker tappable before the opening VO | B11 |
| S1-BUG_10 | speaker replayed the previous question; other controls live during a replay | B10 |
| MF-BUG_01 | speaker looked "playing" while sound was blocked; Play hidden by a replay | B2, B15 |
| MF-BUG_03 | Swiftie happy on every drop | R1 |
| MF-BUG_04 | ✓ clickable when useless; ✓ shifted by itself | B16 |
| SUB-BUG_01/04/05 | irregular idle VO and repeated tap sounds | I1–I2 (one ladder, one chime per reminder) |
| SUB-BUG_02/07 | speaker played the idle line, or a random one | B10 |
| SUB-BUG_03 | the question was asked again after the reveal | I3 |
| SUB-BUG_06 | no guidance after the reveal | R6, I3 |
| checklist [04] / QA 12-17 | hand on the → button | I5 |
| checklist [10] | wrong card had to stay tappable after its shake | R4 |
| QA 12-17 | speaker came back 0.84 s after Swiftie | B12 |
| QA deck | title VO missing; volume button on the home screen; non-interactive art draggable; music on with the tab hidden; a gap between music tracks; the wrong element picked up by a drag | A7, F9, B25, S9, A10 |
| File9 QA 12-02 | → tappable during a replay; reminder started over a voice | B6, I1 |
| lead 12-14 | Play SFX covered by the first screen | B3 |
| SME 12-15 | keypad didn't pulse (beaten on CSS specificity) | I4, I7 |
| R12 | dev-menu jumps played other pages' VO | A5 |
| R14 | live site played old VO (cache) | P12 |
| R2/R3 | one tap took two blocks | B22 |
| R3 | reminder played an earlier step's line; a number stayed lit | I3, H1 |
| R5/R6 | cut line outside its digit; column ring cut at the right; labels touching numbers | R4, H8, L11 |
| R7 | keypad drawn at the wrong size over the table | B20, L9 |
| R11/R12 | objects floating above the surface they stand on | V5 |
| R18 | a bob animation hid the idle pulse | I7 |
| R21 | reminder started mid-word; a short clip measured −inf LUFS | I3, A2 |
| R22 | faded options pulsing; cards pulsing under help lines | I4 |
| R23 | taken hundred greyer than tens and ones | V3 |
| R27 | reveal glow drew a rectangle | R9 |
| R28/R29 | sum, slot and antenna left behind when the bot moved | L18 |
| R30 | 79 bare-LF lines after a restore | P8 |
| sprites 12-14 | non-uniform resizing stretched the sprites 9.9% | V4 |
| F1 | Swiftie out of her circle; Swiftie and speaker cut by the card; → outside the card | V4, F2, B4 |
| F1 | next table flashed before its pop-in; table head cut at the top | L14, F6 |
| F1 | picture beside ± acted as a button; hand left of the button | B18, I5 (measure the fingertip) |
| F1 | end-screen → greyed | F10 |
| F1 | 16:9 frame left a border; light hairline at fractional scales | S12, S3 |
| F1 | live images broken by a cached 404 | P12 |
| F1 | button focus scrolled the fixed stage | S13 |
| F1 | keypad didn't open while the idle VO looped | B20 |
| F1 | highlights early, cued on a breath inside a clause | H1 |
| F1 | Swiftie appeared out of thin air on wide screens | S5 |
| F1 | label over a divider; item not centred in its cup | L10 |

## 13. Pre-handoff self-review (tick before reporting)
- **Title:**
  - loader first;
  - translation blocked;
  - card at 52 px;
  - Swiftie bottom-left with a 70 px speaker;
  - VO ≤ 10 s, starts on load, greys the speaker;
  - Play 140 px, bottom centre, only after the VO and the animation, then pulses while all else is still;
  - Play SFX alone;
  - music starts on Play.
- **Every page:**
  - 12 s idle ladder (I1–I4); hand never on nav buttons;
  - speaker rules B9–B13;
  - nothing tappable during VO;
  - nothing draggable that shouldn't be;
  - pauses on a hidden tab;
  - max space (L1–L7); nothing overlapping or cropped at 3 window shapes;
  - no decoration;
  - big tap areas;
  - bundle < 10 MB;
  - assets crisp.
- **Teaching:**
  - gate straight after Play, text in step with Swiftie;
  - the speaker replays the whole sequence;
  - → hidden until the VO and the last animation end, then pulses.
- **Guided:**
  - options one by one with SFX;
  - standard correct / wrong SFX and confetti;
  - wiggle, never red;
  - 3 specific feedback layers, none of them a generic line on its own;
  - reveal locks the wrong options and waits for the tap;
  - शाबाश only on the first try.
- **Independent:**
  - a game in a minimal environment;
  - a reaction to every right and wrong answer;
  - an SFX on every interaction;
  - fitting music.
- **End:**
  - standard animation and line;
  - confetti;
  - → live from the start;
  - tap Swiftie to laugh.
- **Process:**
  - cache bumped;
  - HTML pair identical;
  - CRLF intact;
  - syntax OK;
  - mount sweep 0 errors / 0 4xx;
  - every VO id on disk;
  - CHANGES.md filled in;
  - nothing committed.

## 14. Open conflicts (decide, then update this file)
1. **Disabled → before it is earned.** The checklist (CL-38/46) wants a visible disabled → until the VO and CTA finish. Both files **hide** it until it is earned (review 2026-10-05), and grey only an → that is already showing (B6).
2. **The hand on ✓.** File2's game: "every pulse brings the hand" (lead 11-27). File1 G2: pulse only (user 12-16, "G2 only"). This file says: hand, except where it can't sit well (I5).
3. **Amber rim on a wrong option.** File1's README, the older checklist [10] and File2's optional `cfg.amber` give an amber border plus shake. The latest decision (R6, both CSS files) is wiggle only, and this file follows it (R4).
4. **Register.** The VO uses आप, but some standard end lines (CL-80) use तुम forms. Choose per lesson, and flag it.
   - «शाबाश! आज तो कमाल कर दिया!» uses neither form.
5. **MF-BUG_02.** QA asked for a «फिर से कोशिश कीजिए» line on a wrong answer, but CL-55/63 forbid a bare generic line. Give a specific line instead (R6).
6. **How the idle line is made.** File2 cuts the last sentence of the line automatically (`audio_last`). File1 uses a separate inactivity clip, or else the prompt. Recommended for new files: File2's automatic cut, with an optional dedicated clip.
7. **Idle timing.** File6 / File7 use 7 / 14 / 21 s, from the subtraction bug sheet; the 2026-10-05 checklist said 7 s; Yuvraj's file uses 13 s. The current checklist and lead review 2026-11-27 say **12 s**, which this file uses.
8. **Answer-box fill order.** The engine fills from the ones. File1 G1 fills hundreds → tens → ones (`cfg.ltr`), as its deck asked. Decide per lesson.
9. **Introducing the keypad.**
   - File2's engine puts the hand on the answer box first, then the keypad opens by itself (user 12-01).
   - File1 G1 is newer (lead 12-14). There is no hand on the box: the hand rests on the keypad key of the first answer as the line names it, and presses nothing.
10. **Free building.**
    - File1 (SME 12-09) keeps every + live while the child builds.
    - File2 (deck, SME R20) makes only the next column's + live, in the order hundreds → tens → ones.
    - Decide per lesson.
11. **When the idle hand appears.** File2 shows it as the reminder line starts (R18). File1 G2 shows it after the line ends, and File1's SME 12-09 note had no hand during the line. This file follows File2 (I2).
12. **A hand at the reveal.** The rules disagree on whether the 3rd wrong try gets a hand on the right answer.
    - CL-57 says a hand, glow or other cue. SUB-BUG_06 and the older 10-05 checklist want the hand there. S1-BUG_06's second QA round asked for it on the last option left.
    - Both files currently glow with no hand. A hand at that point gives nothing away, because the answer is already shown.
13. **Fitting smaller screens.** The QA deck said the game should adapt across resolutions, not just scale down. The standard (S1) scales one fixed stage and fills the edges with bleed. Confirm with QA that this passes.

## Appendix: where the reference code lives (File2 unless marked)
- **Stage, scale, bleed:** the top of `app.js` (`min(aw/1333, ah/750)`, `#stageBleed`).
- **Idle:** `IDLE_MS`, `pvIdleT`, `pvIdleCount`, `pvIdleVisual`; `HTOS_idle`; `PV_IDLE` + `CARD.assets.audio_last` (the last-sentence cut; File2 only).
- **Options:** `K.mcq`: `idlePulse`, `lock`, `win`, `ladder`, `softGlow`.
- **Keypad:** `K.numpad` (shared); File2's `keypad()` + `typeBox`. Flags: `ltr`, `keepRight`, `padUnder`, `noShake`, `colCheck`, `cfg.idlePad`; File1 `P.openFirst()`.
- **Band:** `HTOS.closeBand` (File2); `HTO.closeBand`, `HTO.bandIntro` (File1); `body.band-mini`.
- **Group layout:** `HTO.group` / `G.centre`, `HTO.grow`, `HTO.placeBoxes`, `HTO.geom` / `HTO.fit`, `HTO.AREA`; File2's `go(phase)` with its scale solver.
- **Speaker:** `pvSpeakerOff`, `pvReplay`, `state.pvWaiting`, `state.pvSync`, `body.spk-busy`, `body.spk-done`, `.chip-wait`.
- **Next:** `setNavActive`, `navHold`, `.vo-hold`, `body.nav-live`; `nudgeNavBtn` is a no-op on purpose.
- **Taps during VO:** `body.vo-busy`.
- **Page lifetime:** the mount token (`K.ctx` / `alive()`).
- **Swiftie:** `setSwMood`.
- **Attached parts:** the bot's `rideAlong` (File2).
- **Dev aids:** `?slide=N`, `?dev=1` / `?nav=1` (navigator, mute, 16:9 frame), File1's `&sf=1..4` / `&sf=end` levels, `?still`.
- **Tools:**
  - File2: `tools/lessons.py`, `tools/build_vo.py`, `tools/gen_vo_manifest.py`, `tools/gen_asset_sizes.js`.
  - File1 extras: `tools/edge_vo.py`, `tools/build_factory_lipsync.cjs`, `tools/qa_cover.cjs`, `qa_avatar_circle.cjs`, `qa_dev_navigation.cjs`, `qa_factory_bleed.cjs`.
- **QA sources:**
  - `C:\Users\ASUS\Downloads\Checklist.pdf` (images only, no text layer).
  - Google Sheets, read with the Google Sheets connector for the latest rows:
    - *Bugs Sheets* `157iaKxZ1YqxFEJdMdTW7Nz5zv93VNIB5PHnSPP97Kw8`;
    - *Horizontal-Subtraction-Bug-Sheet* `1kZoI82fgiSFTNFiyVLrbHR6Ox-lAEwVlN7qPQRlgnoQ`.
  - The older checklist [02]–[14] survives only in File8 / File9 code comments.
