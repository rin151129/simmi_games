/* ============================================================
   Part 6 · 입력 · 카메라 · 이동 · 루프 · 시작/저장
   ============================================================ */

const input = {
  keys: {},
  joy: { active: false, x: 0, y: 0, id: null },
  run: false
};
const cam = { yaw: 0, pitch: 0.30, dist: CFG.camDist };
let started = false;
let saveTimer = 0;
let rafCount = 0;
let lastFrameMs = 16;

/* ---------- 카메라 ---------- */
const _camTarget = new T.Vector3();
const _camPos = new T.Vector3();
let camCurDist = CFG.camDist;
function cameraClearDist(yaw, want) {
  /* 시선 뒤쪽 나무에 카메라가 끼지 않도록 거리 축소 */
  const cp = Math.cos(cam.pitch);
  const dx = Math.sin(yaw) * cp, dz = Math.cos(yaw) * cp;
  let allow = want;
  for (let i = 0; i < TREES.length; i++) {
    const t = TREES[i];
    const vx = t[0] - _camTarget.x, vz = t[1] - _camTarget.z;
    const along = vx * dx + vz * dz;
    if (along <= 2.6 || along > want + 2) continue;
    const perp = Math.abs(vx * dz - vz * dx);
    if (perp < t[2]) allow = Math.min(allow, Math.max(4.0, along - t[2] - 0.8));
  }
  return allow;
}
function updateCamera(dt, titleMode) {
  if (!camera) return;
  if (titleMode) {
    const a = gameTime * 0.06;
    const cx = CFG.spawn.x + Math.sin(a) * 16;
    const cz = CFG.spawn.z + Math.cos(a) * 16;
    camera.position.set(cx, terrainHeight(cx, cz) + 6.5, cz);
    camera.lookAt(CFG.spawn.x - 10, terrainHeight(CFG.spawn.x, CFG.spawn.z - 20) + 4, CFG.spawn.z - 26);
    return;
  }
  if (!player) return;
  _camTarget.set(player.pos.x, player.pos.y + 1.42, player.pos.z);
  const cp = Math.cos(cam.pitch);
  const allow = cameraClearDist(cam.yaw, cam.dist);
  camCurDist = lerp(camCurDist, allow, 1 - Math.pow(0.002, dt));
  _camPos.set(
    _camTarget.x + Math.sin(cam.yaw) * camCurDist * cp,
    _camTarget.y + Math.sin(cam.pitch) * camCurDist,
    _camTarget.z + Math.cos(cam.yaw) * camCurDist * cp
  );
  const lerpK = 1 - Math.pow(0.0000015, dt);
  camera.position.lerp(_camPos, lerpK);
  /* 지형 관통 방지 */
  const th = terrainHeight(camera.position.x, camera.position.z) + 1.0;
  if (camera.position.y < th) camera.position.y = th;
  camera.lookAt(_camTarget.x, _camTarget.y + 0.5, _camTarget.z);
}

/* ---------- 플레이어 업데이트 ---------- */
function updatePlayer(dt, t) {
  if (!player || player.dead) return;
  const P = player;
  let f = 0, r = 0;
  if (input.keys['KeyW'] || input.keys['ArrowUp']) f += 1;
  if (input.keys['KeyS'] || input.keys['ArrowDown']) f -= 1;
  if (input.keys['KeyD'] || input.keys['ArrowRight']) r += 1;
  if (input.keys['KeyA'] || input.keys['ArrowLeft']) r -= 1;
  f += input.joy.y;
  r += input.joy.x;
  const len = Math.hypot(f, r);
  if (len > 1) { f /= len; r /= len; }
  const mag = Math.min(1, Math.hypot(f, r));
  const moving = mag > 0.06;
  /* 조이스틱은 민 양에 따라 속도가 붙고, 65% 이상 밀면 달리기 */
  const joyMag = Math.min(1, Math.hypot(input.joy.x, input.joy.y));
  const running = input.run || joyMag > 0.65;

  /* 돌진 */
  if (P.chargeT > 0 && P.chargeTo) {
    P.chargeT -= dt;
    const dir = P.chargeTo.clone().sub(P.pos).setY(0);
    const d = dir.length();
    const step = Math.min(d, 26 * dt);
    if (d > 0.01) {
      P.pos.x += dir.x / d * step;
      P.pos.z += dir.z / d * step;
    }
    if (Math.random() < 0.6) burstParticles(new T.Vector3(P.pos.x, P.pos.y + 0.3, P.pos.z), 0xffb060, 2, 1.2, 0.16);
    if (P.chargeT <= 0 || d < 0.4) { P.chargeT = 0; P.chargeTo = null; }
  } else if (moving) {
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let speed;
    if (input.run) speed = CFG.run;
    else if (joyMag > 0.02) speed = lerp(CFG.walk * 0.55, CFG.run, smoothstep(0.22, 0.9, joyMag));
    else speed = CFG.walk;
    if (hasBuff('shout')) speed *= 1.05;
    P.pos.x += (fx * f + rx * r) * speed * dt;
    P.pos.z += (fz * f + rz * r) * speed * dt;
    P.pos.x = clamp(P.pos.x, -196, 196);
    P.pos.z = clamp(P.pos.z, -196, 196);
    const wantYaw = Math.atan2(fx * f + rx * r, fz * f + rz * r);
    let dy = ((wantYaw - P.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    P.yaw += dy * Math.min(1, dt * 12);
    P.actor.setState(running ? 'run' : 'walk');
    /* 발먼지 */
    P.dustT -= dt;
    if (running && P.dustT <= 0) {
      P.dustT = 0.12;
      const dust = new T.Sprite(new T.SpriteMaterial({ map: GLOW_TEX, color: 0xc8b890, transparent: true, opacity: 0.32, depthWrite: false }));
      dust.position.set(P.pos.x + rnd(-0.2, 0.2), P.pos.y + 0.2, P.pos.z + rnd(-0.2, 0.2));
      dust.scale.setScalar(0.9);
      addEffect(dust, 0.45, (e, p) => { dust.material.opacity = (1 - p) * 0.32; dust.scale.setScalar(0.9 + p * 1.4); dust.position.y += 0.01; });
    }
  } else {
    /* 공격·시전·돌진 중에는 공격 포즈 유지 */
    if (P.atkAnimT > 0 || P.chargeT > 0) P.actor.setState('attack');
    else P.actor.setState('idle');
  }

  /* 점프 */
  if (P.jumpVy !== undefined && (P.jumpY > 0 || P.jumpVy > 0)) {
    P.jumpVy -= CFG.gravity * dt;
    P.jumpY = Math.max(0, P.jumpY + P.jumpVy * dt);
    if (P.jumpY <= 0) { P.jumpVy = 0; }
  }

  P.pos.y = terrainHeight(P.pos.x, P.pos.z);
  /* 좌표가 깨져(NaN) 이동이 멈추는 사고 방지 */
  if (!isFinite(P.pos.x) || !isFinite(P.pos.z) || !isFinite(P.pos.y)) {
    if (!isFinite(P.pos.x) || !isFinite(P.pos.z)) { P.pos.x = CFG.spawn.x; P.pos.z = CFG.spawn.z; }
    P.pos.y = terrainHeight(P.pos.x, P.pos.z);
    if (!isFinite(P.pos.y)) P.pos.y = 0;
  }
  P.actor.group.position.set(P.pos.x, P.pos.y + (P.jumpY || 0), P.pos.z);
  /* 좌우 반전 */
  const camRightX = Math.cos(cam.yaw), camRightZ = -Math.sin(cam.yaw);
  const facingX = Math.sin(P.yaw), facingZ = Math.cos(P.yaw);
  const dotR = facingX * camRightX + facingZ * camRightZ;
  P.actor.mesh.scale.x = dotR < -0.15 ? -1 : 1;

  /* 공격 모션 종료 */
  if (P.atkAnimT > 0) {
    P.atkAnimT -= dt;
    if (P.atkAnimT <= 0) { P.atkAnimT = 0; if (!moving) P.actor.setState('idle'); }
  }
  if (P.atkCd > 0) P.atkCd -= dt;
  /* 재생 */
  P.lastHurtT += dt;
  if (P.lastHurtT > 4 && state.hp < state.maxHp) {
    state.hp = Math.min(state.maxHp, state.hp + state.maxHp * 0.012 * dt);
  }
  state.mp = Math.min(state.maxMp, state.mp + state.maxMp * 0.045 * dt);

  P.actor.update(dt, t, camera.position);

  /* 스킬 쿨다운 */
  for (const k in skillCd) if (skillCd[k] > 0) skillCd[k] = Math.max(0, skillCd[k] - dt);

  /* 대상 유효성 */
  if (target && (!target.alive || player.pos.distanceTo(target.pos) > 42)) selectTarget(null);
}

/* ---------- 월드 상호작용 ---------- */
let zoneBannerT = 0;
function showZoneBanner(z) {
  const el = $('zoneBanner');
  $('zbTitle').textContent = z.name;
  $('zbSub').textContent = z.en;
  el.classList.remove('hidden');
  el.classList.add('show');
  clearTimeout(zoneBannerT);
  zoneBannerT = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.classList.add('hidden'), 800);
  }, 2600);
}
function updateZone() {
  if (!player) return;
  const z = zoneAt(player.pos.x, player.pos.z);
  if (z !== player.lastZone) {
    player.lastZone = z;
    state.zone = z;
    showZoneBanner(ZONES[z]);
    acceptZoneQuests(z);
    saveGame();
  }
}

/* ---------- 이펙트 업데이트 ---------- */
function updateEffects(dt) {
  effectDt = dt;
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.t += dt;
    const p = clamp(e.t / e.dur, 0, 1);
    if (e.update) e.update(e, p);
    if (p >= 1) {
      if (e.obj.parent) scene.remove(e.obj);
      if (e.onEnd) e.onEnd();
      effects.splice(i, 1);
    }
  }
  /* 덫 */
  for (let i = traps.length - 1; i >= 0; i--) {
    const tr = traps[i];
    if (tr.armed && tr.t > 0) {
      tr.t -= dt;
      tr.mesh.material.opacity = 0.55 + Math.sin(gameTime * 3) * 0.25;
      if (tr.t <= 0) { scene.remove(tr.mesh); traps.splice(i, 1); }
    } else if (!tr.armed && !tr.mesh.parent) {
      traps.splice(i, 1);
    }
  }
}

/* ---------- 대상 지정 입력 ---------- */
const raycaster = new T.Raycaster();
const ndc = new T.Vector2();
function pickMob(clientX, clientY) {
  if (!camera) return null;
  ndc.x = (clientX / window.innerWidth) * 2 - 1;
  ndc.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const meshes = [];
  for (const m of mobs) if (m.alive) meshes.push(m.actor.mesh);
  if (!meshes.length) return null;
  const hits = raycaster.intersectObjects(meshes, false);
  for (const h of hits) {
    const mob = h.object.userData.mob;
    if (mob && mob.alive) return mob;
  }
  return null;
}

/* ---------- 전체화면 · 가로모드 ---------- */
function hasTouch() {
  return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
}
function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
function isLandscape() { return window.matchMedia('(orientation: landscape)').matches; }
function fsSupported() {
  const d = document.documentElement;
  return !!(d.requestFullscreen || d.webkitRequestFullscreen) && !/iPhone|iPod/i.test(navigator.userAgent);
}
function requestFs() {
  const d = document.documentElement;
  try {
    if (d.requestFullscreen) {
      const pr = d.requestFullscreen({ navigationUI: 'hide' });
      if (pr && pr.catch) pr.catch(() => {});
    } else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
  } catch (e) { /* 브라우저가 막으면 조용히 무시 */ }
}
function exitFs() {
  try {
    if (document.exitFullscreen) {
      const pr = document.exitFullscreen();
      if (pr && pr.catch) pr.catch(() => {});
    } else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } catch (e) {}
}
function updateFsBtn() {
  const b = $('btnFullscreen');
  if (!b) return;
  b.textContent = fsEl() ? '⤡' : '⛶';
  b.classList.toggle('on', !!fsEl());
}
function toggleFs() {
  if (fsEl()) exitFs(); else requestFs();
  setTimeout(() => { updateFsBtn(); onResize(); }, 60);
  setTimeout(onResize, 320);
}

let fsGestureArmed = false;   /* 가로 진입 후 첫 터치에서 한 번 더 시도 */
function setupFullscreen() {
  const mq = window.matchMedia('(orientation: landscape)');
  const onOrient = () => {
    onResize();
    updateFsBtn();
    if (!started || !hasTouch() || !fsSupported()) return;
    if (isLandscape() && !fsEl()) {
      requestFs();                 /* 허용되는 브라우저면 바로 전체화면 */
      fsGestureArmed = !fsEl();    /* 막혔으면 첫 터치 때 다시 시도 */
      if (fsGestureArmed) setTimeout(() => {
        if (!fsEl()) toast('⛶ 버튼을 누르면 전체화면으로 꽉 차게 볼 수 있습니다.', '');
      }, 700);
    }
  };
  if (mq.addEventListener) mq.addEventListener('change', onOrient);
  else if (mq.addListener) mq.addListener(onOrient);
  window.addEventListener('orientationchange', () => setTimeout(onOrient, 180));
  window.addEventListener('resize', () => { if (started) onResize(); });
  /* 모바일 보안 정책상 자동 전환이 막힐 때: 가로 상태에서 첫 터치 시 한 번만 시도 */
  document.addEventListener('pointerdown', (e) => {
    if (!fsGestureArmed || fsEl() || !isLandscape()) return;
    /* 조이스틱·공격 버튼을 누르는 순간 화면이 바뀌면 그 드래그가 끊긴다 → 조작 요소는 제외 */
    const tg = e.target;
    if (tg && tg.closest && tg.closest('#joystick,#atkPad,#bottomUI,#rightPanel,.panel')) return;
    fsGestureArmed = false;
    requestFs();
  }, true);
  document.addEventListener('fullscreenchange', () => { updateFsBtn(); onResize(); setTimeout(onResize, 140); });
  document.addEventListener('webkitfullscreenchange', () => { updateFsBtn(); onResize(); });
  if (!fsSupported()) { const b = $('btnFullscreen'); if (b) b.style.display = 'none'; }
  updateFsBtn();
}

/* ---------- 입력 바인딩 ---------- */
function bindInput() {
  const canvas = $('scene');
  let drag = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (!started) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    cam.yaw -= dx * 0.0048;
    cam.pitch = clamp(cam.pitch + dy * 0.0035, 0.02, 1.15);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasClick = drag.moved < 8 && performance.now() - drag.t < 450;
    drag = null;
    if (wasClick && started) {
      const mob = pickMob(e.clientX, e.clientY);
      if (mob) { selectTarget(mob); updateTargetFrame(); if (player.pos.distanceTo(mob.pos) < attackRange()) basicAttack(); }
      else selectTarget(null);
    }
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => {
    if (!started) return;
    e.preventDefault();
    cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.0011), CFG.camDistMin, CFG.camDistMax);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('dblclick', (e) => {
    if (!started) return;
    const mob = pickMob(e.clientX, e.clientY);
    if (mob) { selectTarget(mob); basicAttack(); }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    input.keys[e.code] = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = true;
    if (!started) return;
    if (e.code === 'Tab') {
      e.preventDefault();
      cycleTarget();
    } else if (e.code === 'KeyF') { e.preventDefault(); basicAttack(); }
    else if (e.code === 'Digit1') castSkill(0);
    else if (e.code === 'Digit2') castSkill(1);
    else if (e.code === 'Digit3') castSkill(2);
    else if (e.code === 'KeyQ') usePotion();
    else if (e.code === 'KeyC') toggleCharPanel();
    else if (e.code === 'KeyM') toggleMap();
    else if (e.code === 'Escape') { toggleCharPanel(false); toggleMap(false); $('helpPanel').classList.add('hidden'); syncPanelState(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!player.jumpY) { player.jumpY = 0.001; player.jumpVy = 6.4; } }
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = false;
  });
  window.addEventListener('blur', () => { input.keys = {}; input.run = false; });

  /* 조이스틱 (터치 · 펜 · 마우스 공용) */
  /* 모바일에서 드래그가 스크롤로 잡혀 pointercancel이 오는 문제를
     ① touch-action:none(CSS) ② 포인터 추적 ③ 터치 이벤트 폴백 순서로 막는다. */
  const joyEl = $('joystick'), jb = $('joyBase'), knob = $('joyKnob');
  let joyPointer = null;   /* 조이스틱을 끄는 포인터 id */
  let joyTouch = null;     /* 조이스틱을 끄는 터치 identifier (폴백 추적) */
  let joyHeld = false;

  function joyGeom() {
    const r = jb.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, max: Math.max(16, r.width * 0.38) };
  }
  function applyJoy(clientX, clientY) {
    const g = joyGeom();
    let dx = clientX - g.cx, dy = clientY - g.cy;
    const d = Math.hypot(dx, dy);
    if (d > g.max) { dx = dx / d * g.max; dy = dy / d * g.max; }
    input.joy.x = dx / g.max;
    input.joy.y = -dy / g.max;
    input.joy.active = true;
    knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  }
  function releaseJoy() {
    joyPointer = null; joyTouch = null; joyHeld = false;
    input.joy.active = false; input.joy.x = 0; input.joy.y = 0;
    knob.style.transform = 'translate(0,0)';
  }

  joyEl.addEventListener('pointerdown', (e) => {
    if (joyHeld) return;
    if (e.pointerType === 'mouse' && e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    joyHeld = true;
    joyPointer = e.pointerId;
    try { joyEl.setPointerCapture(e.pointerId); } catch (err) {}
    applyJoy(e.clientX, e.clientY);
  }, { passive: false });

  /* setPointerCapture가 풀리는 브라우저·캡처 밖으로 나가는 드래그를 위해 window에서도 추적 */
  window.addEventListener('pointermove', (e) => {
    if (joyPointer === null || e.pointerId !== joyPointer) return;
    if (e.cancelable) e.preventDefault();
    applyJoy(e.clientX, e.clientY);
  }, { passive: false, capture: true });
  window.addEventListener('pointerup', (e) => {
    if (joyPointer === null || e.pointerId !== joyPointer) return;
    joyPointer = null;
    if (joyTouch === null) releaseJoy();   /* 터치 폴백이 잡고 있으면 계속 */
  }, true);
  window.addEventListener('pointercancel', (e) => {
    if (joyPointer === null || e.pointerId !== joyPointer) return;
    joyPointer = null;
    try { joyEl.releasePointerCapture(e.pointerId); } catch (err) {}
    if (joyTouch === null) releaseJoy();
  }, true);

  /* 포인터 이벤트가 끊기거나 지연되는 구형 WebView용 터치 폴백 */
  function findTouch(list, id) {
    if (!list) return null;
    for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
    return null;
  }
  joyEl.addEventListener('touchstart', (e) => {
    const t = e.changedTouches && e.changedTouches[0];
    if (!t || joyTouch !== null) return;
    e.preventDefault();
    e.stopPropagation();
    joyTouch = t.identifier;
    joyHeld = true;
    applyJoy(t.clientX, t.clientY);
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    if (joyTouch === null) return;
    const t = findTouch(e.touches, joyTouch) || findTouch(e.changedTouches, joyTouch);
    if (!t) return;
    if (e.cancelable) e.preventDefault();
    applyJoy(t.clientX, t.clientY);
  }, { passive: false });
  const onJoyTouchEnd = (e) => {
    if (joyTouch === null) return;
    if (!findTouch(e.changedTouches, joyTouch)) return;
    releaseJoy();
  };
  window.addEventListener('touchend', onJoyTouchEnd, { passive: true });
  window.addEventListener('touchcancel', onJoyTouchEnd, { passive: true });

  /* 패널 버튼 */
  $('charClose').addEventListener('click', () => toggleCharPanel(false));
  $('mapClose').addEventListener('click', () => toggleMap(false));
  $('btnBag2').addEventListener('click', () => toggleCharPanel());
  $('btnMap').addEventListener('click', () => toggleMap());
  $('btnHelp').addEventListener('click', () => {
    $('helpPanel').classList.toggle('hidden');
    $('charPanel').classList.add('hidden');
    $('mapPanel').classList.add('hidden');
    syncPanelState();
  });
  $('btnFullscreen').addEventListener('click', toggleFs);
  $('btnAttack').addEventListener('click', (e) => {
    e.preventDefault();
    if (typeof basicAttack === 'function') basicAttack();
  });
  $('helpClose').addEventListener('click', () => { $('helpPanel').classList.add('hidden'); syncPanelState(); });
  $('btnRelease').addEventListener('click', revivePlayer);
  $('btnContinue').addEventListener('click', () => $('victory').classList.add('hidden'));

  /* 장비 슬롯 툴팁 */
  document.querySelectorAll('.eq-slot').forEach(el => {
    el.addEventListener('mouseenter', (e) => showTooltip(e, el.dataset.tip || ''));
    el.addEventListener('mousemove', moveTooltip);
    el.addEventListener('mouseleave', hideTooltip);
    el.addEventListener('click', () => {
      const slot = el.dataset.slot;
      if (state.equip[slot]) unequipSlot(slot);
    });
  });

  window.addEventListener('resize', onResize);
  window.addEventListener('beforeunload', () => saveGame());
}

function cycleTarget() {
  const list = mobs.filter(m => m.alive && player.pos.distanceTo(m.pos) < 34);
  if (!list.length) { selectTarget(null); return; }
  list.sort((a, b) => player.pos.distanceTo(a.pos) - player.pos.distanceTo(b.pos));
  const idx = target ? list.indexOf(target) : -1;
  const next = list[(idx + 1) % list.length];
  selectTarget(next);
  updateTargetFrame();
}

function onResize() {
  if (!renderer || !camera) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile() ? 1.7 : 2));
}

/* ---------- 시작 / 이어하기 ---------- */
let selectedClass = 'warrior';
function applySaveData(d) {
  state.cls = d.cls || 'warrior';
  state.name = d.name || '수수';
  state.lvl = d.lvl || 1;
  state.xp = d.xp || 0;
  state.xpNext = xpNeeded(state.lvl);
  state.potions = d.potions === undefined ? 5 : d.potions;
  state.inv = Array.isArray(d.inv) ? d.inv : [];
  state.equip = Object.assign({ head: null, shoulder: null, chest: null, pants: null, legs: null, neck: null, ring: null, weapon: null }, d.equip || {});
  state.quests = d.quests || {};
  state.doneQuests = d.doneQuests || {};
  state.zone = d.zone || 0;
  state.kills = d.kills || 0;
  state.bossDead = !!d.bossDead;
  recalcStats();
  state.hp = Math.min(state.maxHp, d.hp || state.maxHp);
  state.mp = Math.min(state.maxMp, d.mp || state.maxMp);
  return d;
}

function beginGame(saveData) {
  state.started = true;
  started = true;
  state.name = ($('nameInput').value || '수수').trim().slice(0, 10) || '수수';
  if (saveData) { applySaveData(saveData); state.name = saveData.name || state.name; }
  state.cls = state.cls || selectedClass;
  recalcStats();
  if (!saveData) { state.hp = state.maxHp; state.mp = state.maxMp; }

  createPlayer();
  if (saveData && saveData.x !== undefined) {
    player.pos.set(saveData.x, terrainHeight(saveData.x, saveData.z), saveData.z);
    player.actor.group.position.copy(player.pos);
  } else {
    player.pos.set(CFG.spawn.x, terrainHeight(CFG.spawn.x, CFG.spawn.z), CFG.spawn.z);
    player.actor.group.position.copy(player.pos);
  }
  player.lastZone = zoneAt(player.pos.x, player.pos.z);
  state.zone = player.lastZone;

  /* 초상화 */
  $('playerPortraitImg').src = 'sprites/' + state.cls + '_front_face.png';
  $('charFigureImg').src = 'sprites/' + state.cls + '_front.png';

  buildActionBar();
  renderQuests();
  renderCharPanel();
  updateHUD();
  applyPlayerAura(player.actor);

  document.body.classList.add('playing');
  $('startScreen').classList.add('gone');
  setTimeout(() => $('startScreen').style.display = 'none', 700);
  if (isMobile() || hasTouch()) $('joystick').classList.remove('hidden');
  if (hasTouch() || isMobile()) $('atkPad').classList.remove('hidden');
  /* 시작 버튼을 누른 이 순간이 사용자 제스처라 가로 상태면 바로 전체화면 시도 */
  if (hasTouch() && isLandscape() && fsSupported() && !fsEl()) {
    requestFs();
    fsGestureArmed = !fsEl();
    setTimeout(() => { updateFsBtn(); onResize(); }, 120);
  }

  addBuff('aura', CLASSES[state.cls].name + '의 기운', '✦', 99999, CLASSES[state.cls].color);
  acceptZoneQuests(state.zone);
  showZoneBanner(ZONES[state.zone]);
  toast('환영합니다, ' + state.name + ' 님. ' + CLASSES[state.cls].name + '의 모험이 시작됩니다.', 'gold');

  if (saveData) {
    /* 저장된 위치의 지역 퀘스트 복원 */
    renderQuests();
  } else {
    /* 첫 장비 지급 */
    const starter = makeItem('weapon', 1, RARITY_BY_ID.common);
    starter.name = state.cls === 'warrior' ? '낡은 대검' : state.cls === 'mage' ? '낡은 지팡이' : '낡은 단궁';
    addItem(starter);
  }
  saveGame();
}

/* ---------- 부트 ---------- */
function initThree() {
  renderer = new T.WebGLRenderer({
    canvas: $('scene'), antialias: true, alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile() ? 1.7 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = T.SRGBColorSpace;
  clock = new T.Clock();
}

function startGameLoop() {
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    gameTime += dt;
    const t = gameTime;
    rafCount++;

    if (started && player) {
      updatePlayer(dt, t);
      updateMobs(dt, t);
      updateEffects(dt);
      updatePickups(dt, t);
      updateZone();
      updateHUDTick(dt);
      updateTargetFrame();
      updateTargetRing(t);
      saveTimer += dt;
      if (saveTimer > 8) { saveTimer = 0; saveGame(); }
    } else {
      updateEffects(dt);
    }
    updateCamera(dt, !started);
    updateWorld(dt, t, player ? player.pos : new T.Vector3(CFG.spawn.x, 0, CFG.spawn.z));
    renderer.render(scene, camera);
  }
  frame();
}

function setupStartScreen() {
  const cards = document.querySelectorAll('.ccard');
  cards.forEach(c => {
    c.addEventListener('click', () => {
      cards.forEach(x => x.classList.remove('sel'));
      c.classList.add('sel');
      selectedClass = c.dataset.cls;
      state.cls = selectedClass;
      $('nameInput').focus();
    });
  });
  cards[0].classList.add('sel');

  const saved = loadGame();
  if (saved) {
    $('btnResume').classList.remove('hidden');
    $('btnResume').textContent = '이어하기 · ' + (saved.name || '수수') + ' Lv.' + (saved.lvl || 1);
  }
  $('btnStart').addEventListener('click', () => {
    state.cls = selectedClass;
    if (!state.started) beginGame(null);
  });
  $('btnResume').addEventListener('click', () => {
    const d = loadGame();
    if (!d) { toast('저장된 모험이 없습니다.', 'warn'); return; }
    state.cls = d.cls || 'warrior';
    selectedClass = state.cls;
    beginGame(d);
  });
  $('nameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { state.cls = selectedClass; if (!state.started) beginGame(null); }
  });
}

function boot() {
  if (typeof hasTouch === 'function' && hasTouch()) document.body.classList.add('touch');
  initThree();
  setTimeout(() => {
    const l = $('loadingScreen');
    if (l && !l.classList.contains('gone')) { l.classList.add('gone'); setTimeout(() => l.style.display = 'none', 550); }
  }, 12000);

  /* 배경 텍스처를 먼저 받고 세계를 만든다(나무·바닥이 처음부터 제대로 보이도록) */
  let booted = false;
  const startWorld = () => {
    if (booted) return;
    booted = true;
    initWorld();
    buildMapCanvas();
    buildSpawnTable();
    bindInput();
    setupFullscreen();
    setupStartScreen();
    startGameLoop();
    loadSpriteTextures(() => {
      spawnAllMobs();
      spawnPickups();
      const l = $('loadingScreen');
      l.classList.add('gone');
      setTimeout(() => l.style.display = 'none', 550);
      console.log('[susu] ready · sprites', Object.keys(SPRITE_TEX).length, '· mobs', mobs.length);
    });
  };
  loadEnvTextures(startWorld);
  setTimeout(startWorld, 5000);   /* 텍스처 하나가 실패해도 게임은 열린다 */
}

/* 테스트/디버그 훅 */
window.__susu = {
  get started() { return started; },
  get ready() { return !!player; },
  get target() { return target; },
  get mobs() { return mobs; },
  state,
  get input() { return input; },
  get cam() { return cam; },
  get player() { return player; },
  get camera() { return camera; },
  get renderer() { return renderer; },
  get scene() { return scene; },
  get effects() { return effects; },
  get pickups() { return pickups; },
  castSkill, basicAttack, selectTarget, gainXp,
  slashArc, castGlow, hitSpark, projectile,
  teleport(x, z) {
    if (!player) return;
    player.pos.set(x, terrainHeight(x, z), z);
    player.actor.group.position.copy(player.pos);
  },
  setCam(yaw, pitch, dist) { if (yaw !== undefined) cam.yaw = yaw; if (pitch !== undefined) cam.pitch = pitch; if (dist !== undefined) cam.dist = dist; },
  faceTo(x, z) { if (!player) return; cam.yaw = Math.atan2(player.pos.x - x, player.pos.z - z); },
  addTestItem(slot, rarity) { const it = makeItem(slot, state.lvl + 2, RARITY_BY_ID[rarity || 'rare']); addItem(it); return it; },
  get fps() { return Math.round(1000 / Math.max(1, lastFrameMs)); },
  get frames() { return rafCount; }
};
window.__susuErrors = [];

window.addEventListener('error', (e) => { window.__susuErrors.push(String(e.message)); });
window.addEventListener('unhandledrejection', (e) => { window.__susuErrors.push(String(e.reason)); });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
