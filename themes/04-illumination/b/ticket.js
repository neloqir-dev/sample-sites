/* 百灯の丘（架空）の決まり。料金・休み・時刻はここだけ直す */
window.HILL = { first: '2026-11-20', last: '2027-02-28', adult: 1800, child: 900, slots: ['17:00', '18:00', '19:00', '20:00', '21:00'],
  closed(v) { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).getDay() === 3 || v === '2027-01-01'; }, out(v) { return v < this.first || v > this.last; } };
(() => {
  const pad = n => String(n).padStart(2, '0'), now = new Date(), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, el = document.getElementById('tonight');
  if (el) { const h = now.getHours() + now.getMinutes() / 60; el.textContent = today < HILL.first ? '11月20日に、点灯を始めます' : today > HILL.last ? '今季の点灯は終わりました' : HILL.closed(today) ? '今日は休みです' : h < 17 ? '今夜は 17:00 に点灯します' : h < 21 ? '点灯中です。入場は 21:00 まで' : h < 22 ? '点灯中です。今日の入場は終わりました' : '今日の点灯は終わりました'; }
  const f = document.getElementById('f'); if (!f) return; const q = new URLSearchParams(location.search), qs = q.get('slot'), qd = q.get('date'); if (HILL.slots.includes(qs)) f.slot.value = qs; if (/^\d{4}-\d\d-\d\d$/.test(qd || '') && !HILL.out(qd) && qd >= today) f.date.value = qd;
  const sum = () => HILL.adult * f.adult.value + HILL.child * f.child.value, show = () => { document.getElementById('sum').textContent = yen(sum()); }; f.addEventListener('change', show); show();
  sampleForm(f, () => { const v = f.date.value, er = document.getElementById('date-err'), bad = HILL.out(v) ? '11月20日から2月28日の間でえらんでください' : HILL.closed(v) ? 'その日は休みです。水曜と1月1日をのぞいてえらんでください' : v === today && now.getHours() > parseInt(f.slot.value) ? 'その時刻はもう過ぎています。後の時刻か、別の日をえらんでください' : ''; if (bad) { er.textContent = bad; f.date.setAttribute('aria-invalid', 'true'); f.date.focus(); return ''; }
    return `${jaDay(v)} ${f.slot.value} の入場、おとな${f.adult.value}名・こども${f.child.value}名で受けつけました。合計 ${yen(sum())}。見本のため、券は発行されません。`; });
  f.date.max = HILL.last; if (f.date.min < HILL.first) f.date.min = HILL.first;
})();
