/* ═════════ 水果合成遊戲庭（住宅區）═════════
   ・3D 遊戲庭：走進去出現「開始玩」，進入後開啟 2D 物理小遊戲（兩顆相同水果合成更大的水果，8 種）
   ・合成最大的 🍉 西瓜＝勝利；水果超出頂端虛線太久＝失敗
   ・次數、廣告、獎勵都由 game.js 透過 ctx.api 處理：
       api = { uid, info(), start(), watchAd(), reward(score, won), ask(msg) } */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { Bld, MAT } from "./world.js";
import { esc } from "./helpers.js";

export const FRUITS = [
  { n: "櫻桃", e: "🍒", r: 14, c: "#e63950" },
  { n: "草莓", e: "🍓", r: 19, c: "#ff5d73" },
  { n: "葡萄", e: "🍇", r: 25, c: "#9b5de5" },
  { n: "橘子", e: "🍊", r: 31, c: "#ff9f1c" },
  { n: "蘋果", e: "🍎", r: 39, c: "#e63946" },
  { n: "水蜜桃", e: "🍑", r: 48, c: "#ffb4a2" },
  { n: "鳳梨", e: "🍍", r: 58, c: "#f6c445" },
  { n: "西瓜", e: "🍉", r: 70, c: "#3aa655" }
];
const W = 300, H = 460, LINE = 100, DROP_Y = 48, GRAV = 1500, WIN_LV = FRUITS.length - 1;
const PTS = [1, 3, 6, 10, 15, 21, 28, 36];
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
export const HALL = { cx: 610, cz: 75, w: 120, d: 90 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rollLv = () => { const r = Math.random() * 100; return r < 35 ? 0 : r < 65 ? 1 : r < 87 ? 2 : 3; };

let cssDone = false;
function injectCss() {
  if (cssDone) return; cssDone = true;
  const s = document.createElement("style"); s.id = "frCss";
  s.textContent = `.fr-ov{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;background:linear-gradient(180deg,#2a1b4d,#16213e);color:#fff;border-radius:14px;overflow:hidden;user-select:none;-webkit-user-select:none}
.fr-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#0006;font-size:13px;font-weight:800}
.fr-top button{width:32px;height:32px;border-radius:50%;border:0;background:#ffffff26;color:#fff;font-size:18px;line-height:1;padding:0}
.fr-left{font-size:11px;color:#ffe08a}
.fr-hud{display:flex;justify-content:space-between;align-items:center;padding:4px 12px;font-size:12px;font-weight:700;color:#d9d2f2}
.fr-hud b{color:#ffd24a;font-size:16px;font-variant-numeric:tabular-nums}
.fr-nx span{font-size:22px;vertical-align:middle}
.fr-stage{flex:1;min-height:0;display:grid;place-items:center;padding:2px 6px;overflow:hidden}
.fr-stage canvas{display:block;border-radius:14px;touch-action:none;cursor:pointer}
.fr-chain{display:flex;justify-content:center;align-items:center;gap:2px;padding:5px 4px 8px;font-size:15px}
.fr-chain i,.fr-row i{font-style:normal;color:#ffffff66;font-size:10px}
.fr-panel{position:absolute;inset:0;z-index:2;background:#0b0f1fe8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center}
.fr-panel h3{margin:0;font-size:22px}
.fr-panel p{margin:0;font-size:13px;line-height:1.7;color:#cfc8ea;max-width:300px}
.fr-big{font-size:46px;line-height:1}
.fr-row{display:flex;gap:2px;align-items:center;justify-content:center;font-size:21px}
.fr-btns{display:flex;flex-direction:column;gap:8px;width:100%;max-width:260px;margin-top:4px}
.fr-btn{border:0;border-radius:12px;padding:12px 14px;font-weight:800;font-size:14px;background:linear-gradient(135deg,#ffe03a,#f0a800);color:#3a2600}
.fr-btn.alt{background:#ffffff1f;color:#fff;border:1px solid #ffffff44}
.fr-btn:disabled{opacity:.45}
.fr-panel .fr-small{font-size:11px;color:#9aa6bb}`;
  document.head.appendChild(s);
}

function labelPlane(text, w, h, pw, ph, bg, fg) {
  const cv = document.createElement("canvas"); cv.width = pw; cv.height = ph; const x = cv.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, pw, ph); x.fillStyle = fg; x.font = `bold ${Math.round(ph * 0.5)}px ${EMOJI_FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, pw / 2, ph / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

export function createFruity(ctx) {
  injectCss();
  const api = ctx.api || null;
  const { cx, cz, w, d } = HALL, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, WH = 34;
  const cg = new THREE.Group(); ctx.root.add(cg);

  /* ───────── 3D 遊戲庭 ───────── */
  const b = new Bld(), rf = new Bld();
  b.box("#e8d9b0", w + 14, 1.2, d + 14, cx, 0, cz);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) b.box((i + j) % 2 ? "#ffe9b8" : "#ffd4e1", 20, 0.6, 22.5, x0 + 10 + i * 20, 1.2, z0 + 11.25 + j * 22.5);
  b.box("#ffc6d9", w, WH, 3, cx, 1.2, z0); b.box("#ffc6d9", 3, WH, d, x0, 1.2, cz); b.box("#ffc6d9", 3, WH, d, x1, 1.2, cz);
  for (let k = 0; k < 6; k++) b.box("#ffffff", 8, WH - 8, 0.4, x0 + 10 + k * 20, 5, z0 + 1.8);
  for (const px of [x0, x1]) { b.cyl("#fff3c4", 3.2, WH + 2, px, 1.2, z1); b.ball("#ffd24a", 3.8, px, WH + 4, z1); }
  b.box("#6b3fa0", 74, 12, 2, cx, WH - 12, z1 + 1);
  for (const px of [x0 + 12, x1 - 12]) { b.box("#c0703a", 14, 6, 8, px, 1.2, z1 - 6); b.box("#3fae4a", 12, 2, 6, px, 7.2, z1 - 6); b.ball("#ff6fa5", 2.4, px - 3, 10.6, z1 - 6); b.ball("#ffd24a", 2.4, px + 3, 11, z1 - 6); }
  // 後牆展示架：8 種水果由小到大
  b.box("#8a5a2a", w - 14, 2, 8, cx, 15, z0 + 6);
  FRUITS.forEach((f, i) => { const r = 2 + i * 0.7; b.ball(f.c, r, x0 + 12 + i * ((w - 24) / 7), 16 + r, z0 + 6); });
  // 遊戲機
  b.box("#7b5cff", 30, 40, 16, cx, 1.2, z0 + 6); b.box("#2b2f3a", 26, 22, 1, cx, 16, z0 + 14.2); b.box("#ffd24a", 30, 5, 17, cx, 36.2, z0 + 6);
  for (const sx of [-8, 0, 8]) b.ball(["#ff5a7a", "#ffd24a", "#5fd3ff"][sx / 8 + 1], 1.6, cx + sx, 13, z0 + 15);
  // 懶骨頭
  b.ell("#ff8fb8", 7, 4, 7, x0 + 14, 5, cz + 12); b.ell("#8fd0ff", 7, 4, 7, x1 - 14, 5, cz + 12);
  // 屋頂（走進去會變透明）
  rf.box("#ff7aa2", w + 16, 4, d + 16, cx, WH + 1.2, cz);
  for (let k = 0; k < 7; k++) rf.box("#ffffff", 8, 0.8, d + 16, x0 - 4 + k * 20, WH + 5.2, cz);
  FRUITS.forEach((f, i) => { const r = 3 + i * 1.25; rf.ball(f.c, r, x0 + 6 + i * ((w - 12) / 7), WH + 5.2 + r, z1 + 2); });
  rf.ball("#3aa655", 11, cx, WH + 16, cz - 12); rf.ball("#2e8b46", 4, cx - 5, WH + 24, cz - 12);
  const roofMat = MAT.clone(); roofMat.transparent = true; roofMat.side = THREE.DoubleSide;
  const solid = b.mesh(); solid.castShadow = true; cg.add(solid);
  const roof = rf.mesh(roofMat, false); roof.castShadow = false; cg.add(roof);
  const sign = labelPlane("🍉 水果合成遊戲庭", 70, 10.6, 512, 80, "#6b3fa0", "#ffe27a"); sign.position.set(cx, WH - 12 + 6, z1 + 2.2); cg.add(sign);
  // 遊戲機螢幕
  const sc = document.createElement("canvas"); sc.width = 128; sc.height = 92; const sx = sc.getContext("2d"), stx = new THREE.CanvasTexture(sc); stx.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(24, 17), new THREE.MeshBasicMaterial({ map: stx })); screen.position.set(cx, 26.5, z0 + 14.8); cg.add(screen);
  let lastF = -1;
  const drawScreen = f => {
    sx.fillStyle = "#15122b"; sx.fillRect(0, 0, 128, 92); sx.textAlign = "center"; sx.textBaseline = "middle";
    sx.fillStyle = "#ffd24a"; sx.font = `bold 13px ${EMOJI_FONT}`; sx.fillText("FRUIT MERGE", 64, 12);
    FRUITS.forEach((fr, i) => { const on = i === f % FRUITS.length; sx.font = `${on ? 26 : 15}px ${EMOJI_FONT}`; sx.fillText(fr.e, 10 + i * 15.5, on ? 52 : 56); });
    sx.fillStyle = "#9aa6bb"; sx.font = `10px ${EMOJI_FONT}`; sx.fillText("PRESS START", 64, 82); stx.needsUpdate = true;
  };
  drawScreen(0);

  ctx.solids.push([x0 - 2, z0 - 2, x1 + 2, z0 + 3], [x0 - 2, z0 - 2, x0 + 3, z1], [x1 - 3, z0 - 2, x1 + 2, z1], [cx - 16, z0 + 4, cx + 16, z0 + 24]);
  const ob = { fruity: 1, sx: cx, sy: cz + 12, fx: cx, fz: z0 + 14, r: 34 };
  ctx.proxy(ob, 34, 46, 22, cx, 23, z0 + 14); ctx.addMarker(ob, 52); ctx.label("🍉 水果遊戲庭", cx, WH + 26, cz);

  /* ───────── 遊戲介面 ───────── */
  const ov = document.createElement("div"); ov.className = "fr-ov hidden";
  ov.innerHTML = `<div class="fr-top"><button type="button" class="fr-x" aria-label="離開">×</button><b>🍉 水果合成</b><span class="fr-left"></span></div>
<div class="fr-hud"><div>分數 <b class="fr-sc">0</b></div><div>最高 <b class="fr-best">0</b></div><div class="fr-nx">下一個 <span>–</span></div></div>
<div class="fr-stage"><canvas></canvas></div>
<div class="fr-chain">${FRUITS.map(f => `<span title="${f.n}">${f.e}</span>`).join("<i>›</i>")}</div>
<div class="fr-panel hidden"></div>`;
  ctx.uiRoot.appendChild(ov);
  const q = s => ov.querySelector(s), cv = q("canvas"), g = cv.getContext("2d"), panel = q(".fr-panel");

  let B = [], phase = "idle", cur = 0, nxt = 0, aimX = W / 2, cool = 0, score = 0, overT = 0, won = false, effects = [], best = 0, raf = 0, last = 0, endT = 0, sizeKey = "";
  const bestKey = () => "unfinished.fruity.best." + (api && api.uid || "");
  const loadBest = () => { try { best = Number(localStorage.getItem(bestKey())) || 0; } catch (_) { best = 0; } };
  const saveBest = () => { try { localStorage.setItem(bestKey(), String(best)); } catch (_) { /* 忽略 */ } };
  const mkBody = (l, x, y, now) => ({ l, x, y, vx: 0, vy: 0, r: FRUITS[l].r, m: FRUITS[l].r * FRUITS[l].r, born: now, age: 0, dead: false });

  function fit() {
    const st = q(".fr-stage"), aw = st.clientWidth - 12, ah = st.clientHeight - 4; if (aw < 50 || ah < 50) return;
    const s = Math.min(aw / W, ah / H), dp = Math.min(window.devicePixelRatio || 1, 2), key = s.toFixed(3) + "|" + dp; if (key === sizeKey) return; sizeKey = key;
    cv.style.width = Math.round(W * s) + "px"; cv.style.height = Math.round(H * s) + "px"; cv.width = Math.round(W * s * dp); cv.height = Math.round(H * s * dp);
  }
  function updateHud() {
    q(".fr-sc").textContent = score; q(".fr-best").textContent = best;
    q(".fr-nx span").textContent = phase === "play" ? FRUITS[nxt].e : "–";
    const i = api ? api.info() : null; q(".fr-left").textContent = i ? `今日剩 ${i.left} 次` : "";
  }

  /* 物理：圓形、重力、碰撞、摩擦；同級相碰就合成 */
  function step(dt, now) {
    const SUB = 3, h = dt / SUB;
    for (let s = 0; s < SUB; s++) {
      for (const o of B) {
        o.vy += GRAV * h; o.x += o.vx * h; o.y += o.vy * h; o.vx *= 0.9995; o.vy *= 0.9995;
        const sp = Math.hypot(o.vx, o.vy); if (sp > 1100) { o.vx *= 1100 / sp; o.vy *= 1100 / sp; }
      }
      const merges = [];
      for (let it = 0; it < 4; it++) {
        for (const o of B) {
          if (o.dead) continue;
          if (o.x < o.r) { o.x = o.r; if (o.vx < 0) o.vx *= -0.05; } else if (o.x > W - o.r) { o.x = W - o.r; if (o.vx > 0) o.vx *= -0.05; }
          if (o.y > H - o.r) { o.y = H - o.r; if (o.vy > 0) o.vy = 0; o.vx *= 0.985; }
        }
        for (let i = 0; i < B.length; i++) {
          const a = B[i]; if (a.dead) continue;
          for (let j = i + 1; j < B.length; j++) {
            const c = B[j]; if (c.dead) continue;
            const dx = c.x - a.x, dy = c.y - a.y, rs = a.r + c.r; if (dx * dx + dy * dy >= rs * rs) continue;
            if (a.l === c.l) { a.dead = c.dead = true; merges.push([a, c]); break; }
            const dd = Math.sqrt(dx * dx + dy * dy) || 0.01, nx = dx / dd, ny = dy / dd, ov2 = rs - dd, ia = 1 / a.m, ic = 1 / c.m, is = ia + ic, cor = ov2 * 0.85;
            a.x -= nx * cor * ia / is; a.y -= ny * cor * ia / is; c.x += nx * cor * ic / is; c.y += ny * cor * ic / is;
            const rvx = c.vx - a.vx, rvy = c.vy - a.vy, vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const e = vn < -200 ? 0.1 : 0, jn = -(1 + e) * vn / is;
              a.vx -= jn * ia * nx; a.vy -= jn * ia * ny; c.vx += jn * ic * nx; c.vy += jn * ic * ny;
              const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, mx = 0.3 * jn; let jt = clamp(-vt / is, -mx, mx);
              a.vx -= jt * ia * tx; a.vy -= jt * ia * ty; c.vx += jt * ic * tx; c.vy += jt * ic * ty;
            }
          }
        }
      }
      if (merges.length) {
        const news = [];
        for (const [a, c] of merges) {
          const nl = a.l + 1, nb = mkBody(nl, (a.x + c.x) / 2, (a.y + c.y) / 2, now);
          nb.vx = (a.vx + c.vx) * 0.25; nb.vy = (a.vy + c.vy) * 0.25; nb.age = Math.max(a.age, c.age); news.push(nb);
          score += PTS[nl]; effects.push({ x: nb.x, y: nb.y, t0: now, txt: "+" + PTS[nl], col: FRUITS[nl].c });
          if (nl === WIN_LV) won = true;
        }
        B = B.filter(o => !o.dead).concat(news); updateHud();
      }
    }
  }
  function update(dt, now) {
    cool = Math.max(0, cool - dt); step(dt, now);
    let over = false; for (const o of B) { o.age += dt; if (o.age > 1 && o.y - o.r < LINE) over = true; }
    overT = over ? overT + dt : Math.max(0, overT - dt * 2);
    if (won) end(true, now); else if (overT > 1.8) end(false, now);
  }
  function end(w2, now) {
    if (phase !== "play") return; phase = "ending";
    if (w2) effects.push({ x: W / 2, y: H / 2, t0: now, txt: "🍉 大西瓜！", col: "#3aa655" });
    let coins = 0; try { coins = api ? api.reward(score, w2) | 0 : 0; } catch (_) { coins = 0; }
    if (score > best) { best = score; saveBest(); }
    updateHud(); clearTimeout(endT); endT = setTimeout(() => { phase = "end"; showPanel("end", { won: w2, coins }); updateHud(); }, w2 ? 1300 : 700);
  }
  function drop() {
    if (phase !== "play" || cool > 0) return;
    B.push(mkBody(cur, aimX, DROP_Y, performance.now())); cur = nxt; nxt = rollLv(); cool = 0.5; updateHud();
  }
  function startGame() {
    if (api && !api.start()) { showPanel(phase === "end" ? "end" : "menu", {}); return; }
    B = []; effects = []; score = 0; overT = 0; won = false; cur = rollLv(); nxt = rollLv(); cool = 0.3; aimX = W / 2; phase = "play";
    panel.classList.add("hidden"); panel.innerHTML = ""; updateHud();
  }

  function showPanel(kind, dd = {}) {
    const i = api ? api.info() : { left: 99, free: 3, played: 0, adOk: false, adMsg: "" };
    const chain = FRUITS.map(f => `<span>${f.e}</span>`).join("<i>›</i>");
    let head, body;
    if (kind === "menu") { head = `<div class="fr-big">🍉</div><h3>水果合成</h3>`; body = `<div class="fr-row">${chain}</div><p>兩顆相同的水果碰在一起，會合成更大的水果。合成出最大的 🍉 西瓜就獲勝；水果堆超過頂端虛線太久就輸了！</p>`; }
    else { head = dd.won ? `<div class="fr-big">🎉</div><h3>合成了大西瓜！</h3>` : `<div class="fr-big">💥</div><h3>水果堆太高了</h3>`; body = `<p>本局分數 <b style="color:#ffd24a;font-size:22px">${score}</b>${dd.coins ? `<br>獲得 ${dd.coins} coin` : ""}</p>`; }
    let btns;
    if (i.left > 0) btns = `<button type="button" class="fr-btn" data-go>${kind === "menu" ? "開始遊戲" : "再玩一次"}（剩 ${i.left} 次）</button>`;
    else btns = `<p class="fr-small">今天的 ${i.free} 次免費機會用完了</p><button type="button" class="fr-btn" data-ad ${i.adOk ? "" : "disabled"}>📺 看廣告再玩一次</button>${i.adMsg ? `<p class="fr-small">${esc(i.adMsg)}</p>` : ""}`;
    panel.innerHTML = `${head}${body}<div class="fr-btns">${btns}<button type="button" class="fr-btn alt" data-x>離開</button></div><p class="fr-small">每天免費 ${i.free} 次・今日已玩 ${i.played} 次・看完指定課程可再玩</p>`;
    panel.classList.remove("hidden");
    panel.querySelector("[data-go]")?.addEventListener("click", startGame);
    panel.querySelector("[data-ad]")?.addEventListener("click", async () => { try { if (api && await api.watchAd()) close(); } catch (e) { console.warn(e); } });
    panel.querySelector("[data-x]").addEventListener("click", close);
  }

  /* ───────── 繪圖 ───────── */
  const rrect = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
  function fruitAt(l, x, y, r, a) {
    const F = FRUITS[l]; g.globalAlpha = a;
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, F.c); gr.addColorStop(1, F.c);
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = gr; g.fill(); g.lineWidth = 1.6; g.strokeStyle = "rgba(0,0,0,.28)"; g.stroke();
    g.font = `${Math.round(r * 1.3)}px ${EMOJI_FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.fillText(F.e, x, y + r * 0.06); g.globalAlpha = 1;
  }
  function draw(now) {
    fit(); if (!cv.width) return;
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#fff6dc"); bg.addColorStop(1, "#ffe0a8"); g.fillStyle = bg; rrect(0, 0, W, H, 14); g.fill();
    g.save(); rrect(0, 0, W, H, 14); g.clip();
    g.fillStyle = "rgba(255,90,90,.07)"; g.fillRect(0, 0, W, LINE);
    g.setLineDash([8, 6]); g.lineWidth = 2; g.strokeStyle = overT > 0 ? `rgba(230,40,40,${0.55 + 0.45 * Math.sin(now / 90)})` : "rgba(220,80,80,.55)";
    g.beginPath(); g.moveTo(0, LINE); g.lineTo(W, LINE); g.stroke(); g.setLineDash([]);
    if (phase === "play") {
      const F = FRUITS[cur]; g.setLineDash([3, 6]); g.lineWidth = 1.5; g.strokeStyle = "rgba(80,50,20,.25)"; g.beginPath(); g.moveTo(aimX, DROP_Y + F.r); g.lineTo(aimX, H); g.stroke(); g.setLineDash([]);
      fruitAt(cur, aimX, DROP_Y, F.r, cool > 0 ? 0.35 : 1);
    }
    for (const o of B) { const t = (now - o.born) / 200, s = t < 1 ? 0.7 + 0.3 * t + 0.22 * Math.sin(Math.PI * t) : 1; fruitAt(o.l, o.x, o.y, o.r * s, 1); }
    effects = effects.filter(e => now - e.t0 < 900);
    for (const e of effects) { const u = (now - e.t0) / 900; g.globalAlpha = 1 - u; g.lineWidth = 3; g.strokeStyle = e.col; g.beginPath(); g.arc(e.x, e.y, 16 + u * 44, 0, 6.2832); g.stroke(); g.font = `900 20px ${EMOJI_FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = e.col; g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeText(e.txt, e.x, e.y - u * 34); g.fillText(e.txt, e.x, e.y - u * 34); g.globalAlpha = 1; }
    g.restore(); g.lineWidth = 3; g.strokeStyle = "#c9954a"; rrect(1.5, 1.5, W - 3, H - 3, 14); g.stroke();
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (ov.classList.contains("hidden") || !ov.offsetParent) { last = 0; return; }
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 0.016; last = now;
    if (phase === "play") update(dt, now);
    draw(now);
  }

  /* ───────── 操作：移動＝瞄準，放開／點一下＝丟下 ───────── */
  const aimFrom = e => { if (phase !== "play") return; const r = cv.getBoundingClientRect(), rr = FRUITS[cur].r; aimX = clamp((e.clientX - r.left) / r.width * W, rr + 2, W - rr - 2); };
  cv.addEventListener("pointerdown", e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ } aimFrom(e); });
  cv.addEventListener("pointermove", aimFrom);
  cv.addEventListener("pointerup", e => { aimFrom(e); drop(); });
  q(".fr-x").addEventListener("click", () => {
    if (phase === "play" && api && api.ask) api.ask("離開會結束這一局（今日次數不會退還），確定要離開嗎？").then(ok => { if (ok) close(); });
    else close();
  });

  function open() {
    clearTimeout(endT); ov.classList.remove("hidden"); phase = "idle"; B = []; effects = []; score = 0; overT = 0; won = false; sizeKey = "";
    loadBest(); updateHud(); showPanel("menu"); fit(); last = 0; if (!raf) raf = requestAnimationFrame(loop);
  }
  function close() { clearTimeout(endT); ov.classList.add("hidden"); phase = "idle"; cancelAnimationFrame(raf); raf = 0; panel.innerHTML = ""; }

  return {
    ob,
    update(t, now) {
      const p = ctx.getPos(), inside = Math.abs(p.x - cx) < w / 2 + 4 && p.y > z0 - 4 && p.y < z1 + 4;
      roofMat.opacity += ((inside ? 0.12 : 0.96) - roofMat.opacity) * 0.15;
      const f = Math.floor(t / 700); if (f !== lastF) { lastF = f; drawScreen(f); }
    },
    info() {
      const i = api ? api.info() : null;
      return { name: `🍉 水果合成遊戲庭${i ? `・今日剩 ${i.left} 次` : ""}`, acts: [{ label: "🍉 開始玩", fn: open }] };
    },
    destroy() {
      close(); ov.remove(); ctx.root.remove(cg);
      cg.traverse(x => { x.geometry?.dispose?.(); const m = x.material; if (m && m !== MAT) { m.map?.dispose?.(); m.dispose?.(); } });
    }
  };
}
