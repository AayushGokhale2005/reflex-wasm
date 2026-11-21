# Reflex
<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
User requested C++ compiled to WebAssembly and WebGL. Static HTML/CSS/JavaScript hosts the simulation without a frontend framework (implementation choice for reproducibility).

## Users
A computer graphics student demonstrating and investigating procedural character reactions, as described in the supplied project proposal.

## Product Purpose
Interactive humanoid physics demonstration: correct small disturbances, step after moderate disturbances, fall after severe disturbances, and recover. The user selected a full-screen Unity / Blender-style editor and a stairs + car test yard, with controls, live diagnostics, and reproducible recorded experiments.

## Capabilities and Constraints
Deterministic fixed-step C++ simulation, articulated humanoid, floor/environment collision, impulses by body location and direction, center of mass and support diagnostics, reaction state machine, recovery, repeatable scenarios, six spawnable physical objects (rubber ball, steel ball, crate, barrel, cone, foam block), placement/drop/throw controls, mass and size settings, object collisions, shooting with swept projectile contacts, configurable persistent local injury, motion-dependent bracing, obstruction-aware recovery retries, and replay recording with tick scrubbing. Spring-based limb grabs, four controller personalities, protective fall reflexes, moving/slippery ground, up to four colliding mannequins, seeded scored challenges, and physical bench instruments extend the experiment lab. WebGL visualization with Blender-authored structures and sedan meshes. The object library includes six static structures (stairs, ramp, platform, road barrier, work table, wall), six dynamic prop types, and a sedan. Hierarchy selection, viewport picking, XYZ movement, numeric transforms, supported structure scaling, framing, and deletion provide scene editing. A structure action drops the mannequin onto it. The sedan supports keyboard driving, throttle/steering controls, braking, telemetry, and a repeatable impact test; its simplified dynamics use bicycle steering, vertical support springs, and oriented body/cabin colliders. Scene edits and vehicle inputs are recorded in v6 replays. Desktop panel boundaries resize by pointer or keyboard; narrow screens retain a scene browser and place the inspector below the scene. Optional local neural movement training uses controller examples, feedback on learned poses, and reward-based weight search. A saved policy can independently drive the test subject and follow assigned or roaming goals. This is feed-forward motor learning, not consciousness or language reasoning. This is an original simplified C++ procedural physics controller, not a recreation of commercial Euphoria or Rockstar engine parity. Vehicle behavior is a demonstrative model, not full automotive dynamics.

## Rendering

The Lighting workspace and Render inspector provide physically based materials, clay, surface-normal and unlit views; daylight, sunset and moonlight rigs; exposure and filmic mapping; bloom, atmospheric fog, FXAA-style edge filtering; directional-light controls; and filtered raster shadows (1024px by default, 2048px at High). Global illumination is enabled by default: 75 first-order spherical-harmonic irradiance probes sample sky and diffuse bounce against a CPU BVH. Optional software ray tracing is off by default and traces shadows and reflections against simplified scene proxies in the shader. It is not hardware ray tracing or triangle-exact path tracing.

Validated rendering preferences persist in browser localStorage and do not enter recorded physics inputs. Packed signed probes retain GI without floating-point texture support; ray tracing is disabled when the required WebGL capabilities are unavailable, with visible status feedback.

## Evidence on Hand
/Users/aayushgokhale/Downloads/Reflex_Project_Proposal.pdf

## Product Principles
- Simulation behavior determines the displayed state.
- Reproduce experiments with fixed timesteps and explicit inputs.
- Keep the physics source readable and portable.

## Brand Commitments
The user explicitly replaced the previous aluminum / legal-pad identity with a full-screen Unity / Blender-style editor. Use charcoal docked panels, compact system sans typography, recessed fields, blue interface controls, orange world-selection feedback, and labeled XYZ axes. Preserve functional native controls and accessibility. Blender-authored objects are scene assets; the interface remains live HTML/CSS/SVG and WebGL rather than raster UI.
