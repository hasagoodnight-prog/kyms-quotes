// 暫時性：學校期末考做成獨立戰線，高業計畫繞開考試日重排。
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(), tasks = db.collection("tasks"), tracks = db.collection("tracks");
const CERT = "Bia4CxLXgMkyIECSmOoF", GYM = "DQ88l9nHmx4ged0CXEvV";

// 1. 學校戰線
let sid;
const ex = (await tracks.get()).docs.find(d => d.data().name === "學校期末考");
if (ex) sid = ex.id;
else {
  sid = (await tracks.add({ name: "學校期末考", icon: "🏫", template: "general", archived: false, order: -1, ts: Date.now(),
    goal: "高科大 115-1 期末考：投資學 12/28（一）、財務報表分析 1/7（四）、統計學 1/14（四）\n考前三天顧學校，高業計畫那幾天自動空出來" })).id;
  console.log("track added", sid);
}
const have = new Set((await tasks.where("trackId", "==", sid).get()).docs.map(d => d.data().title));
const S = [
  ["2026-12-25", "投資學｜整理考試範圍", "對照老師上課講義，列出考試範圍和老師強調的重點"],
  ["2026-12-26", "投資學｜練習題", "把老師給的練習題、小考題重做一次，不會的標起來"],
  ["2026-12-27", "投資學｜考前總複習", "只看標起來的地方和公式，早點睡"],
  ["2026-12-28", "📝 投資學期末考", "考試加油！考完就放鬆一下"],
  ["2027-01-04", "財務報表分析｜整理考試範圍", "對照老師講義列出範圍；高業財務分析已讀完，重疊的地方可以直接用"],
  ["2027-01-05", "財務報表分析｜練習題", "計算題（比率、杜邦、現金流量）各練幾題"],
  ["2027-01-06", "財務報表分析｜考前總複習", "只看標起來的地方和公式卡，早點睡"],
  ["2027-01-07", "📝 財務報表分析期末考", "考試加油！"],
  ["2027-01-11", "統計學｜整理考試範圍", "對照老師講義列出範圍和公式"],
  ["2027-01-12", "統計學｜練習題", "每種題型練幾題，算不出來的先看解法"],
  ["2027-01-13", "統計學｜考前總複習", "只看標起來的地方和公式，早點睡"],
  ["2027-01-14", "📝 統計學期末考", "最後一科，考完就專心衝高業！"],
];
let order = 0;
for (const [dueDate, title, desc] of S) {
  if (have.has(title)) { console.log("exists", title); continue; }
  await tasks.add({ trackId: sid, frequency: "onetime", title, desc, dueDate, period: "", time: "", weekdays: null,
    milestoneId: null, doneDate: null, order: order++, ts: Date.now() });
  console.log("school", dueDate, title);
}

// 2. 刪掉之前塞在高業計畫裡的兩張期末考卡
for (const id of ["gFMAI7Td44qeBRaQkdHk", "uFzhIDNSR7igsXmvPf6H"]) {
  const r = tasks.doc(id), s = await r.get();
  if (s.exists && s.data().trackId === CERT && /🎓/.test(s.data().title)) { await r.delete(); console.log("removed", s.data().title); }
}

// 3. 高業計畫繞開考試
const moves = {
  "2OwikOrck19VRHlv59MN": ["2026-12-26", "2026-12-29"], // 投資學7-8
  "YdP1qf2RYC3zPMsjBQfy": ["2026-12-27", "2026-12-30"], // 投資學9
  "WPzEOHQOdUF4jd4mxvXu": ["2026-12-29", "2026-12-31"], // 法規10
  "7AeG6oO0knIjZ3tpSCMn": ["2026-12-30", "2027-01-01"], // 投資學10
  "yZH4WjRNtwhiRMUQTdFB": ["2026-12-31", "2027-01-02"], // 法規11
  "0t9I06rpD3U0wETYk1U7": ["2027-01-11", "2027-01-08"], // 補強
  "jJaKJApsPchtZiU4Ix3V": ["2027-01-12", "2027-01-09"], // 投資學歷屆開始
  "FXi65mIg4TCJ1jNMBD3t": ["2027-01-13", "2027-01-15"],
  "nbBMH1h9HubuFu9KfHh0": ["2027-01-14", "2027-01-16"],
  "ONngJneHLIMAGLqZkU7T": ["2027-01-15", "2027-01-18"],
  "g5mz8Xrtk7jxmvuhRvUe": ["2027-01-16", "2027-01-19"],
  "iw3eqrYcwzB4n7hjTGBu": ["2027-01-18", "2027-01-20"],
  "wPXRI8A5UoR0dXoCW6Bh": ["2027-01-19", "2027-01-21"],
  "iJ87eeWqqHQSB0RfkgQY": ["2027-01-20", "2027-01-22"],
  "ddBPDMrFgiH4qV4Ym9Py": ["2027-01-21", "2027-01-23"],
  "BRGHDACtLWTxTDPQosDi": ["2027-01-22", "2027-01-24"],
  "4a4jeiDPdcs11jxOAVib": ["2027-01-23", "2027-01-25"],
  "MMrBiE1zepBcNoW3Blur": ["2027-01-24", "2027-01-26"],
};
for (const [id, [from, to]] of Object.entries(moves)) {
  const r = tasks.doc(id), s = await r.get(), d = s.data();
  if (!s.exists) { console.log("missing", id); continue; }
  if (d.doneDate) { console.log("skip done", d.title); continue; }
  if (d.dueDate !== from) { console.log("skip changed", d.title, d.dueDate); continue; }
  const upd = { dueDate: to };
  if (id === "4a4jeiDPdcs11jxOAVib") upd.desc = "1/25 起不再加新章節，只整理錯題與卡片";
  await r.update(upd);
  console.log("moved", d.title, from, "->", to);
}

// 4. 健身戰線說明裡的天數跟著改
const g = tracks.doc(GYM), gd = (await g.get()).data();
if (gd && gd.goal.includes("（一、三、五）")) { await g.update({ goal: gd.goal.replace("（一、三、五）", "（二、三、五）") }); console.log("gym goal fixed"); }
