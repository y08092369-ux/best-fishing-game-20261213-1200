// Emberfall Angler — browser bootstrap: canvas scaling, keyboard + mouse input,
// the fixed-step loop, sound dispatch, save/load, and ?shot= screenshot staging.

import { SoundBank } from './audio.js';
import { VIEW } from './data.js';
import { draw, uiRegions } from './render.js';
import { stageShot } from './shots.js';
import { Game } from './world.js';

const SAVE_KEY = 'emberfall-angler-save-v1';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) || 1 : (Math.random() * 1e9) | 0;
const game = new Game(seed);
const sound = new SoundBank();
const shotName = params.get('shot');

if (shotName) {
  stageShot(shotName, game);
} else {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) game.applyMeta(saved);
  } catch { /* private mode: play without saving */ }
}

const input = {
  mouseX: VIEW.width * 0.68,
  mouseY: 300,
  down: false,
  downEdge: false,
  upEdge: false,
  keys: new Set(),
};

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  input.mouseY = ((event.clientY - rect.top) / rect.height) * VIEW.height;
}

function save() {
  if (shotName) return;
  try { localStorage.setItem(SAVE_KEY, game.serializeMeta()); } catch { /* ignore */ }
}

function announce(text) {
  if (status) status.textContent = text;
}

/** UI buttons drawn by render.js report clicks through uiRegions; this maps them to rules. */
function handleUiClick(x, y) {
  const region = uiRegions(game).find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (!region) return false;
  const [action, arg] = region.id.split(':');
  sound.unlock();
  switch (action) {
    case 'start': game.startPlay(); announce('Fishing started. Aim with the mouse, hold to charge a cast.'); break;
    case 'shop-open': game.overlay = 'shop'; sound.click(); break;
    case 'journal-open': game.overlay = 'journal'; sound.click(); break;
    case 'close-overlay': game.overlay = null; sound.click(); break;
    case 'sell': game.sellCreel(); break;
    case 'tackle': game.buyTackle(arg); break;
    case 'baitbuy': game.buyBait(arg); break;
    case 'baitselect': game.selectBait(Number(arg)); break;
    case 'caught-continue': game.dismissCatch(); break;
    case 'summary-sell': game.sellCreel(); break;
    case 'next-day': game.nextDay(); break;
    default: return false;
  }
  save();
  return true;
}

canvas.addEventListener('pointermove', toGameCoords);
canvas.addEventListener('pointerdown', (event) => {
  toGameCoords(event);
  sound.unlock();
  if (handleUiClick(input.mouseX, input.mouseY)) return;
  input.down = true;
  input.downEdge = true;
});
window.addEventListener('pointerup', () => {
  if (input.down) input.upEdge = true;
  input.down = false;
});
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  sound.unlock();
  input.keys.add(key === ' ' ? 'space' : key);
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) { game.startPlay(); return; }
  if (key === 'm') { game.say(sound.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (game.screen !== 'play') return;
  if (key === 'b') { game.overlay = game.overlay === 'shop' ? null : 'shop'; sound.click(); return; }
  if (key === 'j') { game.overlay = game.overlay === 'journal' ? null : 'journal'; sound.click(); return; }
  if (key === 'escape') { game.overlay = null; return; }
  if (game.overlay) return;
  if (key >= '1' && key <= '5') { game.selectBait(Number(key) - 1); return; }
  if (key === 'n' && (game.phase === 'aim' || game.phase === 'wait')) { game.endDay(); save(); return; }
  if (key === 'enter' && game.phase === 'summary') { game.nextDay(); save(); return; }
  if (key === ' ') {
    if (game.phase === 'caught') { game.dismissCatch(); save(); return; }
    input.down = true;
    input.downEdge = true;
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  input.keys.delete(key === ' ' ? 'space' : key);
  if (key === ' ' && input.down) {
    input.down = false;
    input.upEdge = true;
  }
});

function drainEvents() {
  for (const { event, arg } of game.events) {
    if (event === 'catch') {
      sound.catchJingle(arg);
      const c = game.lastCatch;
      if (c) announce(`Caught a ${c.name}, ${c.kg.toFixed(2)} kilograms, worth ${c.value} coins. Creel ${game.creel.length} of ${game.creelCapacity()}.`);
      save();
    } else if (typeof sound[event] === 'function') {
      sound[event](arg);
    }
  }
  game.events.length = 0;
}

let last = performance.now();
let saveTimer = 0;
let ambientTimer = 4;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Fixed sub-steps keep the fight physics identical on 60Hz and 144Hz screens.
  const steps = Math.max(1, Math.round(dt / (1 / 120)));
  const stepDt = dt / steps;
  for (let i = 0; i < steps; i++) {
    game.update(stepDt, input);
    input.downEdge = false;
    input.upEdge = false;
  }
  drainEvents();
  const phase = game.timePhase();
  sound.updateMusic(dt, { night: phase === 'dusk' || phase === 'night', fighting: game.phase === 'fight' });
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = 3 + Math.random() * 6;
    if (game.weather.id === 'rain' && Math.random() < 0.25) sound.thunder();
    else if (phase === 'night' || phase === 'dusk') sound.frog();
    else sound.bird();
  }
  saveTimer += dt;
  if (saveTimer > 8) { saveTimer = 0; save(); }

  const sx = canvas.width / VIEW.width;
  const sy = canvas.height / VIEW.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.fillStyle = '#0d1626';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
