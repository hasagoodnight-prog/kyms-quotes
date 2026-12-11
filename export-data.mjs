// 每天把 Firebase 所有資料匯出到私人專案 boping-data（儀表板 + 活下去記帳），另外產生一份中文摘要 SUMMARY.md。
// 用法：node export-data.mjs <輸出資料夾>   需要環境變數 FIREBASE_SERVICE_ACCOUNT
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import fs from "node:fs";
import path from "node:path";

const OUT = process.argv[2] || "out";
const START = "2026-11-14";   // 讀書計畫開始日
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();

const norm = v => v instanceof Timestamp ? v.toDate().toISOString()
  : Array.isArray(v) ? v.map(norm)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, norm(x)]))
  : v;
const tw = ms => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date(ms));
const today = tw(Date.now());
const write = (rel, data) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, typeof data === "string" ? data : JSON.stringify(data, null, 1) + "\n");
};

// ── 1. 原始資料：每個 collection 一個檔案 ──
const C = {}, counts = {};
for (const col of await db.listCollections()) {
  const snap = await col.get();
  const docs = snap.docs.map(d => ({ _id: d.id, ...norm(d.data()) })).sort((a, b) => a._id < b._id ? -1 : 1);
  C[col.id] = docs; counts[col.id] = docs.length;
  write(`firestore/${col.id}.json`, docs);
}

// ── 2. 讀書摘要 ──
const tracks = C.tracks || [], tasks = C.tasks || [], progress = C.progress || [];
const exam = tracks.find(t => /高業|高級證卷商業務員|高級業務員/.test(t.name || "")) || tracks[0] || {};
const pd = progress.find(p => p.trackId === exam._id) || {};
const mx = pd.maxes || {};
const SUBJ = { fin: "財務分析", invest: "投資學", law: "法規與實務" };
const day = {};
const D = d => day[d] || (day[d] = { 章節: 0, 作答題數: 0, 新增錯題: 0, 測驗: [] });
tasks.filter(t => t.frequency === "onetime" && /^(inv|fin|law)$/.test(t.progressKey || "") && t.doneDate >= START)
  .forEach(t => { D(t.doneDate).章節 += +t.progressAmount || 0; });
(C.entries || []).filter(e => e.date >= START && e.examLevel !== "basic").forEach(e => { D(e.date).新增錯題++; });
(C.examProgress || []).filter(p => p.lastAnsweredAt).forEach(p => { const d = tw(p.lastAnsweredAt); if (d >= START) D(d).作答題數++; });
(C.quizScores || []).filter(q => q.date >= START && (!q.examLevel || q.examLevel === "advanced"))
  .forEach(q => { D(q.date).測驗.push(`${SUBJ[q.subject] || q.subject} ${q.score}`); });
const days = Object.keys(day).sort();
const subj = Object.entries(SUBJ).map(([k, nm]) => {
  const sc = (C.quizScores || []).filter(q => q.subject === k && q.date >= START && q.score != null)
    .sort((a, b) => a.date < b.date ? -1 : 1).map(q => +q.score);
  const avg = a => a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null;
  return { 科目: nm, 測驗次數: sc.length, 最早5次平均: avg(sc.slice(0, 5)), 近5次平均: avg(sc.slice(-5)),
    錯題: (C.entries || []).filter(e => e.subject === k && e.date >= START && e.examLevel !== "basic").length };
});
const prog = {
  考試日: pd.examDate || "",
  教材: { 投資學: `${pd.inv || 0}/${mx.inv ?? 6}`, 財務分析: `${pd.fin || 0}/${mx.fin ?? 8}`, 法規與實務: `${pd.law || 0}/${mx.law ?? 11}` },
  題庫: Object.fromEntries([["法規題庫", `${pd.ql || 0}/${mx.ql ?? 16}`], ["財分題庫", `${pd.qf || 0}/${mx.qf ?? 16}`],
    ...(pd.customItems || []).map(c => [c.label, `${c.current || 0}/${c.max || 1}`])]),
};

// ── 3. 記帳摘要（活下去） ──
const money = [];
for (const st of C.jizhangState || []) {
  const cats = (st.settings && st.settings.cats) || {};
  const catName = (t, id) => ((cats[t] || []).find(c => c.id === id) || {}).n || id;
  for (const [mk, m] of Object.entries(st.months || {}).sort()) {
    const r = { 月份: mk, 收入: 0, 支出: 0, 存入投資: 0, 筆數: 0, 支出分類: {} };
    for (const e of Object.values(m || {})) {
      if (!e || !(+e.a > 0)) continue;
      r.筆數++;
      if (e.t === "i") r.收入 += +e.a;
      else if (e.t === "s") r.存入投資 += +e.a;
      else if (e.t === "e") { r.支出 += +e.a; const n = catName("e", e.c); r.支出分類[n] = (r.支出分類[n] || 0) + +e.a; }
    }
    money.push(r);
  }
}

const summary = { 匯出時間: new Date().toISOString(), 台灣日期: today, 筆數: counts, 讀書進度: prog, 各科: subj,
  每日讀書: days.map(d => ({ 日期: d, ...day[d] })), 每月收支: money };
write("summary.json", summary);

// ── 4. 給人看的 SUMMARY.md ──
const n = v => Number(v).toLocaleString("en-US");
let md = `# 資料備份摘要\n\n更新：${today}（台灣時間）。原始資料在 \`firestore/\`，每個資料表一個 JSON 檔；機器可讀的摘要在 \`summary.json\`。\n\n`;
md += `## 讀書進度\n\n考試日：${prog.考試日 || "未設定"}\n\n| 項目 | 進度 |\n| --- | --- |\n`;
for (const [k, v] of Object.entries({ ...prog.教材, ...prog.題庫 })) md += `| ${k} | ${v} |\n`;
md += `\n## 各科（${START} 之後）\n\n| 科目 | 測驗次數 | 最早 5 次平均 | 近 5 次平均 | 錯題 |\n| --- | ---: | ---: | ---: | ---: |\n`;
for (const s of subj) md += `| ${s.科目} | ${s.測驗次數} | ${s.最早5次平均 ?? "—"} | ${s.近5次平均 ?? "—"} | ${s.錯題} |\n`;
md += `\n## 每日讀書（${START} 起）\n\n作答題數只算每題最後一次作答的日期。\n\n| 日期 | 章節 | 作答題數 | 新增錯題 | 測驗 |\n| --- | ---: | ---: | ---: | --- |\n`;
for (const d of days.slice().reverse()) { const x = day[d]; md += `| ${d} | ${x.章節} | ${x.作答題數} | ${x.新增錯題} | ${x.測驗.join("、")} |\n`; }
md += `\n## 每月收支（活下去）\n\n| 月份 | 收入 | 支出 | 存入投資 | 結餘（收入−支出） | 支出最多的分類 |\n| --- | ---: | ---: | ---: | ---: | --- |\n`;
for (const r of money.slice().reverse()) {
  const top = Object.entries(r.支出分類).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${n(v)}`).join("、");
  md += `| ${r.月份} | ${n(r.收入)} | ${n(r.支出)} | ${n(r.存入投資)} | ${n(r.收入 - r.支出)} | ${top} |\n`;
}
md += `\n## 資料表筆數\n\n| 資料表 | 筆數 |\n| --- | ---: |\n` + Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${n(v)} |`).join("\n") + "\n";
write("SUMMARY.md", md);
console.log("匯出完成：" + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join("、"));
