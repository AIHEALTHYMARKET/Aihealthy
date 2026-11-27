/* ═════════ 連續大地圖：可 360° 旋轉視角、房間之間直接走過去 ═════════
   地圖是一整塊平面（480×440）：上排 廁所｜泡茶間｜會議室，中排 健身房｜辦公室｜圖書室，下排整片農場。
   房間之間有門洞相通；點地面會自動找路走過去；左右拖曳畫面（或按 ⟲ ⟳）可繞著角色旋轉 360°。 */
export const W = 144, H = 240;
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

/* ───────── 角色（腳底座標 fy；走路時換腳、可左右翻面）───────── */
export function drawChar(g, cx, fy, L, t, walk = false, face = 1) {
  const R = (c, x, y, w, h) => rect(g, c, x, y, w, h);
  const ph = walk ? Math.floor(t / 130) % 2 : 0;
  R("#0000003a", cx - 6, fy - 1, 12, 2);
  g.save(); if (face < 0) { g.translate(cx, 0); g.scale(-1, 1); g.translate(-cx, 0); }
  const y = fy - 27 + (walk ? ph : (Math.sin(t / 600) > 0.7 ? 1 : 0));
  const skin = L.skin.color, hc = L.hair?.color || "#000", st = L.hair?.style, o = L.outfit, acc = L.acc?.kind;
  const legC = o.kind === "dress" ? skin : "#2b3345";
  R(legC, cx - 5, fy - 6, 3, walk && ph ? 4 : 5); R(legC, cx + 2, fy - 6, 3, walk && !ph ? 4 : 5);
  R("#1a1f2b", cx - 5, fy - 1 - (walk && ph ? 1 : 0), 4, 1); R("#1a1f2b", cx + 2, fy - 1 - (walk && !ph ? 1 : 0), 4, 1);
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
  const hy = by + 8 + (walk ? ph : 0), hy2 = by + 8 + (walk ? 1 - ph : 0);
  R(skin, cx - 8, hy, 3, 2); R(skin, cx + 5, hy2, 3, 2);
  if (acc === "glasses") { for (const dx of [-4, 1]) { R("#222", cx + dx, y + 3, 4, 1); R("#222", cx + dx, y + 6, 4, 1); R("#222", cx + dx, y + 3, 1, 4); R("#222", cx + dx + 3, y + 3, 1, 4); } R("#222", cx, y + 4, 1, 1); }
  if (acc === "phones") { R("#333", cx - 6, y - 2, 12, 1); R("#333", cx - 7, y, 1, 7); R("#333", cx + 6, y, 1, 7); R("#e44", cx - 7, y + 3, 2, 4); R("#e44", cx + 5, y + 3, 2, 4); }
  if (acc === "cap") { R("#e33", cx - 6, y - 3, 12, 4); R("#b22", cx - 7, y + 1, 9, 1); }
  if (acc === "bow") { R("#f6a", cx + 2, y - 2, 5, 3); R("#d48", cx + 4, y - 1, 1, 1); }
  if (acc === "badge") { R("#f4c542", cx + 3, by + 2, 3, 3); R("#a8801f", cx + 4, by + 3, 1, 1); }
  if (acc === "halo") { R("#8ef0ff", cx - 4, y - 6, 8, 1); R("#8ef0ff", cx - 5, y - 5, 1, 1); R("#8ef0ff", cx + 4, y - 5, 1, 1); }
  if (acc === "crown") { R("#f4c542", cx - 5, y - 4, 10, 3); R("#f4c542", cx - 5, y - 6, 2, 2); R("#f4c542", cx - 1, y - 7, 2, 3); R("#f4c542", cx + 3, y - 6, 2, 2); R("#d33", cx - 1, y - 3, 2, 1); }
  g.restore();
}

/* ───────── 物品圖（直立 billboard：b＝[x,y,w,h] 圖的範圍，圖的底部中央對齊地面位置）───────── */
const BOOKS = ["#c33", "#3a6fd0", "#e8c15a", "#3a9e4d", "#8a4fc3"];
const ART = {
  board: { b: [22, 36, 24, 22], draw: g => { rect(g, "#9aa3b0", 21, 35, 26, 24); rect(g, "#fff", 22, 36, 24, 22); rect(g, "#3a6fd0", 25, 40, 12, 1); rect(g, "#c33", 25, 44, 16, 1); rect(g, "#3a9e4d", 25, 48, 9, 1); } },
  shelf: { b: [52, 32, 22, 37], draw: g => { rect(g, "#5a3a22", 52, 32, 22, 37); for (let r = 0; r < 4; r++) { rect(g, "#3a2616", 53, 41 + r * 8, 20, 1); for (let i = 0; i < 5; i++) rect(g, BOOKS[(r * 2 + i) % 5], 54 + i * 4, 34 + r * 8 + (i % 2), 3, 7 - (i % 2)); } } },
  pc: { b: [28, 70, 40, 42], draw: (g, t, T) => {
    rect(g, T.desk, 28, 92, 40, 5); rect(g, T.deskD, 30, 97, 36, 12);
    rect(g, "#555d6e", 46, 88, 4, 4); rect(g, "#2a2f3c", 39, 72, 18, 16); rect(g, "#111826", 41, 74, 14, 12);
    const cl = ["#7fe3a8", "#7fb8ff", "#ffd86b"];
    for (let i = 0; i < 4; i++) rect(g, cl[(i + Math.floor(t / 800)) % 3], 42, 76 + i * 3, 3 + ((i * 7 + Math.floor(t / 400)) % 8), 1);
  } },
  notebook: { b: [6, 96, 18, 20], draw: g => { rect(g, "#8f6a42", 7, 106, 16, 3); rect(g, "#6b4426", 9, 109, 2, 7); rect(g, "#6b4426", 19, 109, 2, 7); rect(g, "#c9a45e", 10, 101, 9, 5); rect(g, "#fff", 11, 102, 7, 1); } },
  screen: { b: [16, 14, 64, 34], draw: (g, t) => { rect(g, "#555d6e", 15, 13, 66, 36); rect(g, "#fff", 17, 15, 62, 32); for (let i = 0; i < 6; i++) { const hh = 8 + ((i * 11 + Math.floor(t / 600)) % 20); rect(g, ["#3a6fd0", "#e8c15a", "#3a9e4d"][i % 3], 22 + i * 9, 44 - hh, 6, hh); } } },
  table: { b: [18, 88, 60, 30], draw: g => { for (let i = 0; i < 4; i++) rect(g, "#2b3345", 22 + i * 14, 90, 8, 6); rect(g, "#8a5a3a", 18, 96, 60, 12); rect(g, "#6b4426", 20, 108, 56, 3); for (let i = 0; i < 4; i++) rect(g, "#2b3345", 22 + i * 14, 114, 8, 6); rect(g, "#fff", 44, 99, 8, 5); } },
  treadmill: { b: [10, 78, 30, 38], draw: (g, t) => { rect(g, "#555", 14, 82, 3, 20); rect(g, "#555", 33, 82, 3, 20); rect(g, "#222", 12, 78, 26, 8); rect(g, "#7fe3a8", 14, 80, 10, 4); rect(g, "#222", 12, 100, 26, 10); rect(g, "#444", 14, 102, 22, 6); for (let i = 0; i < 5; i++) rect(g, "#777", 14 + ((i * 5 + Math.floor(t / 150)) % 21), 104, 2, 2); } },
  weights: { b: [56, 88, 30, 28], draw: g => { rect(g, "#444", 56, 102, 30, 3); rect(g, "#444", 58, 105, 3, 10); rect(g, "#444", 82, 105, 3, 10); ["#c33", "#3a6fd0", "#e8c15a", "#3a9e4d", "#c33"].forEach((c, i) => { rect(g, "#999", 60 + i * 5, 96, 4, 1); rect(g, c, 59 + i * 5, 94, 2, 5); rect(g, c, 63 + i * 5, 94, 2, 5); }); } },
  teaset: { b: [26, 90, 44, 28], draw: (g, t) => { rect(g, "#5c3a22", 26, 100, 44, 6); rect(g, "#3b2414", 30, 106, 4, 8); rect(g, "#3b2414", 62, 106, 4, 8); rect(g, "#2f6b5a", 42, 94, 10, 6); rect(g, "#2f6b5a", 52, 96, 3, 2); rect(g, "#f4f4f4", 32, 97, 4, 3); rect(g, "#f4f4f4", 60, 97, 4, 3); rect(g, "#ffffff90", 46, 90 - (Math.floor(t / 300) % 3), 1, 3); } },
  dispenser: { b: [62, 38, 20, 32], draw: g => { rect(g, "#7fc4ff", 66, 38, 12, 12); rect(g, "#cfe3f0", 64, 50, 16, 18); rect(g, "#e44", 67, 54, 3, 2); rect(g, "#3a6fd0", 74, 54, 3, 2); rect(g, "#9aa3b0", 67, 62, 10, 2); } },
  mirror: { b: [24, 16, 32, 46], draw: g => { rect(g, "#8a97a8", 25, 15, 30, 34); rect(g, "#9fd0e8", 27, 17, 26, 30); rect(g, "#ffffff60", 30, 19, 5, 18); rect(g, "#fff", 26, 50, 28, 10); rect(g, "#c8d4dc", 28, 52, 24, 4); rect(g, "#9aa3b0", 39, 46, 2, 5); } },
  rack: { b: [58, 68, 30, 32], draw: g => { rect(g, "#fff", 60, 68, 14, 8); rect(g, "#dfe6ec", 60, 76, 14, 18); rect(g, "#fff", 62, 88, 10, 8); rect(g, "#a77c4a", 78, 84, 9, 14); ["#c33", "#3a6fd0", "#e8c15a"].forEach((c, i) => rect(g, c, 79, 85 + i * 4, 7, 3)); } },
  barn: { b: [50, 24, 40, 40], draw: g => { rect(g, "#7a1f12", 50, 26, 40, 10); rect(g, "#b5331f", 52, 34, 36, 28); rect(g, "#fff", 64, 44, 12, 18); rect(g, "#b5331f", 65, 46, 10, 1); rect(g, "#b5331f", 69, 44, 2, 18); rect(g, "#fff", 66, 36, 8, 5); } },
  garden: { b: [8, 88, 38, 28], draw: g => { rect(g, "#6b4a2a", 8, 92, 38, 24); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { rect(g, "#3a9e4d", 11 + i * 6, 95 + r * 7, 3, 4); if ((i + r) % 3 === 0) rect(g, "#e8523a", 12 + i * 6, 97 + r * 7, 2, 2); } } },
  windmill: { b: [4, 14, 24, 48], draw: (g, t) => { rect(g, "#c9b99a", 12, 56, 8, 4); rect(g, "#e8e0d0", 13, 30, 6, 28); const a = t / 500; for (let k = 0; k < 4; k++) for (let s = 2; s <= 11; s++) rect(g, "#fff", 15 + Math.cos(a + k * Math.PI / 2) * s, 27 + Math.sin(a + k * Math.PI / 2) * s, 2, 2); rect(g, "#555", 15, 26, 3, 3); } }
};

/* ───────── 地圖：房間、牆、門 ─────────
   O(房間, id, 名稱, 類型, 地面位置[x,y], 站立點[x,y], 佔地[寬,深])
   slot＝可分配學習分類；link＝固定連到其他頁面 */
export const ROOMS = [
  { id: "restroom", name: "廁所", x: 0, y: 0, w: 160, h: 140, f: "#e6eef2", f2: "#d6e2e8" },
  { id: "tea", name: "泡茶間", x: 160, y: 0, w: 160, h: 140, f: "#a07a52", f2: "#946d46" },
  { id: "meeting", name: "會議室", x: 320, y: 0, w: 160, h: 140, f: "#6d7a8f", f2: "#64718a" },
  { id: "gym", name: "健身房", x: 0, y: 140, w: 160, h: 140, f: "#3d4656", f2: "#373f4e" },
  { id: "office", name: "辦公室", x: 160, y: 140, w: 160, h: 140, f: null, f2: null },
  { id: "library", name: "圖書室", x: 320, y: 140, w: 160, h: 140, f: "#7a3b3b", f2: "#6e3434" },
  { id: "farm", name: "農場", x: 0, y: 280, w: 480, h: 160, f: "#6dbb5a", f2: "#64b152" }
];
const RN = Object.fromEntries(ROOMS.map(r => [r.id, r.name]));
const O = (room, id, label, kind, foot, stand, fp) => ({ room, id, label, key: room + ":" + id, ...kind, fx: foot[0], fy: foot[1], sx: stand[0], sy: stand[1], fw: fp[0], fh: fp[1] });
const OBJS = [
  O("office", "board", "白板", { slot: 1, fit: "mp3" }, [200, 176], [200, 196], [22, 6]),
  O("office", "pc", "電腦", { slot: 1, fit: "mp3" }, [240, 236], [240, 254], [36, 8]),
  O("meeting", "screen", "投影幕", { slot: 1, fit: "mp3" }, [400, 34], [400, 56], [60, 6]),
  O("meeting", "table", "會議桌", { slot: 1, fit: "mp3" }, [400, 92], [400, 116], [56, 18]),
  O("gym", "treadmill", "跑步機", { slot: 1, fit: "nutrition" }, [40, 200], [40, 224], [28, 16]),
  O("gym", "weights", "啞鈴架", { slot: 1, fit: "nutrition" }, [118, 222], [118, 242], [28, 10]),
  O("tea", "teaset", "茶几", { slot: 1, fit: "nutrition" }, [240, 92], [240, 114], [40, 10]),
  O("tea", "dispenser", "飲水機", { slot: 1, fit: "nutrition" }, [290, 34], [290, 54], [16, 8]),
  O("restroom", "mirror", "洗手台鏡子", { slot: 1, fit: "mp3" }, [40, 30], [40, 52], [28, 6]),
  O("restroom", "rack", "馬桶旁書報架", { slot: 1, fit: "mp3" }, [120, 70], [120, 90], [26, 10]),
  O("farm", "barn", "穀倉", { slot: 1, fit: "nutrition" }, [400, 336], [400, 358], [36, 10]),
  O("farm", "garden", "菜園", { slot: 1, fit: "nutrition" }, [80, 396], [80, 420], [34, 14]),
  O("farm", "windmill", "風車", { slot: 1, fit: "nutrition" }, [240, 352], [240, 374], [8, 6]),
  O("office", "notebook", "我的筆記", { link: "notes" }, [292, 214], [292, 236], [14, 8]),
  O("library", "shelf", "閱讀書櫃", { link: "reading" }, [400, 176], [400, 198], [22, 8])
];
OBJS.forEach(ob => { const a = ART[ob.id]; ob.art = a; ob.w = a.b[2]; ob.h = a.b[3]; ob.ax = a.b[0] + a.b[2] / 2; ob.ay = a.b[1] + a.b[3]; });
export const SLOTS = OBJS.filter(ob => ob.slot).map(ob => ({ key: ob.key, label: RN[ob.room] + "・" + ob.label, fit: ob.fit }));

const WW = 480, WH = 440, R_BODY = 5;
const walls = [];
function seg(x0, y0, x1, y1, fence) {
  const horiz = x1 - x0 >= y1 - y0, len = horiz ? x1 - x0 : y1 - y0, n = Math.max(1, Math.ceil(len / 30));
  for (let i = 0; i < n; i++) {
    const a = len * i / n, b = len * (i + 1) / n;
    const s = horiz ? { x0: x0 + a, x1: x0 + b, y0, y1 } : { x0, x1, y0: y0 + a, y1: y0 + b };
    s.fence = fence; s.h = fence ? 7 : 16; s.cx = (s.x0 + s.x1) / 2; s.cy = (s.y0 + s.y1) / 2; walls.push(s);
  }
}
function hwall(y, xa, xb, gaps, fence) { let a = xa; for (const [g0, g1] of gaps) { if (g0 > a) seg(a, y - 3, g0, y + 3, fence); a = g1; } if (a < xb) seg(a, y - 3, xb, y + 3, fence); }
function vwall(x, ya, yb, gaps, fence) { let a = ya; for (const [g0, g1] of gaps) { if (g0 > a) seg(x - 3, a, x + 3, g0, fence); a = g1; } if (a < yb) seg(x - 3, a, x + 3, yb, fence); }
hwall(0, 0, 480, []); vwall(0, 0, 280, []); vwall(480, 0, 280, []);
vwall(160, 0, 280, [[50, 90], [190, 230]]); vwall(320, 0, 280, [[50, 90], [190, 230]]);   // 房間之間的門洞
hwall(140, 0, 480, [[60, 100], [220, 260], [380, 420]]);
hwall(280, 0, 480, [[60, 100], [220, 260], [380, 420]]);                                   // 通往農場的三個出口
vwall(0, 280, 440, [], true); vwall(480, 280, 440, [], true); hwall(440, 0, 480, [], true); // 農場圍籬

const solids = OBJS.map(ob => [ob.fx - ob.fw / 2, ob.fy - ob.fh, ob.fx + ob.fw / 2, ob.fy + 2]);
function blocked(x, y) {
  if (x < 8 || x > WW - 8 || y < 8 || y > WH - 8) return true;
  for (const w of walls) if (x > w.x0 - R_BODY && x < w.x1 + R_BODY && y > w.y0 - R_BODY && y < w.y1 + R_BODY) return true;
  for (const s of solids) if (x > s[0] - R_BODY && x < s[2] + R_BODY && y > s[1] - R_BODY && y < s[3] + R_BODY) return true;
  return false;
}
// 尋路格（地圖是靜態的，只算一次）
const CS = 6, GW = Math.ceil(WW / CS), GH = Math.ceil(WH / CS), grid = new Uint8Array(GW * GH);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid[j * GW + i] = blocked(i * CS + CS / 2, j * CS + CS / 2) ? 1 : 0;
const los = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 3); for (let i = 1; i < n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
function findPath(sx, sy, tx, ty) {
  const ci = v => Math.max(0, Math.min(GW - 1, Math.floor(v / CS))), cj = v => Math.max(0, Math.min(GH - 1, Math.floor(v / CS)));
  const s = cj(sy) * GW + ci(sx), prev = new Int32Array(GW * GH).fill(-2), q = [s]; prev[s] = -1;
  const ok = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !grid[j * GW + i];
  let best = s, bd = Infinity;
  for (let h = 0; h < q.length; h++) {
    const k = q[h], i = k % GW, j = (k / GW) | 0, cx = i * CS + CS / 2, cy = j * CS + CS / 2, d = Math.hypot(cx - tx, cy - ty);
    if (d < bd - 0.01) { bd = d; best = k; }
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj, nk = nj * GW + ni;
      if (!ok(ni, nj) || prev[nk] !== -2) continue;
      if (di && dj && !(ok(i + di, j) && ok(i, j + dj))) continue;     // 不切牆角
      prev[nk] = k; q.push(nk);
    }
  }
  const pts = []; for (let k = best; k !== -1; k = prev[k]) pts.push({ x: (k % GW) * CS + CS / 2, y: ((k / GW) | 0) * CS + CS / 2 });
  pts.reverse(); pts[0] = { x: sx, y: sy };
  if (!blocked(tx, ty) && ci(tx) === (best % GW) && cj(ty) === ((best / GW) | 0)) pts.push({ x: tx, y: ty });
  const out = []; let a = pts[0], i = 0;                              // 拉直路線
  while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !los(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j; }
  return out;
}

/* ───────── 世界引擎 ───────── */
export function createWorld(o) {
  const c = o.canvas, g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  const T0 = Date.now(), SPEED = 55, CX = W / 2, CY = H * 0.62, K = 0.65;
  let pos = { x: 240, y: 206 }, path = [], face = 1, raf = 0, last = 0, near = null, map = {}, ang = 0, angT = 0, roomId = "", chips = [], drag = null;

  // 把學習分類放進場景物品：先用管理員指定的 spot，其餘依專區自動分配（營養→健身房／泡茶間／農場，MP3→辦公室／會議室／廁所）
  function assign() {
    const cats = o.cats(); map = {}; const used = new Set();
    cats.forEach(cat => { if (cat.spot && SLOTS.some(s => s.key === cat.spot) && !map[cat.spot]) { map[cat.spot] = cat; used.add(cat.id); } });
    const rest = cats.filter(cat => !used.has(cat.id)), free = () => SLOTS.filter(s => !map[s.key]);
    rest.forEach(cat => { const s = free().find(x => x.fit === cat.type); if (s) { map[s.key] = cat; used.add(cat.id); } });
    rest.filter(cat => !used.has(cat.id)).forEach(cat => { const s = free()[0]; if (s) map[s.key] = cat; });
  }
  const info = ob => {
    if (ob.link) return { name: ob.label, go: () => o.openView(ob.link), btn: "打開" };
    const cat = map[ob.key]; if (!cat) return null;
    return { name: cat.name, lock: !o.allowed(cat), go: () => o.openCat(cat.id), btn: "進入學習" };
  };
  function tags() {
    o.tagsEl.innerHTML = ""; chips = [];
    OBJS.forEach(ob => { const i = info(ob); if (!i) return; const el = document.createElement("span"); el.className = "g-tag obj"; el.textContent = (i.lock ? "🔒 " : "") + i.name; o.tagsEl.appendChild(el); chips.push({ ob, el }); });
  }
  function prompt() {
    const p = o.promptEl, i = near && info(near);
    if (!i) { p.classList.add("hidden"); p.innerHTML = ""; return; }
    p.innerHTML = `<span>${i.lock ? "🔒 " : ""}${o.esc(i.name)}</span><button class="btn btn-primary btn-small">${i.lock ? "申請進入" : i.btn}</button>`;
    p.classList.remove("hidden"); p.querySelector("button").onclick = () => i.go();
  }
  const roomAt = (x, y) => ROOMS.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || ROOMS[4];
  const walkTo = (x, y) => { path = findPath(pos.x, pos.y, x, y); if (near) { near = null; prompt(); } };

  /* 操作：點一下＝走過去；左右拖曳＝旋轉視角 */
  c.style.touchAction = "pan-y";
  c.addEventListener("pointerdown", e => { drag = { x: e.clientX, a: angT, moved: false }; try { c.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ } });
  c.addEventListener("pointermove", e => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) angT = drag.a - dx * 0.012;
  });
  c.addEventListener("pointercancel", () => { drag = null; });
  c.addEventListener("pointerup", e => { const d = drag; drag = null; if (d && !d.moved) tap(e); });
  function tap(e) {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const P = (wx, wy) => { const dx = wx - pos.x, dy = wy - pos.y; return [CX + dx * cs + dy * sn, CY + (-dx * sn + dy * cs) * K]; };
    let pick = null, pd = 1e9;
    for (const ob of OBJS) {
      if (!info(ob)) continue; const [sx, sy] = P(ob.fx, ob.fy);
      if (x >= sx - ob.w / 2 - 3 && x <= sx + ob.w / 2 + 3 && y >= sy - ob.h - 3 && y <= sy + 4) { const d = Math.hypot(x - sx, y - sy + ob.h / 2); if (d < pd) { pd = d; pick = ob; } }
    }
    if (pick) { if (near === pick) info(pick).go(); else walkTo(pick.sx, pick.sy); return; }
    const rx = x - CX, ry = (y - CY) / K;
    walkTo(pos.x + rx * cs - ry * sn, pos.y + rx * sn + ry * cs);
  }
  const root = o.rootEl || c.parentElement;
  root.querySelectorAll("[data-rot]").forEach(b => b.onclick = () => { angT += Number(b.dataset.rot) * Math.PI / 6; });
  const compass = root.querySelector("#gCompass");
  if (compass) compass.onclick = () => { angT = Math.round(angT / (2 * Math.PI)) * 2 * Math.PI; };

  const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.strokeStyle = fill; g.lineWidth = 1; g.fill(); g.stroke(); };
  const SIDE = ["#6e798d", "#7c879b", "#95a0b3", "#aab4c4"], FSIDE = ["#7a5a34", "#8a6a3e", "#9a7a4a", "#b08a52"];

  function frame(now) {
    if (!c.offsetParent) { raf = 0; return; }       // 畫面被隱藏時停止
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    const t = Date.now() - T0, T = o.theme();
    ang += (angT - ang) * 0.3;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    // 走路
    let moving = false;
    if (path.length) {
      const p = path[0], dx = p.x - pos.x, dy = p.y - pos.y, d = Math.hypot(dx, dy), step = SPEED * dt; moving = true;
      const vsx = dx * cs + dy * sn; if (Math.abs(vsx) > 0.25 * d) face = vsx < 0 ? -1 : 1;
      if (d <= step) { pos.x = p.x; pos.y = p.y; path.shift(); } else { pos.x += dx / d * step; pos.y += dy / d * step; }
    }
    const n = moving ? null : OBJS.find(b => info(b) && Math.hypot(pos.x - b.sx, pos.y - b.sy) < 14) || null;
    if (n !== near) { near = n; prompt(); }
    const rm = roomAt(pos.x, pos.y); if (rm.id !== roomId) { roomId = rm.id; o.whereEl.textContent = "📍 " + rm.name; }
    const P = (wx, wy) => { const dx = wx - pos.x, dy = wy - pos.y, ry = -dx * sn + dy * cs; return [CX + dx * cs + dy * sn, CY + ry * K, ry]; };

    // 地板（貼地、跟著旋轉）
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    g.setTransform(cs, -K * sn, sn, K * cs, CX - cs * pos.x - sn * pos.y, CY + K * sn * pos.x - K * cs * pos.y);
    for (const r of ROOMS) {
      const f = r.f || T.floor, f2 = r.f2 || T.floor2;
      g.fillStyle = f; g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = f2;
      for (let ty = 0; ty < r.h; ty += 20) for (let tx = 0; tx < r.w; tx += 20) if (((tx + ty) / 20) % 2) g.fillRect(r.x + tx, r.y + ty, 20, 20);
    }
    g.fillStyle = "#c9a56a"; [[60, 280, 40, 70], [220, 280, 40, 70], [380, 280, 40, 70], [60, 340, 360, 20]].forEach(r => g.fillRect(r[0], r[1], r[2], r[3]));
    g.fillStyle = T.accent; [[155, 50, 10, 40], [155, 190, 10, 40], [315, 50, 10, 40], [315, 190, 10, 40], [60, 135, 40, 10], [220, 135, 40, 10], [380, 135, 40, 10]].forEach(r => g.fillRect(r[0], r[1], r[2], r[3]));  // 門檻
    g.setTransform(1, 0, 0, 1, 0, 0);

    // 牆、物品、角色：依「離鏡頭遠近」由遠到近畫
    const items = [];
    for (const w of walls) {
      const [sx, sy, d] = P(w.cx, w.cy); if (sx < -70 || sx > W + 70 || sy < -70 || sy > H + 90) continue;
      items.push({ d, f: () => {
        const pts = [[w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1], [w.x0, w.y1]].map(p => P(p[0], p[1]));
        const edges = [0, 1, 2, 3].map(i => ({ a: pts[i], b: pts[(i + 1) % 4], d: pts[i][2] + pts[(i + 1) % 4][2] })).sort((p, q) => p.d - q.d);
        edges.forEach((e, k) => poly([[e.a[0], e.a[1]], [e.b[0], e.b[1]], [e.b[0], e.b[1] - w.h], [e.a[0], e.a[1] - w.h]], (w.fence ? FSIDE : SIDE)[k]));
        poly(pts.map(p => [p[0], p[1] - w.h]), w.fence ? "#c9a066" : "#e3e8f0");
      } });
    }
    for (const ob of OBJS) {
      const [sx, sy, d] = P(ob.fx, ob.fy); if (sx < -60 || sx > W + 60 || sy < -20 || sy > H + 100) continue;
      items.push({ d, f: () => { g.save(); g.translate(Math.round(sx - ob.ax), Math.round(sy - ob.ay)); ob.art.draw(g, t, T); g.restore(); } });
    }
    const L = o.look();
    items.push({ d: 0, f: () => drawChar(g, Math.round(CX), Math.round(CY), L, t, moving, face) });
    items.sort((a, b) => a.d - b.d).forEach(it => it.f());

    // 可進入物品：跳動箭頭 + 名稱標籤
    const bn = Math.round(Math.sin(t / 250) * 1.5);
    for (const { ob, el } of chips) {
      const [sx, sy] = P(ob.fx, ob.fy), top = sy - ob.h, vis = sx > -10 && sx < W + 10 && top > 10 && sy < H + 30;
      el.style.display = vis ? "" : "none"; if (!vis) continue;
      el.style.left = (sx / W * 100) + "%"; el.style.top = ((top - 11) / H * 100) + "%";
      const y = Math.round(top - 8 + bn), x = Math.round(sx);
      rect(g, "#f6d365", x - 3, y, 7, 2); rect(g, "#f6d365", x - 2, y + 2, 5, 1); rect(g, "#f6d365", x - 1, y + 3, 3, 1); rect(g, "#a8801f", x, y + 4, 1, 1);
    }
    if (compass) compass.firstElementChild.style.transform = `rotate(${-ang}rad)`;
  }

  assign(); tags(); prompt();
  return {
    start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    refresh() { assign(); tags(); prompt(); }   // 分類或權限變動後重新分配
  };
}
