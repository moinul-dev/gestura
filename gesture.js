// Gestura — pure gesture math. No DOM, no camera. Unit-tested in tests/.
// Landmarks: MediaPipe HandLandmarker, 21 points, x/y normalized 0..1.
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const palmCenter = (lm) => {
  const ids = [0, 5, 9, 13, 17];
  return {
    x: ids.reduce((s, i) => s + lm[i].x, 0) / ids.length,
    y: ids.reduce((s, i) => s + lm[i].y, 0) / ids.length,
  };
};
export const handSize = (lm) => Math.max(dist(lm[0], lm[9]), 1e-6);
// A finger counts as extended when its tip is clearly farther from the
// wrist than its middle joint. Ratio test is scale/rotation tolerant.
export function fingerExtended(lm, mcp, pip, tip) {
  return dist(lm[tip], lm[0]) > dist(lm[pip], lm[0]) * 1.12 &&
         dist(lm[tip], lm[mcp]) > handSize(lm) * 0.45;
}
export function fingersUp(lm) {
  return {
    index: fingerExtended(lm, 5, 6, 8),
    middle: fingerExtended(lm, 9, 10, 12),
    ring: fingerExtended(lm, 13, 14, 16),
    pinky: fingerExtended(lm, 17, 18, 20),
  };
}
export const pinchRatio = (lm) => dist(lm[4], lm[8]) / handSize(lm);

export function classifyGesture(lm) {
  if (!lm || lm.length < 21) return { gesture: 'none', confidence: 0 };
  const f = fingersUp(lm);
  const up = [f.index, f.middle, f.ring, f.pinky].filter(Boolean).length;
  const pinch = pinchRatio(lm);
  if (pinch < 0.38 && !f.middle && !f.ring) return { gesture: 'pinch', confidence: Math.min(1, 1.15 - pinch) };
  if (up === 0) return { gesture: 'fist', confidence: 0.92 };
  if (up >= 4) return { gesture: 'palm', confidence: 0.95 };
  if (f.index && f.middle && !f.ring && !f.pinky) return { gesture: 'peace', confidence: 0.9 };
  if (f.index && !f.middle && !f.ring && !f.pinky) return { gesture: 'point', confidence: 0.88 };
  if (up >= 3) return { gesture: 'palm', confidence: 0.7 };
  return { gesture: 'unknown', confidence: 0.4 };
}
// Palm offset from calibrated centre -> scroll velocity (px/second).
// Dead zone stops jitter; quadratic curve gives fine control near centre
// and fast travel at the edges.
export function scrollVelocity(offsetY, { deadZone = 0.045, speed = 2600, sensitivity = 1, invert = false } = {}) {
  const a = Math.abs(offsetY);
  if (a <= deadZone) return 0;
  const t = Math.min((a - deadZone) / 0.30, 1);
  const v = Math.sign(offsetY) * (t * t * 0.75 + t * 0.25) * speed * sensitivity;
  return invert ? -v : v;
}
export const smooth = (prev, next, alpha = 0.35) => prev + (next - prev) * alpha;
export class HoldToggle {
  constructor(holdMs = 600, cooldownMs = 1400) { this.holdMs = holdMs; this.cooldownMs = cooldownMs; this.since = null; this.lastFire = -1e9; this.armed = true; }
  // Returns true exactly once when the pose has been held long enough.
  update(active, now) {
    if (!active) { this.since = null; this.armed = true; return false; }
    if (!this.armed) return false; // must release the pose before it can fire again
    if (this.since === null) this.since = now;
    if (now - this.since >= this.holdMs && now - this.lastFire >= this.cooldownMs) {
      this.lastFire = now; this.since = null; this.armed = false; return true;
    }
    return false;
  }
  progress(now) { return this.since === null ? 0 : Math.min((now - this.since) / this.holdMs, 1); }
}
export class SwipeDetector {
  constructor(threshold = 0.13, cooldownMs = 900, windowMs = 800) { this.threshold = threshold; this.cooldownMs = cooldownMs; this.windowMs = windowMs; this.startY = null; this.startT = 0; this.lastFire = -1e9; }
  reset() { this.startY = null; }
  // Returns +1 (swiped down -> previous), -1 (swiped up -> next), or 0.
  // The movement must cover the threshold inside one time window, so a
  // slow drift never counts as a swipe but a real swipe always does.
  update(y, now) {
    if (this.startY === null || now - this.startT > this.windowMs) { this.startY = y; this.startT = now; return 0; }
    const d = y - this.startY;
    if (Math.abs(d) >= this.threshold && now - this.lastFire >= this.cooldownMs) {
      this.lastFire = now; this.startY = y; this.startT = now;
      return d > 0 ? 1 : -1;
    }
    return 0;
  }
}
export const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17],
];
