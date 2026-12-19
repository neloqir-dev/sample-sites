'use strict';
// 料金・時間・休みの日は、ここだけを直す（HTML の文の中の料金は、手で合わせる）
const SHOP = {
  price: { std: 11000, auto: 19800, out: 3300 }, minutes: { std: 90, auto: 150, out: 30 },
  names: { std: 'ふつうの壁掛け', auto: 'お掃除機能つき', out: '外に置く機械' },
  off: 1100, maxUnits: 4, starts: [9 * 60, 13 * 60, 16 * 60], end: 18 * 60 + 30, move: 30, // move：次の家へ移る時間
  cutoff: 15, // うかがう日の前の営業日の、この時まで申し込める
  closed: 3, days: 14,
  rest: ['12-30', '12-31', '1-1', '1-2', '1-3'], // 年末年始の休み
};
// 広告の言葉に、最初の見出しを合わせる：?ad=nioi ／ ?ad=souji（決めた物のほかは、いつもの見出し）
const ADS = {
  nioi: { h: ['つけた時に', 'におうなら、中を', '洗う時期です。'], lead: 'においの元は、奥の羽根や水の受け皿の汚れかもしれません。壁掛けエアコンのカバーを外して、手の届かない奥まで水で洗います。' },
  souji: { h: ['お掃除機能つきも', '中は汚れます。', '開けて洗います。'], lead: '自動で取れるのは、おもにフィルターのほこりです。掃除の機械を外して、その奥の手の届かない所まで水で洗います。', count: { std: 0, auto: 1, out: 0 } },
};
const PARTS = {
  1: ['外して洗う', 'ほこりを止める網です。お風呂場で洗います。ふだんは、掃除機でほこりを取ってもらえれば足ります。'],
  2: ['付けたまま洗う', '空気を冷やす、うすい板の集まりです。曲がりやすいので、板の向きにそって水を当てます。'],
  3: ['付けたまま洗う', '風を送る筒形の羽根です。手の届かない所なので、すきまから水を当てて洗います。'],
  4: ['付けたまま洗う', '冷えて出た水を受けるお皿です。ぬめりを流し、水がつまらず外へ出るかも見ます。'],
  5: ['外して洗う', '風の向きを変える板と、そのまわりです。黒い点が見えやすい所です。外れない形の物は、ふいて仕上げます。'],
  6: ['洗わない', '水がかかると故障や火事の元になります。先に包んで、ぬらさないようにします。'],
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const yen = n => n.toLocaleString('ja-JP');
const count = { std: 1, auto: 0, out: 0 };
let slot = null;

const ad = ADS[new URLSearchParams(location.search).get('ad')];
if (ad) {
  $('#h1').replaceChildren(...ad.h.map(t => Object.assign(document.createElement('span'), { textContent: t })));
  $('#lead').textContent = ad.lead;
  if (ad.count) {
    Object.assign(count, ad.count);
    $('#deal-name').textContent = 'お掃除機能つき 1台'; $('#deal-price').textContent = yen(SHOP.price.auto); $('#deal-min').textContent = '作業は約150分。'; $('#deal-other').textContent = 'ふつうの壁掛けは 11,000円。';
  }
}

const units = () => count.std + count.auto;
const total = () => Object.keys(count).reduce((s, k) => s + count[k] * SHOP.price[k], 0) - Math.max(0, units() - 1) * SHOP.off;
const minutes = () => Object.keys(count).reduce((s, k) => s + count[k] * SHOP.minutes[k], 0);
const hm = m => (m >= 60 ? Math.floor(m / 60) + '時間' : '') + (m % 60 ? m % 60 + '分' : '') || '0分';
const clock = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
const detail = () => Object.keys(count).filter(k => count[k]).map(k => `${SHOP.names[k]} ${count[k]}台`).join('、') + (units() > 1 ? `（2台目からの値引き ${yen((units() - 1) * SHOP.off)}円）` : '');

for (const box of $$('.step')) {
  const k = box.dataset.step;
  box.innerHTML = `<button type="button" data-d="-1" aria-label="${SHOP.names[k]}を1台減らす">−</button><span class="num"></span><button type="button" data-d="1" aria-label="${SHOP.names[k]}を1台ふやす" ${box.closest('#form') ? 'aria-describedby="e-units"' : ''}>＋</button>`;
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const had = slot;
    count[k] += +b.dataset.d; count.out = Math.min(count.out, units()); update();
    say(`${detail() || '0台'}、合計 ${yen(total())}円。` + (had && !slot ? $('#slot-hint').textContent : ''));
  });
}
function say(t) { $('#live').textContent = t; }
function canAdd(k) { return k === 'out' ? count.out < units() : units() < SHOP.maxUnits; }
function update() {
  for (const box of $$('.step')) {
    const k = box.dataset.step, [minus, plus] = $$('button', box);
    $('.num', box).textContent = count[k];
    minus.setAttribute('aria-disabled', count[k] === 0); plus.setAttribute('aria-disabled', !canAdd(k));
  }
  $$('[data-total]').forEach(e => e.textContent = yen(total()));
  $$('[data-detail]').forEach(e => e.textContent = units() ? detail() : '台数を入れてください');
  $$('[data-time]').forEach(e => e.textContent = units() ? '約' + hm(minutes()) : '—');
  if (units()) setErr('units', '');
  drawDays();
}

const WEEK = '日月火水木金土';
const key = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const label = s => `${s.date.getMonth() + 1}月${s.date.getDate()}日（${WEEK[s.date.getDay()]}）${clock(s.start)}〜${clock(s.start + minutes())}ごろ`;
const full = (d, i) => (d.getDate() * 7 + i * 5) % 4 === 0; // 見本の「うまっている枠」
const off = d => d.getDay() === SHOP.closed || SHOP.rest.includes(`${d.getMonth() + 1}-${d.getDate()}`);
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
// 前の営業日の15時をすぎたら、その日は申し込めない（確かめの電話と、無料で取り消せる時間を残すため）
function inTime(d) { let b = plus(d, -1); while (off(b)) b = plus(b, -1); b.setHours(SHOP.cutoff); return new Date() < b; }
// うまっている枠が、作業と移動の時間に重なるか
const clash = (d, st, m) => SHOP.starts.some((s, i) => s > st && s < st + m + SHOP.move && full(d, i));
const canBook = (d, st) => !off(d) && inTime(d) && !full(d, SHOP.starts.indexOf(st)) && st + minutes() <= SHOP.end && !clash(d, st, minutes());
function drawDays() {
  const m = minutes(), now = new Date(); let kept = false, first = plus(now, 1);
  while (off(first) || !inTime(first)) first = plus(first, 1);
  const boxes = [];
  for (let n = 0; n < SHOP.days; n++) {
    const d = plus(first, n), el = document.createElement('div');
    el.className = 'day'; el.innerHTML = `<h3>${d.getMonth() + 1}/${d.getDate()}<small>（${WEEK[d.getDay()]}）</small></h3>`;
    if (off(d)) { el.classList.add('closed'); el.insertAdjacentHTML('beforeend', '<p>休み</p>'); boxes.push(el); continue; }
    SHOP.starts.forEach((st, i) => {
      const taken = full(d, i), no = taken ? 'うまっています' : st + m > SHOP.end ? '時間が足りません' : clash(d, st, m) ? '次の予約と重なります' : '', id = `s-${key(d)}-${st}`, on = slot && key(slot.date) === key(d) && slot.start === st && canBook(d, st);
      if (on) kept = true;
      const w = document.createElement('label');
      w.innerHTML = `<input type="radio" name="slot" id="${id}" value="${st}" ${no ? 'disabled' : ''} ${on ? 'checked' : ''} aria-describedby="e-slot"><span>${clock(st)}${no ? `<small>${no}</small>` : ''}</span>`;
      $('input', w).setAttribute('aria-label', `${d.getMonth() + 1}月${d.getDate()}日 ${clock(st)}から${no ? ' ' + no : ''}`);
      $('input', w).addEventListener('change', () => { slot = { date: d, start: st }; setErr('slot', ''); hint(); });
      el.append(w);
    });
    boxes.push(el);
  }
  $('#days').replaceChildren(...boxes);
  const lost = slot && !kept; if (lost) slot = null;
  hint(lost);
}
function hint(lost) {
  const m = minutes();
  $('#slot-hint').textContent = !units() ? '先に台数を入れてください。'
    : SHOP.starts[0] + m > SHOP.end ? `作業が約${hm(m)}かかり、1日では終わりません。台数を減らすか、電話で相談してください。`
    : slot ? `${label(slot)}を選んでいます。`
    : (lost ? '選んだ日と時間は、使えなくなりました。選びなおしてください。' : '') + `始まる時間を選んでください。作業は約${hm(m)}です。`;
}

function setErr(name, text) {
  const e = $('#e-' + name); e.hidden = !text; e.textContent = text;
  const f = $('#' + name); if (f) text ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid');
}
const tel = () => $('#tel').value.normalize('NFKC').replace(/[^\d]/g, '');
const telOk = () => /^0\d{9,10}$/.test(tel()) && !/[^\d\s()+\-ー−‐–]/.test($('#tel').value.normalize('NFKC'));
const CHECK = {
  units: () => units() ? '' : '台数を1台以上にしてください。',
  slot: () => { if (slot && !canBook(slot.date, slot.start)) drawDays(); return slot ? '' : 'うかがう日と時間を選んでください。'; },
  area: () => ({ '': '地域を選んでください。', other: 'この地域には、うかがっていません。灯野市・川端町・北灯野町だけです。' }[$('#area').value] || ''),
  addr: () => $('#addr').value.trim() ? '' : '町名と番地を入れてください。',
  name: () => $('#name').value.trim() ? '' : 'お名前を入れてください。',
  tel: () => !$('#tel').value.trim() ? '電話番号を入れてください。' : telOk() ? '' : '0から始まる10けたか11けたの数字で入れてください。',
  age: () => $('#age').value ? '' : 'どれかを選んでください。',
};
for (const n of ['area', 'addr', 'name', 'tel', 'age']) $('#' + n).addEventListener(n === 'area' ? 'change' : 'input', () => { if (!$('#e-' + n).hidden || n === 'area') setErr(n, CHECK[n]()); });
$('#age').addEventListener('change', e => { $('#age-note').hidden = !['old', 'unknown'].includes(e.target.value); });

function show(id) {
  for (const i of ['form', 'confirm', 'done']) $('#' + i).hidden = i !== id;
  const h = $('#' + id + ' h2'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' });
}
$('#form').addEventListener('submit', e => {
  e.preventDefault(); let first = null;
  for (const n in CHECK) { const t = CHECK[n](); setErr(n, t); if (t && !first) first = n; }
  if (first) { const t = first === 'units' ? $('#form .step button[data-d="1"]') : first === 'slot' ? $('#days input:not(:disabled)') || $('#form .step button') : $('#' + first); t.focus(); t.scrollIntoView({ block: 'center' }); return; }
  const rows = [['たのむ物', detail()], ['合計', `${yen(total())}円（税込）。変わるのは、機種や台数がちがった時だけ`], ['日と時間', label(slot)], ['支払い', '作業のあと、その場で現金かカード'], ['取り消し', '前の営業日の18時まで無料。そのあとは合計の半分。電話で受け付けます'],
    ['うかがう先', $('#area').value + ' ' + $('#addr').value.trim()], ['お名前', $('#name').value.trim()], ['電話番号', tel()], ['エアコンの古さ', $('#age').selectedOptions[0].text], ['伝えておきたいこと', $('#memo').value.trim() || 'なし']];
  $('#confirm-list').replaceChildren(...rows.flatMap(([a, b]) => [Object.assign(document.createElement('dt'), { textContent: a }), Object.assign(document.createElement('dd'), { textContent: b })]));
  show('confirm');
});
$('#back').addEventListener('click', () => show('form'));
$('#send').addEventListener('click', () => {
  if (CHECK.slot()) { show('form'); setErr('slot', CHECK.slot()); $('#hi').scrollIntoView(); return; } $('#done-sum').textContent = `${label(slot)}　${detail()}　${yen(total())}円（税込）`; show('done'); });
$('#again').addEventListener('click', () => { $('#form').reset(); Object.assign(count, { std: 1, auto: 0, out: 0 }, ad?.count); slot = null; $('#age-note').hidden = true; for (const n in CHECK) setErr(n, ''); update(); show('form'); });

function pick(n) {
  $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === n));
  $$('[data-part]').forEach(g => g.classList.toggle('on', g.dataset.part === n));
  $('#part-how').textContent = PARTS[n][0]; $('#part-text').textContent = PARTS[n][1];
}
$$('[data-pick]').forEach(b => b.addEventListener('click', () => pick(b.dataset.pick)));
$$('[data-part]').forEach(g => g.addEventListener('click', () => pick(g.dataset.part)));
pick('3');

// 風口の絵：奥の羽根と、風の向きの板。上の絵だけに黒い点を打つ（毎回同じ場所）
$$('.dirt').forEach((s, i) => {
  let h = ''; for (let x = -20; x < 1200; x += 15) h += `<path d="M${x} 0l9 46" class="blade"/>`;
  h += '<path d="M0 52H1180V78H0Z" class="louver"/>'; for (let x = 148; x < 1180; x += 148) h += `<path d="M${x} 6V52" class="rib"/>`;
  if (i === 0) { let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let n = 0; n < 300; n++) { const c = 60 + Math.floor(rnd() * 9) * 132, x = c + (rnd() + rnd() - 1) * 90, y = 50 + rnd() * rnd() * 27; h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + rnd() * rnd() * 3.4).toFixed(1)}" class="mold"/>`; } }
  s.innerHTML = h;
});

// 下に付いてくるボタン（狭い画面だけ）：最初のボタンを過ぎてから、申し込みの欄に着くまで
const seen = { hero: true, form: false }, stick = $('#stick');
new IntersectionObserver(es => { const e = es.at(-1); seen.hero = e.isIntersecting || e.boundingClientRect.top > 0; stick.hidden = seen.hero || seen.form; }).observe($('.hero .btn'));
new IntersectionObserver(es => { const e = es.at(-1); seen.form = e.isIntersecting || e.boundingClientRect.top < 0; stick.hidden = seen.hero || seen.form; }).observe($('#moushikomi'));
update(); $('#form').hidden = false;
if (location.hash === '#hi') $('#hi').scrollIntoView();
