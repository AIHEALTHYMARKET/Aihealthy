/* ═════════ 公共會議室：視訊會議＋聊天室 ═════════
   ・坐在會議室座位上（或走到投影幕前），點「📹 視訊會議」開啟會議視窗，按「加入會議」。
   ・加入後預設關閉鏡頭與麥克風，可隨時開啟；也可以「分享畫面」（電腦版瀏覽器；手機通常不支援）。
   ・所有人的鏡頭、分享的畫面都會合成在同一張畫面上，同步顯示在會議室的 3D 投影幕，以及會議視窗裡。
   ・連線方式：WebRTC 點對點（每個人連每個人），信令走 Firestore meetRooms/main（peers／signals／chat）。
     只用 STUN，沒有 TURN；少數網路（公司／電信 NAT）可能連不上，需要的話在 ICE 加入自己的 TURN 伺服器。
     建議同時開會 6 人以內（8 個座位的上限也大致撐得住，但手機會比較吃力）。
   ・聊天室：任何登入的學員都能在會議視窗的「聊天室」分頁留言，不用加入視訊也能聊。
   用法（game.js 建立、town.js 使用）：
     const m = createMeeting({ db, uid, name, uiRoot, note });
     m.attach(scene, { x, y, z, w });   // 在 3D 世界放一塊投影幕畫面
     m.update(t, Date.now(), 離廣場的距離);  // 每幀
     m.open() / m.close() / m.joined() / m.destroy() */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { doc, setDoc, deleteDoc, addDoc, collection, query, where, orderBy, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const ROOM = "main", BEAT = 15000, STALE = 100000, CW = 1280, CH = 720;
const ICE = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }
  /* , { urls: "turn:你的TURN伺服器:3478", username: "帳號", credential: "密碼" } */] };
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Noto Sans TC",sans-serif';

let cssDone = false;
function injectCss() {
  if (cssDone) return; cssDone = true;
  const s = document.createElement("style"); s.id = "mtCss";
  s.textContent = `.mt-panel{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;background:#0b1020f7;color:#fff;border-radius:14px}
.mt-panel.hidden{display:none!important}
.mt-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#17243a;font-size:14px;flex-shrink:0;border-radius:14px 14px 0 0}
.mt-head b{flex:1}.mt-head small{color:#9db0cf;font-size:11px}
.mt-head button{border:0;background:#ffffff24;color:#fff;width:32px;height:32px;border-radius:50%;font-size:20px;line-height:1;padding:0;flex-shrink:0}
.mt-tabs{display:flex;gap:6px;padding:8px 10px 0;flex-shrink:0}
.mt-tabs button{border:1px solid #ffffff2a;background:#ffffff10;color:#cfd8e8;border-radius:10px;padding:8px 13px;font-size:12px;font-weight:800;position:relative}
.mt-tabs button.on{background:#f6d365;color:#3a2600;border-color:#f6d365}
.mt-badge{display:inline-block;min-width:16px;height:16px;line-height:16px;border-radius:8px;background:#e5484d;color:#fff;font-size:10px;font-style:normal;text-align:center;margin-left:5px;padding:0 4px}
.mt-badge.hidden{display:none}
.mt-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:10px}
.mt-pane{display:none;flex:1;min-height:0;flex-direction:column;gap:10px}
.mt-pane.on{display:flex}
.mt-view{background:#000;border-radius:10px;overflow:hidden;aspect-ratio:16/9;width:100%;flex-shrink:0}
.mt-view canvas{width:100%;height:100%;display:block}
.mt-ctl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.mt-ctl button{border:1px solid #ffffff33;background:#ffffff14;color:#fff;border-radius:22px;padding:9px 14px;font-size:13px;font-weight:800}
.mt-ctl button.on{background:#2fa36b;border-color:#2fa36b}
.mt-ctl button.red{background:#c23b3b;border-color:#c23b3b}
.mt-ctl button.go{background:linear-gradient(135deg,#ffe03a,#f0a800);color:#3a2600;border:0;padding:11px 22px;font-size:14px}
.mt-ctl button:disabled{opacity:.4}
.mt-hint{margin:0;font-size:11px;line-height:1.6;color:#9db0cf;text-align:center}
.mt-msgs{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:6px;-webkit-overflow-scrolling:touch}
.mt-msg{max-width:84%;background:#ffffff14;border-radius:12px;padding:6px 10px;font-size:13px;line-height:1.5;word-break:break-word;align-self:flex-start}
.mt-msg.me{align-self:flex-end;background:#f6d36533}
.mt-msg b{display:block;font-size:11px;color:#9db0cf;font-weight:700}
.mt-msg small{display:block;font-size:10px;color:#7e8aa3;text-align:right}
.mt-empty{margin:auto;color:#7e8aa3;font-size:12px}
.mt-send{display:flex;gap:6px;flex-shrink:0}
.mt-send input{flex:1;min-width:0;border-radius:20px;border:1px solid #ffffff33;background:#ffffff14;color:#fff;padding:9px 12px;font-size:16px}
.mt-send button{border:0;border-radius:20px;background:linear-gradient(135deg,#ffe03a,#f0a800);color:#3a2600;font-weight:800;padding:0 16px;font-size:13px}
.mt-chip{position:absolute;left:6px;bottom:148px;z-index:6;border:1px solid #fff;border-radius:20px;padding:7px 12px;font-size:12px;font-weight:800;background:#2fa36b;color:#fff;box-shadow:0 4px 12px #0007}
.mt-chip.hidden{display:none}
.mt-hold{position:fixed;left:0;bottom:0;width:2px;height:2px;overflow:hidden;opacity:0;pointer-events:none}`;
  document.head.appendChild(s);
}

export function createMeeting(c) {
  injectCss();
  const db = c.db, uid = c.uid, myName = String(c.name || "學員").slice(0, 20), note = c.note || (() => {});
  const peersCol = collection(db, "meetRooms", ROOM, "peers"), sigCol = collection(db, "meetRooms", ROOM, "signals"), chatCol = collection(db, "meetRooms", ROOM, "chat");
  const sess = Math.random().toString(36).slice(2, 10);
  const R = new Map();                                   // 其他人：uid → { 狀態、連線、影音元素 }
  let joined = false, camT = null, micT = null, scrT = null, hb = 0, peerUnsub = null, sigUnsub = null, chatUnsub = null, chain = Promise.resolve();
  let tab = "meet", isOpen = false, unread = 0, chatReady = false, lastDraw = 0, sweepAt = 0, lastN = -1, peersFirst = true, mesh = null, scene3 = null, dead = false;
  const canMedia = !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const canShare = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);

  /* ── 隱藏的影音元素（要放在 DOM 裡才會持續解碼／播放） ── */
  const hold = document.createElement("div"); hold.className = "mt-hold"; document.body.appendChild(hold);
  const mkV = () => { const v = document.createElement("video"); v.muted = true; v.autoplay = true; v.playsInline = true; hold.appendChild(v); return v; };
  const mkA = () => { const a = document.createElement("audio"); a.autoplay = true; a.playsInline = true; hold.appendChild(a); return a; };
  const selfV = mkV(), selfSV = mkV();
  const getPeer = id => { let r = R.get(id); if (!r) { r = { id, name: "學員", cam: false, mic: false, sc: false, t: 0, seen: 0, sess: "", ck: null, sk: null, retryAt: 0, v: mkV(), sv: mkV(), a: mkA() }; R.set(id, r); } return r; };
  const live = r => r.seen > 0 && Date.now() - r.seen < STALE;
  const liveList = () => [...R.values()].filter(live);

  /* ── 本機軌道 → 所有連線 ── */
  function applyK(k) {
    if (!k.snd) return;
    if (k.ch === "cam") { if (k.snd.audio) k.snd.audio.replaceTrack(micT).catch(() => {}); if (k.snd.video) k.snd.video.replaceTrack(camT).catch(() => {}); }
    else if (k.snd.video) k.snd.video.replaceTrack(scrT).catch(() => {});
  }
  function tune(k) {   // 限制上傳頻寬，多人同時連線比較不卡
    try { const s = k.snd && k.snd.video; if (!s) return; const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; p.encodings[0].maxBitrate = k.ch === "scr" ? 900000 : 400000; s.setParameters(p).catch(() => {}); } catch (_) { /* 忽略 */ }
  }
  function syncTracks() { for (const r of R.values()) { if (r.ck) applyK(r.ck); if (r.sk) applyK(r.sk); } beat(); paint(); }

  /* ── 連線（cam：鏡頭＋麥克風，uid 較大的一方發出邀請；scr：分享畫面，由分享的人單向發出） ── */
  const sig = (to, ch, kind, data) => addDoc(sigCol, { from: uid, to, ch, kind, data, sess, t: Date.now() }).catch(e => console.warn("會議信令失敗", e.code || e.message));
  const iceDone = pc => new Promise(res => {
    if (pc.iceGatheringState === "complete") return res();
    const t = setTimeout(res, 3500);
    pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); res(); } });
  });
  function attachTrack(pid, ch, track) {
    const r = getPeer(pid), ms = new MediaStream([track]);
    const el = ch === "cam" ? (track.kind === "audio" ? r.a : r.v) : r.sv;
    el.srcObject = ms; el.play().catch(() => {}); track.onunmute = () => el.play().catch(() => {});
  }
  function mkK(pid, ch, rs) {
    const pc = new RTCPeerConnection(ICE), k = { pid, ch, rs, pc, snd: null, dead: false };
    pc.ontrack = e => attachTrack(pid, ch, e.track);
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === "connected") tune(k);
      if (s === "failed" && !k.dead) { const r = R.get(pid); closeK(k); if (r) { if (r.ck === k) r.ck = null; if (r.sk === k) r.sk = null; r.retryAt = Date.now() + 4000; } }
    };
    return k;
  }
  function closeK(k) { if (!k) return; k.dead = true; try { k.pc.close(); } catch (_) { /* 忽略 */ } }
  function closeAll(r) { closeK(r.ck); closeK(r.sk); r.ck = r.sk = null; r.v.srcObject = null; r.sv.srcObject = null; r.a.srcObject = null; }
  function dropPeer(id) { const r = R.get(id); if (!r) return; closeAll(r); [r.v, r.sv, r.a].forEach(e => e.remove()); R.delete(id); }
  async function sendOffer(k) {
    try { await k.pc.setLocalDescription(await k.pc.createOffer()); await iceDone(k.pc); if (!k.dead) sig(k.pid, k.ch, "offer", JSON.stringify(k.pc.localDescription)); }
    catch (e) { console.warn("建立會議連線失敗", e); }
  }
  async function offerCam(r) {
    const k = mkK(r.id, "cam", r.sess); r.ck = k;
    k.snd = { audio: k.pc.addTransceiver("audio", { direction: "sendrecv" }).sender, video: k.pc.addTransceiver("video", { direction: "sendrecv" }).sender };
    applyK(k); await sendOffer(k);
  }
  async function offerScr(r) {
    const k = mkK(r.id, "scr", r.sess); r.sk = k;
    k.snd = { video: k.pc.addTransceiver("video", { direction: "sendonly" }).sender };
    applyK(k); await sendOffer(k);
  }
  async function onSig(s) {
    if (!joined) return;
    const r = getPeer(s.from); if (r.sess && s.sess && r.sess !== s.sess) return;
    const ch = s.ch === "scr" ? "scr" : "cam", slot = ch === "cam" ? "ck" : "sk";
    if (s.kind === "offer") {
      if (r[slot]) { closeK(r[slot]); r[slot] = null; }
      const k = r[slot] = mkK(s.from, ch, s.sess);
      await k.pc.setRemoteDescription(JSON.parse(s.data)); if (k.dead) return;
      k.snd = {};
      for (const tr of k.pc.getTransceivers()) { if (ch === "cam") { tr.direction = "sendrecv"; k.snd[tr.receiver.track.kind] = tr.sender; } else tr.direction = "recvonly"; }
      applyK(k);
      await k.pc.setLocalDescription(await k.pc.createAnswer()); await iceDone(k.pc); if (k.dead) return;
      sig(s.from, ch, "answer", JSON.stringify(k.pc.localDescription));
    } else if (s.kind === "answer") {
      const k = r[slot]; if (!k || k.rs !== s.sess || k.pc.signalingState !== "have-local-offer") return;
      await k.pc.setRemoteDescription(JSON.parse(s.data)); tune(k);
    }
  }
  function reconcile() {
    if (!joined) return;
    for (const r of R.values()) {
      if (!live(r)) { if (r.ck || r.sk) closeAll(r); continue; }
      if (Date.now() < r.retryAt) continue;
      if (uid > r.id && !r.ck) offerCam(r);
      if (scrT && !r.sk) offerScr(r);
    }
  }

  /* ── Firestore：名單、信令 ── */
  function subPeers() {
    if (peerUnsub) return; peersFirst = true;
    peerUnsub = onSnapshot(peersCol, snap => {
      snap.docChanges().forEach(ch => {
        const id = ch.doc.id; if (id === uid) return;
        if (ch.type === "removed") { dropPeer(id); return; }
        const d = ch.doc.data(), r = getPeer(id), now = Date.now();
        if (r.sess && d.sess && r.sess !== d.sess) closeAll(r);
        if (r.sc && !d.sc) { if (r.sk) { closeK(r.sk); r.sk = null; } r.sv.srcObject = null; }
        r.name = String(d.name || "學員").slice(0, 20); r.cam = !!d.cam; r.mic = !!d.mic; r.sc = !!d.sc; r.sess = String(d.sess || "");
        if (peersFirst) r.seen = Math.abs(now - d.t) < STALE ? now : 0; else if (r.t !== d.t) r.seen = now;
        r.t = d.t;
      });
      peersFirst = false; reconcile(); paint();
    }, e => console.warn("會議室名單讀取失敗（Firestore Rules 可能尚未更新）", e.code || e.message));
  }
  function unsubPeers() { if (peerUnsub) { peerUnsub(); peerUnsub = null; } for (const id of [...R.keys()]) dropPeer(id); }
  function startSignals() {
    if (sigUnsub) return;
    sigUnsub = onSnapshot(query(sigCol, where("to", "==", uid)), snap => {
      const arr = []; snap.docChanges().forEach(ch => { if (ch.type === "added") arr.push({ id: ch.doc.id, ...ch.doc.data() }); });
      arr.sort((a, b) => a.t - b.t);
      arr.forEach(s => { deleteDoc(doc(db, "meetRooms", ROOM, "signals", s.id)).catch(() => {}); chain = chain.then(() => onSig(s)).catch(e => console.warn("會議信令處理失敗", e)); });
    }, e => console.warn("會議信令讀取失敗（Firestore Rules 可能尚未更新）", e.code || e.message));
  }
  async function beat() {
    if (!joined) return false;
    try { await setDoc(doc(db, "meetRooms", ROOM, "peers", uid), { name: myName, t: Date.now(), cam: !!camT, mic: !!micT, sc: !!scrT, sess }); return true; }
    catch (e) { console.warn("加入會議失敗（Firestore Rules 可能尚未更新）", e.code || e.message); return false; }
  }

  /* ── 加入／離開、鏡頭、麥克風、分享畫面 ── */
  async function join() {
    if (joined) return;
    if (!canMedia) { note("此瀏覽器不支援視訊會議"); return; }
    joined = true; startSignals(); subPeers(); startChat();
    if (!(await beat())) { note("無法加入會議：請確認 Firestore Rules 已更新"); await leave(); return; }
    hb = setInterval(beat, BEAT); reconcile(); paint(); note("已加入會議（鏡頭與麥克風預設關閉）");
  }
  function stopLocal() {
    for (const t of [camT, micT, scrT]) if (t) { t.onended = null; try { t.stop(); } catch (_) { /* 忽略 */ } }
    camT = micT = scrT = null; selfV.srcObject = null; selfSV.srcObject = null;
  }
  async function leave() {
    const was = joined; joined = false; clearInterval(hb); stopLocal();
    for (const r of R.values()) closeAll(r);
    if (sigUnsub) { sigUnsub(); sigUnsub = null; }
    if (was || true) deleteDoc(doc(db, "meetRooms", ROOM, "peers", uid)).catch(() => {});
    if (!isOpen) stopChat();
    paint();
  }
  async function toggleCam() {
    if (!joined) return;
    if (camT) { camT.onended = null; camT.stop(); camT = null; selfV.srcObject = null; }
    else {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 24 }, facingMode: "user" } });
        camT = s.getVideoTracks()[0]; camT.onended = () => { camT = null; selfV.srcObject = null; syncTracks(); };
        selfV.srcObject = new MediaStream([camT]); selfV.play().catch(() => {});
      } catch (_) { note("無法開啟鏡頭：請允許瀏覽器使用鏡頭"); }
    }
    syncTracks();
  }
  async function toggleMic() {
    if (!joined) return;
    if (micT) { micT.onended = null; micT.stop(); micT = null; }
    else {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        micT = s.getAudioTracks()[0]; micT.onended = () => { micT = null; syncTracks(); };
      } catch (_) { note("無法開啟麥克風：請允許瀏覽器使用麥克風"); }
    }
    syncTracks();
  }
  function stopShare() {
    if (!scrT) return; scrT.onended = null; scrT.stop(); scrT = null; selfSV.srcObject = null;
    for (const r of R.values()) if (r.sk) { closeK(r.sk); r.sk = null; }
    beat(); paint();
  }
  async function toggleShare() {
    if (!joined) return;
    if (scrT) { stopShare(); return; }
    if (!canShare) { note("此裝置不支援分享畫面（請使用電腦版瀏覽器）"); return; }
    if (liveList().some(r => r.sc)) { note("目前已有人在分享畫面"); return; }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15 }, width: { max: 1920 } }, audio: false });
      scrT = s.getVideoTracks()[0]; scrT.onended = stopShare;
      selfSV.srcObject = new MediaStream([scrT]); selfSV.play().catch(() => {});
      await beat(); reconcile();
    } catch (_) { /* 使用者取消 */ }
    paint();
  }

  /* ── 合成畫面（3D 投影幕與會議視窗共用同一張 canvas） ── */
  const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH; const g = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ready = v => v && v.readyState >= 2 && v.videoWidth > 0;
  function fit(v, x, y, w, h, cover) {
    const vr = v.videoWidth / v.videoHeight, br = w / h;
    if (cover) { let sw = v.videoWidth, sh = v.videoHeight, sx = 0, sy = 0; if (vr > br) { sw = sh * br; sx = (v.videoWidth - sw) / 2; } else { sh = sw / br; sy = (v.videoHeight - sh) / 2; } g.drawImage(v, sx, sy, sw, sh, x, y, w, h); }
    else { let dw = w, dh = h; if (vr > br) dh = w / vr; else dw = h * vr; g.drawImage(v, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
  }
  function tile(t, x, y, w, h) {
    g.fillStyle = "#1b2740"; g.fillRect(x, y, w, h);
    if (t.cam && ready(t.v)) fit(t.v, x, y, w, h, true);
    else { const r = Math.min(w, h) * 0.22; g.fillStyle = "#3a5a9a"; g.beginPath(); g.arc(x + w / 2, y + h / 2 - 8, r, 0, 6.2832); g.fill(); g.fillStyle = "#fff"; g.font = `bold ${Math.round(r)}px ${EMOJI}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText([...t.name][0] || "?", x + w / 2, y + h / 2 - 8); }
    const lh = Math.max(24, Math.min(36, h * 0.16)); g.fillStyle = "#000b"; g.fillRect(x, y + h - lh, w, lh);
    g.fillStyle = "#fff"; g.font = `bold ${Math.round(lh * 0.58)}px ${EMOJI}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText((t.mic ? "" : "🔇 ") + t.name, x + 10, y + h - lh / 2, w - 20);
    g.strokeStyle = "#0b1020"; g.lineWidth = 3; g.strokeRect(x, y, w, h);
  }
  const shareSrc = () => { if (scrT && ready(selfSV)) return { v: selfSV, name: myName }; const r = liveList().find(p => p.sc && ready(p.sv)); return r ? { v: r.sv, name: r.name } : null; };
  function draw() {
    g.fillStyle = "#0b1020"; g.fillRect(0, 0, CW, CH);
    if (!joined) {
      const L = liveList();
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f6d365"; g.font = `bold 56px ${EMOJI}`; g.fillText("📹 公共會議室", CW / 2, 190);
      g.fillStyle = "#fff"; g.font = `bold 40px ${EMOJI}`; g.fillText(L.length ? `${L.length} 人正在開會` : "目前沒有人開會", CW / 2, 300);
      if (L.length) { g.fillStyle = "#cfd8e8"; g.font = `28px ${EMOJI}`; g.fillText(L.slice(0, 6).map(r => r.name).join("、") + (L.length > 6 ? "…" : ""), CW / 2, 370, CW - 120); }
      g.fillStyle = "#ffd24a"; g.font = `bold 32px ${EMOJI}`; g.fillText("點投影幕 → 視訊會議，即可加入", CW / 2, 480);
    } else {
      const L = []; L.push({ name: myName + "（我）", cam: !!camT, mic: !!micT, v: selfV }); for (const r of liveList()) L.push({ name: r.name, cam: r.cam, mic: r.mic, v: r.v });
      const sh = shareSrc();
      if (sh) {
        g.fillStyle = "#000"; g.fillRect(0, 0, 960, CH); fit(sh.v, 0, 0, 960, CH, false);
        g.fillStyle = "#000b"; g.fillRect(0, 0, 960, 40); g.fillStyle = "#fff"; g.font = `bold 24px ${EMOJI}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(`🖥 ${sh.name} 分享畫面中`, 14, 21, 930);
        const th = Math.min(171, Math.floor((CH - 8 * (L.length - 1)) / L.length));
        L.forEach((t, i) => tile(t, 968, i * (th + 8), 304, th));
      } else {
        const n = L.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), w = CW / cols, h = CH / rows;
        L.forEach((t, i) => tile(t, (i % cols) * w, Math.floor(i / cols) * h, w, h));
      }
    }
    tex.needsUpdate = true;
  }

  /* ── 會議視窗（視訊＋聊天室） ── */
  const panel = document.createElement("div"); panel.className = "mt-panel hidden";
  panel.innerHTML = `<div class="mt-head"><b>📹 公共會議室</b><small class="mt-count"></small><button type="button" data-x aria-label="收起">×</button></div>
<div class="mt-tabs"><button type="button" data-tab="meet" class="on">視訊會議</button><button type="button" data-tab="chat">💬 聊天室<i class="mt-badge hidden"></i></button></div>
<div class="mt-body"><div class="mt-pane on" data-pane="meet"><div class="mt-view"></div><div class="mt-ctl"></div><p class="mt-hint"></p></div>
<div class="mt-pane" data-pane="chat"><div class="mt-msgs"></div><div class="mt-send"><input maxlength="300" placeholder="輸入訊息…"><button type="button">送出</button></div></div></div>`;
  const chip = document.createElement("button"); chip.type = "button"; chip.className = "mt-chip hidden";
  c.uiRoot.appendChild(panel); c.uiRoot.appendChild(chip);
  const q = s => panel.querySelector(s);
  q(".mt-view").appendChild(cv);
  chip.onclick = () => show();
  q("[data-x]").onclick = () => hide();
  panel.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => setTab(b.dataset.tab));
  q(".mt-ctl").onclick = e => {
    const a = e.target.closest("[data-a]"); if (!a) return;
    ({ join, leave, cam: toggleCam, mic: toggleMic, share: toggleShare })[a.dataset.a]?.();
  };
  const input = q(".mt-send input");
  function send() { const text = input.value.trim().slice(0, 300); if (!text) return; input.value = ""; addDoc(chatCol, { uid, name: myName, text, t: Date.now() }).catch(() => note("訊息送出失敗：請確認 Firestore Rules 已更新")); }
  q(".mt-send button").onclick = send;
  input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } });

  function setTab(t) {
    tab = t;
    panel.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
    panel.querySelectorAll("[data-pane]").forEach(p => p.classList.toggle("on", p.dataset.pane === t));
    if (t === "chat") { unread = 0; startChat(); const m = q(".mt-msgs"); m.scrollTop = m.scrollHeight; }
    paint();
  }
  function startChat() {
    if (chatUnsub) return; chatReady = false;
    chatUnsub = onSnapshot(query(chatCol, orderBy("t", "desc"), limit(60)), snap => {
      const arr = snap.docs.map(d => d.data()).reverse(); renderChat(arr);
      if (chatReady) snap.docChanges().forEach(ch => {
        if (ch.type !== "added") return; const m = ch.doc.data();
        if (m.uid !== uid && !(isOpen && tab === "chat")) { unread++; if (joined) note(`💬 ${m.name}：${String(m.text).slice(0, 30)}`); }
      });
      chatReady = true; paint();
    }, e => { chatUnsub = null; console.warn("聊天室讀取失敗（Firestore Rules 可能尚未更新）", e.code || e.message); });
  }
  function stopChat() { if (chatUnsub) { chatUnsub(); chatUnsub = null; } }
  function renderChat(arr) {
    const box = q(".mt-msgs"), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60; box.innerHTML = "";
    if (!arr.length) { const e = document.createElement("div"); e.className = "mt-empty"; e.textContent = "還沒有訊息，說聲嗨吧！"; box.appendChild(e); return; }
    for (const m of arr) {
      const d = document.createElement("div"), b = document.createElement("b"), p = document.createElement("span"), s = document.createElement("small"), dt = new Date(m.t || 0);
      d.className = "mt-msg" + (m.uid === uid ? " me" : ""); b.textContent = m.name || "學員"; p.textContent = m.text || "";
      s.textContent = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`; d.append(b, p, s); box.appendChild(d);
    }
    if (atEnd || !chatReady) box.scrollTop = box.scrollHeight;
  }
  function paint() {
    const n = liveList().length + (joined ? 1 : 0); lastN = liveList().length;
    q(".mt-count").textContent = joined ? `會議中・${n} 人` : (n ? `${n} 人在會議中` : "尚無人開會");
    const b = (a, txt, cls = "", dis = false) => `<button type="button" data-a="${a}" class="${cls}" ${dis ? "disabled" : ""}>${txt}</button>`;
    q(".mt-ctl").innerHTML = !joined ? b("join", "📹 加入會議", "go", !canMedia)
      : b("cam", camT ? "🎥 關閉鏡頭" : "🎥 開啟鏡頭", camT ? "on" : "") + b("mic", micT ? "🎤 關閉麥克風" : "🎤 開啟麥克風", micT ? "on" : "") + b("share", scrT ? "🖥 停止分享" : "🖥 分享畫面", scrT ? "on" : "", !canShare) + b("leave", "離開會議", "red");
    q(".mt-hint").textContent = !canMedia ? "此瀏覽器不支援視訊會議。"
      : !joined ? "加入後預設關閉鏡頭與麥克風，可隨時開啟；畫面與聲音只會傳給已加入的人。"
      : "畫面會同步顯示在會議室的投影幕上。請戴耳機以免回音。" + (canShare ? "" : "（此裝置不支援分享畫面，請用電腦版瀏覽器）");
    const bd = panel.querySelector(".mt-badge"); bd.textContent = unread > 9 ? "9+" : unread; bd.classList.toggle("hidden", !unread);
    chip.classList.toggle("hidden", !(joined && !isOpen)); chip.textContent = `📹 會議中・${n} 人${unread ? "・💬" + unread : ""}`;
  }
  function show() { isOpen = true; panel.classList.remove("hidden"); subPeers(); startChat(); setTab(tab); draw(); }
  function hide() { isOpen = false; panel.classList.add("hidden"); if (!joined) stopChat(); paint(); }

  const onHide = () => { if (joined) deleteDoc(doc(db, "meetRooms", ROOM, "peers", uid)).catch(() => {}); };
  window.addEventListener("pagehide", onHide);
  paint();

  return {
    /* 在 3D 世界放一塊投影幕畫面；s = { x, y, z, w }（w＝寬度，高度依 16:9） */
    attach(scene, s) {
      scene3 = scene;
      mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.w * 9 / 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false }));
      mesh.position.set(s.x, s.y, s.z); mesh.renderOrder = 3; mesh.visible = false; scene.add(mesh);
    },
    update(t, now, dist) {
      if (dead) return;
      if (dist < 520) subPeers(); else if (!joined && !isOpen && peerUnsub && dist > 800) unsubPeers();
      if (now - sweepAt > 2000) { sweepAt = now; reconcile(); if (liveList().length !== lastN) paint(); }
      const on = joined || liveList().length > 0;
      if (mesh) mesh.visible = on;
      if ((on || isOpen) && now - lastDraw > (joined ? 90 : 700)) { lastDraw = now; draw(); }
    },
    open: show, close: hide, joined: () => joined,
    destroy() {
      dead = true; clearInterval(hb); window.removeEventListener("pagehide", onHide);
      const was = joined; joined = false; stopLocal(); for (const r of R.values()) closeAll(r);
      if (was) deleteDoc(doc(db, "meetRooms", ROOM, "peers", uid)).catch(() => {});
      if (sigUnsub) sigUnsub(); if (peerUnsub) peerUnsub(); if (chatUnsub) chatUnsub();
      sigUnsub = peerUnsub = chatUnsub = null;
      panel.remove(); chip.remove(); hold.remove();
      if (mesh && scene3) { scene3.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); }
      tex.dispose();
    }
  };
}
