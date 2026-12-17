// 暫時用：12/7 娛樂›電影 510 改回 610；新增 12/16 伙食›飲料 100（朋友付，抵電影錢）；代墊 510 不動
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const MK = "2026-12";
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats) continue;
  const m = (x.months && x.months[MK]) || {};
  const fun = (s.cats.e.find(c => c.n === "娛樂") || {}).id, food = (s.cats.e.find(c => c.n === "伙食") || {}).id;
  const hits = Object.entries(m).filter(([, e]) => e && e.t === "e" && e.c === fun && e.d === "2026-12-07" && /電影/.test(e.n || "") && e.a === 510 && !e.rb);
  const has = Object.values(m).some(e => e && /抵電影錢/.test(e.n || ""));
  if (hits.length !== 1 || has || !food) { console.log("沒改：電影筆數", hits.length, "已有飲料", has); continue; }
  const [id, e] = hits[0];
  await doc.ref.update(
    new FieldPath("months", MK, id), { ...e, a: 610, ts: Date.now() },
    new FieldPath("months", MK, "drk" + Date.now().toString(36)), { t: "e", c: food, a: 100, d: "2026-12-16", n: "飲料（朋友付，抵電影錢）", ts: Date.now() + 1, f: 0 });
  console.log("已改：電影 510→610，新增飲料 100");
}
