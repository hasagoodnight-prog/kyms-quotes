// 暫時用：新增 12/25 伙食›晚餐一筆；當天已有晚餐就不重複
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const MK = "2026-12", D = "2026-12-25";
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const food = (s.cats.e.find(c => c.n === "伙食") || {}).id;
  const m = (x.months && x.months[MK]) || {};
  if (!food || !Object.keys(m).length) { console.log("略過：不是主要帳本"); continue; }
  if (Object.values(m).some(e => e && e.t === "e" && e.c === food && e.d === D && /晚餐/.test(e.n || ""))) { console.log("當天已有晚餐，沒有新增"); continue; }
  const ts = Date.now();
  await doc.ref.update(new FieldPath("months", MK, "din" + ts.toString(36)), { t: "e", c: food, a: 124, d: D, n: "晚餐", ts, f: 0 });
  console.log("已新增晚餐");
}
