// 暫時用：1) 把 10/29 房租 19,250 拆成 房租 5,500＋管理費 2,750（記房租）＋押金 11,000（存入›押金）
//        2) 12 月額度：房租(含水電) 7,000、娛樂 1,850、交通 3,300、日用品 1,900；消費計畫「房租＋電費」改 7,000
// 已拆過就不重複；金額對不上就不動
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const NEW = { 房租: 7000, 娛樂: 1850, 交通: 3300, 日用品: 1900 };
const snap = await getFirestore().collection("jizhangState").get();
for (const doc of snap.docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const upd = [];
  // --- 1) 拆押金 ---
  const rentId = ((s.cats.e.find(c => c.n === "房租") || {}).id) || "rent";
  const m = (x.months && x.months["2026-10"]) || {};
  const hit = Object.entries(m).find(([, e]) => e && e.t === "e" && e.c === rentId && e.a === 19250 && e.d === "2026-10-29");
  const already = Object.values(m).some(e => e && e.t === "s" && e.c === "dep" && e.a === 11000);
  let split = "略過";
  if (hit && !already) {
    const [id, e] = hit, ts = Date.now();
    upd.push(new FieldPath("months", "2026-10", id), { ...e, a: 5500, n: "房租" });
    upd.push(new FieldPath("months", "2026-10", "rentfee" + ts.toString(36)), { t: "e", c: rentId, a: 2750, d: "2026-10-29", n: "管理費（一次性）", ts: ts + 1, f: 0 });
    upd.push(new FieldPath("months", "2026-10", "deposit" + ts.toString(36)), { t: "s", c: "dep", a: 11000, d: "2026-10-29", n: "押金（兩個月）", ts: ts + 2, f: 0 });
    split = "已拆開";
  } else if (already) split = "之前已拆過";
  else split = "找不到金額 19,250 的房租紀錄，沒有動";
  // --- 2) 額度 ---
  let n = 0;
  const e = s.cats.e.map(c => (c && !c.h && NEW[c.n] != null) ? (n++, { ...c, b: NEW[c.n] }) : c);
  upd.push(new FieldPath("settings", "cats", "e"), e);
  if (s.mp && Array.isArray(s.mp.fix)) upd.push(new FieldPath("settings", "mp", "fix"), s.mp.fix.map(q => (q && NEW[q.n] != null) ? { ...q, a: NEW[q.n] } : q));
  // --- 3) 消費計畫：房租＋電費 6,300 → 7,000 ---
  let planned = 0;
  if (Array.isArray(s.plan)) {
    const plan = s.plan.map(p => (p && /房租/.test(p.n || "") && p.a === 6300) ? (planned++, { ...p, a: 7000 }) : p);
    if (planned) upd.push(new FieldPath("settings", "plan"), plan);
  }
  await doc.ref.update(...upd);
  const total = e.filter(c => c && !c.h).reduce((t, c) => t + (Number(c.b) || 0), 0);
  console.log("押金拆分：", split, "；已改分類額度", n, "個；消費計畫已改", planned, "項；額度合計是否為 34,000：", total === 34000 ? "是" : "否");
}
