# MT03A01_L02_S07 — change checklist and scorecard (SME deck `MT03A01_L02_S07_Feedback_Revised.pptx`, 16 pages)

Status key: ✅ DONE · ⚑ FLAGGED-BACK · ⏳ PENDING · N/C (nothing asked)

Proof key:
- **AP**: clicked through end to end by a headless auto-player (Chrome; VO at 2.5×). It taps the pulsing + buttons, the blocks, the keypad, the cards and the digits, with wrong tries where noted. Every run ended with 0 console errors.
- **SH**: a screenshot in `_review_shots/` (file name given).
- **VO**: the deck's line is in `card.json` → `assets.audio_text`, word for word after the spelling fixes below. Numbers are spoken as Hindi words (254 → दो सौ चौवन), as the engine's numeral rule requires.
- **PR**: a DOM probe over time (button classes, the clip playing, the nudge hand).

Not tested by a person yet: a human should play the whole game on a device (touch, real audio timing).

## Decisions taken with the user (2026-12-11)
- D1 · page 4: Tutorial 2 = **352 − 226 = 126**. The title and the step-1 VO said 341; the visuals, the screenshot and the step-8 VO say 352.
- D2 · pages 3, 4, 8: the "… बचीं / बचे" lines that the step tables leave out are **dropped**. These are T1/T2 after the child's tens and hundreds, and G3's "अब ये एक सैकड़ा …" and "अब यहाँ तेरह दहाई …".
- D3 · page 10: the 3rd wrong try is **per box**, as on pages 11–12: that box fills green with «सही अंक यह है।».
- D4 · page 14: the "after a wrong try" end line = **"आठ सौ सत्तानवे में से दो सौ तीस घटाने पर बचे छह सौ सड़सठ।"** (the deck had copied page 13's line).

## Shell (user's request with the deck — not a deck row)
| # | change | status | proof |
|---|---|---|---|
| S1 | Layout, buttons (Play, →), transition (phase) screens, animations, GIFs, the main rectangle (tutorial card 52 px from every edge), 16:9 stage, end screen — taken from File1 (MT03A01_L01_S05) | ✅ | The engine shell is File1's app.js/style.css. 1333×750 stage. Tutorial card SH `02_T2_answer_next`. → appears after the closing VO (`01_T1_answer_next`). File1's phase gate (blur + peeking Swiftee + typed title) SH `07b_phase_transition`. End screen SH `14_CEL_end`. The cover card was kept as the deck's page-2 picture shows it (see #2). |
| S2 | Block sizes and use of space as File1 (cube as wide as a rod, the blocks as big as the room allows, File1's hundred art) | ✅ | File1's HTO kit: `HTO.sizes`/`blk`, File1's flat art, cube = rod width. The table is scaled to the largest size that fits beside the written sum (`HTOS.layout`, a binary search on scale). SH `02_T2_answer_next`, `05_G2_15_cubes_marks`, `08_P1_type_ones`. |

## Deck rows
| # | page | target | change (verbatim, shortened) | status | proof |
|---|---|---|---|---|---|
| 1 | 1 | title page of the deck | — | N/C | |
| 2 | 2 | cover | Title “3-अंकीय संख्याओं का घटाव” over the hundred-flat, ten-rod and cube hero (blue / green / orange). Swiftee on the left with the speaker button. | ✅ | SH `00_cover_greeting` matches the deck's own page-2 picture (title, 100/10/1 hero, Swiftee + speaker bottom-left). |
| 3 | 2 | cover | Swiftee waves while the greeting plays. The Play button appears and pulsates only after the VO ends; the speaker button is disabled while the VO plays. | ✅ | PR: during the greeting (2.7–10.4 s) `#sgBtn` has visibility:hidden and `body.spk-busy` (speaker greyed, no taps). At 10.9 s it gets `sg-shown sg-pop`, then `idle-pulse`. Swiftee in the waving pose (SH). |
| 4 | 2 | cover VO | नमस्ते दोस्त! मैं हूँ स्विफ्टी! आज हम तीन अंकों की संख्याएँ ऊपर-नीचे लिखकर घटाना सीखेंगे। (same as before) | N/C | clip unchanged |
| 5 | 3 | T1 step 1 | VO «… तीन सौ छियासी में तीन सैकड़े, आठ दहाइयाँ और छह इकाइयाँ हैं।» ONE table, ONE row, the written sum beside it; three + buttons under it; 3 8 6 light place by place. | ✅ | VO `vo_t1_digits`; AP; SH `01_T1_hand_build` |
| 6 | 3 | T1 step 2 | VO «यहाँ तीन सैकड़े रखते हैं। … यह हमने ब्लॉक्स से संख्या तीन सौ छियासी बना ली।» Swiftee's hand presses each +: 3 flats, 8 rods, 6 cubes fly into the row, in sync with the lines. The + buttons fade. | ✅ | VO `vo_t1_build_*`; AP; SH `01_T1_hand_build` (hand on +) |
| 7 | 3 | T1 step 3 | VO «अब तीन सौ छियासी में से एक सौ बावन घटाते हैं। एक सौ बावन में, एक सैकड़ा, पाँच दहाइयाँ और दो इकाइयाँ होती हैं।» 152 under 386 (−, line, three ? boxes); digits light place by place. No blocks for 152. | ✅ | VO `vo_t1_sub`; AP |
| 8 | 3 | T1 step 4 | VO «पहले इकाइयाँ घटाते हैं। छह इकाइयों में से दो इकाइयाँ हटाने पर बचीं, चार इकाइयाँ।» The hand takes the cubes one by one (एक, दो); taken cubes grey; the 4 left pulse; 4 written. | ✅ | VO `vo_t1_rm_o` + `vo_t1_left_o` (the line is split across two clips; counting via the number clips); AP; SH `01_T1_hand_takes_cubes` |
| 9 | 3 | T1 step 5 | VO «अब आप दहाइयाँ घटाइए। आठ दहाइयों में से पाँच दहाइयाँ हटाइए।» Child takes 5 rods (3 left, 3 written); after 5, the target deactivates. (D2: no "बचीं" line) | ✅ | VO `vo_t1_rm_t`; AP (5 taps); SH `01_T1_child_tens` |
| 10 | 3 | T1 step 6 | VO «तीन सैकड़ों में से एक सैकड़ा हटाइए।» Child takes 1 flat (2 left, 2 written); then deactivates. (D2) | ✅ | VO `vo_t1_rm_h`; AP |
| 11 | 3 | T1 step 7 | VO «तीन सौ छियासी में से एक सौ बावन घटाने पर हमें मिले, दो सैकड़े, …» the blocks left pulse as named; 234 in green boxes; Next after the VO. | ✅ | VO `vo_t1_total`; AP; SH `01_T1_answer_next` |
| 12 | 4 | T2 step 1 | VO «पहले ब्लॉक्स की सहायता से तीन सौ बावन बनाते हैं। यह हमने ब्लॉक्स से संख्या तीन सौ बावन बना ली।» (D1) Swiftee builds 352 with the + buttons. | ✅ | VO `vo_t2_intro` + build cues; AP |
| 13 | 4 | T2 step 2 | VO «अब तीन सौ बावन में से दो सौ छब्बीस घटाते हैं। …» 226 written underneath (no blocks). (D1: 126 → 226) | ✅ | VO `vo_t2_sub`; SH `02_T2_226_written` |
| 14 | 4 | T2 step 3 | VO «पहले इकाइयाँ घटाते हैं। …» The इकाई column flashes amber; its 2 cubes wiggle. | ✅ | VO `vo_t2_rm_o`; AP (`.pvs-amber` on the column + shake) |
| 15 | 4 | T2 step 4 | VO «तो हम एक दहाई को यहाँ लाएँगे और इसको इकाइयों में तोड़ेंगे। … अब यहाँ बारह इकाइयाँ हो गईं।» The hand taps a rod: it slides into इकाई, breaks into 10 ringed cubes (12). Written 5̸ → 4, 2̸ → 12. | ✅ | VO `vo_t2_open_o`, `vo_t2_now_o`; SH `02_T2_hand_taps_rod`, `02_T2_12_cubes_marks` |
| 16 | 4 | T2 step 5 | VO «अब इनमें से छह इकाइयाँ हटाते हैं।» «बचीं छह इकाइयाँ।» The hand takes 6 cubes (counted aloud); 6 left; in sync with the VO. | ✅ | VO `vo_t2_rm_o`… `vo_t2_left_o`; SH `02_T2_six_taken` |
| 17 | 4 | T2 step 6 | VO «अब आप चार दहाइयों में से दो दहाइयाँ हटाइए।» Child takes 2 rods (2 left, 2 written); then deactivates. (D2) | ✅ | VO `vo_t2_rm_t`; AP |
| 18 | 4 | T2 step 7 | VO «तीन सैकड़ों में से दो सैकड़े हटाइए।» Child takes 2 flats (1 left, 1 written); then deactivates. (D2) | ✅ | VO `vo_t2_rm_h`; AP |
| 19 | 4 | T2 step 8 | VO «तीन सौ बावन में से दो सौ छब्बीस घटाने पर हमें मिले, एक सैकड़ा, दो … जब ऊपर कम हों, तो बगल वाले …» 126 in green boxes; the rule; Next enables. | ✅ | VO `vo_t2_total` + rule; SH `02_T2_answer_next` |
| 20 | 5 | T3 step 1 | VO «अब आप ब्लॉक्स की सहायता से चार सौ छब्बीस बनाइए। …» Child builds 426: सैकड़ा + pulses first, then दहाई +, then इकाई +; one block a tap; a full column's + deactivates; 12 s idle: nudge the next +. | ✅ | VO `vo_t3_build`, `vo_t3_built`; AP (10 taps); SH `03_T3_child_build`; idle PR as #31 |
| 21 | 5 | T3 step 2 | VO «अब चार सौ छब्बीस में से एक सौ तिरपन घटाते हैं। …» 153 under 426 aligned, −, line, three ? boxes; digits light place by place; no blocks for 153. | ✅ | VO `vo_t3_sub`; AP |
| 22 | 5 | T3 step 3 | VO «पहले इकाइयाँ घटाइए। छह इकाइयों में से तीन इकाइयाँ हटाइए। अब 3 इकाइयाँ बचीं।» Child taps 3 cubes one by one (grey); 3 left pulse; 3 written; then deactivates. | ✅ | VO `vo_t3_rm_o`, `vo_t3_left_o`; AP |
| 23 | 5 | T3 step 4 | VO «अब दहाइयाँ घटाते हैं। दो दहाइयों में से पाँच दहाइयाँ नहीं घटा सकते। …» दहाई column flashes amber; Swiftee's hand taps ONE flat; it moves into the tens and becomes 10 rods; 4̸ → 3, 2̸ → 12; dashed outline round the 10 rods. | ✅ | VO `vo_t3_cant_t`, `vo_t3_open_t`, `vo_t3_now_t`; SH `03_T3_flat_into_tens`, `03_T3_ring_12_rods` |
| 24 | 5 | T3 step 5 | VO «अब आप 12 दहाइयों में से 5 दहाइयाँ हटाइए। 7 दहाइयाँ बचीं। फिर 3 सैकड़ों में से 1 सैकड़ा हटाइए। 2 सैकड़े बचे।» Child takes 5 rods (7 left, 7 written, deactivates), then 1 flat (2 left, 2 written, deactivates). | ✅ | VO `vo_t3_rm_t`, `vo_t3_left_t`, `vo_t3_rm_h`, `vo_t3_left_h`; AP |
| 25 | 5 | T3 step 6 | VO «चार सौ छब्बीस में से एक सौ तिरपन घटाने पर 2 सैकड़े, 7 दहाइयाँ और 3 इकाइयाँ बचीं। यानी दो सौ तिहत्तर।» the blocks left pulse in sequence; 273 in green boxes; Next only after the VO. | ✅ | VO `vo_t3_total`; SH `03_T3_answer_next` |
| 26 | 6 | G1 question | (VO unchanged) Empty table and the three + buttons; the सैकड़ा + pulses first. | ✅ | AP; SH `04_G1_build_pulse` |
| 27 | 6 | G1 build | (VO unchanged) Each tap adds one block; when a column is full the next + pulses; the buttons fade at 469. | ✅ | AP (19 taps; the bar fades) |
| 28 | 6 | G1 take away | (VO unchanged) 215 written underneath; column by column from इकाई the child takes blocks one by one (grey, counted aloud); the coloured ones left pulse. | ✅ | AP |
| 29 | 6 | G1 answer | Cards 254 / 244 / 684 under the table; right → green, the answer is filled. (VO unchanged) | ✅ | AP; SH `04_G1_cards`, `04_G1_right_confetti` |
| 30 | 6 | G1 wrong ladder | WR1 «बचे हुए ब्लॉक्स दोबारा गिनिए।» (wiggle amber, all options live) · WR2 «दो सैकड़े, पाँच दहाइयाँ और चार इकाइयाँ बची हैं।» (the blocks left lit in order, all live) · WR3 «सही उत्तर 254 है।» (auto-reveal, card green, answer filled, distractors disabled; no 4th try) | ✅ | VO `vo_vs_wr1`, `vo_g1_h2`, `vo_g1_reveal`; AP with 2 wrong + right. The WR3 path (`Mq.win`, shared by every card page) was run on G2 and P5 with 6 wrong taps: SH `05_G2_reveal_308`, `12_P5_auto_reveal` |
| 31 | 6 | G1 idle | 12 s: the last VO plays (+ hand nudge where needed). | ✅ | PR: build line ends 13.6 s → the same clip again at 25.8 s; the hand shows on the + |
| 32 | 6 | (stray text) | The robot / "563 − 42" bullets pasted at the end of page 6 belong to page 11 — not applied to G1. | ⚑ | noted; applied on page 11 (#57) only |
| 33 | 7 | G2 | (Question/build VO unchanged) child builds 345; 37 under 345, its hundreds box empty. | ✅ | AP (12 taps); SH `05_G2_15_cubes_marks` |
| 34 | 7 | G2 break 10 | VO «अब ये एक दहाई, दस इकाइयों में बदल गई। अब यहाँ पंद्रह इकाइयाँ हो गईं।» child taps a rod: into इकाई, 10 ringed cubes (15). 4̸ → 3, 5̸ → 15. | ✅ | VO `vo_g2_opened_o` + `vo_g2_now_o`; AP (child tapped the rod); SH `05_G2_15_cubes_marks` |
| 35 | 7 | G2 take away | (VO unchanged) take 7 cubes (8 left), then 3 rods (0 left); nothing below in सैकड़ा, the 3 flats stay. | ✅ | AP |
| 36 | 7 | G2 wrong ladder | Cards 308 / 312 / 318. WR1 · WR2 «तीन सैकड़े, शून्य दहाइयाँ और आठ इकाइयाँ बची हैं।» · WR3 «सही उत्तर 308 है।» (same behaviour as #30) | ✅ | VO `vo_g2_h2`, `vo_g2_reveal`; AP with 6 wrong taps → reveal; SH `05_G2_wrong_amber`, `05_G2_reveal_308` |
| 37 | 7 | G2 idle | last VO | ✅ | same idle code as #31 (`HTOS_idle`) |
| 38 | 8 | G3 | VO «चार सौ सैंतीस में से एक सौ चौरासी घटाइए।» 437 already built; 184 written underneath. | ✅ | VO; SH `06_G3_437_built` |
| 39 | 8 | G3 ones | VO «पहले इकाइयाँ घटाइए।» take 4 cubes (3 left). | ✅ | VO `vo_g3_rm_o`; AP |
| 40 | 8 | G3 break 100 | VO «अब दहाइयाँ। … तो सैकड़ों में से एक सैकड़ा यहाँ लाएँगे।» «तेरह दहाइयों में से आठ दहाइयाँ घटाइए।» «अब सैकड़े घटाइए। …» a flat breaks into 10 rods, ringed (13); 4̸ → 3, 3̸ → 13; take 8 rods, then 1 flat. (D2) | ✅ | VO `vo_g3_regroup_t`, `vo_g3_rm_t`, `vo_g3_rm_h`; AP; SH `06_G3_13_rods_ring` |
| 41 | 8 | G3 wrong ladder | Cards 253 / 353 / 243. WR1 · WR2 «दो सैकड़े, पाँच दहाइयाँ और तीन इकाइयाँ बची हैं।» · WR3 «सही उत्तर 253 है।» (as #30) | ✅ | VO `vo_g3_h2`, `vo_g3_reveal`; AP (right first time); the ladder is the code shared with #30/#36; SH `06_G3_right_confetti` |
| 42 | 8 | G3 idle | last VO | ✅ | as #37 |
| 43 | 9 | G4 question | VO «यह सवाल किसी ने हल किया है, पर उत्तर में गलती है। ब्लॉक्स सही हैं। …» 342 − 128 with its finished blocks beside a written 226 in purple; the answer digits are the tap targets. | ✅ | VO `vo_g4_intro` + `vo_g4_ask`; SH `07_G4_box_open_keypad` |
| 44 | 9 | G4 wrong ladder | WR1 «बचे हुए ब्लॉक्स दोबारा गिनिए।» · WR2 «सही उत्तर के लिए दो सैकड़े, एक दहाई और चार इकाइयाँ बची हैं।» (the blocks of that place lit) · WR3 «सही अंक हैं।» → «सही अंक यह है।» → the right digit revealed/filled, the other keys off. Same for the other wrong digit. | ✅ | VO `vo_vs_wr1`, `vo_g4_wr2`, `vo_vs_wr3_digit`; AP: 2 wrong digit picks, then 3 wrong keys on each box → auto-fill. For wrong digit picks after the 2nd, the bad digit gets a pick hint (see Observations). |
| 45 | 9 | G4 found | (VO unchanged) the wrong digit flashes amber and its box opens; keypad. | ✅ | VO `vo_g4_found_t/o`; SH `07_G4_box_open_keypad` |
| 46 | 9 | G4 fix | VO «उस खाने में बचे हुए ब्लॉक्स गिनिए। … यह बटन दबाइए।» a right key turns the digit green; 3rd wrong → auto-fill, distractor keys off; the next-wrong-digit flow kept. | ⚑ | First line ✅ (`vo_g4_fix_chk`), green on a right key, auto-fill, next digit: AP; SH `07_G4_fixed_214`. **«यह बटन दबाइए।» is not used.** In the first draft it was «चमकता हुआ बटन दबाइए।», said when only the right key was lit and the child had to press it. The deck's WR3 now auto-fills the digit, so there is nothing left to press. Please say where this line should play. |
| 47 | 9 | G4 end | (VO unchanged) when both are fixed the missing exchange appears (4̸ 3, 2̸ 12); 214 green; confetti. | ✅ | AP; SH `07_G4_fixed_214` |
| 48 | 9 | G4 idle | last VO | ✅ | `HTOS_idle`; `vo_g4_fix_chk` replays while a box is open |
| 49 | 10 | P1 question | VO «चार सौ इकसठ में से दो सौ अट्ठाईस घटाइए।» → «पहले इकाई घटाइए, फिर दहाई, और फिर सैकड़ा।» 461 − 228 ready; no step-by-step lines; the child works from इकाई. | ✅ | VO `vo_p1_intro`, `vo_p1_order`; AP |
| 50 | 10 | P1 break 10 | VO «एक दहाई के बंडल को इधर लाइए।» a cube tapped before a rod is brought: amber + this line; the rods pulse; a tap breaks one into 10 cubes (11). | ✅ | VO `vo_p1_need_o`; AP (cube tap → line → rod tap); SH `08_P1_break_11` |
| 51 | 10 | P1 type ones | VO «कितने बचे? इस डिब्बे में सही अंक लिखिए।» the hand taps the ones box, the keypad comes; the child types the ones digit. | ✅ | VO `vo_vs_ask_box`; AP; SH `08_P1_type_ones` |
| 52 | 10 | P1 tens | VO «अब दहाइयाँ घटाइए।» the child taps rods away; then type the tens (same line, hand on the tens box). | ✅ | AP |
| 53 | 10 | P1 hundreds | VO «अब सैकड़े घटाइए।» the child taps flats away; then type the hundreds. | ✅ | AP |
| 54 | 10 | P1 wrong ladder | WR1 «बचे हुए ब्लॉक्स दोबारा गिनिए।» · WR2 «यहाँ दो सैकड़े बचे हैं। / यहाँ तीन दहाइयाँ बची हैं। / यहाँ तीन इकाइयाँ बची हैं।» (that place's blocks lit) · WR3 (D3) that box filled green, «सही अंक यह है।», the other keys off. | ✅ | VO `vo_p1_wr2_h/t/o` (numbers as words), `vo_vs_wr3_digit`; AP with wrong keys |
| 55 | 10 | P1 end | VO «शाबाश! चार सौ इकसठ में से दो सौ अट्ठाईस घटाने पर बचे दो सौ तैंतीस।» answer row green; confetti; the taken blocks fly to the robot; it flies off. | ✅ | VO `vo_p1_correct` (+ `_late` without शाबाश); SH `08_P1_blocks_to_robot` |
| 56 | 10 | P1 idle | last VO | ✅ | PR: `vo_p1_order` at 5.3 s → again at 22.3 s and 39.4 s; the hand nudge from the 2nd idle |
| 57 | 11 | P2 question | VO «पाँच सौ तिरसठ में से बयालीस घटाइए। पहले इकाई, फिर दहाई और फिर सैकड़ा घटाइए।» 563 − 42 in the same table; 42 under 63. | ✅ | VO `vo_p2_intro`; SH `09_P2_keypad` |
| 58 | 11 | P2 ones | VO «पहले इकाइयाँ घटाइए। तीन इकाइयों में से दो इकाइयाँ हटाइए।» … Type: «कितने बचे? …» hand on the ones box, keypad; 1. | ✅ | VO `vo_p2_go_o`, `vo_vs_ask_box`; AP |
| 59 | 11 | P2 tens | VO «अब दहाइयाँ घटाइए। छह दहाइयों में से चार दहाइयाँ हटाइए।» child takes 4 rods; 2 left; deactivates. Type 2. | ✅ | VO `vo_p2_go_t`; AP |
| 60 | 11 | P2 hundreds | VO «अब सैकड़े देखिए। नीचे कोई सैकड़ा नहीं है, इसलिए एक भी सैकड़ा नहीं हटाना है।» all 5 flats stay; brief highlight on the hundreds. Type 5. | ✅ | VO `vo_p2_zero_h`; AP |
| 61 | 11 | P2 wrong ladder | per box: WR1 · WR2 «यहाँ पाँच सैकड़े बचे हैं।» / «यहाँ दो दहाइयाँ बची हैं।» / «यहाँ एक इकाई बची है।» · WR3 «सही अंक यह है।» (box filled green; only the right key lit, the others off) | ✅ | VO `vo_p2_wr2_*`; AP with 3 wrong keys; SH `09_P2_wr3_only_key` |
| 62 | 11 | P2 end | VO «शाबाश! पाँच सौ इक्कीस ब्लॉक्स बचे।» answer row green; confetti. | ✅ | VO `vo_p2_correct`; AP |
| 63 | 12 | P3 question | VO «स्टोर में पाँच सौ अठारह ब्लॉक हैं। …» the third robot unchanged. | ✅ | VO `vo_p3_intro`; AP |
| 64 | 12 | P3 ones | VO «पहले इकाइयाँ घटाइए। आठ इकाइयों में से तीन इकाइयाँ हटाइए।» 3 taken, 5 left. Type 5. | ✅ | VO `vo_p3_go_o`; AP |
| 65 | 12 | P3 break 100 / tens | VO «अब दहाइयाँ घटाइए। एक दहाई में से छह दहाइयाँ नहीं घटा सकते। …» tens amber; child taps a flat → 10 rods; 5̸ → 4, 1̸ → 11; 6 taken, 5 left. Type 5. | ✅ | VO `vo_p3_regroup_t`, `vo_p3_now_t`; AP; SH `10_P3_flat_to_rods` |
| 66 | 12 | P3 hundreds | VO «अब सैकड़े घटाइए। चार सैकड़ों में से दो सैकड़े हटाइए।» 2 taken, 2 left. Type 2. | ✅ | VO `vo_p3_go_h`; AP |
| 67 | 12 | P3 wrong ladder | per box: WR1 recount · WR2 «यहाँ दो सैकड़े बचे हैं।» / «यहाँ पाँच दहाइयाँ बची हैं।» / «यहाँ पाँच इकाइयाँ बची हैं।» · WR3 «सही अंक यह है।» | ✅ | VO `vo_p3_wr2_*`; same per-box code as #61 |
| 68 | 12 | P3 end | VO «शाबाश! दो सौ पचपन ब्लॉक्स बचे।» answer row green; confetti. | ✅ | VO `vo_p3_correct`; SH `10_P3_answer` |
| 69 | 13 | P4 | VO «आठ सौ बत्तीस में से तीन सौ इकहत्तर घटाइए और सही संख्या चुनिए।» numbers only: the written sum with सैकड़ा / दहाई / इकाई over it; the robot on the left; cards 461 / 541 / 561 stacked on the right. | ✅ | VO `vo_p4_prompt`; SH `11_P4_cards` |
| 70 | 13 | P4 wrong ladder | WR1 «फिर से सोचिए।» · WR2 «इसमें चार सैकड़े, छह दहाइयाँ और एक इकाई बचती है।» (4, 6, 1 lit one by one) · WR3 «सही उत्तर 461 है।» (461 green, answer filled, 541 and 561 disabled) | ✅ | VO `vo_vs_think`, `vo_p4_h2`, `vo_p4_reveal`; AP 1 wrong + right |
| 71 | 13 | P4 end | VO «शाबाश! … बचे चार सौ इकसठ।» / after a wrong try the same without «शाबाश!»; answer row green; confetti. | ✅ | VO `vo_p4_correct` / `_late`; SH `11_P4_right` |
| 72 | 14 | P5 | VO «आठ सौ सत्तानवे में से दो सौ तीस घटाइए और सही संख्या चुनिए।» numbers only. | ✅ | VO; SH `12_P5_wrong_amber` |
| 73 | 14 | P5 wrong ladder | WR1 «फिर से सोचिए।» · WR2 «इसमें छह सैकड़े, छह दहाइयाँ और सात इकाइयाँ बचती हैं।» · WR3 «सही उत्तर 667 है।» (667 green, 677 / 567 off, answer filled) | ✅ | VO `vo_p5_h2`, `vo_p5_reveal`; AP 6 wrong → reveal; SH `12_P5_wrong_amber`, `12_P5_auto_reveal` |
| 74 | 14 | P5 end | VO «शाबाश! आपने सही संख्या चुन ली। ऑर्डर चला गया! …» / after a wrong try (D4) «आठ सौ सत्तानवे में से दो सौ तीस घटाने पर बचे छह सौ सड़सठ।»; answer row green; confetti. | ✅ | VO `vo_p5_correct` (unchanged clip, text checked) / `vo_p5_correct_late` (D4); SH `12_P5_right` |
| 75 | 15 | P6 | VO «सात सौ तेईस में से चार सौ अट्ठावन घटाइए और सही संख्या चुनिए।» the last robot, numbers only; cards 265 / 335 / 375. | ✅ | VO; SH `13_P6_cards` |
| 76 | 15 | P6 wrong ladder | WR1 «फिर से सोचिए।» · WR2 «इसमें दो सैकड़े, छह दहाइयाँ और पाँच इकाइयाँ बचती हैं।» (2, 6, 5 lit; the two exchanges shown) · WR3 «सही उत्तर 265 है।» | ✅ | VO `vo_p6_h2`, `vo_p6_reveal`; the ladder code is shared with P4/P5 (both run); P6 itself AP right first time |
| 77 | 15 | P6 end | VO «शाबाश! … बचे दो सौ पैंसठ।» / after a wrong try without «शाबाश!»; answer row green; confetti. | ✅ | VO `vo_p6_correct` / `_late`; SH `13_P6_right` |
| 78 | 16 | end screen | VO «शाबाश! आपने कर दिखाया।» as soon as it loads; the standard Swiftee end animation with confetti; no score or timer. | ✅ | VO `vo_cel`; SH `14_CEL_end` (celebration sprite + star burst, → only) |

**Totals: 74 ✅ · 2 ⚑ (#32 noted, #46 one line) · 2 N/C · 0 ⏳**

## Spelling slips in the deck, fixed as File1 did (not content changes)
- ब्लॉकस → ब्लॉक्स
- मे → में
- सैकड़ें → सैकड़े (plural)
- लाइये → लाइए
- लाएंगे → लाएँगे
- तैतीस → तैंतीस
- बची 6 इकाइयाँ → बचीं
- "सही अंक हैं।" (p9 WR3) → «सही अंक यह है।» (as on pages 11–12)

## Changed beyond the deck
- Engine shell rebased on File1 (user's request S1/S2, not a deck row): app.js/style.css shell, `factory-speech-cues.js` copied from File1 (index.html referenced it but it was missing).
- Three new slide modules: `HTO_VSUB`, `HTO_VMENTAL`, `HTO_VFIX` (the `[pv hto vsub v3]` sections of app.js and style.css). They carry the deck's mechanics.
- Shared `mcq` helper, additive only:
  - `cfg.amber`: a wrong card wiggles amber instead of red.
  - `M.win()`: the auto-reveal on the 3rd wrong try.
- `XAPI_ANSWERABLE` gained the 3 new types.
- 20 unused `char_*` sprites (story-cover characters this lesson never shows) moved to `_archive_v1/unused_assets/`. `ASSET_SIZES` regenerated: 209 files. Cache version → `20261211b`.

## Observations — noticed, NOT changed
These are left exactly as built or as the deck specified.
1. T1 build lines `vo_t1_build_t/o` kept in the first draft's wording (the deck shows only the hundreds line).
2. T2 `open_o` says «दस इकाई», while G2 says «इकाइयों».
3. G3's question VO kept from the first draft (the deck marks it unchanged).
4. G4 wrong digit picks: the deck gives WR1/WR2/WR3 for picks too, but WR3 («सही अंक यह है») only makes sense in a box. My reading: the 3rd and later wrong picks put a pick hint (amber ring + hand) on a wrong digit and repeat WR1.
5. G4 «… यह बटन दबाइए।» unused (row #46).
6. P1: a cube tapped before a rod is brought counts as a wrong try, so the end line then drops «शाबाश!».
7. G4's «एक और अंक …» line (`vo_g4_more`) starts with «शाबाश!» even after wrong tries (the deck's own wording).
8. The robot flying off after P1–P3 kept from the first draft.
9. Guided pages keep a band free under the table for the answer cards, so the table sits high while the child is still building.
10. Tutorial pages: the table is limited by the card's width beside the written sum, so it fills about the top half of the card.

## EAR-CHECK — every one of these is a synthesized stand-in (Edge TTS, hi-IN-SwaraNeural), not a recording
85 clips are new or changed in this run. A person must listen to each before delivery, and the VO team should replace them with recordings:

vo_g1_h2 vo_g1_reveal vo_g2_h2 vo_g2_now_o vo_g2_opened_o vo_g2_reveal vo_g3_h2 vo_g3_regroup_t vo_g3_reveal vo_g3_rm_o vo_g3_rm_t vo_g4_ask vo_g4_fix_chk vo_g4_wr2 vo_p1_correct vo_p1_correct_late vo_p1_intro vo_p1_need_o vo_p1_order vo_p1_wr2_h vo_p1_wr2_o vo_p1_wr2_t vo_p2_correct vo_p2_correct_late vo_p2_go_o vo_p2_go_t vo_p2_intro vo_p2_wr2_h vo_p2_wr2_o vo_p2_wr2_t vo_p2_zero_h vo_p3_correct vo_p3_correct_late vo_p3_go_h vo_p3_go_o vo_p3_intro vo_p3_now_t vo_p3_regroup_t vo_p3_wr2_h vo_p3_wr2_o vo_p3_wr2_t vo_p4_correct vo_p4_correct_late vo_p4_h2 vo_p4_reveal vo_p5_correct_late vo_p5_h2 vo_p5_reveal vo_p6_correct vo_p6_correct_late vo_p6_h2 vo_p6_reveal vo_t1_build_h vo_t1_digits vo_t1_left_o vo_t1_rm_h vo_t1_rm_o vo_t1_rm_t vo_t1_sub vo_t2_intro vo_t2_left_o vo_t2_now_o vo_t2_open_o vo_t2_rm_h vo_t2_rm_o vo_t2_rm_t vo_t2_sub vo_t2_total vo_t3_build vo_t3_built vo_t3_cant_t vo_t3_left_h vo_t3_left_o vo_t3_left_t vo_t3_now_t vo_t3_open_t vo_t3_rm_h vo_t3_rm_o vo_t3_rm_t vo_t3_sub vo_t3_total vo_vs_ask_box vo_vs_think vo_vs_wr1 vo_vs_wr3_digit
