# Reflex
<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
User requested C++ compiled to WebAssembly and WebGL. Static HTML/CSS/JavaScript hosts the simulation without a frontend framework (implementation choice for reproducibility).

## Users
A computer graphics student demonstrating and investigating procedural character reactions, as described in the supplied project proposal.

## Product Purpose
Interactive humanoid physics demonstration: correct small disturbances, step after moderate disturbances, fall after severe disturbances, and recover. User selected a simulation lab with controls and live diagnostics.

## Capabilities and Constraints
Deterministic fixed-step C++ simulation, articulated humanoid, floor/environment collision, impulses by body location and direction, center of mass and support diagnostics, reaction state machine, recovery, repeatable scenarios, six spawnable physical objects (rubber ball, steel ball, crate, barrel, cone, foam block), placement/drop/throw controls, mass and size settings, object collisions, shooting with swept projectile contacts, configurable persistent local injury, motion-dependent bracing, obstruction-aware recovery retries, and replay recording with tick scrubbing. Spring-based limb grabs, four controller personalities, protective fall reflexes, moving/slippery ground, up to four colliding mannequins, seeded scored challenges, and physical bench instruments extend the experiment lab. WebGL visualization. Optional local neural movement training uses controller examples, feedback on learned poses, and reward-based weight search. A saved policy can independently drive the test subject and follow assigned or roaming goals. This is feed-forward motor learning, not consciousness or language reasoning. This is an experimental controller, not a recreation of commercial Euphoria.

## Evidence on Hand
/Users/aayushgokhale/Downloads/Reflex_Project_Proposal.pdf

## Product Principles
- Simulation behavior determines the displayed state.
- Reproduce experiments with fixed timesteps and explicit inputs.
- Keep the physics source readable and portable.

## Brand Commitments
User requested skeuomorphism throughout the UI, explicitly including a legal-pad experiment log and textured physical lab buttons. Material textures may use ImageGen; controls must remain functional and accessible.
