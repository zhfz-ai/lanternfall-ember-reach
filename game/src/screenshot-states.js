// Deterministic screenshot states (?shot=cover|land|chart|end). Each is a
// real game state rendered by the game's own code: mid-flight with a log,
// a landing choice, the full chart, and the victory debrief.

function discover(s, id, title, text) {
  const p = s.planets.find((pl) => pl.id === id);
  if (p) { p.discovered = true; p.scanned = true; }
  s.log.push({ title, text });
}

export function applyShotState(s, shot) {
  if (!shot) return s;
  s.t = 42;
  if (shot === 'cover' || shot === 'play') {
    s.ship.x = 2520; s.ship.y = 1680;
    s.ship.vx = 120; s.ship.vy = -40;
    s.ship.angle = -0.32;
    s.ship.thrusting = true; s.ship.boosting = true;
    s.ship.fuel = 68; s.ship.hull = 86; s.ship.energy = 54;
    s.timer = 512; s.samples = 7; s.relics = 1; s.credits = 340; s.charted = 5;
    s.upgrades['Wide Array'] = true;
    s.waypoint = { x: 3820, y: 1500 };
    s.scan = { active: true, r: 430, max: 1350, hit: new Set() };
    discover(s, 'vesper', 'Vesper charted', 'Glass reeds ring with the tide. The gardens sing at dusk.');
    discover(s, 'cinder', 'Cinder charted', 'Black dunes, warm vents, and footprints that are not yours.');
    discover(s, 'morrow', 'Morrow charted', 'Something vast moves under the ice, slowly, in circles.');
    discover(s, 'halo', 'Halo Minor charted', 'Fruit trees grow in the ring shadow, tended by no one.');
    s.log.push({ title: '✦ Choir Relic recovered', text: 'A choir ship, silent, holding one perfect note.' });
    s.log.push({ title: 'Wide Array fitted', text: 'Scan range up. Far signals resolve sooner.' });
    const halo = s.planets.find((p) => p.id === 'halo');
    if (halo) halo.sampled = true;
    const derelict = s.sites.find((site) => site.id === 'derelict');
    if (derelict) { derelict.discovered = true; derelict.claimed = true; }
    s.banner = { title: '✦ HALO MINOR CHARTED', text: 'ringed orchard · samples aboard · Kelp Giant signal east', until: 9999 };
    for (let i = 0; i < 26; i++) {
      s.particles.push({
        x: s.ship.x - 30 - i * 7, y: s.ship.y + 10 + Math.sin(i) * 7,
        r: 9 - i * 0.22, life: 1 - i / 30,
      });
    }
  }
  if (shot === 'land') {
    const kelp = s.planets.find((p) => p.id === 'kelp');
    s.ship.x = kelp.x - 230; s.ship.y = kelp.y + 60;
    s.ship.angle = 0.1; s.ship.fuel = 54; s.ship.hull = 78; s.ship.energy = 80;
    s.timer = 438; s.samples = 11; s.relics = 2; s.credits = 620; s.charted = 7;
    s.upgrades['Wide Array'] = true; s.upgrades['Ember Scoop'] = true;
    for (const id of ['vesper', 'morrow', 'halo', 'sable', 'orison', 'kelp']) {
      const p = s.planets.find((pl) => pl.id === id);
      if (p) { p.discovered = true; p.scanned = true; }
    }
    s.log.push({ title: 'Kelp Giant reached', text: 'Storms the size of moons braid green ribbons round the equator.' });
    s.log.push({ title: '✦ Pilgrim Relic recovered', text: 'Ice carved with route prayers in twelve hands.' });
    s.log.push({ title: 'Ember Scoop fitted', text: 'Fuel trickles back near bright worlds.' });
    s.mode = 'landed';
    s.landedOn = kelp;
  }
  if (shot === 'chart') {
    s.ship.x = 3180; s.ship.y = 2050;
    s.ship.fuel = 61; s.ship.hull = 82; s.ship.energy = 66;
    s.timer = 470; s.samples = 9; s.relics = 1; s.credits = 455; s.charted = 6;
    for (const id of ['vesper', 'cinder', 'morrow', 'halo', 'sable', 'orison']) {
      const p = s.planets.find((pl) => pl.id === id);
      if (p) { p.discovered = true; p.scanned = true; }
    }
    s.log.push({ title: 'Route plotted', text: 'Fuel ring reaches Kelp Giant. The storm does not.' });
    s.chartOpen = true;
  }
  if (shot === 'end') {
    s.ship.x = 900; s.ship.y = 1900;
    s.ship.fuel = 23; s.ship.hull = 64; s.ship.energy = 90;
    s.timer = 186; s.samples = 18; s.relics = 3; s.credits = 1240; s.charted = 10;
    for (const p of s.planets.slice(0, 10)) { p.discovered = true; p.scanned = true; }
    for (const site of s.sites) { site.discovered = true; site.claimed = true; }
    s.log.push({ title: '✦ Vault Relic recovered', text: 'A vault sunk in starlight, waiting for a lantern.' });
    s.log.push({ title: 'Home dock reached', text: 'Three relics aboard. The Reach is lit again.' });
    s.mode = 'won';
  }
  s.score = s.charted * 100 + s.relics * 250 + s.samples * 40 + s.credits;
  return s;
}
