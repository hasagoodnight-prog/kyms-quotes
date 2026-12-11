// 暫時用：新增支出分類「理髮」，每月預算 700（已有就只改預算）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const s = (doc.data() || {}).settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  let e = s.cats.e, msg;
  const ex = e.find(c => c && c.n === "理髮");
  if (ex) { e = e.map(c => c === ex ? { ...c, b: 700, h: 0 } : c); msg = "原本就有，預算改成 700"; }
  else {
    let id = "hair", i = 2; while (e.some(c => c.id === id)) id = "hair" + i++;
    const at = e.findIndex(c => c.n === "日用品");
    e = [...e]; e.splice(at >= 0 ? at + 1 : e.length, 0, { id, n: "理髮", b: 700, h: 0 }); msg = "已新增";
  }
  await doc.ref.update(new FieldPath("settings", "cats", "e"), e);
  console.log("理髮分類：", msg);
}
