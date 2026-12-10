// 網頁功能測試：每一項都用假的雲端資料，跑在真的瀏覽器裡
import { test, expect } from "@playwright/test";
import { openApp, tab, cats, E } from "./helpers.mjs";

const MK = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 7);   // 這個月（台灣時間）
const prevMk = (mk, n = 1) => { const d = new Date(Date.UTC(+mk.slice(0, 4), +mk.slice(5) - 1 - n, 1)); return d.toISOString().slice(0, 7); };
const D = (mk, day = "05") => mk + "-" + day;

test("登入後正常顯示、沒有程式錯誤", async ({ page }) => {
  const errors = [];
  await openApp(page, { errors, state: { settings: { cats: cats() }, months: { [MK]: { a: E("e", "food", 300, D(MK)) } }, quotes: null } });
  await expect(page.locator("#statusTxt")).toHaveText("已同步到雲端");
  expect(errors).toEqual([]);
});

test("記一筆只送出那一筆（不整包覆蓋）", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await openApp(page, { state: { settings: { cats: cats() }, months: { [MK]: { old: E("e", "food", 100, D(MK)) } }, quotes: null } });
  await page.fill("#amt", "250");
  await page.fill("#note", "午餐");
  await page.click("#submit");
  await expect.poll(() => page.evaluate(() => window.__ops.length)).toBeGreaterThan(0);
  const ops = await page.evaluate(() => window.__ops);
  expect(ops.every(([path]) => path[0] === "months" && path.length === 3)).toBe(true);
  const server = await page.evaluate(() => window.__server.months);
  expect(Object.values(server[Object.keys(server).find(k => Object.keys(server[k]).length > 1)]).map(e => e.n).sort()).toEqual(["x", "午餐"]);
});

test("別台裝置的變更即時合併，本機還沒送出的不會不見", async ({ page }) => {
  await openApp(page, { state: { settings: { cats: cats() }, months: { [MK]: { a: E("e", "food", 100, D(MK)) } }, quotes: null } });
  await page.evaluate(mk => {
    const { S } = window.__t;
    S.months[mk].mine = { t: "e", c: "food", a: 50, d: mk + "-06", n: "本機", ts: 2 };   // 本機改了還沒存
    const remote = JSON.parse(JSON.stringify(window.__server));
    remote.months[mk].other = { t: "e", c: "trans", a: 30, d: mk + "-07", n: "別台", ts: 3 };
    remote.quotes = { px: { "00919": { p: 22.5, d: mk + "-07", src: "auto" } }, at: "" };
    window.__server = remote;   // 別台裝置／排程已經寫進雲端
    window.__push(remote);
  }, MK);
  const ids = await page.evaluate(mk => Object.keys(window.__t.S.months[mk]).sort(), MK);
  expect(ids).toEqual(["a", "mine", "other"]);
  await expect.poll(() => page.evaluate(mk => Object.keys(window.__server.months[mk]).sort(), MK)).toEqual(["a", "mine", "other"]);
  expect(await page.evaluate(() => window.__t.S.quotes.px["00919"].p)).toBe(22.5);
});

test("自動分類：規則優先，其次用過去紀錄；手動選了就不改", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await openApp(page, { state: {
    settings: { cats: cats(), ar: [{ k: "全聯", t: "e", c: "daily" }] },
    months: { [MK]: { a: E("e", "trans", 30, D(MK), "捷運"), b: E("e", "trans", 30, D(MK, "06"), "捷運") } }, quotes: null } });
  const cat = () => page.evaluate(() => document.querySelector("#chips input:checked").value);
  await page.fill("#note", "全聯 衛生紙");
  expect(await cat()).toBe("daily");
  await page.fill("#note", "捷運");
  expect(await cat()).toBe("trans");
  await page.check('#chips input[value="food"]', { force: true });
  await page.fill("#note", "全聯");
  expect(await cat()).toBe("food");
});

test("預算滾存：上個月沒花完的加到這個月", async ({ page }) => {
  const p1 = prevMk(MK);
  await openApp(page, { state: {
    settings: { cats: cats({ e: [{ id: "food", n: "伙食", b: 15000, ro: 1, ros: p1 }] }) },
    months: { [p1]: { a: E("e", "food", 12000, D(p1)) }, [MK]: { a: E("e", "food", 1000, D(MK)) } }, quotes: null } });
  await expect(page.locator("#ruleChk")).toContainText("1,000 / 18,000");
});

test("每月計畫：改金額後存到雲端，先存目標跟著變", async ({ page }) => {
  await openApp(page, { state: { settings: { cats: cats() }, months: {}, quotes: null } });
  await tab(page, "home");
  await page.click('[data-rs="plan"] .ptop');
  await page.click('[data-mp="edit"]');
  await page.fill('input[data-k="sav"][data-i="0"][data-f="a"]', "8000");
  await page.click('[data-mp="save"]');
  await expect.poll(() => page.evaluate(() => window.__server.settings.mp && window.__server.settings.mp.sav[0].a)).toBe(8000);
  await expect(page.locator(".rsave")).toContainText("11,000");
});

test("錢的流向圖畫得出來", async ({ page }) => {
  await openApp(page, { state: { settings: { cats: cats() },
    months: { [MK]: { a: E("i", "salary", 40000, D(MK)), b: E("e", "food", 9000, D(MK)), c: E("e", "rent", 5500, D(MK)), d: E("s", "dca", 3000, D(MK)) } }, quotes: null } });
  await tab(page, "stats");
  await page.locator("#flowPanel").scrollIntoViewIfNeeded();
  await expect(page.locator("#flowChart svg path").first()).toBeVisible({ timeout: 10000 });
  await expect(page.locator("#flowNote")).toContainText("收入 NT$40,000");
});

test("持股走勢圖（可切換加權指數、S&P 500）與即將入帳股息", async ({ page }) => {
  const d = [], c = [];
  for (let i = 0; i < 60; i++) { const t = new Date(Date.UTC(2026, 5, 1 + i)); d.push(t.toISOString().slice(0, 10)); c.push(+(20 + i * 0.03).toFixed(2)); }
  await openApp(page, { state: { settings: { cats: cats(), hold: [{ sym: "00919", n: "", sh: 1000, cost: 19 }] }, months: {},
    quotes: { px: { "00919": { p: 22, d: d[59], src: "auto" } }, at: "" },
    ph: { "00919": { d, c }, TAIEX: { d, c: c.map(x => x * 1300) }, SPX: { d, c: c.map(x => x * 330) } },
    divs: [{ sym: "00919", exd: "2099-12-16", pay: "2099-12-30", cps: 0.7, sh: 1000, gross: 700, net: 700 }] } });
  await tab(page, "stats");
  await page.locator("#hcBox").scrollIntoViewIfNeeded();
  await expect(page.locator("#hcChart canvas").first()).toBeVisible({ timeout: 10000 });
  await expect(page.locator("#hDiv")).toContainText("約 NT$700");
  await expect(page.locator("#hcTabs button")).toHaveText(["00919", "台股加權指數", "S&P 500"]);
  await expect(page.locator("#hcStat .chg").first()).toHaveClass(/up/);
  await expect(page.locator("#hcStat")).toContainText("比成本");
  await expect(page.locator("#hcStat")).toContainText("當日");   // 當日漲跌（最新點 vs 前一個交易日）
  await page.click('#hcTabs [data-sym="SPX"]');
  await expect(page.locator("#hcStat")).not.toContainText("比成本");
  await expect(page.locator("#hcNote")).toContainText("S&P 500");
  await expect(page.locator("#hcNote")).not.toContainText("成本");
  await page.click('#hcTabs [data-sym="TAIEX"]');
  await expect(page.locator("#hcNote")).toContainText("台股加權指數");
});

test("離線時顯示「已存在這台裝置」，連線後同步", async ({ page, context }) => {
  await openApp(page, { state: { settings: { cats: cats() }, months: {}, quotes: null } });
  await page.evaluate(() => { const orig = window.cloudSync.patch; window.__hold = []; window.cloudSync.patch = ops => new Promise(r => window.__hold.push(() => orig(ops).then(r))); });
  await context.setOffline(true);
  await page.evaluate(mk => { const { S, saveLocal } = window.__t; S.months[mk] = { z: { t: "e", c: "food", a: 80, d: mk + "-03", n: "離線", ts: 1 } }; saveLocal(); }, MK);
  await expect(page.locator("#statusTxt")).toHaveText("離線：已存在這台裝置，連上網自動同步");
  await context.setOffline(false);
  await page.evaluate(() => window.__hold.forEach(f => f()));
  await expect(page.locator("#statusTxt")).toHaveText("已同步到雲端");
});

test("TradingView 即時模式：只有 S&P 500 嵌入，台股顯示原本的圖和連結", async ({ page }) => {
  await page.route(/tradingview\.com/, r => r.fulfill({ contentType: "application/javascript", body: "" }));   // 測試不連 TradingView
  const d = [], c = [];
  for (let i = 0; i < 30; i++) { d.push(new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10)); c.push(20 + i / 10); }
  await openApp(page, { state: { settings: { cats: cats(), hold: [{ sym: "00919", n: "", sh: 1000, cost: 19 }] }, months: {}, quotes: { px: {}, at: "" },
    ph: { "00919": { d, c }, TAIEX: { d, c }, SPX: { d, c } } } });
  await tab(page, "stats");
  const cfg = () => page.evaluate(() => { const s = document.querySelector("#hcTvBox script"); return s ? JSON.parse(s.textContent).symbol : null; });
  await page.click("#hcTv");
  await expect(page.locator("#hcTvBox")).toBeHidden();
  await expect(page.locator("#hcChart canvas").first()).toBeVisible({ timeout: 10000 });
  await expect(page.locator("#hcTvMsg a")).toHaveAttribute("href", "https://www.tradingview.com/symbols/TWSE-00919/");
  await page.click('#hcTabs [data-sym="TAIEX"]');
  await expect(page.locator("#hcTvMsg a")).toHaveAttribute("href", "https://www.tradingview.com/symbols/TWSE-IX0001/");
  await page.click('#hcTabs [data-sym="SPX"]');
  await expect(page.locator("#hcTvBox")).toBeVisible();
  await expect(page.locator("#hcTvMsg")).toBeHidden();
  expect(await cfg()).toBe("SP:SPX");
  await page.click("#hcTv");
  await expect(page.locator("#hcTvBox")).toBeHidden();
  await expect(page.locator("#hcChart canvas").first()).toBeVisible({ timeout: 10000 });
});

test("即時報價：透過中繼站更新價格、當日漲跌和浮動盈虧", async ({ page }) => {
  const ymd = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  await page.addInitScript(() => { window.KYMS_LIVE_URL = "https://live.test/"; });
  await page.route("https://live.test/**", r => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ at: Date.now(), px: { "00919": { p: 23, y: 20, t: "11:32:05", d: ymd.replace(/-/g, "") }, T00: { p: 40000, y: 40000, t: "11:32:00", d: ymd.replace(/-/g, "") } } }) }));
  const d = [], c = [];
  for (let i = 0; i < 30; i++) { d.push(new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10)); c.push(20); }
  await openApp(page, { state: { settings: { cats: cats(), hold: [{ sym: "00919", n: "", sh: 1000, cost: 19 }] }, months: {}, quotes: { px: {}, at: "" },
    ph: { "00919": { d, c }, TAIEX: { d, c: c.map(() => 39000) } } } });
  await tab(page, "stats");
  await expect(page.locator("#hcStat .v")).toHaveText("23");
  await expect(page.locator("#hcStat")).toContainText("+15.00%今日");
  await expect(page.locator("#hcStat .live")).toContainText("即時 11:32");
  await page.click('#hcTabs [data-sym="TAIEX"]');
  await expect(page.locator("#hcStat .v")).toHaveText("40,000");
  expect(await page.evaluate(() => Math.round(window.__t.S.live["00919"].p * 1000 - 19 * 1000))).toBe(4000);
  await expect(page.locator("#hSum")).toContainText("4,000");
});

test("當天伙食：顯示還可以花多少、超出多少、本月還剩多少", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await openApp(page, { state: { settings: { cats: cats({ e: [{ id: "food", n: "伙食", b: 12400 }] }) },
    months: { "2026-12": { a: E("e", "food", 163, "2026-12-01", "中餐"), b: E("e", "food", 520, "2026-12-02", "聚餐") } }, quotes: null } });
  const day = async d => {
    await page.evaluate(d => { const { S, renderAll } = window.__t; S.view = d.slice(0, 7); S.filter.day = d; renderAll(); }, d);
    return (await page.textContent("#calDay .cday-cats")).replace(/\s+/g, " ");
  };
  const d1 = await day("2026-12-01");
  expect(d1).toContain("還可以花 237");
  expect(d1).toContain("本月還剩 11,717");
  const d2 = await day("2026-12-02");
  expect(d2).toContain("超出 120");
  await expect(page.locator("#calDay .cday-cats .left.neg")).toBeVisible();
});

test("隱藏金額時，圈選或全選也看不到、複製不到數字", async ({ page }) => {
  await openApp(page, { privacy: true, state: { settings: { cats: cats(), hold: [{ sym: "00919", sh: 1000, cost: 20 }] }, months: {},
    quotes: { px: { "00919": { p: 22.5, d: MK + "-03", src: "auto" } }, at: "" } } });
  await expect(page.locator("body")).toHaveClass(/priv/);
  await page.keyboard.press("Control+A");
  const sel = await page.evaluate(() => window.getSelection().toString());
  expect(sel).not.toContain("22,500");
  const us = await page.locator(".pv").first().evaluate(el => getComputedStyle(el).userSelect);
  expect(us).toBe("none");
});

test("代墊／報銷：現金先扣、不算支出和預算；收回後現金加回來、不算收入", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await openApp(page, { state: { settings: { cats: cats(), base: 10000 }, months: { [MK]: { a: E("e", "food", 100, D(MK)) } }, quotes: null } });
  await page.fill("#amt", "610");
  await page.fill("#note", "代墊朋友電影");
  await page.check("#rb");
  await page.click("#submit");
  const st = () => page.evaluate(mk => { const { summarize, assetThrough, spentOf } = window.__t; const r = summarize(mk);
    return { exp: r.exp, inc: r.inc, rb: r.rb, rbIn: r.rbIn, food: spentOf("food", mk), cash: assetThrough(mk).tot }; }, MK);
  await expect.poll(async () => (await st()).rb).toBe(610);
  expect(await st()).toEqual({ exp: 100, inc: 0, rb: 610, rbIn: 0, food: 100, cash: 10000 - 100 - 610 });
  await expect(page.locator("#rbPanel")).toBeVisible();
  await expect(page.locator("#rbList")).toContainText("610");
  await page.click("#rbList [data-rbdone]");
  expect(await st()).toEqual({ exp: 100, inc: 0, rb: 610, rbIn: 610, food: 100, cash: 10000 - 100 });
  await expect(page.locator("#rbPanel")).toBeHidden();
  await expect.poll(() => page.evaluate(mk => (Object.values(window.__server.months[mk]).find(e => e.rb) || {}).rbd || "", MK)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("伙食：早中晚餐快捷鍵填進備註，換分類就收起來", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await openApp(page, { state: { settings: { cats: cats() }, months: {}, quotes: null } });
  await expect(page.locator("#meals")).toBeVisible();
  await page.click('#meals [data-meal="晚餐"]');
  await expect(page.locator("#note")).toHaveValue("晚餐");
  await page.fill("#note", "晚餐 拉麵");
  await page.click('#meals [data-meal="中餐"]');
  await expect(page.locator("#note")).toHaveValue("中餐 拉麵");
  await expect(page.locator('#meals [data-meal="中餐"]')).toHaveClass(/on/);
  await page.click('#meals [data-meal="中餐"]');
  await expect(page.locator("#note")).toHaveValue("拉麵");
  await page.click('#chips label:has-text("交通")');
  await expect(page.locator("#meals")).toBeHidden();
});

test("同一天的明細：同分類排在一起，伙食第一", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  const d = "2026-12-07", e = (c, a, n, ts) => ({ ...E("e", c, a, d, n), ts });
  await openApp(page, { state: { settings: { cats: cats() }, months: { "2026-12": {
    a: e("food", 200, "中餐", 1), b: e("rent", 5500, "房租", 2), c: e("food", 71, "飲料", 3), d: e("daily", 146, "水壺", 4), f: e("food", 155, "晚餐", 5) } }, quotes: null } });
  await page.evaluate(d => { const { S, renderAll } = window.__t; S.view = d.slice(0, 7); S.filter.day = d; renderAll(); }, d);
  const notes = await page.locator("#calDay .enote").allTextContents();
  expect(notes.map(t => t.trim())).toEqual(["中餐", "飲料", "晚餐", "房租", "水壺"]);
});

test("預算互通：娛樂超支時自動用運動剩下的補，分類不變；可以在設定裡綁定和解除", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  const c = cats({ e: [{ id: "fun", n: "娛樂", b: 2350 }, { id: "sport", n: "運動", b: 1000 }, { id: "food", n: "伙食", b: 12400 }] });
  await openApp(page, { state: { settings: { cats: c }, months: { [MK]: { a: E("e", "fun", 2377, D(MK)), b: E("e", "sport", 100, D(MK)) } }, quotes: null } });
  const bud = () => page.evaluate(mk => { const { budOf, catsOf } = window.__t; const g = id => budOf(catsOf("e").find(k => k.id === id), mk); return [g("fun"), g("sport")]; }, MK);
  expect(await bud()).toEqual([2350, 1000]);
  await page.evaluate(() => { const { S, renderAll } = window.__t; S.catEdit = "e"; renderAll(); });
  await page.evaluate(() => document.getElementById("roBox").closest("details")?.setAttribute("open", ""));
  await page.selectOption("#lnA", "fun");
  await page.selectOption("#lnB", "sport");
  await page.click("[data-lnadd]");
  expect(await bud()).toEqual([2377, 973]);
  await expect(page.locator("#roBox .lnrow")).toContainText("娛樂 向 運動 借了 27");
  await expect.poll(() => page.evaluate(() => window.__server.settings.cats.e.find(k => k.id === "fun").ln)).toBe("sport");
  await page.click("[data-lnoff]");
  expect(await bud()).toEqual([2350, 1000]);
});
