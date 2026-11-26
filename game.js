import { doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp, increment, writeBatch } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* ═════════ 設定（可自行調整）═════════ */
// 安麗獎銜：順序即等級（0＝尚未取得獎銜）。請依實際制度增減。
export const RANKS = ["新夥伴", "銀牌製作人", "銀牌", "紅寶石", "珍珠", "藍寶石", "翡翠", "鑽石", "執行鑽石", "雙鑽石", "三鑽石", "皇冠", "皇冠大使"];
// 每 2 個獎銜升一級場景（新夥伴 = 0）
const sceneOf = r => r <= 0 ? 0 : Math.ceil(r / 2);
const SCENES = [
  { name: "共享隔間", wall: "#9aa5b4", wall2: "#8794a6", floor: "#5b6677", floor2: "#505b6b", accent: "#e8c15a", desk: "#a8b0bd", deskD: "#8b94a3" },
  { name: "獨立小辦公室", wall: "#e8dcc4", wall2: "#d9ccb2", floor: "#9c7a56", floor2: "#8e6e4c", accent: "#c9a45e", desk: "#b98a5a", deskD: "#8f6a42" },
  { name: "景觀辦公室", wall: "#dfe7f1", wall2: "#cfd9e8", floor: "#7a8aa3", floor2: "#6e7d95", accent: "#5aa0e0", desk: "#c79a68", deskD: "#9c7448" },
  { name: "主管角落辦公室", wall: "#c9b79a", wall2: "#b9a688", floor: "#6b4a35", floor2: "#5f4230", accent: "#d9a441", desk: "#7a4e32", deskD: "#5a3822" },
  { name: "摩天大樓套房", wall: "#26324a", wall2: "#202a40", floor: "#2f3b55", floor2: "#2a354d", accent: "#7fd3ff", desk: "#3a4560", deskD: "#2a3348" },
  { name: "空中花園頂樓", wall: "#cfe8e0", wall2: "#bddbd0", floor: "#7cae8f", floor2: "#6fa083", accent: "#f2d06b", desk: "#d8b98a", deskD: "#b3935f" },
  { name: "皇冠總裁殿堂", wall: "#4a1a2a", wall2: "#3f1523", floor: "#7a1f2f", floor2: "#6c1a29", accent: "#f6d365", desk: "#5c2a1e", deskD: "#3f1c13" }
];
const QUOTES = ["今天也向前一點點！", "聽完這一課，就多一個故事可以分享。", "coin 會累積，努力也是。", "喝口咖啡，再學一單元～", "每個獎銜，都是從今天開始。", "筆記寫下來，才真正是你的。"];

/* ═════════ 裝扮資料 ═════════ */
const S = (id, name, color, price, minRank = 0) => ({ id, slot: "skin", name, color, price, minRank });
const H = (id, name, style, color, price, minRank = 0) => ({ id, slot: "hair", name, style, color, price, minRank });
const O = (id, name, kind, color, color2, price, minRank = 0) => ({ id, slot: "outfit", name, kind, color, color2, price, minRank });
const A = (id, name, kind, price, minRank = 0) => ({ id, slot: "accessory", name, kind, price, minRank });
export const ITEMS = [
  S("skin_1", "自然膚", "#f1c9a5", 0), S("skin_2", "小麥膚", "#e0ac7e", 0), S("skin_3", "蜜糖膚", "#c68642", 0), S("skin_4", "深褐膚", "#8d5524", 0), S("skin_5", "白皙膚", "#fde7d3", 0),
  S("skin_m", "薄荷色", "#9fe3c0", 150), S("skin_l", "薰衣草", "#c9b6f0", 150), S("skin_g", "黃金肌", "#e6c35c", 600, 7),
  H("hair_sb", "黑短髮", "short", "#1f1a17", 0), H("hair_st", "咖啡短髮", "short", "#6b4426", 40), H("hair_bb", "黑鮑伯", "bob", "#1f1a17", 80), H("hair_lb", "黑長髮", "long", "#1f1a17", 100),
  H("hair_lt", "栗色長髮", "long", "#7a4a2a", 100), H("hair_yb", "金色刺蝟頭", "spiky", "#e8c15a", 120), H("hair_cr", "紅捲髮", "curly", "#b5442c", 150), H("hair_bp", "粉色丸子頭", "bun", "#f08ab0", 160),
  H("hair_mb", "藍色莫霍克", "mohawk", "#3aa0ff", 200), H("hair_bs", "銀色鮑伯", "bob", "#c8d0dc", 250), H("hair_lg", "金色長髮", "long", "#f0d27a", 300, 3),
  O("outfit_tee", "白T恤", "tee", "#f4f4f4", "#ddd", 0), O("outfit_hd", "灰色帽T", "hoodie", "#7d8798", "#5f6978", 80), O("outfit_sh", "藍襯衫", "shirt", "#6fa8e0", "#fff", 100),
  O("outfit_su", "海軍藍西裝", "suit", "#1e2c4a", "#c23b3b", 200), O("outfit_dr", "粉色洋裝", "dress", "#f2a3c0", "#fff", 150), O("outfit_hb", "珊瑚韓風上衣", "hanbok", "#f08a7a", "#3b5fae", 180),
  O("outfit_lc", "白袍", "lab", "#fafafa", "#6fa8e0", 220), O("outfit_bl", "酒紅西裝外套", "suit", "#7a1f3a", "#f4f4f4", 300),
  O("outfit_sv", "銀牌西裝", "suit", "#aeb6c4", "#2b3345", 350, 2), O("outfit_bs", "寶石藍禮服", "dress", "#2a5fd0", "#f6d365", 500, 5), O("outfit_dm", "鑽石白禮服", "suit", "#f2f8ff", "#7fd3ff", 700, 7), O("outfit_cr", "皇冠金袍", "robe", "#f0c24a", "#a3162f", 1200, 11),
  A("acc_gl", "圓框眼鏡", "glasses", 60), A("acc_hp", "耳機", "phones", 120), A("acc_cap", "紅色棒球帽", "cap", 90), A("acc_bow", "蝴蝶結", "bow", 70), A("acc_bd", "金色徽章", "badge", 100),
  A("acc_halo", "鑽石光環", "halo", 400, 7), A("acc_crn", "皇冠", "crown", 800, 11)
];
const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const look = e => ({ skin: byId[e.skin] || byId.skin_1, hair: byId[e.hair] || null, outfit: byId[e.outfit] || byId.outfit_tee, acc: byId[e.accessory] || null });

/* ═════════ 狀態 ═════════ */
let db, toast, esc, run;
let user = null, admin = false, state = null, rank = 0, rewards = [], myReqs = [];
let tab = "style", slotTab = "hair", raf = 0, lastFrame = 0, saveT = null, dirty = false, pend = { coins: 0, earn: 0 }, bubbleT = null;
let lastTick = 0, acc = 0;
const T0 = Date.now();
const $ = id => document.getElementById(id);
const dstr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => dstr(new Date());
const secs = t => (t && typeof t.seconds === "number" ? t.seconds : 0);
const defaults = () => ({
  coins: 0, totalEarned: 0, streak: 0, lastLogin: "", rankClaimed: 0,
  owned: ITEMS.filter(i => i.price === 0 && !i.minRank).map(i => i.id),
  equipped: { skin: "skin_1", hair: "hair_sb", outfit: "outfit_tee", accessory: "" },
  lessonAwarded: {}, noteAwarded: {}, day: { d: "", lessons: 0, notes: 0, listenCoins: 0 }
});
export function init(o) { ({ db, toast, esc, run } = o); }
export function reset() { cancelAnimationFrame(raf); user = null; admin = false; state = null; rank = 0; rewards = []; myReqs = []; pend = { coins: 0, earn: 0 }; dirty = false; }
const ensureDay = () => { if (state.day?.d !== today()) { state.day = { d: today(), lessons: 0, notes: 0, listenCoins: 0 }; dirty = true; } };

/* ═════════ 讀取／存檔 ═════════ */
export async function load(u, isAdm) {
  await flush();
  user = u; admin = isAdm;
  const [s, r, rw, rq] = await Promise.all([
    getDoc(doc(db, "users", u.uid, "game", "state")),
    getDoc(doc(db, "memberRanks", u.uid)).catch(() => null),
    getDocs(collection(db, "gameRewards")).catch(() => null),
    getDocs(query(collection(db, "rewardRequests"), where("uid", "==", u.uid))).catch(() => null)
  ]);
  const d = defaults(), sv = s.exists() ? s.data() : {};
  state = { ...d, ...sv, equipped: { ...d.equipped, ...(sv.equipped || {}) }, owned: [...new Set([...d.owned, ...(sv.owned || [])])], lessonAwarded: sv.lessonAwarded || {}, noteAwarded: sv.noteAwarded || {}, day: sv.day || d.day };
  rank = Math.max(0, Math.min(RANKS.length - 1, (r?.exists() ? r.data().rank : 0) | 0));
  rewards = rw ? rw.docs.map(x => ({ id: x.id, ...x.data() })).filter(x => x.active !== false).sort((a, b) => (a.cost || 0) - (b.cost || 0)) : [];
  myReqs = rq ? rq.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => secs(b.requestedAt) - secs(a.requestedAt)) : [];
  ensureDay(); dailyLogin(); rankBonus();
  if (dirty) schedule();
  paintHud(); if (!$("view-game")?.classList.contains("hidden")) paintPanel();
}
const schedule = () => { clearTimeout(saveT); saveT = setTimeout(flush, 1500); };
export async function flush() {
  clearTimeout(saveT);
  if (!state || !dirty || !user) return;
  const { coins, totalEarned, ...rest } = state, p = pend;
  pend = { coins: 0, earn: 0 }; dirty = false;
  try { await setDoc(doc(db, "users", user.uid, "game", "state"), { ...rest, coins: increment(p.coins), totalEarned: increment(p.earn), updatedAt: serverTimestamp() }, { merge: true }); }
  catch (e) { console.error("遊戲存檔失敗", e); pend.coins += p.coins; pend.earn += p.earn; dirty = true; }
}

/* ═════════ 賺 coin ═════════ */
function award(n, why) {
  if (!state || n <= 0) return;
  state.coins += n; state.totalEarned += n; pend.coins += n; pend.earn += n; dirty = true; schedule();
  toast(`+${n} coin　${why}`); popup(n); paintHud();
}
function dailyLogin() {
  const d = today(); if (state.lastLogin === d) return;
  state.streak = state.lastLogin === dstr(new Date(Date.now() - 864e5)) ? (state.streak || 0) + 1 : 1;
  state.lastLogin = d; dirty = true;
  award(10 + Math.min(state.streak - 1, 6) * 5, `每日登入（連續 ${state.streak} 天）`);
}
function rankBonus() {
  if (rank <= (state.rankClaimed || 0)) return;
  let sum = 0; for (let r = (state.rankClaimed || 0) + 1; r <= rank; r++) sum += 100 * r;
  state.rankClaimed = rank; dirty = true;
  award(sum, `晉升「${RANKS[rank]}」！場景升級為「${SCENES[sceneOf(rank)].name}」`);
}
export function onLessonComplete(id) {
  if (!state || !id || state.lessonAwarded[id]) return;
  state.lessonAwarded[id] = true; ensureDay(); state.day.lessons++; dirty = true;
  award(50, "完成學習單元");
}
export function onNote(id, content) {
  if (!state || !id || state.noteAwarded[id] || String(content || "").trim().length < 10) return;
  state.noteAwarded[id] = true; ensureDay(); state.day.notes++; dirty = true;
  award(5, "寫下學習筆記");
}
// 每播放 60 秒 +1 coin，每天最多 30
export function listenTick() {
  if (!state) return;
  const now = Date.now(), dt = lastTick ? (now - lastTick) / 1000 : 0; lastTick = now;
  if (dt <= 0 || dt > 2) return;
  acc += dt;
  if (acc < 60) return;
  ensureDay();
  const n = Math.min(Math.floor(acc / 60), 30 - state.day.listenCoins); acc = acc % 60;
  if (n <= 0) return;
  state.day.listenCoins += n; dirty = true;
  award(n, "專心收聽");
}

/* ═════════ 像素繪圖 ═════════ */
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function skyline(g, x, y, w, h, t, night) {
  const hs = [14, 22, 10, 26, 18, 12, 24, 16, 20, 11, 15];
  for (let i = 0, bx = x; bx < x + w; i++, bx += 7) {
    const bh = Math.min(h - 2, hs[i % hs.length] + (i % 3) * 2);
    rect(g, night ? "#18223d" : "#6f8fb5", bx, y + h - bh, 6, bh);
    for (let wy = y + h - bh + 2; wy < y + h - 2; wy += 4)
      if (night ? (i * 7 + wy + Math.floor(t / 1500)) % 5 < 2 : (i + wy) % 3 === 0) { rect(g, night ? "#ffd86b" : "#bcd3ee", bx + 1, wy, 1, 2); rect(g, night ? "#ffd86b" : "#bcd3ee", bx + 4, wy, 1, 2); }
  }
}
function drawBack(g, lv, t, rk) {
  const Sc = SCENES[lv], R = (c, x, y, w, h) => rect(g, c, x, y, w, h);
  R(Sc.wall, 0, 0, 160, 62);
  for (let x = 0; x < 160; x += 16) R(Sc.wall2, x, 0, 1, 62);
  R(Sc.floor, 0, 62, 160, 34);
  for (let y = 62, r = 0; y < 96; y += 8, r++) for (let x = (r % 2) * 8; x < 160; x += 16) R(Sc.floor2, x, y, 8, 8);
  R(Sc.accent, 0, 60, 160, 2);
  const win = (x, y, w, h, night) => {
    R("#fff", x - 2, y - 2, w + 4, h + 4);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    R(night ? "#0b1330" : "#8ed0f5", x, y, w, h);
    if (night) { for (let i = 0; i < 14; i++) if ((i * 37 + Math.floor(t / 700)) % 4) R("#fff", x + (i * 53) % w, y + (i * 29) % (h / 2), 1, 1); }
    else { const cx = x + ((t / 250 + 30) % (w + 20)) - 10; R("#fff", cx, y + 6, 10, 3); R("#fff", cx + 2, y + 4, 6, 2); }
    skyline(g, x, y, w, h, t, night); g.restore(); R("#fff", x + w / 2, y, 1, h);
  };
  if (lv === 0) {
    R("#7f8b9c", 0, 14, 160, 46); R("#6c7889", 0, 14, 160, 2);
    [["#ffd86b", 14, 22], ["#ff9eb5", 30, 30], ["#9ee6ff", 120, 24], ["#b8f2b0", 136, 32]].forEach(([c, x, y]) => { R(c, x, y, 8, 8); R("#0003", x + 1, y + 3, 6, 1); });
  } else if (lv === 1) { win(14, 12, 30, 26, false); R("#fff", 58, 16, 18, 13); R(Sc.accent, 60, 18, 14, 9); }
  else if (lv === 2) { win(8, 10, 76, 36, false); R("#5aa0e0", 30, 72, 100, 20); }
  else if (lv === 3) { win(8, 10, 34, 36, false); win(48, 10, 34, 36, false); R("#8a5a3a", 30, 72, 100, 20); }
  else if (lv === 4) { win(8, 10, 76, 38, true); }
  else if (lv === 5) { win(6, 8, 148, 42, false); for (let x = 4; x < 160; x += 22) { R("#3a9e4d", x, 52, 10, 8); R("#2f8a42", x + 2, 50, 6, 4); } }
  else {
    R("#c0283e", 20, 66, 120, 30); R(Sc.accent, 20, 66, 120, 1);
    R("#a3162f", 6, 6, 30, 54); R("#a3162f", 124, 6, 30, 54); R(Sc.accent, 6, 6, 30, 2); R(Sc.accent, 124, 6, 30, 2);
    R(Sc.accent, 72, 0, 16, 2); R(Sc.accent, 78, 2, 4, 8); for (let i = 0; i < 5; i++) R(Math.floor(t / 400 + i) % 3 ? "#fff3b0" : Sc.accent, 70 + i * 4, 10, 2, 3);
    R(Sc.accent, 74, 16, 12, 5); R(Sc.accent, 74, 12, 2, 4); R(Sc.accent, 78, 11, 2, 5); R(Sc.accent, 84, 12, 2, 4);
  }
  if (lv > 0) { R("#6b4a35", 92, 36, 56, 2); for (let i = 0; i < Math.min(rk, 12); i++) { R("#f4c542", 94 + i * 4, 32, 3, 4); R("#a8801f", 94 + i * 4, 35, 3, 1); } }
}
function drawFront(g, lv, t) {
  const Sc = SCENES[lv], R = (c, x, y, w, h) => rect(g, c, x, y, w, h);
  R(Sc.desk, 30, 66, 100, 4); R(Sc.deskD, 32, 70, 96, 3); R(Sc.deskD, 34, 73, 4, 20); R(Sc.deskD, 122, 73, 4, 20);
  if (lv === 6) R(Sc.accent, 30, 66, 100, 1);
  R("#2b3345", 58, 65, 20, 1);
  R("#555d6e", 104, 58, 4, 8); R("#2a2f3c", 93, 39, 26, 20); R("#111826", 95, 41, 22, 16);
  const cl = ["#7fe3a8", "#7fb8ff", "#ffd86b"];
  for (let i = 0; i < 5; i++) R(cl[(i + Math.floor(t / 800)) % 3], 97, 43 + i * 3, 4 + ((i * 7 + Math.floor(t / 400)) % 12), 1);
  R("#fff", 42, 60, 5, 6); R("#c9a45e", 47, 61, 2, 3); R("#ffffff90", 43, 57 - (Math.floor(t / 300) % 3), 1, 2);
  R("#b5651d", 134, 52, 9, 10); R("#3a9e4d", 132, 38, 13, 14); R("#2f8a42", 135, 34, 7, 8);
  if (lv === 4) { R("#4a5a7a", 126, 48, 30, 14); R("#3a4560", 126, 44, 30, 6); R("#7fd3ff", 126, 60, 30, 1); }
}
function drawChar(g, cx, y, L, t) {
  const R = (c, x, yy, w, h) => rect(g, c, x, yy, w, h);
  const skin = L.skin.color, hc = L.hair?.color || "#000", st = L.hair?.style, o = L.outfit, acc = L.acc?.kind;
  const bob = Math.sin(t / 600) > 0.7 ? 1 : 0; y += bob;
  if (st === "long") R(hc, cx - 6, y, 12, 17); if (st === "bob") R(hc, cx - 6, y, 12, 11); if (st === "bun") R(hc, cx - 3, y - 4, 6, 4);
  R(skin, cx - 5, y, 10, 9); R(skin, cx - 6, y + 4, 1, 2); R(skin, cx + 5, y + 4, 1, 2); R(skin, cx - 1, y + 9, 2, 1);
  if (st === "short" || st === "bun" || st === "bob" || st === "long") { R(hc, cx - 5, y - 1, 10, 3); R(hc, cx - 5, y + 2, 1, 3); R(hc, cx + 4, y + 2, 1, 3); }
  if (st === "spiky") { R(hc, cx - 5, y - 1, 10, 2); R(hc, cx - 4, y - 3, 2, 2); R(hc, cx - 1, y - 4, 2, 3); R(hc, cx + 2, y - 3, 2, 2); }
  if (st === "curly") { R(hc, cx - 6, y - 2, 12, 4); R(hc, cx - 6, y + 2, 2, 4); R(hc, cx + 4, y + 2, 2, 4); }
  if (st === "mohawk") { R(hc, cx - 1, y - 4, 2, 5); R(hc, cx - 5, y, 10, 1); }
  if (t % 3200 < 130) { R("#2b2b2b", cx - 3, y + 5, 2, 1); R("#2b2b2b", cx + 1, y + 5, 2, 1); } else { R("#2b2b2b", cx - 3, y + 4, 1, 2); R("#2b2b2b", cx + 2, y + 4, 1, 2); }
  R("#f19a9a80", cx - 4, y + 6, 2, 1); R("#f19a9a80", cx + 2, y + 6, 2, 1); R("#b05555", cx - 1, y + 7, 2, 1);
  const by = y + 10, c1 = o.color, c2 = o.color2;
  R(c1, cx - 7, by, 14, 11); R(c1, cx - 9, by + 1, 2, 7); R(c1, cx + 7, by + 1, 2, 7);
  if (o.kind === "hoodie") { R(c2, cx - 4, by, 8, 2); R(c2, cx - 4, by + 7, 8, 3); }
  if (o.kind === "shirt") { R("#fff", cx - 2, by, 4, 2); R(c2, cx - 1, by + 2, 1, 9); }
  if (o.kind === "suit") { R("#fff", cx - 2, by, 4, 7); R(c2, cx - 1, by + 1, 2, 6); R(c1, cx - 3, by, 1, 5); R(c1, cx + 2, by, 1, 5); }
  if (o.kind === "dress") { R(c2, cx - 7, by + 6, 14, 1); R(c2, cx - 2, by, 4, 1); }
  if (o.kind === "hanbok") { R(c2, cx - 1, by + 1, 2, 5); R(c2, cx - 4, by, 1, 4); R("#fff", cx - 3, by, 6, 1); }
  if (o.kind === "lab") { R(c2, cx - 2, by, 4, 4); R("#e5e5e5", cx - 1, by + 4, 1, 7); }
  if (o.kind === "robe") { R(c2, cx - 7, by, 3, 11); R(c2, cx + 4, by, 3, 11); R("#fff", cx - 2, by, 4, 2); }
  const hy = by + 8 + (t % 400 < 200 ? 0 : 1), hy2 = by + 8 + (t % 400 < 200 ? 1 : 0);
  R(skin, cx - 8, hy, 3, 2); R(skin, cx + 5, hy2, 3, 2);
  if (acc === "glasses") { for (const dx of [-4, 1]) { R("#222", cx + dx, y + 3, 4, 1); R("#222", cx + dx, y + 6, 4, 1); R("#222", cx + dx, y + 3, 1, 4); R("#222", cx + dx + 3, y + 3, 1, 4); } R("#222", cx, y + 4, 1, 1); }
  if (acc === "phones") { R("#333", cx - 6, y - 2, 12, 1); R("#333", cx - 7, y, 1, 7); R("#333", cx + 6, y, 1, 7); R("#e44", cx - 7, y + 3, 2, 4); R("#e44", cx + 5, y + 3, 2, 4); }
  if (acc === "cap") { R("#e33", cx - 6, y - 3, 12, 4); R("#b22", cx - 7, y + 1, 9, 1); }
  if (acc === "bow") { R("#f6a", cx + 2, y - 2, 5, 3); R("#d48", cx + 4, y - 1, 1, 1); }
  if (acc === "badge") { R("#f4c542", cx + 3, by + 2, 3, 3); R("#a8801f", cx + 4, by + 3, 1, 1); }
  if (acc === "halo") { R("#8ef0ff", cx - 4, y - 6, 8, 1); R("#8ef0ff", cx - 5, y - 5, 1, 1); R("#8ef0ff", cx + 4, y - 5, 1, 1); }
  if (acc === "crown") { R("#f4c542", cx - 5, y - 4, 10, 3); R("#f4c542", cx - 5, y - 6, 2, 2); R("#f4c542", cx - 1, y - 7, 2, 3); R("#f4c542", cx + 3, y - 6, 2, 2); R("#d33", cx - 1, y - 3, 2, 1); }
}

/* ═════════ 畫面 ═════════ */
function paintHud() {
  if (!state || !$("gCoins")) return;
  $("gCoins").textContent = state.coins.toLocaleString();
  const nxt = RANKS[rank + 1];
  $("gRank").textContent = `${RANKS[rank]}｜${SCENES[sceneOf(rank)].name}`;
  $("gStreak").textContent = state.streak ? `連續登入 ${state.streak} 天` : "";
  $("gRankBar").style.width = Math.round(rank / (RANKS.length - 1) * 100) + "%";
  $("gNext").textContent = nxt ? `下一個獎銜：${nxt}` : "已達最高獎銜";
}
function popup(n) {
  const st = document.querySelector(".game-stage"); if (!st || $("view-game").classList.contains("hidden")) return;
  const s = document.createElement("span"); s.className = "coin-pop"; s.textContent = "+" + n; st.appendChild(s); setTimeout(() => s.remove(), 1400);
}
function startLoop() {
  cancelAnimationFrame(raf);
  const c = $("gCanvas"); if (!c || !state) return;
  const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  c.onclick = () => { const b = $("gBubble"); b.textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)]; b.classList.remove("hidden"); clearTimeout(bubbleT); bubbleT = setTimeout(() => b.classList.add("hidden"), 2600); };
  const frame = now => {
    const v = $("view-game"); if (!v || v.classList.contains("hidden") || !state) return;
    raf = requestAnimationFrame(frame);
    if (now - lastFrame < 66) return; lastFrame = now;
    const t = Date.now() - T0, lv = sceneOf(rank);
    drawBack(g, lv, t, rank);
    rect(g, "#2f3646", 59, 52, 18, 16);
    drawChar(g, 68, 46, look(state.equipped), t);
    drawFront(g, lv, t);
  };
  raf = requestAnimationFrame(frame);
}
export function render() {
  if (!$("view-game")) return;
  if (!state) { $("gPanel").innerHTML = "<div class='empty-state'>遊戲資料尚未載入。請確認 Firestore Rules 已更新後，按右上角 ↻ 重新整理。</div>"; return; }
  paintHud(); paintPanel(); startLoop();
}
function paintPanel() {
  const root = $("gPanel"); if (!root || !state) return;
  const tabs = [["style", "造型商店"], ["reward", "獎勵兌換"], ["task", "任務與獎銜"]];
  root.innerHTML = `<div class="g-tabs">${tabs.map(([k, n]) => `<button class="g-tab${tab === k ? " active" : ""}" data-gtab="${k}">${n}</button>`).join("")}</div><div id="gBody"></div>`;
  root.querySelectorAll("[data-gtab]").forEach(b => b.onclick = () => { tab = b.dataset.gtab; paintPanel(); });
  if (tab === "style") paintStyle(); else if (tab === "reward") paintRewards(); else paintTasks();
}
function paintStyle() {
  const slots = [["hair", "髮型"], ["outfit", "服裝"], ["accessory", "配飾"], ["skin", "膚色"]];
  const list = ITEMS.filter(i => i.slot === slotTab).sort((a, b) => (a.minRank || 0) - (b.minRank || 0) || a.price - b.price);
  $("gBody").innerHTML = `<div class="g-slots">${slots.map(([k, n]) => `<button class="g-slot${slotTab === k ? " active" : ""}" data-slot="${k}">${n}</button>`).join("")}</div><div class="g-grid">${list.map(it => {
    const own = state.owned.includes(it.id), on = state.equipped[it.slot] === it.id, locked = !own && it.minRank > rank;
    const sub = on ? "穿戴中" : own ? "已擁有" : locked ? "需「" + RANKS[it.minRank] + "」" : it.price + " coin";
    return `<button class="g-item${on ? " on" : ""}${locked ? " locked" : ""}" data-item="${it.id}"><canvas data-prev="${it.id}" width="40" height="44"></canvas><b>${esc(it.name)}</b><small>${esc(sub)}</small></button>`;
  }).join("")}</div>`;
  $("gBody").querySelectorAll("[data-slot]").forEach(b => b.onclick = () => { slotTab = b.dataset.slot; paintStyle(); });
  $("gBody").querySelectorAll("canvas[data-prev]").forEach(cv => {
    const it = byId[cv.dataset.prev], g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
    rect(g, "#dfe7f1", 0, 0, 40, 44);
    const L = look({ ...state.equipped, [it.slot]: it.id });
    drawChar(g, 20, 14, L, 0);
  });
  $("gBody").querySelectorAll("[data-item]").forEach(b => b.onclick = () => pick(byId[b.dataset.item]));
}
function pick(it) {
  const eq = state.equipped;
  if (state.owned.includes(it.id)) {
    if (eq[it.slot] === it.id) { if (it.slot === "hair" || it.slot === "accessory") eq[it.slot] = ""; }
    else eq[it.slot] = it.id;
    dirty = true; schedule(); paintStyle(); return;
  }
  if (it.minRank > rank) { toast(`需要達成「${RANKS[it.minRank]}」獎銜才能購買`); return; }
  if (state.coins < it.price) { toast(`coin 不足，還差 ${it.price - state.coins}`); return; }
  if (!confirm(`用 ${it.price} coin 購買「${it.name}」？`)) return;
  state.coins -= it.price; pend.coins -= it.price; state.owned.push(it.id); eq[it.slot] = it.id; dirty = true; schedule();
  paintHud(); paintStyle(); toast("購買成功，已穿上！");
}
const STATUS = { fulfilled: "已兌換", rejected: "已退回（coin 已退還）", pending: "處理中" };

/* ═════════ 獎勵兌換：兌換即扣 coin、自動發放（單一批次寫入，同成同敗）═════════ */
function paintRewards() {
  $("gBody").innerHTML = `<p class="form-hint">兌換後立即扣除 coin 並自動發放，兌換紀錄可在下方查看。</p><div class="g-rewards">${rewards.map(r => {
    const lock = rank < (r.rankRequired || 0), short = state.coins < (r.cost || 0);
    return `<div class="g-reward"><div><b>${esc(r.title)}</b><small>${esc(r.description || "")}</small><small class="g-cost">${r.cost || 0} coin${r.rankRequired ? "｜需「" + esc(RANKS[r.rankRequired]) + "」" : ""}</small></div><button class="btn btn-primary btn-small" data-redeem="${esc(r.id)}" ${lock || short ? "disabled" : ""}>${lock ? "未達獎銜" : short ? "coin 不足" : "兌換"}</button></div>`;
  }).join("") || "<div class='empty-state'>管理員尚未上架任何獎勵。</div>"}</div>
  <p class="eyebrow" style="margin:18px 0 6px">我的兌換紀錄</p>${myReqs.map(r => `<div class="member-row"><div><b>${esc(r.title)}</b><small>${r.cost} coin · ${secs(r.requestedAt) ? new Date(secs(r.requestedAt) * 1000).toLocaleDateString() : ""}</small></div><span class="status-pill ${r.status === "fulfilled" ? "done" : r.status === "pending" ? "started" : ""}">${STATUS[r.status] || r.status}</span></div>`).join("") || "<div class='empty-state'>尚無兌換紀錄。</div>"}`;
  $("gBody").querySelectorAll("[data-redeem]").forEach(b => b.onclick = () => redeem(rewards.find(x => x.id === b.dataset.redeem)));
}
let redeeming = false;
async function redeem(r) {
  if (!r || redeeming || rank < (r.rankRequired || 0)) return;
  const cost = Math.max(0, Number(r.cost) | 0);
  if (!confirm(`用 ${cost} coin 兌換「${r.title}」？\n兌換後立即扣除 coin，並自動發放。`)) return;
  redeeming = true;
  try {
    await flush(); // 先把尚未存檔的 coin 寫進雲端，確保餘額是最新的
    const sv = await getDoc(doc(db, "users", user.uid, "game", "state")), have = sv.exists() ? sv.data().coins || 0 : 0;
    if (have < cost) { state.coins = have; paintHud(); toast("coin 不足"); paintPanel(); return; }
    const ok = await run(async () => {
      const reqRef = doc(collection(db, "rewardRequests"));
      const req = { uid: user.uid, email: user.email, name: user.displayName || "", rewardId: r.id, title: r.title, cost, status: "fulfilled", requestedAt: serverTimestamp() };
      const batch = writeBatch(db); // 扣 coin 與建立兌換紀錄在同一個批次：不會只扣不發，也不會只發不扣
      batch.set(doc(db, "users", user.uid, "game", "state"), { coins: increment(-cost), updatedAt: serverTimestamp() }, { merge: true });
      batch.set(reqRef, req);
      await batch.commit();
      state.coins = have - cost;
      myReqs.unshift({ id: reqRef.id, ...req, requestedAt: { seconds: Math.floor(Date.now() / 1000) } });
    }, `兌換成功！「${r.title}」已自動發放`);
    if (ok) { paintHud(); paintPanel(); }
  } finally { redeeming = false; }
}
function paintTasks() {
  ensureDay();
  const d = state.day, row = (ok, t, s) => `<div class="g-task${ok ? " ok" : ""}"><span>${ok ? "✓" : "○"}</span><div><b>${t}</b><small>${s}</small></div></div>`;
  $("gBody").innerHTML = `<div class="g-tasks">
    ${row(state.lastLogin === today(), "每日登入", `+10～40 coin，連續天數越多越多（目前 ${state.streak || 0} 天）`)}
    ${row(d.lessons > 0, "完成學習單元", `每個單元首次完成 +50 coin（今天完成 ${d.lessons} 個）`)}
    ${row(d.notes > 0, "寫學習筆記", `每個單元首次寫 10 字以上筆記 +5 coin（今天 ${d.notes} 則）`)}
    ${row(d.listenCoins >= 30, "專心收聽", `每播放 60 秒 +1 coin，每天最多 30（今天 ${d.listenCoins}/30）`)}
  </div>
  <p class="eyebrow" style="margin:18px 0 6px">獎銜與場景</p><div class="g-ladder">${RANKS.map((n, i) => `<div class="g-rung${i === rank ? " now" : i < rank ? " past" : ""}"><span>${i <= rank ? "★" : "☆"}</span><b>${esc(n)}</b><small>${i === 0 || (i - 1) % 2 === 0 ? esc(SCENES[sceneOf(i)].name) : ""}${i ? "｜晉升獎勵 " + 100 * i + " coin" : ""}</small></div>`).join("")}</div>
  <p class="form-hint">獎銜由管理員依實際達成狀況設定，設定後重新整理（↻）即會升級場景並發放晉升 coin。</p>`;
}

/* ═════════ 管理員：獎勵、兌換紀錄、學員獎銜 ═════════ */
export async function renderAdmin() {
  const box = $("gameAdminBody"); if (!box || !admin) return;
  box.innerHTML = "<div class='empty-state'>載入中…</div>";
  try {
    const [us, rk, rw, rq] = await Promise.all([getDocs(collection(db, "users")), getDocs(collection(db, "memberRanks")), getDocs(collection(db, "gameRewards")), getDocs(collection(db, "rewardRequests"))]);
    const ranks = {}; rk.forEach(d => ranks[d.id] = d.data().rank | 0);
    const users = us.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email)));
    const rws = rw.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.cost || 0) - (b.cost || 0));
    const reqs = rq.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => secs(b.requestedAt) - secs(a.requestedAt));
    const recent = reqs.slice(0, 50);
    const when = t => secs(t) ? new Date(secs(t) * 1000).toLocaleString("zh-TW", { hour12: false }) : "";
    const rankOpts = sel => RANKS.map((n, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(n)}</option>`).join("");
    box.innerHTML = `
    <div class="panel"><div class="panel-heading"><h3>兌換紀錄</h3><span class="new-badge">共 ${reqs.length} 筆</span></div><p class="form-hint">學員兌換後系統已自動扣除 coin 並標記為已兌換，這裡僅供你依紀錄實際寄送／提供獎勵。若需取消，可按「退回並退 coin」。</p>${recent.map(r => `<div class="member-row"><div><b>${esc(r.name || "學員")}　→　${esc(r.title)}</b><small>${esc(r.email || "")} · ${r.cost} coin · ${esc(when(r.requestedAt))}</small></div><div class="admin-actions"><span class="status-pill ${r.status === "fulfilled" ? "done" : ""}">${STATUS[r.status] || r.status}</span>${r.status === "fulfilled" ? `<button class="mini-btn danger" data-rej="${esc(r.id)}">退回並退 coin</button>` : ""}</div></div>`).join("") || "<div class='empty-state'>目前沒有兌換紀錄。</div>"}</div>
    <div class="admin-columns"><div class="panel"><h3>新增獎勵</h3><form id="rwForm" class="form-stack"><label>獎勵名稱<input id="rwTitle" required placeholder="例如：精美筆記本"></label><label>說明<input id="rwDesc" placeholder="選填"></label><label>所需 coin<input id="rwCost" type="number" min="0" required value="500"></label><label>需達成獎銜<select id="rwRank">${rankOpts(0)}</select></label><button class="btn btn-primary">新增獎勵</button></form></div>
    <div class="panel"><h3>獎勵清單</h3>${rws.map(r => `<div class="admin-item"><div><b>${esc(r.title)}</b><small>${r.cost} coin${r.rankRequired ? "｜需「" + esc(RANKS[r.rankRequired]) + "」" : ""}｜${r.active === false ? "已下架" : "上架中"}</small></div><div class="admin-actions"><button class="mini-btn" data-rwtoggle="${esc(r.id)}" data-on="${r.active === false ? 1 : 0}">${r.active === false ? "上架" : "下架"}</button><button class="mini-btn danger" data-rwdel="${esc(r.id)}">刪除</button></div></div>`).join("") || "<div class='empty-state'>尚未建立獎勵。</div>"}</div></div>
    <div class="panel"><h3>學員獎銜</h3><p class="form-hint">選擇後立即儲存。學員重新整理後，場景會升級並獲得晉升 coin（每個獎銜只發一次）。</p>${users.map(u => `<div class="member-row"><div><b>${esc(u.name || "未提供名稱")}</b><small>${esc(u.email || "")}</small></div><select class="g-rank-sel" data-rankuid="${esc(u.id)}" data-email="${esc(u.email || "")}" data-name="${esc(u.name || "")}">${rankOpts(ranks[u.id] | 0)}</select></div>`).join("") || "<div class='empty-state'>還沒有學員。</div>"}</div>`;
    const again = () => renderAdmin();
    box.querySelectorAll("[data-rej]").forEach(b => b.onclick = async () => {
      const r = reqs.find(x => x.id === b.dataset.rej); if (!r || r.status !== "fulfilled" || !confirm(`退回「${r.title}」並退還 ${r.cost} coin 給 ${r.name || r.email}？`)) return;
      await run(async () => {
        const batch = writeBatch(db); // 退 coin 與改狀態同成同敗，避免重複退款
        batch.set(doc(db, "users", r.uid, "game", "state"), { coins: increment(r.cost) }, { merge: true });
        batch.update(doc(db, "rewardRequests", r.id), { status: "rejected", rejectedAt: serverTimestamp() });
        await batch.commit(); await again();
      }, "已退回並退還 coin");
    });
    box.querySelector("#rwForm").onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      await run(async () => { await addDoc(collection(db, "gameRewards"), { title: $("rwTitle").value.trim(), description: $("rwDesc").value.trim(), cost: Math.max(0, Number($("rwCost").value) | 0), rankRequired: Number($("rwRank").value) | 0, active: true, createdAt: serverTimestamp() }); f.reset(); await again(); }, "獎勵已新增");
    };
    box.querySelectorAll("[data-rwtoggle]").forEach(b => b.onclick = () => run(async () => { await updateDoc(doc(db, "gameRewards", b.dataset.rwtoggle), { active: b.dataset.on === "1" }); await again(); }, "已更新"));
    box.querySelectorAll("[data-rwdel]").forEach(b => b.onclick = async () => { if (!confirm("確定刪除這個獎勵？")) return; await run(async () => { await deleteDoc(doc(db, "gameRewards", b.dataset.rwdel)); await again(); }, "獎勵已刪除"); });
    box.querySelectorAll("[data-rankuid]").forEach(s => s.onchange = () => run(() => setDoc(doc(db, "memberRanks", s.dataset.rankuid), { rank: Number(s.value) | 0, email: s.dataset.email, name: s.dataset.name, updatedAt: serverTimestamp() }), `已設定為「${RANKS[Number(s.value)]}」`));
  } catch (e) { console.error(e); box.innerHTML = "<div class='empty-state'>讀取失敗：" + esc(e.code || e.message) + "（請確認 Firestore Rules 已加入遊戲相關規則）</div>"; }
}
