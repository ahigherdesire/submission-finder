---
name: Submission Finder
description: The week's homework drawn as a metro line, one station per topic.
colors:
  ground: "#f4f2ec"
  sheet: "#ffffff"
  sheet-2: "#f8f7f3"
  ink: "#16202c"
  ink-2: "#3a4553"
  muted: "#5d6672"
  rule: "#dcd8ce"
  rule-strong: "#c4bfb2"
  band: "#0e2240"
  band-ink: "#f4f2ec"
  band-muted: "#a9b6c8"
  track: "#16202c"
  done: "#12804a"
  done-ink: "#ffffff"
  done-soft: "#e3f2e9"
  done-text: "#0e6b3d"
  attempt: "#a35f00"
  attempt-soft: "#fbefd9"
  bad: "#b42318"
  bad-soft: "#fbe6e3"
  focus: "#c2410c"
  primary: "#0e2240"
  primary-ink: "#ffffff"
  primary-hover: "#1a3560"
  line-cb: "#1f5fd6"
  line-moj: "#b4306e"
  line-atc: "#8a5a10"
  line-cses: "#5a47c2"
  none: "#9aa1aa"
  ground-dark: "#0d1218"
  sheet-dark: "#141b24"
  sheet-2-dark: "#18212b"
  ink-dark: "#e7ebf0"
  ink-2-dark: "#c3cbd5"
  muted-dark: "#94a0ad"
  rule-dark: "#263241"
  rule-strong-dark: "#364557"
  band-dark: "#132c52"
  band-ink-dark: "#eef1f5"
  band-muted-dark: "#8fa1b8"
  track-dark: "#c9d2dc"
  done-dark: "#34b06e"
  done-ink-dark: "#06210f"
  done-soft-dark: "#10291c"
  done-text-dark: "#5fd394"
  attempt-dark: "#e8a547"
  attempt-soft-dark: "#2e2213"
  bad-dark: "#f2877c"
  bad-soft-dark: "#321816"
  focus-dark: "#f59e4a"
  primary-dark: "#24508f"
  primary-hover-dark: "#2d60a8"
  line-cb-dark: "#5b8ff0"
  line-moj-dark: "#e0619c"
  line-atc-dark: "#c98d35"
  line-cses-dark: "#8f7ff0"
  none-dark: "#5e6a78"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0em"
  headline:
    fontFamily: "Barlow Semi Condensed, Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.1
  title:
    fontFamily: "Barlow Semi Condensed, Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.15
  station:
    fontFamily: "Barlow Semi Condensed, Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.15
  numeral:
    fontFamily: "Barlow Semi Condensed, Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  body-small:
    fontFamily: "Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  button:
    fontFamily: "Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1
  label:
    fontFamily: "Barlow Semi Condensed, Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.08em"
  mono:
    fontFamily: "Cascadia Mono, ui-monospace, SF Mono, Consolas, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  tag: "3px"
  container: "4px"
  control: "6px"
  roundel: "50%"
spacing:
  hair: "4px"
  xs: "6px"
  sm: "10px"
  md: "14px"
  stack: "16px"
  inset: "18px"
  section: "22px"
  gutter: "28px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "34px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-ink}"
  button-primary-big:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "42px"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "34px"
  button-small:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "28px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.bad}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "34px"
  button-danger-hover:
    backgroundColor: "{colors.bad-soft}"
    textColor: "{colors.bad}"
  button-copied:
    backgroundColor: "{colors.done}"
    textColor: "{colors.done-ink}"
  segmented-option:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "4px"
    padding: "0 12px"
    height: "30px"
  segmented-option-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "4px"
    padding: "0 12px"
    height: "30px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "7px 9px"
  line-code-chip:
    backgroundColor: "{colors.line-cb}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.tag}"
    padding: "0 6px"
    height: "20px"
  next-tag:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.tag}"
    padding: "2px 5px 1px"
  panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.container}"
    padding: "16px 18px 18px"
  roundel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.numeral}"
    rounded: "{rounded.roundel}"
    size: "36px"
  roundel-done:
    backgroundColor: "{colors.done}"
    textColor: "{colors.done-ink}"
    rounded: "{rounded.roundel}"
    size: "36px"
  roundel-next:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.roundel}"
    size: "36px"
  band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    height: "58px"
    padding: "0 28px"
  dialog:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "22px 24px 20px"
    width: "460px"
---

# Design System: Submission Finder

## Overview

**Creative North Star: "The Metro Line"**

The interface is transit signage. Progress is drawn as a route diagram: an ink track running through one roundel per topic, each roundel filling signal green when its topic reaches the target. A deep transit-navy band carries the shell, the ground is warm enamel white, and every judge has its own line-code colour, the way a metro map gives each line a code and a colour. The page is a working tool you open once a week before a deadline, so it is dense, flat and legible first. The diagram is the only flourish.

Everything is set in one family: Barlow Semi Condensed for signage (headings, station names and numerals, line codes, labels) and Barlow for running text, with tabular numerals throughout so counts line up. Surfaces are flat sheets on hairline rules with small corners. The only shadow is on dialogs. There is no glass and no gradient, and no state is shown by colour alone: every status also has a marker shape, a word, or both.

States are stamped, never hidden. A problem whose judge was not checked or failed keeps its row and carries a dashed marker plus a plain-words stamp ("MarisaOJ not checked", "CSES failed"), and a failed re-scan keeps the earlier results visible.

**Key Characteristics:**
- A route diagram (track, roundels, five-pip tallies) is the primary progress display. There are no stat tiles or rings.
- A navy band shell over a warm enamel ground, with white sheets drawn in hairline rules.
- Signal green means done and is used for nothing else.
- Each judge has a fixed line-code colour chip: CB, MOJ, ATC, CSES.
- Condensed signage type, tabular numerals, and mono for URLs and IDs.
- Small corners (3/4/6px). Flat at rest, and only dialogs lift.
- Full light and dark themes are driven by `prefers-color-scheme`.

## Colors

The palette is a transit system: a navy shell, ink track and text on enamel white, one signal green for completion, amber and red for attempts and failures, and four line colours that identify judges.

### Primary
- **Transit Navy** (band / primary): The header band and the primary action fill (Auto-detect, Copy all, Save, Start scan). In dark mode the band stays deep (band-dark), while the primary button lifts to a lighter navy (primary-dark) so it reads against dark sheets.
- **Signal Green** (done): A completed station or topic, an accepted problem's marker, and the copied-button confirmation. Done text uses the deeper done-text green for contrast at small sizes.

### Secondary
- **Line Codes** (line-cb blue, line-moj magenta, line-atc ochre, line-cses violet): Judge identity only. They appear on the line-code chips next to every problem and source. Chips use white text in light mode and near-black text (`#0d1218`) in dark mode.

### Tertiary
- **Attempt Amber** (attempt / attempt-soft): A submission that was tried but not accepted (including a non-C++ accept), and the alert strip.
- **Fault Red** (bad / bad-soft): Scan failures, failed-judge stamps, and the destructive button.
- **Platform Orange** (focus): The focus ring, caret and selection tint only. It was chosen deliberately to stay clear of the Codebreaker line blue.

### Neutral
- **Enamel Ground** (ground): The page background.
- **Sheet White** (sheet) and **Sheet Wash** (sheet-2): Panels and topic cards, plus row hover, the answer textarea and inline code.
- **Ink** (ink / track): Body text, the route track, the next-stop roundel and the selected segment.
- **Ink 2** and **Muted**: Secondary text, pending station names and meta lines.
- **Hairline** (rule) and **Strong Hairline** (rule-strong): Card borders and dividers, and control borders and empty markers.
- **No-Line Grey** (none): Unsupported or unchecked markers.

### Named Rules
**The Signal Green Rule.** Green means "this reached the target" and nothing else. In-progress tally pips are ink, not green. Green appears only when a topic is done or a problem is accepted.

**The Line Code Rule.** Judge colours identify judges and never carry state. A failed judge is red through its stamp text and marker, not through a change to its chip.

**The Focus Is Not a Line Rule.** Focus uses Platform Orange (focus / focus-dark) as a 2px outline with a 2px offset (inset −1px on fields). It must never reuse a line-code hue.

## Typography

**Display Font:** Barlow Semi Condensed 600/700 (with Barlow, Segoe UI, system-ui)
**Body Font:** Barlow 400/500/600 (with Segoe UI, system-ui)
**Label/Mono Font:** Cascadia Mono (with ui-monospace, SF Mono, Consolas) for URLs, submission IDs, the answer text and the log

**Character:** Barlow comes from road and transit signage, and its semi-condensed cut fits eleven station names across a single line. Both cuts are bundled locally as woff2 files (SIL OFL), because the extension page cannot load remote fonts.

### Hierarchy
- **Display** (700, 30px, 1.1; 24px at ≤760px): The route headline "N of 11 topics complete". The "of 11" part is set at weight 600 in muted.
- **Headline** (700, 24px): Dialog titles.
- **Title** (700, 19px, 1.15): Topic names. Panel titles use 18px.
- **Station** (600, 14px, 1.15, two-line clamp; 15px one-line at ≤760px): Station names under the roundels.
- **Numeral** (700, 16px roundel / 17px topic count): Station numbers and progress counts, always tabular.
- **Body** (400, 15px, 1.45): Running text. Meta and status lines use 13px.
- **Button** (600, 14px; 15px for big/block, 13px for small).
- **Label** (700, 13px, 0.08em, uppercase): Control labels such as "Time frame". Section dividers inside a topic use 12.5px. The NEXT tag uses 11px at 0.06em.
- **Mono** (400, 12.5px, 1.6): The answer textarea, problem-set editor and submission IDs. The log uses 11.5px.

### Named Rules
**The Signage Rule.** Anything a rider would read off a sign (headings, station names, numerals, line codes, labels) is set in Barlow Semi Condensed. Running text and controls are set in Barlow.

**The Tabular Rule.** `font-variant-numeric: tabular-nums` is set on the body, so every count, date and tally lines up.

## Layout

The page has a single column capped at 1360px, with 28px side gutters (16px/14px on mobile). From top to bottom: the navy band (58px), then the time-frame bar (label, segmented control, and the primary action pushed right), then the full-width route strip, then a work grid of topics (fluid) beside a 380px sticky aside (top 16px, scrolls internally) that holds the Answer and Sources panels. Vertical rhythm between major blocks is 20 to 22px. Panels and cards stack 16px apart and sit 16 to 18px inset from their edges.

The route is a grid of `--n` equal columns. The track runs from the centre of the first roundel to the centre of the last. Each topic is drawn at the same fixed scale (five pips, n/need) so topics can be compared.

Problem rows are dense list rows (min 32px, 5px × 18px padding), laid out as a grid of marker (16px), title plus chip, and a right-aligned submission cluster.

Responsive behaviour:
- **≤1080px:** The aside drops above the topics as two side-by-side panels.
- **≤760px:** The band meta hides. The segmented control becomes a 4-column grid, and the primary action goes full width. The line turns into a vertical strip map: a 4px vertical track, 28px roundels, names kept on one line, and counts right-aligned. Problem rows wrap their submission cluster under the title.

## Elevation & Depth

The system is flat. Depth comes from tonal layering (a white sheet on enamel ground, a sheet wash on hover) and from 1px hairlines, not from shadow. The only elevated surface is the modal dialog, over a navy-tinted backdrop (`rgb(9 22 41 / .5)`).

### Shadow Vocabulary
- **Dialog lift** (`box-shadow: 0 1px 2px rgb(14 34 64 / .06), 0 8px 24px -12px rgb(14 34 64 / .18)`; dark: `0 1px 2px rgb(0 0 0 / .3), 0 10px 28px -12px rgb(0 0 0 / .6)`): Dialogs only.

### Named Rules
**The Flat Sheet Rule.** Cards, panels and the route strip have no shadow. Use a border and a tonal step. Shadow is reserved for things that float above the page.

## Shapes

Corners are small and functional: 3px for tags (line codes, the NEXT tag, inline code, focus rings), 4px for containers (route strip, panels, topic cards, the empty state, and segment options inside their 6px track), and 6px for controls (buttons, inputs, the segmented track, dialogs). Roundels and problem markers are full circles. The track is a 6px bar with 3px rounded ends, and tally pips are 9×6px with 1px corners. Borders are 1px hairlines. Roundels carry a 4px ink ring (3px on topic heads and mobile), the metro-map device. An empty or unverified state is drawn with a dashed stroke.

### Named Rules
**The Dashed Means Unknown Rule.** A dashed stroke means "not known": an unchecked or unsupported problem marker, a failed-judge marker (in red), or the empty problem-set box. A solid stroke means a known state.

## Components

### Buttons
Squared-off signage buttons that are compact and confident.
- **Shape:** Small rounded corners (6px). Heights are 34px default, 42px big/block and 28px small.
- **Primary:** Transit Navy fill with white text and 0 14px padding. Use one per region: Auto-detect in the bar, Copy all in the aside, Save or Start scan in dialogs.
- **Hover / Focus:** Primary darkens to primary-hover. Secondary darkens its border to ink-2. Active nudges down 1px. Focus is the orange ring.
- **Secondary:** A sheet fill with a strong-hairline border, used for per-topic "Copy N lines" (small) and Cancel.
- **On-band:** A transparent fill with a translucent white border (Settings in the band).
- **Danger:** A transparent fill with red text and border at 45%, and a bad-soft wash on hover. It is always placed behind a disclosure ("Saved results") and apart from the routine actions.
- **Copied:** Turns briefly to Signal Green with done-ink text as confirmation.
- **Disabled:** 55% opacity with the default cursor. Auto-detect shows a progress cursor while it scans.

### Chips
- **Line code:** A 20px tall, min-38px chip in condensed 700 at 11.5px, 0.04em, with 3px corners, filled with the judge's line colour. An unsupported site gets a hollow chip with a strong-hairline inset ring and muted text ("CF" or "?").
- **NEXT tag:** An ink fill with sheet text, uppercase condensed 11px, placed after the next station's count.

### Cards / Containers
- **Corner Style:** 4px.
- **Background:** Sheet on the enamel ground.
- **Shadow Strategy:** None (see Elevation).
- **Border:** 1px rule. A targeted topic (`:target`, reached by clicking a station) darkens its border to ink-2.
- **Internal Padding:** Panels use 16px 18px 18px, topic heads 14px 18px, and the route strip 22px 28px 20px.

### Inputs / Fields
- **Style:** A sheet fill, strong-hairline 1px border, 6px corners, 7px 9px padding, Barlow at 14px.
- **Focus:** An orange 2px outline inset −1px, with the border also turning orange. Hover darkens the border to ink-2.
- **Segmented control:** A 6px sheet track with 2px padding holding 30px options. The selected option inverts to an ink fill with sheet text. It is a radiogroup with roving tabindex.
- **Checkboxes:** Native, with accent-color ink.

### Navigation
- **Band:** A 58px navy bar holding the brand mark (a ring on a green line), the name in condensed 700 at 20px, the problem-set meta behind a translucent hairline divider, and the on-band Settings button. The meta hides at ≤760px.
- **Disclosures:** "Scan log" and "Saved results" use an authored 12px chevron that rotates 90° when open. The native marker is hidden.

### The Line (signature)
- **Track:** An ink bar 6px thick that passes through every roundel's centre.
- **Roundel:** 36px, a sheet fill with a 4px ink ring and a condensed numeral. It scales to 1.1 on hover.
- **Done:** Fills with Signal Green through a circular clip-path wipe, and the numeral turns done-ink.
- **Arrive (signature motion):** When a scan finishes, each station that newly reaches the target plays the wipe once over 900ms on `cubic-bezier(.16, 1, .3, 1)`, staggered by 110ms per station. This collapses under reduced motion.
- **Next stop:** The first unfinished station becomes a solid ink roundel, gets the NEXT tag, and keeps its name in ink.
- **Tally:** One pip per required problem (shown when the target is 10 or fewer). Pips are ink while in progress and green when done, with a count of "n/need" underneath.
- **Pending stations:** Names in muted until the first accept.
- Each station links to its topic card.

### Problem Row and Stamps
- **Marker:** A 14px circle with a 2px ring, drawn in the same language as the line. It is filled green for accepted, has an amber ring on an amber-soft fill for attempted, uses a dashed grey ring for unchecked or unsupported, and a dashed red ring for a failed judge.
- **Stamp:** The right-hand cluster shows either the submission (verdict in amber, a mono `#id` link with an external-link icon, and the time) or a plain-words state stamp. A failed stamp is in red.

## Do's and Don'ts

### Do:
- **Do** show progress as stations on a line, with roundels, an ink track and tallies drawn at one fixed scale per topic.
- **Do** reserve Signal Green for "reached the target" or "accepted".
- **Do** stamp every non-result with its reason in words, plus a dashed marker for unknown states.
- **Do** keep destructive actions behind a disclosure and apart from routine actions, in the danger button style.
- **Do** set signage text in Barlow Semi Condensed and keep numerals tabular.
- **Do** use 4px corners on containers, 6px on controls and 3px on tags.
- **Do** use the orange focus ring (focus / focus-dark) on every interactive element.

### Don't:
- **Don't** use hero metric tiles, card grids of stats, or progress rings for progress. The line is the display.
- **Don't** put shadows on cards, panels or the route strip. Only dialogs lift.
- **Don't** use glass, blur or gradients anywhere.
- **Don't** reuse a judge's line colour for state, emphasis or focus.
- **Don't** hide a problem or a judge's earlier results because a scan failed or never ran.
- **Don't** load remote fonts or scripts. Fonts are bundled.
