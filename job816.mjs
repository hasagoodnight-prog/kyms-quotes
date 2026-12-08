// 暫時用：1) 健身 Day B 單手啞鈴划船 → 滑輪划船 2) 數儀表板各集合筆數 3) 記帳台：對帳差額 736→136，新增學習 600（重複報名費，不申請退費）
// 紀錄上不印金額
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
// 2) 先數（最便宜）
for (const c of ["entries","tasks","progress","streak","sprints","tracks","milestones","quizScores","examProgress","bookQuestions","jyCalc","workouts"]) {
  const n = (await db.collection(c).count().get()).data().count;
  console.log("集合", c, n);
}
// 1)
const tq = await db.collection("tasks").where("trackId", "!=", "").get();
let n1 = 0;
for (const d of tq.docs) {
  const t = d.data();
  if (!/單手啞鈴划船/.test(t.desc || "")) continue;
  await d.ref.update({ desc: t.desc.replace(/單手啞鈴划船\s*(\d+)\s*×\s*([\d–\-]+)\s*／側[^\n]*/, "滑輪划船 $1×$2（挺胸、拉到肚臍，慢慢放回）") });
  n1++;
}
console.log("划船：", n1 ? "已改" : "找不到（可能已改過）");
// 3)
const MK = "2026-12";
for (const doc of (await db.collection("jizhangState").get()).docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const learn = s.cats.e.find(c => c.n === "學習");
  const m = (x.months && x.months[MK]) || {};
  const upd = [];
  const rec = Object.entries(m).find(([, e]) => e && e.t === "e" && /^對帳差額 12\/7/.test(e.n || ""));
  const has600 = Object.values(m).some(e => e && /重複繳款/.test(e.n || ""));
  let msg = "";
  if (rec && rec[1].a === 736 && !has600 && learn) {
    upd.push(new FieldPath("months", MK, rec[0]), { ...rec[1], a: 136, n: "對帳差額 12/7（扣掉重複報名費）", ts: Date.now() });
    const id = "dup" + Date.now().toString(36);
    upd.push(new FieldPath("months", MK, id), { t: "e", c: learn.id, a: 600, d: "2026-12-07", n: "二技報名費重複繳款（不申請退費）", ts: Date.now() + 1, f: 0 });
    await doc.ref.update(...upd);
    msg = "已改";
  } else msg = !learn ? "找不到學習分類，沒動" : has600 ? "之前已改過" : "對帳差額那筆不是 736，沒動";
  let cash = Number(s.base) || 0;
  const all = { ...(x.months || {}) };
  if (msg === "已改") { const mm = { ...m }; mm[rec[0]] = { ...rec[1], a: 136 }; mm.dup = { t: "e", a: 600 }; all[MK] = mm; }
  for (const mo of Object.values(all)) for (const e of Object.values(mo || {})) {
    if (!e) continue;
    cash += e.t === "i" ? e.a : -e.a;
    if (e.t === "e" && e.rb && e.rbd) cash += e.a;
  }
  console.log("記帳：", msg, "；現金是否為 49,821：", cash === 49821 ? "是" : "否");
}
