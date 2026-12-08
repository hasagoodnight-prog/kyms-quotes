// 暫時用：在儀表板「健身」戰線放入每週三天全身訓練課表（目標＋一三五三個週任務＋週六輕度有氧），已有同名任務就不重複
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const GOAL = [
  "全身均衡發展、增加肌肉量｜每週 3 天全身訓練（一、三、五），每次約 60–80 分鐘",
  "強度：臥推／深蹲／羅馬尼亞硬舉保留 2–3 下（RIR 2–3）；引體／划船／肩推保留 2 下；側平舉、彎舉、腕部保留 1–2 下；不必做到力竭",
  "加重：所有正式組都到次數上限、還留約 2 下 → 下次小幅加重（上肢槓鈴 +2–2.5 kg、下肢槓鈴 +2.5–5 kg、啞鈴每手 +1–2 kg）；加重後做不到次數下限就退回",
  "組間休息：深蹲、臥推、RDL 2–3 分；引體、划船、肩推 90–120 秒；彎舉、側平舉、腕部 60–90 秒；農夫走路 60–90 秒",
  "熱身：輕度有氧 5 分 → 第一個主要動作 2–3 組輕重量暖身（不算正式組）；結束伸展 5 分",
  "注意：前 2 週先熟悉動作、找重量；狀態差就主要動作少 1 組；每 6–8 週檢視重量與恢復；尖銳疼痛、麻木就停",
].join("\n");
const TASKS = [
  { wd: [1], title: "💪 Day A｜胸、背、腿、肩、前臂", time: "60–80 分鐘",
    desc: "1. 槓鈴臥推 3×8–10\n2. 引體向上 3×6–10\n3. 腿推機 3×10–12\n4. 啞鈴側平舉 2×12–15\n5. 腕彎舉 2×12–15" },
  { wd: [3], title: "💪 Day B｜後側鏈、上胸、背、手臂", time: "60–80 分鐘",
    desc: "1. 羅馬尼亞硬舉 3×8–10\n2. 上斜槓鈴臥推 3×8–12（椅背約 30 度）\n3. 單手啞鈴划船 3×10–12／側（不扭身借力）\n4. 錘式彎舉 2×10–12\n5. 反向腕彎舉 2×12–15" },
  { wd: [5], title: "💪 Day C｜腿、胸、背、肩、握力", time: "60–80 分鐘",
    desc: "1. 槓鈴深蹲 3×6–10\n2. 啞鈴平板臥推 3×8–12\n3. 反手引體向上 2×6–10\n4. 啞鈴肩推 2×8–12\n5. 農夫走路 2×30–40 秒" },
  { wd: [6], title: "🚶 輕度有氧（可休息）", time: "", desc: "想動就做輕度有氧，不想動就休息" },
];
const tracks = (await db.collection("tracks").get()).docs.map(d => ({ id: d.id, ...d.data() }));
let track = tracks.find(t => /健身/.test(t.name || ""));
let trackMsg;
if (!track) {
  const ref = await db.collection("tracks").add({ name: "健身", icon: "💪", template: "general", goal: GOAL, order: tracks.length, archived: false, ts: Date.now() });
  track = { id: ref.id, name: "健身" }; trackMsg = "新建健身戰線";
} else {
  const old = String(track.goal || "").trim();
  if (old.includes("每週 3 天全身訓練")) trackMsg = "目標已經有課表，不重複";
  else { await db.collection("tracks").doc(track.id).update({ goal: old ? old + "\n\n" + GOAL : GOAL, archived: false }); trackMsg = old ? "原本的目標保留，課表接在後面" : "已填入目標"; }
}
const all = (await db.collection("tasks").get()).docs.map(d => ({ id: d.id, ...d.data() }));
const mine = all.filter(t => t.trackId === track.id);
let added = 0;
for (const [i, t] of TASKS.entries()) {
  if (mine.some(x => (x.title || "") === t.title)) continue;
  await db.collection("tasks").add({ trackId: track.id, frequency: "weekly", period: "", weekdays: t.wd, milestoneId: null, dueDate: null,
    time: t.time, title: t.title, desc: t.desc, order: all.length + i, doneDate: null, ts: Date.now() });
  added++;
}
console.log("健身戰線：" + trackMsg + "；原本有 " + mine.length + " 個任務；新增 " + added + " 個週任務");
