// 暫時性：Day C 的農夫走路改用公尺
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const r = getFirestore().collection("tasks").doc("N1MRHRRXWtPjTBIwmUpC");
const d = (await r.get()).data();
const desc = d.desc.replace(/農夫走路\s*2×30–40\s*秒/, "農夫走路 2×30–40 公尺");
if (desc === d.desc) throw new Error("pattern not found: " + d.desc);
await r.update({ desc });
console.log("updated:", desc.split("\n").find(l => l.includes("農夫")));
