/* ═════════ 住宅區的匹克球場（3D 球場＋比賽介面）═════════
   球場位在中央廣場東邊：藍色球場、白線、球網、圍籬（西側有門）、場邊長椅、告示牌、場邊計分板。
   比賽規則與連線同步都在 pickle.js（15 分制、時機回擊、NPC 或學員對戰）；這裡負責：
   ・3D 球場、球、球拍、NPC 貓咪、場邊計分板
   ・比賽介面：計分、時機條、「發球／回擊」大按鈕（也可以直接點畫面）
   ・開賽時角色走到自己那一側站定、結束後走出球場、視角自動對準球場 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { Bld, buildCat , MATG } from "./world.js";

export const COURT = { cx: 1240, cz: 215, L: 120, W: 54 };
const { cx: CX, cz: CZ, L, W } = COURT;
const FX0 = CX - L / 2 - 14, FX1 = CX + L / 2 + 14, FZ0 = CZ - W / 2 - 20, FZ1 = CZ + W / 2 + 20;   // 圍籬範圍
const GATE = [CZ - 14, CZ + 14], KIT = 19, SIGN = { x: 1140, z: 236 }, EXIT = { x: 1148, y: 218 }, WATCH = { x: CX, y: FZ0 - 14 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const spotOf = s => ({ x: CX + (s === 1 ? -46 : 46), y: CZ, yaw: s === 1 ? Math.PI / 2 : -Math.PI / 2 });   // 1＝西側（面向東）、2＝東側（面向西）
const NPC_LOOK = { skin: { id: "npc_b", breed: "british" }, fur: { id: "npc_f", color: "#f6f0e6" }, hair: null, outfit: { id: "npc_o", kind: "hoodie", color: "#3a6fd0", color2: "#2a4f9a" }, acc: { id: "npc_a", kind: "cap" } };

let cssDone = false;
function injectCss() {
  if (cssDone) return; cssDone = true;
  const s = document.createElement("style"); s.id = "pkCss";
  s.textContent = `.pk-hud{position:absolute;left:6px;right:6px;bottom:50px;z-index:4;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.pk-hud>*{pointer-events:auto}
.pk-score{align-self:center;display:flex;gap:10px;align-items:center;background:#101827ee;color:#fff;border:1px solid #ffffff2a;border-radius:20px;padding:6px 14px;font-size:13px;font-weight:800}
.pk-score b{font-size:20px;color:#ffd24a;min-width:22px;text-align:center}.pk-score i{font-style:normal;opacity:.6}
.pk-info{align-self:center;background:#000a;color:#fff;border-radius:14px;padding:5px 12px;font-size:12px;font-weight:700;text-align:center;max-width:100%}
.pk-bar{position:relative;height:20px;background:#101827ee;border-radius:12px;overflow:hidden;border:1px solid #ffffff2a}
.pk-zone{position:absolute;top:0;bottom:0;background:#7be37b;opacity:.85}
.pk-dot{position:absolute;top:3px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#ffe03a;box-shadow:0 0 6px #000a}
.pk-row{display:flex;gap:8px}
.pk-btn{flex:1;height:58px;font-size:20px;font-weight:900;border:0;border-radius:16px;background:linear-gradient(135deg,#ffe03a,#f0a800);color:#3a2600;box-shadow:0 6px 16px #0007;touch-action:manipulation}
.pk-btn:disabled{opacity:.45}
.pk-hud.pk-spec{bottom:104px}
.pk-sec,.pk-leave{height:58px;padding:0 14px;border-radius:16px;border:1px solid #ffffff44;background:#101827ee;color:#fff;font-weight:800;font-size:13px}
.pk-pop{position:absolute;left:50%;bottom:100%;transform:translate(-50%,0);font-size:26px;font-weight:900;color:#fff;text-shadow:0 2px 0 #000a,0 0 12px #000;opacity:0;pointer-events:none;white-space:nowrap}
.pk-pop.show{animation:pkpop .9s ease-out forwards}
@keyframes pkpop{0%{opacity:0;transform:translate(-50%,10px) scale(.7)}15%{opacity:1;transform:translate(-50%,0) scale(1.15)}100%{opacity:0;transform:translate(-50%,-40px) scale(1)}}`;
  document.head.appendChild(s);
}

function courtMeshes(solids) {
  const b = new Bld(), gl = new Bld(), line = (x0, z0, x1, z1) => b.box("#ffffff", Math.abs(x1 - x0) || 0.9, 0.2, Math.abs(z1 - z0) || 0.9, (x0 + x1) / 2, 0.5, (z0 + z1) / 2);
  b.box("#4a9a5f", FX1 - FX0, 0.3, FZ1 - FZ0, CX, 0.05, CZ);                       // 外圈草綠地墊
  b.box("#3d78b8", L, 0.3, W, CX, 0.2, CZ);                                         // 球場
  b.box("#5d97d4", KIT * 2, 0.3, W, CX, 0.3, CZ);                                   // 廚房區（網前禁區）
  line(CX - L / 2, CZ - W / 2, CX + L / 2, CZ - W / 2); line(CX - L / 2, CZ + W / 2, CX + L / 2, CZ + W / 2);
  line(CX - L / 2, CZ - W / 2, CX - L / 2, CZ + W / 2); line(CX + L / 2, CZ - W / 2, CX + L / 2, CZ + W / 2);
  line(CX - KIT, CZ - W / 2, CX - KIT, CZ + W / 2); line(CX + KIT, CZ - W / 2, CX + KIT, CZ + W / 2);
  line(CX - L / 2, CZ, CX - KIT, CZ); line(CX + KIT, CZ, CX + L / 2, CZ);
  // 球網
  for (const s of [-1, 1]) b.cyl("#555d6e", 1, 11, CX, 0.5, CZ + s * (W / 2 + 3));
  gl.box("#ffffff", 0.6, 7.6, W + 4, CX, 3.4, CZ); b.box("#ffffff", 1, 1.6, W + 6, CX, 9.6, CZ);
  // 圍籬
  const fence = (x0, z0, x1, z1) => {
    const hz = z0 === z1, len = hz ? x1 - x0 : z1 - z0, n = Math.max(1, Math.ceil(len / 22));
    for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; b.box("#8a95a6", 1.6, 14.5, 1.6, x, 0, z); }
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const y of [13, 7]) b.box("#c8d0da", hz ? len : 1.2, 1.2, hz ? 1.2 : len, mx, y, mz);
    gl.box("#a9bdd4", hz ? len : 0.4, 11, hz ? 0.4 : len, mx, 1.5, mz);
  };
  fence(FX0, FZ0, FX1, FZ0); fence(FX0, FZ1, FX1, FZ1); fence(FX1, FZ0, FX1, FZ1); fence(FX0, FZ0, FX0, GATE[0]); fence(FX0, GATE[1], FX0, FZ1);
  for (const z of GATE) { b.box("#f6d365", 2.4, 17, 2.4, FX0, 0, z); b.ball("#f6d365", 1.9, FX0, 18, z); }
  solids.push([FX0 - 2, FZ0 - 2, FX1 + 2, FZ0 + 2], [FX0 - 2, FZ1 - 2, FX1 + 2, FZ1 + 2], [FX1 - 2, FZ0, FX1 + 2, FZ1], [FX0 - 2, FZ0, FX0 + 2, GATE[0]], [FX0 - 2, GATE[1], FX0 + 2, FZ1], [CX - 2, CZ - W / 2 - 4, CX + 2, CZ + W / 2 + 4]);
  // 場邊長椅
  for (const x of [CX - 26, CX + 26]) { const z = FZ0 - 10; b.box("#8a5a2a", 24, 2, 7, x, 6, z); b.box("#8a5a2a", 24, 7, 1.6, x, 8, z - 3); for (const dx of [-10, 10]) b.box("#555d6e", 2, 6, 6, x + dx, 0, z); solids.push([x - 12, z - 4, x + 12, z + 4]); }
  // 告示牌
  b.cyl("#6b4a2a", 1.4, 22, SIGN.x, 0, SIGN.z); b.box("#ffffff", 32, 17, 1.8, SIGN.x, 18, SIGN.z); b.box("#1f6fb5", 30, 15, 2, SIGN.x, 19, SIGN.z);
  b.ball("#ffe03a", 4, SIGN.x - 7, 26.5, SIGN.z + 1.6); b.box("#e0452e", 9, 1.4, 1.2, SIGN.x + 6, 27, SIGN.z + 1.7, 0, 0, 0.4); b.box("#ffffff", 20, 1.6, 1.2, SIGN.x, 21, SIGN.z + 1.7);
  solids.push([SIGN.x - 4, SIGN.z - 3, SIGN.x + 4, SIGN.z + 3]);
  return { solid: b.mesh(), glass: gl.mesh(MATG, false) };
}
const mkPaddle = col => { const b = new Bld(); b.ell(col, 0.5, 4.6, 3.8, 0, 7.4, 0); b.ell("#ffffff", 0.6, 1.2, 1, 0, 7.4, 0.8); b.box("#2b2f3a", 1, 4.6, 1.6, 0, 0.6, 0); return b.mesh(); };

export function createCourt(ctx) {
  injectCss();
  const pk = ctx.pickle || null, cg = new THREE.Group(); ctx.root.add(cg);
  const solids = ctx.solids, { solid, glass } = courtMeshes(solids); solid.castShadow = true; cg.add(solid); glass.castShadow = false; cg.add(glass); glass.material = glass.material;
  // 配件
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 8), new THREE.MeshLambertMaterial({ color: "#ffe03a" })); ball.castShadow = true; ball.visible = false; cg.add(ball);
  const paddles = [null, mkPaddle("#e0452e"), mkPaddle("#2f7fd0")]; paddles[1].visible = paddles[2].visible = false; cg.add(paddles[1], paddles[2]);
  const npc = buildCat(NPC_LOOK); npc.root.scale.setScalar(0.55); { const sp = spotOf(2); npc.root.position.set(sp.x, 0, sp.y); npc.root.rotation.y = sp.yaw; } npc.root.visible = false; cg.add(npc.root);
  // 場邊計分板（會一直顯示目前的比賽）
  const sc = document.createElement("canvas"); sc.width = 256; sc.height = 80; const sx = sc.getContext("2d"), stx = new THREE.CanvasTexture(sc); stx.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(64, 20), new THREE.MeshBasicMaterial({ map: stx, side: THREE.DoubleSide })); board.position.set(CX, 27, FZ0 - 1); cg.add(board);
  { const pb = new Bld(); for (const s of [-1, 1]) pb.box("#555d6e", 2, 22, 2, CX + s * 30, 0, FZ0 - 1); pb.box("#2b2f3a", 68, 24, 1.2, CX, 15, FZ0 - 1.8); cg.add(pb.mesh()); }
  // 互動物件：告示牌（玩家在這裡選擇對戰方式）
  const ob = { court: 1, sx: EXIT.x, sy: SIGN.z - 12, fx: SIGN.x, fz: SIGN.z, h: 32, r: 24 };
  ctx.proxy(ob, 34, 30, 14, SIGN.x, 15, SIGN.z); ctx.addMarker(ob, 36); ctx.label("🏓 匹克球場", CX, 36, CZ);

  /* 比賽介面 */
  const hud = document.createElement("div"); hud.className = "pk-hud hidden";
  hud.innerHTML = `<div class="pk-score"><span class="pa"></span><b class="sa">0</b><i>:</i><b class="sb">0</b><span class="pb"></span></div><div class="pk-info"></div><div class="pk-bar hidden"><div class="pk-zone"></div><div class="pk-dot"></div></div><div class="pk-row"><button type="button" class="pk-btn"></button><button type="button" class="pk-sec hidden"></button><button type="button" class="pk-leave">離開</button></div><div class="pk-pop"></div>`;
  ctx.uiRoot.appendChild(hud);
  const q = s => hud.querySelector(s), E = { pa: q(".pa"), pb: q(".pb"), sa: q(".sa"), sb: q(".sb"), info: q(".pk-info"), bar: q(".pk-bar"), zone: q(".pk-zone"), dot: q(".pk-dot"), btn: q(".pk-btn"), sec: q(".pk-sec"), leave: q(".pk-leave"), pop: q(".pk-pop") };
  const setT = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } }, setV = (el, show) => { if (el._v !== show) { el._v = show; el.classList.toggle("hidden", !show); } };
  const pop = (txt, col) => { E.pop.textContent = txt; E.pop.style.color = col || "#fff"; E.pop.classList.remove("show"); void E.pop.offsetWidth; E.pop.classList.add("show"); };
  let secFn = null;
  const press = () => {
    const v = pk && pk.view(); if (!v || !v.me) return;
    if (v.ph === "serve" && v.sv === v.me) { pk.serve(); return; }
    if (v.ph === "fly") { const r = pk.hit(); if (r === "early") pop("太早了！", "#ff9a8a"); }
  };
  E.btn.addEventListener("pointerdown", e => { e.preventDefault(); press(); });
  E.sec.addEventListener("click", () => secFn && secFn());
  E.leave.addEventListener("click", () => { pk && pk.leave(); });

  let locked = false, wasMe = 0, tries = 0, lastWalk = 0, lastStep = -1, prevS = null, swing = [0, 0, 0], hop = 0, scT = 0;
  const bounce = (a, b, u, v) => { /* 球的位置：起點→終點的拋物線 */
    const za = CZ + Math.sin(v.step * 1.3) * 9, zb = CZ + Math.sin(v.step * 2.1 + 1) * 9, uu = Math.min(u, 1);
    const x = a.x + (b.x - a.x) * u, z = za + (zb - za) * u, arc = 21 - v.q * 8;
    let y = 8 + (4 - 8) * uu + Math.sin(Math.PI * uu) * arc; if (u > 1) y = Math.max(1.9, 4 - (u - 1) * 40);
    return [x, y, z];
  };

  function update(t, now) {
    const v = pk ? pk.view() : null, me = v ? v.me : 0, pp = ctx.getPos();
    // 自己的角色：走到自己那一側站定；比賽結束後走出球場
    if (me) {
      const sp = spotOf(me), d = Math.hypot(pp.x - sp.x, pp.y - sp.y);
      if (d > 7 && !locked) { if (now - lastWalk > 1800) { if (++tries > 3) { ctx.lock(sp.x, sp.y, sp.yaw); locked = true; ctx.report(); } else { ctx.walkTo(sp.x, sp.y); lastWalk = now; } } }
      else if (!locked || d > 1) { ctx.lock(sp.x, sp.y, sp.yaw); locked = true; ctx.report(); }
    } else if (wasMe) { locked = false; tries = 0; ctx.walkTo(EXIT.x, EXIT.y); }
    wasMe = me;
    // 3D：球、球拍、NPC
    npc.root.visible = !!(v && v.npc); if (npc.root.visible) { npc.update(t, false, false); npc.root.position.y = Math.max(0, Math.sin(clamp(1 - (now - hop) / 260, 0, 1) * Math.PI)) * 3; }
    if (v) {
      if (v.step !== lastStep) { lastStep = v.step; if (v.ph === "fly") { swing[v.ht] = now; if (v.npc && v.ht === 2) hop = now; if (v.me && v.ht === v.me && v.ph === "fly" && v.rl > 0) pop(v.q >= 0.8 ? "完美！" : v.q >= 0.5 ? "好球" : "勉強", v.q >= 0.8 ? "#ffe03a" : "#fff"); } }
      const sa = spotOf(1), sb = spotOf(2);
      for (const s of [1, 2]) { const sp = s === 1 ? sa : sb, k = clamp(1 - (now - swing[s]) / 260, 0, 1); paddles[s].visible = true; paddles[s].position.set(sp.x + (s === 1 ? 7 : -7), 0, sp.y - 5 * (s === 1 ? 1 : -1)); paddles[s].rotation.y = (s === 1 ? -1 : 1) * k * 1.1; paddles[s].rotation.z = (s === 1 ? -1 : 1) * k * 0.35; }
      ball.visible = true;
      if (v.ph === "fly") { const a = spotOf(v.ht), b = spotOf(v.ht === 1 ? 2 : 1), u = clamp((now - v.flyStart) / v.dur, 0, 1.2), p = bounce(a, b, u, v); ball.position.set(p[0], p[1], p[2]); }
      else if (v.ph === "serve" || v.ph === "wait") { const s = spotOf(v.ph === "wait" ? 1 : v.sv); ball.position.set(s.x + (s.x < CX ? 8 : -8), 9, s.y - 4); }
      else ball.position.set(CX, 2, CZ);
    } else { ball.visible = false; paddles[1].visible = paddles[2].visible = false; }
    // 計分變化提示
    if (v && v.ph !== "wait") { const cur = [v.a.score, v.b.score]; if (prevS && (cur[0] !== prevS[0] || cur[1] !== prevS[1])) { const sc1 = cur[0] > prevS[0] ? 1 : 2; if (v.me) { pop(sc1 === v.me ? "得分！" : "失分", sc1 === v.me ? "#7be37b" : "#ff9a8a"); } else ctx.note((sc1 === 1 ? v.a.name : v.b.name) + " 得分"); } prevS = cur; } else prevS = null;
    // 場邊計分板
    if (now - scT > 300) {
      scT = now; sx.fillStyle = "#0f1a2c"; sx.fillRect(0, 0, 256, 80); sx.fillStyle = "#ffd24a"; sx.font = "bold 14px sans-serif"; sx.textAlign = "center"; sx.fillText("🏓 匹克球 15 分制", 128, 16);
      if (v) {
        sx.fillStyle = "#fff"; sx.font = "bold 13px sans-serif"; sx.fillText(`${v.sv === 1 && v.ph !== "end" ? "● " : ""}${(v.a.name || "").slice(0, 8)}`, 64, 38); sx.fillText(`${v.sv === 2 && v.ph !== "end" ? "● " : ""}${(v.b.name || "等待中").slice(0, 8)}`, 192, 38);
        sx.fillStyle = "#7be37b"; sx.font = "bold 30px sans-serif"; sx.fillText(String(v.a.score), 64, 70); sx.fillText(String(v.b.score), 192, 70); sx.fillStyle = "#fff"; sx.fillText(":", 128, 68);
      } else { sx.fillStyle = "#9aa6bb"; sx.font = "13px sans-serif"; sx.fillText("球場空閒中・歡迎挑戰", 128, 52); }
      stx.needsUpdate = true;
    }
    // 介面
    const near = !me && v && Math.hypot(pp.x - CX, pp.y - CZ) < 170;
    setV(hud, !!(v && (me || near)));
    if (!v || !(me || near)) return;
     hud.classList.toggle("pk-spec", !me);
    setT(E.pa, (v.sv === 1 && v.ph !== "end" ? "● " : "") + (v.a.name || "")); setT(E.pb, (v.b.name || "等待中") + (v.sv === 2 && v.ph !== "end" ? " ●" : ""));
    setT(E.sa, String(v.a.score)); setT(E.sb, String(v.b.score));
    let info = "", btn = "", btnOn = false, sec = "", bar = false;
    if (!me) info = v.ph === "wait" ? `${v.a.name} 在等對手` : "觀戰中";
    else if (v.ph === "wait") { info = "🏓 等待對手加入…（也可以改與 NPC 對打）"; sec = "🤖 改打 NPC"; secFn = async () => { await pk.leave(); pk.startNpc(); }; }
    else if (v.ph === "serve") { const mine = v.sv === v.me; info = mine ? "輪到你發球" : "對手準備發球…"; btn = mine ? "🏓 發球" : "對手發球中"; btnOn = mine; }
    else if (v.ph === "fly") {
      const recv = v.ht === 1 ? 2 : 1, mine = recv === v.me; info = (mine ? "球來了！在綠色亮區按「回擊」" : "等對手回擊…") + (v.rl > 1 ? `　連續回擊 ${v.rl}` : ""); btn = mine ? "🏓 回擊！" : "等待中"; btnOn = mine; bar = mine;
      if (mine) { const span = v.dur + 2 * v.W; E.zone.style.left = ((v.dur - v.W) / span * 100) + "%"; E.zone.style.width = (2 * v.W / span * 100) + "%"; E.dot.style.left = (clamp((now - v.flyStart) / span, 0, 1) * 100) + "%"; }
    } else if (v.ph === "end") {
      info = v.ab ? "對手已離開，比賽中止" : v.w === v.me ? `🏆 你贏了！${v.reward ? " +" + v.reward + " coin" : "（今日獎勵已達上限）"}` : "這場輸了，再接再厲！";
      sec = "再來一場"; secFn = async () => { const was = v.npc; await pk.leave(); was ? pk.startNpc() : pk.start(); };
    }
    setT(E.info, info); setV(E.bar, bar); setV(E.btn, !!btn); if (btn) { setT(E.btn, btn); E.btn.disabled = !btnOn; }
    setV(E.sec, !!sec); if (sec) setT(E.sec, sec); setV(E.leave, !!me);
  }

  return {
    ob, update,
    playing: () => !!(pk && pk.view() && pk.view().me),
    side: () => (pk && pk.view() ? pk.view().me : 0),
    press, camFocus: () => (pk && pk.view() && pk.view().me ? { x: CX, z: CZ } : null),
    info(b) {
      const v = pk ? pk.view() : null; if (v && v.me) return null;
      if (!pk) return { name: "🏓 匹克球場（尚未連線）", acts: [{ label: "了解", fn: () => {} }] };
      const st = pk.status();
      if (st.kind === "busy") return { name: `🏓 球場使用中：${st.n1} ${st.s1}:${st.s2} ${st.n2}`, acts: [{ label: "到場邊觀戰", fn: () => ctx.walkTo(WATCH.x, WATCH.y) }] };
      if (st.kind === "wait") return { name: `🏓 ${st.n1} 正在等對手`, acts: [{ label: "加入對戰", fn: () => pk.start() }] };
      return { name: "🏓 匹克球・15 分制", acts: [{ label: "找學員對戰", fn: () => pk.start() }, { label: "🤖 與 NPC 對打", fn: () => pk.startNpc() }] };
    },
    destroy() { hud.remove(); ctx.root.remove(cg); cg.traverse(x => { x.geometry?.dispose?.(); if (x.material && x.material.map) { x.material.map.dispose(); } }); free(npc); },
  };
  function free(n) { n.root.traverse(x => x.geometry?.dispose?.()); }
}
