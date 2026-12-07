// 暫時用：新增（或取消隱藏）支出分類「其他」額度 0，把 12/7 代墊朋友、對帳差額兩筆從娛樂移過去
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const MK = "2026-12";
const snap = await getFirestore().collection("jizhangState").get();
for (const doc of snap.docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  let e = s.cats.e, how;
  const ex = e.find(c => c && (c.id === "other" || c.n === "其他"));
  if (ex) { e = e.map(c => c === ex ? { ...c, n: "其他", h: false, b: 0 } : c); how = ex.h ? "取消隱藏" : "原本就有"; }
  else { e = [...e, { id: "other", n: "其他", b: 0 }]; how = "新增"; }
  const oid = ex ? ex.id : "other";
  const upd = [new FieldPath("settings", "cats", "e"), e];
  let moved = 0;
  for (const [id, en] of Object.entries((x.months && x.months[MK]) || {}))
    if (en && en.t === "e" && /^(代墊朋友電影|對帳差額 12\/7)/.test(en.n || "") && en.c !== oid) { upd.push(new FieldPath("months", MK, id), { ...en, c: oid, ts: Date.now() }); moved++; }
  await doc.ref.update(...upd);
  console.log("其他分類：", how, "；移過去", moved, "筆");
}
