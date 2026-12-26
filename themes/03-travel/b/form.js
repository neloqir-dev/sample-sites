// 見本のフォーム：どこにも送らない。必須・まちがいを欄の下に出し、送ったあとはボタンを止める
window.sampleForm = (f, done) => {
  const day = f.querySelector('[type=date]'), d = new Date(); if (day) day.min = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const ok = e => { const v = e.value.trim(); if (e.type === 'radio') return !!f.elements[e.name].value; if (!v) return !e.required; if (e.type === 'date') return v >= e.min; if (e.type === 'tel') { const n = v.replace(/[^0-9０-９]/g, '').length; return n === 10 || n === 11; } if (e.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); return true; };
  const box = e => document.getElementById(e.name + '-err'), list = [...f.querySelectorAll('[data-err]')];
  const show = e => { const good = ok(e); box(e).textContent = good ? '' : e.dataset.err; if (e.type !== 'radio') good ? e.removeAttribute('aria-invalid') : e.setAttribute('aria-invalid', 'true'); return good; };
  f.addEventListener('change', ev => { const e = list.find(x => x.name === ev.target.name); if (e && box(e).textContent) show(e); });
  f.addEventListener('submit', ev => { ev.preventDefault(); const bad = list.filter(e => !show(e)); if (bad.length) { bad[0].focus(); return; }
    const t = done(f); if (!t) return; f.querySelector('.send').disabled = true; f.querySelector('.done').textContent = t; });
};
window.jaDay = v => { const [y, m, d] = v.split('-').map(Number); return `${m}月${d}日（${'日月火水木金土'[new Date(y, m - 1, d).getDay()]}）`; };
window.yen = n => n.toLocaleString('ja-JP') + '円';
