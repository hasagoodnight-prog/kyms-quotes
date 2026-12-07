// 暫時用：12/7 對帳。1) 起始現金 8,482 改回 3,574（4,908 是從銀行轉去證券戶，不是舊錢）
// 2) 補記代墊朋友電影 610（待還）3) 補記對帳差額 736。已記過就不重複。紀錄上只印是否成功，不印金額。
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const MK = "2026-12", D = "2026-12-07";
const snap = await getFirestore().collection("jizhangState").get();
for (const doc of snap.docs) {
  const x = doc.data() || {}, s = x.settings;
  if (!s || !s.cats || !Array.isArray(s.cats.e)) continue;
  const upd = [];
  let base = Number(s.base) || 0, baseMsg = "原本就不是 8,482，沒動";
  if (base === 8482) { base = 3574; upd.push(new FieldPath("settings", "base"), 3574); baseMsg = "已改回"; }
  else if (base === 3574) baseMsg = "原本就是 3,574";
  const live = s.cats.e.filter(c => c && !c.h);
  const other = live.find(c => /其他|雜/.test(c.n)) || live.find(c => c.n === "娛樂");
  const m = (x.months && x.months[MK]) || {};
  const has = re => Object.values(m).some(e => e && e.t === "e" && re.test(e.n || ""));
  const ts = Date.now(), add = [];
  if (!has(/代墊朋友/)) add.push(["adv" + ts.toString(36), { t: "e", c: other.id, a: 610, d: D, n: "代墊朋友電影，待還（還錢時刪掉這筆）", ts, f: 0 }]);
  if (!has(/對帳差額/)) add.push(["rec" + ts.toString(36), { t: "e", c: other.id, a: 736, d: D, n: "對帳差額 12/7", ts: ts + 1, f: 0 }]);
  for (const [id, e] of add) { upd.push(new FieldPath("months", MK, id), e); m[id] = e; }
  if (upd.length) await doc.ref.update(...upd);
  let cash = base;
  for (const mo of Object.values({ ...(x.months || {}), [MK]: m })) for (const e of Object.values(mo || {})) {
    if (!e) continue; cash += e.t === "i" ? e.a : -e.a;
  }
  console.log("起始現金：", baseMsg, "；新增", add.length, "筆，分類：", other.n, "；現金是否為 49,821：", cash === 49821 ? "是" : "否（差 " + (cash > 49821 ? "多" : "少") + "）");
}
