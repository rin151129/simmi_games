/* ============================================================
   Part 5 · HUD · 액션바 · 미니맵 · 퀘스트 · 장비창 · 전리품
   ============================================================ */

const MAP_SIZE = 1024;
const MAP_PX = MAP_SIZE / 400;       /* 월드 1유닛당 픽셀 */
let mapCanvas = null, mmCtx = null;

/* ---------- 토스트 ---------- */
function toast(msg, cls) {
  const box = $('toasts');
  const d = document.createElement('div');
  d.className = 'toast ' + (cls || '');
  d.textContent = msg;
  box.appendChild(d);
  while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(() => d.remove(), 4200);
}

/* ---------- 데미지 숫자 ---------- */
const _v3 = new T.Vector3();
function projectToScreen(x, y, z) {
  _v3.set(x, y, z).project(camera);
  if (_v3.z > 1) return null;
  return {
    x: (_v3.x * 0.5 + 0.5) * window.innerWidth,
    y: (-_v3.y * 0.5 + 0.5) * window.innerHeight
  };
}
function floatText(worldPos, amount, kind) {
  const p = projectToScreen(worldPos.x, worldPos.y, worldPos.z);
  if (!p) return;
  const d = document.createElement('div');
  d.className = 'dmg ' + (kind || '');
  if (kind === 'crit') d.textContent = amount + '!';
  else if (kind === 'heal') d.textContent = '+' + amount;
  else if (kind === 'xp') d.textContent = '+' + amount + ' XP';
  else d.textContent = '-' + amount;
  d.style.left = p.x + 'px';
  d.style.top = p.y + 'px';
  $('dmgLayer').appendChild(d);
  setTimeout(() => d.remove(), 1100);
}

/* ---------- 이름표 ---------- */
function createNameplate(mob) {
  const el = document.createElement('div');
  el.className = 'plate' + (mob.def.elite ? ' elite' : '');
  el.innerHTML = `<div class="pn">${mob.def.name}</div><div class="pb"><i></i></div>`;
  $('plateLayer').appendChild(el);
  mob.plateEl = el;
  mob.plateBar = el.querySelector('.pb i');
}
function updatePlate(m) {
  const el = m.plateEl;
  if (!el) return;
  const d = m.pos.distanceTo(camera.position);
  if (d > 46 || !m.alive) { el.style.display = 'none'; return; }
  const p = projectToScreen(m.pos.x, m.pos.y + m.actor.height + 0.35, m.pos.z);
  if (!p) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.left = p.x + 'px';
  el.style.top = p.y + 'px';
  el.classList.toggle('tgt', m === target);
  const pct = Math.max(0, m.hp / m.maxHp) * 100;
  m.plateBar.style.width = pct + '%';
}

/* ---------- HUD ---------- */
function setBar(el, ratio) { el.style.transform = 'scaleX(' + clamp(ratio, 0, 1) + ')'; }

function updateHUD() {
  if (!state.started) return;
  const C = CLASSES[state.cls];
  $('playerName').textContent = state.name;
  $('playerClass').textContent = C.name;
  $('playerLevel').textContent = state.lvl;
  setBar($('playerHpFill'), state.hp / state.maxHp);
  setBar($('playerMpFill'), state.mp / state.maxMp);
  $('playerHpTxt').textContent = Math.max(0, Math.ceil(state.hp)) + ' / ' + Math.round(state.maxHp);
  $('playerMpTxt').textContent = Math.max(0, Math.floor(state.mp)) + ' / ' + Math.round(state.maxMp);
  $('xpFill').style.width = clamp(state.xp / state.xpNext, 0, 1) * 100 + '%';
  $('xpTxt').textContent = Math.round(clamp(state.xp / state.xpNext, 0, 1) * 100) + '%';
  if (target && target.alive) updateTargetFrame();
  const pot = document.querySelector('.slot[data-id="potion"] .count');
  if (pot) pot.textContent = state.potions;
}
function updateTargetFrame() {
  if (!target) { $('targetFrame').classList.add('hidden'); return; }
  $('targetFrame').classList.remove('hidden');
  $('targetName').textContent = target.def.elite ? '★ ' + target.def.name : target.def.name;
  $('targetLevel').textContent = target.lvl + '레벨';
  setBar($('targetHpFill'), target.hp / target.maxHp);
  $('targetHpTxt').textContent = Math.ceil(target.hp / target.maxHp * 100) + '%';
  const face = target.type === 'boar' ? 'wolf' : target.type;
  const img = $('targetPortraitImg');
  const want = 'sprites/' + face + '_face.png';
  if (img.getAttribute('src') !== want) img.setAttribute('src', want);
}

/* ---------- 버프 ---------- */
function renderBuffs() {
  const box = $('buffRow');
  box.innerHTML = '';
  for (const b of buffs) {
    if (b.t <= 0) continue;
    const d = document.createElement('div');
    d.className = 'buff';
    d.innerHTML = `<span>${b.icon}</span><span class="bt">${b.t > 9000 ? '∞' : Math.ceil(b.t)}</span>`;
    d.title = b.name;
    box.appendChild(d);
  }
}

/* ---------- 액션바 ---------- */
const ICONS = {
  sword: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#f0dca6" stroke-width="2.2" stroke-linecap="round"><path d="M31 8l9 4-4 9-20 20-7 1 1-7z" fill="rgba(210,180,110,.18)"/><path d="M14 34l-4 4"/><path d="M20 14l14 14"/></g></svg>',
  whirl: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffb15a" stroke-width="2.2" stroke-linecap="round"><path d="M24 8a16 16 0 1 1-13 8"/><path d="M24 16a8 8 0 1 1-7 4"/><path d="M8 12l4 6 6-4"/></g></svg>',
  charge: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ff8a5a" stroke-width="2.2" stroke-linecap="round"><path d="M6 24h26"/><path d="M24 14l10 10-10 10"/><path d="M38 10v28" opacity=".7"/></g></svg>',
  shout: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffcf7a" stroke-width="2.2" stroke-linecap="round"><path d="M10 30c8 0 12-4 16-12 3 8 2 16-4 20-6 3-12-2-12-8z" fill="rgba(255,160,80,.2)"/><path d="M32 14c4 4 6 8 5 13"/><path d="M37 10c4 5 6 11 5 17"/></g></svg>',
  fire: '<svg viewBox="0 0 48 48"><path d="M24 6c3 8 10 10 10 18a10 10 0 0 1-20 0c0-5 3-7 4-12 2 4 4 5 6 7 1-5 0-9 0-13z" fill="rgba(255,120,40,.35)" stroke="#ffb15a" stroke-width="2"/></svg>',
  frost: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#a8e4ff" stroke-width="2.2" stroke-linecap="round"><path d="M24 6v36M9 15l30 18M39 15L9 33"/><path d="M24 12l-4-5M24 12l4-5M24 36l-4 5M24 36l4 5"/></g></svg>',
  meteor: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffb15a" stroke-width="2.2" stroke-linecap="round"><circle cx="17" cy="18" r="6" fill="rgba(255,140,50,.5)"/><path d="M22 25l12 14M28 20l9 6M20 30l4 8"/></g></svg>',
  multi: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#d8f0a0" stroke-width="2.2" stroke-linecap="round"><path d="M8 38L38 8M30 8h8v8"/><path d="M8 28l10 10M8 20l6 6" opacity=".75"/></g></svg>',
  trap: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#9ad06a" stroke-width="2.2" stroke-linecap="round"><path d="M24 38c-8 0-14-6-14-12M24 38c8 0 14-6 14-12"/><path d="M10 26l5-5 5 5-5 4zM38 26l-5-5-5 5 5 4z" fill="rgba(150,210,110,.25)"/><path d="M24 38v6"/></g></svg>',
  volley: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#bfe08a" stroke-width="2" stroke-linecap="round"><path d="M12 6v22M20 6v22M28 6v22M36 6v22"/><path d="M9 30l3 6 3-6M17 30l3 6 3-6M25 30l3 6 3-6M33 30l3 6 3-6"/></g></svg>',
  potion: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ff9a9a" stroke-width="2.2"><path d="M20 8h8v8l6 10a10 10 0 0 1-20 0l6-10z" fill="rgba(200,40,50,.35)"/><path d="M18 26h12"/><path d="M17 6h14"/></g></svg>',
  bag: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#d8c08a" stroke-width="2.2"><path d="M12 16h24l-3 24H15z" fill="rgba(150,110,50,.3)"/><path d="M18 16c0-6 12-6 12 0"/><path d="M20 24h8"/></g></svg>',
  map: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#cfe0b8" stroke-width="2.2"><path d="M8 12l10-4 12 4 10-4v28l-10 4-12-4-10 4z" fill="rgba(60,80,50,.35)"/><path d="M18 8v28M30 12v28"/></g></svg>',
  exp: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#c9a6ff" stroke-width="2.2"><path d="M24 8l4 10 10 1-8 7 2 11-8-6-8 6 2-11-8-7 10-1z" fill="rgba(150,90,220,.3)"/></g></svg>'
};

const SLOT_DESC = {
  attack: '무기를 휘둘러 대상(없으면 가장 가까운 적)을 공격합니다.',
  potion: '생명력 45% · 마나 30%를 즉시 회복합니다.',
  bag: '장비 8부위와 가방을 확인하고 장착을 바꿉니다.',
  map: '세계 지도를 열어 지역과 내 위치를 확인합니다.'
};

function slotTipHtml(name, desc, extra) {
  return `<b>${name}</b><br><span style="color:#d8cba8">${desc || ''}</span>` +
    (extra ? `<br><span style="color:#8fc7ff">${extra}</span>` : '');
}

/* 액션바 슬롯용 말풍선 — 마우스 올리거나 길게 누르면 나온다 */
function showSlotTip(el, html) {
  const t = $('itemTooltip');
  if (!t) return;
  t.innerHTML = html;
  t.classList.remove('hidden');
  t.classList.add('show');
  const r = el.getBoundingClientRect();
  const w = Math.min(260, window.innerWidth - 16);
  let x = clamp(r.left + r.width / 2 - w / 2, 8, Math.max(8, window.innerWidth - w - 8));
  let y = r.top - 96;
  if (y < 8) y = r.bottom + 10;
  t.style.left = x + 'px';
  t.style.top = y + 'px';
}

function bindSlotTip(b, html) {
  let lpTimer = null, lpFired = false;
  b.addEventListener('mouseenter', () => showSlotTip(b, html));
  b.addEventListener('mouseleave', hideTooltip);
  b.addEventListener('touchstart', (ev) => {
    lpFired = false;
    lpTimer = setTimeout(() => { lpFired = true; showSlotTip(b, html); }, 380);
  }, { passive: true });
  const end = () => {
    if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
    if (lpFired) setTimeout(hideTooltip, 2200);
  };
  b.addEventListener('touchend', end);
  b.addEventListener('touchcancel', end);
  b.dataset.lp = '0';
  return () => lpFired;
}

function buildActionBar() {
  const C = CLASSES[state.cls];
  const bar = $('actionBar');
  bar.innerHTML = '';
  const slots = [
    { id: 'attack', name: '기본 공격', key: 'F', icon: 'sword', cls: 'atk' },
    ...C.skills.map((s, i) => ({ id: s.id, name: s.name, key: String(i + 1), icon: s.icon, desc: s.desc, mana: s.mana, cd: s.cd })),
    { id: 'potion', name: '물약', key: 'Q', icon: 'potion' },
    { id: 'bag', name: '장비', key: 'C', icon: 'bag' },
    { id: 'map', name: '지도', key: 'M', icon: 'map' }
  ];
  slots.forEach(s => {
    const b = document.createElement('button');
    b.className = 'slot' + (s.cls ? ' ' + s.cls : '');
    b.dataset.id = s.id;
    b.setAttribute('aria-label', s.name);
    b.innerHTML = `<span class="key">${s.key}</span>${ICONS[s.icon] || ''}<span class="cd"></span><span class="cdtxt"></span><span class="nm">${s.name}</span>${s.id === 'potion' ? '<span class="count"></span>' : ''}`;
    const extra = s.mana !== undefined ? `마나 ${s.mana} · 재사용 ${s.cd}초` : '';
    const hp = slotTipHtml(s.name, s.desc || SLOT_DESC[s.id], extra);
    const wasLongPress = bindSlotTip(b, hp);
    b.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (wasLongPress()) { hideTooltip(); return; }
      onSlotClick(s.id);
    });
    bar.appendChild(b);
  });
  if (state.cls) {
    const extra = document.createElement('button');
    extra.className = 'slot empty';
    extra.innerHTML = '<span class="nm">가방 2</span>';
    extra.style.display = 'none';
    bar.appendChild(extra);
  }
  updateHUD();
}

function onSlotClick(id) {
  if (!state.started) return;
  if (id === 'attack') basicAttack();
  else if (id === 'potion') usePotion();
  else if (id === 'bag') toggleCharPanel();
  else if (id === 'map') toggleMap();
  else {
    const C = CLASSES[state.cls];
    const idx = C.skills.findIndex(s => s.id === id);
    if (idx >= 0) castSkill(idx);
  }
}

function usePotion() {
  if (state.potions <= 0) { toast('물약이 없습니다.', 'warn'); return; }
  if (state.hp >= state.maxHp && state.mp >= state.maxMp) { toast('이미 가득 찼습니다.', 'warn'); return; }
  state.potions--;
  const heal = Math.round(state.maxHp * 0.45);
  const mana = Math.round(state.maxMp * 0.3);
  state.hp = Math.min(state.maxHp, state.hp + heal);
  state.mp = Math.min(state.maxMp, state.mp + mana);
  glowSprite(new T.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z), 0x7fffa0, 3.4, 0.6, 1.1);
  floatText(new T.Vector3(player.pos.x, player.pos.y + 2.3, player.pos.z), heal, 'heal');
  updateHUD();
}

function updateCooldowns() {
  const C = CLASSES[state.cls];
  const bar = $('actionBar');
  if (!bar) return;
  const atkSlot = bar.querySelector('.slot[data-id="attack"] .cd');
  if (atkSlot) {
    const p = clamp(player ? player.atkCd / 1.3 : 0, 0, 1);
    atkSlot.parentElement.style.setProperty('--p', (p * 100) + '%');
    atkSlot.nextElementSibling.textContent = p > 0.02 ? (player.atkCd).toFixed(1) : '';
    atkSlot.parentElement.classList.toggle('disabled', p > 0.02);
  }
  C.skills.forEach((sk, i) => {
    const el = bar.querySelector('.slot[data-id="' + sk.id + '"]');
    if (!el) return;
    const cd = skillCd[sk.id] || 0;
    const p = clamp(cd / sk.cd, 0, 1);
    el.style.setProperty('--p', (p * 100) + '%');
    el.querySelector('.cdtxt').textContent = cd > 0.05 ? cd.toFixed(1) : '';
    el.classList.toggle('disabled', cd > 0.02 || state.mp < sk.mana);
  });
  const pot = bar.querySelector('.slot[data-id="potion"]');
  if (pot) pot.classList.toggle('disabled', state.potions <= 0);
  /* 큰 공격 버튼 쿨다운 */
  const ba = $('btnAttack');
  if (ba && player) {
    const ap = clamp(player.atkCd / (state.cls === 'warrior' ? 1.15 : 1.35), 0, 1);
    ba.style.setProperty('--p', (ap * 100) + '%');
    ba.classList.toggle('cooling', ap > 0.02);
  }
}

/* ---------- 퀘스트 ---------- */
let zoneEntered = { 0: false, 1: false, 2: false };
function acceptZoneQuests(zone) {
  const zq = ZONES[zone].quests;
  let added = 0;
  zq.forEach(id => {
    const q = QUEST_BY_ID[id];
    if (!q || state.doneQuests[id]) return;
    if (state.quests[id] === undefined) { state.quests[id] = 0; added++; }
  });
  if (added) toast('새 퀘스트 ' + added + '개를 수락했습니다.', 'gold');
  renderQuests();
}
function creditQuest(kind, targetType) {
  let changed = false;
  QUESTS.forEach(q => {
    if (state.doneQuests[q.id]) return;
    if (q.kind !== kind) return;
    if (q.target !== targetType && !(q.target === 'wolf' && targetType === 'boar')) return;
    if (state.quests[q.id] === undefined) state.quests[q.id] = 0;
    if (state.quests[q.id] >= q.need) return;
    state.quests[q.id]++;
    changed = true;
    const now = state.quests[q.id];
    toast(`${q.title}: ${q.obj} (${now}/${q.need})`, now >= q.need ? 'gold' : '');
    if (now >= q.need) completeQuest(q);
  });
  if (changed) { renderQuests(); saveGame(); }
}
function completeQuest(q) {
  state.doneQuests[q.id] = true;
  gainXp(q.xp);
  toast('퀘스트 완료 — ' + q.title, 'gold');
  glowSprite(new T.Vector3(player.pos.x, player.pos.y + 1.4, player.pos.z), 0xffd76a, 4, 0.9, 1.4);
  if (q.item) {
    const it = makeItem(null, Math.max(2, state.lvl + 1), rollRarity(state.lvl + 3, 0.6));
    addItem(it);
  }
  renderQuests();
}
function activeQuestList() {
  const out = [];
  QUESTS.forEach(q => {
    if (state.quests[q.id] === undefined) return;
    if (state.doneQuests[q.id]) return;
    out.push(q);
  });
  return out;
}
function renderQuests() {
  const box = $('questList');
  if (!box) return;
  box.innerHTML = '';
  const list = activeQuestList();
  if (!list.length) {
    box.innerHTML = '<div class="quest"><span class="q-ic"></span><div class="q-obj">모든 목표를 완수했습니다.</div></div>';
    return;
  }
  list.slice(0, 4).forEach(q => {
    const p = state.quests[q.id] || 0;
    const d = document.createElement('div');
    d.className = 'quest' + (p >= q.need ? ' done' : '');
    d.innerHTML = `<span class="q-ic"></span><div class="q-title">${q.title}</div>
      <div class="q-obj">${q.obj} <span class="q-prog">${p}/${q.need}</span></div>`;
    box.appendChild(d);
  });
}

/* ---------- 경험치 / 레벨 ---------- */
function gainXp(n) {
  state.xp += n;
  floatText(new T.Vector3(player.pos.x, player.pos.y + 2.6, player.pos.z), n, 'xp');
  while (state.xp >= state.xpNext) {
    state.xp -= state.xpNext;
    state.lvl++;
    state.xpNext = xpNeeded(state.lvl);
    state.potions += 1;
    recalcStats();
    state.hp = state.maxHp; state.mp = state.maxMp;
    showLevelBanner(state.lvl);
    glowSprite(new T.Vector3(player.pos.x, player.pos.y + 1, player.pos.z), 0xffe08a, 6, 1.2, 2.4);
    shockwave(player.pos, 0xffd76a, 0.5, 6, 0.9);
    toast('레벨 ' + state.lvl + ' 달성! 능력치가 상승했습니다.', 'gold');
    applyPlayerAura(player.actor);
  }
  updateHUD();
  renderCharPanel();
}
function showLevelBanner(lvl) {
  const b = $('levelBanner');
  $('lbLevel').textContent = lvl;
  b.classList.remove('hidden');
  b.style.animation = 'none';
  void b.offsetWidth;
  b.style.animation = '';
  setTimeout(() => b.classList.add('hidden'), 2400);
}

/* ---------- 전리품 / 장비 ---------- */
function addItem(it) {
  if (!it) return false;
  if (!state.equip[it.slot]) {
    state.equip[it.slot] = it;
    recalcStats();
    if (player) applyPlayerAura(player.actor);
    toast('장착: ' + it.name, 'good');
    renderCharPanel(); updateHUD(); saveGame();
    return true;
  }
  if (state.inv.length >= 24) { toast('가방이 가득 찼습니다.', 'warn'); return false; }
  state.inv.push(it);
  renderCharPanel();
  const r = RARITY_BY_ID[it.rarity];
  if (r.tier >= 2) toast('[' + r.name + '] ' + it.name + ' 획득 — C 장비창', 'gold');
  else toast('[' + r.name + '] ' + it.name + ' 획득', 'good');
  saveGame();
  return true;
}
function dropLoot(mob, forceRarity) {
  const ilvl = Math.max(1, Math.round(mob.lvl * 1.05 + state.lvl * 0.35));
  const it = makeItem(null, ilvl, forceRarity ? RARITY_BY_ID[forceRarity] : rollRarity(ilvl, mob.def.elite ? 2.5 : 0));
  if (!it) return;
  const r = RARITY_BY_ID[it.rarity];
  glowSprite(new T.Vector3(mob.pos.x, mob.pos.y + 1.0, mob.pos.z), r.glow, r.tier >= 2 ? 4 : 2.4, 0.7, 1.1);
  addItem(it);
}
function equipItem(it) {
  const prev = state.equip[it.slot];
  state.equip[it.slot] = it;
  state.inv = state.inv.filter(x => x !== it);
  if (prev) state.inv.push(prev);
  recalcStats(); applyPlayerAura(player.actor); renderCharPanel(); updateHUD(); saveGame();
  toast('장착: ' + it.name, 'good');
}
function unequipSlot(slot) {
  const it = state.equip[slot];
  if (!it) return;
  state.equip[slot] = null;
  state.inv.push(it);
  recalcStats(); applyPlayerAura(player.actor); renderCharPanel(); updateHUD(); saveGame();
  toast('해제: ' + it.name, '');
}

/* ---------- 캐릭터/장비 패널 ---------- */
function renderCharPanel() {
  const panel = $('charPanel');
  if (!panel) return;
  const C = CLASSES[state.cls];
  const img = $('charFigureImg');
  const src = 'sprites/' + state.cls + '_front.png';
  if (img.getAttribute('src') !== src) img.setAttribute('src', src);

  /* 장비 슬롯 */
  panel.querySelectorAll('.eq-slot').forEach(el => {
    const slot = el.dataset.slot;
    const it = state.equip[slot];
    const nameEl = el.querySelector('.eq-name');
    const old = el.querySelector('.rar');
    if (old) old.remove();
    if (it) {
      const r = RARITY_BY_ID[it.rarity];
      el.classList.add('filled');
      nameEl.textContent = it.name;
      nameEl.style.color = r.color;
      const bar = document.createElement('span');
      bar.className = 'rar';
      bar.style.background = r.color;
      bar.style.boxShadow = '0 0 8px ' + r.color;
      el.appendChild(bar);
      el.dataset.tip = itemTooltip(it);
    } else {
      el.classList.remove('filled');
      nameEl.textContent = '비어 있음';
      nameEl.style.color = '#7f745c';
      el.dataset.tip = `<b>${SLOT_BY_ID[slot].name}</b><br><span style="color:#9b8d70">장비 없음</span>`;
    }
  });

  /* 등급 오라 색 */
  let maxTier = -1, glow = C.accent;
  for (const s in state.equip) {
    const it = state.equip[s]; if (!it) continue;
    const r = RARITY_BY_ID[it.rarity];
    if (r.tier > maxTier) { maxTier = r.tier; glow = r.glow; }
  }
  const aura = $('figAura');
  const css = '#' + new T.Color(glow).getHexString();
  aura.style.background = `radial-gradient(ellipse, ${css}aa, ${css}00 70%)`;

  /* 스탯 */
  const eq = state.equip;
  const line = (k, v, cls2) => `<div class="cs-row"><span>${k}</span><b class="${cls2 || ''}">${v}</b></div>`;
  let html = line('공격력', state.atk) + line('방어력', state.def) +
    line('생명력', Math.round(state.maxHp)) + line('마나', Math.round(state.maxMp)) +
    line('치명타', (state.crit * 100).toFixed(1) + '%') + line('레벨', state.lvl);
  $('charStats').innerHTML = html;

  /* 장착 요약 */
  let equippedCount = 0;
  for (const s in eq) if (eq[s]) equippedCount++;
  $('eqTotal').innerHTML = `<b>${equippedCount}/8</b> 부위 장착<br>가방 ${state.inv.length}/24`;

  /* 가방 */
  const grid = $('bagGrid');
  grid.innerHTML = '';
  if (!state.inv.length) {
    grid.innerHTML = '<div class="bag-empty">가방이 비어 있습니다. 몬스터를 처치해 장비를 모으세요.</div>';
  } else {
    const order = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
    const items = state.inv.slice().sort((a, b) => order[a.rarity] - order[b.rarity]);
    items.forEach(it => {
      const r = RARITY_BY_ID[it.rarity];
      const d = document.createElement('div');
      d.className = 'bag-item ' + it.rarity;
      d.innerHTML = `<span class="bi-name" style="color:${r.color}">${it.name}</span>
        <span class="bi-slot">${SLOT_BY_ID[it.slot].name}</span>
        <span class="bi-atk">${it.atk ? '공' + it.atk : it.def ? '방' + it.def : it.hp ? '생' + it.hp : ''}</span>`;
      d.addEventListener('click', () => equipItem(it));
      d.addEventListener('mouseenter', (e) => showTooltip(e, itemTooltip(it)));
      d.addEventListener('mousemove', moveTooltip);
      d.addEventListener('mouseleave', hideTooltip);
      grid.appendChild(d);
    });
  }
  $('bagCount').textContent = state.inv.length + ' / 24';
}

function showTooltip(ev, html) {
  const t = $('itemTooltip');
  t.innerHTML = html;
  t.classList.remove('hidden');
  t.classList.add('show');
  moveTooltip(ev);
}
function moveTooltip(ev) {
  const t = $('itemTooltip');
  if (!t || t.classList.contains('hidden')) return;
  const pad = 14;
  let x = ev.clientX + pad, y = ev.clientY + pad;
  if (x + 250 > window.innerWidth) x = ev.clientX - 250;
  if (y + 140 > window.innerHeight) y = ev.clientY - 140;
  t.style.left = x + 'px';
  t.style.top = y + 'px';
}
function hideTooltip() {
  const t = $('itemTooltip');
  if (!t) return;
  t.classList.add('hidden');
  t.classList.remove('show');
}

/* ---------- 패널 토글 ---------- */
function syncPanelState() {
  const open = !$('charPanel').classList.contains('hidden') || !$('mapPanel').classList.contains('hidden') || !$('helpPanel').classList.contains('hidden');
  document.body.classList.toggle('panel-open', open);
}
function toggleCharPanel(force) {
  const p = $('charPanel');
  const show = force !== undefined ? force : p.classList.contains('hidden');
  p.classList.toggle('hidden', !show);
  if (show) { renderCharPanel(); $('helpPanel').classList.add('hidden'); $('mapPanel').classList.add('hidden'); }
  syncPanelState();
}
function toggleMap(force) {
  const p = $('mapPanel');
  const show = force !== undefined ? force : p.classList.contains('hidden');
  p.classList.toggle('hidden', !show);
  if (show) { drawBigMap(); $('charPanel').classList.add('hidden'); $('helpPanel').classList.add('hidden'); }
  syncPanelState();
}

/* ---------- 월드 맵 그리기 ---------- */
function buildMapCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = MAP_SIZE;
  const g = c.getContext('2d');
  /* 지역 바탕 */
  const grd = g.createLinearGradient(0, 0, 0, MAP_SIZE);
  grd.addColorStop(0, '#7c2f22');
  grd.addColorStop(0.20, '#5a2a22');
  grd.addColorStop(0.36, '#4c4436');
  grd.addColorStop(0.52, '#4a5238');
  grd.addColorStop(0.70, '#5c7238');
  grd.addColorStop(1, '#6d8540');
  g.fillStyle = grd; g.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

  /* 지형 얼룩 */
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * MAP_SIZE, y = Math.random() * MAP_SIZE;
    const r = rnd(18, 90);
    const zn = y / MAP_SIZE;
    g.globalAlpha = 0.06 + Math.random() * 0.07;
    g.fillStyle = zn < 0.25 ? '#2a1410' : zn < 0.45 ? '#2a2a20' : zn < 0.7 ? '#3f5230' : '#7d9448';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  /* 숲 점 */
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * MAP_SIZE, y = Math.random() * MAP_SIZE;
    const zz = (y / MAP_SIZE) * 400 - 200;
    if (zz < -110) continue;
    g.globalAlpha = 0.35;
    g.fillStyle = zz > -40 ? (Math.random() < 0.25 ? '#8a6a2a' : '#2f4a22') : '#3a3a2a';
    g.beginPath(); g.arc(x, y, rnd(1.4, 3.2), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;

  /* 길 */
  const px = (x) => (x + 200) * MAP_PX, py = (z) => (z + 200) * MAP_PX;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(30,22,12,.55)'; g.lineWidth = 13;
  g.beginPath();
  PATH_SAMPLES.forEach((p, i) => { i ? g.lineTo(px(p.x), py(p.z)) : g.moveTo(px(p.x), py(p.z)); });
  g.stroke();
  g.strokeStyle = '#b39468'; g.lineWidth = 8;
  g.beginPath();
  PATH_SAMPLES.forEach((p, i) => { i ? g.lineTo(px(p.x), py(p.z)) : g.moveTo(px(p.x), py(p.z)); });
  g.stroke();
  g.strokeStyle = 'rgba(230,205,160,.5)'; g.lineWidth = 2.5;
  g.beginPath();
  PATH_SAMPLES.forEach((p, i) => { i ? g.lineTo(px(p.x), py(p.z)) : g.moveTo(px(p.x), py(p.z)); });
  g.stroke();

  /* 폐허 표식 */
  const ruinIcons = [[-30, -55], [8, -80], [34, -112], [-58, -66]];
  ruinIcons.forEach(([x, z]) => {
    g.fillStyle = 'rgba(200,190,170,.65)';
    g.fillRect(px(x) - 6, py(z) - 8, 12, 16);
    g.fillRect(px(x) - 10, py(z) - 10, 20, 4);
  });
  /* 요새 */
  const fx = px(2), fz = py(-176);
  g.fillStyle = '#2a1414';
  g.fillRect(fx - 42, fz - 26, 84, 52);
  g.fillStyle = '#6a2a20';
  for (let i = 0; i < 5; i++) g.fillRect(fx - 40 + i * 18, fz - 34, 11, 12);
  g.fillStyle = '#ffb060';
  g.beginPath(); g.arc(fx, fz + 8, 7, 0, TAU); g.fill();

  /* 캠프 */
  g.fillStyle = '#e0c080';
  g.beginPath(); g.arc(px(CFG.spawn.x), py(CFG.spawn.z), 6, 0, TAU); g.fill();

  /* 지역 이름 */
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,240,205,.85)';
  g.font = 'bold 26px Georgia, serif';
  g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 8;
  g.fillText('구릉지 초원', px(-70), py(60));
  g.fillText('저주받은 폐허', px(-40), py(-80));
  g.fillText('화산 요새', px(2), py(-155));
  g.shadowBlur = 0;

  /* 테두리 */
  g.strokeStyle = 'rgba(20,14,8,.8)'; g.lineWidth = 10; g.strokeRect(0, 0, MAP_SIZE, MAP_SIZE);
  mapCanvas = c;
  mmCtx = $('minimap').getContext('2d');
}

function drawMinimap() {
  if (!mmCtx || !player) return;
  const S = 360, R = S / 2;
  const zoom = 2.55; /* px per world unit */
  mmCtx.clearRect(0, 0, S, S);
  mmCtx.save();
  mmCtx.beginPath(); mmCtx.arc(R, R, R - 3, 0, TAU); mmCtx.clip();
  mmCtx.fillStyle = '#0d150e'; mmCtx.fillRect(0, 0, S, S);
  /* 맵 이미지 */
  const sw = S / zoom * MAP_PX;
  const sx = (player.pos.x + 200) * MAP_PX - sw / 2;
  const sy = (player.pos.z + 200) * MAP_PX - sw / 2;
  mmCtx.drawImage(mapCanvas, sx, sy, sw, sw, 0, 0, S, S);

  const toScreen = (wx, wz) => ({ x: R + (wx - player.pos.x) * zoom, y: R + (wz - player.pos.z) * zoom });
  /* 픽업 */
  for (const pk of pickups) {
    if (pk.collected) continue;
    const p = toScreen(pk.pos.x, pk.pos.z);
    mmCtx.fillStyle = '#ffd76a';
    mmCtx.beginPath(); mmCtx.arc(p.x, p.y, 3.6, 0, TAU); mmCtx.fill();
  }
  /* 몬스터 */
  for (const m of mobs) {
    if (!m.alive) continue;
    const p = toScreen(m.pos.x, m.pos.z);
    if (Math.hypot(p.x - R, p.y - R) > R - 6) continue;
    mmCtx.fillStyle = m.boss ? '#ff5522' : m.aggro ? '#ff7040' : '#d83a2a';
    mmCtx.beginPath(); mmCtx.arc(p.x, p.y, m.boss ? 5.5 : 3, 0, TAU); mmCtx.fill();
  }
  /* 플레이어 */
  mmCtx.save();
  mmCtx.translate(R, R);
  mmCtx.rotate(-(player.yaw) + Math.PI);
  mmCtx.fillStyle = '#ffe9a8';
  mmCtx.strokeStyle = '#3a2a10'; mmCtx.lineWidth = 2;
  mmCtx.beginPath();
  mmCtx.moveTo(0, -10); mmCtx.lineTo(7, 8); mmCtx.lineTo(0, 4); mmCtx.lineTo(-7, 8);
  mmCtx.closePath(); mmCtx.fill(); mmCtx.stroke();
  mmCtx.restore();
  mmCtx.restore();
  /* 테두리 그림자 */
  mmCtx.beginPath(); mmCtx.arc(R, R, R - 3, 0, TAU);
  mmCtx.strokeStyle = 'rgba(0,0,0,.6)'; mmCtx.lineWidth = 6; mmCtx.stroke();

  $('mmCoords').textContent = coordText(player.pos.x, player.pos.z);
  $('mmZone').textContent = ZONES[zoneAt(player.pos.x, player.pos.z)].name;
}

function drawBigMap() {
  const c = $('bigMap');
  if (!c || !mapCanvas) return;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(mapCanvas, 0, 0, c.width, c.height);
  const sx = c.width / MAP_SIZE, sz = c.height / MAP_SIZE;
  pickups.forEach(pk => {
    if (pk.collected) return;
    g.fillStyle = '#ffd76a';
    g.beginPath(); g.arc((pk.pos.x + 200) * MAP_PX * sx, (pk.pos.z + 200) * MAP_PX * sz, 5, 0, TAU); g.fill();
  });
  /* 플레이어 */
  const pxp = (player.pos.x + 200) * MAP_PX * sx, pyp = (player.pos.z + 200) * MAP_PX * sz;
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.arc(pxp, pyp, 6, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#ffe9a8';
  g.font = '16px Georgia, serif'; g.textAlign = 'center';
  g.fillText('나', pxp, pyp - 12);
}

/* ---------- 퀘스트 오브젝트 ---------- */
const PICKUP_DEFS = [
  { kind: 'chest', zone: 0, spots: [[-96, 40], [-56, 4], [-120, 92]] },
  { kind: 'crystal', zone: 1, spots: [[-40, -62], [16, -86], [32, -118], [-58, -98]] }
];
function spawnPickups() {
  PICKUP_DEFS.forEach(def => {
    def.spots.forEach(([x, z]) => {
      const y = terrainHeight(x, z);
      const grp = new T.Group();
      grp.position.set(x, y, z);
      if (def.kind === 'chest') {
        const body = mesh(new T.BoxGeometry(0.72, 0.5, 0.5), std(0x6a4a28, 0.85, 0.05), 0, 0.25, 0);
        const lid = mesh(new T.BoxGeometry(0.76, 0.22, 0.54), std(0x7a5a32, 0.8, 0.08), 0, 0.58, 0);
        const band = mesh(new T.BoxGeometry(0.78, 0.08, 0.56), std(0xc9a24b, 0.4, 0.85), 0, 0.45, 0);
        grp.add(body, lid, band);
      } else {
        const cr = mesh(new T.OctahedronGeometry(0.34, 0), std(0x9f7aff, 0.15, 0.3, 0x7a4ae0, 1.1), 0, 0.7, 0);
        cr.scale.set(0.8, 1.6, 0.8);
        grp.add(cr);
        grp.userData.crystal = cr;
      }
      const glow = new T.Sprite(new T.SpriteMaterial({ map: GLOW_TEX, color: def.kind === 'chest' ? 0xffc266 : 0xa07aff, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }));
      glow.scale.setScalar(2.4); glow.position.y = 0.7; grp.add(glow);
      grp.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
      scene.add(grp);
      const questId = def.kind === 'chest' ? 'q_chest' : 'q_crystal';
      pickups.push({ kind: def.kind, zone: def.zone, pos: new T.Vector3(x, y, z), group: grp, collected: false, questId, glow });
    });
  });
}
function updatePickups(dt, t) {
  for (const pk of pickups) {
    if (pk.collected) continue;
    pk.group.position.y = pk.pos.y + Math.sin(t * 2 + pk.pos.x) * 0.06;
    if (pk.group.userData.crystal) pk.group.userData.crystal.rotation.y += dt * 1.2;
    pk.group.children.forEach(ch => { if (ch.isSprite) ch.material.opacity = 0.55 + Math.sin(t * 2.4 + pk.pos.z) * 0.2; });
    if (state.doneQuests[pk.questId]) { pk.group.visible = false; continue; }
    if (player && !player.dead && player.pos.distanceTo(pk.pos) < 2.4) {
      pk.collected = true;
      pk.group.visible = false;
      glowSprite(new T.Vector3(pk.pos.x, pk.pos.y + 1, pk.pos.z), pk.kind === 'chest' ? 0xffc266 : 0xa07aff, 4, 0.8, 1.2);
      toast(pk.kind === 'chest' ? '궤짝을 회수했습니다.' : '고대 수정을 회수했습니다.', 'good');
      creditQuest('collect', pk.kind);
      if (Math.random() < 0.75) dropLootSimple(pk.pos, pk.zone + 3);
    }
  }
}
function dropLootSimple(pos, ilvl) {
  const it = makeItem(null, Math.max(2, ilvl + state.lvl * 0.4));
  const r = RARITY_BY_ID[it.rarity];
  glowSprite(new T.Vector3(pos.x, pos.y + 1, pos.z), r.glow, 3, 0.7, 1.2);
  addItem(it);
}

/* ---------- 미니맵/퀘스트 주기 갱신 ---------- */
let mmT = 0;
function updateHUDTick(dt) {
  mmT += dt;
  if (mmT > 0.1) { mmT = 0; if (player) drawMinimap(); }
  updateCooldowns();
  /* 버프 타이머 */
  let bchanged = false;
  for (let i = buffs.length - 1; i >= 0; i--) {
    buffs[i].t -= dt;
    bchanged = true;
    if (buffs[i].t <= 0) buffs.splice(i, 1);
  }
  if (bchanged && Math.floor(gameTime * 2) % 2 === 0) renderBuffs();
}
