// 暫時用：消費計畫加入「Garmin CIRQA 智慧手環」6,990，1/15（股息入帳後）；已有就不重複
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const s = (doc.data() || {}).settings;
  if (!s || !s.cats) continue;
  const plan = Array.isArray(s.plan) ? s.plan : [];
  if (plan.some(p => /CIRQA/i.test(p.n || ""))) { console.log("已經有了，不重複"); continue; }
  plan.push({ id: "cirqa" + Date.now().toString(36), n: "Garmin CIRQA 智慧手環（股息）", a: 6990, d: "2027-01-15" });
  await doc.ref.update(new FieldPath("settings", "plan"), plan);
  console.log("已加入消費計畫；共", plan.length, "項");
}
