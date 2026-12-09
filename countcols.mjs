// 暫時用：只用 count() 統計每個 collection 有幾筆（每 1000 筆只算 1 次讀取），找出最吃額度的
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const cols = (await db.listCollections()).map(c => c.id);
const out = [];
for (const c of cols) { const n = (await db.collection(c).count().get()).data().count; out.push([c, n]); }
out.sort((a, b) => b[1] - a[1]);
for (const [c, n] of out) console.log("COUNT " + c + " " + n);
