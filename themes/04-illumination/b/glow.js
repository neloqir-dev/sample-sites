/* 灯る写真：画面の中での位置で、灯りの広がり（--r）が決まる。送りをもどすと、また暗くなる。最初の写真だけは時間で灯る */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, all = [...document.querySelectorAll('.lit')].map((e, i) => ({ e, r: 0, first: !i })), t0 = performance.now(), sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  for (const o of all) o.e.addEventListener('pointermove', ev => { const b = o.e.getBoundingClientRect(); o.e.style.setProperty('--px', ev.clientX - b.x + 'px'); o.e.style.setProperty('--py', ev.clientY - b.y + 'px'); }, { passive: true });
  if (still) { all.forEach(o => o.e.style.setProperty('--r', 170)); return; }
  const loop = t => { requestAnimationFrame(loop); if (document.hidden) return; const H = innerHeight; for (const o of all) { const b = o.e.getBoundingClientRect(); if (b.bottom < -80 || b.top > H + 80) continue; const g = o.first ? sm((t - t0 - 700) / 4200) * 170 : sm((H * .92 - b.top) / (H * .55 + b.height * .28)) * 170; const n = Math.abs(g - o.r) < .05 ? g : o.r + (g - o.r) * (o.first ? 1 : .12); if (n !== o.r) { o.r = n; o.e.style.setProperty('--r', n.toFixed(2)); } } };
  requestAnimationFrame(loop);
})();
