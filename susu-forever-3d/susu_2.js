/* ============================================================
   Part 2 · 렌더러 · 하늘 · 지형 · 산책로 · 월드 오브젝트
   ============================================================ */

let renderer, scene, camera, clock;
let sun, hemi, ambLight, skyMesh, skyMat, camShake = 0;
const flames = [], lavaMats = [], emberSystems = [], pointLights = [];
const TREES = [];   /* 카메라 가림 판정용 나무 위치 */
let terrainMesh, pathMesh;

/* ---------- 지형 높이 ---------- */
const PATH_PTS = [
  [-40, 196], [-64, 160], [-90, 122], [-98, 82], [-84, 40], [-69.6, 0],
  [-50, -34], [-26, -64], [-2, -94], [26, -120], [44, -148], [30, -172], [2, -190]
];
const PATH_CURVE = new T.CatmullRomCurve3(PATH_PTS.map(p => new T.Vector3(p[0], 0, p[1])), false, 'catmullrom', 0.5);
const PATH_SAMPLES = PATH_CURVE.getSpacedPoints(560);
const PATH_LEN = PATH_SAMPLES.length;

const PATH_BASE = [];
function precomputePathBase() {
  for (let i = 0; i < PATH_LEN; i++) PATH_BASE[i] = baseHeight(PATH_SAMPLES[i].x, PATH_SAMPLES[i].z);
}
function pathNearest(x, z) {
  let best = 1e12, bi = 0;
  for (let i = 0; i < PATH_LEN; i += 6) {
    const dx = PATH_SAMPLES[i].x - x, dz = PATH_SAMPLES[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; }
  }
  const lo = Math.max(0, bi - 7), hi = Math.min(PATH_LEN - 1, bi + 7);
  for (let i = lo; i <= hi; i++) {
    const dx = PATH_SAMPLES[i].x - x, dz = PATH_SAMPLES[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; }
  }
  return { dist: Math.sqrt(best), t: bi / (PATH_LEN - 1), px: PATH_SAMPLES[bi].x, pz: PATH_SAMPLES[bi].z, idx: bi };
}

function baseHeight(x, z) {
  let h = (fbm(x * 0.0105 + 5.3, z * 0.0105 + 2.7, 4) - 0.5) * 17;
  h += (fbm(x * 0.030 + 21.4, z * 0.030 + 9.1, 3) - 0.5) * 5.4;
  h += Math.sin(x * 0.047 + 1.4) * Math.cos(z * 0.041 - 0.6) * 1.35;
  h += smoothstep(-25, -120, z) * 5.0;
  h += smoothstep(-140, -196, z) * 11.0;
  const d = Math.hypot(x, z * 0.92);
  h += smoothstep(146, 208, d) * Math.pow(clamp((d - 146) / 62, 0, 1), 2) * 46;
  /* 화산 요새 앞 평원 */
  h -= smoothstep(-140, -168, z) * smoothstep(-196, -168, z) * 4;
  return h;
}

let SPAWN_BASE = 0;
function terrainHeight(x, z) {
  const p = pathNearest(x, z);
  const base = baseHeight(x, z);
  const pBase = PATH_BASE.length ? PATH_BASE[p.idx] : baseHeight(p.px, p.pz);
  const t = smoothstep(2.6, 15, p.dist);
  let h = lerp(pBase - 0.15, base, t);
  /* 시작 지점 평탄화 */
  const ds = Math.hypot(x - CFG.spawn.x, z - CFG.spawn.z);
  if (ds < 24) h = lerp(SPAWN_BASE, h, smoothstep(7, 22, ds));
  return h;
}

function zoneAt(x, z) {
  if (z > -40) return 0;
  if (z > -115) return 1;
  return 2;
}
function coordText(x, z) {
  return (((x + 200) / 4).toFixed(1)) + ', ' + (((z + 200) / 4).toFixed(1));
}

/* ---------- 텍스처 ---------- */
function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,240,210,.85)');
  grd.addColorStop(0.55, 'rgba(255,190,120,.28)');
  grd.addColorStop(1, 'rgba(255,160,80,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; return tex;
}
const GLOW_TEX = makeGlowTexture();

function makeRuneTexture(kind) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const col = kind === 'fire' ? '255,140,40' : kind === 'frost' ? '130,200,255' : kind === 'holy' ? '255,225,150' : '175,120,255';
  g.strokeStyle = `rgba(${col},1)`; g.lineWidth = 3; g.shadowColor = `rgba(${col},1)`; g.shadowBlur = 14;
  g.beginPath(); g.arc(S / 2, S / 2, 108, 0, TAU); g.stroke();
  g.lineWidth = 1.6;
  g.beginPath(); g.arc(S / 2, S / 2, 92, 0, TAU); g.stroke();
  g.beginPath(); g.arc(S / 2, S / 2, 60, 0, TAU); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    g.beginPath();
    g.moveTo(S / 2 + Math.cos(a) * 60, S / 2 + Math.sin(a) * 60);
    g.lineTo(S / 2 + Math.cos(a) * 92, S / 2 + Math.sin(a) * 92);
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.2;
    const r1 = 66, r2 = 88;
    g.beginPath();
    g.moveTo(S / 2 + Math.cos(a) * r1, S / 2 + Math.sin(a) * r1);
    g.lineTo(S / 2 + Math.cos(a + 0.5) * r2, S / 2 + Math.sin(a + 0.5) * r2);
    g.lineTo(S / 2 + Math.cos(a + 0.9) * r1, S / 2 + Math.sin(a + 0.9) * r1);
    g.stroke();
  }
  const grd = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, 120);
  grd.addColorStop(0, `rgba(${col},.22)`); grd.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = grd; g.beginPath(); g.arc(S / 2, S / 2, 120, 0, TAU); g.fill();
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; return tex;
}
const RUNE_TEX = { arcane: makeRuneTexture('arcane'), fire: makeRuneTexture('fire'), frost: makeRuneTexture('frost'), holy: makeRuneTexture('holy') };

/* ---------- 지오메트리 병합 ---------- */
function paintGeo(geo, color, jitter = 0.05) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const c = new T.Color(color);
  for (let i = 0; i < n; i++) {
    const j = 1 + (RNG() - 0.5) * jitter * 2;
    arr[i * 3] = c.r * j; arr[i * 3 + 1] = c.g * j; arr[i * 3 + 2] = c.b * j;
  }
  geo.setAttribute('color', new T.BufferAttribute(arr, 3));
  return geo;
}
function xform(geo, pos, rot, scl) {
  const m = new T.Matrix4();
  const q = new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
  const s = scl === undefined ? new T.Vector3(1, 1, 1) : (typeof scl === 'number' ? new T.Vector3(scl, scl, scl) : scl);
  m.compose(new T.Vector3(pos[0], pos[1], pos[2]), q, s);
  geo.applyMatrix4(m);
  return geo;
}
function mergeGeos(list) {
  const geos = list.map(g => g.index ? g.toNonIndexed() : g);
  let total = 0; geos.forEach(g => total += g.attributes.position.count);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  const hasCol = geos.some(g => g.attributes.color);
  const col = new Float32Array(total * 3);
  let o = 0;
  for (const g of geos) {
    const p = g.attributes.position.array, nn = g.attributes.normal ? g.attributes.normal.array : null;
    const cc = g.attributes.color ? g.attributes.color.array : null;
    pos.set(p, o * 3);
    if (nn) nor.set(nn, o * 3);
    if (cc) col.set(cc, o * 3);
    else if (hasCol) { col.fill(1, o * 3, (o + g.attributes.position.count) * 3); }
    o += g.attributes.position.count;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  if (hasCol) out.setAttribute('color', new T.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

/* ---------- 하늘 ---------- */
function initSky() {
  const geo = new T.SphereGeometry(520, 40, 24);
  skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new T.Color(ZONES[0].skyTop) },
      bottom: { value: new T.Color(ZONES[0].skyHor) },
      sunDir: { value: new T.Vector3(0.55, 0.42, 0.72).normalize() },
      sunColor: { value: new T.Color(0xffe7ba) },
      strength: { value: 1.0 }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform float strength;
      varying vec3 vP;
      void main(){
        float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = mix(bottom, top, pow(h, 0.72));
        float d = max(dot(normalize(vP), normalize(sunDir)), 0.0);
        c += sunColor * pow(d, 12.0) * 0.55 * strength;
        c += sunColor * pow(d, 3.0) * 0.10 * strength;
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  skyMesh = new T.Mesh(geo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);
}

/* ---------- 조명 ---------- */
function initLights() {
  hemi = new T.HemisphereLight(0xbcd7f0, 0x3d4526, 0.65);
  scene.add(hemi);
  ambLight = new T.AmbientLight(0x94a8bc, 0.25);
  scene.add(ambLight);

  sun = new T.DirectionalLight(0xfff2d6, 2.4);
  sun.position.set(48, 78, 40);
  sun.castShadow = true;
  const mobile = isMobile();
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 220;
  const sc = mobile ? 42 : 58;
  sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0009;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
}

/* ---------- 지형 ---------- */
function buildTerrain() {
  const S = 400, SEG = 200;
  const geo = new T.PlaneGeometry(S, S, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new T.Color();
  const grass0 = new T.Color(0x6a8a3a), grass0b = new T.Color(0x87973f), grass1 = new T.Color(0x4a5238);
  const grass2 = new T.Color(0x3a2a24), rock = new T.Color(0x6f6a5e), dirt = new T.Color(0x6b543a);
  const ash = new T.Color(0x2e2420);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    const zn = zoneAt(x, z);
    const p = pathNearest(x, z);
    const n1 = fbm(x * 0.07 + 3, z * 0.07 + 7, 3);
    const n2 = fbm(x * 0.21, z * 0.21, 2);

    if (zn === 0) {
      c.copy(grass0).lerp(grass0b, clamp(n1 * 1.4 - 0.2, 0, 1));
      c.offsetHSL(0, 0, (n2 - 0.5) * 0.1);
    } else if (zn === 1) {
      c.copy(grass1).lerp(ash, clamp(n1 * 1.2 - 0.15, 0, 1) * 0.8);
      c.offsetHSL(0.02, 0.05, (n2 - 0.5) * 0.08);
    } else {
      c.copy(ash).lerp(new T.Color(0x6a3324), clamp(n1 * 1.3 - 0.3, 0, 1) * 0.8);
      c.offsetHSL(0, 0.05, (n2 - 0.5) * 0.06);
    }
    /* 경사면 바위 */
    const hx = terrainHeight(x + 1.6, z) - h, hz = terrainHeight(x, z + 1.6) - h;
    const slope = Math.min(1, Math.hypot(hx, hz) / 2.3);
    if (slope > 0.22) c.lerp(zn === 2 ? new T.Color(0x4a3430) : rock, smoothstep(0.22, 0.8, slope) * 0.85);
    /* 산책로 */
    if (p.dist < 5.6) {
      const t = smoothstep(5.6, 3.4, p.dist);
      c.lerp(zn === 2 ? new T.Color(0x3c2a24) : dirt, t * 0.92);
    }
    /* 물기 / 이끼 */
    c.offsetHSL(0, 0, (n2 - 0.5) * 0.03);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0 });
  terrainMesh = new T.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  /* 먼 산맥 */
  const mgeos = [];
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * TAU + wr(-0.05, 0.05);
    const r = wr(255, 320);
    const hgt = wr(38, 96);
    const g = new T.ConeGeometry(wr(28, 62), hgt, 7, 1);
    paintGeo(g, i % 3 === 0 ? 0x4a5364 : 0x556275, 0.06);
    xform(g, [Math.cos(a) * r, hgt / 2 - 14, Math.sin(a) * r], [0, wr(0, TAU), 0]);
    mgeos.push(g);
  }
  const mm = new T.Mesh(mergeGeos(mgeos), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  mm.frustumCulled = false;
  scene.add(mm);
}

/* ---------- 돌길 리본 ---------- */
function buildPath() {
  const geos = [];
  const W = 3.5;
  const N = PATH_LEN;
  const posArr = [], colArr = [], idxArr = [];
  const cols = [];
  for (let i = 0; i < N; i++) {
    const p = PATH_SAMPLES[i];
    const p2 = PATH_SAMPLES[Math.min(N - 1, i + 1)];
    const p0 = PATH_SAMPLES[Math.max(0, i - 1)];
    const tx = p2.x - p0.x, tz = p2.z - p0.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len, nz = tx / len;
    const zn = zoneAt(p.x, p.z);
    const halfW = W + Math.sin(i * 0.13) * 0.35;
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * halfW;
      const x = p.x + nx * off, z = p.z + nz * off;
      posArr.push(x, terrainHeight(x, z) + 0.055 + (1 - Math.abs(k - 1)) * 0.02, z);
      const n = fbm(x * 0.5, z * 0.5, 2);
      const base = zn === 0 ? [0.46, 0.38, 0.27] : zn === 1 ? [0.34, 0.31, 0.27] : [0.28, 0.19, 0.16];
      const j = 0.78 + n * 0.5;
      colArr.push(base[0] * j, base[1] * j, base[2] * j);
    }
    if (i < N - 1) {
      const a = i * 3, b = (i + 1) * 3;
      for (let k = 0; k < 2; k++) {
        idxArr.push(a + k, b + k, a + k + 1);
        idxArr.push(a + k + 1, b + k, b + k + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colArr, 3));
  geo.setIndex(idxArr);
  geo.computeVertexNormals();
  pathMesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1 }));
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);

  /* 길 위 판석 */
  const slabGeo = new T.BoxGeometry(0.92, 0.08, 0.72);
  paintGeo(slabGeo, 0x7f7260, 0.16);
  const slabMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const slabM = [];
  for (let i = 0; i < 300; i++) {
    const p = PATH_SAMPLES[Math.floor(wr(0, PATH_LEN - 1))];
    const ox = wr(-2.6, 2.6), oz = wr(-1.4, 1.4);
    const x = p.x + ox, z = p.z + oz;
    const m = new T.Matrix4();
    m.compose(new T.Vector3(x, terrainHeight(x, z) + 0.06, z), new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), 0)), new T.Vector3(wr(0.6, 1.3), 1, wr(0.6, 1.2)));
    slabM.push(m);
  }
  const imSlab = new T.InstancedMesh(slabGeo, slabMat, slabM.length);
  slabM.forEach((m, i) => imSlab.setMatrixAt(i, m));
  imSlab.receiveShadow = true;
  scene.add(imSlab);

  /* 길가 돌 */
  const stoneIM = [];
  const geoStone = new T.IcosahedronGeometry(0.3, 0);
  const matStone = new T.MeshStandardMaterial({ color: 0x8a8172, roughness: 0.95 });
  for (let i = 0; i < 150; i++) {
    const t = wr(0.02, 0.98);
    const p = PATH_SAMPLES[Math.floor(t * (N - 1))];
    const ang = wr(0, TAU), off = wr(3.7, 6.5);
    const x = p.x + Math.cos(ang) * off, z = p.z + Math.sin(ang) * off;
    const m = new T.Matrix4();
    m.compose(new T.Vector3(x, terrainHeight(x, z) + 0.1, z),
      new T.Quaternion().setFromEuler(new T.Euler(wr(0, 3), wr(0, 3), wr(0, 3))),
      new T.Vector3(wr(0.7, 1.7), wr(0.5, 1.1), wr(0.7, 1.7)));
    stoneIM.push(m);
  }
  const im = new T.InstancedMesh(geoStone, matStone, stoneIM.length);
  stoneIM.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = true; im.receiveShadow = true;
  scene.add(im);
}

/* ---------- 숲 / 바위 / 폐허 ---------- */
function scatterPositions(count, zoneId, minPathDist, avoid) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 60) {
    let x, z;
    if (zoneId === 0) { x = wr(-190, 190); z = wr(-36, 192); }
    else if (zoneId === 1) { x = wr(-190, 190); z = wr(-112, -42); }
    else { x = wr(-170, 170); z = wr(-194, -118); }
    if (Math.hypot(x, z) > 192) continue;
    if (pathNearest(x, z).dist < minPathDist) continue;
    if (avoid && avoid.some(a => Math.hypot(x - a[0], z - a[1]) < a[2])) continue;
    if (out.some(o => Math.hypot(x - o[0], z - o[1]) < 3.2)) continue;
    out.push([x, z, terrainHeight(x, z)]);
  }
  return out;
}

function buildForest() {
  /* 소나무 */
  const pinePos = scatterPositions(165, 0, 7, [[CFG.spawn.x, CFG.spawn.z, 12], [8, -60, 10]]);
  /* 길을 따라 이어지는 소나무 숲 (사진 속 구도) */
  for (let i = 3; i < PATH_LEN - 4; i += 5) {
    const p = PATH_SAMPLES[i];
    if (zoneAt(p.x, p.z) > 0) continue;
    const p0 = PATH_SAMPLES[i - 1], p2 = PATH_SAMPLES[i + 1];
    const tx = p2.x - p0.x, tz = p2.z - p0.z, l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    for (const side of [-1, 1]) {
      if (wr(0, 1) > 0.8) continue;
      const off = wr(10, 26);
      const x = p.x + nx * off * side + wr(-2, 2), z = p.z + nz * off * side + wr(-2, 2);
      pinePos.push([x, z, terrainHeight(x, z)]);
      if (wr(0, 1) < 0.4) {
        const off2 = off + wr(4, 9);
        const x2 = p.x + nx * off2 * side, z2 = p.z + nz * off2 * side;
        pinePos.push([x2, z2, terrainHeight(x2, z2)]);
      }
    }
  }
  const trunkGeo = paintGeo(new T.CylinderGeometry(0.18, 0.34, 2.8, 5).translate(0, 1.4, 0), 0x4a3524, 0.08);
  const l1 = paintGeo(new T.ConeGeometry(1.75, 2.9, 7).translate(0, 3.6, 0), 0x25401f, 0.1);
  const l2 = paintGeo(new T.ConeGeometry(1.32, 2.4, 7).translate(0, 4.8, 0), 0x2b4a24, 0.1);
  const l3 = paintGeo(new T.ConeGeometry(0.86, 1.9, 7).translate(0, 5.9, 0), 0x315326, 0.1);
  const matTree = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  pinePos.forEach(p => TREES.push([p[0], p[1], 1.9]));
  const mkIM = (geo) => {
    const im = new T.InstancedMesh(geo, matTree, pinePos.length);
    pinePos.forEach((p, i) => {
      const m = new T.Matrix4();
      const s = wr(0.75, 1.35);
      m.compose(new T.Vector3(p[0], p[2] - 0.1, p[1]),
        new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), 0)),
        new T.Vector3(s, s * wr(0.9, 1.25), s));
      im.setMatrixAt(i, m);
    });
    im.castShadow = true; im.receiveShadow = true;
    scene.add(im); return im;
  };
  mkIM(trunkGeo); mkIM(l1); mkIM(l2); mkIM(l3);

  /* 시작 지점을 감싸는 소나무 군락 (사진 구도) */
  const framePines = [[-96, 22], [-104, 12], [-112, 30], [-84, 30], [-78, 20], [-120, 44], [-60, 30], [-52, 20], [-128, 62], [-70, 52],
    [-82, -14], [-93, -24], [-63, -20], [-75, -34], [-99, -40], [-57, -38], [-88, -54], [-70, -58], [-106, -58], [-52, -52],
    [-46, -12], [-40, -28], [-112, -12], [-118, -34], [-34, -46], [-126, -50]];
  const fIMs = [];
  [[trunkGeo], [l1], [l2], [l3]].forEach(([geo]) => {
    const im = new T.InstancedMesh(geo, matTree, framePines.length);
    framePines.forEach((p, i) => {
      const m = new T.Matrix4();
      const s2 = wr(1.0, 1.5);
      m.compose(new T.Vector3(p[0] + wr(-2, 2), terrainHeight(p[0], p[1]) - 0.1, p[1] + wr(-2, 2)),
        new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), 0)),
        new T.Vector3(s2, s2 * wr(0.95, 1.2), s2));
      im.setMatrixAt(i, m);
    });
    im.castShadow = true; im.receiveShadow = true;
    scene.add(im); fIMs.push(im);
  });

  /* 풀 포기 */
  const grassGeo = paintGeo(new T.ConeGeometry(0.16, 0.55, 3).translate(0, 0.26, 0), 0x6f8f3c, 0.18);
  const grassMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide });
  const gPos = scatterPositions(2200, 0, 1.2);
  const imGrass = new T.InstancedMesh(grassGeo, grassMat, gPos.length);
  gPos.forEach((p, i) => {
    const m = new T.Matrix4();
    const s3 = wr(0.7, 1.6);
    m.compose(new T.Vector3(p[0], p[2], p[1]), new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), wr(-0.15, 0.15))), new T.Vector3(s3, s3, s3));
    imGrass.setMatrixAt(i, m);
  });
  imGrass.receiveShadow = true;
  scene.add(imGrass);

  /* 단풍나무 */
  const autumnPos = scatterPositions(86, 0, 9, [[CFG.spawn.x, CFG.spawn.z, 14]]);
  for (let i = 10; i < PATH_LEN - 4; i += 13) {
    const p = PATH_SAMPLES[i];
    if (zoneAt(p.x, p.z) > 0) continue;
    const p0 = PATH_SAMPLES[i - 1], p2 = PATH_SAMPLES[i + 1];
    const tx = p2.x - p0.x, tz = p2.z - p0.z, l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    const side = wr(0, 1) < 0.5 ? -1 : 1;
    const off = wr(6, 14);
    const x = p.x + nx * off * side, z = p.z + nz * off * side;
    autumnPos.push([x, z, terrainHeight(x, z)]);
  }
  [[-58, -10], [-84, -6], [-46, -30], [-104, -34], [-64, -46]].forEach(p2 => autumnPos.push([p2[0], p2[1], terrainHeight(p2[0], p2[1])]));
  const at = paintGeo(new T.CylinderGeometry(0.22, 0.42, 3.4, 6).translate(0, 1.7, 0), 0x54402c, 0.08);
  const canopy = paintGeo(new T.IcosahedronGeometry(2.05, 1).translate(0, 4.5, 0), 0xffffff, 0.02);
  const matAut = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  const imAt = new T.InstancedMesh(at, matAut, autumnPos.length);
  const imCan = new T.InstancedMesh(canopy, matAut, autumnPos.length * 2);
  const palette = [0xb4562a, 0xcf7a2a, 0xd9a832, 0x9c3a22, 0xc0502c, 0x7d8a35];
  autumnPos.forEach(p => TREES.push([p[0], p[1], 2.1]));
  autumnPos.forEach((p, i) => {
    const s = wr(0.85, 1.4);
    const m = new T.Matrix4();
    m.compose(new T.Vector3(p[0], p[2] - 0.05, p[1]),
      new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), 0)),
      new T.Vector3(s, s * wr(0.95, 1.2), s));
    imAt.setMatrixAt(i, m);
    imCan.setMatrixAt(i * 2, m);
    const m2 = new T.Matrix4();
    m2.compose(new T.Vector3(p[0] + wr(-0.8, 0.8), p[2] + wr(0.6, 1.4), p[1] + wr(-0.8, 0.8)),
      new T.Quaternion().setFromEuler(new T.Euler(wr(0, 1), wr(0, TAU), wr(0, 1))),
      new T.Vector3(s * 0.62, s * 0.55, s * 0.62));
    imCan.setMatrixAt(i * 2 + 1, m2);
    const col = new T.Color(pick(palette));
    imCan.setColorAt(i * 2, col);
    imCan.setColorAt(i * 2 + 1, col.clone().offsetHSL(0, 0, 0.05));
  });
  imAt.castShadow = true; imCan.castShadow = true; imCan.receiveShadow = true;
  scene.add(imAt); scene.add(imCan);

  /* 바위 */
  const rockPos = scatterPositions(120, 0, 6).concat(scatterPositions(80, 1, 5)).concat(scatterPositions(70, 2, 5));
  const rockGeo = paintGeo(new T.IcosahedronGeometry(1, 0), 0xffffff, 0.02);
  const rockMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.03 });
  const imRock = new T.InstancedMesh(rockGeo, rockMat, rockPos.length);
  rockPos.forEach((p, i) => {
    const s = wr(0.5, 2.6);
    const m = new T.Matrix4();
    m.compose(new T.Vector3(p[0], p[2] + s * 0.25, p[1]),
      new T.Quaternion().setFromEuler(new T.Euler(wr(0, 3.1), wr(0, 3.1), wr(0, 3.1))),
      new T.Vector3(s * wr(0.8, 1.4), s * wr(0.6, 1.1), s * wr(0.8, 1.4)));
    imRock.setMatrixAt(i, m);
    const zn = zoneAt(p[0], p[1]);
    const col = zn === 0 ? new T.Color(0x8b8474) : zn === 1 ? new T.Color(0x6b6270) : new T.Color(0x4a3330);
    col.offsetHSL(0, 0, wr(-0.06, 0.06));
    imRock.setColorAt(i, col);
  });
  imRock.castShadow = true; imRock.receiveShadow = true;
  scene.add(imRock);

  /* 덤불 */
  const bushPos = scatterPositions(160, 0, 5).concat(scatterPositions(70, 1, 4));
  const bushGeo = paintGeo(new T.IcosahedronGeometry(0.62, 0), 0xffffff, 0.02);
  const bushMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const imBush = new T.InstancedMesh(bushGeo, bushMat, bushPos.length);
  bushPos.forEach((p, i) => {
    const s = wr(0.7, 1.5);
    const m = new T.Matrix4();
    m.compose(new T.Vector3(p[0], p[2] + s * 0.28, p[1]),
      new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), 0)),
      new T.Vector3(s, s * 0.75, s));
    imBush.setMatrixAt(i, m);
    const zn = zoneAt(p[0], p[1]);
    imBush.setColorAt(i, zn === 0 ? new T.Color(0x47632c) : new T.Color(0x39442c));
  });
  imBush.castShadow = true;
  scene.add(imBush);

  /* 죽은 나무 (폐허) */
  const deadGeos = [];
  const dt = paintGeo(new T.CylinderGeometry(0.2, 0.45, 4.2, 5).translate(0, 2.1, 0), 0x4b4038, 0.06);
  deadGeos.push(dt);
  for (let i = 0; i < 5; i++) {
    const br = paintGeo(new T.CylinderGeometry(0.05, 0.15, wr(1.4, 2.6), 4).translate(0, 1, 0), 0x453b34, 0.06);
    xform(br, [0, wr(2.0, 3.9), 0], [wr(-0.9, 0.9), wr(0, TAU), wr(-0.9, 0.9)]);
    deadGeos.push(br);
  }
  const deadGeo = mergeGeos(deadGeos);
  const deadMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const deadPos = scatterPositions(52, 1, 5);
  deadPos.forEach(p => TREES.push([p[0], p[1], 1.0]));
  const imDead = new T.InstancedMesh(deadGeo, deadMat, deadPos.length);
  deadPos.forEach((p, i) => {
    const s = wr(0.75, 1.3);
    const m = new T.Matrix4();
    m.compose(new T.Vector3(p[0], p[2], p[1]), new T.Quaternion().setFromEuler(new T.Euler(wr(-0.06, 0.06), wr(0, TAU), wr(-0.06, 0.06))), new T.Vector3(s, s, s));
    imDead.setMatrixAt(i, m);
  });
  imDead.castShadow = true;
  scene.add(imDead);

  /* 화산 흑요석 가시 */
  const spikeGeo = paintGeo(new T.ConeGeometry(0.75, 4.6, 5).translate(0, 2.3, 0), 0x2c2024, 0.05);
  const spikeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const spikePos = scatterPositions(46, 2, 6);
  const imSpike = new T.InstancedMesh(spikeGeo, spikeMat, spikePos.length);
  spikePos.forEach((p, i) => {
    const s = wr(0.6, 1.8);
    const m = new T.Matrix4();
    m.compose(new T.Vector3(p[0], p[2] - 0.1, p[1]), new T.Quaternion().setFromEuler(new T.Euler(wr(-0.16, 0.16), wr(0, TAU), wr(-0.16, 0.16))), new T.Vector3(s, s * wr(0.8, 1.5), s));
    imSpike.setMatrixAt(i, m);
  });
  imSpike.castShadow = true;
  scene.add(imSpike);
}

/* ---------- 석조 폐허 / 초소 ---------- */
function buildRuins() {
  const geos = [];
  const stone = (w, h, d, x, y, z, rx, ry, rz, col, jitter) => {
    const g = paintGeo(new T.BoxGeometry(w, h, d), col, jitter === undefined ? 0.07 : jitter);
    xform(g, [x, y, z], [rx || 0, ry || 0, rz || 0]);
    geos.push(g);
  };
  const cyl = (rt, rb, h, x, y, z, col, rot) => {
    const g = paintGeo(new T.CylinderGeometry(rt, rb, h, 8), col, 0.07);
    xform(g, [x, y, z], rot || [0, 0, 0]);
    geos.push(g);
  };
  const baseY = (x, z) => terrainHeight(x, z);

  /* 시작 초소 (사진 속 석조 탁자/초소) */
  const cx = CFG.spawn.x + 3, cz = CFG.spawn.z + 26;
  const by = baseY(cx, cz);
  stone(4.2, 0.35, 3.0, cx, by + 1.05, cz, 0, 0.2, 0, 0x9a9080);
  for (const [ox, oz] of [[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]]) stone(0.4, 1.05, 0.4, cx + ox, by + 0.52, cz + oz, 0, 0.2, 0, 0x8d8373);
  stone(4.6, 0.22, 0.4, cx, by + 1.3, cz - 1.5, 0, 0.2, 0, 0xa39a88);
  /* 깨진 기둥들 */
  const ruinSpots = [[-30, -55], [-14, -66], [8, -80], [-42, -84], [18, -98], [34, -112], [-8, -104], [-58, -66], [46, -88]];
  ruinSpots.forEach(([x, z], si) => {
    const y = baseY(x, z);
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 3.2, oz = (RNG() - 0.5) * 1.2;
      const hh = [4.6, 3.1, 1.6][i] * (0.8 + RNG() * 0.4);
      cyl(0.42, 0.5, hh, x + ox, y + hh / 2, z + oz, 0x8b8496);
      stone(1.1, 0.26, 1.1, x + ox, y + 0.13, z + oz, 0, 0, 0, 0x77707f);
      if (i === 0) stone(1.0, 0.3, 1.0, x + ox, y + hh + 0.15, z + oz, 0, 0.1, 0, 0x7d7686);
    }
    /* 무너진 벽 */
    for (let k = 0; k < 6; k++) {
      const w = 1.6 + RNG() * 1.2, h = 0.55;
      stone(w, h, 0.7, x + (RNG() - 0.5) * 8, y + h / 2 + (k > 2 ? 0.55 : 0), z + 3.4 + (RNG() - 0.5) * 1.6, (RNG() - 0.5) * 0.2, RNG() * 0.4, (RNG() - 0.5) * 0.12, 0x7e7688);
    }
    /* 묘비 */
    for (let k = 0; k < 4; k++) {
      stone(0.62, 1.15, 0.16, x + (RNG() - 0.5) * 10, y + 0.55, z + (RNG() - 0.5) * 9, 0, (RNG() - 0.5) * 0.5, (RNG() - 0.5) * 0.15, 0x6f6a7a);
    }
    /* 아치 */
    if (si % 2 === 0) {
      const ax = x + 5, az = z - 5, ay = baseY(ax, az);
      stone(0.8, 5.2, 0.8, ax - 2.2, ay + 2.6, az, 0, 0, 0, 0x827b8c);
      stone(0.8, 5.2, 0.8, ax + 2.2, ay + 2.6, az, 0, 0, 0, 0x827b8c);
      stone(5.6, 0.8, 0.9, ax, ay + 5.5, az, 0, 0, 0, 0x8d8698);
    }
  });

  /* 제단 */
  const ax = 10, az = -108, ay = baseY(ax, az);
  stone(6, 0.5, 4, ax, ay + 0.25, az, 0, 0, 0, 0x6d6779);
  stone(3.4, 1.2, 2.2, ax, ay + 1.0, az, 0, 0, 0, 0x7b7488);
  stone(2.4, 0.4, 1.4, ax, ay + 1.75, az, 0, 0, 0, 0x8b8496);

  const mesh = new T.Mesh(mergeGeos(geos), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.04 }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
}

/* ---------- 화산 요새 ---------- */
function buildFortress() {
  const geos = [];
  const stone = (w, h, d, x, y, z, rx, ry, rz, col) => {
    const g = paintGeo(new T.BoxGeometry(w, h, d), col, 0.06);
    xform(g, [x, y, z], [rx || 0, ry || 0, rz || 0]);
    geos.push(g);
  };
  const fx = 2, fz = -176;
  const fy = terrainHeight(fx, fz);

  /* 성벽 */
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 7; i++) {
      const x = fx + side * (9 + i * 4.2);
      const h = 7.5 + Math.sin(i) * 0.6;
      stone(4.1, h, 2.4, x, terrainHeight(x, fz + 6) + h / 2, fz + 6, 0, 0, 0, 0x54423c);
      /* 총안 */
      for (let k = 0; k < 3; k++) stone(0.9, 1.1, 2.6, x - 1.2 + k * 1.2, terrainHeight(x, fz + 6) + h + 0.55, fz + 6, 0, 0, 0, 0x4a3a34);
    }
  }
  /* 문 */
  stone(2.4, 9, 2.6, fx - 4.4, fy + 4.5, fz + 6, 0, 0, 0, 0x453736);
  stone(2.4, 9, 2.6, fx + 4.4, fy + 4.5, fz + 6, 0, 0, 0, 0x453736);
  stone(11.2, 1.2, 2.8, fx, fy + 9.4, fz + 6, 0, 0, 0, 0x4d3d3a);
  /* 탑 */
  for (const sx of [-1, 1]) {
    const tx = fx + sx * 30;
    for (let i = 0; i < 4; i++) stone(5.4 - i * 0.35, 3.2, 5.4 - i * 0.35, tx, fy + 1.6 + i * 3.2, fz + 6, 0, 0, 0, 0x3f3333);
    for (let k = 0; k < 4; k++) stone(1.0, 1.4, 1.0, tx - 2 + (k % 2) * 4, fy + 13.6, fz + 6 - 2 + Math.floor(k / 2) * 4, 0, 0, 0, 0x352a2a);
  }
  /* 내부 아레나 */
  const ay = terrainHeight(fx, fz - 8);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU;
    const r = 15;
    stone(1.6, 1.1, 0.9, fx + Math.cos(a) * r, ay + 0.5, fz - 8 + Math.sin(a) * r, 0, -a, 0, 0x3a2d2b);
  }
  /* 왕좌 */
  stone(6.4, 1.1, 4.2, fx, ay + 0.55, fz - 20, 0, 0, 0, 0x2e2322);
  stone(3.6, 5.4, 1.4, fx, ay + 3.3, fz - 22, -0.12, 0, 0, 0x332625);
  stone(1.4, 2.2, 1.0, fx - 2.6, ay + 2.6, fz - 21, 0, 0, 0, 0x2a1f1e);
  stone(1.4, 2.2, 1.0, fx + 2.6, ay + 2.6, fz - 21, 0, 0, 0, 0x2a1f1e);
  /* 화염 성화대 */
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.4;
    const bx = fx + Math.cos(a) * 13, bz = fz - 8 + Math.sin(a) * 13;
    stone(0.7, 2.4, 0.7, bx, ay + 1.2, bz, 0, 0, 0, 0x3a2b28);
    stone(1.5, 0.4, 1.5, bx, ay + 2.5, bz, 0, 0, 0, 0x4a3530);
  }
  const mesh = new T.Mesh(mergeGeos(geos), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.06 }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);

  /* 아레나 바닥 석재 */
  const floor = new T.Mesh(new T.CircleGeometry(17.5, 40), new T.MeshStandardMaterial({ color: 0x4a3a36, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(fx, terrainHeight(fx, fz - 8) + 0.06, fz - 8);
  floor.receiveShadow = true;
  scene.add(floor);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU;
    const ring = new T.Mesh(new T.BoxGeometry(2.6, 0.12, 0.9), new T.MeshStandardMaterial({ color: 0x2f2420, roughness: 0.9 }));
    ring.position.set(fx + Math.cos(a) * 12.5, terrainHeight(fx + Math.cos(a) * 12.5, fz - 8 + Math.sin(a) * 12.5) + 0.09, fz - 8 + Math.sin(a) * 12.5);
    ring.rotation.y = -a;
    scene.add(ring);
  }

  /* 깃발 */
  const flagGeo = new T.PlaneGeometry(2.2, 4.2, 6, 8);
  const fp = flagGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setX(i, fp.getX(i) + Math.sin(fp.getY(i) * 1.4) * 0.28);
  const flagMat = new T.MeshStandardMaterial({ color: 0x8a1f18, side: T.DoubleSide, roughness: 0.85, emissive: 0x2a0503 });
  for (const sx of [-1, 1]) {
    const flag = new T.Mesh(flagGeo, flagMat);
    flag.position.set(fx + sx * 30 + 1.6, fy + 12.4, fz + 6);
    scene.add(flag);
  }

  /* 아레나 바닥 용암 웅덩이 */
  const lavaGeo = new T.CircleGeometry(3.4, 18);
  const lavaMat = new T.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.95 });
  lavaMats.push(lavaMat);
  [[-10, -178], [13, -184], [-6, -191]].forEach(([lx, lz]) => {
    const y = terrainHeight(lx, lz);
    const m = new T.Mesh(lavaGeo, lavaMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(lx, y + 0.07, lz);
    scene.add(m);
    addFlame(lx, y + 1.0, lz, 2.2, 0xff7a26);
    const light = new T.PointLight(0xff5a12, 700, 30, 2);
    light.position.set(lx, y + 2.2, lz);
    scene.add(light);
  });
}

/* ---------- 횃불 · 용암 · 불씨 ---------- */
function addFlame(x, y, z, scale, color) {
  const mat = new T.SpriteMaterial({ map: GLOW_TEX, color: color || 0xffa347, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.95 });
  const sp = new T.Sprite(mat);
  sp.position.set(x, y, z);
  sp.scale.setScalar(scale);
  scene.add(sp);
  flames.push({ sp, base: y, phase: Math.random() * TAU, scale });
  return sp;
}

function buildTorches() {
  const geos = [];
  const spots = [];
  for (let i = 8; i < PATH_LEN - 10; i += 24) {
    const p = PATH_SAMPLES[i], p2 = PATH_SAMPLES[i + 1];
    const tx = p2.x - p.x, tz = p2.z - p.z, l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    const side = (i / 24) % 2 === 0 ? 1 : -1;
    const x = p.x + nx * 4.6 * side, z = p.z + nz * 4.6 * side;
    const y = terrainHeight(x, z);
    spots.push([x, y, z]);
  }
  spots.forEach(([x, y, z]) => {
    const g = paintGeo(new T.CylinderGeometry(0.09, 0.13, 2.5, 5), 0x4a3520, 0.05);
    xform(g, [x, y + 1.25, z]); geos.push(g);
    const b = paintGeo(new T.CylinderGeometry(0.28, 0.16, 0.42, 6), 0x2e2418, 0.05);
    xform(b, [x, y + 2.5, z]); geos.push(b);
    addFlame(x, y + 2.72, z, 0.62 + Math.random() * 0.22, 0xff9a3c);
  });
  const mesh = new T.Mesh(mergeGeos(geos), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  mesh.castShadow = true;
  scene.add(mesh);

  /* 요새 성화대 불꽃 */
  const fx = 2, fz = -176;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.4;
    const bx = fx + Math.cos(a) * 13, bz = fz - 8 + Math.sin(a) * 13;
    addFlame(bx, terrainHeight(fx, fz - 8) + 3.1, bz, 1.9, 0xff7a2e);
  }
  /* 요새 아레나 조명 */
  const ax = 2, az = -184;
  for (let i = 0; i < 4; i++) {
    const pl = new T.PointLight(i % 2 ? 0xff8a40 : 0xffb070, 700, 40, 2);
    pl.position.set(ax + Math.cos(i / 4 * TAU) * 10, terrainHeight(ax, az) + 5.5, az + Math.sin(i / 4 * TAU) * 10);
    scene.add(pl);
  }
  const fill = new T.PointLight(0xffa060, 1400, 80, 1.6);
  fill.position.set(ax, terrainHeight(ax, az) + 16, az + 4);
  scene.add(fill);
  /* 횃불 조명 (가까운 곳 몇 개만) */
  for (let i = 0; i < 4; i++) {
    const l = new T.PointLight(0xffa040, 260, 22, 2);
    scene.add(l);
    pointLights.push({ light: l, idx: Math.floor(i * spots.length / 4) });
  }
}

function buildLava() {
  const mat = new T.MeshBasicMaterial({ color: 0xff5a1c, transparent: true, opacity: 0.95 });
  lavaMats.push(mat);
  const geo = new T.CircleGeometry(5.4, 20);
  const spots = [[-58, -132, 6], [46, -126, 5], [-22, -158, 7], [70, -166, 4.4], [-88, -150, 5]];
  spots.forEach(([x, z, r]) => {
    const y = terrainHeight(x, z);
    const m = new T.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.08, z);
    m.scale.setScalar(r / 5.4);
    scene.add(m);
    addFlame(x, y + 1.2, z, r * 1.6, 0xff6a20);
    const glow = new T.PointLight(0xff5a12, 600, 30, 2);
    glow.position.set(x, y + 2, z);
    scene.add(glow);
  });
  /* 불씨 파티클 */
  const N = 220;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = wr(-150, 150); pos[i * 3 + 1] = wr(0, 26); pos[i * 3 + 2] = wr(-195, -115);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const pmat = new T.PointsMaterial({ color: 0xff8a3a, size: 0.35, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, map: GLOW_TEX });
  const pts = new T.Points(g, pmat);
  scene.add(pts);
  emberSystems.push({ pts, pos });
}

/* ---------- 폐허 수정 / 상자 (퀘스트 오브젝트는 게임 로직에서 스폰) ---------- */
function buildCrystalDecor() {
  const geos = [];
  const spots = scatterPositions(26, 1, 7);
  spots.forEach(([x, z]) => {
    const y = terrainHeight(x, z);
    for (let i = 0; i < 3; i++) {
      const g = new T.ConeGeometry(0.28, wr(0.8, 1.8), 5);
      paintGeo(g, 0x7a5fd0, 0.1);
      xform(g, [x + wr(-0.4, 0.4), y + 0.4, z + wr(-0.4, 0.4)], [wr(-0.3, 0.3), wr(0, TAU), wr(-0.3, 0.3)]);
      geos.push(g);
    }
  });
  const mesh = new T.Mesh(mergeGeos(geos), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3, emissive: 0x2a1258, emissiveIntensity: 0.8 }));
  scene.add(mesh);
}

/* ---------- 월드 초기화 ---------- */
function initWorld() {
  scene = new T.Scene();
  scene.background = new T.Color(0xbfd7e8);
  scene.fog = new T.Fog(ZONES[0].fog, ZONES[0].fogNear, ZONES[0].fogFar);
  camera = new T.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);

  initSky();
  initLights();
  precomputePathBase();
  SPAWN_BASE = baseHeight(CFG.spawn.x, CFG.spawn.z);
  buildTerrain();
  buildPath();
  buildForest();
  buildRuins();
  buildFortress();
  buildTorches();
  buildLava();
  buildCrystalDecor();

  /* 종족/지역 표식 나무? (생략) */
}

/* ---------- 매 프레임 월드 업데이트 ---------- */
const skyTopCur = new T.Color(ZONES[0].skyTop), skyHorCur = new T.Color(ZONES[0].skyHor);
const fogColorCur = new T.Color(ZONES[0].fog);
let fogNearCur = ZONES[0].fogNear, fogFarCur = ZONES[0].fogFar;
let sunI = ZONES[0].sun, hemiI = ZONES[0].hemi;

function updateWorld(dt, t, playerPos) {
  /* 하늘/안개 지역 전환 */
  const zn = zoneAt(playerPos.x, playerPos.z);
  const tz = ZONES[zn];
  const k = 1 - Math.pow(0.00001, dt);
  skyTopCur.lerp(new T.Color(tz.skyTop), k);
  skyHorCur.lerp(new T.Color(tz.skyHor), k);
  fogColorCur.lerp(new T.Color(tz.fog), k);
  fogNearCur = lerp(fogNearCur, tz.fogNear, k);
  fogFarCur = lerp(fogFarCur, tz.fogFar, k);
  skyMat.uniforms.top.value.copy(skyTopCur);
  skyMat.uniforms.bottom.value.copy(skyHorCur);
  scene.fog.color.copy(fogColorCur);
  scene.fog.near = fogNearCur; scene.fog.far = fogFarCur;
  if (Math.abs(skyTopCur.getHex() - tz.skyTop) < 0x050505) skyTopCur.setHex(tz.skyTop);
  scene.background.copy(fogColorCur);
  hemi.intensity = lerp(hemi.intensity, tz.hemi, k);
  sun.intensity = lerp(sun.intensity, tz.sun, k);
  ambLight.color.lerp(new T.Color(tz.ambient), k);
  ambLight.intensity = lerp(ambLight.intensity, tz.amb || 0.3, k);
  renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, tz.exp || 1.06, k);

  /* 태양/그림자 플레이어 추적 */
  sun.position.set(playerPos.x + 46, 86, playerPos.z + 38);
  sun.target.position.set(playerPos.x, 0, playerPos.z);
  sun.target.updateMatrixWorld();

  /* 불꽃 흔들림 */
  for (const f of flames) {
    const s = f.scale * (0.9 + Math.sin(t * 7 + f.phase) * 0.1 + Math.sin(t * 13.3 + f.phase * 2) * 0.05);
    f.sp.scale.setScalar(s);
    f.sp.position.y = f.base + Math.sin(t * 5 + f.phase) * 0.06;
    f.sp.material.opacity = 0.8 + Math.sin(t * 9 + f.phase) * 0.15;
  }
  /* 횃불 조명 위치 갱신 */
  for (const pl of pointLights) {
    const p = PATH_SAMPLES[Math.min(PATH_SAMPLES.length - 1, pl.idx * 24 + 8)];
    pl.light.position.set(p.x, terrainHeight(p.x, p.z) + 3, p.z);
  }
  /* 용암 맥동 */
  const pulse = 0.85 + Math.sin(t * 2.2) * 0.15;
  lavaMats.forEach(m => { m.opacity = 0.82 + pulse * 0.14; m.color.setHSL(0.045 + Math.sin(t * 0.6) * 0.008, 1, 0.5 + pulse * 0.06); });
  /* 불씨 */
  for (const es of emberSystems) {
    const a = es.pos;
    for (let i = 0; i < a.length / 3; i++) {
      a[i * 3 + 1] += dt * (1.2 + (i % 5) * 0.3);
      a[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.6;
      if (a[i * 3 + 1] > 28) { a[i * 3 + 1] = 0; a[i * 3] = wr(-150, 150); a[i * 3 + 2] = wr(-195, -115); }
    }
    es.pts.geometry.attributes.position.needsUpdate = true;
  }
  skyMesh.position.set(camera.position.x, 0, camera.position.z);

  /* 카메라 흔들림 */
  if (camShake > 0) {
    camShake = Math.max(0, camShake - dt * 2.6);
    camera.position.x += (Math.random() - 0.5) * camShake * 0.5;
    camera.position.y += (Math.random() - 0.5) * camShake * 0.5;
  }
}
