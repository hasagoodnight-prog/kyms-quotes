// 暫時用：讀出記帳資料，用 Claude 這次對話的臨時公鑰加密後才印出（公開記錄上只有亂碼）
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { Encrypter, armor } from "age-encryption";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const snap = await getFirestore().collection("jizhangState").get();
const out = {};
for (const d of snap.docs) {
  const x = d.data() || {};
  const months = {};
  for (const mk of Object.keys(x.months || {}).sort().slice(-2)) months[mk] = x.months[mk];
  out[d.id.slice(0, 6)] = { settings: x.settings, months, quotes: x.quotes, plh: x.plh, divs: x.divs };
}
const e = new Encrypter(); e.addRecipient("age1ms207uzvnhu6ns42uekt4cdpvd0an4aq62r9etp0zauslycg0e6qk2h563");
console.log(armor.encode(await e.encrypt(JSON.stringify(out))));
