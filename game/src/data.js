// Emberfall Angler — static game data: the lake, its fish, tackle, weather and quests.
// Everything here is original to this entry: species, names, prices and flavour text.

export const VIEW = { width: 1280, height: 720 };
export const SURFACE_Y = 452;          // where sky ends and Glassmere Lake begins
export const DOCK = { x: 0, y: 486, w: 318, postY: 560 };
export const ANGLER = { x: 228, feetY: 486 };
export const DAY_START = 6 * 60;       // minutes after midnight: first light
export const DAY_END = 20 * 60 + 30;   // last cast before the lanterns come on
export const DAY_LENGTH_SEC = 300;     // one full day of fishing in five real minutes

// Depth bands under the surface. A lure hanging in a band mostly meets that band's fish,
// which is how the player hunts: shallow for panfish, the abyss for the old legends.
export const DEPTHS = [
  { id: 'shallows', name: 'Sunlit Shallows', top: 470, bottom: 536, tint: 'rgba(255,214,140,0.10)' },
  { id: 'midwater', name: 'Midwater',        top: 536, bottom: 602, tint: 'rgba(90,180,220,0.08)' },
  { id: 'deep',     name: 'The Deep Shelf',  top: 602, bottom: 662, tint: 'rgba(40,90,170,0.14)' },
  { id: 'abyss',    name: 'Ember Abyss',     top: 662, bottom: 714, tint: 'rgba(24,30,90,0.22)' },
];

export const RARITIES = [
  { id: 'common',    name: 'Common',    stars: 1, color: '#cfd8dc', glow: 'rgba(207,216,220,0.0)' },
  { id: 'uncommon',  name: 'Uncommon',  stars: 2, color: '#7ee2a0', glow: 'rgba(126,226,160,0.35)' },
  { id: 'rare',      name: 'Rare',      stars: 3, color: '#5ec8ff', glow: 'rgba(94,200,255,0.45)' },
  { id: 'epic',      name: 'Epic',      stars: 4, color: '#c792ff', glow: 'rgba(199,146,255,0.55)' },
  { id: 'legendary', name: 'Legendary', stars: 5, color: '#ffc94d', glow: 'rgba(255,201,77,0.65)' },
];

// body/belly/fin are the palette the renderer paints each species with; pattern picks the
// markings (stripes, spots, bands, speckles, plain, glow). fight is how hard it pulls,
// stamina how long the duel lasts, valuePerKg the market price before rarity multipliers.
export const SPECIES = [
  { id: 'minnow',    name: 'Copper Minnow',     rarity: 0, depth: 0, kg: [0.05, 0.4],  valuePerKg: 14,  fight: 0.25, stamina: 0.5, body: '#c98a4b', belly: '#f2d7ae', fin: '#8a5a2b', pattern: 'plain',   times: ['day'],            blurb: 'A pocketful of copper that never stops wriggling.' },
  { id: 'perch',     name: 'Ember Perch',       rarity: 0, depth: 0, kg: [0.2, 1.1],   valuePerKg: 22,  fight: 0.4,  stamina: 0.8, body: '#e07b39', belly: '#ffd9a0', fin: '#9c4a1e', pattern: 'stripes', times: ['dawn', 'day'],    blurb: 'Its fins flare like banked coals at first light.' },
  { id: 'bluegill',  name: 'Glass Bluegill',    rarity: 0, depth: 0, kg: [0.15, 0.8],  valuePerKg: 20,  fight: 0.35, stamina: 0.7, body: '#4f9db8', belly: '#cfeef2', fin: '#2c6478', pattern: 'bands',   times: ['day'],            blurb: 'Nearly transparent until the sun catches its cheek.' },
  { id: 'dace',      name: 'Pale Dace',         rarity: 0, depth: 1, kg: [0.2, 0.9],   valuePerKg: 18,  fight: 0.45, stamina: 0.8, body: '#a8b8a0', belly: '#eef2e2', fin: '#6d7f63', pattern: 'plain',   times: ['day', 'dusk'],    blurb: 'A quiet silver thread stitching the midwater.' },
  { id: 'trout',     name: 'Rainbow Trout',     rarity: 1, depth: 0, kg: [0.5, 2.6],   valuePerKg: 46,  fight: 0.8,  stamina: 1.2, body: '#7fae8e', belly: '#f6e3c8', fin: '#c96f5a', pattern: 'speckles', times: ['dawn', 'dusk'],  blurb: 'Wears the whole weather report down its flank.' },
  { id: 'catfish',   name: 'Mudwhisker Catfish', rarity: 1, depth: 2, kg: [1.2, 6.5],  valuePerKg: 34,  fight: 0.9,  stamina: 1.6, body: '#5d5a6e', belly: '#b9b3c4', fin: '#3c3a4a', pattern: 'plain',   times: ['dusk', 'night'],  blurb: 'Tastes the lake floor with whiskers older than the dock.' },
  { id: 'pike',      name: 'Fen Pike',          rarity: 1, depth: 1, kg: [1.0, 5.0],   valuePerKg: 52,  fight: 1.0,  stamina: 1.3, body: '#5e7d4f', belly: '#d9e6bd', fin: '#3d5531', pattern: 'spots',   times: ['day'],            blurb: 'A green torpedo with a grin full of needles.' },
  { id: 'koi',       name: 'Lantern Koi',       rarity: 2, depth: 0, kg: [0.8, 3.4],   valuePerKg: 120, fight: 0.7,  stamina: 1.1, body: '#f4f0e6', belly: '#fffaf0', fin: '#e2543e', pattern: 'spots',   times: ['dawn', 'dusk'],   blurb: 'Escaped from some rich garden a century ago. Still smug.' },
  { id: 'salmon',    name: 'Glassmere Salmon',  rarity: 2, depth: 1, kg: [1.8, 7.5],   valuePerKg: 88,  fight: 1.3,  stamina: 1.8, body: '#8fb6c9', belly: '#f2d7d0', fin: '#54707f', pattern: 'speckles', times: ['dawn', 'day'],   blurb: 'Leaps at the falls just to prove it can.' },
  { id: 'sturgeon',  name: 'Old Sturgeon',      rarity: 2, depth: 2, kg: [4, 18],      valuePerKg: 74,  fight: 1.2,  stamina: 2.4, body: '#6e6a5e', belly: '#cfc9b4', fin: '#49463c', pattern: 'bands',   times: ['day', 'night'],   blurb: 'Armoured, patient, and entirely unimpressed by you.' },
  { id: 'eel',       name: 'Storm Eel',         rarity: 2, depth: 2, kg: [0.6, 3.2],   valuePerKg: 96,  fight: 1.1,  stamina: 1.5, body: '#3e5f7a', belly: '#a8c8dc', fin: '#27435a', pattern: 'plain',   times: ['night', 'dusk'],  blurb: 'It crackles faintly. Gloves are not a bad idea.' },
  { id: 'moonfish',  name: 'Moonmoth Fish',     rarity: 3, depth: 1, kg: [0.4, 1.6],   valuePerKg: 260, fight: 0.9,  stamina: 1.2, body: '#cfd6f2', belly: '#ffffff', fin: '#8f9bd8', pattern: 'glow',    times: ['night', 'dusk'],  blurb: 'Drawn to lantern light, soft as a held breath.' },
  { id: 'emberfin',  name: 'Emberfin Char',     rarity: 3, depth: 2, kg: [1.0, 4.2],   valuePerKg: 230, fight: 1.5,  stamina: 1.9, body: '#7a3b2e', belly: '#ffb37a', fin: '#ff7a3c', pattern: 'speckles', times: ['dawn', 'night'], blurb: 'Its belly glows like the last coal in the grate.' },
  { id: 'crystal',   name: 'Crystal Carp',      rarity: 3, depth: 3, kg: [2.0, 8.0],   valuePerKg: 310, fight: 1.4,  stamina: 2.2, body: '#bfe8f2', belly: '#ffffff', fin: '#7ac4dc', pattern: 'glow',    times: ['night'],          blurb: 'You can watch its heart beat through the glass of it.' },
  { id: 'golden',    name: 'Golden Tench',      rarity: 4, depth: 3, kg: [1.5, 5.5],   valuePerKg: 620, fight: 1.6,  stamina: 2.4, body: '#e8b73c', belly: '#ffe9a8', fin: '#b8861e', pattern: 'glow',    times: ['dawn', 'dusk'],   blurb: 'The village swears it grants wishes. The village also swears a lot.' },
  { id: 'leviathan', name: 'Glassmere Leviathan', rarity: 4, depth: 3, kg: [12, 42],   valuePerKg: 540, fight: 2.2,  stamina: 3.4, body: '#2e4a66', belly: '#7fa8c4', fin: '#1c3247', pattern: 'bands',   times: ['night'],          blurb: 'The lake keeps one secret, and it has fins.' },
  { id: 'sunfish',   name: 'Sunspill Sunfish',  rarity: 1, depth: 0, kg: [0.3, 1.4],   valuePerKg: 40,  fight: 0.5,  stamina: 0.9, body: '#e8a33c', belly: '#ffe3ae', fin: '#b8742a', pattern: 'bands',   times: ['day'],            blurb: 'A dropped coin of sunlight that learned to swim.' },
  { id: 'ghost',     name: 'Pale Ghostling',    rarity: 3, depth: 3, kg: [0.3, 1.2],   valuePerKg: 380, fight: 1.0,  stamina: 1.3, body: '#e6e2f0', belly: '#ffffff', fin: '#b8b0d4', pattern: 'glow',    times: ['night'],          blurb: 'Half here, half somewhere colder.' },
];

export const RARITY_VALUE_MULT = [1, 1.25, 1.7, 2.6, 4.2];
export const RARITY_WEIGHT = [100, 42, 15, 4.5, 1.1]; // base encounter weights per rarity

// Tackle the dockside shop sells. Each track levels up; stats fold into the simulation.
export const TACKLE = [
  { id: 'rod',     name: 'Rod',     icon: 'rod',     levels: [
    { name: 'Willow Switch',   price: 0,   cast: 1.0,  control: 1.0 },
    { name: 'Bamboo Fly Rod',  price: 140, cast: 1.14, control: 1.12 },
    { name: 'Carbon Ember Rod', price: 420, cast: 1.28, control: 1.26 },
    { name: 'Glassmere Master Rod', price: 1100, cast: 1.45, control: 1.45 },
  ], blurb: 'Farther casts, steadier hands in the fight.' },
  { id: 'line',    name: 'Line',    icon: 'line',    levels: [
    { name: 'Twine',           price: 0,   strength: 1.0 },
    { name: 'Braided Silk',    price: 110, strength: 1.25 },
    { name: 'Stormwire',       price: 360, strength: 1.55 },
    { name: 'Leviathan Cable', price: 950, strength: 1.95 },
  ], blurb: 'Tension the line forgives before snapping.' },
  { id: 'reel',    name: 'Reel',    icon: 'reel',    levels: [
    { name: 'Wooden Spool',    price: 0,   speed: 1.0 },
    { name: 'Brass Reel',      price: 130, speed: 1.22 },
    { name: 'Emberwind Reel',  price: 400, speed: 1.48 },
    { name: 'Tidecaller Reel', price: 1050, speed: 1.8 },
  ], blurb: 'Winch speed while you hold to reel.' },
  { id: 'lantern', name: 'Lantern', icon: 'lantern', levels: [
    { name: 'No Lantern',      price: 0,   duskBonus: 0 },
    { name: 'Tin Lantern',     price: 160, duskBonus: 0.5 },
    { name: 'Mothlight Lamp',  price: 480, duskBonus: 1.0 },
  ], blurb: 'Draws rare dusk fish to your lure.' },
  { id: 'creel',   name: 'Creel',   icon: 'creel',   levels: [
    { name: 'Small Basket',    price: 0,   capacity: 8 },
    { name: 'Wicker Creel',    price: 120, capacity: 14 },
    { name: 'Market Hamper',   price: 380, capacity: 24 },
  ], blurb: 'Fish you can carry before selling.' },
];

// Bait is consumed per cast that gets a bite; better bait tilts rarity and bite speed.
export const BAITS = [
  { id: 'worm',   name: 'Garden Worm',  price: 0,  rarityBoost: 0,    biteSpeed: 1.0,  color: '#b06a5a' },
  { id: 'cricket', name: 'Cricket',     price: 6,  rarityBoost: 0.35, biteSpeed: 1.25, color: '#7a9a4f' },
  { id: 'minnowbait', name: 'Shiner Bait', price: 14, rarityBoost: 0.8, biteSpeed: 1.15, color: '#9fc4d8' },
  { id: 'glowgrub', name: 'Glow Grub',  price: 30, rarityBoost: 1.6,  biteSpeed: 1.4,  color: '#b8f26d' },
  { id: 'embermoth', name: 'Ember Moth', price: 65, rarityBoost: 2.6, biteSpeed: 1.3,  color: '#ffb37a' },
];

export const WEATHERS = [
  { id: 'sunny',    name: 'Golden Sun',   bite: 1.0,  rare: 1.0,  sky: 0 },
  { id: 'breeze',   name: 'Lake Breeze',  bite: 1.15, rare: 1.0,  sky: 1 },
  { id: 'overcast', name: 'Soft Overcast', bite: 1.3, rare: 1.15, sky: 2 },
  { id: 'rain',     name: 'Warm Rain',    bite: 1.5,  rare: 1.3,  sky: 3 },
  { id: 'mist',     name: 'Morning Mist', bite: 1.2,  rare: 1.45, sky: 4 },
];

export const QUEST_TEMPLATES = [
  { id: 'catch-count', text: (n) => `Land ${n} fish today`,        target: [4, 6, 8],   reward: [60, 100, 150] },
  { id: 'rare-count',  text: (n) => `Land ${n} rare-or-better fish`, target: [1, 2, 3], reward: [120, 220, 360] },
  { id: 'earn',        text: (n) => `Catch fish worth ${n} coins`, target: [250, 500, 900], reward: [70, 130, 220] },
  { id: 'heavy',       text: (n) => `Land a fish over ${n} kg`,     target: [2, 4, 7],   reward: [90, 170, 300] },
  { id: 'deep',        text: (n) => `Land ${n} fish from the deep`, target: [1, 2, 3],   reward: [110, 200, 320] },
];

export const HELP_LINES = [
  ['Aim', 'Move the mouse — the dotted arc is your cast'],
  ['Cast', 'Hold mouse / Space to charge power, release to throw'],
  ['Depth', 'W / S (or ↑ / ↓) raise and sink the lure between bands'],
  ['Hook', 'When the ! flashes, click or tap Space — fast!'],
  ['Fight', 'Hold to reel, release when the fish surges red'],
  ['Bait', 'Keys 1–5 swap bait · B shop · J journal · N end day'],
];
