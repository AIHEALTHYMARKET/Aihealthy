/* ═════════ 場館音樂（住宅區）═════════
   ・管理員在「遊戲管理 → 🎵 場館音樂」替每個場館貼上音樂連結（可貼多首，會依序播放，整份清單自動循環）。
   ・場館：住宅區（全區預設）、中央廣場・公共會議室、湖畔、匹克球場、水果遊戲庭、皇家電影院（大廳）。
     某個場館沒有設定音樂時，會沿用「住宅區（全區預設）」的音樂；走到有自己音樂的場館時會淡出、淡入換歌，
     兩邊用的是同一份清單就不會中斷。
   ・音樂來源：YouTube 連結，或 https 開頭的 .mp3／.m4a／.aac／.ogg／.wav 直連網址。
   ・坐在電影院座位上看電影（第一人稱）時音樂會自動淡出暫停；離開遊戲畫面、切到別的分頁也會暫停。
   ・瀏覽器若擋下自動播放，畫面左下角的按鈕會變成「🎵 點一下播放」；平常按鈕是 🔊／🔇 開關（記在本機）。
   ctx: { api, button, canvas }   api: { tracks()→[{id,zone,title,src,t}], reload() } */
import { parseYoutube } from "./helpers.js";

export const MUSIC_ZONES = [
  ["town", "🏘 住宅區（全區預設）"],
  ["plaza", "🏛 中央廣場・公共會議室"],
  ["lake", "🎣 湖畔釣魚區"],
  ["court", "🏓 匹克球場"],
  ["fruity", "🍉 水果遊戲庭"],
  ["cinema", "🎬 皇家電影院（大廳）"]
];
export const MUSIC_ZONE_KEYS = MUSIC_ZONES.map(z => z[0]);
export const MUSIC_VOL = 0.45;   // 背景音樂音量（0～1）

/* 管理員貼上的連結 → { src }；不支援的回傳 null */
export function parseMusicLink(v) {
  v = String(v || "").trim(); if (!v) return null;
  if (/^https:\/\/\S+\.(mp3|m4a|aac|ogg|oga|wav|opus|webm)(\?\S*)?$/i.test(v)) return { src: v };
  const y = parseYoutube(v); if (y) return { src: "yt:" + y };
  return null;
}
export const musicTitleOf = src => {
  if (String(src).startsWith("yt:")) return "YouTube 音樂";
  try { return decodeURIComponent(String(src).split("?")[0].split("/").pop()) || "音樂"; } catch (_) { return "音樂"; }
};

export function createMusic(ctx) {
  const api = ctx.api; if (!api) return null;
  const btn = ctx.button, cv = ctx.canvas, PREF = "unfinished.music.off";
  let on = true; try { on = localStorage.getItem(PREF) !== "1"; } catch (_) { /* 忽略 */ }
  let zone = "town", duck = false, dead = false;
  let curKey = "", list = [], idx = 0, started = false, paused = false, blocked = false, gaveUp = false, fails = 0, gain = 0, active = "", chk = 0;
  let lastT = performance.now(), reloadT = performance.now();
  let aud = null, yt = null, ytReady = false, ytHost = null, ytWant = "", ytTimer = 0;

  // 這個場館現在該播的清單：有自己的就用自己的，沒有就用住宅區全區預設
  const listFor = z => {
    const all = api.tracks() || [], pick = k => all.filter(s => s.zone === k && s.src), mine = pick(z);
    return mine.length ? mine : pick("town");
  };
  const applyVol = () => {
    const v = Math.max(0, Math.min(1, gain * MUSIC_VOL));
    if (aud) aud.volume = v;
    if (yt && ytReady) { try { yt.setVolume(Math.round(v * 100)); } catch (_) { /* 忽略 */ } }
  };
  const stopAud = () => { if (!aud) return; try { aud.pause(); aud.removeAttribute("src"); aud.load(); } catch (_) { /* 忽略 */ } };
  const stopYT = () => { ytWant = ""; if (yt && ytReady) { try { yt.stopVideo(); } catch (_) { /* 忽略 */ } } };
  const stopAll = () => { stopAud(); stopYT(); active = ""; chk = 0; };
  const pausePl = () => { try { if (active === "a" && aud) aud.pause(); if (active === "y" && yt && ytReady) yt.pauseVideo(); } catch (_) { /* 忽略 */ } };
  const resumePl = () => {
    try {
      if (active === "a" && aud) { const p = aud.play(); if (p && p.catch) p.catch(e => { if (e && e.name === "NotAllowedError") blocked = true; }); }
      if (active === "y" && yt && ytReady) yt.playVideo();
    } catch (_) { /* 忽略 */ }
  };
  function next() { if (!list.length) return; idx = (idx + 1) % list.length; playTrack(list[idx]); }
  function fail() {                                   // 這首放不出來（連結失效、禁止嵌入…）：跳下一首；整份清單都失敗就放棄，直到清單改變
    if (++fails >= Math.max(1, list.length)) { gaveUp = true; stopAll(); started = false; return; }
    next();
  }
  function ensureYT() {
    if (yt || ytHost) return;
    ytHost = document.createElement("div"); ytHost.style.cssText = "position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0;pointer-events:none;overflow:hidden";
    const inner = document.createElement("div"); ytHost.appendChild(inner); document.body.appendChild(ytHost);
    const boot = () => {
      if (dead) return;
      if (!(window.YT && window.YT.Player)) { ytTimer = setTimeout(boot, 400); return; }
      yt = new window.YT.Player(inner, {
        width: 200, height: 200, videoId: ytWant || undefined,
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, modestbranding: 1, playsinline: 1, rel: 0, iv_load_policy: 3, origin: location.origin },
        events: {
          onReady: () => { ytReady = true; applyVol(); if (active === "y" && ytWant) { try { yt.loadVideoById(ytWant); } catch (_) { /* 忽略 */ } } },
          onStateChange: e => { if (e.data === 1) { blocked = false; fails = 0; } else if (e.data === 0 && active === "y") next(); },
          onError: () => { if (active === "y") fail(); }
        }
      });
    };
    boot();
  }
  function playTrack(t) {
    if (!t) return; chk = Date.now() + 3500;
    if (String(t.src).startsWith("yt:")) {
      stopAud(); active = "y"; ytWant = t.src.slice(3); ensureYT();
      if (ytReady) { try { yt.loadVideoById(ytWant); applyVol(); } catch (_) { fail(); } }
    } else {
      stopYT(); active = "a";
      if (!aud) {
        aud = new Audio(); aud.preload = "auto";
        aud.addEventListener("ended", () => { if (active === "a") next(); });
        aud.addEventListener("error", () => { if (active === "a" && aud.getAttribute("src")) fail(); });
        aud.addEventListener("playing", () => { blocked = false; fails = 0; });
      }
      aud.loop = list.length === 1; aud.src = t.src; applyVol();
      const p = aud.play(); if (p && p.catch) p.catch(e => { if (e && e.name === "NotAllowedError") blocked = true; });
    }
  }

  function paint() {
    if (!btn) return;
    const hide = !(api.tracks() || []).length;
    if (btn._h !== hide) { btn._h = hide; btn.classList.toggle("hidden", hide); }
    const txt = !on ? "🔇" : blocked ? "🎵 點一下播放" : "🔊";
    if (btn._t !== txt) { btn._t = txt; btn.textContent = txt; btn.classList.toggle("off", !on); btn.classList.toggle("tap", on && blocked); }
    const tt = on ? (list[idx] ? `音樂：${list[idx].title || "播放中"}（點一下關閉）` : "音樂（點一下關閉）") : "開啟音樂";
    if (btn._tt !== tt) { btn._tt = tt; btn.title = tt; btn.setAttribute("aria-label", tt); }
  }
  if (btn) btn.onclick = e => {
    e.stopPropagation();
    if (on && blocked) { blocked = false; resumePl(); chk = Date.now() + 3500; paint(); return; }     // 自動播放被擋：點一下就能播（這是使用者動作）
    on = !on; try { localStorage.setItem(PREF, on ? "0" : "1"); } catch (_) { /* 忽略 */ }
    if (on) { blocked = false; resumePl(); chk = Date.now() + 3500; }
    paint();
  };

  function tick() {
    if (dead) return;
    const t = performance.now(), dt = Math.min(0.5, (t - lastT) / 1000); lastT = t;
    const vis = !!cv.offsetParent && !document.hidden;
    const L = listFor(zone), key = L.map(s => s.id).join(",");
    let want = on && vis && !duck && !!key;
    if (key !== curKey) {
      if (started && gain > 0.02) want = false;                                  // 換場館／換清單：先淡出
      else { curKey = key; list = L; idx = 0; fails = 0; gaveUp = false; stopAll(); started = false; paused = false; }
    } else list = L;
    if (want && list.length && !started && !gaveUp) { started = true; paused = false; playTrack(list[idx]); }
    gain += Math.max(-dt / 0.8, Math.min(dt / 1.5, (want ? 1 : 0) - gain)); applyVol();
    if (started) {
      if (!want && gain <= 0.01 && !paused) { pausePl(); paused = true; chk = 0; }
      else if (want && paused) { resumePl(); paused = false; chk = Date.now() + 3500; }
    }
    if (chk && want && Date.now() > chk) {                                       // 播放器沒有真的開始＝自動播放被瀏覽器擋住
      chk = 0;
      if (active === "y" && yt && ytReady) { try { const s = yt.getPlayerState(); if (s !== 1 && s !== 3) blocked = true; } catch (_) { /* 忽略 */ } }
    }
    if (vis && t - reloadT > 120000) { reloadT = t; try { api.reload && api.reload(); } catch (_) { /* 忽略 */ } }
    paint();
  }
  const timer = setInterval(tick, 120); tick();

  return {
    set(z, d) { zone = z || "town"; duck = !!d; },
    destroy() {
      dead = true; clearInterval(timer); clearTimeout(ytTimer);
      try { stopAll(); if (yt && yt.destroy) yt.destroy(); } catch (_) { /* 忽略 */ }
      if (ytHost) ytHost.remove(); ytHost = null; yt = null; aud = null;
      if (btn) { btn.onclick = null; btn.classList.add("hidden"); btn._h = btn._t = btn._tt = undefined; }
    }
  };
}
