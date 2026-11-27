/* ═════════ 住宅區（共用 3D 世界）═════════
   所有住戶的房子排成街區、中央廣場是公共會議室，可看到其他在線角色。 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { shade, vivid } from "./cat.js";
import { Bld, MAT, buildCat, MODEL, ROOF, HW, HH } from "./world.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TW = 1100, STREET0 = 470, PITCH = 420, PER = 12;
const PLAZA = { x: 550, y: 130 }, K = 0.8, PC = { x: 541, y: 82 };
const CAT_S = 0.55, SPEED = 60, CS = 8, R_BODY = 4, BEAT = 10000;
const lotPos = i => { const rp = Math.floor(i / PER), k = i % PER, north = k < 6, c = north ? k : k - 6, sy = STREET0 + rp * PITCH; return { x: 100 + c * 180, y: north ? sy - 120 : sy + 120, face: north ? 1 : -1, sy }; };
const W = (lx, ly) => [PLAZA.x + (lx - PC.x) * K, PLAZA.y + (ly - PC.y) * K];
const free3 = r => r.traverse(x => { x.geometry?.dispose?.(); });

/* 房子外觀（縮小後排在街區裡；含鄰居的外觀裝潢） */
function houseGroup(tier, deco, T, anims) {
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
  const add = (id, x, z) => { const m = MODEL[id]?.mk(T, {}); if (!m) return; m.position.set(x, 0, z); g.add(m); if (m.userData.upd) anims.push(m.userData.upd); };
  const fz = hh / 2;
  if (deco >= 1) { add("planter", -hw / 2 + 24, fz + 9); add("planter", hw / 2 - 24, fz + 9); }
  if (deco >= 2) add("awning", 0, fz + 5);
  if (deco >= 4) add("arch", 0, fz + 16);
  if (deco >= 5) { add("hedge", -hw / 2 + 8, fz + 12); add("hedge", hw / 2 - 8, fz + 12); }
  if (deco >= 6) { add("flagpole", hw / 2 + 18, fz + 10); add("flagpole", -hw / 2 - 18, fz + 10); }
  return { g, eh, top: eh + hgt, hw, hh };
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
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#a8dcff"); scene.fog = new THREE.Fog("#a8dcff", 420, 1300);
  const cam = new THREE.PerspectiveCamera(35, 0.6, 3, 3200);
  scene.add(new THREE.HemisphereLight("#d8efff", "#7bbf62", 1.05));
  const sun = new THREE.DirectionalLight("#fff1d6", 1.35); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 800 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5;
  scene.add(sun, sun.target);
  const markGeo = new THREE.ConeGeometry(2.6, 6, 8).rotateX(Math.PI), markMat = new THREE.MeshBasicMaterial({ color: "#ffd24a" }), markMat2 = new THREE.MeshBasicMaterial({ color: "#cfe3ff" });
  const proxyMat = new THREE.MeshBasicMaterial({ color: "#000" });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), gPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3(), v3 = new THREE.Vector3();
  const T0 = Date.now(), ZMIN = 0.5, ZMAX = 2.6, PMIN = 0.2, PMAX = 1.3, P0 = 0.62;
  let H = [], hv = "", TH = 800, grid = null, GWc = 0, GHc = 0, worldG = null, anims = [], pickables = [], markers = [], seats = [], inter = [], doorOb = null, screenOb = null, houseLabels = [], pavMat = null, pavO = 0.95;
  let pos = { x: 550, y: 320 }, path = [], yaw = 0, sitting = null, pendingSit = null, near = null, raf = 0, last = 0, areaName = "", lastBeat = 0, wasMoving = false, lastOcc = "", cw = 0, ch = 0;
  let ang = 0, angT = 0, Z = 1, Zt = 1, pit = P0, pitT = P0, drag = null, pinch = null;
  const ptrs = new Map(), peers = new Map();
  let myRig = null, myKey = "", myEl = null;

  const mkLabel = (txt, cls) => { const el = document.createElement("span"); el.className = "g-tag " + cls; el.textContent = txt; o.tagsEl.appendChild(el); return el; };
  const place = (el, x, y, z, show = true) => { v3.set(x, y, z).project(cam); const vis = show && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; el.style.display = vis ? "" : "none"; if (vis) { el.style.left = ((v3.x * 0.5 + 0.5) * 100) + "%"; el.style.top = ((-v3.y * 0.5 + 0.5) * 100) + "%"; } };
  function dispose(g) { g.traverse(x => { if (x.userData.keep) return; x.geometry?.dispose?.(); const ms = Array.isArray(x.material) ? x.material : x.material ? [x.material] : []; ms.forEach(m => { if (m !== MAT && m !== proxyMat) { m.map?.dispose?.(); m.dispose?.(); } }); }); }

  /* 地圖碰撞與尋路 */
  const blocked = (x, y) => x < 6 || x > TW - 6 || y < 6 || y > TH - 6 || grid[Math.floor(y / CS) * GWc + Math.floor(x / CS)] === 1;
  const mark = r => { const i0 = Math.max(0, Math.floor((r[0] - R_BODY) / CS)), i1 = Math.min(GWc - 1, Math.floor((r[2] + R_BODY) / CS)), j0 = Math.max(0, Math.floor((r[1] - R_BODY) / CS)), j1 = Math.min(GHc - 1, Math.floor((r[3] + R_BODY) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * GWc + i] = 1; };
  const los = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 3); for (let i = 1; i < n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
  function findPath(sx, sy, tx, ty) {
    const ci = v => clamp(Math.floor(v / CS), 0, GWc - 1), cj = v => clamp(Math.floor(v / CS), 0, GHc - 1);
    const s = cj(sy) * GWc + ci(sx), prev = new Int32Array(GWc * GHc).fill(-2), q = [s]; prev[s] = -1;
    const ok = (i, j) => i >= 0 && j >= 0 && i < GWc && j < GHc && !grid[j * GWc + i];
    let best = s, bd = Infinity;
    for (let h = 0; h < q.length; h++) {
      const k = q[h], i = k % GWc, j = (k / GWc) | 0, d = Math.hypot(i * CS + CS / 2 - tx, j * CS + CS / 2 - ty);
      if (d < bd - 0.01) { bd = d; best = k; }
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

  /* 建立整個住宅區（住戶名單改變時重建） */
  function build() {
    H = o.houses(); hv = o.houseVer();
    const n = Math.max(1, H.length); TH = STREET0 + (Math.ceil(n / PER) - 1) * PITCH + 260;
    GWc = Math.ceil(TW / CS); GHc = Math.ceil(TH / CS); grid = new Uint8Array(GWc * GHc);
    if (worldG) { scene.remove(worldG); dispose(worldG); }
    houseLabels.forEach(l => l.el.remove()); houseLabels = [];
    worldG = new THREE.Group(); scene.add(worldG); anims = []; pickables = []; markers = []; seats = []; doorOb = null; screenOb = null;
    const solids = [], S0 = o.scenes[0], mats = {};
    const flat = (w, d, x, z, col, y = 0.05) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats[col] || (mats[col] = new THREE.MeshLambertMaterial({ color: col }))); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; worldG.add(m); };
    const proxy = (ob, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), proxyMat); m.position.set(x, y, z); m.visible = false; m.userData.ob = ob; worldG.add(m); pickables.push(m); };
    const addMarker = (ob, top, mat = markMat) => { const m = new THREE.Mesh(markGeo, mat); m.userData.keep = true; m.visible = false; worldG.add(m); markers.push({ ob, m, top }); };
    // 地面
    const tc = document.createElement("canvas"); tc.width = tc.height = 64; const tx = tc.getContext("2d"); tx.fillStyle = "#6dbb5a"; tx.fillRect(0, 0, 64, 64); tx.fillStyle = "#66b354"; tx.fillRect(0, 0, 32, 32); tx.fillRect(32, 32, 32, 32);
    const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set((TW + 1600) / 64, (TH + 1600) / 64);
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(TW + 1600, TH + 1600), new THREE.MeshLambertMaterial({ map: tex })); gm.rotation.x = -Math.PI / 2; gm.position.set(TW / 2, 0, TH / 2); gm.receiveShadow = true; worldG.add(gm);
    flat(220, 170, PLAZA.x, PLAZA.y, "#cfc8b8");
    for (let r = 0; r < Math.ceil(n / PER); r++) { const sy = STREET0 + r * PITCH; flat(TW + 60, 90, TW / 2, sy, "#8e949e"); flat(TW + 60, 2.5, TW / 2, sy, "#f0d9a5", 0.08); }
    // 住戶的房子
    H.forEach((h, i) => {
      const lp = lotPos(i), T = o.scenes[clamp(h.tier, 0, 6)] || S0, mine = h.uid === o.uid;
      const hg = houseGroup(clamp(h.tier, 0, 6), h.deco, T, anims), s = Math.min(0.8, 150 / (hg.hw + 2 * (5 + h.tier))), dpt = hg.hh * s / 2;
      const cz = lp.y - lp.face * (63 - dpt), doorZ = cz + lp.face * dpt;
      hg.g.scale.setScalar(s); hg.g.position.set(lp.x, 0, cz); hg.g.rotation.y = lp.face === 1 ? 0 : Math.PI; worldG.add(hg.g);
      flat(164, 140, lp.x, lp.y, mine ? "#a8dc7a" : "#78c45f", 0.04);
      const edge = lp.sy - lp.face * 45; flat(22, Math.abs(edge - doorZ), lp.x, (edge + doorZ) / 2, "#cbbd9a", 0.06);
      solids.push([lp.x - hg.hw * s / 2 - 3, cz - dpt - 3, lp.x + hg.hw * s / 2 + 3, cz + dpt + 3]);
      const el = mkLabel(mine ? "🏠 我的家" : (h.name || "住戶") + "的家", mine ? "who me" : "who");
      houseLabels.push({ el, x: lp.x, y: hg.top * s + 8, z: cz });
      if (mine) {
        doorOb = { home: 1, sx: lp.x, sy: doorZ + lp.face * 20, fx: lp.x, fz: cz };
        proxy(doorOb, hg.hw * s, hg.top * s + 10, hg.hh * s, lp.x, (hg.top * s + 10) / 2, cz); addMarker(doorOb, hg.top * s + 16);
      }
    });
    // 公共會議室
    const pv = pavilionGroup(S0, anims); pv.g.scale.setScalar(K); pv.g.position.set(PLAZA.x, 0, PLAZA.y); worldG.add(pv.g); pavMat = pv.mat;
    const R = (cx, cy, hx, tp, bt) => { const [a, b] = W(cx, cy); return [a - hx * K, b - tp * K, a + hx * K, b + bt * K]; };
    [[466, 34], [616, 34], [466, 132], [541, 132], [616, 132]].forEach(([x, y]) => solids.push(R(x, y, 5, 5, 5)));
    solids.push(R(541, 92, 48, 14, 2), R(541, 40, 30, 6, 4));
    houseLabels.push({ el: mkLabel("🏛 公共會議室", "obj"), x: PLAZA.x, y: 62, z: PLAZA.y });
    for (let k = 1; k <= 8; k++) { const [wx, wz] = W(505 + 24 * ((k - 1) % 4), k <= 4 ? 66 : 104), ob = { seat: k, sx: wx, sy: wz, fx: wx, fz: wz }; seats.push(ob); proxy(ob, 12, 18, 12, wx, 9, wz); addMarker(ob, 22, markMat2); }
    { const [wx, wz] = W(541, 40), [fx, fz] = W(541, 58); screenOb = { screen: 1, sx: fx, sy: fz, fx: wx, fz: wz }; proxy(screenOb, 60 * K, 40, 12, wx, 22, wz); addMarker(screenOb, 46); }
    // 樹
    const tree = (x, z) => { const m = MODEL.tree.mk(S0, {}); m.position.set(x, 0, z); m.scale.setScalar(0.8); worldG.add(m); solids.push([x - 5, z - 4, x + 5, z + 4]); };
    for (let y = 330; y < TH - 40; y += 170) { tree(28, y); tree(TW - 28, y); }
    [[250, 60], [850, 60], [250, 200], [850, 200]].forEach(([x, y]) => tree(x, y));
    solids.forEach(mark);
    inter = [doorOb, ...seats, screenOb].filter(Boolean);
    if (!doorOb) doorOb = { home: 1, sx: PLAZA.x, sy: 320, fx: PLAZA.x, fz: 320 };
    if (blocked(pos.x, pos.y)) pos = { x: doorOb.sx, y: doorOb.sy };
    path = []; near = null; prompt();
  }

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
    if (ptrs.size >= 2 && pinch) { const [a, b] = [...ptrs.values()]; Zt = clamp(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d, ZMIN, ZMAX); return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.moved) { angT = drag.a - dx * 0.012; pitT = clamp(drag.k + dy * 0.006, PMIN, PMAX); }
  }, sig);
  const release = e => { const had = ptrs.delete(e.pointerId), d = drag; if (ptrs.size < 2) pinch = null; if (ptrs.size === 0) { drag = null; if (d && !d.moved && had && e.type === "pointerup") tap(e); } };
  c.addEventListener("pointerup", release, sig); c.addEventListener("pointercancel", release, sig);
  c.addEventListener("wheel", e => { e.preventDefault(); Zt = clamp(Zt * Math.exp(-e.deltaY * 0.0012), ZMIN, ZMAX); }, { passive: false, signal: ac.signal });
  function activate(b) { if (near === b && !path.length) { const i = info(b); if (i) i.acts[0].fn(); return; } walkTo(b.sx, b.sy); if (b.seat) pendingSit = b; }
  function tap(e) {
    const r = c.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    for (const h of ray.intersectObjects(pickables, true)) { const b = h.object.userData.ob; if (b && info(b)) { activate(b); return; } }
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

  function frame(now) {
    if (!c.offsetParent) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (now - last < 22) return;
    const dt = Math.min(0.06, (now - last) / 1000); last = now; const t = Date.now() - T0;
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
    const inPav = Math.abs(pos.x - PLAZA.x) < 85 * K + 12 && Math.abs(pos.y - PLAZA.y) < 58 * K + 12;
    const an = inPav ? "公共會議室" : pos.y < 270 ? "中央廣場" : "住宅區"; if (an !== areaName) { areaName = an; o.whereEl.textContent = "📍 " + an; }
    pavO += ((inPav ? 0.15 : 0.95) - pavO) * 0.18; if (pavMat) pavMat.opacity = pavO;
    // 我的角色
    const L = o.look(), l2 = L.fur ? L : { ...L, fur: { color: L.skin.color } }, lk = [l2.skin.id, l2.fur?.id, l2.hair?.id, l2.outfit.id, l2.acc?.id].join("|");
    if (lk !== myKey) { if (myRig) { scene.remove(myRig.root); free3(myRig.root); } myRig = buildCat(l2); myRig.root.scale.setScalar(CAT_S); myKey = lk; scene.add(myRig.root); }
    myRig.update(t, moving, !!sitting); myRig.root.position.set(pos.x, 0, pos.y);
    let dy = yaw - myRig.root.rotation.y; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; myRig.root.rotation.y += dy * 0.25;
    syncPeers(dt, t); anims.forEach(f => f(t));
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
  { const sp = o.spawn === "meeting" ? { x: PLAZA.x, y: PLAZA.y + 64 } : { x: doorOb.sx, y: doorOb.sy }; pos = { x: sp.x, y: sp.y }; yaw = 0; }
  return {
    start() { if (!raf) { last = 0; lastBeat = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    beat() { report(); },
    destroy() { cancelAnimationFrame(raf); raf = 0; ac.abort(); peers.forEach(e => { if (e.rig) { scene.remove(e.rig.root); free3(e.rig.root); } e.el.remove(); }); peers.clear(); houseLabels.forEach(l => l.el.remove()); myEl?.remove(); if (myRig) free3(myRig.root); if (worldG) dispose(worldG); renderer.dispose(); },
    refresh() { if (o.houseVer() !== hv) build(); prompt(); },
    goto(name) { if (name === "meeting") walkTo(PLAZA.x, PLAZA.y + 64); else walkTo(doorOb.sx, doorOb.sy); }
  };
}
