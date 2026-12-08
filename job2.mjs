// 暫時用：確認健身 Day B 內容、確認對帳後的現金變動都來自之後新記的帳（不印金額）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
for (const d of (await db.collection("tasks").get()).docs) { const t = d.data(); if (/Day B/.test(t.title || "")) console.log("DayB:", JSON.stringify(t.desc)); }
const T0 = Date.parse("2026-12-07T14:44:00Z");
for (const doc of (await db.collection("jizhangState").get()).docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats) continue;
  let cash = Number(s.base) || 0, after = 0, nAfter = 0;
  for (const [mk, mo] of Object.entries(x.months || {})) for (const e of Object.values(mo || {})) {
    if (!e) continue;
    let v = e.t === "i" ? e.a : -e.a;
    if (e.t === "e" && e.rb && e.rbd) v += e.a;
    cash += v;
    if ((e.ts || 0) > T0 && !/重複繳款|對帳差額/.test(e.n || "") && !e.rb) { after += v; nAfter++; }
  }
  console.log("對帳後新記", nAfter, "筆；扣掉這些後現金是否為 49,821：", cash - after === 49821 ? "是" : "否");
}
