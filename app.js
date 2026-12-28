import { classifyGesture, palmCenter, scrollVelocity, smooth, HoldToggle, SwipeDetector, HAND_CONNECTIONS } from './gesture.js';

const $ = (s) => document.querySelector(s);
const stage = $('#stage'), statusEl = $('#status');
const state = {
  lang: localStorage.getItem('gestura-lang') || 'en',
  locked: false, velocity: 0, targetVelocity: 0,
  centreY: 0.5, lastPalmY: null, pinchY: null, gesture: 'none',
  camOn: false, demoOn: false, pose: 'palm', demoY: 0.5, demoX: 0.5,
  fps: 0, lastInfer: 0, raf: 0, stream: null, landmarker: null, lastVideoTime: -1,
};
const fistHold = new HoldToggle(600, 1400);
const swipe = new SwipeDetector(0.13, 900);

const I18N = {
  en: { tagline:'AI AIR SCROLLING', eyebrow:'✋ NO MOUSE · NO TOUCH · JUST AIR',
    h1:'Scroll with<br>your <em>hand</em>,<br>in the air.',
    lede:'Gestura watches your hand through your camera and turns gestures into scrolling. The AI runs entirely on your device — camera frames are never uploaded, stored, or sent anywhere.',
    startCam:'▶ Start camera', startDemo:'Try without camera', statusIdle:'Camera is off. Nothing is being recorded.',
    gPalm:'Open palm', gPalmD:'Move up / down to scroll. Further from centre = faster.',
    gPinch:'Pinch & hold', gPinchD:'Grab the page and drag it, like holding paper.',
    gFist:'Fist · hold', gFistD:'Lock / unlock scrolling so you can rest your hand.',
    gPeace:'Two fingers', gPeaceD:'Swipe up / down to jump to the next / previous section.',
    controls:'Controls & calibration', sensitivity:'Sensitivity', speed:'Scroll speed',
    invert:'Invert direction', mirror:'Mirror camera', quality:'Quality (old laptops: Lite)',
    qLite:'Lite · 320×240 · fastest', qBal:'Balanced · 640×480', calibrate:'◎ Calibrate centre',
    calibHint:'Hold your open palm where it feels natural, then tap Calibrate. That spot becomes “stop”.',
    mRead:'📖 Reading', mSlides:'🖥 Slides', mGallery:'🖼 Gallery', locked:'🔒 LOCKED',
    demoTitle:'Virtual hand demo', demoHint:'Move your mouse / finger in the pad = your hand. Pick a pose:',
    stop:'Stop', foot1:'Built by',
    foot2:'Privacy: hand tracking runs on your device with MediaPipe. No frames, images, or data are uploaded. Keyboard: ↑ ↓ scroll · PgUp/PgDn sections · L lock.',
    loading:'Loading AI hand model (free, ~8 MB, first time only)…', askCam:'Asking for camera permission…',
    camLive:'Camera live — show an open palm and move it up or down. ✋',
    noHand:'Camera live — no hand seen yet. Bring your hand into frame.',
    denied:'Camera permission was denied. You can still use “Try without camera”, or allow camera in your browser settings and retry.',
    noCam:'No camera found on this device. The virtual-hand demo below works fully without one.',
    modelFail:'The AI model could not load (network?). Check your connection and tap Start camera to retry — or use the demo.',
    demoLive:'Demo mode: your mouse/finger is the hand. This is a simulation, not AI detection.',
    calibDone:'Calibrated ✓ That hand position is now “stop”.', calibNeed:'Start the camera or demo and show a palm first, then calibrate.',
    lockOn:'🔒 Locked — fist-hold again to unlock.', lockOff:'🔓 Unlocked — palm to scroll.' },
  bn: { tagline:'AI এয়ার স্ক্রলিং', eyebrow:'✋ মাউস নেই · ছোঁয়া নেই · শুধু বাতাসে হাত',
    h1:'বাতাসে <em>হাত</em><br>নাড়িয়েই<br>scroll করো।',
    lede:'Gestura ক্যামেরা দিয়ে তোমার হাত দেখে ইশারাকে scrolling-এ বদলে দেয়। AI পুরোটাই তোমার device-এ চলে — ক্যামেরার ছবি কোথাও upload, save বা পাঠানো হয় না।',
    startCam:'▶ ক্যামেরা চালু করো', startDemo:'ক্যামেরা ছাড়া try করো', statusIdle:'ক্যামেরা বন্ধ আছে। কিছুই record হচ্ছে না।',
    gPalm:'খোলা তালু', gPalmD:'উপরে / নিচে নাড়ালে scroll হবে। centre থেকে যত দূরে, তত দ্রুত।',
    gPinch:'Pinch ধরে রাখো', gPinchD:'পেজটা ধরে টানো, যেন কাগজ ধরে আছো।',
    gFist:'মুঠো · ধরে রাখো', gFistD:'scroll lock / unlock করো, যাতে হাত বিশ্রাম পায়।',
    gPeace:'দুই আঙুল', gPeaceD:'উপরে / নিচে swipe করলে পরের / আগের section-এ যাবে।',
    controls:'Controls ও calibration', sensitivity:'Sensitivity', speed:'Scroll-এর গতি',
    invert:'দিক উল্টে দাও', mirror:'ক্যামেরা mirror', quality:'Quality (পুরনো laptop: Lite)',
    qLite:'Lite · 320×240 · সবচেয়ে দ্রুত', qBal:'Balanced · 640×480', calibrate:'◎ Centre calibrate করো',
    calibHint:'খোলা তালু যেখানে স্বস্তি লাগে সেখানে ধরো, তারপর Calibrate চাপো। ওই জায়গাটাই হবে “থামো”।',
    mRead:'📖 পড়া', mSlides:'🖥 Slides', mGallery:'🖼 Gallery', locked:'🔒 LOCKED',
    demoTitle:'Virtual hand demo', demoHint:'Pad-এর ভিতরে mouse / আঙুল নাড়াও = তোমার হাত। Pose বেছে নাও:',
    stop:'বন্ধ', foot1:'বানিয়েছে',
    foot2:'Privacy: hand tracking তোমার device-এই MediaPipe দিয়ে চলে। কোনো ছবি বা data upload হয় না। Keyboard: ↑ ↓ scroll · PgUp/PgDn section · L lock।',
    loading:'AI hand model load হচ্ছে (free, ~8 MB, শুধু প্রথমবার)…', askCam:'ক্যামেরার অনুমতি চাওয়া হচ্ছে…',
    camLive:'ক্যামেরা চলছে — খোলা তালু দেখিয়ে উপরে-নিচে নাড়াও। ✋',
    noHand:'ক্যামেরা চলছে — এখনো হাত দেখা যাচ্ছে না। হাতটা frame-এর ভিতরে আনো।',
    denied:'ক্যামেরার অনুমতি দেওয়া হয়নি। “ক্যামেরা ছাড়া try করো” ব্যবহার করতে পারো, অথবা browser settings-এ অনুমতি দিয়ে আবার চেষ্টা করো।',
    noCam:'এই device-এ ক্যামেরা পাওয়া যায়নি। নিচের virtual-hand demo ক্যামেরা ছাড়াই পুরো কাজ করে।',
    modelFail:'AI model load হয়নি (network?)। Connection দেখে আবার Start camera চাপো — অথবা demo ব্যবহার করো।',
    demoLive:'Demo mode: তোমার mouse/আঙুলই হাত। এটা simulation, AI detection নয়।',
    calibDone:'Calibrate হয়ে গেছে ✓ ওই হাতের অবস্থান এখন “থামো”।', calibNeed:'আগে ক্যামেরা বা demo চালু করে তালু দেখাও, তারপর calibrate করো।',
    lockOn:'🔒 Locked — unlock করতে আবার মুঠো ধরে রাখো।', lockOff:'🔓 Unlocked — তালু দিয়ে scroll করো।' },
};
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
function setStatus(key, isErr = false) { statusEl.textContent = t(key); statusEl.classList.toggle('err', isErr); }
function applyLang() {
  document.documentElement.lang = state.lang === 'bn' ? 'bn' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $('#langBtn').textContent = state.lang === 'bn' ? 'English' : 'বাংলা';
  localStorage.setItem('gestura-lang', state.lang);
}
$('#langBtn').onclick = () => { state.lang = state.lang === 'bn' ? 'en' : 'bn'; applyLang(); };
const savedTheme = localStorage.getItem('gestura-theme');
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
$('#themeBtn').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next; localStorage.setItem('gestura-theme', next);
  $('#themeBtn').textContent = next === 'dark' ? '☀' : '☾';
};
if (document.documentElement.dataset.theme === 'light') $('#themeBtn').textContent = '☾';

// Gallery cards (original gradients, no external images)
const hues = [[160,'Air'],[265,'Gesture'],[12,'Motion'],[45,'Light'],[200,'Vision'],[320,'Touchless'],[95,'Calm'],[230,'Browser AI'],[180,'Privacy'],[285,'Present'],[25,'Read'],[140,'Access']];
$('#gallery').innerHTML = hues.map(([h, name], i) =>
  `<div class="card" style="background:linear-gradient(150deg,hsl(${h} 80% 55%),hsl(${(h+70)%360} 85% 38%))"><small>0${i+1} / GESTURA</small>${name}</div>`).join('');

// Modes
document.querySelectorAll('.modes button').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.modes button').forEach((b) => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', b === btn); });
    document.querySelectorAll('.mode-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== btn.dataset.mode));
    stage.scrollTop = 0;
  };
});
function sections() {
  const pane = document.querySelector('.mode-pane:not(.hidden)');
  const kids = pane.querySelectorAll('.slide, .read h2, .read h3, .card');
  const sr = stage.getBoundingClientRect();
  return [...kids].map((el) => el.getBoundingClientRect().top - sr.top + stage.scrollTop - 4);
}
function jumpSection(dir) { // dir +1 next, -1 previous
  const tops = sections(); const cur = stage.scrollTop;
  const target = dir > 0 ? tops.find((y) => y > cur + 40) : [...tops].reverse().find((y) => y < cur - 40);
  stage.scrollTo({ top: target ?? (dir > 0 ? stage.scrollHeight : 0), behavior: 'smooth' });
}

// Controls
const ctl = { sensitivity: 1, speed: 2600, invert: false };
$('#sensitivity').oninput = (e) => { ctl.sensitivity = +e.target.value; $('#sensitivityV').textContent = ctl.sensitivity.toFixed(1) + '×'; };
$('#speed').oninput = (e) => { ctl.speed = +e.target.value; $('#speedV').textContent = ctl.speed; };
$('#invert').onchange = (e) => { ctl.invert = e.target.checked; };
$('#mirror').onchange = (e) => { $('#camHud').classList.toggle('mirror', e.target.checked); };
$('#calibrate').onclick = () => {
  if (state.lastPalmY === null) { setStatus('calibNeed', true); return; }
  state.centreY = state.lastPalmY; setStatus('calibDone');
};

function setGesture(g) {
  if (state.gesture === g) return;
  state.gesture = g;
  $('#gestureLabel').textContent = g === 'none' ? '—' : g;
  $('#camGesture').textContent = g === 'none' ? '—' : g;
  document.querySelectorAll('#gestureCards article').forEach((a) => a.classList.toggle('active', a.dataset.g === g));
}
function setLocked(v) {
  state.locked = v; state.targetVelocity = 0;
  $('#lockBadge').classList.toggle('hidden', !v);
  setStatus(v ? 'lockOn' : 'lockOff');
}

// Core: one hand observation -> scrolling. Shared by camera + demo.
function handleHand(gesture, palmY, now) {
  setGesture(gesture);
  state.lastPalmY = palmY;
  $('#holdRing').style.setProperty('--p', fistHold.progress(now));
  if (fistHold.update(gesture === 'fist', now)) setLocked(!state.locked);
  if (state.locked) { state.targetVelocity = 0; state.pinchY = null; return; }
  if (gesture === 'palm') {
    state.targetVelocity = scrollVelocity(state.centreY - palmY, ctl);
    state.pinchY = null; swipe.reset();
  } else if (gesture === 'pinch') {
    state.targetVelocity = 0;
    if (state.pinchY !== null) stage.scrollTop += (state.pinchY - palmY) * stage.clientHeight * 1.6 * (ctl.invert ? -1 : 1);
    state.pinchY = palmY;
  } else if (gesture === 'peace') {
    state.targetVelocity = 0; state.pinchY = null;
    const dir = swipe.update(palmY, now);
    if (dir !== 0) jumpSection(dir < 0 ? 1 : -1); // swipe up = next
  } else { state.targetVelocity = 0; state.pinchY = null; if (gesture !== 'fist') swipe.reset(); }
}

// Smooth scroll loop (rAF, delta-time based)
let lastT = performance.now();
function loop(now) {
  const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
  state.velocity = smooth(state.velocity, state.targetVelocity, 0.18);
  if (Math.abs(state.velocity) > 4) stage.scrollTop += state.velocity * dt;
  const pct = Math.max(-1, Math.min(1, state.velocity / ctl.speed));
  const fill = $('#velFill');
  fill.style.width = Math.abs(pct) * 50 + '%';
  fill.style.left = pct >= 0 ? '50%' : (50 - Math.abs(pct) * 50) + '%';
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Keyboard fallback
stage.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { stage.scrollBy({ top: 140, behavior: 'smooth' }); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { stage.scrollBy({ top: -140, behavior: 'smooth' }); e.preventDefault(); }
  else if (e.key === 'PageDown') { jumpSection(1); e.preventDefault(); }
  else if (e.key === 'PageUp') { jumpSection(-1); e.preventDefault(); }
  else if (e.key.toLowerCase() === 'l') setLocked(!state.locked);
});

// ---- Demo (virtual hand) ----
const demoPad = $('#demoPad'), demoCanvas = $('#demoCanvas'), dctx = demoCanvas.getContext('2d');
function drawDemoHand() {
  const w = demoCanvas.width, h = demoCanvas.height;
  dctx.clearRect(0, 0, w, h);
  dctx.strokeStyle = '#ffffff33'; dctx.setLineDash([6, 6]);
  dctx.beginPath(); dctx.moveTo(0, state.centreY * h); dctx.lineTo(w, state.centreY * h); dctx.stroke(); dctx.setLineDash([]);
  const x = state.demoX * w, y = state.demoY * h;
  dctx.strokeStyle = '#5ff2c0'; dctx.fillStyle = '#ffd166'; dctx.lineWidth = 3;
  const fingers = { palm: 4, pinch: 2, fist: 0, peace: 2 }[state.pose] ?? 4;
  for (let i = 0; i < 4; i++) {
    const fx = x - 36 + i * 24, len = i < fingers ? 64 : 22;
    dctx.beginPath(); dctx.moveTo(fx, y); dctx.lineTo(fx, y - len); dctx.stroke();
    dctx.beginPath(); dctx.arc(fx, y - len, 6, 0, 7); dctx.fill();
  }
  dctx.beginPath(); dctx.arc(x, y + 16, 26, 0, 7); dctx.stroke();
  dctx.fillStyle = '#5ff2c0'; dctx.font = 'bold 15px system-ui';
  dctx.fillText(state.pose.toUpperCase() + (state.locked ? ' · LOCKED' : ''), 14, 26);
}
function demoTick(now) {
  if (!state.demoOn) return;
  handleHand(state.pose, state.demoY, now);
  state.fps = 60; $('#fps').textContent = 'demo';
  drawDemoHand();
  requestAnimationFrame(demoTick);
}
function setDemo(on) {
  state.demoOn = on;
  demoPad.classList.toggle('hidden', !on);
  if (on) { setStatus('demoLive'); requestAnimationFrame(demoTick); demoPad.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  else { setGesture('none'); state.targetVelocity = 0; }
}
$('#startDemo').onclick = () => setDemo(!state.demoOn);
document.querySelectorAll('.pose-row button').forEach((b) => {
  b.onclick = () => { state.pose = b.dataset.pose; document.querySelectorAll('.pose-row button').forEach((x) => x.classList.toggle('on', x === b)); };
});
function demoMove(e) {
  const r = demoCanvas.getBoundingClientRect();
  const p = e.touches ? e.touches[0] : e;
  state.demoX = Math.min(1, Math.max(0, (p.clientX - r.left) / r.width));
  state.demoY = Math.min(1, Math.max(0, (p.clientY - r.top) / r.height));
}
demoCanvas.addEventListener('pointermove', demoMove);
demoCanvas.addEventListener('pointerdown', demoMove);

// ---- Camera + MediaPipe HandLandmarker (free CDN, no key) ----
const video = $('#video'), overlay = $('#overlay'), octx = overlay.getContext('2d');
async function loadModel() {
  if (state.landmarker) return state.landmarker;
  let vision = null, lastErr = null;
  for (const base of ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',
                      'https://unpkg.com/@mediapipe/tasks-vision@0.10.14']) {
    try {
      vision = await import(base + '/vision_bundle.mjs');
      var fileset = await vision.FilesetResolver.forVisionTasks(base + '/wasm');
      break;
    } catch (e) { lastErr = e; vision = null; }
  }
  if (!vision) throw lastErr || new Error('model CDN unreachable');
  const opts = (delegate) => ({
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate },
    runningMode: 'VIDEO', numHands: 1,
    minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
  });
  try { state.landmarker = await vision.HandLandmarker.createFromOptions(fileset, opts('GPU')); }
  catch { state.landmarker = await vision.HandLandmarker.createFromOptions(fileset, opts('CPU')); }
  return state.landmarker;
}
function drawSkeleton(lm) {
  octx.clearRect(0, 0, overlay.width, overlay.height);
  if (!lm) return;
  octx.strokeStyle = '#5ff2c0'; octx.lineWidth = 3;
  for (const [a, b] of HAND_CONNECTIONS) {
    octx.beginPath(); octx.moveTo(lm[a].x * overlay.width, lm[a].y * overlay.height);
    octx.lineTo(lm[b].x * overlay.width, lm[b].y * overlay.height); octx.stroke();
  }
  octx.fillStyle = '#ffd166';
  for (const p of lm) { octx.beginPath(); octx.arc(p.x * overlay.width, p.y * overlay.height, 4, 0, 7); octx.fill(); }
}
let fpsCount = 0, fpsSince = performance.now();
function camTick(now) {
  if (!state.camOn) return;
  const lite = $('#quality').value === 'lite';
  const throttle = lite ? 90 : 50; // ms between inferences: kind to old laptops
  if (now - state.lastInfer >= throttle && video.readyState >= 2 && video.currentTime !== state.lastVideoTime) {
    state.lastInfer = now; state.lastVideoTime = video.currentTime;
    try {
      const res = state.landmarker.detectForVideo(video, now);
      const lm = res.landmarks && res.landmarks[0];
      drawSkeleton(lm);
      if (lm) { const { gesture } = classifyGesture(lm); handleHand(gesture, palmCenter(lm).y, now); if (statusEl.textContent === t('noHand')) setStatus('camLive'); }
      else { setGesture('none'); state.targetVelocity = 0; }
      fpsCount++;
      if (now - fpsSince >= 1000) { state.fps = fpsCount; $('#fps').textContent = fpsCount + ' fps'; fpsCount = 0; fpsSince = now; }
    } catch (err) { console.warn('Gestura inference', err); }
  }
  requestAnimationFrame(camTick);
}
async function startCamera() {
  const btn = $('#startCam'); btn.disabled = true;
  try {
    setStatus('loading');
    await loadModel();
    setStatus('askCam');
    const lite = $('#quality').value === 'lite';
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: lite ? 320 : 640 }, height: { ideal: lite ? 240 : 480 }, facingMode: 'user' }, audio: false,
    });
    video.srcObject = state.stream;
    await video.play();
    overlay.width = video.videoWidth || 640; overlay.height = video.videoHeight || 480;
    state.camOn = true; setDemo(false);
    $('#camHud').classList.remove('hidden');
    $('#camHud').classList.toggle('mirror', $('#mirror').checked);
    setStatus('noHand');
    requestAnimationFrame(camTick);
  } catch (err) {
    console.warn('Gestura camera', err);
    setDemo(true); // honest fallback, never fake detection
    if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) setStatus('denied', true);
    else if (err && (err.name === 'NotFoundError' || err.name === 'OverconstrainedError')) setStatus('noCam', true);
    else setStatus('modelFail', true);
  } finally { btn.disabled = false; }
}
function stopCamera() {
  state.camOn = false;
  if (state.stream) state.stream.getTracks().forEach((tr) => tr.stop());
  state.stream = null; video.srcObject = null;
  $('#camHud').classList.add('hidden');
  setGesture('none'); state.targetVelocity = 0; $('#fps').textContent = '0 fps';
  setStatus('statusIdle');
}
$('#startCam').onclick = startCamera;
$('#stopCam').onclick = stopCamera;

applyLang();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__gestura = { state, handleHand, setDemo, jumpSection }; // QA hook
