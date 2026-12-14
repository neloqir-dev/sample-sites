// 白縁歯科クリニック（見本）：メニューと「今日の診療」。休みの日の決まりはここ1か所（予約のフォームも使う）。
document.documentElement.classList.add('js');

// 診療時間（分）。0=日 … 6=土。null は休診。最終受付は終わりの30分前。
const HOURS = {
  0: null,
  1: { am: [540, 750], pm: [840, 1110] },
  2: { am: [540, 750], pm: [840, 1110] },
  3: { am: [540, 750], pm: null },
  4: null,
  5: { am: [540, 750], pm: [840, 1110] },
  6: { am: [540, 750], pm: [840, 990] }
};
const LAST = 30;
// 祝日の一覧（見本）。2026-12〜2027-12。毎年、内閣府の「国民の祝日」の発表を見て足すこと（更新：2026-12）。
const HOLIDAYS = {
  '2027-01-01': '元日', '2027-01-11': '成人の日', '2027-02-11': '建国記念の日', '2027-02-23': '天皇誕生日',
  '2027-03-21': '春分の日', '2027-03-22': '振替休日', '2027-04-29': '昭和の日', '2027-05-03': '憲法記念日',
  '2027-05-04': 'みどりの日', '2027-05-05': 'こどもの日', '2027-07-19': '海の日', '2027-08-11': '山の日',
  '2027-09-20': '敬老の日', '2027-09-23': '秋分の日', '2027-10-11': 'スポーツの日', '2027-11-03': '文化の日',
  '2027-11-23': '勤労感謝の日'
};
// 医院が決めた休み（毎年同じ日付。月-日の範囲、年をまたぐ物も可）。お知らせ・表の下の文と同じ。
const CLOSURES = [['12-29', '01-03', '年末年始の休み'], ['08-13', '08-15', '夏の休み']];
const DAY = ['日', '月', '火', '水', '木', '金', '土'];
const pad = n => String(n).padStart(2, '0');
const hm = m => Math.floor(m / 60) + ':' + pad(m % 60);
const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

// その日が休診なら理由（言葉）を返す。診療日なら null。
function closedReason(d) {
  const iso = isoOf(d), md = iso.slice(5);
  for (const [a, b, name] of CLOSURES) if (a <= b ? (md >= a && md <= b) : (md >= a || md <= b)) return name;
  if (HOLIDAYS[iso]) return '祝日・' + HOLIDAYS[iso];
  if (!HOURS[d.getDay()]) return DAY[d.getDay()] + '曜の休診';
  return null;
}
window.R21 = { HOURS, LAST, closedReason, DAY, isoOf, hm };

function nextOpen(now) {
  for (let i = 1; i <= 21; i++) {
    const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    if (!closedReason(d)) return (i === 1 ? '明日' : (d.getMonth() + 1) + '月' + d.getDate() + '日') + '（' + DAY[d.getDay()] + '）' + hm(HOURS[d.getDay()].am[0]) + ' から';
  }
  return 'お電話でご確認ください';
}

function todayState(now) {
  const d = now.getDay(), m = now.getHours() * 60 + now.getMinutes(), h = HOURS[d];
  const day = '今日（' + (now.getMonth() + 1) + '月' + now.getDate() + '日・' + DAY[d] + '）';
  const reason = closedReason(now);
  const nxt = '次の診療は ' + nextOpen(now) + '。';
  if (reason) return ['closed', day + 'は休診日です（' + reason + '）。', nxt];
  if (m < h.am[0]) return ['before', day + 'は ' + hm(h.am[0]) + ' からです。', '午前 ' + hm(h.am[0]) + '–' + hm(h.am[1]) + (h.pm ? '・午後 ' + hm(h.pm[0]) + '–' + hm(h.pm[1]) : '・午後は休診') + '（受付は終わりの30分前まで）'];
  if (m < h.am[1] - LAST) return ['open', '診療中です。午前の受付は ' + hm(h.am[1] - LAST) + ' まで。', h.pm ? '午後は ' + hm(h.pm[0]) + '–' + hm(h.pm[1]) + '。' : '今日の午後は休診です。'];
  if (!h.pm) return ['ended', '本日の受付は終了しました。', nxt + '痛みが強い時はお電話でご相談ください。'];
  if (m < h.am[1]) return ['lunch', '午前の受付は終了しました。午後は ' + hm(h.pm[0]) + ' から。', '午後の受付は ' + hm(h.pm[1] - LAST) + ' まで。'];
  if (m < h.pm[0]) return ['lunch', '昼休みです。午後は ' + hm(h.pm[0]) + ' から。', '午後の受付は ' + hm(h.pm[1] - LAST) + ' まで。'];
  if (m >= h.pm[1] - LAST) return ['ended', '本日の受付は終了しました。', nxt + '痛みが強い時はお電話でご相談ください。'];
  return ['open', '診療中です。受付は ' + hm(h.pm[1] - LAST) + ' まで。', '午後は ' + hm(h.pm[1]) + ' まで。'];
}

function markToday() {
  const now = new Date(), d = String(now.getDay());
  document.querySelectorAll('table[data-hours]').forEach(t => {
    t.querySelectorAll('[data-day="' + d + '"]').forEach(c => c.classList.add('is-today'));
    const th = t.querySelector('thead [data-day="' + d + '"]');
    if (th && !th.querySelector('.today-tag')) { const s = document.createElement('span'); s.className = 'today-tag'; s.textContent = '今日'; th.prepend(s); }
  });
  const [state, main, sub] = todayState(now);
  document.querySelectorAll('[data-today]').forEach(box => {
    box.dataset.state = state;
    const el = box.querySelector('.now-text');
    el.textContent = main;
    const s = document.createElement('small'); s.textContent = sub; el.appendChild(s);
  });
}

function menu() {
  const btn = document.querySelector('.menu-btn'), nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  const set = open => { btn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
  });
}

markToday();
menu();
