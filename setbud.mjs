// 暫時用：娛樂 2,350 → 2,400、運動 1,000 → 950（運動挪 50 給娛樂，總額不變；每月計畫裡同名項目一起改）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const NEW = { 運動: 950, 娛樂: 2400 };
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const s = (doc.data() || {}).settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const before = s.cats.e.filter(c => c && !c.h).reduce((t, c) => t + (Number(c.b) || 0), 0);
  let n = 0;
  const e = s.cats.e.map(c => (c && !c.h && NEW[c.n] != null) ? (n++, { ...c, b: NEW[c.n] }) : c);
  const upd = [new FieldPath("settings", "cats", "e"), e];
  if (s.mp && Array.isArray(s.mp.fix)) upd.push(new FieldPath("settings", "mp", "fix"), s.mp.fix.map(q => (q && NEW[q.n] != null) ? { ...q, a: NEW[q.n] } : q));
  await doc.ref.update(...upd);
  const after = e.filter(c => c && !c.h).reduce((t, c) => t + (Number(c.b) || 0), 0);
  console.log("已改", n, "個分類額度；總額度不變：", before === after ? "是" : "否");
}
