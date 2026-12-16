// 暫時用：12 月「高爾夫」220 → 120（朋友分擔 100），只改一筆
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const MK = "2026-12";
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const x = doc.data() || {};
  if (!x.settings || !x.settings.cats) continue;
  const m = (x.months && x.months[MK]) || {};
  const hits = Object.entries(m).filter(([, e]) => e && e.t === "e" && /高爾夫/.test(e.n || "") && e.a === 220);
  if (hits.length !== 1) { console.log("找到", hits.length, "筆金額 220 的高爾夫，沒有改"); continue; }
  const [id, e] = hits[0];
  await doc.ref.update(new FieldPath("months", MK, id), { ...e, a: 120, n: (e.n || "高爾夫") + "（朋友分擔 100）", ts: Date.now() });
  console.log("已改：高爾夫 220 → 120，日期", e.d);
}
