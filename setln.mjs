// 暫時用：娛樂↔運動 預算互通；額度改回 娛樂 2,350、運動 1,000（互通會自動補，不用手動挪）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const NEW = { 運動: 1000, 娛樂: 2350 };
for (const doc of (await getFirestore().collection("jizhangState").get()).docs) {
  const s = (doc.data() || {}).settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const fun = s.cats.e.find(c => c.n === "娛樂" && !c.h), sp = s.cats.e.find(c => c.n === "運動" && !c.h);
  if (!fun || !sp) { console.log("找不到娛樂或運動"); continue; }
  const e = s.cats.e.map(c => c === fun ? { ...c, b: NEW.娛樂, ln: sp.id } : c === sp ? { ...c, b: NEW.運動, ln: fun.id } : c);
  const upd = [new FieldPath("settings", "cats", "e"), e];
  if (s.mp && Array.isArray(s.mp.fix)) upd.push(new FieldPath("settings", "mp", "fix"), s.mp.fix.map(q => (q && NEW[q.n] != null) ? { ...q, a: NEW[q.n] } : q));
  await doc.ref.update(...upd);
  console.log("已設定娛樂↔運動互通，額度改回原本");
}
