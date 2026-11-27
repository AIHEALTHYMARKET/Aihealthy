/* ═════════ 家園大地圖（可 360° 旋轉視角）═════════
   一整塊平面 640×560：
   ・中央偏北：角色的房子（依獎銜越蓋越大，並解鎖車子、噴泉、游泳池等）
   ・東北遠處：半開放式宮廷風會議室（紅柱、金飾、屋簷；有座位、投影幕）
   ・南邊：圍籬花園（花圃數量隨獎銜增加；澆水、種花種樹、收成賺 coin）
   點地面會自動找路走過去；左右拖曳畫面（或按 ⟲ ⟳）可繞著角色旋轉 360°。 */
export const W = 144, H = 240;
export const WW = 640, WH = 560;
const R_BODY = 5, DOOR_X = 320, HY = 160;
const HW = [130, 150, 170, 190, 210, 230, 250], HH = [96, 104, 112, 120, 128, 136, 144];
export const PLOT_COUNT = [6, 8, 10, 12, 14, 16, 18];
export const PLOT_POS = Array.from({ length: 18 }, (_, i) => ({ x: 56 + (i % 6) * 52, y: 400 + Math.floor(i / 6) * 46 }));
const PAV = { x0: 456, y0: 24, x1: 626, y1: 140 };

const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const R = rect;
const shade = (hex, f) => { const n = parseInt(String(hex).slice(1), 16), c = k => Math.max(0, Math.min(255, Math.round(((n >> k) & 255) * f))); return `rgb(${c(16)},${c(8)},${c(0)})`; };
function disc(g, c, cx, cy, r) { for (let dy = -r; dy <= r; dy++) { const hx = Math.floor(Math.sqrt(r * r - dy * dy)); R(g, c, cx - hx, cy + dy, hx * 2 + 1, 1); } }
const _R = (g, ...a) => rect(g, ...a);

/* ───────── 角色（腳底座標 fy；走路換腳、可翻面、可坐下）───────── */
export function drawChar(g, cx, fy, L, t, walk = false, face = 1, sit = false) {
  const Q = (c, x, y, w, h) => rect(g, c, x, y, w, h);
  const ph = walk ? Math.floor(t / 130) % 2 : 0;
  Q("#0000003a", cx - 6, fy - 1, 12, 2);
  g.save(); if (face < 0) { g.translate(cx, 0); g.scale(-1, 1); g.translate(-cx, 0); }
  const y = fy - 27 + (sit ? 4 : (walk ? ph : (Math.sin(t / 600) > 0.7 ? 1 : 0)));
  const skin = L.skin.color, hc = L.hair?.color || "#000", st = L.hair?.style, o = L.outfit, acc = L.acc?.kind;
  const legC = o.kind === "dress" ? skin : "#2b3345";
  if (sit) { Q(legC, cx - 5, fy - 5, 10, 3); Q("#1a1f2b", cx - 5, fy - 2, 4, 1); Q("#1a1f2b", cx + 1, fy - 2, 4, 1); }
  else {
    Q(legC, cx - 5, fy - 6, 3, walk && ph ? 4 : 5); Q(legC, cx + 2, fy - 6, 3, walk && !ph ? 4 : 5);
    Q("#1a1f2b", cx - 5, fy - 1 - (walk && ph ? 1 : 0), 4, 1); Q("#1a1f2b", cx + 2, fy - 1 - (walk && !ph ? 1 : 0), 4, 1);
  }
  if (st === "long") Q(hc, cx - 6, y, 12, 17); if (st === "bob") Q(hc, cx - 6, y, 12, 11); if (st === "bun") Q(hc, cx - 3, y - 4, 6, 4);
  Q(skin, cx - 5, y, 10, 9); Q(skin, cx - 6, y + 4, 1, 2); Q(skin, cx + 5, y + 4, 1, 2); Q(skin, cx - 1, y + 9, 2, 1);
  if (st === "short" || st === "bun" || st === "bob" || st === "long") { Q(hc, cx - 5, y - 1, 10, 3); Q(hc, cx - 5, y + 2, 1, 3); Q(hc, cx + 4, y + 2, 1, 3); }
  if (st === "spiky") { Q(hc, cx - 5, y - 1, 10, 2); Q(hc, cx - 4, y - 3, 2, 2); Q(hc, cx - 1, y - 4, 2, 3); Q(hc, cx + 2, y - 3, 2, 2); }
  if (st === "curly") { Q(hc, cx - 6, y - 2, 12, 4); Q(hc, cx - 6, y + 2, 2, 4); Q(hc, cx + 4, y + 2, 2, 4); }
  if (st === "mohawk") { Q(hc, cx - 1, y - 4, 2, 5); Q(hc, cx - 5, y, 10, 1); }
  if (t % 3200 < 130) { Q("#2b2b2b", cx - 3, y + 5, 2, 1); Q("#2b2b2b", cx + 1, y + 5, 2, 1); } else { Q("#2b2b2b", cx - 3, y + 4, 1, 2); Q("#2b2b2b", cx + 2, y + 4, 1, 2); }
  Q("#f19a9a80", cx - 4, y + 6, 2, 1); Q("#f19a9a80", cx + 2, y + 6, 2, 1); Q("#b05555", cx - 1, y + 7, 2, 1);
  const by = y + 10, c1 = o.color, c2 = o.color2;
  Q(c1, cx - 7, by, 14, 11); Q(c1, cx - 9, by + 1, 2, 7); Q(c1, cx + 7, by + 1, 2, 7);
  if (o.kind === "hoodie") { Q(c2, cx - 4, by, 8, 2); Q(c2, cx - 4, by + 7, 8, 3); }
  if (o.kind === "shirt") { Q("#fff", cx - 2, by, 4, 2); Q(c2, cx - 1, by + 2, 1, 9); }
  if (o.kind === "suit") { Q("#fff", cx - 2, by, 4, 7); Q(c2, cx - 1, by + 1, 2, 6); Q(c1, cx - 3, by, 1, 5); Q(c1, cx + 2, by, 1, 5); }
  if (o.kind === "dress") { Q(c2, cx - 7, by + 6, 14, 1); Q(c2, cx - 2, by, 4, 1); }
  if (o.kind === "hanbok") { Q(c2, cx - 1, by + 1, 2, 5); Q(c2, cx - 4, by, 1, 4); Q("#fff", cx - 3, by, 6, 1); }
  if (o.kind === "lab") { Q(c2, cx - 2, by, 4, 4); Q("#e5e5e5", cx - 1, by + 4, 1, 7); }
  if (o.kind === "robe") { Q(c2, cx - 7, by, 3, 11); Q(c2, cx + 4, by, 3, 11); Q("#fff", cx - 2, by, 4, 2); }
  const hy = by + 8 + (walk ? ph : 0), hy2 = by + 8 + (walk ? 1 - ph : 0);
  Q(skin, cx - 8, hy, 3, 2); Q(skin, cx + 5, hy2, 3, 2);
  if (acc === "glasses") { for (const dx of [-4, 1]) { Q("#222", cx + dx, y + 3, 4, 1); Q("#222", cx + dx, y + 6, 4, 1); Q("#222", cx + dx, y + 3, 1, 4); Q("#222", cx + dx + 3, y + 3, 1, 4); } Q("#222", cx, y + 4, 1, 1); }
  if (acc === "phones") { Q("#333", cx - 6, y - 2, 12, 1); Q("#333", cx - 7, y, 1, 7); Q("#333", cx + 6, y, 1, 7); Q("#e44", cx - 7, y + 3, 2, 4); Q("#e44", cx + 5, y + 3, 2, 4); }
  if (acc === "cap") { Q("#e33", cx - 6, y - 3, 12, 4); Q("#b22", cx - 7, y + 1, 9, 1); }
  if (acc === "bow") { Q("#f6a", cx + 2, y - 2, 5, 3); Q("#d48", cx + 4, y - 1, 1, 1); }
  if (acc === "badge") { Q("#f4c542", cx + 3, by + 2, 3, 3); Q("#a8801f", cx + 4, by + 3, 1, 1); }
  if (acc === "halo") { Q("#8ef0ff", cx - 4, y - 6, 8, 1); Q("#8ef0ff", cx - 5, y - 5, 1, 1); Q("#8ef0ff", cx + 4, y - 5, 1, 1); }
  if (acc === "crown") { Q("#f4c542", cx - 5, y - 4, 10, 3); Q("#f4c542", cx - 5, y - 6, 2, 2); Q("#f4c542", cx - 1, y - 7, 2, 3); Q("#f4c542", cx + 3, y - 6, 2, 2); Q("#d33", cx - 1, y - 3, 2, 1); }
  g.restore();
}

/* ───────── 植物（花與樹）───────── */
const FL = (id, name, need, coin, minRank, c1, c2, big) => ({ id, name, kind: "flower", need, coin, minRank, c1, c2, big: !!big });
const TR = (id, name, need, coin, minRank, c1, c2) => ({ id, name, kind: "tree", need, coin, minRank, c1, c2 });
// need＝要澆幾滴水才成熟；coin＝收成可得；minRank＝需達成的獎銜（RANKS 的索引）。需要越多水的植物，收成越多。
export const PLANTS = [
  FL("daisy", "雛菊", 5, 6, 0, "#ffffff", "#f6d365"),
  FL("tulip", "鬱金香", 12, 16, 0, "#e8456b", "#f6a5b8"),
  FL("sunflower", "向日葵", 18, 26, 0, "#f6c22e", "#6b3f1a", true),
  FL("rose", "玫瑰", 25, 38, 1, "#d6203a", "#7a0f1f"),
  FL("lavender", "薰衣草", 35, 55, 2, "#9a6fe0", "#d7c3ff"),
  FL("lotus", "蓮花", 50, 85, 3, "#f58fb7", "#f6d365"),
  FL("orchid", "蝴蝶蘭", 70, 125, 5, "#c05ad8", "#fff1a8"),
  TR("pine", "小松樹", 60, 95, 0, "#2e8b57", "#1f6b42"),
  TR("cherry", "櫻花樹", 100, 175, 2, "#f7a8c4", "#ffffff"),
  TR("maple", "楓樹", 130, 235, 3, "#e8531e", "#f6b21e"),
  TR("apple", "蘋果樹", 160, 300, 5, "#4caf50", "#e0302a"),
  TR("ginkgo", "銀杏樹", 220, 430, 7, "#f2c230", "#e8a317"),
  TR("gold", "黃金樹", 320, 700, 9, "#f6d365", "#fff3b0")
];
export const PLANT_BY = Object.fromEntries(PLANTS.map(p => [p.id, p]));
export const stageOf = (slot, P) => { const f = slot.w / P.need; return f >= 1 ? 4 : f >= 0.66 ? 3 : f >= 0.33 ? 2 : f > 0 ? 1 : 0; };
const plantH = (P, s) => (P.kind === "tree" ? [6, 14, 26, 36, 44] : [6, 10, 18, 22, 28])[s];
// 畫在 32×46 的格子裡，底部中央＝地面
export function drawPlant(g, P, s, t) {
  const cx = 16, gy = 46;
  if (s <= 0) { R(g, "#6b4a2a", cx - 4, gy - 3, 8, 3); R(g, "#7a5a36", cx - 2, gy - 4, 4, 1); return; }
  if (P.kind === "tree") {
    const th = [0, 6, 14, 22, 28][s], tw = [0, 2, 3, 4, 4][s], cr = [0, 0, 6, 9, 12][s];
    R(g, "#6b4426", cx - Math.floor(tw / 2), gy - th, tw, th);
    if (s === 1) { R(g, "#4caf50", cx - 1, gy - th - 3, 2, 3); R(g, "#4caf50", cx - 3, gy - th - 1, 2, 2); R(g, "#4caf50", cx + 1, gy - th - 1, 2, 2); return; }
    const cy = gy - th - cr + 2;
    disc(g, shade(P.c1, 0.82), cx + 1, cy + 1, cr); disc(g, P.c1, cx - 1, cy - 1, cr - 1);
    if (s === 4) [[-5, -3], [4, -5], [0, 2], [-3, 5], [6, 1], [2, -8], [-7, 2]].forEach(([dx, dy]) => R(g, P.c2, cx + dx * cr / 12, cy + dy * cr / 12, 2, 2));
    return;
  }
  const sh = [0, 6, 12, 16, 20][s];
  R(g, "#3f9a49", cx - 1, gy - sh, 2, sh);
  if (s >= 2) { R(g, "#4caf50", cx - 5, gy - Math.floor(sh / 2), 4, 2); R(g, "#4caf50", cx + 1, gy - Math.floor(sh / 2) - 2, 4, 2); }
  if (s === 1) R(g, "#79c46b", cx - 1, gy - sh - 2, 3, 2);
  else if (s === 2) R(g, "#79c46b", cx - 2, gy - sh - 3, 4, 3);
  else if (s === 3) { R(g, P.c1, cx - 2, gy - sh - 4, 4, 4); R(g, "#79c46b", cx - 3, gy - sh, 6, 2); }
  else {
    const y = gy - sh - 4, d = P.big ? 5 : 4;
    R(g, P.c1, cx - 1, y - d, 3, 3); R(g, P.c1, cx - 1, y + 2, 3, 3); R(g, P.c1, cx - d, y - 1, 3, 3); R(g, P.c1, cx + d - 2, y - 1, 3, 3);
    if (P.big) { R(g, P.c1, cx - 4, y - 4, 2, 2); R(g, P.c1, cx + 3, y - 4, 2, 2); R(g, P.c1, cx - 4, y + 3, 2, 2); R(g, P.c1, cx + 3, y + 3, 2, 2); R(g, P.c2, cx - 3, y - 3, 7, 7); }
    else R(g, P.c2, cx - 2, y - 2, 4, 4);
  }
}

/* ───────── 物品圖（w×h 的格子，底部中央＝地面位置）───────── */
const BOOKS = ["#c33", "#3a6fd0", "#e8c15a", "#3a9e4d", "#8a4fc3"];
function car(g, w, Ht, bh, ch, cw, cx, body, glass) {
  R(g, "#00000040", 1, Ht - 2, w - 2, 2);
  R(g, body, 0, Ht - 3 - bh, w, bh); R(g, body, cx, Ht - 3 - bh - ch, cw, ch);
  R(g, glass, cx + 1, Ht - 3 - bh - ch + 1, cw - 2, ch - 1); R(g, body, cx + Math.floor(cw / 2), Ht - 3 - bh - ch + 1, 1, ch - 1);
  R(g, "#ffe58a", w - 2, Ht - 3 - bh + 1, 2, 2); R(g, "#d33", 0, Ht - 3 - bh + 1, 2, 2);
  for (const x of [4, w - 10]) { R(g, "#15181f", x, Ht - 6, 6, 6); R(g, "#9aa3b0", x + 2, Ht - 4, 2, 2); }
}
const ring = (g, x, y, d) => { R(g, "#222", x + 1, y, d - 2, 1); R(g, "#222", x + 1, y + d - 1, d - 2, 1); R(g, "#222", x, y + 1, 1, d - 2); R(g, "#222", x + d - 1, y + 1, 1, d - 2); };
const fountain = n => {
  const w = 20 + n * 12, h = 14 + n * 9;
  return {
    w, h, draw: (g, t) => {
      R(g, "#8f98a6", 0, h - 8, w, 8); R(g, "#5fb8e8", 2, h - 8, w - 4, 4); R(g, "#b7c0cc", 0, h - 9, w, 2);
      let y = h - 8;
      for (let i = 1; i <= n; i++) { const bw = Math.round(w * (1 - i * 0.3)), bx = Math.round((w - bw) / 2); R(g, "#c8d0dc", w / 2 - 2, y - 7, 4, 7); R(g, "#8f98a6", bx, y - 10, bw, 3); R(g, "#5fb8e8", bx + 1, y - 10, bw - 2, 1); y -= 10; }
      if (n >= 3) R(g, "#f6d365", w / 2 - 2, y - 4, 4, 4);
      for (let k = 0; k < 6; k++) { const p = ((t / 110) + k * 3) % 14, dx = (k % 2 ? 1 : -1) * (p * 0.5 + 1); R(g, "#cdeefc", w / 2 + dx, y - p + 2, 1, 2); }
    }
  };
};
const ART = {
  pc: { w: 40, h: 40, draw: (g, t, T) => { R(g, T.desk, 0, 24, 40, 5); R(g, T.deskD, 2, 29, 36, 11); R(g, "#555d6e", 18, 19, 4, 5); R(g, "#2a2f3c", 11, 3, 18, 16); R(g, "#111826", 13, 5, 14, 12); const cl = ["#7fe3a8", "#7fb8ff", "#ffd86b"]; for (let i = 0; i < 4; i++) R(g, cl[(i + Math.floor(t / 800)) % 3], 14, 7 + i * 3, 3 + ((i * 7 + Math.floor(t / 400)) % 8), 1); R(g, "#e8ecf2", 6, 22, 8, 2); } },
  notebook: { w: 22, h: 24, draw: (g, t, T) => { R(g, T.desk, 0, 12, 22, 3); R(g, T.deskD, 2, 15, 3, 9); R(g, T.deskD, 17, 15, 3, 9); R(g, "#c9a45e", 4, 6, 14, 6); R(g, "#fff", 5, 7, 6, 4); R(g, "#fff", 11, 7, 6, 4); R(g, "#8a6a2a", 10, 6, 1, 6); } },
  shelf: { w: 24, h: 42, draw: g => { R(g, "#5a3a22", 0, 0, 24, 42); for (let r = 0; r < 4; r++) { R(g, "#3a2616", 1, 10 + r * 10, 22, 1); for (let i = 0; i < 5; i++) R(g, BOOKS[(r * 2 + i) % 5], 2 + i * 4, 2 + r * 10 + (i % 2), 3, 8 - (i % 2)); } } },
  kitchen: { w: 36, h: 34, draw: (g, t) => { R(g, "#e8edf2", 0, 0, 12, 34); R(g, "#c5ccd6", 1, 12, 10, 1); R(g, "#8a96a6", 9, 5, 1, 5); R(g, "#8a96a6", 9, 18, 1, 6); R(g, "#c9a56a", 12, 16, 24, 18); R(g, "#9c7a48", 12, 16, 24, 2); R(g, "#444b58", 15, 13, 10, 3); R(g, "#e44", 17, 12, 2, 1); if (Math.floor(t / 400) % 2) R(g, "#ffb347", 20, 10, 2, 2); R(g, "#6b4a2a", 14, 22, 20, 1); R(g, "#6b4a2a", 24, 22, 1, 12); } },
  sofa: { w: 36, h: 20, draw: g => { R(g, "#8b4f6b", 2, 0, 32, 12); R(g, "#a15f80", 0, 8, 36, 10); R(g, "#6b3a52", 0, 6, 5, 12); R(g, "#6b3a52", 31, 6, 5, 12); R(g, "#3a2616", 3, 18, 3, 2); R(g, "#3a2616", 30, 18, 3, 2); } },
  tv: { w: 28, h: 26, draw: (g, t) => { R(g, "#2a2f3c", 0, 0, 28, 18); R(g, "#0f1624", 2, 2, 24, 14); const c = ["#7fb8ff", "#e8c15a", "#7fe3a8"][Math.floor(t / 900) % 3]; R(g, c, 4 + (Math.floor(t / 300) % 10), 5, 8, 6); R(g, "#555d6e", 12, 18, 4, 4); R(g, "#3a4560", 6, 22, 16, 4); } },
  piano: { w: 36, h: 28, draw: g => { R(g, "#16181f", 0, 0, 36, 16); R(g, "#0b0c10", 2, 2, 32, 4); R(g, "#f4f4f4", 2, 16, 32, 6); for (let i = 0; i < 8; i++) R(g, "#16181f", 4 + i * 4, 16, 2, 4); R(g, "#16181f", 2, 22, 3, 6); R(g, "#16181f", 31, 22, 3, 6); } },
  aquarium: { w: 30, h: 24, draw: (g, t) => { R(g, "#3a2616", 0, 0, 30, 4); R(g, "#8a96a6", 0, 4, 30, 20); R(g, "#4fb3e0", 1, 5, 28, 17); R(g, "#e8d9a8", 1, 20, 28, 2); const x = (t / 220) % 24; R(g, "#ff9f43", 2 + x, 10, 3, 2); R(g, "#ff9f43", 5 + x, 11, 1, 1); R(g, "#fff", 2 + ((t / 400) % 20), 8, 1, 1); R(g, "#3a9e4d", 5, 15, 2, 5); } },
  mailbox: { w: 10, h: 20, draw: g => { R(g, "#6b4a2a", 4, 8, 2, 12); R(g, "#c0392b", 0, 2, 10, 7); R(g, "#fff", 8, 3, 1, 5); R(g, "#7a241b", 0, 2, 10, 1); } },
  lamp: { w: 8, h: 34, draw: g => { R(g, "#2b3345", 3, 6, 2, 28); R(g, "#2b3345", 1, 32, 6, 2); R(g, "#ffe58a", 1, 0, 6, 6); R(g, "#fff6c8", 2, 1, 4, 3); R(g, "#2b3345", 0, 5, 8, 1); } },
  tree: { w: 28, h: 42, draw: g => { R(g, "#6b4426", 12, 24, 4, 18); disc(g, "#2f8a42", 14, 18, 12); disc(g, "#3a9e4d", 12, 15, 9); } },
  palm: { w: 24, h: 44, draw: (g, t) => { const sw = Math.round(Math.sin(t / 700)); R(g, "#a77c4a", 11, 14, 3, 30); R(g, "#2f9e4f", 2 + sw, 12, 10, 2); R(g, "#2f9e4f", 12, 12 - sw, 10, 2); R(g, "#2f9e4f", 4, 8, 8, 2); R(g, "#2f9e4f", 13, 8, 8, 2); R(g, "#2f9e4f", 9, 4, 6, 2); R(g, "#6b4426", 11, 15, 3, 3); } },
  statue: { w: 16, h: 34, draw: g => { R(g, "#c8d0dc", 1, 26, 14, 8); R(g, "#f6d365", 5, 8, 6, 18); R(g, "#f6d365", 5, 2, 6, 6); R(g, "#e8a317", 4, 0, 8, 2); R(g, "#fff3b0", 6, 10, 1, 8); } },
  deckchair: { w: 22, h: 12, draw: g => { R(g, "#f4f4f4", 0, 3, 22, 4); R(g, "#3a9ad9", 1, 4, 20, 2); R(g, "#f4f4f4", 14, 0, 6, 4); R(g, "#8a96a6", 2, 7, 2, 5); R(g, "#8a96a6", 18, 7, 2, 5); } },
  well: { w: 18, h: 22, draw: g => { R(g, "#8f98a6", 1, 10, 16, 12); R(g, "#5fb8e8", 3, 10, 12, 2); R(g, "#6b4426", 1, 2, 2, 10); R(g, "#6b4426", 15, 2, 2, 10); R(g, "#a77c4a", 0, 0, 18, 3); R(g, "#6b4426", 8, 3, 1, 6); } },
  scarecrow: { w: 20, h: 34, draw: g => { R(g, "#8a6a3a", 9, 10, 2, 24); R(g, "#8a6a3a", 1, 14, 18, 2); R(g, "#d9b44a", 6, 0, 8, 3); R(g, "#d9b44a", 8, 2, 4, 2); R(g, "#f1c9a5", 8, 4, 4, 3); R(g, "#3b5fae", 6, 10, 8, 8); } },
  greenhouse: { w: 50, h: 40, draw: g => { R(g, "#cfe9ef", 0, 14, 50, 26); R(g, "#9fb8c0", 0, 14, 50, 1); R(g, "#b9d6dd", 4, 6, 42, 8); R(g, "#8fb0b8", 10, 0, 30, 6); for (const x of [12, 25, 38]) R(g, "#9fb8c0", x, 14, 1, 26); R(g, "#3a9e4d", 4, 30, 6, 8); R(g, "#e8523a", 6, 28, 2, 2); R(g, "#3a9e4d", 30, 32, 6, 6); R(g, "#f6c22e", 32, 30, 2, 2); R(g, "#8a97a8", 21, 22, 8, 18); R(g, "#6b7686", 22, 23, 6, 17); } },
  windmill: { w: 26, h: 50, draw: (g, t) => { R(g, "#c9b99a", 7, 46, 12, 4); R(g, "#e8e0d0", 9, 22, 8, 26); R(g, "#b5331f", 8, 18, 10, 4); const a = t / 500; for (let k = 0; k < 4; k++) for (let s = 2; s <= 11; s++) R(g, "#fff", 12 + Math.cos(a + k * Math.PI / 2) * s, 20 + Math.sin(a + k * Math.PI / 2) * s, 2, 2); R(g, "#555", 12, 19, 3, 3); } },
  pillar: { w: 10, h: 46, draw: g => { R(g, "#a3162f", 1, 4, 8, 38); R(g, "#7a0f1f", 1, 4, 2, 38); R(g, "#f6d365", 0, 0, 10, 4); R(g, "#f6d365", 0, 42, 10, 4); R(g, "#f6d365", 1, 20, 8, 1); } },
  screen: { w: 80, h: 36, draw: (g, t) => { R(g, "#2b3345", 0, 0, 80, 36); R(g, "#f4f6fa", 2, 2, 76, 32); for (let i = 0; i < 6; i++) { const hh = 6 + ((i * 11 + Math.floor(t / 600)) % 18); R(g, ["#3a6fd0", "#e8c15a", "#3a9e4d"][i % 3], 8 + i * 11, 32 - hh, 7, hh); } R(g, "#9aa3b0", 8, 7, 24, 1); R(g, "#9aa3b0", 8, 10, 16, 1); } },
  table: { w: 100, h: 22, draw: g => { R(g, "#8a5a3a", 0, 4, 100, 10); R(g, "#a9744c", 0, 4, 100, 2); R(g, "#6b4426", 2, 14, 96, 3); R(g, "#6b4426", 4, 17, 4, 5); R(g, "#6b4426", 92, 17, 4, 5); R(g, "#fff", 18, 6, 8, 5); R(g, "#fff", 46, 7, 6, 4); R(g, "#fff", 72, 6, 8, 5); R(g, "#3a6fd0", 30, 6, 4, 3); } },
  chair: { w: 14, h: 18, draw: g => { R(g, "#7a1f2f", 2, 0, 10, 8); R(g, "#a3162f", 1, 8, 12, 5); R(g, "#f6d365", 2, 0, 10, 1); R(g, "#3a2616", 2, 13, 2, 5); R(g, "#3a2616", 10, 13, 2, 5); } },
  lantern: { w: 10, h: 26, draw: (g, t) => { R(g, "#a3162f", 2, 0, 6, 3); R(g, Math.floor(t / 300) % 2 ? "#ffc15e" : "#ffb347", 1, 3, 8, 12); R(g, "#fff1c8", 3, 5, 4, 6); R(g, "#a3162f", 2, 15, 6, 2); R(g, "#3a2616", 4, 17, 2, 9); } },
  bike: { w: 26, h: 14, draw: g => { ring(g, 1, 5, 9); ring(g, 16, 5, 9); R(g, "#e44", 5, 6, 10, 1); R(g, "#e44", 10, 3, 1, 4); R(g, "#222", 9, 2, 4, 1); R(g, "#222", 17, 4, 1, 3); R(g, "#222", 15, 3, 4, 1); } },
  car_hatch: { w: 34, h: 18, draw: g => car(g, 34, 18, 7, 6, 18, 8, "#3a7bd5", "#bfe6fb") },
  car_sedan: { w: 42, h: 18, draw: g => car(g, 42, 18, 7, 6, 22, 10, "#aeb6c4", "#bfe6fb") },
  car_suv: { w: 44, h: 22, draw: g => car(g, 44, 22, 10, 7, 30, 6, "#222b3a", "#9fc6e0") },
  car_sport: { w: 44, h: 16, draw: g => { car(g, 44, 16, 6, 5, 18, 14, "#d6232a", "#bfe6fb"); R(g, "#7a1015", 0, 5, 6, 2); } },
  car_limo: { w: 58, h: 19, draw: g => { car(g, 58, 19, 8, 6, 36, 10, "#f4f4f6", "#9fc6e0"); R(g, "#f6d365", 0, 11, 58, 1); } },
  car_super: { w: 46, h: 14, draw: g => { car(g, 46, 14, 5, 4, 16, 16, "#e9b730", "#1b2430"); R(g, "#fff3b0", 20, 7, 12, 1); } },
  fountain1: fountain(1), fountain2: fountain(2), fountain3: fountain(3)
};
for (const k in ART) { const a = ART[k]; if (!a.w) a.w = 20; }

// 管理員可指定「學習分類」放在地圖上的哪個位置
export const SLOTS = [
  { key: "pc", label: "房子・電腦桌", fit: "mp3", minTier: 0 },
  { key: "kitchen", label: "房子・廚房", fit: "nutrition", minTier: 0 },
  { key: "screen", label: "宮廷會議室・投影幕", fit: "mp3", minTier: 0 },
  { key: "greenhouse", label: "花園・玻璃溫室", fit: "nutrition", minTier: 0 },
  { key: "windmill", label: "花園・風車", fit: "nutrition", minTier: 0 },
  { key: "tv", label: "房子・客廳電視", fit: "mp3", minTier: 3 }
];

/* ───────── 地圖：依房子等級（tier 0～6）產生牆、物品、路徑 ───────── */
export function buildMap(tierIn) {
  const tier = Math.max(0, Math.min(6, tierIn | 0));
  const hw = HW[tier], hh = HH[tier], hx = Math.round(DOOR_X - hw / 2), hy = HY, wallH = 16 + tier * 2;
  const walls = [], solids = [], objs = [];
  function seg(x0, y0, x1, y1, fence) {
    const horiz = x1 - x0 >= y1 - y0, len = horiz ? x1 - x0 : y1 - y0, n = Math.max(1, Math.ceil(len / 30));
    for (let i = 0; i < n; i++) {
      const a = len * i / n, b = len * (i + 1) / n;
      const s = horiz ? { x0: x0 + a, x1: x0 + b, y0, y1 } : { x0, x1, y0: y0 + a, y1: y0 + b };
      s.fence = !!fence; s.h = fence ? 7 : wallH; s.cx = (s.x0 + s.x1) / 2; s.cy = (s.y0 + s.y1) / 2; walls.push(s);
    }
  }
  const hwall = (y, xa, xb, gaps, fence) => { let a = xa; for (const [g0, g1] of gaps) { if (g0 > a) seg(a, y - 3, g0, y + 3, fence); a = g1; } if (a < xb) seg(a, y - 3, xb, y + 3, fence); };
  const vwall = (x, ya, yb, gaps, fence) => { let a = ya; for (const [g0, g1] of gaps) { if (g0 > a) seg(x - 3, a, x + 3, g0, fence); a = g1; } if (a < yb) seg(x - 3, a, x + 3, yb, fence); };
  // 房子（南面中央有門）
  hwall(hy, hx, hx + hw, []); hwall(hy + hh, hx, hx + hw, [[DOOR_X - 18, DOOR_X + 18]]); vwall(hx, hy, hy + hh, []); vwall(hx + hw, hy, hy + hh, []);
  // 花園圍籬（北面有柵門）
  vwall(10, 350, 548, [], true); vwall(630, 350, 548, [], true); hwall(350, 10, 630, [[296, 344]], true); hwall(548, 10, 630, [], true);

  const add = (id, label, x, fy, fp, ex = {}) => {
    const a = ART[id], ob = { id, label, key: id, fx: x, fy, w: a.w, h: a.h, art: a, fw: fp[0], fh: fp[1], sx: x, sy: fy + 16, ...ex };
    objs.push(ob); if (fp[0] > 0) solids.push([x - fp[0] / 2, fy - fp[1], x + fp[0] / 2, fy + 2]); return ob;
  };
  const rnd = Math.round;
  /* 房子裡 */
  add("pc", "電腦桌", hx + 30, hy + 34, [36, 8], { slot: 1, fit: "mp3", sx: hx + 30, sy: hy + 50 });
  add("notebook", "我的筆記", hx + hw / 2, hy + 28, [18, 8], { link: "notes", sx: hx + hw / 2, sy: hy + 44 });
  add("shelf", "閱讀書櫃", hx + hw - 28, hy + 36, [22, 8], { link: "reading", sx: hx + hw - 28, sy: hy + 52 });
  add("kitchen", "廚房", hx + 22, hy + hh - 18, [30, 10], { slot: 1, fit: "nutrition", sx: hx + 50, sy: hy + hh - 20 });
  let rug = null;
  if (tier >= 2) { add("sofa", "沙發", hx + hw - 40, hy + hh - 16, [34, 10], { decor: 1 }); rug = { x0: rnd(hx + hw / 2 - 46), y0: rnd(hy + hh * 0.5), x1: rnd(hx + hw / 2 + 46), y1: rnd(hy + hh * 0.5 + 44) }; }
  if (tier >= 3) add("tv", "客廳電視", hx + hw - 40, rnd(hy + hh * 0.52), [26, 6], { slot: 1, fit: "mp3", sy: rnd(hy + hh * 0.52) + 14, sx: hx + hw - 40 });
  if (tier >= 4) add("piano", "鋼琴", hx + 70, rnd(hy + hh * 0.55), [34, 8], { decor: 1 });
  if (tier >= 5) add("aquarium", "水族箱", hx + 130, rnd(hy + hh * 0.5), [28, 6], { decor: 1 });
  /* 前院 */
  add("mailbox", "信箱", 372, 326, [8, 6], { mail: 1, sx: 372, sy: 338 });
  if (tier >= 2) { add("lamp", "路燈", 296, 310, [4, 4], { decor: 1 }); add("lamp", "路燈", 344, 310, [4, 4], { decor: 1 }); }
  if (tier === 0) add("bike", "腳踏車", 496, 262, [22, 8], { decor: 1 });
  if (tier === 1) add("car_hatch", "小客車", 500, 252, [34, 14], { decor: 1 });
  if (tier === 2) add("car_sedan", "房車", 500, 252, [42, 14], { decor: 1 });
  if (tier === 3) add("car_suv", "休旅車", 500, 252, [44, 16], { decor: 1 });
  if (tier === 4) add("car_sport", "跑車", 500, 252, [44, 12], { decor: 1 });
  if (tier === 5) add("car_limo", "豪華房車", 500, 252, [58, 14], { decor: 1 });
  if (tier >= 6) { add("car_super", "黃金超跑", 500, 232, [46, 10], { decor: 1 }); add("car_limo", "豪華房車", 500, 270, [58, 14], { decor: 1 }); }
  if (tier === 3) add("fountain1", "噴泉", 250, 326, [28, 12], { decor: 1 });
  if (tier === 4) add("fountain2", "噴泉", 250, 326, [40, 16], { decor: 1 });
  if (tier >= 5) add("fountain3", "噴泉", 250, 324, [52, 20], { decor: 1 });
  let pool = null;
  if (tier >= 4) {
    pool = tier >= 5 ? { x0: 36, y0: 176, x1: 156, y1: 256 } : { x0: 44, y0: 190, x1: 144, y1: 248 };
    solids.push([pool.x0 - 2, pool.y0 - 2, pool.x1 + 2, pool.y1 + 2]);
    add("palm", "棕櫚樹", 176, 184, [8, 6], { decor: 1 }); add("palm", "棕櫚樹", 24, 150, [8, 6], { decor: 1 }); add("palm", "棕櫚樹", 24, 292, [8, 6], { decor: 1 });
  }
  if (tier >= 5) { add("deckchair", "躺椅", 60, 274, [18, 8], { decor: 1 }); add("deckchair", "躺椅", 100, 274, [18, 8], { decor: 1 }); }
  if (tier >= 6) { add("statue", "黃金雕像", 420, 322, [12, 8], { decor: 1 }); add("statue", "黃金雕像", 206, 322, [12, 8], { decor: 1 }); }
  [[60, 70], [230, 60], [380, 76], [596, 196], [600, 300], [30, 326]].forEach(([x, y]) => add("tree", "樹", x, y, [8, 6], { decor: 1 }));
  /* 宮廷會議室（東北遠處，半開放） */
  [[466, 34], [616, 34], [466, 132], [541, 132], [616, 132]].forEach(([x, y]) => add("pillar", "紅柱", x, y, [8, 6], { decor: 1 }));
  add("screen", "投影幕", 541, 40, [60, 6], { slot: 1, fit: "mp3", sx: 541, sy: 56 });
  add("table", "會議長桌", 541, 92, [96, 14], { decor: 1, tip: "會議長桌・點椅子坐下開會" });
  add("lantern", "宮燈", 500, 146, [4, 4], { decor: 1 }); add("lantern", "宮燈", 582, 146, [4, 4], { decor: 1 });
  [505, 529, 553, 577].forEach((x, i) => { add("chair", `座位 ${i + 1}`, x, 66, [0, 0], { seat: i + 1, sx: x, sy: 66 }); add("chair", `座位 ${i + 5}`, x, 104, [0, 0], { seat: i + 5, sx: x, sy: 104 }); });
  /* 花園 */
  add("well", "水井", 30, 372, [14, 8], { decor: 1 }); add("scarecrow", "稻草人", 440, 375, [8, 6], { decor: 1 });
  add("greenhouse", "玻璃溫室", 540, 456, [46, 12], { slot: 1, fit: "nutrition", sx: 540, sy: 474 });
  add("windmill", "風車", 592, 392, [10, 6], { slot: 1, fit: "nutrition", sx: 592, sy: 408 });
  const plots = PLOT_POS.map((p, i) => ({ plot: 1, i, fx: p.x, fy: p.y, sx: p.x, sy: p.y, unlocked: i < PLOT_COUNT[tier] }));

  const blocked = (x, y) => {
    if (x < 8 || x > WW - 8 || y < 8 || y > WH - 8) return true;
    for (const w of walls) if (x > w.x0 - R_BODY && x < w.x1 + R_BODY && y > w.y0 - R_BODY && y < w.y1 + R_BODY) return true;
    for (const s of solids) if (x > s[0] - R_BODY && x < s[2] + R_BODY && y > s[1] - R_BODY && y < s[3] + R_BODY) return true;
    return false;
  };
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
        if (di && dj && !(ok(i + di, j) && ok(i, j + dj))) continue;
        prev[nk] = k; q.push(nk);
      }
    }
    const pts = []; for (let k = best; k !== -1; k = prev[k]) pts.push({ x: (k % GW) * CS + CS / 2, y: ((k / GW) | 0) * CS + CS / 2 });
    pts.reverse(); pts[0] = { x: sx, y: sy };
    if (!blocked(tx, ty) && ci(tx) === (best % GW) && cj(ty) === ((best / GW) | 0)) pts.push({ x: tx, y: ty });
    const out = []; let a = pts[0], i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !los(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j; }
    return out;
  }
  const inter = objs.filter(b => b.slot || b.link || b.mail || b.seat).concat(plots.filter(p => p.unlocked));
  const areaAt = (x, y) => {
    if (x > hx && x < hx + hw && y > hy && y < hy + hh) return "房子";
    if (x >= PAV.x0 - 6 && x <= PAV.x1 + 6 && y >= PAV.y0 - 6 && y <= PAV.y1 + 6) return "宮廷會議室";
    if (pool && x > pool.x0 - 10 && x < pool.x1 + 10 && y > pool.y0 - 10 && y < pool.y1 + 30) return "泳池";
    if (y > 350) return "花園";
    return "庭院";
  };
  return {
    tier, hx, hy, hw, hh, walls, solids, objs, plots, inter, pool, rug, wallH, blocked, findPath, areaAt,
    spawn: { x: DOOR_X, y: hy + hh + 16 },
    spots: { house: { x: DOOR_X, y: hy + hh - 26 }, garden: { x: 320, y: 372 }, meeting: { x: 505, y: 118 } }
  };
}

/* ───────── 世界引擎 ───────── */
export function createWorld(o) {
  const c = o.canvas, g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  const ac = new AbortController(), sig = { signal: ac.signal };
  const T0 = Date.now(), SPEED = 70, CX = W / 2, CY = H * 0.62, K = 0.65;
  let M = null, tier = -1, groundCv = null, wallCol = null;
  let pos = { x: DOOR_X, y: 320 }, path = [], face = 1, raf = 0, last = 0, near = null, sitting = null, pendingSit = null;
  let map = {}, unplaced = [], ang = 0, angT = 0, areaName = "", chips = [], drag = null, roofA = 0.93;

  /* 靜態地面（每次房子升級重畫一次） */
  function paintGround(T) {
    const gc = groundCv.getContext("2d"); gc.imageSmoothingEnabled = false;
    const F = (col, x, y, w, h) => { gc.fillStyle = col; gc.fillRect(x, y, w, h); };
    for (let ty = 0; ty < WH; ty += 32) for (let tx = 0; tx < WW; tx += 32) F(((tx + ty) / 32) % 2 ? "#66b354" : "#6dbb5a", tx, ty, 32, 32);
    for (let ty = 350; ty < WH; ty += 32) for (let tx = 0; tx < WW; tx += 32) F(((tx + ty) / 32) % 2 ? "#5ca24b" : "#62aa51", tx, ty, 32, 32);
    const { hx, hy, hw, hh } = M;
    F("#cbbd9a", 308, hy + hh, 24, 380 - (hy + hh)); for (let y = hy + hh; y < 380; y += 8) F("#b5a784", 308, y, 24, 1);
    if (M.tier >= 1) { F("#9aa0aa", 462, 214, 76, 72); F("#8a909a", 462, 214, 76, 2); } else { F("#9aa0aa", 478, 246, 36, 28); }
    F(T.floor, hx, hy, hw, hh);
    for (let ty = 0; ty < hh; ty += 16) for (let tx = 0; tx < hw; tx += 16) if (((tx + ty) / 16) % 2) F(T.floor2, hx + tx, hy + ty, Math.min(16, hw - tx), Math.min(16, hh - ty));
    F(T.accent, DOOR_X - 18, hy + hh - 2, 36, 4);
    if (M.rug) { const r = M.rug; F("#8e1a2a", r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); F(T.accent, r.x0, r.y0, r.x1 - r.x0, 2); F(T.accent, r.x0, r.y1 - 2, r.x1 - r.x0, 2); F("#a3162f", r.x0 + 6, r.y0 + 6, r.x1 - r.x0 - 12, r.y1 - r.y0 - 12); }
    if (M.pool) { const p = M.pool; F("#e9e4d6", p.x0 - 5, p.y0 - 5, p.x1 - p.x0 + 10, p.y1 - p.y0 + 10); F("#cfc8b6", p.x0 - 5, p.y1 + 3, p.x1 - p.x0 + 10, 2); }
    // 宮廷會議室平台
    for (let ty = PAV.y0; ty < PAV.y1; ty += 12) for (let tx = PAV.x0; tx < PAV.x1; tx += 12) F(((tx + ty) / 12) % 2 ? "#cfc8b8" : "#d8d2c4", tx, ty, Math.min(12, PAV.x1 - tx), Math.min(12, PAV.y1 - ty));
    F("#f6d365", PAV.x0 - 3, PAV.y0 - 3, PAV.x1 - PAV.x0 + 6, 3); F("#f6d365", PAV.x0 - 3, PAV.y1, PAV.x1 - PAV.x0 + 6, 3); F("#f6d365", PAV.x0 - 3, PAV.y0, 3, PAV.y1 - PAV.y0); F("#f6d365", PAV.x1, PAV.y0, 3, PAV.y1 - PAV.y0);
    F("#c9c2b0", 520, 140, 42, 6); F("#b8b19f", 524, 146, 34, 5);
    F("#8e1a2a", 480, 60, 122, 52); F("#f6d365", 480, 60, 122, 2); F("#f6d365", 480, 110, 122, 2); F("#a3162f", 486, 66, 110, 40);
    // 花園圍籬內的小徑
    F("#cbbd9a", 308, 350, 24, 30);
  }

  function rebuild() {
    const T = o.theme(); if (M && T.tier === tier) return;
    const first = !M; tier = T.tier; M = buildMap(tier);
    groundCv = document.createElement("canvas"); groundCv.width = WW; groundCv.height = WH; paintGround(T);
    wallCol = { sides: [0.78, 0.86, 0.95, 1.05].map(f => shade(T.wall, f)), top: shade(T.wall, 1.18) };
    if (first || M.blocked(pos.x, pos.y)) pos = { x: M.spawn.x, y: M.spawn.y };
    path = []; sitting = null; pendingSit = null; near = null;
  }

  /* 把學習分類放進場景物品 */
  function assign() {
    const cats = o.cats(); map = {}; const used = new Set(), avail = M.objs.filter(b => b.slot);
    cats.forEach(cat => { if (cat.spot && avail.some(b => b.key === cat.spot) && !map[cat.spot]) { map[cat.spot] = cat; used.add(cat.id); } });
    const rest = cats.filter(cat => !used.has(cat.id)), free = () => avail.filter(b => !map[b.key]);
    rest.forEach(cat => { const s = free().find(x => x.fit === cat.type); if (s) { map[s.key] = cat; used.add(cat.id); } });
    rest.filter(cat => !used.has(cat.id)).forEach(cat => { const s = free()[0]; if (s) { map[s.key] = cat; used.add(cat.id); } });
    unplaced = cats.filter(cat => !used.has(cat.id));
  }
  const stand = () => { sitting = null; pendingSit = null; prompt(); };
  const walkTo = (x, y) => { sitting = null; pendingSit = null; path = M.findPath(pos.x, pos.y, x, y); if (near) { near = null; prompt(); } };
  function plotInfo(b) {
    const slot = o.garden().plots[b.i];
    if (!slot) return { name: `花圃 ${b.i + 1}・空地`, acts: [{ label: "種植", fn: () => o.plant(b.i) }] };
    const P = PLANT_BY[slot.p];
    if (slot.w >= P.need) return { name: `${P.name}成熟了！`, acts: [{ label: `收成 +${P.coin} coin`, fn: () => o.harvest(b.i) }] };
    return { name: `${P.name}　💧 ${slot.w}/${P.need}`, acts: [{ label: "澆 5 滴", fn: () => o.waterPlot(b.i, 5) }, { label: "澆滿", fn: () => o.waterPlot(b.i, 999) }] };
  }
  function seatInfo(b) {
    if (sitting === b) {
      const sc = M.objs.find(x => x.key === "screen"), si = sc && info(sc), acts = [{ label: "起身", fn: stand }];
      if (si) acts.push({ label: (si.lock ? "申請進入：" : "投影幕：") + si.name, fn: si.acts[0].fn });
      return { name: `座位 ${b.seat}・開會中`, acts };
    }
    return { name: `座位 ${b.seat}`, acts: [{ label: "坐下開會", fn: () => { walkTo(b.sx, b.sy); pendingSit = b; } }] };
  }
  function info(b) {
    if (b.plot) return plotInfo(b);
    if (b.seat) return seatInfo(b);
    if (b.link) return { name: b.label, acts: [{ label: "打開", fn: () => o.openView(b.link) }] };
    if (b.mail) return unplaced.length ? { name: "信箱・其他分類", acts: unplaced.slice(0, 6).map(cat => ({ label: (o.allowed(cat) ? "" : "🔒 ") + cat.name, fn: () => o.openCat(cat.id) })) } : null;
    if (b.slot) { const cat = map[b.key]; if (!cat) return null; const lock = !o.allowed(cat); return { name: cat.name, lock, acts: [{ label: lock ? "申請進入" : "進入學習", fn: () => o.openCat(cat.id) }] }; }
    return null;
  }
  function tags() {
    o.tagsEl.innerHTML = ""; chips = [];
    M.objs.forEach(b => {
      let txt = null, cls = "obj";
      if (b.tip) { txt = b.tip; cls = "tip"; }
      else if (b.slot || b.link || b.mail) { const i = info(b); if (i) txt = (i.lock ? "🔒 " : "") + i.name; }
      if (!txt) return;
      const el = document.createElement("span"); el.className = "g-tag " + cls; el.textContent = txt; o.tagsEl.appendChild(el); chips.push({ ob: b, el, arrow: cls === "obj" });
    });
  }
  function prompt() {
    const p = o.promptEl, i = near && info(near);
    if (!i) { p.classList.add("hidden"); p.innerHTML = ""; return; }
    p.innerHTML = `<span>${i.lock ? "🔒 " : ""}${o.esc(i.name)}</span><div class="g-acts">${i.acts.map((a, k) => `<button type="button" class="btn btn-primary btn-small" data-k="${k}">${o.esc(a.label)}</button>`).join("")}</div>`;
    p.classList.remove("hidden");
    p.querySelectorAll("button").forEach(b => b.onclick = () => i.acts[Number(b.dataset.k)].fn());
  }

  /* 操作：點一下＝走過去（或執行）；左右拖曳＝旋轉視角 */
  c.style.touchAction = "pan-y";
  c.addEventListener("pointerdown", e => { drag = { x: e.clientX, a: angT, moved: false }; try { c.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ } }, sig);
  c.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; if (drag.moved) angT = drag.a - dx * 0.012; }, sig);
  c.addEventListener("pointercancel", () => { drag = null; }, sig);
  c.addEventListener("pointerup", e => { const d = drag; drag = null; if (d && !d.moved) tap(e); }, sig);
  function activate(b) {
    if (near === b && !path.length) { const i = info(b); if (i) i.acts[0].fn(); return; }
    walkTo(b.sx, b.sy);
    if (b.seat) pendingSit = b;
  }
  function tap(e) {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const P = (wx, wy) => { const dx = wx - pos.x, dy = wy - pos.y; return [CX + dx * cs + dy * sn, CY + (-dx * sn + dy * cs) * K]; };
    const G = o.garden();
    let pick = null, pd = 1e9;
    for (const b of M.inter) {
      if (!b.plot && !b.seat && !info(b)) continue;
      const [sx, sy] = P(b.fx, b.fy);
      let bw = b.w, bh = b.h, by = sy;
      if (b.plot) { const s = G.plots[b.i]; if (!s) continue; bw = 28; bh = plantH(PLANT_BY[s.p], stageOf(s, PLANT_BY[s.p])); by = sy + 6; }
      if (x >= sx - bw / 2 - 3 && x <= sx + bw / 2 + 3 && y >= by - bh - 3 && y <= by + 4) { const d = Math.hypot(x - sx, y - by + bh / 2); if (d < pd) { pd = d; pick = b; } }
    }
    if (pick) { activate(pick); return; }
    const rx = x - CX, ry = (y - CY) / K, wx = pos.x + rx * cs - ry * sn, wy = pos.y + rx * sn + ry * cs;
    const pl = M.plots.find(p => p.unlocked && Math.abs(wx - p.fx) <= 18 && Math.abs(wy - p.fy) <= 16);
    if (pl) { activate(pl); return; }
    walkTo(wx, wy);
  }
  const root = o.rootEl || c.parentElement;
  root.querySelectorAll("[data-rot]").forEach(b => b.onclick = () => { angT += Number(b.dataset.rot) * Math.PI / 6; });
  const compass = root.querySelector("#gCompass");
  if (compass) compass.onclick = () => { angT = Math.round(angT / (2 * Math.PI)) * 2 * Math.PI; };

  const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.strokeStyle = fill; g.lineWidth = 1; g.fill(); g.stroke(); };
  const FSIDE = ["#7a5a34", "#8a6a3e", "#9a7a4a", "#b08a52"];

  // 宮廷屋頂（人在裡面時變透明）
  function roofPolys(P) {
    const x0 = PAV.x0 - 10, y0 = PAV.y0 - 10, x1 = PAV.x1 + 10, y1 = PAV.y1 + 10, cxm = (x0 + x1) / 2, cym = (y0 + y1) / 2, Eh = 40, Rh = 58;
    const E = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => { const p = P(a, b); return [p[0], p[1] - Eh, p[2]]; });
    const A = P(cxm - 44, cym), B = P(cxm + 44, cym), r0 = [A[0], A[1] - Rh, A[2]], r1 = [B[0], B[1] - Rh, B[2]];
    const faces = [[E[0], E[1], r1, r0], [E[1], E[2], r1], [E[2], E[3], r0, r1], [E[3], E[0], r0]].map(f => ({ f, d: f.reduce((s, p) => s + p[2], 0) / f.length }));
    faces.sort((p, q) => p.d - q.d);
    return { E, r0, r1, faces, top: Math.max(...E.map(p => p[2])) };
  }
  function drawRoof(rp, alpha) {
    g.globalAlpha = alpha;
    rp.faces.forEach((fc, i) => poly(fc.f.map(p => [p[0], p[1]]), ["#8e1f1a", "#b3322a", "#a02a24", "#c4413a"][i % 4]));
    g.strokeStyle = "#f6d365"; g.lineWidth = 1.5; g.beginPath(); rp.E.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(rp.r0[0], rp.r0[1]); g.lineTo(rp.r1[0], rp.r1[1]); g.stroke();
    rect(g, "#f6d365", (rp.r0[0] + rp.r1[0]) / 2 - 2, (rp.r0[1] + rp.r1[1]) / 2 - 6, 4, 6);
    rp.E.forEach(p => { rect(g, "#f6d365", p[0] - 2, p[1] - 3, 4, 3); });
    g.globalAlpha = 1;
  }

  function frame(now) {
    if (!c.offsetParent) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    const t = Date.now() - T0, T = o.theme();
    if (T.tier !== tier) { rebuild(); assign(); tags(); prompt(); }
    ang += (angT - ang) * 0.3;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    let moving = false;
    if (path.length) {
      const p = path[0], dx = p.x - pos.x, dy = p.y - pos.y, d = Math.hypot(dx, dy), step = SPEED * dt; moving = true;
      const vsx = dx * cs + dy * sn; if (Math.abs(vsx) > 0.25 * d) face = vsx < 0 ? -1 : 1;
      if (d <= step) { pos.x = p.x; pos.y = p.y; path.shift(); } else { pos.x += dx / d * step; pos.y += dy / d * step; }
    }
    if (!moving && pendingSit) {
      const s = pendingSit; pendingSit = null;
      if (Math.hypot(pos.x - s.sx, pos.y - s.sy) < 12) { sitting = s; pos.x = s.sx; pos.y = s.sy; near = s; prompt(); }
    }
    let n = null;
    if (sitting) n = sitting;
    else if (!moving) { let bd = 14; for (const b of M.inter) { const d = Math.hypot(pos.x - b.sx, pos.y - b.sy); if (d < bd && (b.plot || b.seat || info(b))) { bd = d; n = b; } } }
    if (n !== near) { near = n; prompt(); }
    const an = M.areaAt(pos.x, pos.y); if (an !== areaName) { areaName = an; o.whereEl.textContent = "📍 " + an; }
    const P = (wx, wy) => { const dx = wx - pos.x, dy = wy - pos.y, ry = -dx * sn + dy * cs; return [CX + dx * cs + dy * sn, CY + ry * K, ry]; };

    // 地面
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    g.setTransform(cs, -K * sn, sn, K * cs, CX - cs * pos.x - sn * pos.y, CY + K * sn * pos.x - K * cs * pos.y);
    g.imageSmoothingEnabled = true; g.drawImage(groundCv, 0, 0); g.imageSmoothingEnabled = false;
    if (M.pool) {
      const p = M.pool, pw = p.x1 - p.x0, ph = p.y1 - p.y0;
      g.fillStyle = "#3fb6e0"; g.fillRect(p.x0, p.y0, pw, ph); g.fillStyle = "#5fcdf0";
      for (let k = 0; k < 7; k++) g.fillRect(p.x0 + ((k * 23 + t / 60) % (pw - 14)), p.y0 + 6 + k * (ph - 12) / 7, 14, 2);
    }
    const G = o.garden();
    for (const pl of M.plots) {
      const s = pl.unlocked ? G.plots[pl.i] : null;
      if (!pl.unlocked) { g.fillStyle = "#6f8a5e"; g.fillRect(pl.fx - 17, pl.fy - 14, 34, 28); g.fillStyle = "#5f7a50"; g.fillRect(pl.fx - 15, pl.fy - 12, 30, 24); continue; }
      const wet = s ? Math.min(1, s.w / PLANT_BY[s.p].need) : 0;
      g.fillStyle = "#4a3320"; g.fillRect(pl.fx - 18, pl.fy - 15, 36, 30);
      g.fillStyle = wet > 0.05 ? "#5a3e26" : "#7a5a36"; g.fillRect(pl.fx - 16, pl.fy - 13, 32, 26);
      g.fillStyle = wet > 0.05 ? "#4a3220" : "#6b4a2a"; for (let k = 0; k < 4; k++) g.fillRect(pl.fx - 14, pl.fy - 10 + k * 6, 28, 2);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);

    // 牆、物品、植物、角色、屋頂：依「離鏡頭遠近」由遠到近畫
    const items = [];
    for (const w of M.walls) {
      const [sx, sy, d] = P(w.cx, w.cy); if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 100) continue;
      items.push({ d, f: () => {
        const pts = [[w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1], [w.x0, w.y1]].map(p => P(p[0], p[1]));
        const edges = [0, 1, 2, 3].map(i => ({ a: pts[i], b: pts[(i + 1) % 4], d: pts[i][2] + pts[(i + 1) % 4][2] })).sort((p, q) => p.d - q.d);
        edges.forEach((e, k) => poly([[e.a[0], e.a[1]], [e.b[0], e.b[1]], [e.b[0], e.b[1] - w.h], [e.a[0], e.a[1] - w.h]], w.fence ? FSIDE[k] : wallCol.sides[k]));
        poly(pts.map(p => [p[0], p[1] - w.h]), w.fence ? "#c9a066" : wallCol.top);
      } });
    }
    for (const b of M.objs) {
      const [sx, sy, d] = P(b.fx, b.fy); if (sx < -70 || sx > W + 70 || sy < -10 || sy > H + 90) continue;
      items.push({ d, f: () => { g.save(); g.translate(Math.round(sx - b.w / 2), Math.round(sy - b.h)); b.art.draw(g, t, T); g.restore(); } });
    }
    const mature = [];
    for (const pl of M.plots) {
      if (!pl.unlocked) continue; const s = G.plots[pl.i]; if (!s) continue;
      const Pl = PLANT_BY[s.p], st = stageOf(s, Pl), [sx, sy, d] = P(pl.fx, pl.fy + 6); if (sx < -40 || sx > W + 40 || sy < 0 || sy > H + 60) continue;
      if (st === 4) mature.push({ sx, sy, h: plantH(Pl, 4) });
      items.push({ d, f: () => { g.save(); g.translate(Math.round(sx - 16), Math.round(sy - 46)); drawPlant(g, Pl, st, t); g.restore(); } });
    }
    const L = o.look();
    items.push({ d: 0.01, f: () => drawChar(g, Math.round(CX), Math.round(CY), L, t, moving, face, !!sitting) });
    const inPav = pos.x > PAV.x0 - 12 && pos.x < PAV.x1 + 12 && pos.y > PAV.y0 - 12 && pos.y < PAV.y1 + 12;
    roofA += ((inPav ? 0.2 : 0.93) - roofA) * 0.18;
    const rp = roofPolys(P);
    items.push({ d: rp.top + 0.5, f: () => drawRoof(rp, roofA) });
    items.sort((a, b) => a.d - b.d).forEach(it => it.f());

    // 成熟的植物：閃光 + 跳動箭頭
    const bn = Math.round(Math.sin(t / 250) * 1.5);
    for (const m of mature) {
      const top = m.sy - m.h; rect(g, "#fff3b0", m.sx - 8 + (Math.floor(t / 200) % 3) * 6, top + 6 + (Math.floor(t / 300) % 4) * 3, 1, 1);
      const y = Math.round(top - 8 + bn), x = Math.round(m.sx);
      rect(g, "#f6d365", x - 3, y, 7, 2); rect(g, "#f6d365", x - 2, y + 2, 5, 1); rect(g, "#f6d365", x - 1, y + 3, 3, 1); rect(g, "#a8801f", x, y + 4, 1, 1);
    }
    // 可進入物品：跳動箭頭 + 名稱標籤
    for (const { ob, el, arrow } of chips) {
      const [sx, sy] = P(ob.fx, ob.fy), top = sy - ob.h, vis = sx > -10 && sx < W + 10 && top > 10 && sy < H + 30;
      el.style.display = vis ? "" : "none"; if (!vis) continue;
      el.style.left = (sx / W * 100) + "%"; el.style.top = ((top - 11) / H * 100) + "%";
      if (!arrow) continue;
      const y = Math.round(top - 8 + bn), x = Math.round(sx);
      rect(g, "#f6d365", x - 3, y, 7, 2); rect(g, "#f6d365", x - 2, y + 2, 5, 1); rect(g, "#f6d365", x - 1, y + 3, 3, 1); rect(g, "#a8801f", x, y + 4, 1, 1);
    }
    if (compass) compass.firstElementChild.style.transform = `rotate(${-ang}rad)`;
  }

  rebuild(); assign(); tags(); prompt();
  return {
    start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    destroy() { cancelAnimationFrame(raf); raf = 0; ac.abort(); },
    refresh() { rebuild(); assign(); tags(); prompt(); },   // 分類、權限、花園狀態、獎銜變動後重新整理
    goto(name) { const s = M.spots[name]; if (s) walkTo(s.x, s.y); }
  };
}
