# Kalidoface PSX

> **This is a fork of [yeemachine/kalidoface-3d](https://github.com/yeemachine/kalidoface-3d), retuned for PSX / low-poly VRM models.**
>
> Stock Kalidoface 3D targets smooth, modern VRM avatars: 2x pixel ratio, MSAA + SMAA,
> linear/mipmapped textures and blendshape-driven faces. PSX-era models want the
> opposite — hard pixels, nearest-neighbour texels, and faces animated by *swapping
> texture cells* (UV offsets on a face atlas) instead of morph targets.
> This fork adds a compatibility layer, `docs/psx.js`, that makes those models look
> and animate the way they're supposed to.
>
> **There is no PSX mode to switch on.** Point sampling, no antialiasing, affine
> texture mapping, no realtime shadows and no eye aim are not options here — the
> hardware being imitated had no setting for them either. What remains adjustable
> is what genuinely varies between models and machines: render scale, snap grid,
> colour depth, tracking rates and per-model calibration.

## A Windows 95 HUD

The whole interface is dressed as Windows 95: beveled gray windows with navy
title bars naming the open panel, a floating toolbar tray where the round menu
cluster used to be, square beveled buttons with period icon rips, sunken white
fields, group boxes, checkboxes in place of the old pill toggles and a Win95
dialog for the calibration prompts. Keyboard focus draws the period dotted
rectangle, disabled controls gray out with a white emboss, and text selection
and hyperlinks take the navy of the chrome. Text is set in W95FA — a scalable revival
of the bitmap MS Sans Serif — in Portuguese or English, whichever the app is
speaking. Like everything else in the fork it is not a setting; the font and
icons ship in `docs/vendor/`, so the look costs no network round trip and
survives offline.

Opening the page does not start the camera. The tray's video button starts it —
the permission prompt belongs to that click — and pressing it again stops it.

## Run and verify

With Node 18 or newer, no dependency installation is needed:

```sh
npm run dev
# http://127.0.0.1:5173/
npm test
```

`dev`, `start` and `serve` serve the committed `docs/` site. `build`, `check`
and `test` run syntax, hook/stub and regression checks; they never rebuild or
overwrite the bundle. `npm run dev -- --port 5174` selects another port.
The Python HTTP server documented in `AGENTS.md` remains supported.

New profiles animate all fingers. An older profile set to **thumb only** keeps
that preference: choose **all fingers** under **PSX Hands** for pointing or a
finger-to-lips gesture. Arm contact now uses head/torso proportions, disables
prediction at contact and follows palm roll continuously through ±180°.
Bent wrists preserve the detected palm orientation through forearm rotation.
Hand association compares both wrist assignments together, retaining both
detections when independent nearest-wrist decisions would discard one. Clear
swaps are corrected; ambiguous crossings retain the detector's labels.
Adaptive motion smoothing measures each wrist separately, including when only
one is visible, so opposite gestures cannot cancel their measured speed.
The depth calibration pose requires a straight elbow, as the closing check
pose does; a bent arm no longer produces a false depth gain. These checks run once
per tracking result and do not increase detector complexity or tracking rate.
Model measurements during motion calibration count each tracking result once,
require visible arms and reject stale poses. A valid T-pose only authorizes
the matching observation, so lowering the arms stops the span measurement.
Visible hands beside the head also correct the pose detector's wrist position;
this recovery fades out as the gesture moves away from the head.
`PSX.armInfo()` reports `palmError` in degrees after the rotation for diagnosis.
Palm smoothing follows the observed orientation and angular speed, so moving
the elbow does not change the palm's zero and rotating a stationary wrist still
opens the adaptive filter. Sudden detector inversions require three distinct
images. `trackedNormalZ` and `modelNormalZ` compare the detected and rendered
hand-plane normals along the chest axis; their signs are geometric, not universal
left/right labels for palm versus dorsum.
Simplified rigs can use the thumb base instead of requiring separate index and
little-finger bones. `palmBasis` identifies the matched model/detector landmarks
(including `thumb-wrist` for a thumb-only rig); `missing` means no usable pair
was found. `handDetected` reports detector availability, while `hand` reports
whether the model also supports aiming the wrist from a finger bone.
For rigid hands with no finger bones, the loader measures the hand's bound skin
vertices once: the distal shape supplies the finger axis, and the palm width
plus thumb bulge supplies its orientation. These report `palmBasis: rigid-mesh`.
Round or symmetric shapes without a distinguishable thumb remain unsupported
instead of receiving a guessed palm direction. No model file is modified.
The optional `node tools/test-hand-rig.mjs <path-to-playwright/index.mjs>` check
exercises both hands, bent wrists and different bind rotations with the bundled
Three.js. It requires an existing Playwright installation and Chromium.

Offline use requires a previously loaded/uploaded VRM;
the upstream sample avatars and some gallery images still use remote URLs.

## What the PSX layer does

### Fake mode

Settings → **Acting** (fake mode). The avatar animates itself: arms, hands and torso are
always generated, never tracked. What the webcam does depends on whether it is
on:

- **Webcam on - the camera directs.** Smile, eyes, brows and expressions are
  your tracked face; speech on the mouth always comes from the microphone
  (the *Mouth control* select is locked to it while the mode is on - the
  camera's mouth as the speech signal read worst of every combination). The head is not copied: it is read as a
  run of *held poses*. A move counts once it leaves a small dead band and stays
  out of it, and then the avatar snaps to the new pose - the same angle you
  made, through a spring that overshoots and settles - and holds it. Tracking
  tremble never gets through and a dropped frame changes nothing, so it reads
  keyed rather than tracked. Looking at the webcam faces the viewer and
  looking at the monitor faces the monitor - the angle is never exaggerated. The torso follows each turn, a decided turn while talking is a
  gesture stroke, and looking down at the desk puts the hands on the laptop.
  The body and hand detectors do not run. On top of that the avatar **acts the
  speech** the way hand-keyed facecams do: the head points somewhere new on
  each phrase - turned aside, tipped, chin down into a point, chin up - lands,
  holds still about a second and gives way to the next, while the body stays
  nearly put and only leans in on a point. A laugh (a run of loud syllables)
  throws the head back and shakes the shoulders. This runs
  with or without the webcam. **Exaggeration** sets how much the body and hands act
  (the webcam's head angle is always yours). With the webcam on, the head is
  yours, so the acting goes to the body: the chest turns and tips as a block on
  each phrase and the shoulders come up on a laugh, a jolt or a stressed word,
  while the hands stay on the keyboard and mouse. **Motion** poses it on twos or
  threes - held for a few frames like hand animation - or smooth; the mouth
  and blinks stay smooth either way. Big turns are wound up - a small move
  the other way first - and blinked through, the way keyed animation hides a
  turn on a face whose eyes are painted on.
  **Capture screen** (opt-in, per session) turns what you are watching into a
  light coming out of the laptop's display - the face and hands facing it take
  its colour, the rest stays as it was; the colour follows whatever is moving on
  the screen, so a video in a window counts, not only a full-screen one - and a bang or a flash in it makes the avatar
  jump - share the audio in the picker for the sound half. **Screen light**
  sets how strong the light is. Nothing is recorded or sent anywhere.
  With the capture on, the avatar **reacts to what you watch**: silent while
  it plays, it leans in to the laptop and nods along now and then; a bang or a
  flash makes it jump with its mouth open, then point at the screen and look at
  the viewer; a laugh ends in a few heavy breaths. **Zoom and shake on
  reactions** adds the edit-style punch-in and shake on those moments (off by
  default). Without a microphone the tracked mouth's openness sets the gesture
  rhythm.
- **3D desk.** In fake mode a low-poly desk, laptop, mouse and chair stand in
  front of the avatar, with the PS1 lighting baked in, and the hands type on
  the laptop's keys and move the mouse instead of hovering over a picture -
  so they stay put while the body acts - the wrist is held in the room, not
  relative to the shoulder. At the desk the hands rarely leave the keyboard
  and mouse to gesture, the way a reactor at a computer talks with the head;
  without the desk they gesture freely. The avatar sits on the chair, thighs
  forward and feet on the floor, instead of standing behind it. The front image is hidden while it
  shows. *3D desk* in the card turns it off.
- **Webcam off - everything is generated.** Nothing is tracked at all and the
  microphone is the mouth:

- **While silent** it moves between looking down at the laptop screen (with
  bursts of typing), looking at the camera and short glances aside, with a
  slow head drift, natural blinks (sometimes doubled, often on a glance) and
  the odd brief smile.
- **While you speak** it faces the camera, nods on syllable onsets, tilts now
  and then and blinks more often. The hands gesture the way people do: they
  leave the keyboard, run through a few gestures - beats that land on your
  syllables, an open-palm "presenting" sweep, both hands shaping something,
  a short point at the camera, hands together - then go back down when you
  pause. Louder, sustained speech gestures more; quiet speech mostly does not.
  A short smile sometimes closes a sentence.
- **Never a loop.** Nothing is a recorded clip. Every gesture draws its kind
  (weighted away from the last few), side, position, sweep, palm and wrist
  from continuous ranges, rides on springs and smooth noise, and is timed by
  your voice - so two hours of streaming does not contain the same movement
  twice. Posture also shifts slowly every half minute or so.
- **Hands while silent**: typing and using the mouse while looking at the
  screen; otherwise resting, hands together, chin on hand, or a small fidget.
- **Mouth**: the cell follows the voice. With sounds recorded in **Calibrate
  mouths** the texture follows the closest recorded sound; without them each
  syllable picks a vowel.
- **Arms**: *On the laptop* (forearms forward and in, for a notebook plate in
  front) or *Down at the sides*.

Switching it on is the click that opens the microphone. The microphone is still
session-only, so after a reload the card's **Enable microphone** button has to
be pressed once. Turning the camera on or off switches between the two
behaviours above without touching the toggle; a face lost for more than a
moment hands the head back to the generator. Calibration wizards refuse to run
while fake mode is on - they need real tracking. `PSX.fake()` in the console
shows the mode, voice level and chosen vowel.

### Optional microphone assist

In Settings, choose **Microphone assist → Enable microphone**. Capture is off
on every page load and must be enabled for each session. The camera keeps its
mouth/rest/smile decisions in **Camera with microphone assist**; volume can reinforce a selected mouth. When a hand
covers the face, volume drives a generic A mouth instead of holding the last
decision. This requires the face update loop and is not audio-only tracking.

Choose **Microphone** to select an input device, or keep **System default**.
Device names may appear only after enabling capture and granting permission.
Changing the device while active releases the old stream and opens the chosen
input. An unavailable selection reports an error instead of using another input.

Under **Mouth control**, choose **Speech from microphone** to let volume alone
open and close a generic A mouth. Camera mouth decisions no longer drive speech, while
camera smiles, blinks and brows remain available. Silence frees the mouth for
the smile; speech takes priority when both share an atlas texture. This mode
still needs the camera's face update loop. Disabling the microphone returns
mouth control to the camera. Device, mode and capture apply to this session;
only microphone sensitivity is saved.

Reduce **Microphone sensitivity** if background noise opens the mouth. This is
an amplitude detector, not a speech or phoneme recognizer. It does not record,
upload or play back the audio, and calibration/preview bypass the assist.

The added analysis reads one reused 1024-sample buffer at most 20 times per
second, from the existing render loop, timed to the frame about to be drawn.
Speech opens the mouth on each syllable and shuts it in the dips between them,
relative to how loud the syllable was, so a loud voice does not hold the mouth
open for a whole sentence. No microphone graph or analysis runs while
disabled. Disabling, resetting settings or leaving the page releases capture;
cancelled permission requests also release any stream granted afterward.
`PSX.mic()` reports state, level, read count and average analysis time in ms.
That timing excludes the browser's audio capture cost: total performance still
needs measurement on the target Raspberry Pi.

`docs/psx.js` loads as a plain script **before** the app bundle and exposes `window.PSX`.
The bundle calls back into it at a handful of patched call sites, so nothing here
touches the app's own source tree (this repo only ships the built bundle).

| Hook | Effect |
| --- | --- |
| `PSX.setupRenderer(renderer)` | Replaces the hardcoded `setPixelRatio(max(2, dpr))` with the configured render scale |
| `PSX.aa()` / `PSX.smaa()` | Turn off WebGL MSAA and the SMAA post pass |
| `PSX.fingers()` | Limits which fingers the hand solver drives |
| `PSX.onModel(vrm, gltf)` | Nearest-neighbour texture filtering, no mipmaps, no anisotropy; collects `_MainTex_ST` UV binds |
| `PSX.tick(vrm)` | Drives texture-atlas face expressions each frame |
| `PSX.face(vrm, rig)` | Receives the solved Kalidokit face and writes the emotion presets |
| `PSX.headGain()` / `PSX.bodyGain()` / `PSX.leanGain()` / `PSX.spineLean()` | Neck, torso pitch, torso lean gain, and head-roll stripped from `Spine.z` |
| `PSX.smooth(t)` | Lerp factor for every tracked bone |
| `PSX.pose(world)` | Receives the Mediapipe pose world landmarks |
| `PSX.arm(...)` | Replaces the Euler arm rig with the landmark retarget |
| `PSX.guide(canvas)` | Whether the tracking preview is worth painting |
| `PSX.frame()` | Whether this animation frame gets rendered |
| `PSX.nextTrack(fn)` | Schedules the next Mediapipe inference |
| `PSX.mpOptions(opts)` | Mediapipe model options, before `setOptions` |
| `PSX.shadows()` / `PSX.shadowSize()` | Shadow map enable and resolution |
| `PSX.overlay(inst, opts)` | Queued subnav background animation |
| `PSX.overlayOpen(inst)` | The state that animation is heading to |
| `PSX.bgDefault()` / `PSX.bgFix(entry)` / `PSX.modelFix(entry)` | The shipped background (chroma green), and revivers that rewrite an off-origin stored background / model to the shipped default |
| `PSX.front(stores)` / `PSX.frontFiles(files)` | Hands over the front-layer image store at its hydrate site and on panel mount; images dropped or picked become the foreground plate |
| `PSX.bg(stores)` | Hands over the app's background stores on panel mount; the zoom's letterbox mirror follows the current back through it |
| `PSX.cam(controls)` | The orbit camera after the model load aims it at the head; the framing records itself once a drag settles and restores on the next load |

### The PS1 look

Nearest textures and a low render scale are *low-fi*, but they are not what makes
something look like a PlayStation. Three things do, and all of them are
shader-level — injected through `onBeforeCompile`, so unlike everything else in
this fork they need no call site in the bundle:

| Effect | What the hardware did |
| --- | --- |
| **Vertex snapping** | The console had no floating point in its GPU, so vertices landed on an integer screen grid. That is the wobble everyone remembers. **Snap grid** sets how coarse — lower is wobblier |
| **Affine textures** | No perspective correction, so a texture visibly warps across a large polygon. The most recognisable artifact of the era |
| **Dither** | 15-bit output, 5 bits per channel, with ordered dithering to hide the banding. **Colour depth** defaults to `5 bit (PS1)` |

The tunables are uniforms rather than generated code, so the sliders are live;
only **Affine textures** rewrites the shader program, because it needs a varying
to carry `w` across. Affine is skipped on untextured materials, which have no uv
varying to rescale, and the program cache key accounts for it so three does not
reuse whichever variant it compiled first.

Dithering applies to the avatar's materials, not to backgrounds or the front
layer — those are not ours to hook.

### Texture-atlas face expressions

PSX models usually put every mouth and eye state in one face atlas and switch between
cells with a UV offset. three-vrm can only bind those `_MainTex_ST` values on MToon
materials, so this layer drives them directly — which means texture expressions also
work on plain/unlit materials.

Cells are picked, never blended, and that is not a setting. Easing from one cell
to another slides the UV window across the sheet, so the frames in between show
whatever sits between the two cells — which is not an expression. What is
adjustable is when a cell wins:

- **Trigger threshold** — weight an expression must clear before it takes over its material
- **Release margin** (hysteresis) — how far below the threshold it may sag before letting go, so the face doesn't chatter at the boundary
- **Minimum hold** — ms a cell stays on screen once picked
- **Mouth gain** — a pre-threshold multiplier, so quiet talking still registers. The lids have no equivalent: their cell is binary, and **Eyes shut at** in the Eyes card is the same decision made directly

The V axis is measured rather than configured. Unity samples V upside down
relative to glTF, and rebasing for that is right for a VRM written by UniVRM —
but not always for models arriving through the odd pipelines this fork exists
for, and getting it wrong puts every expression on a vertically mirrored row of
the atlas, which reads as a broken model rather than a convention mismatch. The
neutral group is the rest cell, so converting it correctly has to land on the UV
transform the material already shipped with: both conversions are tried against
that and the one that actually matches is kept, per material. With no neutral
bind there is nothing to measure, so the spec wins.

### Blink calibration

The tracker reports how shut each eye looks, and where that number sits is a
property of *your* face and camera, not of blinking. Narrow eyes, glasses, or a
camera below eye level all park a wide-open eye well above zero — so the blink
cell sits half-on for the whole session, and there is nothing downstream that
fixes it downstream: the whole reading is shifted, not just the part that should
have read zero.

**Eyes shut at** is the one control: how shut an eye has to look before the shut
cell takes over. **Calibrate blink** sets it from two poses — eyes relaxed and
open, then held shut — and puts the line halfway between the two, which is the
split furthest from both and so the one with the most room for a wrong reading in
either direction. The readout under the slider shows the live reading, the line it
is being judged against, and which side it is on.

It used to be a two-point range plus a **Blink gain**, which is three controls for
a question with one answer. On an atlas a blink is binary — the cells are picked,
never blended — so the 0..1 value in between had no consumer: everything
downstream only ever asked whether it had crossed a bar. The range mapped a number
onto another number so a gain could scale it so a threshold could compare it, and
the person setting all three was aiming at this one. The output is now 0 or 1, and
the release margin that stops a reading sitting exactly on the line from flickering
is the same **Release margin** the cells already use.

Both calibration readings are taken conservatively: *open* is the most-closed an
open eye still looked, *shut* is the least-closed a shut eye looked. Erring inward
on both ends means the midpoint between them is a real gap and not an artefact of
one stray frame. A pair closer together than 0.05 is rejected rather than stored.

This used to be recorded only as part of the expression wizard, and applied only
while the *brow* signal was `calibrated`. An eyelid has nothing to do with which
brow mapping is in force, so a blink calibration could sit there doing nothing. It
is an ordinary setting now, and a profile carrying either older shape — the
in-`cal` recording or the two-slider pair — collapses to the line on load.

#### Furrowing your brows narrows your eyes

That is anatomy, not a tracking fault — the muscles that pull the brow down pull
the lid up with it. So an angry face genuinely raises the closedness the tracker
reports, and on an atlas the blink cell and the angry cell cannot both show. The
result was an angry face that sat there blinking at itself.

Two things were wrong, and both are fixed:

**The signals were coupled.** A third calibration pose — brows furrowed, eyes
open — records how far a furrow alone closes the eye. The line is raised by that
much while the brows are down, scaled by how far into a furrow the frame is: a
half furrow raises it half as far, a raised brow not at all. A real blink still
crosses, and the lift is capped so it always has somewhere to cross to. There is
no slider for it — it is measured, because there is nothing here a person could
aim at by eye.

**The arbitration was a coin toss.** Cells were picked by a plain argmax over
weights, so when both signals were up the face went to whichever of **Blink gain**
and **Signal gain** happened to be larger — a decision nobody made, and one that
flips frame to frame. Cells are now ranked by class first and weight only within a
class: a viseme outranks everything, because a mouth that stops moving mid-sentence
reads as broken; a blink outranks an emotion, because it is an event with a
beginning and an end that takes the face for a tenth of a second and gives it
straight back, where an emotion is a state that will still be there afterwards. An
emotion that loses to a blink loses nothing. A blink that loses to an emotion never
happens, and an avatar that cannot blink looks dead.

### Mouth calibration

Kalidokit reports five vowel weights (`A`/`I`/`U`/`E`/`O`) that all rise together
with the jaw, so one of them outranks the rest whatever you say. On a PSX atlas —
where a viseme is a whole-mouth texture swap, not a blend — that means every open
mouth lands on the same cell, and the avatar has one talking shape. Deriving the
vowels from width and openness instead only moves the problem: those constants are
one person's mouth, and on another face two vowels still collapse onto one cell.

The shipped avatar makes the ceiling explicit: its `u` and `o` groups bind the
same atlas photo and its `e` and `a` groups differ by nothing, so five vowel
recordings would spend two steps and half the classifier's margin splitting
between mouths that render identically.

**Calibrate mouths** records what *your* face reads while you voice each mouth
out loud — a closed mouth, a toothy grin, then the open, the round and the wide —
and a live frame becomes whichever recording it lands nearest. It works on the
shape weights precisely because it never compares them to each other, only to
what they read while you said that sound. Each pose is counted in rather than
waiting for a key: someone holding "oooo" while hunting for Space has stopped
saying it.

Silence is one of the recorded poses, so a closed mouth is a *decision*, not a
threshold to guess at — and that is what frees the mouth cell for a smile. Without
the recording, a mouth's width alone used to keep a vowel lit at all times, so the
smile cell could never win it. **Mouth hold** is how much closer another recorded
mouth has to be before the cell swaps; two mouths trading the lead frame by frame
reads as a flicker rather than as speech.

The grin is recorded for the same reason silence is. A smile showing teeth *is* an
open, spread mouth — it is the same width as "ee" and nearly the same openness as
"eh" — so no threshold can separate them, because they are not different amounts of
one thing. Once it is its own recording, the classifier tells a grin from an "ee"
the way it tells "ee" from "eh", and having already ruled out every recorded mouth
it is a better smile detector than the width threshold: when it fires, the smile
goes in past **Smile at** rather than through it. A calibration recorded before
that step existed still loads and still works, minus the grin — and so does one
recorded as five vowels, which keeps classifying among the vowels it has.

If two mouths come out reading almost the same, the wizard names the pair rather
than saving a mapping that quietly cannot work.

### Emotion detection

Upstream only ever writes `blink`, `blink_l`, `blink_r`, the five vowels, and
`joy` — and `joy` only when **Smile Detection [Beta]** is on. `angry`, `sorrow`
and `fun` are **never written at all**, so on a PSX avatar their atlas cells sit
at weight 0 forever and can never clear the threshold. The expression looks
broken when it is simply never being asked for.

Kalidokit does solve the two signals those presets need, so this fork derives
them: `brow` (negative = furrowed, positive = raised) drives **angry** and
**sorrow**, and `mouth.x` — the corner-to-corner width upstream already uses for
its smile — drives **fun** and/or **joy**. Each has its own threshold, and
**One emotion at a time** keeps a furrowed brow over a wide mouth from landing
between two cells — these are whole-face swaps, so blending two lands on a patch
of atlas that is not an expression at all.

#### Tuning it by hand

Two controls, for when the automatic mapping is not landing:

| Control | What it does |
| --- | --- |
| **Brow offset** | The same shift by hand, applied before the gain so it can still rescue a reading that is already pinned at ±1 — which is the state anyone reaching for it is in |
| **Head-angle correction** | Turns the pose machinery off entirely: no recorded per-pose mapping, no learned ladder, no confidence lift. Off is the plain signal with nothing moving under it, which is what tuning the other two by hand needs |

Watch the readout while you drag them. `brow` is the finished number the
thresholds see; `[raw~rest]` beside it is what came off the tracker and where
this layer thinks rest is.

#### Angle-free brow

Looking to the side used to read as an expression, and the reason was in the
number itself rather than anywhere downstream of it. Upstream's brow, per side,
is

    (d(63,229) + d(105,230) + d(66,231)) / 3  /  d(35,244)  / 1.15 - 1

and every one of those distances is taken **in the image**, with the mesh's own
z thrown away. The three on top run down the face; the one underneath runs
across it. They do not foreshorten together — so turn your head and the span
underneath shortens while the three on top barely move, dip your chin and the
opposite happens.

Measured on a rigid face turned in front of the lens, with nothing moving but
the head:

| Head | Upstream's brow moves by | In three dimensions |
| --- | --- | --- |
| yaw 17° | +0.037 | 0 |
| yaw 29° | +0.118 | 0 |
| yaw 40° | +0.295 | 0 |
| pitch 29° (chin down) | −0.062 | 0 |
| pitch 23° (chin up) | −0.064 | 0 |
| yaw 23° + pitch 20° | +0.026 | 0 |

A furrow is worth about 0.05 on that same face. Forty degrees of yaw is **six
times the whole expression**, spent on having turned. Yaw drives it positive, so
it reads as a raise; pitch drives it negative, so it reads as a furrow — which
is why a glance to the side with the chin a little down was the reliable way to
look angry at nobody.

**Angle-free brow** takes the same landmarks and the same constant in three
dimensions, where a distance does not care which way the head is pointing. The
mesh reports z on roughly the same scale as x, so this costs nothing but the
square root it was already taking.

`PSX.browRest()` reports `mesh` and `flat` side by side — turn your head with a
relaxed face and watch which one holds still. It also reports what the pose
ladder below has learned, which is now only the residue: iris noise, lighting,
and whatever the mesh gets wrong about z.

A recorded calibration belongs to whichever scalar was on when it was taken —
the two do not share a rest — so it is stamped, and a mismatch falls back to
`auto` for the brow rather than reading the recording against the wrong number.
**Recalibrate after switching this.**

#### Per-pose brow calibration

Reading the brow in 3D removes the projection, but not everything that moves
with the head: the mesh's own z is a fitted estimate, lighting changes across a
turn, and the far side of the face is guessed at. So the wizard measures the
brow at each pose instead of correcting for one.

At every head pose it records **three faces, not one** — relaxed, furrowed,
raised. The relaxed reading says where zero sits at that angle; the other two
say how far this face's own furrow and raise actually *travel* there, which is
not the same as facing the camera. A span borrowed from the frontal recording is
a gain that is wrong by however much the two disagree, which reads as a
threshold that cannot be set: too twitchy at one angle, dead at another.

It also records **two angles per direction** — a glance and a full turn. Drift
with head angle is a curve, and the previous version drew a straight line from
rest out to a single recording per side. A straight line through a curve is
right at both ends and wrong everywhere between them, so a full turn was
corrected, facing the camera was correct by construction, and halfway between
was off by the whole sag. That is what made it intermittent: it depended on
where between the two knots your head happened to be.

On a synthetic face with both a curved drift and a furrow that shrinks off-axis:

| Recording | Relaxed faces read as an expression | Real expressions muted |
| --- | --- | --- |
| one relaxed pose per direction | 4 of 9 poses | 4 of 18 |
| three faces, two angles per direction | **0** | **0** |

Steps are grouped by pose rather than by expression — you turn once and make
three faces, instead of being sent back and forth. That is not only faster: the
three readings have to share one angle, and a head that goes back to the camera
between them files three different angles under one pose.

#### Why the wizard is now five steps and not twenty-three

Everything above was measured against the **old** brow scalar, whose whole
problem was that it moved with the head: a ratio taken across the eye, with a
numerator running down the face and a denominator running across it, drifting
+0.30 at 40° of yaw against a furrow worth 0.05 on the same face. Eighteen of
the twenty-three steps existed to record that drift at four off-centre angles so
it could be subtracted back out.

The side-of-face denominator removed it by construction. It foreshortens *with*
the numerator: a yaw leaves the ratio alone, a pitch shortens both by the same
cosine, a roll turns both together. There is no longer a large angle-dependent
error for eighteen poses to record.

What drift is left — iris noise, lighting, whatever the mesh gets wrong about a
particular face — is not the kind a recording fixes, because it is not a
property of the angle. The **pose ladder** learns it live, at every angle
including the ones nobody would hold for a wizard, and it is untouched by the
trim: it runs off state built at runtime and never reads the recording. With the
off-centre poses gone, `poseCalOk` goes false and the brow falls back to the raw
scalar with the ladder still on top — which is the correct answer here, not a
degraded one.

So the wizard is **relax, furrow, raise, smile, close your eyes**. Under a
minute, and the furrow step now does double duty: it is also where the
eye-closure coupling above is measured.

An older 23-step calibration still loads and still uses its recorded poses — the
machinery that reads them is all still there. It is simply no longer asked for.

**Signal range** is what makes this usable at all. Kalidokit's brow scalar only
swings a few hundredths for most faces, so a raw threshold of `0.35` is
unreachable and the emotion simply never fires. Three modes:

| Mode | How the range is decided |
| --- | --- |
| `calibrated` | From a recorded **guided calibration** — the best mapping, and what the button below sets |
| `auto` | Learned continuously while tracking: the layer follows where your brow rests and how far it travels |
| `raw` | Kalidokit's numbers untouched. Almost never usable — it exists to show what upstream is working with |

**Calibrate expressions** runs a short guided pass, the way a game asks you to
hold a stick at its extremes. It prompts for the brow and smile first — relax,
furrow, raise, smile — then the blink across head poses: eyes shut facing the
camera, ~40° left and right with eyes open and shut, look up, look down. Get
into the pose, hold it, then press **Space** (or click the button) and it reads
for about a second and a half. `Esc` cancels. Nothing is on a timer, so the
reading always happens while you are actually in the pose. It then records
what your face reached and switches the mode to `calibrated`.

The blink poses exist because the eye solver confuses head rotation with a
half-closed lid. Open samples become the floor (looking down must not fire
`blink`); closed samples become the peak (a blink while turned must still
reach it).

The same open-eye turns also record a **pose-dependent brow rest**. Kalidokit's
brow scalar is a 2D ratio, so yawing or pitching the head changes it even when
the brows have not moved, and that used to fire angry/sorrow on a neutral face.
The facing-camera rest is still the zero for a straight-on expression; at a
turn the zero follows what those relaxed-face samples read, so looking aside
does not spend the furrow/raise span. Older calibrations keep working without
this until the wizard is run again — the steps are the same ones already there
for blink, not a longer pass.

The reading is deliberately not a maximum. Extremes were taken as an absolute
min/max, so one glitched frame — a dropped track, a blink, a head jerk — defined
the whole span: a single `-9.0` outlier during a `0.5` head turn produced a gain
of `0.09` instead of `1.5`. Each step now keeps its samples and reads a
percentile off them (the 90th for an extreme, the median for the resting pose),
skips the first 250 ms while you settle after the keypress, and refuses to record
a step that caught fewer than 8 frames — a span built on three frames is worse
than no calibration, because it looks like one. It also measures how much the
middle half of each pose moved and says so if you were too shaky for the fit to
mean much.

This beats `auto` because it records **a separate span per direction**. Most
people furrow much further than they raise, and continuous auto-calibration has
only one span for both. A face that furrows to `-0.050` but raises only to
`+0.012` maps both extremes to a full `1.00` once calibrated; under `auto` the
raise would barely register.

Rest is a band, not a point. Mapping the whole recorded furrow onto 0..1 used
to make the noise around a still face look like a full **angry**, and then
**Angry at** could not turn it off — `ramp(1, threshold)` is 1 for every value
that slider offers. The rest band is deadzoned, and a weak recording cannot
amplify tracker noise into a full expression.

It also reports what it measured, and says which pose barely moved so you know
which step to redo.

Under `auto`, the resting value only drifts while your face is near rest, so
holding an expression doesn't turn it into the new neutral and fade out mid
grimace. `PSX.resetCalibration()` starts that learning over, and so does
finishing any wizard; **Reset PSX settings** clears it with everything else.

**Speech first** fixes the other half. On a PSX atlas the mouths and the emotions
are cells of the *same* face texture, so they cannot both show — an emotion that
outweighs a viseme takes the whole face and the lip sync stops dead. With this on,
the emotions stand down while a viseme is above **Talking at**, so the mouth keeps
speaking and the expression returns when you stop.

The card carries a **live readout** of the normalised `brow` and `smile` values
and the emotion currently winning. Pull each face, watch the numbers, and set
each threshold just under what you can actually reach.

While this is on, the emotion presets belong to the PSX layer: it writes all
four every frame, including the zeroes, so a stale upstream `joy` cannot outvote
an exclusive pick. A smile writes `fun` and/or `joy` according to which cells
the loaded model actually has.

### Language

The panel speaks English or Portuguese (BR), switched by the picker at the very
top of the Settings tab. A fresh profile picks its language from the browser's
own, so a machine in Portuguese starts in Portuguese; a saved profile always
wins over that, and the picker over both. The `<html lang>` attribute follows
it, so a screen reader picks the right voice and the browser stops offering to
translate a page that is already in the reader's language.

**The spoken calibration prompts follow that setting**, because the voice reads
the same translated strings the prompt shows and can never drift from what is on
screen. Setting `lang` on the utterance is not enough to get a Portuguese voice,
though: it is only a hint, and Chrome on Windows routinely ignores it and speaks
with the system default — which reads a Portuguese prompt in an American accent
and is most of the way to unintelligible. So a matching voice is named
explicitly: exact locale first (`pt-BR`), then any voice of the same language
(`pt-PT` before an English one), preferring local voices over network ones,
which stall long enough for the prompt to arrive after the pose is over. The
list loads asynchronously and is empty when first asked for, so the answer is
cached per language and dropped again on `voiceschanged`.

If no Portuguese voice is installed at all, nothing in the browser can fix it —
the console says so once, in as many words, and the prompts are read by the
system default until one is added in the OS speech settings.

A machine with **no voices at all** is a different case and a common one:
Chromium on Raspberry Pi OS reports an empty voice list unless a speech engine
is installed, and `speak()` on an empty list is silence with no error. The
Motion Calibration card says so in a line under the cues toggle rather than
leaving the feature looking half-broken — and the on-screen prompt below covers
the same ground without a voice at all.

Upstream cannot do this: it ships an `en`/`ru` map for the menu buttons only,
its language store is built as `J("en")`, and the `navigator.languages[0]`
lookup beside it is evaluated and thrown away. Everything else — every panel
label — is hardcoded `textContent`.

So the app's own labels are swapped in the DOM, keeping the English original on
the node so switching back is exact. That runs on the raw mutation records
rather than on the throttled pass, because a re-render that reset a label to
English would otherwise show for a quarter of a second and read as a flicker.

The main menu needs a second path: its labels are not text at all but `data-text`
attributes drawn by `content: attr(data-text)` in the CSS — 39 of them, and the
only strings upstream does keep in an i18n table. Those are translated by writing
the attribute, so the observer also watches `data-text`; an attribute write never
adds or removes a card, so it never triggers an injection pass.

### Motion calibration

The neck rig multiplies the solved head rotation by `1` and the chest/spine rig
by `0.05`, both hardcoded, then lerps toward the result at `0.04 + dt*4` and
`0.04 + dt*2`. A small real movement therefore lands as a large avatar movement,
with nothing upstream to tune. **Head / neck gain** and **Torso lean gain** scale
the rotation; the adaptive filter under **Fine tuning** scales the lerp, so the
avatar eases into a pose instead of snapping to it. Torso *pitch* has no slider
of its own — it rides on the head signal at a fixed ratio, so the head-turn step
is what sets it.

**Calibrate motion** sets them for you. Unlike the expression wizard it does not
wait for a keypress: a motion pose either has no hand free to reach the keyboard
or turns back toward it to press the key, jolting the exact signal being read. So
each step prints its prompt, counts you in for five seconds, then reads while you
hold. **Space** skips the count-in once you are already set, **Esc** cancels.

**The prompt is drawn over the canvas**, large, not only in the settings card.
Every pose in these wizards is held at arm's length from the screen and several
of them are turned away from it, which is the same reason the spoken prompts
exist — and speech is not available on every machine. The overlay shows the step
number, the pose, its hint and the count-in, and it never takes a click: it is
`pointer-events: none` throughout, so **Esc** and the card's Cancel button stay
the way out. The verdict stays up for a few seconds after the run so it can be
read from wherever the last pose was held.

The card itself opens on the two gains and the Calibrate button. The eleven
remaining sliders — the filter, the reach set, the twist, the anchor, the
prediction and the dropout hold — are behind a **Fine tuning** disclosure: the
wizard measures what they are for, and eleven sliders in a column read as eleven
things to set before the feature works.

The steps, in order:

| Step | What it sets |
| --- | --- |
| Face the camera | the rest pose everything else is measured against |
| Hold completely still | **Steadiness** — the spread of a pose that is not moving is your camera's own noise |
| Turn left / right / look up / down | **Head / neck gain**, mapping your widest turn onto the neck's ±0.8 clamp |
| Tilt your head to one side | **Head-tilt isolation**. Shoulders stay level, so whatever the shoulder line does is the pose solver copying a head roll onto the spine — stripped at runtime so an ear-to-shoulder no longer tips the chest |
| Lean your torso to one side | **Torso lean gain**, against the spine's ±0.7 clamp |
| Shrug your shoulders up | **Shoulder follow** — how far your own shoulders actually travel |
| Arms straight out to the sides | **Reach**. Arms out sit in the image plane, where the tracker has no depth to get wrong, so this is the cleanest reach reading there is |
| Point one arm at the camera | **Depth gain**. What is left of your arm's length after the across and up components have been accounted for has to be depth, so comparing it against the depth Mediapipe reported measures how far that estimate is compressed |
| Point at the camera, arm higher | a second **held** direction for the same reading. The compression is not one number across the frame, so the two poses pool their samples and the gain is the median; a direction that read nothing just leaves the pool to the other |
| Put both hands on your head | raises **Reach** if the avatar's hands still cannot make it to its skull. This pose is foreshortened, so it may only raise the T-pose reading, never pull it back down |
| Point one arm at the camera, once more | changes nothing. It re-reads the depth pose against the finished rig, and the residual it reports is the verdict — under 12% is *good*, anything more says redo the run |

The wizard used to close with a wide two-arm circles sweep that refined the
depth gain across the whole workspace. It never read: its samples needed the
arm aimed into the tracker's noisiest axis (depth) while demanding an elbow
angle measured through that same axis on a *moving* arm, so the gates rejected
each other's frames and the step skipped itself every run. The held poses pass
the same gates, which is why the check moved onto one — and why the sweep's
generalisation was replaced by a second held direction rather than motion.

The run's verdict outlives the toast: the check's last reading stays on the
motion card ("última conferência"), with the date, so a run that came out poor
is still saying so next week. It is only a display — the number was measured
once against the finished rig and nothing re-decides from it.

Full-body tracking has to be on for the head-tilt isolation and the arm steps. **Track body**
turns the pose detector off inside the send without touching the rest: the face
and hands keep tracking, so the fingers stay alive — the arms fall to rest and
the optional head-driven sway. Three toggles live on the body card: the switch
itself, the sway, and **Idle breathing** — a slow, shallow chest sine (about a
degree of pitch over four seconds) that keeps a still avatar from reading as a
mannequin. It rides on the chest write at the torso site, so it composes with
whatever the rig is doing and adds nothing to fight it. Torso *pitch* rides on the
head signal, so **Torso gain** keeps its stock ratio to the head; lean and twist
come from the pose solver instead and get their own gain. A head tilt (ear to
shoulder) is not a lean, but the pose solver reports it as one; **Head-tilt
isolation** is the fraction of that coupling to strip. It can be dragged live
without re-running the wizard.

### Tracking sanity

Visibility never catches the failure that actually hurts. A tracker that has
locked onto the wrong thing reports its landmarks as perfectly confident — the
numbers arrive, they are just not you — and that is the frame the arms and the
head jump on.

Both trackers say where your face is, in the same normalised video frame: the face
mesh as `head.position`, the pose as its nose landmark. (The call site has always
passed those pose landmarks as a second argument that this layer used to drop.) The
gap between the two is never zero — one is a face box, the other a nose tip — but it
belongs to your face and holds still for as long as both are tracking you. When it
jumps, one of them has lost you.

Nothing here is a constant: both the gap and how much it normally wobbles are
learned from your own camera, and a frame is disbelieved when it sits several
learned deviations out. The two axes are scored separately, so if the mirroring
leaves the horizontal gap varying it simply learns a wide wobble and stops
contributing rather than firing all the time. After a long run of rejections it
gives up and re-learns, or standing up once would lock the gate shut for good.

Arm length is checked the same way, per side — one arm can go missing while the
rest of the body tracks fine. Only an *over-long* arm is rejected: measured length
drops whenever the arm turns toward the lens, which is the same depth compression
the depth calibration exists to undo, and rejecting short arms would throw away
every gesture toward the camera.

A frame that fails either check is coasted rather than followed. The neck and torso
have no hook that can drop a frame, so there they get an almost-zero lerp instead —
the jump becomes a wobble, and the next believable frame pulls it back.

A hand on the face is a different failure. The mesh reports a blink, a shout, a
brow jump — it is looking at a palm — while the pose still has you. When a wrist
or palm overlaps the head in the video (measured in this person's own ear-span,
one hand is enough), blink / mouth / emotions hold the last good frame, and a
jumped mesh does **not** reject the pose: covering a yawn is an arm gesture, and
killing the retarget is what made that look like tracking had died. The neck only
crawls if the mesh actually jumped; otherwise the head still follows.

### Adaptive smoothing

A flat damping factor has to choose. Enough of it to settle the tremor of a held
pose turns a fast movement to rubber; enough responsiveness for the fast movement
leaves the tremor in. That trade is most of what reads as "jelly".

**Adaptive smoothing** is a one-euro filter: the cutoff is a function of speed, so
a still pose is filtered hard and a moving one barely at all. **Steadiness** is the
cutoff at rest, in Hz — lower is smoother, and the hold-still calibration step
measures it off your own camera. **Responsiveness** is how quickly that cutoff opens
up once you move. **Damping** still applies on top, and is the whole of the
smoothing when adaptive is off.

The bundle's smoothing sites hand over only the lerp factor, never the value being
lerped, so the speed is measured here off the solved head rotation and the tracked
wrists, and the faster of the two drives the cutoff. Which bone a site belongs to
is read back out of the factor itself (`0.04 + dt*4` for the neck, `*2` for the
torso, `*6` for the wrist), so the torso keeps trailing the head by the same ratio
it does upstream instead of every bone flattening onto one cutoff.

### Arm retarget

Kalidokit hands the rig three Euler angles per arm bone, estimated from the
landmark directions and then clamped. Replaying those angles puts the avatar's
hand wherever they happen to point it, which is not where the camera saw the
hand — put your palms on your skull and the avatar's hands stop at its ears. No
gain fixes that, because scaling a rotation sweeps the hand along an arc instead
of moving it toward the target.

**Arm retarget** drives the arm from the landmarks instead. It reads the
shoulder → wrist vector the camera measured in a torso frame built from your own
shoulders and hips, rebuilds it in the same frame on the model, scales it by the
model's arm length over yours, and solves the two bones so the hand lands on it.
The elbow landmark is the pole, so nothing guesses which way the elbow folds.

- **Reach** — how much further than your own elbow angle to extend. It exists
  for a model whose arms are too short to get to its own head. Now that the bend
  is measured at the elbow, the hand generally arrives on its own, so on ordinary
  proportions anything above `1` overshoots — it can only push the hand further
  along a direction that was already right. Leave it at `1` unless the hands
  visibly fall short. **Calibrate motion** sets it, and only raises it when the
  model's hands really do not make it to its head.
- **Depth gain** — how much the toward-camera axis counts. It used to sit below
  1 to damp Mediapipe's noisiest axis; damping is the adaptive filter's job now,
  and since the elbow angle sets how *far* the hand goes, this only steers
  *direction*. A value under 1 tilts every gesture toward the camera off to one
  side, so the hand never gets in front of the face — which is why it now
  defaults to `1`. The depth calibration measures the rest.
- **Wrist from hand model** — Mediapipe runs a separate hand model, and it is
  the only tracker that actually looks at your hand; it is already the one
  driving the fingers. The wrist used to be the hand solver's Euler angle
  instead — an angle inferred from where the *arm* was pointing, which is why
  the fingers and the wrist could disagree about which way the palm faced. The
  wrist is now aimed straight at the hand's own middle knuckle. Holistic drops
  the hand model whenever the hand blurs or leaves frame, and the Euler wrist
  takes over for those frames — it reads better here than it ever did on the
  stock rig, because the forearm under it is now in the right place. Turn this
  off to go back to the Euler wrist everywhere.
- **Forearm twist** — turning a palm from down to up is forearm rotation, and
  nothing upstream drives it: `aimBone` deliberately leaves each bone's twist at
  its rest value, and neither wrist source reports anything but flexion. So the
  palm stayed wherever the bind pose left it, and "which way is the hand facing"
  is almost entirely that axis. The hand model carries the index and little
  knuckles, and VRM carries `IndexProximal` / `LittleProximal`, so the same
  anatomical direction is measured on both and the difference rolled onto the
  forearm. The pose model's own knuckle landmarks are the fallback; it finds
  them as a by-product of finding the arm and they jitter by more than the palm
  is wide. Models without finger bones fall back to no twist at all.
  Nearly axial palm readings now hold the previous rotation instead of
  amplifying noise. A jump above 90 degrees needs three consistent camera
  samples before it is accepted; ordinary continuous turns remain immediate
  inputs to the existing smoothing. This can delay a genuine abrupt turn by
  two tracking intervals. It adds no detector or polling loop.
  `PSX.armInfo()` reports `rollSource`, `rollRejected`, `rollDegenerate` and
  `rollDeg` to distinguish source changes, rejected jumps and unreadable palms.
- **Face anchor** — a hand at the face is a gesture *about the head*, and
  measuring it out from the shoulder in arm-lengths gets it wrong on exactly the
  models this fork is for. A low-poly avatar is a big head on short arms, so its
  face sits at a far steeper angle up from its shoulder than a person's does:
  the direction is carried across faithfully and is faithfully wrong, and the
  only way to land on the face is to raise the real hand well above one's own
  head. Near the face, this aims at the head instead — the hand's offset from
  your own nose, scaled by the two heads, hung off the model's head bone. It
  blends in by how close the hand is, so an arm doing something unrelated to the
  head is untouched. Closeness for a hand *in front of* the face is read in the
  video, not in world depth — that is the axis the tracker compresses, so a
  covering palm sat on the skull in 3D while the camera showed it on the mouth.
  When that hand occludes the face, the target is held a palm out along the
  chest so the IK has somewhere in front of the mouth to reach. Right at the
  face the hand's position wins and the elbow bend gives; away from it the
  bend is the honest signal and the distance gives.
- **Shoulder follow** — nothing upstream drives the shoulder bones at all, so a
  raised arm keeps its shoulder pinned and the upper arm cuts through the neck.
  This lets the shoulder turn part of the way toward the target. The hand does
  not move when it does — the target is fixed before the shoulder is allowed to
  go anywhere, because the landmarks already carry the person's own shrug and
  counting it twice would lift the hand back off the head. Models without a
  shoulder bone ignore it.

- **Prediction** — Mediapipe runs well under the render rate, so most frames re-use
  a target measured milliseconds ago and the hand trails whatever it is following.
  The velocity between the last two inferences says where that target has got to
  since, and this is how much of that gap to carry forward. Capped hard: an
  extrapolation is a guess, and one that can move the hand further than a knuckle
  is worse than the lag it removes.
- **Dropout hold** — a lost landmark used to hand the arm straight back to the
  stock Euler rig, which writes a completely different pose on the next frame, and
  that jump is most of what "it lost tracking" feels like. Instead the last solved
  rotations are held for this long, then eased back to the bone's rest over the
  same span, and only then is the arm given back — by which point stock's own
  answer for an arm it cannot see is near rest too, so the handover no longer
  shows. The shoulder goes back where the model loaded it at the same moment;
  nothing upstream writes that bone, so one left turned would stay turned.

It needs full-body (holistic) tracking; the pose-only path reports its keypoints
in another space, so there the arms stay on the stock Euler rig. An arm that was
never solved at all is left to the stock rig from the first frame rather than
eased into it. Bone lengths are never stretched.

Head contact uses the centre of the head's bound skin volume when available,
measured once at model registration. A humanoid head joint may sit near the
neck; using that joint as the counterpart of the tracked ear midpoint places
the hand too low. The measured reference follows head rotation without changing
the existing offset scale. Models without usable head skin retain the bone
reference. This is an approximate skull centre, not a surface collision solver.
`PSX.armInfo().left.contact` (or `.right.contact`) reports the reference, mapped
head offset, contact weight, target reach and radial miss to distinguish a wrong
target from an unreachable one. With head anchoring enabled, detected hand
points overlapping the face are treated as a contact gesture: the face supplies
their depth plane, and wrist-relative hand depth places the wrist behind or
ahead of that plane. Overlapping points blend together and the correction fades
at the face boundary. This avoids following an erroneous body-tracker wrist
depth, but image overlap alone cannot distinguish touching the face from passing
a hand in front of it. Setting head anchoring to zero disables this approximation.
The diagnostic reports `depthSource`, `poseDepth` and `wristDepth`; the two depth
values are relative to the tracked head. The current torso contact path covers
the waist, not the chest.

The elbow angle is measured at the elbow, not derived from how far away the hand
ended up. It is a ratio between two landmark distances, so it does not care how
big the person is, how far from the lens they are, or what **Reach** is set to —
every one of which corrupts the *length* of the wrist offset. Taking the bend from
that length is what used to weld the arm into one piece: any Reach above 1 pushes
the length past what the model's arm can span, the solve clamps it, and a clamped
span is a straight arm in every pose. Reach now closes part of the gap to full
extension in proportion to how extended the arm already is — all of it when
straining upward for the model's own head, almost none at a folded elbow.

`mapDir` carries a vector's components from the landmark torso frame into the
model's. The two routinely disagree about handedness — the landmark frame's up runs
down the screen, and its front is forced to face the camera — which makes that
mapping a reflection. A reflection maps *directions* perfectly well, which is why
the hand lands where it should, but it reverses which way a *rotation* goes: a palm
turned outward comes out turned inward. Mirroring flips it once more. The twist
measures that off the two frames rather than assuming either one.

The solve runs in the parent bone's space rather than the world's, so posing an
arm never rebuilds its subtree — which below the shoulder is every finger bone in
the hand. Only the target is filtered, not the bones on top of it: the noise is
in the landmarks, and a second filter would only stack more lag on the first.

### Tracking preview

Every Mediapipe result repaints the preview canvas at the webcam's own
resolution — the pose skeleton, both hands, and `FACEMESH_TESSELATION`, some two
and a half thousand 2D line segments, on the thread the inference just finished
on. Upstream keeps doing all of it after the preview is closed, because closing
it only sets the wrapper's opacity to `0`. `PSX.guide()` skips the paint while
nothing can see it. There is no switch: closing the preview *is* the switch.

Emotion detection and motion calibration are independent of PSX mode — they are
tracking fixes, not a render look — so each has its own switch and both default
to stock behaviour.

### Panel background

The panel's dark backdrop is not a CSS background — it is an animated SVG shape
that grows to cover the panel. Upstream drops any `animate()` call that arrives
while an animation is already running, and only flips `isOpen` when one
finishes, which is also what the caller consults to decide whether it needs to
open anything.

Click two tabs quickly and those two facts combine badly: pick a new tab while
the close animation is still playing, `isOpen` still reads `true`, so the caller
decides nothing needs opening — and when the close lands, the shape is gone while
the panel is open. The content then renders straight over the 3D canvas with
nothing behind it, so the chroma key bleeds through.

This fork routes the calls through `PSX.overlay`, which remembers the state each
request is heading to and holds a request that arrives mid-animation instead of
dropping it.

### Performance

Upstream runs a **Mediapipe inference on every animation frame** and renders on
every animation frame, with **two lights casting 2048×2048 shadow maps**. On a
PSX avatar all three are overkill — and the era's own cadence was 20–30fps, so
capping the rate is authentic rather than a compromise.

**Auto throttle** is on by default and is the one to leave alone. It watches how
fast the machine is actually handing out animation frames, learns the best it has
seen rather than assuming a display rate, and sheds **tracking rate only** while
frames are being dropped — then takes it back as the headroom returns. Tracking is
shed because that is where the CPU goes and because it degrades gracefully: a face
solved twenty times a second still looks alive, where a render at twenty does not,
and dropping the render resolution mid-session would reframe the shot being
captured.

It also knows when to stop. If a cut does not buy a frame back, the load is not
this app's — an export, a game, a capture encoding — and it holds where it is
instead of starving the avatar for nothing. `PSX.perf()` in the console reports
what it is doing: `autoFps` is the ceiling in force, `trackHz` what the tracker is
managing, `frameMs` the best frame interval it has learned, `throttling` whether
it is currently holding anything back.

**Run while hidden** is on by default and is what keeps the avatar alive during a
stream. Chromium hands out no animation frames to a window it is not showing, and
on Windows "not showing" includes a window that is merely **covered by another
one** — so opening anything over the avatar freezes it mid-shot until the window
is raised again. Timers are no way around that either: a hidden page has
`setTimeout` clamped to once a second.

The one clock that still runs on time is the audio thread — a running
`AudioContext` has to be fed or its output glitches — so while the window is
hidden this borrows it and runs the callbacks the animation frame would have run,
tracking and render loops both, at the same caps as ever. Nothing of it exists
while the window is on screen: the audio graph is suspended and the shim over
`requestAnimationFrame` is a passthrough. `PSX.perf()` reports `hidden` and
`onClock`, which is whether the borrowed clock is the one driving.

Two limits worth knowing. It needs a user gesture to have happened at some point
before the audio graph may start — the camera does not start without one either,
so in practice it has — and if the browser refuses anyway, the frames are handed
back and behaviour is what it was before. And a **minimised** window is still not
capturable by OBS window capture, whatever this app does with its frames; keep the
window covered rather than minimised, or point an OBS **browser source** at the
URL, which renders offscreen and was never subject to any of this.

**GPU tracking** is on by default and moves the camera models off the CPU
entirely: the same Holistic/FaceMesh jobs the bundle always ran go through the
newer `tasks-vision` pipeline — PoseLandmarker, FaceLandmarker, HandLandmarker —
on a WebGL delegate instead of the CPU's wasm. The bundle never changed: it
still constructs `new Holistic` / `new FaceMesh` against the same globals, and
the shim answers in the legacy solutions' exact result shape (the pose world
landmarks under upstream's own `ea` field name included), so every sanity gate,
wizard and readout downstream behaves as it always did. Hands are labelled by
which pose wrist they sit on, which is the same ground truth holistic's own
labelling was built on. Turning the toggle off keeps the new pipeline but on the
CPU delegate rather than switching back to the legacy graph — and the fallback
is a chain, not a switch: the chosen delegate, then the other one for a refused
GPU, then the original legacy tracker, which is the pipeline that already
worked on that machine. What actually ended up running is `PSX.perf().tracker`
(`gpu` / `cpu` / `legacy`); `PSX.trackerInfo()` has the whole picture. The
toggle takes effect immediately — the one performance control here that moves
work between chips rather than turning something down. Only the wasm **SIMD**
build is vendored, so a browser old enough to miss SIMD stays on the legacy
tracker, which keeps its own plain-wasm build.

The fixed caps below still apply on top of it, for anyone who would rather pick a
number than have one picked:

| Knob | What it costs upstream |
| --- | --- |
| **Tracking rate** | One Holistic/FaceMesh inference per animation frame. This is where nearly all the CPU goes; 20–30fps is plenty for face tracking. **Defaults to 20** |
| **Render rate** | One full render per animation frame, up to the display's refresh. Capping to 20–30 roughly halves GPU time on a 60Hz screen. **Defaults to 20** — the low end of the era's own cadence; the cap is the look, not a concession |
| **Lite pose model** | Holistic `modelComplexity` 1. Dropping to 0 trades pose accuracy for a much cheaper network. **Not on the panel** — the arm retarget lives on landmark accuracy, so only the low-power preset reaches for it. See below |

Three of upstream's costs are not options here, because this fork targets PSX-era
models and nothing else:

| Removed | Why it is gone rather than switchable |
| --- | --- |
| **Realtime shadows** | Two shadow-casting lights at 2048×2048, so two extra full-scene depth passes every frame and ~33 MB of VRAM. The PS1 had no realtime shadows at all — it stamped a blob on the floor. `PSX.shadows()` returns `false`, and upstream's Shadow Strength / Shadow Blur sliders are hidden with it |
| **Eye aim** | `PSX.gaze()` replaces `lookAt.applyer.lookAt()` and does nothing. A PSX face keeps its eyes on the texture atlas: it blinks by swapping a cell, it does not swivel. Aiming eye bones at a solved pupil is wasted work that reads wrong |
| **Antialiasing** | `PSX.aa()` and `PSX.smaa()` both return `false`. The console had none, so neither MSAA nor the SMAA pass is a choice |
| **Texture filtering** | Always nearest-neighbour, no mipmaps, no anisotropy. The PS1 point-sampled; there was no bilinear filter to turn on |
| **Affine mapping** | Always on where a material has a uv varying to rescale. Turning it off would not be a preference, it would be a different console |
| **Upstream's replaced controls** | Pixelate, Outline, Water Animation, Light Cube Experiment, Light Colour, Light Position, Smile Detection, Enable Wink, Selfie / First Person Mode and **Call a friend** are hidden and pinned unconditionally — see below. An option to restore a control that costs performance or fights a PSX one would only be an option to make it worse |

Stack these with **Render scale** in the Effects tab: it now ships at `0.25x`,
which is a sixteenth of the pixels and the reason PSX mode looks right in the
first place — raise it only if a capture needs the extra resolution.

The Mediapipe model options are read once at startup, so those apply on reload;
the rate caps, the auto throttle and the GPU/CPU tracking toggle take effect
immediately.

**Low power preset** sets all of it in one click — it returns the render scale
and both rates to the shipped defaults (`0.25x`, 20fps, 20fps) and switches on
the lite pose model and auto throttle. Those are five controls across two tabs,
two of which need a reload, and nothing in the panel said which five.

On a Raspberry Pi, Chromium ships with half its GPU acceleration off, which no
setting in the page can fix. Launch it with:

```
chromium-browser --enable-gpu-rasterization --enable-zero-copy --ignore-gpu-blocklist
```

**One avatar.** The fork ships exactly one character —
`docs/vrm/Jeferson.vrm`, same-origin like everything else — and one default
background: chroma green, for keying the capture in OBS. Upstream's nine
sample characters are gone, and so are its sample image/panorama backgrounds
and its CDN sticker tiles, so nothing reaches for `yeemachine.github.io` any
more. Your own background images and front plates are uploads, not samples. A profile saved by an older
build can still hold one of those URLs in storage; at startup both stores are
revived through `PSX.bgFix` / `PSX.modelFix`, which rewrite an off-origin
selection to the shipped default in place — and persist the fix, so it happens
once per browser. Uploads (`data:` / `blob:` URLs) and saved colours always
pass through untouched.

**Nothing loads from a CDN.** Mediapipe's wasm, packed assets and pose models
came from jsdelivr on every cold load, and the three fonts and the icons from
`yeemachine.github.io` — tens of megabytes across a third-party network round
trip before the first frame. The service worker does not intercept cross-origin
requests, so none of it was ever cached, and the app could not start at all
without a working internet connection. All of it now lives in `docs/vendor/` and
is served from the same origin as the page, which also means the worker caches
it: the second load comes off disk, and an offline one works. On a Raspberry Pi
that round trip was the largest single cost of opening the page.

The icon font matters more than its size suggests. Kalicon's glyphs are selected
by the *name* of the icon — `<i class="kalicon">jellyfill</i>` — so a font that
does not arrive does not degrade to a fallback glyph, it spells `jellyfill`
across the menu. That is why it is `font-display: block` while the text face is
`swap`: blocking on a local file is milliseconds.

Google Tag Manager is gone too, along with the 26 remote iOS splash images and
the social-card artwork that still carried upstream's branding.

**Capturing this alongside OBS.** Everything above is paced off
`requestAnimationFrame`, and a browser stops handing those out when it decides
nobody is looking — a minimised window, or one Chrome has marked occluded because
OBS is full-screen over it. The avatar then freezes in the capture while the page
looks fine the moment you click back to it. Capture it as a **Browser source**,
which renders offscreen and is never occluded, or launch the browser with
`--disable-backgrounding-occluded-windows --disable-renderer-backgrounding` and
keep the window unminimised.

#### Beside OBS, mostly in fake mode

`tools\obs-chrome.cmd` (double-click) opens the app in a Chrome window of its
own, with its own profile so the flags always take: Chrome keeps drawing it
while other windows cover it, and does not throttle it as a background page.
It starts the local server if it is not running. Capture it with OBS **Window
Capture** (Windows 10+ capture method) and a chroma key on the green back.
The window opens at 720×720 - the canvas renders at a quarter resolution, so a
smaller window loses nothing; scale it up in OBS with Scale Filtering on
**Point** and it stays crisp. A Browser source would skip the chroma key, but
OBS's embedded browser has no reliable microphone and no screen capture, which
fake mode's mouth and reactions need.

Fake mode itself is cheap and gets cheaper where it can:

- **Silence renders at the pose clock.** Posed on twos, nothing in the picture
  changes between pose steps while nobody talks, so silence renders at 10 fps
  instead of 20 and the first sound brings the full rate back before the mouth
  opens. Measured: 10.3 renders a second silent, 20.5 talking.
- **The camera is read for 15 frames a second**, and the sensor is asked for
  15: fake mode only takes held head poses and expressions from it, never
  limbs, and the body and hand detectors do not run at all.
- The generated rig costs about half a millisecond per rendered frame.
- `PSX.perf()` shows what is capping each loop right now (`renderCap`,
  `fakeSilent`, `trackCap`).

On a machine also encoding a multistream, set OBS's own **process priority**
to *Above normal* (Settings → Advanced) so the encoder wins when everything
wants the CPU at once.

## Keeping the hooks alive

The PSX layer only runs because a call to it was written into 40 places in the
minified bundle. Those edits are invisible once committed and **do not survive
the bundle being regenerated** — and this project syncs with Glitch, so that
happens. When it does, `psx.js` still loads, still builds its panels, and
silently does nothing at all, because nothing calls it.

So the edits are not kept in anyone's memory:

```bash
node tools/patch.mjs           # apply; safe to re-run, applied patches are skipped
node tools/patch.mjs --check   # report status, exit 1 if any are missing
```

`tools/psx-patches.json` holds every call site as a find/replace pair. The tool
locates the bundle through `docs/index.html` rather than by name, so a rebuild
that changes the content hash still resolves, and it refuses to write if a call
site is missing or ambiguous rather than guessing.

From the running app, `PSX.verify()` in the console counts the call sites in
the bundle the browser actually loaded and names the missing ones. `PSX.dump()`
logs the resolved materials, UV binds and the last solved face.

### If psx.js does not load

Those 40 call sites are unguarded and on the hot path — the render loop, the
bone rig, the tracking loop. A 404 or a parse error in `psx.js` would mean a
`TypeError` per frame and a dead app. So `docs/index.html` defines
`window.PSX` inline first, with every hook returning exactly what the stock code
did inline; `psx.js` replaces it wholesale when it loads. If it never does, the
app runs as upstream instead of breaking.

Settings are validated on the way back out of `localStorage` for the same
reason: several of them reach WebGL directly, and a `pixelRatio` of `0` or a
`shadowSize` of `"large"` is a black screen with no way back but devtools.
Anything that does not fit its range or enum falls back to the default, and
**Reset PSX settings** clears the lot.

## Controls

The layer injects its own cards into the app's existing tabs, reusing their markup
and scoped class names, so they look native.

The first time the app opens it asks one question: **automatic acting** (fake
mode - asks for the microphone) or **webcam tracking** (asks for the webcam).
The answer is a click, so the permission prompt for the one it needs comes up
right there. **Show the first-run question again** under Advanced brings it back.

**Settings tab** opens on a choice between the two modes, **Acting** and
**Tracking**, and shows only what the chosen one uses - in acting mode the body,
arms, gains and wizards are generated or blocked, and in tracking mode the
acting controls do nothing. Each mode opens on a handful of controls; the rest
sits under one closed **Advanced** disclosure.

- **Acting** — *Input*: the microphone (the mouth), the webcam (optional; it directs the head, eyes and expressions), screen capture and screen light. *Acting*: Exaggeration, Scene (at the desk / standing), Motion (on twos, on threes, smooth). *Picture*: PS1 look, Zoom, zoom and shake on reactions
- **Tracking** — *Input*: microphone, webcam, screen capture and light, Track body. *Calibration*: Calibrate expressions, mouths, blink and motion, and the last check's verdict. *Picture*: PS1 look, Zoom
- **Language** — English or Portuguese (BR), under the basics in both modes
- **Advanced** — *Face*: trigger threshold, release margin, minimum hold, mouth gain and hold, preview cell, eyes shut at, the emotion thresholds and live readouts. *Body* (tracking): head / neck and torso gains, steadiness, responsiveness, the arm retarget's reach and anchors, arm sway, idle breathing, driven fingers, calibration cues; (acting) idle breathing. *Voice*: microphone device and sensitivity, and in tracking the mouth control. *Performance*: GPU tracking, auto throttle, run while hidden, the two rates, Low power preset. *Profile*: export, import, reset

**PS1 look** is one choice - Classic PS1 (the shipped defaults), Heavy retro,
Sharper - standing in for the five render controls, which stay under **Fine
tuning** in the **Effects tab** (Render scale, Vertex snapping, Snap grid,
Dither, Colour depth). A combination none of the looks matches reads as Custom.

The app's own Room tracking and Leg tracking card is hidden: a seated avatar
at a desk has nothing for either to do.

The camera framing is not a card: the orbit you drag records itself once the drag
settles, and the next page load puts the camera back where it was. Resetting the
PSX settings returns the framing to stock on the next load.

Press **H** to hide the whole HUD — the nav, the panels, the side buttons and
the camera preview — for a clean capture, and **H** again to bring it back. A
short on-screen note says so the first time. It is not saved: a page that came
back with no controls and no memory of why would look broken. The key is
ignored while typing in a field, and the calibration prompt still shows over a
hidden HUD.

There is no master switch on any of these. A gain whose default is the stock
value has nothing for one to turn off, and the things that genuinely are not
preferences — the arm retarget, the pose correction, the adaptive filter — are
rigs rather than settings and decide for themselves when they cannot run.
Anything the app reads only at startup — render scale, Mediapipe model options —
applies on reload, and the
card says so once you touch one. Everything else is live.

Settings persist in `localStorage` under the key `kf3d.psx`. **Export settings**
downloads that snapshot as JSON — every setting plus all three calibrations, the
recorded expression spans, the mouth prototypes and the motion gains.
**Import settings** loads it on another device or after a cache clear, and says
underneath which of the three calibrations the file actually carried: a file
exported before you ran one does not have it, and the one already loaded is kept
rather than wiped. Reload if the card says so
— render scale and Mediapipe options still apply on startup.

### Back: colours and images

The **Back** tab (upstream's Backgrounds) keeps the two presets a capture
actually wants — chroma green and transparent — plus the picker's saved
colours, and now the images that sit behind the avatar.

The app ships five colour presets and an iro picker, but the picker keeps
exactly one colour under `savedIro` — so there was nowhere to keep a second one
and no way to drop one you were done with.

**Save colour** puts the picker's current colour into the app's own uploaded-
background list, which means it shows up as a swatch in the tab's **Images**
row next to your uploaded images, applies when you click it there, is deleted
by the same button an uploaded image has, and is persisted with everything
else. Under the picker, clicking a saved swatch loads it back in to edit —
**Save colour** becomes **Update colour** and replaces that swatch rather than
adding a near-identical one — and **×** deletes it.

**Add image** uploads a picture behind the avatar — a pre-rendered scene, or a
chroma that is not green — through the app's own upload handler, so it persists
with everything else and survives a reload. The shipped **Back image** preset
(`docs/art/back.png`) is one click away; deleting an image falls back to
chroma green. Dropping an image file on the page while the Back tab is open
uploads it too.

### Front layer

The **Front** tab replaces upstream's Stickers: a PNG drawn over the avatar,
for foreground plates pre-rendered with the character left out — foliage, a
window frame, a desk. It covers the viewport and follows no motion; the point
is compositing in the capture, not pinning props to the person. It is a plain
element above the canvas, so it costs no render time.

Pick the shipped **Front image** preset (`docs/art/front.png`), upload your
own, or drop a PNG anywhere on the page. **Opacity** fades it into the scene,
**Show front** hides it without losing the selection, and **None** clears it.
The choice survives a reload, and so do uploaded images.

For OBS the plate needs a real alpha channel: an opaque PNG — including one
with a black background — covers the capture outright.

### Zoom

The magnifier button in the menu cluster — the slot the friend-call button kept
dark — opens a small card with a zoom slider, ± buttons and **Reset**. It
scales the whole composition: canvas and front layer by the same factor from
the centre, so a front plate, the back and the avatar keep their registration
at any magnification. This is not the free camera, which moved the character
alone and let a plate composite drift apart.

Below 100% the canvas stops covering the window; a colour back is mirrored
onto the page behind it so the ring is the same colour (the transparent preset
stays transparent), but the avatar itself still ends where the shot ends —
there is no scene outside the camera to reveal. 100% is the reset.

The setting persists like any other and hides with the HUD (**H**).

Deleting an uploaded background also got less exciting. The list is filtered by
`pano` before it is drawn, but the delete button reported the index it was drawn
at and spliced that out of the *unfiltered* list, so with one 3D upload sitting
ahead of your 2D ones every 2D delete removed the wrong background. It now walks
the same filter the renderer did.

## Calibrating a model

1. Load your `.vrm`, open **Settings**, turn on **PSX mode**, reload.
2. Use **Preview cell** to force each expression key in turn and confirm the atlas cell is right. If every expression lands on the wrong cell, toggle **Flip V axis**.
3. If the face chatters between two cells, raise **Release margin** or **Minimum hold**.
4. If quiet talking doesn't register, raise **Mouth gain**. If blinks miss or stick, run **Calibrate blink**, or nudge **Eyes shut at** while watching the readout.
5. For a material that will not switch, `PSX.dump()` in the console lists the resolved UV binds, the current cell, and the last solved `brow` / `smile` values with the emotion weights they produced.
6. For emotions, hit **Calibrate expressions** and follow the four prompts. Then pull each face and watch the card's live readout — the thresholds should already be roughly right, and **Angry at** / **Sorrow at** / **Smile at** trim them. If an expression stops your lip sync, that is what **Speech first** is for.

---

## Upstream: Kalidoface 3D — Face and Full-Body tracking for Vtubing on the web!

A sequal to **[Kalidoface](https://kalidoface.com)** which supports Live2D avatars, **[Kalidoface 3D](https://3d.kalidoface.com)** is a web app that brings support for 3D Vtuber avatars. It now features more dynamic camera angles, and even full-body tracking options using the latest Mediapipe human pose detection models. Add the web app to your homescreen to use it in standalone full screen or even use it in OBS as a browser object directly.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B75DIY1)

![Kalidoface Face Tracking](https://cdn.glitch.me/29e07830-2317-4b15-a044-135e73c7f840%2Fkalidoface-face-closeup.gif?v=1633451401758) ![Kalidoface Pose Demo](https://cdn.glitch.me/29e07830-2317-4b15-a044-135e73c7f840%2Fkalidoface-pose-dance.gif?v=1633453098775)

### Use your own VRM 3D models

Kalidoface 3D works with <b>VRM 3D models</b>. Just drag and drop your own .vrm files to add your Vtuber character. Might support other types of 3D human models if they're easy to implement.<br><br>Models are saved locally so you won't need to reupload them next visit!

![VRM file support](https://cdn.glitch.com/29e07830-2317-4b15-a044-135e73c7f840%2Fezgif-2-b312e89d3e07.gif?v=1626110793139)

### Call a friend

Share your <b>6 digit code</b> with a friend to start a private <b>voice call</b> using virtual avatars! Now updated with new selfie and first person camera modes.

![Peer to Peer chat](https://cdn.glitch.com/29e07830-2317-4b15-a044-135e73c7f840%2Fezgif-3-a2691d6ea927.gif?v=1626111894228)

### Upload custom background

Upload image backgrounds, or use the included <b>chroma key colors</b> for keying in special software such as OBS. You can also upload resizeable <b>gif stickers</b> to use as props for your videos/streams. Uploaded images are also saved locally for the next time you visit!

![Panorama Background](https://cdn.glitch.com/29e07830-2317-4b15-a044-135e73c7f840%2FIMG_1391.GIF?v=1626108547668)

### Add resizeable stickers

Add <b>image/gif</b> stickers that you can resize and use as props for videos or streaming.

![Chroma Keys](https://cdn.glitch.com/29e07830-2317-4b15-a044-135e73c7f840%2FIMG_1389.GIF?v=1626108547406)

All sample VRM models are not mine and credit should go to the creators on Vroid Hub.

### OBS Integration

To use Kalidoface directly in a Browser object in OBS, you need the `-use-fake-ui-for-media-stream` and `--allow-file-access-from-files` flags enabled. This is used to get access to the webcam and to allow custom This can be done through a terminal/command prompt. Below is a sample to get it running on mac. Just add the 2 prompts right after the path to your OBS application.

```
/Applications/OBS.app/Contents/MacOS/OBS -use-fake-ui-for-media-stream --allow-file-access-from-files
```

### Standalone Tracking Library

Interested in making your own Vtuber app? **[Kalidoface](https://github.com/yeemachine/kalidokit)** is a JS library that solves for face, full body, and hand tracking.

<a href="https://github.com/yeemachine/kalidokit"><img src="https://github.com/yeemachine/kalidokit/blob/main/docs/kalidokit_glitch.gif?raw=true" alt="Kalidokit Template" width="100%"/></a>
