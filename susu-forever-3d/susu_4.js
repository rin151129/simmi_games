/* ============================================================
   Part 4 · 전투 · 스킬 · 몬스터 · 퀘스트 · 전리품
   ============================================================ */

let player = null;
const mobs = [];
const effects = [];
const projectiles = [];
const pickups = [];
const traps = [];
let target = null;          // 조준 중인 몬스터
let gameTime = 0;
const skillCd = {};
const buffs = [];

const ATK_MIN = 0.88, ATK_MAX = 1.12;
let effectDt = 0.016;   /* 이펙트 갱신에 쓰는 실제 프레임 간격(저프레임 기기에서도 속도 일정) */

/* ================= 이펙트 ================= */
function addEffect(obj, dur, update, onEnd) {
  scene.add(obj);
  const e = { obj, t: 0, dur, update, onEnd };
  effects.push(e);
  return e;
}
function glowSprite(pos, color, size, dur, rise) {
  const mat = new T.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false });
  const sp = new T.Sprite(mat);
  sp.position.copy(pos);
  sp.scale.setScalar(size);
  const y0 = pos.y;
  return addEffect(sp, dur, (e, p) => {
    sp.scale.setScalar(size * (0.55 + p * 0.9));
    sp.material.opacity = Math.pow(1 - p, 1.6);
    if (rise) sp.position.y = y0 + rise * p;
  });
}
function shockwave(pos, color, r0, r1, dur, thick) {
  const geo = new T.RingGeometry(0.85, 1, 48);
  const mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false });
  const m = new T.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos.x, terrainHeight(pos.x, pos.z) + 0.12, pos.z);
  addEffect(m, dur, (e, p) => {
    const r = lerp(r0, r1, p);
    m.scale.set(r, r, r);
    mat.opacity = (1 - p) * 0.85;
    m.position.y = terrainHeight(pos.x, pos.z) + 0.12;
  });
}
function runeCircle(pos, kind, color, dur, scale) {
  const mat = new T.MeshBasicMaterial({ map: RUNE_TEX[kind] || RUNE_TEX.arcane, color, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  const y = terrainHeight(pos.x, pos.z) + 0.1;
  m.position.set(pos.x, y, pos.z);
  m.scale.setScalar(scale);
  addEffect(m, dur, (e, p) => {
    m.rotation.z += 0.02;
    mat.opacity = (1 - p) * 0.9;
    m.scale.setScalar(scale * (0.85 + p * 0.3));
  });
  return m;
}
function burstParticles(pos, color, count, spread, size) {
  const N = count;
  const ps = new Float32Array(N * 3);
  const vel = [];
  for (let i = 0; i < N; i++) {
    ps[i * 3] = pos.x; ps[i * 3 + 1] = pos.y; ps[i * 3 + 2] = pos.z;
    const a = Math.random() * TAU, e = Math.random() * Math.PI - Math.PI / 2;
    const sp = rnd(0.3, 1) * spread;
    vel.push([Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp + 1.5, Math.sin(a) * Math.cos(e) * sp]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(ps, 3));
  const pmat = new T.PointsMaterial({ color, size: size || 0.22, map: GLOW_TEX, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false });
  const pts = new T.Points(g, pmat);
  addEffect(pts, 0.85, (e, p) => {
    const arr = pts.geometry.attributes.position.array;
    for (let i = 0; i < N; i++) {
      arr[i * 3] += vel[i][0] * effectDt;
      arr[i * 3 + 1] += vel[i][1] * effectDt;
      arr[i * 3 + 2] += vel[i][2] * effectDt;
      vel[i][1] -= 0.05;
    }
    pts.geometry.attributes.position.needsUpdate = true;
    pmat.opacity = 1 - p;
  });
}
/* 눈에 확 띄는 3D 검기 아크 — 밝은 심 + 색 기운 + 넓은 잔상 3겹 */
function slashArc(pos, angle, color, range, opts) {
  opts = opts || {};
  const dur = opts.dur || 0.32;
  const span = Math.PI * (opts.span || 0.55);
  const tilt = opts.tilt === undefined ? 0.10 : opts.tilt;   /* 세로 반원(카메라 정면) */
  const grp = new T.Group();
  const off = opts.offset === undefined ? 0.45 : opts.offset;
  grp.position.set(pos.x + Math.sin(angle) * off, pos.y + (opts.h === undefined ? 1.05 : opts.h), pos.z + Math.cos(angle) * off);
  grp.rotation.y = angle;
  const layers = [
    { r: range, tube: 0.045, col: 0xffffff, op: 1.0 },
    { r: range, tube: 0.12, col: color, op: 0.85 },
    { r: range, tube: 0.27, col: color, op: 0.34 }
  ];
  const meshes = layers.map(L => {
    const m = new T.Mesh(
      new T.TorusGeometry(L.r, L.tube, 5, 40, span),
      new T.MeshBasicMaterial({ color: L.col, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })
    );
    m.rotation.x = tilt;
    m.userData.op = L.op;
    grp.add(m);
    return m;
  });
  scene.add(grp);
  const s0 = opts.scale0 || 0.55;
  grp.scale.setScalar(s0);
  addEffect(grp, dur, (e, p) => {
    grp.scale.setScalar(s0 * (1 + p * 0.55));
    const sweep = (opts.sweep0 === undefined ? -0.75 : opts.sweep0) + p * (opts.sweep || 1.25);
    const fade = p < 0.12 ? p / 0.12 : Math.pow(1 - p, 1.25);
    meshes.forEach(m => { m.rotation.z = sweep; m.material.opacity = fade * m.userData.op; });
    grp.position.y += 0.004;
  });
}

/* 명중 스파크 */
function hitSpark(pos, color, big) {
  const c = color || 0xfff0c0;
  glowSprite(pos, c, big ? 3.4 : 2.2, 0.3, 0.2);
  burstParticles(pos, c, big ? 22 : 12, big ? 6.5 : 3.8, big ? 0.26 : 0.16);
  shockwave(pos, c, 0.2, big ? 2.8 : 1.6, 0.32);
}

/* 손끝 마법진 + 발광 (마법사 시전 포즈) */
function castGlow(color, kind, h) {
  if (!player) return;
  const p = new T.Vector3(
    player.pos.x + Math.sin(player.yaw) * 0.72,
    player.pos.y + (h === undefined ? 1.35 : h),
    player.pos.z + Math.cos(player.yaw) * 0.72
  );
  glowSprite(p, color, 2.8, 0.36, 0.3);
  const mat = new T.MeshBasicMaterial({ map: RUNE_TEX[kind || 'arcane'], color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const m = new T.Mesh(new T.PlaneGeometry(2.0, 2.0), mat);
  m.position.copy(p);
  if (typeof camera !== 'undefined' && camera) m.lookAt(camera.position);
  m.scale.setScalar(0.35);
  addEffect(m, 0.34, (e, prog) => {
    m.scale.setScalar(0.35 + prog * 0.75);
    m.rotation.z += 0.14;
    mat.opacity = (1 - prog) * 0.95;
  });
}

/* 활시위 당기는 빛 (사냥꾼) */
function bowDrawFx(color) {
  if (!player) return;
  const p = new T.Vector3(
    player.pos.x + Math.sin(player.yaw) * 0.6,
    player.pos.y + 1.25,
    player.pos.z + Math.cos(player.yaw) * 0.6
  );
  const mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false });
  const bar = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.15, 5), mat);
  bar.position.copy(p);
  bar.rotation.z = Math.PI / 2;
  bar.scale.x = 1.4;
  addEffect(bar, 0.26, (e, prog) => {
    bar.scale.set(1.4 * (1 - prog * 0.8), 1, 1);
    mat.opacity = (1 - prog) * 0.95;
  });
  glowSprite(p, color, 1.7, 0.24, 0.1);
}

function projectile(opt) {
  const kind = opt.kind || 'orb';
  const color = opt.color;
  const size = opt.size || 0.16;
  const holder = new T.Group();
  holder.position.copy(opt.from);
  if (kind === 'arrow') {
    const shaftMat = new T.MeshBasicMaterial({ color: opt.shaftColor || 0xeaffb8 });
    const shaft = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 1.15, 5), shaftMat);
    shaft.rotation.x = Math.PI / 2;
    holder.add(shaft);
    const head = new T.Mesh(new T.ConeGeometry(0.11, 0.3, 6), new T.MeshBasicMaterial({ color: 0xffffff }));
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.68;
    holder.add(head);
    const fletch = new T.Mesh(new T.ConeGeometry(0.12, 0.3, 4), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: T.AdditiveBlending }));
    fletch.rotation.x = -Math.PI / 2;
    fletch.position.z = -0.6;
    holder.add(fletch);
    const aGlow = new T.Sprite(new T.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
    aGlow.scale.setScalar(size * 9);
    holder.add(aGlow);
  } else {
    const core = new T.Mesh(new T.SphereGeometry(size, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
    holder.add(core);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(size * 16);
    holder.add(glow);
  }
  scene.add(holder);
  let t = 0;
  const speed = opt.speed || 26;
  const p = { mesh: holder, alive: true, onArrive: opt.onArrive, target: opt.target, color, trailT: 0 };
  projectiles.push(p);
  const fwd = new T.Vector3(0, 0, 1);
  addEffect(holder, 4.0, (e) => {
    const step = effectDt || 0.016;
    t += step;
    p.trailT += step;
    let dest;
    if (opt.target && opt.target.alive) dest = new T.Vector3(opt.target.pos.x, opt.target.pos.y + 0.9, opt.target.pos.z);
    else dest = opt.to.clone();
    const dir = dest.clone().sub(holder.position);
    const dist = dir.length();
    if (dist < 0.45) {
      p.alive = false;
      if (opt.onArrive) opt.onArrive(dest);
      e.t = e.dur;
      scene.remove(holder);
      return;
    }
    dir.normalize();
    holder.position.addScaledVector(dir, speed * step);
    holder.quaternion.setFromUnitVectors(fwd, dir);
    /* 꼬리 궤적 */
    if (p.trailT > (kind === 'arrow' ? 0.014 : 0.022)) {
      p.trailT = 0;
      const tail = new T.Sprite(new T.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, opacity: kind === 'arrow' ? 0.75 : 0.5, blending: T.AdditiveBlending, depthWrite: false }));
      tail.scale.setScalar(size * (kind === 'arrow' ? 7 : 8));
      tail.position.copy(holder.position);
      const tl = kind === 'arrow' ? 0.28 : 0.3;
      addEffect(tail, tl, (ee, pp) => { tail.material.opacity = (1 - pp) * (kind === 'arrow' ? 0.75 : 0.5); tail.scale.multiplyScalar(0.985); });
    }
  }, () => { p.alive = false; });
  return p;
}
function explosion(pos, color, big) {
  glowSprite(pos, color, big ? 7 : 4.2, 0.45, 0.6);
  burstParticles(pos, color, big ? 42 : 22, big ? 9 : 5.5, big ? 0.42 : 0.24);
  shockwave(pos, color, 0.6, big ? 7 : 4, 0.5, 0.5);
  if (big) camShake = Math.max(camShake, 0.85);
}

/* ================= 플레이어 ================= */
function createPlayer() {
  const cls = state.cls;
  const actor = spawnSprite(cls + '_back', { height: 2.05 });
  actor.pos.set(CFG.spawn.x, 0, CFG.spawn.z);
  actor.pos.y = terrainHeight(actor.pos.x, actor.pos.z);
  actor.attackDur = 0.45;
  scene.add(actor.group);
  player = {
    actor, pos: actor.pos, yaw: Math.PI, vy: 0, grounded: true,
    atkCd: 0, atkAnimT: 0, castT: 0, potionCd: 0, gcd: 0,
    dead: false, reviveT: 0, lastHurtT: 99, sprint: 0, chargeT: 0, chargeTo: null,
    lastZone: -1, dustT: 0
  };
  applyPlayerAura(actor);
  actor.group.position.y = terrainHeight(player.pos.x, player.pos.z);
  return player;
}

function playerDamage(mult, crit) {
  let dmg = state.atk * rnd(ATK_MIN, ATK_MAX) * (mult || 1);
  const isCrit = crit !== undefined ? crit : Math.random() < state.crit;
  if (isCrit) dmg *= 1.8;
  if (hasBuff('shout')) dmg *= 1.25;
  return { dmg: Math.max(1, Math.round(dmg)), crit: isCrit };
}

function popupDamage(worldPos, amount, kind) {
  if (typeof floatText === 'function') floatText(worldPos, amount, kind);
}

function hasBuff(id) { return buffs.some(b => b.id === id && b.t > 0); }
function addBuff(id, name, icon, dur, color) {
  const ex = buffs.find(b => b.id === id);
  if (ex) { ex.t = dur; ex.max = dur; return; }
  buffs.push({ id, name, icon, t: dur, max: dur, color: color || '#ffd76a' });
  renderBuffs();
}

function damageMob(mob, amount, crit, silent) {
  if (!mob || !mob.alive) return;
  mob.hp -= amount;
  mob.aggro = true;
  mob.actor.flash();
  mob.actor.hitReact();
  mob.lastHitT = 0;
  if (!silent) {
    popupDamage(new T.Vector3(mob.pos.x + rnd(-0.2, 0.2), mob.pos.y + mob.actor.height * 0.75, mob.pos.z), amount, crit ? 'crit' : 'mob');
    hitSpark(new T.Vector3(mob.pos.x, mob.pos.y + mob.actor.height * 0.55, mob.pos.z), crit ? 0xffd050 : 0xfff0c0, crit);
  }
  if (mob.hp <= 0) killMob(mob);
}
function damagePlayer(amount) {
  if (!player || player.dead) return;
  const red = state.def / (state.def + 70);
  const dmg = Math.max(1, Math.round(amount * (1 - red) * rnd(0.9, 1.1)));
  state.hp -= dmg;
  player.lastHurtT = 0;
  camShake = Math.max(camShake, 0.18);
  popupDamage(new T.Vector3(player.pos.x, player.pos.y + 2.2, player.pos.z), dmg, 'player');
  if (state.hp <= 0) { state.hp = 0; playerDied(); }
  updateHUD();
}

function playerDied() {
  player.dead = true;
  player.actor.setState('idle');
  player.actor.setOpacity(0.5);
  $('deathOverlay').classList.remove('hidden');
  state.dead = true;
}
function revivePlayer() {
  const zn = zoneAt(player.pos.x, player.pos.z);
  let rx = CFG.spawn.x, rz = CFG.spawn.z;
  if (zn === 1) { rx = -20; rz = -70; }
  if (zn === 2) { rx = 4; rz = -150; }
  player.pos.set(rx, terrainHeight(rx, rz), rz);
  state.hp = Math.round(state.maxHp * 0.6);
  state.mp = Math.round(state.maxMp * 0.6);
  player.dead = false; state.dead = false;
  player.actor.setOpacity(1);
  $('deathOverlay').classList.add('hidden');
  glowSprite(new T.Vector3(rx, terrainHeight(rx, rz) + 1, rz), 0x9fd8ff, 5, 0.8, 1.5);
  updateHUD(); saveGame();
}

/* ================= 전투 기본 ================= */
function attackRange() { return state.cls === 'warrior' ? 3.0 : 26; }

function basicAttack() {
  if (!player || player.dead) return;
  if (player.atkCd > 0) return;
  if (!target || !target.alive) target = nearestMob(attackRange() + 4);
  if (!target) { toast('대상이 없습니다. 몬스터를 클릭하거나 Tab을 누르세요.', 'warn'); return; }
  const dist = player.pos.distanceTo(target.pos);
  if (dist > attackRange()) { toast('너무 멀리 있습니다.', 'warn'); return; }
  player.atkCd = state.cls === 'warrior' ? 1.15 : 1.35;
  player.atkAnimT = 0.45;
  player.actor.attackDur = 0.45;
  player.actor.setState('attack');
  const { dmg, crit } = playerDamage(1);
  const ang = Math.atan2(target.pos.x - player.pos.x, target.pos.z - player.pos.z);
  player.yaw = ang;

  if (state.cls === 'warrior') {
    /* 검을 크게 휘두르는 3D 검기 아크 — 두 번 겹쳐 휘두름 */
    slashArc(player.pos, ang, 0xff7a18, 1.15, { span: 0.66, dur: 0.28, h: 1.08, offset: 0.62, scale0: 0.85, sweep0: -0.95, sweep: 1.55 });
    setTimeout(() => {
      if (player) slashArc(player.pos, ang - 0.18, 0xffc86a, 1.0, { span: 0.46, dur: 0.22, h: 1.22, offset: 0.75, scale0: 0.85, sweep0: 0.95, sweep: -1.35 });
    }, 90);
    const atkTarget = target;
    setTimeout(() => { if (atkTarget && atkTarget.alive) damageMob(atkTarget, dmg, crit); }, 140);
  } else if (state.cls === 'mage') {
    /* 지팡이 시전: 손끝 마법진이 번쩍인 뒤 마법 탄환이 날아간다 */
    const col = 0x9fd8ff;
    const atkTarget = target;
    castGlow(col, 'frost');
    const from = new T.Vector3(player.pos.x, player.pos.y + 1.25, player.pos.z);
    setTimeout(() => {
      projectile({
        from, target: atkTarget, color: col, size: 0.15, speed: 34, kind: 'orb',
        onArrive: (p) => {
          if (atkTarget && atkTarget.alive) damageMob(atkTarget, dmg, crit);
          hitSpark(p, col);
        }
      });
    }, 110);
  } else {
    /* 활을 당겨 실제 화살이 몹까지 날아간다 */
    const col = 0xd8f0a0;
    const atkTarget = target;
    bowDrawFx(col);
    const from = new T.Vector3(player.pos.x, player.pos.y + 1.25, player.pos.z);
    setTimeout(() => {
      projectile({
        from, target: atkTarget, color: col, size: 0.11, speed: 40, kind: 'arrow',
        onArrive: (p) => {
          if (atkTarget && atkTarget.alive) damageMob(atkTarget, dmg, crit);
          hitSpark(p, 0xf0ffc0);
        }
      });
    }, 110);
  }
  updateHUD();
}

function nearestMob(range) {
  let best = null, bd = range || 999;
  for (const m of mobs) {
    if (!m.alive) continue;
    const d = player.pos.distanceTo(m.pos);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

let targetRing = null;
function selectTarget(mob) {
  target = mob;
  if (!targetRing) {
    targetRing = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.MeshBasicMaterial({ map: RING_TEX, color: 0xff5a3a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
    targetRing.rotation.x = -Math.PI / 2;
    scene.add(targetRing);
  }
  targetRing.visible = !!mob;
  if (mob) {
    targetRing.scale.setScalar(clamp(mob.actor.width * 0.55, 0.7, 3.2));
    $('targetFrame').classList.remove('hidden');
    updateTargetFrame();
  } else {
    $('targetFrame').classList.add('hidden');
  }
}

/* ================= 스킬 ================= */
function castSkill(idx) {
  if (!player || player.dead) return;
  const C = CLASSES[state.cls];
  const sk = C.skills[idx];
  if (!sk) return;
  const cd = skillCd[sk.id] || 0;
  if (cd > 0) { toast(sk.name + ' 쿨다운 ' + cd.toFixed(1) + '초', 'warn'); return; }
  if (state.mp < sk.mana) { toast('마나가 부족합니다.', 'warn'); return; }
  let tgt = target;
  if (!tgt || !tgt.alive) tgt = nearestMob(sk.range + 3);
  const dist = tgt ? player.pos.distanceTo(tgt.pos) : 999;

  state.mp -= sk.mana;
  skillCd[sk.id] = sk.cd;
  player.actor.setState('attack');
  player.atkAnimT = 0.45;
  if (tgt) player.yaw = Math.atan2(tgt.pos.x - player.pos.x, tgt.pos.z - player.pos.z);

  const impl = SKILL_IMPL[sk.id];
  if (impl) impl(sk, tgt, dist);
  updateHUD();
}

const SKILL_IMPL = {
  /* ---------------- 전사 ---------------- */
  whirl(sk) {
    const c = new T.Vector3(player.pos.x, player.pos.y + 1.1, player.pos.z);
    runeCircle(player.pos, 'holy', 0xffb060, 0.6, 9);
    shockwave(player.pos, 0xffb060, 0.5, 5.4, 0.55);
    slashArc(player.pos, 0, 0xff9a30, 3.0, { span: 1.35, dur: 0.42, scale0: 0.5, tilt: Math.PI * 0.5, offset: 0 });
    setTimeout(() => slashArc(player.pos, Math.PI * 0.8, 0xff9a30, 3.0, { span: 1.35, dur: 0.36, scale0: 0.5, tilt: Math.PI * 0.5, offset: 0 }), 130);
    setTimeout(() => slashArc(player.pos, Math.PI * 1.5, 0xffe08a, 2.4, { span: 1.15, dur: 0.3, scale0: 0.45, tilt: Math.PI * 0.5, offset: 0 }), 240);
    camShake = Math.max(camShake, 0.35);
    for (const m of mobs) {
      if (!m.alive) continue;
      if (player.pos.distanceTo(m.pos) <= 5.2) {
        const { dmg, crit } = playerDamage(1.65);
        damageMob(m, dmg, crit);
      }
    }
    burstParticles(c, 0xffb060, 18, 6, 0.26);
  },
  charge(sk, tgt, dist) {
    if (!tgt || dist > 15) { toast('돌진할 대상이 없습니다.', 'warn'); return; }
    const dir = tgt.pos.clone().sub(player.pos).setY(0).normalize();
    const dest = tgt.pos.clone().addScaledVector(dir, -2.2);
    player.chargeT = 0.24;
    player.chargeTo = dest;
    player.chargeTarget = tgt;
    runeCircle(player.pos, 'holy', 0xff8a3a, 0.5, 4);
    setTimeout(() => {
      if (!player || !tgt.alive) return;
      const { dmg, crit } = playerDamage(2.15);
      damageMob(tgt, dmg, crit);
      tgt.stun = 1.3;
      shockwave(tgt.pos, 0xff9a4a, 0.4, 3.2, 0.4);
      burstParticles(new T.Vector3(tgt.pos.x, tgt.pos.y + 1, tgt.pos.z), 0xffb060, 16, 5, 0.24);
      camShake = Math.max(camShake, 0.4);
    }, 250);
  },
  shout(sk) {
    addBuff('shout', '전투의 함성', '⚔', 12, '#ff9a5a');
    runeCircle(player.pos, 'holy', 0xff8a3a, 1.1, 12);
    shockwave(player.pos, 0xff8a3a, 0.6, 9, 0.8);
    glowSprite(new T.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z), 0xffb060, 5, 0.7, 1.2);
    camShake = Math.max(camShake, 0.3);
    for (const m of mobs) {
      if (!m.alive) continue;
      if (player.pos.distanceTo(m.pos) <= 9.5) {
        const { dmg, crit } = playerDamage(0.8);
        damageMob(m, dmg, crit);
      }
    }
    toast('전투의 함성! 공격력이 12초간 상승합니다.', 'good');
  },

  /* ---------------- 마법사 ---------------- */
  fireball(sk, tgt, dist) {
    if (!tgt || dist > 30) { toast('대상이 없습니다.', 'warn'); return; }
    runeCircle(player.pos, 'fire', 0xff7a2a, 0.5, 4);
    castGlow(0xff9a3a, 'fire');
    const from = new T.Vector3(player.pos.x, player.pos.y + 1.3, player.pos.z);
    projectile({
      from, target: tgt, color: 0xff7a2a, size: 0.24, speed: 30, kind: 'orb',
      onArrive: (pos) => {
        explosion(pos, 0xff6a20, false);
        for (const m of mobs) {
          if (!m.alive) continue;
          if (m.pos.distanceTo(tgt.pos) <= 4.2) {
            const { dmg, crit } = playerDamage(2.4 * (m === tgt ? 1 : 0.7));
            damageMob(m, dmg, crit);
          }
        }
      }
    });
  },
  frost(sk, tgt, dist) {
    if (!tgt || dist > 30) { toast('대상이 없습니다.', 'warn'); return; }
    castGlow(0x9fe4ff, 'frost');
    const from = new T.Vector3(player.pos.x, player.pos.y + 1.3, player.pos.z);
    projectile({
      from, target: tgt, color: 0x7fd0ff, size: 0.18, speed: 36, kind: 'orb',
      onArrive: (pos) => {
        glowSprite(pos, 0x9fe4ff, 3, 0.4, 0.3);
        burstParticles(pos, 0xa8e8ff, 16, 4, 0.2);
        for (const m of mobs) {
          if (!m.alive) continue;
          if (m.pos.distanceTo(tgt.pos) <= 2.4) {
            const { dmg, crit } = playerDamage(1.75);
            damageMob(m, dmg, crit);
            m.slowT = 3.0; m.slowMul = 0.45;
          }
        }
      }
    });
  },
  meteor(sk, tgt, dist) {
    const dest = tgt ? tgt.pos.clone() : new T.Vector3(player.pos.x, 0, player.pos.z - 6);
    if (!tgt || dist > 28) { toast('대상이 없습니다.', 'warn'); return; }
    const rune = runeCircle(dest, 'fire', 0xffae4a, 1.25, 13);
    const mark = glowSprite(new T.Vector3(dest.x, terrainHeight(dest.x, dest.z) + 0.2, dest.z), 0xff7a20, 3, 1.2, 0.2);
    setTimeout(() => {
      const start = new T.Vector3(dest.x + rnd(-4, 4), dest.y + 26, dest.z + rnd(-4, 4));
      const rock = new T.Mesh(new T.IcosahedronGeometry(0.62, 0), std(0x5a2a18, 0.8, 0.1, 0xff5a10, 0.9));
      rock.position.copy(start);
      const glow = new T.Sprite(new T.SpriteMaterial({ map: GLOW_TEX, color: 0xff8a30, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false }));
      glow.scale.setScalar(7); rock.add(glow);
      addEffect(rock, 0.62, (e, p) => {
        rock.position.lerpVectors(start, new T.Vector3(dest.x, terrainHeight(dest.x, dest.z) + 0.4, dest.z), Math.pow(p, 1.5));
        rock.rotation.x += 0.2; rock.rotation.z += 0.14;
        if (p > 0.95) {
          explosion(new T.Vector3(dest.x, terrainHeight(dest.x, dest.z) + 0.6, dest.z), 0xff7a20, true);
          for (const m of mobs) {
            if (!m.alive) continue;
            if (Math.hypot(m.pos.x - dest.x, m.pos.z - dest.z) <= 7) {
              const { dmg, crit } = playerDamage(3.8);
              damageMob(m, dmg, crit);
            }
          }
        }
      });
    }, 900);
  },

  /* ---------------- 사냥꾼 ---------------- */
  multi(sk, tgt, dist) {
    if (!tgt || dist > 32) { toast('대상이 없습니다.', 'warn'); return; }
    bowDrawFx(0xd8f0a0);
    const atkTarget = tgt;
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        if (!player || player.dead) return;
        const from = new T.Vector3(player.pos.x, player.pos.y + 1.3, player.pos.z);
        projectile({
          from, target: atkTarget, color: 0xd8f0a0, size: 0.09, speed: 44, kind: 'arrow',
          onArrive: (pos) => {
            if (atkTarget && atkTarget.alive) {
              const { dmg, crit } = playerDamage(1.05);
              damageMob(atkTarget, dmg, crit);
            }
            hitSpark(pos, 0xe8ffb0);
          }
        });
      }, i * 110);
    }
    slashArc(player.pos, player.yaw, 0xd8f0a0, 1.4, { span: 0.7, dur: 0.22, scale0: 0.5, h: 1.1 });
  },
  trap(sk, tgt) {
    const pos = new T.Vector3(player.pos.x, 0, player.pos.z);
    const m = new T.Mesh(new T.RingGeometry(0.9, 1.25, 20), new T.MeshBasicMaterial({ color: 0x9ad06a, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, terrainHeight(pos.x, pos.z) + 0.08, pos.z);
    scene.add(m);
    const trap = { pos, mesh: m, t: 14, armed: true };
    traps.push(trap);
    /* 즉시 발동(대상이 가까우면) */
    if (tgt && player.pos.distanceTo(tgt.pos) < 7) {
      setTimeout(() => triggerTrap(trap), 250);
    }
    toast('가시 덫을 설치했습니다.', 'good');
  },
  volley(sk, tgt, dist) {
    if (!tgt || dist > 34) { toast('대상이 없습니다.', 'warn'); return; }
    const dest = tgt.pos.clone();
    runeCircle(dest, 'holy', 0xa8e070, 3.4, 12);
    let ticks = 0;
    const iv = setInterval(() => {
      if (!player || player.dead || ticks++ > 7) { clearInterval(iv); return; }
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * TAU, r = Math.random() * 6;
        const tx = dest.x + Math.cos(a) * r, tz = dest.z + Math.sin(a) * r;
        const arrow = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.7, 4), new T.MeshBasicMaterial({ color: 0xcfe8a0 }));
        arrow.position.set(tx, terrainHeight(tx, tz) + 10, tz);
        arrow.rotation.x = Math.PI / 2;
        addEffect(arrow, 0.3, (e, p) => { arrow.position.y = terrainHeight(tx, tz) + 10 * (1 - p); });
      }
      for (const m of mobs) {
        if (!m.alive) continue;
        if (m.pos.distanceTo(dest) <= 6.5) {
          const { dmg } = playerDamage(0.5);
          damageMob(m, dmg, false, true);
          if (Math.random() < 0.3) popupDamage(new T.Vector3(m.pos.x, m.pos.y + 1.5, m.pos.z), dmg, 'mob');
        }
      }
      shockwave(dest, 0x9ad06a, 0.3, 2.2, 0.25);
    }, 480);
  }
};

function triggerTrap(trap) {
  if (!trap.armed) return;
  trap.armed = false;
  shockwave(trap.pos, 0x9ad06a, 0.3, 3.4, 0.45);
  burstParticles(new T.Vector3(trap.pos.x, terrainHeight(trap.pos.x, trap.pos.z) + 0.4, trap.pos.z), 0x9ad06a, 18, 5, 0.22);
  for (const m of mobs) {
    if (!m.alive) continue;
    if (m.pos.distanceTo(trap.pos) < 3.2) {
      const { dmg, crit } = playerDamage(1.5);
      damageMob(m, dmg, crit);
      m.rootT = 2.5;
    }
  }
  scene.remove(trap.mesh);
  trap.t = 0;
}

/* ================= 몬스터 ================= */
const MOB_SPAWNS = [];
function buildSpawnTable() {
  /* 구릉지: 길을 따라 늑대·멧돼지 */
  const wolfSpots = [[-88, 26], [-74, 12], [-52, -18], [-96, 62], [-80, 84], [-60, 46], [-108, 96], [-44, -6], [-118, 120], [-90, 8]];
  wolfSpots.forEach(p => MOB_SPAWNS.push({ type: 'wolf', x: p[0], z: p[1] }));
  [[-110, 70], [-62, 62], [-86, 12], [-124, 108]].forEach(p => MOB_SPAWNS.push({ type: 'boar', x: p[0], z: p[1] }));
  /* 폐허: 해골·원혼 */
  [[-38, -48], [-18, -58], [8, -72], [-56, -74], [24, -92], [40, -108], [-6, -96], [-70, -60], [16, -60], [46, -122]].forEach(p => MOB_SPAWNS.push({ type: 'skeleton', x: p[0], z: p[1] }));
  [[-30, -86], [4, -110], [30, -74], [-52, -100], [12, -128]].forEach(p => MOB_SPAWNS.push({ type: 'wraith', x: p[0], z: p[1] }));
  /* 화산: 정령 */
  [[-40, -132], [34, -136], [-14, -150], [56, -156], [-62, -150], [22, -166]].forEach(p => MOB_SPAWNS.push({ type: 'elemental', x: p[0], z: p[1] }));
  /* 보스 */
  MOB_SPAWNS.push({ type: 'boss', x: 2, z: -184 });
}

function spawnMob(type, x, z) {
  const def = MOB_TYPES[type];
  const kind = type === 'boar' ? 'wolf' : type;
  const actor = spawnSprite(kind, { height: def.kind === 'boss' ? 3.7 : kind === 'wolf' ? 1.55 : kind === 'wraith' ? 2.25 : kind === 'fire' ? 2.35 : 2.0, tint: type === 'boar' ? 0xc79a70 : 0 });
  const y = terrainHeight(x, z);
  actor.pos.set(x, y, z);
  if (type === 'wraith' || type === 'elemental') actor.bob = Math.random() * 6;

  const mob = {
    type, def, actor, pos: actor.pos, home: { x, z },
    hp: def.hp, maxHp: def.hp, lvl: def.lvl, alive: true, state: 'idle',
    wanderT: rnd(0, 3), wanderDir: rnd(0, TAU), attackCd: rnd(0.5, 1.5),
    aggro: false, stun: 0, rootT: 0, slowT: 0, slowMul: 1, lastHitT: 99,
    respawnT: 0, plate: null, deadT: 0, yaw: rnd(0, TAU), ranged: type === 'wraith' || type === 'elemental',
    castCd: rnd(2, 4)
  };
  actor.mesh.userData.mob = mob;
  if (type === 'boss') { actor.group.scale.setScalar(1.0); mob.boss = true; }
  mobs.push(mob);
  createNameplate(mob);
  return mob;
}

function spawnAllMobs() {
  for (const s of MOB_SPAWNS) spawnMob(s.type, s.x, s.z);
}

function killMob(mob) {
  if (!mob.alive) return;
  mob.alive = false;
  mob.deadT = 0;
  mob.hp = 0;
  mob.actor.setState('idle');
  mob.actor.playDeath();
  glowSprite(new T.Vector3(mob.pos.x, mob.pos.y + 0.8, mob.pos.z), mob.def.kind === 'fire' ? 0xff8a3a : 0xc9b8ff, 3.4, 0.7, 0.8);
  burstParticles(new T.Vector3(mob.pos.x, mob.pos.y + 0.9, mob.pos.z), 0xffd8a0, 14, 3.4, 0.2);
  if (target === mob) selectTarget(null);
  state.kills++;
  /* XP */
  const xp = Math.round(mob.def.xp * (1 + (mob.lvl - state.lvl) * 0.05));
  gainXp(Math.max(5, xp));
  creditQuest('kill', mob.type);
  if (mob.type === 'boar') creditQuest('kill', 'wolf');
  /* 전리품 */
  if (Math.random() < mob.def.loot) dropLoot(mob);
  if (mob.def.kind === 'boss') {
    state.bossDead = true;
    setTimeout(() => { $('victory').classList.remove('hidden'); }, 900);
    dropLoot(mob, 'legendary');
    dropLoot(mob, 'epic');
  }
  saveGame();
}

function updateTargetRing(t) {
  if (!targetRing || !targetRing.visible) return;
  if (!target || !target.alive) { targetRing.visible = false; return; }
  targetRing.position.set(target.pos.x, target.pos.y + 0.07, target.pos.z);
  targetRing.material.opacity = 0.55 + Math.sin(t * 4) * 0.25;
  targetRing.rotation.z += 0.01;
}
function updateMobs(dt, t) {
  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i];
    const distP = player ? Math.hypot(player.pos.x - m.pos.x, player.pos.z - m.pos.z) : 999;

    /* 리스폰 */
    if (!m.alive) {
      m.deadT += dt;
      m.actor.setOpacity(Math.max(0, 1 - m.deadT / 0.9));
      m.actor.group.position.y = m.pos.y - m.deadT * 0.35;
      m.plateEl && (m.plateEl.style.display = 'none');
      m.respawnT += dt;
      if (m.respawnT > (m.def.kind === 'boss' ? 9999 : 28) && !m.boss) {
        m.alive = true; m.hp = m.maxHp; m.respawnT = 0; m.deadT = 0;
        m.pos.set(m.home.x, terrainHeight(m.home.x, m.home.z), m.home.z);
        m.actor.group.position.y = m.pos.y;
        m.actor.setOpacity(1);
        m.actor.resetDeath();
        m.aggro = false; m.state = 'idle';
      } else {
        continue;
      }
    }
    m.lastHitT += dt;
    if (m.stun > 0) { m.stun -= dt; m.actor.setState('idle'); continue; }
    if (m.rootT > 0) m.rootT -= dt;
    if (m.slowT > 0) { m.slowT -= dt; if (m.slowT <= 0) m.slowMul = 1; }

    const homeDist = Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z);
    const aggroRange = m.def.aggro;
    const canAggro = !player.dead && distP < aggroRange && homeDist < 26;

    if (m.aggro && (distP > 34 || homeDist > 34 || player.dead)) { m.aggro = false; m.state = 'idle'; }

    if (canAggro || (m.aggro && distP < 34)) {
      m.aggro = true;
      const dx = player.pos.x - m.pos.x, dz = player.pos.z - m.pos.z;
      m.yaw = Math.atan2(dx, dz);
      const reach = m.def.kind === 'boss' ? 4.2 : 2.3;
      if (m.ranged && distP > 7 && distP < 22) {
        /* 원거리 공격 */
        m.castCd -= dt;
        if (m.castCd <= 0) {
          m.castCd = 3.4;
          m.actor.setState('attack');
          const from = new T.Vector3(m.pos.x, m.pos.y + m.actor.height * 0.6, m.pos.z);
          const col = m.type === 'elemental' ? 0xff7a2a : 0x9a6aff;
          projectile({
            from, to: new T.Vector3(player.pos.x, player.pos.y + 1.1, player.pos.z), color: col, size: 0.18, speed: 16,
            onArrive: () => { if (player && !player.dead) damagePlayer(m.def.dmg * 0.85); glowSprite(new T.Vector3(player.pos.x, player.pos.y + 1, player.pos.z), col, 2.4, 0.35, 0.3); }
          });
        }
        m.actor.setState(m.castCd > 3.1 ? 'attack' : 'walk');
        m.pos.x -= dx / (distP || 1) * 0.6 * dt;
        m.pos.z -= dz / (distP || 1) * 0.6 * dt;
        m.pos.y = terrainHeight(m.pos.x, m.pos.z);
        if (m.rootT <= 0) { /* 유지 */ }
      } else if (distP > reach) {
        const sp = m.def.speed * m.slowMul * (m.rootT > 0 ? 0 : 1);
        m.pos.x += (dx / distP) * sp * dt;
        m.pos.z += (dz / distP) * sp * dt;
        m.pos.y = terrainHeight(m.pos.x, m.pos.z);
        m.actor.setState(sp > 3.8 ? 'run' : 'walk');
        /* 몬스터 간 간격 */
      } else {
        m.actor.setState('idle');
        if (m.attackCd > 0) m.attackCd -= dt;
        else {
          m.attackCd = m.def.atkSpeed;
          m.actor.setState('attack');
          m.strikeT = 0.35;
          damagePlayer(m.def.dmg);
          if (m.def.kind === 'boss') {
            shockwave(m.pos, 0xff6a20, 0.5, 6, 0.6);
            burstParticles(new T.Vector3(m.pos.x, m.pos.y + 1, m.pos.z), 0xff8a3a, 20, 5, 0.28);
            camShake = Math.max(camShake, 0.5);
          }
        }
      }
      /* 공격 모션 유지 */
      if (m.strikeT > 0) { m.strikeT -= dt; m.actor.setState('attack'); }
    } else {
      /* 배회 */
      m.wanderT -= dt;
      if (m.wanderT <= 0) {
        m.wanderT = rnd(2.5, 6);
        m.wanderDir = rnd(0, TAU);
        m.idleT = rnd(1, 3);
      }
      if (m.idleT > 0) { m.idleT -= dt; m.actor.setState('idle'); }
      else {
        const sp = m.def.speed * 0.35;
        const nx = m.pos.x + Math.sin(m.wanderDir) * sp * dt;
        const nz = m.pos.z + Math.cos(m.wanderDir) * sp * dt;
        if (Math.hypot(nx - m.home.x, nz - m.home.z) < 12) {
          m.pos.x = nx; m.pos.z = nz;
          m.pos.y = terrainHeight(nx, nz);
          m.yaw = m.wanderDir;
          m.actor.setState('walk');
        } else m.wanderT = 0;
      }
    }
    /* 액터 갱신 */
    m.actor.pos.copy(m.pos);
    m.actor.group.position.x = m.pos.x;
    m.actor.group.position.z = m.pos.z;
    m.actor.group.position.y = m.pos.y + (m.def.kind === 'spirit' || m.type === 'wraith' || m.type === 'elemental' ? 0.55 + Math.sin(t * 1.6 + m.actor.bob) * 0.18 : 0);
    m.actor.update(dt, t, camera.position);
    /* 덫 체크 */
    for (const tr of traps) {
      if (tr.armed && Math.hypot(m.pos.x - tr.pos.x, m.pos.z - tr.pos.z) < 2.0) triggerTrap(tr);
    }
    m.plateEl && updatePlate(m);
  }
}
