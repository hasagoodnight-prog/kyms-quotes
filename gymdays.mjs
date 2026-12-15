// 暫時性：健身改成週二、三、五（Day A 由週一移到週二）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const col = getFirestore().collection("tasks");
const want = { eaXq7mUllmdwce5jPbah: [2], "75yMrl8D6rXKOes6R1Bh": [3], N1MRHRRXWtPjTBIwmUpC: [5] };
for (const [id, wd] of Object.entries(want)) {
  const r = col.doc(id); const s = await r.get();
  if (!s.exists) throw new Error("missing " + id);
  const before = JSON.stringify(s.data().weekdays);
  if (before !== JSON.stringify(wd)) await r.update({ weekdays: wd });
  console.log("task", s.data().title, before, "->", JSON.stringify(wd));
}
