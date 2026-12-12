import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { once } from 'node:events';
import { createSiteServer } from './serve.mjs';
import { runtime } from './test-support.mjs';

const cal = { browRest: 0, browDown: -0.1, browUp: 0.1, smileRest: 0, smileMax: 1 };
const r = runtime({ cal });
const original = r.cfg.cal;
r.setRun();
const report = r.psx.importSettings({ pixelRatio: 0.5, cal: { broken: true } });
assert.equal(r.cfg.cal, original, 'a rejected import preserves the working calibration');
assert.equal(r.cfg.pixelRatio, 0.5, 'valid fields of the same import still apply');
assert.equal(r.getRun(), null, 'an old wizard must not overwrite imported settings later');
assert.ok(report.includes('unusable'));
const poisoned = runtime(JSON.parse('{"__proto__":{"polluted":true},"constructor":null,"fingers":"all"}'));
assert.equal(poisoned.cfg.polluted, undefined, 'saved settings cannot replace the configuration prototype');
assert.equal(typeof poisoned.cfg.constructor, 'function');
r.frame([], [], { Right: [{}] });
r.psx.hands({ Right: null, Left: null }, null);
assert.equal(r.getPose(), null, 'loss of the image pose clears stale arm tracking');
let disposed = 0;
const model = { dispose() { disposed++; return 7; } };
r.psx.onModel(model, { parser: { json: {} } });
assert.equal(r.modelCount(), 1);
assert.equal(model.dispose(), 7, 'the original dispose method still runs and returns its result');
assert.equal(disposed, 1);
assert.equal(r.modelCount(), 0, 'disposed models must leave the PSX registry');
assert.equal(model.__psxGltf, null, 'the retained glTF document is released');
const incomplete = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }));
incomplete[23] = null;
r.psx.pose(incomplete, null, null);
assert.equal(r.getPose(), null, 'an incomplete torso is rejected before bone math runs');
assert.equal(r.cfg.armIK, true, 'a bad tracking packet must not disable the retarget');

// Fake mode: no camera frames, so the generator owns the rig and writes where
// the tracker would. The hips are pre-seeded on the bundle's own target so its
// dt-scaled lerp cannot run away on a slow frame (it flung the avatar to
// y=950000 in a hidden tab), and the wizards refuse generated data.
{
  const f = runtime({ fake: true });
  const hips = { position: { y: 950000 } };
  const user = {
    detected: false,
    model: { humanoid: { getBoneNode: n => (n === 'hips' ? hips : null),
      restPose: { hips: { position: [0, 0.72, 0] } } } },
    tracking: {
      Face: { eye: { l: 1, r: 1 }, mouth: { x: 0, y: 0, shape: { A: 0, E: 0, I: 0, O: 0, U: 0 } },
        head: { x: 0, y: 0, z: 0 }, brow: 0, pupil: { x: 0, y: 0 } },
      Pose: { enable: false, Spine: { x: 0, y: 0, z: 0 }, RightUpperLeg: { z: 0.4 },
        LeftUpperLeg: { z: 0 }, Hips: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 } } }
    }
  };
  f.psx.idle(user, 'friend');
  assert.equal(user.detected, false, 'only the user avatar is generated');
  f.psx.idle(user, 'user');
  assert.equal(user.detected, true, 'fake mode marks the avatar as tracked');
  assert.equal(user.tracking.Pose.enable, true, 'the arm rig runs so the generated arms are written');
  assert.ok(Math.abs(hips.position.y - 0.72) < 0.05, 'the hips start on their target, not where a runaway lerp left them');
  assert.equal(user.tracking.Pose.RightUpperLeg.z, 0, 'stale leg tracking cannot switch the hips branch');
  assert.ok(Number.isFinite(user.tracking.Face.head.x) && user.tracking.Face.eye.l === 1);
  f.psx.calibrateMotion();
  assert.equal(f.getRun(), null, 'a wizard never records the generator');
  f.cfg.fake = false;
  f.psx.idle(user, 'user');
  assert.equal(user.detected, false, 'switching off releases the rig');
  assert.equal(user.tracking.Pose.enable, false, 'and restores the pose flag it borrowed');
}

// Fake mode with the camera on: the tracked head directs, it does not puppet.
// Tremble inside the band never reaches the avatar, a decided turn snaps to
// a wider pose and holds, and neither the body nor the hand detector runs.
{
  let clock = 1000;
  const f = runtime({ fake: true, fakeStyle: 0.6, headGain: 1 },
    { window: { performance: { now: () => clock } } });
  const user = {
    detected: true,
    model: null,
    tracking: {
      Face: { detected: true, eye: { l: 1, r: 1 }, mouth: { x: 0, y: 0, shape: { A: 0, E: 0, I: 0, O: 0, U: 0 } },
        head: { x: 0, y: 0, z: 0 }, brow: 0, pupil: { x: 0, y: 0 } },
      Pose: { enable: false, Spine: { x: 0, y: 0, z: 0 }, Hips: { rotation: { x: 0, y: 0, z: 0 } } }
    }
  };
  const H = user.tracking.Face.head;
  const run = (secs, y) => {
    const ys = [];
    for (let i = 0; i < secs * 30; i++) {
      clock += 33;
      f.psx.frameGate({ currentTime: clock / 1000 }, 0);
      H.x = 0.01 * Math.sin(i * 2.1); H.y = y + 0.015 * Math.sin(i * 1.7); H.z = 0;
      f.psx.idle(user, 'user');
      // where the face points: the neck plus the twist the torso carries
      ys.push(H.y + user.tracking.Pose.Spine.y * 0.6);
    }
    return ys;
  };
  run(2, 0);
  assert.equal(f.psx.fake().directed, true, 'a live camera directs the fake head');
  const still = run(2, 0);
  const spread = Math.max(...still) - Math.min(...still);
  assert.ok(spread < 0.02, `tremble inside the band does not reach the avatar (${spread})`);
  const turned = run(1.5, 0.3);
  const end = turned[turned.length - 1];
  assert.ok(Math.abs(end - 0.3) < 0.04, `the face turns as far as the person did, not further (${end})`);
  assert.ok(f.psx.fake().snaps >= 1, 'the turn was taken as a snap');
  assert.equal(user.tracking.Face.eye.l, 1, 'the tracked eyes are left alone');
  // Talking with a still head still performs: phrases throw the body into
  // new poses while the face keeps the person's angle (the mouth stands in
  // for the microphone here).
  const M = user.tracking.Face.mouth;
  const talking = [];
  for (let i = 0; i < 120; i++) {
    clock += 33;
    f.psx.frameGate({ currentTime: clock / 1000 }, 0);
    H.x = 0; H.y = 0.3; H.z = 0;
    // syllables at ~4 Hz, a pause every second and a half
    M.y = (i % 45) < 30 && (i % 8) < 4 ? 0.5 : 0;
    f.psx.idle(user, 'user');
    const S = user.tracking.Pose.Spine;
    talking.push([S.y, S.z, H.x]);
  }
  assert.ok(f.psx.fake().accents >= 2, `speech throws accent poses (${f.psx.fake().accents})`);
  const tSpread = Math.max(...[0, 1, 2].map(k => {
    const v = talking.map(a => a[k]); return Math.max(...v) - Math.min(...v);
  }));
  assert.ok(tSpread > 0.05, `a still head performs while talking (${tSpread})`);
  M.y = 0;
  clock += 2000;
  f.psx.idle(user, 'user');
  assert.equal(f.psx.fake().directed, false, 'with the camera gone the head is generated again');
  assert.equal(user.detected, true, 'and the avatar stays driven');
}

// Fake mode's acting: ordinary speech throws head poses but never the big
// reaction; a run of loud syllables - a laugh - does, and the head leads it.
{
  let clock = 1000;
  const f = runtime({ fake: true, fakeStyle: 0.6, headGain: 1 },
    { window: { performance: { now: () => clock } } });
  const user = {
    detected: false,
    model: null,
    tracking: {
      Face: { detected: false, eye: { l: 1, r: 1 }, mouth: { x: 0, y: 0, shape: { A: 0, E: 0, I: 0, O: 0, U: 0 } },
        head: { x: 0, y: 0, z: 0 }, brow: 0, pupil: { x: 0, y: 0 } },
      Pose: { enable: false, Spine: { x: 0, y: 0, z: 0 }, Hips: { rotation: { x: 0, y: 0, z: 0 } } }
    }
  };
  let voice = () => 0;
  f.psx.fakeVoice(t => voice(t));
  const run = (secs) => {
    for (let i = 0; i < secs * 30; i++) { clock += 33; f.psx.idle(user, 'user'); }
  };
  // ~4 syllables a second at an even level, a breath every two seconds
  voice = t => ((t % 2) < 1.6 && (t * 4) % 1 < 0.55 ? 0.6 : 0.02);
  run(12);
  const talk = f.psx.fake();
  assert.ok(talk.accents >= 8, `speech throws head poses (${talk.accents})`);
  assert.equal(talk.bursts, 0, 'even speech is not taken for a laugh');
  voice = t => ((t * 5) % 1 < 0.5 ? 0.95 : 0.02);
  run(2);
  assert.ok(f.psx.fake().bursts >= 1, 'a run of loud syllables is a laugh');
  voice = () => 0;
  run(2);
  assert.ok(f.psx.fake().pant > 0.3, `a laugh leaves the breath heavy (${f.psx.fake().pant})`);
  // a bang on the screen: a startle, and the face takes it, then lets go
  const before = f.psx.fake().startles;
  f.psx.screenJolt(1);
  run(0.1);
  assert.equal(f.psx.fake().startles, before + 1, 'a jolt from the screen is a startle');
  assert.equal(f.psx.fake().take, 'shock', 'the face takes the startle');
  assert.ok(f.psx.fake().shrug > 0.05, `the shoulders jump with it (${f.psx.fake().shrug})`);
  run(1.5);
  assert.equal(f.psx.fake().take, null, 'and lets go of it');
  // watching: silent while the screen plays leans in
  f.psx.screenSim(0.5, 0.5, 0.5, true);
  run(5);
  assert.ok(f.psx.fake().watch > 0.8, `silent while the screen plays is watching (${f.psx.fake().watch})`);
  f.psx.screenSim(null);
  // posed on twos: at 30 fps against a 10 fps pose clock, the head the rig
  // sees changes on about a third of the frames and holds on the rest
  voice = t => ((t % 2) < 1.6 && (t * 4) % 1 < 0.55 ? 0.6 : 0.02);
  let changes = 0, prev = null;
  for (let i = 0; i < 90; i++) {
    clock += 33; f.psx.idle(user, 'user');
    const H = user.tracking.Face.head, k = H.x + ',' + H.y + ',' + H.z;
    if (k !== prev) changes++;
    prev = k;
  }
  assert.ok(changes >= 25 && changes <= 35, `the pose is held between steps (${changes} of 90)`);
  // the mouth flaps on the syllables, not once per phrase: an atlas cell is
  // shut or open, and a level held over the bar for a whole phrase showed one
  // open mouth from the first syllable to the last
  const vals = {};
  const vrm = { blendShapeProxy: { setValue(k, v) { vals[k] = v; }, getValue: k => vals[k] || 0 } };
  const rig = { mouth: { x: 0, y: 0, shape: {} }, head: { x: 0, y: 0, z: 0 }, brow: 0, eye: { l: 1, r: 1 } };
  voice = t => ((t % 2) < 1.6 ? ((t * 4) % 1 < 0.7 ? 0.5 + 0.4 * Math.sin(t * 9) ** 2 : 0.12) : 0);
  let opens = 0, wasOpen = false;
  for (let i = 0; i < 120; i++) {
    clock += 33; f.psx.idle(user, 'user'); f.psx.face(vrm, rig);
    const open = f.psx.fake().mouth.w > 0.18;
    if (open && !wasOpen) opens++;
    wasOpen = open;
  }
  assert.ok(opens >= 12, `the mouth opens on each syllable (${opens} in 4 s of ~13)`);
  f.psx.fakeVoice(null);
}

// The screen light is the colour of what moves: a video in a window on a still
// desktop lights the character in the video's colours, not the desktop's.
{
  const f = runtime({ screenLight: 0.6 });
  let frame = 0;
  const W = 32, H = 18;
  f.scr.state = 'active';
  f.scr.video = { readyState: 4 };
  f.scr.cx = { drawImage() {}, getImageData() {
    const data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      // teal desktop, a 10x6 window in one corner playing red and blue scenes
      const win = x >= 2 && x < 12 && y >= 2 && y < 8;
      const red = Math.floor(frame / 3) % 2 === 0;
      const c = win ? (red ? [230, 40, 30] : [30, 60, 230]) : [0, 128, 128];
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    }
    return { data };
  } };
  let t = 0, reds = [], blues = [];
  for (; frame < 60; frame++) {
    t += 0.11; f.screenSample(t);
    const c = f.scr.col;
    if (frame > 12) (Math.floor(frame / 3) % 2 === 0 ? reds : blues).push(c.r - c.b);
  }
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(f.scr.live >= 20, `the playing window is found (${f.scr.live} live cells)`);
  assert.ok(avg(reds) - avg(blues) > 0.35,
    `a windowed video colours the light (red scene ${avg(reds).toFixed(2)} vs blue ${avg(blues).toFixed(2)})`);
}

const html = fs.readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
const stubSource = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => m[1]).find(s => s.includes('window.PSX ='));
const stubWindow = {};
vm.runInNewContext(stubSource, { window: stubWindow });
const bundleName = html.match(/type="module"[^>]+src="\.\/([^\"]+)"/)[1];
const bundle = fs.readFileSync(new URL('../docs/' + bundleName, import.meta.url), 'utf8');
for (const [hook, count] of Object.entries(r.expected)) {
  assert.equal(typeof stubWindow.PSX[hook], 'function', `fallback stub covers ${hook}`);
  assert.equal(typeof r.psx[hook], 'function', `live API covers ${hook}`);
  assert.equal((bundle.match(new RegExp('window\\.PSX\\.' + hook + '\\b', 'g')) || []).length,
    count, `bundle call-site count for ${hook}`);
}

const workerSource = fs.readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8');
const scope = 'https://example.test/kalidoface/';
const prefix = 'kalidoface-psx:' + scope + ':';
const current = prefix + 'v2';
const stored = new Map(), deleted = [], handlers = {}, shellFiles = [];
let online = true, responseStatus = 200, writeFinished = false;
let completeWrite;
const cache = {
  addAll: async urls => { shellFiles.push(...urls); },
  match: async req => stored.get(req.url),
  put: async (req, res) => {
    await new Promise(resolve => { completeWrite = resolve; });
    stored.set(req.url, res); writeFinished = true;
  }
};
vm.runInNewContext(workerSource, {
  URL, console,
  self: { registration: { scope }, location: { origin: 'https://example.test' },
    addEventListener: (name, fn) => { handlers[name] = fn; },
    skipWaiting() {}, clients: { claim: async () => {} } },
  caches: {
    keys: async () => [prefix + 'v1', current, 'unrelated-app', 'psx-v1'],
    delete: async name => { deleted.push(name); },
    open: async name => { assert.equal(name, current); return cache; }
  },
  fetch: async url => {
    if (!online) throw new Error('offline');
    return { ok: responseStatus === 200, status: responseStatus, type: 'basic',
      text: async () => String(url).endsWith('global.css') ? 'src:url("./vendor/font/font.woff")'
        : '<script src="./psx.js"></script><script src="./assets/index.hash.js"></script><img src="https://external.test/x.png">',
      clone() { return { cached: true }; } };
  }
});
let installation;
handlers.install({ waitUntil: p => { installation = p; } });
await installation;
assert.ok(shellFiles.includes(scope + 'assets/index.hash.js'));
assert.ok(shellFiles.includes(scope + 'vendor/font/font.woff'));
assert.ok(shellFiles.every(url => url.startsWith(scope)), 'first-visit precache stays inside this installation');
let activation;
handlers.activate({ waitUntil: p => { activation = p; } });
await activation;
assert.deepEqual(deleted, [prefix + 'v1'], 'activation must not delete another app cache');
function event(url, range = false) {
  return { request: { url, method: 'GET', headers: { has: () => range } },
    respondWith(p) { this.response = p; }, waitUntil(p) { this.lifetime = p; } };
}
for (const url of ['https://example.test.evil/kalidoface/a', 'https://example.test/another-app/a']) {
  const e = event(url); handlers.fetch(e); assert.equal(e.response, undefined);
}
const range = event(scope + 'video.mp4', true); handlers.fetch(range);
assert.equal(range.response, undefined, 'range requests are not stored as complete files');
const request = event(scope + 'psx.js'); handlers.fetch(request);
assert.equal((await request.response).status, 200);
assert.equal(writeFinished, false, 'network response must not wait for the disk');
assert.ok(request.lifetime, 'cache writes must extend the worker lifetime');
completeWrite(); await request.lifetime;
assert.equal(writeFinished, true);
online = false;
const offline = event(scope + 'psx.js'); handlers.fetch(offline);
assert.equal((await offline.response).cached, true);
await offline.lifetime;
online = true; responseStatus = 503;
const unavailable = event(scope + 'psx.js'); handlers.fetch(unavailable);
assert.equal((await unavailable.response).cached, true, 'a temporary server error can use the saved app');
await unavailable.lifetime;

const server = createSiteServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${server.address().port}`;
try {
  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.ok((await page.text()).includes('./psx.js'));
  const script = await fetch(base + '/psx.js', { method: 'HEAD' });
  assert.equal(script.status, 200); assert.match(script.headers.get('content-type'), /javascript/);
  assert.equal(await script.text(), '');
  const wasm = await fetch(base + '/vendor/mediapipe/holistic/holistic_solution_wasm_bin.wasm', { method: 'HEAD' });
  assert.equal(wasm.headers.get('content-type'), 'application/wasm');
  assert.equal((await fetch(base + '/package.json')).status, 404);
  assert.equal((await fetch(base + '/%2e%2e%5cpackage.json')).status, 400);
  assert.equal((await fetch(base + '/%00')).status, 400);
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
} finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
console.log('System regressions passed: import preservation, wizard cancellation, settings isolation, tracking loss, fake mode, offline cache, static HTTP server.');
