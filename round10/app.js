/* =========================================================
   窓灯珈琲（まどあかり珈琲）公式サイト — 動きと操作
   並び：1 共通の道具／2 ヘッダーと案内／3 出し方（スクロール・パララックス）／
   4〜 メニュー・予約・確認と取り消し・問い合わせ（2回目で足す）／最後に起動
   ========================================================= */
'use strict';
document.documentElement.classList.add('js');

/* ---------- 1 共通の道具 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mqNav = matchMedia('(max-width: 768px)');
const mqPhone = matchMedia('(max-width: 600px)');
const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const pad2 = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const jpDay = s => { const d = parseDay(s); return `${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digits = s => String(s).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '');

/* ---------- 2 ヘッダーと案内 ---------- */
function initNav() {
  const head = $('[data-head]');
  const toggle = $('[data-nav-toggle]');
  const nav = $('[data-nav]');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const focusables = () => [toggle, ...$$('a[href], button', nav)].filter(el => el.offsetParent !== null);

  const setOpen = (open, returnFocus = true) => {
    toggle.setAttribute('aria-expanded', String(open));
    // 名前は「案内」のまま変えない。開いているかは aria-expanded と、×の形の線で伝える。
    document.documentElement.classList.toggle('nav-lock', open);
    document.body.classList.toggle('nav-open', open);
    if (mqNav.matches) nav.hidden = !open;
    nav.classList.toggle('is-open', open);
    $$('main, .foot, [data-cta-bar]').forEach(el => { el.inert = open; });
    document.dispatchEvent(new Event('madoakari:nav'));
    if (open) $('a', nav).focus();
    else if (returnFocus) toggle.focus();
  };
  const sync = () => { if (mqNav.matches) { nav.hidden = !isOpen(); } else { nav.hidden = false; if (isOpen()) setOpen(false, false); } };

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  nav.addEventListener('click', e => { if (e.target.closest('a') && isOpen()) setOpen(false, false); });
  document.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); return; }
    if (e.key === 'Tab') { // 開いている間は、案内の中だけを回る
      const f = focusables(); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  mqNav.addEventListener('change', sync);
  sync();

  // 最初の画面を過ぎたら、ヘッダーの下に細い線を出す
  const hero = $('[data-hero]');
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(([e]) => head.classList.toggle('is-past', !e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
  }
}

/* ---------- 3 出し方（スクロールで出る・パララックス） ---------- */
function initReveal() {
  if (reduceMotion.matches || !('IntersectionObserver' in window)) return; // 動きを減らす設定では、隠す印を付けない
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px' });
  $$('[data-rv]').forEach(el => { el.classList.add('rv'); io.observe(el); });
  $$('.sec-h .en').forEach(el => { el.classList.add('rv-line'); io.observe(el); });
}

// 案内などで所へ飛ぶとき：着いた所の中身は、出る動きなしで初めから見せる。
// 2画面より遠いときは、なめらかなスクロールを使わず、すぐ移る（長く流れて待たせないため）
function initJump() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href').slice(1);
    const target = id && document.getElementById(id);
    if (!target || target === document.body) return;
    const els = $$('.rv, .rv-line', target);
    els.forEach(el => el.classList.add('in', 'now'));
    requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(el => el.classList.remove('now'))));
    if (reduceMotion.matches || Math.abs(target.getBoundingClientRect().top) < window.innerHeight * 2) return;
    e.preventDefault();
    history.pushState(null, '', `#${id}`);
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

function initParallax() {
  const el = $('[data-parallax]');
  const ok = matchMedia('(hover: hover) and (min-width: 1000px)');
  if (!el) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    if (reduceMotion.matches || !ok.matches) { el.style.transform = ''; return; }
    const y = Math.min(window.scrollY, 600);
    el.style.transform = `translate3d(0, ${(y / 600 * 40).toFixed(1)}px, 0)`; // 最大 40px
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ---------- 4 メニューの絞りこみと写真 ---------- */
// 品の写真（その品そのものが写っている物だけ）：[alt, 写真の下に書く名前]
const PHOTOS = {
  'espresso-shot': ['エスプレッソの機械から、灰色のカップへ2本の筋が落ちている', 'エスプレッソ'],
  'latte-pouring': ['白いカップにミルクを注いで、ラテアートを描く手', 'カフェラテ'],
  'iced-latte': ['背の高いグラスのアイスラテ。氷とミルクが混ざっていく途中', 'アイスラテ'],
  'winter-cappuccino': ['もみの枝と松ぼっくりの間に、赤いカップのスパイスラテと粉糖のかかったミンスパイ', '冬のスパイスラテ'],
  'eggs-benedict': ['白い皿にエッグベネディクトとサラダ。奥にオレンジジュース', 'エッグベネディクト'],
  'croissant-tray': ['深い緑の四角い皿に、クロワッサンが3つ', 'クロワッサン'],
  'apricot-tart': ['黒い石の板に、あんずを並べた四角いタルト', 'あんずと洋なしのタルト'],
  'baked-apple': ['白い布をかけた机に、焼きりんごの皿', '焼きりんご'],
  'panna-cotta': ['白い皿に、木いちごで囲んだ桃色のパンナコッタ', '木いちごのパンナコッタ']
};
const srcsetOf = n => `images/${n}-800.jpg 800w, images/${n}-1600.jpg 1600w`;

// 分類ごとの写真：マウスを品にのせたら、その品の写真へ。分類から出たら、分類の写真にもどす
function initMenuPhoto(g) {
  const img = $('.mg-img', g), cap = $('[data-cap]', g), def = g.dataset.default;
  // 重ねる写真は、入れかえるときだけ使う（HTML には置かない）。
  // はじめに空の img を置くと「src の空の枠」に見えるので、初めて入れかえるときに作る（2026-12-15）
  let next = null;
  const layer = () => {
    if (next) return next;
    next = document.createElement('img');
    next.className = 'mg-next'; next.alt = ''; next.setAttribute('aria-hidden', 'true'); next.hidden = true;
    img.after(next);
    return next;
  };
  let current = def, timer = 0;
  // 上に重ねた写真を opacity で出し、下の写真を替えてから外す
  const show = name => {
    if (!name || name === current || !PHOTOS[name]) return;
    current = name;
    const [alt, label] = PHOTOS[name];
    cap.textContent = `写真：${label}`;
    const apply = () => { img.srcset = srcsetOf(name); img.src = `images/${name}-800.jpg`; img.alt = alt; };
    if (reduceMotion.matches) { apply(); return; }
    layer();
    next.sizes = img.getAttribute('sizes'); next.srcset = srcsetOf(name); next.src = `images/${name}-800.jpg`;
    next.classList.remove('on'); next.hidden = false;
    next.decode().catch(() => {}).then(() => {
      if (current !== name) return;
      requestAnimationFrame(() => next.classList.add('on'));
      setTimeout(() => {
        if (current !== name) return;
        apply();
        img.decode().catch(() => {}).then(() => { if (current === name) { next.hidden = true; next.classList.remove('on'); } });
      }, 480);
    });
  };
  $$('[data-photo]', g).forEach(it => it.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(timer); timer = setTimeout(() => show(it.dataset.photo), 120);
  }));
  g.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(timer); timer = setTimeout(() => show(def), 200);
  });
}

function initMenu() {
  const root = $('[data-section="menu"]');
  if (!root) return;
  const filter = $('[data-menu-filter]', root);
  const btns = $$('button', filter);
  const items = $$('[data-menu-item]', root);
  const groups = $$('[data-group]', root);
  const status = $('[data-menu-status]', root), empty = $('[data-menu-empty]', root);
  groups.forEach(initMenuPhoto);

  const setFilter = cat => {
    // 分類のボタンが画面の上に止まっているか（メニューの途中で押したか）
    const stuck = filter.getBoundingClientRect().top <= parseFloat(getComputedStyle(filter).top) + 1;
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === cat)));
    items.forEach(it => {
      const on = cat === 'all' || it.dataset.cat === cat;
      if (on && it.hidden && !reduceMotion.matches) { it.classList.remove('is-in'); void it.offsetWidth; it.classList.add('is-in'); }
      it.hidden = !on;
    });
    groups.forEach(g => { g.hidden = !$$('[data-menu-item]', g).some(i => !i.hidden); });
    const n = items.filter(i => !i.hidden).length;
    empty.hidden = n > 0;
    status.textContent = n ? `${n}品を表示しています。` : 'この分類の品は、いまありません。';
    // 途中で押したときは、選んだ分類の頭へ移る（上へ戻らなくてよいように）
    const first = groups.find(g => !g.hidden);
    if (stuck && first) first.scrollIntoView({ behavior: 'instant', block: 'start' });
  };
  btns.forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
}

/* ---------- 5 予約のデータ（席の数・保存） ---------- */
const STORE = 'madoakari-reservations-v1';
const CAP = 3;                         // 1つの時刻に3組（1組で1卓）
const SLOT_TIMES = [];
for (let m = 8 * 60; m <= 16 * 60; m += 30) SLOT_TIMES.push(`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
const showTime = t => t.replace(/^0/, '');

const loadRes = () => { try { const v = JSON.parse(localStorage.getItem(STORE)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const saveRes = list => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch (e) { /* 保存できなくても画面は進める */ } };
// ほかのお客さまの予約（日と時刻から決まる数。読みこみ直しても変わらない）
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const othersAt = (day, time) => { const v = hash(`${day} ${time}`) % 10; return v < 2 ? 3 : v < 4 ? 2 : v < 6 ? 1 : 0; };
const closedReason = day => {
  if (parseDay(day).getDay() === 3) return '定休日';
  const md = day.slice(5);
  return (md >= '12-29' || md <= '01-03') ? '年末年始' : '';
};
const leftAt = (list, day, time) => Math.max(0, CAP - othersAt(day, time) - list.filter(r => r.status === 'active' && r.day === day && r.time === time).length);
const bookableDays = () => {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Array.from({ length: 14 }, (_, i) => { const d = new Date(t); d.setDate(t.getDate() + i + 1); return isoDay(d); });
};
const newNumber = list => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s;
  do { s = 'MA-'; for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)]; } while (list.some(r => r.no === s));
  return s;
};
const confRows = r => `
  <div><dt>日にち</dt><dd>${jpDay(r.day)}</dd></div>
  <div><dt>時刻</dt><dd class="num">${showTime(r.time)}</dd></div>
  <div><dt>人数</dt><dd>${r.party}名</dd></div>
  <div><dt>お名前</dt><dd>${esc(r.name)} 様</dd></div>
  <div><dt>電話番号</dt><dd class="num">${esc(r.tel)}</dd></div>
  ${r.note ? `<div><dt>ご要望</dt><dd>${esc(r.note)}</dd></div>` : ''}`;

// 欄のエラー：aria-invalid と、欄の下のことば
const setErr = (input, el, msg) => {
  if (msg) { input.setAttribute('aria-invalid', 'true'); el.textContent = msg; el.hidden = false; }
  else { input.removeAttribute('aria-invalid'); el.textContent = ''; el.hidden = true; }
  return !msg;
};
const telError = v => {
  if (!v) return '電話番号を入れてください。';
  if (!/^[0-9０-９\-－‐\s()（）+]+$/.test(v)) return '電話番号は、数字とハイフンで入れてください（例 000-0000-0000）。';
  const n = digits(v).length;
  if (n < 10) return `桁が足りません（いま${n}桁）。電話番号は10〜11桁です。`;
  if (n > 11) return `桁が多すぎます（いま${n}桁）。電話番号は10〜11桁です。`;
  return '';
};
const scrollToTop = el => {
  const top = el.getBoundingClientRect().top;
  if (top < 60 || top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: 'instant', block: 'start' });
};

/* ---------- 6 席の予約（段：日時と人数 → お名前と電話 → 確認 → 完了） ---------- */
function initReserve() {
  const root = $('[data-reserve]');
  if (!root) return;
  const steps = $$('[data-step]', root);
  const marks = $$('.res-steps li');
  const ORDER = ['when', 'info', 'confirm', 'done'];
  marks.forEach(li => li.insertAdjacentHTML('beforeend', '<span class="vh" data-done-t></span>'));
  const party = $('#r-party'), daysEl = $('[data-days]', root), slotsEl = $('[data-slots]', root), slotErr = $('[data-slot-err]', root);
  const nameIn = $('#r-name'), telIn = $('#r-tel'), noteIn = $('#r-note');
  const nameErr = $('#r-name-err'), telErr = $('#r-tel-err');
  const days = bookableDays();
  const st = { day: null, time: null, name: '', tel: '', note: '' };

  const dayOpen = (list, day) => !closedReason(day) && SLOT_TIMES.some(t => leftAt(list, day, t) > 0);
  const md = s => { const d = parseDay(s); return `${d.getMonth() + 1}月${d.getDate()}日`; };
  const newYear = days.some(d => closedReason(d) === '年末年始');
  $('[data-day-range]', root).textContent = `${md(days[0])}〜${md(days[days.length - 1])}・水曜定休${newYear ? '・12月29日〜1月3日は休み' : ''}`;

  const renderDays = () => {
    const list = loadRes();
    if (!st.day || !dayOpen(list, st.day)) { st.day = days.find(d => dayOpen(list, d)) || days[0]; st.time = null; }
    daysEl.innerHTML = days.map(day => {
      const reason = closedReason(day), full = !reason && !dayOpen(list, day), d = parseDay(day), sel = day === st.day;
      const note = reason === '定休日' ? '定休日' : reason ? '休み' : full ? '満席' : '';
      return `<button type="button" class="day" data-day="${day}" aria-pressed="${sel}" tabindex="${sel ? 0 : -1}"${note ? ' disabled' : ''} aria-label="${jpDay(day)}${note ? ` ${note}` : ''}"><span class="w">${WEEK[d.getDay()]}</span><span class="n">${d.getDate()}</span>${note ? `<span class="x">${note}</span>` : ''}</button>`;
    }).join('');
  };
  const renderSlots = () => {
    const list = loadRes();
    if (st.time && leftAt(list, st.day, st.time) === 0) st.time = null;
    slotsEl.innerHTML = SLOT_TIMES.map(t => {
      const left = leftAt(list, st.day, t);
      return `<button type="button" class="slot" data-slot="${st.day} ${t}" data-left="${left}" aria-pressed="${st.time === t}" tabindex="-1"${left ? '' : ' disabled'}><span class="t">${showTime(t)}</span> <span class="l">${left ? `残り${left}組` : '満席'}</span></button>`;
    }).join('');
    // 時刻も日にちと同じく、Tab で入るのは1つだけ（選んだ時刻、なければ最初の空いた時刻）。中は矢印で移る。
    const open = $$('[data-slot]', slotsEl).filter(b => !b.disabled);
    const first = open.find(b => b.getAttribute('aria-pressed') === 'true') || open[0];
    if (first) first.tabIndex = 0;
  };
  const hideSlotErr = () => { slotErr.hidden = true; slotErr.textContent = ''; };

  const go = (step, focus = true) => {
    steps.forEach(s => {
      const on = s.dataset.step === step;
      s.hidden = !on;
      if (on && !reduceMotion.matches) { s.classList.remove('is-in'); void s.offsetWidth; s.classList.add('is-in'); }
    });
    marks.forEach(li => {
      const done = ORDER.indexOf(li.dataset.for) < ORDER.indexOf(step);
      li.dataset.for === step ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current');
      li.toggleAttribute('data-done', done);
      $('[data-done-t]', li).textContent = done ? '（済み）' : '';
    });
    if (focus) { scrollToTop(root); $(`[data-step="${step}"] .step-h`, root).focus({ preventScroll: true }); }
  };

  // 日：矢印で移り、Enter・Space で選ぶ（選べる日だけ）
  daysEl.addEventListener('click', e => {
    const b = e.target.closest('[data-day]');
    if (!b || b.disabled || b.dataset.day === st.day) return;
    st.day = b.dataset.day; st.time = null;
    $$('[data-day]', daysEl).forEach(x => { const on = x === b; x.setAttribute('aria-pressed', String(on)); x.tabIndex = on ? 0 : -1; });
    hideSlotErr(); renderSlots();
  });
  daysEl.addEventListener('keydown', e => {
    const keys = { ArrowRight: 1, ArrowDown: 7, ArrowLeft: -1, ArrowUp: -7 };
    if (!(e.key in keys) && e.key !== 'Home' && e.key !== 'End') return;
    const all = $$('[data-day]', daysEl), open = all.filter(b => !b.disabled);
    let i = all.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault();
    let target = null;
    if (e.key === 'Home') target = open[0];
    else if (e.key === 'End') target = open[open.length - 1];
    else { const step = keys[e.key]; for (let j = i + step; j >= 0 && j < all.length; j += Math.sign(step)) { if (!all[j].disabled && (Math.abs(step) === 1 || (j - i) % 7 === 0)) { target = all[j]; break; } } }
    if (target) { all.forEach(b => { b.tabIndex = b === target ? 0 : -1; }); target.focus(); }
  });
  slotsEl.addEventListener('click', e => {
    const b = e.target.closest('[data-slot]');
    if (!b || b.disabled) return;
    st.time = b.dataset.slot.slice(11);
    $$('[data-slot]', slotsEl).forEach(x => { const on = x === b; x.setAttribute('aria-pressed', String(on)); x.tabIndex = on ? 0 : -1; });
    hideSlotErr();
  });
  // 時刻：矢印で移る（左右は1つずつ、上下は1段ずつ。満席はとばす）。Home・End で最初と最後の空いた時刻へ
  slotsEl.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const all = $$('[data-slot]', slotsEl), open = all.filter(b => !b.disabled);
    const i = all.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault();
    const top0 = all[0].offsetTop, cols = Math.max(1, all.filter(b => b.offsetTop === top0).length);
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    let target = null;
    if (e.key === 'Home') target = open[0];
    else if (e.key === 'End') target = open[open.length - 1];
    else for (let j = i + step; j >= 0 && j < all.length; j += step) { if (!all[j].disabled) { target = all[j]; break; } }
    if (target) { all.forEach(b => { b.tabIndex = b === target ? 0 : -1; }); target.focus(); }
  });

  // 1 → 2
  $('[data-step="when"]', root).addEventListener('submit', e => {
    e.preventDefault();
    if (!st.time) { slotErr.hidden = false; slotErr.textContent = '時刻を選んでください。'; const f = $('[data-slot][tabindex="0"]', slotsEl); if (f) f.focus({ preventScroll: true }); return; }
    $('[data-sum]', root).textContent = `${jpDay(st.day)} ${showTime(st.time)}・${party.value}名`;
    go('info');
  });
  // 2 → 3
  [nameIn, telIn].forEach(i => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) setErr(i, i === nameIn ? nameErr : telErr, ''); }));
  $('[data-step="info"]', root).addEventListener('submit', e => {
    e.preventDefault();
    const okName = setErr(nameIn, nameErr, nameIn.value.trim() ? '' : 'お名前を入れてください。');
    const okTel = setErr(telIn, telErr, telError(telIn.value.trim()));
    if (!okName || !okTel) { (okName ? telIn : nameIn).focus(); return; }
    Object.assign(st, { name: nameIn.value.trim(), tel: telIn.value.trim(), note: noteIn.value.trim() });
    $('[data-confirm]', root).innerHTML = confRows({ ...st, party: party.value });
    go('confirm');
  });
  // 戻る（入れた物は残す）
  $$('[data-back]', root).forEach(b => b.addEventListener('click', () => {
    if (b.dataset.back === 'when') { renderDays(); renderSlots(); }
    go(b.dataset.back);
  }));
  // 3 → 4：予約を決める
  $('[data-commit]', root).addEventListener('click', () => {
    const list = loadRes();
    if (leftAt(list, st.day, st.time) === 0) {
      renderDays(); renderSlots(); go('when');
      slotErr.hidden = false; slotErr.textContent = 'その時刻は、いま埋まりました。ほかの時刻を選んでください。';
      return;
    }
    const r = { no: newNumber(list), day: st.day, time: st.time, party: party.value, name: st.name, tel: st.tel, note: st.note, status: 'active', at: Date.now() };
    list.push(r); saveRes(list);
    $('[data-reserve-number]', root).textContent = r.no;
    $('[data-done-sum]', root).innerHTML = confRows(r);
    go('done');
  });
  // 完了 → もう一度
  $('[data-again]', root).addEventListener('click', () => {
    st.time = null; nameIn.value = telIn.value = noteIn.value = '';
    renderDays(); renderSlots(); go('when');
  });
  // ほかの所で取り消し・元に戻すがあったら、残りの数を描き直す
  document.addEventListener('madoakari:changed', () => { if (!$('[data-step="when"]', root).hidden) { renderDays(); renderSlots(); } });

  renderDays(); renderSlots();
}

/* ---------- 7 予約の確認と取り消し ---------- */
function initLookup() {
  const form = $('[data-lookup]');
  if (!form) return;
  const out = $('[data-lookup-result]');
  const noIn = $('#lk-no'), telIn = $('#lk-tel'), noErr = $('#lk-no-err'), telErr = $('#lk-tel-err');
  let found = null;
  // 元に戻せるのは、まだ予約できる日で、その時刻に空きがあるときだけ
  const canUndo = r => bookableDays().includes(r.day) && leftAt(loadRes(), r.day, r.time) > 0;

  const render = (mode, msg = '') => {
    const r = found;
    const head = {
      active: msg || 'ご予約があります。',
      ask: 'ご予約があります。',
      cancelled: msg || (canUndo(r) ? 'この予約は取り消しずみです。' : 'この予約は取り消しずみです。同じ日時には、もう戻せません。')
    }[mode];
    out.innerHTML = `
      <p class="lk-msg" tabindex="-1">${head}</p>
      <dl class="conf"><div><dt>予約番号</dt><dd class="num">${esc(r.no)}</dd></div>${confRows(r)}</dl>
      ${mode === 'active' ? '<div class="lk-actions"><button type="button" class="btn" data-lk-cancel>この予約を取り消す</button></div>' : ''}
      ${mode === 'ask' ? `<div class="lk-ask" role="group" aria-labelledby="lk-ask-t"><p id="lk-ask-t" tabindex="-1"><strong>${jpDay(r.day)} ${showTime(r.time)}、${r.party}名さまの予約を取り消します。</strong></p><div class="lk-actions"><button type="button" class="btn btn-warn" data-lk-yes>取り消す</button><button type="button" class="btn" data-lk-no>やめる</button></div></div>` : ''}
      ${mode === 'cancelled' ? `<div class="lk-actions">${canUndo(r) ? '<button type="button" class="btn" data-lk-undo>元に戻す</button>' : '<a class="btn" href="#reserve">別の日時で予約する</a>'}</div>` : ''}`;
    $(mode === 'ask' ? '#lk-ask-t' : '.lk-msg', out).focus();
  };

  [noIn, telIn].forEach(i => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) setErr(i, i === noIn ? noErr : telErr, ''); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const no = noIn.value.trim().toUpperCase().replace(/\s/g, '');
    const okNo = setErr(noIn, noErr, no ? '' : '予約番号を入れてください。');
    const okTel = setErr(telIn, telErr, telIn.value.trim() ? '' : '電話番号を入れてください。');
    if (!okNo || !okTel) { (okNo ? telIn : noIn).focus(); return; }
    found = loadRes().find(r => r.no === no && digits(r.tel) === digits(telIn.value));
    if (!found) {
      out.innerHTML = '<p class="lk-msg" tabindex="-1">予約が見つかりません。予約番号と電話番号をお確かめください。</p>';
      $('.lk-msg', out).focus();
      return;
    }
    render(found.status === 'active' ? 'active' : 'cancelled');
  });
  out.addEventListener('click', e => {
    if (!found) return;
    const list = loadRes(), r = list.find(x => x.no === found.no);
    if (!r) return;
    if (e.target.closest('[data-lk-cancel]')) render('ask');
    else if (e.target.closest('[data-lk-no]')) render('active');
    else if (e.target.closest('[data-lk-yes]')) {
      r.status = 'cancelled'; saveRes(list); found = r;
      render('cancelled', '予約を取り消しました。');
      document.dispatchEvent(new Event('madoakari:changed'));
    } else if (e.target.closest('[data-lk-undo]')) {
      if (leftAt(list, r.day, r.time) === 0) { render('cancelled', 'その時刻は、ほかのご予約で埋まりました。元に戻せません。'); return; }
      r.status = 'active'; saveRes(list); found = r;
      render('active', '予約を元に戻しました。');
      document.dispatchEvent(new Event('madoakari:changed'));
    }
  });
}

/* ---------- 8 問い合わせ ---------- */
function initContact() {
  const form = $('[data-contact]');
  if (!form) return;
  const done = $('[data-contact-done]');
  const f = { name: $('#c-name'), mail: $('#c-mail'), body: $('#c-body') };
  const e = { name: $('#c-name-err'), mail: $('#c-mail-err'), body: $('#c-body-err') };
  Object.keys(f).forEach(k => f[k].addEventListener('input', () => { if (f[k].getAttribute('aria-invalid')) setErr(f[k], e[k], ''); }));
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const mail = f.mail.value.trim();
    const ok = [
      setErr(f.name, e.name, f.name.value.trim() ? '' : 'お名前を入れてください。'),
      setErr(f.mail, e.mail, !mail ? 'メールアドレスを入れてください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? '' : 'メールアドレスの形をお確かめください（例 name@example.com）。'),
      setErr(f.body, e.body, f.body.value.trim() ? '' : '内容を入れてください。')
    ];
    const bad = ['name', 'mail', 'body'].find((k, i) => !ok[i]);
    if (bad) { f[bad].focus(); return; }
    form.reset(); form.hidden = true; done.hidden = false; done.focus();
  });
  $('[data-contact-again]').addEventListener('click', () => { done.hidden = true; form.hidden = false; f.name.focus(); });
}

/* ---------- 9 スマホの下の「席を予約する」 ---------- */
function initCtaBar() {
  const bar = $('[data-cta-bar]');
  if (!bar || !('IntersectionObserver' in window)) return;
  const near = new Set();
  const apply = () => {
    const away = near.size > 0 || document.body.classList.contains('nav-open');
    if (away) {
      bar.classList.add('is-away'); bar.setAttribute('aria-hidden', 'true'); bar.tabIndex = -1;
      if (reduceMotion.matches) bar.style.visibility = 'hidden';
    } else {
      bar.style.visibility = ''; bar.classList.remove('is-away'); bar.removeAttribute('aria-hidden'); bar.removeAttribute('tabindex');
    }
  };
  bar.addEventListener('transitionend', () => { if (bar.classList.contains('is-away')) bar.style.visibility = 'hidden'; });
  const io = new IntersectionObserver(es => { es.forEach(x => x.isIntersecting ? near.add(x.target) : near.delete(x.target)); apply(); });
  $$('[data-section="reserve"], [data-section="lookup"], [data-section="contact"], .foot').forEach(z => io.observe(z));
  document.addEventListener('madoakari:nav', apply);
}

/* ---------- 起動 ---------- */
initNav();
initReveal();
initJump();
initParallax();
initMenu();
initReserve();
initLookup();
initContact();
initCtaBar();
