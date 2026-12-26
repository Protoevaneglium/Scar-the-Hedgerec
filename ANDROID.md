# Android v0.0.15

[Download the signed APK](https://github.com/Protoevaneglium/Scar-the-Hedgerec/releases/download/v0.0.15/scar-the-hedgerec-v0.0.15.apk).

The cyan-and-green Android launcher icon uses Scar’s game sprite and the title “Scar the Hedgrec”. The full thumbnail is also available in `public/assets/scar_thumbnail.png`; generation prompts are recorded in `ARTWORK.json`.

The APK includes all fifteen campaign acts, the intro, music, voices and sprite sheets. It runs offline on Android 8.0/API 26 or newer and uses the device's Android System WebView. Touch controls support simultaneous movement and jumping. Xbox/gamepad input accepts native Android button keys, left-stick axes and both D-pad key/hat forms, then feeds the same standard controller controls as the browser version. Native events take precedence over duplicate WebView input. Device removal releases held controls, and returning with held controls requires release before rearming. This follows Android's [controller input guidance](https://developer.android.com/games/sdk/game-controller/controller-input).

The current act and checkpoint are saved automatically. After a reload, renderer retry or app recreation, pressing Start continues from that safe checkpoint. Score, lives and shield are retained; rings, act time and temporary power-ups restart. Completed acts remain completed even if the app restarts during the sign or results tally. Existing v0.0.1 visited acts migrate on update.

Switching away pauses the game and audio. Returning shows Resume; held inputs cannot skip that screen. Android Back closes Rosey's conversation, then pauses gameplay; pressing Back while paused offers Exit. The host preserves local progress and provides Retry if the WebView renderer stops.

## New in v0.0.15

Clear Frozen Peak to reach Frostfall, Zone 5 Act 3. Six purple cubes send you to random routes through the ice caves. At the final checkpoint, dodge Bubbles and watch for the gold stars. Jump or roll into him as Scar, or switch to Rosey and hold Down while running to burrow underneath him. Collect the last two Chaos Emeralds and jump on the capsule to rescue the animals.

## New in v0.0.14

Clear Cinder Rival to enter Magma Coil. Outrun rising lava, then cross three 3D ice passages in Frozen Peak with Scar and Rosey in their original 2D sprites. Six cubes invert the playfield for 20 seconds each. Switch characters with E or the on-screen button and keep your momentum and power-ups.

## New in v0.0.13

Launching the app shows its thumbnail while the intro loads, followed by the SCAR mock-SEGA sequence and title screen. “Made by Gavin and Travis Stange” stays hidden until the Start prompt appears. The existing application ID and release signing key preserve update compatibility and saved progress.

## New in v0.0.12

Cinder Rival adds Zone 4 Act 3: a continuous rival race through burning expressways and glass gardens, telegraphed speed boosts, locked-target homing attacks and an eight-hit waterfront duel. The dedicated arena checkpoint skips the race on a boss retry. Supplied native sprites, original music, ordinary jump/spin attacks and the shared animal capsule complete the zone.

## New in v0.0.11

Targets smooth 60 FPS and 120 FPS on supported devices. The host requests the fastest available 60–120 Hz refresh rate at the current resolution, releases the preference when backgrounded, and leaves thermal/battery policy to Android. The game keeps rendering on display callbacks and preserves shared movement timing, explicitly tested at 120 Hz. See Android's [refresh-rate preference contract](https://developer.android.com/reference/android/view/WindowManager.LayoutParams#preferredRefreshRate).

Shared rendering uses an opaque GPU-backed output and avoids rewriting unchanged controls. The legacy sky keeps its tiny CPU-readback buffer off the GPU and uses a dedicated cached palette lookup, preserving the exact original dither colors without a GPU synchronization each frame. The tornado reuses one 512×1024 flame texture: fire animation updates at a retro 30 Hz while pursuit, camera and player motion render at every refresh. Browser checks measure both 60/120 Hz update-and-render workloads and normal display pacing; these do not certify 120 FPS on every physical phone.

Fixes Prism Gale's fire tornado: continuous speed-aware pursuit keeps the actual storm behind Scar through boosters; its 900px flame column reaches above the upper roads and remains visible across platforms. Animated flame tongues, a bright core, winding hot ribbons and rising embers replace the striped funnel and small fixed background duplicate. Stopping allows capture on low and high routes; the ascent ends at the visible fatal crown. Native and Chromium route checks now measure sustained pursuit and on-screen storm visibility. The established application ID and release key preserve upgrade compatibility.

## New in v0.0.10

Prism Gale adds Zone 4 Act 2: a colorful waterfront escape with flat Genesis-style art, Frutiger Aero garden towers and glass, three upper routes over a continuous lower promenade, six checkpoints, an aquarium treasury and original music. A fire tornado pursues Scar; warned fireballs and flying debris cause ordinary damage and launch him backward. The outer wind can be escaped, while inner capture lifts him to a fatal crown. A water curtain ends pursuit before the normal signpost. Cinder City Act 1 now leads into this act.

The Android smoke suite covers all fifteen acts and adds native touch completion, tornado pause, protected capture, fatal lift and checkpoint recovery for Prism Gale. This update retains the application ID and established release signing key so it can install over the previous APK and preserve saved progress.

## New in v0.0.9

Cinder City uses the owner's supplied Angel Island burning-area flame sprites, with the complete source sheet, original credits, source hashes and transparency/crop records retained. Hazardous flames and decorative city fire remain distinct; exposure timing and collision geometry are unchanged.

The shared 2.5D renderer now loads small texture pages instead of repeatedly drawing from an oversized atlas. Pixel tests prove the paged volume and cel sprites match the original atlas exactly. Missing or delayed pages still fall back to native sprites. A Chromium regression samples every act, compares the old and new texture paths, and records actual animation-frame intervals; run `npm run test:render-performance-browser`. Physical-device frame rates remain hardware-dependent.

## New in v0.0.8

Cinder City adds Zone 4 Act 1: a burning metropolis with upper highway/rooftop routes, a lower recovery street, three road loops, a collapsing bridge and original music. Hazardous fire shares one temporary exposure allowance, warns through the HEAT meter and sound, cools gradually outside flames, and uses the ordinary shield/ring damage system. Decorative city fire does not damage the player. The provisional allowance is 1.8 seconds; all exposure/recovery/repeat timings remain configurable pending Owner tuning. The Zone 3 capsule now leads into Cinder City.

The native smoke suite covers all ten acts and adds Cinder City fire warnings, shield damage, checkpoint cleanup and a full native touch route. The source-level baseline and Chromium checks also cover its layered routes and fire behavior at 30/60/144 Hz. Emulator and physical-device results are reported separately; desktop headless render timings do not certify device smoothness.

## New in v0.0.7

Phantom Guardian adds Zone 3 Act 3 with Guardian, giant-form and Phantom Ruby boss phases. Rosey keeps the original Sonic CD sprite in every level where she appears; her displayed name is now Rosey. The SCAR boot logo appears before the title screen, including while the intro video loads.

Neon Labyrinth adds Zone 3 Act 2 with four reservoirs, dry speed routes, shared Sonic water movement, repeated swim jumps, surface back-swimming, air bubbles and drowning recovery. Rosey follows throughout the act. Tap **Play Rosey / Play Scar** in the top bar (or press E on a keyboard) to switch characters; the other character follows. Swapping preserves momentum, inventory and remaining air.

The native smoke test covers all nine acts, the SCAR loading poster, character swaps and Rosey's original sprite/name in Act 3, plus repeated swim jumps, surface swimming and a complete Act 2 route with Scar following.

## Build and test

Install Node.js, JDK 21 or newer, Android SDK platform 35 and build-tools 36.0.0. Set `JAVA_HOME` and `ANDROID_HOME`; on Windows the build script also recognizes Android Studio's bundled JDK and the SDK in `Documents/SDK`. The pinned Gradle wrapper validates its distribution checksum.

```sh
npm run build:android
npm run verify:apk
```

The first signed build creates `output/android-signing/scar-release.jks` and its local credentials. Keep this directory for future updates; Android requires the same signing key. It is ignored by Git and is never included in the APK or GitHub download. An existing signing setup can instead supply `SCAR_KEYSTORE_PATH`, `SCAR_KEYSTORE_PASSWORD`, `SCAR_KEY_ALIAS` and `SCAR_KEY_PASSWORD`.

The signed APK is `android/app/build/outputs/apk/release/app-release.apk`. Media files remain uncompressed inside it so local range requests and seeking work. `apk-source.json` records every bundled file and its SHA-256; `verify:apk` compares the actual APK entries with the tested source bytes.

Build and run device tests against an isolated emulator:

```sh
npm run build:android -- assembleRelease assembleReleaseAndroidTest lintRelease
npm run test:android -- emulator-5580
```

The test runner targets the named emulator only. It tests the signed release build, dispatches native touch MotionEvents and controller KeyEvents/joystick/hat MotionEvents through the actual Activity and WebView, compares media ranges byte for byte, and writes results to `output/qa/android-device.json`. Controller checks include title Start, movement, jump, drift, pause/resume without a jump, Rosey dialogue, disconnects, repeats and focus recovery. Physical devices, OS-level touch routing and USB/Bluetooth controller hardware require separate checks. Web/core adversarial checks run with `npm run verify:baseline -- --stress`. APK signatures are additionally checked with the SDK's `apksigner verify --verbose --print-certs` before publication. GitHub Actions separately compiles the Android shell and runs lint without receiving the private release key.

GitHub Actions also runs these device checks on a Linux Android 15 emulator and retains the QA reports and screenshots. CI generates a disposable signing key for its own test build; the downloadable APK uses the private local release key.

The native host follows Android's [local WebView content guidance](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content), uses an HTTPS asset origin, and has no Internet, storage, microphone or location permission. External navigation is blocked. Release metadata lives in `release.json`.

The v0.0.12 build adds Cinder Rival Act 3. Its instrumentation reuses the simulation/browser input-only driver from the test APK to exercise the complete race, eight-hit duel and rescue with native controller events, then checks paused attacks and arena-only retry. The test driver is excluded from the release game payload.
