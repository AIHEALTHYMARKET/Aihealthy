/* ═════════ 路燈（住宅區）═════════
   ・天色變暗（夜晚、黃昏、下雨、雷雨、起霧）時自動點亮；天亮就熄滅。
   ・所有路燈都有燈桿、發亮的燈泡、地面的光圈；另有 6 盞真正的點光源，會跟著角色換到最近的路燈，照亮周圍的房子與地面。
   ・用法：const L = createLamps(scene); L.setPoints([{x,z}...]); 每幀 L.update(亮度0~1, 焦點x, 焦點z); 結束 L.destroy() */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const CAP = 420, NL = 6;
export function createLamps(scene) {
  const g = new THREE.Group(); scene.add(g);
  const post = new THREE.CylinderGeometry(0.9, 1.3, 30, 6); post.translate(0, 15, 0);
  const arm = new THREE.CylinderGeometry(3.2, 4.4, 2.4, 8); arm.translate(0, 31.4, 0);
  const head = new THREE.SphereGeometry(3.6, 10, 8); head.translate(0, 28.5, 0);
  const pool = new THREE.CircleGeometry(1, 28); pool.rotateX(-Math.PI / 2);
  const dark = new THREE.MeshLambertMaterial({ color: "#2b3345" });
  const bulb = new THREE.MeshBasicMaterial({ color: "#7a7560", fog: false });
  const glow = new THREE.MeshBasicMaterial({ color: "#ffd58a", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const posts = new THREE.InstancedMesh(post, dark, CAP), arms = new THREE.InstancedMesh(arm, dark, CAP), heads = new THREE.InstancedMesh(head, bulb, CAP), pools = new THREE.InstancedMesh(pool, glow, CAP);
  for (const m of [posts, arms, heads, pools]) { m.frustumCulled = false; m.count = 0; g.add(m); }
  pools.renderOrder = 2;
  const lights = Array.from({ length: NL }, () => { const l = new THREE.PointLight("#ffd48a", 0, 210, 1.2); g.add(l); return l; });
  let pts = [];
  const M = new THREE.Matrix4(), Sc = new THREE.Matrix4();
  const cOff = new THREE.Color("#7a7560"), cOn = new THREE.Color("#fff3b8");

  function setPoints(list) {
    pts = list.slice(0, CAP); const n = pts.length;
    pts.forEach((p, i) => { M.makeTranslation(p.x, 0, p.z); posts.setMatrixAt(i, M); arms.setMatrixAt(i, M); heads.setMatrixAt(i, M); Sc.makeScale(66, 1, 66); pools.setMatrixAt(i, M.clone().makeTranslation(p.x, 0.8, p.z).multiply(Sc)); });
    for (const m of [posts, arms, heads, pools]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }
  function update(v, fx, fz) {
    v = Math.max(0, Math.min(1, v || 0));
    bulb.color.copy(cOff).lerp(cOn, v); glow.opacity = 0.5 * v; pools.visible = v > 0.01;
    if (v < 0.01 || !pts.length) { lights.forEach(l => { l.intensity = 0; }); return; }
    // 找離焦點最近的 NL 盞
    const best = [];
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - fx, dz = pts[i].z - fz, d = dx * dx + dz * dz;
      if (best.length < NL) { best.push({ i, d }); best.sort((a, b) => a.d - b.d); } else if (d < best[NL - 1].d) { best[NL - 1] = { i, d }; best.sort((a, b) => a.d - b.d); }
    }
    lights.forEach((l, k) => { const b = best[k]; if (!b) { l.intensity = 0; return; } l.position.set(pts[b.i].x, 30, pts[b.i].z); l.intensity = 34 * v; });
  }
  return {
    setPoints, update,
    destroy() {
      scene.remove(g); [post, arm, head, pool].forEach(x => x.dispose()); [dark, bulb, glow].forEach(x => x.dispose());
      [posts, arms, heads, pools].forEach(m => m.dispose()); lights.forEach(l => l.dispose?.());
    }
  };
}
