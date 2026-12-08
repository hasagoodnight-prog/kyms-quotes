// 暫時用：健身 Day B 的「單手啞鈴划船」改成「滑輪划船」
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const snap = await db.collection("tasks").get();
let n = 0;
for (const d of snap.docs) {
  const t = d.data();
  if (!/單手啞鈴划船/.test(t.desc || "")) continue;
  const desc = t.desc.replace(/單手啞鈴划船\s*(\d+)\s*×\s*([\d–\-]+)\s*／側[^\n]*/, "滑輪划船 $1×$2（挺胸、拉到肚臍，慢慢放回）");
  await d.ref.update({ desc }); n++;
  console.log("已改：" + t.title + "\n" + desc);
}
if (!n) console.log("找不到單手啞鈴划船");
