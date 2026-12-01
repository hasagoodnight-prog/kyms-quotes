// 暫時用：「📱 App 刷題」任務打勾時三科題庫各＋1 期；今天已經打勾的話，先把今天這次補加上去
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
const tasks = (await db.collection("tasks").get()).docs.filter(d => /App\s*刷題/.test(d.data().title || "") && d.data().frequency === "weekly");
if (tasks.length !== 1) { console.log("找到 " + tasks.length + " 個 App 刷題週任務，停止"); process.exit(0); }
const task = tasks[0], td = task.data();
const multi = ["ql", "qf", "label:投資題庫"];
await task.ref.update({ progressMulti: multi, progressMultiAmount: 1 });
console.log("已設定：打勾自動進度 法規題庫、財分題庫、投資題庫 各＋1");
if (td.doneDate !== today) { console.log("今天（" + today + "）還沒打勾，不補加"); process.exit(0); }
const prog = (await db.collection("progress").get()).docs.filter(d => d.data().trackId === td.trackId);
if (prog.length !== 1) { console.log("找到 " + prog.length + " 份進度，不補加"); process.exit(0); }
await db.runTransaction(async tx => {
  const cur = await tx.get(prog[0].ref), p = cur.data(), mx = p.maxes || {};
  const up = {}, msg = [];
  for (const k of ["ql", "qf"]) { const max = mx[k] ?? 16, v = Math.min(max, (p[k] || 0) + 1); up[k] = v; msg.push(k + " " + (p[k] || 0) + "→" + v); }
  const ci = (p.customItems || []).map(c => ({ ...c }));
  const inv = ci.find(c => /投資題庫/.test(c.label || ""));
  if (inv) { const v = Math.min(inv.max || 1, (inv.current || 0) + 1); msg.push("投資題庫 " + (inv.current || 0) + "→" + v); inv.current = v; up.customItems = ci; }
  up.ts = Date.now();
  tx.update(prog[0].ref, up);
  console.log("今天已打勾，補加：" + msg.join("，"));
});
