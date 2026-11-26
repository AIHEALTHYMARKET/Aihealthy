/* ═════════ 場景世界：直式畫面、點擊走動、物品進入學習 ═════════ */
export const W = 96, H = 160;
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

/* ───────── 場景小工具 ───────── */
const room = (g, wh, wall, wall2, floor, floor2, trim) => {
  rect(g, wall, 0, 0, W, wh);
  for (let x = 0; x < W; x += 12) rect(g, wall2, x, 0, 1, wh);
  rect(g, floor, 0, wh, W, H - wh);
  for (let y = wh, r = 0; y < H; y += 10, r++) for (let x = (r % 2) * 10; x < W; x += 20) rect(g, floor2, x, y, 10, 10);
  rect(g, trim, 0, wh - 2, W, 2);
};
const door = (g, x, y, w, h) => { rect(g, "#4a3020", x - 1, y - 1, w + 2, h + 1); rect(g, "#8a5a3a", x, y, w, h); rect(g, "#6b4426", x + 2, y + 3, w - 4, h - 5); rect(g, "#e8c15a", x + w - 4, y + h / 2, 2, 2); };
const mat = (g, x, y, w, h, t, c) => {
  rect(g, c, x, y, w, h); const b = Math.floor(t / 300) % 2, cx = x + w / 2;
  rect(g, "#fff", cx - 3, y + 3 + b, 7, 1); rect(g, "#fff", cx - 2, y + 4 + b, 5, 1); rect(g, "#fff", cx - 1, y + 5 + b, 3, 1); rect(g, "#fff", cx, y + 6 + b, 1, 1);
};
const BOOKS = ["#c33", "#3a6fd0", "#e8c15a", "#3a9e4d", "#8a4fc3"];

/* ───────── 場景定義 ─────────
   objs：x,y,w,h＝點擊範圍；sx,sy＝角色站立點；foot＝前後遮擋排序；slot＝可分配學習分類；link＝固定連到其他頁面
   exits：走到站立點就切換場景 */
const SC = {
  office: {
    name: "辦公室", wh: 70, spawn: [48, 118], entry: { tea: [14, 88], meeting: [82, 88], gym: [22, 138], farm: [74, 138] },
    back(g, t, T) {
      room(g, 70, T.wall, T.wall2, T.floor, T.floor2, T.accent);
      if (T.lv > 0) {
        const night = T.lv === 4;
        rect(g, "#fff", 20, 3, 56, 22); rect(g, night ? "#0b1330" : "#8ed0f5", 22, 5, 52, 18);
        if (night) { for (let i = 0; i < 10; i++) if ((i * 37 + Math.floor(t / 700)) % 4) rect(g, "#fff", 24 + (i * 13) % 48, 7 + (i * 7) % 8, 1, 1); }
        else { const cx = 22 + ((t / 250 + 20) % 60) - 10; rect(g, "#fff", cx, 9, 9, 3); }
        for (let i = 0; i < 7; i++) rect(g, night ? "#18223d" : "#6f8fb5", 22 + i * 8, 17 - (i * 5) % 6, 6, 6 + (i * 5) % 6);
        rect(g, "#fff", 48, 5, 1, 18); rect(g, T.deskD, 20, 31, 56, 2);
        for (let i = 0; i < Math.min(T.rank, 7); i++) { rect(g, "#f4c542", 24 + i * 7, 27, 3, 4); rect(g, "#a8801f", 24 + i * 7, 30, 3, 1); }
        if (T.lv === 6) { rect(g, "#a3162f", 4, 0, 14, 62); rect(g, "#a3162f", 78, 0, 14, 62); }
      } else { rect(g, "#7f8b9c", 0, 6, W, 56); [["#ffd86b", 24, 14], ["#ff9eb5", 40, 22], ["#9ee6ff", 60, 12], ["#b8f2b0", 74, 24]].forEach(([c, x, y]) => rect(g, c, x, y, 8, 8)); }
    },
    objs: [
      { id: "board", label: "白板", slot: true, fit: "mp3", x: 22, y: 36, w: 24, h: 22, sx: 34, sy: 84, foot: 60,
        draw: g => { rect(g, "#9aa3b0", 21, 35, 26, 24); rect(g, "#fff", 22, 36, 24, 22); rect(g, "#3a6fd0", 25, 40, 12, 1); rect(g, "#c33", 25, 44, 16, 1); rect(g, "#3a9e4d", 25, 48, 9, 1); } },
      { id: "shelf", label: "閱讀書櫃", link: "reading", x: 52, y: 32, w: 22, h: 37, sx: 63, sy: 84, foot: 69,
        draw: g => { rect(g, "#5a3a22", 52, 32, 22, 37); for (let r = 0; r < 4; r++) { rect(g, "#3a2616", 53, 41 + r * 8, 20, 1); for (let i = 0; i < 5; i++) rect(g, BOOKS[(r * 2 + i) % 5], 54 + i * 4, 34 + r * 8 + (i % 2), 3, 7 - (i % 2)); } } },
      { id: "pc", label: "電腦", slot: true, fit: "mp3", x: 28, y: 70, w: 40, h: 42, sx: 48, sy: 122, foot: 110,
        draw: (g, t, T) => {
          rect(g, T.desk, 28, 92, 40, 5); rect(g, T.deskD, 30, 97, 36, 12);
          rect(g, "#555d6e", 46, 88, 4, 4); rect(g, "#2a2f3c", 39, 72, 18, 16); rect(g, "#111826", 41, 74, 14, 12);
          const cl = ["#7fe3a8", "#7fb8ff", "#ffd86b"];
          for (let i = 0; i < 4; i++) rect(g, cl[(i + Math.floor(t / 800)) % 3], 42, 76 + i * 3, 3 + ((i * 7 + Math.floor(t / 400)) % 8), 1);
        } },
      { id: "notebook", label: "我的筆記", link: "notes", x: 6, y: 96, w: 18, h: 20, sx: 15, sy: 124, foot: 116,
        draw: g => { rect(g, "#8f6a42", 7, 106, 16, 3); rect(g, "#6b4426", 9, 109, 2, 7); rect(g, "#6b4426", 19, 109, 2, 7); rect(g, "#c9a45e", 10, 101, 9, 5); rect(g, "#fff", 11, 102, 7, 1); } }
    ],
    exits: [
      { to: "tea", label: "泡茶間", x: 3, y: 34, w: 15, h: 36, sx: 11, sy: 80, draw: g => door(g, 3, 34, 15, 36) },
      { to: "meeting", label: "會議室", x: 78, y: 34, w: 15, h: 36, sx: 85, sy: 80, draw: g => door(g, 78, 34, 15, 36) },
      { to: "gym", label: "健身房", x: 6, y: 142, w: 32, h: 18, sx: 22, sy: 150, draw: (g, t) => mat(g, 6, 146, 32, 12, t, "#3a6fd0") },
      { to: "farm", label: "農場", x: 58, y: 142, w: 32, h: 18, sx: 74, sy: 150, draw: (g, t) => mat(g, 58, 146, 32, 12, t, "#3a9e4d") }
    ]
  },
  meeting: {
    name: "會議室", wh: 66, spawn: [48, 134], entry: { office: [48, 134] },
    back(g, t) {
      room(g, 66, "#cfd6e2", "#bfc7d6", "#6d7a8f", "#64718a", "#9aa5b4");
      rect(g, "#2b3345", 60, 8, 28, 1); rect(g, "#e8c15a", 8, 10, 8, 10);
    },
    objs: [
      { id: "screen", label: "投影幕", slot: true, fit: "mp3", x: 16, y: 14, w: 64, h: 34, sx: 48, sy: 80, foot: 66,
        draw: (g, t) => { rect(g, "#555d6e", 15, 13, 66, 36); rect(g, "#fff", 17, 15, 62, 32); for (let i = 0; i < 6; i++) rect(g, ["#3a6fd0", "#e8c15a", "#3a9e4d"][i % 3], 22 + i * 9, 44 - (8 + ((i * 11 + Math.floor(t / 600)) % 20)), 6, 8 + ((i * 11 + Math.floor(t / 600)) % 20)); } },
      { id: "table", label: "會議桌", slot: true, fit: "mp3", x: 18, y: 88, w: 60, h: 30, sx: 48, sy: 128, foot: 112,
        draw: g => { for (let i = 0; i < 4; i++) rect(g, "#2b3345", 22 + i * 14, 90, 8, 6); rect(g, "#8a5a3a", 18, 96, 60, 12); rect(g, "#6b4426", 20, 108, 56, 3); for (let i = 0; i < 4; i++) rect(g, "#2b3345", 22 + i * 14, 114, 8, 6); rect(g, "#fff", 44, 99, 8, 5); } }
    ],
    exits: [{ to: "office", label: "辦公室", x: 34, y: 142, w: 28, h: 18, sx: 48, sy: 150, draw: (g, t) => mat(g, 34, 146, 28, 12, t, "#4a6fa5") }]
  },
  gym: {
    name: "健身房", wh: 64, spawn: [48, 92], entry: { office: [48, 92] },
    back(g) {
      room(g, 64, "#2e3a4f", "#28334a", "#3d4656", "#373f4e", "#e8c15a");
      rect(g, "#cfe0ee", 14, 18, 68, 30); rect(g, "#9fc0d8", 16, 20, 64, 26); rect(g, "#ffffff40", 20, 22, 10, 22);
      rect(g, "#c33", 6, 24, 4, 12); rect(g, "#3a6fd0", 86, 24, 4, 12);
    },
    objs: [
      { id: "treadmill", label: "跑步機", slot: true, fit: "nutrition", x: 10, y: 78, w: 30, h: 38, sx: 25, sy: 128, foot: 114,
        draw: (g, t) => { rect(g, "#555", 14, 82, 3, 20); rect(g, "#555", 33, 82, 3, 20); rect(g, "#222", 12, 78, 26, 8); rect(g, "#7fe3a8", 14, 80, 10, 4); rect(g, "#222", 12, 100, 26, 10); rect(g, "#444", 14, 102, 22, 6); for (let i = 0; i < 5; i++) rect(g, "#777", 14 + ((i * 5 + Math.floor(t / 150)) % 21), 104, 2, 2); } },
      { id: "weights", label: "啞鈴架", slot: true, fit: "nutrition", x: 56, y: 88, w: 30, h: 28, sx: 70, sy: 128, foot: 114,
        draw: g => { rect(g, "#444", 56, 102, 30, 3); rect(g, "#444", 58, 105, 3, 10); rect(g, "#444", 82, 105, 3, 10); ["#c33", "#3a6fd0", "#e8c15a", "#3a9e4d", "#c33"].forEach((c, i) => { rect(g, "#999", 60 + i * 5, 96, 4, 1); rect(g, c, 59 + i * 5, 94, 2, 5); rect(g, c, 63 + i * 5, 94, 2, 5); }); } }
    ],
    exits: [{ to: "office", label: "辦公室", x: 40, y: 28, w: 16, h: 36, sx: 48, sy: 78, draw: g => door(g, 40, 28, 16, 36) }]
  },
  tea: {
    name: "泡茶間", wh: 66, spawn: [48, 110], entry: { office: [82, 88], restroom: [14, 88] },
    back(g) {
      room(g, 66, "#d9cfb8", "#cfc3a8", "#a07a52", "#946d46", "#7a5a3a");
      rect(g, "#f4efe2", 36, 14, 24, 32); rect(g, "#2b3345", 44, 20, 2, 20); rect(g, "#c33", 50, 36, 3, 3); rect(g, "#7a5a3a", 35, 13, 26, 1);
    },
    objs: [
      { id: "teaset", label: "茶几", slot: true, fit: "nutrition", x: 26, y: 90, w: 44, h: 28, sx: 48, sy: 128, foot: 114,
        draw: (g, t) => { rect(g, "#5c3a22", 26, 100, 44, 6); rect(g, "#3b2414", 30, 106, 4, 8); rect(g, "#3b2414", 62, 106, 4, 8); rect(g, "#2f6b5a", 42, 94, 10, 6); rect(g, "#2f6b5a", 52, 96, 3, 2); rect(g, "#f4f4f4", 32, 97, 4, 3); rect(g, "#f4f4f4", 60, 97, 4, 3); rect(g, "#ffffff90", 46, 90 - (Math.floor(t / 300) % 3), 1, 3); } },
      { id: "dispenser", label: "飲水機", slot: true, fit: "nutrition", x: 62, y: 38, w: 20, h: 32, sx: 72, sy: 82, foot: 68,
        draw: g => { rect(g, "#7fc4ff", 66, 38, 12, 12); rect(g, "#cfe3f0", 64, 50, 16, 18); rect(g, "#e44", 67, 54, 3, 2); rect(g, "#3a6fd0", 74, 54, 3, 2); rect(g, "#9aa3b0", 67, 62, 10, 2); } }
    ],
    exits: [
      { to: "office", label: "辦公室", x: 78, y: 34, w: 15, h: 36, sx: 85, sy: 80, draw: g => door(g, 78, 34, 15, 36) },
      { to: "restroom", label: "廁所", x: 3, y: 34, w: 15, h: 36, sx: 11, sy: 80, draw: g => door(g, 3, 34, 15, 36) }
    ]
  },
  restroom: {
    name: "廁所", wh: 62, spawn: [48, 110], entry: { tea: [82, 88] },
    back(g) { room(g, 62, "#cfe7ee", "#bddbe4", "#e6eef2", "#d6e2e8", "#8fb8c8"); },
    objs: [
      { id: "mirror", label: "洗手台鏡子", slot: true, fit: "mp3", x: 24, y: 16, w: 32, h: 46, sx: 40, sy: 80, foot: 62,
        draw: g => { rect(g, "#8a97a8", 25, 15, 30, 34); rect(g, "#9fd0e8", 27, 17, 26, 30); rect(g, "#ffffff60", 30, 19, 5, 18); rect(g, "#fff", 26, 50, 28, 10); rect(g, "#c8d4dc", 28, 52, 24, 4); rect(g, "#9aa3b0", 39, 46, 2, 5); } },
      { id: "rack", label: "馬桶旁書報架", slot: true, fit: "mp3", x: 58, y: 68, w: 30, h: 32, sx: 68, sy: 110, foot: 98,
        draw: g => { rect(g, "#fff", 60, 68, 14, 8); rect(g, "#dfe6ec", 60, 76, 14, 18); rect(g, "#fff", 62, 88, 10, 8); rect(g, "#a77c4a", 78, 84, 9, 14); ["#c33", "#3a6fd0", "#e8c15a"].forEach((c, i) => rect(g, c, 79, 85 + i * 4, 7, 3)); } }
    ],
    exits: [{ to: "tea", label: "泡茶間", x: 78, y: 32, w: 15, h: 36, sx: 85, sy: 80, draw: g => door(g, 78, 32, 15, 36) }]
  },
  farm: {
    name: "農場", wh: 58, spawn: [48, 130], entry: { office: [48, 134] },
    back(g, t) {
      rect(g, "#8ed0f5", 0, 0, W, 58); const cx = ((t / 200 + 40) % 120) - 20; rect(g, "#fff", cx, 12, 14, 4); rect(g, "#fff", cx + 3, 10, 8, 3);
      rect(g, "#7cc27a", 0, 44, W, 14); rect(g, "#8fd08c", 10, 40, 36, 6); rect(g, "#6dbb5a", 0, 58, W, 102);
      for (let i = 0; i < 40; i++) rect(g, "#5aa84a", (i * 37) % W, 62 + (i * 23) % 96, 2, 1);
      rect(g, "#c9a56a", 38, 58, 20, 102); rect(g, "#a67c4a", 0, 60, W, 2); for (let x = 2; x < W; x += 12) rect(g, "#a67c4a", x, 56, 2, 8);
    },
    objs: [
      { id: "barn", label: "穀倉", slot: true, fit: "nutrition", x: 50, y: 24, w: 40, h: 40, sx: 70, sy: 76, foot: 62,
        draw: g => { rect(g, "#7a1f12", 50, 26, 40, 10); rect(g, "#b5331f", 52, 34, 36, 28); rect(g, "#fff", 64, 44, 12, 18); rect(g, "#b5331f", 65, 46, 10, 1); rect(g, "#b5331f", 69, 44, 2, 18); rect(g, "#fff", 66, 36, 8, 5); } },
      { id: "garden", label: "菜園", slot: true, fit: "nutrition", x: 8, y: 88, w: 38, h: 28, sx: 27, sy: 128, foot: 116,
        draw: g => { rect(g, "#6b4a2a", 8, 92, 38, 24); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { rect(g, "#3a9e4d", 11 + i * 6, 95 + r * 7, 3, 4); if ((i + r) % 3 === 0) rect(g, "#e8523a", 12 + i * 6, 97 + r * 7, 2, 2); } } },
      { id: "windmill", label: "風車", slot: true, fit: "nutrition", x: 4, y: 14, w: 24, h: 48, sx: 16, sy: 76, foot: 60,
        draw: (g, t) => { rect(g, "#c9b99a", 12, 56, 8, 4); rect(g, "#e8e0d0", 13, 30, 6, 28); const a = t / 500; for (let k = 0; k < 4; k++) for (let s = 2; s <= 11; s++) rect(g, "#fff", 15 + Math.cos(a + k * Math.PI / 2) * s, 27 + Math.sin(a + k * Math.PI / 2) * s, 2, 2); rect(g, "#555", 15, 26, 3, 3); } }
    ],
    exits: [{ to: "office", label: "回辦公室", x: 34, y: 142, w: 28, h: 18, sx: 48, sy: 150, draw: (g, t) => mat(g, 34, 146, 28, 12, t, "#8a6a3a") }]
  }
};
export const SLOTS = [];
for (const [id, s] of Object.entries(SC)) {
  s.id = id;
  s.objs.forEach(o => { if (o.slot) { o.key = id + ":" + o.id; SLOTS.push({ key: o.key, label: s.name + "・" + o.label, fit: o.fit }); } });
}

/* ───────── 世界引擎 ───────── */
export function createWorld(o) {
  const c = o.canvas, g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  const T0 = Date.now(), SPEED = 40;
  let sc = SC.office, pos = { x: SC.office.spawn[0], y: SC.office.spawn[1] }, tgt = null, act = null, face = 1;
  let raf = 0, last = 0, fade = 0, near = null, map = {};

  // 把學習分類放進場景物品：先用管理員指定的 spot，其餘依專區自動分配（營養→農場／泡茶間／健身房，MP3→辦公室／會議室／廁所）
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
  const hit = (r, x, y) => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2;
  const chip = (x, y, text, cls) => `<span class="g-tag ${cls}" style="left:${x / W * 100}%;top:${y / H * 100}%">${o.esc(text)}</span>`;
  function tags() {
    o.tagsEl.innerHTML = sc.objs.map(ob => [ob, info(ob)]).filter(x => x[1]).map(([ob, i]) => chip(ob.x + ob.w / 2, ob.y - 9, (i.lock ? "🔒 " : "") + i.name, "obj")).join("")
      + sc.exits.map(ex => chip(ex.x + ex.w / 2, ex.y - 2, "→ " + ex.label, "exit")).join("");
    o.whereEl.textContent = "📍 " + sc.name;
  }
  function prompt() {
    const p = o.promptEl, i = near && info(near);
    if (!i) { p.classList.add("hidden"); p.innerHTML = ""; return; }
    p.innerHTML = `<span>${i.lock ? "🔒 " : ""}${o.esc(i.name)}</span><button class="btn btn-primary btn-small">${i.lock ? "申請進入" : i.btn}</button>`;
    p.classList.remove("hidden"); p.querySelector("button").onclick = () => i.go();
  }
  const clamp = (x, y) => [Math.max(8, Math.min(88, x)), Math.max(sc.wh + 10, Math.min(150, y))];
  function walk(x, y, cb) { [x, y] = clamp(x, y); tgt = { x, y }; act = cb || null; if (near) { near = null; prompt(); } }
  function go(id) {
    const from = sc.id; sc = SC[id]; const e = sc.entry[from] || sc.spawn;
    pos = { x: e[0], y: e[1] }; tgt = null; act = null; near = null; fade = 1; tags(); prompt();
  }
  c.onclick = e => {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    const ob = [...sc.objs].reverse().find(b => info(b) && hit(b, x, y));
    if (ob) { if (near === ob) info(ob).go(); else walk(ob.sx, ob.sy); return; }
    const ex = sc.exits.find(b => hit(b, x, y));
    if (ex) { walk(ex.sx, ex.sy, () => go(ex.to)); return; }
    walk(x, y);
  };

  function frame(now) {
    if (!c.offsetParent) { raf = 0; return; }       // 畫面被隱藏時停止
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    const t = Date.now() - T0, T = o.theme();
    if (tgt) {
      const dx = tgt.x - pos.x, dy = tgt.y - pos.y, d = Math.hypot(dx, dy), step = SPEED * dt;
      if (Math.abs(dx) > 0.5) face = dx < 0 ? -1 : 1;
      if (d <= step) { pos = { x: tgt.x, y: tgt.y }; tgt = null; const a = act; act = null; if (a) a(); }
      else { pos.x += dx / d * step; pos.y += dy / d * step; }
    }
    const n = tgt ? null : sc.objs.find(b => info(b) && Math.hypot(pos.x - b.sx, pos.y - b.sy) < 7) || null;
    if (n !== near) { near = n; prompt(); }
    sc.back(g, t, T); sc.exits.forEach(ex => ex.draw(g, t));
    const L = o.look(), moving = !!tgt;
    [...sc.objs.map(b => ({ y: b.foot, f: () => b.draw(g, t, T) })), { y: pos.y, f: () => drawChar(g, Math.round(pos.x), Math.round(pos.y), L, t, moving, face) }]
      .sort((a, b) => a.y - b.y).forEach(e => e.f());
    const bn = Math.round(Math.sin(t / 250) * 1.5);   // 可互動物品上方的跳動箭頭
    sc.objs.filter(b => info(b)).forEach(b => {
      const cx = Math.round(b.x + b.w / 2), y = b.y - 7 + bn;
      rect(g, "#f6d365", cx - 3, y, 7, 2); rect(g, "#f6d365", cx - 2, y + 2, 5, 1); rect(g, "#f6d365", cx - 1, y + 3, 3, 1); rect(g, "#a8801f", cx, y + 4, 1, 1);
    });
    if (fade > 0) { g.globalAlpha = Math.min(1, fade); rect(g, "#000", 0, 0, W, H); g.globalAlpha = 1; fade = Math.max(0, fade - dt * 4); }
  }

  assign(); tags(); prompt();
  return {
    start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    refresh() { assign(); tags(); prompt(); }   // 分類或權限變動後重新分配
  };
}
