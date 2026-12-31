"""MT03A01_L02_S07 - the lesson, page by page (SME deck MT03A01_L02_S07_Feedback_Revised.pptx, LXD Saifur).

The one place the content lives: every slide, its on-screen text and its VO lines. Writes
    card.json               - the card (also embedded in index.html, <script id="cardData">)
    tools/vo_script.json    - clip id -> Hindi line, for tools/edge_vo.py / tools/build_vo.py
and copies index.html to MT03A01_L02_S07.html (the same game under the skill code's name).

    python tools/lessons.py

Built on File1's shell (MT03A01_L01_S05: layout, buttons, phase screens, end screen, the HTO table and its block sizes);
the subtraction pages are app.js [pv hto vsub]. Lines are the deck's (2026-12-11), with its spelling slips fixed
(ब्लॉकस -> ब्लॉक्स, मे -> में, सैकड़ें -> सैकड़े, लाइये -> लाइए, लाएंगे -> लाएँगे, तैतीस -> तैंतीस, बची 6 इकाइयाँ -> बचीं).
Numbers the deck writes as digits inside a line are spoken as words. The user's decisions on the deck's conflicts
(CHANGES.md D1-D4): T2 is 352 - 226; the "बचीं" lines the step tables leave out are gone; IP1's third wrong try is per
box; IP5's late line follows page 13's pattern.
Round 21 (2026-12-15): the lines are the SME's VO sheet (MT03A01_L02_S07_VO Manifest.xlsx) and its recordings, with the same
kind of slips fixed (ब्लॉकस -> ब्लॉक्स, मे से -> में से, छ: -> छह); G4 and vo_g3_sub are gone (marked DELETE).
"""
import itertools, json, os, re, shutil, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CODE = "MT03A01_L02_S07"

VO = {}          # clip id -> line


def vo(cid, line):
    if cid in VO and VO[cid] != line:
        raise SystemExit(f"clip {cid} given two different lines")
    VO[cid] = line
    return cid


def late(cid):
    """«शाबाश» only for a first-try right answer: after a wrong one the same line without it"""
    t = VO[cid]
    assert t.startswith("शाबाश! "), cid
    return vo(cid + "_late", t[len("शाबाश! "):])


def split3(n):
    return {"h": n // 100, "t": n // 10 % 10, "o": n % 10}


COUNT = [f"vo_num_{i}" for i in range(1, 10)]
for i, w in enumerate(["एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"], 1):
    vo(f"vo_num_{i}", w)

# ---- shared lines -----------------------------------------------------------------------------------------
vo("vo_landing", "नमस्ते दोस्तों! मैं हूँ स्विफ्टी! आज हम तीन-अंकीय संख्याओं को घटाना सीखेंगे।")   # (user 2026-12-14, the QA checklist: «नमस्ते दोस्तों», the title, the lesson in one sentence, <= 10 s)
vo("vo_pt_tutorial", "ध्यान से देखिए और मेरे साथ जानिए। चलिए, शुरू करें!")
vo("vo_pt_guided", "बहुत बढ़िया! अब हम साथ मिलकर शुरू करते हैं। चलिए, साथ में करें!")
vo("vo_pt_practice", "वाह! अब आपकी बारी।")
CEL_VO = vo("vo_cel", "बहुत बढ़िया, दोस्त! तुमने कमाल कर दिया!")                                         # (user 2026-12-14: one of the QA checklist's standard end lines; was the deck's «शाबाश! आपने कर दिखाया।», page 16)
WR1 = vo("vo_vs_wr1", "बचे हुए ब्लॉक्स दोबारा गिनिए।")                     # pages 6-12, the 1st wrong try
# (round 46: the SME's WA1 lines for P1-P3's keypad, one per column - the column of the digit asked)
WA1 = {"o": vo("vo_wa1_o", "ध्यान से देखिए, कितनी इकाइयाँ बची हैं?"),
       "t": vo("vo_wa1_t", "ध्यान से देखिए, कितनी दहाइयाँ बची हैं?"),
       "h": vo("vo_wa1_h", "ध्यान से देखिए, कितने सैकड़े बचे हैं?")}
WR3_DIGIT = vo("vo_vs_wr3_digit", "सही अंक यह है।")                       # pages 9-12, the 3rd wrong try (one digit)
# (round 45, point 5: "in game, 2nd wrong attempt me no vo should play") vo_vs_think «फिर से सोचिए।» (WA2 on P4-P6) is gone
# (vo_source/replaced_r45/)
# (round 37, point 12: "in the pages where we have keypad, the Standardised VO will be …") one line per column, before its digit -
# vo_vs_ask_box «कितने बचे? इस डिब्बे में सही अंक लिखिए।» is gone (vo_source/replaced_r37/)
ASK_COL = {"o": vo("vo_ask_o", "कितनी इकाइयाँ बचीं? सही अंक पर टैप कीजिए।"),
           "t": vo("vo_ask_t", "कितनी दहाइयाँ बचीं? सही अंक पर टैप कीजिए।"),
           "h": vo("vo_ask_h", "कितने सैकड़े बचे? सही अंक पर टैप कीजिए।")}
# (round 37, points 5 / 8: "for inactivity VO while adding blocks should be «ikai/dahai/saikra bnaiye»") the idle reminder while the
# child builds names the column the next block goes in - every page where the child adds blocks (T2, T3, G1, G2)
MAKE = {"mk_h": vo("vo_mk_h", "सैकड़ा बनाइए।"), "mk_t": vo("vo_mk_t", "दहाई बनाइए।"), "mk_o": vo("vo_mk_o", "इकाई बनाइए।")}
ASK = vo("vo_vs_ask", "अब कितने बचे? सही संख्या चुनिए।")                    # pages 6-8 (unchanged)
# (round 52, the Lead: "If the child removes any Hundreds blocks and then taps Check, play: «इसमें शून्य सैकड़े घटाने हैं, यानी कुछ
# नहीं।»" - G2, G5) not recorded: an Edge TTS stand-in (tools/edge_vo.py) until the SME's take comes
ZERO_WRONG = vo("vo_zero_h", "इसमें शून्य सैकड़े घटाने हैं, यानी कुछ नहीं।")
# (round 45, point 4, the user's answer: a tap on the column that already lent is a plain wrong tap) vo_vs_nope «अभी इसकी ज़रूरत
# नहीं हैं।» is gone (vo_source/replaced_r45/)

slides = []

# ======== deck page 3 - Tutorial 1: 286 - 152 (no regrouping) - round 20, point 5: 386 -> 286 ========
slides.append({
    "id": "T1", "phase": "tutorial", "eis": "enactive", "type": "HTO_VSUB", "prompt_hi": "",
    "audio": {
        # (round 20, point 4: "full screen message" - the sum first, with this line; then the lower number is wiped away)
        # (round 37, point 13: "In starting of t1 we have to give context to user why he needs to do calculation … at starting where we
        # show two numbers which needs to be subtracted there we'll show the story context") the story over the sum, with T1's own
        # numbers (the user: keep 286 - 152); the user's «उनमे» written «उनमें». vo_t1_task is gone (vo_source/replaced_r37/)
        "story": vo("vo_t1_story", "एक दुकान में दो सौ छियासी खिलौने थे। उनमें से एक सौ बावन खिलौने बिक गए। अब कितने खिलौने बचे? आइए, पता करते हैं।"),
        # (round 45, point 3: "Need new VO when we show the table (numbers) after wiping the shop scene") over the written sum, before
        # its lower number is wiped; the user's «खिलोनों», «हमे», «मे» written «खिलौनों», «हमें», «में»
        "story1": vo("vo_t1_story1", "बचे हुए खिलौनों की संख्या पता करने के लिए, हमें दो सौ छियासी में से एक सौ बावन घटाने होंगे।"),
        "intro": vo("vo_t1_intro", "पहले ब्लॉक्स की सहायता से दो सौ छियासी बनाते हैं।"),
        "digits": vo("vo_t1_digits", "दो सौ छियासी में दो सैकड़े, आठ दहाइयाँ और छह इकाइयाँ हैं।"),
        "build_h": vo("vo_t1_build_h", "यहाँ दो सैकड़े रखते हैं।"),
        "build_t": vo("vo_t1_build_t", "आठ दहाइयों के लिए आठ बंडल रखते हैं।"),
        "build_o": vo("vo_t1_build_o", "और छह इकाइयों के लिए छह ब्लॉक्स रखते हैं।"),
        "built": vo("vo_t1_built", "यह हमने ब्लॉक्स से संख्या दो सौ छियासी बना ली।"),
        "sub": vo("vo_t1_sub", "अब दो सौ छियासी में से एक सौ बावन घटाते हैं।"),
        # (round 20, point 5: "Add the highlighted text") Swiftie's hand takes the two ones away on «एक» and «दो» (data.tapw)
        # (round 52: the SME's new takes - «हटा…» -> «घटा…»; vo_t1_rm_t / _rm_h replace round 51's splices)
        "rm_o": vo("vo_t1_rm_o", "पहले इकाइयाँ घटाते हैं, छह में से दो इकाइयाँ घटाते हैं, एक, दो।"),
        "left_o": vo("vo_t1_left_o", "छह में से दो इकाइयाँ घटाने पर बचीं, चार इकाइयाँ।"),
        "rm_t": vo("vo_t1_rm_t", "अब आप दहाइयाँ घटाइए। आठ दहाइयों में से पाँच दहाइयाँ घटाइए।"),
        "left_t": vo("vo_t1_left_t", "आठ में से पाँच दहाइयाँ घटाने पर बचीं, तीन दहाइयाँ।"),    # (round 20, point 5 - CHANGES.md R1: after the tens)
        "rm_h": vo("vo_t1_rm_h", "दो सैकड़ों में से एक सैकड़ा घटाइए।"),
        "left_h": vo("vo_t1_left_h", "दो में से एक सैकड़ा घटाने पर बचा, एक सैकड़ा।"),            # (round 20, point 5 - R1: after the hundreds)
        "total": vo("vo_t1_total", "दो सौ छियासी में से एक सौ बावन घटाने पर हमें मिले, एक सैकड़ा, तीन दहाइयाँ और चार इकाइयाँ, यानी एक सौ चौंतीस।")},
    "lit": {"intro": [["दो सौ छियासी", "a"]], "built": [["दो सौ छियासी", "a"]],
            "story": [["दो सौ छियासी", "a"], ["एक सौ बावन", "b"]], "story1": [["दो सौ छियासी", "a"], ["एक सौ बावन", "b"]]},
    # (round 39: "… no need text other than numbers there") the story is shown as a picture (the toy shop), not as text: no story_hi
    # nudge: (round 20, point 5: "The hand nudge for removing tens should appear immediately when that step begins ... Only on
    # this screen") the hand on the tens as their step starts; tapw: the words the hand takes each block on
    "data": {"a": 286, "b": 152, "mode": "tut", "build": "hand", "hand": ["o"], "count": True, "count_clips": COUNT,
             "nudge": ["t"], "tapw": {"o": ["एक, दो", "दो।"]}}})

# ======== deck page 4 - Tutorial 2: 372 - 226 (break a दहाई) - D1; round 20, point 6: 352 -> 372 ========
slides.append({
    "id": "T2", "phase": "tutorial", "eis": "enactive", "type": "HTO_VSUB", "prompt_hi": "",
    "audio": {
        "task": vo("vo_t2_task", "अब तीन सौ बाहत्तर में से दो सौ छब्बीस घटाना है। आइए, इसे घटाना सीखते हैं।"),
        # (round 20, point 6: "The child adds the numbers (no auto-build)") T3's lines, with T2's number
        "intro": vo("vo_t2_intro", "अब आप ब्लॉक्स की सहायता से तीन सौ बाहत्तर बनाइए।"),
        "build": vo("vo_t2_build", "पहले तीन सैकड़े, फिर सात दहाइयाँ और दो इकाइयाँ रखिए।"),
        "built": vo("vo_t2_built", "बहुत बढ़िया! आपने ब्लॉक्स से तीन सौ बाहत्तर बना लिया।"),
        "sub": vo("vo_t2_sub", "अब तीन सौ बाहत्तर में से दो सौ छब्बीस घटाते हैं।"),
        "cant_o": vo("vo_t2_cant_o", "पहले इकाइयाँ घटाते हैं। दो में से छह इकाइयाँ नहीं घटाई जा सकतीं, चूँकि छह बड़ी संख्या है और दो छोटी।"),
        # (round 37, point 3: "in t2, every action will be performed by kid, and when we break tens blocks to ones then show hand nudge and
        # kid will tap on it and then it will go inside ones column and break") vo_t2_open_o is gone (vo_source/replaced_r37/): the
        # child is asked to tap a ten, the hand on it; then G2's line for what happened
        "tap_o": vo("vo_t2_tap_t", "तो एक दहाई पर टैप करके उसे इकाइयों में बदलिए।"),
        "opened_o": "vo_g2_opened_o",
        "now_o": vo("vo_t2_now_o", "अब यहाँ बारह इकाइयाँ हो गईं।"),
        # (round 46: the SME's new take - the child takes the ones away; round 52: «… घटाइए», the SME's new takes)
        "rm_o": vo("vo_t2_rm_o", "अब आप इनमें से छह इकाइयाँ घटाइए।"),
        "left_o": vo("vo_t2_left_o", "बचीं छह इकाइयाँ।"),
        "rm_t": vo("vo_t2_rm_t", "अब छह में से दो दहाइयाँ घटाइए।"),      # (round 20, point 6 - CHANGES.md R2: 7 - 1 = 6 tens)
        # (round 52, the Lead: "T2: Tutorial Screen - VO added") after the tens and after the hundreds, as left_o after the ones;
        # the Lead's «बची» written «बचीं» (plural, as left_o - the same slip fixed in round 1)
        "left_t": vo("vo_t2_left_t", "बचीं चार दहाइयाँ।"),
        "rm_h": vo("vo_t2_rm_h", "तीन में से दो सैकड़े घटाइए।"),
        "left_h": vo("vo_t2_left_h", "बचा एक सैकड़ा।"),
        "total": vo("vo_t2_total", "तीन सौ बाहत्तर में से दो सौ छब्बीस घटाने पर हमें मिले, एक सैकड़ा, चार दहाइयाँ और छह इकाइयाँ, यानी एक सौ छियालीस।"),
        **MAKE},   # (round 52, the Lead: "VO Removal: Delete vo_t2_rule completely." - vo_source/replaced_r52/)
    # (round 3, point 2: "when it says jab upper kam ho … highlight the number") ऊपर 2 < नीचे 6 (amber); the दहाई that gave one
    # (7 -> 6) and its column; the ones it became (12) and their column
    # (round 21, row 1: "Highlight missing hain. When VO plays: पहले तीन सैकड़े, फिर सात दहाइयाँ और दो इकाइयाँ रखिए।") each place's
    # digit and column light as it is said, as on G1
    "lit": {"intro": [["तीन सौ बाहत्तर", "a"]], "built": [["तीन सौ बाहत्तर", "a"]],
            "build": [["तीन सैकड़े", "a.h"], ["तीन सैकड़े", "col.h"], ["सात दहाइयाँ", "a.t"], ["सात दहाइयाँ", "col.t"],
                      ["दो इकाइयाँ", "a.o"], ["दो इकाइयाँ", "col.o"]]},
    # (round 20, point 6: "Remove the counting VO while subtracting" · "Only the required blocks are tappable")
    # (round 37, point 3: "… and user will tap on ones blocks to remove") hand: [] - the child takes the ones away too
    # (round 38: "user should be able to remove any blocks not specific one also all blocks should have pulse not specific") no
    # "only" (round 20, point 6) - any block of the column takes a tap, and every one of them pulses
    "data": {"a": 372, "b": 226, "mode": "tut", "build": "child", "hand": [], "count": False}})

# ======== deck page 5 - Tutorial 3: 439 - 166 (break a सैकड़ा) - round 20, point 7: 426 -> 439, 153 -> 166 ========
slides.append({
    "id": "T3", "phase": "tutorial", "eis": "enactive", "type": "HTO_VSUB", "prompt_hi": "",
    "audio": {
        "task": vo("vo_t3_task", "चार सौ उनतालीस में से एक सौ छियासठ घटाना है। इसे घटाते हैं।"),
        "intro": vo("vo_t3_intro", "अब ब्लॉक्स की सहायता से चार सौ उनतालीस बनाइए।"),
        "build": vo("vo_t3_build", "पहले चार सैकड़े, फिर तीन दहाइयाँ और नौ इकाइयाँ रखिए।"),
        "built": vo("vo_t3_built", "बहुत बढ़िया! आपने ब्लॉक्स से चार सौ उनतालीस बना लिया।"),
        "sub": vo("vo_t3_sub", "अब चार सौ उनतालीस में से एक सौ छियासठ घटाते हैं।"),
        "rm_o": vo("vo_t3_rm_o", "पहले इकाइयाँ घटाइए। नौ में से छह इकाइयाँ घटाइए।"),   # (round 52: «हटाइए» -> «घटाइए» here and below, the SME's new takes)
        "left_o": vo("vo_t3_left_o", "अब तीन इकाइयाँ बचीं।"),
        "cant_t": vo("vo_t3_cant_t", "अब दहाइयाँ घटाते हैं। तीन में से छह दहाइयाँ नहीं घटा सकते।"),
        # (round 37, the user's answer: T3's borrow is the child's tap too) vo_t3_open_t is gone (vo_source/replaced_r37/)
        "tap_t": vo("vo_t3_tap_h", "तो एक सैकड़े पर टैप करके उसे दहाइयों में बदलिए।"),
        "opened_t": vo("vo_t3_opened_t", "ये एक सैकड़ा, दस दहाइयों में बदल गया।"),
        "now_t": vo("vo_t3_now_t", "अब तेरह दहाइयाँ हो गईं।"),
        "rm_t": vo("vo_t3_rm_t", "अब तेरह में से छह दहाइयाँ घटाइए।"),
        "left_t": vo("vo_t3_left_t", "सात दहाइयाँ बचीं।"),
        "rm_h": vo("vo_t3_rm_h", "तीन में से एक सैकड़ा घटाइए।"),
        "left_h": vo("vo_t3_left_h", "दो सैकड़े बचे।"),
        "total": vo("vo_t3_total", "चार सौ उनतालीस में से एक सौ छियासठ घटाने पर दो सैकड़े, सात दहाइयाँ और तीन इकाइयाँ बचीं। यानी दो सौ तिहत्तर।"), **MAKE},
    "lit": {"intro": [["चार सौ उनतालीस", "a"]], "built": [["चार सौ उनतालीस", "a"]],
            # (round 21, row 1) each place lights as the build line says it
            "build": [["चार सैकड़े", "a.h"], ["चार सैकड़े", "col.h"], ["तीन दहाइयाँ", "a.t"], ["तीन दहाइयाँ", "col.t"],
                      ["नौ इकाइयाँ", "a.o"], ["नौ इकाइयाँ", "col.o"]]},
    # (round 20, point 7: "remove the counting VO while blocks are being removed" · "Add a hand nudge on blocks after 12 seconds
    # of inactivity") idle1: the hand with the 1st reminder while the child takes blocks away
    "data": {"a": 439, "b": 166, "mode": "tut", "build": "child", "hand": [], "count": False, "idle1": True}})

# ======== deck pages 6-8 - Guided 1-3: build (or not), take away, pick the number ========
def guided(sid, a, b, opts, au, build, lit=None, extra=None):
    # (round 37, point 6: "In g1, to p3 instruction panel should have only «ghataiye» text") - was «ब्लॉक हटाकर घटाइए।»
    s = {"id": sid, "phase": "guided", "eis": "iconic", "type": "HTO_VSUB", "prompt_hi": "घटाइए।",
         "audio": dict(au, ask=ASK, wr1=WR1, **(MAKE if build == "child" else {})), "lit": lit or {},
         "data": {"a": a, "b": b, "mode": "guided", "build": build, "answer": "mcq", "options": opts, "count": False,
                  "bot": True, "bg": "workshop", "check": True}}   # (round 3, point 6: the bot holding the sum; round 4, point 6: its workshop; round 52: the Check button - app.js removeCol)
    # (round 20, points 9-11: "Remove counting VO while subtracting" on G1, G2, G3)
    s["data"].update(extra or {})
    late(s["audio"]["correct"]); s["audio"]["correct_late"] = s["audio"]["correct"] + "_late"
    return s

slides.append(guided("G1", 469, 215, [254, 244, 684], {
    "prompt": vo("vo_g1_prompt", "चार सौ उनहत्तर में से दो सौ पंद्रह घटाइए।"),
    "build": vo("vo_g1_build", "सबसे पहले चार सौ उनहत्तर बनाइए, जिसमें चार सैकड़े, छह दहाइयाँ और नौ इकाइयाँ हैं।"),
    # (round 52: the SME's new takes - built and sub trimmed, «हटाइए» -> «घटाइए»)
    "built": vo("vo_g1_built", "बहुत बढ़िया!"),
    "sub": vo("vo_g1_sub", "अब इनमें दो सौ पंद्रह घटाते हैं। दो सौ पंद्रह में दो सैकड़े, एक दहाई और पाँच इकाइयाँ हैं।"),
    "rm_o": vo("vo_g1_rm_o", "अब नौ में से पाँच इकाइयाँ घटाइए।"),
    "rm_t": vo("vo_g1_rm_t", "अब छह में से एक दहाई घटाइए।"),
    "rm_h": vo("vo_g1_rm_h", "अब चार में से दो सैकड़े घटाइए।"),
    # (round 52, the Lead, G1: "Incorrect removal: Restore all blocks … Play the relevant instructional VO … Use only the final
    # instructional phrase from the corresponding VO files") the SME's recordings of those phrases - after a wrong Check
    "wa_o": vo("vo_g1_rm_o_wa", "पाँच इकाइयाँ घटाइए।"),
    "wa_t": vo("vo_g1_rm_t_wa", "एक दहाई घटाइए।"),
    "wa_h": vo("vo_g1_rm_h_wa", "दो सैकड़े घटाइए।"),
    "h2": vo("vo_g1_h2", "दो सैकड़े, पाँच दहाइयाँ और चार इकाइयाँ बची हैं।"),
    "reveal": vo("vo_g1_reveal", "सही उत्तर दो सौ चौवन है।"),
    "correct": vo("vo_g1_correct", "शाबाश! चार सौ उनहत्तर में से दो सौ पंद्रह घटाने पर दो सौ चौवन बचे।")}, "child",
    # (round 4, point 4: "jisme X saikre, Y dahai or Z ikai - highlight the number") / point 8: as on T1-T3
    {"build": [["चार सौ उनहत्तर", "a"], ["चार सैकड़े", "a.h"], ["चार सैकड़े", "col.h"], ["छह दहाइयाँ", "a.t"], ["छह दहाइयाँ", "col.t"],
               ["नौ इकाइयाँ", "a.o"], ["नौ इकाइयाँ", "col.o"]],
     "sub": [["दो सौ पंद्रह घटाते", "b"]]},   # (round 52: «… चार सौ उनहत्तर बना ली» is gone from the built line, and its light)
    {"dimB": True}))   # (round 20, point 9: "Display the subtraction expression (469 − 215) on screen, then fade 215 when the child needs to create the required blocks")

# (round 52, the Lead, G2: "Display 345 blocks in PV table pehle se. Delete the VO vo_g2_build.") built from the start, as G3 -
# vo_g2_build and the child's build (its «… बनाइए» reminders) are gone (vo_source/replaced_r52/)
slides.append(guided("G2", 345, 37, [308, 312, 318], {
    "prompt": vo("vo_g2_prompt", "तीन सौ पैंतालीस में से सैंतीस घटाइए।"),
    "sub": vo("vo_g2_sub", "सैंतीस में तीन दहाइयाँ और सात इकाइयाँ हैं।"),   # (round 52: the SME's new take, trimmed)
    "regroup_o": vo("vo_g2_regroup_o", "पाँच में से सात इकाइयाँ नहीं घटाई जा सकतीं, तो एक दहाई को इकाइयों में बदलिए।"),   # (round 20, point 10)
    "opened_o": vo("vo_g2_opened_o", "ये एक दहाई, दस इकाइयों में बदल गई।"),
    "now_o": vo("vo_g2_now_o", "अब यहाँ पंद्रह इकाइयाँ हो गईं।"),
    "rm_o": vo("vo_g2_rm_o", "अब इनमें से सात इकाइयाँ घटाइए।"),   # (round 52: «हटाइए» -> «घटाइए», the SME's new takes)
    "rm_t": vo("vo_g2_rm_t", "अब तीन में से तीन दहाइयाँ घटाइए।"),
    "zero_h": vo("vo_g2_zero_h", "सैकड़ों में से शून्य सैकड़ा घटाना है। शून्य यानी कुछ नहीं।"),
    "zw_h": ZERO_WRONG,   # (round 52: hundreds taken away and Check tapped)
    "h2": vo("vo_g2_h2", "तीन सैकड़े, शून्य दहाइयाँ और आठ इकाइयाँ बची हैं।"),
    "reveal": vo("vo_g2_reveal", "सही उत्तर तीन सौ आठ है।"),
    "correct": vo("vo_g2_correct", "शाबाश! तीन सौ पैंतालीस में से सैंतीस घटाने पर तीन सौ आठ बचे।")}, False,
    {"sub": [["सैंतीस", "b"]], "now_o": [["पंद्रह इकाइयाँ", "a.o"], ["पंद्रह इकाइयाँ", "col.o"]]}))

slides.append(guided("G3", 437, 184, [253, 353, 243], {
    "prompt": vo("vo_g3_prompt", "चार सौ सैंतीस में से एक सौ चौरासी घटाइए।"),
    # (round 21: the SME's sheet marks vo_g3_sub DELETE - the bot shows the whole sum from the start)
    "rm_o": vo("vo_g3_rm_o", "पहले इकाइयाँ घटाइए।"),
    "regroup_t": vo("vo_g3_regroup_t", "तीन में से आठ दहाइयाँ नहीं घटाई जा सकतीं, तो एक सैकड़ा दहाइयों में बदलिए।"),   # (round 20, point 11)
    "rm_t": vo("vo_g3_rm_t", "तेरह में से आठ दहाइयाँ घटाइए।"),   # (round 52: «हटाइए» -> «घटाइए», the SME's new takes)
    "rm_h": vo("vo_g3_rm_h", "अब तीन में से एक सैकड़ा घटाइए।"),
    "h2": vo("vo_g3_h2", "यहाँ दो सैकड़े, पाँच दहाइयाँ और तीन इकाइयाँ बची हैं।"),
    "reveal": vo("vo_g3_reveal", "सही उत्तर दो सौ तिरपन है।"),
    "correct": vo("vo_g3_correct", "शाबाश! चार सौ सैंतीस में से एक सौ चौरासी घटाने पर दो सौ तिरपन बचे।")}, False,
    extra={"anyBlock": True}))   # (round 45, point 4: G3 to the last page)

# (round 21, row 4: "Delete G4.") deck page 9 - Guided 4 (find & fix, 342 - 128) is gone, with its 8 lines

# ======== deck pages 10-12 - Independent practice 1-3: blocks, the answer typed column by column ========
PLACE_LEFT = {"h": ("सैकड़ा", "सैकड़े"), "t": ("दहाई", "दहाइयाँ"), "o": ("इकाई", "इकाइयाँ")}
NUMW = ["शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"]


def left_line(k, n):
    w1, wn = PLACE_LEFT[k]
    if n == 1:
        return f"यहाँ एक {w1} बचा है।" if k == "h" else f"यहाँ एक {w1} बची है।"
    return f"यहाँ {NUMW[n]} {wn} बचे हैं।" if k == "h" else f"यहाँ {NUMW[n]} {wn} बची हैं।"


def practice(sid, a, b, tint, au, extra=None, lit=None, phase="practice", cp=None):
    """(round 52, the Lead: "Rename P1 to G4", "Rename P2 to G5", and «अब आपकी बारी।» after G6 - so P3 is G6) the keypad pages, now
    G4-G6 of the guided part (phase); their clips keep their ids (cp: the P1-P3 prefix of vo_p1_wr2_o …)"""
    R = split3(a - b)
    au = dict(au, wr3=WR3_DIGIT, **{"ask_" + k: c for k, c in ASK_COL.items()}, **{"wr1_" + k: c for k, c in WA1.items()})
    for k in "hto":
        au["wr2_" + k] = vo(f"vo_{(cp or sid).lower()}_wr2_{k}", left_line(k, R[k]))
    if "correct_late" not in au:
        late(au["correct"]); au["correct_late"] = au["correct"] + "_late"
    # (round 45, point 4: "for removing the blocks from g3 to last page … user can tap any other blocks also, but only required
    # column's blocks will pulse") anyBlock: every block takes a tap; a wrong one wiggles, the 3rd plays the reminder
    d = {"a": a, "b": b, "mode": "practice", "build": False, "answer": "type", "bg": "workshop", "bot": True, "anyBlock": True,
         "check": True}   # (round 52, the Lead's notes 2-5: the Check button on every guided page)   # (round 2, point 10: no robot; round 3, point 6: the charging bot; round 5, point 9: the G pages' workshop bg)
    d.update(extra or {})
    # (round 37, point 6) was «ब्लॉक हटाकर घटाइए और उत्तर लिखिए।»
    return {"id": sid, "phase": phase, "eis": "iconic", "type": "HTO_VSUB", "prompt_hi": "घटाइए।",
            "audio": au, "data": d, "lit": lit or {}}

# (round 52, the Lead: "P1 → G4: Rename P1 to G4. Delete the VO vo_p1_order.") vo_source/replaced_r52/
slides.append(practice("G4", 461, 228, "#7C5CFF", {
    "intro": vo("vo_p1_intro", "चार सौ इकसठ में से दो सौ अट्ठाईस घटाइए।"),
    "need_o": vo("vo_p1_need_o", "एक दहाई के बंडल को इधर लाइए।"),
    # (round 3, point 8: the reminder after the ten is brought was still «एक दहाई के बंडल को इधर लाइए») the line after it
    "lent_o": vo("vo_p1_lent_o", "अब इसमें से आठ इकाइयाँ घटाइए।"),   # (round 52: the SME's new take)
    "go_t": vo("vo_vs_go_t", "अब दहाइयाँ घटाइए।"),
    "go_h": vo("vo_vs_go_h", "अब सैकड़े घटाइए।"),
    "correct": vo("vo_p1_correct", "शाबाश! चार सौ इकसठ में से दो सौ अट्ठाईस घटाने पर बचे दो सौ तैंतीस।")}, phase="guided", cp="P1"))

# (round 52, the Lead: "P2 → G5: Rename P2 to G5. Delete the VO vo_p2_zero_h." - vo_source/replaced_r52/) the hundreds: «अब सैकड़े
# घटाइए।» (the user's answer: G4's line), the Check button live from the start; hundreds taken + Check: «इसमें शून्य सैकड़े …»
slides.append(practice("G5", 563, 42, "#FF7A59", {
    "intro": vo("vo_p2_intro", "पाँच सौ तिरसठ में से बयालीस घटाइए।"),   # (round 52: the SME's new takes - trimmed, and shorter go lines)
    "go_o": vo("vo_p2_go_o", "इकाइयाँ घटाइए।"),
    "go_t": vo("vo_p2_go_t", "अब दहाइयाँ घटाइए।"),
    "go_h": "vo_vs_go_h",
    "zw_h": ZERO_WRONG,
    "correct": vo("vo_p2_correct", "शाबाश! पाँच सौ इक्कीस बचे।"),
    # (round 21: the SME's sheet changed the correct line but kept its late twin - recorded as written)
    "correct_late": vo("vo_p2_correct_late", "पाँच सौ इक्कीस ब्लॉक्स बचे।")},
    lit={"correct": [["पाँच सौ इक्कीस", "q"]], "correct_late": [["पाँच सौ इक्कीस", "q"]]}, phase="guided", cp="P2"))

# (round 52, the Lead: «अब आपकी बारी।» "after G6 and before the Game" - P3 is G6)
slides.append(practice("G6", 518, 263, "#00B8A9", {
    "intro": vo("vo_p3_intro", "पाँच सौ अठारह में से दो सौ तिरसठ घटाइए।"),
    "go_o": vo("vo_p3_go_o", "इकाइयाँ घटाइए।"),   # (round 52: the SME's new takes - shorter)
    "regroup_t": vo("vo_p3_regroup_t", "एक सैकड़ा यहाँ लाकर दस दहाइयों में बदलिए।"),
    "now_t": vo("vo_p3_now_t", "अब दहाइयाँ घटाइए।"),
    "go_h": vo("vo_p3_go_h", "अब सैकड़े घटाइए।"),
    "correct": vo("vo_p3_correct", "शाबाश! दो सौ पचपन बचे।"),
    "correct_late": vo("vo_p3_correct_late", "दो सौ पचपन ब्लॉक्स बचे।")},   # (round 21: as P2)
    lit={"correct": [["दो सौ पचपन", "q"]], "correct_late": [["दो सौ पचपन", "q"]]}, phase="guided", cp="P3"))

# ======== deck pages 13-15 - Independent practice 4-6: numbers only - round 2, point 13: «स्विफ्टी का रॉकेट» ========
# one game over three pages: each right answer is a fuel can that fills a third of Swiftie's rocket; after P6 it lifts off
# (round 37, point 11: "The table should look like this (uploaded image) these images have three questions for three screens") the
# answer row shows two of its digits and a "?"; the cans carry one digit each - ask: the column of the "?", opts: the cans' digits.
# WA1 the wiggle and the wrong sound (no line); WA2 that column's borrowing and its two digits lit (round 45: no line - «फिर से
# सोचिए।» is gone); WA3 the reveal
def mental(sid, a, b, ask, opts, au, stage):
    if "correct_late" not in au:
        late(au["correct"]); au["correct_late"] = au["correct"] + "_late"
    assert split3(a - b)[ask] in opts, sid
    # (round 46: "in p4 to p6, when VO says «...lekin ek ank chuta hi..» then highlight the missing block with sync of VO") the "?"
    # box lights as the line comes to it and stays lit to the line's end: «एक अंक छूटा हुआ है …» (P4); P5 / P6's line does not say
    # it, so from «सही अंक …»
    t = VO[au["prompt"]]; i = t.find("एक अंक छूटा")
    i = i if i >= 0 else t.find("सही अंक")
    lit = {"prompt": [[t[i:].rstrip(), "q." + ask]]} if i >= 0 else {}
    return {"id": sid, "phase": "practice", "eis": "symbolic", "type": "HTO_ROCKET", "prompt_hi": "सही संख्या वाला ईंधन का डिब्बा चुनिए।",
            "audio": au, "data": {"a": a, "b": b, "ask": ask, "options": opts, "stage": stage, "of": 3, "bg": "space"}, "lit": lit}

# (round 37) the three column-by-column h2 lines (round 20) are gone: WA2 is «फिर से सोचिए।» with the "?" column's borrowing shown
slides.append(mental("P4", 832, 371, "h", [5, 4, 3], {
    # (round 3, point 10: no moon) the journey is up to space, one level per right answer
    "game": vo("vo_p4_game", "आइए, स्विफ्टी के साथ अंतरिक्ष की सैर पर चलें! हर सही उत्तर से रॉकेट में ईंधन भरेगा, और रॉकेट उड़ता रहेगा।"),
    "prompt": vo("vo_p4_prompt", "आठ सौ बत्तीस में से तीन सौ इकहत्तर घटाया है, लेकिन एक अंक छूटा हुआ है। सही अंक चुनिए।"),
    "reveal": vo("vo_p4_reveal", "सही अंक चार है।"),
    "correct": vo("vo_p4_correct", "शाबाश! आपने सही अंक चुन लिया।")}, 1))
slides.append(mental("P5", 897, 230, "o", [0, 1, 7], {
    "prompt": vo("vo_p5_prompt", "घटाइए और सही अंक चुनिए।"),
    "reveal": vo("vo_p5_reveal", "सही अंक सात है।"),
    # (round 46: "P5/P6: शाबाश! आपने सही अंक चुन लिया। (after WA: आपने सही अंक चुन लिया।)") P4's two clips - the same words
    "correct": "vo_p4_correct", "correct_late": "vo_p4_correct_late"}, 2))
slides.append(mental("P6", 723, 458, "t", [3, 6, 7], {
    "prompt": vo("vo_p6_prompt", "घटाइए और सही अंक चुनिए।"),
    "reveal": vo("vo_p6_reveal", "सही अंक छह है।"),
    "correct": "vo_p4_correct", "correct_late": "vo_p4_correct_late",   # (round 46, as P5)
    "launch": vo("vo_p6_launch", "वाह! हम अंतरिक्ष में पहुँच गए!")}, 3))   # (round 3, point 10: said once it arrives; no moon)

# ======== deck page 16 - the end ========
slides.append({"id": "CEL", "phase": "practice", "eis": "enactive", "type": "CELEBRATION", "prompt_hi": "", "audio": {"prompt": CEL_VO}, "data": {}})

phase_n = {}
for s in slides:
    phase_n[s["phase"]] = phase_n.get(s["phase"], 0) + 1


# ---- cue times: where a line names each place (the column lights then) ----------------------------------------
def clip_len(cid):
    f = os.path.join(ROOT, "assets", "voiceover", cid + ".ogg")
    if not os.path.exists(f):
        return None
    try:
        return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                                    capture_output=True, text=True).stdout.strip())
    except Exception:
        return None


def weight(t):
    t = re.sub(r"\d{2,}", "ooooooo", t); t = re.sub(r"\d", "ooo", t)
    return len(re.sub(r"[।,.!?—;:]", "oo", t))


_SEGS = {}


def segments(cid, k):
    """the clip's speech as k stretches split at its k-1 longest pauses (>= 0.2s), or None when it has fewer (File1's)"""
    if (cid, k) not in _SEGS:
        f = os.path.join(ROOT, "assets", "voiceover", cid + ".ogg"); dur = clip_len(cid); out = None
        if dur and k > 1:
            err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-af", "silencedetect=n=-35dB:d=0.2", "-f", "null", "-"],
                                 capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
            st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", err)]; en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
            gaps = [(a, b) for a, b in zip(st, en) if a > 0.3 and b < dur - 0.2]
            if len(gaps) >= k - 1:
                text = VO.get(cid, ""); marks = [m.end() for m in re.finditer(r"[।!?—;:]\s*", text) if m.end() < len(text.rstrip())]
                if len(marks) == k - 1 and weight(text):
                    exp = [0.28 + weight(text[:i]) / weight(text) * (dur - 0.64) for i in marks]
                    cost = lambda c: sum(abs((g[0] + g[1]) / 2 - e) for g, e in zip(c, exp)) - 2.0 * sum(g[1] - g[0] for g in c)
                    gaps = list(min(itertools.combinations(gaps, k - 1), key=cost))
                else:
                    gaps = sorted(sorted(gaps, key=lambda g: g[0] - g[1])[:k - 1])
                edges = [0.28] + [x for g in gaps for x in g] + [dur - 0.36]
                out = [(edges[2 * j], edges[2 * j + 1]) for j in range(k)]
        _SEGS[(cid, k)] = out
    return _SEGS[(cid, k)]


def speech_starts(cid, d=0.08):
    """the starts of the clip's speech stretches (pauses >= d s; blips under 0.06 s are not speech)"""
    f = os.path.join(ROOT, "assets", "voiceover", cid + ".ogg"); dur = clip_len(cid)
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-af", f"silencedetect=n=-35dB:d={d}", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", err)]; en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    out = []
    for i, e in enumerate(en):
        nxt = st[i + 1] if i + 1 < len(st) else dur
        if e < dur - 0.05 and nxt - e >= 0.06:
            out.append(e)
    return out


def frac(cid, i):
    """where character i of clip cid's line is spoken, as a share of the clip"""
    text = VO[cid]; dur = clip_len(cid)
    if not dur:
        return round(.06 + .88 * weight(text[:i]) / weight(text), 3)
    parts = [m.end() for m in re.finditer(r"[।!?—;:]\s*", text) if m.end() < len(text.rstrip())]
    segs = segments(cid, len(parts) + 1) if parts else None
    if segs:
        bounds = [0] + parts + [len(text)]; j = max(n for n in range(len(segs)) if bounds[n] <= i)
        chunk = text[bounds[j]:bounds[j + 1]]; a, b = segs[j]
        return round((a + weight(text[bounds[j]:i]) / max(1, weight(chunk)) * (b - a)) / dur, 3)
    return round((0.28 + weight(text[:i]) / weight(text) * (dur - 0.28 - 0.36)) / dur, 3)


PLACE_RX = {"h": r"(\S+) सैकड़", "t": r"(\S+) दहा", "o": r"(\S+) इका"}


def places(cid, start=0):
    """[h, t, o] - the times of the number words before each place word (from character `start`); None where absent"""
    text = VO[cid]; out = []; pos = start
    for k in "hto":
        m = re.compile(PLACE_RX[k]).search(text, pos)
        if not m:
            out.append(None); continue
        out.append(frac(cid, m.start(1))); pos = m.end()
    return out


def takeaway(cid):
    """(round 20 follow-up) a line of sentences «X में से Y <place> घटाने पर Z … बचती है।» - per sentence
    [its column, when X is said, when Y is said]"""
    text = VO[cid]; out = []
    for m in re.finditer(r"[^।]+।?", text):
        s0 = m.start() + len(m.group()) - len(m.group().lstrip())
        i = text.find("में से", s0, m.end())
        if i < 0:
            continue
        y0 = i + len("में से")
        while text[y0] == " ":
            y0 += 1
        part = text[y0:m.end()].split("घटाने")[0]
        col = next((k for w, k in PLACE_OF if w in part), None)
        out.append([col, frac(cid, s0), frac(cid, y0)])
    return out


def last_from(cid):
    """(round 21, row 2: "Inactivity me jo last sentence ho, wo play ho") where the clip's last sentence starts, in seconds - an idle
    reminder plays from there (app.js C.cue with {idle: true}); None for a one-sentence line. Sentences end at । ? !; the time is
    the start of that sentence's speech stretch (frac: the clip's own pauses), less a 0.06 s margin"""
    text = VO[cid].rstrip(); ends = [m.end() for m in re.finditer(r"[।?!]\s*", text) if m.end() < len(text)]
    dur = clip_len(cid)
    if not ends or not dur:
        return None
    t = frac(cid, ends[-1]) * dur
    # snapped to the end of the real pause nearest it (a short pause after «शाबाश!» can leave frac on its estimate); none near: no cut
    f = os.path.join(ROOT, "assets", "voiceover", cid + ".ogg")
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-af", "silencedetect=n=-35dB:d=0.15", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    en = [e for e in en if 0.3 < e < dur - 0.3]
    if not en or min(abs(e - t) for e in en) > 0.35:
        return None
    return round(max(0.0, min(en, key=lambda e: abs(e - t)) - 0.06), 2)


def at(cid, phrase, after=None):
    text = VO[cid]; i0 = text.index(after) + len(after) if after else 0
    return frac(cid, text.index(phrase, i0))


FILLER = ("अब ", "और ", "फिर ", "पहले ", "तो ", "इसलिए ", "हाँ! ", "आप ")   # (round 45: «अब आप छह में से …» - «आप» after «अब»)
PLACE_OF = (("सैकड़", "h"), ("दहा", "t"), ("इका", "o"))


def mese(cid, role=""):
    """round 2, point 6: a line «X में से Y …» - [when X is said, when Y is said, the column (or "n": the whole numbers),
    when Y ends (, when the answer Z of «… घटाने पर Z बचे» is said - the right-answer lines)]"""
    text = VO[cid]; m = text.find("में से")
    if m < 0:
        return None
    head = text[:m]; cut = max(head.rfind(c) for c in "।,!?—") + 1
    while head[cut:cut + 1] == " ":
        cut += 1
    for f in FILLER:
        if head.startswith(f, cut):
            cut += len(f)
    clause = head[cut:]; col = next((k for w, k in PLACE_OF if w in clause), "n")
    # (round 3, point 2: "386 में से 152 घटाने पर … the 152 remains highlighted") Y goes dark once it has been said
    y0 = m + len("में से "); e = re.compile(r"\s(?:घटा|हटा|नहीं)|[।,!?—]").search(text, y0)
    y1 = e.start() if e else len(text)
    # (round 4, point 8) «इनमें से सात इकाई …»: X is «these» - the place is Y's; (round 20) so is a bare number's: «आठ में से
    # पाँच दहाइयाँ …», «छह में से दो इकाइयाँ …»
    if col == "n" and (clause.strip() in ("इन", "इस", "इनमें", "इसमें") or (clause.strip() and " " not in clause.strip())):
        col = next((k for w, k in PLACE_OF if w in text[y0:y1]), "n")
    out = [frac(cid, cut), frac(cid, y0), col, frac(cid, y1)]
    # (round 4, points 3 / 8) «X में से Y घटाने पर Z बचे»: Z (the answer row) lights as it is said
    p = text.find("घटाने पर", y0)
    if p >= 0 and role.startswith(("correct", "end")):
        z = p + len("घटाने पर ")
        for f in ("बचे ", "हमें मिले, ", "हमें मिले "):
            if text.startswith(f, z):
                z += len(f)
        out.append(frac(cid, z))
    return out


def span(cid, phrase, after=None):
    """[when the phrase starts, when it ends] in clip cid"""
    text = VO[cid]; i0 = text.index(after) + len(after) if after else 0; i = text.index(phrase, i0)
    return [frac(cid, i), frac(cid, i + len(phrase))]


for s in slides:
    au, cues = s["audio"], {}
    if s["type"] in ("HTO_VSUB", "HTO_VFIX", "HTO_ROCKET"):
        for role, cid in au.items():
            if isinstance(cid, str) and cid in VO and "में से" in VO[cid]:
                cues["ab_" + role] = mese(cid, role)
    # (round 3, point 2) the numbers lit as a line says them: data "lit" = {role: [[phrase, target], ...]}
    for role, marks in s.pop("lit", {}).items():
        cues["lit_" + role] = [span(au[role], ph) + [tg] for ph, tg in marks]
    if s["type"] == "HTO_VSUB":
        if "digits" in au:
            cues["digits"] = places(au["digits"])
        if "sub" in au:
            t = VO[au["sub"]]; i = t.find("।") + 1
            cues["sub"] = [frac(au["sub"], 0) + .02, frac(au["sub"], max(0, i - 1)) * .9]
            # (round 45: the SME's sub lines end after their first sentence - no places named, so none lit)
            cues["subPlaces"] = places(au["sub"], i) if i < len(t.rstrip()) else []
            # (round 52: G2's new sub line is its old second sentence alone - «सैंतीस में तीन दहाइयाँ और सात इकाइयाँ हैं।» - it still
            # names the places, so they still light as it names them)
            if not cues["subPlaces"] and any(w in t for w, _ in PLACE_OF):
                cues["subPlaces"] = places(au["sub"])
        if "total" in au:
            p = places(au["total"], VO[au["total"]].find("पर"))
            cues["total"] = p + [at(au["total"], "यानी")]
        if "h2" in au:
            cues["h2"] = places(au["h2"])
        # (round 20, point 5) Swiftie's hand takes a block on each word in data.tapw («…, एक, दो।» - the line's last words): the
        # times its move starts, so that it presses 0.05 s into each word (its glide takes 0.38 s). The words' starts are the
        # clip's last speech stretches (silencedetect, pauses >= 0.08 s); without the clip, the text's estimate
        for k, words in s["data"].get("tapw", {}).items():
            cid = au["rm_" + k]; dur = clip_len(cid); st = speech_starts(cid) if dur else []
            if len(st) >= len(words):
                cues["taps_" + k] = [round(max(.02, (t + .05 - .38) / dur), 3) for t in st[-len(words):]]
            else:
                cues["taps_" + k] = [round(max(.02, at(cid, w) - .40 / (dur or 4.0)), 3) for w in words]
        for k in "hto":
            if "wr2_" + k in au:
                cues["wr2_" + k] = places(au["wr2_" + k])
            if "wr1_" + k in au:                                     # (round 46: the column beats as its name is said)
                cues["wr1_" + k] = places(au["wr1_" + k])
    if s["type"] == "HTO_VFIX":
        cues["wr2"] = places(au["wr2"])
    # (round 37: the rocket pages' h2 lines are gone - WA2 is «फिर से सोचिए।»)
    # (round 37, point 13) T1's story names its numbers itself (lit_story): «उनमें से …» is not a «X में से Y» line
    cues.pop("ab_story", None); cues.pop("ab_story1", None)   # (round 45: story1 lights its numbers by lit_story1)
    # (round 39) T1's toy shop moves on as each sentence after the first starts («उनमें से …», «अब कितने …», «आइए …»): the clip's
    # pauses of half a second and more; without the clip (or if they do not come out as three), the text's estimate
    if "story" in au:
        cid = au["story"]; dur = clip_len(cid); st = speech_starts(cid, .5) if dur else []
        heads = ["उनमें से", "अब कितने", "आइए"]
        cues["story_beats"] = [round(t / dur, 3) for t in st] if len(st) == len(heads) else [round(at(cid, h), 3) for h in heads]
    s["data"]["cues"] = cues

AUDIO_IDS = sorted(set(VO) | {"sfx_celebrate"})
card = {
    "version": "0.2",
    "skill_code": CODE,
    "lo_code": "MT03A01_L02",
    "grade": "G3",
    "attribute": "A01",
    "skill_type": "CORE",
    "part_label": "",
    "theme": "toybox",
    "title": {"hi": "3-अंकीय संख्याओं का घटाव", "en": "Regroup & subtract 3-digit numbers vertically"},
    # deck page 2: the title over the hundred-flat, ten-rod and cube hero (blue / green / orange)
    "landing_hero": {"kind": "hto_write", "a": 586, "b": 234},   # (round 12, point 4: the greeting's "ऊपर-नीचे लिखकर घटाना" - the sum written on a chalkboard; round 9 was "hto_break"; round 32, point 1: "don't need to show the carry/borrow" - a sum with no exchange, was 452 - 128; round 49: the chalkboard back - round 47's game cover undone; round 50: no blocks beside it)
    "skill_description_hi": "3-अंकीय संख्याओं को ऊपर-नीचे लिखकर घटाता है — पुनः समूहन (दहाई या सैकड़ा तोड़कर) के साथ और उसके बिना।",
    "phase_distribution": phase_n,
    "scaffold_rules": {"nudge_timeout_ms": {"tutorial": 12000, "guided": 12000, "practice": 12000, "independent": 12000},
                       "max_attempts": 3},
    "signals_expected": ["slide_entered", "slide_completed", "hto_sub_built", "hto_sub_demo_done", "hto_regroup", "mcq_correct",
                         "hto_sub_solved", "hto_sub_fixed", "mastery_score", "lesson_completed"],
    "assets": {"audio_ext": "ogg", "img_ext": "webp",
               "audio": {k: f"assets/voiceover/{k}.ogg" for k in AUDIO_IDS},
               "audio_text": {k: VO[k] for k in sorted(VO)},
               # (round 21, row 2) clip id -> where its last sentence starts (s): the idle reminders play from there
               "audio_last": {k: v for k in sorted(VO) for v in [last_from(k)] if v is not None}},
    "slides": slides,
}

# the celebration Swiftie (the end screen, lip-synced to OUR line - the track re-measured on every build)
import importlib.util as _ilu
_spec = _ilu.spec_from_file_location("make_lipsync", os.path.join(HERE, "make_lipsync.py")); _ml = _ilu.module_from_spec(_spec); _spec.loader.exec_module(_ml)
_cel = os.path.join(ROOT, "assets", "voiceover", CEL_VO + ".ogg")
_bits, _ms = _ml.lipsync(_cel) if os.path.exists(_cel) else ("0", 25)
card["end_anim"] = {"base": "assets/celebration/", "vo": CEL_VO,
    "meta": {"cols": 6, "frames": 36, "fw": 329, "fh": 440,
             "shabaash": {"src": "cel_shabaash.webp", "pre": [0, 1, 2, 3, 4, 5], "word": list(range(6, 30)), "post": list(range(30, 36))},
             "talk": {"src": "cel_talk.webp", "open": [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31, 32]},
             "idle": {"src": "cel_idle.webp", "loop": [0, 1, 2, 3, 4, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35]}},
    "track": {"bits": _bits, "step_ms": 25, "ms": _ms}}

with open(os.path.join(ROOT, "card.json"), "w", encoding="utf-8") as f:
    json.dump(card, f, ensure_ascii=False, indent=1)
with open(os.path.join(HERE, "vo_script.json"), "w", encoding="utf-8") as f:
    json.dump({k: VO[k] for k in sorted(VO)}, f, ensure_ascii=False, indent=1)

# embed the card in index.html, and keep the page title in step
idx = os.path.join(ROOT, "index.html")
html = open(idx, encoding="utf-8").read()
blob = json.dumps(card, ensure_ascii=False, indent=1)
html, n = re.subn(r'(<script type="application/json" id="cardData">\n).*?(\n</script>)',
                  lambda m: m.group(1) + blob + m.group(2), html, count=1, flags=re.S)
assert n == 1, "cardData block not found in index.html"
html = re.sub(r"<title>.*?</title>", f"<title>SwiftPAL · {card['skill_code']} · {card['title']['hi']}</title>", html, count=1)
open(idx, "w", encoding="utf-8", newline="\n").write(html)
shutil.copyfile(idx, os.path.join(ROOT, CODE + ".html"))
missing = [k for k in VO if not os.path.exists(os.path.join(ROOT, "assets", "voiceover", k + ".ogg"))]
print(f"card: {len(slides)} slides {phase_n} · {len(VO)} VO lines · {len(missing)} not on disk yet")
