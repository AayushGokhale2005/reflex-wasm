# Reflex

A browser lab for procedural humanoid reactions, implemented in **C++17 → WebAssembly**, with a dependency-free **WebGL** renderer and a skeuomorphic laboratory console. Apply an impulse to a joint and watch the character correct its posture, place a step, fall, and recover. All simulation and reaction decisions run in C++; JavaScript handles rendering and experiment inputs.

This adapts the *Reflex: A Procedural Character Physics and Reaction System* proposal to a portable browser implementation. No Unreal Engine installation, model downloads, animation clips, backend, or runtime CDN is required.

## Run the checked-in demo

The compiled WebAssembly module is included. You only need Python 3 and a browser with WebGL:

```sh
git clone https://github.com/AayushGokhale2005/reflex-wasm.git
cd reflex-wasm
python3 -m http.server 8080 --directory web
```

Open **http://localhost:8080**. Serve over HTTP; opening `index.html` directly does not load Wasm correctly. Private-repository cloning requires GitHub access.

## Experiments

- **Gentle · 12:** chest impact, posture correction, return to Balanced.
- **Stumble · 38:** chest impact, reduced stiffness, a corrective footstep.
- **Fall · 90:** released controller, passive fall, settled Down state, automatic recovery.

Presets reset the current environment and deliver a backward chest impulse at tick 120 (one second). Each experiment uses a 120 Hz fixed timestep, independent of rendering and playback speed. Settings affect the result: the preset buttons intentionally preserve your controller settings.

Select one of 16 joints using the dropdown or click the character. Adjust magnitude and direction, then **Apply impulse**. Disable active control to examine the passive ragdoll. Enable control and use **Recover to standing** to recover manually. Automatic recovery is optional.

Drag to orbit, scroll to zoom. With the viewport focused, arrow keys orbit and `+` / `-` zoom. `Space` applies an impulse, `P` pauses, and `R` resets when focus is outside a form control. On mobile, the persistent quick-action bar returns you to the character and applies the selected impulse or throws the selected object. **Controls** jumps to the settings.

Four environments are provided: flat ground, wall, ramp, and stairs. The last three include a rubber ball. The rightward direction reaches the ramp/stairs. Use **Center view** if an impact sends the character away from the initial framing.

## Physical object bench

Open the **Objects** tab to choose rubber ball, steel ball, wooden crate, barrel, traffic cone, or foam block. Adjust mass (0.5–20 kg), size (0.5–1.8×), and launch speed (2–16 m/s). **Place / drop** releases an object without an initial velocity; **Throw at character** aims it at the selected joint from the front, either side, or above. Select the target in the **Character** tab. Throws include gravity, so slow projectiles may strike below the selected joint.

The bench holds up to 24 objects. **Clear objects** removes them; changing environments or resetting starts a fresh bench. Rubber has high restitution, steel has a heavier default mass, and blocks have stronger friction. Collisions exchange momentum and can trigger reaction, stepping, or falling. Non-flat environments start with a rubber ball.

The interface uses local ImageGen aluminum/paper textures: metal chassis and button faces, recessed displays, tactile sliders/switches, and a ruled legal-pad experiment log. The mobile quick action follows the selected tab; object actions return the viewport into view.

## Dynamics editor

Reflex opens a full-window editor inspired by Unity and Blender. The left pane contains the scene hierarchy and object library; the center contains the WebGL scene; the right pane contains transforms and tool/body/world/neural/replay inspectors; the bottom pane contains the console, diagnostics and recorded tick scrubber. Desktop dividers resize with dragging or arrow keys and reset on double-click. On narrow screens, the inspector moves below the scene.

The default **Stairs + car test yard** contains an eight-step stairway, ramp, barrier, work table and sedan. Add stairs, ramps, platforms, road barriers, tables or walls from the library. Add the original six dynamic props from Props, or place the sedan from Vehicles. Select in the hierarchy or scene to inspect. Edit numeric XYZ/scale, or choose the Move tool (`W`) and drag an axis endpoint. `Q` returns to selection. **Frame selected object** centers the camera; **Frame test yard** restores the wide view. The grid toggle changes only visualization.

Select **Sedan** to use throttle/steering sliders, Brake or **Run impact test**. Enable **Keyboard driving**, focus the viewport, then use W/S to accelerate/reverse, A/D to steer and Space to brake. Disabling keyboard driving releases the inputs. The sedan uses a simplified bicycle model, drag/braking, four suspension support probes and oriented chassis/cabin contacts; it is not a full automotive simulator. Car and character contacts, anticipation/bracing, impacts, falls and support-seeking recovery are solved in C++ at 120 Hz. Select a structure and use **Drop mannequin onto structure** to test elevated-surface collisions and get-up attempts.

Click **Review run** in the bottom timeline to capture the current experiment and scrub its recorded physics ticks. Save/load replay and CSV export are in the Replay inspector. The existing impulse, object, gun, neural training and world controls remain available through the inspector pages.

All seven new scene assets were built in Blender, exported as GLB plus renderer-ready vertex data, and checked with Blender asset QA. Editable source and rebuilding instructions: [`assets/blender/README.md`](assets/blender/README.md).

Run `npm run test:layout` for the editor integration suite, including real structure transforms/deletion, vehicle collisions, driving, exact editor replay, scrubbed ticks, keyboard navigation and desktop/tablet/mobile widths.

## Shooting and reactive get-up

Select **Gun** to activate the shooting tool. Click/tap the viewport to fire along that view ray, or choose a body region and use **Fire at selected region** / **F**. Dragging still orbits the camera. A procedural first-person gun, recoil, muzzle flash, and tracer show each shot; the mobile quick action becomes Fire.

Impact strength is a simulation impulse from 5–95 N·s. Projectiles use swept collision along their flight segment, with overlapping sphere proxies for bones. The first character/object/wall/terrain intersection stops the projectile. A selected region is an aiming target; another surface can intercept the shot.

A hit gives the struck joint local injury, visible through the injury readout and warm material tint. Injury reduces that joint's posture gain, fades with simulation time, and never introduces a death state. The character braces, counters measured motion, steps, and attempts to stand again. Strong new hits can interrupt a get-up attempt; it then tries again.

Object reactions use measured momentum and downward loading. A heavy overhead drop can knock the character down. Recovery searches for support clear of nearby objects and progresses according to pose error and velocity rather than a timed animation. Recovery is physical servo control, with no clips or pose teleportation. Existing Active posture control and Automatic recovery switches still govern autonomous behavior.

## Record and reproduce

**Save replay** exports a version 6 JSON experiment with initial environment/controller settings, integer physics ticks, and ordered impulse/configuration/recovery/object-spawn/clear/shot inputs. **Load replay** resets the simulation, replays those inputs, and pauses at the recorded duration. New inputs cancel an in-progress replay. Pause before inspecting individual frames.

**Export CSV** saves telemetry at 10 Hz: state, simulation time, center of mass, support error, speed, kinetic energy, foot contacts, corrective step count, last impulse, and pose error. The visible chart retains twelve seconds and labels each series' independent range. CSV keeps the most recent 36,000 samples (one hour).

Earlier replay versions require their earlier repository revision. Version 6 adds structure creation/editing/deletion, character/prop transforms, vehicle placement and driving inputs. Version 5 adds neural model weights, enabled mode, autonomy, model replacements and goal assignments to the extended lab experiment. Earlier replays remain tied to their earlier revision. Neural runs replay their saved weights and goals without retraining.

Replays contain no camera or playback-speed settings because those do not affect physics. Reproducibility is exact for a given compiled Wasm binary and input stream; floating-point differences between native compilers or rebuilt binaries are not promised to be bit-identical. Replays are bounded to one hour and 10,000 inputs when imported.

## Rebuild the C++ module

Install/activate [Emscripten](https://emscripten.org/docs/getting_started/downloads.html), then:

```sh
./scripts/build.sh
```

The script generates `web/wasm/reflex.mjs` and `web/wasm/reflex.wasm`. The checked-in build was compiled with Emscripten 6.0.10. CI uses the pinned `emscripten/emsdk:4.0.20` Docker image as an independent compatibility check. To use that image locally:

```sh
docker run --rm -v "$PWD:/src" -w /src emscripten/emsdk:4.0.20 bash scripts/build.sh
```

No physics library or JavaScript rendering library is required. Generated material textures are included under `web/assets/`; their exact built-in ImageGen prompts and provenance are saved in `web/assets/prompts.json` and the image sidecars. `package.json` scripts are convenience commands; npm is only necessary for browser tests.

## Validate

Native C++ tests require CMake and a C++17 compiler:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
ctest --test-dir build --output-on-failure
```

Test the actual checked-in Wasm module (Node 22+):

```sh
node tests/wasm_tests.mjs
```

Browser integration tests (Node 22+, Python 3):

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

On Linux, `npx playwright install --with-deps chromium` also installs Chromium's system dependencies. The browser suite starts its own server on port 8091 and writes desktop/mobile screenshots to `test-results/`.

Tests cover standing stability and grounded feet; weak/medium/severe response states; corrective stepping; falling, settling, and recovery; passive ragdoll; 60 body/direction/environment stress cases; 24 prop/environment cases; physical projectile reactions, restitution, capacity, and prop replay; deterministic trajectories; WebAssembly memory/ABI; WebGL initialization; actual controls; downloads; replay equality; and mobile overflow. GitHub Actions runs the native, rebuilt Wasm, and browser suites and uploads the demo and screenshots.

## How it works

| Layer | Implementation |
| --- | --- |
| Physics | `src/reflex.cpp`: 16 mass-bearing joint particles, 15 capsule-rendered links, torso braces, distance/bend constraints, 14 solver iterations, semi-implicit integration |
| Active control | Position-space PD servos, gravity compensation, capped acceleration, separate body/foot gains, reduced stiffness during stumbles, local injury response, motion-dependent bracing |
| Balance | Mass-weighted center of mass projected onto a support capsule between contacting feet; single-foot support when only one foot is grounded |
| Stepping | Velocity-aware landing target, alternating foot anchors, smooth swing interpolation and foot clearance |
| State machine | Balanced → Reacting / Stumbling / Falling → Down → Recovering → Balanced; measured pose/velocity/contact/settling conditions supplement impact classification |
| Recovery | Obstruction-aware support search, pose/velocity-dependent progress, grounding and bracing targets reached by physical servos; interrupted attempts retry |
| Collision | Joint spheres against floor, bounded arena, box walls/stairs, ramp heightfield, non-adjacent joint self-collision, bone midpoint ground checks, six spawnable prop shapes with momentum transfer |
| WebAssembly ABI | `src/wasm_api.cpp`: C functions and packed position/velocity/telemetry buffers; no per-frame JSON boundary |
| Graphics | `web/renderer.js`: procedural mannequin meshes, deforming torso, pose-driven segment transforms, directional shading, floor grid, approximate contact shadows, COM/support/impulse overlays |
| Lab | `web/app.js`: fixed-step accumulator, UI, input recording, validated replay, CSV, keyboard/camera controls |

### Extended experiments

- **Grab and drag:** enable “Grab limbs in viewport,” drag a joint, and set its height. “Hold selected joint” provides keyboard access: arrows move it, Escape releases it. A capped spring applies force; there is no position teleport. Pause/step still controls physics.
- **Personalities:** cautious, athletic, stiff, and exhausted change servo strength, capture prediction, and step timing.
- **Protective reflexes:** optional falling-state hand/head protection and knee flexion respond to actual motion.
- **Persistent injuries:** keep shot injuries until “Heal all injuries.” Injured legs change weight shift, step timing and clearance; injured hands alter get-up support.
- **Terrain:** tilting and rocking heightfields, a vertically shaking table, and a slippery floor join the wall, ramp, and stairs. Motion uses simulation time, so it pauses and replays deterministically.
- **Population:** one to four independent articulated simulations share joint-sphere contacts, with positional separation and momentum transfer. The front character is the controlled and instrumented subject; rear characters react to mannequin contact. Props and shots target the front subject, and companions retain their own scene props.
- **Replay inspection:** capture the current run, scrub any recorded tick, and return to its end. Seek reconstructs the initial scene and recorded inputs; the physics diagnostics and injury readouts show the selected moment. Playback offers 0.25× and 0.5× slow motion.
- **Challenges:** seeded 12-second shove, shaking-table recovery, and mannequin chain-reaction trials. A 0–100 score rewards the primary subject's upright time and low balance error; identical seed and settings reproduce the result. Settings affect difficulty; scores are local experiments, not a global leaderboard.
- **Bench instruments:** an analog last-impact gauge, a gravity knob with accessible range control, and paper challenge slips reuse the local material textures.

Run `npm run test:lab` after building Wasm for the additional ABI and browser interaction checks.

### Train a neural movement controller

Open **Neural movement lab** in the console. Select balance, fall recovery, or movement toward a goal. Start with the example-learning checkbox enabled; choose a seed and reward-search budget, then press **Train network**. Training runs locally in a Web Worker with its own Wasm simulation, so the visible experiment is not used as a training environment. Stop preserves the partial result. Repeated training continues from the loaded model unless “Start with fresh random weights” is selected. Models are saved to browser local storage when possible and can be exported/imported as JSON.

The model is a real 120 → 32 → 48 tanh network with 5,456 trainable parameters. Observations include normalized body positions/velocities, injuries, goal displacement, foot contacts, gravity, center-of-mass height and speed. Forty-eight outputs command capped XYZ motor accelerations at sixteen joints. C++ performs inference every physics tick. Neural mode **bypasses** the test subject's scripted posture, stepping, protective and get-up controller; gravity, collision and skeleton constraints still apply. Motor power can be switched off; posture stiffness is disabled while neural mode is active. These are assisted positional motors within the existing physics model, not a rotational muscle/torque simulation.

Warm-up uses actual scripted-controller motor examples with backpropagation and Adam, then aggregates advice on the learner's own poses. Advice is collected only during training; it is not a hidden runtime fallback. Reward-based neuroevolution subsequently evaluates weight mutations and keeps candidates that improve mean episode reward. Rewards favor height/uprightness and low balance error while penalizing speed and motor effort; the movement task also penalizes goal distance. This is a small local imitation-plus-reward-search experiment, not PPO or a pretrained foundation model. See [RL concepts](https://spinningup.openai.com/en/latest/spinningup/rl_intro.html) and [neuroevolution](https://arxiv.org/abs/1712.06567) for the underlying ideas.

Use **Evaluate on separate seeds** before enabling neural control. It reports upright time on short flat/shaking-ground episodes with separate disturbances; reward is the evaluated objective, not a guarantee of generalization. The untrained zero policy falls despite the scripted controller being enabled, which is covered by the inference test. A seeded balance training run stayed upright throughout the short evaluation suite; walking and fall recovery remain experimental and may need additional training. New terrain, heavy impacts and injuries can fail. The network is feed-forward: it has no recurrent memory, consciousness, language model or persistent identity.

Enable **Neural control of test subject** to see its motor decisions. Assign an X/Z goal or choose roaming; the simple goal scheduler selects waypoints every four seconds, while the learned network chooses movements. A model trained only for balance may not reach those waypoints. Hidden-activation bars display actual network activity. The other mannequins retain their scripted controllers.

Run `npm run test:brain` after rebuilding Wasm. Tests compare C++ inference with the exported JS network, verify no scripted assist in neural mode, train/evaluate an actual worker, check exact replay, download models, exercise autonomous goals and stop, and inspect desktop/mobile controls.

### Deliberate simplifications

This is an experimental **position-based articulated ragdoll**, not a full rotational rigid-body engine. Joint constraints preserve bone lengths, torso frames, and bend ranges; PD control acts on joint positions rather than applying quaternion joint torques. Global pose servos and gravity compensation are assists, not a mechanically complete balance policy. In particular, a severe impulse explicitly releases control before measured fall/settling checks take over.

The character is a detailed procedural crash-test mannequin: lofted torso and limb surfaces, a shaped head with facial geometry, articulated hands/fingers, boots, flexible joint seals, and metal hinge pins. Its torso surface deforms along the simulated pelvis/chest/neck; head and limbs follow their own joint frames. The visual mesh is richer than the simplified particle/capsule collision proxies and uses no downloaded model or animation clips. `web/character.js` contains the reproducible geometry and pose mapping. Recovery uses feedback-driven bracing and crouch/standing targets, with no prerecorded get-up clips. Self-collision is between joint spheres; long links have midpoint ground checks rather than continuous capsule collision, and box collision uses conservative expanded bounds. Ramp edges are simplified heightfield boundaries. Props use translational dynamics and remain upright; crates/blocks are axis-aligned, barrels/cones use radial body contacts, and prop-to-prop/environment collision uses conservative bounds. There is no angular rigid-body solver or soft-body deformation. Restitution is applied to floor and character collisions, with friction at ground contact. Contact restitution is a bounded position-based approximation rather than a full impulse solver.

These choices keep the project small, readable, and reproducible while demonstrating the proposal's core reaction loop. Neural movement training is optional; clip-based skeletal animation blending is not included.

## Repository layout

```text
src/                 Portable C++ physics, controller, Wasm interface
web/                 Static lab and WebGL renderer
web/wasm/            Checked-in browser module and binary
web/assets/          Local generated material textures and prompts
scripts/build.sh     Emscripten build
tests/               Native, Wasm, and browser verification
.github/workflows/   Rebuild and test CI
PRODUCT.md           Product scope
DESIGN.md            Interface design notes
```

## Euphoria inspiration and implementation scope

The inspiration is Euphoria's physically reactive character behavior in GTA IV: balance corrections, protective responses to impacts and falls, and attempts to recover. The contemporary [NaturalMotion product announcement reported by Game Developer](https://www.gamedeveloper.com/game-platforms/product-i-grand-theft-auto-iv-i-using-naturalmotion-s-euphoria) describes motion synthesized from motor control and biomechanics. [Wolfire's developer account](https://www.wolfire.com/blog/2009/11/why-we-are-not-using-euphoria/) explains the importance of deep integration between character physics, collision and the surrounding game. These sources describe the approach, not Rockstar's internal implementation.

Reflex implements an original simplified approximation: particles and distance constraints, limited motor servos, state-based balancing and protective reflexes, terrain/contact-aware recovery, temporary injury, an optional learned motor policy, and a separate simplified vehicle model. It does not contain Euphoria middleware, extracted game assets, or a reverse-engineered GTA engine. Vehicle collision is continuous at the fixed timestep with oriented volumes; full rigid-body angular dynamics, vehicle damage, traffic/navigation and hand gripping are not implemented.

## Lighting and shaders

Open **Lighting** in the top bar, or **Render** in the inspector. Global illumination is on by default; optional **Ray tracing** starts off. Rendering preferences are saved locally in this browser and never enter the physics replay. **Restore lighting defaults** restores these defaults.

- **Global illumination:** 75 irradiance probes sample sky radiance and one diffuse scene bounce using CPU rays against a scene-space BVH. First-order spherical harmonics store directional RGB irradiance; tetrahedral interpolation shades the visible surfaces. Dynamic probes update in small staggered batches, so indirect light may briefly lag moving objects. Signed packed probes preserve GI when floating-point textures are unavailable.
- **Ray tracing:** actual fragment-shader BVH intersection rays provide direct-light visibility and one-bounce surface reflections. This is software ray tracing in WebGL, not hardware RT or a progressive path tracer. It uses simplified boxes, spheres, capsules and ramp planes matching the major scene forms, rather than triangle-exact Blender meshes. Fine detail, slanted glazing and tilted-platform surfaces can differ in reflections or occlusion. The switch is disabled when floating-point textures or high fragment precision are unavailable.
- **Raster lighting:** when ray tracing is off, the renderer draws the actual visible meshes into a packed directional shadow map with filtered sampling. Balanced uses 1024 px shadows; High uses 2048 px shadows, a larger render scale and additional light rays.
- **Materials and effects:** GGX / Schlick material shading, roughness and metallic response, environmental reflections, exposure, filmic tone mapping, bright-pass separable bloom, atmospheric distance/height fog and edge anti-aliasing. Choose physically based materials, clay, surface normals or unlit albedo. Light rigs include daylight studio, warm sunset and moonlight, with adjustable directional-light azimuth, elevation and intensity.

The renderer stays dependency-free WebGL. Core modules: `web/lighting.js` (scene proxies, BVH and irradiance probes), `web/shaders.js` (GLSL), `web/render-pipeline.js` (shadow, scene and post-processing passes), and `web/rendering-console.js` (validated local preferences).

Run `npm run test:lighting` for ray intersections, irradiance generation, visible pixel differences, controls and quality presets, physics isolation, preferences, low-capability fallback, responsive controls and WebGL errors.
