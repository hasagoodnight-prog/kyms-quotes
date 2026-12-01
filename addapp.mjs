// 暫時用：儀表板高業戰線新增週任務「📱 App 刷題」（每週二、四、五），已有就不重複
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const tracks = (await db.collection("tracks").get()).docs.map(d => ({ id: d.id, ...d.data() }));
const track = tracks.find(t => /高業|高級證卷商業務員|高級業務員/.test(t.name || ""));
if (!track) { console.log("找不到高業戰線，沒有新增。戰線：" + tracks.map(t => t.name).join("、")); process.exit(0); }
const tasks = (await db.collection("tasks").get()).docs.map(d => ({ id: d.id, ...d.data() }));
const mine = tasks.filter(t => t.trackId === track.id);
if (mine.some(t => /App\s*刷題/.test(t.title || "") && (t.frequency === "weekly" || t.frequency === "daily"))) {
  console.log("已經有 App 刷題的重複任務，不重複新增"); process.exit(0);
}
await db.collection("tasks").add({
  trackId: track.id, frequency: "weekly", period: "", weekdays: [2, 4, 5],
  milestoneId: null, dueDate: null, time: "",
  title: "📱 App 刷題", desc: "歷屆試題池刷題；計算題錯的拍照丟進「新截圖」",
  order: tasks.length, doneDate: null, ts: Date.now()
});
console.log("已新增週任務：📱 App 刷題（二、四、五），戰線：" + track.name);
