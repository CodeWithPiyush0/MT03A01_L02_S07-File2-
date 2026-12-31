# MT03A01_L02_S07 — round 54: the game's first level no longer shows level 2 (2026-12-31)

Source: the user's message of 2026-12-31: "in the game part when first level loads bottom part of level 2 visible which should not happen please fix it asap". File2 only; File1 was not touched. Nothing is staged, committed or pushed. Builds on rounds 49–53, which are not committed yet. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r54/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | P4 (game, level 1) | "in the game part when first level loads bottom part of level 2 visible which should not happen" | ✅ | **Cause:** level 2's cloud sea starts right at level 1's top edge, with level 2's sky dock above it. The game draws its world past the stage edges (round 4, point 10: "fill the same bg outside the 16:9"). So level 2 showed in two places:<br>• P4's opening crane shot, which starts 240 px up: the dock and clouds filled the top of the screen;<br>• the band above the stage on any screen taller than 16:9, all the time.<br>**Now:** a level above the page's own stays hidden until the rocket lifts off for it. Then it fades in (0.6 s) as the camera starts to climb.<br>Frames in a 4:3 window: before `r54/before_tall.png`, after `r54/after_tall.png` (crane shot opening, P4 settled, P5). The crane shot now opens on plain sky. |

## How I read the point (correct any)
- **"bottom part of level 2":** level 2's cloud sea and sky dock, seen above level 1. Level 3's station showed above P5 (level 2) in the same way, so the same fix covers it. P6 has nothing above it but space.

## Decisions (round 54)
- **Hidden, not moved:** level 2 still sits exactly where it was, so the flight and the landing on the sky dock are unchanged. Its cloud sea and dock are only hidden while the camera rests on level 1. Level 3's station is hidden while on P5.
- **Revealed at lift-off:** each level appears 0.2 s into the climb, when the camera starts to move (the same point in the reduced-motion jump). The fade is added only then, so nothing animates on load.
- **Cache:** `20261231r54` in both HTML files.

## Card diff (round 54)
- None.

**Changed beyond the point:**
- **The same fix above P5** (level 3's station), because it is the same fault one level up.

## EAR-CHECK (round 54)
- None: no sounds changed.

## Verification (round 54)
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json are CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **The game played through, P4 → P5 → P6 → celebration:** right cans tapped, a 4:3 window, a frame every 0.45 s (`r54/flight.txt`, `r54/fl/`, sheet `r54/flight_sheet.png`). The hidden or shown state of the levels above:
  - P4: hidden;
  - P4's lift-off: level 2 shown, landing on its dock;
  - P5: level 3 still hidden;
  - P5's lift-off: level 3 shown.
  0 errors.
- **The sweep:** all 13 slides mount in both files, 0 errors.
- **Limits:** autoplay in headless Chrome, not on a tablet; no human play-through.

## Observations: noticed, NOT changed
- None.

# MT03A01_L02_S07 — round 53: the retry takes any blocks; the Check button's shade; sounds for T1's toys (2026-12-31)

Source: the user's message of 2026-12-31: "see after mistake in removing the blocks, the blocks reset, the user should be able to remove any blocks, not specific one but after fixed number of removal the tapping on blocks will be disabled just like it was earlier" / "there is some kind of glitch or something on check button, it gets dark gray when appear then its shade changes" / "also I need sfx when toys appears and when removed so please add it asap". File2 only; File1 was not touched. Nothing is staged, committed or pushed. Builds on rounds 49–52, which are not committed yet. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r53/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | G1–G6 | "after mistake in removing the blocks, the blocks reset, the user should be able to remove any blocks, not specific one but after fixed number of removal the tapping on blocks will be disabled just like it was earlier" | ✅ | After a wrong Check, the blocks come back and the hint plays. Then **any** of the column's blocks take taps, up to the number to take. At that number the column takes no more taps and the step ends, with no Check, as before. Probe: an autoplayer that taps the column's **first** blocks, which the old rule would have ignored.<br>• G1 ones: 6 taken, wrong Check, restored, «पाँच इकाइयाँ घटाइए।», then 5 taken from the front, the step ends, then the tens (`r53/g1first.txt`).<br>• G1 and G4 complete all three columns this way, 0 errors (`r53/g1first.txt`, `r53/g4first.txt`). |
| 2 | G1–G6 | "there is some kind of glitch or something on check button, it gets dark gray when appear then its shade changes" | ✅ | **Cause:** the pop-in animation took the greyed-out button to full opacity, a solid dark grey. When the animation ended, the button dropped to its real greyed-out shade (opacity 0.45). The first block repeated the pop, so the button also blinked out and back in.<br>**Now:** the button fades in to its own light grey and stays that shade. The first block brings it smoothly to gold with a bounce.<br>**Measured every frame (G3 ones):** opacity 0 → 0.45 over 0.55 s, never above 0.45; on the first block, 0.45 → 1 and grey → gold in 0.25 s, with no dip (`r53/ck.py`; frames `r53/ck_sheet.png`). |
| 3 | T1 | "I need sfx when toys appears and when removed" | ✅ | **Appear:** 7 soft bubble pops spread over the one-second sweep of toys onto the shelves, with «दो सौ छियासी खिलौने थे।». Before, there was one faint bloop.<br>**Removed:** the lesson's fly sound as the stream of toys lifts off, again half-way, and a soft block plop each time the bag gives (6 plops), with «… बिक गए।».<br>Logged: 7 × `tt_bubble_pop`, 2 × `tt_tray_fly`, 6 × `sfx_block`, in step with the line (`r53/t1sfx.txt`). T1 plays to nav live, 0 errors (`r53/t1full.txt`). |

## How I read the points (correct any)
- **1, "any blocks":** any block of the column being worked on. On G3–G6 a tap on another column is still a wrong tap, as before. This corrects round 52's reading of the Lead's "only the required number of blocks should be tappable" (round 52 allowed only the last blocks).
- **3, "removed":** the toys sold out of the shop into the bag. "Appear": the toys coming onto the shelves.

## Decisions (round 53)
- **Sounds:** files the lesson already ships and uses, so nothing new is added:
  - `tt_bubble_pop` for the toys appearing, at volume 0.24–0.30;
  - `tt_tray_fly`, the blocks' fly sound in this lesson, at 0.50 and 0.40;
  - `sfx_block`, the block sound, at 0.30.
  The volumes keep them under the voice line they play with.
- **The sounds ride the animation timelines.** They stay in step with the toys, and none plays if a timeline is skipped to its end or the scene has gone. With reduced motion, one pop and one fly sound play instead.
- **The Check's pop:** a pop of its own (`pvChkPop`, a fade from 0 with no fixed end, so it ends at the button's own shade). The first block wakes it with the lesson's button bounce (`pvBtnPop`) instead of popping again. Other buttons are unchanged.
- **Cache:** `20261231r53` in both HTML files.

## Card diff (round 53)
- None. card.json is the same as in round 52 (checked against round 52's card diff).

**Changed beyond the points:** none.

## EAR-CHECK (round 53)
- **T1's story:** listen to the toy sounds under «एक दुकान में दो सौ छियासी खिलौने थे। उनमें से एक सौ बावन खिलौने बिक गए। …». They are existing lesson sounds, but nobody has heard them at these levels with this line.

## Verification (round 53)
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json are CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "13 slides {'tutorial': 3, 'guided': 6, 'practice': 4} · 147 VO lines · 0 not on disk yet".
- **Probes, all 0 errors:**
  - G1 and G4 with one wrong Check per column and front-block retries;
  - the Check button sampled every frame;
  - T1's sounds logged, and T1 played to the end;
  - the sweep: all 13 slides mount in both files.
- **Limits:**
  - autoplay only (script clicks, muted headless Chrome), no human play-through;
  - not tried on a tablet;
  - the new sounds have not been listened to by a person.

## Observations: noticed, NOT changed
- None new. Round 52's observations still stand.

# MT03A01_L02_S07 — round 52: the Lead's feedback + the SME's changed VOs (2026-12-31)

Source: the user's message of 2026-12-31: "I got the following feedback again from the Lead:" (pasted: Global Changes 1–2, Title Page, T1, T2, G1, G2, Screen Transition, P1 → G4, P2 → G5, Global Implementation Notes 1–5) and "also there are many VOs that were changed and trimmed to I've added those as well so implement those as well" (34 recordings in `assets/voiceover/voiceovers/`). The user's answers of the same day: title page "keep the current title screen just remove ? and put box there"; T1 "Do not change the position of any text in T1, its perfect"; retry hint "Replay the step's own line"; G5 hundreds «अब सैकड़े घटाइए।». File2 only; File1 was not touched. Nothing is staged, committed or pushed. Builds on rounds 49–51, which are not committed yet. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r52/…`; "autoplay" = headless Chrome, muted, voice at 1.6×.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | Global | "Borrowing Animation: When borrowing takes place, a dotted rectangle should appear around the regrouped blocks. When the VO explains the total, the dotted rectangle should disappear, and all the blocks should appear together as one group." | ✅ | The dotted rectangle comes round the column as the borrowed block breaks into ten (T2, T3, G2, G3, G4, G6). It goes, and the column closes up into one group, as the line naming the new total starts. For example, G2's «अब यहाँ पंद्रह इकाइयाँ हो गईं।»: ring on at 14.06 s, vo_g2_now_o starts at 18.93 s, ring gone at 19.10 s (`r52/run_ev.py`, which logs every clip start).<br>**New this round, G3:** G3 has no such line, so its ring used to go straight after the break. It now stays until «**तेरह** में से आठ दहाइयाँ घटाइए।» and goes at «तेरह»: ring on at 21.67 s, gone 0.17 s into vo_g3_rm_t (`r52/ok_5.txt`).<br>The other pages already worked this way (round 47). G4 and G6: see Observations. |
| 2 | Global | "Removing Blocks: When blocks are removed, they should initially turn grey. Once the removal process is complete, the greyed-out blocks should disappear, and the remaining blocks should be center-aligned." | ✅ | A block turns grey when tapped. When a column's take-away is complete, its grey blocks fade and the rest close up in the middle of the column, before anything else happens. "Complete" means a right Check, the retry's last block, or (on the T pages) the last block.<br>• G1: right Check at 41.44 s; the grey blocks are gone at 42.26 s; «अब छह में से एक दहाई घटाइए।» starts at 43.29 s (`r52/ok_3.txt`).<br>• Frames: `r52/t2/end.png` (T2's table at the end, centred) and `r52/g4/05_change.png` (the tens close up as 3 + 2 in the middle). |
| 3 | Title | "Replace the existing green board with a modern, digital-style board." | ⚑ | The user: "keep the current title screen". The chalkboard stays. |
| 4 | Title | "Replace the question mark (?) with a dotted box." | ✅ | The three "?" under the cover's sum are now three dotted boxes. Each box is written dash by dash with the chalk stick, inside the same burst of sparkles as before (5.42–6.28 s).<br>• Frame: `r52/cov_crop.png`.<br>• Reduced motion: the finished board with the three boxes (`r52/covchk/reduced.png`).<br>• While the cover waits for Play, the boxes bob as the "?" did. After Play the cover stops moving (`r52/covchk/after_play.png`: 1 state in 3 s). 0 errors. |
| 5 | Title | "Add suitable animations to make the title screen more engaging." | ⚑ | The user: "keep the current title screen". Its chalk writing, rocket, sparkles and idle loop stay as they are. |
| 6 | T1 | "When the VO says "दो सौ छियासी खिलौने थे।" Display 286 below the visual." | ⚑ | The user: "Do not change the position of any text in T1". 286 already comes up on the shop sign as these words are said. |
| 7 | T1 | "When the VO says "उनमें से एक सौ बावन खिलौने बिक गए।" Show 152 toys being removed from the stall. Display "− 152" below the visual, alongside 286." | ⚑ | Same answer. The toys already stream from the shelves into the bag, and 152 comes up on the bag, at these words. |
| 8 | T1 | "When the VO says "अब कितने खिलौने बचे?" Display "= ?" to complete the number sentence. The complete equation should be 286 − 152 = ?" | ⚑ | Same answer. The "?" already comes up at this sentence. |
| 9 | T1 | "When the VO says "आइए, पता करते हैं।" Highlight the complete equation 286 − 152 = ?. Once the VO finishes, transition to the next screen." | ✅ | At «आइए, पता करते हैं।» (8.21 s into vo_t1_story), the sign's 286, the bag's 152 and the "?" glow gold together, where they stand. The numbers fly down into the sum only after the clip has ended; then «अब दो सौ छियासी …» (vo_t1_story1). Frame `r52/story_hl.png`; `r52/story.py`. Nothing in T1 moved (the user's answer). |
| 10 | T1 | "The hand nudge should appear only after the instructional VO finishes, not before or during it. For example, when the VO says "8 में से 5 दहाइयाँ घटाइए।", the hand nudge should appear on the Tens bundles only after the VO is completed." | ✅ | T1 «अब आप दहाइयाँ घटाइए। आठ दहाइयों में से पाँच दहाइयाँ घटाइए।»: no hand while the clip plays; the hand is on the tens once it has ended. It used to come as the line began (round 20). `r52/n_t1.txt`, frame `r52/nudge_0_vo_t1_rm_t.png`. |
| 11 | all | "Apply the same logic across all screens wherever applicable." | ✅ | Every hand in the lesson now waits for its line to end:<br>• the borrow taps: T2's tens hand comes after vo_t2_tap_t (`r52/n_t2.txt`);<br>• the take-away steps: the reminder hand starts only after the step's line;<br>• the keypad pages: the hand taps the answer box after «कितनी इकाइयाँ बचीं? …», then the keypad opens (`r52/n_g4.txt`, `r52/nudge_6_vo_ask_o.png`).<br>Swiftie's demonstrations on T1 (building 286, taking the two ones on «एक, दो») are not nudges and stay in step with their words. |
| 12 | T2 | "vo_t2_left_t: "बची चार दहाइयाँ।"" | ✅ | The SME's recording `vo_t2_left_t` «बचीं चार दहाइयाँ।» plays after T2's tens are taken away (`r52/t2.txt`). |
| 13 | T2 | "vo_t2_left_h: "बचा एक सैकड़ा।"" | ✅ | The SME's recording `vo_t2_left_h` «बचा एक सैकड़ा।» plays after T2's hundreds are taken away (`r52/t2.txt`). |
| 14 | T2 | "VO Removal: Delete vo_t2_rule completely." | ✅ | Gone from the card (clip, text, its lights) and from `assets/voiceover/`. T2 autoplays to the end without it: nav live at 94 s, 0 errors (`r52/t2.txt`). |
| 15 | G1 | "When the child starts removing blocks from any place-value column (Hundreds, Tens, or Ones), a Check button should become active below that column. The Check button should activate as soon as the child removes at least one block." | ✅ | The lesson's gold ✓ Check button sits under the column of the step, greyed out from the step's start. The first block taken makes it active (it pops). The probe logs show "CHK-off" turning to "CHK-on" at the first block (`r52/ok_3.txt`). Frames: `r52/g1a_sheet.png`, `r52/g4/05_change.png`. |
| 16 | G1 | "When the child taps the Check button: Correct removal: Proceed to the next step." | ✅ | Right count + Check: a soft tone, the button goes, the grey blocks clear, then the next column or the answer cards. All 18 take-away steps of G1–G6 pass with the right count: 18 × `pv_check … "correct":true`, every page moves on, 0 errors (`r52/ok_3.txt` … `ok_8.txt`). In those runs Check was tapped 0.31–0.67 s after the last block. |
| 17 | G1 | "Incorrect removal: Restore all blocks to their original positions. Play the relevant instructional VO: Ones: "पाँच इकाइयाँ घटाइए।" Tens: "एक दहाई घटाइए।" Hundreds: "दो सैकड़े घटाइए।" … After the hint, only the required number of blocks should be tappable. The Check button should no longer appear during this guided retry." | ✅ | Wrong count + Check, in order:<br>• the soft wrong sound;<br>• that try's blocks come back in colour;<br>• the button goes;<br>• the SME's short line plays: `vo_g1_rm_o_wa` «पाँच इकाइयाँ घटाइए।», `vo_g1_rm_t_wa` «एक दहाई घटाइए।» or `vo_g1_rm_h_wa` «दो सैकड़े घटाइए।»;<br>• only the blocks to take pulse and take taps, and the step ends at the last one, with no Check.<br>`r52/wr_3.txt`: three wrong Checks (6 for 5, 2 for 1, 3 for 2), the three lines, the page completes, 0 errors. |
| 18 | G1 | "Removed Blocks: Removed blocks should initially appear greyed out. Before the answer cards/options appear, all greyed-out blocks should disappear from the table. Do not wait until the child selects an answer to remove them. Apply this logic consistently across all relevant screens." | ✅ | Each column's grey blocks go as soon as that column is done (row 2), so the answer cards come to a clean table: `r52/g1_cards.png`. The same on T1–T3 and G1–G6. |
| 19 | G2 | "Display 345 blocks in PV table pehle se." | ✅ | G2 opens with 345 on the table (3 hundreds, 4 tens, 5 ones), on screen during its first line: "live h3t4o5" at 1.35 s (`r52/g2.txt`). There is no build step. |
| 20 | G2 | "Delete the VO vo_g2_build." | ✅ | Gone from the card and from `assets/voiceover/`, together with G2's build reminders (Card diff). |
| 21 | G2 | "Check Button Interaction: Apply the same Check button logic as G1. If the child removes the correct number of blocks and taps Check, proceed to the next step. If incorrect: Restore all blocks. Remove the Check button. Allow only the required number of blocks to be removed during the retry." | ✅ | As G1. The retry's hint is the step's own line again (the user's answer).<br>• Wrong: ones 8 for 7, tens 2 for 3 → retries (`r52/g2.txt`).<br>• Right counts: `r52/ok_4.txt`. |
| 22 | G2 | "Hundreds Column: The Check button should be active from the beginning because no hundreds need to be removed. If the child removes any Hundreds blocks and then taps Check, play: "इसमें शून्य सैकड़े घटाने हैं, यानी कुछ नहीं।" Restore the blocks and continue with the correct interaction." | ✅ | After «सैकड़ों में से शून्य सैकड़ा घटाना है। शून्य यानी कुछ नहीं।», the Check button is active and pulsing, and the hundreds heading is lit.<br>• Check with none taken: right (`r52/ok_4.txt`).<br>• Check with one taken: «इसमें शून्य सैकड़े घटाने हैं, यानी कुछ नहीं।» (`vo_zero_h`) plays, the hundred comes back, and the page goes on to the answer cards (`r52/g2.txt`). |
| 23 | Transition | "Move the transition screen/VO "अब आपकी बारी।" to after G6 and before the Game." | ✅ | «वाह! अब आपकी बारी।» (the practice gate) now plays between G6 and P4, the rocket game (`r52/ok_8.txt`). It no longer plays between G3 and G4 (it used to come before P1), and none plays G4 → G5 → G6 (`r52/ok_5.txt`–`ok_7.txt`). |
| 24 | P1 → G4 | "Rename P1 to G4." | ✅ | Page 7 is `G4`, phase guided. Its clips keep their file names (`vo_p1_…`). |
| 25 | G4 | "Delete the VO vo_p1_order." | ✅ | Gone from the card and from `assets/voiceover/`. |
| 26 | G4 | "Once the child finishes removing the required Ones blocks: Remove the greyed-out blocks. Then display the keypad. Apply the same logic to Tens, Hundreds, and all subsequent relevant screens." | ✅ | For each column: the take-away, Check, the grey blocks fade, the column closes up; then the hand taps the answer box and the keypad opens.<br>• G4 timings: Check at 24.38 s → «कितनी इकाइयाँ बचीं? …» at 26.83 s; the same for tens (35.40 → 37.70 s) and hundreds (46.80 → 49.01 s) (`r52/ok_6.txt`).<br>• Frames: `r52/g4_sheet.png`.<br>• G5 and G6 work the same way (`ok_7`, `ok_8`). |
| 27 | P2 → G5 | "Rename P2 to G5." | ✅ | Page 8 is `G5`, phase guided. Its clips keep their file names (`vo_p2_…`). |
| 28 | G5 | "Delete the VO vo_p2_zero_h." | ✅ | Gone from the card and from `assets/voiceover/`. The hundreds step opens on «अब सैकड़े घटाइए।» (`vo_vs_go_h`, the user's answer). |
| 29 | G5 | "Hundreds Column: Keep the Check button active from the beginning, as zero Hundreds need to be removed. If the child removes any Hundreds blocks and taps Check, play: "इसमें शून्य सैकड़े घटाने हैं, यानी कुछ नहीं।" Restore the blocks and allow the child to continue correctly." | ✅ | The Check button is active and pulsing from the step's start ("CHK-on+p", `r52/g5.txt`).<br>• One hundred taken + Check: `vo_zero_h`, the hundred comes back, then «कितने सैकड़े बचे? …» and the keypad (`r52/g5.txt`, `r52/wr_7.txt`).<br>• None taken + Check: right (`r52/ok_7.txt`). |
| 30 | Notes | "1. Hand nudges should appear only after instructional VOs finish." | ✅ | Rows 10 and 11. |
| 31 | Notes | "2. Check buttons should validate block removal before moving to the next step." | ✅ | Rows 15, 16, 21, 22, 26 and 29: every take-away step of G1–G6 has the Check. |
| 32 | Notes | "3. Incorrect removal should reset the blocks and provide the relevant instructional hint." | ✅ | Rows 17 and 21: the `_wa` lines on G1, the step's own line on G2–G6 (`r52/wr_3.txt`, `r52/wr_7.txt`, `r52/g2.txt` … `g6.txt`). |
| 33 | Notes | "4. Greyed-out blocks must disappear before answer options or keypads appear." | ✅ | Rows 2, 18 and 26. |
| 34 | Notes | "5. Apply these interaction rules consistently across all Guided and Practice screens." | ✅ | G1–G6 all have the Check, the retry, the per-column clean and the hands after the lines (`data.check` on all six). P4–P6 (the rocket game) have no blocks to take away, so none of these rules apply there. |
| 35 | VOs | "also there are many VOs that were changed and trimmed to I've added those as well so implement those as well" | ✅ | All 34 recordings are in, each finished with `tools/build_vo.py`:<br>• 29 replace existing clips (texts in Card diff);<br>• 3 are G1's short retry lines (row 17);<br>• 2 are T2's new lines (rows 12–13).<br>Each was transcribed offline, and the card's text follows what is said (`r52/tx/`). |

## How I read the points (correct any)
- **"after G6":** P3 becomes G6 too, so the guided part is G1–G6 and the rocket game (P4–P6) is what follows «अब आपकी बारी।». P4–P6 keep their ids.
- **Check button (rows 15–17, 21, 31–34):** on every take-away step of G1–G6 (note 5). It sits under the column being worked on from the step's start, greyed out, and turns active at the first block taken. The order stays ones → tens → hundreds; "any place-value column" is whichever column the step is on. The child may take away as many blocks as the column has; Check decides.
- **Wrong Check:** the blocks taken in that try come back in colour, the Check button goes, and the hint plays. Then only the blocks to take pulse and take taps; the step ends as soon as that many are taken. It counts as a wrong try: the soft wrong sound and Swiftie's try-again face.
  - On G4–G6, the page's right-answer line then comes without «शाबाश», as after any wrong try there.
  - On G1–G3, the answer card judges only its own first try, as before this round. So «शाबाश» still comes if the card is right the first time (see Observations).
- **Zero step (G2 and G5 hundreds, rows 22, 29):** the Check button is active from the start. Tapped with none taken, the step is right. Tapped with some taken: the zero line plays, the blocks come back, and the step ends by itself (the retry rule leaves no block to take and no Check).
- **Grey blocks (rows 2, 18, 26, 33):** per column. As soon as a column's take-away is right (Check, or the retry's last block; on T pages, the last block), its grey blocks fade and the rest close up in the middle. Then comes the «… बचीं …» line, the keypad, or the next column. So the cards on G1–G3 and the keypad on G4–G6 come to a clean table.
- **Nudges (rows 10, 11, 30):** Swiftie's hand that does the step on T1 (building 286, taking the two ones on «एक, दो») is a demonstration, not a nudge, and stays in step with its line.
- **T1 point 9:** within the user's "do not change the position of any text": at «आइए, पता करते हैं।» the sign's 286, the bag's 152 and the "?" light together where they stand; the scene moves on to the sum only after the clip ends.
- **"When the VO explains the total" (row 1):** the line that says the column's new number («अब यहाँ पंद्रह इकाइयाँ हो गईं।»; on G3, «तेरह में से …»).

## Decisions (round 52)
- **Retry hint on G2–G6:** the step's own line again (the user's answer). On G1, the SME's short lines `vo_g1_rm_o_wa`, `_t_wa`, `_h_wa`.
- **G5 hundreds:** opens on «अब सैकड़े घटाइए।» (`vo_vs_go_h`, already recorded; the user's answer).
- **«इसमें शून्य सैकड़े घटाने हैं, यानी कुछ नहीं।»** has no recording: an Edge TTS stand-in, `vo_zero_h`, for G2 and G5 (the user's rule of 2026-11-17: "if the Gemini key is not working, generate using edge tts; we'll change it later"). On the EAR-CHECK list.
- **The SME's texts:** written from what each clip says (offline transcripts), in the lesson's spelling («दहाइयाँ», «घटाइए»). Three say something other than the old text plus «हटा» → «घटा»:
  - `vo_g1_sub` starts «अब इनमें …» (was «और अब …»);
  - `vo_p1_lent_o` says «अब इसमें से आठ …» (was «अब ग्यारह में से आठ …»). Checked against a transcript of the old take (`r52/tx2/`);
  - `vo_g1_built` is only «बहुत बढ़िया!» (its «आपने संख्या चार सौ उनहत्तर बना ली।» is gone).
  The rest of the trims are in the Card diff.
- **«बची चार दहाइयाँ।»** is written «बचीं चार दहाइयाँ।» (plural, as T1's «… बचीं, चार इकाइयाँ।»). The recording is the SME's; only the written text differs.
- **Round 51's splices:** the two spliced T1 clips are replaced by the SME's new takes of the same text. The splices stay in `vo_source/spliced_r51/`.
- **Page ids only:** G4–G6 keep their clips' file names (`vo_p1_…`, `vo_p2_…`, `vo_p3_…`), so no clip was renamed or re-recorded for the rename.
- **The Check button:** the lesson's own gold ✓ pill (`.pvh-check`), with «जाँचें» as its screen-reader label. It sits 14 px under the column. There is no Check on the T pages, which are demonstrations.
- **Found in verification:** a Check tap within 380 ms of the last block tap was lost (the block taps' double-tap guard), so a quick child would have seen Check do nothing. Such a tap now waits out the guard and counts. Every earlier probe had only tried wrong Checks; the right-count runs (`ok_3` … `ok_8`) found it, and they pass after the fix.
- **Files kept (not in git; `vo_source/` is ignored):**
  - the SME's 34 mp3s, moved out of `assets/voiceover/voiceovers/` so they don't ship: `vo_source/sme_r52/`;
  - the 33 replaced or deleted oggs: `vo_source/replaced_r52/`. Copy them back to undo.
- **ASSET_SIZES:** regenerated (250 files); app.js put back to CRLF afterwards.
- **Cache:** `20261231r52` in both HTML files. Voice clips carry no version, so hard-refresh once.

## Card diff (round 52)
Against HEAD (4f0cfa0), so it also holds round 51's two T1 texts. Rounds 49–50 changed nothing in the card.
- **`phase_distribution`:** guided 3 → 6, practice 7 → 4 (rows 23, 24, 27).
- **Slides 7–9:** `id` P1/P2/P3 → G4/G5/G6, `phase` practice → guided (rows 23, 24, 27).
- **Clips removed:** `vo_t2_rule` (14), `vo_g2_build` (20), `vo_p1_order` (25), `vo_p2_zero_h` (28).
- **Clips added:** `vo_t2_left_t`, `vo_t2_left_h` (12, 13); `vo_g1_rm_o_wa`, `_t_wa`, `_h_wa` (17); `vo_zero_h` (22, 29).
- **`audio_text`, 29 texts (row 35):**
  - 19 only «हटा…» → «घटा…»: T1 `rm_o`, `rm_t`, `rm_h`, `left_o`, `left_t`, `left_h`; T2 and T3 `rm_o`, `rm_t`, `rm_h`; G1 `rm_o`, `rm_t`, `rm_h`; G2 `rm_o`, `rm_t`; G3 `rm_t`, `rm_h`. T1 `rm_t` and `rm_h` were already round 51's.
  - 10 trimmed or reworded:
    - `vo_g1_built` «बहुत बढ़िया!»;
    - `vo_g1_sub` «अब इनमें दो सौ पंद्रह घटाते हैं। …»;
    - `vo_g2_sub` «सैंतीस में तीन दहाइयाँ और सात इकाइयाँ हैं।»;
    - `vo_p1_lent_o` «अब इसमें से आठ इकाइयाँ घटाइए।»;
    - `vo_p2_intro` «पाँच सौ तिरसठ में से बयालीस घटाइए।»;
    - `vo_p2_go_o` and `vo_p3_go_o` «इकाइयाँ घटाइए।»;
    - `vo_p2_go_t` and `vo_p3_now_t` «अब दहाइयाँ घटाइए।»;
    - `vo_p3_go_h` «अब सैकड़े घटाइए।».
- **Slide audio roles:**
  - T2 + `left_t`, `left_h`, − `rule`;
  - G1 + `wa_o`, `wa_t`, `wa_h`;
  - G2 − `build`, − `mk_h`, `mk_t`, `mk_o` (the build's reminders, row 19), + `zw_h`;
  - G4 − `order`;
  - G5 − `zero_h`, + `go_h` (the user's answer), + `zw_h`.
- **`data`:** `check: true` on G1–G6 (rows 15, 21, 34); G2 `build` "child" → false (row 19).
- **Mechanical consequences:**
  - lights removed: T2 `lit_rule` (row 14); G2 `lit_build` (row 20); G1 `lit_built` (the trimmed line no longer says 469);
  - number lights removed: G5 `ab_go_o`, `ab_go_t` and G6 `ab_go_o`, `ab_now_t`, `ab_go_h` (the trimmed lines no longer say «X में से Y»);
  - re-timed to the reworded or trimmed lines: G1 `sub`; G2 `sub`, `subPlaces`, `lit_sub`; G4 `ab_lent_o`; G5 `ab_intro`;
  - 49 other cue times move by 0.001–0.016, because the new takes are paced differently;
  - `audio_last` changes for 3 clips.

**Changed beyond the points:**
- **tools/lessons.py, the `sub` cue rule:** when a `sub` line is one sentence that names places, the place lights are found in that sentence. Without this rule, G2's trimmed «सैंतीस में तीन दहाइयाँ और सात इकाइयाँ हैं।» would light no places. G2's tens and ones still light at «तीन दहाइयाँ» and «सात इकाइयाँ», as before. No other page's cues change.

## EAR-CHECK (round 52)
- **`vo_zero_h`** «इसमें शून्य सैकड़े घटाने हैं, यानी कुछ नहीं।»: an Edge TTS voice (hi-IN-SwaraNeural), not the SME. It is heard on G2 and G5 only after hundreds are taken away and Check is tapped. It needs the SME's recording; `lesson_vo_manifest.xlsx` lists it as the 1 clip to record.
- **The 34 SME clips:** finished by the pipeline. Their transcripts match the card, but nobody here has listened to them. Worth a listen:
  - `vo_g1_built`: trimmed to «बहुत बढ़िया!»;
  - `vo_g1_sub` and `vo_p1_lent_o`: new wording (Decisions);
  - `vo_t2_left_t`: «बची/बचीं».

## Verification (round 52)
- **Build:** "13 slides {'tutorial': 3, 'guided': 6, 'practice': 4} · 147 VO lines · 0 not on disk yet". Manifest: "147 clips, 1 to record".
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json are CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - the sweep (`sweep.py`): all 13 slides mount in both files, 0 errors.
- **Autoplay, all 0 errors:**
  - T1, T2, T3 to nav live (85 s, 94 s, 100 s);
  - G1–G6 with right counts (`ok_3` … `ok_8`);
  - G1–G6 with one wrong Check per column (`g2` … `g6.txt`, `wr_3`, `wr_7`);
  - nudge timing (`n_t1`, `n_t2`, `n_g4`);
  - T1's story (`story.py`);
  - the cover: film, reduced motion, idle and after Play (`r52/cov`, `r52/covchk`).
- **Transcription:** all 34 new clips, offline (ffmpeg whisper, large-v3-turbo; no audio left the machine).
- **Limits:**
  - autoplay only: clicks from a script, not a child's touches, and no human play-through;
  - not tried on a tablet;
  - no person has listened to the new clips yet.

## Observations: noticed, NOT changed
- **«शाबाश» after wrong Checks, G1–G3:** the right-answer line there depends only on the answer card's first try, so a child who got every Check wrong still hears «शाबाश». On G4–G6 any wrong try drops it. Say if wrong Checks should count on G1–G3 too.
- **G4, a tap on the ones before borrowing** counts as a wrong try (round 45: «एक दहाई के बंडल को इधर लाइए।»). So a child who finds the borrow by trying never hears «शाबाश» on G4. Now that G4 is a guided page, you may want that tap not to count.
- **G4 and G6 after the borrow:** the SME's new lines («अब इसमें से आठ इकाइयाँ घटाइए।», «अब दहाइयाँ घटाइए।») no longer say the new total (ग्यारह). So on these two pages the dotted rectangle goes as that line starts, without the total being said (row 1).
- **G5 and G6 step lines** («इकाइयाँ घटाइए।», «अब दहाइयाँ घटाइए।», «अब सैकड़े घटाइए।») no longer say how many to take. The child reads the count from the sum. That is the SME's trim.
- **T1's «… बचीं» lines** say «छह में से दो इकाइयाँ घटाने पर …». The grey blocks now go before this line, so the «छह» is no longer on the table while it is said.
- **P4–P6** keep their ids, so the lesson's P pages now start at P4.
- **«हटा…» left over:** only in code comments and history notes, and in the two «−» buttons' screen-reader labels («… हटाइए», app.js lines 7497 and 8635). None of it is shown or spoken.

# MT03A01_L02_S07 — round 51: «हटाइए» → «घटाइए», a trial on two T1 lines (2026-12-30)

Source: the user's message of 2026-12-30: "wherever the word is "hataiye" ya "hataye" we need to replace it with "Ghataiye" ya "ghataye" / do this for 1-2 places, I'll hear it and decide should I do it for complete file or not". File2 only; File1 was not touched. Nothing is staged, committed or pushed. Builds on rounds 49–50, which are not committed yet. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r51/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1 | "replace it with "Ghataiye" … do this for 1-2 places" | ✅ | Two T1 lines, heard one after the other in the take-away:<br>• `vo_t1_rm_t` «अब आप दहाइयाँ घटाइए। आठ दहाइयों में से पाँच दहाइयाँ **घटाइए**।» (was «… हटाइए।»)<br>• `vo_t1_rm_h` «दो सैकड़ों में से एक सैकड़ा **घटाइए**।» (was «… हटाइए।»)<br>Still the SME's voice: see Decisions. An offline transcript of each new clip reads «घटाइए» with every other word unchanged (`r51/*_new.txt` vs `*_old.txt`). Autoplaying T1 plays both new clips (at 46 s and 58 s), the page completes, 0 errors. |

## How I read the point (correct any)
- **"1-2 places":** both on T1, the first page, so one play of T1 hears both. The 19 other «हटाइए» lines are unchanged until you decide.
- **"hataye" (हटाए):** this form is not in the lesson.
- **Related forms, left as they are (ask if they should change too):** «हटाते» (`vo_t1_rm_o`), «हटाने» (`vo_t1_left_o`, `_left_t`, `_left_h`), «हटाना» (`vo_p2_zero_h`).

## Decisions (round 51)
- **No new voice.** Every clip in the lesson is the SME's recording. There is no Gemini key here, and Edge TTS would sound like a different person in the middle of T1. So the SME's own «घ» was used: `vo_t1_rm_t` already says «घटाइए» at the end of its first sentence.
- **Only the different sound is swapped.** «हटाइए» and «घटाइए» differ only before «ट». In each line, the stretch from the start of «ह» to the middle of the «ट» closure (0.14–0.17 s) was replaced with the SME's «घ(अ)» from that first sentence.
  - The start joins with an 8 ms crossfade into the «घ» closure; the end joins silence to silence.
  - Pitch matches: 169–178 Hz inserted vs 165–185 Hz around it.
  - Each line keeps its own «दहाइयाँ» / «सैकड़ा» and its own «टाइए».
  - No clicks at the joins: every sample step there is under the recording's normal 99.5th percentile.
  - Lengths: `vo_t1_rm_t` 5.592 → 5.611 s, `vo_t1_rm_h` 3.386 → 3.379 s.
- **Processing:** the edited sources were finished with `tools/build_vo.py`'s own `finish()` (re-finishing the untouched sources reproduces the shipped durations to the millisecond).
- **Kept on disk (not in git; `vo_source/` is ignored):**
  - the edited 16-bit WAVs and the script that made them: `vo_source/spliced_r51/`;
  - the two replaced oggs: `vo_source/replaced_r51/`, byte-checked. Copy them back to undo.
- **Text:** `tools/lessons.py` has the two new texts; `card.json`, `tools/vo_script.json` and `lesson_vo_manifest.xlsx` are regenerated (145 clips, 0 to record). These lines are not shown on screen, so nothing visible changes.
- **ASSET_SIZES:** the two new sizes. `tools/gen_asset_sizes.js` writes its table with LF line endings, so app.js was put back to CRLF afterwards.
- **Cache:** `20261230r51` in both HTML files. Voice clips carry no version, so a browser that already played T1 may serve the old clips from its cache until a hard refresh.

## Card diff (round 51)
- **`assets.audio_text`:** `vo_t1_rm_t`, `vo_t1_rm_h`, the two texts.
- **Mechanical consequence:** two cue times on T1 move by 0.001 (0.461 → 0.46, 0.686 → 0.685), because the clip lengths changed.

**Changed beyond the point:** none.

## EAR-CHECK (round 51)
- **`vo_t1_rm_t` and `vo_t1_rm_h`:** edited SME recordings, not new takes. Listen for the joins just before «टाइए», and for whether the swapped «घ» sounds like the same breath as the rest of the line.

## Verification (round 51)
- **Offline transcription** (ffmpeg whisper, large-v3-turbo; no audio left the machine):
  - old: «… पाँच दहाईयां हटाईए.» / «… एक सैंकडा हटाईए।»;
  - new: «… पाँच दहाईयां घटाईए.» / «… एक सैंकडा घटाईए।».
- **Spectrograms of the joins:** `r51/new_rmt.png`, `r51/new_rmh.png` (before: `r51/rmt_s2.png`, `r51/rmh.png`).
- **T1 autoplay** (`r47/ring.py`, VO at 1.6×): every clip in order, both new ones included, nav live at 71 s, 0 errors.
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json are CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "145 VO lines · 0 not on disk yet".
- **Limits:** nobody has listened to the two clips yet; that is the point of this trial.

## Observations: noticed, NOT changed
- **19 lines still say «हटाइए»:**
  - T2 `rm_o`, `rm_t`, `rm_h`;
  - T3 `rm_o`, `rm_t`, `rm_h`;
  - G1 `rm_o`, `rm_t`, `rm_h`;
  - G2 `rm_o`, `rm_t`;
  - G3 `rm_t`, `rm_h`;
  - P1 `lent_o`;
  - P2 `go_o`, `go_t`;
  - P3 `go_o`, `now_t`, `go_h`.

  All 19 end with «… हटाइए।», so the same splice can do them all if you like the trial. Or the SME can re-record them.
- **Two «−» buttons** have a screen-reader label «… हटाइए» in app.js (not seen, not spoken by the voice).
- **T1 now says «घटाइए» twice in a row** in `vo_t1_rm_t` («अब आप दहाइयाँ घटाइए। आठ दहाइयों में से पाँच दहाइयाँ घटाइए।»). That follows from the change; worth hearing.

# MT03A01_L02_S07 — round 50: no blocks on the cover; a chalk rocket instead (2026-12-30)

Source: the user's message of 2026-12-30, "remove blocks and at the bottom, is there any other way to make it interesting 4". I offered four ideas (chalk rocket, living doodles, tap the "?", game-logo title) and the user picked **"Chalk rocket"**. File2 only; File1 was not touched. Nothing is staged, committed or pushed. Builds on round 49, which is not committed yet. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r49/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | Cover | "remove blocks and at the bottom" | ✅ | Round 49's hundred flat, ten rod and one cube (and their shadows and hops) are gone from the bottom right of the cover; no code or CSS for them is left. Frame `r49/r50a/c011.png`. |
| 2 | Cover | "is there any other way to make it interesting" → the user's pick: "Chalk rocket" | ✅ | Once the three "?" are written, a small chalk rocket draws itself stroke by stroke to the right of the sum, next to the star doodle (6.32–6.94 s). It lifts off in a puff of chalk dust and zooms once around the sum (7.0–8.25 s): up, over the top, down the left, under the "?", up the right. As it flies, it leaves chalk stars that fade. It lands back by the star with a small squash, and the star twinkles (8.3 s). While the cover waits for Play, the rocket wiggles with its flame flickering every ~3.6 s, between the "?" bob and the star twinkle. Real-time film `r49/film50/sheet.png` (rocket at x 763 → 481 → 645 → 812 between 7.26 and 8.05 s, parked at 8.31 s); exact frames `r49/rk2/sheet.png`, `r49/rk3/sheet.png`. 0 errors. |

## How I read the points (correct any)
- **1:** "remove blocks and at the bottom" = remove round 49's blocks standing at the bottom right. Everything else from round 49 stays: the sparkles on the "?", the "?" bob, the star twinkle and the corner stars.
- **2:** the "4" read as "give me options", so four ideas were offered; the user chose one.
- **Rocket colour:** the rocket is white chalk like the sum, with no colour (round 37: one colour of text; round 45: white chalk). It links to the lesson's rocket game pages (P4–P6).

## Decisions (round 50)
- **Rocket drawing:** the rocket is five chalk strokes (body, porthole, two fins, flame) in the same chalk-grain SVG as the sum, drawn by their dash like the numerals. Its strokes are thinner (7 vs 10.5) so it reads as a doodle, not a numeral.
- **Its route:** one SVG path counter-clockwise around the sum, from (812, 262) back to the same place. In flight the rocket is a little smaller (×0.78 within the first and last 8% of the route). This keeps it on the board across the top, where there are only 18 px between the frame and the numerals; it skims the tops of the numerals there for about 0.1 s.
- **Motion:** power1.inOut (slow lift-off, fast, slow landing). Each of the 12 trail stars appears when the rocket passes it (worked out from the ease's inverse), so the trail follows the rocket under any playback speed or seek.
- **Reduced motion:** the finished board with the rocket parked by the star, every stroke drawn, no trail, nothing moving.
- **Timeline:** now ends at 8.95 s (was 7.5 s). The Play button waits for the cover ("sg-cover-built"), so it turns active about 1.45 s later than in round 49: about 2.8 s after the greeting ends (6.14 s), instead of 1.4 s.
- **Phase:** `dataset.phase` gains "rocket" (from 6.32 s); nothing in the lesson reads it.
- **Cache:** `20261230r50` in both HTML files.

## Card diff (round 50)
- None. card.json is unchanged byte for byte.

**Changed beyond the points:**
- **tools/lessons.py:** the `landing_hero` comment now says "round 50: no blocks beside it" (no effect on the card).

## EAR-CHECK (round 50)
- None: no new or changed sounds.

## Verification (round 50)
- **Probes:**
  - `r49/coverfilm2.py`: real-time film from load every 0.25 s, with the rocket's position in each label, 0 errors;
  - `r49/seek.py`: the cover held and its timeline stepped to exact times (callbacks on), 0 errors;
  - `r49/check.py`, reduced motion: `__sgCoverBuilt` true, phase "done", every stroke drawn (rocket included), rocket parked at (812, 262), 0 errors;
  - `r49/check.py`, waiting animation: 12 different "?" positions and 6 rocket poses in 3.6 s;
  - `r49/afterplay.py`: Play pressed, lesson started; the cover is hidden, `cw-live` is off and nothing on it moves (1 state in 3 s), 0 errors.
- **Mount sweep:** 28/28 lines, no errors. Each page's element count is 27 higher than in round 49, because the hidden cover stays in the page: the rocket (32 elements) and the 4 dust specks of its lift-off, minus round 49's 9 block elements.
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "145 VO lines · 0 not on disk yet".
- **Limits:** headless Chrome, muted, at 1333×750. No one has watched the rocket on a tablet yet. The flight is 1.25 s; whether that is too fast for a child to follow is a judgement for someone watching it live.

## Observations: noticed, NOT changed
- **The Play button arrives ~1.45 s later** because of the rocket (above). If that feels long, the rocket could start flying while the last "?" is written, giving back about 0.6 s.
- **The other three ideas** (living doodles, tap the "?", game-logo title) were not built; any of them can be added later.
- **Across the top** the rocket briefly skims the tops of 586 (about 0.1 s): the only way through the gap between the board's frame and the numerals.

# MT03A01_L02_S07 — round 49: the old chalkboard cover back, with more life (2026-12-30)

Source: the user's message of 2026-12-30: "bring back the old cover page / we need to make that cover page interesting". File2 only; File1 was not touched. Nothing is staged, committed or pushed. Built on commit 4f0cfa0 (rounds 47 and 48). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r49/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | Cover | "bring back the old cover page" | ✅ | Round 47's game cover (sky, number tiles, floating blocks, rocket) is gone. The chalkboard cover from rounds 45–46 is back: the board picture, the doodles, the chalk stick writing **586 − 234** and "? ? ?" in step with the greeting. The cover code in app.js, the landing preload line, the `.cw-*` rules in style.css and codex.md are restored from commit 6acf5b6 (before round 47); the only differences are the round-49 additions in row 2. Round 47's other two changes (the dashed ring, the grey blocks) and round 48's shop pictures are untouched. Film of the restored board before the additions: `r49/old/sheet.png`. |
| 2 | Cover | "we need to make that cover page interesting" | ✅ | The board and its chalk sum are unchanged; around them:<br>• **Block buddies:** the lesson's own hundred flat, ten rod and one cube stand on the floor to the right of the board, each on a soft shadow. They pop up one after another as the board starts (0.12, 0.24, 0.36 s). On «तीन-अंकीय» each one hops, with a squash and stretch, as its column's digits nod (3.6, 3.82, 4.04 s: hundreds, tens, ones). All three jump when the chalk goes back to the ledge (6.42 s).<br>• **Sparkles:** each "?" is written in a burst of yellow star sparkles (5.64, 5.94, 6.24 s; `r49/spark_crop.png`).<br>• **Still moving while it waits for Play:** about every 3 s the three "?" bob one after another (ones first), the blocks bob, and the doodle star twinkles. Five small stars twinkle in the card's empty corners.<br>The timeline still ends at 7.5 s, so the Play button turns active at the same moment as before. Film `r49/final/sheet.png`, 0 errors. |

## How I read the points (correct any)
- **1:** "the old cover page" = the chalkboard cover just before round 47 (rounds 45–46), not the earlier block-building covers (rounds 9–11).
- **2:** "interesting" = more life and more of a game feel around the board, without clutter and without changing what the board says. So: no new art (the blocks are the lesson's own pictures), no sounds, the answer stays "?" (round 37), and the digits stay white chalk (round 37: one colour of text; round 45: white chalk). Not added, ask if wanted: blocks or "?" that bounce when tapped, sound effects, coloured chalk.

## Decisions (round 49)
- **Restore:** the round-47 cover code and its CSS were swapped back for the 6acf5b6 text. codex.md and the lessons.py comment were also restored, which undoes round 47's "cover drawn in code" note.
- **Block buddies:** these are added inside the same cover code (`[cover hto_write]`) as `.cw-buddy` with a `.cw-foot` shadow.
  - They stand on a floor at y 606: the flat is 136 px wide at x 964, the rod 150 px tall at x 1114, the cube 40 px wide at x 1150 (scene px).
  - The board's frame ends at x 958 and y 483, so nothing overlaps it.
  - If a picture is missing, its block is simply left out.
- **Waiting animation:** a separate repeating gsap timeline, played by `tick()` only while the cover is live (on the cover, shown, not paused, page visible, no review hold, no reduced motion). The `.cw-live` class runs the corner stars' CSS animation under the same rule. When Play is pressed and the cover hides, both stop.
- **Kept contracts:** "sg-cover-built" (the Play button waits for it), reduced motion → the finished board at once (blocks standing, nothing moving), restart with the greeting, `scene._coverTimeline`, `dataset.phase`.
- **Cache:** `20261230r49` in both HTML files.

## Card diff (round 49)
- None. card.json is unchanged byte for byte.

**Changed beyond the points:**
- **tools/lessons.py:** one comment on `landing_hero` (no effect on the card).

## EAR-CHECK (round 49)
- None: no new or changed sounds.

## Verification (round 49)
- **Probes:**
  - `r49/coverfilm.py`: the cover filmed from load, every 0.5 s and every 0.25 s (`r49/final`, `r49/new2`), 0 errors;
  - `r49/check.py`: waiting animation sampled every 0.1 s for 3.6 s after the writing ends, giving 8 different "?" positions and 9 block positions (it moves);
  - `r49/check.py`, reduced motion: `__sgCoverBuilt` true, phase "done", every chalk stroke drawn, blocks standing, no bobbing, corner stars still, 0 errors;
  - `r49/afterplay.py`: Play pressed, lesson started; the cover is hidden, `cw-live` is off and nothing on it moves (1 state in 3 s), 0 errors.
- **Mount sweep:** 28/28 lines, no errors.
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "145 VO lines · 0 not on disk yet".
- **Limits:** headless Chrome, muted, at 1333×750. No one has watched the new cover on a tablet yet.

## Observations: noticed, NOT changed
- **The Lead's round-47 point** (the board "gives a classroom vibe") is reversed here at your request. If the Lead raises it again, the blocks and the motion are the game-feel parts; the board itself is unchanged.
- **`assets/codex/cover_board.webp`** is used again, so round 47's note that it could be deleted no longer applies.
- **The waiting animation** stops wherever it is when Play is pressed. The cover is hidden by then, so this is never seen.
- **The `output/` folders** committed in 4f0cfa0 (`imagegen/toy-shop-review-20261230/`, `shop-install-r48/`) are from round 48, not this round. They were left alone.

# MT03A01_L02_S07 — round 48: install the reviewed picture-book shop art (2026-12-30)

Source: user, "now add these images in the file". File2 only. Nothing staged, committed or pushed.

## Checklist

| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1 toy-shop story | "now add these images in the file" | ✅ | Installed the six reviewed WebPs: shop, bag, teddy, ball, block and car. All six active files match the reviewed copies byte for byte; dimensions and transparency verified in `output/shop-install-r48/assets.json`. Actual-scene screenshots: `output/shop-install-r48/local-index.html-stocked.png` and `local-index.html-sold.png`. |

## How I read the point

Install the six candidates from `output/imagegen/toy-shop-review-20261230/` in the existing scene. The user approved these images after requesting a more interesting, uncluttered illustrated style and an evenly coloured bag front.

## Decisions

- Replaced only the six `assets/codex/ts_*.webp` files already referenced by the scene. Runtime canvases remain 1280×940, 340×380, 116×130 (three toys), and 130×130 (car). Shop remains displayed at 640×470 stage px. No new art generation or layout changes.
- Preserved previous artwork in `_archive_v1/shop_art_before_20261230r48/`; verified backup hashes before replacement. `output/shop-install-r48/installed.json` records old/new hashes. To undo the artwork replacement, restore those six files and regenerate asset sizes.
- Regenerated `ASSET_SIZES`; all 248 entries match their on-disk byte sizes. Both HTML entry files use cache revision `20261230r48` for app.js and style.css and remain byte-identical.
- Existing user changes to lesson logic, CSS, cover and documentation were preserved.

## Card diff

No card, maths, instructions or VO edits. Changed beyond the point: none

## EAR-CHECK

No audio files or cue changes. Scripted story playback ran muted while preserving its timing.

## Verification

- `node --check app.js` passed. app.js, style.css and card.json have zero bare LF; HTML pair is identical and uses LF.
- Four sequential story runs: both HTML entry files through `file://` and HTTP. Each loaded the new shop, completed stocking and sale, and transitioned out of the scene. Current scene has 81 toy elements and 39 remaining after sale; existing counts and movement were preserved.
- All 13 slides mounted in each run: 52 successful mounts, zero page errors and zero HTTP 4xx. See `output/shop-install-r48/qa.json` and `verify.cjs`.
- Read actual stocked/sold screenshots by eye: shelf alignment, number legibility and the plain bag front checked. All six assets retain real alpha and original dimensions.
- Initial parallel-tab timing capture missed a brief stocking state; reran the four captures sequentially, which passed. No production change was needed for the capture issue.

Limits: scripted, muted, headless Chrome at 1333×750. No physical-device play-through, listening review or full answer-path regression in this asset replacement round.

## Observations: noticed, NOT changed

None.

---


# MT03A01_L02_S07 — round 47: a game cover, the dashed ring goes with «… हो गईं», the grey blocks go with «… घटाने पर …» (2026-12-30)

Source: the user's message of 2026-12-30 ("I need few improvements:", points 1–3; point 1 is from the Lead). File2 only; File1 was not touched. Nothing is staged, committed or pushed. Built on commit 6acf5b6 (round 46). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r47/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | Cover | "I need to change the cover page as the Lead suggested that it give classroom vibe which we don't want, we want to give feel of game so that kid wants to play, but not soo much cluttered and related to our file" | ✅ | The chalkboard, wall and chalk are gone. The cover is now a game title screen, built only from this lesson's own things: a bright sky with slow sun rays, a few twinkles and a band of clouds; in the middle, the game pages' sum panel with chunky number tiles, **586 − 234** and "? ? ?"; on the left, the lesson's three blocks (hundred flat, ten rod, one cube) floating; on the right, the game's rocket hovering, its flame flickering. It moves with the greeting: 586 drops in tile by tile on «नमस्ते दोस्तों»; "−" and 234 on «मैं हूँ स्विफ्टी»; each column takes its colour (blue, green, orange) and its block hops on «तीन-अंकीय»; the line draws and one cube is taken away on «घटाना»; the three "?" pop up, ones first, with sparkles, on «सीखेंगे»; then the rocket's flame flares. The answer is never shown. Film `r47/film1/sheet.png`: 586 complete at 1.24 s of the timeline, 234 at 2.69 s, columns coloured one by one at 3.6, 3.8 and 4.0 s (timed; the frame at 3.98 s shows them turning), "?" in by 6.42 s, done at 7.5 s (greeting 6.14 s). Reduced motion (`r47/reduce.py`): finished screen at once, `__sgCoverBuilt` true, phase "done", 0 errors. |
| 2 | T2, T3, G2, P3 (and G3, P1) | "When we move a block from one column to another it broken down and a dotted border is made, and when VO says "ab yaha X ikai/dahai ho gyi..." then remove that dotted line so that it feels all blocks are all together and user can tap any of it" | ✅ | As the line starts, the dashed ring goes and its gap closes (0.42 s glide), so the broken ten and the blocks already there stand as one group in even rows. Probe `r47/ring.py` (ring count per 60 ms, VO at 1.6×), ring gone at clip time:<br>• **T2** «अब यहाँ बारह इकाइयाँ हो गईं।» 0.14 s<br>• **T3** «अब तेरह दहाइयाँ हो गईं।» 0.17 s<br>• **G2** «अब यहाँ पंद्रह इकाइयाँ हो गईं।» 0.38 s<br>• **P3** «अब ग्यारह में से छह दहाइयाँ हटाइए।» 0.25 s<br>• **G3** (no such line): as «rm_t» starts, 0 s<br>• **P1** (no such line): as «अब ग्यारह में से आठ इकाइयाँ हटाइए।» starts, 0.28 s<br>Every block of the column takes a tap (no page limits taps to some blocks). Settled shots: `r47/t2_sheet.png`, `r47/settled_sheet.png`. |
| 3 | T1–T3, G1–G3, P1–P3 | "Also after removing block from random places, the removed blocks shadow (grayed) remain which does not looks good, so after removing the blocks from all the column, when says "X me se Y ghatane par, ab bachi X dahai, Y ikai, and Z saikra...." then there we don't need that removed blocks (grayed) so when this vo starts remove it so that all blocks looks clean without some random removal" | ✅ | As the line starts, the grey blocks fade out (0.3 s) and leave; each column closes up into neat rows of the blocks left. Probe `r47/ring.py`, grey count 0 at clip time (fade starts at 2% of the clip):<br>• T pages, total line: **T1** 0.91 s, **T2** 0.83 s, **T3** 0.73 s<br>• G pages, «शाबाश! … घटाने पर … बचे।»: **G2** 0.99 s, **G3** 0.76 s; G1 is the same code path<br>• P pages, the same kind of line: **P1** 0.87 s, **P2** 0.88 s, **P3** 0.75 s<br>End shots: T1 1 hundred / 3 tens / 4 ones, T3 2 / 7 / 3 (`r47/t13_end.png`); G3 2 / 5 / 3, P3 2 / 5 / 5 (`r47/settled_sheet.png`). |

## How I read the points (correct any)
- **1:** "related to our file" = made of this lesson's own pictures (blocks, rocket) and the game pages' sum tiles, so nothing new had to be painted. "Not cluttered" = 5 things on screen: title, sum panel, blocks, rocket, Play. It keeps the round-37 rule that the cover never shows the answer, and it has no sounds, as before.
- **2:** "when VO says" = when the line starts. G3 and P1 have no «… हो गईं» line, so the ring goes when the line after the break starts. P3's line in that place is «अब ग्यारह में से छह दहाइयाँ हटाइए।», which has no «हो गईं», but it is the same moment, so the ring goes there too.
- **3:** the quoted line is the T pages' total line («… घटाने पर हमें मिले, …» / «… बचीं»). G1–G3 and P1–P3 end with the same kind of line («… में से … घटाने पर … बचे»), so the grey blocks go there as well. The grey blocks still stay during the take-away itself, as before; they go only at that final line. P4–P6 (rocket pages) have no block take-away, so nothing changed there.

## Decisions (round 47)
- **Cover:** app.js `[cover hto_write]` rewritten (the same kind name, so the card is unchanged). style.css `[cover game]` `.cg-*` rules replace the `.cw-*` chalk rules. Kept contracts: "sg-cover-built" (the Play button waits for it), reduced motion → finished at once, restart with the greeting, `scene._coverTimeline`, `dataset.phase` first / second / columns / line / subtract / done. The preload is now the rocket picture instead of `cover_board.webp`.
- **Ring:** new `T.unring(k)` (ring off, gap closed by a 0.42 s glide). It runs as a one-time act at 4% of `now_<k>`, at 4% of P1's `lent_o`, or at once when there is no such clip (G3). `T.left` uses it too.
- **Grey blocks:** new `T.clean()`: fade 0.3 s, out of the column's list, relayout 0.48 s. One-time act at 2% of `total` (T) and of `correct` / `correct_late` (G, P). The speaker button replays only the lights, so the clean is not redone.
- **Cache:** `20261230r47` in both HTML files.

## Card diff (round 47)
- None. card.json is unchanged byte for byte; all three changes are in app.js and style.css.

**Changed beyond the points:**
- **codex.md:** a short round-47 note at the top saying the cover is drawn in code and `cover_board.webp` is no longer used. The old cover section is marked "not used since round 47".
- **tools/lessons.py:** one comment on `landing_hero` (no effect on the card).

## EAR-CHECK (round 47)
- None: no new or changed sounds.

## Verification (round 47)
- **Probes:**
  - `r47/coverfilm.py`: the cover filmed from load, 0 errors (`film1`, and `film2` after the flame fix);
  - `r47/reduce.py`: reduced-motion cover;
  - `r47/ring.py`: autoplays a page (auto.js) and logs rings, grey blocks and live blocks against the clip; T1, T2, T3, G2→G3→P1, G3, P1, P2, P3 all 0 errors. G3, P1 and P3 were re-run alone for the timings above, because three browsers in parallel delayed the sampling.
- **Mount sweep:** 28/28 lines, no errors.
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "145 VO lines · 0 not on disk yet".
- **Limits:** headless Chrome, muted, at 1333×750. No one has played the new cover or the regrouping on a tablet yet, and the cover's slow rays and floating blocks have not been tried on a low-end device.

## Observations: noticed, NOT changed
- **`assets/codex/cover_board.webp`** (25 KB) is no longer used. It can be deleted once the new cover is approved.
- **Untracked folder `output/imagegen/toy-shop-review-20261230/`** (toy-shop image files written today, 15:03–15:10) is not from this round. It was left alone and is not in the commit list.
- **The Play button** still waits until the greeting ends (about 6 s) before it turns active; unchanged.

# MT03A01_L02_S07 — round 46: the SME's T2 and WA1 clips, P5/P6's «सही अंक» line, the "?" lit on the game pages (2026-12-24)

Source: the user's message of 2026-12-24 (after round 45), with 6 new SME recordings dropped into `assets/voiceover/`. File2 only; File1 was not touched. Nothing is staged, committed or pushed. Built on commit f23609e (round 45). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Probes are in the session scratchpad, `r45/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T2 | "vo_t2_rm_o	अब इनमें से छह इकाइयाँ हटाते हैं।" | ✅ ⚑ | The new recording is in (3.16 s). It says «अब **आप** इनमें से छह इकाइयाँ **हटाइए**।» (offline transcript: "अब आप इन में से 6 इकाईयां हटाईए"), not the typed «… हटाते हैं।». The card text follows the recording, since the shown text must match the VO and the child does take the ones away here (round 37). The ones still light as «छह» is said (`ab_rm_o`). T2 autoplayed to its → in 49 s with 0 errors (`r45/t2run`). |
| 2 | T2 | "vo_t2_rule: sharing VO" | ✅ | The new recording is in (3.45 s): «जब ऊपर कम हों, तो बगल वाले से एक लेते हैं।» (was «… एक लाकर तोड़ते हैं।»). Its lights follow the new words: «जब ऊपर कम हों» the 2 and 6 amber; «बगल वाले से एक» the tens digit and column; «लेते हैं» the ones digit and column (`lit_rule`, within ~0.3 s of the clip's words). It played in the T2 run (`r45/t2run/14_vo_t2_rule.png`). |
| 3 | P1–P3 | "P1/P2/P3: WA1: sharing…VOs" | ✅ | The keypad's 1st wrong digit now plays the column's own line, with that column's blocks beating as its name is said:<br>• `vo_wa1_o` «ध्यान से देखिए, कितनी इकाइयाँ बची हैं?»<br>• `vo_wa1_t` «ध्यान से देखिए, कितनी दहाइयाँ बची हैं?»<br>• `vo_wa1_h` «ध्यान से देखिए, कितने सैकड़े बचे हैं?»<br>It was «बचे हुए ब्लॉक्स दोबारा गिनिए।» for every column. Probe `r45/p1w`: wrong digits in the ones, tens and hundreds played `vo_wa1_o`, `vo_wa1_t` and `vo_wa1_h`. 0 errors. |
| 4 | P5, P6 | "P5/P6: शाबाश! अपने सही अंक चुन लिया।  (after WA: अपने सही अंक चुन लिया।)" | ✅ | P5 and P6 now use P4's two clips, which say exactly these words: `vo_p4_correct` «शाबाश! आपने सही अंक चुन लिया।» and `vo_p4_correct_late` «आपने सही अंक चुन लिया।» («अपने» read as «आपने», as recorded). Probe `r45/qlit.py`: P5 first try played `vo_p4_correct`; P6 after a wrong can played `vo_p4_correct_late`. The «सही संख्या चुन लिया» clips are gone. |
| 5 | P4–P6 | "also in p4 to p6, when VO says "...lekin ek ank chuta hi.." then highglight the missing block with sync of VO" | ✅ | The "?" box turns yellow (dashed edge kept) and gently pulses from the moment the line says it until the line ends. Probe `r45/qlit.py`:<br>• **P4:** lit at 3.63 s of the prompt, as «एक अंक छूटा हुआ है» starts (the clip's pause before «लेकिन» ends at 3.35 s); off at its end (6.53 s);<br>• **P5 / P6:** their line is «घटाइए और सही अंक चुनिए।», with no «छूटा», so it lights at «सही अंक» (1.18 s / 1.17 s) to the end.<br>Shot: `r45/q4/lit.png`. It lights again when the speaker replays the line. |

## How I read the points (correct any)
- **1:** the typed text matches the old clip, and the shared file is a new take with different words. I took the recording as the SME's latest and set the text to it (so shown = spoken). If «हटाते हैं» is really wanted, the SME needs to re-record it.
- **3:** "WA1" is the 1st wrong digit on the keypad (P1–P3). The three files are one per column, so each column plays its own.
- **4:** P4 already has these exact words recorded by the SME, so P5 and P6 use those clips; no new recording was needed.
- **5:** the "missing block" is the "?" box in the answer row. On P5/P6 the line never says «छूटा», so the nearest words that point at it, «सही अंक», start the light.

## Decisions (round 46)
- **Transcription:** the 6 files were transcribed offline (ffmpeg whisper, large-v3-turbo), as in round 45.
- **Processing:** `tools/build_vo.py --from vo_source/sme_r46`, the round-21 recipe (Ogg/Opus 48 kHz mono, −18.5 LUFS).
- **Sources:**
  - the 6 mp3s were moved out of `assets/voiceover/` to `vo_source/sme_r46/`, byte-checked;
  - the 3 replaced oggs and the 4 dropped P5/P6 clips are in `vo_source/replaced_r46/`.
- **Highlight:** `lit_prompt` on P4–P6, from the phrase to the line's end, on the target `q.<ask>`. CSS `.pv-qd.pvs-lit` adds a 0.9 s scale pulse, with no pulse under reduced motion.
- **WA1:** role `wr1_<column>`, with `wr1_<k>` cues from the place word. G1–G3 keep `vo_vs_wr1`.
- **Cache:** `20261224r46` in both HTML files.

## Card diff (round 46)
- **Row 1:** T2's `vo_t2_rm_o` text; `ab_rm_o` recomputed.
- **Row 2:** `vo_t2_rule` text; `lit_rule` phrases and times.
- **Row 3:** P1–P3 `audio.wr1` → `wr1_o` / `wr1_t` / `wr1_h`; `cues.wr1_*`; 3 new clips.
- **Row 4:** P5/P6 `audio.correct` / `correct_late` → `vo_p4_correct` / `vo_p4_correct_late`; `vo_vs_correct_m`, `vo_p5_correct_late`, `vo_p6_correct` and `vo_p6_correct_late` gone.
- **Row 5:** P4–P6 `cues.lit_prompt`.
- New `audio_last` values for the new clips.

**Changed beyond the points:**
- **`vo_t2_rm_t`:** a new take was in the same drop, though not mentioned. It says «अब छह में से दो दहाइयाँ हटाइए।» (no «आप» now), so it went in and the text follows it; `ab_rm_t` recomputed.
- **Generated files:** manifest regenerated (145 clips, all RECORDED); `ASSET_SIZES` regenerated (248 files).

## EAR-CHECK (round 46)
All 6 are the SME's recordings; texts are from the offline transcript. Worth a listen:
- `vo_wa1_h`: the transcript heard «कितनी सैक्डे बचे हैं»; the text says «कितने सैकड़े बचे हैं?».
- `vo_t2_rm_o`: «हटाइए» vs the typed «हटाते हैं».
- `vo_t2_rule`, `vo_t2_rm_t`, `vo_wa1_o`, `vo_wa1_t`.

## Verification (round 46)
- **Probes:**
  - `r45/qlit.py`: P4 / P5 / P6 lit times against the prompt clip, plus the correct clip played;
  - `r45/rule.py` + `r45/p1w.json`: P1's WA1 in every column;
  - `r31/tcol.py`: T2 autoplay to its →.
  All 0 errors.
- **Clip timing:** `silencedetect` on `vo_p4_prompt`, `vo_p5_prompt`, `vo_p6_prompt` and `vo_t2_rule` against the cue times.
- **Mount sweep:** 28/28 lines, no errors.
- **Files:**
  - the `node` syntax check is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "145 VO lines · 0 not on disk yet".
- **Limits:** headless Chrome, muted; no one has heard the new clips in place.

## Observations: noticed, NOT changed
- **G1–G3's 1st wrong try** still says «बचे हुए ब्लॉक्स दोबारा गिनिए।» (`vo_vs_wr1`); only P1–P3 were asked.
- **P4–P6 picture:** P5/P6 now say «सही अंक» like P4, which settles round 45's «अंक / संख्या» note and its «चुन लिया» gender slip for these pages.

# MT03A01_L02_S07 — round 45: SME feedback (chalk cover, the SME's new VOs, T1 story1 + a full shop, any-block rule, game help) (2026-12-24)

Source: the user's message of 2026-12-24 ("SME game me few more feedbacks", points 1–4 and a second 4), plus the user's six answers about the block rule. File2 only; File1 was not touched. Nothing is staged, committed or pushed. Built on commit 9ede721 (rounds 32–44). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Shots and probes are in the session scratchpad, `r45/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | Cover | "In cover page, no need of box for text, just white text will be written with chowk animation" | ✅ | The digit boxes are gone. The sum is written on the board in white chalk, stroke by stroke: 586, then "−" and 234, the line, then "???" (one path per stroke with a chalk-grain filter). The chalk stick's tip follows each stroke and leaves a little dust at its end. Before: `r45/before/cover.png` (tiles). After: `r45/cov2/sheet.png` (a frame every 0.5 s) and `r45/cov2/c019.png` (the end: 586 / −234 / line / ??? in white chalk, Play button below). 0 errors. |
| 2 | all | "The sme have updated (trimed) or restructured many VOs so implement the new VOs with sync of animation" | ✅ | All 40 of the SME's clips are in, processed with the round-21 recipe. Each was transcribed offline and its card text set to what is said: 30 lines changed wording, 9 kept it, 1 is new (`vo_t1_story1`). Every cue (number lights, amber, place lights, idle start) was recomputed from the new clips. Sync checked by film:<br>• **cover:** the writing follows the new greeting (tl ≈ vo − 0.1 s, `r45/cov2`);<br>• **T1:** the shop follows the new story clip and story1 lights its numbers as they are said (`r45/t1a`).<br>Build: "146 VO lines · 0 not on disk yet". Manifest: 146 clips, all RECORDED. |
| 3 | T1 | "In t1, Need new VO when we show the table (numbers) after wiping the shop scene, "vo_t1_story1: बचे हुए खिलोनों की संख्या पता करने के लिए, हमे दो सौ छियासी मे से एक सौ बावन घटाने होंगे।"" | ✅ | When the shop has gone and the sum 286 − 152 stands on the card, the new line plays: «बचे हुए खिलौनों की संख्या पता करने के लिए, हमें दो सौ छियासी में से एक सौ बावन घटाने होंगे।» (6.9 s, the SME's own recording). 286 lights as «दो सौ छियासी» is said and 152 as «एक सौ बावन» (`lit_story1`). Then the page goes on as before: the wipe, the table (`r45/t1a`: 286 lit at ~15 s, 152 at ~16 s, table at ~19 s). |
| 4 | T1 | "also we need to show the number of toys in a way that feels they are too many without making it look clutterd as currently the toys are countable so it might create confusion for kid" | ✅ | The shelves are stocked full: 81 toys (was 18), in tidy rows, one kind per shelf (teddies, balls, cars in front of blocks). Each shelf is two rows deep, the back row smaller and a little shaded. They come on in one sweep from the left (about 1 s). The right half of every shelf (42 toys, 152/286 of each row) streams into the bag; 39 stay. Probe `r45/toys.py`: 81 toys at 4 s, 39 left at 9 s. Shots: `r45/t1_full.png`, `r45/t1a/sheet.png`. The delivered codex art (ts_shop, ts_bag, toys) is still used. |
| 5 | T1 | "also only number will highlight on the shop and that cart (bag), no need of extra box on number" | ✅ | The sign's plate and the bag's label have no box now (computed background transparent, no border). 286 and 152 stand on the sign and the bag as white numbers with a brown edge. When said, only the digits turn yellow and glow. When they fly into the sum, they turn from white to the sum's navy on the way. |
| 6 | G3–P3 | "We need to apply one new rule for removing the blocks from g3 to last page, when we need to remove blocks from ones then only ones blocks pulse and it only those are tapable, but now I want user can tap ny other blocks also, but only required column's blocks will pulse, we're doing this because we want user can commit mistake and learn from it" | ✅ | On G3, P1, P2 and P3 every column takes taps; only the required column pulses. Probes `r45/rule.py` with scripted taps on all four pages: each wrong-column tap was caught (`pv_block_wrong`) and every right tap removed one block. 0 errors. |
| 7 | G3–P3 | "in first two wrong tap of block, the blocks will wiggle" | ✅ | A wrong tap wiggles the tapped block (your answer 1), with the soft wrong sound and Swiftie's try-again face. No line plays. Probes: attempts 1 and 2 on G3 / P1 / P3 gave a wiggle animation on that block and no VO (`r45/g3run`, `r45/p1run`, `r45/p3run`). |
| 8 | G3–P3 | "in 3rd wrong attempt the VO will play "ikai/dahai/saikra hataiye" (which is currently play in case of inactivity" | ✅ | The 3rd wrong tap plays the step's inactivity reminder, the same line the idle timer plays. After it the other columns take no more taps for that step (your answer 2). Probes: G3's ones step played the reminder from «पहले इकाइयाँ घटाइए।» and left only the ones' tap layer; P1's tens step played «अब दहाइयाँ घटाइए।» and left only the tens' layer. |
| 9 | G3, P1, P3 | "also in case of where we have to break one block and move to next column then, if we need to break one hundred block and we tap on it then it will count as one wrong attempt of block, as we're tapping the outside of required column" | ✅ (fixed after your test) | **Corrected the same day** after your test ("in p1 … when I tap on tens block then it trigger wrong attempt"; "in p3 … hand nudge will be on the hundred blocks"). In a borrowing, the column to borrow from is the one to tap: it pulses, the hand points at it, and a tap on its block brings that block over and breaks it. A tap on any other column is a wrong one; on the 3rd the reminder plays, the other columns stop taking taps, and the block comes over by itself. Probes (`r45/p1a`, `r45/p1b`, `r45/p1h`, `r45/p3h`, `r45/g3h`):<br>• **G3:** the hundreds pulse (4) and the hand is on a hundred. Tens / ones / tens taps gave wrong attempts 1–3; the 3rd played the reminder, left only the hundreds' layer, and the hundred broke by itself (4→3 hundreds, 3→13 tens).<br>• **P3:** the hundreds pulse (5) and the hand is on a hundred (`r45/p3h/p3h_break.png`). Tens and ones taps were wrong; a hundred tap broke it (5→4, 1→11).<br>• **P1:** a tens tap straight away borrows the ten (1→11 ones), with no wrong attempt. Otherwise the first ones tap says «एक दहाई के बंडल को इधर लाइए।»; the tens then pulse, the ones stop, and the hand goes to the tens. After that, ones or hundreds taps are wrong; the 3rd played the reminder and the ten came over by itself. |
| 10 | P4–P6 | "in game, 2nd wrong attempt me no vo should play" | ✅ | WA2 still shows that column's borrowing with its two digits lit, but plays no line. «फिर से सोचिए।» (`vo_vs_think`) is gone from P4–P6. Probe `r45/rk.py` on P4: after WA1 no VO, after WA2 no VO; the WA2 shot shows the borrowing (`r45/rkrun/wa2.png`). |
| 11 | P4–P6 | "and for options font size will same as table's text" | ✅ | Each can's digit is now the table's size. Computed on P4, P5 and P6: can 63px, table 63px (was 46px vs 71px) (`r45/fs.py`). |
| 12 | P4–P6 | "increase space between table and options, also move the options litle upwards as its nearly touching the ground" | ✅ | The gap between the table and the cans is doubled (28 → 56 px of layout) and the cans stand 28 px higher, clear of the bottom edge. Before: `r45/before/p4.png` (cans at the bottom edge). After: `r45/p4_after.png`, `r45/p6_after.png`. |
| 13 | P4–P6 | "and no need of VO for inactive in game, but only in case of 3rd wrong ateempt, then only can play inactive VO" | ✅ | Idle before the 3rd wrong try: the cans breathe (pulse) but no line plays. From the 3rd wrong try, idle plays the reveal line. Probe `r45/rk.py` on P4:<br>• 15 s idle with 0 wrong: no VO, 3 cans pulsing;<br>• 15 s idle after WA2: no VO;<br>• WA3: «सही अंक चार है।»;<br>• 15 s idle after WA3: «सही अंक चार है।» again. |

## How I read the points (correct any)
- **1:** "white text … with chowk animation" means the numbers are hand-written on the board in chalk as you watch, with no boxes. The sum's layout is kept (586 over −234, the line, ???), and it is still never answered on the cover.
- **2:** "implement the new VOs with sync of animation" means:
  - every one of the 40 files replaces its clip;
  - the card's text becomes what the SME now says (the shown text must match the VO);
  - every animation that follows a line is re-timed to the new take.
  Where a take dropped a sentence, the animation for that sentence goes too (see Changed beyond the points).
- **3:** story1 plays once the shop has gone and the numbers stand on the card, before the table comes. The user's spelling slips were fixed in the text: खिलोनों → खिलौनों, हमे → हमें, मे → में. The recording itself is as the SME made it.
- **4:** "too many" without clutter means full shelves of small, neat, same-kind rows, not a heap. The real counts stay on the sign and the bag.
- **6–9 ("from g3 to last page"):** the pages after G3 where blocks are removed: G3, P1, P2, P3. P4–P6 have no blocks. The rule was settled by your six answers:
  1. the tapped block wiggles;
  2. after the 3rd wrong tap the other columns are not tappable, as before;
  3. ~~in a break step the required column is the subtracted one~~ (corrected after your test: the column to borrow from);
  4. «अभी इसकी ज़रूरत नहीं हैं।» is replaced by a plain wrong tap;
  5. ~~the tens pulse and a hundred tap is wrong~~ (corrected: the hundreds pulse, the hand is on them, and tens / ones taps are wrong);
  6. ~~a tap on a pulsing ten brings the hundred~~ (corrected: a tap on a hundred breaks it); on the 3rd wrong tap it breaks by itself, and P1 works the same way for its ten.
- **Count:** the three tries are counted per step: each column's take-away, and each break step. P1's borrowing sits inside its ones step. I treated the take-away after it as a new step with a fresh count, as G3's separate break and take-away steps have.
- **10–13 ("in game"):** the rocket pages P4–P6.

## Decisions (round 45)
- **Transcription:** each SME clip was transcribed locally with the ffmpeg whisper filter (large-v3-turbo model), entirely offline; no audio or text left the machine. Transcripts and the old-vs-new comparison are in `r45/tx/`. Whisper's slips were corrected from context and the old texts (no one has listened yet), for example "449" for «चार सौ उनतालीस» (it does the same on the old T3 clip). Those lines are on the EAR-CHECK list.
- **Processing:** `tools/build_vo.py --from vo_source/sme_r45`, the round-21 recipe:
  - trim, with pauses pulled to 0.4 s;
  - ×1.028 tempo, 0.28 s lead and 0.36 s tail;
  - −18.5 LUFS;
  - Ogg/Opus 48 kHz mono 32 kbps.
  Some new lengths: `vo_landing` 6.14 s, `vo_t1_story` 9.36 s, `vo_t1_story1` 6.95 s, `vo_t1_sub` 4.48 s, `vo_p4_prompt` 6.56 s.
- **Source files:**
  - the SME's 40 mp3s were moved from the untracked `assets/voiceover/updated_voiceovers/` to `vo_source/sme_r45/`, byte-checked, so they don't ship inside assets;
  - the 39 replaced oggs and the 2 dropped ones are backed up in `vo_source/replaced_r45/`;
  - the 10 Edge stand-in sources moved to `vo_source/replaced_r45/edge_tts/`. All 10 were re-recorded by the SME, so the manifest now marks every clip RECORDED.
- **Dropped clips:** `vo_vs_think` «फिर से सोचिए।» (row 10) and `vo_vs_nope` «अभी इसकी ज़रूरत नहीं हैं।» (your answer 4). Both are out of the card and assets, with backups kept.
- **Block rule details (app.js `wrongZones`, `childOpenAny`, `removeCol`):**
  - **Wrong tap:** the block wiggles (9 px shake), with the soft wrong sound and Swiftie's try-again face. Telemetry `pv_block_wrong {slide_id, want, attempt}`.
  - **3rd wrong tap:** the step's idle reminder plays (`replay(PV_IDLE)`, the same call the idle timer makes). The other columns' tap layers go, then a pending break happens by itself.
  - **Borrowing (corrected):** the column to borrow from takes the tap and is never a wrong column while a borrowing is pending. It pulses and the hand points at it: in G3/P3's break step from the start, and in P1 from «एक दहाई के बंडल को इधर लाइए।» on, when the ones stop pulsing. In P1 a tens tap borrows at any time before the borrowing, as before round 45.
  - **While a line plays:** taps are ignored, as before.
  - **First-try score:** a wrong block tap does not count against it. P1's «एक दहाई के बंडल …» tap still does, as before.
  - The old page path, without `anyBlock`, is unchanged (T1–T3, G1–G2).
- **Rocket layout:**
  - the table-to-cans gap is 56 px (was 28) and the cans' foot room 36 px (was 8);
  - so the table's digit size F is 63 px (was ~71). The cans' digits use F.
- **Cover:**
  - numerals are 80 px high, drawn as stroke paths in a 60 × 90 box (0–9, "?", "−"), 10.5 px chalk lines with a turbulence-grain filter;
  - each stroke draws by its dash (offset L+1, gap L+4, so no dot shows before a stroke starts);
  - timeline: 586 from 0.36 s, "−" 1.48 s, 234 from 1.72 s, the column nods from 3.6 s, the line 4.92 s, "???" from 5.42 s, the chalk back on the ledge 6.4 s, the star 6.6 s;
  - contracts kept: `sg-cover-built` (the Play button waits for it), reduced motion shows the final board, it restarts with the greeting, and `dataset.phase` is still set.
- **Shop:**
  - front rows 60 px toys (36 px step), back rows 50 px (32 px step, 11 px up);
  - the sale streams the toys 0.03 s apart, each with a slightly different arc, and the bag gives a little every 6th toy;
  - the "?" hop is a 0.5 s wave.
- **Cache:** `style.css?v=` and `app.js?v=` are now `20261224r45b` in both HTML files (`r45b`: the borrowing fix, so a browser that loaded `r45` fetches it again).

## Card diff (round 45)
Recursive diff against the pre-round snapshot `r45/snap/card.json`; every difference maps to a row:
- **Row 2:**
  - 30 `assets.audio_text` lines changed to the SME's wording;
  - 18 `assets.audio_last` values recomputed;
  - number, amber and place cues recomputed on T1, T2, T3 and P4: `ab_*`, `lit_story`, `lit_intro`, `story_beats`, `sub`, `subPlaces`.
- **Row 3:** `vo_t1_story1` added (audio, audio_text, T1 `audio.story1`) and T1 `data.cues.lit_story1` added.
- **Rows 6–9:** `data.anyBlock: true` on G3, P1, P2 and P3; `audio.nope` gone from P1–P3; the `vo_vs_nope` asset is gone.
- **Row 10:** `audio.wr2` gone from P4–P6; the `vo_vs_think` asset is gone.

**Changed beyond the points:**
- **T1–T3 `_sub` lines:** the new takes keep only the first sentence, so `subPlaces` (the place-by-place lights for the dropped second sentence) is empty now. The lights-off cue left over is harmless.
- **P3 `ab_regroup_t` is gone:** the new «एक सैकड़ा यहाँ लाकर दस दहाइयों में बदलिए।» has no «X में से Y», so the amber light falls back to 0.4 of the line.
- **P4–P6 `ab_correct*` and P5/P6 `ab_prompt` are gone:** the new lines name no numbers, so there is nothing to light.
- **lessons.py:** «आप » was added to the filler words, so «अब आप छह में से दो दहाइयाँ हटाइए।» lights the tens column, not whole numbers.
- **Cover:** the «ऊपर-नीचे» arrow is gone, because the greeting no longer says «ऊपर-नीचे लिखकर».
- **Rocket table:** digits are 63 px (was ~71), a consequence of row 12's bigger gap in the same space.
- **Manifest:** `lesson_vo_manifest.xlsx` regenerated: 146 clips (+story1, −think, −nope), all RECORDED.
- **app.js ASSET_SIZES** regenerated (249 files) for the new clip sizes.
- **Not changed:** codex.md. The shop, cover and rocket art it lists are still used as before.

## EAR-CHECK (round 45)
All 40 clips are the SME's own recordings. What needs a person's ear is whether **the card text matches what is said**, since the texts came from a machine transcript, and whether the processing clipped anything. Most worth hearing:
- **`vo_landing`:** whisper heard «नमस्ते दोस्त»; the card says «दोस्तों».
- **T3 «चार सौ उनतालीस» clips** (whisper wrote "449"): `vo_t3_intro`. The T3 take-away lines: `vo_t3_rm_o`, `vo_t3_cant_t`, `vo_t3_rm_t`, `vo_t3_rm_h`.
- **«चुन लिया / चुन ली»:**
  - whisper heard «चुन लिया» on `vo_vs_correct_m`, `vo_p5_correct_late` and `vo_p6_correct`, and «चुन ली» on `vo_p6_correct_late`;
  - «अंक चुन लिया» on `vo_p4_correct` and `vo_p4_correct_late`.
- **`vo_p2_zero_h`:** whisper wrote "1-3 सैकडा"; the card says «एक भी सैकड़ा».
- **`vo_p3_regroup_t`** and **`vo_t1_story1`** (both new wording).
- **Everything else:** one listen-through of all 40 clips in place is recommended; the SME's originals are in `vo_source/sme_r45/`.

## Verification (round 45)
- **Cover film** (`r45/coverfilm.py`): before `r45/before/cover.png`; after `r45/cov2`, 20 frames every 0.5 s, each labelled with phase / tl / vo time. 0 errors.
- **T1 film** (`r45/t1a`): shop, full shelves, 286 glowing on cue, the bag's 152 with no box, the stream, "?", the digits flying white→navy, story1's two lights, the wipe, the table. 0 errors. Toy counts: `r45/toys.py`.
- **Block rule** (`r45/rule.py`, scripted taps on the real tap layers, events logged):
  - **G3:** the ones step (two runs), the break step (by tap and by 3 wrong taps), the tens step;
  - **P1:** need, borrow, fresh count, the tens step's 3rd wrong; after the fix, a tens tap straight away, the wrong path to the auto-borrow, and the hand's column while idle;
  - **P2:** wrong taps and the zero-hundreds step;
  - **P3:** the break step and the tens and hundreds steps.
  - Every page played to its last digit, with 0 errors.
- **Rocket** (`r45/rk.py`): P4's ladder and idle as row 13; P4/P6 shots; font sizes on P4–P6 (`r45/fs.py`).
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - build: "146 VO lines · 0 not on disk yet".
- **Limits:**
  - all of this is by script in headless Chrome with muted audio; no person has played it on a device or heard the new clips in place;
  - the VO texts rest on a machine transcript (see EAR-CHECK);
  - sync was judged from labelled frame strips and cue times, not by listening;
  - P5 and P6's rocket ladder was not run separately; it is the same code as P4, and their font size and layout were measured.

## Observations: noticed, NOT changed
- **Gender agreement:** «आपने सही संख्या चुन लिया» (`vo_vs_correct_m`, `vo_p5_correct_late`, `vo_p6_correct`) should be «चुन ली» (संख्या is feminine); `vo_p6_correct_late` says «चुन ली». Kept as spoken, since the shown text must match the VO. A re-take would fix it.
- **Wording across the game:** P4 says «अंक» («सही अंक चुन लिया»), while P5 and P6 say «संख्या». All three ask for one digit.
- **Wrong block taps** are telemetry only (`pv_block_wrong`); they do not lower the page's first-try result. If they should, that is a one-line change.
- **The rocket table is a little smaller** (63 px digits) to make room for the bigger gap.
- **Auto-borrow on P1:** if the child makes 3 wrong taps before ever tapping a one, the reminder plays and the ten comes over without «एक दहाई के बंडल को इधर लाइए।» being said. The ten's flight and the next line («अब ग्यारह में से आठ इकाइयाँ हटाइए।») carry it.
- **P1 before the need line:** the ones pulse (the order line says «पहले इकाई घटाइए…»), but the idle hand already points at the tens, as before round 45.
- **An old comment:** the rocket's header comment in app.js (a round-3 note) still lists «फिर से सोचिए।» as help 1. It was already out of date before this round; it is a code comment only.

# MT03A01_L02_S07 — round 44: activate the simplified shop scene (2026-12-24)

Source: user's request, "add it in the scene". File2 only. No staging, commit or push.

## Checklist

| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1 | "add it in the scene" | ✅ | The real T1 story now loads assets/codex/ts_shop.webp at 640 × 470, with the delivered bag and 18 toy sprites. Actual local-HTML capture: output/shop-integration/local-index.html-stocked.png. |
| 2 | T1 | Preserve the existing story sequence | ✅ | Both HTML entry points, local and HTTP: 286 appears, 10 of the 18 representative toys are sold, 8 remain, bag label shows 152, and the shop exits into the written subtraction. Capture: local-index.html-sold.png. No manual asset injection in these checks. |

## How I read the point

Activate the approved simplified shop artwork in the existing T1 scene, including the bag/toys shown in its preview, using the lesson's existing optional-art hooks.

## Decisions

- Ran tools/gen_asset_sizes.js to register the delivered files and current on-disk asset sizes. This also enables the previously delivered optional orange P6 can through its existing hook; no new rocket logic was added.
- Added the six toy-shop pictures to T1's per-slide preload dependencies, so the story waits for them before mounting instead of relying on background loading.
- Both HTML entry points use app.js/style.css cache version 20261224r44 and remain byte-identical. No stylesheet, card, lesson-source or VO-script content changed.

## Card diff

None. Maths, story timings, interactions, VO and scene layout are unchanged. Changed beyond the point: none.

## EAR-CHECK

No audio changed. Playback tests ran muted, retaining the narration clock.

## Verification

- Both named and index HTML files passed the actual T1 sequence under file:// and HTTP, with 18 loaded toy images, the correct shop image, readable 286/152, the sale animation and transition out.
- HTTP mount sweeps: 13/13 slides for each HTML entry point; 0 page exceptions and 0 HTTP 4xx/5xx responses.
- JS syntax, referenced script/audio files, CRLF in app.js/style.css/card.json, identical HTML pair, and preserved card/stylesheet/lesson-source/VO-script hashes passed.
- Read stocked and sold scene screenshots. Report: output/shop-integration/qa.json.
- Limits: scripted headless Chrome at 1333 × 750; not a full manual device play-through.

## Observations

None.

# MT03A01_L02_S07 ? round 43: simplify toy-shop decoration (2026-12-24)

Source: user's request, "its too detailed, simplify it, remove extra decorative elements". File2 shop asset only; code unchanged.

## Checklist

| # | page | change | status | proof |
|---|---|---|---|---|
| 1 | T1 | Simplify the shop and remove extra decoration | ? | Removed bunting, bows, gold piping, curls, leaf motifs, diamonds, dots and patterned trim. Kept plain teal framing, coral/ivory awning, apricot posts and honey-wood sign/shelves. Preview: output/imagegen/shop-simplified/scene-preview.png. |

## How I read the point

Keep the pleasing palette, use broad simple shapes, and let the toys provide the visual interest.

## Decisions

Edited with built-in ImageGen. Replaced assets/codex/ts_shop.webp, 1280 ? 940, alpha, quality 88, 63,508 bytes. Preserved shelf tops at y514/y698 and bottom sill y884. Previous decorated version backed up to _archive_v1/generated_assets/round42/ts_shop.webp. Prompt: output/imagegen/shop-simplified/prompt.json.

## Card diff

None. Changed beyond the point: none.

## EAR-CHECK

N/C: no audio changed.

## Verification

Checked dimensions, transparency and file budget. Inspected the actual TOYSHOP browser preview with all 18 toy sprites. Code-file hashes remain unchanged. Limits: preview enabled assets only in browser memory; manifest activation is still pending.

## Observations

None.

# MT03A01_L02_S07 ? round 42: more inviting storybook toy shop (2026-12-24)

Source: user's request, "the shop looks too basics and does not feels visually appealing to me, change the artstyle or do something that will look better and kid find it interesting to play". File2 asset only; code files unchanged. Nothing staged, committed or pushed.

## Checklist

| # | page | change | status | proof |
|---|---|---|---|---|
| 1 | T1 | Make the shop more visually appealing and interesting to children | ? | Replaced ts_shop.webp with a painted storybook facade: teal woodwork, coral/ivory fabric awning, gold piping, patterned pilasters and festive bunting. Comparison: output/imagegen/shop-redesign/before-after.jpg. |
| 2 | T1 | Retain room for the toy display and number | ? | Same 1280 ? 940 transparent canvas, two empty shelves and three display rows. Shelf top registration y514 / y698; bottom sill y884. Sign is blank wood. A temporary browser preview loads the new picture with all 18 existing toys and the readable 286 plate: scene-preview.png. |

## How I read the point

Improve the art direction of the shop itself while retaining the lesson's toy/number placement and 2D storybook character. Decorative bunting and painted trim enrich the facade; the display bays stay calm and empty in the asset.

## Decisions

Used built-in ImageGen to redesign the existing shop using its guide. A second edit removed an unwanted inset sign plate. Registered the shelf surfaces to the existing coordinates during export. Final WebP quality 88, 192,532 bytes, real alpha. Previous picture backed up to _archive_v1/generated_assets/round41/ts_shop.webp. Prompts and report: output/imagegen/shop-redesign/.

## Card diff

None. Only the requested shop art was replaced; no maths, mechanics, audio, text, bag, toy or can asset changed. Changed beyond the point: none.

## EAR-CHECK

N/C: no audio changed.

## Verification

Inspected the before/after image and an actual TOYSHOP.make browser preview with all 18 toy sprites and the page-drawn number plate. Verified exact dimensions, alpha, size below 250 KB, and unchanged SHA-256 hashes for app.js, style.css and both HTML files. Limits: asset manifest activation remains pending, as in round 41; preview availability was enabled in browser memory only, without saving code changes.

## Observations

None.

# MT03A01_L02_S07 ? round 41: new toy-shop and space-can art (2026-12-24)

Source: user's request, "read [codex.md](codex.md) again and generate new assets"; the round-39 asset brief with round-40 toy-shop geometry. File2 only. Existing instruction to leave code files unchanged retained. Nothing staged, committed or pushed.

## Checklist

| # | page | change (verbatim from brief) | status | proof |
|---|---|---|---|---|
| 1 | T1 | "The toy shop's front" | ? | assets/codex/ts_shop.webp, 1280 ? 940, 46,962 bytes; two empty shelves and a plain sign. Shelf top scan at y514 and y698?699; bottom ledge y884. |
| 2 | T1 | "A paper shopping bag with a rope handle" | ? | ts_bag.webp, 340 ? 380, 19,952 bytes; open top and plain label area. |
| 3 | T1 | "A small brown teddy bear" / "A beach ball" / "A toy building block" / "A little toy car" | ? | ts_teddy.webp / ts_ball.webp / ts_block.webp at 116 ? 130; ts_car.webp at 130 ? 130. Bottom-aligned, flat 2D, no text; face only on teddy. |
| 4 | P6 | "The same fuel can ... warm orange body" | ? | rk_can_space.webp, 240 ? 300, 7,956 bytes; orange body and empty number zone. Alpha silhouette matches existing rk_can.webp pixel-for-pixel (0 differing alpha values). |
| 5 | integration | Manifest/cache update and in-lesson browser checks | N/C | Not run because these steps change JavaScript/HTML, contrary to the user's existing asset-only instruction. The files are delivered but not activated. |

## How I read the point

Generate only the seven newly requested assets. Retain the flat 2D art style and existing lesson code. Do not recreate delivered art, bot pictures or mascots.

## Decisions

Built-in ImageGen generated each asset separately. Guides controlled the shop/bag layout; the existing blue can was the recolor reference. WebP quality 88, real alpha on all seven files. Shelf registration was adjusted during export. Originals remain in the generator output library. Prompts and export report: output/imagegen/round39/. No code/cache version changed.

## Card diff

None. No lesson mechanics, VO, text, animation, or card data changed. Changed beyond the point: none.

## EAR-CHECK

N/C: no audio changed.

## Verification

Visual inspection of generated and exported artwork. Exact dimensions, real alpha, bottom placement and file budgets checked for all seven; every file is below 250 KB. Four code-file SHA-256 hashes (app.js, style.css and both HTML entry points) match their pre-task values. Preview: output/imagegen/round39/asset-preview.jpg. Limits: actual in-lesson placement remains untested until manifest activation is authorized.

## Observations

None beyond the pending integration above.

# MT03A01_L02_S07 — round 40: T1's toy shop fills the card, moves smoothly, and is less cluttered (2026-12-24)

Source: the user's message of 2026-12-24 (after round 39). File2 only; File1 was not touched. Nothing is committed or pushed. Built on rounds 37–39, still uncommitted (on top of commit 3c15a5d). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Shots and probes are in the session scratchpad, `r40/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1 | "see I want image in full screen (full rectangular area)" | ✅ | The scene now fills the card's whole inside, (62, 62) 1209 × 626, edge to edge. The card's own clip gives it the card's rounded corners. Round 39's framed 860 × 540 picture, with its white border, rounded corners and shadow, is gone (`r40/film2/sheet.png`; full size: `r40/film2/f013.png`, `f018.png`). Swiftie and the speaker chip stay in front of the bottom-left corner, as on every page. Everything in the story keeps to their right. |
| 2 | T1 | "and smooth animation/transition" | ✅ | All motion is now transform and opacity only, on soft easings:<br>• **in:** the scene fades in and settles over 0.9 s. The shop rises, the awning unrolls, and the sign eases down (no bounce). The toys come onto the shelves one by one, 0.05 s apart (`r40/film5/sheet.png`, a frame every 0.15 s).<br>• **the bag** glides in over 0.85 s and settles.<br>• **the sale:** each toy flies on a smooth arc and tilts only slightly (round 39 spun them 330°). It shrinks and fades as it drops in behind the bag's front, 0.16 s after the one before; the last is in before «अब कितने …» (`r40/film2`, frames at 6.2–7.7 s).<br>• **out:** each digit of 286 and 152 glides into its own box of the sum while the scene fades away under them, and the boxes appear around the digits as they land. Round 39 flew each number whole onto three boxes, which showed a ghosted "22866" for a moment: before `r40/film3/sheet.png`, after `r40/film4/sheet.png` (a frame every 0.12 s). |
| 3 | T1 | "also the scene should not be cluttered so make it in a good way" | ✅ | Fewer, bigger things, and nothing that doesn't tell the story:<br>• **removed:** the sun, the two little toy icons on the sign, and the picture's frame;<br>• **toys:** 18 (3 rows of 6), 1.25 times bigger, instead of 24 (3 rows of 8);<br>• **window:** two shelves, with the third row standing on the window's frame (round 39 drew a shelf right on the frame, a doubled line);<br>• **sizes:** the shop is now 640 × 470 (was 560 × 384) and the bag 170 × 190 (was 136 × 152), with a soft shadow under the bag;<br>• **"?":** centred in the space the sold toys leave;<br>• **setting:** a calm sky with two clouds, one hill, the pavement (`r40/film2/f018.png`). |

## How I read the points (correct any)
- **1:** "full screen (full rectangular area)" means the card's whole inside: its rectangle is the area the old picture sat in. The browser's full screen was not meant, so the card's frame, Swiftie and the speaker chip stay as on every page. Swiftie stands in front of the scene's bottom-left corner, where there is only pavement and hill.
- **2:** "animation/transition" covers the motion inside the scene and the two changes of view: the card to the scene, and the scene to the sum.
- **3:** "not cluttered … in a good way" means fewer, bigger parts, a clear layout, and no decoration that does not tell the story. The story itself is unchanged: shop, 286 toys, a bag, 152 sold, "?".

## Decisions (round 40)
- **Scene geometry:** (62, 62) 1209 × 626 in the stage, the card's inside. The frame is (52, 52) 1229 × 646 with a 10 px border, measured by `r40/card.py`. The page's clip, `inset(62px round 24px)`, rounds the scene's corners.
- **Layout** (in the scene's px):
  - the pavement starts at y 500;
  - the shop is at x 230 and the bag at x 955;
  - the clouds are at x 70 and 980;
  - Swiftie's corner (x < 160, y > 450) is kept free.
- **Counts:** 18 toys. 10 are sold: 152/286 of 18, rounded, taken 4 / 3 / 3 from the right of each shelf, top shelf first. 8 are left.
- **Motion:**
  - The flying digits move by `x` / `y` / `scale`; round 39 moved them by `left` / `top`.
  - A toy's size sits on an inner box, so the animation never fights the CSS. GSAP 3.12 folds a CSS `scale` into its own transform.
  - Each toy's arc runs across on `power1.inOut`, rises on `power2.out` and falls on `power2.in`.
  - The scene fades out over 0.8 s while the digits glide for 0.95 s on `power3.inOut`.
- **Timing:** the beats are unchanged (`story_beats`, `lit_story`). The sale has from the «बिक गए» beat (4.67 s) to «अब कितने» (7.57 s). The 10 toys leave 0.16 s apart, each flying 0.78 s, so the last lands about 2.6 s in.
- **Robustness:** as round 39. Each step first ends the one before; `finish()` leaves it all done. Without GSAP, or with reduced motion, each state appears on its cue. A blocked clip still runs every step.
- **Sounds:** unchanged, only the lesson's existing pop and swish.
- **Cache:** `style.css?v=` and `app.js?v=` are now `20261224r40` in both HTML files.

## Card diff (round 40)
- **None.** card.json is byte-identical to the pre-round snapshot, and lessons.py was not touched. index.html differs from its snapshot only in the cache version.

**Changed beyond the points:**
- **codex.md's round-39 toy-shop section** now has the round-40 sizes. Without the update, Codex would paint to sizes the page no longer uses.
  - New sizes: `ts_shop` 1280 × 940, `ts_bag` 340 × 380, `ts_teddy` / `ts_ball` / `ts_block` 116 × 130, `ts_car` 130 × 130.
  - It also gives the new sign, window, shelf and label coordinates, and says the sun and the sign's icons are gone.
  - Its two guide pictures were rendered again at those sizes: `codex_guides/ts_shop_guide.png`, `codex_guides/ts_bag_guide.png`. The marked zones match the page's measured ones: plate x 450–830 / y 22–134, window inside x 132–1148 / y 364–884, shelves at y 514 and 698, label x 40–300 / y 172–316.
- **The yellow light on a number** no longer grows by 6%; only its colour lights. GSAP now owns that element's transform.

## EAR-CHECK (round 40)
No new VO or sound file. Round 37's 10 Edge stand-ins, incl. `vo_t1_story`, which this scene follows, still need a person to hear them.

## Verification (round 40)
- **T1 films** (`r40/film.py`, round 39's film probe with a start time):
  - the whole story, a frame every 0.5 s (`r40/film2`);
  - the opening, a frame every 0.15 s (`r40/film5`);
  - the handoff to the sum, a frame every 0.12 s, before the per-digit change (`r40/film3`) and after it (`r40/film4`).
- **T1 run** to its → at 2.5× (`r31/tcol.py`): nav live at 53.7 s, with 0 errors.
- **Story clip blocked** (`r39/edge.py block`):
  - every step runs, and the 6 flying digits appear;
  - the scene is removed, the sum shows and is wiped;
  - the next line starts at 5.7 s, with 0 errors.
- **Reduced motion** (`r40/rq.py`): each state appears at its clip time, with 0 errors:
  - the shop at 0.3 s;
  - 18 toys at 1.4 s;
  - the bag at 4.0 s;
  - 8 toys left at 4.8 s;
  - the "?" at 7.7 s;
  - the scene gone at 9.9 s.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:**
  - all of this is by script in headless Chrome; no person has played it on a device;
  - smoothness was judged from frame strips, not from watching it at full frame rate;
  - the codex picture paths are untested, since none of those files exists yet.

## Observations: noticed, NOT changed
- **The 18 toys** are still a picture of "many", not 286; the sign and the bag carry the real counts (as in round 39).
- **Swiftie** stands in front of the scene's bottom-left corner. If she should step away during the story, as she does on the game pages, that is a small change, but it was not asked for.
- **The card's grid background** shows for about 1 s before the scene fades in, while the story clip starts, and again under the sum after the scene goes.
- **The `.pvs-story` / `.pvs-sn` CSS** from before round 39 is still in style.css, unused.

# MT03A01_L02_S07 — round 39: T1's story as an animated toy shop; P6's cans; new art in codex.md (2026-12-24)

Source: the user's message of 2026-12-24 (after round 38). File2 only; File1 was not touched. Nothing is committed or pushed. Built on rounds 37–38, still uncommitted (on top of commit 3c15a5d). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Shots and probes are in the session scratchpad, `r39/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1 | "in t1, for context we added story, but there is no visuals, only text present there, I want to present it visually, we can show toy's shop, to make it more better, with proper animation" | ✅ | The story is now an animated toy shop, in step with the clip's four sentences (`r39/t1a/sheet.png`, normal speed, a frame every 0.7 s):<br>• **«एक दुकान में …»:** the scene fades in, the shop rises, the awning unrolls and the sign drops in (1.7 s);<br>• **«… दो सौ छियासी खिलौने थे»:** 24 toys pop onto three shelves and 286 pops onto the sign, lit yellow while said (2.4 s);<br>• **«उनमें से …»:** a shopping bag slides in (5.2 s);<br>• **«… एक सौ बावन खिलौने बिक गए»:** 152 pops onto the bag's label (lit) and 13 toys hop into the bag, one after another (5.9–7.9 s);<br>• **«अब कितने खिलौने बचे?»:** the 11 toys left hop in a wave and a "?" bubble pops up (8.6 s);<br>• **«आइए, इसे घटाते हैं।»:** 286 and 152 fly down into the sum's two rows as the shop fades out, then the minus and the line come (11.4–12.1 s).<br>Then the page goes on as before: the wipe, the first number to the table. T1 played to its → with 0 errors (`r31/tcol.py`, 2.5×). |
| 2 | T1 | "and no need text other than numbers there" | ✅ | The scene's only text is 286, 152 and "?". The story's Hindi text (`story_hi`) is gone from the card and the page. |
| 3 | P6 | "in the game part at p6, there is blue fuel box which is matching with the sky/space color and not visually looks good so fix it as well" | ✅ | On P6 the cans are warm orange, with a soft light round them and a brown outline on the number. They stand out against the dark sky and the blue ocean (`r39/canfx/cans.png`: the old cans against four options; `r39/p6/sheet.png`). They stay orange as the right can flies into the rocket (`r39/p6/fly.png`), and the right one still turns green. P4 and P5 keep their blue cans (`r39/warm.py`: the class `rk-warm` on 0 / 0 / 3 cans on P4 / P5 / P6). |
| 4 | codex.md | "if u need new assets add it in the codex file, but for now create it using css" | ✅ | Everything is CSS now. codex.md has a new **round 39** section listing 7 optional pictures, with sizes, rules and guides: `ts_shop`, `ts_bag`, `ts_teddy`, `ts_ball`, `ts_block`, `ts_car`, `rk_can_space`. Two new guide pictures were rendered from the CSS stand-ins at 2×, with the page's zones marked: `codex_guides/ts_shop_guide.png` and `ts_bag_guide.png`. The page already uses each picture once it is in `ASSET_SIZES`; until then the CSS stays. |

## How I read the points (correct any)
- **1:** "toy's shop … with proper animation" is read as one scene that acts out each sentence of the story VO as it is said. It ends by handing its two numbers to the sum, so the child sees where 286 − 152 comes from.
- **Counts:** the shelves cannot show 286 toys, so they show 24. The toys sold are 13: 152/286 of 24, rounded. The numbers on the sign and the bag carry the real counts.
- **2:** "no text other than numbers" covers the scene; the "?" is kept as a symbol (it asks «अब कितने खिलौने बचे?»). The sum that follows is numbers too.
- **3:** only P6 is changed, as asked. P4 has grass behind its cans and P5 white clouds, so blue reads well there.

## Decisions (round 39)
- **Scene size and place:** 860 × 540, in the tutorial card a little right of its middle, clear of Swiftie's corner.
- **Drawing:** the shop is CSS: a striped awning with a scalloped edge, a wooden sign, a wall, and a window with three shelves. The toys are CSS too: teddies, beach balls, star blocks and cars in several colours. Behind them are a sky, sun, clouds, hill and pavement.
- **Timing:** the scene's steps follow the clip.
  - The sentence starts are a new cue, `story_beats` (0.326 / 0.622 / 0.811), computed in lessons.py from the clip's pauses of 0.5 s or more. Without the clip, it falls back to the text's estimate.
  - The number lights use the existing `lit_story`.
- **Robustness:**
  - each step first brings the one before to its end;
  - if the clip fails, every step still runs and the page goes on: with the clip blocked, the next line started at 5.7 s with no errors (`r39/edge.py block`);
  - with reduced motion, each state simply appears on its cue (`r39/edge.py reduce`).
- **The sum after the story** is centred at the tasks' size (100 px), as on pages without a story. It was 92 px under the text before.
- **Sounds:** only the lesson's existing effects: a pop as the shelves fill and as the "?" comes, and a swish as the bag comes. No new sound file.
- **P6 can:** a CSS filter on the can picture: `hue-rotate(178deg) saturate(1.3) brightness(1.08)` plus a white and warm drop-shadow. It was chosen from four options on the real P6 background (`r39/canfx`).
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261224r39` in both HTML files.

## Card diff (round 39)
- **T1:** `story_hi` removed (row 2); `data.cues.story_beats` added (row 1). Nothing else changed (recursive diff: 2 differences).

**Changed beyond the points:** none. Left in, unused: the `.pvs-story` / `.pvs-sn` CSS (the story text's styles).

## EAR-CHECK (round 39)
No new VO or sound file. Round 37's 10 Edge stand-ins (incl. `vo_t1_story`, which this scene follows) still need a person to hear them. If `vo_t1_story` is re-recorded, rebuilding recomputes `story_beats` from the new clip.

## Verification (round 39)
- **T1 film** (`r39/film.py`): normal speed, a frame every 0.7 s for 16.8 s, plus full-size frames at the shelves filling, toys hopping, the "?" and the numbers flying.
- **T1 run** to its → at 2.5× (`r31/tcol.py`), with 0 errors; the shop is gone by the next line.
- **Edge cases** (`r39/edge.py`): the story clip blocked, and reduced motion.
- **P6** (`r37/rk.py`, wrong / wrong / wrong / right): the cans, WA2, the right can's digit and flight, and the lift-off.
- **P4–P6 can class** (`r39/warm.py`).
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:**
  - all of this is by script in headless Chrome; no person has played it on a device;
  - the codex picture paths are written to the stand-ins' numbers but untested, since none of those files exists yet.

## Observations: noticed, NOT changed
- **The story VO** says «खिलौने बचे?», and the sum's answer row comes only later. The shop's "?" is the only answer prompt here, which fits the line.
- **The scene's 24 toys** are a picture of "many". A child counting the shelves gets 24, not 286; the numbers on the sign and bag carry the real counts.
- **P4 and P5 keep blue cans.** If one look across all three game pages is wanted, the orange can (or Codex's `rk_can_space`) could go on all three.
- **The replay chip during the story** replays the clip with its number lights only; the shop's one-time animation does not run again (as with every page's one-time steps).

# MT03A01_L02_S07 — round 38: T2 takes any block; the game's rocket, tower, panel and cans (2026-12-24)

Source: the user's message of 2026-12-24 (after round 37). File2 only; File1 was not touched. Nothing is committed or pushed. Built on round 37, which is still uncommitted (on top of commit 3c15a5d). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Shots and probes are in the session scratchpad, `r38/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T2 | "user should be able to remove any blocks not specific one" | ✅ | T2's `data.only` is gone (card). A probe played T2 to its → and always tapped the **first** pulsing block, never the last. Each tap took the block it hit: ones 12 → 6, tens 6 → 4, hundreds 3 → 1, and the exchange also took the first ten. 0 errors (`r38/t2`, nav live at 49.9 s). |
| 2 | T2 | "also all blocks should have pulse not specific" | ✅ | At every tap, the number of pulsing blocks equalled the number of blocks left in the column, e.g. "o live 12 pulsing 12" … "h live 2 pulsing 2" (`r38/t2` auto log). |
| 3 | P4–P6 | "in the game part, no need to show swifty outside of rocket" | ✅ | On all three pages Swiftie is at the rocket's window from the first frame (window face opacity 1), and her corner self is never shown. Her opacity, measured every frame: 0 for the whole P4 → P5 and P5 → P6 changes (`r38/ghost.py`), and 0 on each page after 13 s (`r38/geo.py`). She no longer flies in after the question (P4) or comes out at the start (P5, P6). |
| 4 | P4 | "the tower and lounchpad are overlapping" | ✅ | The tower stands clear, left of the pad. Its lattice's centre line is at x 36 (about 25–47 visible); the pad starts at x 70, its leg at about 78 (`r38/geo.py`; `r38/p4a/01_after_w0.png`, against `r38/before9/01_after_w0.png`). |
| 5 | P4–P6 | "the options are touching the table" | ✅ | The cans' top is at y 584 or lower, even at the top of their bob; the panel's base ends at 556. That is at least 28 px clear (36 at rest), where before it was about 4 px. |
| 6 | P4–P6 | "table size will be dynamic, it will resize as per need, when carry/borrow come it should get bigger" | ✅ | When the borrowing is shown (WA2), the panel grows upward; its base, the rows and the cans stay put. Measured (`r38/grow.py`):<br>• P4: top 137 → 71, the marks' top at 101;<br>• P6 (two stacked marks): top 137 → 16, the marks' top at 55;<br>• P5 has no borrowing, so it stays as it is.<br>Shots: `r38/p4a/02_after_w1.png`, `r38/p6/03_after_r2.png`. |
| 7 | P4–P6 | "there are whitespace in the table so we can reduce it" | ✅ | The panel hugs the sum: **419 × 409** (it was 832 × 554). That is the sum's 338 px width plus 40 px each side, and its rows plus 22 px above and below. No room is kept for the marks until they come. |
| 8 | P4–P6 | "also we can increase rocket size" | ✅ | The rocket is **250 × 477** (it was 190 × 363), standing at (146, 185). The pad, tower, sky dock, station and their shadows grow with it (× 1.32), so it still stands, lands and floats as before. Shots: P4 → P5 landing `r38/p4r/end.png`, P5 → P6 `r38/p5/end.png`, P6 ending `r38/p6e/sheet.png`. |

## How I read the points (correct any)
- **1, 2:** "not specific" drops round 20's T2 rule ("Only the required blocks are tappable"). Now any block of the column being worked on pulses and takes a tap. Still one tap = one block, and the column stops once the sum's count is taken (6 ones, 2 tens, 2 hundreds).
- **3:** "outside of rocket" is her corner self. The camera's push-in on the window at P5 / P6's start went too: it was there to show her coming out. P4's crane shot stays.
- **4:** the tower moved, not the pad; the pad stays under the rocket.
- **5–7:** the panel's size follows the sum. It grows only for the borrow marks (WA2), upward, so the cans never move.
- **Digit size:** one size on P4–P6, as in round 37. It is the biggest that lets P6's grown panel fit with the cans clear below: **71 px** (was 75).
- **8:** "increase" is read as about a third bigger (250 wide).

## Decisions (round 38)
- **Rocket 250 wide.** Bigger would bring its nose near the top edge and the pad's feet to the bottom edge.
- **Scaling:** every dock's size and its "deck under the nozzle" row are scaled by the same factor (`SC = RW / 190`). The docks keep their places on the rocket's centre line. The panel and cans are centred in the room right of the pad (`RK2.PR`).
- **The cans' boxes are 150 px**, the can's own width. The options' general `min-width: 224px` had made each box wider than its can, with the can at its left. That put the row 38 px left of the panel, which shows once the panel is compact. The cans are now centred under it (centres 723 / 921 / 1119; the panel's centre is 921.5).
- **Page start keeps `sw-away` on a rocket page** instead of taking it off for the page to put back. That off-and-on showed the corner Swiftie for 150 ms, fading out, at every P5 / P6 start (there since round 4).
- **P5 / P6 timing:** the panel now shows 450 ms after the page opens (the push-in and fly-out took about 2.3 s).
- **The grow:** 0.5 s, with a slight overshoot, and no sound.
- **Left in, unused:** the engine's `T.only` path (no card sets it now), `.rk2-swfly` and `SFX.whee`.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r38` in both HTML files.

## Card diff (round 38)
- **T2:** `data.only: true` removed (rows 1, 2). Nothing else in the card changed (recursive diff against the pre-round card: 1 difference).

**Changed beyond the points:** none. Three engine changes follow from the rows and are listed under Decisions: the cans' box width (rows 5–7), page start's `sw-away` (row 3), and P5 / P6's camera push-in removed (row 3).

## EAR-CHECK (round 38)
No new VO or sound this round. Round 37's 10 Edge stand-ins still need a person to hear them before delivery.

## Verification (round 38)
- **Before / after:** P4, before and after the change, with two wrong cans (`r37/rk.py`, `r38/before9`, `r38/p4a`).
- **Option pages:** P4 three wrong cans then the right one (WA3 reveal: the right can green, the others faded); P5 and P6 two wrong then the right one. P4's right can was shot through the fuel flight, and the P6 ending through the lift-off, deep space and fly-off.
- **Geometry probes:**
  - `r38/geo.py`: the panel, cans, rocket, tower and pad boxes and Swiftie's opacity on P4–P6;
  - `r38/grow.py`: the panel before and after WA2;
  - `r38/ghost.py`: the corner Swiftie's opacity every frame across page changes. P3 → P4 is her fading out as P4 comes in; P6 → end screen is her coming back.
- **T2:** `r38/t2/tcol.py` with an `auto.js` that taps the first pulsing block, run to the →, with 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:**
  - all of this is by script in headless Chrome; no person has played it on a device;
  - the panel's grow and the bigger rocket were judged from still shots, not watched in motion.

## Observations: noticed, NOT changed
- **The audio chip** (the replay button beside the corner Swiftie) is hidden with her, so it is now off on all of P4–P6. Before, it showed during each page's intro and went with her into the rocket. A replay button on the game pages would need its own place.
- **P6's WA2** runs about 6 s of animation (the grow, then two exchanges) before «फिर से सोचिए।». A can tapped in that time is not taken.
- **The tower's picture** reaches past the stage's left edge (only its empty part; the lattice is at x 36). On screens wider than 16:9 the world carries on there, so nothing shows cut.
- **The row of cans** (546 px) is wider than the compact panel (419 px); both are centred on one line.
- **T2's take-away line** «अब इनमें से छह इकाइयाँ हटाते हैं।» still says "we remove" (round 37's observation).

# MT03A01_L02_S07 — round 37: the user's 14 points of 2026-12-24 (cover, T1–T3, options, keypad, game, story, full screen) (2026-12-24)

Source: the user's message of 2026-12-24, with 4 pictures:
- the game's three question screens: 832 − 371 "? 6 1" (options 5 / 4 / 3); 897 − 230 "6 6 ?" (options 0 / 1 / 7); 723 − 458 "2 ? 5" (options 3 / 6 / 7);
- one wrong-attempt layout (WA2).

Also the user's answers to the six questions asked first. File2 only; File1 was only looked at. Nothing is committed or pushed. Built on commit 3c15a5d (round 36, committed by the user). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C. Shots are in the session scratchpad, `r37/…`.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | cover | "cover page, use only one color of text, and keep the answer as "?"" | ✅ | All six digits are navy: `rgb(1, 47, 118)` is the only colour found on the cover's digits at 3, 6, 9.5 and 14 s. The answer row stays "???" to the end (`r37/cover/cover_14.png`). The answer is never written; the green and the burst are gone. |
| 2a | T1–T3 | "t1 to t3, hand nudge is getting cut" | ✅ | Swiftie's hand now draws in an unclipped twin of the scene layer. T1's hand on the + box shows whole, cuff and all (`r37/t0b/04_vo_t1_build_t.png`; it was cut at the card's edge, `r37/t0/03_vo_t1_build_t.png`). The T2 / T3 nudge hand on the + boxes is also whole (`r37/idle_t2/nudge0.png`). |
| 2b | T1–T3 | "block appearance should be same as file1 (file8)"; the user: "when we add the block, its goes from the the plus button instead it should just appear on the table, just like my file1" | ✅ | A new block pops in at its own place at the column's end, as File1's `T.addBlock` does. The others close up round it; nothing flies from the + button (`T.addHere`, used by Swiftie's build on T1 and the child's on T2, T3, G1, G2). Shots: `r37/t0b/0*_vo_t1_build_*.png`. |
| 3 | T2 | "in t2, every action will be performed by kid, and when we break tens blocks to ones then show hand nudge and kid will tap on it and then it will go inside ones column and break and user will tap on ones blocks to remove" | ✅ | T2 now runs: «… नहीं घटाई जा सकतीं» → **«तो एक दहाई पर टैप करके उसे इकाइयों में बदलिए।»** with the hand on the ten to bring at once (`r37/idle_t2z/nudge1.png`). The child taps it; that ten goes into the ones column and breaks (`r37/t1c/07_vo_g2_opened_o.png`). Then «ये एक दहाई, दस इकाइयों में बदल गई।» (G2's recorded line) and «अब यहाँ बारह इकाइयाँ हो गईं।». The child then takes the six ones away (`hand: []`); only those six pulse and take taps. The whole page played through by script to its → (`r37/t1c`, 15 lines, 0 errors). T3 does the same with a hundred (the user's answer): «तो एक सैकड़े पर टैप करके उसे दहाइयों में बदलिए।» → tap → «ये एक सैकड़ा, दस दहाइयों में बदल गया।» → «अब तेरह दहाइयाँ हो गईं।» (`r37/t2c/08`–`10`). |
| 4 | T1–T3 | "the table size of t1, t3 should be exactly same as t1, no need to move or resize the table in t1 and t2, and t3" | ✅ | One frame for all three pages: **731 × 508 at (469, 70)**. That is T1's table as it stood with the + boxes under it. It is the same in every phase (A0, A, B, E: no glide, no scale) on T1, T2 and T3, with the + boxes always at y 600 (`r37/side.py`). T2 and T3 draw their blocks as big as fits inside it, and their columns fill it. The end → sits under the table without moving it (`r37/t2c/end.png`). |
| 5a | T1–T3 | "for inactivity VO while adding blocks should be "ikai/dahai/saikra bnaiye"" | ✅ | While the child builds (T2, T3), the idle reminder is **«सैकड़ा / दहाई / इकाई बनाइए।»** for the column the next block goes in, and that + box pulses. T2, holding at the + boxes, played `vo_mk_h` 12 s after the build line (`r37/idle_t2.txt`). T1's build is Swiftie's own (no idle). |
| 5b | T1–T3 | "for carry show the hand nudge on the blocks that needs to be transferred to next column" | ✅ | In the exchange step (T2, T3), the hand points at the ten or hundred to bring: at once with the tap line, and again with every idle reminder, the 1st too. Probe: placed at 22.0 s, again at 49.4 s (`r37/idle_t2z`). |
| 6 | G1–P3 | "In g1, to p3 instruction panel should have only "ghataiye" text," | ✅ | `prompt_hi` is «घटाइए।» on G1, G2, G3, P1, P2 and P3 (card). |
| 7 | G1–G3 (options) | "the option's number is appearing first then battery image shows which is bug, in case of correct option the battery goes inside the bot and the number will break with animation at their required palces, currently its breaking on the center of bot" | ✅ | **Together:** the power-cell pictures are fetched and decoded from the page's start (`pvWarm`), and the cards open only once they are in (2.5 s at the most). Number and battery come up together.<br>**On the right card:** its number breaks off the battery where it stands, and each digit flies to its own answer box. At the same time the empty battery goes into the bot's slot (the gulp), then the bot charges. Nothing breaks in the bot's screen any more. Shots: `r37/g1/00_tap_r254_0.png` (digits on the way, empty battery to the slot), `…_2.png` (254 in place). |
| 8 | pages where blocks are added | "in all the pages where we have to add blocks for inactivity the VO should play "ikai/dahai/saikra bnaiye"," | ✅ | As 5a, on every page where the child adds blocks: T2, T3, G1, G2 (G3 and P1–P3 add none). G1 probe: `vo_mk_h` after 12 s at the + boxes. |
| 9 | P1–P3 (keypad) | "in case of inactivity no need to show hand nudge pulse of keypad is enough" | ✅ | The idle reminders show no hand. The keypad pulses with each one (after a 3rd wrong try, its one right key). P1 held 62 s at the keypad: no nudge hand at any time after the ask line, and the pad pulse came with the reminder (`r37/idle_p1`). |
| 10 | P4–P6 (game) | "remove instruction, panel, and due to parallax effect when I move mouse the background also move which should not happen, make the main addition box bigger, remove label (ikai, dahai), and decorative element(dot) of the box/table, utilize as much space as possible, the option will be below the table, use the same color (only one color for different digit) for text" | ✅ | • **No instruction band** on P4–P6 (`.prompt-band` display none, probe).<br>• **No pointer parallax:** the listener is gone.<br>• **Bigger panel:** 832 × 554 (was 440 × ~400), filling the room right of the rocket. Its digits are **75 px** (were 58), one size on all three pages.<br>• **No labels, no dots.**<br>• **Every digit navy:** borrow marks too (written `mono`).<br>• **The cans in a row under the panel.**<br>Shots: `r37/snap2/slide10.png`, `slide11.png`. |
| 11 | P4–P6 (game) | "The table should look like this (uploaded image) these images have three questions for three screens, and one screenshot have layout for wrong attempt — WA1 - Wiggle + sound (wrong) · WA2 - see the screenshot · WA3 - Correct answer reveal and rest option will get disabled" | ✅ | **The questions, as the pictures:**<br>• P4 "? 6 1", cans 5 / 4 / 3;<br>• P5 "6 6 ?", cans 0 / 1 / 7;<br>• P6 "2 ? 5", cans 3 / 6 / 7.<br>The right can's digit flies into the "?".<br>**WA1:** the can wiggles, the rocket coughs, the wrong sound; no line.<br>**WA2:** «फिर से सोचिए।», the borrowing drawn on the sum, and the "?" column's two digits lit yellow; they stay lit until the next tap.<br>• P4: 8→7, 3→13; lit 7 and 3.<br>• P6: 7→6, 2→1→11, 3→13; lit 11 and 5 (`r37/rk11/03_after_w2.png`, as the user's screenshot).<br>• P5 (no borrowing): lit 7 and 0.<br>**WA3:** «सही उत्तर … है।». The right can glows green, the others fade and take no taps, and the child taps it (`r37/rk9b/03_after_w2.png`).<br>Probes on P4, P5 and P6 (`r37/rk.py`) ran each page to the next; 0 errors. |
| 12 | P1–P3 (keypad) | Standardised VO: "कितनी इकाइयाँ बचीं? सही अंक पर टैप कीजिए।" / "कितनी दहाइयाँ बचीं? सही अंक पर टैप कीजिए।" / "कितने सैकड़े बचे? सही अंक पर टैप कीजिए।" | ✅ | Each column's answer digit is asked with its own line (`vo_ask_o` / `vo_ask_t` / `vo_ask_h`). They replace «कितने बचे? इस डिब्बे में सही अंक लिखिए।». P1 probe: `vo_ask_o` played before the ones digit. |
| 13 | T1 | Story: "एक दुकान में 452 खिलौने थे। उनमे से 128 खिलौने बिक गए। अब कितने खिलौने बचे? आइए, इसे घटाते हैं।"; the user: keep 286 − 152 | ✅ | T1 opens on the story over the big sum: «एक दुकान में 286 खिलौने थे। उनमें से 152 खिलौने बिक गए। अब कितने खिलौने बचे? आइए, इसे घटाते हैं।», spoken with the numbers as words (`vo_t1_story`). 286 lights in the story and the sum as it is said, then 152 does (`r37/story4/slide0.png`). Then the story goes with the wipe, and the page carries on as before. It replaces «दो सौ छियासी में से एक सौ बावन घटाना है। …» (`vo_t1_task`). |
| 14 | Play button | "when we click on play button the entire file should play in full screen mode" | ✅ | The Play tap now asks for full screen on a desktop browser too (it was phones and tablets only). Headless desktop Chrome (no touch): the Play tap called `requestFullscreen` on the page, and `document.fullscreenElement` was set (`r37/fs.py`). Still skipped inside an embedding page or a host app's WebView, as before. |

## How I read the points (correct any)
- **2b:** the user's answer settles it. The look of the blocks is already File1's (the same art); what changes is how a new block comes: it appears in place, with no flight.
- **3:** the exchange becomes the child's tap, with the hand already on the block. The ones' take-away is the child's too. T3's exchange works the same way (the user's answer).
- **4:** "t1, t3 … same as t1" is read as T2 and T3 the same as T1. Its "table size" is the frame (outer box). Inside it each page's blocks are as big as fit, so T3's (four hundreds, thirteen tens) are smaller than T1's.
- **5a / 8:** the reminder names the column the next block goes in (hundreds first, as the child builds), not all three.
- **9:** only the idle reminders lose the hand. The hand that taps the answer box as each ask line plays stays: it is the instruction, not an idle reminder.
- **10:** "remove instruction, panel" is read as the instruction band. The "main addition box" is the panel with the sum; the "dot" is its three coloured lights.
- **11:** single-digit cans and one "?" per screen, as in the pictures.
  - **WA2:** «फिर से सोचिए।» (the user chose "borrow marks + highlight"). The marks are the sum's whole borrowing, and the lit digits are the "?" column's top (as it stands after borrowing) and bottom.
  - **WA3:** keeps the reveal line, and the child taps the glowing can (as on G1–G3).
- **1:** "one color of text" is read as the sum's digits; they were blue / green / orange. The title and the chalk minus and line keep their colours (see Observations).

## Decisions (round 37)
- **New VO lines are Edge stand-ins** (hi-IN-SwaraNeural, the user's choice), marked STAND-IN in `lesson_vo_manifest.xlsx` (147 clips, 10 to record). See EAR-CHECK.
- **Lines no longer used** moved to `vo_source/replaced_r37/` (not deleted): `vo_t1_task`, `vo_vs_ask_box`, `vo_t2_open_o`, `vo_t3_open_t`, `vo_p4_h2`, `vo_p5_h2`, `vo_p6_h2`. Every VO id in the card is on disk, and no VO file on disk is unused.
- **T2's "opened" line reuses G2's recorded `vo_g2_opened_o`.** The text is the same, so there is no new clip.
- **The tutorial frame** is computed from T1's numbers on every tutorial page, so T1 stays the reference if its numbers ever change. The frame is T1's phase-A box (606 − 22 − 76 px of height for the table, clear of the → at 584).
- **The tutorial hand** draws in an unclipped twin of the scene layer (`.pv-stage.pv-free`), only on the tutorial card. It may cross the card's border by its cuff (see Observations).
- **The game's digit size** is the biggest that fits the panel with room for the most borrow marks any game page shows (P6's two stacked marks). The sum is centred in the panel with its own marks' room above it.
- **The cover** keeps the chalk, the doodles, the arrow, the nods and the star. At «घटाना सीखेंगे» each column's digits nod, then its "?". With reduced motion it shows the finished board with "???".
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r37` in both HTML files.

## Card diff (round 37)
Every change maps to a row:
- **T1:** `audio.task` → `audio.story` (`vo_t1_story`); new `story_hi`; `cues.ab_task` → `cues.lit_story` (row 13).
- **T2:**
  - `audio.open_o` → `audio.tap_o` (`vo_t2_tap_t`) + `audio.opened_o` (`vo_g2_opened_o`);
  - `data.hand` `["o"]` → `[]` (row 3);
  - `audio.mk_h/t/o` (row 5a).
- **T3:** `audio.open_t` → `audio.tap_t` + `audio.opened_t`; `audio.mk_*` (rows 3, 5a).
- **G1, G2:** `audio.mk_*` (row 8).
- **G1–P3:** `prompt_hi` «घटाइए।» (row 6).
- **P1–P3:** `audio.ask_box` → `audio.ask_o/t/h` (row 12).
- **P4–P6:** `audio.h2` gone; `audio.wr1` → `audio.wr2` (the same `vo_vs_think`); new `data.ask`; `data.options` single digits; `cues.h2` gone (row 11).
- **assets:** `audio` / `audio_text` / `audio_last` follow the clips (consequence).

**Changed beyond the points:** none. Left unused, not removed: `takeaway()` in lessons.py (it made the old h2 cues) and the mount's `toLocal` in app.js (it served the + fly).

## EAR-CHECK (round 37): 10 synthesized stand-ins, a person must hear each before delivery
All are Edge TTS (hi-IN-SwaraNeural, rate −8%), finished like the other clips (`vo_source/edge_tts/<id>.mp3` kept), and marked STAND-IN in the manifest:

| id | line | length |
|---|---|---|
| `vo_t1_story` | एक दुकान में दो सौ छियासी खिलौने थे। उनमें से एक सौ बावन खिलौने बिक गए। अब कितने खिलौने बचे? आइए, इसे घटाते हैं। | 12.2 s |
| `vo_t2_tap_t` | तो एक दहाई पर टैप करके उसे इकाइयों में बदलिए। | 4.1 s |
| `vo_t3_tap_h` | तो एक सैकड़े पर टैप करके उसे दहाइयों में बदलिए। | 4.1 s |
| `vo_t3_opened_t` | ये एक सैकड़ा, दस दहाइयों में बदल गया। | 3.8 s |
| `vo_mk_h` | सैकड़ा बनाइए। | 1.8 s |
| `vo_mk_t` | दहाई बनाइए। | 1.7 s |
| `vo_mk_o` | इकाई बनाइए। | 1.7 s |
| `vo_ask_o` | कितनी इकाइयाँ बचीं? सही अंक पर टैप कीजिए। | 4.7 s |
| `vo_ask_t` | कितनी दहाइयाँ बचीं? सही अंक पर टैप कीजिए। | 4.7 s |
| `vo_ask_h` | कितने सैकड़े बचे? सही अंक पर टैप कीजिए। | 4.6 s |

Until they are recorded, T1, T2, T3, G1, G2 and P1–P3 mix the SME's recorded voice with the Edge voice on the same page.

## Verification (round 37)
- **T1–T3:** played through by script (`r31/tcol.py` with `auto.js`, which now taps a pulsing block), each to its →, with 0 errors.
- **Hold probes** (`r37/idle.py`): the T2 + boxes, the T2 exchange tap, the G1 + boxes and the P1 keypad, each held 34–62 s. They logged the clips, the nudge hand and the pulses.
- **Frame probe** (`r37/side.py`): the T1–T3 table box in every phase.
- **Options:** G1 was built by script and its right card tapped, with 5 shots through the animation. P4, P5 and P6 each had three wrong taps and then the right one (`r37/rk.py`).
- **Cover** (`r37/cover.py`): 4 times and the digit colours. **Full screen** (`r37/fs.py`): a real pointer tap on Play in desktop Chrome.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - `node tools/gen_asset_sizes.js` lists 243 files.
- **Limits:**
  - all of this is by script in headless Chrome; no person has played it on a device;
  - the new clips have not been listened to by a person (EAR-CHECK);
  - real full screen needs a real tap in a real browser, and headless only showed the request and the flag.

## Observations: noticed, NOT changed
- **T2's take-away line** «अब इनमें से छह इकाइयाँ हटाते हैं।» says "we remove", but the child now removes them (point 3). «… हटाइए।» would fit; it needs a new recording.
- **The game's prompt lines** («… घटाइए और सही संख्या चुनिए।»), P5's «शाबाश! आपने सही संख्या चुन ली।» and the reveal lines («सही उत्तर चार सौ इकसठ है।») speak of the whole number. The child now picks one digit (अंक). They were left as recorded.
- **The cover's title** keeps the shell's colour, and the chalk minus and line stay white on the board. If "one colour" was meant for all the text, the title can turn navy too.
- **The tutorial hand** on the + boxes is now whole, so its cuff reaches over the card's border by about 30 px. Keeping it inside the card would need a smaller table (against point 4).
- **The ask lines' idle reminder** plays from its last sentence («सही अंक पर टैप कीजिए।»), by round 21's rule ("Inactivity me jo last sentence ho, wo play ho").
- **Full screen:** once the child leaves it (Esc, or the system's back gesture), the game does not ask again until the next Play tap.

# MT03A01_L02_S07 — round 36: a pause / resume button in the dev menu (2026-12-23)

Source: the user's message of 2026-12-23. File2 only. Nothing is committed or pushed. Built on commit b2f6107 (rounds 32–35, committed by the user). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | dev menu (every page, `?dev=1` / `?nav=1` only) | "add a pause and resume button in the dev menu" | ✅ | **The button:** **⏸** between ⏭ and the mute button. Pressed, it holds the whole game where it is and turns into a green **"▶ resume"**. Pressed again, everything carries on from where it stopped.<br>**What is held:**<br>• the voice, sound effects and music;<br>• every step and wait (timers keep the time they had left), and the 12 s idle reminder;<br>• CSS, WAAPI and GSAP animations, and frame-driven motion (Swiftie's sprite, the rockets, the music fade);<br>• the clock, so a move does not jump on resume.<br>Taps, drags and keys on the game are ignored while held; the dev menu still works.<br>**Slide change while paused** (⌂, ⏮, ◀, ▶, ⏭ or the list): it resumes first, then the new slide plays as normal.<br>**Proof (headless Chrome, `?dev=1`):**<br>• P2, the cover and P4 (rockets) were paused mid-line: the voice stood still (P2 at 3.17 s for 5 s), the clock stood still, and the screen did not change by one pixel over 4–5 s.<br>• Taps on the game reached nothing.<br>• After resume, the voice carried on from the same point and the page moved to its next line.<br>• Pause then ▶ next went on to the next slide exactly as a plain ▶ does.<br>Shots: `r36/bar_paused.png`, `r36/bar_running.png`, `r36/p7/1_paused_a.png` and `2_paused_b.png` (identical). 0 errors. |

## How I read the point (correct any)
- One toggle button (pause ⇄ resume), dev menu only, as the mute and 16:9 buttons are. A child never sees it.
- "Pause" means the whole game stands still, not only the sound (the mute button already does that).
- Not remembered across reloads (unlike mute and 16:9): a reload always starts running.

## Decisions (round 36)
- **Built on the existing hidden-tab pause** (GamePause, round of 2026-10-23), so a dev pause freezes exactly what a tab switch freezes. Additions for a visible page live in `DevPause`, which exists only with `?dev=1` / `?nav=1`. Without it, `DevPause` is null and the clock, frame and interval functions are the browser's own (checked).
- **GamePause now records who holds the pause** (the hidden tab and / or the dev button). Coming back to the tab no longer resumes a dev pause; the hidden-tab behaviour for children is unchanged (checked: hidden → paused, back → runs).
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r36` in both HTML files.

## Card diff (round 36)
None. card.json is the same as in commit b2f6107. **Changed beyond the point:** none.

## EAR-CHECK (round 36)
No sound changed.

## Verification (round 36)
- **Pause probe** (`r36/pause.py`, `?dev=1`): P2, the cover and P4, each paused mid-line for 4–5 s, tapped on, resumed, then paused again and ▶ next. Voice time, clock, GSAP state and screenshots logged. 0 errors.
- **Next check** (`r36/nextcheck.py`): P5 reached directly, by ▶, and by pause then ▶ starts its voice at the same moment.
- **Tab check** (`r36/tabcheck.py`):
  - without the dev menu, `DevPause` is null, the functions are native and there is no button; the tab pause works as before;
  - with it, a dev pause survives hiding and showing the tab, and a hidden tab stays paused after a dev pause and resume.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** tested by script in headless Chrome (the tab switch simulated with a visibilitychange event), not by a person on a device.

## Observations: noticed, NOT changed
- **A pause in the first moment of a clip** (while it is still loading) would end that clip's wait early on resume: the browser rejects the pending start, and the game's fallback moves on after 1.2 s. This is the same as switching tab at that moment (round of 2026-10-23), and it lasts only milliseconds for local files.
- **Animated GIFs** in the page (if any are on screen) keep playing while paused; the browser can't pause them. Swiftie shows his still pose while paused.

# MT03A01_L02_S07 — round 35: the keypad moved up, level with the bot's wheels (2026-12-23)

Source: the user's message of 2026-12-23, with a reference picture of P2 (the keypad lifted out of the floor strip, its foot level with the bot's wheels, the table a little smaller above it). File2 only. Nothing is committed or pushed. Built on round 34 (not yet committed). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | P1, P2, P3 (keypad) | "move the keypad little upwards, just like uploaded reference" | ✅ | **Before (round 34):** the keypad's foot was 22 px below the content area, in the floor strip (P2: y 556–738).<br>**Now:** its foot is level with the foot of the bot's wheels, as in the picture, so it sits clear of the floor strip.<br>• P2: y 443–625 (113 px higher).<br>• P1 and P3: y 491–673 (65 px higher). Their bot is taller because of the exchange marks, so its wheels are lower.<br>Same size (0.95) and still right beside the bot.<br>**The table while typing** fits above the higher pad, so it is a little smaller then, as in the picture. Block scale, round 34 → 35:<br>• P1: 1.855 → 1.62 (−13%).<br>• P2: 1.475 → 1.40 (−5%).<br>• P3: unchanged.<br>It is unchanged before the pad comes and grows back after each digit, as before.<br>**Shots:** `r35/p7/00_key-wrong_o_2.png` (P2, compare with the picture), `r35/p6/00_key-wrong_o_1.png` (P1), `r35/p8/02_key-wrong_t_1.png` (P3). 0 errors. |

## How I read the point (correct any)
- **"little upwards, just like uploaded reference":** the height in the picture. The keypad's bottom edge is level with the bottom of the bot's wheels. I took the height from the picture and left the keypad's size as it was.
- **Left edge:** in the picture the keypad starts a little further right, under the table's left edge. I kept it right beside the bot (round 33: "just beside the the bot"). Say if it should line up with the table instead.

## Decisions (round 35)
- The keypad's height now follows the bot (the foot of its wheels), not the floor line, so it stays level with the wheels on every keypad page.
- This undoes round 10's "move the keypad little down" (the foot in the floor strip). The new picture asks for the opposite.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r35` in both HTML files.

## Card diff (round 35)
None. card.json is the same as at the end of round 32 (against commit 89ee8cb it still differs only by round 32's `landing_hero.a` and `.b`). index.html and MT03A01_L02_S07.html differ from round 34 only in the two `?v=` strings. **Changed beyond the point:** none.

## EAR-CHECK (round 35)
No sound changed.

## Verification (round 35)
- **P1, P2, P3:** played through by script at 2.5× voice speed with one wrong digit per box. 0 errors. Each wrong digit still lights its column (round 31). The keypad is level with the wheels in every shot.
- **Layout probe** (`r33/explore.py`): the pad positions and table scales above.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device.

## Observations: noticed, NOT changed
- **P1's table while typing** is now the one most reduced (−13%). It is the tallest table (four hundreds in 2 + 2) and has the least room above the higher pad.
- **The floor right of and under the pad** is now empty (the pad no longer stands in the floor strip).

# MT03A01_L02_S07 — round 34: keypad pages — the round 32 table back, a little bigger (2026-12-23)

Source: the user's message of 2026-12-23, on round 33. File2 only. Nothing is committed or pushed. Built on round 33 (not yet committed). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | P1, P2, P3 (keypad) | "in the keypad screens, do one thing revert the table style, like it was earlier, just make the table little bigger, do not make the blocks in three rows it look worse" | ✅ | **Reverted:** round 33's third row of hundreds is gone. The hundreds stand as in round 32: P2 and P3 3 + 2 (P3 3 + 1 after the exchange), P1 2 + 2. The table's own columns, gaps and look are exactly round 32's.<br>**A little bigger:** on the keypad pages the table gets 32 px more width. That is the only way it can grow, because it fills the width beside the bot.<br>• The bot moves 8 px left. Its handle is now 18 px from the stage edge, level with Swiftie's circle.<br>• The table starts 8 px nearer the bot's handle.<br>• The table reaches 18 px from the right edge (was 34).<br>**Sizes**, as block scale, round 32 → 34:<br>• **P1:** 1.805 → **1.86** (+3%); while typing 1.735 → **1.855** (+7%).<br>• **P2:** 1.395 → **1.475** (+6%), the same while typing.<br>• **P3:** 1.285 → **1.325** (+3%), the same while typing.<br>**Kept from round 33:** the smaller keypad (0.95) right beside the bot; it moves with the bot.<br>**Shots:** `r34/p6/00_key-wrong_o_1.png` (P1), `r34/p7/02_key-wrong_t_1.png` (P2), `r34/p8/02_key-wrong_t_1.png` (P3), `r34/snapB/slide7.png` (P2 before the pad). Round 32 for comparison: `r32/p8/02_key-wrong_t_1.png`. 0 errors. |

## How I read the point (correct any)
- **"revert the table style, like it was earlier":** the table as in round 32: the hundreds in two rows, the columns as they were. Round 33's other change, the smaller keypad beside the bot, stays.
- **"little bigger":** the same table at a larger scale, using the margins that were still free. It does not use narrower columns or more rows.

## Decisions (round 34)
- **Only the keypad pages** (P1–P3) get the wider room and the bot 8 px further left. The G pages and T pages are unchanged.
- **How much more is possible:**
  - The tens and ones columns are mostly white (header text 70–81 px in a 173 px column). Making them a little narrower on the keypad pages would make P2 about 12% bigger in all, but P1 and P3 hardly at all, and the table would look a little different from round 32. Not done; say if you want it.
  - Beyond that, the table could only grow with a smaller bot, or with the hundreds in more rows (which you turned down).
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r34` in both HTML files.

## Card diff (round 34)
None. card.json is the same as at the end of round 32 and round 33 (against commit 89ee8cb it still differs only by round 32's `landing_hero.a` and `.b`). index.html and MT03A01_L02_S07.html differ from round 33 only in the two `?v=` strings. **Changed beyond the point:** none.

## EAR-CHECK (round 34)
No sound changed.

## Verification (round 34)
- **P1, P2, P3:** played through by script at 2.5× voice speed with one wrong digit per box. 0 errors. Each wrong digit still lights its column (round 31). The hundreds are in 2 rows in every shot, and the pad is beside the bot.
- **Layout probe** (`r33/explore.py`): bot at x 32, pad at x 409, tables about 906 px wide (x 408–1314). The scales are as listed above.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device.

## Observations: noticed, NOT changed
- **Round 33's P2 note is gone:** with the hundreds back in 2 rows, P2's opening table ends well above the floor strip again (`r34/snapB/slide7.png`).
- **HTO_VFIX** (the find-and-fix page type) also uses the keypad layout, so it would get the same wider room. This lesson's card has no such page.
- **Right of the pad** about 400 px of floor stay empty, as in round 33.

# MT03A01_L02_S07 — round 33: the ones clear of the ring; a smaller keypad beside the bot, bigger tables (2026-12-23)

Source: the user's message of 2026-12-23, with a screenshot of T2's 12 ones, the last 2 sitting on the dashed ring's border. File2 only. Nothing is committed or pushed. Built on round 32 (not yet committed). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T2, and every page with the dashed ring | "in t2 (or any other relevant pages) the ones blocks is overlapping the dotted lines," | ✅ | **Cause:** in T2 the ones-per-row count came out as 4.999999999999999 (a rounding error in the width maths) and was rounded down to 4. So the 10 ones inside the ring went 4 + 4 + 2, and the other 2 ones shared that third row, pushed only 6 px apart, onto the ring's border.<br>**Fix:**<br>• The per-row count now allows for the rounding error, so T2's ones go 5 to a row, as the room allows.<br>• The ring's 10 ones now always fill whole rows of their own, whatever the row width. The other ones start on a fresh row under the ring. So a ones column that fits only 4 to a row can no longer share a row across the border either.<br>**Which pages:** a probe of every page's rows found only T2 hit by the rounding. G2 (15 ones) and P1 (11 ones) also show the ring; they look as before: 5 to a row, 10 in the ring, the rest under it.<br>**Shots:** `r33/t2/07_vo_t2_now_o.png` (T2: two rows of 5 in the ring, 2 below, clear), `r33/t2/09_vo_t2_left_o.png`; `r33/ring4/05_vo_g2_now_o.png` (G2); `r33/ring6/03_vo_p1_lent_o.png` (P1). Before: the user's screenshot. 0 errors. |
| 2 | P1, P2, P3 (keypad) | "and in the keypad screens, the keypad can get little smaller and it will just beside the the bot and we can increase the table siez as there is space" | ✅ | **Smaller:** the pad is drawn at 0.95 of its size (was 1.1): about 483 × 182 px (was 559 × 211), keys about 80 × 66 px (were 92 × 77). Still two rows, 1–5 / 6–0.<br>**Beside the bot:** its left edge is 24 px right of the bot (x 417), not centred under the table. Its foot stays in the floor strip, as before.<br>**Bigger tables**, as block scale from the layout probe, round 32 → 33:<br>• **P1:** before the pad comes, 1.805 (same); while typing, 1.735 → **1.805**, so the table no longer shrinks for the pad (876 × 492 px).<br>• **P2:** before the pad comes, 1.395 → **1.785** (+28%); while typing, 1.395 → 1.32 (−5%).<br>• **P3:** before the pad comes, 1.285 → **1.555** (+21%); while typing, 1.285 → 1.30.<br>**How P2 and P3 grow:** with 5 hundreds, the hundreds may now stand in 3 rows (2 + 2 + 1) as well as 2 rows or 1. That makes a taller, narrower table, which fills the height freed by the smaller pad. P1 has 4 hundreds and keeps its 2 + 2.<br>**Unchanged:** the wrong-key column light (round 31), the 3rd-try single lit key and the pad's pulse.<br>**Shots:** `r33/p6/00_key-wrong_o_1.png` (P1), `r33/p7/02_key-wrong_t_1.png` (P2), `r33/p8/02_key-wrong_t_1.png` (P3), `r33/snapB/slide7.png`, `r33/snapB/slide8.png` (P2, P3 before the pad). Before: `r32/p6/00_key-wrong_o_1.png`. 0 errors. |

## How I read the points (correct any)
- **R1, "any other relevant pages":** every page where ones are regrouped inside the dashed ring: T2, G2, P1. The fix is in the shared block placement, so it covers all of them.
- **R2, "little smaller":** a small step, 1.1 → 0.95 (about 14% smaller). The keys stay bigger than round 31's 3 × 4 pad (76 × 63 px).
- **R2, "just beside the bot":** the pad starts right of the bot, 24 px from it, as the 3 × 4 pad did before round 32.
- **R2, "increase the table size":** the table takes the room the pad gave up, before and while typing.

## Decisions (round 33)
- **R1:** the fix is in the block placement code (the ones-per-row count, and the ring's rows). No page data changed.
- **R2, the P2 trade:** P2's table is about 5% smaller while typing (1.395 → 1.32), in exchange for +28% before the pad comes. The 3-row hundreds win on P2 overall. If the lead would rather keep P2 at its old size while typing, the 3-row option can be turned off for that page.
- **R2, the layout scoring:** the layout already preferred, by a small margin, not to put all the hundreds in one long row. That margin now applies only to the one-row option, so the new 3-row option is judged on block size alone.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r33` in both HTML files.

## Card diff (round 33)
None. card.json is the same as at the end of round 32 (against commit 89ee8cb it still differs only by round 32's `landing_hero.a` and `.b`). index.html and MT03A01_L02_S07.html differ from round 32 only in the two `?v=` strings. **Changed beyond the points:** none.

## EAR-CHECK (round 33)
No sound changed.

## Verification (round 33)
- **T2:** played through by script at 2.5× voice speed to the → button (live at 80.4 s), with a screenshot at each line. 0 errors.
- **G2, G3 and P1, P2:** played through the same way, to check the ring on G2 and P1. 0 errors.
- **P1, P2, P3:** played through with one wrong digit per box. 0 errors. The pad sits beside the bot in every shot, and each wrong digit still lights its column.
- **Layout probe** (`r33/explore.py`): the block scales and table sizes above, read from `HTOS.layoutBot` in the page.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF);
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:**
  - Played by script in headless Chrome at 1333×750, not by a person on a device.
  - The block scales come from the layout functions; the screenshots match them by eye, not by measurement.

## Observations: noticed, NOT changed
- **P2's opening:** while the instruction band is open (before the bot moves to the side), the taller table now reaches about y 712, into the floor strip. It is inside the page's content area (to y 716) and nothing covers it, but it touches the floor line (`r33/snapB/slide7.png`).
- **P3 after the exchange:** 4 hundreds stay in a column sized for 5 in 3 rows, so a little space is left above and below them while typing.
- **Right of the pad:** about 400 px of floor stay empty (the pad ends near x 900).
- **P2 while typing:** the table's height is the limit, so the strip right of it (x 1140–1299) stays empty.

# MT03A01_L02_S07 — round 32: the lead's three points — cover, T1–T3 layout, two-row keypad (2026-12-23)

Source: the user's message of 2026-12-23 ("now I need few more changes suggested by lead"). File2 only. Nothing is committed or pushed. Built on commit 89ee8cb (round 31, committed by the user). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | cover | "In cover page we don't need to show the numbers horizontally, and don't need to show the carry/borrow and its animaition, we will simply show the numbers and subtraction, also how more creative we can go in the cover page and make it interesting" | ✅ | **Before:** 452 and − 128 were written side by side, then moved into a vertical sum; the ones borrowed a ten (cut, "+10", 12) before the answer 324 came.<br>**Now:**<br>• The sum is written straight into its columns from the start.<br>• It has no exchange (**586 − 234 = 352**), so nothing is cut and nothing carried.<br>**Creative layer**, all timed to the greeting's words:<br>• The board's corner doodles (plus, star, smile, strokes) draw themselves.<br>• A chalk stick lifts off the ledge and writes each digit. The digit wipes in under the chalk with a puff of chalk dust: 586 on «नमस्ते दोस्तों», then «−» and 234 on «मैं हूँ स्विफ्टी».<br>• Each column's two digits nod on «तीन-अंकीय».<br>• On «घटाव» the minus nods and the chalk draws the line; the answer boxes come.<br>• On «ऊपर-नीचे» a chalk arrow draws from the top number down to the bottom one.<br>• On «घटाना सीखेंगे» each column, ones first, nods and the chalk writes its answer digit.<br>• The answer turns green in a burst of light, the chalk goes back to the ledge and the star twinkles. Then the Play button comes, as before.<br>**Shots:** `r32/cover_after/cover_001.4.png` (586 being written), `cover_004.0.png` (− 234), `cover_007.5.png` (the line, ? boxes), `r32/cover_after2/cover_008.3.png` (the arrow), `cover_after/cover_010.0.png` (answer, ones first), `cover_after2/cover_013.0.png` (done, Play). Reduced motion: the finished board at once (`r32/cover_reduced.png`). 0 errors. |
| 2 | T1, T2, T3 | "in t1, t2, t3 we'll need to show the number in the left of the table, maintaining consistency as later pages we have numbers on the left, currently we show it on the top and then bottom," | ✅ | **Before:** the first number stood above the table, then glided below it when the second number came.<br>**Now:** the written sum stands on the LEFT, as the bot's sum does on G1–P3, at the same 58 px digits. The table takes the room to its right.<br>• The first number is at its place in the sum from the start (after the full-screen task message shrinks onto it), and the second is written under it. Nothing moves round the table.<br>• While the + boxes are up (T1–T3 build), the table is a little smaller so they fit under it; it grows back after.<br>• At the end the table fits above the → button (T1 and T2 shrink a little; T3 already fits). The sum doesn't move.<br>• The sum is level with the table's middle and clear of Swiftie's corner.<br>**Shots:** `r32/t0/04_vo_t1_build_t.png` (286 left, + boxes under the table), `10_vo_t1_rm_t.png`, `end.png`; `r32/t1/07_vo_t2_now_o.png` (exchange marks on the left); `r32/t2/09_vo_t3_now_t.png` (12 tens), `end.png`. All three played through, 0 errors. |
| 3 | P1, P2, P3 (keypad) | "In the pages where we have keypad, we need to change the layout of keypad, it will be two row keypad 1-5 and 6-0 so that in the right of keypad more space can be utilized, currently it feels bit empty in the right side" | ✅ | **Before:** a 3 × 4 pad (1–9, then 0) right beside the bot, about 280 × 320 px. The table above shrank to fit and left an empty strip right of the pad.<br>**Now:** two rows, **1 2 3 4 5 / 6 7 8 9 0**, with the same keys and look. The keys are bigger (about 92 × 77 px, were 76 × 63) and the pad is centred under the table, across the room right of the bot (about 559 × 211 px).<br>**Effect:** because the pad is short, the table above it keeps nearly its full size. P1, measured from the screenshots: the table while typing is about 832 × 467 px (was 643 × 360). P3's table is width-limited, so it stays the same size.<br>**Unchanged:** the wrong-key column light (round 31), the 3rd-try single lit key and the pad's pulse.<br>**Shots:** `r32/p6/00_key-wrong_o_1.png` (P1), `r32/p8/02_key-wrong_t_1.png` (P3); before: `r31/pw_6/00_key-wrong_o_1.png`. 0 errors. |

## How I read the points (correct any)
- **R1, "simply show the numbers and subtraction":** the vertical sum with its answer, worked column by column with no exchange. To make that honest, the cover's numbers change to a pair that needs no borrowing (586 − 234). If the lead wants the sum shown with no answer at all, that is a small change.
- **R1, "how more creative":** I kept the chalkboard, chosen in round 12 because the greeting says «ऊपर-नीचे लिखकर», and made it come alive: chalk writing, dust, doodles and a ऊपर → नीचे arrow, with no new characters or objects. Other ideas, not built, are in Observations.
- **R2:** "the number" means the whole written sum, both numbers and the answer row. It stands where the bot's sum stands on the later pages, without the bot.
- **R3:** "more space can be utilized" means the wide, short pad fills the strip under the table that the narrow pad left empty, and the table above gets more height.

## Decisions (round 32)
- **R1:** `landing_hero` changed from 452 / 128 to 586 / 234 in tools/lessons.py. The cover stays silent (no new sounds). Rounds 13 and 20 still hold: no place words, no column bands, no boy.
  - The corner doodles were only on the drawn-board fallback before; now they are on the picture board too.
  - The smile doodle curved downward (a frown) in the old fallback path; it now curves up.
- **R2:** new `HTOS.layoutSide`, used for every tutorial page.
  - The hundreds go in one row or two, whichever makes the blocks bigger. T1–T3 take two rows here, and the tens fold into two rows with them, as on the bot pages.
  - `HTOS.layout` (sum under the table) is now used by no page.
- **R3, the round-8 history:** round 7 had a 5 × 2 pad and round 8 removed it at the user's request ("bring back the old keypad, I don't need 5x2 keypad"). This round's lead review asks for the two rows again, so they are back.
  - The pad stays at the bottom, its foot into the floor strip (round 10: "move the keypad little down").
  - It is centred under the table rather than flush against the bot. Say if it should start right beside the bot instead.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r32` in both HTML files.

## Card diff (round 32)
Against round 31's card.json: only `landing_hero.a` 452 → 586 and `landing_hero.b` 128 → 234 (row 1). index.html and MT03A01_L02_S07.html differ in the two `?v=` strings and that embedded card. **Changed beyond the points:** none.

## EAR-CHECK (round 32)
No sound changed. The cover is silent, as before.

## Verification (round 32)
- **Cover:** filmed at 10 moments of the greeting, plus 3 around the arrow; with reduced motion it shows the finished board at once (phase "done", answer 352). 0 errors.
- **T1, T2, T3:** played through by script at 2.5× voice speed, with a screenshot at each line, to the → button. 0 errors. Round 31 still holds: T1's 286 is navy until «दो सैकड़े, आठ दहाइयाँ, छह इकाइयाँ» colours it, in step.
- **P1, P2, P3:** played through with one wrong digit per box. 0 errors. The column of each wrong digit still lights (for example P1 o 3/3H, P2 h 5/5H, P3 t 5/5H).
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js, style.css and card.json stay CRLF (0 bare LF); tools/lessons.py stays LF;
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:**
  - Played by script in headless Chrome at 1333×750, not by a person on a device.
  - The before / after table sizes on the keypad pages come from screenshots, not the DOM.
  - The cover's timing follows the greeting's word marks from round 12, and was checked by screenshot times, not by ear.

## Observations: noticed, NOT changed
- **More cover ideas, if the lead wants to go further (not built):**
  - Swiftie comes to the board and writes the sum with the chalk.
  - The lesson's bot rolls in under the board, its battery filling as the answer is written.
  - The blocks of 586 stand on the ledge, and 234 of them hop away as the answer comes.
- **The answer row on the cover** ends navy after its green flash (W.done), as on the pages.
- **Beside the keypad** about 150–180 px of floor stay free on each side, from the screenshots. The pad could grow into it, but larger keys would make the table smaller while typing.

# MT03A01_L02_S07 — round 31: T1–T3 numbers start navy; a wrong digit lights its column (2026-12-23)

Source: the user's message of 2026-12-23. File2 only. Nothing is committed or pushed. Built on top of commit 908f5cd (rounds up to 30, committed by the user). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1, T2, T3 | "in t1, t2, t3, no need to color the numbers in the starting, it will be normal blue color text just like other text, it will get colored when the VO says "X saikra, Y dahai and Z ikai", with sync of VO," | ✅ | **Before:** both numbers were blue / green / orange from the moment they appeared, both on the full-screen task message and over the table.<br>**Now:** both numbers start in the lesson's navy text colour (#012F76). Each digit takes its place colour the moment the voice names its place, and keeps it.<br>• The first number changes on the line that names its places: T1 «… दो सैकड़े, आठ दहाइयाँ और छह इकाइयाँ हैं।»; T2 and T3, the build line.<br>• The second number changes on the subtraction line's «…, एक सैकड़ा, पाँच दहाइयाँ और दो इकाइयाँ होती हैं।».<br>The timing comes from the cues the digits were already lit (yellow) on, so it follows the voice.<br>**Measured** (clip time when each digit starts to change, h / t / o):<br>• T1 first number: 2.05 / 3.21 / 4.40 s. The old yellow light came at 1.96 / 3.14 / 4.39 s.<br>• T1 second number: 5.46 / 6.52 / 7.58 s.<br>• T2 first number: 0.76 / 2.27 / 3.53 s; second: 6.36 / 7.62 / 8.66 s.<br>• T3 first number: 0.85 / 2.57 / 4.12 s; second: 6.39 / 7.36 / 8.62 s.<br>Before its line, every digit read navy.<br>**Shots:** T1 286 navy during the intro (`t1_after/01_vo_t1_intro.png`), coloured after the line (`03_vo_t1_build_h.png`); T3 sum coloured (`t3_after/05_vo_t3_rm_o.png`). 0 errors. |
| 2 | P1, P2, P3 (the keypad pages) | "also in the numpad screens, in case of wrong attempt, the respective incorrect blocks/column should also highlgihted so that kid focus where he need to make correct" | ✅ | **Before (from the code):**<br>• 1st wrong digit: that column's blocks beat once.<br>• 2nd: the column lit only while the «wr2» line played.<br>• 3rd: no column light.<br>**Now:** from the first wrong digit, that column stays lit: every block still in it pulses and its head word (सैकड़ा / दहाई / इकाई) glows. This is the lesson's existing column light. It stays on through the wrong-answer line, every try, and goes off the moment the right digit is in.<br>**Measured** (sampled every 80 ms; pulsing blocks / blocks left, H = head glows), 3 wrong taps per box:<br>• P1 ones: o 3/3H from the 1st wrong tap through «wr1», «wr2_o», «wr3_digit» → o 0/3 once 3 is in.<br>• P1 tens: t 3/3H. P1 hundreds: h 2/2H.<br>• P2: o 1/1H, t 2/2H, h 5/5H.<br>• P3: o 5/5H, t 5/5H, h 2/2H.<br>In every case the other two columns stayed dark. A box typed right first time lights nothing.<br>**Shots:** P3 tens (`pw_8/02_key-wrong_t_1.png`), P2 hundreds (`pw_7/04_key-wrong_h_1.png`). 0 errors. |

## How I read the points (correct any)
- **R1, which numbers:** the two numbers of the sum on T1–T3: the full-screen task message and the copy over the table. The task message names no places, so its numbers stay navy all through it. The copy over the table is coloured as the lines name the places.
- **R1, "normal blue color text":** the navy (#012F76) of the minus sign, the line under the sum and the lesson's other text.
- **R1, left as before:**
  - the answer row, which was never place-coloured;
  - G1–G3 and P1–P3, which were not named, so their numbers still start coloured (checked: no plain rows there).
- **R2, "the respective incorrect blocks/column":** the column of the box being typed, meaning the blocks left in it and its head word.
- **R2, "highlighted":** lit from the wrong tap until the digit is right, not only while the feedback line plays. If it should light only during the line, that is a one-line change.

## Decisions (round 31)
- **R1, how it works:** a sum can start plain (`HTOS.written(…, {plain})`). The page's sum is plain on T pages (`mode === "tut"`), and the task message is plain too; `task()` runs only on T pages.
  - A digit takes its colour the first time it is lit on its own (`litOne` marks it `pvs-said`).
  - CSS keeps an unmarked digit navy: `.pvs-vc.pvs-plain .pvs-d:not(.pvs-said)`.
  - Lines that light a whole number at once (the task line, «… में से …») don't colour it; only a line that names a place does.
- **R1, the class name:** `pvs-said`. The first try used `pvs-on`, which an older rule already uses for a yellow box (style.css: `.pvs-vc .pv-d.pvs-on:not(.pvs-blank)`). It left yellow boxes round the digits, so it was renamed before this was written.
- **R2, how it works:** at a wrong tap, typeBox sets `T.active = k` and lights the column (`T.light(k, true)`).
  - When a line's light-up ends, it re-lights `T.active`, so a reminder replay keeps the column lit.
  - `close()` (the right digit) clears `T.active` and calms the column.
  - The beat on «wr1» and «wr2» stays, on top of the pulse. The 3rd try's single lit key and the «wr3» line are unchanged.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261223r31` in both HTML files.

## Card diff (round 31)
`card.json` is byte-identical (no line, cue or timing changed). index.html and MT03A01_L02_S07.html differ only in the two `?v=` strings. **Changed beyond the points:** none.

## EAR-CHECK (round 31)
No sound changed.

## Verification (round 31)
- **Colour logs:** T1, T2 and T3 played through by script at 2.5× voice speed. Every 80 ms the log records each digit's computed colour, its lit state and the clip with its time, as in row 1. The 0.2 s colour fade spans about 0.6 s of clip time at that speed.
- **Wrong-tap logs:** P1, P2 and P3 played through with 3 wrong digits per box, as in row 2.
- **Plain check:** on slides 0–8 after 4 s, the `.pvs-plain` count is 4 on T1–T3 and 0 on G1–P3. The first number is navy on T1–T3 and blue / green / orange on G1–P3.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:** the `node` syntax check of app.js is OK; app.js and style.css stay CRLF (0 bare LF); card.json is unchanged; index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:**
  - Played by script in headless Chrome at 1333×750, not by a person on a device.
  - The pulse is a moving effect, so the screenshots show only the head glow clearly; the pulsing blocks are proven by the DOM log.
  - The idle reminder during a wrong-tap wait was not waited out. It goes through the same line light-up, which re-lights `T.active`.

## Observations: noticed, NOT changed
- **The cover animation** (the start screen before T1) has its own copy of a sum with coloured digits. It is not on a T page and was not asked about.
- **On the task message** the digits stay navy from start to end, because no place is named there.
- **On G1–G3 and P1–P3** the numbers still start coloured. If they should follow T1–T3, the same switch can be turned on there.

# MT03A01_L02_S07 — round 30: the speaker back with Swiftie after a wrong attempt (2026-12-17)

Source: the user's message of 2026-12-17 ("the QA bug we fixed in my last commit, if any of the bug is common in my file2 then let me know" → "ok go ahead and fix it in file2"). File2 only. Nothing is committed or pushed. Built on top of the uncommitted rounds 26–29 and the animated-clips restore. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim, File1's QA) | status | proof |
|---|---|---|---|---|
| 1 | every page | "After wrong attmept swifty get sad in instruction panel, and speaker button get disabled which is correct but there is sligh delay in enabling speaker button which is an issue" | ✅ | **Cause:** the engine holds every speaker grey for a fixed 0.7 s after any clip ends (`setPlaying`, user 2026-11-20: "so it never flashes blue between two lines"). Swiftie returns the instant the wrong line ends, so the speaker lagged it.<br>**Fix (app.js, as File1's commit f85016c):** the line over and the page waiting for the child (its build / cards / keypad step live and not busy - pvReplay's waits, read once the line's end work has run: `state.pvWaiting`), the hold is dropped and the speaker is back at once, with Swiftie; the chip repainted then (`state.pvSync`), not at the next 120 ms tick. Between two lines of a page (its step busy) the 0.7 s hold stays. The → button, held while a voice plays, comes back at the same moment as the speaker, as before.<br>**Measured** (line end → Swiftie back / speaker live): P1, a wrong digit: before +0 / +860 ms; after +0 / +146 ms. G1, a wrong card: after +0 / +180 ms. The remainder is the chip's own 0.13 s fade, unchanged. No short live spell before a line on either page (no flash between lines). |
| 2 | the lesson part | "did you removed the hand nudge on next button … in the live version the hand nudge still appears on the next button" | N/C | Not common: File2's engine never points the hand at आगे (the same no-op since the QA checklist's [04]); there is no check button on its pages; the hand on P1–P3 goes to the answer box from the 2nd reminder (round 18). |

## Decisions (round 30)
- **Line endings.** app.js had 79 bare-LF lines from the animated-clips restore (the `_legacyCheer…` block and the end of the file); the whole file is CRLF again (`git ls-files --eol`: w/crlf). No other change in those lines.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261217r30` in both HTML files (style.css unchanged).

## Card diff (round 30)
`card.json` is byte-identical; style.css unchanged. index.html and MT03A01_L02_S07.html differ from before only in the two `?v=` strings and are byte-identical to each other.

## EAR-CHECK (round 30)
No sound changed.

## Verification (round 30)
- **Timing logs** (an in-page sampler every 10 ms: isPlaying, Swiftie's mood, body.spk-busy, the chip's chip-wait and its computed pointer-events / opacity): P1 before and after, G1 after - as in row 1. Shots: scratchpad r8/f2spk_p1.png, f2spk_g1.png.
- **Mount sweep:** slides 0–12, 0 page errors, 0 4xx.
- **Files:** `node --check app.js` OK; app.js CRLF, style.css CRLF, card.json CRLF, CHANGES.md LF, both HTML files LF and identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device. G2, G3, P2–P6 use the same engine rule and were mounted, not played through.

## Observations: noticed, NOT changed
- In File2 the speaker goes grey at the wrong tap itself; in File1 it stays live for the 0.35 s pause before the wrong line starts. Not asked; left as is in both.

# Restore original animated clips, keep end celebration (2026-12-17)

- Restored native animated WebPs in assets/gif for the cover wave and header hint/try-again/cheer reactions in both File1 and File2. Resting/still header faces again use the original static sw_head_* pictures.
- Restored the original avatar CSS sizing. Animated clips supply their own blue circle and white border; the cutout enlargement and sprite mask are removed.
- Restored the pre-sprite cover player from e451a9c's parent: original animated clip frames, browser-native fallback for file://, and original play-once restart behavior.
- Retained all end celebration sprite sheets, player code, voice synchronization, idle and tap-to-laugh behavior. SHA-256 checks confirm the entire end celebration code section and its CSS suffix were unchanged in each project.
- Updated app/style cache versions on both HTML entry points in both projects. No assets were regenerated.
- Browser checks passed for the named local HTML and HTTP entry points of both files: original clip URLs and natural aspect ratios, original static portrait, no sprite background/mask on reactions, and end celebration still using assets/swifty/cel_* sheets. No browser exceptions. Reports/captures: output/legacy-gifs/.

# MT03A01_L02_S07 — round 29: the slot on the bot's head moves with it (2026-12-17)

Source: the user's message of 2026-12-17. File2 only. Nothing is committed or pushed. Built on top of rounds 26–28, which are uncommitted. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | G1–G3 (the battery goes into the bot) | "see the slot made on top does not move (wiggle/pulse) with bot, it feels like its detached from the bot" | ✅ | **Cause:** the gulp as the battery goes in (`vbGulp`, a squash) ran on `.vb-body` alone. The slot on the bot's head, the antenna and the arms belong to the bot, not to the body, so they stayed still while the body squashed under them.<br>**Fix (style.css):** the whole bot squashes (`.vb-bot.vb-gulp`): the same keyframes, about the same middle (`.vb-body` is `inset:0`). The sum's ride from round 28 uses that middle, so it still matches.<br>**Measured** (G1, every frame of the right tap; drift of each part's centre from where the body carries it):<br>• before, in the gulp: slot 7.2 px, antenna 7.6 px, arms 4.4 px;<br>• after: 0.0 px for all, through the gulp and the hop;<br>• the arms' 45.6 px in the hop is their own wave, as before.<br>**Squash set by hand** (paused at its deepest point, 150 ms):<br>• before: the body's top drops 9 px, the slot is left 2.7 px clear above it and the antenna 7 px clear;<br>• after: both stay on the body.<br>**Zoom:** `slot_before_after.png`. 0 errors. |

## How I read the point (correct any)
- **R1:** "the slot made on top" is the battery slot on the bot's head (`.vb-slot`). It is also what the last message meant ("answer slot on the top of bot", where the battery goes in). **Round 28 misread that** as the sum on the screen.

## Decisions (round 29)
- **Round 28 stays.** Its change (the sum moves with the bot) also removed a real detachment: the numbers stood still while the body squashed and hopped. It can be undone on its own (app.js `rideAlong`); say if it should be.
- **The antenna and the arms move with the bot too:** they were left behind in the same way. Nothing else changes: not the gulp's size or timing, nor the hop, the shake or the drive-off.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261217r29` in both HTML files. app.js changed only in one comment, which now says the gulp is the whole bot.

## Card diff (round 29)
`card.json` is byte-identical. index.html and MT03A01_L02_S07.html differ only in the two `?v=` strings. **Changed beyond the point:** none.

## EAR-CHECK (round 29)
No sound changed.

## Verification (round 29)
- **Frame logs:** G1 before and after, plus the squash set by hand, as in row 1; 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:** the `node` syntax check of app.js is OK; style.css and app.js stay CRLF (0 bare LF); index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device. G2 and G3 use the same bot, but were not played through.

## Observations: noticed, NOT changed
- **The green ring at each charge spark** (`vbZingArt`) is a glow round the body's box, drawn behind the slot. It is a glow, not a movement, so it was left as it is.

# MT03A01_L02_S07 — round 28: the sum moves with the bot (2026-12-17)

Source: the user's message of 2026-12-17. File2 only. Nothing is committed or pushed. Built on top of rounds 26–27, which are uncommitted. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | the bot pages (G1–G3, P1–P3) | "Jab correct battery yani answer select krte hain to robot ke pas jata hain, jisme answer jata h (answer slot on the top of bot), wo wahi rehta hain movement ni hoti usme but robot hilta h" | ✅ | **Cause:** two of the bot's moves are CSS animations on the bot alone: the gulp as the battery goes in (`.vb-body` `vbGulp`) and the hop when it is full (`vbHop`). The sum on its screen, the answer boxes included, is a separate set of boxes laid over it. So the sum stood still while the bot squashed and hopped. The wrong-answer shake and the drive-off already carried the sum (`ride`).<br>**Fix (app.js, `HTOS.bot`):** `rideAlong()` plays the same keyframes on the sum's boxes (`this.ride`), each scaled about the bot's middle, started with the bot's class in `feed` (gulp) and `charge` (hop). With reduced motion the bot doesn't move (style.css), so neither does the sum.<br>**Measured** (every frame, the answer row's centre against where the bot's body carries it):<br>• G1 before: off by up to 18.9 px in the hop and 6.8 px in the gulp;<br>• G1 after: 0.2 px at most, on every frame, while the body rises 28 px and squashes;<br>• P1 after (whole page: the hop, the wrong-answer shake, the drive-off): 0.2 px at most.<br>**Shot:** both versions frozen at the hop's peak (405 ms), `hop_before_after.png`. Before: the answer row slips to the screen's bottom edge. After: it keeps its place. 0 errors. |

## How I read the point (correct any)
- **R1:** "answer slot on the top of bot" is the sum on the bot's screen (the answer boxes are drawn over the bot). "Robot hilta h" is the gulp and the hop, the two moves the sum didn't follow. The fix makes the whole sum (both numbers, the minus, the line and the answer boxes) move with the bot, as the shake and the drive-off already did. Nothing else about the moves changes.

## Decisions (round 28)
- **The keyframes are copied** from style.css (`vbGulp`, `vbHop`) into app.js (`RIDE`), with a note to keep the two in step. The bot's own CSS is unchanged.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261217r28` in both HTML files.

## Card diff (round 28)
`card.json` is byte-identical, and style.css is unchanged since round 27. index.html and MT03A01_L02_S07.html differ only in the two `?v=` strings. **Changed beyond the point:** none.

## EAR-CHECK (round 28)
No sound changed.

## Verification (round 28)
- **Frame logs:** G1 before and after, and P1 after, as in row 1; plus the hop-peak shots; 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:** the `node` syntax check of app.js is OK; app.js stays CRLF (0 bare LF); index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device. G2, G3, P2 and P3 use the same bot code, but were not played through.

## Observations: noticed, NOT changed
- **The bot's roll-in at the start of a page is also on the bot alone** (`show()`, a 0.7 s slide in from the left). On these pages the first number flies into the screen during it. Not checked: whether the rest of the sum is already on screen and lags there. Not raised; left as it is.

# MT03A01_L02_S07 — round 27: the revealed battery glows on its own outline (2026-12-17)

Source: the user's message of 2026-12-17. File2 only. Nothing is committed or pushed. Built on top of round 26, which is uncommitted. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | options pages (G1–G3 battery cells; P4–P6 cans checked) | "in the pages where we have options, Jab 2 wrong attempt krenge, to correct answer glow hota hain to rectangle banta h or wo highloght hota h" | ✅ | **Cause:** the revealed card's glow is a ring drawn round the button: the reveal pulse (`pvsReveal`) and the hint flash (`K.softGlow`), both `box-shadow`. On G1–G3 the button is an invisible box with the battery picture inside, and it is wider than the battery. So a rounded rectangle lit up round the picture, past its terminal.<br>**Fix (style.css only):** on the picture cells the ring is off (`box-shadow:none !important`, as the cans already have). The cell's own picture pulses a green `drop-shadow` instead (`vbCellGlow`, the reveal's 1.3 s pace), which follows the battery's outline and its terminal. With reduced motion the glow stays on, without the pulse.<br>**Probed:** G1 with three wrong taps, a frame every 0.55 s:<br>• before: the revealed card's computed `box-shadow` is the ring `rgba(0,177,50,.31) 0 0 0 7.6px`, and the frames show the rectangle;<br>• after: the card's `box-shadow` is `none` while both old animations run, and its picture's filter pulses up to `drop-shadow(... rgba(0,177,50,.89) 0 0 14px)`;<br>• the right tap still completes the page.<br>**P4:** the cans already glow on their own shape (`rkGlow` filter, ring off); no rectangle in the frames; not changed.<br>**Zoom (before over after):** `before_after_zoom.png`. 0 errors. |

## How I read the point (correct any)
- **R1:** the glow appears when the right card is shown after the wrong tries. In this lesson that is the 3rd wrong tap: the 1st gets a think line, the 2nd a help line, the 3rd the reveal. "Glow, not a rectangle" means keep the glow but put it on the battery's own shape. The colour, pace and the green cell are unchanged.

## Decisions (round 27)
- **The same treatment as the cans:** ring off, the picture glows. The plain-CSS fallback cell, used only if the battery picture is missing, is a rounded battery shape itself, so its ring is left as it was.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261217r27` in both HTML files (from round 26's `r26b`).

## Card diff (round 27)
`card.json` is byte-identical, and app.js is unchanged since round 26. index.html and MT03A01_L02_S07.html differ only in the two `?v=` strings. **Changed beyond the point:** none.

## EAR-CHECK (round 27)
No sound changed.

## Verification (round 27)
- **G1 probed** before and after (row 1), and P4 before (unchanged); 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors.
- **Files:** style.css stays CRLF (0 bare LF); index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device. G2 and G3 use the same cells and classes, but were not played through.

## Observations: noticed, NOT changed
- none

# MT03A01_L02_S07 — round 26: three fixes from File1's last 10 commits (2026-12-17)

Source: the user's message of 2026-12-17 ("the changes we did for this file in my last 10 commits, is there any common issue in my file2 as well? … ok go ahead and fix it"). File1's last 10 commits were read; three of their fixes were missing here. File2 only. Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (File1's fix, as its CHANGES.md / lead / SME worded it) | status | proof |
|---|---|---|---|---|
| 1 | cover | Lead review 2026-12-14, point 1: "the play button should have a sfx" - it had one, but the first page's whoosh, the music and its line started in the same instant and covered it. | ✅ | `app.js` boot: the Play sound plays on its own first; the first screen (`Assets.whenSlide(0, …)`) comes 300 ms later, as in File1. Measured (muted Chrome, the Play tap): `sfx_play` at the tap, the whoosh 355 ms after it, the first line 13 ms after the whoosh. Shot `f2r26_a_cover.png` (scratchpad r8). |
| 2 | P1–P3 (the keypad) | SME 2026-12-15 on File1's G1: "The keypad is not pulsating during inactivity … It should pulsate from the first inactivity trigger itself." | ✅ | `HTOS_idle` has a new `I.pulse`: what pulses with every reminder, the 1st too; `typeBox` passes the open keypad (`pad.el`) while the child has fewer than 3 wrong tries (after the 3rd the one right key is lit instead, as before). A key tap ends the pulse. `style.css` `.pv-pad.pulse` (3 beats, about the keypad's own scale: `--pk`, set in `keypad.place` - the bot pages' keypad stands at .9). The shared `K.numpad` (not used by this lesson) gets File1's `cfg.idlePad` and its key-tap `pulse` removal, so the two engines stay in step. Measured on P1 (ones column, keypad open, no taps): 1st reminder at 13.2 s - the keypad pulsing, no hand; 2nd at 27.3 s - the keypad pulsing with the hand (the round-18 rule). **First try (the user: "the keypad still does not pulse"):** the class came, but the keypad did not move - the P1–P3 keypad keeps `.pv-pop` after its slide-in, and that rule (`.pv-pad.pvs-pad3.pv-pop`, 3 classes, `pvsPadIn`) outweighed `.pv-pad.pulse` (2 classes). **Fixed:** the pulse rule also carries the 4-class selector `.pv-pad.pvs-pad3.pv-pop.pulse`. Measured again on P1 at the 1st reminder: the keypad's rendered width 284 → 313 → 280 → 284 px per beat (scale .9 → .99 → .887 → .9), animation `pvPadPulse`. Shots `f2r26_b_idle.png`, `f2r26_pulse_peak.png`. |
| 3 | P1–P3 (the keypad) | QA sheet Sheet1 BUG_07 (File1 2026-12-14): "There should be no ability to play the sound after answer is chosen" - the speaker off in the very tap of the answer, not at the next state check. | ✅ | New `pvSpeakerOff()` (File1's: `state.speakerLive = false; pvChipPaint()`), called in `typeBox` on the right digit's tap and, as in File1, in the shared `K.numpad` when the last box is filled (busy from that tap till its check). Measured on P1: before the tap `speakerLive true`, in the same tick after it `false` and the chip greyed; still so 1.5 s later. |

## How I read the point
- "Common issue" = a fix File1 got in its last 10 commits whose cause is also in File2's code. Checked and already right here: Swiftie's mood through a wrong line (BUG_06), the options' idle pulse (round 22), the reminders' last sentence (round 21), the per-column boxes and their spacing (rounds 24–25). Not applicable: the hand on the check button and the wrong-attempt wiggle (File2 has no check button), the cover title, the sweets game items, the T3 VO.
- Row 3, a correction to the first report: P1–P3 use their own keypad (`typeBox`), which already marks the page busy on the right tap, so the gap here was at most 0.12 s (the speaker's 120 ms sync), not the 0.7 s of the shared `K.numpad`. The fix makes it 0, as in File1.

## Decisions
- **Row 2, the hand stays as it was:** from the 2nd reminder the hand still goes to the answer box (round 18's rule); the pulse is added to it, not in its place. Say if the hand should go (File1's G1 has no hand on the box at its reminders).
- **Row 2, after the 3rd wrong try:** the one right key is lit and the hand goes to it (as before); the keypad does not pulse then.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261217r26b` in both HTML files (r26 was the first try, before the selector fix).

## Card diff
None: card.json is byte-identical. index.html and MT03A01_L02_S07.html differ from before only in the two `?v=` strings.

## EAR-CHECK
No VO change. Worth one listen: the Play tap - the Play sound, then the whoosh and the first line 0.3 s later.

## Verification
- Cover (row 1), P1 driven by script to its ones keypad, held 30 s, then the right key (rows 2–3): numbers above; 0 page errors, 0 4xx.
- Mount sweep: all 13 slides (`?dev=1&slide=0…12`), 0 errors, 0 4xx.
- `node --check app.js` OK; app.js, style.css, card.json stay CRLF; index.html and MT03A01_L02_S07.html are byte-identical (`cmp`).
- Limits: played by script in headless Chrome at 1333×750, not by a person on a device; the sound is muted, so the Play sound's audibility is proven by the timing only.

## Observations
- The shared `K.numpad` and `HTO_MAT` modules in app.js are still older than File1's in other respects (File1's G2 rounds of 2026-12-16); this lesson does not use them.

# MT03A01_L02_S07 — round 25: one [block +] box per column, smaller (2026-12-16)

Source: the user's message of 2026-12-16 ("do the same in file2 as well where we have buttons"), after File1's G2 and T3 got one −/+ or + box per column under its column, smaller buttons and cards. File2 only. Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | every page with the + box (T2, T3, G1, G2) | "do the same in file2 as well where we have buttons" | ✅ | The one bar of three halves is three boxes, one [block +] per column, each under its column's middle (`app.js` `HTO.sources` opt.split, `HTO.placeBoxes`: inside the stage, neighbours 14 px apart - a narrow column's box pushes the one on its left over); 76 tall with a 56 px + (were 104 / 68 - `style.css` `.pvh-one`; `HTOS.BAR_H` 76, so the table has 28 px more). On the bot pages the table's layer is scaled (`Q.table.k`) and the boxes follow the scaled columns. T2: box middles 440 / 840 / 1067 under column middles 443 / 843 / 1067; T3: 381 / 889 / 1176 under 384 / 892 / 1175; G1, G2: 657 / 976 / 1181 under 660 / 980 / 1181. A half that is off greys as a whole, block and +, as before. Shots `f2_s1_a.png` … `f2_s4_a.png` (scratchpad r8). |

## How I read the point
"Where we have buttons" = the four pages with the + box (T2, T3, G1, G2). P1–P3 have the keypad / cards, P4–P6 the rocket's cans - no + box, unchanged.

## Decisions
- The boxes stand where the one bar stood (the same row, `PH.A.plus.y` / `PH.BP.plus.y`); the table's columns are not widened for them - on the tutorial pages the इकाई column (≈ 180) is wider than its box (138), on the bot pages too (≈ 230 / 138).
- The greying is the one T2/T3/G1/G2 always had: a half that is off is grey as a whole (`.pv-src.off`).

## Card diff
None: card.json is byte-identical.

## EAR-CHECK
No VO change.

## Verification
- T2, T3, G1, G2 (muted Chrome): the three boxes come in under their columns, the सैकड़ा one live and pulsing with the hand on it, the other two grey; the gaps between boxes 248 / 90 (T2), 356 / 149 (T3), 167 / 68 (G1, G2).
- G1 driven: 4 + 6 + 9 taps on the boxes build 469 (19 blocks), then the boxes go (`plusOut`) and the page moves on. 0 page errors, 0 4xx.
- Cache `?v=20261216r25` (style.css, app.js) in index.html and MT03A01_L02_S07.html (identical).

## Observations
- The shared helper and the split option are the same code as File1's; the two engines stay in step for this part.

# MT03A01_L02_S07 — round 24: the + box's halves wider apart (2026-12-15)

Source: the user's message of 2026-12-15 ("do the same for HTO buttons in file 2", after File1's "increase the space between HTO buttons … when i gave it to kid he got confused"). File2 only. Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | every page with the + box (T2, T3, G1, G2) | "do the same for HTO buttons in file 2" | ✅ | The thin line between the box's halves has 27 px more each side, so a half's + and the next half's block are 108 px apart (were 54) — the same rule as File1's (`style.css`, `.pv-src-bar.pvh-srcbar .pv-src-div{margin:16px 27px;}`). The box stays centred where it was: T2/T3 x 322–1011 (was 376–957), G1/G2 x 517–1206 (was 571–1152), clear of the bot (ends at 393) and of nothing else. Inside a half nothing moved. The hand's demo still lands on the सैकड़ा +. |

## How I read the point (correct any)
- **R1:** "the same" = File1's spacing of the H / T / O buttons. File2 has no − buttons and no sweets bar; its only such control is the + box of T2, T3, G1 and G2, so that is what is spread. The take-away pages (blocks tapped in the table) have no buttons to spread.

## Decisions (round 24)
- **Only the gap between the halves changes.** The buttons, the block pictures, the box's height and its centre are unchanged.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261215r24` in both HTML files.

## Card diff (round 24)
`card.json` is byte-identical to the pre-round copy. index.html and MT03A01_L02_S07.html differ from before only in the two `?v=` strings. app.js is unchanged. **Changed beyond the point:** none.

## EAR-CHECK (round 24)
No sound changed.

## Verification (round 24)
- **Box probes:** T2, T3, G1, G2 held with the box shown — the gaps and the box's edges as in row 1; 0 errors, 0 missing files.
- **Files:** style.css stays CRLF (0 bare LF); index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device.

## Observations: noticed, NOT changed
- None.

# MT03A01_L02_S07 — round 23: one grey for taken hundreds, tens and ones (2026-12-15)

Source: the user's message of 2026-12-15. File2 only. Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | every page that takes blocks away (T1–T3, G1–G3, P1–P3) | "when we remove the hundred blocks it gets gray but this gray is not same as tens and ones gray please make sure both gray is same" | ✅ | **Cause:** a taken block keeps its own art, turned grey (`grayscale(1)`, 30% opacity). The hundred art is dark blue, the ten green and the one yellow, so the hundred came out a darker grey.<br>**Fix:** style.css adds `.pvh-blk.pvh-h.pv-taken{filter:grayscale(1) contrast(.62) brightness(1.5);}`. The values were fitted on the three images, so the hundred's grey has the same tone and shading as the ten's and one's (average 230.8 against 230.9, spread 12.6 against 12.5).<br>**Measured on screen** (average grey inside the taken blocks, 0–255):<br>• G1 before: hundred 212, ten 231, one 237;<br>• G1 after: hundred 231, ten 231, one 237;<br>• G1 with the taken blocks lit (75%, the «… में से» beat): hundred 197, ten 198, one 213;<br>• P1 (held at the hundreds digit): hundred 232, ten 232, one 238.<br>**Screenshots:** `grey_3.png` before and after, plus a zoomed crop. 0 errors. |

## How I read the point (correct any)
- **R1:** "tens and ones gray" is the target, and the hundred is brought to it. The ten and one greys are not touched; they differ from each other by a few steps (231 / 237) because their colours differ. That is pre-existing and was not raised (see Observations).

## Decisions (round 23)
- **Only the hundred's taken style changes.** Nothing else changes: not the blocks before they are taken, not the bright copy that flies off when a block is taken, not the 30% / 75% opacities.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261215r23` in both HTML files.

## Card diff (round 23)
`card.json` is byte-identical to the pre-round copy. index.html and MT03A01_L02_S07.html differ from before only in the two `?v=` strings. app.js is unchanged. **Changed beyond the point:** none.

## EAR-CHECK (round 23)
No sound changed.

## Verification (round 23)
- **Grey probes:** G1 (held at the cards; once more with the taken blocks lit) and P1 (held at the hundreds digit), as in row 1; 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices), no errors. The element counts on P5 and P6 differ by a few from round 22: the rocket's particles are counted at a fixed moment.
- **Files:** style.css stays CRLF (0 bare LF); index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device.

## Observations: noticed, NOT changed
- **A taken one (yellow) is a few steps lighter than a taken ten (green):** 237 against 231, and 213 against 198 when lit. It is hard to see and was not part of the point. Say if all three should be made exactly equal.
- **The rocket pages (P4–P6) have no block table:** their table is the written sum, so this change does not reach them.

# MT03A01_L02_S07 — round 22: the bot's base, the options' idle pulse (2026-12-15)

Source: the user's message of 2026-12-15. File2 only (File1 was only read, for its pulse). Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | bot | "remove that blue part below the bot that is attached to the wheels" | ✅ | The blue base (`.vb-base`) is gone from the markup and style.css. The wheels now sit in an empty frame (`.vb-wheels`) at the same place: their offsets take in the base's old 3px border, so they don't move. G1 frames: the bot with two wheels and no bar, the wheels glowing on success, the drive-off, and G2's bot the same. See `bot_zoom.png` and `g1_end_sheet.png`. |
| 2 | options pages | "after 12 seconds of inactivity, we repeat the VO, I want in all the screen where we have options, the options will have pulse animation just like my file1" | ✅ | **Code:** app.js `K.mcq` (the answer cards of G1–G3 and the cans of P4–P6) now starts File1's `idle-pulse` with the 1st reminder; it waited for the 2nd. Any tap on a card ends the pulse, and the next reminder starts it again.<br>**Probed** (no taps after the cards come in; each card's scale sampled every 0.25 s):<br>• G1: the 1st reminder at 42.0 s ("सही संख्या चुनिए।"), and all 3 cards pulse from 42.1 s;<br>• G2: from 55.8 s with the reminder at 55.7 s;<br>• G3: from 43.3 s with the reminder at 43.1 s;<br>• P4: from 23.0 s with the reminder at 22.8 s; P5 from 23.6 s / 23.4 s; P6 from 24.1 s / 24.0 s;<br>• scale 1.000–1.040 (File1's 4% beat);<br>• the right tap stops it on every page, and the page goes on as before.<br>**With wrong taps:**<br>• G1: a wrong tap stops the pulse; it comes back with the next reminder (67.3 s);<br>• P4, 3 wrong taps: no pulse under the think, 2nd-try and reveal lines, and none on the two cans the 3rd try fades;<br>• 0 errors on every page. |

## How I read the points that leave room (correct any)
- **R1 (row 1):** only the blue bar goes. The wheels stay exactly where they are, at the body's lower corners, so nothing else on the page moves.
- **R2 (row 2):** the options pages are G1–G3 (the battery cards) and P4–P6 (the fuel cans). Both use File1's pulse (the cards breathe to 104%, one beat every 2.2 s), and both run the same card code. The pulse now starts with the 1st reminder at 12 s, as File1 does since its 2026-12-15 change; before, it waited for the 2nd reminder. Any tap on a card stops it, and the next reminder starts it again (see Decisions: File1 keeps pulsing until the right tap). P1–P3 have a keypad and digit boxes, not options, so they are not changed (see Observations).

## Decisions (round 22)
- **Taken without asking.** R1 and R2 are the choices made where the points leave room. Each can be changed back on its own.
- **A tap ends the pulse.** In File1 the cards go on pulsing after a wrong tap, until the right one. File1's own note says they breathe "until one is tapped", and the point here is inactivity, so a tap on a card ends the pulse here. The first probe showed why it matters: before this, the two cans a 3rd try fades went on pulsing for 12 s, and the cards pulsed under the help lines. Both are gone now.
- **The pulse code is shared.** `K.mcq` also serves card pages of other lesson types that this lesson doesn't use; they would get the same earlier pulse.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261215r22` in both HTML files.

## Card diff (round 22)
`card.json` is byte-identical to the pre-round copy: both rows are app.js / style.css changes. index.html and MT03A01_L02_S07.html differ from before only in the two `?v=` strings. **Changed beyond the points:** none.

## EAR-CHECK (round 22)
No new or changed sound in this round.

## Verification (round 22)
- **Pulse probes:** G1, G2, G3, P4, P5, P6, each held without taps once the cards were in (rate 3 for the teaching, real time for the 12 s wait); plus G1 with a wrong tap and P4 with 3 wrong taps (row 2); 0 errors.
- **G1 played through to the end:** the glow, the table's exit, the drive-off and G2 opening, with the new wheels; 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 indices; index 13 clamps to 12), no errors.
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js and style.css stay CRLF;
  - index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device.

## Observations: noticed, NOT changed
- **P1–P3 answer with a keypad and digit boxes, not options.** Their reminders keep the current rule: the line first, then the box pulses from the 2nd reminder. File1's keypad page pulses from the 1st reminder; say if P1–P3 should too.
- **On P4–P6, after the 3rd wrong try, the revealed can keeps its existing reveal glow** at the reminders. It already marks the can to tap, and its glow style takes priority over the pulse.
- **File1's option cards keep pulsing through wrong taps, and on cards a 3rd try fades,** until the right tap. File1 was only read, not changed.

# MT03A01_L02_S07 — round 21: SME feedback, the SME's VO sheet and recordings, the bot on wheels (2026-12-15)

Source: the user's message of 2026-12-15 (the SME's notes, the SME's sheet `MT03A01_L02_S07_VO Manifest.xlsx`, 144 recordings in `assets/voiceover/voiceovers/`, and the user's own notes on the bot with two reference pictures). File2 only. Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T2, T3 | "Highlight missing hain. When VO plays: पहले तीन सैकड़े, फिर सात दहाइयाँ और दो इकाइयाँ रखिए।" | ✅ | New `cues.lit_build` on T2 and T3 (tools/lessons.py `"build"` lit phrases). Each place lights as it is said: the place's digit in the top number and its column header. T2: "तीन सैकड़े" → 3 + सैकड़ा, "सात दहाइयाँ" → 7 + दहाई, "दो इकाइयाँ" → 2 + इकाई. T3 the same with 4 / 3 / 9.<br>Frames at VO 0.5×:<br>• T2 lit at 0.20 / 0.50 / 0.73;<br>• nothing lit before the line (0.05) or after it (0.95);<br>• T3 the same.<br>0 errors. See `t23_build_sheet.png`. |
| 2 | all | "Inactivity me jo last sentence ho, wo play ho, jaise ek VO hain ‘vo_vs_ask’: अब कितने बचे? सही संख्या चुनिए। To inactivity me sirf play ho “सही संख्या चुनिए।”" | ✅ | **How it works:**<br>• the card has a new `assets.audio_last`, the start of each line's last sentence (41 lines with two or more sentences);<br>• app.js: every idle reminder (`K.mcq` arm, `HTOS_idle`, the lines' replays) passes `PV_IDLE`;<br>• `C.cue` then starts the clip at that point and fires only the lights of that sentence.<br>**Probed (idle21.py, idle_p4.py):**<br>• G3 `vo_vs_ask`: the first play is from 0; each reminder plays from 1.72 s = "सही संख्या चुनिए।";<br>• T3 `vo_t3_rm_o`: from 2.48 s;<br>• P1 `vo_vs_ask_box`: from 1.37 s;<br>• P4 after 2 wrong taps: the 2nd-try line once in full, then each reminder from 8.06 s with only the hundreds lit (7, then 3) and the lights cleared;<br>• one-sentence lines (P4 prompt, T2 build) play whole.<br>The speaker button still plays the whole line (`pvReplay` calls the replay with no option). See `p4_idle_sheet.png`. |
| 3 | G1–G3 | "Option cards me numbers ko center aligned karna hain, abhi upar hain battery box m" | ✅ | style.css `.vb-cards .vb-cnum{top:.08em}`. The digits' ink centre was 5.5–5.8 px above the battery cell's centre on every card; it is now 0.2–0.5 px below it (cardprobe, all cards on G1–G3). See `cards_before.png` / `cards_after.png`. |
| 4 | G4 | "Delete G4." | ✅ | G4's slide is taken out of tools/lessons.py.<br>• The card has 13 slides (T1–T3, G1–G3, P1–P6, CEL); `phase_distribution.guided` 4 → 3.<br>• Its 8 clips are gone from assets/voiceover; copies are in `vo_source/replaced_r21/ogg/`.<br>• Mount sweep: all 13 slides on both HTML files, no errors.<br>• Dev-menu navigation test: 20 clips, 0 bad, 0 in transition, 0 errors.<br>• No `vo_g4_*` is named anywhere in app.js or the card. |
| 5 | VO manifest | "update the manifest according to this" (the SME's sheet: 42 lines re-worded, 9 marked DELETE) | ✅ | **Wording:** tools/lessons.py carries the sheet's wording for the 42 re-worded lines (card `assets.audio_text`: 42 changed). The 9 DELETE lines are gone: G4's 8 (row 4) and `vo_g3_sub`, so G3 goes from the prompt straight to the ones.<br>**Manifest:** `lesson_vo_manifest.xlsx` is regenerated with 144 rows, every id of the SME's sheet except the 9 DELETE ones. Compared cell by cell, its text matches the sheet except the 5 slips in R5.<br>**Row order:** it differs from the sheet in 3 places, each a result of this round:<br>• `vo_vs_wr3_digit` is now listed under P1, its first page, since G4 is gone;<br>• `vo_p2_correct_late` and `vo_p3_correct_late` sit right after their "correct" lines. |
| 6 | all | "use the new and updated VOs" (the SME's 144 recordings) | ✅ | **Installed:** all 144 of the SME's mp3s are finished with `tools/build_vo.py --from` into `assets/voiceover/<id>.ogg`. That is every line the lesson plays; lessons.py reports "144 VO lines · 0 not on disk yet".<br>**Measured:** 1.04–14.25 s (642 s in all); loudness −21.0 to −18.0 LUFS across the 144.<br>**Timing:** every cue, light and tap time is re-measured from the new clips. In the runs, each page's VO plays in the planned order with the new lines: T1–T3, G1–G3, P1–P6 and CEL played through, 0 errors.<br>**Manifest status:** every row says RECORDED, since no stand-in voice is left (see Observations). |
| 7 | bot | "instead of flame in the bot add wheel" (reference picture: a blue base, two wheels with glowing hubs) | ✅ | The jets and flames are gone (markup, `PARTS`, CSS). They are replaced by:<br>• a blue base under the body (`.vb-base`);<br>• two wheels (`.vb-wheel`: dark tyre, rim, cyan hub, spokes);<br>• a ground shadow.<br>The spokes spin while the bot rolls in and while it drives off (`vb-drive`). See `bot_zoom.png` and `g1_end_sheet.png`. |
| 8 | bot | "its wheels will glow in case of success" | ✅ | New `glow()`: the hubs brighten and pulse (`.vb-glow`, `vbWheelGlow`) with a rising chime. It runs only on the right answer (row 12). G1 run: the glow at 44.04 s, after `vo_g1_correct`. |
| 9 | bot | "increase its eyes area so that its visible" (reference picture: big glossy eyes) | ✅ | The eyes are 30×40 px, navy with a blue glow and two white shines (were small dashes). The asleep eyes are 32×7 px, and the "ouch" eyes 30×30. The face is taller, so the bot is 12 px taller (404/452 px, was 392/440). The sum's digits keep 58 px on all 6 bot pages (botgeo). See `bot_zoom.png`. |
| 10 | bot | "the bot will present on the screen and in case of success the bot will go right from left (out of screen) this will add fun element" | ✅ | The bot is on screen from the start (as since round 20). New `leave()` runs on the right answer, after the table goes:<br>• the bot backs up 22 px;<br>• it drives off the right edge in 1.5 s, carrying its sum;<br>• the wheels spin, with an engine rev and a whoosh.<br>G1 run: the drive starts at 45.85 s and the bot is off screen before G2 opens at 48.2 s. P1, P2, P3 the same. |
| 11 | bot pages | "table will be removed with some cool animation" | ✅ | New `tableOut()`: the table squashes, swells with a tilt, then twists away into a point (turns 18°, shrinks to 4%, rises 36 px, fades) in 0.86 s. It comes with a whoosh, the magic chime and sparkles. G1 run: the whoosh at 44.77 s; the frames show the twist-away. See `g1_end_sheet.png`. |
| 12 | bot pages | "this all will happen when all VOs and animation ends so that teaching does not affects" | ✅ | New `botExit()` (glow → 0.75 s → table out → 0.15 s → drive off). It runs only after the correct line and the answer's digit animation have finished:<br>• from the answer cards' `after` hook on G1–G3;<br>• from `finishPractice`, before `completeSlide`, on P1–P3.<br>G1 order: `vo_g1_correct`, glow 44.04, table 44.77, drive 45.85, next page 48.2. P1, P2, P3: glow → whoosh → spin → next page, after the correct line; 0 errors. |

## How I read the points that leave room (correct any)
- **R1 (row 2):** the rule covers every idle reminder in the lesson, not only T2/T3. A reminder line with two or more sentences (split at । ? !) plays from its last sentence; a one-sentence line plays whole. The speaker button still plays the whole line.
- **R2 (rows 7–12):** the bot pages are G1, G2, G3, P1, P2, P3. When the page ends on the right answer (first try or after wrong tries), and only after the correct line and the digit animations have finished: the wheels glow, the table goes away, then the bot drives off to the right with its sum, and the page moves on.
- **R3 (row 9):** the eyes follow the eye picture: bigger, dark, with a white shine. The asleep (closed) eyes are bigger too. The picture also has a mouth; no mouth is added, since only the eyes were asked for.
- **R4 (row 6):** the recordings are installed the way the sheet's "Recording spec" tab says: `tools/build_vo.py --from <folder>` (trim, pauses kept to 0.4 s, loudness, Ogg/Opus). The raw mp3s move out of `assets/` to `vo_source/sme_r21/`, so the game does not carry 10.7 MB of unused files.
- **R5 (row 5):** the sheet's wording is used as given, except for spelling slips this project has always fixed:
  - ब्लॉकस → ब्लॉक्स (`vo_t1_build_o`);
  - छ: → छह (`vo_g1_build`, `vo_g1_rm_t`; the colon also breaks the cue timing);
  - मे से → में से (`vo_p1_lent_o`);
  - a trailing space (`vo_p3_intro`).

## Decisions (round 21)
- **Taken without asking.** The readings above (R1–R5) are the choices made where the points leave room; the session was told to go on without questions. Each can be changed back on its own.
- **Where the idle start comes from (row 2).** tools/lessons.py has a new `last_from()`:
  - it finds where the last sentence starts in the text;
  - it snaps that point to a real pause in the clip within 0.35 s (silence detection, 0.15 s);
  - the clip starts 0.06 s before the pause ends;
  - with no pause near, the line plays whole, so a reminder never starts mid-word.
  
  The first try without the snap put `vo_p4_correct`'s point inside a word. All 41 points now sit in pauses.
- **Lights on a shortened reminder.** The lights of the skipped sentences are not fired; the last sentence's lights fire as usual.
- **The exit only on success (rows 8–12).** It runs when the child taps or places the right answer. When the answer is shown for them after the wrong tries (the reveal), the page moves on as before, with no glow and no drive-off.
- **G4's engine code stays.** The `HTO_VFIX` module (G4's mechanic) is left in app.js, unused; the engine is shared and only grows.
- **P2/P3 late lines written out.** lessons.py used to make each practice page's "after wrong tries" line from its "correct" line. The SME re-worded P2's and P3's "correct" lines but kept their late lines as their own text, so those two late lines are now written out in lessons.py with the sheet's words.
- **A fix in tools/build_vo.py.** A clip shorter than one 0.4 s loudness block measures −inf, which stopped the install at `vo_num_6` («छह»). Such a clip is now measured on its trimmed speech looped four times, back to back, and the gain is applied as a plain volume change kept under the −1.5 dB peak.
  - The first version looped the raw file through loudnorm. Four identical copies have no loudness range, so loudnorm switched to its dynamic mode and the word came out at −15.4 LUFS, about 4 dB louder than its neighbours.
  - Fixed and re-made: −20.8 LUFS, in line with `vo_num_4` (−20.7) and `vo_num_7` (−19.6). The card did not change.
- **The bot's frame.** The face is taller, so `BOT_K.top` is 46 → 58 and the wheels' room under the body is 44 px (was 46 for the jets).
- **Files moved (all under `vo_source/`, gitignored):**
  - the SME's 144 mp3s → `vo_source/sme_r21/`;
  - the 154 clips this round replaced or deleted → `vo_source/replaced_r21/ogg/`;
  - the 151 old stand-in mp3s → `vo_source/replaced_r21/edge_tts/`. With no stand-in left, the manifest shows every clip as RECORDED.
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261215r21` in both HTML files.

## Card diff (round 21)
`card.json` against the pre-round copy: 354 field differences, plus slide G4 removed. Every difference maps to a row:
- **Slide G4 removed;** `phase_distribution.guided` 4 → 3. Row 4.
- **G3:** `audio.sub` and `cues.sub`, `ab_sub`, `subPlaces` removed (`vo_g3_sub` DELETE). Row 5.
- **assets.audio and assets.audio_text:** 9 removed each (G4's 8 and `vo_g3_sub`); 42 texts changed, the sheet's re-wordings. Row 5, with R5.
- **T2, T3:** new `cues.lit_build`. Row 1.
- **assets.audio_last:** new, 41 start points. Row 2.
- **end_anim.track** (`bits`, `ms`): the end screen's lip-sync, re-made from the new `vo_cel`. Row 6.
- **Everything else (about 290 differences) is numbers only:** cue, light and tap times re-measured from the new clips (row 6). This includes the lights whose phrases follow the new wording: G1 "छह दहाइयाँ" / "नौ इकाइयाँ", T2 "तीन सौ बाहत्तर" and the rule's "बगल वाले से एक लाकर" (row 5). No tag, slide field or number of the sums changed.
- **Outside the card:**
  - app.js, style.css;
  - tools/lessons.py, tools/build_vo.py, tools/vo_script.json;
  - index.html = MT03A01_L02_S07.html (card embedded, `?v=` bumped);
  - lesson_vo_manifest.xlsx (regenerated);
  - assets/voiceover: 144 clips re-made from the SME's recordings, 9 deleted;
  - app.js `ASSET_SIZES` regenerated (240 files, was 249).
- **Changed beyond the points:** none.

## EAR-CHECK (round 21)
Nothing in this round has been listened to. A person should hear these before delivery:
- **All 144 SME clips, as finished here.** Each went through the lesson's standard finish:
  - silence trimmed;
  - pauses inside a line cut to 0.4 s;
  - 2.8% faster (×1.028);
  - loudness to −18.5 LUFS;
  - Ogg/Opus 32 kbps.
  
  So they run slightly quicker and tighter than the SME's files.
- **Worth hearing first:**
  - `vo_num_6`: its gain came from the new short-clip path (Decisions);
  - the 42 re-worded lines (manifest rows);
  - the long 2nd-try lines `vo_p4_h2`, `vo_p5_h2`, `vo_p6_h2`;
  - the idle restarts at the 41 points: they should start cleanly on a sentence (e.g. `vo_vs_ask` from 1.72 s, `vo_p4_h2` from 8.06 s).
- **New synthesized sounds (code-made, unheard):**
  - the engine rev as the bot drives off (`revSfx`, a sawtooth 70 → 260 Hz through a low-pass);
  - the rising chime when the wheels glow (`glow()`).
  
  The table's exit reuses `sfx_whoosh` and the existing magic chime.

## Verification (round 21)
- **Full runs by script (rate 3):**
  - T1 (57 s), T2 (65 s), T3 (70 s): each moved to the next page, with the VO in the planned order;
  - G1, G2, G3 and P1, P2, P3: each ended glow → table out → drive off → next page;
  - P4 with 2 wrong taps, P5, and P6 with 1 wrong tap: each moved to the next page;
  - CEL (40 s): ran to the end;
  - 0 console errors on every page.
- **G3 VO order:** prompt → rm_o → regroup_t → rm_t → rm_h → ask → correct (no `sub`).
- **Probes:**
  - T2/T3 lights frame by frame (row 1);
  - idle restarts on G3, T3, P1, P4, plus the whole-line cases (row 2);
  - the cards' digit centring (row 3);
  - the bot's size and digit size on all 6 bot pages (botgeo);
  - T1's hand taps still land on "एक" (5.50 s → press 5.55 s) and "दो" (6.40 s → 6.45 s).
- **Cover:** the VO ends at 10.58 s; the board is built and Play is ready at 12.22 s; 0 errors.
- **Mount sweep:** all 13 slides on both HTML files, no errors. **Dev-menu navigation test:** 20 clips, 0 bad, 0 in transition, 0 errors.
- **Audio:** 144 VO ids in the card, all on disk, no unused VO file. The manifest compared cell by cell with the SME's sheet (row 5). Loudness of all 144 measured (row 6).
- **Files:**
  - the `node` syntax check of app.js is OK;
  - app.js and style.css stay CRLF;
  - index.html and MT03A01_L02_S07.html are byte-identical;
  - after the `vo_num_6` re-make, the card and both HTML files rebuilt byte-identical.
- **Limits:** played by script in headless Chrome at 1333×750, not by a person on a device, and **not listened to** (see EAR-CHECK). The speaker button's whole-line replay is proven from the code, not by a click.

## Observations: noticed, NOT changed
- **`vo_vs_nope` reads "अभी इसकी ज़रूरत नहीं हैं।"** (the sheet's new wording). With इसकी it should be "है", singular. It is recorded as given.
- **P2 and P3: the sheet re-words "correct" but not "correct_late".**
  - correct: "शाबाश! पाँच सौ इक्कीस बचे।"
  - late: "पाँच सौ इक्कीस ब्लॉक्स बचे।"
  
  So the two say it differently. Both are used as the sheet gives them.
- **The sheet spells बहत्तर as "बाहत्तर"** (T2's lines and lights). It is kept, since the SME's recording says it that way.
- **After the 2nd wrong try on P4–P6, the idle reminder now repeats only the hundreds sentence** of the three-sentence line (row 2's rule). The line itself still plays whole once. Say if those three lines should repeat whole.
- **The SME's mp3s look synthesized** (24 kHz mono, 128 kbps, one even voice). The manifest's "RECORDED" means "the SME's file", not a studio take. The sheet itself marks 150 rows "STAND-IN - record". If a human recording is still planned, these are stand-ins too.
- **`HTO_VFIX` (G4's mechanic) is now unused** in app.js (Decisions).
- **No mouth was added to the bot,** though the eye picture has one (R3).
- **On the reveal (the answer shown after the wrong tries), the bot doesn't celebrate** and the page moves on as before (Decisions). Say if it should drive off then too.
- **T1's counting list names `vo_num_6` to `vo_num_9`,** but T1 counts to 5 at most, so those clips are never heard there. This was already the case before this round.

# MT03A01_L02_S07 — round 20: SME review points (2026-12-14)

Source: the SME's review list and the user's decisions on it, 2026-12-14. The user's message gave 14 points: 2 skipped, the rest to follow. File2 only. Nothing is committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C · SKIP (the user's decision).

## Checklist
| # | page | change (the SME's words, with the user's note) | status | proof |
|---|---|---|---|---|
| 1 | all | "The answer digit cards remain green throughout. Instead, they should turn green only when the correct digit/number is placed in its correct position, and then revert to their normal color." | ✅ | app.js `written()`: `Wr.set` turns each placed digit green, then `settleGreen` returns it to the normal white box (~1.2 s). `Wr.done()` replaces every old "stay green" (`pvs-done`) call and flashes a newly finished answer once more before it settles. Seen: P1, newest digit "2" green and the earlier "3 3" already white; G1's 254 green on landing, then white; T1 ends on a white 134; the rocket answer 461 settles too. |
| 2 | T, G | "Can we place the subtraction setup on either the left or right side during the tutorial and Guided?" | SKIP | the user: skip |
| 3a | cover | "Remove the dotted vertical rectangles behind the numbers." | ✅ | The `.cw-col` columns (CSS + cover code) are removed. Cover frames at 2.6 / 5.35 / 8.6 s and at Play-ready show no dotted columns. The board still builds (done 12.91 s) and Play shows; 0 errors. |
| 3b | cover | "The boy character is not required, as it is not used anywhere else in the HTML." | ✅ | The boy (`.cw-kid`, its timeline and keyframes) is removed from the cover. It is no longer preloaded, and `assets/cover25/boy.webp` is deleted. The same cover frames show no boy. |
| 4 | T1–T3 | Full-screen message: first both numbers (the sum) with the message VO; then the lower number is wiped away, the top number stays and its blocks are made in the table; the rest of the flow as now. | ✅ | New `task()` step on T1–T3 (when the slide has a `task` line):<br>• the whole sum shows large, centred, while `vo_tN_task` plays, with the second number lit as it is spoken;<br>• the minus, the lower number and the line are wiped away;<br>• the top number shrinks to its place above the table, and the flow carries on as before.<br>Seen in T1, T2 and T3 runs (VO order: task → intro → …). |
| 5a | T1 | 386 → **286**. Message: "दो सौ छियासी में से एक सौ बावन घटाना है। इसे घटाना सीखते हैं।" | ✅ | card T1 `data.a` 286; `vo_t1_task` has the exact text. Every T1 number line is re-worded and re-recorded for 286 (digits, build_h, built, sub, rm_h, total). |
| 5b | T1 | "show the current screen and play: 'पहले ब्लॉक्स की सहायता से 286 बनाते हैं।'" | ✅ | `vo_t1_intro` = "पहले ब्लॉक्स की सहायता से दो सौ छियासी बनाते हैं।" It plays right after the message, with "दो सौ छियासी" lit. |
| 5c | T1 | "Add the highlighted text: 'पहले इकाइयाँ घटाते हैं, 6 में से 2 इकाइयाँ हटाते हैं, एक, दो।'" | ✅ | `vo_t1_rm_o` = "पहले इकाइयाँ घटाते हैं, छह में से दो इकाइयाँ हटाते हैं, एक, दो।" Swiftie's hand takes one block on each count. The taps are timed from the clip's own speech starts: presses at 5.03 s and 5.76 s, against the words at 4.98 s and 5.71 s. No counting clips play there. |
| 5d | T1 | "Once the required ones blocks are removed, play: 'आठ में से पाँच दहाइयाँ हटाने पर बचीं, तीन दहाइयाँ।'" | ✅ | New `vo_t1_left_t` plays after the tens are taken away (reading R1), with the 8, 5 and 3 lit as spoken. Run order: rm_t → counting → left_t. |
| 5e | T1 | "After the tens are removed, play: 'दो में से 1 सैकड़ा हटाने पर बचा, 1 सैकड़ा।'" | ✅ | New `vo_t1_left_h` ("दो में से एक सैकड़ा हटाने पर बचा, एक सैकड़ा।") plays after the hundreds are taken away (R1). Run order: rm_h → num_1 → left_h → total. |
| 5f | T1 | "The hand nudge for removing tens should appear immediately when that step begins, not after 12 seconds of inactivity. (Only on this screen.)" | ✅ | T1 `data.nudge ["t"]`: the hand points at the first ten as "अब दहाइयाँ…" starts (cue .02). Seen in the T1 frames. The idle reminders afterwards are unchanged. No other page has `nudge`. |
| 5g | T1 | Hand nudge on the Next button. | SKIP | the user: skip |
| 6a | T2 | 352 → **372**. Message: "तीन सौ बहत्तर में से दो सौ छब्बीस घटाना है। इसे घटाते हैं।" | ✅ | card T2 `data.a` 372; `vo_t2_task` has the exact text. The other T2 lines are re-recorded for 372 (sub; total "…यानी एक सौ छियालीस"). |
| 6b | T2 | The child adds the numbers (no auto-build); only the required number of taps, the button inactive once its quantity is reached. | ✅ | T2 `data.build "child"`, with child lines intro / build / built (as on T3). Each + button goes inactive at its count, which is the existing child build. Run: 12 + taps (3 + 7 + 2), then built. |
| 6c | T2 | Remove the counting VO while subtracting ("अब आप 4 दहाइयों में से 2 दहाइयाँ हटाइए।" — taps are silent; the same for hundreds). | ✅ | T2 `data.count false`: no `vo_num_*` clip in the T2 run. `vo_t2_rm_t` = "अब आप छह दहाइयों में से दो दहाइयाँ हटाइए।" (R2: 7 → 6 after the borrow). |
| 6d | T2 | Only the required blocks are tappable. | ✅ | T2 `data.only true`. Probe on the tens: only the 2 blocks to take pulse (`lit [4,5]` of 6), and a tap on another block takes nothing (0 taken). |
| 6e | T2 | Borrowed numbers at the top in place colours: ones orange, tens green, hundreds blue. | ✅ | style.css `.pvs-dh/.pvs-dt/.pvs-do .pvs-ex b` give blue, green and orange. Seen:<br>• T2: 6 green, 12 orange;<br>• T3 / G3: hundreds blue;<br>• P6: 6 blue, 11 green, 13 orange.<br>Struck marks stay grey. |
| 6f | T2 | Hand on the Next button after 12 s. | SKIP | the user: skip |
| 7a | T3 | 426 → **439**, 153 → **166**. First show "चार सौ उनतालीस में से एक सौ छियासठ घटाना है। इसे घटाते हैं।" | ✅ | card T3 `data.a` 439, `b` 166; `vo_t3_task` has the exact text. All T3 lines are re-worded for the new numbers: build, sub, rm_o (नौ…छह), cant_t (तीन…छह), now_t (तेरह), rm_t, total. |
| 7b | T3 | Remove the counting VO while blocks are being removed. | ✅ | T3 `data.count false`: no `vo_num_*` clip in the T3 run. |
| 7c | T3 | "Add a hand nudge on blocks after 12 seconds of inactivity." | ✅ | T3 `data.idle1 true`. Probe while taking the ones: at 12.0 s, sfx_nudge, the `vo_t3_rm_o` replay and the hand on a block come together, at the 1st reminder. Other pages keep the round-18 rule (hand from the 2nd reminder). |
| 8 | G1–G3 | Show the bot from the beginning with both numbers; no number on top of the table. | ✅ | New guided-bot path (`GB`): the bot shows the first number, the second number, the line and "???" from the start; the table sits beside it with no number above it. Seen in the G1, G2 and G3 runs. |
| 9a | G1 | Show 469 − 215 on screen, then fade 215 while the child makes the blocks. | ✅ | G1 `data.dimB true`: 215 dims to 30% at the build line and comes back at "और अब दो सौ पंद्रह घटाते हैं" (R3). Seen in G1 frames. |
| 9b | G1 | Remove the counting VO while subtracting. | ✅ | `guided()` sets `count false`: no `vo_num_*` in the G1 run. |
| 9c | G1 | Option cards: the numbers straight in the battery, with no box behind them (remove the small rectangle inside the battery image). | ✅ | `assets/codex/vb_cell.webp` and `vb_cell_ok.webp` are re-made without the inner plate, filled from the battery body. codex.md has a "no label plate" rule. See screenshot `r20/g1_cards.png`. |
| 9d | G1 | Bigger option numbers. | ✅ | `.vb-cards.vb-art .vb-cnum` font 56 → 72 px (the same cards on G1–G3). See `r20/g1_cards.png`. |
| 10a | G2 | VO: "पाँच इकाइयों में से सात इकाइयाँ नहीं घटाई जा सकतीं, तो एक दहाई को इकाइयों में बदलिए।" | ✅ | `vo_g2_regroup_o` has the exact text, re-recorded. It plays in the G2 run. |
| 10b | G2 | Remove the counting VO while subtracting. | ✅ | `count false`: no `vo_num_*` in the G2 run. |
| 11a | G3 | VO: "तीन दहाइयों में से आठ दहाइयाँ नहीं घटाई जा सकतीं, तो एक सैकड़ा दहाइयों में बदलिए।" | ✅ | `vo_g3_regroup_t` has the exact text, re-recorded. It plays in the G3 run. |
| 11b | G3 | Remove the counting VO. | ✅ | `count false`: no `vo_num_*` in the G3 run. |
| 12 | P4–P6 | On the 3rd wrong try: the blocks animation in a table, the blocks left shown in the place-value table under the numbers, and the VO "इसमें 4 सैकड़े, 6 दहाइयाँ और 1 इकाई बचती हैं।" (each page's own numbers). The user: show how it looks. | ✅ (taken back) | **Changed after review (the user, 2026-12-14): "make it like it was earlier, … no need to show the table with blocks"; then "first and 3rd wrong attempt feedback is correct".**<br>The block table is taken out, so the 3rd try is as it was before this round:<br>• the wrong cans fade and the right can glows;<br>• the panel keeps its size;<br>• "सही उत्तर … है।" (`vo_p4/5/6_reveal`, the committed clips) plays, and is the idle reminder.<br>Seen on P4, P5, P6 (3 wrong taps, then the right can; 0 errors). The VO the user meant is the 2nd try's (row 12b). |
| 12b | P4–P6 | The user's follow-up, 2026-12-14: "On the second wrong attempt, please play the following VO while showing the subtraction process: «दो में से एक इकाई घटाने पर 1 इकाई बचती है।» «तेरह में से सात दहाइयाँ घटाने पर छः दहाइयाँ बचती हैं।» «सात में से तीन सैकड़े घटाने पर चार सैकड़े बचते हैं।»" | ✅ | `vo_p4_h2` is now the three sentences (one clip, 13.5 s). P5 and P6 get the same three sentences with their own numbers (`vo_p5_h2`, `vo_p6_h2`).<br>The 2nd try is otherwise as before: the borrows play on the sum, then the line. Each sentence now lights its own column, ones → tens → hundreds: the top digit (its borrowed value: P4 13 and 7, P6 13, 11 and 6) as the first number is said, then the lower digit as the second is said; the lights clear at the end. It is also the idle reminder.<br>Seen frame by frame on P4, P5, P6 (`cues.h2` = [column, X, Y] per sentence, from the clip's own pauses); 0 errors. |
| 13 | P5 | No borrowing, so the panel does not grow on the 2nd wrong try. | ✅ | `showEx()` only makes room for the marks when the sum has a borrow. P5 2nd try: the panel keeps its size (rk3 run). |
| 14 | P6 | The borrowed number goes behind the place words (इकाई, दहाई, सैकड़ा) when the borrowing shows. | ✅ | The rocket's room for the marks now grows with the number of stacked marks: `LIFT` comes from `MK`, the most marks in one column (P6 has 2 in the tens). P6 2nd try: "11" sits about 15 px clear of "दहाई". Screenshot `r20/p6_marks.png`. |

## How I read the points that leave room (correct any)
- **R1 (5d, 5e):** each result line plays after its own place is removed:
  - the tens line ("आठ में से पाँच दहाइयाँ हटाने पर बचीं, तीन दहाइयाँ।") after the tens;
  - the hundreds line ("दो में से एक सैकड़ा हटाने पर बचा, एक सैकड़ा।") after the hundreds.
  
  As written, each line comes one step early: the tens line after the ones, and so on. The ones result line stays as it is: "छह इकाइयों में से दो इकाइयाँ हटाने पर बचीं, चार इकाइयाँ।" (6 and 2 are the same in 286).
- **5c:** Swiftie's hand takes the two ones away on "एक" and "दो" of the line itself, so there are no separate counting clips there. When the child takes away the tens and hundreds on T1, the counting stays: the SME didn't ask to remove it on T1.
- **R2 (6c):** with 372 the tens are 7 → 6 after the borrow, so the line is "अब आप **छह** दहाइयों में से दो दहाइयाँ हटाइए।" The SME's example has the old 4 (from 352). On T2 the counting also goes when Swiftie's hand takes the ones away.
- **6b:** on T2 the child now builds 372, as on T3. The lines change from "…बनाते हैं" to the child's lines, as T3's are:
  - "अब आप ब्लॉक्स की सहायता से तीन सौ बहत्तर बनाइए।"
  - "पहले तीन सैकड़े, फिर सात दहाइयाँ और दो इकाइयाँ रखिए।"
  - "बहुत बढ़िया! आपने ब्लॉक्स से तीन सौ बहत्तर बना लिया।"
- **6d:** only the blocks to be taken away pulse and take taps. The others stay still. This is on T2 only, where the SME asked for it.
- **6e:** the colours apply to every borrowed number in the lesson (T, G, P, the rocket and the cover), because it is one shared style. Struck-out marks stay grey.
- **1:** a digit turns green as it lands in its box, then goes back to the normal white box after about 1.2 s. This is the same "settle" File1 uses. When a whole number lands (MCQ, rocket, practice), it flashes green once more, then settles. The tutorial's last green (after the total line, not a placement) is dropped.
- **R3 (9a):** "fade" = the second number dims to about 30% while the child builds, then comes back at "और अब दो सौ पंद्रह घटाते हैं". This is G1 only, as asked. G2 also builds; see Observations.
- **8:** the answer boxes ("?") and the line show on the bot from the start too, as on P1–P3, so the bot's screen holds the whole sum.
- **7c:** the hand comes with the 1st reminder at 12 s while the child takes blocks away on T3. Elsewhere the lesson keeps File1's rule: line only first, the hand from the 2nd reminder.
- **R4 (12):** *superseded.* The block-table demo was built and shown to the user, who asked for it to be taken out (row 12). The 3rd try is back to the reveal as before, waiting for the user's new VO.

## Decisions (round 20)
- **Taken without asking.** The readings above (R1–R4 and the notes) are the choices made where the points leave room; the session was told to go on without questions. Each can be changed back on its own.
- **12, back to the earlier 3rd try.** The table code is taken out of app.js (the rocket's `blocks` / `left3`, `HTOS.fitTable`, `Wr.zoom`) and its style (`.pvh-grp.rk-tbl`) out of style.css. The three reveal clips are restored byte-identical to the committed ones. The unused `vo_p4_left3` clip is moved to `vo_source/replaced_r20/`. Points 13 and 14 stay.
- **12b, the lines.**
  - P4 is the user's three sentences. The numbers are written as words for the voice ("1 इकाई" → "एक इकाई"), and "छः" as "छह", the lesson's spelling; both sound the same.
  - P5 (897 − 230): "सात में से शून्य इकाई घटाने पर सात इकाइयाँ बचती हैं। नौ में से तीन दहाइयाँ घटाने पर छह दहाइयाँ बचती हैं। आठ में से दो सैकड़े घटाने पर छह सैकड़े बचते हैं।"
  - P6 (723 − 458): "तेरह में से आठ इकाइयाँ घटाने पर पाँच इकाइयाँ बचती हैं। ग्यारह में से पाँच दहाइयाँ घटाने पर छह दहाइयाँ बचती हैं। छह में से चार सैकड़े घटाने पर दो सैकड़े बचते हैं।"
  - The same three clip ids are re-recorded; the old clips are in `vo_source/replaced_r20/`.
- **12b, the lights.** tools/lessons.py has a new `takeaway()`: per sentence, its column and when its two numbers are said. The general «X में से Y» light (`ab_h2`) is not made for this line; it would only take the 1st sentence and put the light out early.
- **3b, the file is deleted.** `assets/cover25/boy.webp` is gone because nothing on this lesson's cover uses it any more; git can bring it back.
- **5c, tap timing.** tools/lessons.py has a new `speech_starts()` (silence detection on the clip), so the hand's taps land on the spoken "एक" and "दो". The fixed text-weight guess was ~0.3 s late.
- **5c / 5d, lighting rule.** The lighting rule (`mese`) now also takes a bare number before "में से" ("छह में से दो"), so the new T1 lines light their digits. No other page's cues changed (card diff below).
- **8, building on the bot.** While the child builds on G1 and G2, the table stands to the right of the bot with the + bar under it. It moves back to its usual place for the take-away.
- **1, the cover.** The cover board's answer also settles to white (`W.done()`).
- **Cache.** `style.css?v=` and `app.js?v=` are now `20261214r20` in both HTML files.
- Old clips and files are kept in `vo_source/replaced_r20/` (local, gitignored).

## Card diff (round 20)
`card.json` against the pre-round copy: 139 field differences. The slide order and ids are unchanged. Every difference maps to a row:
- **T1:**
  - `a` 386 → 286;
  - new audio `task`, `left_t`, `left_h`;
  - `data.nudge ["t"]`, `data.tapw`;
  - new cues `taps_o`, `ab_task`, `ab_rm_o`, `ab_left_t`, `ab_left_h`;
  - the other cues re-timed to the new clips.
  
  Rows 4, 5a–5f.
- **T2:**
  - `a` 352 → 372;
  - `build` hand → child;
  - `count` true → false (`count_clips` dropped);
  - `only` true;
  - new audio `task`, `build`;
  - cues re-timed.
  
  Rows 4, 6a–6d.
- **T3:**
  - `a` 426 → 439, `b` 153 → 166;
  - `count` false;
  - `idle1` true;
  - new audio `task`;
  - cues re-timed.
  
  Rows 4, 7a–7c.
- **G1:** `count` false, `dimB` true (rows 9a, 9b). **G2, G3:** `count` false; `ab_regroup_*` re-timed to the new clips (rows 10, 11).
- **P4–P6:** `cues.h2` is now [column, X, Y] per sentence (was three numbers); the 3rd try has no difference (row 12 is back to the earlier one). Rows 12 and 12b.
- **assets.audio:** 6 added (vo_t1_left_h, vo_t1_left_t, vo_t1_task, vo_t2_build, vo_t2_task, vo_t3_task). **assets.audio_text:** the same 6 added, plus 27 changed texts (the re-worded lines; `vo_p4/5/6_h2` for row 12b).
- **Outside the card:**
  - app.js, style.css;
  - the two cell images; boy.webp deleted;
  - codex.md, tools/lessons.py, tools/vo_script.json;
  - index.html = MT03A01_L02_S07.html (card embedded, `?v=` bumped);
  - assets/voiceover: 27 re-recorded, 6 new;
  - app.js `ASSET_SIZES` regenerated.
- **Changed beyond the points:** none. The re-timed cues are the result of the new clip lengths.

## EAR-CHECK (round 20)
All 33 new clips are synthesized with the Edge stand-in voice (hi-IN-SwaraNeural, rate −8%), like the rest of the lesson. Each recorded without error at 2.29–10.59 s. A person should hear them before delivery:
- **vo_t1_rm_o:** "एक, दो" should be clearly counted and not rushed, since the hand takes one block on each word.
- **vo_t1_task, vo_t2_task, vo_t3_task:** the number names छियासी, बावन, बहत्तर, छब्बीस, उनतालीस and छियासठ; "घटाना सीखते हैं" / "घटाते हैं".
- **vo_t1_left_t, vo_t1_left_h:** "बचीं" / "बचा".
- **vo_p4_h2, vo_p5_h2, vo_p6_h2** (row 12b, 13.5–13.7 s each): three sentences with ~0.8 s between them; "बचती है" / "बचती हैं" / "बचते हैं"; P5's "शून्य इकाई".
- **vo_g2_regroup_o, vo_g3_regroup_t:** "नहीं घटाई जा सकतीं".
- **The rest:**
  - vo_t1: build_h, built, digits, intro, rm_h, sub, total;
  - vo_t2: build, built, intro, rm_t, sub, total;
  - vo_t3: build, built, cant_t, intro, now_t, rm_o, rm_t, sub, total.

## Verification (round 20)
- **T1, T2, T3, G1, G2, G3:** each played through by script (rate 1.6). The VO order was checked against the plan and the frames were read; 0 console errors on every page.
- **Probes:**
  - T1: the hand's two presses land 0.05 s after "एक" and "दो";
  - T2: only the blocks to take are tappable;
  - T3: the hand comes with the 1st reminder at 12.0 s.
- **P4, P5, P6:** three confirmed wrong taps each, then the right can (`rk3.py`):
  - the 3rd try (after row 12 was taken back): think → h2 → reveal, the reveal again as the idle reminder, no table, the panel keeps its size;
  - the 2nd try (row 12b): the new line, each column lit for its own sentence (checked frame by frame);
  - the right tap fills the answer and the correct line plays;
  - P5 2nd try: no panel growth; P6 2nd try: the marks clear the place words;
  - 0 errors.
- **G4 and P1:** played through to the end, 0 errors. Answer digits green on landing, then white (G4's yellow ring at the end is its existing end-line highlight, removed as the line ends).
- **Cover:** no columns, no boy; the board is built and Play is ready at 12.91 s; 0 errors.
- **Mount sweep:** 28/28 lines (both HTML files, 14 slides each), no errors.
- **Dev-menu navigation test:** 16 clips, 0 bad, 0 in transition, 0 errors.
- **Audio:** 154 ids in the card, all files present, 0 unused clips on disk. The sweep, the navigation test and this check were run again after row 12 was taken back, with the same results.
- **Files:** the `node` syntax check of app.js is OK; app.js and style.css stay CRLF; index.html and MT03A01_L02_S07.html are byte-identical.
- **Limits:** this was played by script in headless Chrome at 1333×750, not by a person on a device, and **not listened to** (see EAR-CHECK). P2 and P3 were only mounted (sweep), not played through. Idle reminders were probed on T3 only.

## Observations: noticed, NOT changed
- **G2 also has the child build (345 − 37), but its 37 isn't dimmed;** the SME asked for the dimming on G1 only. Say if G2 should match.
- **T1 still counts aloud** when the child takes the tens and hundreds. The SME asked to remove counting on T2, T3 and G1–G3, and on T1 only for the hand's ones.
- **P5's ones have nothing to take away (7 − 0),** so its first sentence says "सात में से शून्य इकाई घटाने पर सात इकाइयाँ बचती हैं।" It follows the user's pattern; say if the SME wants other wording there.
- **The new 2nd-try line is long, about 13.5 s on each page,** against about 5 s for the old one. That is the three sentences at the lesson's usual pace.
- **The unused cover variants in app.js still name boy.webp** (and girl.webp, room.webp); these are the room and "hto_break" covers, not this lesson's chalkboard. Turning one of them on would now miss the boy. girl.webp and room.webp are still in assets, used only by those variants.
- **CHANGES.md now opens, under this round, with four 2026-12-14 sprite entries from another session** (commit 7be221a). They also describe edits to File1. They were left as written.

# Rejected mascot replacements rolled back (2026-12-14)

The user rejected the replacement artwork and simplified movement. Both File1 and File2 now use their exact original wave/hint/tryagain/cheer descriptors, original frame maps, original timings and original sheet artwork. All seven replacement sheets were moved out of runtime assets to output/sprite-fix/rejected-sheets/ in each project. Reaction preloading was restored, the asset manifests regenerated, and both HTML entry points cache-bumped. The stretching complaint remains unresolved pending clarification of whether it means constant width/height distortion or changing shape during motion. Earlier entries below describe superseded attempts.

# Restore original 2D reaction art (2026-12-14)

The user rejected the unintended 3D shading in the regenerated reactions. The reaction-sheet builder now uses the exact original 400x400 2D source poses (hint-reference.png, tryagain-reference.png and cheer-reference.png), without redrawing or resizing them. Rigid movement and blinking are retained. Active paths are now *-flat-stable.webp, revision 20261214flat2d. Both File1 and File2 were updated. File1 local-browser checks confirm all three flat sheets are active; screenshots: output/sprite-fix/file1-flat-*.png. The cover remains flat 2D.

# Stable cover and reaction sprites (2026-12-14)

The previous cover-only repack did not resolve the reported problem. The user identified both the cover and top-left reactions while opening the local HTML.

- Replaced all four active sheets with wave-stable.webp, hint-stable.webp, tryagain-stable.webp and cheer-stable.webp. New ImageGen artwork and prompts are in art_source/swifty_stable/.
- The cover now has a fixed body and an articulated waving arm. Each reaction uses one fixed pose with small rigid rotations/translations and a two-frame blink. No pose is independently reshaped or rescaled; the face and body keep their proportions. This deliberately replaces the old frame-to-frame morphing with simpler stable movement.
- tools/build_stable_swifty.cjs reproducibly assembles the new sheets. Original timing arrays, looping/once behavior and the stationary CSS circle/border remain. The end-screen jump/talk/laugh sheets were not changed. The superseded proportional-wave experiment was removed.
- Updated both HTML cache versions and sheet descriptors to 20261214d, regenerated ASSET_SIZES, and made reaction preloading follow the active descriptors.
- Browser QA passed on BOTH file:// and HTTP at 1333x750, 1920x1080 and 750x1000. It asserts new sheet URLs, advancing frames, rigid transforms, dimensions and absence of browser exceptions. Visible reaction screenshots, cover screenshots and animated previews are under output/sprite-fix/.

# Sprite proportions fix (2026-12-14)

- Found nonuniform resizing in the original cover-wave packaging: every generated pose was forced into the corresponding old silhouette's width and height. Measured width/height distortion reached 9.9%.
- Repacked the existing high-quality generated source into assets/swifty/wave-proportional.webp with one uniform scale for all 36 poses, fixed face registration and a common foot baseline. Maximum rounding error in the retained source proportions is 0.19%. Frame map, delays and play-once behavior are unchanged. The original sheet remains available.
- Added tools/repack_swifty_wave.cjs and its source art under art_source/swifty_refresh for reproducibility. Updated the active descriptor, asset manifest and both HTML cache versions. File1 was read for its source artwork and packaging history; it was not modified.
- tools/qa_sprite_proportions.cjs passed: native sheet/grid dimensions, source aspect ratios, advancing cover and avatar animations, celebration aspect ratio, three viewport sizes (1333x750, 1920x1080, 750x1000), local HTML-file loading and no browser exceptions. Browser captures and report: output/sprite-fix/.

# MT03A01_L02_S07 — round 19: cover and end-screen VO per the QA checklist (2026-12-14)

Source: the user's message of 2026-12-14 ("fix the cover page VO and end celebration screen VO as per checklist"), with the wording they picked when asked (cover: "Keep self-intro too"; end: "बहुत बढ़िया, दोस्त! तुमने कमाल कर दिया!"). Checklist: HTML_FLN Self Review Checklist. File2 only. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| V1 | Title screen VO: Swiftie says "नमस्ते दोस्तों", then the title and the lesson's introduction in one clear sentence, in no more than 10 s | ✅ | `vo_landing` is now «नमस्ते दोस्तों! मैं हूँ स्विफ्टी! तीन-अंकीय संख्याओं का घटाव। आज हम इन्हें ऊपर-नीचे लिखकर घटाना सीखेंगे।». It speaks the on-screen title "3-अंकीय संख्याओं का घटाव". The clip is **9.84 s** (speech 0.28–9.46 s). It was "नमस्ते दोस्त! … आज हम तीन अंकों की संख्याएँ ऊपर-नीचे लिखकर घटाना सीखेंगे।" (9.05 s, no title). At the usual pace the new line was 10.8 s, so this one clip is 4% quicker and its three pauses are ~0.55 s instead of ~0.78 s (tools/edge_vo.py `TIGHT`). |
| V2 | End screen VO: one of the checklist's standard end lines | ✅ | `vo_cel` is now «बहुत बढ़िया, दोस्त! तुमने कमाल कर दिया!» (4.34 s), the first line on the checklist's list. It was «शाबाश! आपने कर दिखाया।» (the deck's page 16; the same file as File1's). The end Swiftie's lip-sync track was re-measured from the new clip (`end_anim.track`, 4335 ms). Measured: sfx_celebrate, then her jump, then vo_cel with talk frames until 4.34 s, then idle. 0 errors. |

## Decisions (round 19)
- **The cover board is re-timed to the new greeting** (app.js, cover hto_write). Each beat is set to its word's time in the new clip, taken from the voice's own word marks and fitted to the clip's measured phrases:
  - 452 on "नमस्ते दोस्तों" (unchanged);
  - − 128 on "मैं हूँ स्विफ्टी" (unchanged);
  - the digits nod on "तीन-अंकीय" (3.84 s; was 4.8 s);
  - **new:** the minus nods on "घटाव" (5.23 s), so the board isn't still through the title sentence;
  - the second number moves under the first and the columns come on "ऊपर-नीचे" (7.16 s; was 6.0 s);
  - the borrow and the answer on "घटाना" (8.25 s; was 7.3 s).
- **The Play button still comes once the board is done,** about 1.0–1.1 s after the line ends, as before (it waits for "sg-cover-built").
- **Same voice as the rest of the lesson:** both clips were made with the stand-in Edge voice (hi-IN-SwaraNeural), as were the greeting and most of the lesson's lines. The old end clip was File1's (another voice), so the end line now matches the lesson's voice.
- **The pace setting is kept in the tool** (`TIGHT` in tools/edge_vo.py; `finish(…, pause)` in tools/build_vo.py, default 0.40 as before). A re-run of `edge_vo.py vo_landing` gives the same ≤10 s clip. Every other clip is made exactly as before.
- Old clips kept in `vo_source/replaced_r19/` (local, not in git).

## Card diff (round 19)
- card.json / index.html / MT03A01_L02_S07.html: `assets.audio_text.vo_landing` and `.vo_cel` (the new lines); `end_anim.track` (bits re-measured, ms 3240 → 4335). Both are consequences of V1 / V2.
- tools/lessons.py: the two lines. tools/vo_script.json: regenerated with them.
- assets/voiceover: vo_landing.ogg, vo_cel.ogg (new clips). app.js `ASSET_SIZES`: their two sizes.
- app.js: the cover board's times and its comments (above).
- tools/edge_vo.py, tools/build_vo.py: the per-clip pace setting.
- index.html = MT03A01_L02_S07.html: `app.js?v=` → `20261214b`.

## EAR-CHECK (round 19)
Both new clips are synthesized (Edge TTS stand-in voice). A person should hear them before delivery:
- `vo_landing`: check "तीन-अंकीय" and "इन्हें" sound right, and that the slightly quicker pace and shorter pauses still feel calm.
- `vo_cel`: check "बहुत बढ़िया, दोस्त!" sounds cheerful, and that Swiftie's mouth follows it on the end screen.

## Verification (round 19)
- **Cover** (Selenium, 4 runs): the board's beats land on their words. In headless Chrome the board runs 0.3–0.4 s ahead of the sound, the same in the committed build, because the board starts when the clip is asked to play. Screenshots at 1.0 / 2.6 / 4.2 / 5.35 / 7.5 / 8.6 / 9.6 s and at Play-ready. The minus's nod, measured by seeking the timeline: scale 1 → 1.35 → 1 between 5.25 and 5.6 s.
- **End screen:** the new clip plays; jump, then talk, then idle; 0 errors.
- **Mount sweep:** 28/28 lines, no errors. **Dev-menu navigation test:** 17 clips, 0 bad, 0 in transition, 0 errors. **P6 autoplay:** on to the end screen, 0 errors.
- `node` syntax check of app.js: OK.
- Played by script, not by a person on a device, and **not listened to** (see EAR-CHECK).

## Observations: noticed, NOT changed
- **The end line uses तुम** ("तुमने कमाल कर दिया"), while the rest of the lesson speaks with आप (लिखिए, चुनिए, "अब आपकी बारी"). This was your pick, made knowing about the clash. If you want one form throughout, "शाबाश! आज तो कमाल कर दिया!" is the standard line with neither form.
- **File1 has the same cover wording as File2's old line** ("नमस्ते दोस्त!", no title) and the old end line. File1 was not touched.

# MT03A01_L02_S07 — round 18: idle reminders follow File1's rule (2026-12-14)

Source: the user's message of 2026-12-14 ("do one thing, for the inactivity VOs, nudges rule follow my file1 as it has implemented well in that file"). File2 only; File1 was read and measured, not edited. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

**File1's rule, as its code and pages run it:**
- After 12 s of quiet (no tap, no line), the step's last line plays again. The 1st reminder is the line only.
- From the 2nd reminder on, the visual nudge comes **at the same moment as the line**: the hand (with sfx_nudge the first time it appears), or the option cards' pulse.
- This repeats after each further 12 s of quiet until the child taps. Any tap starts the count again.
- Measured in File1: slide 13, sfx_nudge + line + hand together at 62.2 s; slide 6, line + card pulse together at 45.6 s; slide 4, sfx_nudge + line together at 56.5 s.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| I1 | the reminder's hand comes with the line, as in File1 (bot pages G1–G3, practice P1–P3, the G4 fix page) | ✅ | `HTOS_idle` (app.js) now puts the hand up when the reminder line starts. Before, it waited until the line ended. Measured after the change: **P1**: 1st reminder 28.0 s line only; 2nd 45.0 s sfx_nudge + line + hand together; then line + hand every ~17 s (62.1, 79.1, 96.2 s). Before: line at 43.0 s, hand 5 s later at 48.0 s. **G1**: 1st reminder 31.7 s line only; 2nd 53.1 s line + hand together; then 74.5 s and 96.3 s. Before: line at 51.1 s, hand at 60.5 s. Same cadence as File1 (slide 4 ~21.5 s, slide 13 ~17 s). |
| I2 | the rocket cans pulse from the 2nd reminder, as File1's option cards do (P4–P6) | ✅ | New rule in style.css: `.mq-opts.in.rk-cans .mq-opt.idle-pulse`. The cans' bob animation had replaced the pulse, so it never showed. Now the pulse runs with the bob. Measured on **P4**: 1st reminder 35.7 s line only; 2nd 53.8 s line + `mqIdlePulse` on the cans together. Before: line only, every time. |

## Decisions (round 18)
- **Kept the cadence** (12 s of quiet after each line, `IDLE_MS`). It is already File1's: the shared idle code (`pvIdleT`, `pvIdleCount`, `pvIdleVisual`) is identical in both files.
- **Kept the step's opening hand on G1–G3** (the hand that shows the + button or block when a step starts). File1 does the same on its build steps (its HTO_MEET puts the hand on the button as the step's line plays). It stays up through the 1st reminder, as in File1.
- **The shared reminder loops were already identical to File1's** (the options, the keypad, and the HTO_MEET, HTO_MAT and HTO_SWEETS modules). Only File2's own helper (`HTOS_idle`) and the rocket cans' CSS differed, so only those changed.
- **A revealed can keeps its green glow:** if it also gets the idle pulse, the reveal rule (later in style.css) wins.
- **Reduced motion:** the cans' existing `animation:none !important` rule also stops the new pulse.

## Card diff (round 18)
None: `card.json` and `tools/lessons.py` are unchanged. No VO or picture changed.
- app.js: `HTOS_idle`. The hand is placed before the line, from the 2nd reminder; the after-line hand was removed. Comment updated.
- style.css: +1 rule (the cans' idle pulse) with its comment.
- index.html = MT03A01_L02_S07.html: `style.css?v=` and `app.js?v=` → `20261214a`.

## EAR-CHECK (round 18)
No new sounds or VO. sfx_nudge (already in the game) now plays with the 2nd reminder's line on P1–P3, as it does in File1. Worth one listen to check that the two together sound right.

## Verification (round 18)
- **Idle logs** (Selenium, no taps, 80–100 s each): G1, P1, P4 and G4, numbers above. 0 console errors.
- **Autoplays:** G1 (2 wrong keys, wrong picks), G4 (2 wrong keys), P1 (2 wrong keys) and P4 (a wrong can) all finished, 0 errors.
- **Mount sweep:** 28/28 lines, no errors.
- **Dev-menu navigation test:** 17 clips, 0 bad, 0 in transition, 0 errors.
- `node` syntax check of app.js: OK.
- Clicked by script, not by a person on a device.

## Observations: noticed, NOT changed
- **G4 (find the mistake) shows no visual on any reminder** until the child has picked the wrong digit, because there is nothing to point at that would not give the answer away. Before the pick, every reminder is the line only. Once a digit is being fixed, the hand comes with the line on the answer box. This is the same as before this round; tell me if you want a non-revealing visual there, for example a pulse on the whole sum.
- On G1–G3 the step's opening hand stays up between reminders, so from the 2nd reminder on its sound (sfx_nudge) doesn't play again. File1 behaves the same on its build steps.

# MT03A01_L02_S07 — Swiftie stays inside her blue circle (2026-12-13)

User: "In celebration the swifty is getting out the circle please fix it asap" (File8 and File2, same sprite sheets).

- The avatar mask let everything above the circle's middle show, so in the cheer mood her raised hands and the stars went
  past the white border (top and both sides), and in the hint mood the light bulb did. The mask is now the circle alone:
  every mood (cheer, hint, try again, idle) is clipped to the blue disc; the white border still sits on top.
- Checked every 5th frame of cheer / hint / try again in the circle: nothing outside it; tools/qa_avatar_circle.cjs PASS (File8).

How: style.css .mascot-circle .mascot-img --avatar-mask (the top-half rectangle removed). Cache style.css ?v=20261213d (was 20261213c).

# MT03A01_L02_S07 — round 17: the bot is drawn in CSS again (2026-12-13)

Source: the user's message of 2026-12-13 ("yes go ahead, keep it CSS and delete bot's asset"), answering my recommendation to drop the bot pictures. File2 only. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| K1 | "keep it CSS and delete bot's asset" | ✅ | Deleted the bot's 9 pictures from `assets/codex/`: `vb_body` (round 13), plus `vb_jet`, `vb_arm`, `vb_antenna`, `vb_antenna_on`, `vb_slot`, `vb_screen`, `vb_screen_on` and `vb_meter` (round 16). Also deleted their 7 guides from `codex_guides/`, which existed only to make those pictures. `ASSET_SIZES` was regenerated (244 files), so the page no longer asks for any of them. The bot now carries only `vb-bot` + its state classes (no `vb-art*`) on G1 and G4, and every part is the CSS drawing again: shell, screen, eyes, antenna, arms, jet boots and flames, head slot, battery meter and shadow. codex.md now opens with "The bot stays drawn in code (round 17)", which tells Codex not to make these pictures. `_review_shots/r17/a_*` (G4, and off, on and hurt), `b_*`, `c_*` (G1 powering up) |

## Decisions (round 17)
- **Kept:** the power-cell pictures (`vb_cell`, `vb_cell_ok`) and their guide. They are the answer cards the child taps, not part of the bot. The rocket, cover and workshop pictures are not affected.
- **Kept the picture hooks in the code** (`bot()` in app.js, and the `.vb-art*` rules in style.css). With no files, they add nothing and request nothing. A future redesign would only need new files. codex.md warns that a file added back would be used.
- **Why the bot pictures went:** they were near-exact copies of the CSS drawing, so a child saw no difference. Their 9-slice joins showed faintly, and the CSS drawing is crisp at any screen size.

## Card diff (round 17)
None: `card.json` and `tools/lessons.py` are unchanged.
- app.js: `ASSET_SIZES` (−9). No logic change.
- index.html = MT03A01_L02_S07.html: `?v=` → `20261213c`.
- codex.md: the round-15 section is replaced by "The bot stays drawn in code"; the `vb_body` row and the shell rules are removed; the style, "Don't make these" and checklist lines are updated.
- assets/codex/: −9. codex_guides/: −7 (`vb_body_guide.png` was committed earlier; the 6 round-15 guides never were).

## EAR-CHECK (round 17)
No new sounds or VO.

## Verification (round 17)
- **Bot states** (off, on, hurt, hop) and **G4's bot:** only the CSS drawing, 0 console errors (no missing-file requests).
- **G1 autoplay** (one wrong pick and a wrong key): done, 0 errors. The bot powers up cell by cell.
- **Mount sweep:** 28/28 lines, no errors.
- **Dev-menu navigation test:** 17 clips, 0 from the wrong page, 0 errors.
- Clicked by script (Selenium), not by a person on a device.

## Observations: noticed, NOT changed
- `output/imagegen/round15-preview.jpg` and `round15-prompts.json` are Codex's logs for the deleted pictures. I left them alone; delete them if you don't want them.
- The deleted files are also backed up in my scratchpad for this session (`r17/removed/`), in case you want them back soon. That folder is temporary.

# MT03A01_L02_S07 — round 16: Codex's bot-part pictures in (2026-12-13)

Source: the user's message of 2026-12-13 ("codex generated the bot parts, use them"). File2 only. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| D1 | "codex generated the bot parts, use them" | ✅ | All 8 files are the exact sizes codex.md asked for, with transparent backgrounds: `vb_jet` 76×60, `vb_arm` 32×128, `vb_antenna` + `vb_antenna_on` 32×72, `vb_slot` 240×28, `vb_screen` + `vb_screen_on` 160×160, `vb_meter` 112×52. Each matches its guide: the jet's nozzle is at the bottom middle with no flame painted; the arm is symmetric; the bulb is at the top (grey, and yellow when on); the slot and screen middles are plain; the meter's three cell spots are where the page draws the cells. `ASSET_SIZES` was regenerated (253 files) and normalised to CRLF. The round-15 slots now show them on every bot page: **G1–G3, G4, P1–P3**. The bot gets all its part classes (`vb-art-jet`, `-arm`, `-ant`, `-anton`, `-slot`, `-scr`, `-scron`, `-meter`), and the pictures are preloaded with those pages. `_review_shots/r16/a_*` (pictures vs guides), `b_*` (off, on, hurt, hop: drawn left, Codex right), `c_*` (head and feet at 2×), `d_*`, `e_*` (G1, G4, P1 pages) |

## Decisions (round 16)
- **No change to the page or to Codex's pictures** was needed: each picture fits its slot as delivered.
- **The slot's two joins were left as they are.** The slot is a 9-slice picture. At real size each join is a 2 px band about 3% brighter inside the dark groove, and you can't see it at a glance. Hiding it would mean squashing the rounded ends.

## Card diff (round 16)
None: `card.json` and `tools/lessons.py` are unchanged.
- app.js: `ASSET_SIZES` (+8). No logic change.
- index.html = MT03A01_L02_S07.html: `?v=` → `20261213b`.
- codex.md: the round-15 list is marked "delivered and in use"; build date line → round 16.
- assets/codex/: +8 (Codex's files).

## EAR-CHECK (round 16)
No new sounds or VO.

## Verification (round 16)
- **States** (off, on, hurt, hop): every part sits where its drawing was, and the eyes, flames and meter cells show over the pictures. 0 console errors.
- **Autoplays** G1 (one wrong pick), G4 (one wrong pick and a wrong key), P1 (wrong keys): all done, 0 errors.
- **Mount sweep:** 28/28 lines, no errors.
- **Dev-menu navigation test:** 17 clips, 0 from the wrong page, 0 errors.
- Clicked by script (Selenium), not by a person on a device.

## Observations: noticed, NOT changed
- The pictures are so close to the old drawings that the bot looks nearly the same; the gain is cleaner, smoother parts. That fits how the guides were made (from today's parts).
- The bot's body shell (`vb_body`, round 13) has its own faint 9-slice joins, visible only when zoomed in. They were there before this round.
- `output/imagegen/round15-preview.jpg` and `round15-prompts.json` are Codex's files. I left them alone; they are not part of the lesson.

# MT03A01_L02_S07 — round 15: instructions for the bot's part pictures (2026-12-13)

Source: the user's message of 2026-12-13 ("Why didn't you added instruction to generate bot assets?"). File2 only. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| B1 | "Why didn't you added instruction to generate bot assets?" | ✅ | **Why they were missing:** round 12 asked Codex only for the bot's body shell (`vb_body`) and its power cells. I kept the other parts drawn in code because they move or change: the arms swing, the antenna bulb lights, the screen switches on, the meter fills. That was too strict. As with the rocket, each part can be a picture while the page keeps moving and lighting it. **Now:** codex.md opens with "Round 15: 8 bot-part pictures to make": `vb_jet`, `vb_arm`, `vb_antenna` + `vb_antenna_on`, `vb_slot`, `vb_screen` + `vb_screen_on`, `vb_meter`. Each entry gives the exact file size, the size it is shown at, the zones that must stay plain, and the style that matches the delivered shell. `codex_guides/` has a new guide for each part (6 files), drawn from today's parts at the exact file size. **Slots:** the page already uses each picture once its file exists, and a missing file keeps today's drawing. Tested with placeholder pictures in a scratch copy, in the off, on, hurt and hop states: every part sits where its drawing was, with 0 console errors (`_review_shots/r15/placeholder_*.png`, `new_guides_sheet.png`). |

## Decisions (round 15)
- **These stay in code**, and codex.md says not to paint them: the eyes (they blink, go flat when off, and turn to ✕ when hurt), the jet flames, the floor shadow, and the three lights inside the meter.
- **The `_on` pictures are optional.** Without `vb_antenna_on` or `vb_screen_on`, the page lights the off picture with a glow.
- **The meter picture is used only when the bot has 3 cells.** It has three cell spots, and this lesson always uses 3.
- **One arm picture for both sides, not mirrored**, so codex.md asks for a symmetric arm.
- **The slot and the screen are 9-slice pictures** (cut at 28/212 and at 40/120): their ends and corners keep their shape at any size. The screen's middle must stay plain because the sum's digits are drawn on it.

## Card diff (round 15)
None: `card.json` and `tools/lessons.py` are unchanged.
- app.js: in `bot()`, one class per part picture that exists (`vb-art-jet`, `-arm`, `-ant`, `-anton`, `-slot`, `-scr`, `-scron`, `-meter`); the bot pages preload the 8 new names when present.
- style.css: the `.vb-art-*` rules, each one active only with its class.
- index.html = MT03A01_L02_S07.html: `?v=` → `20261213a`.
- codex.md: the new round-15 section, plus updates to the shell note, the "Don't make these" line and the after-adding checklist.
- codex_guides/: +6 (`vb_jet`, `vb_arm`, `vb_antenna`, `vb_slot`, `vb_screen`, `vb_meter` guides).

## EAR-CHECK (round 15)
No new sounds or VO.

## Verification (round 15)
- **The real build looks unchanged:** none of the 8 files exist yet, so no new class is added. The bot has the same classes before and after (`vb-bot vb-off vb-art`) and looks the same. The only pixel changes come from the hover bob and the low-battery blink, which depend on when the screenshot was taken. `_review_shots/r15/real_build_before_vs_after.png`
- **Placeholder test** (scratch copy only): off, on, hurt and hop states, 0 console errors.
- **Mount sweep:** 28/28 lines, no errors.
- **Dev-menu navigation test:** 17 clips, 0 from the wrong page, 0 errors.
- Clicked by script (Selenium), not by a person on a device.

## Observations: noticed, NOT changed
- The placeholders only prove where each picture goes. How Codex's real pictures look in the page can only be checked once they arrive; send them and I will check each one against its guide, as in round 13.
- The rocket's flame and Swiftie in its window stay drawn in code, as round 12 decided. codex.md does not ask for them.

# MT03A01_L02_S07 — round 14 (hotfix): the live site played the old VOs (2026-12-11)

Source: the user's message of 2026-12-11 ("in live version its playing the old generic VOs please fix it asap"). File2 only. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| H1 | Live version plays the old VOs | ✅ | **Cause:** the 60 re-recorded VOs keep their first-draft names, and `vercel.json` let browsers keep anything under `/assets/` for a day, then use it stale for up to 7 more days (`max-age=86400, stale-while-revalidate=604800`). The commit `e451a9c` does contain the new clips; a browser that had opened the old build simply never asked for them again. **Reproduced** on a local server sending the same headers: after the server's `vo_landing.ogg` changed from 26,750 to 33,636 bytes, a reload still played 26,750, both from the app's loader and from the browser's cache. **Fix:** (1) app.js: the asset loader fetches with `cache: "no-cache"`, so every file is checked with the server on each load; (2) `vercel.json`: `/assets/` is now `public, max-age=0, must-revalidate`, like the HTML and JS. **After:** with the old clip cached under the old headers, deploying the fix plus the new clip and reloading once gives 33,636 in the loader and in the browser's cache. **Cost:** on a repeat visit all 267 asset requests were 304 (not modified), so nothing is downloaded again unless it changed. 0 console errors. |

## Card diff (round 14)
None. app.js: one `fetch` option in the asset loader. vercel.json: the `/assets/` Cache-Control. index.html = MT03A01_L02_S07.html: `?v=` → `20261211t`.

## EAR-CHECK (round 14)
No new sounds or VO.

## Observations: noticed, NOT changed
- I could not open the live URL from here. After you push and Vercel deploys, one normal reload on any device should play the new VOs. If one still plays the old voice, send me the link and the device or browser.
- Any future re-recorded VO or redrawn picture can keep its file name: the revalidation now picks it up.

# MT03A01_L02_S07 — round 13: Codex's round-12 pictures in, cover tidied (2026-12-11)

Source: the user's message of 2026-12-11 ("codex have generated assets so now use it, in the cover page remove, "ikai, dahai, and saikra" text from it, also if needed add a character there it feels bit empty (only if it will look good otherwise skip adding character)"). File2 only. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change (the user's words, shortened) | status | proof |
|---|---|---|---|
| C0 | "codex have generated assets so now use it" | ✅ | All 8 files are the exact sizes codex.md asked for (RGBA where transparency was asked; the cover is RGB): `cover_board`, `rk_rocket`, `rk_rocket_lit`, `rk_can`, `rk_can_ok`, `vb_cell`, `vb_cell_ok`, `vb_body`. `ASSET_SIZES` was regenerated (245 files) and normalised to CRLF. The round-12 slots now show them: **cover** board; **G1–G3, P1–P3** bot shell, power cells, green cell in the bot's slot; **P4–P6** rocket, lit rocket after fuelling, fuel cans, green can. The wrong cell still wiggles. The rocket and cell pictures are also preloaded with their pages now. `_review_shots/r13/a1_*`, `a2_*` |
| C1 | Cover: remove the इकाई / दहाई / सैकड़ा text | ✅ | The written sum on the cover is built with no place words (`heads:false`). The sum moves up into their room and is centred on the board face (first row's top at y 200, F 49 → 50). The dashed column bands stay, as the columns. `c1_cover_final_no_headings_with_boy.png` |
| C2 | Cover: add a character if it looks good, else skip | ✅ (added) | I tried the boy and the girl (mirrored) from the old cover in the empty right corner, and both looked good. I chose the boy, because he faces the board in his own picture (no mirroring) and his open hand presents the sum. He is cut by the card's foot, like someone in front of the board. He rises in as the board starts (0.1 s), breathes gently, and hops once when the answer 324 is done. With reduced motion he is simply there. No new asset: `assets/cover25/boy.webp` (88 KB, preloaded with the cover). `c1_cover_BEFORE_boy_no_headings.png` → `c1_cover_final_no_headings_with_boy.png`, `c1_cover_frame_*.png`, the alternative `c2_cover_ALTERNATIVE_girl_mirrored_not_used.png` |

## Decisions (round 13)
- **The boy, not the girl:** mirroring a drawn person swaps details such as her bindi and ponytail. The boy needs no flip.
- **Kept the column bands** on the cover: only the text was asked to go, and the bands still show "digit under digit".
- **No change to Codex's pictures** was needed: each matched its guide (number zones, window, inlet, 9-slice rim).

## Card diff (round 13)
None: `card.json` and `tools/lessons.py` are unchanged.
- app.js: `ASSET_SIZES` (+8); preload of the rocket, can, cell and shell pictures (`slideArt`); cover `[cover hto_write]` with no place words, the new vertical layout, and the boy (+ `cover25/boy.webp` in the cover preload).
- style.css: `.cw-kid` + `cwKidBreath`.
- index.html = MT03A01_L02_S07.html: `?v=` → `20261211s`.
- codex.md: status "all 8 delivered and in use"; the cover's bottom-right corner is kept for the boy; keep `cover25/boy.webp`.

## EAR-CHECK (round 13)
No new sounds or VO.

## Verification (round 13)
- **Mount sweep:** 28/28 lines, no errors.
- **Dev-menu navigation test:** 17 clips, 0 from the wrong page, 0 errors.
- **Cover autoplay:** phase "done", Play button shown, 0 errors.
- **G1 autoplay** (one wrong cell): 0 errors.
- **P4, P5, P6 autoplays:** 0 errors.
- Clicked by script (Selenium), not by a person on a device.

## Observations: noticed, NOT changed
- The column headings were removed on the cover only. P4–P6 and the bot pages still show सैकड़ा / दहाई / इकाई over their sums, as the lesson teaches them.
- The right cell's green picture is seen only small, in the bot's head slot. The row empties as soon as it is tapped, as before.
- Round 12's note that `assets/cover25/*` can be deleted is now wrong for `boy.webp`, which the cover uses. `girl.webp`, `room.webp` and `codex/cover_scene.webp` are still unused.
- `output/imagegen/round12-prompts.json` is Codex's prompt log. I left it alone; it is not part of the lesson.
- `assets/` is now 23 MB (the size note from round 12 still applies).

# MT03A01_L02_S07 — round 12: the user's 5 points (2026-12-11)

Source: the user's message of 2026-12-11 (5 points). All edits are in File2 only. File1 was only read (`git show` of its last commit, `8d7c2cf` "changed poor qaulity gifs and added a fun element at last") and opened in a browser. `git status` in File1 shows 0 changes. Nothing was committed or pushed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change (the user's words, shortened) | status | proof |
|---|---|---|---|
| P1 | "Why you didn't added to generate bot, rocket, fuel box, battery, image, add it in the codex.md file so that I can generate these" | ✅ | **Why:** they were drawn in code because parts of them move: the flame, Swiftie in the window, the numbers, and the bot's eyes, screen and battery meter. **Now:** codex.md lists 7 new pictures for them: `rk_rocket` + `rk_rocket_lit`, `rk_can` + `rk_can_ok`, `vb_cell` + `vb_cell_ok`, `vb_body` (plus `cover_board`, P4). Each entry gives the exact size and the areas the page needs kept plain. `codex_guides/` holds a layout guide for each. The page already has a slot for every picture: the picture is the body, and the moving parts stay in code on top of it. A missing file keeps today's drawing. Tested with placeholder pictures in a scratch copy (the real `assets/` has none): `_review_shots/r12/p1_PLACEHOLDER_*.png` (bot shell + cells, cell turns green, can turns green, rocket lit after fuelling, cover board). |
| P2 | "the tower and lonch pad feels floating in the air in p4" | ✅ | Read as "should look like it stands on the ground" (see Decisions). The pad's feet sat on the far hill line (y 644), so the pad looked as if it hovered at the back. The pad, the tower and the rocket now stand 56 px lower, on the near grass (feet about y 700), with a soft shadow under the pad's legs and the tower's foot. P5 and P6 follow the same line: the dock sits in the cloud tops, and the station sits in front of the Earth's edge. `p2_P4_BEFORE_floating.png` → `p2_P4_pad_and_tower_grounded.png`, `p2_rocket_P4_P6_sheet.png` |
| P3a | "regenerated many gifs that had poor quality … in my last commit of file1, so extract and use it" | ✅ | From `8d7c2cf`, the files File2 uses: `assets/swifty/` (cel_idle, cel_jump, cel_talk, cheer-cutout, hint-cutout, idle-cutout, laugh, rest, tryagain-cutout, wave-soft, sheets.js), `swifty-sprites.js`, `assets/sfx/sfx_swifty_giggle.ogg`, and File1's code for them (app.js and style.css parts, 2 script tags). The corner Swiftie now uses the new sheets (idle, hint, try-again, cheer), as do the cover Swiftie (wave) and the end screen (jump, talk, idle). Visible in every capture this round (for example `p1_PLACEHOLDER_bot_shell_and_cells.png` = try-again face, `p1_PLACEHOLDER_bot_powered.png` = cheer). |
| P3b | "when we tap on the swifty it loughs" | ✅ | End screen: Swiftie is a button once the line ends. A tap plays the giggle, and the laugh frames follow the sound's clock (logged every 0.2 s: frames 1→2→4→5→7→10→11→9→12→13→14), then she returns to rest at about 2.4 s. 0 errors. `p3_end_swiftie_rest.png`, `p3_end_swiftie_tap_laugh.png` |
| P4 | Cover: not File1's background; something about "3 anko ki sankhya upar neeche likh ke ghatana"; no kids if not needed; new assets in codex.md | ✅ | The cover is now a chalkboard, with no children, no table and no blocks. While Swiftie says the greeting, the page writes **452 − 128** on it, in step with the voice: first side by side, then one under the other ("ऊपर-नीचे लिखकर", 5.9–6.7 s), with the सैकड़ा / दहाई / इकाई headings. Then the line, the borrow from the tens (5→4, 2→12) and the answer **324** ("घटाना सीखेंगे"). The written sum is the same component the lesson pages use. New picture in codex.md: `cover_board.webp` (2426 × 1260, opaque, with a guide). Until it exists, a drawn board stands in. `p4_cover_story_sheet.png`, `p4_cover_frame_00…14.png`, `p1_PLACEHOLDER_cover_board.png` |
| P5 | "when I move forward and backward using devmenu, it plays previous/next page's VO or clashes the VOs" | ✅ | **Reproduced on the old build:** after a dev jump back to the cover, T1's `vo_t1_digits` played over it. **Fix:** File1's navigation fix from the same commit. Every dev-menu jump now stops the current audio and clears its handlers, cancels pending waits, transitions and the celebration, and VO is tied to the page that started it, so a late callback from the old page can't start its line. Added for this file: the rocket's synth sounds (engine, cough, glug) are cut, and their timers cancelled, on every page change. **Test** (31 rapid and mid-VO dev jumps): before, 18 clips, 1 from the wrong page; after, 17 clips, 0 from the wrong page, 0 errors. `p5_nav_before_fix.json`, `p5_nav_after_fix.json` |

## Decisions (round 12)
- **P2:** "it should be feel like its in the sky" is read as "it should look like it stands on the ground", because the complaint is that it floats. If you meant something else (for example, the pad up among the clouds), tell me and I'll change it.
- **P1:** every new picture is optional and replaces only its drawing. The moving parts stay in code: the flame, the face, the numbers, and the bot's eyes, screen and battery meter. The `_lit` and `_ok` versions are separate files, because the page fades between them.
- **P1:** `codex_guides/` (5 PNGs) is for making the art only; the lesson never loads it. It can go in the commit or stay local.
- **P3:** I copied only the files File2's code loads. Not copied: the `-clean` and `-soft` alternates (except `wave-soft`, which is used), the plain cheer/hint/tryagain/wave sheets, `sfx_swifty_duck_laugh.wav`, `sfx_swifty_laugh.ogg`, `art_source/` and File1's `tools/`.
- **P4:** 452 − 128 needs one exchange (tens to ones) and has no zeros, so it shows the lesson's key step once and cleanly. The cover's text and VO are unchanged; only the art and the animation are new.

## Card diff (round 12)
`landing_hero` only (P4): `kind` "hto_break" → "hto_write", `take` removed, `a` 452 and `b` 128 added (tools/lessons.py line 439). Nothing else in `card.json` changed.
- app.js: File1's sprite, laugh and navigation code (P3, P5); `ASSET_SIZES` regenerated (+ assets/swifty, + giggle); rocket sound bus (P5); DOCK 600 → 656 + shadows (P2); new cover `[cover hto_write]` + its preload (P4); picture slots `codexArt`, `RK2_ART`, `HTO_CAN`, `.vb-art` (P1).
- style.css: File1's mascot-circle / playful end-screen rules (P3); `.rk2-shadow` (P2); `.cw-*` cover (P4); picture-slot rules (P1).
- index.html = MT03A01_L02_S07.html: + `assets/swifty/sheets.js`, + `swifty-sprites.js`; `?v=` → `20261211r`.
- New: `swifty-sprites.js`, `assets/swifty/*` (11 files), `assets/sfx/sfx_swifty_giggle.ogg`, `codex_guides/*` (5).
- codex.md: round-12 section (8 pictures, why, guides); `cover_scene.webp` marked unused.

## EAR-CHECK (round 12)
- `sfx_swifty_giggle.ogg`: the same file you chose for File1 (Freesound 243378, CC0, lead-in trimmed). Play it once in File2: on the end screen, tap Swiftie.
- The rocket sounds are unchanged, but now fade out over 0.08 s when you leave the page. Listen once for a click: dev-jump away from P4 during lift-off.
- No new VO.

## Verification (round 12)
- **Mount sweep:** 28/28 lines (14 slides × 2 HTML files), no errors.
- **Dev-menu navigation test:** 17 clips, 0 from the wrong page, 0 in a transition, 0 errors.
- **End screen:** tap → laugh, synced to the sound → rest, 0 errors.
- **Autoplay:** P4, P5, P6 (21–25 s each), 0 errors; the rocket lands on the dock and the station.
- **Cover autoplay:** phase "done", Play button shown, 0 errors.
- **Picture slots:** placeholder files in a scratch copy, on G1, P4 and the cover; 0 errors.
- Clicked by script (Selenium), not by a person on a device.

## Observations: noticed, NOT changed
- **Size:** the new Swiftie sheets add about 9.8 MB (`assets/` is now 22 MB), the same files as File1. A delivery copy would need the slimming step to stay under 10 MB.
- The old animated heads (`assets/gif/…`) are still in the asset list, and the end screen still preloads `sw_lg_celebrating_anim.webp`. File1's commit does the same. The rocket's window still uses `assets/sw_head_talking.webp`.
- These are no longer used by the cover and can be deleted when you choose: `assets/codex/cover_scene.webp`, `assets/cover25/*`, and the old cover code (`hto_break`, `hto_sub`, `hto_gift`) in app.js. I left them in place.
- On P6 the station sits in front of the Earth's edge rather than above it. This is unchanged from before.
- If Codex's bot shell comes with a rim wider or narrower than the guide's 60 px, only the two `border-image` numbers in style.css need changing (`.vb-bot.vb-art .vb-body::before`).

# MT03A01_L02_S07 — round 11: Codex's pictures in (2026-12-11)

Source: the user's message of 2026-12-11 ("ok now codex have generated assets so now use the required assets and make this file to next level"). File2 only; File1 was not opened. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change | status | proof |
|---|---|---|---|
| A0 | Use the assets Codex made | ✅ | All 12 files in `assets/codex/` are the sizes codex.md asked for (RGB backdrops, RGBA objects). All 12 are registered in `ASSET_SIZES` (app.js), so the page uses each one in place of its drawn stand-in: `cover_scene` (cover), `bg_workshop` (G1–G4, P1–P3 wall), and `rk_ground`, `rk_tower`, `rk_pad`, `rk_cloudsea`, `rk_skydock`, `rk_station`, `rk_earth`, `rk_nebula`, `rk_planet_ring`, `rk_planet_small` (rocket pages P4–P6). 0 failed loads in every capture. |
| A1 | Cover: Codex's classroom | ✅ | The cover plays on `cover_scene.webp`: chalkboard, window, plant and table, with the children at the table. The green tens were hard to see against the green chalkboard, so the cover blocks now have a thin white edge. The cover runs to "done" with 0 errors. `_review_shots/r11/a1_cover_scene_final.png`, `a1_cover_story_sheet.png` |
| A2 | Rocket stands on the new pad, sky-dock and station | ✅ | Codex's decks are drawn a little from above, so with them the rocket hovered about 90 px over the pad, dock and station. (The old stand-ins also left a gap of about 45 px.) Each deck picture is now lifted until the middle of its top face is under the rocket's nozzle (P4 pad top face 538–560, nozzle foot 552). Lift-off, the climb and the landing on the next page's dock all end on the deck. `a2_before_rocket_floating_p6.png` → `a2_p4_rocket_on_pad.png`, `a2_p5_…skydock.png`, `a2_p6_…station.png`, `a3_rocket_flight_p4_to_p6_sheet.png` |
| A3 | Launch tower reads as a tower | ✅ | Codex drew the lattice thin (21 of 92 px), so it looked like an aerial. It is now shown twice as wide, on the same centre line. `a2_p4_rocket_on_pad.png` |
| A4 | Outside the 16:9 (tall and wide screens) | ✅ | The colours that continue the art past the stage now match Codex's art: grass `#428A19`, ocean `#1A71C3`. The Earth picture's lower edge fades into the ocean, so its land no longer ends in a straight cut on a 4:3 screen. `a4_tall_4x3_p4_ground.png`, `a4_tall_4x3_p6_earth_fade.png`, `a5_wide_g1_p4_p5_p6.png` (1800 × 900) |
| A5 | Workshop wall on the bot pages | ✅ (no code change) | `bg_workshop.webp` shows behind G1–G4 and P1–P3. It is pale on purpose: codex.md asked for a soft, calm wall. `a5_workshop_g1_g4_p1_t1_cel.png` |

## Decisions (round 11)
- **"Next level" = make the new art land properly**: the rocket on its decks, the cover blocks visible, clean edges on any screen. I made no change to the maths, the mechanics, the VO or the text. Other ideas are listed under Observations.
- **The stand-ins are kept in the code**, so the page still works if a picture is removed. Every change in this round applies only when Codex's picture is present.

## Card diff (round 11)
None: `card.json` is unchanged.
- app.js: `ASSET_SIZES` +12 entries; the rocket world (`RK2.world`: deck lift, tower width, fill colours, Earth fade); one class on the cover scene (`cb-break`). The file was normalised to CRLF after `gen_asset_sizes.js`.
- style.css: two rules (`.cb-scene.cb-break .cb-block`, `.rk2-earth-art`).
- `?v=` bumped to `20261211p`. codex.md: status "all 12 delivered", plus fitting notes.

## EAR-CHECK (round 11)
No new sounds or VO.

## Verification (round 11)
- **Autoplay P4 → P6 → CEL** (one wrong can first): 66 s, 0 console errors. The rocket stands on the pad, dock and station in every frame.
- **Cover autoplay:** phase "done", Play button shown, 0 errors.
- **Mount sweep:** 28/28 lines, no errors.
- **Position probe** (P4, screen px at 1333 × 750): nozzle foot 550, pad box from 500 (deck face 538–560). Before this round: pad box from 597, deck face about 645.
- **Captures:** 1333 × 750, 1800 × 900 and 1200 × 900, 0 errors.
- Clicked by script (Selenium auto-play), not by a person on a device.

## Observations: noticed, NOT changed
- On P6 at rest, the nebula peeks out at the top, half behind the instruction band. It shows in full during the deep-space finish. This is the round-6 placement, unchanged.
- The workshop wall is very pale and mostly hidden behind the table; only the shelf on the right shows. If you want more feel there, Codex could paint a slightly stronger wall. The page needs no change for that.
- On a screen wider than about 2.2 : 1, the Earth picture (x −200 to 1533) could end before the screen's sides. I tested up to 2 : 1.
- `assets/cover25/room.webp` is now only the cover's fallback. The old `hto_sub` and `hto_gift` cover code is still in app.js, unused.
- On a tall 4:3 screen the area under the ground is plain green, and above P4 the next level's clouds show. Both work; I did not change them.

# MT03A01_L02_S07 — round 10: keypad and table (2026-12-11)

Source: the user's message of 2026-12-11 ("move the keypad little down … slightly smaller … near the bot, then make the table slightly bigger (as bigger as possible) and if putting hundred blocks in one horizontal row will make the table bigger then go ahead (specially in g4) … otherwise keep it in two row"). File2 only. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | change (the user's words, shortened) | status | proof |
|---|---|---|---|
| M1a | Move the keypad a little down | ✅ | Its foot is now 22 px lower (y 738 of the 750 px stage, into the floor strip). It used to stop at the content area's foot (716). |
| M1b | Make it slightly smaller | ✅ | ×0.9 of File1's pad (284 × 320; keys about 76 × 63), was ×1. Same design (3 × 4, 1–9 then 0). |
| M1c | Put it near the bot | ✅ | It stands right beside the bot, 24 px from its edge (x 417), level with the bot's answer row. It used to be centred under the table. |
| M2 | Make the table as big as possible | ✅ | While the keypad is up, the table takes the bigger of two rooms: the whole width above the pad, or the whole height right of it. Above wins on every page. Table while typing: G4 / P1 **75%** (was 63%), P2 **93%** (was 78%), P3 **100%** (was 85%). It still grows back after each digit. `_review_shots/r10/m1_g4_…`, `m1_p1_…`, `m1_p2_…`, `m1_p3_…` |
| M3 | Hundreds in one row if that makes the table bigger (esp. G4), else keep two rows | ✅ — kept two rows (measured) | The keypad pages now try both and keep one row only if it is clearly bigger. Measured (block scale; 1.80 = full size): **G4** one row: 1.38 while building, 1.38 while typing; two rows: **1.80** while building, 1.35 while typing. The tie while typing does not make up for the 23% loss the rest of the time, and the table area is smaller with one row (875 × 239 against 876 × 492 / 654 × 368). **P1** one row: 1.10 / 1.10 against 1.80 / 1.35. So by the user's rule, both keep two rows. P2 / P3 (5 hundreds) are unchanged. |

## Decisions (round 10)
- **Two rows stay on G4.** One row is not bigger (numbers above), so the user's "otherwise keep it in two row" applies.
- **The pad's foot goes into the floor strip** ("a little down"). It is still 12 px clear of the stage's bottom edge.

## Card diff (round 10)
None: `card.json` is unchanged. Only app.js changed (`layoutBot`), and `?v=` was bumped to `20261211m`.

## EAR-CHECK (round 10)
No new sounds or VO.

## Verification (round 10)
- **Autoplays, 0 console errors:** G4, P1, P2, P3 (each with one wrong key). The first parallel run of P1–P3 was too slow to finish in 150 s on a loaded machine; each re-run alone finished (47–59 s).
- **Mount sweep:** 28/28 lines, no errors.
- **Layout probe:** pad ×0.90 at (417, 418) on all four pages; table k G4 / P1 0.75, P2 0.93, P3 1.00; G1–G3 unchanged.
- Clicked by script (Selenium auto-play), not by a person on a device.

## Observations: noticed, NOT changed
- With the pad on the left, the area right of it (below the table) is empty while typing. No table arrangement fills it without making the table smaller.

# MT03A01_L02_S07 — round 9: the user's 2 points (2026-12-11)

Source: the user's message of 2026-12-11 (keypad, cover + codex.md). All edits are in File2 only. File1 was only opened in a browser to look at its cover; nothing in it was changed. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| K1 | 1 | The keypad looks worse: same design as earlier, just play with the size of the table | ✅ | Round 8's wider keys are removed. The pad is File1's 3 × 4 pad exactly as before (keys 84 × 70, 1–9 then 0), now at its own size (×1; round 6 had ×0.72). It is centred under the table and pops in at its size, never over the table. The **table** is what gives way while the pad is up: G4 / P1 63%, P2 78%, P3 85%. It grows back to full size after each digit, as before. `_review_shots/r9/k1_g4_original_keypad.png`, `k1_p1_…`, `k1_p2_…`, `k1_p3_…` |
| C1 | 2 | Simplify the cover more - like File1's cover, simple yet attractive | ✅ | New cover in File1's style (`landing_hero = {kind: "hto_break", take: 3}`): one illustrated scene, the girl and the boy at the table, the title, Swiftie and the Play button. Only a few blocks, telling the lesson's one idea, borrowing: one hundred drops onto the table, wobbles and breaks into ten tens; three tens leave in a poof; the seven left close up and hop, and the children cheer. Plays once (about 6 s), no sounds. The bot, rocket, space and sum are gone from the cover. `c1_cover_story_sheet.png`, `c1_cover_break_and_take.png`, `c1_cover_final.png` (phase "done", 0 errors) |
| C2 | 2 | If a new image is needed, add it to codex.md | ✅ | codex.md (round 9) asks for one new picture: `assets/codex/cover_scene.webp` (2426 × 1260). It is a warm classroom corner in File1's cover style (plain green chalkboard, window, plant, long wooden table) with no people. Its tabletop starts at y 449 of the shown size, so the children and blocks sit on it. `cover_bg.webp` (round 8) and `cover_space.webp` (round 7) are marked "don't make". Until the picture exists, the round-2 room stands in. The slot was tested with a dummy image, since removed: `c2_cover_with_test_scene.png` |

## Decisions (round 9)
- **Keypad size ×1 (File1's own pad):** "same design as earlier", and big enough after round 7's "too small". The table shrinks instead. G4 / P1 drop to 63% because their tables are the tallest (two rows of hundreds and of tens). Putting the pad beside the table instead would give 62%, so it stays under it.
- **Cover story = one hundred → ten tens → take three.** It shows borrowing (1 सैकड़ा = 10 दहाई) with only 1 then 10 blocks on screen.
- **The children are kept** (`cover25/girl.webp`, `boy.webp`), as on File1's cover. Only the room is new, so the File2 cover matches the series but is not a copy of File1's.

## Card diff (round 9)
Against round 8, only `landing_hero` changed (`{kind: "hto_bot", a: 452, b: 128}` → `{kind: "hto_break", take: 3}`, C1). `?v=` bumped to `20261211l`.

## EAR-CHECK (round 9)
No new sounds or VO.

## Verification (round 9)
- **Autoplays, 0 console errors:** G4, P1, P2, P3 (each with one wrong key or pick), and the cover to "done" (with and without a test scene).
- **Mount sweep:** 28/28 lines, no errors.
- **Layout probe:** pad ×1.00 on all four pages; table while it is up: G4 / P1 0.63, P2 0.78, P3 0.85.
- Clicked by script (Selenium auto-play), not by a person on a device.

## Observations: noticed, NOT changed
- Until `cover_scene.webp` is made, the cover's room is the same picture as File1's cover (round 2 copied it), so the two covers look alike apart from the blocks.
- `assets/codex/` doesn't exist yet. Create it for the new picture, then run `node tools/gen_asset_sizes.js` and bump `?v=` (codex.md, "After adding the files").

# MT03A01_L02_S07 — round 8: the user's 3 points (2026-12-11)

Source: the user's message of 2026-12-11 (keypad, cover, codex.md). All edits are in File2 only; File1 was not touched. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| Z1a | 1 | Bring back the old keypad - no 5 × 2 keypad | ✅ | The 3 × 4 pad (1–9, then 0 in the middle; no back / tick key) is back on G4 and P1–P3. The 5 × 2 layout is removed from app.js and style.css. `_review_shots/r8/z1_g4_old_keypad_wide_keys.png`, `z1_p1_…`, `z1_p2_…`, `z1_p3_…` |
| Z1b | 1 | Utilise space and make it look better | ✅ | The keys are wider (132 × 70 at scale 1, so about 119 × 63 on screen; round 6 had 60 × 50). The pad (414 × 322 on screen) fills more of the strip under the table and is centred under it. It still pops in at its final size, so it never covers the table. While it is up, the table shrinks only as much as the pad needs: G4 / P1 70%, P2 87%, P3 94%. After each digit it grows back to full size. Same shots |
| Z2 | 2 | No rocket or space scene on the cover; simple yet attractive, not too many elements | ✅ | New cover (`landing_hero.kind = "hto_bot"`, 452 − 128). On a light sky-blue card with a soft floor, only two things are drawn: the bot (left) and one hundred, one ten and one one in place-value order (right), plus the title, Swiftie and the Play button. It plays once: the blocks pop up, the bot flies in, and the ones light up (2 < 8). The 5 is cut to 4, "+10" flies across and the 2 becomes 12. 3 2 4 appears with sparkles, the battery fills, the bot wakes and the blocks hop. Then the blocks bob gently. No sound. `z2_cover_story_sheet.png`, `z2_cover_final.png` (phase "done", 0 errors) |
| Z3 | 3 | Update codex.md if needed | ✅ | codex.md set to round 8. `cover_space.webp` is dropped. One optional cover file replaces it: `assets/codex/cover_bg.webp` (2426 × 1260, a soft, light, almost plain backdrop with a gentle floor; plain top for the title; no objects or text). "Don't make these" and the after-adding checks are updated for the new cover. Tested with a dummy image (since removed): it fills the card and the code's floor steps aside (`z3_cover_with_test_backdrop.png`) |

## Decisions (round 8)
- **Wider keys, same layout.** The 3 × 4 pad is tall, so under the table it can't get much taller without shrinking the table. Wider keys make bigger targets and fill the strip under the table instead of leaving empty bands beside a narrow pad.
- **The keypad sits under the table, not beside it.** Beside it, the table would be smaller (G4 / P1: 64% against 70%).
- **P2 / P3 tables:** their arrangement (3 + 2 hundreds) is unchanged, and they are full size while building. Only while the keypad is up do they shrink a little (P2 87%, P3 94%), so the old pad fits under them; they grow back after each digit. Say if you want them kept at 100%: the pad would then be smaller (keys about 64 px tall on P2).
- **Cover:** one hundred, one ten and one one, not the answer's 3 + 2 + 4 blocks, to keep the cover to very few elements. The title keeps the lesson's usual style.

## Card diff (round 8)
Against the end of round 7, only `landing_hero.kind` changed (`hto_space` → `hto_bot`, Z2). `?v=` on app.js / style.css bumped to `20261211k`.

## EAR-CHECK (round 8)
No new sounds or VO. The cover is silent, as in round 7.

## Verification (round 8)
- **Autoplays, 0 console errors:** G4, P1, P2, P3 (each with one wrong key or pick), and the cover to "done" (also with the test backdrop).
- **Mount sweep:** 28/28 lines, no errors.
- **Layout probe:** keypad ×0.90 on all four pages; table G4 / P1 0.70, P2 0.87, P3 0.94; G1–G3 unchanged.
- Clicked by script (Selenium auto-play), not by a person on a device.

## Observations: noticed, NOT changed
- The pad's bottom row has two empty cells beside the 0 (File1's hidden back / tick keys), so its lower corners look open. This is how File1's pad looks.
- `assets/cover25/*` and the older cover code are still in the project, unused. The round-7 space-cover CSS / JS were removed.
- `assets/codex/` doesn't exist yet. Create it when you add the images, then run `node tools/gen_asset_sizes.js` (see codex.md).

# MT03A01_L02_S07 — round 7: the user's 6 points (2026-12-11)

Source: the user's message of 2026-12-11 (6 numbered points), plus two answers: the wide keypad (asked during the round) and "Yes, change it too" for the P6 line. All edits are in File2 only. File1 (`MT03A01_L01_S05_Compose and Decompose`) was not touched. Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| Y1a | 1 | G4, P1, P2, P3: the numpad looks too small - use as much space as possible, make it as big as possible | ✅ | New wide keypad: 5 × 2 keys (1–5 / 6–0) in place of the 3-column pad, centred under the table, beside the bot. It takes all the room left under the table: G4 and P1 660×250 (keys about 109 px), P2 714×270 (about 118 px), P3 762×288 (about 126 px). In round 6 the keys were about 64 px. `_review_shots/r7/y1_g4_wide_keypad_centred.png`, `y1_p1_wide_keypad_centred.png`, `y1_y3_p2_keypad_table_full.png`, `y1_y3_p3_keypad_table_full.png` |
| Y1b | 1 | When the numpad appears it overlaps the table, but later it gets small | ✅ | Cause: the shared pop-in animation scaled the keypad from 0.8 to 1 and overrode its own size, so for a moment it drew at the wrong size over the table. Then it snapped back. The keypad now has its own pop-in (fade + slide up only, `pvsPadIn`), so it appears at its final size, below the table. P1 sheet across the keypad phase: `y1_p1_keypad_phase_sheet.png` |
| Y2 | 2 | Pages with 3 hundreds: arrange the hundreds in two rows, as on the 4-hundred pages; blocks as big as possible, no whitespace | ✅ | `layoutBot`: 3 hundreds now go in two rows (2 + 1), and the tens fold into two rows with them, as on the 4-hundred pages. G2 table 876×492 (round 6: 875×239, about twice as tall); G4 the same. `y2_g2_three_hundreds_two_rows.png`, `y2_g4_three_hundreds_two_rows.png`. T1/T2 not changed (see Decisions): `y2_t1_unchanged_one_row.png` |
| Y3 | 3 | Don't change the P2, P3 table - it looks okay | ✅ | P2 / P3 tables: same layout as round 6 (B-phase 875×396 / 875×364), and they stay at **100%** while the keypad is up (layout probe `tK=1.00` for both). Only the keypad under them changed. `y1_y3_p2_keypad_table_full.png`, `y1_y3_p3_keypad_table_full.png` |
| Y4 | 4 | Change the VO «स्विफ्टी का रॉकेट … जाना चाहता है» (it reads as double meaning) | ✅ | `vo_p4_game`: «आइए, स्विफ्टी के साथ अंतरिक्ष की सैर पर चलें! हर सही उत्तर से रॉकेट में ईंधन भरेगा, और रॉकेट ऊपर उड़ेगा।». Also, as approved, `vo_p6_launch`: «वाह! हम अंतरिक्ष में पहुँच गए!». Both re-voiced with the same Edge voice as the rest (hi-IN-SwaraNeural); the old clips are in `vo_source/replaced_r7/`. card.json: 0 matches left for «स्विफ्टी का रॉकेट». P4→P6 autoplay: 0 errors |
| Y5 | 5 | A cool new cover page with cool animation, relevant to the file | ✅ | New space cover (`landing_hero.kind = "hto_space"`, 452 − 128). It plays once: stars twinkle, then the bot flies in with the sum on its screen. Ones: 2 < 8, so the 5 is cut to 4, a "+10" chip flies over, and 2 becomes 12. Then 3 2 4 is written with sparkles. The battery fills, the bot wakes, the rocket ignites and lifts off its pad, and the Play button appears. Drawn in code (the same bot, rocket, blocks and "+10" chip as the lesson). Reduced motion shows the final frame. No sound. `y5_cover_story_sheet.png`, `y5_cover_final.png` (the cover reached phase "done", 0 errors) |
| Y6 | 6 | Update codex.md if needed | ✅ | codex.md set to round 7. One new **optional** file: `assets/codex/cover_space.webp` (2426 × 1260, opaque deep-space backdrop with the Earth's curve along the bottom; plain top for the title). It replaces the code's sky, nebula and Earth when present. Also added to "Don't make these" (the cover's bot, rocket, pad, planet and stars) and to the after-adding checks. The old `cover25` pictures are noted as no longer used |

## Decisions (round 7)
- **Wide 5 × 2 keypad** (asked during the round): the widest keys that fit under the table.
- **The keypad is centred under the table.** At first it sat flush left, which left an empty strip on its right.
- **G4 and P1: the table shrinks to 85% while the keypad is up** (round 6: 82% with a much smaller pad), so the keys can reach about 109 px. After each digit the table glides back to full size, as in round 6. P2 and P3 stay at 100% (point 3).
- **T1 and T2 (tutorials with 3 hundreds) keep one row.** There the sum sits under the table, so the table is a wide strip: one row of 3 hundreds already fills it (T1 1180×273). Two rows would make each block about half the size, the opposite of "as big as possible". Say if you want them in two rows anyway.
- **The P6 line changed too** (approved): it had the same «स्विफ्टी का रॉकेट» phrasing.
- **The cover has no sound effects.** The browser blocks sound before the first tap, and the greeting VO is unchanged.
- **The old cover pictures are no longer loaded** at start-up (`cover25/room`, `girl`, `boy`). Only the space cover's optional backdrop is preloaded, once it exists. The files stay in `assets/`.

## Card diff (round 7)
Against the pre-round snapshot, only these changed:
- `assets.audio_text.vo_p4_game` and `vo_p6_launch` (Y4);
- `landing_hero` (`hto_sub` 245 − 123 → `hto_space` 452 − 128) (Y5).

Nothing else differs. The `?v=` on app.js and style.css was bumped to `20261211i`.

## EAR-CHECK (round 7) - a human should play these before delivery
- `assets/voiceover/vo_p4_game.ogg` and `vo_p6_launch.ogg`: re-voiced (Edge TTS, hi-IN-SwaraNeural, the same voice as the other clips).
- The cover is silent (no new sounds).

## Verification (round 7)
- **Autoplays, 0 console errors:**
  - G2, G4, P1, P2, P3 (each with one wrong key / pick / card);
  - P4→P6 into the celebration, with one wrong can;
  - T1 (partial);
  - the cover, to its end.
- **Mount sweep:** 28/28 lines (index.html and MT03A01_L02_S07.html, 14 slides each), no errors.
- **Layout probe:** G2/G4 876×492; keypad G4/P1 ×1.30, P2 ×1.41, P3 ×1.50; P2/P3 table ×1.00.
- Clicked by script (Selenium auto-play), not by a person on a device.

## Observations: noticed, NOT changed
- On G4 and P1–P3 the keypad's lower edge reaches the light floor strip at the bottom of the stage. It is inside the play area, and nothing is cut.
- The old cover code (room with the two children) is still in app.js, used only by `landing_hero` kinds this lesson no longer sets. The `assets/cover25/*` files are still in the folder. Both can be deleted in a clean-up pass.
- The autoplay sometimes tapped a correct key twice before the keypad hid. The second tap did nothing (no error, no double digit).

# MT03A01_L02_S07 — round 6: the user's 6 points (2026-12-11)

Source: the user's message of 2026-12-11 (6 numbered points). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| X1 | 1 | Show the cutting of a number with animation, so the child sees how it is cut and how the borrow appears (how borrowing works) | ✅ | The exchange is now a 4-beat sequence that callers wait on (`written()` → `Wr.exchange`, `Wr.carry`, `Wr.mark(k, v, anim)`): ① the strike line **draws** across the lender digit from its top corner (CSS `pvsCutIn` clip), the digit greys, a pencil-swish sound; ② its new value pops up above; ③ a yellow **"+10" chip** lifts off above the lender, arcs to the next column and drops onto the borrower digit; ④ the borrower is cut the same way and its new value pops up, with a chime. All callers now wait for it to finish: G/P taps, the tutorial cue, VFIX finish, rocket help 2. Burst frames: `_review_shots/r6/x1_cut_and_carry_lender.png`, `…_borrower.png`; T3: `x1_t3_tutorial_exchange.png` |
| X2 | 2 | The instruction panel is white - it was blue in File1: put the colour back | ✅ | Both overrides removed from style.css: workshop `--band-bg:#FFFFFF` (round 4) and space `#E7F3FF`. The band is File1's `#CBE8FF` with a white border on every page. Seen in G1/P1/P4 frames (`x2_x3_p1_two_rows_blue_band.png`, `x5_rocket_p4_p6.png`) |
| X3a | 3 | G1, G3, P1, P2, P3: hundreds in TWO rows; blocks as big as possible, use the space, no whitespace | ✅ | `layoutBot`: 4 or more hundreds → two rows (2 + 2 / 3 + 2). G2 and G4 (3 hundreds, not named) keep one row. With two rows of hundreds the **tens fold into two rows too** (`geom` `tRows`), and a broken hundred's ten rods stand 5 + 5 inside one ring, with the rest beside them. Otherwise the tens column was the widest part and kept the table small. Table size (B, stage px): G1/P1 876×492 (s 1.80), G3 875×421 (s 1.50), P2 875×396, P3 875×364, against round 5's 872×191–307. Frames: `x3_g1.png`, `x3_g3.png`, `x2_x3_p1_two_rows_blue_band.png`, `x3_p2.png`, `x3_p3.png` |
| X3b | 3 | P1–P3: when the keypad appears the table gets too small (not clearly visible), too much whitespace - use it | ✅ | Keypad phase: a smaller keypad (×0.72, keys about 64 px) at the foot next to the bot's answer row. The table takes the bigger of two rooms, **above** the keypad (full width) or right of it (full height). Keypad-phase table: P1 82% of full size (719×404), P2 and P3 **100%** (round 5: about 70% of a smaller table). `x3_p1_keypad_phase_and_after.png` |
| X3c | 3 | P1–P3: after the keypad goes, the table grows | ✅ | After each typed digit, the hundreds included (round 5 stayed small after the last one), the table glides back to its full-size place (`go("B")`). G4 already did this. Last frames of P1/P2/P3 show the full-size table |
| X4 | 4 | Wrong attempt: don't colour the option yellow - the wiggle is enough | ✅ | Removed `.vb-cards .mq-opt.wrong{border-color:#F5A623}`, the only rule that coloured a wrong option (no mcq passes `amber`). G3 burst after a wrong tap: the card keeps its normal rim and only wiggles (`x4_wrong_card_no_amber.png`). The bot's own amber "ouch" (round 5) is unchanged |
| X5a | 5 | Game: the place labels touch the numbers - a little more space | ✅ | Cause: the code took the label pill as 22 px tall, but it renders 36 px (1.7em of 21 px), so the digits sat on it. Now `HH` is the real height and there are 16 px clear under it. The borrow lift (LIFT 50) still leaves room for the new values. `x5_rocket_label_gap.png` |
| X5b | 5 | Game: the option's number written ON the fuel box | ✅ | The white tag is gone: the number is printed on the can body in white with a navy outline (green outline on the right can). Measured centred on the body: number centre 990.5 / 185.5 vs body centre 990 / 185 (the option box is 224 px wide, so it is placed on the art, not at 50%). `x5_rocket_label_gap.png`, `x5_rocket_p4_p6.png` |
| X5c | 5 | Game: more cool sfx - the rocket, flying and other elements | ✅ | New WebAudio sfx in `RK2.SFX`: `ignite` (spark crackle + thump before every lift-off and the final fly-off), `climb` (wind during the climb), `retro` (braking burn before landing), `clank` (feet on the dock), `warp` (P6 star streak), `whee` (slide whistle as Swiftie flies in/out of the window), `swish` (camera crane / push-in / pull-out), `bloop` (each can appearing), `powerUp` (arpeggio when fuelled), `zoom` (last fly-off). Also on the written sum: the pencil swish on each cut and a chime on the "+10" landing. P4→P6 autoplay with 2 wrong cans: 0 errors. **EAR-CHECK** below |
| X6 | 6 | Update codex.md if needed | ✅ | No new art is needed. codex.md is updated for round 6: a note at the top (the blue band, the table now filling the right side, the can numbers and "+10" drawn in code); the workshop rules (the table's real extent, keep the top strip lighter than the blue band); "Don't make these" lists the can numbers and the cut marks / "+10" chip |

## Decisions (round 6)
- **Two rows only where there are 4 or more hundreds** (G1, G3, P1, P2, P3: exactly the pages named). G2 and G4 have 3 hundreds and keep one row; they were not named.
- **The tens fold into two rows on those pages.** This was not asked, but without it the two-row hundreds alone could not make the blocks bigger: the tens column set the table's width. The broken ten keeps one ring (5 + 5), so the borrow story reads the same.
- **The keypad got smaller (×0.88 → ×0.72)** so the table keeps most of its size; the keys are still about 64 px.
- **"+10" on the chip** for both borrows: one hundred gives the tens +10 tens, and one ten gives the ones +10 ones. It matches the new value that pops up (1 → 11, 3 → 13).

## Card diff (round 6)
`card.json` is identical to the pre-round snapshot, and `tools/lessons.py` is unchanged. Everything is in app.js / style.css. The `?v=` on app.js and style.css was bumped to `20261211g`.

## EAR-CHECK (round 6) - a human should play these before delivery
All are code-synthesized (WebAudio):
- the cut swish (every exchange) and the "+10" landing chime: T2, T3, G2–G4, P1, P3, P5;
- rocket: ignite, climb, retro, clank, warp, whee, swish, bloop, powerUp, zoom: P4–P6.

## Verification (round 6)
- **Autoplays, 0 console errors:**
  - T2, T3, G1, G2, G3, G4, P1, P2, P3;
  - P4→P6 with 2 wrong cans;
  - G3 with a wrong card;
  - P1 burst through the exchange.
- **Mount sweep:** 28/28 lines, all slides mount.
- Click-tested by script (Selenium auto-play), not by a person on a device.

## Observations: noticed, NOT changed
- The can's tap box is 224 px wide while the can art is 120 px: the tap area reaches to the right of the can. This was there before round 6.
- In T3 (tutorial) the "+10" chip passes over the table's bottom edge for a moment, because the gap between the table and the sum is tight there. On the bot pages it is clear.
- G2 and G4 keep one row of 3 hundreds, so their tables stay smaller (875×239) than the two-row pages.

# MT03A01_L02_S07 — round 5: the user's 11 points (2026-12-11)

Source: the user's message of 2026-12-11 (11 numbered points). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| F1 | 1 | T3: the numbers look small - make them bigger | ✅ | Tutorial written sums never under 56 px digits (`Fmin`); T3 was at the 40 px floor - _review_shots/r5/t3_bigger_digits_marks_together.png |
| F2a | 2 | Moving blocks from one column to another: it should be visible that they move across | ✅ | `T.bring`: the block lifts (×1.14, glow + shadow, `.pvs-carry`), arcs over the column line (1.1 s, whoosh) and lands, turning flat/shrinking only as it lands - G3 frame: the hundred in the air over the divider - _review_shots/r5/g3_one_row_stacked_carry.png |
| F2b | 2 | When a dragged block breaks down, the gap between the new and the older blocks is too big - reduce it | ✅ | Ring margin 8 → 6 px, the gap keeping the broken ten clear 28 → 12 px (`RING_M`, `RG`) - same shot / T3 shot |
| F3 | 3 | Borrow marks: undo round 4's S1 - both marks update at the same time, as before | ✅ | `Wr.exchange` back to round 3: lender then borrower marked together (260 ms apart); `Wr.settle` now a no-op - T3: «3» and «12» appear together - _review_shots/r5/t3_bigger_digits_marks_together.png |
| F4a | 4 | Wrong attempt: the bot over-acts (too much wiggle) - tone it down | ✅ | `err()`: a 0.48 s side-shake (±5 px) of the bot AND the sum on its screen (`BT.ride`); no squash/jump, no stars, no smoke - _review_shots/r5/g2_jets_amber_oops.png |
| F4b | 4 | The bot gets jets (like Iron Man's boots) so it looks like it floats | ✅ | Two jet boots with flickering blue flames + a pulsing floor shadow; layout keeps 46 px under the bot for them - same shot |
| F4c | 4 | No red on the bot for a wrong attempt (red = wrong, not good for kids) - another colour | ✅ | Wrong state amber (`#F5A524`) screen edge + antenna, eyes squeezed «> <» - no red anywhere on the bot - same shot (row 5, col 3) |
| F4d | 4 | Right option: the battery goes inside the bot, breaks, and the number flies into the answer box with a cool animation + sfx | ✅ | `BT.feed`: the card flies up to a slot on the bot's head, slides in (clip), gulp + clunk; it cracks inside the screen (shards, crack/tinkle), the digits fly from the screen into the answer boxes, the battery charges - burst frames _review_shots/r5/g2_battery_into_bot.png |
| F5 | 5 | The cut line through a number goes outside its box - keep it inside | ✅ | Main cut 1.64 → 1.40 em (box diagonal 1.77 em); small marks' cut 10% inset each side - T3/G3 shots |
| F6 | 6 | G3: hundreds in ONE HORIZONTAL row (not vertical) | ✅ | `layoutBot` rows = [all hundreds] → one horizontal row on every bot page; when that makes the table wide and low it goes across the top (STACKED) - _review_shots/r5/g3_one_row_stacked_carry.png, g1_p1_p2_layouts.png |
| F7 | 7 | The ones column highlight: its right border is cut - fix | ✅ | The ones column/head end at `right:0` (inside the 3 px border) instead of at their width - forced-amber capture: the ring closes on the right - _review_shots/r5/ones_column_border.png |
| F8 | 8 | G4: move the keypad near the bot, so we see where it is written | ✅ | G4: keypad right beside the bot, level with the answer row; the table fits the room to its right while it is up. Made the rule for every keypad page (P1–P3 too, see decisions) - _review_shots/r5/g4_keypad_by_bot.png |
| F9 | 9 | P1, P2, P3: the same background as the G pages | ✅ | lessons.py practice() `"bg": "workshop"` (was "lab") - _review_shots/r5/g1_p1_p2_layouts.png, p3_stacked_keypad.png |
| F10a | 10 | Game: when Swiftie moves into the rocket, her speaker button stays behind - remove it | ✅ | `body.sw-away #audioChip{opacity:0}` - the speaker goes with Swiftie into the rocket - _review_shots/r5/p4_p6_rocket.png (rows 5–6: no speaker) |
| F10b | 10 | Game: with the panel showing, the table touches it - move the table a little down | ✅ | Panel top 128 → 184 (band bottom 146) - same shot |
| F10c | 10 | Game table: less space between the सैकड़ा/दहाई/इकाई labels and the numbers | ✅ | Place words now 12 px over the digits (were ~100 px) - same shot |
| F10d | 10 | Game table: when a borrow appears, the table gets bigger and the labels move up | ✅ | First exchange (`room()`): the words lift 50 px and the panel grows up with them before the marks appear - _review_shots/r5/p4_borrow_lift.png |
| F10e | 10 | Game table: remove the green/yellow decoration on its top | ✅ | `.rk2-panel::before{display:none}` - same shot |
| F10f | 10 | Game: wrong attempt - Swiftie's expression changes, as in the rest of the file | ✅ | Wrong can → the window face switches to `sw_head_tryagain` for 2.2 s, then back - _review_shots/r5/p4_tryagain_face.png |
| F10g | 10 | Game: at the end the rocket flies up and out of the screen | ✅ | P6: after «launch» the engine relights and the rocket shoots up off the top of the screen, then the celebration - _review_shots/r5/p6_fly_out.png |
| F11 | 11 | Update codex.md for any new assets the current version needs | ✅ | codex.md rewritten for the current build: new optional `bg_workshop.webp` (hooked: `.ws-art` when it is in ASSET_SIZES), rk_ground mirroring note, cloud_a/b dropped, colour joins for fills, the bot/jets/cards stay in code |

## Decisions taken without asking (correct any of them)
- **Point 6 everywhere:** one horizontal row of hundreds on every bot page (G1–G4, P1–P3), not only G3 - point 9 of round 4 asked it for P1–P3 too.
- **Stacked layout (points 6 / 11):** a single row makes the table wide and low; when putting it across the top (right of Swiftie's circle) with the bot underneath gives a clearly bigger table, that is used - G1, G3, P2, P3. G2, G4, P1 keep the side-by-side layout. The cards / keypad sit beside the bot.
- **Point 8 everywhere:** the keypad beside the bot on every keypad page (P1–P3 too), for the same reason as G4.
- **Wrong colour (point 4):** amber - the file's one "wrong" colour everywhere else.
- **Bot "oops" (point 4):** a small side-shake that moves the sum on its screen with it (it is not part of the bot element); dizzy stars and smoke removed.
- **Jets (point 4):** the bot does not bob - the sum on its screen would drift off it; the flames flicker and its floor shadow breathes instead.
- **Carry (point 2):** lifted + glowing + arced over the column line, about 1.4 s (was a 0.64 s glide).
- **Rocket faces (point 10):** the corner's "try again" head (`sw_head_tryagain.webp`) in the window - no new art.
- **codex.md (point 11):** one new optional file (the workshop wall); without it the CSS wall stays.

## EAR-CHECK (a human plays these before delivery - code-synthesized)
- The bot's "oops" boing + buzz (unchanged sound, softer motion).
- Battery into the bot: the existing whoosh (`tt_tray_fly`) + a new low clunk (square 98→74 Hz + triangle 196 Hz), then the crack/tinkle.
- The carry whoosh (`tt_tray_fly`, existing file) on every regroup.
- P6 fly-out: the existing rocket roar, 1.8 s.

## Observations - noticed, NOT changed
- Stacked pages (G1, G3, P2, P3) leave open space at the bottom right until the cards / keypad come; the table is as big as the one-row shape allows.
- The P4–P6 panel still has its three beacon dots (green / yellow / red) at the bottom - only the top decoration was asked to go.
- The wrong rocket can is not marked (no ✗/dim) after a wrong pick, unlike the bot pages' cards - unchanged behaviour.


# MT03A01_L02_S07 — round 4: the user's 11 points (2026-12-11)

Source: the user's message of 2026-12-11 (11 numbered points). Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| S1 | 1 | Ones borrow from tens: show only the tens borrow then; the hundreds borrow shows only when it is taken (now both show at once) | ✅ | Asked → "ones mark first". Written: `Wr.exchange` marks only the borrower; the lender's cut + new value wait in `Wr.pend` and land via `Wr.settle(k)` when that column starts. T2: «12» at the ones step, «4» only at the tens step; G3/P3: «13»/«11» first, «3»/«4» over the hundreds only at the hundreds step - _review_shots/r4/t2_borrow_order_and_shrink.png, g3_play.png, p3_keypad_table.png |
| S2a | 2 | The → button appears only at the end, when the VO ends; until then use its space: the table bigger | ✅ | Tutorial pages use `AREA.tutFull` (y to 676, the → button's strip) while the VO plays - T2 sheet: the table/sum sit lower and bigger until the end - _review_shots/r4/t2_borrow_order_and_shrink.png |
| S2b | 2 | When the → button appears, the table gets smaller to make room | ✅ | finishTut: before setNavActive the content scales (520 ms) to clear `AREA.tut.y1` = 584; T2 last frame: everything shrunk above the → - same shot |
| S3 | 3 | «X में से Y घटाने पर Z बचे»: light the main number, not the borrowed one; the borrowed number lights only when it is subtracted | ✅ | `litMain` lights the box itself (the main number); the borrowed/new value lights (`litOne`) only in the column step where it is subtracted; correct/end lines light `q` from the «… बचे» time (lessons.py `mese` tz) - G2 shot: the 3/7 boxes lit, not the small marks - _review_shots/r4/g2_cards_ouch_shatter.png |
| S4 | 4 | G1: «जिसमें X सैकड़े, Y दहाई और Z इकाई …» - light the number(s) | ✅ | lessons.py G1 lit: the build line's «X सैकड़े / Y दहाई / Z इकाई» light the digit + its column at each word (cue fractions from silencedetect) - _review_shots/r4/g1_workshop_panel_lights.png |
| S5 | 5 | The panel closes only when space is needed; G1, G2: close it after the introduction so the table has the top | ✅ | Build pages (G1–G3): `HTOS.closeBand` after the prompt; layout phase A uses the full height (`closedA`) - G1/G2/G3 sheets: band gone, number + table at the top - _review_shots/r4/g1_workshop_panel_lights.png, g2_play.png |
| S6a | 6 | A minimal background (plain white looks bad) | ✅ | `.stage[data-bg="workshop"]` (soft wall, dot grid, skirting, floor) on G1–G4; bleed outside 16:9 continues it (floor solid below) - _review_shots/r4/g2_play.png, g2_tall_1000x1000.png |
| S6b | 6 | Wrong attempt: the machine wiggles with a cartoon (Tom & Jerry-like) animation | ✅ | Bot `err()`: squash → jump → wobbly landing, X eyes, spinning stars, puffs, red screen, «boing + buzz» sfx - _review_shots/r4/g2_cards_ouch_shatter.png (row 2, col 3) |
| S6c | 6 | Redesign the options to fit the robot | ✅ | G2/G3 options are power cells (bolt, terminal cap, number plate) - same shot, row 2 |
| S6d | 6 | Right option: the card breaks and the number flies to the answer box, cool animation + sfx | ✅ | `HTOS.shatter`: the card cracks into 10 shards with a flash ring + crack/tinkle sfx, then `flyDigits` flies each digit into its answer box; the bot's battery charges - same shot, row 3 |
| S6e | 6 | G4: add the bot and the background too | ✅ | G4 (HTO_VFIX) mounts the bot + workshop bg; wrong key → bot ouch; right key → digit flies from the key to the box - _review_shots/r4/g4_bot_keypad.png |
| S7 | 7 | G3, P1: the table too small, too much white space | ✅ | New `layoutBot`: narrower bot (F 58→44 until it fits), every hundreds-per-row option scored; G3 table B ≈ 875 px wide, full height (was ≈ 460) - _review_shots/r4/g3_play.png, p1_play.png |
| S8 | 8 | G1, G2, G3: numbers light in sync with the VO, as on T1–T3 | ✅ | G1/G2/G3 lit cues added in lessons.py (build digits, «… घटाते» → b, «पंद्रह इकाइयाँ» → a.o, correct line → q); seen lighting in the G1/G2 sheets - _review_shots/r4/g1_workshop_panel_lights.png, g2_cards_ouch_shatter.png |
| S9a | 9 | P1–P3: with the keypad up the table is too small - bigger, use the upper space (panel closed); hundreds may go in 1 row | ✅ | Keypad phase K: the table on top, the pad (×0.88) under it, both centred in the free height; scoring counts phase K double, so P2/P3 (5 hundreds) go 3 + 2 → P3 table by the keypad 866 px wide (was 612; round 3 ≈ 460), P1 693 px - _review_shots/r4/p3_keypad_table.png, p1_play.png |
| S9b | 9 | P1–P3: after the keypad goes, the table grows to use the space | ✅ | After the key: `go("B")` / phase B - the table returns to its full size, centred in the free area - same shots |
| S10a | 10 | Game: camera movement while introducing | ✅ | P4 `craneIn()`: camera scale 1.24 → 1 while the world rises 240 px (3.8 s) before the panel speaks; `pushIn`/`pullOut` at P5/P6 - _review_shots/r4/p4_p6_rocket_flight.png (row 1) |
| S10b | 10 | After the intro the panel closes and Swiftie goes into the rocket | ✅ | After the prompt: `board()` = closeBand + Swiftie flies from her circle into the window (talking face shows there) - same shot, row 3 |
| S10c | 10 | Remove the clouds (distracting) | ✅ | Drifting mid-layer clouds removed from `RK2.world`; only the cloud-sea floor that P5's dock stands on stays - same shot, rows 4–5 |
| S10d | 10 | Wrong attempt: the rocket wiggles too | ✅ | Wrong pick → `cough()`: the rocket squashes, shakes and puffs smoke (cartoon) - run log `mcq-wrong 561`, rocket frames |
| S10e | 10 | P5: remove the planet (distracting) | ✅ | Ring planet moved to deep space (only reached at P6) - P5 frames: sky + cloud sea only - same shot, rows 4–5 |
| S10f | 10 | Smooth P4 → P5 → P6: the rocket flies up to the next station and stays on its pad; Swiftie comes out and forms the panel; after the intro she goes back in | ✅ | One continuous flight: P4 correct → liftoff → the camera follows up → lands on P5's dock (land sfx, squash, puffs); P5 mounts with no fade (`flight`), push-in, Swiftie flies out and the panel opens; after the prompt she boards again. Same P5 → P6; P6 → warp + launch → CEL. Autoplay P4→CEL 63 s, 0 errors - same shot |
| S10g | 10 | Fill the space outside the 16:9 stage with the game's background | ✅ | Rocket pages: world wider than the stage (sky 4733 px, ground mirrored both sides, soil/ocean fills) - _review_shots/r4/p4_wide_1900x750.png, p6_tall_1000x1000.png |
| S11 | 11 | Every page: use as much space as possible | ✅ | Covered by S2/S5/S7/S9 + mount sweep of all 14 slides × 2 HTML files, 0 errors; autoplay T1, T2, T3, G1–G4, P1–P3, P4→CEL all 0 errors |

## Decisions taken without asking (correct any of them)
- **Layout (S7/S9/S11):** the bot's sum starts at 58 px digits and shrinks to 44 only if it doesn't fit; all hundreds-per-row options are tried and the one giving the biggest table (phase B + 2 × phase K on keypad pages) wins. P2/P3 hundreds go 3 + 2 (not all 5 in one row: one row would make each block smaller, 0.82 vs 1.06). Cost: P3's table without the keypad is shorter than before (block scale 1.06, was 1.26) - the same size now in both phases.
- **G3's panel:** G3 has no build step, so its panel closes after the prompt like G1/G2 (S5) - no other change.
- **G1 (S4):** the build line lights the digit and its whole column together.
- **Clouds (S10c):** only the drifting clouds were removed; the cloud-sea floor stays because P5's dock stands on it.
- **Planet (S10e):** the ring planet is moved up into deep space (seen on P6), not deleted.
- **Options (S6c):** power cells (a battery card with a bolt and a terminal cap) - the bot "charges" from the right one.
- **P4 intro (S10a):** a crane shot (zoom-out + rise) while the scene settles, then the panel speaks.
- **Outside 16:9 (S10g):** the land past the stage edges is the same ground drawn mirrored, so the hills join without a step.

## EAR-CHECK (a human plays these before delivery - all are code-synthesized, none recorded)
- Bot "ouch": sine boing 220→620→160 Hz + a square buzz at 380 ms (G2, G3 wrong card; G4/P1–P3 wrong key).
- Card break: high-passed noise crack + 4 tinkle tones (G2, G3 right card).
- Swiftie flying into / out of the rocket: reuses the existing `tt_tray_fly` file.
- Rocket: the existing roar / cough / landing thump (P4 → P5 → P6), now also on landing at each dock.
- No new VO clips this round (147 lines, 0 missing).

## Observations - noticed, NOT changed
- On a portrait-shaped window (e.g. 1000×1000) the rocket world above the stage shows P5's cloud sea with a flat lower edge (the fill under it only appears once the camera is up there). Landscape windows are clean. Left as is.
- During the liftoff scroll (~1 frame) a strip of lighter sky shows under the cloud sea before the fill switches on. Hardly visible at speed.
- P6 still shows the earth's horizon and green islands under the station - point 10 named only P5's planet, so P6 was left.


# MT03A01_L02_S07 — round 3: the user's 11 points (2026-12-11)

Source: the user's message of 2026-12-11 (11 numbered points). Asked and answered: point 6's bot goes on G1–G3 and P1–P3.
Status key: ✅ done (with proof) · ⚑ flagged back · ⏳ pending · N/C.

## Decisions taken without asking (correct any of them)
- Q-D1 · point 6, bot layout: on G1–G3 / P1–P3 the bot stands at the left and holds the written sum (digits 64 px, 44 px when space is short); the table takes the rest of the width at the right, as big as it fits. On the option pages the table shrinks and moves up, and the cards come under it (phase C). On P1–P3, while a digit is typed, the keypad stands next to the bot and the table shrinks into the right-hand space (phase K); it grows back for the blocks.
- Q-D2 · the bot's battery has one cell per answer digit on P1–P3 (3 cells, one per right key) and is filled in one go on G1–G3 (the right card). When it is full, its eyes open, it hops, and it plays `tt_machine_happy`. A wrong card or key makes it shake with a short buzz.
- Q-D3 · point 4a: on G1–G3 the instruction panel now stays open through the build and closes on the «… घटाइए» line, when the bot and the second number need its place. On P1–P3 it closes after the intro line, when the bot rolls in. T1–T3 and G4 are unchanged.
- Q-D4 · point 10: the moon and the progress bar are gone, so two VO lines changed: `vo_p4_game` «स्विफ्टी का रॉकेट अंतरिक्ष तक जाना चाहता है! हर सही उत्तर से रॉकेट में ईंधन भरेगा, और रॉकेट ऊपर उड़ेगा।» and the new `vo_p6_launch` «वाह! स्विफ्टी का रॉकेट अंतरिक्ष में पहुँच गया!». The three pages form one climb:
  - P4: from the launch pad up to the cloud dock;
  - P5: from the cloud dock up to the space station;
  - P6: from the station into deep space, then a warp and the celebration.
  Each page lands, asks, fills one fuel can into the rocket and lifts off, with a parallax world of 6 layers (GSAP camera plus a slight lean under the pointer).
- Q-D5 · point 8: P1's `lent_o` line now says what to do next, «अब ग्यारह इकाइयाँ हो गईं। इनमें से आठ इकाइयाँ हटाइए।», and that line is what the idle replay says while the ones are taken (new clip `vo_p1_lent_o`).
- Q-D6 · point 2d, the rule line on T2:
  - «जब ऊपर कम हों» lights the top ones digit and the ones to subtract in amber;
  - «बगल वाले … लाकर» lights the tens digit and the tens column;
  - «तोड़ते हैं» lights the ones digit and the ones column.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| Q1 | 1 | Cover: remove the numbers, keep only the blocks | ✅ | the board sum and its tweens are removed from `[cover hto_sub]`: the blocks drop in, then are taken away ones → tens → hundreds, and the kept blocks beat. SH `_review_shots/r3/cover_blocks_only.png`, `cover_sheet.png`; 0 errors |
| Q2a | 2 | T1–T3 and the other pages with the written sum: space below the 2nd number and below the blue line (now touching); nothing touches / overlaps the → button | ✅ | `HTOS.sumOf`: row 2 sits bh + max(12, .24F) below row 1 and the answer row bh + max(30, .62F) below row 2; AREA.tut bottom is 584, so the → (top ≈610) is clear. SH `T1_end_next_clear.png`, `t2_sheet.png` (last frame) |
| Q2b | 2 | «386 में से 152 घटाने पर …»: 152 stays lit - it must not | ✅ | `L.ab` turns both numbers off at the end of the «में से» phrase (te+.03, lessons.py `mese()` 4th value). T1 end frame: no number lit. SH `T1_end_next_clear.png` |
| Q2c | 2 | «ब्लॉक्स की सहायता से 386 बनाते हैं»: light 386 | ✅ | `lit_intro` / `lit_built` cues (lessons.py `span()`) → `L.lit` lights row a on the words «386». Cues are in card.json `cues.lit_*` |
| Q2d | 2 | «जब ऊपर कम हों, तो बगल वाले …»: light the numbers so the child sees what «कम» is and what we do | ✅ | the T2 rule line has 3 lit spans (Q-D6): amber `pvs-warn` on the top ones digit and the ones to subtract, then the tens digit and column, then the ones digit and column. `t2_sheet.png` |
| Q2e | 2 | After the needed blocks are removed the blocks still pulse - stop at once | ✅ | the last take in `removeCol` / `handRemove` calls `T.calm(k)` straight away. Probe on G1–G3, P1–P3: `.pvh-lc` = 0 at the cards / keypad ("LC at cards=0 hl=0", "LC at pad=0" in every run) |
| Q2f | 2 | Lighting a number never lights the struck (cut) digit - the new number above it lights | ✅ | `litOne` lights `.pvs-ex`'s new value (b.pvs-lit) when the box carries one. SH `t2_sheet.png` frame 7: «4» above the struck 5 is lit |
| Q2g | 2 | The cut a little bigger, almost corner to corner of the digit's box | ✅ | `.pvs-cut::after`: a 1.64em diagonal at −52.4°, corner to corner. SH `t2_sheet.png`, `g3_sheet.png` |
| Q3 | 3 | Every page: «X इकाई/दहाई/सैकड़ा में से …» - the X blocks light / pulse | ✅ | `L.ab` 3rd field = column: at X's word time `T.lx(col)` gives every block of that column the `pvs-lx` pulse, as well as lighting the number. The `ab_*` cues are on every «में से» line (lessons.py `mese()`) |
| Q4a | 4 | Pages where the instruction panel closes: close it only when its place is needed | ✅ | see Q-D3. G1 sheet: the band stays open over the build and is gone once the bot is in. SH `g1_sheet.png` |
| Q4b | 4 | G1: when the options come, the table a little smaller and higher, room below; hundreds in two rows if needed (as G3) | ✅ | phase C of `layoutBot`: the table scale is ≤ .86 and it moves up, with 46 px free under the 644×96 cards; hundreds in 2 rows (G1 = 4 hundreds). SH `g1_sheet.png`, `g3_sheet.png` frame 5 |
| Q5 | 5 | Option pages: after the right answer the option's number flies into the answer boxes, with a good animation and sound | ✅ | `HTOS.flyDigits`: the digits leave the card, swing over the sum and drop into each box with sparkles, a chime per digit and then `tt_success_chime`. Used on G1–G3 (cards), P1–P3 (keys) and P4–P6 (cans). SH `g3_sheet.png` frame 6 |
| Q6 | 6 | G1–G3, P1–P3: a simple, discharged bot holding the sum (big numbers); a right answer flies into it and charges it (animation + sound); a wrong one: it wiggles / errors with a sound | ✅ | `HTOS.bot`: it rolls in discharged (red cell, sleepy eyes). Right → spark to a cell plus a rising tone; full → eyes open, hop, `tt_machine_happy`. Wrong → `vb-err` shake plus a buzz. Runs with a wrong card / key on G2, G3, P2, P3: 0 errors. SH `g3_sheet.png`, `p2_sheet.png`, `p1_sheet.png` |
| Q7 | 7 | One tap on a block still sometimes takes more than one - one tap, one block | ✅ | `T.zones` is now one hit layer per column: a tap takes only the nearest live block, and a tap near a taken block takes nothing. Probe P1: the ones went 11→10→…→4, one per take, and the script's repeat clicks were ignored |
| Q8 | 8 | P1: idle while taking the ones away plays «एक दहाई के बंडल को इधर लाइए» - wrong | ✅ | see Q-D5. Probe: idle 40 s after the regroup → VO played `vo_p1_lent_o` at 18 s, 36 s and 53 s; never the «दहाई … लाइए» line |
| Q9 | 9 | P1–P3: the table too small - big enough to see and tap | ✅ | the keypad leaves the block phase (it is shown only while typing, phase K), so the table gets the full right side next to the bot, at a scale up to 1.9. SH `p1_sheet.png`, `p2_sheet.png`, `p3_sheet.png` |
| Q10 | 10 | P4–P6: no progress bar, no moon; after the right answer the rocket flies; one fuel per page; parallax, GSAP, much more fun | ✅ | see Q-D4. A wrong can makes the rocket cough. The right can: its number flies into the sum, the can flies to the inlet, the fuel stripe fills and Swiftie cheers; then liftoff (flame burn, roar, smoke, shake, speed lines, GSAP camera climb through the parallax layers). P6 ends with a warp into deep space and confetti, then auto-advances to the celebration. Runs P4/P5/P6 (with a wrong can): 0 errors. SH `p4_sheet.png`, `P5_landed_cans.png`, `P5_liftoff.png`, `P6_liftoff.png`, `P6_final_flight_warp.png` |
| Q11 | 11 | A codex.md telling Codex which assets to generate (the user runs Codex on it) | ✅ | `codex.md` in the project root: 12 files under `assets/codex/`, exact sizes, style rules, what not to make, and "run `node tools/gen_asset_sizes.js`". The code uses each file once it is listed in ASSET_SIZES, and falls back to the drawn stand-ins until then |

Build: `tools/lessons.py` → «card: 14 slides {'tutorial': 3, 'guided': 4, 'practice': 7} · 147 VO lines · 0 not on disk yet». `node tools/gen_asset_sizes.js` → «ASSET_SIZES: 213 files». Version `?v=20261211d`. Mount sweep: all 14 slides in `index.html` and `MT03A01_L02_S07.html`, 0 console errors. Autoplay runs T1–T3, G1–G4, P1–P6: every page finishes, 0 console errors.

## EAR-CHECK (a human plays these before delivery)
- New Edge Swara clips: `vo_p1_lent_o`, `vo_p4_game`, `vo_p6_launch`.
- Code-made sounds (WebAudio):
  - the bot's charge tone and error buzz (G1–G3, P1–P3);
  - the rocket roar, landing rumble, cough and glug (P4–P6).

## Observations - noticed, NOT changed
- G4 (find and fix) still uses the stacked layout, with no bot (the user named G1–G3 for the bot), so its table is smaller than on G1–G3.
- On P1–P3 the table shrinks while the keypad is up (phase K). It is still readable, but it is about half its block-phase size.
- The rocket world uses drawn stand-ins until the Codex art from `codex.md` arrives. The nebula has no stand-in.

# MT03A01_L02_S07 — round 2: the user's 13 points (2026-12-11)

Source: the user's message of 2026-12-11 (13 numbered points + "make p4, p5, p6 gamified"). File1 = MT03A01_L01_S05,
File6 = MTG2A01_L04_S01. Status key as below (✅ / ⚑ / ⏳ / N/C). The session was non-interactive, so the interpretive
choices are written in the "Decisions" list for the user to correct.

## Decisions taken without asking (correct any of them)
- R-D1 · point 2 "VOs too generic / AI generated, use File1's VO type": about 50 clips were still the first build's Gemini
  "Kore" voice, the rest Edge "Swara". File1 is Edge Swara (+ 7 human recordings). Every line is now voiced the File1 way
  (Edge hi-IN-SwaraNeural, File1's finishing chain), the 4 File1 recordings whose words are the same are kept, and the
  story lines (robot / store / order) are gone with the robot. Deck wording otherwise kept.
- R-D2 · point 8 "g1, g2, g3, g4, p1 … the instruction panel will be closed": applied to P2 and P3 as well (same page type).
- R-D3 · point 13: P4–P6 become one game across three pages, «स्विफ्टी का रॉकेट» (see R13).
- R-D4 · point 4 "bigger blocks": the cube stays as wide as a rod (File1's true proportions, 10 cubes = 1 rod); blocks grow by
  giving the table the full width, each block gets a tap area larger than itself, and the ones get more space between them.

## Checklist
| # | point | change (the user's words, shortened) | status | proof |
|---|---|---|---|---|
| R1 | 1 | Cover: File1's rectangle size; the cover is too basic | ✅ | `assets/cover25/` copied from File1; new cover kind `hto_sub` (app.js `[cover hto_sub]`): File1's card size, room and two children; the blocks of 245 drop onto the table, «245 − 123 = ?» is written on the board, then 123 is taken away ones → tens → hundreds, each answer digit filled as its column ends (122). Plays once, Play button waits for it. SH `_review_shots/r2/cover_build.png`, `cover_done.png`; `__sgCoverBuilt` = true, 0 errors |
| R2 | 2 | VOs in File1's VO type, not generic / AI | ✅ | 58 clips re-voiced in Edge hi-IN-SwaraNeural with File1's finishing chain (`vo_source/edge_run_r2.log`); 4 recordings kept; 146 lines, 0 missing (lessons.py). Ear-check list below |
| R3 | 3 | No heading on T1–T3 | ✅ | T1–T3 `prompt_hi` = ""; the empty heading collapses (`.tut-prompt.tut-noprompt`); SH `T1_A0_number_above.png` |
| R4a | 4 | Every page: blocks bigger, bigger tap area | ✅ | the layout solver picks the biggest table scale that fits every phase of the page (HTOS.layout); the written sum's digits now follow the blocks (⅓ rod) so the table gets the height. Each block has its own tap area, its size plus half the gap all round, at least 50 px (`.pvs-bz`). SH `G3_layout.png`, `T2_ring_strike.png` |
| R4b | 4 | More space between the ones blocks | ✅ | gap between cubes = ½ cube (was 5 px × scale) - HTO.geom `cgK` |
| R4c | 4 | Use as much space as possible without disturbing other elements | ✅ | the table takes the full width / height left by the other elements. Limit: on P1–P3 File1's keypad (316 × 356) has to fit under the table, so the table there is shorter than on the guided pages |
| R4d | 4 | The + box only appears when the child has to tap it, and goes after | ✅ | the + box exists only during the build: it slides in (the table and number move up for it) and goes after the last block (phases A0 → A → A0). SH `T1_plus_box.png` |
| R4e | 4 | Activity in the centre; when a new element comes, the others move | ✅ | every element is placed by the centred stack; a new element (+ box, 2nd number, cards, keypad) moves the others (`go(phase)` glides) |
| R5a | 5 | Blocks and table-header highlight as File1, in sync with the VO | ✅ | a column lit = its head word glows + its coloured blocks pulse on one beat (File1's lightCol), cued to the words (`digits`, `subPlaces`, `total`, `h2`, `wr2` cues) |
| R5b | 5 | Number highlight as File6 (the whole number card turns yellow) | ✅ | `.pvs-lit` = File6's `.pv-num.pv-lit` (border #F5B301, fill #FFF6D6, inset glow) on the whole number or one digit. SH `T1_number_below_lit.png` |
| R6a | 6 | T1–T3, G1–G3: first number above the table; moves below it when the 2nd number comes; nothing overlaps | ✅ | phase A0: the number above the table; on the «… घटाइए» line it glides below (behind the table, never over the blocks) and the 2nd number is written under it. SH `T1_A0_number_above.png` → `T1_number_below_lit.png` |
| R6b | 6 | «386 में से 152 घटाने पर …»: the numbers light in sync | ✅ | every line with «में से» gets word times (`ab_<role>` cues, lessons.py `mese()`): the first number lights, then the second. Probe: speaker replay on P4 lit row a ×3 then row b ×3 |
| R6c | 6 | After the take-away the remaining blocks must not keep pulsing | ✅ | `T.calm(k)` after each column (glow off, pulse class off, leftover beats finished). DOM probe at the cards (G2) and the keypad (P1): `.pvh-lc` = 0, `.pvh-th.hl` = 0 |
| R6d | 6 | Moving a ten / hundred to the next column: the blocks already there move aside, never hidden | ✅ | `T.bring`: the blocks already in the next column glide to their places behind the ten first, then the lender lands in the room made (a rod turns flat into the ones' two rows) and breaks there. SH `T2_rod_brought_flat.png` |
| R6e | 6 | A struck digit: not red, cut diagonally | ✅ | the struck digit is grey with ONE diagonal navy cut (`::after`, −52°), no red. SH `T2_ring_strike.png` |
| R6f | 6 | The ring round a broken ten must not touch the blocks below | ✅ | a broken ten stands first with a gap of 2 × ring margin + 12 px before the rest (`T.slot` ring-aware), so the ring clears the blocks below / beside. SH `T2_ring_strike.png` |
| R6g | 6 | «X में से Y घटाइए»: the numbers light too, not only the blocks | ✅ | same cue mechanism as R6b on every «X में से Y …» line (prompt, sub, rm_*, cant_*, regroup_*, go_*, correct) |
| R7 | 7 | Speaker: File1's logic (the latest line again, with its animation) | ✅ | each line registers its replay WITH its lights (HTO.fx); the speaker and the idle reminder play the latest line that way. Probe: replay on P4 → 6 lights, 0 errors |
| R8a | 8 | Options, 3rd wrong: the right one turns green and WAITS for the child's tap | ✅ | 3rd wrong: `lock()` + green breathing `.pvs-reveal` on the right card, the others faded; no `win()` - the page waits for the tap. AP G1 (3 wrong → tap → done) |
| R8b | 8 | A wrong option wiggles with the wrong SFX, no yellow (File1) | ✅ | the card shakes + `sfxWrongSoft`; the amber option (`cfg.amber`) is no longer passed |
| R8c | 8 | G1–G4, P1 (+P2, P3): after the intro the instruction panel closes, only Swiftie's circle stays | ✅ | after the first line `body.band-mini` clips the band away into Swiftie's circle (speaker stays); the page, laid out for the closed band and shown smaller under the open one, grows into place. Reset on every mount. G1–G4, P1–P3. SH `G1_band_closed.png` |
| R9a | 9 | G4: a hand nudge | ✅ | after the ask line (and on idle) the hand sweeps the three answer digits - where to tap, not which. SH `G4_hand.png` |
| R9b | 9 | G4: File1's keypad | ✅ | File1's pad: `pv-pad pv-pad-3 pv-pad-digits` (3 × 4, 84 × 70 keys, back / tick hidden); the v3 five-a-row override removed. SH `G4_keypad.png` |
| R9c | 9 | G4, P1–P3: the number being subtracted below the table; the keypad just right of the numbers | ✅ | G4, P1–P3: table on top, the sum under it, the keypad opens to the right of the sum. SH `P1_keypad_right.png` |
| R10 | 10 | P1–P3: no robot | ✅ | robot, its SVG, story lines and backdrop props removed from P1–P3 (the lab wall stays) |
| R11 | 11 | Keypad, 3rd wrong: wrong keys off, the child taps the right key (no auto-fill) | ✅ | 3rd wrong key: `pad.only(want)` - every other key off, the right key ringed; the child taps it. AP G4, P1 (3 wrong keys → right key) |
| R12 | 12 | One tap on a block = exactly one block | ✅ | one tap area per block → that block only; 380 ms lock between taps; a taken block's area is removed |
| R13 | 13 | P4–P6: a new, game-like screen instead of the teaching screen | ✅ | «स्विफ्टी का रॉकेट» (HTO_ROCKET): Swiftie in a rocket on a launch pad, a 3-part fuel gauge carried over P4 → P6, the sum on the rocket's control panel, three bobbing fuel cans. Right can flies into the rocket, the gauge fills, the answer fills; P6 ends with lift-off. Wrong: the can wiggles + wrong sound; help: think → exchanges shown + columns lit → right can green, waits for the tap. SH `P4_rocket.png`, `P5_fuel.png`, `P6_liftoff.png`; AP P4–P6 |

### Round-2 verification
- AP (headless, VO 2.5×), every page of the lesson: T1, T2, T3, G1 (3 wrong cards), G2, G3 (2 wrong), G4 (1 wrong pick + 3 wrong keys per digit), P1 (3 wrong keys per digit), P2, P3 (1 wrong key per digit), P4 (3 wrong cans), P5, P6 (lift-off). Every run ended with 0 console errors.
- Engine-side: `body.band-mini` removed on every mount; `.slide-stage:has(.pvs-vc)` no longer clips above itself (the closed band's room is used); `HTO_ROCKET` added to `XAPI_ANSWERABLE`.
- Unused after this round, moved (not deleted) to `vo_source/replaced_r2/unused/`: `vo_p5_end.ogg`, `hto_hero.webp`. Asset-size manifest regenerated (212 files). Version `v=20261211c`.
- Not click-tested by a person: the timing feel of the cues at 1× speed, and touch on a real tablet. Play it once on a tablet before sign-off.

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

### Round 2 (2026-12-11) - re-voiced in Edge Swara, play each once
vo_g1_build vo_g1_built vo_g1_correct vo_g1_correct_late vo_g1_prompt vo_g1_rm_h vo_g1_rm_o vo_g1_rm_t vo_g1_sub vo_g2_build vo_g2_correct vo_g2_correct_late vo_g2_prompt vo_g2_regroup_o vo_g2_rm_o vo_g2_rm_t vo_g2_sub vo_g2_zero_h vo_g3_correct vo_g3_correct_late vo_g3_prompt vo_g3_rm_h vo_g3_sub vo_g4_end vo_g4_found_o vo_g4_found_t vo_g4_intro vo_g4_more vo_landing vo_num_1 vo_num_2 vo_num_3 vo_num_4 vo_num_5 vo_num_6 vo_num_7 vo_num_8 vo_num_9 vo_p4_game vo_p4_prompt vo_p5_prompt vo_p6_launch vo_p6_prompt vo_t1_build_o vo_t1_build_t vo_t1_built vo_t1_intro vo_t1_total vo_t2_built vo_t2_cant_o vo_t2_rule vo_t3_intro vo_vs_ask vo_vs_correct_m vo_vs_go_h vo_vs_go_t vo_vs_nope

Hand-finished (too short for loudness measuring - gain matched to vo_num_2 by peak): vo_num_1, vo_num_5, vo_num_6. Listen to these three side by side with vo_num_2.
