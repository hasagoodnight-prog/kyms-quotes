// 暫時性：把高科大期末考（1/4–1/10）排進讀書計畫，考試週證照讀書暫停，之後的歷屆／模擬考往後排開。
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const TRACK = "Bia4CxLXgMkyIECSmOoF";
const moves = {
  "0t9I06rpD3U0wETYk1U7": ["2027-01-01", "2027-01-11"], // 補強錯題多的章節（期末考後第一天，輕鬆回來）
  "jJaKJApsPchtZiU4Ix3V": ["2027-01-02", "2027-01-12"], // 投資學歷屆試題開始
  "FXi65mIg4TCJ1jNMBD3t": ["2027-01-03", "2027-01-13"], // 投資學歷屆試題
  "nbBMH1h9HubuFu9KfHh0": ["2027-01-06", "2027-01-14"], // 投資學歷屆（限時）
  "ONngJneHLIMAGLqZkU7T": ["2027-01-07", "2027-01-15"], // 財務分析歷屆（限時）
  "g5mz8Xrtk7jxmvuhRvUe": ["2027-01-09", "2027-01-16"], // 交替歷屆（限時）
  // 1/17（日）留白，只做每週錯題整理
  "iw3eqrYcwzB4n7hjTGBu": ["2027-01-13", "2027-01-18"], // 投資學歷屆（限時）
  "wPXRI8A5UoR0dXoCW6Bh": ["2027-01-14", "2027-01-19"], // 財務分析歷屆（限時）
  "iJ87eeWqqHQSB0RfkgQY": ["2027-01-16", "2027-01-20"], // 交替歷屆（限時）
  "ddBPDMrFgiH4qV4Ym9Py": ["2027-01-17", "2027-01-21"], // 投資學完整模擬考
  "BRGHDACtLWTxTDPQosDi": ["2027-01-20", "2027-01-22"], // 財務分析完整模擬考
  "4a4jeiDPdcs11jxOAVib": ["2027-01-22", "2027-01-23"], // 只做錯題與卡片整理
};
const col = db.collection("tasks");
const snaps = await Promise.all(Object.keys(moves).map(id => col.doc(id).get()));
for (const s of snaps) {
  const d = s.data(); const [from, to] = moves[s.id];
  if (!s.exists) throw new Error("missing " + s.id);
  if (d.doneDate) { console.log("skip done", s.id, d.title); continue; }
  if (d.dueDate !== from) { console.log("skip changed", s.id, d.title, d.dueDate); continue; }
  const upd = { dueDate: to };
  if (s.id === "4a4jeiDPdcs11jxOAVib") upd.desc = "1/23 不再加新章節，只整理錯題與卡片";
  await s.ref.update(upd);
  console.log("moved", d.title, from, "->", to);
}
const existing = (await col.where("trackId", "==", TRACK).get()).docs.map(x => x.data().title);
const add = [
  { title: "🎓 期末考準備（12/31–1/3）", dueDate: "2026-12-31", order: 19,
    desc: "高科大期末考前幾天，先顧學校。證照這幾天不排新進度，有空再滑幾題 App 就好。" },
  { title: "🎓 高科大期末考週（1/4–1/10）", dueDate: "2027-01-04", order: 20,
    desc: "這週專心考學校期末考，證照讀書暫停（App 刷題也不用做）。1/11 再輕鬆回來，先從補強錯題開始。" },
];
for (const t of add) {
  if (existing.includes(t.title)) { console.log("exists", t.title); continue; }
  await col.add({ ...t, trackId: TRACK, frequency: "onetime", period: "", time: "", weekdays: null,
    milestoneId: null, doneDate: null, ts: Date.now() });
  console.log("added", t.title);
}
