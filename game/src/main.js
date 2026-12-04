// Lanternfall: fly the lantern ship, scan and chart twelve ember worlds,
// land for fuel and samples, recover three relics, and dock home before
// the sol timer runs out. Thrust and drift, gravity wells, storms, rocks.

import {
  WORLD, HOME_STATION, PLANETS, RELIC_SITES, STORMS,
  buildAsteroids, buildStars, buildNebulae,
} from './world-data.js';
import { drawScene, VIEW } from './render-scene.js';
import { applyShotState } from './screenshot-states.js';
import {
  unlockAudio, toggleMute, playScan, playDiscovery, playRelic,
  playThud, playDock, playAlarm, playThrustTick,
} from './audio-synth.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
document.getElementById('fallback')?.remove();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

function freshState() {
  return {
    t: 0, mode: 'play', chartOpen: false, shake: 0, score: 0,
    timer: WORLD.solSeconds, loseReason: '',
    ship: {
      x: HOME_STATION.x + 190, y: HOME_STATION.y - 40, vx: 30, vy: 0,
      angle: 0, fuel: 100, hull: 100, energy: 100,
      thrusting: false, boosting: false,
    },
    cam: { x: 0, y: 0 }, keys: new Set(), waypoint: null, near: null,
    scan: { active: false, r: 0, max: 900, hit: new Set() },
    banner: null, landedOn: null, particles: [], floaters: [],
    planets: PLANETS.map((p) => ({ ...p, discovered: false, scanned: false, sampled: false, harvested: false })),
    sites: RELIC_SITES.map((site) => ({ ...site, discovered: false, claimed: false })),
    station: { ...HOME_STATION },
    storms: STORMS, asteroids: buildAsteroids(seed),
    stars: buildStars(seed), nebulae: buildNebulae(seed),
    samples: 0, relics: 0, credits: 0, charted: 0,
    upgrades: {}, log: [
      { title: 'Departure', text: 'Lantern Station astern. Chart 8 worlds, recover 3 relics, come home.' },
      { title: 'First signal', text: 'Vesper glows east. Space scans; E lands when close.' },
    ],
  };
}

let s = applyShotState(freshState(), shot);
let last = performance.now();
let thrustTickAt = 0;
let alarmAt = 0;

function addLog(title, text) {
  s.log.push({ title, text });
  if (s.log.length > 40) s.log.shift();
}

function banner(title, text) {
  s.banner = { title, text, until: s.t + 4.2 };
}

function floater(x, y, text) {
  s.floaters.push({ x, y, text, life: 1.4 });
}

function recomputeScore() {
  s.score = s.charted * 100 + s.relics * 250 + s.samples * 40 + s.credits
    + (s.mode === 'won' ? Math.round(s.timer) * 2 : 0);
}

function grantUpgrade(name, text) {
  if (s.upgrades[name]) return;
  s.upgrades[name] = true;
  addLog(`${name} fitted`, text);
  banner(`⚙ ${name.toUpperCase()}`, text);
  playRelic();
}

function discoverPlanet(p, byScan) {
  if (p.discovered) return;
  p.discovered = true;
  p.scanned = true;
  s.charted++;
  s.credits += 40 + Math.round(Math.hypot(p.x - s.station.x, p.y - s.station.y) / 60);
  addLog(`${p.name} charted`, p.find);
  banner(`✦ ${p.name.toUpperCase()} CHARTED`, `${p.type} · ${s.charted}/12 worlds · E to land`);
  floater(p.x, p.y - p.r - 44, `+charted ${s.charted}/12`);
  playDiscovery();
  if (s.charted === 3) grantUpgrade('Wide Array', 'Scan range up. Far signals resolve sooner.');
  if (s.charted === 6) grantUpgrade('Aegis Shield', 'Hull damage halved. Storms hurt less.');
  if (byScan) s.ship.energy = Math.min(100, s.ship.energy + 12);
  recomputeScore();
}

function startScan() {
  if (s.mode !== 'play' || s.scan.active) return;
  if (s.ship.energy < 30) {
    banner('SCAN ENERGY LOW', 'energy refills over time — drift and wait');
    playAlarm();
    return;
  }
  s.ship.energy -= 30;
  s.scan = {
    active: true, r: 20,
    max: s.upgrades['Wide Array'] ? 1350 : 900,
    hit: new Set(),
  };
  playScan();
}

function updateScan(dt) {
  if (!s.scan.active) return;
  s.scan.r += 760 * dt;
  for (const p of s.planets) {
    const d = Math.hypot(p.x - s.ship.x, p.y - s.ship.y);
    if (!p.discovered && d <= s.scan.r && d <= s.scan.max && !s.scan.hit.has(p.id)) {
      s.scan.hit.add(p.id);
      discoverPlanet(p, true);
    }
  }
  for (const site of s.sites) {
    const d = Math.hypot(site.x - s.ship.x, site.y - s.ship.y);
    if (!site.discovered && d <= s.scan.r && d <= s.scan.max) {
      site.discovered = true;
      addLog(`${site.name} revealed`, site.find);
      banner(`✦ ${site.name.toUpperCase()}`, `${site.relic} aboard — fly close, press E`);
      playRelic();
    }
  }
  if (s.scan.r >= s.scan.max) s.scan.active = false;
}

function nearestInteractable() {
  const candidates = [];
  for (const p of s.planets) {
    const d = Math.hypot(p.x - s.ship.x, p.y - s.ship.y);
    if (d < p.r + 150) {
      candidates.push({ d, verb: 'land on', name: p.name, hint: 'fuel, samples, or a deep survey', planet: p });
    }
  }
  for (const site of s.sites) {
    const d = Math.hypot(site.x - s.ship.x, site.y - s.ship.y);
    if (d < site.r + 130 && !site.claimed) {
      candidates.push({ d, verb: 'board', name: site.discovered ? site.name : 'the relic signal', hint: 'recover the relic aboard', site });
    }
  }
  const sd = Math.hypot(s.station.x - s.ship.x, s.station.y - s.ship.y);
  if (sd < s.station.r + 160) {
    candidates.push({
      d: sd, verb: 'dock at', name: 'Lantern Station',
      hint: s.charted >= 8 && s.relics >= 3 ? 'all objectives met — dock to win!' : 'refuel + repair · win needs 8 charted, 3 relics',
      station: true,
    });
  }
  candidates.sort((a, b) => a.d - b.d);
  return candidates[0] || null;
}

function interact() {
  if (s.mode !== 'play' || !s.near) return;
  if (s.near.planet) {
    const p = s.near.planet;
    if (!p.discovered) discoverPlanet(p, false);
    s.mode = 'landed';
    s.landedOn = p;
    s.ship.vx *= 0.2; s.ship.vy *= 0.2;
    playDock();
    return;
  }
  if (s.near.site) {
    const site = s.near.site;
    site.claimed = true;
    site.discovered = true;
    s.relics++;
    s.credits += 150;
    addLog(`✦ ${site.relic} recovered`, site.find);
    banner(`✦ ${site.relic.toUpperCase()}`, `${s.relics}/3 relics aboard`);
    floater(site.x, site.y - 70, `relic ${s.relics}/3`);
    playRelic();
    if (s.relics === 1) grantUpgrade('Ember Scoop', 'Fuel trickles back near bright worlds.');
    if (s.relics === 2) grantUpgrade('Ion Keel', 'Boost burns half the fuel.');
    recomputeScore();
    return;
  }
  if (s.near.station) {
    playDock();
    if (s.charted >= 8 && s.relics >= 3) {
      s.mode = 'won';
      addLog('Home dock reached', 'Three relics aboard. The Reach is lit again.');
      recomputeScore();
      playRelic();
      return;
    }
    const fuelBefore = s.ship.fuel;
    s.ship.fuel = 100;
    s.ship.hull = Math.min(100, s.ship.hull + 45);
    s.credits = Math.max(0, s.credits - 30);
    addLog('Docked at Lantern Station', `Refuelled +${Math.round(100 - fuelBefore)}, hull patched. Chart ${s.charted}/8, relics ${s.relics}/3.`);
    banner('⚓ DOCKED — REFUELLED', `chart ${s.charted}/8 · relics ${s.relics}/3 · the far worlds pay more`);
    recomputeScore();
  }
}

function landingChoice(n) {
  if (s.mode !== 'landed' || !s.landedOn) return;
  const p = s.landedOn;
  if (n === 1) {
    const gain = p.harvested ? Math.round(p.fuel / 3) : p.fuel;
    p.harvested = true;
    s.ship.fuel = Math.min(100, s.ship.fuel + gain);
    s.timer = Math.max(0, s.timer - 18);
    addLog(`Fuel harvested on ${p.name}`, `+${gain} fuel skimmed from the upper air. 18s of sol spent.`);
    banner(`⛽ +${gain} FUEL`, `${p.name} · fuel ${Math.round(s.ship.fuel)}`);
  } else if (n === 2) {
    const gain = p.sampled ? 1 : p.samples;
    p.sampled = true;
    s.samples += gain;
    addLog(`Samples taken on ${p.name}`, `+${gain} 🧪 in the hold. They pay when you dock home.`);
    banner(`🧪 +${gain} SAMPLES`, `${p.name} · hold ${s.samples}`);
  } else {
    const gain = 60 + s.charted * 12;
    s.credits += gain;
    s.ship.energy = 100;
    const next = s.planets.find((pl) => !pl.discovered);
    addLog(`Deep survey of ${p.name}`, next
      ? `+${gain} credits. Surveyors mark ${next.name} as the next signal.`
      : `+${gain} credits. Every world is charted.`);
    if (next) s.waypoint = { x: next.x, y: next.y };
    banner(`◉ +${gain} CREDITS`, next ? `next signal: ${next.name}` : 'the Reach is fully charted');
  }
  playDiscovery();
  s.mode = 'play';
  s.landedOn = null;
  recomputeScore();
}

function damage(amount, why) {
  const real = s.upgrades['Aegis Shield'] ? amount / 2 : amount;
  s.ship.hull -= real;
  s.shake = Math.min(16, 6 + real);
  playThud();
  if (s.ship.hull <= 0) {
    s.ship.hull = 0;
    s.mode = 'lost';
    s.loseReason = why;
    addLog('Hull breached', why);
    recomputeScore();
  }
}

function update(dt) {
  if (s.mode === 'paused' || s.mode === 'won' || s.mode === 'lost') return;
  s.t += dt;
  if (shot && s.mode === 'landed') return;
  if (s.mode === 'landed') return;
  s.timer -= dt;
  if (s.timer <= 0) {
    s.timer = 0;
    s.mode = 'lost';
    s.loseReason = 'The sol timer ran out and the dark closed over the Reach.';
    addLog('Darkfall', s.loseReason);
    recomputeScore();
    return;
  }
  const ship = s.ship;
  const turn = 2.9;
  if (s.keys.has('a') || s.keys.has('arrowleft')) ship.angle -= turn * dt;
  if (s.keys.has('d') || s.keys.has('arrowright')) ship.angle += turn * dt;
  const wantThrust = s.keys.has('w') || s.keys.has('arrowup');
  const wantBrake = s.keys.has('s') || s.keys.has('arrowdown');
  ship.boosting = (s.keys.has('shift')) && wantThrust && ship.fuel > 0;
  ship.thrusting = wantThrust && ship.fuel > 0;
  if (ship.thrusting) {
    const accel = ship.boosting ? 460 : 275;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    const burn = ship.boosting ? (s.upgrades['Ion Keel'] ? 2.4 : 4.8) : 1.55;
    ship.fuel = Math.max(0, ship.fuel - burn * dt);
    if (s.t - thrustTickAt > 0.14) { thrustTickAt = s.t; playThrustTick(); }
    s.particles.push({
      x: ship.x - Math.cos(ship.angle) * 30 + (Math.random() - 0.5) * 8,
      y: ship.y - Math.sin(ship.angle) * 30 + (Math.random() - 0.5) * 8,
      r: ship.boosting ? 11 : 8, life: 1,
    });
  }
  if (wantBrake && ship.fuel > 0) {
    ship.vx *= Math.max(0, 1 - 1.7 * dt);
    ship.vy *= Math.max(0, 1 - 1.7 * dt);
    ship.fuel = Math.max(0, ship.fuel - 0.7 * dt);
  }
  // Gravity wells: close passes bend the route, for free or for keeps.
  for (const p of s.planets) {
    const dx = p.x - ship.x;
    const dy = p.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < p.r * 3.4 && d > p.r + 6) {
      const pull = 5200 * p.r / (d * d) * 60;
      ship.vx += dx / d * Math.min(pull, 150) * dt;
      ship.vy += dy / d * Math.min(pull, 150) * dt;
    }
    if (d < p.r + 16) {
      const nx = (ship.x - p.x) / d;
      const ny = (ship.y - p.y) / d;
      ship.x = p.x + nx * (p.r + 17);
      ship.y = p.y + ny * (p.r + 17);
      const impact = Math.abs(ship.vx * nx + ship.vy * ny);
      ship.vx = nx * Math.max(60, impact * 0.55);
      ship.vy = ny * Math.max(60, impact * 0.55);
      if (impact > 130) damage((impact - 110) / 9, `You struck ${p.name} too fast. Land with E, gently.`);
      else banner(`LOW ORBIT — ${p.name.toUpperCase()}`, 'press E to land');
    }
  }
  for (const storm of s.storms) {
    const d = Math.hypot(storm.x - ship.x, storm.y - ship.y);
    if (d < storm.r) {
      ship.vx += Math.sin(s.t * 2.1) * 130 * dt;
      ship.vy += Math.cos(s.t * 1.7) * 130 * dt;
      ship.energy = Math.max(0, ship.energy - 9 * dt);
      if (s.t - alarmAt > 2.4) {
        alarmAt = s.t;
        banner(`⚠ ${storm.name.toUpperCase()}`, 'scan energy draining — boost out or ride it');
        playAlarm();
      }
    }
  }
  for (const rock of s.asteroids) {
    rock.x += Math.cos(rock.seed) * rock.drift * dt;
    rock.y += Math.sin(rock.seed) * rock.drift * dt;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.r + 17) {
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.x = rock.x + nx * (rock.r + 18);
      ship.y = rock.y + ny * (rock.r + 18);
      const speed = Math.hypot(ship.vx, ship.vy);
      ship.vx = nx * 120;
      ship.vy = ny * 120;
      if (speed > 90) damage(6 + speed / 28, 'An asteroid field tore the lantern hull open.');
    }
  }
  // Drift: space keeps your velocity, drag is only a whisper.
  const drag = Math.max(0, 1 - 0.10 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  const cap = ship.boosting ? 560 : 430;
  if (speed > cap) { ship.vx *= cap / speed; ship.vy *= cap / speed; }
  ship.x = Math.max(40, Math.min(WORLD.width - 40, ship.x + ship.vx * dt));
  ship.y = Math.max(40, Math.min(WORLD.height - 40, ship.y + ship.vy * dt));
  ship.energy = Math.min(100, ship.energy + 7.5 * dt);
  if (s.upgrades['Ember Scoop']) {
    const nearBright = s.planets.some((p) => Math.hypot(p.x - ship.x, p.y - ship.y) < p.r * 3);
    if (nearBright) ship.fuel = Math.min(100, ship.fuel + 1.1 * dt);
  }
  if (ship.fuel <= 0 && s.t - alarmAt > 4) {
    alarmAt = s.t;
    banner('⛽ TANKS DRY', 'drift home, or land and harvest fuel');
    playAlarm();
  }
  updateScan(dt);
  s.near = nearestInteractable();
  for (const p of s.particles) p.life -= dt * 1.7;
  s.particles = s.particles.filter((p) => p.life > 0);
  for (const f of s.floaters) { f.life -= dt; f.y -= 26 * dt; }
  s.floaters = s.floaters.filter((f) => f.life > 0);
  s.shake = Math.max(0, s.shake - dt * 26);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else s.t += dt * 0.25;
  s.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.w / 0.74, s.ship.x - VIEW.w / 0.74 / 2));
  s.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.h / 0.74, s.ship.y - VIEW.h / 0.74 / 2));
  drawScene(ctx, s);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  s.keys.add(key === ' ' ? 'space' : key);
  if (key === 'shift') s.keys.add('shift');
  if (key === ' ') startScan();
  if (key === 'e') interact();
  if (key === '1' || key === '2' || key === '3') landingChoice(Number(key));
  if (key === 'm') s.chartOpen = !s.chartOpen;
  if (key === 'escape') s.chartOpen = false;
  if (key === 'p') s.mode = s.mode === 'paused' ? 'play' : (s.mode === 'play' ? 'paused' : s.mode);
  if (key === 'n') banner(toggleMute() ? 'SOUND OFF' : 'SOUND ON', 'N toggles the synth');
  if (key === 'r' && (s.mode === 'won' || s.mode === 'lost' || s.mode === 'paused')) {
    s = freshState();
    addLog('New departure', 'A fresh Reach, the same lantern. Chart 8, recover 3, come home.');
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  s.keys.delete(key === ' ' ? 'space' : key);
  if (key === 'shift') s.keys.delete('shift');
});
canvas.addEventListener('click', (event) => {
  unlockAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * VIEW.w / 0.74 + s.cam.x;
  const y = (event.clientY - rect.top) / rect.height * VIEW.h / 0.74 + s.cam.y;
  s.waypoint = { x, y };
  const target = s.planets.find((p) => Math.hypot(p.x - x, p.y - y) < p.r + 40);
  banner('◎ WAYPOINT SET', target
    ? `${target.discovered ? target.name : 'uncharted signal'} · ${Math.round(Math.hypot(target.x - s.ship.x, target.y - s.ship.y))}m`
    : `${Math.round(Math.hypot(x - s.ship.x, y - s.ship.y))}m · watch the fuel ring`);
});

recomputeScore();
requestAnimationFrame(frame);
