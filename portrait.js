import {createPortraitRenderer} from './portrait-gl.js';

const stage = document.querySelector('[data-portrait]');
const image = stage.querySelector('img');
const canvas = stage.querySelector('canvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

let renderer;
let ready = false;
let visible = true;
let frame = 0;
let lastTime = 0;
let targetX = 0;
let targetY = 0;
let yaw = 0;
let pitch = 0;
let eyeX = 0;
let eyeY = 0;
let gesture = null;
let pointer = null;

function schedule() {
  if (!frame && ready && visible && !document.hidden) frame = requestAnimationFrame(draw);
}

function draw(now) {
  frame = 0;
  const elapsed = lastTime ? Math.min(55, now - lastTime) : 16;
  const headEase = 1 - Math.exp(-elapsed / 105);
  const eyeEase = 1 - Math.exp(-elapsed / 58);
  const goalYaw = targetX * .35;
  const goalPitch = targetY * .15;
  // The gaze leads the head. Once the head catches up the eyes settle back a little.
  const goalEyeX = targetX * 10 + (goalYaw - yaw) * 11;
  const goalEyeY = targetY * 2.7 + (goalPitch - pitch) * 4;
  yaw += (goalYaw - yaw) * headEase;
  pitch += (goalPitch - pitch) * headEase;
  eyeX += (goalEyeX - eyeX) * eyeEase;
  eyeY += (goalEyeY - eyeY) * eyeEase;

  const settled = Math.abs(yaw - goalYaw) + Math.abs(pitch - goalPitch) < .0015 &&
    Math.abs(eyeX - goalEyeX) + Math.abs(eyeY - goalEyeY) < .06;
  if (settled) {
    yaw = goalYaw;
    pitch = goalPitch;
    eyeX = targetX * 10;
    eyeY = targetY * 2.7;
  }

  lastTime = settled ? 0 : now;
  if (renderer.draw(yaw, pitch, eyeX, eyeY) && !stage.hasAttribute('data-portrait-live')) {
    stage.setAttribute('data-portrait-live', '');
  }
  if (!settled) schedule();
}

function stop() {
  cancelAnimationFrame(frame);
  frame = lastTime = 0;
  yaw = pitch = eyeX = eyeY = targetX = targetY = 0;
  gesture = null;
  pointer = null;
}

function aim(x, y) {
  if (!ready || !visible) return;
  targetX = clamp(x, -1, 1);
  targetY = clamp(y, -1, 1);
  schedule();
}

function reset() {
  gesture = null;
  pointer = null;
  aim(0, 0);
}

function start() {
  if (reduce.matches || !image.naturalWidth) return;
  try {
    renderer ||= createPortraitRenderer(canvas, image);
    ready = Boolean(renderer);
    schedule();
  } catch (error) {
    console.warn('Portrait WebGL initialization failed.', error);
  }
}

function applyMotionPreference() {
  if (reduce.matches) {
    ready = false;
    stop();
    stage.removeAttribute('data-portrait-live');
  } else {
    start();
  }
}

canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  renderer = null;
  ready = false;
  stop();
  stage.removeAttribute('data-portrait-live');
});
canvas.addEventListener('webglcontextrestored', start);
reduce.addEventListener('change', applyMotionPreference);

if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) schedule();
    else stop();
  }).observe(stage);
}
if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(stage);
window.addEventListener('resize', schedule, {passive: true});
window.addEventListener('blur', reset);
document.documentElement.addEventListener('pointerleave', reset);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
  else schedule();
});

stage.addEventListener('pointerdown', event => {
  if (!ready || event.pointerType !== 'touch' || !event.isPrimary) return;
  pointer = null;
  gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false};
});
document.addEventListener('pointerdown', event => {
  if (gesture && event.pointerType === 'touch' && event.pointerId !== gesture.id) reset();
}, {passive: true});

document.addEventListener('pointermove', event => {
  if (!ready || !visible) return;
  if (event.pointerType === 'touch') {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.horizontal) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        reset();
        return;
      }
      gesture.horizontal = Math.abs(dx) > 12 && Math.abs(dx) > 1.35 * Math.abs(dy);
    }
    if (gesture.horizontal) aim(dx / Math.max(58, stage.clientWidth * .28), 0);
    return;
  }

  if (gesture) return;
  pointer = {x: event.clientX, y: event.clientY};
  aimAtPointer();
}, {passive: true});

function aimAtPointer() {
  if (!pointer || !visible || !ready) return;
  const box = stage.getBoundingClientRect();
  // The artwork is centered horizontally, with the eyes above the visible figure midpoint.
  const eyeCenterX = box.left + .477 * box.width;
  const eyeCenterY = box.top + .326 * box.height;
  const dx = pointer.x - eyeCenterX;
  const dy = pointer.y - eyeCenterY;
  const xRoom = dx < 0 ? eyeCenterX : innerWidth - eyeCenterX;
  const yRoom = dy < 0 ? eyeCenterY : innerHeight - eyeCenterY;
  // Square root response gives small nearby movements enough weight without overshooting edges.
  const response = (delta, room, min) => Math.sign(delta) * Math.sqrt(Math.abs(delta) / Math.max(room, min));
  aim(response(dx, xRoom, 110), response(dy, yRoom, 100));
}

window.addEventListener('scroll', aimAtPointer, {passive: true});

function endTouch(event) {
  if (gesture?.id === event.pointerId) reset();
}
document.addEventListener('pointerup', endTouch, {passive: true});
document.addEventListener('pointercancel', endTouch, {passive: true});

if (image.complete) start();
else image.addEventListener('load', start, {once: true});
