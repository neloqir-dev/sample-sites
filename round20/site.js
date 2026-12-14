/* 凪間税理士・行政書士事務所（見本）：メニュー、目的のしぼりこみ、料金の目安、ご相談のフォーム */
document.documentElement.classList.add('js');
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var yen = function (n) { return n.toLocaleString('ja-JP') + '円'; };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 使えない時は残さない */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* なし */ } }
  };

  /* メニュー（899px 以下） */
  var btn = $('[data-menu]'), nav = $('[data-site-nav]');
  if (btn && nav) {
    var setOpen = function (open, focusBtn) {
      btn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (!open && focusBtn) btn.focus();
    };
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      setOpen(open);
      if (open) { var a = $('a', nav); if (a) a.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false, true); }
    });
    /* 開いたメニューの外へフォーカスが出たら閉じる（Tab で後ろのページへ進んだ時） */
    nav.addEventListener('focusout', function (e) {
      var to = e.relatedTarget;
      if (btn.getAttribute('aria-expanded') === 'true' && to && !nav.contains(to) && to !== btn) setOpen(false);
    });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  /* できること：目的から探す */
  var nf = $('form[data-need-filter]');
  if (nf) {
    var items = $$('[data-service]'), count = $('[data-service-count]'), empty = $('[data-service-empty]');
    var valid = ['all', 'kakutei', 'kaisha', 'souzoku', 'kyoka'];
    var apply = function (need) {
      if (valid.indexOf(need) < 0) need = 'all';
      var r = $('input[value="' + need + '"]', nf); if (r) r.checked = true;
      var n = 0;
      items.forEach(function (it) {
        var ok = need === 'all' || it.getAttribute('data-need').split(' ').indexOf(need) >= 0;
        it.hidden = !ok; if (ok) n++;
      });
      var label = r ? r.parentNode.textContent.trim() : 'すべて';
      count.textContent = need === 'all' ? 'すべての業務：' + n + '件' : '「' + label + '」に合う業務：' + n + '件';
      $$('[data-svc-group]').forEach(function (g) { g.hidden = !$$('[data-service]', g).some(function (it) { return !it.hidden; }); });
      empty.hidden = n > 0;
    };
    var fromUrl = function () { return new URLSearchParams(location.search).get('need') || 'all'; };
    apply(fromUrl());
    nf.addEventListener('change', function (e) {
      if (e.target.name !== 'need') return;
      var v = e.target.value, u = new URL(location.href);
      if (v === 'all') u.searchParams.delete('need'); else u.searchParams.set('need', v);
      history.pushState({ need: v }, '', u.pathname.split('/').pop() + u.search);
      apply(v);
    });
    nf.addEventListener('submit', function (e) { e.preventDefault(); });
    window.addEventListener('popstate', function () { apply(fromUrl()); });
  }

  /* 料金：個人の確定申告の目安 */
  var ef = $('form[data-estimate]');
  if (ef) {
    var res = $('[data-estimate-result]'), total = $('[data-est-total]', res), msg = $('[data-est-msg]', res), brk = $('[data-est-break]', res), sum = $('[data-est-sum]', res);
    var RULES = JSON.parse(document.getElementById('est-rules').textContent);
    var find = function (list, k) { for (var i = 0; i < list.length; i++) if (list[i][0] === k) return list[i]; return null; };
    var touched = false;
    var setErr = function (id, text, target) {
      var p = $('#' + id); p.textContent = text || '';
      if (target) { if (text) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid'); }
    };
    var readTx = function (raw) {
      var s = raw.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[,，\s]/g, '');
      if (s === '') return { err: '取引の数を入れてください。' };
      if (/^[-－ー]\d+$/.test(s)) return { err: '0から' + RULES.maxTx.toLocaleString('ja-JP') + 'までで入れてください。' };
      if (/^\d+[.．]\d+$/.test(s)) return { err: '整数で入れてください。' };
      if (!/^\d+$/.test(s)) return { err: '数字（半角・全角どちらでも）で入れてください。' };
      var n = parseInt(s, 10);
      if (n > RULES.maxTx) return { n: n, big: true };
      return { n: n };
    };
    var calc = function (showAll) {
      var inc = $('input[name="inc"]:checked', ef), books = $('input[name="books"]:checked', ef), txEl = $('#tx'), tx = readTx(txEl.value);
      var errs = [];
      setErr('e-inc', !inc && showAll ? '収入の種類を選んでください。' : '', $('#q-inc'));
      setErr('e-books', !books && showAll ? '帳簿のつけ方を選んでください。' : '', $('#q-books'));
      var txShow = tx.err && (showAll || txEl.value !== '');
      setErr('e-tx', txShow ? tx.err : '', txEl);
      if (!inc) errs.push('#q-inc input'); if (!books) errs.push('#q-books input'); if (tx.err) errs.push('#tx');
      if (tx.big) {
        total.textContent = '個別にお見積もり';
        msg.textContent = '取引が' + (RULES.maxTx + 1).toLocaleString('ja-JP') + '件以上の時は、帳簿を見てから個別にお見積もりします。ご相談のフォームでお知らせください。';
        brk.hidden = true; return errs;
      }
      if (errs.length) {
        total.textContent = '—';
        msg.textContent = showAll ? 'まだ入っていない所があります。赤い文字の所を直すと、目安が出ます。' : '収入の種類・帳簿・取引の数を入れると、ここに目安が出ます。';
        brk.hidden = true; return errs;
      }
      var bs = find(RULES.base, inc.value), n = tx.n, lines = [['基本料（' + bs[1] + '・報酬額表の' + bs[4] + '）', bs[3]]];
      if (books.value === 'sheet') lines.push([RULES.sheetName + '（k1）', find(RULES.books, 'sheet')[2]]);
      if (books.value === 'none') lines.push(['記帳の代行（03・' + n.toLocaleString('ja-JP') + '取引 × ' + RULES.perTx + '円、最低 ' + yen(RULES.minBook) + '）', Math.max(RULES.minBook, n * RULES.perTx)]);
      if (books.value !== 'none' && n > RULES.freeTx) { var k = Math.ceil((n - RULES.freeTx) / RULES.step); lines.push(['取引が' + RULES.freeTx + '件をこえる分（k2・' + RULES.step + '件ごと × ' + k + '）', k * RULES.stepFee]); }
      $$('input[name="add"]:checked', ef).forEach(function (c) { var a = find(RULES.adds, c.value); lines.push([a[1] + (a[3].charAt(0) === 'k' ? '（' + a[3] + '）' : ''), a[2]]); });
      var t = lines.reduce(function (a, l) { return a + l[1]; }, 0);
      total.textContent = '目安 ' + yen(t) + '（税込・見本）';
      msg.textContent = '実際の金額は、書類を見てから書面のお見積もりでお伝えします。';
      $('tbody', brk).innerHTML = lines.map(function (l) { return '<tr><th scope="row">' + l[0] + '</th><td>' + yen(l[1]) + '</td></tr>'; }).join('');
      sum.textContent = yen(t); brk.hidden = false;
      return errs;
    };
    ef.addEventListener('input', function () { calc(touched); });
    ef.addEventListener('change', function () { calc(touched); });
    ef.addEventListener('submit', function (e) {
      e.preventDefault(); touched = true;
      var errs = calc(true);
      if (errs.length) { var f = $(errs[0], ef); if (f) f.focus(); }
    });
  }

  /* ご相談のフォーム */
  var cf = $('form[data-contact]');
  if (cf) {
    var lock = $('[data-lock]', cf); if (lock) lock.disabled = false;
    var KD = 'r20-contact-draft', KR = 'r20-contact-done';
    var steps = { input: $('[data-step="input"]', cf), confirm: $('[data-step="confirm"]', cf), done: $('[data-step="done"]', cf) };
    var NAMES = { input: '入力', confirm: '確認', done: '受付' };
    var label = $('[data-step-label]'), body = $('#body'), counter = $('[data-counter]'), sumBox = $('[data-err-sum]', cf);
    var sending = false;
    var show = function (s, focusEl) {
      Object.keys(steps).forEach(function (k) { steps[k].hidden = k !== s; });
      cf.setAttribute('data-state', s);
      label.textContent = 'いまの段：' + NAMES[s];
      $$('[data-step-ind]').forEach(function (li) { if (li.getAttribute('data-step-ind') === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      if (focusEl) { focusEl.focus(); }
    };
    var FIELDS = ['body', 'name', 'email', 'tel', 'd1', 't1', 'd2', 't2', 'd3', 't3'];
    var read = function () {
      var d = {};
      FIELDS.forEach(function (k) { d[k] = cf.elements[k].value; });
      var f = $('input[name="field"]:checked', cf); d.field = f ? f.value : '';
      var h = $('input[name="how"]:checked', cf); d.how = h ? h.value : '';
      d.agree = cf.elements.agree.checked;
      return d;
    };
    var write = function (d) {
      FIELDS.forEach(function (k) { if (typeof d[k] === 'string') cf.elements[k].value = d[k]; });
      if (d.field) { var f = $('input[name="field"][value="' + d.field + '"]', cf); if (f) f.checked = true; }
      if (d.how) { var h = $('input[name="how"][value="' + d.how + '"]', cf); if (h) h.checked = true; }
      cf.elements.agree.checked = !!d.agree;
    };
    var updCount = function () {
      var n = Array.from(body.value).length, left = 1000 - n;
      counter.textContent = left >= 0 ? '残り ' + left + '字' : (-left) + '字 多すぎます（いま' + n + '字）';
      counter.classList.toggle('over', left < 0);
    };
    var FIELD_T = { tax: '税金', admin: '役所の書類', souzoku: '相続', unknown: '分からない' };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    /* 祝日の見本の一覧（2026年12月〜2027年12月。実際に使う時は毎年たしかめて直す） */
    var HOLIDAYS = ['2027-01-01', '2027-01-11', '2027-02-11', '2027-02-23', '2027-03-22', '2027-04-29', '2027-05-03', '2027-05-04', '2027-05-05', '2027-07-19', '2027-08-11', '2027-09-20', '2027-09-23', '2027-10-11', '2027-11-03', '2027-11-23'];
    var yearEnd = function (dt) { var m = dt.getMonth() + 1, d = dt.getDate(); return (m === 12 && d >= 29) || (m === 1 && d <= 3); };
    var today = function () { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
    var check = function (d) {
      var E = {};
      if (!d.field) E.field = '相談の分野を選んでください。';
      var bl = Array.from(d.body.trim()).length;
      if (!bl) E.body = '相談の内容を書いてください。';
      else if (Array.from(d.body).length > 1000) E.body = '1000字以内にしてください（いま' + Array.from(d.body).length + '字）。';
      if (!d.name.trim()) E.name = 'お名前を書いてください。';
      if (!d.email.trim()) E.email = 'メールアドレスを書いてください。';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) E.email = 'メールアドレスの形を確かめてください（例 name@example.com）。';
      if (d.tel.trim() && !/^[0-9０-９\-－ー‐()（）+\s]{10,16}$/.test(d.tel.trim())) E.tel = '電話番号は数字とハイフンで書いてください（例 000-0000-0000）。';
      [1, 2, 3].forEach(function (i) {
        var dv = d['d' + i], tv = d['t' + i];
        if (!dv && !tv) return;
        if (!dv) { E['d' + i] = '第' + i + '希望の日付を選んでください。'; return; }
        var p = dv.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
        if (isNaN(dt) || dt <= today()) E['d' + i] = '第' + i + '希望：明日以降の日付を選んでください。';
        else if (dt.getDay() === 0 || dt.getDay() === 6) E['d' + i] = '第' + i + '希望：土曜日・日曜日は休みです。月〜金から選んでください。';
        else if (yearEnd(dt)) E['d' + i] = '第' + i + '希望：年末年始（12月29日〜1月3日）は休みです。ほかの日を選んでください。';
        else if (HOLIDAYS.indexOf(dv) >= 0) E['d' + i] = '第' + i + '希望：祝日は休みです。ほかの日を選んでください。';
        else if (!tv) E['d' + i] = '第' + i + '希望の時間帯を選んでください。';
      });
      if (!d.agree) E.agree = '個人情報の扱いへの同意が必要です。';
      return E;
    };
    var TARGET = { field: function () { return $('input[name="field"]', cf); }, agree: function () { return cf.elements.agree; } };
    var markAll = function (E) {
      ['field', 'body', 'name', 'email', 'tel', 'd1', 'd2', 'd3', 'agree'].forEach(function (k) {
        var p = $('#e-' + k); if (p) p.textContent = E[k] || '';
        var els = k === 'field' ? [$('#f-field')] : /^d\d$/.test(k) ? [cf.elements[k], cf.elements['t' + k.slice(1)]] : [cf.elements[k]];
        els.forEach(function (el) { if (!el) return; if (E[k]) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); });
      });
    };
    var firstEl = function (k) {
      if (TARGET[k]) return TARGET[k]();
      if (/^d\d$/.test(k)) { var dEl = cf.elements[k]; return dEl.value ? cf.elements['t' + k.slice(1)] : dEl; }
      return cf.elements[k];
    };
    var shown = false;
    var save = function () { if (!steps.done.hidden) return; store.set(KD, read()); };
    cf.addEventListener('input', function (e) {
      if (e.target === body) updCount();
      save();
      if (shown) { var E = check(read()); markAll(E); if (!Object.keys(E).length) sumBox.hidden = true; }
    });
    cf.addEventListener('change', save);
    cf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (steps.input.hidden) return;
      var d = read(), E = check(d), keys = Object.keys(E);
      shown = true; markAll(E);
      if (keys.length) {
        $('p', sumBox).textContent = '直す所が' + keys.length + 'つあります。赤い文字の所をご覧ください。';
        sumBox.hidden = false;
        firstEl(keys[0]).focus();
        return;
      }
      sumBox.hidden = true;
      var rows = [['相談の分野', FIELD_T[d.field]], ['相談の内容', d.body.trim()], ['お名前', d.name.trim()], ['メールアドレス', d.email.trim()], ['電話番号', d.tel.trim() || '（なし）'], ['希望の相談の方法', d.how]];
      var w = [1, 2, 3].filter(function (i) { return d['d' + i]; }).map(function (i) { var p = d['d' + i].split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2]); return '第' + i + '　' + (+p[1]) + '月' + (+p[2]) + '日（' + '日月火水木金土'[dt.getDay()] + '）' + d['t' + i]; });
      rows.push(['希望の日時', w.length ? w.join('\n') : '（なし）'], ['個人情報の扱い', '同意します']);
      var dl = $('[data-confirm]', cf); dl.textContent = '';
      rows.forEach(function (r) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); });
      show('confirm', $('[data-send]', cf));
      window.scrollTo(0, cf.getBoundingClientRect().top + window.scrollY - 120);
    });
    $('[data-back]', cf).addEventListener('click', function () { show('input', body); });
    var showDone = function (r, again) {
      $('[data-receipt]', cf).textContent = r.no;
      $('[data-done-head]', cf).textContent = again ? '受付済みです（同じご相談は二重に受け付けません）。' : '受け付けました。';
      $('[data-done-at]', cf).textContent = '受付の日時：' + r.at + '　分野：' + r.field;
      show('done', steps.done);
    };
    $('[data-send]', cf).addEventListener('click', function () {
      if (sending || store.get(KR)) { var prev = store.get(KR); if (prev) showDone(prev, true); return; }
      sending = true;
      var b = this; b.disabled = true; b.textContent = '送っています…';
      var d = read(), t = new Date();
      var no = 'NG-' + t.getFullYear() + pad(t.getMonth() + 1) + pad(t.getDate()) + '-' + String(Math.floor(1000 + Math.random() * 9000));
      var r = { no: no, at: t.getFullYear() + '年' + (t.getMonth() + 1) + '月' + t.getDate() + '日 ' + pad(t.getHours()) + ':' + pad(t.getMinutes()), field: FIELD_T[d.field] };
      store.set(KR, r); store.del(KD);
      setTimeout(function () { showDone(r, false); b.disabled = false; b.textContent = 'この内容で送る'; sending = false; }, 300);
    });
    $('[data-new]', cf).addEventListener('click', function () {
      store.del(KR); store.del(KD); cf.reset(); shown = false; markAll({}); updCount();
      show('input', body);
    });
    var done = store.get(KR);
    if (done) showDone(done, true);
    else { var dr = store.get(KD); if (dr) write(dr); updCount(); }
    var min = new Date(today().getTime() + 86400000);
    $$('input[type="date"]', cf).forEach(function (i) { i.min = min.getFullYear() + '-' + pad(min.getMonth() + 1) + '-' + pad(min.getDate()); });
  }
})();
