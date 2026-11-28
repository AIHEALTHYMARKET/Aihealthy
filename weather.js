/* ═════════ 即時天氣：依「柔佛・峇株巴轄（Batu Pahat）」的真實天氣＋日出日落，改變遊戲場景 ═════════
   ・資料來源：Open-Meteo（免費、免金鑰），每 10 分鐘更新一次，並暫存在瀏覽器；連不上時沿用上一次的資料（沒有資料＝晴天）。
   ・天空：漸層天空穹頂（白天／黃昏／夜晚），太陽、月亮、星星，雲層（雲量越高越多、下雨變灰暗）。
   ・降雨：雨絲依雨量變化（毛毛雨 → 大雨），雷雨會打閃電；起霧時視野縮短。
   ・光線：陽光、環境光隨時間與雲量、雨量變暗；進到室內時恢復正常亮度。
   ・測試：在瀏覽器主控台輸入 __gameWeather.force("heavy")，可強制套用：
       clear 晴、cloudy 多雲、overcast 陰、drizzle 毛毛雨、rain 下雨、heavy 大雨、storm 雷雨、fog 霧、dusk 黃昏、night 夜晚；
       __gameWeather.force(null) 取消。
   用法：const wx = createWeatherFx({ scene, sun, hemi, sky, fog }); 每幀 wx.update(dt, camera, indoor); 結束 wx.destroy() */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export const PLACE = { name: "峇株巴轄", lat: 1.8548, lon: 102.9325 };
const API = `https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=temperature_2m,precipitation,rain,weather_code,cloud_cover,wind_speed_10m&daily=sunrise,sunset&timezone=Asia%2FKuala_Lumpur&forecast_days=1`;
const CACHE = "unfinished.weather.v1", EVERY = 10 * 60 * 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ───────── 資料：抓取、快取、強制測試 ───────── */
let data = null, force = null, timer = 0, fetchedAt = 0;
const hm = s => { const m = /T(\d\d):(\d\d)/.exec(String(s || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; };
function parse(j) {
  const c = j && j.current; if (!c) return null;
  const d = j.daily || {};
  return { code: c.weather_code | 0, precip: Number(c.precipitation) || 0, rain: Number(c.rain) || 0, cloud: clamp(Number(c.cloud_cover) || 0, 0, 100), wind: Number(c.wind_speed_10m) || 0, temp: typeof c.temperature_2m === "number" ? c.temperature_2m : null, rise: hm(d.sunrise && d.sunrise[0]), set: hm(d.sunset && d.sunset[0]) };
}
async function load() {
  try {
    const r = await fetch(API, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status);
    const d = parse(await r.json()); if (!d) throw new Error("格式錯誤");
    data = d; fetchedAt = Date.now();
    try { localStorage.setItem(CACHE, JSON.stringify({ t: fetchedAt, d })); } catch (_) { /* 忽略 */ }
  } catch (e) { console.warn("天氣讀取失敗，沿用上次資料", e.message || e); }
}
export function startWeather() {
  if (timer) return;
  try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c && c.d && Date.now() - c.t < 3 * 3600e3) { data = c.d; fetchedAt = c.t; } } catch (_) { /* 忽略 */ }
  if (!data || Date.now() - fetchedAt > EVERY) load();
  timer = setInterval(load, EVERY);
}
const FORCE = {
  clear: { code: 0, cloud: 8, precip: 0 }, cloudy: { code: 2, cloud: 55, precip: 0 }, overcast: { code: 3, cloud: 95, precip: 0 },
  drizzle: { code: 51, cloud: 85, precip: 0.3 }, rain: { code: 63, cloud: 92, precip: 3.5 }, heavy: { code: 65, cloud: 100, precip: 14 },
  storm: { code: 95, cloud: 100, precip: 18, wind: 25 }, fog: { code: 45, cloud: 70, precip: 0 },
  dusk: { code: 1, cloud: 25, precip: 0, mins: -1 }, night: { code: 0, cloud: 10, precip: 0, mins: 23 * 60 }
};
export function setForce(name) {
  if (!name) { force = null; return; }
  const f = FORCE[name]; if (!f) { console.warn("可用：" + Object.keys(FORCE).join(", ")); return; }
  force = { ...f };
}
if (typeof window !== "undefined") window.__gameWeather = { force: setForce, data: () => data };

// 馬來西亞（UTC+8）現在是幾點幾分
const klMins = () => { const k = new Date(Date.now() + 8 * 3600e3); return k.getUTCHours() * 60 + k.getUTCMinutes() + k.getUTCSeconds() / 60; };

/* 把原始資料換算成「場景用的目標值」 */
function target() {
  const d = force ? { rise: null, set: null, wind: 8, temp: null, rain: 0, ...force } : (data || { code: 0, precip: 0, cloud: 15, wind: 6, temp: null, rise: null, set: null });
  const rise = d.rise != null ? d.rise : 7 * 60, set = d.set != null ? d.set : 19 * 60 + 20;
  let mins = klMins();
  if (force && force.mins != null) mins = force.mins < 0 ? set - 5 : force.mins;
  const code = d.code | 0, p = d.precip || 0;
  const byCode = { 51: 0.15, 53: 0.25, 55: 0.35, 56: 0.25, 57: 0.4, 61: 0.35, 63: 0.6, 65: 0.9, 66: 0.5, 67: 0.8, 80: 0.45, 81: 0.7, 82: 1, 95: 0.85, 96: 0.95, 99: 1 }[code] || 0;
  const rain = clamp(Math.max(byCode, Math.min(1, p / 8)), 0, 1);
  const storm = code >= 95 ? 1 : 0, fog = code === 45 || code === 48 ? 0.8 : 0;
  let cloud = d.cloud / 100;
  cloud = Math.max(cloud, code === 3 ? 0.88 : code === 2 ? 0.5 : code === 1 ? 0.2 : 0, rain > 0 ? 0.78 + 0.2 * rain : 0, fog ? 0.7 : 0);
  const fromRise = mins - rise, toSet = set - mins;
  const L = sstep(-30, 40, fromRise) * sstep(-30, 40, toSet);                 // 白天亮度 0（夜）～1（日）
  const G = clamp(Math.exp(-Math.pow(fromRise / 38, 2)) + Math.exp(-Math.pow(toSet / 38, 2)), 0, 1);   // 日出日落的霞光
  return { rain, storm, fog, cloud: clamp(cloud, 0, 1), wind: d.wind || 0, L, G, mins, rise, set, temp: d.temp, code };
}

/* 畫面左上角的文字 */
export function weatherLabel() {
  startWeather();
  if (!data && !force) return `🌤 ${PLACE.name}（天氣載入中）`;
  const T = target(), night = T.L < 0.25;
  let icon, name;
  if (T.storm) { icon = "⛈"; name = "雷雨"; }
  else if (T.rain >= 0.8) { icon = "🌧"; name = "大雨"; }
  else if (T.rain >= 0.45) { icon = "🌧"; name = "下雨"; }
  else if (T.rain >= 0.12) { icon = "🌦"; name = T.rain < 0.3 ? "毛毛雨" : "小雨"; }
  else if (T.fog) { icon = "🌫"; name = "起霧"; }
  else if (T.cloud >= 0.8) { icon = "☁"; name = "陰天"; }
  else if (T.cloud >= 0.4) { icon = night ? "☁" : "⛅"; name = "多雲"; }
  else { icon = night ? "🌙" : "☀"; name = night ? "夜晚晴朗" : "晴朗"; }
  return `${icon} ${PLACE.name} ${name}${T.temp != null ? " " + Math.round(T.temp) + "°C" : ""}`;
}

/* ───────── 場景效果 ───────── */
export function createWeatherFx(o) {
  startWeather();
  const { scene, sun, hemi, sky, fog } = o;
  const h0 = hemi.intensity, s0 = sun.intensity, hc0 = hemi.color.clone(), hg0 = hemi.groundColor.clone(), sc0 = sun.color.clone();
  const fn0 = fog ? fog.near : 0, ff0 = fog ? fog.far : 0;

  const skyG = new THREE.Group(); skyG.frustumCulled = false; scene.add(skyG);   // 跟著鏡頭走
  // 天空穹頂（漸層）
  const U = { top: { value: new THREE.Color("#5aaef5") }, hor: { value: new THREE.Color("#b5e2ff") } };
  const domeMat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 hor; varying float vY; void main(){ float t = smoothstep(-0.02, 0.62, vY); gl_FragColor = vec4(mix(hor, top, t), 1.0); }"
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 24, 14), domeMat); dome.renderOrder = -3; dome.frustumCulled = false; skyG.add(dome);
  // 太陽、月亮
  const discMat = c => new THREE.MeshBasicMaterial({ color: c, fog: false, depthWrite: false });
  const sunM = new THREE.Mesh(new THREE.SphereGeometry(70, 16, 12), discMat("#fff3b0")), moonM = new THREE.Mesh(new THREE.SphereGeometry(52, 16, 12), discMat("#eef3ff"));
  sunM.renderOrder = moonM.renderOrder = -2; sunM.frustumCulled = moonM.frustumCulled = false; skyG.add(sunM, moonM);
  // 星星
  const sp = new Float32Array(300 * 3);
  for (let i = 0; i < 300; i++) { const a = Math.random() * 6.2832, e = Math.asin(0.05 + Math.random() * 0.95), r = 1900; sp[i * 3] = Math.cos(a) * Math.cos(e) * r; sp[i * 3 + 1] = Math.sin(e) * r; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: "#ffffff", size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(sg, starMat); stars.frustumCulled = false; skyG.add(stars);

  // 雲
  const puff = new THREE.SphereGeometry(1, 8, 6), cmat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const cg = new THREE.Group(); scene.add(cg);
  const clouds = Array.from({ length: 18 }, () => {
    const g = new THREE.Group(), s = 42 + Math.random() * 40, n = 4 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(puff, cmat); m.scale.set(s * (0.7 + Math.random() * 0.6), s * 0.36, s * (0.7 + Math.random() * 0.5)); m.position.set((k - n / 2) * s * 0.7, Math.random() * s * 0.18, (Math.random() - 0.5) * s * 0.6); g.add(m); }
    g.userData = { x: (Math.random() - 0.5) * 2200, z: (Math.random() - 0.5) * 2200, y: 330 + Math.random() * 80, v: 0.6 + Math.random() * 0.8 };
    cg.add(g); return g;
  });

  // 雨
  const MAXD = 1500, BOX = 560, RH = 300;
  const rp = new Float32Array(MAXD * 6), rx = new Float32Array(MAXD), ry = new Float32Array(MAXD), rz = new Float32Array(MAXD), rv = new Float32Array(MAXD);
  const seed = i => { rx[i] = (Math.random() - 0.5) * BOX; rz[i] = (Math.random() - 0.5) * BOX; rv[i] = 0.85 + Math.random() * 0.4; };
  for (let i = 0; i < MAXD; i++) { seed(i); ry[i] = Math.random() * RH; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3)); rg.setDrawRange(0, 0);
  const rainMat = new THREE.LineBasicMaterial({ color: "#d6e8ff", transparent: true, opacity: 0.4, depthWrite: false, fog: false });
  const rain = new THREE.LineSegments(rg, rainMat); rain.frustumCulled = false; scene.add(rain);

  const S = { rain: 0, storm: 0, fog: 0, cloud: 0 }; let first = true, flash = 0, flashT = 5, windPush = 0;
  const C = { top: new THREE.Color(), hor: new THREE.Color(), gTop: new THREE.Color(), gHor: new THREE.Color(), tmp: new THREE.Color() };
  const P = {
    dayTop: new THREE.Color("#4fa6f2"), dayHor: new THREE.Color("#b5e2ff"), nightTop: new THREE.Color("#030615"), nightHor: new THREE.Color("#121c42"),
    duskTop: new THREE.Color("#6674c4"), duskHor: new THREE.Color("#ff9a64"), grayTop: new THREE.Color("#7a8593"), grayHor: new THREE.Color("#a6b0bb"),
    moonL: new THREE.Color("#8fa4d8"), duskL: new THREE.Color("#ffb070"), nightHem: new THREE.Color("#5a6fa8"), nightGnd: new THREE.Color("#2a3a38")
  };
  let indoor = false, lampV = 0;

  function update(dt, cam, inside) {
    dt = clamp(dt || 0.016, 0, 0.1);
    const T = target(), k = first ? 1 : 1 - Math.exp(-dt * 0.6); first = false;
    for (const key of ["rain", "storm", "fog", "cloud"]) S[key] += (T[key] - S[key]) * k;
    indoor = !!inside;
    skyG.visible = cg.visible = rain.visible = !indoor;
    if (indoor) {   // 室內：光線恢復原樣
      hemi.intensity = h0; sun.intensity = s0; hemi.color.copy(hc0); hemi.groundColor.copy(hg0); sun.color.copy(sc0); return;
    }
    const { L, G } = T;
    lampV = clamp(Math.max((0.92 - L) / 0.55, S.rain * 0.95, S.storm, S.fog * 0.8, S.cloud > 0.8 ? 0.35 : 0), 0, 1);   // 路燈亮度：天暗、下雨、起霧都會點亮
    const cm = clamp(S.cloud * 0.9 + S.fog * 0.5, 0, 1);

    // 閃電（雷雨）
    if (S.storm > 0.5) { flashT -= dt; if (flashT <= 0) { flash = 1; flashT = 4 + Math.random() * 9; if (Math.random() < 0.5) setTimeout(() => { flash = Math.max(flash, 0.8); }, 140); } }
    flash *= Math.exp(-dt * 7);

    // 天空顏色：夜 ↔ 日，加上日出日落的霞光，再依雲量／雨量染成灰色
    C.top.copy(P.nightTop).lerp(P.dayTop, L); C.hor.copy(P.nightHor).lerp(P.dayHor, L);
    const gl = G * (1 - 0.7 * S.cloud);
    C.top.lerp(P.duskTop, gl * 0.6); C.hor.lerp(P.duskHor, gl * 0.85);
    const ls = 0.1 + 0.9 * L, dark = 1 - 0.3 * S.rain;
    C.gTop.copy(P.grayTop).multiplyScalar(ls * dark); C.gHor.copy(P.grayHor).multiplyScalar(ls * dark);
    C.top.lerp(C.gTop, cm); C.hor.lerp(C.gHor, clamp(cm + S.fog * 0.3, 0, 1));
    if (flash > 0.02) { C.tmp.set("#e8f0ff"); C.top.lerp(C.tmp, flash * 0.6); C.hor.lerp(C.tmp, flash * 0.7); }
    U.top.value.copy(C.top); U.hor.value.copy(C.hor);
    if (sky) sky.copy(C.hor);
    if (fog) { fog.color.copy(C.hor); const th = Math.max(S.rain * 0.55, S.fog); fog.near = fn0 * (1 - 0.75 * th); fog.far = ff0 * (1 - 0.55 * th); }

    // 太陽、月亮、星星
    const dayLen = Math.max(60, T.set - T.rise), mm = T.mins < T.rise ? T.mins + 1440 : T.mins;
    const us = (mm - T.rise) / dayLen, nightLen = 1440 - dayLen, um = (mm - T.set) / nightLen;
    const place = (m, u, r) => { const a = Math.PI * u; m.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.78 + 0.02, 0.4).normalize().multiplyScalar(r); m.visible = u >= -0.03 && u <= 1.03; };
    place(sunM, us, 1750); place(moonM, um, 1750);
    sunM.material.color.set(gl > 0.3 ? "#ffd08a" : "#fff3b0").lerp(C.hor, clamp(S.cloud * 0.9, 0, 0.95));
    moonM.material.color.set("#eef3ff").lerp(C.hor, clamp(S.cloud * 0.85, 0, 0.95));
    starMat.opacity = clamp((1 - L * 1.4) * (1 - S.cloud * 1.1), 0, 1) * 0.95;
    skyG.position.copy(cam.position);

    // 光線
    hemi.intensity = h0 * (0.64 + 0.36 * L) * (1 - 0.16 * cm) * (1 - 0.14 * S.rain) + flash * 1.1;
    sun.intensity = s0 * (0.3 + 0.7 * L) * (1 - 0.5 * cm) * (1 - 0.25 * S.rain) + flash * 0.9;
    hemi.color.copy(P.nightHem).lerp(hc0, L); hemi.groundColor.copy(P.nightGnd).lerp(hg0, L);
    sun.color.copy(P.moonL).lerp(sc0, L); sun.color.lerp(P.duskL, gl * 0.7);

    // 雲：雲量決定數量；下雨時變灰暗；跟著風慢慢飄
    const nC = Math.round(clamp(S.cloud * 1.15, 0, 1) * clouds.length), spd = 4 + T.wind * 0.5;
    cmat.color.set("#ffffff").lerp(C.tmp.set("#79838f"), clamp(S.rain * 0.8 + S.cloud * 0.15, 0, 0.9));
    const hide = cam.position.y > 300;
    clouds.forEach((g, i) => {
      const u = g.userData; g.visible = !hide && i < nC; if (!g.visible) return;
      u.x += spd * u.v * dt;
      let dx = u.x - cam.position.x; if (dx > 1100) u.x -= 2200; else if (dx < -1100) u.x += 2200;
      let dz = u.z - cam.position.z; if (dz > 1100) u.z -= 2200; else if (dz < -1100) u.z += 2200;
      g.position.set(u.x, u.y, u.z);
    });

    // 雨：數量與長度隨雨量；風讓雨絲稍微傾斜
    const act = S.rain < 0.04 ? 0 : Math.round(MAXD * Math.pow(S.rain, 0.8));
    rg.setDrawRange(0, act * 2);
    if (act > 0) {
      windPush += (clamp(T.wind / 30, 0, 1) * 0.4 + S.storm * 0.15 - windPush) * 0.02;
      const sp2 = 300 + 220 * S.rain, len = 8 + 10 * S.rain, wx = len * (0.12 + windPush);
      for (let i = 0; i < act; i++) {
        ry[i] -= sp2 * rv[i] * dt; if (ry[i] < 0) { ry[i] += RH; seed(i); }
        const j = i * 6; rp[j] = rx[i]; rp[j + 1] = ry[i]; rp[j + 2] = rz[i]; rp[j + 3] = rx[i] - wx; rp[j + 4] = ry[i] - len; rp[j + 5] = rz[i];
      }
      rg.attributes.position.needsUpdate = true;
      rain.position.set(cam.position.x, 0, cam.position.z);
      rainMat.opacity = 0.22 + 0.34 * S.rain; rainMat.color.set("#dbeaff").lerp(C.tmp.set("#5d6b86"), 1 - L);
    }
  }

  return {
    update, lamp: () => (indoor ? 0 : lampV),
    destroy() {
      scene.remove(skyG, cg, rain);
      dome.geometry.dispose(); domeMat.dispose(); sunM.geometry.dispose(); sunM.material.dispose(); moonM.geometry.dispose(); moonM.material.dispose();
      sg.dispose(); starMat.dispose(); puff.dispose(); cmat.dispose(); rg.dispose(); rainMat.dispose();
      hemi.intensity = h0; sun.intensity = s0; hemi.color.copy(hc0); hemi.groundColor.copy(hg0); sun.color.copy(sc0);
    }
  };
}
