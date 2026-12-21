// 暫時用：12/21 娛樂 350 補備註「雪茄」；預算 娛樂 2,350 → 3,000、交通 3,300 → 2,650（總額不變）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const NEW = { 娛樂: 3000, 交通: 2650 }, MK = "2026-12";
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const fun = (s.cats.e.find(c => c.n === "娛樂") || {}).id;
  const m = (x.months && x.months[MK]) || {};
  const hits = Object.entries(m).filter(([, e]) => e && e.t === "e" && e.c === fun && e.d === "2026-12-21" && e.a === 350 && !(e.n || "").trim());
  const before = s.cats.e.filter(c => c && !c.h).reduce((t, c) => t + (Number(c.b) || 0), 0);
  let n = 0;
  const e = s.cats.e.map(c => (c && !c.h && NEW[c.n] != null) ? (n++, { ...c, b: NEW[c.n] }) : c);
  const upd = [new FieldPath("settings", "cats", "e"), e];
  if (hits.length === 1) upd.push(new FieldPath("months", MK, hits[0][0]), { ...hits[0][1], n: "雪茄", ts: Date.now() });
  await doc.ref.update(...upd);
  const after = e.filter(c => c && !c.h).reduce((t, c) => t + (Number(c.b) || 0), 0);
  console.log("改了", n, "個分類額度；總額不變：", before === after ? "是" : "否", "；350 備註：", hits.length === 1 ? "已補" : "找到 " + hits.length + " 筆，沒改");
}
