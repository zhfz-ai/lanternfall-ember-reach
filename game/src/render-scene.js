// All drawing: nebula sky, planets as places, the lantern ship, HUD with
// resource figures, the discovery log, chart overlay, landing and end panels.
// The cover frame must read at a glance: ship, labelled worlds, fuel, log.

export const VIEW = { w: 1280, h: 720 };
const INK = '#f3e7cf';
const DIM = 'rgba(243,231,207,.72)';
const GOLD = '#ffd28a';
const TEAL = '#6ff2df';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(8,10,28,${alpha})`;
  ctx.strokeStyle = 'rgba(255,190,110,.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 12, 6); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) { ctx.beginPath(); ctx.roundRect(x, y, fw, 12, 6); ctx.fill(); }
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(value, x + w + 9, y + 11);
}

function wrap(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return y + lines * lineH;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return y + lines * lineH;
}

function drawSky(ctx, s) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#0a0c26');
  grad.addColorStop(0.55, '#070818');
  grad.addColorStop(1, '#120a24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (const cloud of s.nebulae) {
    const x = cloud.x - s.cam.x * 0.55;
    const y = cloud.y - s.cam.y * 0.55;
    if (x < -cloud.r || y < -cloud.r || x > VIEW.w + cloud.r || y > VIEW.h + cloud.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, cloud.r);
    g.addColorStop(0, `rgba(${cloud.hue},${cloud.alpha})`);
    g.addColorStop(1, `rgba(${cloud.hue},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, cloud.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const star of s.stars) {
    const x = star.x - s.cam.x * star.layer;
    const y = star.y - s.cam.y * star.layer;
    if (x < -4 || y < -4 || x > VIEW.w + 4 || y > VIEW.h + 4) continue;
    const tw = 0.65 + 0.35 * Math.sin(s.t * 2 + star.tw);
    ctx.fillStyle = star.warm ? `rgba(255,210,150,${tw})` : `rgba(220,240,255,${tw})`;
    ctx.beginPath(); ctx.arc(x, y, star.r, 0, Math.PI * 2); ctx.fill();
  }
  // Faint chart grid so the map reads as a chart, not empty space.
  ctx.strokeStyle = 'rgba(140,180,255,.07)';
  ctx.lineWidth = 1;
  const step = 400;
  const ox = -(s.cam.x % step);
  const oy = -(s.cam.y % step);
  for (let x = ox; x < VIEW.w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.h); ctx.stroke(); }
  for (let y = oy; y < VIEW.h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.w, y); ctx.stroke(); }
}

function drawPlanet(ctx, s, p) {
  const x = p.x - s.cam.x;
  const y = p.y - s.cam.y;
  if (x < -260 || y < -260 || x > 1960 || y > 1240) return;
  const known = p.discovered || p.scanned;
  // Gravity well ring: the route decision made visible.
  ctx.strokeStyle = known ? 'rgba(111,242,223,.16)' : 'rgba(255,255,255,.07)';
  ctx.setLineDash([5, 9]);
  ctx.beginPath(); ctx.arc(x, y, p.r * 2.1, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const glow = ctx.createRadialGradient(x, y, p.r * 0.4, x, y, p.r * 2.2);
  glow.addColorStop(0, known ? 'rgba(255,190,110,.28)' : 'rgba(150,170,255,.14)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, p.r * 2.2, 0, Math.PI * 2); ctx.fill();

  if (p.ring) {
    ctx.strokeStyle = 'rgba(255,226,170,.75)';
    ctx.lineWidth = Math.max(5, p.r * 0.11);
    ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.65, p.r * 0.42, -0.32, Math.PI * 0.95, Math.PI * 2.02); ctx.stroke();
  }
  const body = ctx.createRadialGradient(x - p.r * 0.38, y - p.r * 0.42, p.r * 0.12, x, y, p.r * 1.05);
  body.addColorStop(0, p.colors[0]);
  body.addColorStop(0.55, p.colors[1]);
  body.addColorStop(1, p.colors[2]);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.clip();
  // Surface bands and craters: each world a place, not a marble.
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + i * p.r * 0.34, p.r * 1.02, p.r * 0.13, 0.08 * i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,.20)';
  const craters = [[-0.35, 0.2, 0.16], [0.3, -0.28, 0.12], [0.12, 0.45, 0.1], [-0.55, -0.3, 0.09]];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath(); ctx.arc(x + cx * p.r, y + cy * p.r, cr * p.r, 0, Math.PI * 2); ctx.fill();
  }
  const shade = ctx.createLinearGradient(x - p.r, y, x + p.r, y);
  shade.addColorStop(0, 'rgba(255,255,255,.10)');
  shade.addColorStop(0.62, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,10,.52)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
  ctx.restore();
  if (p.ring) {
    ctx.strokeStyle = 'rgba(255,236,190,.92)';
    ctx.lineWidth = Math.max(5, p.r * 0.11);
    ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.65, p.r * 0.42, -0.32, Math.PI * 0.02, Math.PI * 0.98); ctx.stroke();
  }
  // Label: name, type, distance — worth reaching, readable small.
  const dist = Math.round(Math.hypot(p.x - s.ship.x, p.y - s.ship.y));
  ctx.textAlign = 'center';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillStyle = known ? INK : 'rgba(243,231,207,.62)';
  ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 6;
  ctx.fillText(known ? p.name : '? signal', x, y - p.r - 26);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = known ? GOLD : DIM;
  ctx.fillText(known ? `${p.type} · ${dist}m` : `uncharted · ${dist}m`, x, y - p.r - 6);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
  if (p.sampled) {
    ctx.fillStyle = TEAL;
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ sampled', x, y + p.r + 24);
    ctx.textAlign = 'left';
  }
}

function drawStationAndSites(ctx, s) {
  const st = s.station;
  const x = st.x - s.cam.x;
  const y = st.y - s.cam.y;
  if (x > -220 && y > -220 && x < 1960 && y < 1240) {
    const pulse = 1 + 0.06 * Math.sin(s.t * 3);
    ctx.strokeStyle = 'rgba(255,210,138,.8)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, st.r * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,210,138,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, st.r * 1.55, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + s.t * 0.12;
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * st.r, y + Math.sin(a) * st.r, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b5651d';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '700 21px Georgia, serif'; ctx.fillStyle = INK;
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 6;
    ctx.fillText('Lantern Station', x, y - st.r - 30);
    ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.fillText('home dock · E to refuel', x, y - st.r - 10);
    ctx.shadowBlur = 0; ctx.textAlign = 'left';
  }
  for (const site of s.sites) {
    const sx = site.x - s.cam.x;
    const sy = site.y - s.cam.y;
    if (sx < -160 || sy < -160 || sx > 1960 || sy > 1240) continue;
    const found = site.discovered;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(s.t * 0.7 + site.x) * 0.25);
    ctx.fillStyle = found ? '#ffe9b8' : 'rgba(200,215,255,.75)';
    ctx.beginPath();
    ctx.moveTo(0, -site.r); ctx.lineTo(site.r * 0.72, site.r * 0.7);
    ctx.lineTo(0, site.r * 0.34); ctx.lineTo(-site.r * 0.72, site.r * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = site.claimed ? 'rgba(111,242,223,.9)' : '#ff9f43';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '700 18px Georgia, serif'; ctx.fillStyle = INK;
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 6;
    ctx.fillText(found ? site.name : '✦ relic signal', sx, sy - site.r - 16);
    ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.fillText(site.claimed ? 'relic recovered' : found ? site.relic : 'scan to reveal', sx, sy - site.r + 2);
    ctx.shadowBlur = 0; ctx.textAlign = 'left';
  }
}

function drawHazards(ctx, s) {
  for (const storm of s.storms) {
    const x = storm.x - s.cam.x;
    const y = storm.y - s.cam.y;
    if (x < -storm.r || y < -storm.r || x > 1730 + storm.r || y > 973 + storm.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, storm.r);
    g.addColorStop(0, 'rgba(255,105,150,.20)');
    g.addColorStop(0.75, 'rgba(155,93,229,.13)');
    g.addColorStop(1, 'rgba(155,93,229,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, storm.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,190,.4)';
    ctx.setLineDash([8, 10]);
    ctx.beginPath(); ctx.arc(x, y, storm.r * (0.92 + 0.03 * Math.sin(s.t * 2)), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.font = '700 17px Georgia, serif'; ctx.fillStyle = '#ffb3c8';
    ctx.fillText(`⚠ ${storm.name}`, x, y - storm.r * 0.55);
    ctx.textAlign = 'left';
  }
  for (const rock of s.asteroids) {
    const x = rock.x - s.cam.x;
    const y = rock.y - s.cam.y;
    if (x < -60 || y < -60 || x > 1800 || y > 1040) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.spin + s.t * rock.drift * 0.01);
    ctx.fillStyle = '#4a4038';
    ctx.strokeStyle = 'rgba(255,230,200,.5)';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.72 + 0.28 * Math.sin(rock.seed + i * 2.3));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, s) {
  const x = s.ship.x - s.cam.x;
  const y = s.ship.y - s.cam.y;
  for (const p of s.particles) {
    ctx.fillStyle = `rgba(255,${140 + Math.floor(p.life * 90)},60,${p.life * 0.75})`;
    ctx.beginPath(); ctx.arc(p.x - s.cam.x, p.y - s.cam.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
  }
  if (s.waypoint) {
    const wx = s.waypoint.x - s.cam.x;
    const wy = s.waypoint.y - s.cam.y;
    ctx.strokeStyle = 'rgba(111,242,223,.65)';
    ctx.setLineDash([7, 8]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(wx, wy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = TEAL;
    ctx.beginPath(); ctx.arc(wx, wy, 13 + 3 * Math.sin(s.t * 5), 0, Math.PI * 2); ctx.stroke();
    ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = TEAL;
    const d = Math.round(Math.hypot(s.waypoint.x - s.ship.x, s.waypoint.y - s.ship.y));
    ctx.fillText(`waypoint ${d}m`, wx + 18, wy + 5);
  }
  if (s.scan.active) {
    ctx.strokeStyle = `rgba(111,242,223,${Math.max(0, 0.85 - s.scan.r / s.scan.max)})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, s.scan.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(111,242,223,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, s.scan.r * 0.72, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.ship.angle);
  if (s.ship.thrusting) {
    const flick = 26 + Math.random() * 18 + (s.ship.boosting ? 26 : 0);
    const flame = ctx.createLinearGradient(-18, 0, -18 - flick, 0);
    flame.addColorStop(0, 'rgba(255,243,176,.98)');
    flame.addColorStop(0.45, 'rgba(255,133,0,.9)');
    flame.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-17, -8); ctx.lineTo(-18 - flick, 0); ctx.lineTo(-17, 8);
    ctx.closePath(); ctx.fill();
  }
  // Lantern ship silhouette: brass hull, glass dome, swept fins.
  ctx.fillStyle = '#f4c95d';
  ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(8, -13); ctx.lineTo(-20, -10);
  ctx.lineTo(-27, -24); ctx.lineTo(-14, -4); ctx.lineTo(-14, 4);
  ctx.lineTo(-27, 24); ctx.lineTo(-20, 10); ctx.lineTo(8, 13);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff7dd';
  ctx.beginPath(); ctx.arc(8, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath(); ctx.arc(8, 0, 5.5 + Math.sin(s.t * 6) * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d4e79';
  ctx.beginPath(); ctx.arc(24, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = INK;
  ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 5;
  ctx.fillText('▲ your lantern ship', x, y + 44);
  ctx.shadowBlur = 0; ctx.textAlign = 'left';
}

function fmtTime(sec) {
  const m = Math.max(0, Math.floor(sec / 60));
  const ss = Math.max(0, Math.floor(sec % 60));
  return `${m}:${String(ss).padStart(2, '0')}`;
}

function drawHud(ctx, s) {
  panel(ctx, 16, 14, 842, 92);
  ctx.font = '700 30px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText('LANTERNFALL', 34, 50);
  ctx.font = 'italic 16px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('chart 8 worlds · recover 3 relics · come home before dark', 34, 76);
  ctx.font = '700 24px Georgia, serif'; ctx.fillStyle = s.timer < 90 ? '#ff8fa3' : INK;
  ctx.textAlign = 'right';
  ctx.fillText(`☀ ${fmtTime(s.timer)}`, 842, 50);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText(`charted ${s.charted}/12 · relics ${s.relics}/3 · score ${s.score}`, 842, 76);
  ctx.textAlign = 'left';

  panel(ctx, 16, 118, 318, 150);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('SHIP', 34, 144);
  bar(ctx, 34, 162, 190, s.ship.fuel / 100, s.ship.fuel < 25 ? '#ff8fa3' : '#ffb36b', 'FUEL', `${Math.round(s.ship.fuel)}`);
  bar(ctx, 34, 198, 190, s.ship.hull / 100, s.ship.hull < 30 ? '#ff8fa3' : '#7fe7c4', 'HULL', `${Math.round(s.ship.hull)}`);
  bar(ctx, 34, 234, 190, s.ship.energy / 100, TEAL, 'SCAN ENERGY', `${Math.round(s.ship.energy)}`);

  panel(ctx, 16, 280, 318, 118);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('CARGO & UPGRADES', 34, 306);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText(`🧪 samples ${s.samples}    ✦ relics ${s.relics}/3`, 34, 334);
  ctx.fillText(`◉ credits ${s.credits}    🗺 chart ${Math.round(s.charted / 12 * 100)}%`, 34, 360);
  ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = DIM;
  const ups = Object.entries(s.upgrades).filter(([, v]) => v).map(([k]) => k);
  ctx.fillText(ups.length ? ups.join(' · ') : 'scan 3 worlds to earn Wide Array', 34, 386);

  // Discovery log: criterion one's log of what was found, always on screen.
  panel(ctx, 918, 14, 346, 430);
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('✦ DISCOVERY LOG', 938, 46);
  ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('what the Reach has shown you', 938, 68);
  let y = 96;
  for (const entry of s.log.slice(-7)) {
    ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = TEAL;
    ctx.fillText(entry.title, 938, y);
    ctx.font = '14px Georgia, serif'; ctx.fillStyle = INK;
    y = wrap(ctx, entry.text, 938, y + 19, 306, 18, 2) + 10;
    if (y > 420) break;
  }

  // Minimap chart, bottom-left.
  panel(ctx, 16, 548, 252, 156);
  ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('CHART · M for full map', 30, 572);
  const mx = 30, my = 582, mw = 224, mh = 108;
  ctx.fillStyle = 'rgba(20,26,60,.9)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.fill();
  const dot = (wx, wy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx + wx / 5600 * mw, my + wy / 3800 * mh, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const p of s.planets) dot(p.x, p.y, p.discovered ? '#ffd28a' : 'rgba(200,215,255,.55)', p.discovered ? 4 : 2.5);
  for (const site of s.sites) dot(site.x, site.y, site.claimed ? TEAL : '#ff9f43', 3.5);
  dot(s.station.x, s.station.y, '#ffffff', 4.5);
  dot(s.ship.x, s.ship.y, '#ff5d8f', 5);
  ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(mx + s.ship.x / 5600 * mw, my + s.ship.y / 3800 * mh, 8, 0, Math.PI * 2); ctx.stroke();

  panel(ctx, 284, 648, 634, 56, 0.78);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText('W thrust · A/D turn · Shift boost · Space scan · E land/dock · Click waypoint · M chart', 601, 683);
  ctx.textAlign = 'left';

  if (s.near && s.mode === 'play') {
    panel(ctx, 392, 560, 496, 66, 0.9);
    ctx.textAlign = 'center';
    ctx.font = '700 21px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.fillText(`Press E — ${s.near.verb} ${s.near.name}`, 640, 590);
    ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = DIM;
    ctx.fillText(s.near.hint, 640, 613);
    ctx.textAlign = 'left';
  }
  if (s.banner && s.t < s.banner.until) {
    panel(ctx, 356, 118, 548, 84, 0.92);
    ctx.textAlign = 'center';
    ctx.font = '700 27px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.fillText(s.banner.title, 640, 154);
    ctx.font = 'italic 16px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText(s.banner.text, 640, 182);
    ctx.textAlign = 'left';
  }
  for (const f of s.floaters) {
    ctx.font = '700 19px Georgia, serif';
    ctx.fillStyle = `rgba(111,242,223,${Math.max(0, f.life)})`;
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x - s.cam.x, f.y - s.cam.y);
    ctx.textAlign = 'left';
  }
}

function drawLanding(ctx, s) {
  const p = s.landedOn;
  if (!p) return;
  ctx.fillStyle = 'rgba(3,4,14,.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 128, 680, 470, 0.96);
  const cx = 640, cy = 262;
  const body = ctx.createRadialGradient(cx - 42, cy - 48, 14, cx, cy, 118);
  body.addColorStop(0, p.colors[0]); body.addColorStop(0.55, p.colors[1]); body.addColorStop(1, p.colors[2]);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(cx, cy, 104, 0, Math.PI * 2); ctx.fill();
  if (p.ring) {
    ctx.strokeStyle = 'rgba(255,236,190,.92)'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.ellipse(cx, cy, 172, 44, -0.32, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = '700 40px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText(p.name, cx, 168);
  ctx.font = 'italic 19px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText(p.type, cx, 196);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  wrap(ctx, p.find, 400, 404, 480, 23, 2);
  ctx.textAlign = 'center';
  const choices = [
    [`1  Harvest fuel  +${p.fuel}`, 'skim the upper air; costs time'],
    [`2  Take samples  +${p.samples} 🧪`, 'cargo that pays on return'],
    ['3  Deep survey  +credits', 'chart lore; may reveal a route'],
  ];
  choices.forEach(([head, sub], i) => {
    const x = 348 + i * 204;
    panel(ctx, x, 468, 188, 96, 0.9);
    ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = TEAL;
    wrap(ctx, head, x + 94, 498, 168, 20, 2);
    ctx.font = 'italic 13px Georgia, serif'; ctx.fillStyle = DIM;
    wrap(ctx, sub, x + 94, 540, 168, 17, 2);
  });
  ctx.textAlign = 'left';
}

function drawChart(ctx, s) {
  ctx.fillStyle = 'rgba(3,4,14,.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 92, 54, 1096, 612, 0.97);
  ctx.font = '700 34px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText('CHART OF THE EMBER REACH', 128, 106);
  ctx.font = 'italic 17px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText(`fuel ${Math.round(s.ship.fuel)} · charted ${s.charted}/12 · relics ${s.relics}/3 · far worlds pay more, storms bite`, 128, 134);
  const mx = 128, my = 156, mw = 1024, mh = 440;
  ctx.fillStyle = 'rgba(16,20,52,.95)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.fill();
  const px = (wx) => mx + wx / 5600 * mw;
  const py = (wy) => my + wy / 3800 * mh;
  ctx.strokeStyle = 'rgba(140,180,255,.12)';
  for (let i = 1; i < 8; i++) {
    ctx.beginPath(); ctx.moveTo(mx + mw * i / 8, my); ctx.lineTo(mx + mw * i / 8, my + mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my + mh * i / 8); ctx.lineTo(mx + mw, my + mh * i / 8); ctx.stroke();
  }
  for (const storm of s.storms) {
    ctx.fillStyle = 'rgba(255,105,150,.22)';
    ctx.beginPath(); ctx.arc(px(storm.x), py(storm.y), storm.r / 5600 * mw, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = '#ffb3c8'; ctx.textAlign = 'center';
    ctx.fillText(storm.name, px(storm.x), py(storm.y));
    ctx.textAlign = 'left';
  }
  // Fuel-range ring around the ship: the route decision on the chart.
  ctx.strokeStyle = 'rgba(255,179,107,.75)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px(s.ship.x), py(s.ship.y), s.ship.fuel * 16 / 5600 * mw, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = '#ffb36b';
  ctx.fillText('fuel range', px(s.ship.x) + 12, py(s.ship.y) - s.ship.fuel * 16 / 5600 * mw + 18);
  for (const p of s.planets) {
    ctx.fillStyle = p.colors[1];
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), Math.max(9, p.r / 5600 * mw * 1.6), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.discovered ? GOLD : 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText(p.discovered ? p.name : '?', px(p.x), py(p.y) - Math.max(9, p.r / 5600 * mw * 1.6) - 7);
    ctx.textAlign = 'left';
  }
  for (const site of s.sites) {
    ctx.fillStyle = site.claimed ? TEAL : '#ff9f43';
    ctx.font = '700 20px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('✦', px(site.x), py(site.y) + 7);
    ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText(site.discovered ? site.name : 'relic?', px(site.x), py(site.y) - 16);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px(s.station.x), py(s.station.y), 9, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('Lantern Station', px(s.station.x), py(s.station.y) - 18);
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath(); ctx.arc(px(s.ship.x), py(s.ship.y), 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('YOU', px(s.ship.x), py(s.ship.y) + 28);
  ctx.textAlign = 'left';
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText('M / Esc close chart · click a world to set a waypoint · gold ring = charted · ✦ = relic site', 128, 636);
}

function drawEnd(ctx, s) {
  ctx.fillStyle = 'rgba(3,4,14,.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 92, 680, 540, 0.97);
  ctx.textAlign = 'center';
  const won = s.mode === 'won';
  ctx.font = '700 46px Georgia, serif'; ctx.fillStyle = won ? GOLD : '#ff8fa3';
  ctx.fillText(won ? '✦ THE REACH IS LIT ✦' : 'THE DARK CLOSES', 640, 168);
  ctx.font = 'italic 19px Georgia, serif'; ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  wrap(ctx, won
    ? 'You charted the ember worlds, carried the relics home, and the lantern still burns.'
    : s.loseReason || 'The lantern gutters out beyond the chart.', 400, 204, 480, 25, 3);
  ctx.textAlign = 'center';
  ctx.font = '700 24px Georgia, serif'; ctx.fillStyle = TEAL;
  ctx.fillText(`SCORE ${s.score}`, 640, 292);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = INK;
  const rows = [
    `🗺 worlds charted   ${s.charted} / 12`,
    `✦ relics recovered   ${s.relics} / 3`,
    `🧪 samples aboard    ${s.samples}`,
    `◉ credits earned     ${s.credits}`,
    `⛽ fuel remaining    ${Math.round(s.ship.fuel)}`,
    `☀ time remaining    ${fmtTime(s.timer)}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, 640, 338 + i * 34));
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('Press R to fly again · a new seed charts a new Reach', 640, 586);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, s) {
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  }
  drawSky(ctx, s);
  ctx.scale(0.74, 0.74);
  drawHazards(ctx, s);
  for (const p of s.planets) drawPlanet(ctx, s, p);
  drawStationAndSites(ctx, s);
  drawShip(ctx, s);
  ctx.restore();
  drawHud(ctx, s);
  if (s.mode === 'landed') drawLanding(ctx, s);
  if (s.chartOpen) drawChart(ctx, s);
  if (s.mode === 'won' || s.mode === 'lost') drawEnd(ctx, s);
  if (s.mode === 'paused') {
    panel(ctx, 470, 300, 340, 110, 0.95);
    ctx.textAlign = 'center';
    ctx.font = '700 32px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText('PAUSED', 640, 348);
    ctx.font = '16px Georgia, serif'; ctx.fillStyle = DIM;
    ctx.fillText('P to resume · R to restart', 640, 380);
    ctx.textAlign = 'left';
  }
}
