// The Ember Reach: twelve named worlds, three relic sites, hazards, and the
// home station. Positions are hand-placed so every route is a fuel decision:
// near worlds are safe and poor, far worlds are rich and dangerous.

export const WORLD = { width: 5600, height: 3800, solSeconds: 720 };

export const HOME_STATION = {
  id: 'lantern', name: 'Lantern Station', kind: 'station',
  x: 720, y: 1960, r: 54, hue: '#ffd28a',
  blurb: 'The last lit dock before the dark. Refuel, repair, and come home.',
};

export const PLANETS = [
  { id: 'vesper', name: 'Vesper', type: 'tidal gardens', x: 1320, y: 1560, r: 92,
    colors: ['#7fe7c4', '#1d7a6b', '#0b3d4a'], ring: false, fuel: 22, samples: 2,
    find: 'Glass reeds ring with the tide. The gardens sing at dusk.' },
  { id: 'cinder', name: 'Cinder', type: 'ash desert', x: 1760, y: 2380, r: 78,
    colors: ['#ffb36b', '#c85a2e', '#5e2418'], ring: false, fuel: 30, samples: 2,
    find: 'Black dunes, warm vents, and footprints that are not yours.' },
  { id: 'morrow', name: 'Morrow', type: 'frozen ocean', x: 2180, y: 1120, r: 104,
    colors: ['#cfefff', '#5aa7d6', '#1d4e79'], ring: true, fuel: 18, samples: 3,
    find: 'Something vast moves under the ice, slowly, in circles.' },
  { id: 'halo', name: 'Halo Minor', type: 'ringed orchard', x: 2620, y: 2050, r: 86,
    colors: ['#ffe29a', '#d9903f', '#7a4a1e'], ring: true, fuel: 34, samples: 3,
    find: 'Fruit trees grow in the ring shadow, tended by no one.' },
  { id: 'sable', name: 'Sable', type: 'night jungle', x: 2980, y: 820, r: 96,
    colors: ['#9be15d', '#2e7d4f', '#123524'], ring: false, fuel: 24, samples: 4,
    find: 'The canopy glows where you step. It remembers footsteps.' },
  { id: 'orison', name: 'Orison', type: 'bell crater', x: 3180, y: 2860, r: 88,
    colors: ['#f6c6ea', '#9b5de5', '#3d2a6b'], ring: false, fuel: 28, samples: 4,
    find: 'A crater that tolls once an hour. Nobody wound the bell.' },
  { id: 'kelp', name: 'Kelp Giant', type: 'gas giant', x: 3820, y: 1500, r: 150,
    colors: ['#8ef6e4', '#2a9d8f', '#14524e'], ring: true, fuel: 46, samples: 3,
    find: 'Storms the size of moons braid green ribbons round the equator.' },
  { id: 'anvil', name: 'Anvil', type: 'iron foundry world', x: 4100, y: 2620, r: 82,
    colors: ['#ffd166', '#b5651d', '#4a2c14'], ring: false, fuel: 40, samples: 5,
    find: 'Cold forges line the equator, each stamped with a lantern.' },
  { id: 'widow', name: 'Widow', type: 'comet graveyard', x: 4520, y: 760, r: 74,
    colors: ['#e0e7ff', '#7c8db5', '#2b3350'], ring: false, fuel: 26, samples: 5,
    find: 'Dead comets parked in rows, noses pointing home.' },
  { id: 'ember', name: 'Ember Prime', type: 'molten heart', x: 4780, y: 1980, r: 118,
    colors: ['#fff3b0', '#ff8500', '#8a2b06'], ring: false, fuel: 58, samples: 6,
    find: 'The Reach was lit from here. The hearth is still warm.' },
  { id: 'quiet', name: 'Quietus', type: 'silent archive', x: 5080, y: 3120, r: 90,
    colors: ['#d8f3dc', '#74a57f', '#24402e'], ring: true, fuel: 36, samples: 6,
    find: 'Stone shelves hold weather from a thousand dead summers.' },
  { id: 'last', name: 'Last Light', type: 'edge beacon world', x: 5260, y: 1180, r: 70,
    colors: ['#ffffff', '#ffc8dd', '#6d597a'], ring: false, fuel: 44, samples: 7,
    find: 'A lighthouse with no keeper, still turning for you.' },
];

export const RELIC_SITES = [
  { id: 'derelict', name: 'Derelict Choir', kind: 'derelict', x: 2750, y: 1550, r: 40,
    relic: 'Choir Relic', find: 'A choir ship, silent, holding one perfect note.' },
  { id: 'comet', name: 'Pilgrim Comet', kind: 'comet', x: 4300, y: 1180, r: 36,
    relic: 'Pilgrim Relic', find: 'Ice carved with route prayers in twelve hands.' },
  { id: 'vault', name: 'Sunken Vault', kind: 'vault', x: 4680, y: 2820, r: 44,
    relic: 'Vault Relic', find: 'A vault sunk in starlight, waiting for a lantern.' },
];

export const STORMS = [
  { x: 2400, y: 2620, r: 420, name: 'Ash Squall' },
  { x: 3960, y: 880, r: 460, name: 'Glass Storm' },
  { x: 4920, y: 2400, r: 400, name: 'Ember Gale' },
];

export const ASTEROID_FIELDS = [
  { x: 2050, y: 1780, r: 340, count: 26 },
  { x: 3520, y: 2220, r: 380, count: 30 },
  { x: 4520, y: 1620, r: 320, count: 24 },
];

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildAsteroids(seed) {
  const rand = seededRandom(seed * 7919 + 13);
  const rocks = [];
  for (const field of ASTEROID_FIELDS) {
    for (let i = 0; i < field.count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * field.r;
      rocks.push({
        x: field.x + Math.cos(a) * d, y: field.y + Math.sin(a) * d,
        r: 9 + rand() * 19, spin: rand() * Math.PI * 2,
        drift: (rand() - 0.5) * 14, seed: rand() * 100,
      });
    }
  }
  return rocks;
}

export function buildStars(seed) {
  const rand = seededRandom(seed * 104729 + 7);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rand() * WORLD.width, y: rand() * WORLD.height,
      r: 0.7 + rand() * 2.1, layer: 0.25 + rand() * 0.75,
      warm: rand() > 0.72, tw: rand() * Math.PI * 2,
    });
  }
  return stars;
}

export function buildNebulae(seed) {
  const rand = seededRandom(seed * 31 + 101);
  const hues = ['255,138,61', '64,224,208', '155,93,229', '255,105,150', '90,167,214'];
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    clouds.push({
      x: rand() * WORLD.width, y: rand() * WORLD.height,
      r: 260 + rand() * 620, hue: hues[i % hues.length],
      alpha: 0.05 + rand() * 0.09,
    });
  }
  return clouds;
}
