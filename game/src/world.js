// Emberfall Angler — the simulation: a day on Glassmere Lake, from first cast to lantern
// light. Pure logic with no DOM: main.js feeds it input, render.js draws what it holds,
// and every interesting moment is queued in state.events for the sound bank.

import {
  ANGLER, BAITS, DAY_END, DAY_LENGTH_SEC, DAY_START, DEPTHS, QUEST_TEMPLATES,
  RARITIES, RARITY_VALUE_MULT, RARITY_WEIGHT, SPECIES, SURFACE_Y, TACKLE, VIEW, WEATHERS,
} from './data.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class Game {
  constructor(seed = (Math.random() * 1e9) | 0) {
    this.rand = mulberry32(seed);
    this.screen = 'title';            // title | play
    this.overlay = null;              // null | shop | journal
    this.phase = 'aim';               // aim charge cast wait bite fight caught summary
    this.time = 0;                    // seconds since load, drives animation
    this.events = [];
    this.coins = 60;
    this.day = 1;
    this.clock = DAY_START + 40;      // minutes after midnight
    this.weather = WEATHERS[0];
    this.tackle = { rod: 0, line: 0, reel: 0, lantern: 0, creel: 0 };
    this.baitStock = { worm: Infinity, cricket: 4, minnowbait: 0, glowgrub: 0, embermoth: 0 };
    this.baitIndex = 0;
    this.creel = [];                  // fish carried, not yet sold
    this.log = [];                    // every catch today, sold or not
    this.collection = {};             // speciesId -> { count, bestKg }
    this.quests = [];
    this.stats = this.freshStats();
    this.bestDayWorth = 0;
    this.totalEarned = 0;
    this.aimAngle = -0.72;
    this.power = 0;
    this.powerDir = 1;
    this.bobber = { x: 0, y: 0, vx: 0, vy: 0, active: false, dip: 0 };
    this.lureY = SURFACE_Y + 46;
    this.biteIn = 0;
    this.biteWindow = 0;
    this.nibblesLeft = 0;
    this.hooked = null;               // { species, kg, value, perfect }
    this.fight = null;
    this.lastCatch = null;
    this.toast = null;
    this.shake = 0;
    this.pendingEnd = false;
    this.rodBend = 0;
    this.shadows = [];
    this.particles = [];
    this.ripples = [];
    this.floaters = [];
    this.birds = [];
    this.rollWeather(true);
    this.rollQuests();
    for (let i = 0; i < 9; i++) this.spawnShadow(true);
    for (let i = 0; i < 5; i++) this.birds.push({ x: this.rand() * VIEW.width, y: 60 + this.rand() * 150, speed: 14 + this.rand() * 22, phase: this.rand() * 9 });
  }

  freshStats() {
    return { casts: 0, caught: 0, escaped: 0, snapped: 0, soldCoins: 0, caughtValue: 0, rareCaught: 0, deepCaught: 0, heaviestKg: 0, perfectHooks: 0 };
  }

  // ---------- derived tackle stats ----------
  rodStats() { return TACKLE[0].levels[this.tackle.rod]; }
  lineStats() { return TACKLE[1].levels[this.tackle.line]; }
  reelStats() { return TACKLE[2].levels[this.tackle.reel]; }
  lanternStats() { return TACKLE[3].levels[this.tackle.lantern]; }
  creelCapacity() { return TACKLE[4].levels[this.tackle.creel].capacity; }
  bait() { return BAITS[this.baitIndex]; }
  creelValue() { return this.creel.reduce((sum, f) => sum + f.value, 0); }
  dayWorth() { return this.stats.soldCoins + this.creelValue(); }

  timePhase() {
    if (this.clock < 8.5 * 60) return 'dawn';
    if (this.clock < 17 * 60) return 'day';
    if (this.clock < 19.75 * 60) return 'dusk';
    return 'night';
  }

  clockLabel() {
    const h = Math.floor(this.clock / 60);
    const m = Math.floor(this.clock % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  depthIndexAt(y) {
    for (let i = 0; i < DEPTHS.length; i++) if (y < DEPTHS[i].bottom) return i;
    return DEPTHS.length - 1;
  }

  rodTip() {
    const bend = this.rodBend;
    return { x: ANGLER.x + 118 - bend * 26, y: ANGLER.feetY - 168 + bend * 34 };
  }

  // ---------- day setup ----------
  rollWeather(first = false) {
    const table = first ? [0, 0, 1, 4] : [0, 0, 1, 1, 2, 2, 3, 4];
    this.weather = WEATHERS[table[Math.floor(this.rand() * table.length)]];
  }

  rollQuests() {
    const picks = [...QUEST_TEMPLATES].sort(() => this.rand() - 0.5).slice(0, 3);
    this.quests = picks.map((tpl) => {
      const tier = Math.min(2, Math.floor(this.rand() * 2) + (this.day > 2 ? 1 : 0));
      return { id: tpl.id, text: tpl.text(tpl.target[tier]), target: tpl.target[tier], reward: tpl.reward[tier], done: false, claimed: false };
    });
  }

  questProgress(q) {
    switch (q.id) {
      case 'catch-count': return this.stats.caught;
      case 'rare-count': return this.stats.rareCaught;
      case 'earn': return this.stats.caughtValue;
      case 'heavy': return Math.floor(this.stats.heaviestKg * 10) / 10;
      case 'deep': return this.stats.deepCaught;
      default: return 0;
    }
  }

  startPlay() {
    this.screen = 'play';
    this.say(`Day ${this.day} on Glassmere Lake — ${this.weather.name}. Aim with the mouse, hold to charge your cast.`);
  }

  say(text, seconds = 4.2) { this.toast = { text, t: seconds }; }
  emit(event, arg) { this.events.push({ event, arg }); }

  spawnShadow(anywhere = false) {
    const depth = Math.floor(this.rand() * DEPTHS.length);
    const band = DEPTHS[depth];
    const dir = this.rand() < 0.5 ? 1 : -1;
    this.shadows.push({
      x: anywhere ? 360 + this.rand() * 860 : (dir > 0 ? 330 : 1250),
      y: band.top + 14 + this.rand() * (band.bottom - band.top - 26),
      dir, depth,
      speed: 16 + this.rand() * 34,
      size: 0.55 + this.rand() * 1.15,
      phase: this.rand() * Math.PI * 2,
      species: SPECIES[Math.floor(this.rand() * SPECIES.length)],
      curious: 0,
    });
  }

  // ---------- main update ----------
  update(dt, input) {
    this.time += dt;
    if (this.toast) { this.toast.t -= dt; if (this.toast.t <= 0) this.toast = null; }
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.updateAmbient(dt);
    if (this.screen !== 'play' || this.overlay) return;

    // The day clock runs whenever you are on the dock, paused only by shop/journal.
    if (this.phase !== 'summary') {
      this.clock += (dt / DAY_LENGTH_SEC) * (DAY_END - DAY_START);
      if (this.clock >= DAY_END) {
        this.clock = DAY_END;
        if (this.phase === 'aim' || this.phase === 'wait') this.endDay();
        else this.pendingEnd = true;
      }
    }

    const tip = this.rodTip();
    if (this.phase === 'aim' || this.phase === 'charge') {
      const want = Math.atan2(input.mouseY - tip.y, Math.max(60, input.mouseX - tip.x));
      this.aimAngle = clamp(want, -1.25, -0.16);
      if (input.keys.has('arrowleft')) this.aimAngle = clamp(this.aimAngle - dt * 0.9, -1.25, -0.16);
      if (input.keys.has('arrowright')) this.aimAngle = clamp(this.aimAngle + dt * 0.9, -1.25, -0.16);
      this.rodBend = lerp(this.rodBend, this.phase === 'charge' ? 0.35 + this.power * 0.6 : 0.08, dt * 8);
    }

    switch (this.phase) {
      case 'aim':
        if (input.downEdge) {
          if (this.creel.length >= this.creelCapacity()) {
            this.say('Your creel is full — open the shop (B) and sell before casting again.');
            this.emit('denied');
          } else if ((this.baitStock[this.bait().id] ?? 0) <= 0) {
            this.say(`Out of ${this.bait().name}. Pick another bait (1–5) or buy more in the shop (B).`);
            this.emit('denied');
          } else {
            this.phase = 'charge'; this.power = 0; this.powerDir = 1;
          }
        }
        break;
      case 'charge':
        this.power += this.powerDir * dt / 1.05;
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        if (input.upEdge) this.releaseCast();
        break;
      case 'cast': this.updateCast(dt); break;
      case 'wait': this.updateWait(dt, input); break;
      case 'bite':
        this.biteWindow -= dt;
        this.bobber.dip = 1;
        if (input.downEdge) this.hookFish();
        else if (this.biteWindow <= 0) {
          this.phase = 'aim'; this.bobber.active = false;
          this.say('Too slow — it spat the hook and melted into the deep.');
          this.emit('escape');
          this.afterAction();
        }
        break;
      case 'fight': this.updateFight(dt, input); break;
      default: break;
    }
  }

  updateAmbient(dt) {
    for (const s of this.shadows) {
      s.phase += dt * (2.2 + s.speed * 0.03);
      let vx = s.dir * s.speed;
      // A lure in the water draws the nearest fish in to inspect it.
      if (this.phase === 'wait' || this.phase === 'bite') {
        const dx = this.bobber.x - s.x;
        const dy = this.lureY - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 340) {
          s.curious = Math.min(1, s.curious + dt * 0.8);
          vx = clamp(dx * 0.55, -95, 95) * s.curious + vx * (1 - s.curious);
          s.y += clamp(dy, -1, 1) * 26 * s.curious * dt;
          s.dir = dx >= 0 ? 1 : -1;
        } else s.curious = Math.max(0, s.curious - dt);
      }
      s.x += vx * dt;
      s.y += Math.sin(s.phase) * 5 * dt;
      const band = DEPTHS[s.depth];
      if (s.curious < 0.4) s.y = clamp(s.y, band.top + 10, band.bottom - 10);
      else s.y = clamp(s.y, SURFACE_Y + 16, VIEW.height - 12);
    }
    this.shadows = this.shadows.filter((s) => s.x > 300 && s.x < 1290);
    while (this.shadows.length < 9) this.spawnShadow();
    for (const b of this.birds) {
      b.x += b.speed * dt; b.phase += dt * 6;
      if (b.x > VIEW.width + 40) { b.x = -40; b.y = 50 + this.rand() * 160; }
    }
    for (const p of this.particles) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gravity ?? 0) * dt;
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
    }
    this.particles = this.particles.filter((p) => p.t < p.life);
    for (const r of this.ripples) { r.t += dt; r.r += dt * r.grow; }
    this.ripples = this.ripples.filter((r) => r.t < r.life);
    for (const f of this.floaters) { f.t += dt; f.y -= dt * 34; }
    this.floaters = this.floaters.filter((f) => f.t < f.life);
    if (this.bobber.active && this.phase === 'wait') this.bobber.dip = Math.max(0, this.bobber.dip - dt * 3);
  }

  // ---------- casting ----------
  releaseCast() {
    const tip = this.rodTip();
    const speed = (430 + this.power * 620) * this.rodStats().cast;
    this.bobber = {
      x: tip.x, y: tip.y,
      vx: Math.cos(this.aimAngle) * speed,
      vy: Math.sin(this.aimAngle) * speed,
      active: true, dip: 0,
    };
    this.phase = 'cast';
    this.stats.casts += 1;
    this.rodBend = 0.15;
    this.emit('cast');
  }

  updateCast(dt) {
    const b = this.bobber;
    b.vy += 980 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= SURFACE_Y + 2 && b.vy > 0) {
      b.y = SURFACE_Y + 2;
      b.x = clamp(b.x, 392, 1216);
      this.lureY = SURFACE_Y + 52;
      this.splashAt(b.x, SURFACE_Y, 0.8);
      this.emit('splash');
      this.beginWait();
    }
  }

  beginWait() {
    this.phase = 'wait';
    const activity = { dawn: 1.35, day: 1.0, dusk: 1.4, night: 1.12 }[this.timePhase()];
    const rate = this.bait().biteSpeed * this.weather.bite * activity;
    this.biteIn = (2.1 + this.rand() * 3.9) / rate;
    this.nibblesLeft = 1 + Math.floor(this.rand() * 3);
  }

  updateWait(dt, input) {
    if (input.keys.has('w') || input.keys.has('arrowup')) this.lureY -= dt * 92;
    if (input.keys.has('s') || input.keys.has('arrowdown')) this.lureY += dt * 92;
    this.lureY = clamp(this.lureY, SURFACE_Y + 22, VIEW.height - 14);
    if (input.downEdge && this.biteIn > 0.35) {
      // Reel in early to recast somewhere better.
      this.phase = 'aim'; this.bobber.active = false;
      this.say('Reeled in. Pick a new spot, depth or bait.');
      this.emit('click');
      return;
    }
    this.biteIn -= dt;
    const nibbleAt = this.biteIn > 0 && this.nibblesLeft > 0 && this.rand() < dt * 0.55;
    if (nibbleAt) {
      this.nibblesLeft -= 1;
      this.bobber.dip = 0.55;
      this.rippleAt(this.bobber.x, SURFACE_Y + 4, 26);
      this.emit('plip');
    }
    if (this.biteIn <= 0) {
      this.phase = 'bite';
      this.biteWindow = 0.92;
      this.bobber.dip = 1;
      this.splashAt(this.bobber.x, SURFACE_Y, 0.55);
      this.emit('bite');
    }
  }

  // ---------- hooking and the fight ----------
  rollSpecies() {
    const depth = this.depthIndexAt(this.lureY);
    const phase = this.timePhase();
    const baitBoost = this.bait().rarityBoost;
    const lantern = (phase === 'dusk' || phase === 'night') ? this.lanternStats().duskBonus : 0;
    const farCast = clamp((this.bobber.x - 700) / 520, 0, 1);
    let total = 0;
    const weights = SPECIES.map((sp) => {
      const depthGap = Math.abs(sp.depth - depth);
      let w = RARITY_WEIGHT[sp.rarity];
      w *= depthGap === 0 ? 1 : depthGap === 1 ? 0.2 : 0.028;
      w *= sp.times.includes(phase) ? 1.7 : 0.32;
      w *= 1 + baitBoost * sp.rarity * 0.5;
      w *= 1 + lantern * sp.rarity * 0.55;
      w *= Math.pow(this.weather.rare, sp.rarity);
      w *= 1 + farCast * sp.rarity * 0.22;
      total += w;
      return w;
    });
    let roll = this.rand() * total;
    for (let i = 0; i < SPECIES.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return SPECIES[i];
    }
    return SPECIES[0];
  }

  hookFish() {
    const perfect = this.biteWindow > 0.67;
    const species = this.rollSpecies();
    const trophy = this.rand() < 0.06;
    const kg = Math.round((species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(this.rand(), trophy ? 0.35 : 1.55)) * 100) / 100;
    let value = Math.max(3, Math.round(kg * species.valuePerKg * RARITY_VALUE_MULT[species.rarity]));
    if (perfect) value = Math.round(value * 1.15);
    if (trophy) value = Math.round(value * 1.3);
    this.hooked = { species, kg, value, perfect, trophy, depth: this.depthIndexAt(this.lureY) };
    const castDist = clamp((this.bobber.x - ANGLER.x) / 26, 9, 40);
    this.fight = {
      dist: castDist, maxDist: castDist + 16,
      tension: 0.25, overTension: 0,
      stamina: species.stamina * (perfect ? 0.82 : 1),
      surgeIn: 1.1 + this.rand() * 1.4, surging: 0, surgeWarn: 0,
      fishX: this.bobber.x, fishY: this.lureY, jump: 0, reelTickIn: 0,
    };
    const baitId = this.bait().id;
    if (this.baitStock[baitId] !== Infinity) this.baitStock[baitId] = Math.max(0, this.baitStock[baitId] - 1);
    this.phase = 'fight';
    this.emit('hook');
    this.splashAt(this.bobber.x, SURFACE_Y, 1.1);
    if (perfect) this.floaters.push({ x: this.bobber.x, y: SURFACE_Y - 64, text: 'PERFECT HOOK! +15%', color: '#ffd94d', t: 0, life: 1.5, size: 24 });
  }

  updateFight(dt, input) {
    const f = this.fight;
    const sp = this.hooked.species;
    const holding = input.down;
    const strength = this.lineStats().strength;
    const control = this.rodStats().control;

    f.surgeIn -= dt;
    if (f.surgeIn <= 0.55 && f.surgeIn > 0) f.surgeWarn = 1;
    if (f.surgeIn <= 0 && f.surging <= 0) {
      f.surging = 0.75 + this.rand() * 0.7;
      f.surgeIn = (1.6 + this.rand() * 1.9) / (0.7 + sp.fight * 0.4);
      f.surgeWarn = 0;
      this.splashAt(f.fishX, SURFACE_Y, 0.9);
      this.emit('splash', true);
    }
    if (f.surging > 0) f.surging -= dt;
    const surging = f.surging > 0;

    const tired = f.stamina <= 0;
    const pull = sp.fight * (surging ? 5.2 : 1.15) * (tired ? 0.35 : 1);
    if (holding) {
      const winch = 5.4 * this.reelStats().speed * control;
      f.dist -= (winch - pull * 0.42) * dt;
      f.tension += dt * (surging ? 0.95 : 0.34) * (0.65 + sp.fight * 0.42) / strength;
      f.stamina -= dt * (surging ? 0.1 : 0.34) * control;
      f.reelTickIn -= dt;
      if (f.reelTickIn <= 0) { f.reelTickIn = 0.09; this.emit('reelTick'); }
      if (f.tension > 0.78 && this.rand() < dt * 6) this.emit('strain');
    } else {
      f.dist += pull * dt * 0.72;
      f.tension -= dt * 0.85;
      f.stamina += dt * 0.05;
    }
    f.dist = Math.max(0, f.dist);
    f.tension = clamp(f.tension, 0, 1.15);
    this.rodBend = lerp(this.rodBend, 0.35 + f.tension * 0.75, dt * 10);

    // The fish itself: dragged toward the dock, leaping when it surges.
    const targetX = ANGLER.x + 96 + f.dist * 26;
    f.fishX = lerp(f.fishX, clamp(targetX, 350, 1230), dt * 3.2);
    f.jump = surging ? Math.sin(clamp(1 - f.surging / 1.1, 0, 1) * Math.PI) : Math.max(0, f.jump - dt * 2.2);
    f.fishY = SURFACE_Y + 34 - f.jump * 92 + Math.sin(this.time * 7) * 4;
    if (this.rand() < dt * (surging ? 14 : 3)) this.rippleAt(f.fishX, SURFACE_Y + 5, 30 + this.rand() * 26);
    if (surging && this.rand() < dt * 10) this.splashAt(f.fishX, SURFACE_Y, 0.4);

    if (f.tension >= 1) {
      f.overTension += dt;
      this.shake = Math.min(1, this.shake + dt * 3);
      if (f.overTension > 0.38) return this.loseFish('snap');
    } else f.overTension = Math.max(0, f.overTension - dt * 2);

    if (f.dist >= f.maxDist) return this.loseFish('escape');
    if (f.dist <= 1.1) return this.landFish();
  }

  loseFish(kind) {
    if (kind === 'snap') {
      this.stats.snapped += 1;
      this.say(`The line snapped! The ${this.hooked.species.name} is gone. Ease off when it surges red.`);
      this.emit('snap');
    } else {
      this.stats.escaped += 1;
      this.say(`It ran too far and shook the hook — the ${this.hooked.species.name} escapes.`);
      this.emit('escape');
    }
    this.shake = 0.7;
    this.hooked = null; this.fight = null; this.bobber.active = false;
    this.phase = 'aim';
    this.afterAction();
  }

  landFish() {
    const { species, kg, value, perfect, trophy, depth } = this.hooked;
    const entry = {
      speciesId: species.id, name: species.name, rarity: species.rarity,
      kg, value, depth, time: this.clockLabel(), perfect, trophy,
    };
    this.creel.push(entry);
    this.log.push(entry);
    this.stats.caught += 1;
    this.stats.caughtValue += value;
    if (species.rarity >= 2) this.stats.rareCaught += 1;
    if (depth >= 2) this.stats.deepCaught += 1;
    if (perfect) this.stats.perfectHooks += 1;
    this.stats.heaviestKg = Math.max(this.stats.heaviestKg, kg);
    const seen = this.collection[species.id] ?? { count: 0, bestKg: 0 };
    seen.count += 1; seen.bestKg = Math.max(seen.bestKg, kg);
    this.collection[species.id] = seen;
    this.lastCatch = { ...entry, species, isNew: seen.count === 1 };
    this.phase = 'caught';
    this.hooked = null; this.fight = null; this.bobber.active = false;
    this.splashAt(ANGLER.x + 150, SURFACE_Y, 1.2);
    this.burst(ANGLER.x + 150, SURFACE_Y - 90, RARITIES[species.rarity].color, 16 + species.rarity * 10);
    this.emit('catch', species.rarity);
    this.checkQuests();
  }

  dismissCatch() {
    if (this.phase !== 'caught') return;
    this.phase = 'aim';
    this.emit('click');
    this.afterAction();
  }

  afterAction() {
    if (this.pendingEnd) { this.pendingEnd = false; this.endDay(); }
  }

  checkQuests() {
    for (const q of this.quests) {
      if (!q.done && this.questProgress(q) >= q.target) {
        q.done = true;
        this.coins += q.reward;
        this.say(`Quest complete: ${q.text} — +${q.reward} coins!`);
        this.floaters.push({ x: VIEW.width / 2, y: 150, text: `QUEST +${q.reward} coins`, color: '#7ee2a0', t: 0, life: 2, size: 26 });
        this.emit('quest');
      }
    }
  }

  // ---------- shop ----------
  sellCreel() {
    if (this.creel.length === 0) { this.emit('denied'); return 0; }
    const total = this.creelValue();
    const count = this.creel.length;
    this.coins += total;
    this.stats.soldCoins += total;
    this.totalEarned += total;
    this.creel = [];
    this.say(`Sold ${count} fish for ${total} coins. The market keeper nods approvingly.`);
    this.emit('coin');
    return total;
  }

  buyTackle(trackId) {
    const track = TACKLE.find((t) => t.id === trackId);
    const next = track.levels[this.tackle[trackId] + 1];
    if (!next) { this.emit('denied'); return false; }
    if (this.coins < next.price) { this.say(`Not enough coins for the ${next.name} (${next.price}).`); this.emit('denied'); return false; }
    this.coins -= next.price;
    this.tackle[trackId] += 1;
    this.say(`${next.name} is yours. ${track.blurb}`);
    this.emit('buy');
    return true;
  }

  buyBait(baitId, packs = 1) {
    const bait = BAITS.find((b) => b.id === baitId);
    if (!bait || bait.price === 0) { this.emit('denied'); return false; }
    const cost = bait.price * 5 * packs;
    if (this.coins < cost) { this.say(`A pack of 5 ${bait.name} costs ${cost} coins.`); this.emit('denied'); return false; }
    this.coins -= cost;
    this.baitStock[baitId] = (this.baitStock[baitId] ?? 0) + 5 * packs;
    this.say(`+5 ${bait.name}. The rare ones will notice.`);
    this.emit('buy');
    return true;
  }

  selectBait(index) {
    if (index < 0 || index >= BAITS.length) return;
    this.baitIndex = index;
    const stock = this.baitStock[BAITS[index].id];
    this.say(`Bait: ${BAITS[index].name}${stock === Infinity ? ' (endless)' : ` × ${stock}`}`);
    this.emit('click');
  }

  // ---------- day end ----------
  endDay() {
    this.phase = 'summary';
    this.bobber.active = false;
    this.bestDayWorth = Math.max(this.bestDayWorth, this.dayWorth());
    this.emit('quest');
  }

  nextDay() {
    this.day += 1;
    this.clock = DAY_START + 25;
    this.stats = this.freshStats();
    this.log = [];
    this.rollWeather();
    this.rollQuests();
    this.phase = 'aim';
    this.say(`Day ${this.day} — ${this.weather.name} over Glassmere Lake. The fish are already gossiping.`);
    this.emit('click');
  }

  // ---------- particles ----------
  splashAt(x, y, scale = 1) {
    const n = Math.round(14 * scale);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (this.rand() - 0.5) * 1.7;
      const sp = (90 + this.rand() * 190) * scale;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, gravity: 720, t: 0, life: 0.55 + this.rand() * 0.4, size: 1.6 + this.rand() * 2.6, color: 'rgba(220,245,255,0.9)', kind: 'drop' });
    }
    this.rippleAt(x, y + 4, 44 * scale);
  }

  rippleAt(x, y, grow = 40) {
    this.ripples.push({ x, y, r: 6, grow, t: 0, life: 1.15 });
  }

  burst(x, y, color, n = 24) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2;
      const sp = 40 + this.rand() * 170;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, gravity: 190, drag: 1.4, t: 0, life: 0.8 + this.rand() * 0.7, size: 2 + this.rand() * 3.4, color, kind: 'spark' });
    }
  }

  // ---------- persistence (meta progress only; the day itself is always fresh) ----------
  serializeMeta() {
    return JSON.stringify({
      coins: this.coins, day: this.day, tackle: this.tackle,
      baitStock: Object.fromEntries(Object.entries(this.baitStock).map(([k, v]) => [k, v === Infinity ? -1 : v])),
      collection: this.collection, bestDayWorth: this.bestDayWorth, totalEarned: this.totalEarned,
    });
  }

  applyMeta(json) {
    try {
      const m = JSON.parse(json);
      if (!m || typeof m !== 'object') return;
      this.coins = m.coins ?? this.coins;
      this.day = m.day ?? this.day;
      Object.assign(this.tackle, m.tackle ?? {});
      for (const [k, v] of Object.entries(m.baitStock ?? {})) this.baitStock[k] = v === -1 ? Infinity : v;
      this.collection = m.collection ?? {};
      this.bestDayWorth = m.bestDayWorth ?? 0;
      this.totalEarned = m.totalEarned ?? 0;
      this.rollQuests();
    } catch { /* a corrupt save should never stop the fishing */ }
  }
}
