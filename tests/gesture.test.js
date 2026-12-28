import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyGesture, scrollVelocity, smooth, HoldToggle, SwipeDetector, palmCenter } from '../gesture.js';

// Synthetic 21-landmark hand. Wrist at (0.5,0.8); fingers point up (-y).
function hand({ index=true, middle=true, ring=true, pinky=true, pinch=false } = {}) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.8 }));
  lm[0] = { x: 0.5, y: 0.8 };
  const finger = (mcp, x, up) => {
    lm[mcp] = { x, y: 0.55 };
    lm[mcp + 1] = { x, y: up ? 0.42 : 0.52 };
    lm[mcp + 2] = { x, y: up ? 0.33 : 0.56 };
    lm[mcp + 3] = { x, y: up ? 0.24 : 0.60 };
  };
  finger(5, 0.42, index); finger(9, 0.5, middle); finger(13, 0.58, ring); finger(17, 0.65, pinky);
  lm[1] = { x: 0.44, y: 0.7 }; lm[2] = { x: 0.4, y: 0.62 }; lm[3] = { x: 0.38, y: 0.55 };
  lm[4] = pinch ? { x: 0.43, y: 0.26 } : { x: 0.34, y: 0.48 };
  if (pinch) { lm[8] = { x: 0.43, y: 0.25 }; }
  return lm;
}
test('open palm classified', () => assert.equal(classifyGesture(hand()).gesture, 'palm'));
test('fist classified', () => assert.equal(classifyGesture(hand({ index:false, middle:false, ring:false, pinky:false })).gesture, 'fist'));
test('peace classified', () => assert.equal(classifyGesture(hand({ ring:false, pinky:false })).gesture, 'peace'));
test('point classified', () => assert.equal(classifyGesture(hand({ middle:false, ring:false, pinky:false })).gesture, 'point'));
test('pinch classified', () => assert.equal(classifyGesture(hand({ middle:false, ring:false, pinky:false, pinch:true })).gesture, 'pinch'));
test('empty input is none, never faked', () => assert.equal(classifyGesture(null).gesture, 'none'));
test('dead zone stops jitter', () => { assert.equal(scrollVelocity(0.02), 0); assert.equal(scrollVelocity(-0.045), 0); });
test('velocity sign, curve and cap', () => {
  assert.ok(scrollVelocity(0.15) > 0); assert.ok(scrollVelocity(-0.15) < 0);
  assert.ok(scrollVelocity(0.3) > scrollVelocity(0.15));
  assert.equal(scrollVelocity(0.9), 2600);
  assert.equal(scrollVelocity(0.9, { invert: true }), -2600);
  assert.equal(scrollVelocity(0.9, { sensitivity: 2 }), 5200);
});
test('smoothing converges', () => { let v = 0; for (let i = 0; i < 60; i++) v = smooth(v, 100, 0.18); assert.ok(Math.abs(v - 100) < 0.01); });
test('fist hold fires once, respects cooldown', () => {
  const h = new HoldToggle(600, 1400);
  assert.equal(h.update(true, 0), false); assert.equal(h.update(true, 500), false);
  assert.equal(h.update(true, 650), true); assert.equal(h.update(true, 1300), false);
  assert.equal(h.update(true, 5000), false); // still holding: no re-fire without release
  h.update(false, 5100); assert.equal(h.update(true, 5200), false); assert.equal(h.update(true, 5900), true);
});
test('swipe up/down with cooldown', () => {
  const s = new SwipeDetector(0.13, 900);
  assert.equal(s.update(0.6, 0), 0); assert.equal(s.update(0.45, 100), -1); // up
  assert.equal(s.update(0.3, 200), 0); // cooldown
  s.reset(); assert.equal(s.update(0.3, 1200), 0); assert.equal(s.update(0.46, 1300), 1); // down
});
test('palm centre inside hand', () => { const c = palmCenter(hand()); assert.ok(c.y > 0.5 && c.y < 0.85); });
