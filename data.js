// うるう年よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国立天文台 暦計算室「暦Wiki」のグレゴリオ暦・ユリウス暦・季節とうるう年の役割・明治維新と太陽暦のページに
// 書いてあることだけ（2026-12-01 に読んだ。要点は共有フォルダ games/uruu-research.md）。
// 扱うのはグレゴリオ暦のうるう年の決まりだけ。旧暦の閏月・うるう秒は扱わない（月の形よみ・薄明よみと重ねない）。
// 1問は、年の選び肢からうるう年（または平年）を選ぶ（正解したら2段目「決め手の決まりは？」）か、次・前のうるう年を選ぶか、
// うるう年の決まりの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    greg: ["国立天文台 暦Wiki「グレゴリオ暦」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/A5B0A5ECA5B4A5EAA5AACEF1.html"],
    jul: ["国立天文台 暦Wiki「ユリウス暦」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/A5E6A5EAA5A6A5B9CEF1.html"],
    kisetsu: ["国立天文台 暦Wiki「季節/二十四節気の変動とうるう年の役割とは」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/B5A8C0E12FC6F3BDBDBBCDC0E1B5A4A4CECAD1C6B0A4C8A4A6A4EBA4A6C7AFA4CECCF2B3E4A4C8A4CF.html"],
    meiji: ["国立天文台 暦Wiki「明治維新と太陽暦」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/CEF2BBCB2FC6FCCBDCA4CECEF12F6.CCC0BCA3B0DDBFB7A4C8C2C0CDDBCEF1.html"],
  };

  // グレゴリオ暦のうるう年：4で割り切れる年。ただし100で割り切れる年は平年、400で割り切れる年はうるう年
  const leap = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  // 決め手の決まり（2段目の答え）
  const ruleOf = (y) => (y % 400 === 0 ? "yonhyaku" : y % 100 === 0 ? "hyaku" : y % 4 === 0 ? "yon" : "warenai");

  // 2段目「決め手の決まりは？」の4つ。名前と sub に年（1段目の答え）を書かない
  const GROUPS = {
    yon: { name: "4で割り切れ、100で割り切れない", sub: "いちばん多い形" },
    hyaku: { name: "100で割り切れ、400で割り切れない", sub: "4で割り切れても" },
    yonhyaku: { name: "400で割り切れる", sub: "100で割り切れても" },
    warenai: { name: "4で割り切れない", sub: "まず4で割ってみる" },
  };
  const GRP_WHY = {
    yon: "4で割り切れる年はうるう年です。100で割り切れなければ、ほかの決まりは当てはまりません。",
    hyaku: "4で割り切れても、100で割り切れる年は平年にします。ただし400で割り切れる年はうるう年です。",
    yonhyaku: "100で割り切れる年は平年ですが、そのうち400で割り切れる年はうるう年にします。",
    warenai: "4で割り切れない年は平年です。うるう年は4で割り切れる年の中だけにあります。",
  };
  const GK = Object.keys(GROUPS);

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  const MEDIA = { erabu: "年をえらぶ", tsugi: "次・前のうるう年", kimari: "こよみの決まり" };
  const Y = (y) => `${y}年`;

  // 年の集まり（どれも小さい順に並べた配列。乱数で引く回数は、どの年を選んでも同じ）
  const range = (a, b, f) => { const out = []; for (let y = a; y <= b; y++) if (f(y)) out.push(y); return out; };
  const P0 = range(1901, 2099, (y) => y !== 2000); // やさしい：1901〜2099（2000年は入れない）
  const P1 = range(1601, 2399, () => true); // ふつう・むずかしい：1601〜2399
  const CEN_NO = [1700, 1800, 1900, 2100, 2200, 2300]; // 100で割り切れ、400で割り切れない年
  const CEN_YES = [1600, 2000, 2400]; // 400で割り切れる年
  const NEAR = range(1601, 2399, (y) => y % 4 === 0 && y % 100 !== 0 && Math.abs(y - Math.round(y / 100) * 100) <= 8); // 100の倍数の近くのうるう年
  const pick1 = (R, a) => a[ri(R, 0, a.length - 1)];
  // 重ならない年を n 個（ans と同じ年は入れない）
  function pickYears(R, pool, n, not) { const a = pool.filter((y) => !not.includes(y)); return pickN(R, a, n); }

  // 年をえらぶ問題。want：うるう年を選ぶなら true。gen(R, lv)：{ ans, ds }（ds はまちがいの年。どれも want と逆）
  function pickYear(want, sit, gen) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), g = gen(R, lv);
      const opts = shuffle(R, [g.ans, ...g.ds]);
      return { type: "act", media: MEDIA.erabu, q: sit[si], opts: opts.map(Y), ans: Y(g.ans), grp: ruleOf(g.ans), rev: false, v: `${si}:${opts.join(".")}` };
    };
  }
  const NL = (lv) => (lv === 0 ? 2 : 3); // まちがいの数（やさしいは選び肢3つ、ほかは4つ）
  const SIT_U = ["うるう年はどれ？", "このうち、うるう年は？", "うるう年を1つ選ぶと？", "うるう年に当たる年は？"];
  const SIT_H = ["平年（うるう年でない年）はどれ？", "このうち、うるう年ではない年は？", "平年を1つ選ぶと？", "平年に当たる年は？"];

  // 次・前のうるう年を選ぶ問題（2段目は無い）
  function nextLeap(y, dir) { let x = y + dir; while (!leap(x)) x += dir; return x; }
  function seq(sitOf, gen) {
    return (R, lv) => {
      const g = gen(R, lv), sit = sitOf(g.y), si = ri(R, 0, sit.length - 1);
      const ds = pickN(R, g.pool.filter((x) => x !== g.ans), NL(lv)), opts = shuffle(R, [g.ans, ...ds]);
      return { type: "act", media: MEDIA.tsugi, q: sit[si], opts: opts.map(Y), ans: Y(g.ans), grp: null, rev: false, v: `${si}:${opts.join(".")}` };
    };
  }
  const SIT_N = (y) => [`${y}年の次のうるう年は？`, `${y}年のあと、最初のうるう年は？`, `${y}年より後で、いちばん近いうるう年は？`];
  const SIT_P = (y) => [`${y}年の前のうるう年は？`, `${y}年より前で、いちばん近いうるう年は？`, `${y}年の1つ前のうるう年は？`];

  // A：年を答える問題（grp は年で決まるので、種類の表には「2段目あり」かだけを書く）
  const A = (id, lv, col, src, name, look, key, why, make) => ({ id, lv, a: 0, ans: "", grp: col === "erabu" ? "year" : null, col, name, look, key, why, src: src, make });

  // 決まりの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  // cue：2026-12-28 以降の日と練習だけ、まちがいの候補に足す（「すべて」を含む選び肢が正解だけにならないように。過去の日の問題は変えない）
  let CUE = false;
  function fact(col, sit, ans, ws0, cue = []) {
    return (R, lv) => {
      const ws = CUE ? ws0.concat(cue) : ws0, si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, grp: null, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, src, name, look, key, why, sit, ans, ws, cue) => ({ id, lv, a: -1, ans, grp: null, col: "kimari", name, look, key, why, src: [src], make: fact("kimari", sit, ans, ws, cue) });

  const KEY4 = "4で割り切れる年はうるう年。100で割り切れる年は平年、400で割り切れる年はうるう年です。";
  const KINDS = [
    // ---- やさしい ----
    A("e1", 0, "erabu", ["greg"], "4で割り切れる年はうるう年", "4で割り切れる年をさがします。", "西暦が4で割り切れる年がうるう年です。",
      "暦Wiki「グレゴリオ暦」では、西暦が4で割り切れる年をうるう年としています。",
      pickYear(true, SIT_U, (R, lv) => { const ans = pick1(R, P0.filter((y) => y % 4 === 0)); return { ans, ds: pickYears(R, P0.filter((y) => y % 4 !== 0), NL(lv), [ans]) }; })),
    A("e2", 0, "erabu", ["greg"], "4で割り切れない年は平年", "4で割り切れない年をさがします。", "西暦が4で割り切れない年は平年です。",
      "暦Wiki「グレゴリオ暦」では、うるう年は西暦が4で割り切れる年なので、4で割り切れない年は平年です。",
      pickYear(false, SIT_H, (R, lv) => { const ans = pick1(R, P0.filter((y) => y % 4 !== 0)); return { ans, ds: pickYears(R, P0.filter((y) => y % 4 === 0), NL(lv), [ans]) }; })),
    A("e3", 0, "tsugi", ["greg"], "次のうるう年をさがす", "4で割り切れる年を、順に数えます。", "うるう年どうしは、ふつう4年あきます。",
      "暦Wiki「グレゴリオ暦」では、西暦が4で割り切れる年をうるう年としています。100で割り切れる年がなければ、4年ごとに来ます。",
      seq(SIT_N, (R) => { const y = pick1(R, range(1901, 2090, (x) => (x < 1996 || x > 2000) && !leap(x))), ans = nextLeap(y, 1); return { y, ans, pool: range(y + 1, ans + 6, (x) => x !== ans && x !== 2000) }; })),
    F("tsuki", 0, "jul", "うるう日は2月に入れる", "1年のはじめのほうの月です。", "うるう年には、2月に1日を足します。",
      "暦Wiki「ユリウス暦」では、うるう日は2月に入れるとしています。",
      ["うるう年に1日を足すのは何月？", "うるう日を入れる月は？", "うるう年に日が1日ふえる月は？"], "2月", ["1月", "3月", "6月", "12月"]),
    F("naze", 0, "kisetsu", "うるう年は季節とのずれを直すため", "春分や夏至の日付を思い出します。", "うるう年を入れるのは、日付と季節が大きくずれないようにするためです。",
      "暦Wiki「季節/二十四節気の変動とうるう年の役割とは」では、うるう年を入れるのは、日付と季節（二十四節気）が大きく変わらないようにするためとしています。",
      ["うるう年を入れるのは、なぜ？", "うるう年があるわけは？", "こよみにうるう年を入れる目的は？"], "日付と季節が大きくずれないようにするため",
      ["月の満ち欠けに合わせるため", "1週間を7日にそろえるため", "祝日の数をそろえるため", "1か月の日数をそろえるため"]),
    // ---- ふつう ----
    A("n1", 1, "erabu", ["greg"], "100の倍数でないうるう年", "100で割り切れる年に気をつけます。", KEY4,
      "暦Wiki「グレゴリオ暦」では、4で割り切れる年はうるう年、そのうち100で割り切れる年は平年としています。",
      pickYear(true, SIT_U, (R) => { const ans = pick1(R, P1.filter((y) => y % 4 === 0 && y % 100 !== 0)), c = pick1(R, CEN_NO); return { ans, ds: [c, ...pickYears(R, P1.filter((y) => y % 4 !== 0), 2, [ans])] }; })),
    A("n2", 1, "erabu", ["greg"], "400で割り切れる年はうるう年", "100の倍数のうち、400で割り切れる年です。", KEY4,
      "暦Wiki「グレゴリオ暦」では、100で割り切れる年のうち、400で割り切れる年はうるう年としています。2000年はうるう年です。",
      pickYear(true, SIT_U, (R) => { const ans = pick1(R, CEN_YES), c = pick1(R, CEN_NO); return { ans, ds: [c, ...pickYears(R, P1.filter((y) => y % 4 !== 0), 2, [ans])] }; })),
    A("n3", 1, "erabu", ["greg", "kisetsu"], "100で割り切れる年は平年", "4で割り切れても、平年になる年があります。", KEY4,
      "暦Wiki「グレゴリオ暦」では、100で割り切れる年はうるう年としない（400で割り切れる年はのぞく）としています。1900年や2100年は平年です。",
      pickYear(false, SIT_H, (R) => { const ans = pick1(R, CEN_NO); return { ans, ds: pickYears(R, P1.filter((y) => y % 4 === 0 && y % 100 !== 0), 3, [ans]) }; })),
    A("n4", 1, "erabu", ["greg"], "4で割り切れない年は平年（400の年とくらべて）", "4で割り切れるかを先に見ます。", KEY4,
      "暦Wiki「グレゴリオ暦」では、うるう年は4で割り切れる年の中だけにあります。4で割り切れない年は平年です。",
      pickYear(false, SIT_H, (R) => { const ans = pick1(R, P1.filter((y) => y % 4 !== 0)), c = pick1(R, CEN_YES); return { ans, ds: [c, ...pickYears(R, P1.filter((y) => y % 4 === 0 && y % 100 !== 0), 2, [ans])] }; })),
    A("n5", 1, "tsugi", ["greg"], "前のうるう年", "4で割り切れる年を、さかのぼって数えます。", "うるう年は、ふつう4年に1回です。",
      "暦Wiki「グレゴリオ暦」では、西暦が4で割り切れる年をうるう年としています。100で割り切れる年がなければ、4年ごとに来ます。",
      seq(SIT_P, (R) => { const y = pick1(R, range(1606, 2099, (x) => x % 100 > 8 && !leap(x))), ans = nextLeap(y, -1); return { y, ans, pool: range(ans - 6, y - 1, (x) => x !== ans) }; })),
    F("kai400", 1, "greg", "400年にうるう年は97回", "100回から、3回へらします。", "400年で3日うるう年を減らすので、400年に97回です。",
      "暦Wiki「グレゴリオ暦」では、400年で3日うるう年を減らし、400年に97回のうるう年を置くとしています。",
      ["グレゴリオ暦では、400年にうるう年は何回？", "400年のあいだに、うるう年は何回ある？", "グレゴリオ暦。400年でうるう年の数は？"], "97回", ["100回", "96回", "99回", "103回"]),
    F("heikin", 1, "greg", "グレゴリオ暦の平均は365.2425日", "400年に97回のうるう年で計算します。", "グレゴリオ暦の1年の平均は365.2425日、1太陽年は365.2422日です。",
      "暦Wiki「グレゴリオ暦」では、グレゴリオ暦の1年の平均の長さを365.2425日としています。",
      ["グレゴリオ暦の1年の平均の長さは？", "うるう年もならした、グレゴリオ暦の1年は平均何日？", "グレゴリオ暦。1年の長さの平均は？"], "365.2425日", ["365.25日", "365.2422日", "365日", "366日"]),
    F("taiyo", 1, "kisetsu", "1太陽年は365.2422日", "365日より少し長いです。", "1太陽年は365.2422日。これに合わせるためにうるう年を入れます。",
      "暦Wiki「季節/二十四節気の変動とうるう年の役割とは」では、1太陽年を365.2422日としています。",
      ["1太陽年（季節がひとめぐりする長さ）は、およそ何日？", "季節が1回りする長さ（1太陽年）は？", "1太陽年の長さは？"], "365.2422日", ["365.2425日", "365.25日", "365日", "366日"]),
    F("julius", 1, "jul", "ユリウス暦の平均は365.25日", "4年に1回、必ずうるう年です。", "ユリウス暦は4で割り切れる年がすべてうるう年で、平均365.25日です。",
      "暦Wiki「ユリウス暦」では、4で割り切れる年をうるう年とし、1年の平均を365.25日としています。",
      ["ユリウス暦の1年の平均の長さは？", "4年に1回うるう年のユリウス暦。1年は平均何日？", "ユリウス暦。1年の長さの平均は？"], "365.25日", ["365.2425日", "365.2422日", "365日", "366日"]),
    F("start", 1, "greg", "グレゴリオ暦は1582年から", "日本が太陽暦にするより、ずっと前です。", "グレゴリオ暦は1582年、ローマ教皇グレゴリオ13世が始めました。",
      "暦Wiki「グレゴリオ暦」では、1582年2月24日にローマ教皇グレゴリオ13世が導入したとしています。",
      ["グレゴリオ暦が始まったのは何年？", "ローマ教皇グレゴリオ13世が今の暦を始めた年は？", "グレゴリオ暦を導入した年は？"], "1582年", ["1752年", "1873年", "1918年", "1600年"]),
    F("nihon", 1, "meiji", "日本は明治6年から太陽暦", "明治のはじめのころです。", "明治5年の12月3日を、明治6年1月1日としました。",
      "暦Wiki「明治維新と太陽暦」では、明治5年12月3日を明治6年1月1日とし、太陽暦に改めたとしています。",
      ["日本が太陽暦（今のこよみ）に変わったのは？", "日本で太陽暦が始まった年は？", "日本の改暦で、太陽暦の最初の年は？"], "明治6年（1873年）", ["明治元年（1868年）", "明治31年（1898年）", "大正元年（1912年）", "昭和元年（1926年）"]),
    // ---- むずかしい ----
    A("h1", 2, "erabu", ["greg", "kisetsu"], "100の倍数のうるう年は400で割り切れる年", "100の倍数どうしをくらべます。", KEY4,
      "暦Wiki「グレゴリオ暦」では、100で割り切れる年は平年、そのうち400で割り切れる年はうるう年としています。2000年はうるう年、1900年は平年です。",
      pickYear(true, SIT_U, (R) => { const ans = pick1(R, CEN_YES); return { ans, ds: pickN(R, CEN_NO, 3) }; })),
    A("h2", 2, "erabu", ["greg", "kisetsu"], "100で割り切れる年は平年（近くのうるう年とくらべて）", "4で割り切れても、平年になる年があります。", KEY4,
      "暦Wiki「グレゴリオ暦」では、100で割り切れる年は平年としています（400で割り切れる年はのぞく）。1800・1900・2100年は平年です。",
      pickYear(false, SIT_H, (R) => { const ans = pick1(R, CEN_NO), c = pick1(R, CEN_YES); return { ans, ds: [c, ...pickYears(R, NEAR, 2, [ans])] }; })),
    A("h3", 2, "erabu", ["greg"], "偶数でも4で割り切れない年は平年", "2で割り切れても、4で割り切れるとはかぎりません。", KEY4,
      "暦Wiki「グレゴリオ暦」では、うるう年は西暦が4で割り切れる年です。偶数でも4で割り切れない年は平年です。",
      pickYear(false, SIT_H, (R) => { const ans = pick1(R, P1.filter((y) => y % 4 === 2)), c = pick1(R, CEN_YES); return { ans, ds: [c, ...pickYears(R, NEAR, 2, [ans])] }; })),
    A("h4", 2, "erabu", ["greg"], "100の倍数の近くのうるう年", "100で割り切れるか、4で割り切れるかを順に見ます。", KEY4,
      "暦Wiki「グレゴリオ暦」では、4で割り切れる年はうるう年、そのうち100で割り切れる年は平年としています。",
      pickYear(true, SIT_U, (R) => { const ans = pick1(R, NEAR), c = pick1(R, CEN_NO); return { ans, ds: [c, ...pickYears(R, P1.filter((y) => y % 4 === 2), 2, [ans])] }; })),
    A("h5", 2, "tsugi", ["greg"], "100の倍数をまたぐと8年あく", "100で割り切れる年は、うるう年でないことがあります。", KEY4,
      "暦Wiki「グレゴリオ暦」では、100で割り切れる年は平年です（400で割り切れる年はのぞく）。そのため、その前後のうるう年は8年あきます。",
      seq(SIT_N, (R) => { const c = pick1(R, CEN_NO), y = c - ri(R, 1, 3), ans = nextLeap(y, 1); return { y, ans, pool: [c, c + 1, c + 2, c + 8, c + 12] }; })),
    A("h6", 2, "tsugi", ["greg"], "400の倍数をまたぐときは4年", "400で割り切れる年は、うるう年です。", KEY4,
      "暦Wiki「グレゴリオ暦」では、100で割り切れる年のうち、400で割り切れる年はうるう年としています。2000年はうるう年です。",
      seq(SIT_N, (R) => { const c = pick1(R, CEN_YES), y = c - ri(R, 1, 3), ans = nextLeap(y, 1); return { y, ans, pool: [c + 4, c + 8, c + 1, c + 2] }; })),
    F("gen3", 2, "greg", "400年で3日へらす", "100で割り切れる年のうち、400で割り切れない年の数です。", "400年で3日うるう年を減らすのがグレゴリオ暦の決まりです。",
      "暦Wiki「グレゴリオ暦」では、ユリウス暦とくらべて400年で3日うるう年を減らすとしています。",
      ["グレゴリオ暦は、ユリウス暦より400年でうるう年を何回へらす？", "400年で、グレゴリオ暦がへらすうるう年の数は？", "ユリウス暦とくらべて、400年でへるうるう年は？"], "3回", ["1回", "4回", "25回", "97回"]),
    F("gosa", 2, "greg", "1日ずれるまで3000年以上", "とても長い年月です。", "グレゴリオ暦は、単純計算で1日ずれるまでに3000年以上かかります。",
      "暦Wiki「グレゴリオ暦」では、平均の365.2425日と1太陽年の差は小さく、単純計算で1日の誤差になるまで3000年以上としています。",
      ["グレゴリオ暦が季節と1日ずれるまで、単純計算でどれくらい？", "グレゴリオ暦。1日のずれになるまでの年数は？", "今の暦と季節のずれが1日になるまで、およそ？"], "3000年以上", ["約30年", "約100年", "約400年", "約1000年"]),
    F("tobu", 2, "greg", "1582年10月4日の次の日は10月15日", "10日ぶん、とびました。", "1582年10月4日の翌日を、10月15日としました。",
      "暦Wiki「グレゴリオ暦」では、1582年10月4日(木)の翌日を10月15日(金)としたとしています。",
      ["グレゴリオ暦を始めたとき、1582年10月4日の次の日は？", "1582年の改暦。10月4日の翌日は何日になった？", "グレゴリオ暦に変えたとき、10月4日の次の日は？"], "10月15日", ["10月5日", "10月14日", "10月25日", "11月1日"]),
    F("uk", 2, "greg", "イギリスは1752年から", "1582年より、ずっとあとです。", "イギリスは1752年、ロシアは1918年にグレゴリオ暦にしました。",
      "暦Wiki「グレゴリオ暦」では、イギリスは1752年9月2日の翌日を9月14日として改暦したとしています。",
      ["イギリスがグレゴリオ暦にしたのは何年？", "イギリスの改暦の年は？", "イギリスでグレゴリオ暦が始まった年は？"], "1752年", ["1582年", "1873年", "1918年", "1700年"]),
    F("ru", 2, "greg", "ロシアは1918年から", "20世紀に入ってからです。", "イギリスは1752年、ロシアは1918年にグレゴリオ暦にしました。",
      "暦Wiki「グレゴリオ暦」では、ロシアがグレゴリオ暦に改めたのは1918年としています。",
      ["ロシアがグレゴリオ暦にしたのは何年？", "ロシアの改暦の年は？", "ロシアでグレゴリオ暦が始まった年は？"], "1918年", ["1582年", "1752年", "1873年", "1800年"]),
    F("chokurei", 2, "greg", "うるう年の決まりは明治31年の勅令", "太陽暦になってから、しばらくあとです。", "日本のうるう年の決まりは、明治31年勅令第90号です。",
      "暦Wiki「グレゴリオ暦」では、日本のうるう年の決まりは明治31年勅令第90号で、中身はグレゴリオ暦と同じとしています。",
      ["日本でうるう年の決まりを定めたのは？", "日本のうるう年の決まりのもとになっているのは？", "日本のうるう年は、何で決められている？"], "明治31年勅令第90号", ["明治5年の改暦の布告", "大正元年の法律", "昭和23年の祝日法", "決まりは無い"]),
    F("jul4", 2, "jul", "ユリウス暦は4で割り切れる年がすべてうるう年", "100で割り切れる年の扱いがちがいます。", "ユリウス暦は4で割り切れる年がすべてうるう年。グレゴリオ暦は100・400の決まりを足しました。",
      "暦Wiki「ユリウス暦」では、紀元8年以降は4で割り切れる年をうるう年としています。100で割り切れる年をのぞく決まりはありません。",
      ["ユリウス暦のうるう年の決まりは？", "ユリウス暦。うるう年はどう決める？", "ユリウス暦では、どの年がうるう年？"], "4で割り切れる年はすべてうるう年",
      ["100で割り切れる年は平年", "400で割り切れる年だけうるう年", "うるう年は無い", "3年に1回うるう年"], ["4で割り切れる年はすべて平年", "3で割り切れる年はすべてうるう年", "400で割り切れる年はすべて平年"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "e1|2026-12-02:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    CUE = freshTag(tag, "2026-12-28");
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, gwhy: p.grp ? GRP_WHY[p.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const URY = { KINDS, BY, GROUPS, GRP_WHY, GK, LV, SRC, MEDIA, leap, ruleOf, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = URY; else root.URY = URY;
})(typeof self !== "undefined" ? self : this);
