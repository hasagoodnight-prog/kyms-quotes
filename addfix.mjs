// 暫時用：每月計畫的固定支出加入「理髮 700」（已有就改金額）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const s = (doc.data() || {}).settings;
  if (!s || !s.cats) continue;
  if (!s.mp || !Array.isArray(s.mp.fix)) { console.log("沒有每月計畫，沒動"); continue; }
  const has = s.mp.fix.some(q => q && q.n === "理髮");
  const fix = has ? s.mp.fix.map(q => q && q.n === "理髮" ? { ...q, a: 700 } : q) : [...s.mp.fix, { n: "理髮", a: 700 }];
  await doc.ref.update(new FieldPath("settings", "mp", "fix"), fix);
  console.log("每月計畫固定支出：", has ? "理髮已存在，金額改 700" : "已加入理髮", "；共", fix.length, "項");
}
