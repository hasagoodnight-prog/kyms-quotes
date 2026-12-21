// 暫時用：讀出支出分類額度與每月計畫，用這次對話的臨時公鑰加密後才印出
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { Encrypter, armor } from "age-encryption";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const out = [];
for (const d of (await getFirestore().collection("jizhangState").get()).docs) { const s = (d.data() || {}).settings; if (s && s.cats) out.push({ e: s.cats.e, mp: s.mp }); }
const e = new Encrypter(); e.addRecipient("age16xqgwgtd6nn9vgqyc3ufkdhm9jpah5jkej0fqh7cs4apwpntdu2svxer5r");
console.log(armor.encode(await e.encrypt(JSON.stringify(out))));
