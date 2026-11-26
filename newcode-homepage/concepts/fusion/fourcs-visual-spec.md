# 4 C's visual format spec ("How Newcode Delivers", parts/05-how.*)

Sources: the Legora report (L) and the Harvey report (H) in this run. Each decision below gives its source in brackets.

## 0. The one-line rule
For all 4 steps there is one frame: 4:3 landscape, 8px radius, a single flat warm-grey gradient, and no photo. Inside it sits one white app window, at a fixed top-left inset, bleeding off the right and bottom edges and covering about 86% of the frame. Between steps only the window's contents change, by crossfade.

What the current build does wrong, and what replaces it:

| Now | Replaced by |
|---|---|
| Portrait panel, about 631x780 | 4:3 landscape frame |
| Radius 28 to 32 | Radius 8 |
| A different macro material photo per step | One flat gradient |
| A small card floating at a different anchor in each step | One window with a fixed inset and bleed |
| Clip-path wipe plus a 1.06 zoom | Opacity crossfade only |

## 1. Background: flat, no photographic plate
- **Evidence on photos is split, so plates fail the gate.**
  - Legora puts no photo behind UI in its text-beside-UI rows or its pinned story. It uses one grey gradient, #E8E9ED to #FFF, on every feature row and card. Photos appear only in heroes and the odd accent tile [L table rows 3 to 7, L pattern 4, L pattern 6].
  - Harvey uses a "plate", but it is a dark painterly texture that is never a recognisable object ("no wood grain, no book, no marble close-up") [H pattern 3].
  - Our plates in assets/plates/ are exactly the recognisable objects Harvey avoids: travertine, walnut, oak, paper with a pen, books on limestone, chairs. The quietest one, wall-morning.webp, still has a table and chair at the bottom.
- **What both sites share is one background treatment across all steps** [L 4, L 8, H 3, H 7]. So we use a flat tinted frame.
- **Frame background:**
  - `background: linear-gradient(135deg, #D8D3CB 0%, #F7F5F0 100%)`. These are brand colours only. It is the warm equivalent of Legora's cool grey-to-white [L 4].
  - The darkest corner sits at top-left, which is the only part of the frame that stays visible beside the window. That gives the white window its edge.
  - Frame edge: `box-shadow: inset 0 0 0 1px rgba(36, 28, 59, 0.06)`. This is #241C3B at 6%, so the bottom-right corner does not dissolve into the #F7F5F0 page.
- **Do not use purple.** No #57068C, #D596FE or #F1E9FA anywhere on the frame (Newcode rule: product UI never on purple).
- **Remove all four `<img class="plate__photo">` elements** and the `.plate__photo--walnut` class.

## 2. Frame: size, ratio, radius (identical for all 4 steps)
- **Ratio 4:3.**
  - Harvey uses 688x516 for every step and feature frame and swaps only the content [H table, H 3, H 4].
  - Legora's 5:3 needs 66% of content width [L feature rows]. Our grid gives the visual half only (631 of 1344), so at that width 4:3 is the measured format that fits. It keeps the frame shorter than the viewport, like Harvey's 517 in a 900 viewport [H 4].
- **Width.** `--frame-w: min(var(--f05-col), calc((100vh - 272px) * 4 / 3))`. The frame is right-aligned to the right margin: `right: var(--f05-gutter)`.
  - `--f05-col` is the live "halves with 6.1% gap" column: 0.4695 of the content width, so 631 at 1440.
  - 272px is reserved for the 176px top band (title) and 96px for the bottom (step nav). That keeps the whole frame on screen on short viewports.
- **Height.** `--frame-h: calc(var(--frame-w) * 0.75)`.
- **Radius 8px** on the frame, overriding `--radius-xl`.
  - Harvey uses 8 everywhere [H 3, "always 8px"]. Legora uses 0 [L 5].
  - 8 keeps the frame square in character without clashing with Newcode's rounded UI.
- **No frame shadow** [L 3, H 5: only the app window carries a shadow].

Resulting sizes:

| Viewport | Column | Frame |
|---|---|---|
| 1920x1080 | 845 | 845x634 |
| 1440x900 | 631 | 631x473 |
| 1280x720 | 561 | 561x421 |
| 1024x768 | 449 | 449x337 |

## 3. Vertical position relative to the text
- **Frame top = top of the step copy.** The `.f05-num` line sits on the frame's top edge, so the text is top-aligned and not centred [L "text top aligned to image top, eyebrow at 0"; H "frame top lines up exactly with the first accordion row, y=259"].
- **Shared value:** `--stage-top: max(176px, calc(50vh - var(--frame-h) / 2 + 24px))`. Both `.f05-copy` and the frame use `top: var(--stage-top)`.
- **Remove `transform: translateY(-42%)` from `.f05-copy`.**
- **At 1440x900** the stage top is 238px and the frame runs from 238 to 711. The title stays at 104 and the step nav stays at bottom: 40px. Neither one overlaps the frame.

## 4. The window: placement, inset, coverage, shadow (same for all 4 steps)
- **Inset.** Left = top = `6.3cqw`, about 40px at 631. The plate is already `container-type: inline-size`.
  - Harvey uses 42px of 688 (6.1%), with left equal to top, from a fixed set [H 2].
  - Legora uses about 75px of 923 (8%) [L 2].
  - We take Harvey's ratio because our frame is Harvey's size.
- **Bleed.** The window always runs off the right and bottom edges: `right: -14cqw; bottom: -10cqw`.
  - Both sites pin the UI top-left and crop it bottom-right, so it reads as a window into the product [L 2, H 2, H 1].
  - No step is centred and no step floats.
- **Coverage.** The visible window is 93.7% of the width and 91.6% of the height, about **86% of the frame** [L 80 to 92%, H 60 to 95%].
- **Window surface:**
  - Background #FFFFFF.
  - Radius 12px [H 5: 8 to 12px window radius].
  - Shadow: `box-shadow: 0 0 0 1px rgba(36, 28, 59, 0.08), 0 18px 40px -20px rgba(36, 28, 59, 0.30)`. This is the only shadow [L 3, H 5].
  - `overflow: hidden`.
- **Top bar.** Height 2.6em, with a hairline bottom border in #D8D3CB. It holds a breadcrumb in #5B5566 at 1em, so each step reads as a real screen [L 3, H 6]:
  - Connect: `Integrations`
  - Contextualize: `Ask Newcode`
  - Create: `Documents / NDA_Blueharbor.docx`
  - Control: reuses the existing `.canvas__bar` (Playground / Publish) as its bar.
- **UI scale is real size and the same for every step.**
  - Set `--ui-k: 2; --ui-min: 11px; --ui-max: 18px` on the plate. That gives 12.6px at 631, 11px at 449 and 16.9px at 845 [L 3: 12 to 14px; H 5: 11 to 13px].
  - The composition then scales proportionally with the frame, the way Legora's baked raster scales from 923 to 1080 [L, "at 1920"].
  - Delete the per-step scale overrides: the `--ui-k: 1.6` line, and the `width: 44em` / `40em` / `22em` hacks.
- **Markup.** Add one wrapper `<div class="f05-win">` inside each `.f05-inner`. Reuse the existing UI inside it.

## 5. What each step's window shows
These measurements are in em at --ui-k 2. The visible window area is about 46.9em by 34.4em at every width.

**01 Connect: integrations orbit**
- Inside the window under the top bar, reuse `.f05-orbit` (SVG rings, 7 `.f05-app` tiles, `.f05-hub` with the wordmark).
- Centre the orbit on the **visible** part of the window, not on the full bled box:
  - `left: calc(46.9em / 2)`
  - `top: calc(2.6em + (34.4em - 2.6em) / 2)`
  - height 26em
- Move `.f05-mcp` into the top bar at the right end of the visible width, as `750+ MCPs` at 1em.
- This is the one "single object" step, like Legora's aOS stack: one object, same position [L 7].

**02 Contextualize: Ask Newcode composer**
- Reuse `.f05-ask` (Tax Expert Persona chip, placeholder, Insert / Library chips, send button).
- Placement: 1.6em from the window's left and top, and 42em wide, so it ends inside the visible window.
- Below it, 1.2em gap, add a 3-row retrieval trace. This is a list using the `.vig-files` row style, each row with a small status dot:
  - "Planning search"
  - "Searching iManage · Tax matters"
  - "Evaluating 12 sources"
- The trace fades out toward the cropped bottom edge with `mask-image: linear-gradient(#000 60%, transparent)` [L 2: rows fade out at the bottom].
- Why the trace: on its own the composer covers about 30% of the window. Legora's workflow frame shows exactly this content ("Searching database", "Reading documents") to fill the window with proof of the copy (plans, searches, evaluates) [L feature row "Lawyer-like reasoning"].
- This is the only new markup in the spec.

**03 Create: NDA with redline beside the file list**
- Use a two-pane window, list left and document right, which is Legora's "Customer agreement review" layout [L S-featurerows, top right].
- **Left pane, 15em wide.** Reuse the `.vig-files.f05-files` list (header "Name" and 7 files), with a right hairline in #D8D3CB. Highlight `NDA_Blueharbor.docx` with a #F7F5F0 row fill (not lavender: no purple behind UI).
- **Right pane.** Reuse `doc-nda.webp` at width 54em, with `margin: -4.5em 0 0 -3.5em`. That crops the scan's empty top and left margins and keeps the doc text at about 12.6px, real size.
- The document bleeds off the right and bottom.
- Check that the tracked change "Inc.'s" in clause 1 sits inside the visible area, at about 22em down and 22em across in the pane.

**04 Control: agent workflow nodes**
- Reuse `.f05-canvas` with its `.canvas__bar`, 4 nodes and wires, filling the window: `inset: 0; width: auto; height: auto`.
- Shift the columns so the Guardrails → Agent Policies → Loan Agreement Agent chain reads within the 46.9em visible width:
  - `.f05-n-guard` left 1.2em
  - `.f05-n-policies` left 18.4em
  - `.f05-n-agent` and `.f05-n-review` left 35em
- The right column is then cut by the frame edge by about 4em of 16. That crop is intended, as in Legora's tables [L 2].
- Redraw the wires after layout. `drawWires()` already runs in `mode()`.

## 6. Transition between steps
- **The frame never moves, resizes or changes background** [L 7, H 3, H 7].
- **Change:**
  - The 4 plates stay stacked on the same rect, and their backgrounds are identical, so they read as one frame.
  - Only opacity changes: `.f05.f05-pinned .f05-plate { opacity: 0; transition: opacity 0.5s cubic-bezier(0.7, 0, 0.3, 1); }` and `.is-active .f05-plate { opacity: 1; }` [H 3: 0.5s crossfade, cubic-bezier(0.7,0,0.3,1), no movement or zoom].
- **Delete:**
  - The clip-path wipe, which is all of the `clip-path: inset(...)` rules.
  - `.is-prev` z-index juggling.
  - `.f05-inner { transform: scale(1.06) }`.
- The text animation (the word slides, the body fades) is unchanged.
- The scroll thresholds in 05-how.js and the 4 step dots are unchanged.

## 7. Tablet (768 to 1023) and mobile (390)
Unpinned stack, which is the existing behaviour: text, then the frame, for each step. No measured competitor data exists for mobile, so these values extrapolate the same system.
- **Tablet.** Frame is the full content width at 4:3, for example 718x538 at 768. Inset, bleed and contents are as on desktop. The UI scales up with `--ui-k` 2 to about 14px.
- **Phone, 600px and below.**
  - **Frame ratio 1:1 for all 4 steps**, about 350x350 at 390. A 4:3 frame (350x263) is too short for the Control nodes at a readable size. 1:1 is the other ratio both sites use for text-beside-UI [L Agent 676 square, H Memory/Review 656 square].
  - Radius 8. Background, window and inset are the same, with the inset at 6.3cqw, about 22px.
  - `--ui-k: 3.2; --ui-min: 11px`. That is 11.2px at 350, the existing 11px floor.
  - The visible window is about 29.5em by 29em.
  - Per step:
    - Connect: orbit height 22em.
    - Contextualize: composer at full window width minus 1.2em, trace shows 2 rows.
    - Create: drop the file pane and show the doc only, with clause 1 and its redline in view.
    - Control: keep the existing phone rule, Guardrails into Human Review only.
  - Spacing: 28px between text and frame, and the existing 64px between steps.
- Delete the old `16 / 10`, `4 / 3.4` and `3 / 2` plate ratios.

## 8. Reduced motion
- The existing gate already sends `prefers-reduced-motion: reduce` to the stacked layout, so there is no pin and no crossfade.
- Each step shows its frame statically, with the same format as above.
- The orbit spin stays behind the existing `no-preference` query.
- Any new trace rows must not animate in.

## 9. Acceptance checks (screenshots at 1440x900, 1920x1080, 1024x768, 390x844)
- [ ] All 4 frames are pixel-identical in position, size, radius and background. Diff the frames with the windows hidden.
- [ ] The window's left and top inset are equal, and the window is cropped by the right and bottom frame edge in every step.
- [ ] Coverage is between 80 and 90%, and there is no empty frame area larger than the inset strip.
- [ ] UI body text is 11 to 17px at every size, and nothing is smaller than 11px on the phone.
- [ ] Frame top is at the same y as the `.f05-num` top, give or take 1px.
- [ ] No photo, and no purple behind any UI.
- [ ] Step change is an opacity crossfade only: no wipe, zoom or shift.
