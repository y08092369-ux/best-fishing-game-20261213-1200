// Emberfall Angler — screenshot scenes behind ?shot=title|fight|journal|shop.
// Each scene stages a real moment of the game by driving the actual simulation state
// (a hooked fish mid-leap, a journal with a day's catches, a shop mid-upgrade) so the
// frames show exactly what a player sees, deterministically for a given seed.

import { SPECIES, SURFACE_Y } from './data.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function addCatch(game, id, kg, value, depth, time, extra = {}) {
  const sp = species(id);
  const entry = { speciesId: id, name: sp.name, rarity: sp.rarity, kg, value, depth, time, perfect: false, trophy: false, ...extra };
  game.creel.push(entry);
  game.log.push(entry);
  game.stats.caught += 1;
  game.stats.caughtValue += value;
  if (sp.rarity >= 2) game.stats.rareCaught += 1;
  if (depth >= 2) game.stats.deepCaught += 1;
  game.stats.heaviestKg = Math.max(game.stats.heaviestKg, kg);
  const seen = game.collection[id] ?? { count: 0, bestKg: 0 };
  seen.count += 1; seen.bestKg = Math.max(seen.bestKg, kg);
  game.collection[id] = seen;
  return entry;
}

/** A believable mid-game day: some coins, better tackle, a creel with a story in it. */
function stageMidGame(game) {
  game.screen = 'play';
  game.day = 3;
  game.coins = 486;
  game.tackle = { rod: 1, line: 1, reel: 1, lantern: 1, creel: 1 };
  game.baitStock = { worm: Infinity, cricket: 7, minnowbait: 5, glowgrub: 3, embermoth: 0 };
  game.baitIndex = 2;
  game.bestDayWorth = 912;
  game.stats.casts = 14;
  game.stats.perfectHooks = 2;
  game.stats.soldCoins = 214;
  addCatch(game, 'perch', 0.84, 19, 0, '06:42');
  addCatch(game, 'trout', 1.92, 110, 0, '07:15', { perfect: true });
  addCatch(game, 'pike', 3.41, 222, 1, '09:03');
  addCatch(game, 'koi', 2.26, 462, 0, '11:47');
  addCatch(game, 'catfish', 4.88, 208, 2, '13:20');
  addCatch(game, 'salmon', 4.15, 621, 1, '15:36', { perfect: true });
  addCatch(game, 'sunfish', 0.96, 48, 0, '16:58');
  game.collection.minnow = { count: 6, bestKg: 0.31 };
  game.collection.bluegill = { count: 4, bestKg: 0.72 };
  game.collection.dace = { count: 3, bestKg: 0.8 };
  game.collection.sturgeon = { count: 1, bestKg: 9.4 };
  game.collection.moonfish = { count: 1, bestKg: 1.1 };
}

export function stageShot(name, game) {
  if (name === 'fight') {
    // Golden hour, a Glassmere Salmon leaping on a taut line, tension in the red.
    stageMidGame(game);
    game.clock = 17 * 60 + 52;
    game.weather = { id: 'breeze', name: 'Lake Breeze', bite: 1.15, rare: 1.0, sky: 1 };
    game.phase = 'fight';
    game.hooked = { species: species('salmon'), kg: 5.62, value: 841, perfect: true, trophy: false, depth: 1 };
    game.fight = {
      dist: 13.4, maxDist: 34, tension: 0.84, overTension: 0,
      stamina: 0.9, surgeIn: 2.2, surging: 0.62, surgeWarn: 0,
      fishX: 742, fishY: SURFACE_Y - 58, jump: 0.92, reelTickIn: 0,
    };
    game.rodBend = 0.95;
    game.bobber.active = true;
    game.bobber.x = 742;
    for (let i = 0; i < 3; i++) game.rippleAt(742 + (i - 1) * 46, SURFACE_Y + 7, 30);
    game.splashAt(742, SURFACE_Y, 1.25);
    game.floaters.push({ x: 742, y: SURFACE_Y - 168, text: 'PERFECT HOOK! +15%', color: '#ffd94d', t: 0.25, life: 1.6, size: 25 });
    game.say('Something big is on — hold to reel, release when it surges!', 9);
    return;
  }
  if (name === 'journal') {
    // Dusk, journal open over the lake: the log, the day's worth, the collection.
    stageMidGame(game);
    game.clock = 18 * 60 + 41;
    game.phase = 'aim';
    game.overlay = 'journal';
    game.rodBend = 0.1;
    return;
  }
  if (name === 'shop') {
    // Late afternoon at the dockside shop, creel ready to sell, upgrades on the shelf.
    stageMidGame(game);
    game.clock = 16 * 60 + 24;
    game.phase = 'aim';
    game.overlay = 'shop';
    game.rodBend = 0.1;
    return;
  }
  if (name === 'caught') {
    stageMidGame(game);
    game.clock = 18 * 60 + 12;
    const entry = addCatch(game, 'emberfin', 3.18, 1902, 2, '18:12', { trophy: true });
    game.lastCatch = { ...entry, species: species('emberfin'), isNew: true };
    game.phase = 'caught';
    game.burst(640, 300, '#c792ff', 42);
    return;
  }
  // title: first light, mist on the water, line already out.
  game.screen = 'title';
  game.clock = 6 * 60 + 38;
  game.weather = { id: 'mist', name: 'Morning Mist', bite: 1.2, rare: 1.45, sky: 4 };
  game.tackle.lantern = 1;
  game.rodBend = 0.22;
  game.rippleAt(856, SURFACE_Y + 6, 34);
  game.rippleAt(856, SURFACE_Y + 6, 18);
}
