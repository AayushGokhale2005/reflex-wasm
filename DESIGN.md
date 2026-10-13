# Reflex simulation lab

The artifact is an Operate surface: see a character, disturb it, inspect measured behavior, reproduce the experiment. The viewport leads; the right-hand control rail holds the complete experiment workflow. A daylight motion-analysis studio supplies the quiet warm ground and olive material palette. Simulation geometry carries the visual identity, not decorative assets.

## Tokens

- Page: `#f7f8f2`; control rail: `#f1f3eb`; viewport: `#e8ecdf`.
- Text: `#253129`; secondary text: `#5c695f`; rules: `#d9dfd4`.
- Action: `#455d35`; selection: `#e0e8d5`; impulse/COM: `#a85b20`.
- Support overlay: muted green; speed line: `#4d6e76`.
- Type: Avenir Next/Avenir/Segoe UI/system sans for a compact functional lab. Titles 26–29px, section labels 15px, numerical diagnostics 20–22px, functional text at least12px. Tabular numerals for measured values and clock.
- Spacing: 6–12px within controls; 22–30px between groups; 26–36px surface padding.
- Viewport radius12px; form controls6px. Separation uses hairline rules instead of nested cards.

## Behavior

Native labeled inputs, visible focus rings, semantic toggles, direction pressed states, live state announcements. The viewport supports pointer and keyboard orbit/zoom; all16 selectable joints appear in the dropdown. Charts explicitly label independent ranges. Errors cover the viewport and explain setup/recovery. Paused mode enables one-tick stepping.

Below720px, workspace and controls stack. A persistent quick-push bar keeps the experiment action available while viewing the character, returns the viewport into view when activated, and links to the full controls. Chart ranges remain visible; the controller/environment groups share two columns with wrapping text. Decorative transitions respect reduced motion. Simulation animation remains user-controlled through Pause and Step.

## Evidence

Native, Wasm, and browser suites. Browser screenshot matrix:1440px desktop,390px mobile. The first detector pass identified small text, corrected to12px. No raster assets are used.
