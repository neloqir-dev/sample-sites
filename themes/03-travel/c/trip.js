// 旅程と料金：ここだけ直せば、トップと相談のページの両方に出る（見本の料金）
const TRIP = {
  BASE: { 2: 298000, 3: 376000, 4: 448000 }, ADD: { rest: 0, eat: 24000, sea: 38000 }, SOLO: 60000,
  ROOM: { migiwa: ['汀', 0], oki: ['沖', 38000], tsukishiro: ['離れ 月代', 124000] }, // 1泊・お一人の足し前
  WAY: { rest: '何もしない', eat: '食べる', sea: '海へ出る' },
  DAY: { rest: ['朝寝と湯。予定は入れません', '岬を歩く。昼は部屋で', '縁側で、海を見ているだけの日'], eat: ['朝の市へ、料理長と', '漁師の家で昼を', '最後の夜は、火を囲む席で'], sea: ['帆の船で、沖の島へ', '朝の凪に、小舟を出す', '灯台の下まで、浜づたいに'] },
  yen: v => v.toLocaleString('ja-JP') + '円',
  each(n, p, w, r = 'migiwa') { return this.BASE[n] + this.ADD[w] + this.ROOM[r][1] * n + (p === 1 ? this.SOLO : 0); },
  days(n, w) { return ['夕方にお迎え。夜の便で空を渡り、宿へ', ...this.DAY[w].slice(0, n - 1), '昼にお発ち。夕方、ご自宅の玄関まで']; },
  fill(form) { const q = new URLSearchParams(location.search); for (const [k, v] of q) { const i = [...form.querySelectorAll('input[type=radio]')].find(i => i.name === k && i.value === v); if (i) i.checked = true; } }
};
