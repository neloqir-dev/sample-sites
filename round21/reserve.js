// 予約の仮の申し込み（見本）。どこへも送らない。保存はこの端末の localStorage（r21-）だけ。
(() => {
  const form = document.querySelector('form[data-reserve]');
  if (!form) return;
  const { HOURS: H, DAY, closedReason } = window.R21;
  const DONE_MIN = 30; // 受付済みの画面を残す分
  const K_DRAFT = 'r21-draft', K_DONE = 'r21-done';
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できない端末 */ } },
    del: k => { try { localStorage.removeItem(k); } catch (e) { /* なし */ } }
  };
  const $ = s => form.querySelector(s), $$ = s => [...form.querySelectorAll(s)];
  const steps = { input: $('[data-step="input"]'), confirm: $('[data-step="confirm"]'), done: $('[data-step="done"]') };
  const TOPIC = {}; $$('input[name=topic]').forEach(i => { TOPIC[i.value] = i.nextElementSibling.textContent; });
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const label = s => { const [y, m, d] = s.split('-').map(Number); const dt = new Date(y, m - 1, d); return m + '月' + d + '日（' + DAY[dt.getDay()] + '）'; };

  // 日にち：明日から4週間。休診日は選べない（disabled と「休診」の字）。
  const base = new Date(); base.setHours(12, 0, 0, 0);
  const opts = [];
  for (let i = 1; i <= 28; i++) {
    const d = new Date(base); d.setDate(base.getDate() + i);
    const why = closedReason(d);
    opts.push('<option value="' + iso(d) + '"' + (why ? ' disabled' : '') + '>' + label(iso(d)) + (why ? '　休診（' + why + '）' : '') + '</option>');
  }
  [1, 2, 3].forEach(n => $('#date' + n).insertAdjacentHTML('beforeend', opts.join('')));

  const syncTod = n => {
    const v = $('#date' + n).value, note = $('#tod-note' + n), pm = $('input[name=tod' + n + '][value=pm]');
    let off = false, msg = '';
    if (v) {
      const [y, m, d] = v.split('-').map(Number), h = H[new Date(y, m - 1, d).getDay()];
      if (h && !h.pm) { off = true; msg = '水曜の午後は休診のため、午前だけ選べます。'; }
      else if (h && h.pm && h.pm[1] < 1110) msg = '土曜の午後は 16:30 までです。';
    }
    pm.disabled = off; if (off && pm.checked) pm.checked = false;
    note.hidden = !msg; note.textContent = msg;
  };

  // 下書き
  const fields = ['visit', 'topic', 'date1', 'tod1', 'date2', 'tod2', 'date3', 'tod3', 'name', 'kana', 'tel', 'email', 'health'];
  const read = () => { const o = {}; fields.forEach(f => { const els = form.elements[f]; if (!els) return; o[f] = els instanceof RadioNodeList ? els.value : els.value.trim(); }); o.agree = $('#agree').checked; return o; };
  const write = o => {
    fields.forEach(f => {
      const els = form.elements[f]; if (!els || o[f] == null) return;
      if (els instanceof RadioNodeList) { $$('input[name=' + f + ']').forEach(i => { i.checked = i.value === o[f]; }); }
      else if (els.tagName === 'SELECT') { if ([...els.options].some(op => op.value === o[f] && !op.disabled)) els.value = o[f]; }
      else els.value = o[f];
    });
    $('#agree').checked = !!o.agree;
    [1, 2, 3].forEach(syncTod);
  };
  const draftNote = $('[data-draft-note]');
  const saveDraft = () => { store.set(K_DRAFT, read()); draftNote.hidden = false; };

  // エラー
  const showErr = (id, msg, els) => {
    const p = $('#' + id); p.textContent = msg; p.hidden = !msg;
    els.forEach(el => { if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); });
  };
  const validate = () => {
    const o = read(), bad = [];
    const chk = (id, msg, els, focusEl) => { showErr(id, msg, els); if (msg) bad.push(focusEl || els[0]); };
    chk('err-topic', o.topic ? '' : '相談したいことを1つ選んでください。', $$('input[name=topic]'));
    const wishMsg = !o.date1 ? '第1希望の日にちを選んでください。' : !o.tod1 ? '第1希望の時間帯（午前か午後）を選んでください。' : '';
    chk('err-wish1', wishMsg, !o.date1 ? [$('#date1')] : $$('input[name=tod1]'));
    if (!o.date1 || o.tod1) $$('input[name=tod1]').forEach(i => i.removeAttribute('aria-invalid'));
    if (o.date1) $('#date1').removeAttribute('aria-invalid');
    chk('err-name', o.name ? '' : 'お名前を入れてください。', [$('#name')]);
    const telOk = !o.tel || /^[0-9０-９\-‐－ー ]{10,15}$/.test(o.tel) && o.tel.replace(/\D/g, '').length + (o.tel.match(/[０-９]/g) || []).length >= 10;
    const mailOk = !o.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email);
    chk('err-contact', (o.tel || o.email) ? '' : '電話かメールのどちらかを入れてください。', [$('#tel'), $('#email')]);
    if (o.tel || o.email) {
      chk('err-tel', telOk ? '' : '電話番号は数字とハイフンで、10けた以上入れてください。', [$('#tel')]);
      chk('err-email', mailOk ? '' : 'メールの形がちがいます（例：name@example.com）。', [$('#email')]);
    } else { showErr('err-tel', '', []); showErr('err-email', '', []); }
    chk('err-agree', o.agree ? '' : '個人情報の扱いへの同意が必要です。', [$('#agree')]);
    return bad;
  };

  const go = name => {
    Object.entries(steps).forEach(([k, el]) => { el.hidden = k !== name; });
    document.querySelectorAll('.steps li').forEach(li => { if (li.dataset.s === name) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    const head = steps[name].querySelector('.step-now');
    if (name !== 'input' && head) head.focus();
  };

  const wishText = (d, t) => d ? label(d) + ' ' + (t === 'am' ? '午前' : t === 'pm' ? '午後' : '時間帯の指定なし') : '';
  const summary = o => [
    ['当院は', o.visit === 'first' ? '初めて' : o.visit === 'again' ? '通ったことがある' : '（未選択）'],
    ['相談したいこと', TOPIC[o.topic] || ''],
    ['第1希望', wishText(o.date1, o.tod1)],
    ['第2希望', wishText(o.date2, o.tod2) || 'なし'],
    ['第3希望', wishText(o.date3, o.tod3) || 'なし'],
    ['お名前', o.name + (o.kana ? '（' + o.kana + '）' : '')],
    ['電話', o.tel || 'なし'],
    ['メール', o.email || 'なし'],
    ['体の具合やお薬', o.health || '書いていません'],
    ['個人情報の扱い', '同意する']
  ];
  const fill = (dl, rows) => {
    dl.textContent = '';
    rows.forEach(([k, v]) => { const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; div.append(dt, dd); dl.appendChild(div); });
  };

  const showDone = rec => {
    $('[data-receipt]').textContent = rec.receipt;
    $('[data-done-at]').textContent = '受け付けた日時：' + rec.at + '（この端末に記録）';
    go('done');
  };

  // 動き
  [1, 2, 3].forEach(n => $('#date' + n).addEventListener('change', () => syncTod(n)));
  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const prev = store.get(K_DONE);
    if (prev && Date.now() - (prev.t || 0) < DONE_MIN * 60000) return showDone(prev);
    const bad = validate();
    if (bad.length) { bad[0].focus(); return; }
    fill($('[data-confirm]'), summary(read()));
    go('confirm');
  });
  $('[data-back]').addEventListener('click', () => { go('input'); $('[data-to-confirm]').focus(); });
  let sending = false;
  $('[data-send]').addEventListener('click', e => {
    const prev = store.get(K_DONE);
    if (sending || (prev && Date.now() - (prev.t || 0) < DONE_MIN * 60000)) return;
    sending = true; e.currentTarget.disabled = true;
    const n = new Date();
    const rec = {
      t: n.getTime(),
      receipt: 'SB-' + pad(n.getMonth() + 1) + pad(n.getDate()) + '-' + String(Math.floor(Math.random() * 9000) + 1000),
      at: n.getFullYear() + '年' + (n.getMonth() + 1) + '月' + n.getDate() + '日 ' + pad(n.getHours()) + ':' + pad(n.getMinutes())
    };
    store.set(K_DONE, rec); store.del(K_DRAFT);
    showDone(rec);
  });
  $('[data-new]').addEventListener('click', () => {
    store.del(K_DONE); form.reset(); sending = false; $('[data-send]').disabled = false;
    [1, 2, 3].forEach(syncTod); draftNote.hidden = true;
    go('input'); $('input[name=visit]').focus();
  });

  $('[data-to-confirm]').disabled = false;
  let done = store.get(K_DONE);
  if (done && !(Date.now() - (done.t || 0) < DONE_MIN * 60000)) { store.del(K_DONE); done = null; }
  if (done) showDone(done);
  else { const d = store.get(K_DRAFT); if (d) { write(d); draftNote.hidden = false; } }
})();
