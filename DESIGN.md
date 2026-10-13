---
name: Reflex
description: A daylight motion-analysis studio for procedural character experiments.
colors:
  paper: "#f7f8f2"
  rail: "#f1f3eb"
  viewport: "#e8ecdf"
  ink: "#253129"
  muted: "#5c695f"
  line: "#d9dfd4"
  accent: "#455d35"
  accent-hover: "#354b28"
  soft: "#e8eddf"
  orange: "#a85b20"
  selected: "#e0e8d5"
  selected-border: "#8d9e7b"
  selected-ink: "#344a29"
  control-border: "#cdd5c5"
  preset: "#e4e9dd"
  preset-hover: "#d5dfc7"
  preset-ink: "#4e6045"
  balance: "#b86d2d"
  support: "#809d51"
  speed: "#4d6e76"
  ready: "#688149"
  white: "#fff"
typography:
  headline:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "29px"
    fontWeight: 550
    lineHeight: 1.15
    letterSpacing: "-.035em"
  title:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    letterSpacing: "-.015em"
  body:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "13px"
    lineHeight: 1.5
  label:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "12px"
  readout:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 500
  state:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 600
rounded:
  key: "3px"
  preset: "4px"
  direction: "5px"
  control: "6px"
  viewport: "12px"
spacing:
  step-6: "6px"
  step-8: "8px"
  step-10: "10px"
  step-12: "12px"
  step-14: "14px"
  step-16: "16px"
  step-20: "20px"
  step-22: "22px"
  step-24: "24px"
  step-26: "26px"
  step-30: "30px"
  step-36: "36px"
  step-40: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 13px"
  button-quiet:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 10px"
  button-quiet-hover:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
  direction-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.selected-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.direction}"
    padding: "8px 5px"
  preset-button:
    backgroundColor: "{colors.preset}"
    textColor: "{colors.preset-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.preset}"
    padding: "8px 2px"
  preset-button-hover:
    backgroundColor: "{colors.preset-hover}"
  select:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "7px 30px 7px 11px"
    height: "38px"
  impulse-range:
    height: "20px"
    width: "100%"
  masthead:
    backgroundColor: "{colors.paper}"
    height: "80px"
    padding: "0 36px"
  viewport:
    backgroundColor: "{colors.viewport}"
    rounded: "{rounded.viewport}"
---
# Design System: Reflex

## Overview

**Creative North Star: "The Daylight Motion-Analysis Studio"**

The Operate surface is a daylight motion-analysis studio: warm-white paper, muted olive materials, readable instruments, and a character whose response supplies the visual interest. Simulation geometry carries the identity; the current implementation uses no raster assets.

The viewport leads the experiment. A quiet control rail supports precise disturbance, inspection, and reproduction without nested decorative cards. Controls feel restrained and direct, while amber marks measured balance and applied force.

**Key Characteristics:**
- Warm-white surfaces and olive controls.
- A primary simulation viewport with compact, readable diagnostics.
- Hairline separation and restrained corners.
- Pointer and keyboard camera control with a persistent mobile push action.

## Colors

The palette combines warm-white neutrals with subdued olive action colors; the frontmatter records the implemented values.

### Primary
- **Studio Olive** (`accent`, `accent-hover`): primary action, range and checkbox accents, and the wordmark stroke.
- **Selected Olive** (`selected`, `selected-border`, `selected-ink`): pressed direction controls. Soft and preset tones distinguish hover and repeatable experiment shortcuts.

### Secondary
- **Measured Amber** (`orange`, `balance`): focus outlines and impulse/center-of-mass material use orange; the chart and its legend use the distinct balance tone.
- **Support Green** (`support`, `ready`): foot-support legend and ready/balancing state markers.
- **Motion Slate** (`speed`): speed chart line and matching legend marker.

### Neutral
- **Warm Paper** (`paper`): page, native selects, and the persistent mobile bar.
- **Instrument Rail** (`rail`): full experiment controls.
- **Studio Ground** (`viewport`): the canvas enclosure.
- **Deep Ink / Muted Ink** (`ink`, `muted`): functional hierarchy.
- **Hairline / Control Edge** (`line`, `control-border`): section separation and secondary/select boundaries.
- **White** (`white`): primary-button text.

**The Measured Color Rule.** Reserve amber for balance/impulse diagnostics and focus; keep ordinary actions olive.

## Typography

**Display and Body Font:** Avenir Next, Avenir, Segoe UI, sans-serif. The interface uses one functional family with tabular numerals for measurements rather than a separate monospace face.

### Hierarchy
- **Headline:** compact experiment title; desktop size in the frontmatter, 25px at the 1000px breakpoint and 26px at 720px.
- **Title:** controller and diagnostic section headings.
- **Body:** introductory copy; hints use the label size with 1.6 line height.
- **Label:** controls, units, legends, runtime, footer, and event log.
- **Readout:** 20px by default, 18px at 1000px, 22px on mobile. Foot contact uses 17px, 14px, and 20px respectively.
- **State:** character response status over the viewport.

**The Readable Instruments Rule.** Functional labels and controls use at least 12px text. Measured values and the simulation clock use tabular numerals.

## Layout

The centered lab has a maximum width of 1680px. Desktop pairs a flexible workspace with a 320px right rail. At widths above 1500px the rail becomes 360px and the viewport is 620px tall; at or below 1000px the rail is 285px. Base viewport height is `clamp(360px,49vw,565px)`. Base workspace padding is 30px 30px 24px 36px, and base rail padding is 30px 26px. Controls use close 6–12px rhythms; sections use 22–30px separation.

At or below 720px, workspace and controls stack. The viewport is 430px tall; workspace padding is 24px 16px. The controls form two columns, with impulse and experiment-log sections spanning both. Controller/environment text wraps naturally. Readouts become two columns. Direction controls become three columns, while chart scales wrap onto a full-width line.

A fixed bottom quick-push bar appears at this breakpoint, with 72px body clearance. It mirrors the selected joint and force, scrolls the viewport into view before pushing, and offers a Controls action that scrolls to the full rail. Scrolling is immediate. The desktop masthead is 80px tall, mobile 65px; the source link is hidden on mobile.

## Elevation & Depth

Tonal layering and one-pixel boundaries establish depth. The viewport clips its simulation; the rail sits beside it as an instrument surface. The fixed mobile bar has a top rule and a higher stacking layer. No panel box shadows are defined.

**The Quiet Depth Rule.** Use tonal surfaces and hairline rules for structure; the current interface has no panel shadows.

## Shapes

Gently rounded controls and a broader viewport corner define the lab. The frontmatter holds the actual 3px keycap, 4px preset, 5px direction, 6px control, and 12px viewport radii. Status and legend dots are circular. Ordinary controls retain thin edges; the primary action and presets use filled surfaces.

## Components

### Buttons

Primary actions are filled olive, full-width, and left/right aligned when paired with the Space keycap. Secondary buttons are transparent with a thin control edge; quiet actions use muted text and a soft hover fill. Hover shifts color without moving controls. Disabled buttons use 0.45 opacity and the not-allowed cursor. Buttons transition background and text color over 160ms with `ease`; reduced-motion mode removes that transition. Keyboard focus is a 2px amber outline offset by 4px, shared with links, inputs, selects, and the scene canvas.

### Direction and Preset Controls

Direction buttons expose `aria-pressed`; the selected choice uses the selected olive fill, ink, and border. Desktop uses two columns with the last direction spanning both. Presets are a compact filled row with a distinct hover tone; each resets the experiment and queues a repeatable chest impact after one second.

### Inputs / Fields

Native selects use warm paper, a 1px control edge, 6px corners, and a small inline SVG chevron. Their base minimum height is 38px; the playback variant is 30px. Ranges and checkboxes retain native interaction with olive accent color. Every one of the 16 joints is available in the body-region select. Native labels and visible outputs keep values legible.

### Navigation

The masthead provides the Reflex home wordmark, runtime status, and source link. It shares the paper ground and lower hairline with the rest of the lab. The mobile Controls action is an in-page shortcut to the experiment rail.

### Simulation Viewport and Diagnostics

The focusable canvas supports drag orbit, scroll zoom, joint picking, arrow-key orbit, and plus/minus zoom (equals also zooms in). Center view restores the default camera. State labels and diagnostic legends sit over the viewport; live announcements report state, selection, and impulse changes. Setup/recovery errors cover the viewport and use an alert role. Pause enables one-tick stepping.

The trend chart shows the last twelve seconds. Balance error and speed have independent ranges, explicitly printed with units. Legends use matching line colors. Readouts and clock use tabular numerals. Experiment log rows use hairline separation rather than cards.

## Do's and Don'ts

### Do:
- Do keep the viewport visually primary and preserve the daylight olive palette.
- Do use native labeled controls, visible focus, pressed direction states, and live announcements.
- Do keep chart units and both independent ranges visible when the legend wraps.
- Do preserve the mobile quick-push bar and accessible camera instructions.
- Do respect reduced motion for decorative transitions; simulation playback remains user-controlled with Pause and Step.

### Don't:
- Don't shrink functional text below 12px.
- Don't hide the full body-region selection behind canvas picking alone.
- Don't introduce nested decorative cards or panel shadows into the current lab.
- Don't imply the balance and speed chart share a numerical scale.
