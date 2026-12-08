const canvas = document.getElementById('simCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const PAGE_ID = document.body.dataset.page || 'home';

let isPaused = false;
let lastTime = 0;

function resizeCanvas() {
  if (!canvas || !canvas.parentElement) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width || 800;
  canvas.height = 440;
}
window.addEventListener('resize', resizeCanvas);

function togglePause() {
  isPaused = !isPaused;
  const btn = document.getElementById('btn-pause');
  if (btn) btn.textContent = isPaused ? '▶ Davom etish' : '⏸ Pauza';
}

// ==========================================
// MINI-KALKULYATOR (FORMULA VA ODDIY REJIM)
// ==========================================
function switchCalcMode(mode) {
  const physBox = document.getElementById('calc-physics-box');
  const stdBox = document.getElementById('calc-standard-box');
  const btnPhys = document.getElementById('calc-mode-phys');
  const btnStd = document.getElementById('calc-mode-std');
  if (!physBox || !stdBox) return;

  if (mode === 'physics') {
    physBox.classList.remove('hidden');
    stdBox.classList.add('hidden');
    if (btnPhys) btnPhys.className = "px-2.5 py-1 rounded-md bg-sky-500 text-slate-950 font-bold";
    if (btnStd) btnStd.className = "px-2.5 py-1 rounded-md text-slate-300";
  } else {
    physBox.classList.add('hidden');
    stdBox.classList.remove('hidden');
    if (btnStd) btnStd.className = "px-2.5 py-1 rounded-md bg-sky-500 text-slate-950 font-bold";
    if (btnPhys) btnPhys.className = "px-2.5 py-1 rounded-md text-slate-300";
  }
}

let stdExpr = '';
function stdCalcInput(val) {
  const disp = document.getElementById('std-calc-display');
  if (!disp) return;
  if (val === 'C') {
    stdExpr = '';
    disp.value = '0';
  } else if (val === '=') {
    try {
      const res = Function('"use strict";return (' + stdExpr + ')')();
      disp.value = Number.isFinite(res) ? Number(res.toFixed(4)) : 'Xato';
      stdExpr = String(disp.value);
    } catch {
      disp.value = 'Xato';
      stdExpr = '';
    }
  } else {
    stdExpr += val;
    disp.value = stdExpr;
  }
}

// ==========================================
// 1. MEXANIKA
// ==========================================
const mechState = { v0: 28, angle: 45, g: 9.81, targetX: 80, projectiles: [], scale: 7.2 };

function fireProjectile() {
  const rad = (mechState.angle * Math.PI) / 180;
  mechState.projectiles.push({
    t: 0,
    x: 0,
    y: 0,
    vx: mechState.v0 * Math.cos(rad),
    vy0: mechState.v0 * Math.sin(rad),
    vy: mechState.v0 * Math.sin(rad),
    g: mechState.g,
    trail: [{ x: 0, y: 0 }],
    landed: false,
    hitTarget: false
  });
  isPaused = false;
  const btn = document.getElementById('btn-pause');
  if (btn) btn.textContent = '⏸ Pauza';
}

function updateMechanics(dt) {
  if (isPaused) return;
  mechState.projectiles.forEach(p => {
    if (p.landed) return;
    p.t += dt;
    p.x = p.vx * p.t;
    p.y = p.vy0 * p.t - 0.5 * p.g * p.t * p.t;
    p.vy = p.vy0 - p.g * p.t;
    if (p.y <= 0 && p.t > 0.05) {
      p.y = 0;
      p.landed = true;
      const totalT = (2 * p.vy0) / p.g;
      p.t = totalT;
      p.x = p.vx * totalT;
      if (Math.abs(p.x - mechState.targetX) <= 3.5) p.hitTarget = true;
    }
    p.trail.push({ x: p.x, y: p.y });
  });
}

function drawMechanics() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height;
  const groundY = h - 50, originX = 60, s = mechState.scale;
  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let gx = originX; gx < w; gx += 10 * s) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, groundY);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(Math.round((gx - originX) / s) + 'm', gx + 3, groundY + 15);
  }

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();

  const tx = originX + mechState.targetX * s;
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(tx, groundY, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(tx, groundY, 10, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  const rad = (mechState.angle * Math.PI) / 180;
  ctx.save();
  ctx.translate(originX, groundY - 8);
  ctx.rotate(-rad);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, -7, 36, 14);
  ctx.restore();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(originX, groundY - 8, 12, 0, Math.PI * 2);
  ctx.fill();

  mechState.projectiles.forEach((p, idx) => {
    const isLast = idx === mechState.projectiles.length - 1;
    ctx.strokeStyle = isLast ? '#38bdf8' : 'rgba(148,163,184,0.3)';
    ctx.lineWidth = isLast ? 2.5 : 1.5;
    ctx.beginPath();
    p.trail.forEach((pt, i) => {
      const px = originX + pt.x * s, py = groundY - pt.y * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    const cx = originX + p.x * s, cy = groundY - p.y * s;
    ctx.fillStyle = p.hitTarget ? '#22c55e' : (isLast ? '#f59e0b' : '#94a3b8');
    ctx.beginPath();
    ctx.arc(cx, cy, isLast ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  });

  const active = mechState.projectiles[mechState.projectiles.length - 1];
  const stats = document.getElementById('live-stats');
  if (stats) {
    stats.innerHTML = active
      ? `
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Vaqt: <strong>${active.t.toFixed(2)} s</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Masofa: <strong class="text-sky-400">${active.x.toFixed(2)} m</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Balandlik: <strong class="text-amber-400">${active.y.toFixed(2)} m</strong></div>
      ${active.hitTarget ? `<div class="bg-emerald-500/20 border border-emerald-500 px-3 py-1 rounded-lg text-xs text-emerald-300 font-bold">🎯 Nishon urildi!</div>` : ''}
    `
      : `<div class="bg-slate-900/80 border border-slate-800 px-3 py-1 rounded-lg text-xs text-slate-400">Otish tugmasini bosing</div>`;
  }
}

// ==========================================
// 2. MOLEKULYAR FIZIKA VA TERMODINAMIKA
// ==========================================
const molState = {
  temp: 300,
  volume: 65,
  particles: Array.from({ length: 45 }, () => {
    const a = Math.random() * Math.PI * 2;
    return {
      x: 0.2 + Math.random() * 0.6,
      y: 0.2 + Math.random() * 0.6,
      vx: Math.cos(a),
      vy: Math.sin(a)
    };
  })
};

function updateMolecular(dt) {
  if (isPaused || !canvas) return;
  const w = canvas.width, h = canvas.height;
  const boxW = w * 0.44, boxH = (molState.volume / 100) * 290;
  const speed = Math.sqrt(molState.temp / 300) * 190;
  molState.particles.forEach(p => {
    p.x += (p.vx * speed * dt) / boxW;
    p.y += (p.vy * speed * dt) / boxH;
    if (p.x <= 0.03) { p.x = 0.03; p.vx = Math.abs(p.vx); }
    if (p.x >= 0.97) { p.x = 0.97; p.vx = -Math.abs(p.vx); }
    if (p.y <= 0.04) { p.y = 0.04; p.vy = Math.abs(p.vy); }
    if (p.y >= 0.96) { p.y = 0.96; p.vy = -Math.abs(p.vy); }
  });
}

function drawMolecular() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, w, h);

  const left = w * 0.28, right = w * 0.72, bot = h - 45, maxH = 290;
  const top = bot - (molState.volume / 100) * maxH;

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(left, bot - maxH - 20);
  ctx.lineTo(left, bot);
  ctx.lineTo(right, bot);
  ctx.lineTo(right, bot - maxH - 20);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.fillRect(left + 2, top - 16, right - left - 4, 16);
  ctx.fillStyle = '#475569';
  ctx.fillRect((left + right) / 2 - 10, top - 50, 20, 34);

  const ratio = (molState.temp - 100) / 500;
  ctx.fillStyle = `rgb(${Math.round(56 + ratio * 199)}, 120, ${Math.round(248 - ratio * 180)})`;
  molState.particles.forEach(p => {
    ctx.beginPath();
    ctx.arc(left + p.x * (right - left), top + p.y * (bot - top), 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const pressure = ((molState.temp / 300) * (65 / molState.volume) * 101.3).toFixed(1);
  const stats = document.getElementById('live-stats');
  if (stats) {
    stats.innerHTML = `
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Harorat (T): <strong class="text-rose-400">${molState.temp} K</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Hajm (V): <strong class="text-sky-400">${molState.volume} L</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Bosim (P): <strong class="text-amber-400">${pressure} kPa</strong></div>
    `;
  }
}

// ==========================================
// 3. ELEKTR VA MAGNETIZM
// ==========================================
const elecState = { voltage: 12, resistance: 15, closed: true, offset: 0 };

function updateElectric(dt) {
  if (isPaused || !elecState.closed) return;
  const I = elecState.voltage / elecState.resistance;
  elecState.offset = (elecState.offset + I * 85 * dt) % 30;
}

function drawElectric() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, w, h);

  const I = elecState.closed ? elecState.voltage / elecState.resistance : 0;
  const lx = w * 0.22, rx = w * 0.78, ty = 110, by = 330;

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(lx, ty, rx - lx, by - ty);

  if (elecState.closed && I > 0) {
    ctx.fillStyle = '#38bdf8';
    for (let x = lx + elecState.offset; x < rx; x += 30) { ctx.beginPath(); ctx.arc(x, ty, 4, 0, Math.PI * 2); ctx.fill(); }
    for (let y = ty + elecState.offset; y < by; y += 30) { ctx.beginPath(); ctx.arc(rx, y, 4, 0, Math.PI * 2); ctx.fill(); }
    for (let x = rx - elecState.offset; x > lx; x -= 30) { ctx.beginPath(); ctx.arc(x, by, 4, 0, Math.PI * 2); ctx.fill(); }
    for (let y = by - elecState.offset; y > ty; y -= 30) { ctx.beginPath(); ctx.arc(lx, y, 4, 0, Math.PI * 2); ctx.fill(); }
  }

  const midY = (ty + by) / 2;
  ctx.fillStyle = '#060a12';
  ctx.fillRect(lx - 20, midY - 25, 40, 50);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lx - 20, midY - 10);
  ctx.lineTo(lx + 20, midY - 10);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(lx - 10, midY + 10);
  ctx.lineTo(lx + 10, midY + 10);
  ctx.stroke();

  const bright = Math.min(1, I / 1.5);
  if (bright > 0.02) {
    const g = ctx.createRadialGradient(rx, midY, 5, rx, midY, 65);
    g.addColorStop(0, `rgba(253,224,71,${0.85 * bright})`);
    g.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, midY, 65, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = bright > 0.05 ? `rgba(254,240,138,${0.3 + bright * 0.7})` : '#1e293b';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rx, midY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const stats = document.getElementById('live-stats');
  if (stats) {
    stats.innerHTML = `
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Kuchlanish (U): <strong class="text-rose-400">${elecState.voltage} V</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Qarshilik (R): <strong class="text-amber-400">${elecState.resistance} Ω</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Tok kuchi (I): <strong class="text-emerald-400">${I.toFixed(2)} A</strong></div>
    `;
  }
}

// ==========================================
// 4. OPTIKA
// ==========================================
const optState = { F: 110, d: 210, ho: 70 };

function drawOptics() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2 + 10;
  const { F, d, ho } = optState;
  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, cy);
  ctx.lineTo(w - 20, cy);
  ctx.stroke();

  const absF = Math.abs(F);
  [-absF, absF].forEach(off => {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx + off, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText('F', cx + off - 4, cy + 16);
  });

  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = 'rgba(56,189,248,0.15)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (F > 0) {
    ctx.ellipse(cx, cy, 13, 140, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(cx - 15, cy - 140);
    ctx.quadraticCurveTo(cx - 4, cy, cx - 15, cy + 140);
    ctx.lineTo(cx + 15, cy + 140);
    ctx.quadraticCurveTo(cx + 4, cy, cx + 15, cy - 140);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  const objX = cx - d, objTopY = cy - ho;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(objX, cy);
  ctx.lineTo(objX, objTopY);
  ctx.stroke();

  const f_dist = d === F ? 9999 : (d * F) / (d - F);
  const hi = ho * (-f_dist / d);
  const imgX = cx + f_dist, imgTopY = cy - hi;

  ctx.strokeStyle = 'rgba(250,204,21,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(objX, objTopY);
  ctx.lineTo(cx, objTopY);
  const slope = F > 0 ? (cy - objTopY) / F : (objTopY - cy) / absF;
  ctx.lineTo(w, objTopY + slope * (w - cx));
  ctx.stroke();

  ctx.strokeStyle = 'rgba(52,211,153,0.75)';
  ctx.beginPath();
  ctx.moveTo(objX, objTopY);
  ctx.lineTo(w, cy + ((cy - objTopY) / d) * (w - cx));
  ctx.stroke();

  if (Math.abs(f_dist) < 1500 && imgX > 10 && imgX < w - 10) {
    ctx.strokeStyle = f_dist > 0 ? '#22c55e' : '#a855f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(imgX, cy);
    ctx.lineTo(imgX, imgTopY);
    ctx.stroke();
  }

  const stats = document.getElementById('live-stats');
  if (stats) {
    stats.innerHTML = `
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Fokus (F): <strong class="text-sky-400">${(F / 10).toFixed(1)} sm</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Buyum (d): <strong class="text-amber-400">${(d / 10).toFixed(1)} sm</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Tasvir (f): <strong class="text-emerald-400">${Math.abs(f_dist) < 1500 ? (f_dist / 10).toFixed(1) + ' sm' : '∞'}</strong></div>
    `;
  }
}

// ==========================================
// 5. ATOM VA YADRO FIZIKASI
// ==========================================
const atomState = { halfLife: 4.0, elapsed: 0, atoms: [] };

function initAtoms() {
  atomState.elapsed = 0;
  atomState.atoms = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 15; c++) {
      atomState.atoms.push({
        rx: c,
        ry: r,
        decayed: false,
        decayTime: -Math.log(Math.random()) * (atomState.halfLife / Math.LN2)
      });
    }
  }
}
initAtoms();

function updateAtomic(dt) {
  if (isPaused) return;
  atomState.elapsed += dt;
  atomState.atoms.forEach(a => {
    if (!a.decayed && atomState.elapsed >= a.decayTime) a.decayed = true;
  });
}

function drawAtomic() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, w, h);
  const startX = (w - 14 * 36) / 2, startY = 95;
  let activeCount = 0;

  atomState.atoms.forEach(a => {
    const x = startX + a.rx * 36, y = startY + a.ry * 36;
    if (!a.decayed) {
      activeCount++;
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const stats = document.getElementById('live-stats');
  if (stats) {
    stats.innerHTML = `
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Vaqt (t): <strong class="text-white">${atomState.elapsed.toFixed(1)} s</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Yemirilmagan (N): <strong class="text-emerald-400">${activeCount} / ${atomState.atoms.length}</strong></div>
      <div class="bg-slate-900/90 border border-slate-700 px-3 py-1 rounded-lg text-xs">Yemirilgan: <strong class="text-slate-400">${atomState.atoms.length - activeCount}</strong></div>
    `;
  }
}

// ==========================================
// ASOSIY SIKL
// ==========================================
function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  if (canvas) {
    if (PAGE_ID === 'mechanics') { updateMechanics(dt); drawMechanics(); }
    else if (PAGE_ID === 'molecular') { updateMolecular(dt); drawMolecular(); }
    else if (PAGE_ID === 'electric') { updateElectric(dt); drawElectric(); }
    else if (PAGE_ID === 'optics') { drawOptics(); }
    else if (PAGE_ID === 'atomic') { updateAtomic(dt); drawAtomic(); }
  }
  requestAnimationFrame(loop);
}

if (canvas) {
  resizeCanvas();
  requestAnimationFrame(loop);
}
