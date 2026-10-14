---
name: Reflex
description: A tactile physical test console for procedural character and object experiments.
colors:
  paper: "#e9e8df"
  rail: "#cdd2c1"
  viewport: "#e8ecdf"
  ink: "#292e2a"
  muted: "#525b52"
  line: "#b6baae"
  accent: "#3d5638"
  accent-hover: "#405c39"
  soft: "#daddd1"
  orange: "#9b4d1d"
  selected: "#9eaf8f"
  selected-border: "#7f9369"
  selected-ink: "#233a21"
  control-border: "#8a967c"
  preset: "#d1d6c7"
  preset-hover: "#e3e7d8"
  preset-ink: "#394535"
  balance: "#e6b467"
  support: "#809d51"
  speed: "#91c8c0"
  ready: "#688149"
  white: "#fff"
  bench: "#343b33"
  bezel: "#424a40"
  display: "#2d392c"
  display-ink: "#daf0b7"
  chart: "#2b382a"
  chart-ink: "#d6e4c7"
  pad: "#f4e6b6"
  pad-ink: "#524a37"
  pad-rule: "#bac0a2"
  pad-margin: "#c88973"
  object-selected: "#c2cead"
typography:
  headline:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "29px"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-.035em"
  title:
    fontFamily: "Avenir Next, Avenir, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 700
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
  preset: "5px"
  direction: "5px"
  control: "5px"
  select: "4px"
  tab-well: "7px"
  diagnostics: "8px"
  viewport: "14px"
  legal-pad: "2px"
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
materials:
  metal: "url('assets/brushed-aluminum.webp')"
  notebook: "url('assets/legal-paper.webp')"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
    width: "100%"
    minHeight: "35px"
    backgroundImage: "linear-gradient(#758a6380,#152b1680), var(--metal)"
    boxShadow: "0 3px 5px #1f291d44, inset 0 1px 0 #afbf9a8a, inset 0 -2px 0 #243e25"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    filter: "brightness(1.08)"
  button-secondary:
    textColor: "{colors.preset-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 13px"
    backgroundImage: "linear-gradient(#f6f5ead9,#d1d6c7d1), var(--metal)"
    boxShadow: "0 2px 3px #28342130, inset 0 1px 0 #fff, inset 0 -1px 0 #a3ad96"
  button-quiet:
    textColor: "{colors.preset-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 10px"
    backgroundImage: "linear-gradient(#f6f5ead9,#d1d6c7d1), var(--metal)"
  button-quiet-hover:
    backgroundColor: "{colors.preset-hover}"
    filter: "brightness(1.04)"
  direction-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.selected-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.direction}"
    padding: "8px 5px"
    boxShadow: "inset 0 2px 4px #3b4b3044, 0 1px 0 #fff"
  preset-button:
    textColor: "{colors.preset-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.preset}"
    padding: "8px 2px"
    backgroundImage: "linear-gradient(#f6f5ead9,#d1d6c7d1), var(--metal)"
  preset-button-hover:
    backgroundColor: "{colors.preset-hover}"
    filter: "brightness(1.04)"
  select:
    backgroundColor: "#edeedf"
    textColor: "#303c2b"
    typography: "{typography.label}"
    rounded: "{rounded.select}"
    padding: "7px 30px 7px 11px"
    minHeight: "40px"
    boxShadow: "inset 0 2px 4px #34462b33, 0 1px 0 #fff"
  impulse-range:
    height: "6px"
    width: "100%"
    backgroundImage: "linear-gradient(#65715c,#88947a)"
    boxShadow: "inset 0 2px 3px #1a28185c, 0 1px 0 #fff"
  masthead:
    backgroundImage: "linear-gradient(#f1f2e4ba,#dadbd0d9), var(--metal)"
    height: "80px"
    padding: "0 36px"
    boxShadow: "inset 0 1px 1px #fff, 0 3px 7px #141a1466"
  viewport:
    backgroundColor: "{colors.viewport}"
    rounded: "{rounded.viewport}"
    border: "9px solid #424a40"
    boxShadow: "0 3px 8px #25302344, inset 0 3px 8px #121a12"
  object-palette:
    columns: 3
    gap: "8px"
    minHeight: "85px"
  console-tabs:
    backgroundColor: "#747e6b"
    rounded: "{rounded.tab-well}"
    padding: "4px"
    boxShadow: "inset 0 2px 4px #1e281c55"
  gun-instrument:
    rounded: "6px"
    padding: "18px 9px"
    backgroundImage: "linear-gradient(#cbd2bed9,#e8eadddd), var(--metal)"
    boxShadow: "inset 0 2px 5px #28392144, 0 1px 0 #fff"
  gun-readouts:
    columns: 2
    gap: "18px 12px"
    backgroundColor: "#d4dcc7"
    rounded: "{rounded.key}"
    padding: "9px 8px"
    boxShadow: "inset 0 2px 4px #354b2433, 0 1px 0 #fff"
  legal-pad:
    backgroundColor: "{colors.pad}"
    backgroundImage: "var(--notebook)"
    textColor: "{colors.pad-ink}"
    rounded: "{rounded.legal-pad}"
    padding: "22px 16px 17px 26px"
    boxShadow: "0 5px 9px #30382138, inset 0 5px 0 #977541"
    lineHeight: "28px"
---
# Design System: Reflex

## Overview

**Creative North Star: "The Physical Test Console"**

The Operate surface is a physical test console: a brushed-aluminum chassis, textured push buttons, tactile sliders and toggle switches, recessed displays, and a paper legal pad for recorded experiments. Local ImageGen textures supply aluminum and paper grain; native controls and runtime geometry supply the interactions.

The viewport leads a wide workspace, with compact diagnostic readings directly below the simulation. Four bench views—Experiments, Neural training, Body & world, and Recordings—give controls room across the console. Character, Objects, and Gun remain the test tools within Experiments. The material world is deliberately tangible: raised surfaces show where to press, recessed wells show where to read, and the legal pad uses real ruled rows and a margin.

**Key Characteristics:**
- Brushed-aluminum chassis with textured, raised buttons and inset control wells.
- A primary simulation viewport framed by a dark physical bezel.
- Recessed digital clock, diagnostic readings, and independently scaled chart.
- A yellow legal-pad experiment log with paper grain, ruled rows, and a red margin.
- Four wide bench views, with Character, Objects, and Gun tabs inside Experiments and a mobile quick action that follows the active test tool.
- Physics-driven impacts, temporary joint injury, and autonomous get-up attempts with readable text progress.

## Colors & Materials

The frontmatter records the effective palette after `skeuomorph.css` overrides the base stylesheet. `rail` is the rail’s lower gradient tone; `preset` is the raised neutral-button lower tone. Gradients and textures define those materials, so these colors are not flat replacement fills.

- **Console metal:** warm gray `paper`, a green-gray `rail`, and a charcoal `bench` behind the chassis. Aluminum grain tiles at 512px on the chassis and rail, with smaller tiles on controls.
- **Action olive:** `accent` and `accent-hover` tint the primary textured buttons. `selected` and `selected-ink` mark depressed direction controls; `object-selected` and `selected-border` mark the selected specimen tile.
- **Display glass:** `display` / `display-ink` form the clock; `chart` / `chart-ink` form the chart well. Chart balance is amber (`balance`) and speed is pale cyan (`speed`); viewport center-of-mass and foot-support markers retain their measured amber and green material colors.
- **Legal paper:** `pad`, `pad-ink`, `pad-rule`, and `pad-margin` define the yellow log, dark handwritten-record tone, 28px rules, and red margin. The local paper asset supplies grain; CSS supplies the actual ruled rows.
- **Readable ink:** `ink` and `muted` define functional hierarchy. `orange` remains the visible keyboard-focus outline. Character state is expressed in text, without circular status markers.

**The Material Color Rule.** Use olive for actions and selected controls, dark green for display wells, amber and cyan for chart series, and yellow paper for the experiment log. Amber also identifies impulse feedback and keyboard focus.

## Typography

**Display and Body Font:** Avenir Next, Avenir, Segoe UI, sans-serif. Retain the compact base hierarchy: headline 29px / 650, section headings 15px / 700, body 13px, functional labels 12px, measured readouts 20px / 500, and character state 14px / 600. The headline is 25px at 1000px and 26px at 720px. Readouts are 18px at 1000px and 21px on mobile; foot-contact values retain the 17px / 14px / 20px responsive scale.

The clock and log timestamps use `ui-monospace, monospace`; measurements use tabular numerals. Embossed headings and buttons use small highlight shadows without changing the hierarchy or reducing text contrast.

**The Readable Instruments Rule.** All functional labels, controls, units, legends and log timestamps use at least 12px text. Measurements use tabular numerals.

## Layout

The centered console is a wide workspace at most 1600px across, with 32px horizontal padding on desktop, 24px at or below 1099px, and 16px at or below 720px. The simulation spans the workspace; transport controls and compact inline diagnostic readings follow it. At desktop widths of 1100px and above, the Experiments viewport is `clamp(300px,34vh,430px)` high; Neural training, Body & world, and Recordings use a compact 260px viewport. Tablet uses `clamp(300px,40vh,480px)` and mobile uses 390px. The existing 9px bezel becomes 7px on mobile.

Four bench views organize controls below the simulation: Experiments, Neural training, Body & world, and Recordings. Desktop panels use three columns with 32px gaps. Experiments gives the selected Character / Objects / Gun tool a wider first column, followed by physical instruments and experiment challenges. Body & world places character behavior, controller, and test environment side by side. Recordings places replay controls, the independently scaled chart, and the legal-pad experiment log side by side. Neural training has three columns for the training form, training results, and autonomous control, with 40px column gaps and restrained dividers between columns. Panes remain in normal document flow without sticky positioning.

Character, Objects, and Gun keep their shared target selection and existing interactions within Experiments. Objects starts active, with a three-column palette of six specimens and capacity out of 24; mass, size, launch position, and launch speed lead to Place / drop and Throw at character. Character exposes all 16 joints, impulse magnitude, five push directions, and repeatable presets. Gun exposes the shared 16-joint target selection, Impact strength from 5–95 N·s in 5 N·s steps (30 N·s initially), and Fire at selected region.

At or below 1099px, Experiments uses two columns: the tool occupies the left column, while physical instruments and experiment challenges share the right. Neural training uses two columns for training and results, with autonomous control spanning the next row. Body & world and Recordings also use two columns, with their final section spanning the next row. Diagnostics place their heading above the readings, and workspace navigation shares the available width.

At or below 720px, all bench content stacks into a single column with generous separation between sections. Workspace navigation becomes a two-by-two grid; Character / Objects / Gun tabs remain together inside Experiments. Diagnostic readings stay compact below the viewport. Transport controls wrap into a full-width first row, chart scales wrap visibly below the legend, and the masthead becomes 65px tall. The Source link remains visible.

The fixed bottom quick-action bar uses the same metal and textured action button, with 72px body clearance. It mirrors the active test tool: throw the selected object in Objects, push the selected body region with the current force in Character, or fire at that region with the current impact strength in Gun. These actions return the viewport to view for feedback. Controls scrolls to the bench controls. Scrolling is immediate.

## Elevation & Depth

Raised aluminum keys use top highlights, lower bevels, and small cast shadows. Pressing a key moves it down 1px and replaces its raised shadow with an inset shadow. Selected specimen and direction controls stay visibly depressed. The dark viewport bezel, slider rails, tab track, clock, and chart are recessed; diagnostic readings have inset wells. The metal chassis has a broad cast shadow. The legal pad has a binding-edge shadow, a paper cast shadow, and a slight desktop rotation that is removed on mobile.

**The Tactile Depth Rule.** Use raised highlights and shadows for pressable controls, inset shadows for display and slider wells, and a paper shadow for the legal pad. The user-pinned skeuomorphic direction supersedes the former no-panel-shadows rule.

## Shapes

Keys and directional controls use 5px corners; selects and slider thumbs use 4px corners. The tab well is 7px, the diagnostic panel 8px, the viewport 14px, specimen tiles 6px, and paper 2px. State plates and viewport legends use text without circular status markers; chart keys use short strokes. Retain the material-specific corners instead of applying one radius to every surface.

The viewport character is an articulated crash-test mannequin, with a matte warm-polymer shell, dark rubber seals, metal hinge pins, sculpted head/face, tapered limb silhouettes, modeled fingers, and boots. The torso surface follows the pelvis, chest, and neck together; head and boots track their local joint frames. Selection and injury tint the relevant surfaces. Skeleton mode draws its bone lines over the shell for inspection. These are reproducible WebGL meshes, not external assets or animation clips.

## Components

### Textured Buttons

Primary buttons use aluminum grain under olive gradients and multiply/soft-light blending. Secondary, quiet, direction, and preset buttons share a lighter aluminum texture with a bevel. Hover brightens primary keys by 1.08 and neutral keys by 1.04. Active keys move down 1px. Disabled controls use 0.5 opacity, lose active movement and filtering, and retain the not-allowed cursor. Control transitions are 140ms for filter, shadow, and transform; reduced-motion mode removes transitions. Keyboard focus remains a 2px amber outline offset by 4px, shared by links, inputs, selects, and scene canvas.

### Tabs and Specimen Palette

Native buttons implement the Character / Objects / Gun tablist, `aria-selected`, `aria-controls`, labeled tab panels, and left/right keyboard navigation. The active tab is a raised aluminum key in a recessed track. The six specimen buttons combine shape-specific SVG illustrations and visible names; `aria-pressed` and the depressed selected appearance agree. Their actual 3D specimens distinguish rubber, steel, wood, barrel metal, cone plastic, and foam using rendered material treatment; the aluminum texture is also available in the renderer.

### Gun Tool

The Gun panel keeps the console’s metal and olive controls. A decorative SVG gun sits in a 6px inset aluminum well; Last hit, Hits / shots, Injury response, and Get-up attempts use a two-column grid of pale recessed displays with 12px labels and 13px values. The native target select stays synchronized with Character and viewport joint selection.

With Gun active, a viewport click or tap fires along the view ray; a drag still orbits. The Fire button and F key aim at the selected region. The viewport gains a crosshair cursor and a procedural first-person WebGL gun with brief recoil, muzzle flash, and yellow projectile tracers. Hits add a temporary rust tint to affected joints and links as injury weakens the struck joint and fades. Recovery uses bracing, corrective steps, and autonomous get-up attempts when Automatic recovery is enabled; the text state plate reports preparation and percent upright. Keep this feedback free of blood or death imagery.

### Native Inputs and Switches

Selects are inset warm light wells with a chevron, 4px corners, and 40px minimum height; playback keeps its compact variant. Ranges retain native interaction while presenting a 6px inset rail and a metal thumb (20×25px in WebKit, 18×23px in Firefox). Visible labels and outputs show current mass, size, speed, impulse, impact strength, and stiffness. Controller checkbox inputs appear as 34×19px physical switches with 14×15px moving handles; checked state changes both handle position and track color. Debug checkboxes retain ordinary native affordances.

### Simulation and Recessed Diagnostics

The focusable scene supports pointer orbit, scroll zoom, joint picking, arrow-key orbit, and plus/minus zoom; equals also zooms in. Center view restores the camera. Character state and legends overlay the viewport, and live announcements report state, selection, and applied impulse. Setup and context-loss errors use a visible alert. Pause enables single-frame stepping. Dropped and thrown objects disturb the character through physical impacts; with Automatic recovery enabled, a fallen character attempts to get up autonomously.

The digital clock sits in a dark green well. Diagnostic values sit in pale inset displays, followed by the dark chart enclosure. The chart shows twelve seconds of balance error and speed with separate scales printed in units; amber and cyan legend marks match the chart lines. Preserve these labels at every breakpoint.

### Paper Experiment Log

The experiment log is a yellow legal pad with local paper grain, a red vertical margin at 20px, and a 5px binding edge. The event list adds an explicit 28px repeating rule; every row has a 28px minimum height and line height so wrapped entries continue on the next rule. Timestamps are 12px monospace and remain unbroken. The list scrolls at a 168px maximum height. Save replay, Export CSV, and Load replay remain semantic buttons above the event rows. Inputs are recorded by physics tick; the paper treatment does not alter replay behavior.

## Do's and Don'ts

### Do:
- Do keep the viewport primary and use the physical-console material world consistently.
- Do preserve native labeled ranges, checkbox semantics, visible focus, pressed states, and live announcements.
- Do align event text to the legal pad’s 28px rules and retain its paper margin.
- Do keep chart units and both independent ranges visible when the legend wraps.
- Do make the mobile quick action follow Character, Objects, or Gun, returning to the viewport for visible feedback.
- Do respect reduced motion for decorative transitions; Pause and Step control simulation playback.

### Don't:
- Don't shrink any functional text below 12px.
- Don't replace native controls or semantic tabs with painted imitations.
- Don't use textures as the only indication of selection, state, or interactivity.
- Don't hide the full body-region selection behind canvas picking alone.
- Don't imply the balance and speed chart share a numerical scale.

The masthead omits the Wasm runtime badge. Source uses the Lucide external-link SVG. State and viewport legends use text without circular markers; chart keys use short strokes.
