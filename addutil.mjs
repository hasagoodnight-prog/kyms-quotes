// 暫時用：支出新增「水電」分類＋消費計畫「12月房租＋電費」6,300（日期未定），已有就不重複
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const snap = await db.collection("jizhangState").get();
for (const d of snap.docs) {
  await db.runTransaction(async tx => {
    const cur = await tx.get(d.ref);
    const s = (cur.data() || {}).settings;
    if (!s || !s.cats || !Array.isArray(s.cats.e)) { console.log("沒有記帳設定，略過"); return; }
    const e = s.cats.e.slice();
    const hit = e.find(c => c && String(c.n).replace(/\s/g, "") === "水電");
    let catMsg;
    if (!hit) { e.push({ id: "util", n: "水電", b: 0, h: 0 }); catMsg = "已新增分類：水電"; }
    else if (hit.h) { hit.h = 0; catMsg = "水電分類原本被刪除，已恢復"; }
    else catMsg = "水電分類已經有了";
    if (e.some((c, i) => c.id === "util" && e.indexOf(c) !== i)) throw new Error("id 重複");
    const plan = Array.isArray(s.plan) ? s.plan.slice() : [];
    let planMsg = "計畫已經有了";
    if (!plan.some(p => p && /12月房租/.test(p.n || ""))) {
      plan.push({ id: "rent" + Date.now().toString(36), n: "12月房租＋電費", a: 6300, d: "" });
      planMsg = "已新增消費計畫：12月房租＋電費 6,300";
    }
    tx.update(d.ref, { "settings.cats.e": e, "settings.plan": plan });
    console.log(catMsg + "；" + planMsg);
  });
}
