/* ═════════ 住宅區（共用 3D 世界）═════════
   ・中央廣場：環形圓環＋公共會議室。
   ・一條蜿蜒的曲線街道從廣場延伸出去，住戶沿街兩側交錯排列（歐美郊區社區的感覺），街道盡頭是圓形迴轉道。
   ・每位學員的「整個庭院」都會顯示：房子、前庭、噴泉、泳池、棕櫚、躺椅、雕像、路燈、信箱、外觀裝潢、
     圍籬、花園（花圃、水井、稻草人、溫室、風車），內容與該學員的獎銜等級、裝潢進度一致。
   ・靠近的住戶才會建立 3D 模型，走遠會釋放，住戶多也不卡。
   ・花圃裡的作物是依帳號固定產生的裝飾（作物資料沒有同步到雲端）。 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { shade, vivid } from "./cat.js";
import { Bld, MAT, MATG, buildCat, MODEL, ROOF, HW, HH, GY, buildMap, plantMesh, PLANTS } from "./world.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 版面參數 */
const TW = 1400;                       // 地圖寬
const K = 0.45;                        // 每戶庭院相對於「自己的家」的縮放
const Y0 = 140, Y1 = 760;              // 自己的家地圖中，庭院的北緣／南緣（南緣＝靠街道）
const ZMAX = (Y1 - Y0) * K;            // 庭院深度
const LOT_HALF = 320 * K;              // 庭院半寬
const PITCH = 390;                     // 兩戶沿街的間距
const ROAD_HW = 32, EDGE = 44;         // 路面半寬、含人行道半寬
const S_FIRST = 200;                   // 第一戶離廣場的路程
const PLAZA = { x: 880, y: 210 }, PK = 0.8, PC = { x: 541, y: 82 }, RING_IN = 105, RING_OUT = 165;
const CAT_S = 0.55, SPEED = 60, CS = 8, R_BODY = 4, BEAT = 10000;
const SHOW_R = 900, DROP_R = 1300;     // 住戶庭院建立／釋放的距離
// 街道的走向：由直線慢慢左右彎曲
const heading = s => Math.PI / 2 + 0.38 * Math.sin(s / 380);
const W = (lx, ly) => [PLAZA.x + (lx - PC.x) * PK, PLAZA.y + (ly - PC.y) * PK];
const free3 = r => r.traverse(x => { x.geometry?.dispose?.(); });
const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// 南邊圍籬的缺口（讓街道可以直接走進庭院）
const isGate = w => w.fence && w.horiz && w.cy > 700 && w.x1 > 292 && w.x0 < 348;

/* 房子外觀（不含裝潢；裝潢由地圖物件負責） */
function houseGroup(tier, T) {
  const g = new THREE.Group(), hw = HW[tier], hh = HH[tier], eh = 34 + tier * 3, rf = ROOF[tier], col = vivid(rf.col), wl = vivid(T.wall);
  const b = new Bld([0, eh - 4, 0]);
  b.box(wl, hw, eh, hh, 0, 0, 0); b.box(shade(wl, 0.82), hw + 1, 2.2, hh + 1, 0, eh - 2.2, 0);
  const nw = Math.max(2, Math.round(hw / 46));
  for (let i = 0; i < nw; i++) { const x = -hw / 2 + (i + 0.5) * hw / nw; if (Math.abs(x) < 26) continue; for (const s of [-1, 1]) { b.box("#fff", 17, eh * 0.4, 0.9, x, eh * 0.3, s * (hh / 2 + 0.3)); b.box("#bfe6fb", 13, eh * 0.32, 1.1, x, eh * 0.34, s * (hh / 2 + 0.4)); } }
  b.box("#8a5a3a", 30, eh * 0.64, 1.6, 0, 0, hh / 2 + 0.4); b.box(T.accent || "#e8c15a", 34, 2.4, 1.8, 0, eh * 0.64, hh / 2 + 0.4); b.box("#cbbd9a", 38, 0.8, 12, 0, 0, hh / 2 + 6);
  const ov = 5 + tier, x0 = -hw / 2 - ov, x1 = hw / 2 + ov, z0 = -hh / 2 - ov, z1 = hh / 2 + ov, hgt = rf.h;
  if (rf.style === "flat") { b.box(col, x1 - x0, 4, z1 - z0, 0, eh, 0); b.box("#8fd8f5", x1 - x0 - 60, 18, z1 - z0 - 52, 0, eh + 4, 0); b.box("#dfe6ee", x1 - x0 - 54, 3, z1 - z0 - 46, 0, eh + 22, 0); }
  else {
    const ins = rf.style === "gable" ? 0 : Math.min((z1 - z0) * 0.42, 70), yR = eh + hgt, A = [x0, eh, z0], B = [x1, eh, z0], Cc = [x1, eh, z1], D = [x0, eh, z1], R0 = [x0 + ins, yR, 0], R1 = [x1 - ins, yR, 0];
    b.quad(shade(col, 0.78), A, B, R1, R0); b.quad(shade(col, 1.12), D, Cc, R1, R0); b.tri(shade(col, 0.9), A, D, R0); b.tri(shade(col, 0.95), B, Cc, R1);
    b.box(shade(col, 1.35), x1 - x0 - 2 * ins + 2, 1.8, 1.8, 0, yR - 0.8, 0);
  }
  if (rf.chim >= 1) b.box("#8a5a4a", 9, hgt + 12, 9, hw * 0.2, eh, -9);
  if (rf.chim >= 2) b.box("#8a5a4a", 9, hgt + 12, 9, -hw * 0.22, eh, 9);
  if (rf.tower) { b.box(wl, 34, hgt + 22, 34, 0, eh, 0); b.pyr("#2f7a68", 24, 34, 0, eh + hgt + 22, 0); }
  if (rf.palace) { for (const [x, z] of [[x0 + 16, z0 + 16], [x1 - 16, z0 + 16], [x0 + 16, z1 - 16], [x1 - 16, z1 - 16]]) { b.cyl("#e9d5a0", 7, 26, x, eh, z); b.pyr("#f6d365", 10, 30, x, eh + 26, z); } b.cyl("#e9d5a0", 24, 8, 0, eh + hgt - 2, 0); b.dome("#f6d365", 25, 0, eh + hgt + 6, 0, 1.1); b.ball("#d33", 2.4, 0, eh + hgt + 40, 0); }
  g.add(b.mesh());
  return { g, eh, top: eh + hgt + (rf.palace ? 46 : rf.tower ? 56 : 0), hw, hh };
}

/* 公共會議室（半開放，進入時屋頂變透明） */
function pavilionGroup(T, anims) {
  const g = new THREE.Group(), L = (x, y) => [x - PC.x, y - PC.y];
  const put = (id, x, y, ry = 0) => { const m = MODEL[id].mk(T, {}), [a, b] = L(x, y); m.position.set(a, 3, b); m.rotation.y = ry; g.add(m); if (m.userData.upd) anims.push(m.userData.upd); };
  const pb = new Bld(); pb.box("#f6d365", 176, 2, 122, 0, 0, 0); pb.box("#d8d2c4", 170, 3, 116, 0, 0, 0); pb.box("#a3162f", 122, 3.6, 52, 0, 0, 4); g.add(pb.mesh());
  [[466, 34], [616, 34], [466, 132], [541, 132], [616, 132]].forEach(([x, y]) => put("pillar", x, y));
  put("screen", 541, 40); put("table", 541, 92); put("lantern", 500, 146); put("lantern", 582, 146);
  [505, 529, 553, 577].forEach(x => { put("chair", x, 66); put("chair", x, 104, Math.PI); });
  const x0 = -95, x1 = 95, z0 = -68, z1 = 68, eh = 49, yR = 73, ins = 46, b = new Bld([0, eh - 4, 0]);
  const A = [x0, eh, z0], B = [x1, eh, z0], Cc = [x1, eh, z1], D = [x0, eh, z1], R0 = [x0 + ins, yR, 0], R1 = [x1 - ins, yR, 0];
  b.quad("#8e1f1a", A, B, R1, R0); b.quad("#c4413a", D, Cc, R1, R0); b.tri("#a02a24", A, D, R0); b.tri("#b3322a", B, Cc, R1);
  b.box("#f6d365", x1 - x0 - 2 * ins + 4, 2.2, 2.2, 0, yR - 1, 0);
  for (const zz of [z0, z1]) b.box("#f6d365", x1 - x0, 1.8, 1.8, 0, eh - 1, zz);
  for (const xx of [x0, x1]) b.box("#f6d365", 1.8, 1.8, z1 - z0, xx, eh - 1, 0);
  const mat = MAT.clone(); mat.transparent = true; mat.side = THREE.DoubleSide;
  const rm = b.mesh(mat, false); rm.castShadow = false; g.add(rm);
  return { g, mat };
}

export function createTown(o) {
  const c = o.canvas; let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: "high-performance" }); }
  catch (e) { o.whereEl.textContent = "此裝置不支援 3D 畫面"; return { start() {}, stop() {}, destroy() {}, refresh() {}, goto() {}, beat() {} }; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  o.tagsEl.innerHTML = "";
  const ac = new AbortController(), sig = { signal: ac.signal };
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#a8dcff"); scene.fog = new THREE.Fog("#a8dcff", 380, 1100);
  const cam = new THREE.PerspectiveCamera(35, 0.6, 3, 3200);
  scene.add(new THREE.HemisphereLight("#d8efff", "#7bbf62", 1.05));
  const sun = new THREE.DirectionalLight("#fff1d6", 1.35); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 800 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5;
  scene.add(sun, sun.target);
  const markGeo = new THREE.ConeGeometry(2.6, 6, 8).rotateX(Math.PI), markMat = new THREE.MeshBasicMaterial({ color: "#ffd24a" }), markMat2 = new THREE.MeshBasicMaterial({ color: "#cfe3ff" });
  const proxyMat = new THREE.MeshBasicMaterial({ color: "#000" });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), gPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3(), v3 = new THREE.Vector3();
  const T0 = Date.now(), ZMIN = 0.5, ZMAX_Z = 2.6, PMIN = 0.2, PMAX = 1.3, P0 = 0.62;
  // 所有泳池共用同一張水面貼圖
  const wtex = (() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"); x.fillStyle = "#3fb6e0"; x.fillRect(0, 0, 64, 64); x.strokeStyle = "#8fe0ff"; x.lineWidth = 2;
    for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 64; i += 4) x.lineTo(i, 8 + k * 16 + Math.sin(i / 8 + k) * 3); x.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const waterMat = new THREE.MeshLambertMaterial({ map: wtex });

  let H = [], hv = "", TH = 800, grid = null, GWc = 0, GHc = 0, worldG = null, anims = [], markers = [], seats = [], inter = [], doorOb = null, screenOb = null, houseLabels = [], pavMat = null, pavO = 0.95;
  let lots = [], road = [];
  let pos = { x: PLAZA.x, y: PLAZA.y + 70 }, path = [], yaw = 0, sitting = null, pendingSit = null, near = null, raf = 0, last = 0, areaName = "", lastBeat = 0, wasMoving = false, lastOcc = "", cw = 0, ch = 0, frameN = 0;
  let ang = 0, angT = 0, Z = 1, Zt = 1, pit = P0, pitT = P0, drag = null, pinch = null;
  const ptrs = new Map(), peers = new Map();
  let myRig = null, myKey = "", myEl = null;
  const mapCache = new Map();
  const mapFor = (tier, deco) => { const k = tier + "|" + deco; let m = mapCache.get(k); if (!m) { m = buildMap(tier, [], deco, true); mapCache.set(k, m); } return m; };

  const mkLabel = (txt, cls) => { const el = document.createElement("span"); el.className = "g-tag " + cls; el.textContent = txt; o.tagsEl.appendChild(el); return el; };
  const place = (el, x, y, z, show = true) => { v3.set(x, y, z).project(cam); const vis = show && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; el.style.display = vis ? "" : "none"; if (vis) { el.style.left = ((v3.x * 0.5 + 0.5) * 100) + "%"; el.style.top = ((-v3.y * 0.5 + 0.5) * 100) + "%"; } };
  function dispose(g) {
    g.traverse(x => {
      if (x.userData.keep) return;
      x.geometry?.dispose?.();
      const ms = Array.isArray(x.material) ? x.material : x.material ? [x.material] : [];
      ms.forEach(m => { if (m === MAT || m === MATG || m === proxyMat || m === waterMat) return; m.map?.dispose?.(); m.dispose?.(); });
    });
  }

  /* 庭院座標（自己的家地圖座標 X,Y）→ 世界座標 */
  const toW = (l, X, Y) => { const lx = (X - 320) * K, lz = (Y - Y0) * K; return { x: l.ax + lx * l.cs + lz * l.sn, z: l.az - lx * l.sn + lz * l.cs }; };

  /* 碰撞與尋路 */
  const blocked = (x, y) => x < 6 || x > TW - 6 || y < 6 || y > TH - 6 || grid[Math.floor(y / CS) * GWc + Math.floor(x / CS)] === 1;
  const markAA = r => { const i0 = Math.max(0, Math.floor((r[0] - R_BODY) / CS)), i1 = Math.min(GWc - 1, Math.floor((r[2] + R_BODY) / CS)), j0 = Math.max(0, Math.floor((r[1] - R_BODY) / CS)), j1 = Math.min(GHc - 1, Math.floor((r[3] + R_BODY) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * GWc + i] = 1; };
  function markRect(l, r) {
    const cc = toW(l, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2), hx = (r[2] - r[0]) / 2 * K + R_BODY, hz = (r[3] - r[1]) / 2 * K + R_BODY, rad = Math.hypot(hx, hz);
    const i0 = Math.max(0, Math.floor((cc.x - rad) / CS)), i1 = Math.min(GWc - 1, Math.floor((cc.x + rad) / CS)), j0 = Math.max(0, Math.floor((cc.z - rad) / CS)), j1 = Math.min(GHc - 1, Math.floor((cc.z + rad) / CS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = i * CS + CS / 2 - cc.x, pz = j * CS + CS / 2 - cc.z, lx = px * l.cs - pz * l.sn, lz = px * l.sn + pz * l.cs;
      if (Math.abs(lx) <= hx && Math.abs(lz) <= hz) grid[j * GWc + i] = 1;
    }
  }
  const los = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 3); for (let i = 1; i < n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
  function findPath(sx, sy, tx, ty) {
    const ci = v => clamp(Math.floor(v / CS), 0, GWc - 1), cj = v => clamp(Math.floor(v / CS), 0, GHc - 1);
    const s = cj(sy) * GWc + ci(sx), goal = cj(ty) * GWc + ci(tx), prev = new Int32Array(GWc * GHc).fill(-2), q = [s]; prev[s] = -1;
    const ok = (i, j) => i >= 0 && j >= 0 && i < GWc && j < GHc && !grid[j * GWc + i];
    let best = s, bd = Infinity;
    for (let h = 0; h < q.length; h++) {
      const k = q[h], i = k % GWc, j = (k / GWc) | 0, d = Math.hypot(i * CS + CS / 2 - tx, j * CS + CS / 2 - ty);
      if (d < bd - 0.01) { bd = d; best = k; }
      if (k === goal) { best = k; break; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj, nk = nj * GWc + ni;
        if (!ok(ni, nj) || prev[nk] !== -2) continue; if (di && dj && !(ok(i + di, j) && ok(i, j + dj))) continue;
        prev[nk] = k; q.push(nk);
      }
    }
    const pts = []; for (let k = best; k !== -1; k = prev[k]) pts.push({ x: (k % GWc) * CS + CS / 2, y: ((k / GWc) | 0) * CS + CS / 2 });
    pts.reverse(); pts[0] = { x: sx, y: sy };
    if (!blocked(tx, ty) && ci(tx) === (best % GWc) && cj(ty) === ((best / GWc) | 0)) pts.push({ x: tx, y: ty });
    const out = []; let a = pts[0], i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !los(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j; }
    return out;
  }

  /* ───────── 單一住戶的庭院（靠近時才建立）───────── */
  function buildLot(l) {
    const M = l.M, T = o.scenes[l.tier] || o.scenes[0];
    const g = new THREE.Group(); g.position.set(l.ax, 0, l.az); g.rotation.y = l.phi;
    const inner = new THREE.Group(); inner.scale.setScalar(K); inner.position.set(-320 * K, 0, -Y0 * K); g.add(inner);   // 內部使用「自己的家」的座標
    const an = [];
    // 地面：草坪、花園草皮、前庭小徑
    const fl = new Bld([0, -1e5, 0]), rect = (x0, z0, x1, z1, col, y) => fl.quad(col, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
    rect(4, Y0, 636, Y1, l.mine ? "#a8dc7a" : "#78c45f", 0.3);
    rect(10, 350 + GY, 630, 548 + GY, "#5ca24b", 0.6);
    rect(308, M.hy + M.hh, 332, Y1, "#cbbd9a", 0.9);
    inner.add(fl.mesh(MAT, false));
    // 房子
    const hg = houseGroup(l.tier, T); hg.g.position.set(320, 0, M.hy + M.hh / 2); inner.add(hg.g);
    // 圍籬與花圃土壤
    const sb = new Bld();
    for (const w of M.walls) if (w.fence && !isGate(w)) sb.box("#b08a52", w.x1 - w.x0, 9, w.y1 - w.y0, w.cx, 0, w.cy);
    for (const pl of M.plots) if (pl.unlocked) { sb.box("#4a3320", 36, 3, 30, pl.fx, 0, pl.fy); sb.box("#7a5a36", 32, 3.6, 26, pl.fx, 0, pl.fy); for (let k = 0; k < 4; k++) sb.box("#6b4a2a", 28, 0.5, 1.6, pl.fx, 3.4, pl.fy - 9 + k * 6); }
    if (sb.i.length) inner.add(sb.mesh());
    // 泳池
    if (M.pool) {
      const p = M.pool, pw = p.x1 - p.x0, ph = p.y1 - p.y0, pb = new Bld(), mx = (p.x0 + p.x1) / 2, mz = (p.y0 + p.y1) / 2;
      pb.box("#e9e4d6", pw + 10, 2.6, 5, mx, 0, p.y0 - 2.5); pb.box("#e9e4d6", pw + 10, 2.6, 5, mx, 0, p.y1 + 2.5); pb.box("#e9e4d6", 5, 2.6, ph, p.x0 - 2.5, 0, mz); pb.box("#e9e4d6", 5, 2.6, ph, p.x1 + 2.5, 0, mz);
      inner.add(pb.mesh());
      const wg = new THREE.PlaneGeometry(pw, ph), uv = wg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * pw / 30, uv.getY(q) * ph / 30);
      const wm = new THREE.Mesh(wg, waterMat); wm.rotation.x = -Math.PI / 2; wm.position.set(mx, 1.5, mz); wm.receiveShadow = true; inner.add(wm);
    }
    // 庭院物件（噴泉、棕櫚、躺椅、雕像、路燈、信箱、裝潢、樹、水井、稻草人、溫室、風車…）
    for (const b of M.objs) {
      if (b.inside || b.garage || b.fy < Y0 - 6) continue;
      const m = b.art.mk(T, b); m.position.set(b.fx, 0, b.fy); inner.add(m); if (m.userData.upd) an.push(m.userData.upd);
    }
    // 花圃作物（裝飾：依帳號固定）
    const pool = PLANTS.filter(p => p.minRank <= l.tier * 2);
    for (const pl of M.plots) {
      if (!pl.unlocked) continue;
      const r = hsh(l.h.uid + ":" + pl.i); if (r % 5 === 0) continue;
      const P = pool[(r >>> 3) % pool.length]; if (!P) continue; const pm = plantMesh(P, 2 + ((r >>> 9) % 3)); pm.position.set(pl.fx, 3, pl.fy); inner.add(pm);
    }
    // 自己的房子：可點擊回家
    if (l.mine && doorOb) {
      const px = new THREE.Mesh(new THREE.BoxGeometry(M.hw, hg.top + 8, M.hh), proxyMat); px.position.set(320, (hg.top + 8) / 2, M.hy + M.hh / 2); px.visible = false; px.userData.ob = doorOb; inner.add(px); l.proxy = px;
    }
    l.g = g; l.anims = an; l.built = true; worldG.add(g);
  }
  function unloadLot(l) { if (l.g) { worldG.remove(l.g); dispose(l.g); } l.g = null; l.built = false; l.proxy = null; l.anims = []; }

  /* ───────── 建立整個住宅區（住戶名單改變時重建）───────── */
  function build() {
    H = o.houses(); hv = o.houseVer();
    lots.forEach(unloadLot); lots = [];
    if (worldG) { scene.remove(worldG); dispose(worldG); }
    houseLabels.forEach(x => x.el.remove()); houseLabels = [];
    worldG = new THREE.Group(); scene.add(worldG); anims = []; markers = []; seats = []; doorOb = null; screenOb = null;
    const S0 = o.scenes[0], n = Math.max(1, H.length), kN = Math.ceil(n / 2);
    const roadLen = S_FIRST + (kN - 1) * PITCH + LOT_HALF + 130;
    road = []; { let x = PLAZA.x, y = PLAZA.y + RING_OUT - 6; for (let s = 0; s <= roadLen; s += 10) { road.push({ x, y, s }); const th = heading(s); x += Math.cos(th) * 10; y += Math.sin(th) * 10; } }
    const end = road[road.length - 1];
    TH = Math.ceil(end.y + 400);
    GWc = Math.ceil(TW / CS); GHc = Math.ceil(TH / CS); grid = new Uint8Array(GWc * GHc);
    const at = s => { const f = clamp(s / 10, 0, road.length - 1.001), i = Math.floor(f), u = f - i, p = road[i], q = road[i + 1]; return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u }; };
    const proxy = (ob, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), proxyMat); m.position.set(x, y, z); m.visible = false; m.userData.ob = ob; worldG.add(m); lotPick.push(m); };
    const addMarker = (ob, top, mat = markMat) => { const m = new THREE.Mesh(markGeo, mat); m.userData.keep = true; m.visible = false; worldG.add(m); markers.push({ ob, m, top }); };
    lotPick = [];
    const solids = [];

    /* 地面（大草地） */
    const tc = document.createElement("canvas"); tc.width = tc.height = 64; const tx = tc.getContext("2d"); tx.fillStyle = "#6dbb5a"; tx.fillRect(0, 0, 64, 64); tx.fillStyle = "#66b354"; tx.fillRect(0, 0, 32, 32); tx.fillRect(32, 32, 32, 32);
    const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set((TW + 1600) / 64, (TH + 1600) / 64);
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(TW + 1600, TH + 1600), new THREE.MeshLambertMaterial({ map: tex })); gm.rotation.x = -Math.PI / 2; gm.position.set(TW / 2, 0, TH / 2); gm.receiveShadow = true; worldG.add(gm);

    /* 道路：人行道、柏油路面、中線；廣場圓環；盡頭的迴轉道 */
    const rb = new Bld([0, -1e5, 0]);
    const ribbon = (hw, y, col, i0, i1, stepI = 1) => {
      for (let i = i0; i < i1; i += stepI) {
        const p = road[i], q = road[Math.min(road.length - 1, i + (stepI > 1 ? 2 : 1))];
        const np = heading(p.s), nq = heading(q.s), ax = -Math.sin(np), az = Math.cos(np), bx = -Math.sin(nq), bz = Math.cos(nq);
        rb.quad(col, [p.x + ax * hw, y, p.y + az * hw], [p.x - ax * hw, y, p.y - az * hw], [q.x - bx * hw, y, q.y - bz * hw], [q.x + bx * hw, y, q.y + bz * hw]);
      }
    };
    const annulus = (r0, r1, y, col, N = 56) => { for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2, P = (r, a) => [PLAZA.x + Math.cos(a) * r, y, PLAZA.y + Math.sin(a) * r]; rb.quad(col, P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1)); } };
    const discAt = (cx, cz, r, y, col, N = 40) => { for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; rb.tri(col, [cx, y, cz], [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r]); } };
    ribbon(EDGE, 0.06, "#d8d2c4", 0, road.length - 1);
    ribbon(ROAD_HW, 0.1, "#8e949e", 0, road.length - 1);
    for (let i = 4; i < road.length - 4; i += 4) ribbon(0.8, 0.14, "#f0d9a5", i, i + 1, 2);
    discAt(PLAZA.x, PLAZA.y, RING_IN, 0.05, "#cfc8b8");
    annulus(RING_IN, RING_OUT + 12, 0.06, "#d8d2c4"); annulus(RING_IN + 6, RING_OUT, 0.1, "#8e949e");
    discAt(end.x, end.y, 76, 0.06, "#d8d2c4"); discAt(end.x, end.y, 64, 0.1, "#8e949e"); discAt(end.x, end.y, 24, 0.14, "#78c45f");
    worldG.add(rb.mesh(MAT, false));
    { const m = MODEL.tree.mk(S0, {}); m.position.set(end.x, 0, end.y); m.scale.setScalar(0.8); worldG.add(m); solids.push([end.x - 24, end.y - 24, end.x + 24, end.y + 24]); }

    /* 街邊的樹與路燈（兩戶之間） */
    for (let k = 0; k < kN; k++) {
      const s = S_FIRST + k * PITCH + PITCH / 2; if (s > roadLen - 40) continue;
      const P = at(s), th = heading(s), dx = Math.cos(th), dz = Math.sin(th);
      [1, -1].forEach(side => {
        const x = P.x + (-dz * side) * 38, z = P.y + (dx * side) * 38, id = (side === 1) === (k % 2 === 0) ? "tree" : "lamp";
        const m = MODEL[id].mk(S0, {}); m.position.set(x, 0, z); m.scale.setScalar(0.8); worldG.add(m); solids.push([x - 4, z - 4, x + 4, z + 4]);
      });
    }

    /* 廣場：公共會議室與周圍的樹 */
    const pv = pavilionGroup(S0, anims); pv.g.scale.setScalar(PK); pv.g.position.set(PLAZA.x, 0, PLAZA.y); worldG.add(pv.g); pavMat = pv.mat;
    const R = (cx, cy, hx, tp, bt) => { const [a, b] = W(cx, cy); return [a - hx * PK, b - tp * PK, a + hx * PK, b + bt * PK]; };
    [[466, 34], [616, 34], [466, 132], [541, 132], [616, 132]].forEach(([x, y]) => solids.push(R(x, y, 5, 5, 5)));
    solids.push(R(541, 92, 48, 14, 2), R(541, 40, 30, 6, 4));
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.5) continue; const x = PLAZA.x + Math.cos(a) * (RING_OUT + 40), z = PLAZA.y + Math.sin(a) * (RING_OUT + 40), m = MODEL.tree.mk(S0, {}); m.position.set(x, 0, z); m.scale.setScalar(0.8); worldG.add(m); solids.push([x - 5, z - 5, x + 5, z + 5]); }
    houseLabels.push({ el: mkLabel("🏛 公共會議室", "obj"), x: PLAZA.x, y: 62, z: PLAZA.y });
    for (let k = 1; k <= 8; k++) { const [wx, wz] = W(505 + 24 * ((k - 1) % 4), k <= 4 ? 66 : 104), ob = { seat: k, sx: wx, sy: wz, fx: wx, fz: wz }; seats.push(ob); proxy(ob, 12, 18, 12, wx, 9, wz); addMarker(ob, 22, markMat2); }
    { const [wx, wz] = W(541, 40), [fx, fz] = W(541, 58); screenOb = { screen: 1, sx: fx, sy: fz, fx: wx, fz: wz }; proxy(screenOb, 60 * PK, 40, 12, wx, 22, wz); addMarker(screenOb, 46); }

    /* 住戶的庭院位置（沿著曲線街道，兩側交錯） */
    H.forEach((h, i) => {
      const k = i >> 1, side = i % 2 ? -1 : 1, s = S_FIRST + k * PITCH, P = at(s), th = heading(s), dx = Math.cos(th), dz = Math.sin(th);
      const nx = -dz * side, nz = dx * side;                     // 指向「遠離道路」
      const tier = clamp(h.tier | 0, 0, 6), deco = clamp(h.deco | 0, 0, 6);
      const l = { i, h, mine: h.uid === o.uid, tier, M: mapFor(tier, deco), ax: P.x + nx * (EDGE + ZMAX), az: P.y + nz * (EDGE + ZMAX), phi: Math.atan2(-nx, -nz), g: null, built: false, anims: [], proxy: null };
      l.cs = Math.cos(l.phi); l.sn = Math.sin(l.phi);
      const cc = toW(l, 320, (Y0 + Y1) / 2); l.cx = cc.x; l.cz = cc.z;
      lots.push(l);
      // 碰撞：房子、庭院物件、泳池、圍籬
      const M = l.M;
      markRect(l, [M.hx, M.hy, M.hx + M.hw, M.hy + M.hh]);
      for (const r of M.solids) if (r[2] > r[0] && r[3] >= Y0) markRect(l, r);
      for (const w of M.walls) if (w.fence && !isGate(w)) markRect(l, [w.x0, w.y0, w.x1, w.y1]);
      // 名牌
      const hc = toW(l, 320, M.hy + M.hh / 2), topY = (34 + tier * 3 + ROOF[tier].h + (ROOF[tier].palace ? 46 : ROOF[tier].tower ? 56 : 0)) * K + 8;
      houseLabels.push({ el: mkLabel(l.mine ? "🏠 我的家" : (h.name || "住戶") + "的家", l.mine ? "who me" : "who"), x: hc.x, y: topY, z: hc.z });
      if (l.mine) {
        const front = toW(l, 320, M.hy + M.hh + 18);
        doorOb = { home: 1, sx: front.x, sy: front.z, fx: hc.x, fz: hc.z };
        addMarker(doorOb, topY + 8);
      }
    });
    solids.forEach(markAA);
    inter = [doorOb, ...seats, screenOb].filter(Boolean);
    if (!doorOb) doorOb = { home: 1, sx: PLAZA.x, sy: PLAZA.y + 70, fx: PLAZA.x, fz: PLAZA.y + 70 };
    if (blocked(pos.x, pos.y)) pos = { x: doorOb.sx, y: doorOb.sy };
    path = []; near = null; prompt();
    for (const l of lots) if (Math.hypot(pos.x - l.cx, pos.y - l.cz) < SHOW_R) buildLot(l);
  }
  let lotPick = [];
  const picks = () => lotPick.concat(lots.filter(l => l.built && l.proxy).map(l => l.proxy));

  const screenCat = () => { const cs = o.cats(); return cs.find(x => x.spot === "screen") || cs.find(x => x.type === "mp3") || cs[0] || null; };
  const taken = n => o.others().some(p => p.mode === "sit" && p.seat === n);
  const stand = () => { sitting = null; pendingSit = null; report(); prompt(); };
  function info(b) {
    if (b.home) return { name: "我的家", acts: [{ label: "回家", fn: () => o.enterHome() }] };
    if (b.seat) {
      if (sitting === b) { const sc = info(screenOb), acts = [{ label: "起身", fn: stand }]; if (sc) acts.push({ label: (sc.lock ? "申請進入：" : "投影幕：") + sc.name, fn: sc.acts[0].fn }); return { name: `座位 ${b.seat}・開會中`, acts }; }
      if (taken(b.seat)) return null;
      return { name: `座位 ${b.seat}`, acts: [{ label: "坐下開會", fn: () => { walkTo(b.sx, b.sy); pendingSit = b; } }] };
    }
    if (b.screen) { const cat = screenCat(); if (!cat) return null; const lock = !o.allowed(cat); return { name: cat.name, lock, acts: [{ label: lock ? "申請進入" : "進入學習", fn: () => o.openCat(cat.id) }] }; }
    return null;
  }
  function prompt() {
    const p = o.promptEl, i = near && info(near);
    if (!i) { p.classList.add("hidden"); p.innerHTML = ""; return; }
    p.innerHTML = `<span>${i.lock ? "🔒 " : ""}${o.esc(i.name)}</span><div class="g-acts">${i.acts.map((a, k) => `<button type="button" class="btn btn-primary btn-small" data-k="${k}">${o.esc(a.label)}</button>`).join("")}</div>`;
    p.classList.remove("hidden"); p.querySelectorAll("button").forEach(b => b.onclick = () => i.acts[Number(b.dataset.k)].fn());
  }
  function report() {
    lastBeat = performance.now(); const tg = path.length ? path[path.length - 1] : pos;
    o.report({ x: pos.x, y: pos.y, tx: tg.x, ty: tg.y, yaw, mode: sitting ? "sit" : "idle", seat: sitting ? sitting.seat : 0 });
  }
  function walkTo(x, y) { sitting = null; pendingSit = null; path = findPath(pos.x, pos.y, x, y); near = null; prompt(); report(); }

  /* 操作：點一下走過去／互動；拖曳旋轉與俯仰；雙指或滾輪縮放 */
  c.style.touchAction = "none";
  c.addEventListener("pointerdown", e => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: Zt }; drag = null; }
    else if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, a: angT, k: pitT, moved: false };
  }, sig);
  c.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2 && pinch) { const [a, b] = [...ptrs.values()]; Zt = clamp(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d, ZMIN, ZMAX_Z); return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.moved) { angT = drag.a - dx * 0.012; pitT = clamp(drag.k + dy * 0.006, PMIN, PMAX); }
  }, sig);
  const release = e => { const had = ptrs.delete(e.pointerId), d = drag; if (ptrs.size < 2) pinch = null; if (ptrs.size === 0) { drag = null; if (d && !d.moved && had && e.type === "pointerup") tap(e); } };
  c.addEventListener("pointerup", release, sig); c.addEventListener("pointercancel", release, sig);
  c.addEventListener("wheel", e => { e.preventDefault(); Zt = clamp(Zt * Math.exp(-e.deltaY * 0.0012), ZMIN, ZMAX_Z); }, { passive: false, signal: ac.signal });
  function activate(b) { if (near === b && !path.length) { const i = info(b); if (i) i.acts[0].fn(); return; } walkTo(b.sx, b.sy); if (b.seat) pendingSit = b; }
  function tap(e) {
    const r = c.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    for (const h of ray.intersectObjects(picks(), true)) { const b = h.object.userData.ob; if (b && info(b)) { activate(b); return; } }
    if (ray.ray.intersectPlane(gPlane, hitV)) walkTo(hitV.x, hitV.z);
  }
  const root = o.rootEl || c.parentElement;
  root.querySelectorAll("[data-rot]").forEach(b => b.onclick = () => { angT += Number(b.dataset.rot) * Math.PI / 6; });
  const compass = root.querySelector("#gCompass");
  if (compass) compass.onclick = () => { angT = Math.round(angT / (2 * Math.PI)) * 2 * Math.PI; pitT = P0; Zt = 1; };

  /* 其他在線玩家 */
  function syncPeers(dt, t) {
    const ids = new Set();
    for (const p of o.others()) {
      ids.add(p.uid); let e = peers.get(p.uid);
      if (!e) { e = { pos: { x: p.x, y: p.y }, path: [], yaw: p.yaw, fyaw: p.yaw, ver: -1, key: "", rig: null, mode: "idle", seat: 0, el: mkLabel(p.name, "who") }; peers.set(p.uid, e); }
      if (e.key !== p.key) { if (e.rig) { scene.remove(e.rig.root); free3(e.rig.root); } e.rig = buildCat(p.look); e.rig.root.scale.setScalar(CAT_S); scene.add(e.rig.root); e.key = p.key; }
      if (e.ver !== p.t) {
        e.ver = p.t; e.mode = p.mode; e.seat = p.seat; e.fyaw = p.yaw;
        if (Math.hypot(e.pos.x - p.x, e.pos.y - p.y) > 120) { e.pos.x = p.x; e.pos.y = p.y; }
        e.path = Math.hypot(p.tx - e.pos.x, p.ty - e.pos.y) > 3 ? findPath(e.pos.x, e.pos.y, p.tx, p.ty) : [];
      }
      let mv = false, ty = e.yaw;
      if (e.path.length) { const q = e.path[0], dx = q.x - e.pos.x, dy = q.y - e.pos.y, d = Math.hypot(dx, dy), st = SPEED * dt; mv = true; if (d > 0.01) ty = Math.atan2(dx, dy); if (d <= st) { e.pos.x = q.x; e.pos.y = q.y; e.path.shift(); } else { e.pos.x += dx / d * st; e.pos.y += dy / d * st; } }
      const sit = !mv && e.mode === "sit"; if (sit) ty = e.fyaw;
      let dy2 = ty - e.yaw; while (dy2 > Math.PI) dy2 -= 2 * Math.PI; while (dy2 < -Math.PI) dy2 += 2 * Math.PI; e.yaw += dy2 * 0.25;
      e.rig.update(t, mv, sit); e.rig.root.position.set(e.pos.x, 0, e.pos.y); e.rig.root.rotation.y = e.yaw;
      place(e.el, e.pos.x, 21, e.pos.y, Math.hypot(pos.x - e.pos.x, pos.y - e.pos.y) < 500);
    }
    for (const [id, e] of peers) if (!ids.has(id)) { if (e.rig) { scene.remove(e.rig.root); free3(e.rig.root); } e.el.remove(); peers.delete(id); }
  }

  /* 依距離建立／釋放住戶庭院，並更新動畫 */
  function manageLots(t, maxBuild) {
    let nb = 0;
    for (const l of lots) {
      const d = Math.hypot(pos.x - l.cx, pos.y - l.cz);
      if (!l.built && d < SHOW_R && nb < maxBuild) { buildLot(l); nb++; }
      else if (l.built && d > DROP_R) unloadLot(l);
      if (l.built) { l.g.visible = d < SHOW_R + 120; if (d < 480) l.anims.forEach(f => f(t)); }
    }
  }
  function areaOf(inPav) {
    if (Math.hypot(pos.x - PLAZA.x, pos.y - PLAZA.y) < RING_OUT + 14) return inPav ? "公共會議室" : "中央廣場";
    for (const l of lots) { const dx = pos.x - l.ax, dz = pos.y - l.az, lx = dx * l.cs - dz * l.sn, lz = dx * l.sn + dz * l.cs; if (Math.abs(lx) <= LOT_HALF && lz >= -5 && lz <= ZMAX) return l.mine ? "我的家" : (l.h.name || "住戶") + "的家"; }
    return "社區街道";
  }

  function frame(now) {
    if (!c.offsetParent) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (now - last < 22) return;
    const dt = Math.min(0.06, (now - last) / 1000); last = now; const t = Date.now() - T0; frameN++;
    if (o.houseVer() !== hv) build();
    const w = c.clientWidth, h = c.clientHeight; if (w && h && (w !== cw || h !== ch)) { cw = w; ch = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    ang += (angT - ang) * 0.25; Z += (Zt - Z) * 0.25; pit += (pitT - pit) * 0.25;
    let moving = false;
    if (path.length) {
      const p = path[0], dx = p.x - pos.x, dy = p.y - pos.y, d = Math.hypot(dx, dy), st = SPEED * dt; moving = true; wasMoving = true;
      if (d > 0.01) yaw = Math.atan2(dx, dy);
      if (d <= st) { pos.x = p.x; pos.y = p.y; path.shift(); } else { pos.x += dx / d * st; pos.y += dy / d * st; }
    } else if (wasMoving) { wasMoving = false; report(); }
    if (!moving && pendingSit) { const s = pendingSit; pendingSit = null; if (Math.hypot(pos.x - s.sx, pos.y - s.sy) < 14 && !taken(s.seat)) { sitting = s; pos.x = s.sx; pos.y = s.sy; yaw = s.seat >= 5 ? Math.PI : 0; near = s; prompt(); report(); } }
    if (performance.now() - lastBeat > BEAT) report();
    let n = null;
    if (sitting) n = sitting; else if (!moving) { let bd = 16; for (const b of inter) { const d = Math.hypot(pos.x - b.sx, pos.y - b.sy); if (d < bd && info(b)) { bd = d; n = b; } } }
    if (n !== near) { near = n; prompt(); }
    const occ = seats.map(s => taken(s.seat) ? 1 : 0).join(""); if (occ !== lastOcc) { lastOcc = occ; prompt(); }
    const inPav = Math.abs(pos.x - PLAZA.x) < 85 * PK + 12 && Math.abs(pos.y - PLAZA.y) < 58 * PK + 12;
    if (frameN % 8 === 0) { const an = areaOf(inPav); if (an !== areaName) { areaName = an; o.whereEl.textContent = "📍 " + an; } }
    pavO += ((inPav ? 0.15 : 0.95) - pavO) * 0.18; if (pavMat) pavMat.opacity = pavO;
    manageLots(t, 2);
    // 我的角色
    const L = o.look(), l2 = L.fur ? L : { ...L, fur: { color: L.skin.color } }, lk = [l2.skin.id, l2.fur?.id, l2.hair?.id, l2.outfit.id, l2.acc?.id].join("|");
    if (lk !== myKey) { if (myRig) { scene.remove(myRig.root); free3(myRig.root); } myRig = buildCat(l2); myRig.root.scale.setScalar(CAT_S); myKey = lk; scene.add(myRig.root); }
    myRig.update(t, moving, !!sitting); myRig.root.position.set(pos.x, 0, pos.y);
    let dy = yaw - myRig.root.rotation.y; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; myRig.root.rotation.y += dy * 0.25;
    syncPeers(dt, t); if (Math.hypot(pos.x - PLAZA.x, pos.y - PLAZA.y) < 600) anims.forEach(f => f(t));
    wtex.offset.x = (t / 4000) % 1; wtex.offset.y = (t / 6000) % 1;
    // 相機
    const D = 210 / Z, cp = Math.cos(pit), sp = Math.sin(pit);
    cam.position.set(pos.x + Math.sin(ang) * cp * D, 10 + sp * D, pos.y + Math.cos(ang) * cp * D); cam.lookAt(pos.x - Math.sin(ang) * 14, 6, pos.y - Math.cos(ang) * 14); cam.updateMatrixWorld();
    sun.position.set(pos.x + 120, 240, pos.y + 90); sun.target.position.set(pos.x, 0, pos.y); sun.target.updateMatrixWorld();
    // 箭頭與名牌
    const bn = Math.sin(t / 250) * 1.6;
    for (const { ob, m, top } of markers) { const show = !!info(ob); m.visible = show; if (show) m.position.set(ob.fx, top + bn, ob.fz); }
    for (const l of houseLabels) place(l.el, l.x, l.y, l.z, Math.hypot(pos.x - l.x, pos.y - l.z) < 380);
    if (myEl) place(myEl, pos.x, 21, pos.y);
    if (compass) compass.firstElementChild.style.transform = `rotate(${ang}rad)`;
    renderer.render(scene, cam);
  }

  myEl = mkLabel(o.myName || "我", "who me");
  build();
  { const sp = o.spawn === "meeting" ? { x: PLAZA.x, y: PLAZA.y + 70 } : { x: doorOb.sx, y: doorOb.sy }; pos = { x: sp.x, y: sp.y }; yaw = 0; }
  manageLots(0, 99);
  return {
    start() { if (!raf) { last = 0; lastBeat = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    beat() { report(); },
    destroy() {
      cancelAnimationFrame(raf); raf = 0; ac.abort();
      peers.forEach(e => { if (e.rig) { scene.remove(e.rig.root); free3(e.rig.root); } e.el.remove(); }); peers.clear();
      houseLabels.forEach(l => l.el.remove()); myEl?.remove(); if (myRig) free3(myRig.root);
      lots.forEach(unloadLot); if (worldG) dispose(worldG); wtex.dispose(); waterMat.dispose(); renderer.dispose();
    },
    refresh() { if (o.houseVer() !== hv) build(); prompt(); },
    goto(name) { if (name === "meeting") walkTo(PLAZA.x, PLAZA.y + 70); else walkTo(doorOb.sx, doorOb.sy); }
  };
}