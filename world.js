/* ═════════════ 家園大地圖（真 3D 版：three.js）═════════
   自己的家：房子＋庭院＋花園＋停車位（不再有會議室，公共會議室在「住宅區」）。
   ・房子：共 16 級（每個獎銜一級），外觀與規格由 houses.js 的 HOUSE 決定；走進去時整個畫面會切換成室內視角。
   ・庭院配置（依房子規格自動排）：房子兩側＝涼亭（右）／兒童遊樂區（左）；前院＝泳池（左）、噴泉、停車位（右）。
   ・開車：靠近停車位上的車，按「上車開走」就能開著車在戶外跑；按「下車」把車停在原地。
   ・操作：點地面走路／開車；單指拖曳＝旋轉與俯仰；雙指或滾輪＝縮放。 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { shade, vivid, BREEDS } from "./cat.js";
import { createWeatherFx } from "./weather.js";
import { HOUSE, pavilionFn, playgroundFn, roofMeshes } from "./houses.js";

export const WW = 640, WH = 760, GY = 200;      // GY：花園整體往南移的距離
const R_BODY = 5, DOOR_X = 320, HY = 160;
export const HW = HOUSE.map(h => h.hw), HH = HOUSE.map(h => h.hh);
export const PLOT_COUNT = HOUSE.map(h => h.plots);
export const PLOT_POS = Array.from({ length: 18 }, (_, i) => ({ x: 56 + (i % 6) * 52, y: 400 + GY + Math.floor(i / 6) * 46 }));
export const ROOF = HOUSE.map(h => h.roof);     // 舊程式相容用（屋頂樣式現在由 houses.js 負責）
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const C = c => new THREE.Color(vivid(c));

/* ───────── 3D 積木：把很多小立體合併成一個 Mesh（頂點著色，效能好）───────── */
const UB = new THREE.BoxGeometry(1, 1, 1), US = new THREE.SphereGeometry(1, 14, 10), UC = new THREE.CylinderGeometry(1, 1, 1, 16), UK = new THREE.ConeGeometry(1, 1, 16), UK4 = new THREE.ConeGeometry(1, 1, 4), UH = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const MATG = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), DM = new THREE.Matrix4();
export class Bld {
  constructor(cen) { this.v = []; this.n = []; this.c = []; this.i = []; this.o = 0; this.cen = cen || [0, 0, 0]; }
  geo(g, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); _n3.getNormalMatrix(_m);
    const P = g.attributes.position, N = g.attributes.normal, cl = C(col);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.v.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(cl.r, cl.g, cl.b);
    }
    const ix = g.index; if (ix) for (let k = 0; k < ix.count; k++) this.i.push(ix.getX(k) + this.o); else for (let k = 0; k < P.count; k++) this.i.push(k + this.o);
    this.o += P.count; return this;
  }
  box(c, w, h, d, x = 0, y = 0, z = 0, rx, ry, rz) { return this.geo(UB, c, x, y + h / 2, z, w, h, d, rx, ry, rz); }       // y＝底部
  ell(c, a, b, d, x = 0, y = 0, z = 0, rx, ry, rz) { return this.geo(US, c, x, y, z, a, b, d, rx, ry, rz); }               // y＝中心
  ball(c, r, x = 0, y = 0, z = 0) { return this.geo(US, c, x, y, z, r, r, r); }
  cyl(c, r, h, x = 0, y = 0, z = 0, rx, ry, rz) { return this.geo(UC, c, x, y + h / 2, z, r, h, r, rx, ry, rz); }
  cone(c, r, h, x = 0, y = 0, z = 0, rx, ry, rz) { return this.geo(UK, c, x, y + h / 2, z, r, h, r, rx, ry, rz); }
  pyr(c, r, h, x = 0, y = 0, z = 0) { return this.geo(UK4, c, x, y + h / 2, z, r, h, r, 0, Math.PI / 4, 0); }
  dome(c, r, x = 0, y = 0, z = 0, sy = 1) { return this.geo(UH, c, x, y, z, r, r * sy, r); }
  tcyl(c, rb, rt, h, x = 0, y = 0, z = 0) { return this.geo(new THREE.CylinderGeometry(rt, rb, 1, 16), c, x, y + h / 2, z, 1, h, 1); }
  tor(c, R, t, x = 0, y = 0, z = 0, rx, ry, rz, arc) { return this.geo(new THREE.TorusGeometry(R, t, 6, arc ? 12 : 20, arc || Math.PI * 2), c, x, y, z, 1, 1, 1, rx, ry, rz); }
  tri(c, A, B, D) {
    let nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]);
    const mx = (A[0] + B[0] + D[0]) / 3 - this.cen[0], my = (A[1] + B[1] + D[1]) / 3 - this.cen[1], mz = (A[2] + B[2] + D[2]) / 3 - this.cen[2];
    if (nx * mx + ny * my + nz * mz < 0) { [B, D] = [D, B]; nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1, cl = C(c);
    for (const p of [A, B, D]) { this.v.push(p[0], p[1], p[2]); this.n.push(nx / l, ny / l, nz / l); this.c.push(cl.r, cl.g, cl.b); this.i.push(this.o++); }
    return this;
  }
  quad(c, A, B, D, E) { return this.tri(c, A, B, D).tri(c, A, D, E); }
  mesh(mat = MAT, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.v, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}
const mesh3 = fn => { const b = new Bld(); fn(b); return b.mesh(); };
// 模型工廠：fn(b＝實心積木, gl＝玻璃積木, g＝群組, T＝主題顏色, ob＝物件)；g.userData.upd(t) 可做動畫
const mk3 = fn => (T, ob) => { const g = new THREE.Group(), b = new Bld(), gl = new Bld(); fn(b, gl, g, T || {}, ob || {}); if (b.i.length) g.add(b.mesh()); if (gl.i.length) g.add(gl.mesh(MATG, false)); return g; };
// 會動的螢幕（小畫布貼圖）
function screenPlane(w, h, draw, fps = 3) {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = Math.max(8, Math.round(128 * h / w));
  const cx = cv.getContext("2d"), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); let lf = -1;
  m.userData.tick = t => { const f = Math.floor(t * fps / 1000); if (f === lf) return; lf = f; draw(cx, cv.width, cv.height, f); tx.needsUpdate = true; };
  m.userData.tick(0); return m;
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
// 只要種下去，至少是「幼苗」階段（1）
export const stageOf = (slot, P) => { const f = slot.w / P.need; return f >= 1 ? 4 : f >= 0.66 ? 3 : f >= 0.33 ? 2 : 1; };
const plantH = (P, s) => (P.kind === "tree" ? [8, 18, 28, 38, 46] : [8, 14, 20, 24, 30])[s];
export function plantMesh(P, s) {
  const b = new Bld(), tag = () => { b.box("#a77c4a", 0.9, 7, 0.9, 7.5, 1.5, 2); b.box(P.c1, 3.6, 3.2, 0.9, 7.5, 6, 2); };
  b.cyl("#5a3e26", 7.5, 1.6, 0, 0, 0); b.cyl("#7a5a36", 5.8, 1.3, 0, 1.6, 0);
  if (P.kind === "tree") {
    if (s === 1) { b.cyl("#6b4426", 1, 8, 0, 2, 0); b.ell("#5fd16a", 3.2, 1.3, 2.2, 0, 11.5, 0); b.ell("#4caf50", 3.4, 1.2, 2.2, -2.8, 8.4, 0, 0, 0, 0.45); b.ell("#4caf50", 3.4, 1.2, 2.2, 2.8, 8.4, 0, 0, 0, -0.45); b.ball("#9be08a", 1.5, 0, 13, 0); tag(); }
    else {
      const th = [0, 8, 14, 22, 28][s], tr = [0, 1, 1.7, 2.2, 2.6][s], cr = [0, 0, 6, 9, 12.5][s], cy = 2 + th + cr * 0.55;
      b.tcyl("#6b4426", tr * 1.3, tr, th, 0, 2, 0); b.ball(shade(P.c1, 0.84), cr, 0.8, cy - 0.8, 0.5); b.ball(P.c1, cr * 0.92, -0.8, cy + 0.6, -0.4);
      if (s >= 3) b.ball(shade(P.c1, 1.1), cr * 0.6, cr * 0.45, cy + cr * 0.35, cr * 0.25);
      if (s === 4) [[0.9, 0.2, 0.4], [-0.7, 0.4, 0.7], [0.1, -0.2, 0.95], [0.6, 0.7, 0.3], [-0.95, 0, 0.2], [0.5, -0.5, -0.7]].forEach(([dx, dy, dz]) => b.ball(P.c2, 1.4, dx * cr, cy + dy * cr, dz * cr));
    }
  } else {
    const sh = [0, 6, 12, 17, 22][s], y = 1.5 + sh;
    b.cyl("#3f9a49", 0.9, sh, 0, 1.5, 0); b.ell("#4caf50", 3.2, 0.8, 1.7, -3, 1.5 + sh * 0.4, 0, 0, 0, 0.5); b.ell("#4caf50", 3.2, 0.8, 1.7, 3, 1.5 + sh * 0.55, 0, 0, 0, -0.5);
    if (s === 1) { b.ell("#79c46b", 2.6, 1, 1.4, -2.4, y + 1, 0, 0, 0, 0.6); b.ell("#79c46b", 2.6, 1, 1.4, 2.4, y + 1, 0, 0, 0, -0.6); tag(); }
    else if (s === 2) b.ball("#79c46b", 2.2, 0, y + 1.2, 0);
    else if (s === 3) { b.ball(P.c1, 2.6, 0, y + 1.6, 0); b.ell("#4caf50", 3, 1, 3, 0, y - 0.4, 0); }
    else {
      const n = P.big ? 12 : 6, r = P.big ? 5 : 3.4;
      for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n; b.ell(P.c1, P.big ? 2.8 : 2.3, 1, P.big ? 2.8 : 2.3, Math.cos(a) * r, y + 1.5, Math.sin(a) * r, 0, -a, 0.15); }
      b.ell(P.c2, P.big ? 4.2 : 2.4, 1.6, P.big ? 4.2 : 2.4, 0, y + 2, 0);
    }
  }
  return b.mesh();
}

/* ───────── 車子（可用 coin 購買，也可以開）───────── */
export const CARS = [
  { id: "car_bike", name: "腳踏車", price: 0, minRank: 0 },
  { id: "car_scooter", name: "小綿羊機車", price: 150, minRank: 0 },
  { id: "car_hatch", name: "都會小車", price: 400, minRank: 0 },
  { id: "car_sedan", name: "家用房車", price: 800, minRank: 1 },
  { id: "car_pickup", name: "皮卡貨卡", price: 1000, minRank: 1 },
  { id: "car_van", name: "旅行廂型車", price: 1200, minRank: 1 },
  { id: "car_jeep", name: "越野吉普", price: 1500, minRank: 2 },
  { id: "car_suv", name: "黑色休旅車", price: 2000, minRank: 2 },
  { id: "car_conv", name: "敞篷跑車", price: 2800, minRank: 3 },
  { id: "car_retro", name: "復古老爺車", price: 3200, minRank: 3 },
  { id: "car_sport", name: "紅色跑車", price: 4200, minRank: 4 },
  { id: "car_ev", name: "未來電動車", price: 5200, minRank: 5 },
  { id: "car_monster", name: "怪獸卡車", price: 6500, minRank: 6 },
  { id: "car_limo", name: "白色加長禮車", price: 8000, minRank: 6 },
  { id: "car_super", name: "黃金超跑", price: 12000, minRank: 9 },
  { id: "car_heli", name: "皇家直升機", price: 20000, minRank: 11 }
];
export const CAR_BY = Object.fromEntries(CARS.map(c => [c.id, c]));
// 各車的最高速度（v）與轉向靈敏度（t）
const DRV = { def: { v: 112, t: 3 }, car_bike: { v: 60, t: 2.8 }, car_scooter: { v: 88, t: 3.2 }, car_monster: { v: 92, t: 2.3 }, car_limo: { v: 98, t: 2.2 }, car_van: { v: 100, t: 2.6 }, car_sport: { v: 140, t: 3.3 }, car_ev: { v: 130, t: 3.3 }, car_super: { v: 152, t: 3.4 }, car_heli: { v: 130, t: 2.8 } };

/* ───────── 3D 物品模型表：MODEL[id] = { w, h, mk } ───────── */
export const MODEL = {}, def = (id, w, h, fn) => { MODEL[id] = { w, h, mk: mk3(fn) }; };
const BOOKS = ["#c33", "#3a6fd0", "#e8c15a", "#3a9e4d", "#8a4fc3"];
const WHL = "#15181f";
const wheel = (b, x, y, z, r, sign) => { b.geo(UC, WHL, x, y, z, r, 3.6, r, Math.PI / 2, 0, 0); b.geo(UC, "#aab3bf", x, y, z + sign * 1.9, r * 0.55, 0.6, r * 0.55, Math.PI / 2, 0, 0); };

/* —— 房子裡 —— */
def("pc", 40, 42, (b, gl, g, T) => {
  b.box(T.desk, 40, 3, 24, 0, 19, 0); for (const x of [-17, 17]) for (const z of [-8, 8]) b.box(T.deskD, 3, 19, 3, x, 0, z); b.box(T.deskD, 12, 12, 20, 10, 7, 0);
  b.box("#555d6e", 5, 4, 3, 0, 22, -5); b.box("#2a2f3c", 21, 15, 2.5, 0, 26, -5); b.box("#e8ecf2", 13, 1, 4, 0, 22, 5); b.box("#c9d0da", 3, 1, 4, 10, 22, 5);
  const s = screenPlane(18, 12, (x, w, h, f) => { x.fillStyle = "#111826"; x.fillRect(0, 0, w, h); ["#7fe3a8", "#7fb8ff", "#ffd86b"].forEach((c, i) => { x.fillStyle = c; x.fillRect(8, 8 + i * 22, 20 + ((i * 37 + f * 23) % 80), 10); }); }, 2);
  s.position.set(0, 33.5, -3.7); g.add(s); g.userData.upd = t => s.userData.tick(t);
});
def("notebook", 22, 24, (b, gl, g, T) => {
  b.box(T.desk, 22, 2.5, 16, 0, 12, 0); for (const x of [-8, 8]) for (const z of [-5, 5]) b.box(T.deskD, 2.5, 12, 2.5, x, 0, z);
  b.box("#c9a45e", 14, 1.4, 10, 0, 14.5, 0); b.box("#fff", 6, 0.8, 9, -3.2, 15.9, 0, 0, 0, 0.06); b.box("#fff", 6, 0.8, 9, 3.2, 15.9, 0, 0, 0, -0.06); b.cyl("#ffd24a", 0.6, 7, 8, 15, 4, Math.PI / 2, 0.6, 0);
});
def("shelf", 24, 42, b => {
  b.box("#5a3a22", 24, 42, 1.2, 0, 0, -3.4); for (const x of [-11.3, 11.3]) b.box("#5a3a22", 1.4, 42, 8, x, 0, 0); for (let r = 0; r < 5; r++) b.box("#6b4426", 24, 1.4, 8, 0, r * 10, 0);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) b.box(BOOKS[(r * 2 + i) % 5], 3, 7 + (i % 2), 5, -8 + i * 4, r * 10 + 1.4, 0.5);
});
def("kitchen", 36, 34, (b, gl, g) => {
  b.box("#e8edf2", 12, 34, 13, -12, 0, 0); b.box("#8a96a6", 1, 9, 1, -5.5, 19, 6.8); b.box("#8a96a6", 1, 6, 1, -5.5, 5, 6.8); b.box("#c5ccd6", 11, 0.6, 0.6, -12, 13, 6.6);
  b.box("#c9a56a", 24, 15, 13, 6, 0, 0); b.box("#9c7a48", 25, 2, 14, 6, 15, 0); b.box("#6b4a2a", 20, 0.5, 0.5, 6, 7, 6.6);
  b.cyl("#444b58", 3.2, 0.8, 0, 17, -1); b.cyl("#444b58", 3.2, 0.8, 11, 17, -1); b.cyl("#b0b8c4", 3.4, 5, 11, 17, -1); b.cyl("#8a96a6", 3.6, 0.8, 11, 22, -1); b.ball("#8a96a6", 0.8, 11, 23.2, -1);
  const f = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3, 6), new THREE.MeshBasicMaterial({ color: "#ffb347" })); f.position.set(0, 19, -1); g.add(f);
  g.userData.upd = t => { f.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(t / 120)), 1); };
});
def("sofa", 36, 20, b => {
  b.box("#a15f80", 36, 8, 16, 0, 2, 0); b.box("#8b4f6b", 36, 12, 5, 0, 8, -6); for (const x of [-15.5, 15.5]) b.box("#6b3a52", 5, 13, 16, x, 2, 0);
  b.box("#b8708f", 12, 3, 12, -6.5, 10, 1.5); b.box("#b8708f", 12, 3, 12, 6.5, 10, 1.5); for (const x of [-15, 15]) for (const z of [-6, 6]) b.cyl("#3a2616", 1.2, 2, x, 0, z);
});
def("tv", 28, 28, (b, gl, g) => {
  b.box("#3a4560", 28, 9, 10, 0, 0, 0); b.box("#555d6e", 4, 3, 4, 0, 9, 0); b.box("#2a2f3c", 26, 16, 2.5, 0, 11, 0);
  const s = screenPlane(22, 12, (x, w, h, f) => { x.fillStyle = "#0f1624"; x.fillRect(0, 0, w, h); x.fillStyle = ["#7fb8ff", "#e8c15a", "#7fe3a8"][f % 3]; x.fillRect(10 + (f * 17) % 60, 12, 40, 30); x.fillStyle = "#fff"; x.fillRect(10, h - 10, 60, 4); }, 2);
  s.position.set(0, 19, 1.4); g.add(s); g.userData.upd = t => s.userData.tick(t);
});
def("piano", 36, 28, b => {
  b.box("#16181f", 36, 5, 18, 0, 12, 0); b.box("#0b0c10", 30, 0.6, 12, 0, 17, -1); b.box("#16181f", 34, 1, 12, 0, 18, -4, -0.55, 0, 0);
  for (const [x, z] of [[-15, -6], [15, -6], [0, 6]]) b.cyl("#16181f", 1.4, 12, x, 0, z); b.box("#f4f4f4", 30, 1.6, 5, 0, 14.5, 9); for (let i = 0; i < 7; i++) b.box("#16181f", 1.2, 1.2, 3, -12.6 + i * 4.2, 16, 8.2);
  b.box("#3a2616", 14, 3, 6, 0, 5, 16); for (const x of [-5, 5]) b.box("#3a2616", 1.4, 5, 1.4, x, 0, 16);
});
def("aquarium", 30, 26, (b, gl, g) => {
  b.box("#3a2616", 30, 8, 14, 0, 0, 0); gl.box("#4fb3e0", 28, 15, 12, 0, 8, 0); b.box("#e8d9a8", 28, 2, 12, 0, 8, 0); b.cone("#3a9e4d", 1.6, 8, -8, 10, 2); b.cone("#3a9e4d", 1.3, 6, 7, 10, -2); b.box("#555d6e", 30, 1.2, 14, 0, 23, 0);
  const f = mesh3(k => { k.ell("#ff9f43", 2.4, 1.5, 1, 0, 0, 0); k.cone("#ff9f43", 1.5, 2.6, -2.2, -1.3, 0, 0, 0, Math.PI / 2); k.ball("#fff", 0.45, 1.4, 0.4, 0.8); }); g.add(f);
  g.userData.upd = t => { f.position.set(Math.sin(t / 900) * 10, 15 + Math.sin(t / 500) * 1.6, 0); f.rotation.y = Math.cos(t / 900) > 0 ? 0 : Math.PI; };
});
/* —— 前院 —— */
def("mailbox", 10, 22, b => { b.box("#6b4a2a", 2, 12, 2, 0, 0, 0); b.box("#c0392b", 10, 6, 7, 0, 12, 0); b.cyl("#c0392b", 3.5, 10, 0, 18, 0, 0, 0, Math.PI / 2); b.box("#fff", 0.8, 5, 2, 5.4, 14, 0); });
def("lamp", 8, 38, b => { b.cyl("#2b3345", 3, 2, 0, 0, 0); b.cyl("#2b3345", 0.9, 28, 0, 2, 0); b.ball("#ffe58a", 3.6, 0, 31, 0); b.cone("#2b3345", 4.6, 3, 0, 33, 0); });
def("tree", 28, 44, b => { b.tcyl("#6b4426", 3.2, 2, 26, 0, 0, 0); b.ell("#2f8a42", 11, 10, 11, 0, 28, 0); b.ball("#3a9e4d", 8, -5, 33, 3); b.ball("#3fae4a", 7, 5, 31, -3); b.ball("#2f8a42", 6, 0, 38, 0); });
def("palm", 24, 52, (b, gl, g) => {
  b.cyl("#a77c4a", 2.2, 40, 0, 0, 0, 0, 0, 0.07); b.ball("#6b4426", 1.6, 2, 38, 1.6); b.ball("#6b4426", 1.6, 3.6, 38, -1);
  const lv = mesh3(k => { for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; k.geo(UB, "#2f9e4f", Math.cos(a) * 8, -1.5, Math.sin(a) * 8, 17, 1, 5.5, 0, -a, -0.45); } k.ell("#2f9e4f", 3, 2, 3, 0, 1, 0); });
  lv.position.set(2.8, 41, 0); g.add(lv); g.userData.upd = t => { lv.rotation.z = Math.sin(t / 700) * 0.05; lv.rotation.x = Math.cos(t / 900) * 0.05; };
});
def("statue", 16, 40, b => { b.box("#c8d0dc", 14, 8, 14, 0, 0, 0); b.cyl("#f6d365", 4, 16, 0, 8, 0); b.ell("#f6d365", 6, 2.2, 3, 0, 22, 0); b.ball("#f6d365", 4.2, 0, 28.5, 0); b.cone("#e8a317", 3.8, 4, 0, 31.5, 0); });
def("deckchair", 22, 14, b => { b.box("#3a9ad9", 12, 1.6, 9, -3, 4, 0); b.box("#f4f4f4", 12, 1.6, 9, 7, 6.5, 0, 0, 0, 0.7); for (const z of [-3.6, 3.6]) { b.box("#8a96a6", 1.6, 5, 1.6, -8, 0, z); b.box("#8a96a6", 1.6, 5, 1.6, 3, 0, z); } });
def("well", 18, 24, b => {
  b.tcyl("#8f98a6", 9, 8, 9, 0, 0, 0); b.cyl("#5fb8e8", 6.8, 0.5, 0, 8.6, 0); for (const x of [-8, 8]) b.box("#6b4426", 1.6, 16, 1.6, x, 0, 0);
  b.box("#a77c4a", 12, 1, 13, -4.5, 15.5, 0, 0, 0, 0.5); b.box("#a77c4a", 12, 1, 13, 4.5, 15.5, 0, 0, 0, -0.5); b.cyl("#c9b99a", 0.4, 8, 0, 8, 0); b.cyl("#8a5a3a", 2, 2.5, 0, 6, 0);
});
def("scarecrow", 20, 38, b => {
  b.box("#8a6a3a", 2, 30, 2, 0, 0, 0); b.box("#8a6a3a", 18, 2, 2, 0, 19, 0); b.box("#3b5fae", 8, 11, 5, 0, 12, 0); b.ball("#f1c9a5", 3.6, 0, 28, 0); b.cyl("#d9b44a", 5.5, 0.8, 0, 30.5, 0); b.cone("#d9b44a", 3, 4, 0, 31, 0);
  for (const x of [-9, 9]) b.box("#d9b44a", 2, 3, 2, x, 16, 0);
});
def("greenhouse", 50, 40, (b, gl) => {
  b.box("#8fb0b8", 50, 2, 30, 0, 0, 0); gl.box("#cfe9ef", 50, 16, 30, 0, 2, 0);
  for (const x of [-24.5, -12, 0, 12, 24.5]) { b.box("#8fb0b8", 1.2, 17, 1.2, x, 2, 14.7); b.box("#8fb0b8", 1.2, 17, 1.2, x, 2, -14.7); }
  gl.box("#cfe9ef", 27, 1, 30, -12.4, 22, 0, 0, 0, 0.5); gl.box("#cfe9ef", 27, 1, 30, 12.4, 22, 0, 0, 0, -0.5); b.box("#8fb0b8", 2, 1.4, 30, 0, 27.2, 0);
  b.box("#6b7686", 8, 19, 1, 0, 2, 15.4); b.box("#a77c4a", 40, 4, 8, 0, 2, -8);
  [[-14, "#e8523a"], [-4, "#f6c22e"], [8, "#ff6fa5"], [17, "#c77dff"]].forEach(([x, c]) => { b.cone("#3a9e4d", 3, 8, x, 6, -8); b.ball(c, 1.7, x, 14.6, -8); });
});
def("windmill", 26, 56, (b, gl, g) => {
  b.tcyl("#e8e0d0", 9, 6, 28, 0, 0, 0); b.cone("#b5331f", 8, 10, 0, 28, 0); b.box("#6b4426", 5, 9, 1, 0, 0, 8.6); b.cyl("#555", 1.4, 6, 0, 33, 6, Math.PI / 2);
  const bl = mesh3(k => { k.box("#c9a45e", 2, 38, 1, 0, -19, 0); k.box("#c9a45e", 38, 2, 1, -19, -1, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.geo(UB, "#fff", 4.5 * Math.cos(a) - 12 * Math.sin(a), 4.5 * Math.sin(a) + 12 * Math.cos(a), 0.4, 7, 14, 0.6, 0, 0, a); } });
  bl.position.set(0, 34, 9.5); g.add(bl); g.userData.upd = t => { bl.rotation.z = -t / 600; };
});
/* —— 宮廷會議室（只出現在「住宅區」的公共會議室）—— */
def("pillar", 10, 46, b => { b.box("#f6d365", 10, 3, 10, 0, 0, 0); b.cyl("#a3162f", 4, 38, 0, 3, 0); b.cyl("#f6d365", 4.7, 1.2, 0, 20, 0); b.box("#f6d365", 10, 3, 10, 0, 41, 0); b.box("#c9a45e", 12, 2, 12, 0, 44, 0); });
def("screen", 80, 44, (b, gl, g) => {
  for (const x of [-36, 36]) b.box("#2b3345", 3, 8, 3, x, 0, 0); b.box("#2b3345", 80, 36, 2.4, 0, 8, 0);
  const s = screenPlane(76, 32, (x, w, h, f) => { x.fillStyle = "#f4f6fa"; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const hh = 8 + ((i * 11 + f * 7) % 36); x.fillStyle = ["#3a6fd0", "#e8c15a", "#3a9e4d"][i % 3]; x.fillRect(8 + i * 19, h - 4 - hh, 12, hh); } x.fillStyle = "#9aa3b0"; x.fillRect(6, 6, 50, 3); x.fillRect(6, 12, 34, 3); }, 2);
  s.position.set(0, 26, 1.4); g.add(s); g.userData.upd = t => s.userData.tick(t);
});
def("table", 100, 22, b => {
  b.box("#a9744c", 100, 3, 24, 0, 15, -7); b.box("#8a5a3a", 98, 2, 22, 0, 13, -7); b.box("#a3162f", 92, 0.6, 14, 0, 18, -7); b.box("#f6d365", 100, 0.8, 0.8, 0, 18, 5); b.box("#f6d365", 100, 0.8, 0.8, 0, 18, -19);
  for (const x of [-44, 44]) for (const z of [-14, 0]) b.cyl("#6b4426", 2.2, 13, x, 0, z);
  for (const x of [-30, 0, 30]) { b.box("#e8ecf2", 9, 0.6, 6, x, 18.6, -3); b.box("#2b3345", 9, 6, 0.6, x, 19, -6.2, -0.35, 0, 0); b.box("#fff", 6, 0.2, 8, x + 6, 18.7, -11); }
});
def("chair", 14, 22, b => { b.box("#a3162f", 12, 2.5, 12, 0, 8, 0); b.box("#f6d365", 12.4, 0.5, 12.4, 0, 10.5, 0); b.box("#7a1f2f", 12, 11, 2, 0, 10.5, -5); for (const x of [-5, 5]) for (const z of [-5, 5]) b.box("#3a2616", 1.8, 8, 1.8, x, 0, z); });
def("lantern", 10, 28, b => { b.cyl("#3a2616", 0.9, 20, 0, 0, 0); b.cyl("#f6d365", 3.2, 1, 0, 19.5, 0); b.ell("#d6402a", 4.3, 5, 4.3, 0, 23, 0); b.cyl("#f6d365", 3, 1, 0, 27, 0); b.cyl("#f6d365", 0.5, 4, 0, 15, 0); });
/* —— 噴泉 —— */
const fountainFn = n => (b, gl, g) => {
  const R = 10 + n * 6; b.cyl("#8f98a6", R, 5, 0, 0, 0); b.cyl("#c8d0dc", R + 1, 1.5, 0, 5, 0); b.cyl("#5fb8e8", R - 1.5, 0.6, 0, 5.3, 0);
  let y = 6; for (let i = 1; i <= n; i++) { const r = R * (1 - i * 0.3); b.cyl("#c8d0dc", 2.4, 7, 0, y, 0); y += 7; b.tcyl("#8f98a6", r, r * 0.6, 3.5, 0, y, 0); b.cyl("#5fb8e8", r * 0.8, 0.6, 0, y + 3.5, 0); y += 4; }
  if (n >= 3) b.ball("#f6d365", 3, 0, y + 3, 0);
  const ds = []; for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 5), new THREE.MeshBasicMaterial({ color: "#cdeefc" })); g.add(d); ds.push(d); }
  g.userData.upd = t => ds.forEach((d, k) => { const p = ((t / 110) + k * 1.8) % 14, a = k * 1.3; d.position.set(Math.cos(a) * p * 0.55, y + 7 - (p - 7) * (p - 7) * 0.14 + (n < 3 ? 0 : 3), Math.sin(a) * p * 0.55); });
};
for (const n of [1, 2, 3]) def("fountain" + n, 20 + n * 12, 14 + n * 9, fountainFn(n));
/* —— 中式涼亭、兒童遊樂區（模型在 houses.js）—— */
def("pavilion", 56, 72, pavilionFn);
def("playground", 84, 40, playgroundFn);
/* —— 房子外觀裝潢 —— */
def("planter", 28, 18, b => {
  b.box("#c0703a", 26, 7, 10, 0, 0, 0); b.box("#e0914f", 27, 1.2, 11, 0, 6.8, 0); b.box("#3fae4a", 24, 2, 8, 0, 7.8, 0);
  [["#ff6fa5", -10], ["#ffd24a", -5], ["#ff8a5c", 0], ["#c77dff", 5], ["#ff6fa5", 10]].forEach(([c, x], i) => { b.cyl("#3fae4a", 0.5, 4, x, 9.8, 0); b.ball(c, 2.3, x, 14.4 + (i % 2), 0); b.ball("#fff3b0", 0.9, x, 15, 1.6); });
});
def("awning", 46, 28, b => {
  for (const x of [-21, 21]) b.box("#8a5a3a", 2, 22, 2, x, 0, 6);
  for (let i = 0; i < 6; i++) { b.box(i % 2 ? "#ffffff" : "#ff5a7a", 7.6, 1.2, 14, -19 + i * 7.6, 25, 1, 0.4, 0, 0); b.ball(i % 2 ? "#ffffff" : "#ff5a7a", 3.6, -19 + i * 7.6, 20.5, 7.5); }
});
def("arch", 52, 46, b => {
  for (const x of [-24, 24]) b.box("#8a5a3a", 4, 30, 4, x, 0, 0);
  for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, x = -Math.cos(a) * 23, y = 30 + Math.sin(a) * 13; b.ball("#3fae4a", 3.3, x, y, 0); if (i % 2 === 0) b.ball(["#ff6fa5", "#ffd24a", "#c77dff"][(i / 2) % 3], 2, x, y + 1.8, 1.4); }
  for (const y of [8, 16, 24]) for (const x of [-24, 24]) { b.ball("#3fae4a", 2.7, x, y, 0); b.ball(x < 0 ? "#ff6fa5" : "#ffd24a", 1.5, x, y + 1, 1.8); }
});
def("hedge", 22, 20, b => { b.box("#6b4a2a", 8, 4, 6, 0, 0, 0); b.ball("#2f9e4f", 6, -5, 8, 0); b.ball("#3fbf5f", 6, 5, 8, 0); b.ball("#3fbf5f", 7, 0, 11, 0); [[-5, 11, "#ff6fa5"], [3, 15, "#ffd24a"], [6, 10, "#ff6fa5"], [0, 10, "#fff"]].forEach(([x, y, c]) => b.ball(c, 1.4, x, y, 5.2)); });
def("flagpole", 18, 58, (b, gl, g) => {
  b.cyl("#a8801f", 4, 2, 0, 0, 0); b.cyl("#c8d0dc", 0.9, 50, 0, 2, 0); b.ball("#ffd24a", 2.2, 0, 53, 0);
  const fl = mesh3(k => { k.box("#e8456b", 12, 7, 0.5, 6, 0, 0); k.ball("#ffd24a", 1.6, 7, 3.5, 0.4); }); fl.position.set(0.9, 44, 0); g.add(fl); g.userData.upd = t => { fl.rotation.y = Math.sin(t / 250) * 0.3; };
});
const bulbsModel = (w, wh) => ({
  w, h: wh + 6, mk: mk3((b) => {
    const n = Math.max(6, Math.round(w / 9)), cl = ["#ff5a7a", "#ffd24a", "#5fd3ff", "#7be37b"];
    for (let i = 0; i <= n; i++) { const x = -w / 2 + 2 + i * (w - 4) / n, y = wh - 5 - Math.sin(Math.PI * ((i % 4) / 4)) * 3; b.ball(cl[i % 4], 1.9, x, y, 1); }
    b.box("#333", w - 2, 0.4, 0.4, 0, wh - 3, 0.6);
  })
});
/* —— 車子（車頭朝 +x）—— */
const CAR_SPEC = {
  car_hatch: { len: 34, wid: 17, wr: 3.5, bh: 6, ch: 5.5, cl: 17, cx: -2, col: "#3a7bd5", gl: "#bfe6fb" },
  car_sedan: { len: 42, wid: 18, wr: 3.6, bh: 6, ch: 5.5, cl: 22, cx: -3, col: "#aeb6c4", gl: "#bfe6fb" },
  car_pickup: { len: 46, wid: 19, wr: 4, bh: 7, ch: 6, cl: 14, cx: 7, col: "#c0562b", gl: "#bfe6fb", bed: 1 },
  car_van: { len: 48, wid: 20, wr: 3.6, bh: 9, ch: 8, cl: 38, cx: -2, col: "#2d8f6f", gl: "#bfe6fb" },
  car_jeep: { len: 40, wid: 18, wr: 4.2, bh: 7, ch: 6, cl: 20, cx: 0, col: "#4f7a3a", gl: "#bfe6fb", jeep: 1 },
  car_suv: { len: 44, wid: 19, wr: 4, bh: 10, ch: 7, cl: 30, cx: -2, col: "#222b3a", gl: "#9fc6e0" },
  car_conv: { len: 42, wid: 18, wr: 3.4, bh: 6, ch: 0, cl: 0, cx: 0, col: "#1fb3a6", gl: "#bfe6fb", open: 1 },
  car_retro: { len: 42, wid: 18, wr: 4, bh: 7, ch: 6, cl: 16, cx: -2, col: "#2b6a4f", gl: "#d9ecf5", retro: 1 },
  car_sport: { len: 44, wid: 18, wr: 3.2, bh: 5, ch: 4.5, cl: 18, cx: -3, col: "#d6232a", gl: "#bfe6fb", wing: 1 },
  car_ev: { len: 46, wid: 18, wr: 3.4, bh: 5.5, ch: 5, cl: 24, cx: -2, col: "#e8f2ff", gl: "#2a3a58", glow: 1 },
  car_monster: { len: 44, wid: 22, wr: 9, bh: 8, ch: 6, cl: 14, cx: 4, col: "#e0902a", gl: "#bfe6fb", lift: 6 },
  car_limo: { len: 58, wid: 18, wr: 3.6, bh: 7, ch: 5.5, cl: 36, cx: -4, col: "#f4f4f6", gl: "#9fc6e0", stripe: 1 },
  car_super: { len: 46, wid: 19, wr: 3.2, bh: 4.6, ch: 4, cl: 16, cx: 3, col: "#e9b730", gl: "#1b2430", wing: 1 }
};
for (const [id, s] of Object.entries(CAR_SPEC)) {
  const y0 = s.wr * 0.7 + (s.lift || 0), L2 = s.len / 2, W2 = s.wid / 2;
  def(id, s.len, Math.round(y0 + s.bh + s.ch + 3), (b, gl) => {
    b.box(s.col, s.len, s.bh, s.wid, 0, y0, 0);
    if (!s.open) {
      gl.box(s.gl, s.cl, s.ch, s.wid * 0.9, s.cx, y0 + s.bh, 0); b.box(s.col, s.cl + 1, 1.4, s.wid * 0.94, s.cx, y0 + s.bh + s.ch, 0);
      if (!s.jeep) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(s.col, 1.2, s.ch, 1.2, s.cx + sx * s.cl / 2, y0 + s.bh, sz * s.wid * 0.44);
    } else { b.box("#3a2616", 4, 5, s.wid * 0.7, -4, y0 + s.bh, 0); b.box("#3a2616", 4, 5, s.wid * 0.7, 6, y0 + s.bh, 0); gl.box(s.gl, 1, 5, s.wid * 0.8, 10, y0 + s.bh, 0, 0, 0, -0.4); }
    if (s.jeep) { for (const z of [-7, 7]) b.box("#222", 1.2, 9, 1.2, 0, y0 + s.bh, z); b.box("#222", 1.2, 1.2, 16, 0, y0 + s.bh + 9, 0); }
    if (s.bed) { for (const z of [-W2 + 0.6, W2 - 0.6]) b.box(s.col, 18, 3, 1.2, -14, y0 + s.bh, z); b.box(s.col, 1.2, 3, s.wid, -L2 + 0.6, y0 + s.bh, 0); }
    if (s.wing) { b.box(s.col, 3.5, 1, s.wid * 0.9, -L2 + 1, y0 + s.bh + 4.5, 0); for (const z of [-5, 5]) b.box("#222", 1, 4.5, 1, -L2 + 1, y0 + s.bh, z); }
    if (s.retro) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.ell("#1f4d38", 6, 3.4, 3, sx * L2 * 0.6, y0 + 1.5, sz * (W2 - 0.5));
    if (s.glow) for (const z of [-W2 - 0.2, W2 + 0.2]) b.box("#7fd3ff", s.len * 0.8, 0.9, 0.5, 0, y0 + 2.2, z);
    if (s.stripe) b.box("#f6d365", s.len + 0.2, 0.8, s.wid + 0.2, 0, y0 + s.bh * 0.55, 0);
    for (const z of [-W2 * 0.55, W2 * 0.55]) { b.box("#ffe58a", 1.2, 2.2, 3.4, L2, y0 + s.bh * 0.4, z); b.box("#d33", 1.2, 2.2, 3.4, -L2, y0 + s.bh * 0.4, z); }
    for (const x of [L2 * 0.62, -L2 * 0.62]) { wheel(b, x, s.wr, W2 - 1, s.wr, 1); wheel(b, x, s.wr, -(W2 - 1), s.wr, -1); }
  });
}
def("car_bike", 26, 14, b => {
  for (const x of [-8, 8]) b.tor("#222", 4.4, 0.7, x, 5, 0); b.box("#e44", 14, 0.9, 0.9, 0, 7, 0, 0, 0, 0.1); b.box("#e44", 0.9, 8, 0.9, -2, 4, 0, 0, 0, 0.1); b.box("#e44", 0.9, 7, 0.9, 8, 4, 0, 0, 0, -0.25);
  b.box("#222", 1, 1, 7, 9.5, 10.5, 0); b.box("#222", 5, 1, 2.4, -3, 10.2, 0);
});
def("car_scooter", 22, 18, b => {
  for (const x of [-7, 7]) { b.geo(UC, WHL, x, 3.5, 0, 3.5, 3, 3.5, Math.PI / 2, 0, 0); b.geo(UC, "#aab3bf", x, 3.5, 1.6, 1.8, 0.6, 1.8, Math.PI / 2, 0, 0); }
  b.box("#e8456b", 14, 3, 6, 0, 5, 0); b.box("#e8456b", 4, 8, 5, 7.5, 5, 0, 0, 0, -0.25); b.box("#222", 1, 1, 8, 9, 13.2, 0); b.box("#222", 8, 2, 5, -3, 8, 0); b.ball("#ffe58a", 1.3, 10.5, 11, 0); b.box("#d33", 1.2, 2, 3, -7.5, 6, 0);
});
def("car_heli", 50, 30, (b, gl, g) => {
  b.ell("#c33", 12, 7, 6, 0, 13, 0); b.box("#f6d365", 24, 0.8, 11.6, 0, 12.5, 0); gl.ell("#9fc6e0", 6.5, 5, 5, 8, 14.5, 0); b.box("#c33", 22, 2.6, 2.6, -18, 12, 0); b.box("#e44", 2, 9, 1, -28, 12, 0); b.cyl("#555", 0.8, 5, 0, 19, 0);
  for (const z of [-5, 5]) { b.box("#333", 24, 1, 1, 0, 1, z); for (const x of [-6, 7]) b.box("#333", 1, 7, 1, x, 1, z); }
  const rt = mesh3(k => { k.box("#2a2f3c", 42, 0.6, 2.4, 0, 0, 0); k.box("#2a2f3c", 2.4, 0.6, 42, 0, 0, 0); }); rt.position.set(0, 24, 0); g.add(rt); g.userData.upd = t => { rt.rotation.y = t / 45; };
});
// 貓咪開車時的座位：sx＝座位離車中心的前後位置，top＝座位高度，k＝貓咪縮小比例
const RIDE = { car_bike: { sx: -2, top: 10.6, k: 0.5 }, car_scooter: { sx: -3, top: 10, k: 0.46 }, car_heli: { sx: 5, top: 13, k: 0.4 } };
for (const [id, s] of Object.entries(CAR_SPEC)) { const y0 = s.wr * 0.7 + (s.lift || 0); RIDE[id] = s.open ? { sx: 3, top: y0 + s.bh + 4, k: 0.55 } : { sx: s.cx + s.cl * 0.2, top: y0 + 3.2, k: s.jeep ? 0.36 : s.bh >= 9 ? 0.32 : 0.3 }; }
