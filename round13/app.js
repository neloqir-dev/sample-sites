/* =========================================================
   火床（ひどこ）　app.js
   1. 土台  2. ヘッダーと案内  3. ファーストビュー
   4. スクロールで出る  5. 料理の絞りこみ  6. 予約のデータ
   7. 席の予約  8. 予約の確認と取り消し  9. 問い合わせ
   10. 下の予約の帯
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 1. 土台 ---------- */
  const root = document.documentElement;
  root.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqMobileNav = window.matchMedia('(max-width: 1100px)');
  const reduced = () => mqReduce.matches;
  const later = (fn, ms) => (reduced() ? fn() : setTimeout(fn, ms));

  /* ---------- 2. ヘッダーと案内 ---------- */
  const header = $('[data-header]');
  const nav = $('[data-nav]');
  const toggle = $('[data-nav-toggle]');
  const outside = () => $$('main, footer');
  let navOpen = false;
  let updateDock = () => {};

  const setNav = (open, focusBack = true) => {
    if (open === navOpen) return;
    navOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    outside().forEach(el => { el.inert = open; });
    document.body.style.overflow = open ? 'hidden' : '';
    updateDock();
    if (open) {
      nav.classList.add('is-mounted');
      void nav.offsetWidth;
      nav.classList.add('is-open');
      header.classList.add('is-solid');
      const first = $('a', nav);
      if (first) first.focus();
    } else {
      nav.classList.remove('is-open');
      later(() => { if (!navOpen) nav.classList.remove('is-mounted'); }, 220);
      updateHeader();
      if (focusBack) toggle.focus();
    }
  };
  toggle.addEventListener('click', () => setNav(!navOpen));
  document.addEventListener('keydown', e => {
    if (!navOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); setNav(false); return; }
    if (e.key === 'Tab') {
      const items = [toggle, ...$$('a', nav)];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => { if (navOpen) setNav(false, false); }));
  mqMobileNav.addEventListener('change', () => { if (!mqMobileNav.matches) setNav(false, false); });

  const hero = $('[data-hero]');
  function updateHeader() {
    if (navOpen) return;
    const past = hero.getBoundingClientRect().bottom < 120;
    header.classList.toggle('is-solid', past);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  /* ---------- 3. ファーストビュー（火の粉の背景） ----------
     canvas 1つ。火の粉は写真の下の端から上の端まで、6〜16 秒で昇り、横へ流れる。
     止めるボタン・画面の外・タブが隠れたとき・「動きを減らす」設定では requestAnimationFrame を呼ばない。
     止めたときは最後の絵が残る。「動きを減らす」設定では、火の粉が見える止まった1枚を描く（ボタンを押したときだけ動く）。
     ボタンの見える名前は、いま押すと何が起きるかを言う（動いている：止める／止めている：再開する）。 */
  const canvas = $('[data-embers]');
  const mtBtn = $('[data-motion-toggle]');
  const MKEY = 'hidoko13-motion';
  if (canvas && canvas.getContext && mtBtn) {
    const ctx = canvas.getContext('2d');
    const mtLabel = $('.mt-label', mtBtn);
    let W = 0, H = 0, parts = [], raf = 0, last = 0, t = 0, inView = true;
    let userOff = false, userOn = false;
    try { userOff = localStorage.getItem(MKEY) === 'off'; } catch (e) { /* 残せないときは動かす */ }
    const stopped = () => userOff || (reduced() && !userOn);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const TAU = Math.PI * 2;
    // 光る粒の絵を先に2つ作り、毎コマは drawImage だけにする（芯は明るく、まわりはやわらかく消える）
    const sprite = (core, mid, edge) => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, core); gr.addColorStop(0.18, core); gr.addColorStop(0.36, mid);
      gr.addColorStop(0.62, edge); gr.addColorStop(1, 'rgba(241,108,75,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return c;
    };
    const EMBER = sprite('#ffc79a', 'rgba(255,140,92,.9)', 'rgba(241,108,75,.22)');
    const SPARK = sprite('#fff0dc', 'rgba(255,196,140,.9)', 'rgba(255,140,92,.24)');
    const spawn = (p, fresh) => {
      p.spark = Math.random() < 0.12;                       // 1割ほどは、明るく速い火花
      p.r = p.spark ? rnd(1, 1.5) : 0.8 + 1.4 * Math.random() ** 1.2; // 芯の半径。明るい所の直径でおよそ 2〜6px
      if (W <= 600) p.r *= 0.9;
      p.life = p.spark ? rnd(6, 9) : rnd(9, 16);          // 下の端から上の端まで昇る秒数
      p.age = fresh ? rnd(0, p.life) : 0;
      p.x0 = rnd(-0.04, 1.04) * W;
      p.drift = rnd(-0.06, 0.16) * W;                       // 昇るあいだに横へ流れる量
      p.sway = rnd(6, 26); p.swayT = rnd(3, 7); p.flT = rnd(1.6, 4); p.ph = rnd(0, TAU);
      p.peak = p.spark ? 1 : rnd(0.7, 1);
      return p;
    };
    const size = () => {
      const hr = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hr.width; H = hr.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 粒の数：1280 で 76、768 で 50 ほど、600 以下は 30
      const n = W <= 600 ? 30 : Math.round(Math.min(90, Math.max(44, (W * H) / 13500)));
      parts = Array.from({ length: n }, () => spawn({}, true));
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        const k = p.age / p.life;
        const s = Math.sin((t / p.flT) * TAU + p.ph);
        const a = p.peak * Math.min(1, k / 0.06) * Math.min(1, (1 - k) / 0.3) * (p.spark ? 0.6 + 0.4 * s : 0.74 + 0.26 * s);
        if (a < 0.02) continue;
        const d = p.r * (1 - 0.3 * k) * 8;                  // 昇るほど冷えて小さくなる
        const x = p.x0 + p.drift * k + Math.sin((t / p.swayT) * TAU + p.ph) * p.sway;
        const y = H + 12 - k * (H + 24);
        ctx.globalAlpha = a;
        ctx.drawImage(p.spark ? SPARK : EMBER, x - d / 2, y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };
    const live = () => !stopped() && inView && !document.hidden;
    const step = now => {
      raf = 0;
      if (!live()) { last = 0; return; }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now; t += dt;
      for (const p of parts) { p.age += dt; if (p.age >= p.life) spawn(p, false); }
      draw();
      raf = requestAnimationFrame(step);
    };
    const run = () => { if (!raf && live()) { last = 0; raf = requestAnimationFrame(step); } };
    const halt = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
    const sync = () => {
      const off = stopped();
      mtBtn.dataset.paused = String(off);
      mtLabel.textContent = !off ? '背景の動きを止める' : userOff ? '背景の動きを再開する' : '背景の動きを始める';
      live() ? run() : halt();
    };
    mtBtn.addEventListener('click', () => {
      const off = !stopped();
      userOff = off; userOn = !off;
      try { if (off) localStorage.setItem(MKEY, 'off'); else localStorage.removeItem(MKEY); } catch (e) { /* 開いている間は効く */ }
      sync();
    });
    mqReduce.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; sync(); }).observe(hero);
    }
    let rsz = 0;
    window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { size(); draw(); }, 150); });
    size(); draw(); sync();
  }

  /* ---------- 4. スクロールで出る ---------- */
  const revealEls = $$('[data-reveal]');
  if (!reduced() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        el.classList.add('reveal-in');
        requestAnimationFrame(() => el.classList.remove('reveal-wait'));
        el.addEventListener('transitionend', () => el.classList.remove('reveal-in'), { once: true });
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(el => {
      if (el.getBoundingClientRect().top > window.innerHeight) el.classList.add('reveal-wait');
      io.observe(el);
    });
  }

  /* ---------- 5. 料理の絞りこみ ---------- */
  const filterBox = $('[data-menu-filter]');
  const menuItems = $$('[data-menu-item]');
  const groups = $$('.mg');
  const menuCount = $('[data-menu-count]');
  const CAT_NAME = { all: 'すべて', starter: '前菜', grill: '炭火', dessert: 'デザート', drink: '飲み物' };
  // 写真の窓：品に触れる・フォーカス・押すと、その皿の写真を出す。600px 以下では押した品のすぐ下へ窓を移す
  const win = $('[data-mwin]');
  let curCat = 'all';
  const winHome = win.parentElement;
  const winCap = $('[data-mwin-cap]');
  const mqPhone = window.matchMedia('(max-width: 600px)');
  const mqHover = window.matchMedia('(hover: hover)');
  const itemBtn = new Map();
  const showDish = li => {
    const key = li.dataset.photo;
    $$('img', win).forEach(img => {
      const on = img.dataset.mp === key;
      if (on && img.hidden) {
        img.hidden = false;
        if (!reduced()) {
          img.classList.remove('is-show'); void img.offsetWidth; img.classList.add('is-show');
          img.addEventListener('animationend', () => img.classList.remove('is-show'), { once: true });
        }
      } else if (!on) img.hidden = true;
    });
    winCap.textContent = li.dataset.cap;
    itemBtn.forEach((b, x) => b.setAttribute('aria-pressed', String(x === li)));
  };
  const winBack = () => { if (win.parentElement !== winHome) winHome.append(win); };
  menuItems.forEach(li => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mi-btn';
    b.setAttribute('aria-controls', 'mwin'); b.setAttribute('aria-pressed', 'false');
    while (li.firstChild) b.append(li.firstChild);
    li.append(b); itemBtn.set(li, b);
    b.addEventListener('click', () => {
      showDish(li);
      if (mqPhone.matches) li.append(win);
    });
    b.addEventListener('focus', () => { if (!mqPhone.matches) showDish(li); });
    li.addEventListener('mouseenter', () => { if (mqHover.matches && !mqPhone.matches) showDish(li); });
  });
  mqPhone.addEventListener('change', winBack);
  showDish(menuItems[0]);
  $$('button', filterBox).forEach(btn => btn.addEventListener('click', () => {
    curCat = btn.dataset.filter;
    $$('button', filterBox).forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
    let n = 0;
    menuItems.forEach(li => {
      const show = curCat === 'all' || li.dataset.cat === curCat;
      li.hidden = !show;
      li.classList.remove('is-in');
      if (show) { n++; if (!reduced()) { void li.offsetWidth; li.classList.add('is-in'); } }
    });
    groups.forEach(g => { g.hidden = !$$('[data-menu-item]', g).some(li => !li.hidden); });
    menuCount.textContent = `${CAT_NAME[curCat]} ${n}品`;
    winBack();
    if (curCat !== 'all') showDish(menuItems.find(li => !li.hidden));
    // 表を下までたどった所で絞りこんだら、見える最初の分類の頭まで戻す（貼りつく絞りこみの下に）
    const firstGroup = groups.find(g => !g.hidden);
    const edge = filterBox.getBoundingClientRect().bottom;
    const top = firstGroup.getBoundingClientRect().top;
    if (top < edge) window.scrollBy({ top: top - edge - 8, behavior: reduced() ? 'auto' : 'smooth' });
  }));

  /* ---------- 6. 予約のデータ ---------- */
  const COURSES = { yoi: { name: 'ひと網のコース', price: 8800 }, hidoko: { name: '火床のコース', price: 14300 }, seat: { name: '席のみ', price: 0 } };
  const SEATS = {
    counter: { name: 'カウンター', min: 1, max: 2, cap: 6, unit: '席' },
    table: { name: 'テーブル', min: 2, max: 6, cap: 3, unit: '卓' }
  };
  const TIMES = ['17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  const KEY = 'hidoko13-reservations';
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const jpDay = s => { const d = parse(s); return `${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`; };
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 全角の数字・英字・記号を半角に（NFKC）。ハイフンに見える字（‐ ‑ ‒ – — ― − ー ｰ －）はすべて「-」に
  const norm = v => String(v).normalize('NFKC').replace(/[\u2010-\u2015\u2212\u30FC\uFF70]/g, '-');
  const telDigits = v => norm(v).replace(/\D/g, '');
  const telOk = v => /^[\d\s()-]+$/.test(norm(v).trim()) && /^0\d{9,10}$/.test(telDigits(v));
  // 見せる形：11けたは 3-4-4、03・06 で始まる10けたは 2-4-4、ほかの10けたは 3-3-4
  const telFmt = v => {
    const d = telDigits(v);
    if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    return /^0[36]/.test(d) ? `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  };
  const numNorm = v => norm(v).toUpperCase().replace(/[\s-]/g, '');
  // 定休日：月曜日と、年末年始（12月31日〜1月3日）
  const isClosed = d => d.getDay() === 1 || (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() <= 3);
  // 予約できる日：翌日から30日先まで
  const DAYS = (() => {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Array.from({ length: 30 }, (_, i) => { const d = new Date(t); d.setDate(t.getDate() + i + 1); return d; });
  })();
  // 前から入っている予約。営業日の順に、時刻ごとの [テーブルの卓, カウンターの席]
  const PRE_PLAN = [
    { '17:30': [1, 0], '18:00': [1, 2], '18:30': [3, 4], '19:00': [2, 6], '19:30': [1, 3], '20:00': [0, 1] },
    { '18:00': [1, 3], '18:30': [3, 5], '19:00': [3, 5], '19:30': [2, 2] },
    { '18:00': [3, 4], '18:30': [3, 6], '19:00': [3, 6], '19:30': [3, 4], '20:00': [3, 2] },
    { '19:00': [1, 2] },
    {},
    { all: [3, 6] },
    { '18:30': [2, 4], '19:00': [2, 5] },
    {},
    { '19:00': [3, 3], '19:30': [1, 2] },
    {}, {},
    { '18:30': [1, 6], '19:00': [2, 4] }
  ];
  const PRE = {};
  DAYS.filter(d => !isClosed(d)).forEach((d, i) => { if (PRE_PLAN[i]) PRE[ymd(d)] = PRE_PLAN[i]; });
  const preUsed = (day, time, seat) => {
    const p = PRE[day]; if (!p) return 0;
    const v = p.all || p[time];
    return v ? v[seat === 'table' ? 0 : 1] : 0;
  };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  let bookings = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bookings)); } catch (e) { /* 残せないときも、開いている間は続ける */ } };
  const left = (day, time, seat) => {
    const mine = bookings.filter(b => b.status === 'active' && b.day === day && b.time === time && b.seat === seat)
      .reduce((s, b) => s + (seat === 'table' ? 1 : b.party), 0);
    return Math.max(0, SEATS[seat].cap - preUsed(day, time, seat) - mine);
  };
  const fits = (l, seat, party) => (seat === 'table' ? l >= 1 : l >= party);
  const seatOk = (seat, party) => party >= SEATS[seat].min && party <= SEATS[seat].max;
  const dayInfo = (day, seat, party) => {
    if (isClosed(parse(day))) return { mark: '休', word: '定休日', closed: true };
    const n = TIMES.filter(t => fits(left(day, t, seat), seat, party)).length;
    if (!n) return { mark: '×', word: '満席', full: true };
    return n <= 3 ? { mark: '△', word: '残りわずか' } : { mark: '○', word: '空きあり' };
  };

  // フォームのまちがいの出し方（予約・呼び出し・問い合わせで同じ）
  const setFieldError = (input, msg) => {
    const err = document.getElementById(input.id + '-err');
    if (msg) { input.setAttribute('aria-invalid', 'true'); err.textContent = '※ ' + msg; err.hidden = false; }
    else { input.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
    return !msg;
  };
  $$('.fld input, .fld textarea').forEach(el => el.addEventListener('input', () => {
    if (el.getAttribute('aria-invalid') === 'true') setFieldError(el, '');
  }));

  /* ---------- 7. 席の予約 ---------- */
  const rsv = $('[data-reserve]');
  const st = { party: 2, seat: 'table', day: null, slot: null, course: null, step: 'when' };
  const partySel = $('[data-party]', rsv);
  const seatInputs = $$('input[name="seat"]', rsv);
  const courseInputs = $$('input[name="course"]', rsv);
  const daysBox = $('[data-days]', rsv);
  const slotsBox = $('[data-slots]', rsv);
  const seatWhy = $('[data-seat-why]', rsv);
  const slotMsg = $('[data-slot-msg]', rsv);
  const whenErr = $('[data-when-err]', rsv);
  const whenHint = $('[data-when-hint]', rsv);
  // 「次へ」の横の案内：時刻を選ぶ前は何をすれば進めるか、選んだあとは選んだ日時を出す
  const updateWhenHint = () => {
    if (!whenHint) return;
    whenHint.textContent = st.slot ? `${jpDay(st.slot.split(' ')[0])} ${st.slot.split(' ')[1]} で次へ進めます。` : '時刻を選んでから、次へ進んでください。';
  };
  const courseErr = $('[data-course-err]', rsv);
  const dayLabel = $('[data-day-label]', rsv);
  const pickNote = $('[data-pick-note]', rsv);
  const infoForm = $('[data-info-form]', rsv);
  const fName = $('#r-name'), fTel = $('#r-tel'), fNote = $('#r-note');
  const confirmEl = $('[data-confirm]', rsv);
  const rsvSum = $('[data-rsv-sum]', rsv);
  const stepBar = $('.rsv-steps', rsv);
  const STEPS = ['when', 'course', 'info', 'confirm', 'done'];
  const slotTime = () => st.slot.slice(11);

  const firstOpenDay = () => {
    const keys = DAYS.map(ymd);
    return keys.find(k => { const i = dayInfo(k, st.seat, st.party); return !i.closed && !i.full; }) || keys.find(k => !isClosed(parse(k)));
  };
  const renderSeats = () => {
    if (!seatOk(st.seat, st.party)) st.seat = st.seat === 'table' ? 'counter' : 'table';
    seatInputs.forEach(inp => {
      inp.disabled = !seatOk(inp.value, st.party);
      inp.checked = inp.value === st.seat;
      if (inp.disabled) inp.setAttribute('aria-describedby', 'seat-why'); else inp.removeAttribute('aria-describedby');
    });
    seatWhy.textContent = st.party >= 3 ? `カウンターは1〜2名の席です。${st.party}名はテーブルへご案内します。`
      : st.party === 1 ? 'テーブルは2名からの席です。1名はカウンターへご案内します。' : '';
  };
  const renderDays = () => {
    daysBox.textContent = '';
    const months = [];
    DAYS.forEach(d => {
      const k = d.getFullYear() * 12 + d.getMonth();
      let m = months.find(x => x.k === k);
      if (!m) months.push(m = { k, y: d.getFullYear(), mo: d.getMonth() + 1, days: [] });
      m.days.push(d);
    });
    months.forEach(m => {
      const wrap = document.createElement('div');
      wrap.className = 'cal-month';
      wrap.innerHTML = `<p class="cal-cap">${m.y}年${m.mo}月</p><div class="cal-week cal-dows" aria-hidden="true">${WEEK.map(w => `<span class="dow">${w}</span>`).join('')}</div>`;
      const grid = document.createElement('div');
      grid.className = 'cal-week';
      for (let i = 0; i < m.days[0].getDay(); i++) grid.insertAdjacentHTML('beforeend', '<span aria-hidden="true"></span>');
      m.days.forEach(d => {
        const key = ymd(d), info = dayInfo(key, st.seat, st.party);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'day';
        b.dataset.day = key;
        b.disabled = !!info.closed;
        b.setAttribute('aria-pressed', String(key === st.day));
        b.setAttribute('aria-label', `${jpDay(key)} ${info.word}`);
        b.innerHTML = `<span class="d-num">${d.getDate()}</span><span class="d-mark" aria-hidden="true">${info.mark}</span>`;
        grid.appendChild(b);
      });
      wrap.appendChild(grid);
      daysBox.appendChild(wrap);
    });
  };
  const renderSlots = () => {
    slotsBox.textContent = '';
    dayLabel.textContent = st.day ? jpDay(st.day) : '';
    const unit = SEATS[st.seat].unit;
    TIMES.forEach(t => {
      const l = left(st.day, t, st.seat), ok = fits(l, st.seat, st.party);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.dataset.slot = `${st.day} ${t}`;
      b.dataset.left = String(l);
      b.disabled = !ok;
      b.setAttribute('aria-pressed', String(st.slot === `${st.day} ${t}`));
      const note = l === 0 ? '満席' : !ok ? `残り${l}${unit}・${st.party}名は入れません` : `残り${l}${unit}`;
      b.innerHTML = `<span class="s-time">${t}</span><span class="s-left">${note}</span>`;
      slotsBox.appendChild(b);
    });
    updateWhenHint();
  };
  const refreshWhen = () => {
    renderSeats();
    if (!st.day) st.day = firstOpenDay();
    if (st.slot) {
      const [d, t] = st.slot.split(' ');
      if (!fits(left(d, t, st.seat), st.seat, st.party)) {
        slotMsg.textContent = `※ ${st.party}名・${SEATS[st.seat].name}では ${t} に入れないため、時刻を選び直してください。`;
        st.slot = null;
      }
    }
    renderDays();
    renderSlots();
  };
  const go = (name, focus = true) => {
    st.step = name;
    $$('[data-step]', rsv).forEach(s => {
      const on = s.dataset.step === name;
      s.hidden = !on;
      s.classList.remove('is-in');
      if (on && !reduced()) { void s.offsetWidth; s.classList.add('is-in'); }
    });
    const idx = STEPS.indexOf(name);
    $$('[data-steplabel]', rsv).forEach((li, i) => {
      li.classList.toggle('is-cur', i === idx);
      li.classList.toggle('is-done', i < idx);
      if (i === idx) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (name !== 'when') pickNote.hidden = true;
    // コースとお名前の段では、ここまでに選んだ物を一行で見せる
    if ((name === 'course' || name === 'info') && st.slot) {
      const parts = [`${jpDay(st.day)} ${slotTime()}`, `${st.party}名`, SEATS[st.seat].name];
      if (name === 'info' && st.course) parts.push(COURSES[st.course].name);
      rsvSum.innerHTML = `選んだ内容　<b>${parts.join('・')}</b>`;
      rsvSum.hidden = false;
    } else rsvSum.hidden = true;
    if (!focus) return;
    const h = $(`[data-step="${name}"] .step-title`, rsv);
    h.focus({ preventScroll: true });
    // 段の表示（見出しを兼ねる）が、ヘッダーのすぐ下に来るように
    const top = stepBar.getBoundingClientRect().top, edge = header.offsetHeight + 16;
    if (top < edge || top > window.innerHeight * 0.4) window.scrollBy({ top: top - edge, behavior: reduced() ? 'auto' : 'smooth' });
  };

  partySel.addEventListener('change', () => { st.party = +partySel.value; slotMsg.textContent = ''; refreshWhen(); });
  seatInputs.forEach(inp => inp.addEventListener('change', () => { if (inp.checked) { st.seat = inp.value; slotMsg.textContent = ''; refreshWhen(); } }));
  daysBox.addEventListener('click', e => {
    const b = e.target.closest('[data-day]');
    if (!b || b.disabled) return;
    st.day = b.dataset.day;
    $$('[data-day]', daysBox).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (st.slot && !st.slot.startsWith(st.day)) st.slot = null;
    slotMsg.textContent = '';
    renderSlots();
  });
  slotsBox.addEventListener('click', e => {
    const b = e.target.closest('[data-slot]');
    if (!b || b.disabled) return;
    st.slot = b.dataset.slot;
    $$('[data-slot]', slotsBox).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    whenErr.hidden = true;
    slotMsg.textContent = '';
    updateWhenHint();
  });

  const toCourse = () => {
    if (!st.slot) {
      whenErr.textContent = '※ 時刻を選んでから進んでください。';
      whenErr.hidden = false;
      const f = $('.slot:not(:disabled)', slotsBox);
      if (f) f.focus();
      return;
    }
    whenErr.hidden = true;
    go('course');
  };
  const toInfo = () => {
    const c = courseInputs.find(i => i.checked);
    if (!c) {
      courseErr.textContent = '※ コースか「席のみ」を選んでください。';
      courseErr.hidden = false;
      courseInputs[0].focus();
      return;
    }
    st.course = c.value;
    courseErr.hidden = true;
    go('info');
  };
  courseInputs.forEach(i => i.addEventListener('change', () => { if (i.checked) { st.course = i.value; courseErr.hidden = true; } }));

  const renderConfirm = () => {
    const rows = [['日にち', jpDay(st.day)], ['時刻', slotTime()], ['人数', `${st.party}名`], ['席', SEATS[st.seat].name], ...courseRows(st.course, st.party)];
    rows.push(['お名前', `${esc(fName.value.trim())} 様`], ['電話番号', telFmt(fTel.value)], ['ご要望', fNote.value.trim() ? esc(fNote.value.trim()) : 'なし']);
    confirmEl.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  };
  infoForm.addEventListener('submit', e => {
    e.preventDefault();
    const okName = setFieldError(fName, fName.value.trim() ? '' : 'お名前を入れてください。');
    const tv = fTel.value.trim();
    const okTel = setFieldError(fTel, !tv ? '電話番号を入れてください。' : telOk(tv) ? '' : '電話番号は数字で、10〜11けた入れてください（ハイフンや全角の数字も使えます）。');
    if (!okName) { fName.focus(); return; }
    if (!okTel) { fTel.focus(); return; }
    fTel.value = telFmt(tv);
    renderConfirm();
    go('confirm');
  });

  let lastId = '';
  const reset = () => {
    st.slot = null; st.course = null; st.day = null;
    courseInputs.forEach(i => { i.checked = false; });
    infoForm.reset();
    [fName, fTel].forEach(el => setFieldError(el, ''));
    slotMsg.textContent = '';
    refreshWhen();
  };
  const submit = () => {
    if (!st.slot) { whenErr.textContent = '※ 時刻を選び直してください。'; whenErr.hidden = false; go('when'); return; }
    const [day, time] = st.slot.split(' ');
    bookings = load();
    if (!fits(left(day, time, st.seat), st.seat, st.party)) {
      st.slot = null;
      refreshWhen();
      whenErr.textContent = `※ ${time}の席は、いま埋まりました。ほかの時刻をお選びください。`;
      whenErr.hidden = false;
      go('when');
      return;
    }
    let id;
    do { id = `HK-${day.slice(5, 7)}${day.slice(8, 10)}-${pad(Math.floor(Math.random() * 100))}${pad(Math.floor(Math.random() * 100))}`; }
    while (bookings.some(b => b.id === id));
    const b = { id, day, time, party: st.party, seat: st.seat, course: st.course, name: fName.value.trim(), tel: telDigits(fTel.value), note: fNote.value.trim(), status: 'active' };
    bookings.push(b);
    save();
    $('[data-reserve-number]', rsv).textContent = id;
    $('[data-done-sum]', rsv).textContent = `${jpDay(day)} ${time}、${b.party}名、${SEATS[b.seat].name}、${COURSES[b.course].name}。${b.name} 様、お待ちしております。`;
    lastId = id;
    refreshWhen();
    refreshLookup();
    go('done');
  };

  rsv.addEventListener('click', e => {
    const next = e.target.closest('[data-next]');
    const back = e.target.closest('[data-back]');
    if (next) (next.dataset.next === 'course' ? toCourse : toInfo)();
    else if (back) go(back.dataset.back);
    else if (e.target.closest('[data-submit]')) submit();
    else if (e.target.closest('[data-again]')) { reset(); go('when'); }
  });
  $$('[data-pick-course]').forEach(a => a.addEventListener('click', () => {
    const v = a.dataset.pickCourse;
    if (st.step === 'done') reset();
    st.course = v;
    courseInputs.forEach(i => { i.checked = i.value === v; });
    if (st.step !== 'when') go('when', false);
    pickNote.textContent = `${COURSES[v].name}を選んであります。人数・席・日時から決めてください。`;
    pickNote.hidden = false;
  }));

  partySel.value = String(st.party);
  courseInputs.forEach(i => { i.checked = false; });
  refreshWhen();

  /* ---------- 8. 予約の確認と取り消し ---------- */
  const lkForm = $('[data-lookup]');
  const lkNum = $('#l-num'), lkTel = $('#l-tel');
  const lkRes = $('[data-lookup-result]');
  // コースと合計の行（予約の前の確認と、あとの確認で同じ形）
  const courseRows = (key, party) => {
    const c = COURSES[key];
    if (key === 'seat') return [['コース', '席のみ（料理と飲み物は当日に）']];
    return [['コース', `${c.name}　${yen(c.price)} × ${party}名`], ['合計', `<span class="total">${yen(c.price * party)}</span>（税込み）`]];
  };
  let lkCur = null;
  let lkMode = '';
  const detail = b => `<dl class="confirm">${[['予約番号', esc(b.id)], ['状態', `<span class="lk-state">${b.status === 'active' ? '予約中' : '取り消し済み'}</span>`], ['日にち', jpDay(b.day)], ['時刻', esc(b.time)], ['人数', `${b.party}名`], ['席', SEATS[b.seat].name], ...courseRows(b.course, b.party), ['お名前', `${esc(b.name)} 様`], ['電話番号', telFmt(b.tel)]]
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  // 保存された予約を読みなおし、呼び出した予約をその中から取り直す
  const fresh = () => { bookings = load(); lkCur = lkCur && bookings.find(b => b.id === lkCur.id) || null; return lkCur; };
  const canRestore = b => fits(left(b.day, b.time, b.seat), b.seat, b.party);
  const showLookup = mode => {
    const b = lkCur;
    lkMode = mode;
    const when = `${jpDay(b.day)} ${b.time}、${b.party}名・${SEATS[b.seat].name}`;
    const undoBtn = '<div class="step-actions"><button type="button" class="btn-line" data-lk="undo">取り消しを元に戻す</button></div>';
    const full = `<p class="lk-warn">※ 取り消しのあと、${b.time}の${SEATS[b.seat].name}はほかの予約で埋まりました。席が足りないため、この予約はもとに戻せません。取り消しのままです。</p>`;
    const html = {
      active: `<p class="lk-msg" tabindex="-1">予約が見つかりました。</p>${detail(b)}<div class="step-actions"><button type="button" class="btn-line" data-lk="ask">この予約を取り消す</button></div>`,
      restored: `<p class="lk-msg" tabindex="-1">取り消しを元に戻しました。予約は入っています。</p>${detail(b)}<div class="step-actions"><button type="button" class="btn-line" data-lk="ask">この予約を取り消す</button></div>`,
      ask: `<p class="lk-msg">予約が見つかりました。</p>${detail(b)}<div class="lk-ask" tabindex="-1"><p class="lk-ask-title">※ この予約を取り消しますか</p><p>${when}の予約を取り消します。</p><p class="hint">取り消した直後なら、この画面の「取り消しを元に戻す」で戻せます。ただし、その間にほかの予約で席が埋まると戻せません。</p><div class="step-actions"><button type="button" class="btn-danger" data-lk="cancel">取り消す</button><button type="button" class="btn-line" data-lk="keep">やめる</button></div></div>`,
      cancelled: `<p class="lk-msg" tabindex="-1">予約を取り消しました。</p>${detail(b)}${canRestore(b) ? undoBtn : full}`,
      noundo: `<p class="lk-msg" tabindex="-1">もとに戻せませんでした。</p>${full}${detail(b)}`,
      was: `<p class="lk-msg" tabindex="-1">この予約は、取り消しになっています。</p>${detail(b)}`
    }[mode];
    lkRes.innerHTML = html;
  };
  // 予約の段で席が埋まったときなどに、出している結果を本当の状態へそろえる
  const refreshLookup = () => {
    if (!lkCur || !lkMode) return;
    if (!fresh()) { lkRes.innerHTML = ''; lkMode = ''; return; }
    if (lkCur.status === 'active') { if (lkMode !== 'ask') showLookup(lkMode === 'restored' ? 'restored' : 'active'); }
    else showLookup(lkMode === 'cancelled' || lkMode === 'noundo' ? 'cancelled' : 'was');
  };
  lkForm.addEventListener('submit', e => {
    e.preventDefault();
    const num = numNorm(lkNum.value);
    const tv = lkTel.value.trim();
    const okNum = setFieldError(lkNum, num ? '' : '予約番号を入れてください。');
    const okTel = setFieldError(lkTel, !tv ? '電話番号を入れてください。' : telOk(tv) ? '' : '電話番号は数字で、10〜11けた入れてください（ハイフンや全角の数字も使えます）。');
    if (!okNum) { lkNum.focus(); return; }
    if (!okTel) { lkTel.focus(); return; }
    lkTel.value = telFmt(tv);
    bookings = load();
    lkCur = bookings.find(b => numNorm(b.id) === num && b.tel === telDigits(tv)) || null;
    if (!lkCur) {
      lkMode = '';
      lkRes.innerHTML = '<p class="lk-msg">その予約番号と電話番号の予約は見つかりませんでした。</p><p class="hint">番号の数字と、予約のときの電話番号を確かめてください。</p>';
      return;
    }
    showLookup(lkCur.status === 'active' ? 'active' : 'was');
  });
  lkRes.addEventListener('click', e => {
    const btn = e.target.closest('[data-lk]');
    if (!btn || !lkCur) return;
    const act = btn.dataset.lk;
    if (!fresh()) { lkRes.innerHTML = '<p class="lk-msg">この予約は見つかりませんでした。</p>'; lkMode = ''; return; }
    const b = lkCur;
    if (act === 'ask' || act === 'keep' || act === 'cancel') {
      if (b.status !== 'active') { showLookup('was'); $('.lk-msg', lkRes).focus(); return; }
      if (act === 'ask') { showLookup('ask'); $('.lk-ask', lkRes).focus(); return; }
      if (act === 'keep') { showLookup('active'); $('[data-lk="ask"]', lkRes).focus(); return; }
      b.status = 'cancelled';
      save();
      refreshWhen();
      showLookup('cancelled');
    } else if (act === 'undo') {
      if (b.status === 'active') showLookup('restored');
      else if (canRestore(b)) {
        b.status = 'active';
        save();
        refreshWhen();
        showLookup('restored');
      } else showLookup('noundo');
    }
    $('.lk-msg', lkRes).focus();
  });
  // 完了の画面の「予約の確認へ」：予約番号を入れておく（電話番号は入れてもらう）
  const toLookup = $('[data-to-lookup]');
  if (toLookup) toLookup.addEventListener('click', e => {
    if (!lastId) return;
    e.preventDefault();
    lkNum.value = lastId;
    lkTel.value = '';
    [lkNum, lkTel].forEach(el => setFieldError(el, ''));
    lkCur = null; lkMode = '';
    lkRes.innerHTML = `<p class="hint">予約番号 ${esc(lastId)} を入れてあります。予約のときの電話番号を入れてください。</p>`;
    lkTel.focus({ preventScroll: true });
    $('[data-section="lookup"]').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  });

  /* ---------- 9. 問い合わせ ---------- */
  const ctForm = $('[data-contact]');
  const ctDone = $('[data-contact-done]');
  const cName = $('#c-name'), cMail = $('#c-mail'), cBody = $('#c-body');
  ctForm.addEventListener('submit', e => {
    e.preventDefault();
    const mail = String(cMail.value).normalize('NFKC').trim();
    cMail.value = mail;
    const checks = [
      [cName, cName.value.trim() ? '' : 'お名前を入れてください。'],
      [cMail, !mail ? 'メールアドレスを入れてください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? '' : 'メールアドレスの形を確かめてください（例 name@example.com）。'],
      [cBody, cBody.value.trim() ? '' : 'お問い合わせの内容を入れてください。']
    ];
    const bad = checks.filter(([el, msg]) => !setFieldError(el, msg));
    if (bad.length) { bad[0][0].focus(); return; }
    ctForm.hidden = true;
    ctDone.hidden = false;
    ctDone.focus();
  });
  $('[data-contact-again]').addEventListener('click', () => {
    ctForm.reset();
    ctDone.hidden = true;
    ctForm.hidden = false;
    cName.focus();
  });

  /* ---------- 10. 下の予約の帯（スマートフォン） ---------- */
  const dock = $('[data-dock]');
  if (dock && 'IntersectionObserver' in window) {
    const seen = new Set();
    updateDock = () => {
      const off = seen.size > 0 || navOpen;
      dock.classList.toggle('is-off', off);
      dock.inert = off;
      dock.setAttribute('aria-hidden', String(off));
    };
    const io2 = new IntersectionObserver(entries => {
      entries.forEach(en => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)));
      updateDock();
    }, { rootMargin: '-30% 0px -30% 0px' }); // 予約の欄が画面のまん中にかかっている間だけ「見えている」とする
    io2.observe(rsv);
    updateDock();
  }
})();
