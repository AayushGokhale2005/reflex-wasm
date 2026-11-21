---
name: Reflex
description: A full-window dynamics editor for reproducible character and object experiments.
colors:
  bg: "#1b1d21"
  panel: "#25272c"
  panel-raised: "#2c2e34"
  field: "#1d1f23"
  edge: "#121417"
  line: "#3a3d44"
  text: "#e0e3e8"
  subtle: "#a8afb9"
  accent: "#8bb9ed"
  active: "#354b65"
  orange: "#e3aa60"
  red: "#d78683"
  green: "#8fbc92"
  blue: "#8bb9ed"
  button: "#34373e"
  button-hover: "#424751"
  button-primary: "#3f658e"
  button-primary-hover: "#4a739f"
  button-quiet: "#30333a"
  control-border: "#42464e"
  field-border: "#454952"
  viewport-state: "#242d36e6"
  viewport-help: "#242d36d9"
  white: "#fff"
typography:
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "12px"
    lineHeight: 1.5
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "11px"
  compact:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "10px"
  panel-heading:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0"
  clock:
    fontFamily: "ui-monospace, SFMono-Regular, monospace"
    fontSize: "11px"
rounded:
  control: "3px"
  toolbar: "4px"
  compact: "2px"
  panel: "0px"
spacing:
  gap: "3px"
  compact: "5px"
  row: "7px"
  control: "9px"
  panel: "13px"
  section: "14px"
components:
  button-primary:
    backgroundColor: "{colors.button-primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    padding: "5px 9px"
  button-primary-hover:
    backgroundColor: "{colors.button-primary-hover}"
  button-secondary:
    backgroundColor: "{colors.button}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "5px 9px"
  button-secondary-hover:
    backgroundColor: "{colors.button-hover}"
  button-quiet:
    backgroundColor: "{colors.button-quiet}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "5px 9px"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "4px 7px"
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
---
# Design System: Reflex
## Overview

**Creative North Star: "The Dynamics Workbench"**

Reflex is a full-window dynamics editor in the conventional Unity / Blender tool world chosen by the user. Charcoal panels, recessed numeric fields, compact system typography, and a large perspective viewport make the simulation the working surface. Blue identifies controls and selected interface rows; orange identifies world selection and transform feedback.

This explicitly replaces the earlier brushed-aluminum console and yellow legal-pad identity. The interface is live HTML, CSS, SVG, and WebGL, with Blender-authored scene meshes rather than raster UI mockups. State, diagnostics, and recorded ticks remain connected to the simulation. A Lighting workspace extends the same docked editor with material studies and scene illumination; changes affect rendering while the simulation and recorded physics inputs remain independent.

**Key Characteristics:**
- A full-window scene editor with a hierarchy, object library, inspector, and console dock.
- Compact system sans typography and charcoal tonal layering.
- Blue interface state, orange world selection, and readable XYZ axis cues.
- Semantic native controls, visible focus, and simulation-driven feedback.

## Colors

A cool charcoal palette separates the scene, dock, fields, and panel chrome without decorative material textures. Frontmatter values are normative; the effective stylesheet is `web/editor.css`, loaded after `web/style.css`.

### Primary

- **Control blue:** `accent` marks focus, tab rules, and interface affordances. `button-primary` and its hover tone carry actions; `active` supports selected controls.

### Secondary

- **Selection amber:** `orange` carries selection and force feedback in the world rather than acting as a page accent.
- **Axis colors:** red X, green Y, and blue Z communicate the Y-up coordinate system. Their letter labels preserve meaning beyond color.

### Neutral

- **Charcoal frame:** `bg` and `edge` anchor the application; `panel` and `panel-raised` separate working regions.
- **Recessed field:** `field` distinguishes editable values from surrounding panel chrome.
- **Viewport backings:** `viewport-state` and `viewport-help` protect overlay text against bright illuminated geometry.
- **Text and dividers:** `text`, `subtle`, and `line` support hierarchy; control and field borders retain their own observed strokes.

**The Selection Roles Rule.** Keep interface selection blue, world selection orange, and XYZ axes independently labeled.

## Typography

Use the platform system sans stack throughout; there is no display-font pairing or hero scale. Body text is compact (12px), panel headings are semibold (12px / 600), and selection titles are slightly larger (13px / 600). Inspector labels commonly use 11px; dense tabs, asset labels, and hints use 9–10px. The current editor deliberately uses denser typography than the previous console.

The clock and event timestamps use system monospace. Numeric positions, telemetry, readouts, and scrub time use tabular numerals. Keep units alongside measured values. Do not infer the former Avenir hierarchy from the base stylesheet: the editor overrides it.

## Layout

Fill the available window. A compact header (43px; 39px at 820px and below) contains workspace navigation, transport, project context, and source access. The desktop grid uses a left scene browser (228px), a flexible central scene, a right inspector (310px), and a central bottom dock (196px), separated by narrow gutters (3px). The left browser and right inspector span the scene and dock rows. Hierarchy sits above the two-column object library. The viewport has its own slim scene header, a vertical tool strip, state text, coordinate compass, and camera action.

Above 1100px, the user can resize browser width, inspector width, and dock height by pointer or keyboard; double-click or Home restores the default. Width constraints are 160–360px for the browser and 160–440px for the inspector, with a 140–360px dock. The final desktop resizer rule owns sizing even at the 1800px breakpoint; do not document the earlier overridden wide-screen grid as effective defaults.

At 1100px and below the grid uses 185px / flexible scene / 270px and a 180px dock; resizers disappear. At 820px and below it uses 155px / flexible scene / 238px and a 150px dock, and header workspace tabs disappear. At 600px and below the browser remains as a 120px left rail, the scene occupies the adjoining column at 55dvh, and the dock is below the scene (150px). The inspector spans both columns below them in normal page flow. The object library becomes one column, and optional viewport hints and compass disappear to preserve room.

The right inspector begins with selection and Transform, then Tools, Body & world, Brain, Render, and Replay pages. Top-level Scene / Lighting / Neural training / Replay navigation reveals those inspector pages without replacing the main scene. The bottom dock provides Console / Telemetry, a recorded-tick strip, event rows, diagnostics, and playback status. Telemetry reveals the chart; the narrowest layout suppresses that chart. Inspectors and long lists scroll within their regions on desktop.

## Elevation & Depth

Depth comes primarily from tonal layers and thin dividers. Panels and viewport have square edges and no broad cast shadows. Controls use only a subtle top inset highlight; fields have a restrained inset shadow. The viewport toolbar alone has a small ambient shadow. State text and viewport help sit on dark translucent backings so daylight scenes retain readable overlay contrast; these use the existing small control corners rather than introducing floating cards. Active buttons gain a shallow inset press treatment without translation. Blue focus outlines are used on buttons, inputs, selects, and disclosure summaries; the canvas retains the base amber outline with an inset offset.

**The Docked Surface Rule.** Use tonal layers and dividers for structural depth; reserve small shadows for controls and viewport overlays.

## Shapes

Panels, docked regions, tab edges, and the viewport remain square. Ordinary controls use small corners (3px), compact playback controls and range thumbs use 2px, and the viewport tool strip uses 4px. Hierarchy selection is an edge-to-edge row fill. SVG icons are restrained line drawings, not illustrative raster controls.

## Components

### Buttons

Compact rectangular actions use a neutral charcoal fill, a thin border, and small corners. Standard padding is 5px 9px with a 28px minimum height; specialized dock and viewport controls use documented compact variants. Primary actions use blue and white text. Quiet actions use a darker neutral fill. Hover changes fill; pressed states use inset depth. Disabled buttons retain their label at 0.4 opacity. State transitions last 120ms and disappear under reduced motion.

### Inputs and Transform

Native numeric, text, select, range, and checkbox controls remain functional. Text fields and selects use recessed charcoal, a visible border, small corners, and a 29px minimum height. Transform fields use compact XYZ-labeled rows; unsupported edits are disabled. Scale is editable for structures, and the vehicle's vertical position is disabled. Frame selected object and structure-drop testing follow the current selection. The selected sedan reveals driving, throttle, steering, brake, impact-test, speed, and contact controls.

### Navigation and Scene Browser

Workspace tabs and inspector tabs use flat rectangular chrome, brighter selected text, and a blue rule. Inspector pages retain tab roles and keyboard navigation. Tool tabs expose Impulse, Objects, and Gun. Hierarchy rows combine a line icon, object name, and compact type label, with blue selected fill. The scene search filters rows. Library category tabs expose Structures, Props, and Vehicles; asset tiles combine an SVG symbol, visible name, and add affordance.

### Rendering and Lighting

The Lighting workspace opens the Render inspector using the same native selects, labeled sliders and output values, checkbox toggles, disclosure sections, and compact restore action. PBR materials, Clay study, Surface normals, and Unlit albedo provide distinct viewing modes. Daylight studio, Warm sunset, and Moonlight rigs set directional light and sky character. Global illumination starts enabled; software ray tracing starts disabled. Keep both states explicit, with concise explanatory hints.

Exposure, bloom, fog, shadow quality, and directional-light azimuth, elevation, and intensity control scene appearance. The lit pipeline includes filmic tone mapping and FXAA-style edge filtering; normals and unlit modes bypass the filmic and bloom treatment for inspection. Default filtered raster shadows use 1024px maps; High uses 2048px maps and softer traced shadows when tracing is enabled. Probe illumination samples sky and diffuse bounce; optional ray-traced shadows and reflections use simplified scene proxies, not triangle-exact or hardware path tracing.

A recessed status message reports GI and ray-tracing state or capability limits. Unsupported ray tracing is visibly disabled while raster lighting and packed-probe GI remain available. Rendering preferences are validated and saved in this browser; restoring defaults resets them without changing physics inputs. On mobile this inspector follows the existing full-width region below the scene.

### Viewport and Diagnostics

The WebGL scene carries a grid, meter context, selection feedback, transform handles, and a Y-up compass. Orbit, zoom, body selection, limb grabbing, and shooting remain distinct tools. The articulated mannequin and Blender-authored yard objects are actual meshes driven by the runtime. The state label describes current physics; loading and context errors remain visible alerts. Pause and Step control simulation, not decorative motion.

Console rows use thin separators, monospace timestamps, and concise event text. Diagnostics use compact labels and unit-bearing values. Telemetry exposes independently scaled balance and speed trends with their legends. Review run captures a recorded timeline for tick scrubbing; save, load, CSV export, and returning to live remain available in Replay.

## Do's and Don'ts

### Do:
- Do preserve the scene as the main working surface and keep controls in their docked regions.
- Do keep selected interface state, selected world objects, and XYZ axes visually distinct.
- Do preserve labels, native control semantics, disabled states, keyboard focus, and live feedback.
- Do retain units and recorded-tick context in diagnostics and replay.
- Do respect reduced motion for decorative transitions.

### Don't:
- Don't restore aluminum textures, paper grain, legal-pad rules, or raised skeuomorphic keys to the editor.
- Don't turn the editor into a marketing page or a grid of floating cards.
- Don't replace functional controls with raster imagery.
- Don't describe the simplified controller or vehicle as proprietary Euphoria or Rockstar engine parity.
