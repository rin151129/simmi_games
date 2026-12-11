/* ============================================================
   수수 포에버 3D — 정통 3인칭 MMORPG (Three.js r158)
   Part 1 · 코어 유틸 · 데이터(직업/아이템/몹/퀘스트) · 저장
   ============================================================ */
(function () {
'use strict';
const T = THREE;
const $ = (id) => document.getElementById(id);
const isMobile = () => window.innerWidth < 760 || /Android|iPhone|iPad/i.test(navigator.userAgent);

/* ---------- 수학 유틸 ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmt = (n) => Math.round(n).toLocaleString('ko-KR');

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const RNG = mulberry32(20261211);
const wr = (a = 0, b = 1) => a + (b - a) * RNG();

/* 값 노이즈 */
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, y * f); f *= 2.02; amp *= 0.5; }
  return s;
}

/* ---------- 게임 상수 ---------- */
const CFG = {
  worldHalf: 200,
  spawn: { x: -69.6, z: 0 },
  camDist: 6.6,
  camDistMin: 3.6,
  camDistMax: 17,
  walk: 6.2,
  run: 10.4,
  gravity: 26,
  saveKey: 'susuForever3D.v3'
};

/* ---------- 직업 ---------- */
const CLASSES = {
  warrior: {
    id: 'warrior', name: '전사', en: 'Warrior', color: '#c2553c', tint: 0xb8442e, accent: 0xe2c184,
    hp: 240, mp: 70, atk: 15, def: 10, weapon: 'sword',
    skin: 0xd9ab88, hair: 0x3a2418, cloth: 0x7d1f1a, cloth2: 0x2c2320, metal: 0xb9b3a6, cloak: 0x6d1a16,
    blurb: '대검과 방패 · 강인한 근접전',
    skills: [
      { id: 'whirl', name: '회전베기', key: '1', cd: 7, mana: 16, range: 4.6, icon: 'whirl',
        desc: '검을 크게 휘둘러 주변 5m의 적을 한 번에 베어냅니다. (피해 165%)' },
      { id: 'charge', name: '돌진', key: '2', cd: 12, mana: 12, range: 14, icon: 'charge',
        desc: '대상에게 순식간에 돌진해 강타합니다. (피해 215% · 1.3초 기절)' },
      { id: 'shout', name: '전투의 함성', key: '3', cd: 20, mana: 22, range: 9, icon: 'shout',
        desc: '12초간 내 공격력 25% 상승, 주변 적에게 80% 피해를 줍니다.' }
    ]
  },
  mage: {
    id: 'mage', name: '마법사', en: 'Mage', color: '#5f7ee8', tint: 0x3f5bd0, accent: 0x9fd8ff,
    hp: 175, mp: 220, atk: 17, def: 4, weapon: 'staff',
    skin: 0xe3bb9a, hair: 0xe8e2d2, cloth: 0x2f2b6e, cloth2: 0x1b1a3a, metal: 0x6d78c8, cloak: 0x241f52,
    blurb: '수정 지팡이 · 광역 화염과 냉기',
    skills: [
      { id: 'fireball', name: '화염구', key: '1', cd: 3.5, mana: 20, range: 26, icon: 'fire',
        desc: '불덩이를 날려 맞은 적과 주변 4m에 폭발 피해를 줍니다. (피해 240%)' },
      { id: 'frost', name: '얼음화살', key: '2', cd: 2.2, mana: 12, range: 26, icon: 'frost',
        desc: '얼음 화살을 쏘아 175% 피해, 3초간 이동 속도를 55% 늦춥니다.' },
      { id: 'meteor', name: '유성 낙하', key: '3', cd: 16, mana: 38, range: 24, icon: 'meteor',
        desc: '하늘에서 유성을 떨어뜨려 반경 7m에 380% 광역 피해를 줍니다.' }
    ]
  },
  hunter: {
    id: 'hunter', name: '사냥꾼', en: 'Hunter', color: '#4fa463', tint: 0x3f8a4f, accent: 0xd8c08a,
    hp: 205, mp: 130, atk: 16, def: 7, weapon: 'bow',
    skin: 0xd7a67e, hair: 0x2a1c12, cloth: 0x35502c, cloth2: 0x3a2a1c, metal: 0x8a7a55, cloak: 0x2d3d24,
    blurb: '장궁과 덫 · 빠른 연사',
    skills: [
      { id: 'multi', name: '연속 사격', key: '1', cd: 4, mana: 14, range: 30, icon: 'multi',
        desc: '화살 3발을 빠르게 연사해 각각 105% 피해를 줍니다.' },
      { id: 'trap', name: '가시 덫', key: '2', cd: 10, mana: 16, range: 6, icon: 'trap',
        desc: '발밑에 가시 덫을 설치합니다. 밟은 적은 150% 피해 · 2.5초 속박.' },
      { id: 'volley', name: '화살 폭우', key: '3', cd: 17, mana: 30, range: 26, icon: 'volley',
        desc: '지정 지역에 화살비를 내려 4초간 광역 피해를 줍니다.' }
    ]
  }
};

/* ---------- 장비 슬롯 / 등급 ---------- */
const SLOTS = [
  { id: 'head', name: '머리', short: '머리' },
  { id: 'shoulder', name: '어깨', short: '어깨' },
  { id: 'chest', name: '몸통', short: '몸통' },
  { id: 'pants', name: '바지', short: '바지' },
  { id: 'legs', name: '다리', short: '다리' },
  { id: 'neck', name: '목걸이', short: '목걸이' },
  { id: 'ring', name: '반지', short: '반지' },
  { id: 'weapon', name: '무기', short: '무기' }
];
const SLOT_BY_ID = {}; SLOTS.forEach(s => SLOT_BY_ID[s.id] = s);

const RARITIES = [
  { id: 'common', name: '일반', color: '#ddd6c6', glow: 0x9d9a8a, mult: 1.00, tier: 0 },
  { id: 'uncommon', name: '고급', color: '#57d96f', glow: 0x33b957, mult: 1.38, tier: 1 },
  { id: 'rare', name: '희귀', color: '#5a9dff', glow: 0x2a6ce0, mult: 1.85, tier: 2 },
  { id: 'epic', name: '영웅', color: '#bb7bff', glow: 0x8a3ce0, mult: 2.45, tier: 3 },
  { id: 'legendary', name: '전설', color: '#ffb648', glow: 0xff8a1e, mult: 3.30, tier: 4 }
];
const RARITY_BY_ID = {}; RARITIES.forEach(r => RARITY_BY_ID[r.id] = r);

const ITEM_NAMES = {
  head: { warrior: ['녹슨 투구', '사슬 투구', '기사단 투구', '전장의 투구', '불꽃 군주의 투구'], mage: ['낡은 두건', '학자의 두건', '수정 관', '대마법사 관', '별의 관'], hunter: ['가죽 모자', '추적자 모자', '매의 두건', '바람의 모자', '정찰대장 모자'] },
  shoulder: { warrior: ['낡은 어깨받이', '철제 어깨갑주', '기사단 어깨갑주', '전장의 어깨갑주', '불꽃 어깨갑주'], mage: ['천 어깨망토', '학자의 어깨걸이', '룬 어깨장식', '대마법사 어깨장식', '별빛 어깨장식'], hunter: ['가죽 어깨받이', '추적자 어깨받이', '매의 어깨장식', '바람의 어깨장식', '정찰대장 어깨장식'] },
  chest: { warrior: ['여행자 조끼', '사슬 흉갑', '기사단 흉갑', '전장의 판금', '불꽃 군주의 심장'], mage: ['낡은 로브', '학자의 로브', '수정 로브', '대마법사 로브', '영원한 로브'], hunter: ['가죽 조끼', '추적자 조끼', '매의 사슬조끼', '바람의 조끼', '정찰대장 조끼'] },
  pants: { warrior: ['가죽 각반', '철제 다리갑옷', '기사단 각반', '전장의 판금각반', '불꽃 각반'], mage: ['천 바지', '학자의 바지', '수정 각반', '대마법사 바지', '별빛 각반'], hunter: ['가죽 바지', '추적자 바지', '매의 각반', '바람의 각반', '정찰대장 각반'] },
  legs: { warrior: ['낡은 장화', '철제 정강이', '기사단 장화', '전장의 장화', '불꽃 장화'], mage: ['천 신발', '학자의 신발', '수정 장화', '대마법사 장화', '별빛 장화'], hunter: ['가죽 장화', '추적자 장화', '매의 장화', '바람의 장화', '정찰대장 장화'] },
  weapon: { warrior: ['녹슨 대검', '기사단 대검', '용맹의 대검', '전장의 대검', '불꽃 군주의 대검'], mage: ['나무 지팡이', '학자의 지팡이', '수정 지팡이', '대마법사 지팡이', '별의 지팡이'], hunter: ['사냥용 단궁', '추적자의 장궁', '매의 장궁', '바람의 장궁', '정찰대장의 장궁'] },
  neck: { warrior: ['뼈 목걸이', '은빛 목걸이', '전사의 목걸이', '용맹의 목걸이', '불꽃 목걸이'], mage: ['구슬 목걸이', '수정 목걸이', '룬 목걸이', '대마법사 목걸이', '별빛 목걸이'], hunter: ['이빨 목걸이', '가죽 목걸이', '매의 목걸이', '바람의 목걸이', '정찰대장 목걸이'] },
  ring: { warrior: ['구리 반지', '은빛 반지', '전사의 반지', '용맹의 반지', '불꽃 반지'], mage: ['낡은 반지', '수정 반지', '룬 반지', '대마법사 반지', '별빛 반지'], hunter: ['뼈 반지', '가죽 반지', '매의 반지', '바람의 반지', '정찰대장 반지'] }
};
const RARITY_NAME_IDX = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

let itemUid = 1;
const shuffleBag = { order: [], fill() { this.order = SLOTS.map(s => s.id); for (let i = this.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; } } };

function rollRarity(ilvl, boost) {
  const l = clamp(ilvl, 1, 20) + (boost || 0);
  const table = [
    clamp(62 - l * 2.4, 18, 70),
    clamp(25 + l * 0.2, 16, 34),
    clamp(8 + l * 1.15, 6, 26),
    clamp(2.2 + l * 0.72, 1, 15),
    clamp(0.35 + l * 0.3, 0.3, 6)
  ];
  const tot = table.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < table.length; i++) { r -= table[i]; if (r <= 0) return RARITIES[i]; }
  return RARITIES[0];
}

function nextSlot() {
  if (!shuffleBag.order.length) shuffleBag.fill();
  return shuffleBag.order.pop();
}

function makeItem(slotId, ilvl, rarity) {
  slotId = slotId || nextSlot();
  const rar = rarity || rollRarity(ilvl);
  const cls = state.cls || 'warrior';
  const names = ITEM_NAMES[slotId][cls] || ITEM_NAMES[slotId].warrior;
  const name = names[RARITY_NAME_IDX[rar.id]];
  const base = (2.2 + ilvl * 1.05) * rar.mult;
  const it = {
    uid: 'i' + (itemUid++), slot: slotId, name, rarity: rar.id, ilvl,
    atk: 0, def: 0, hp: 0, mp: 0, crit: 0
  };
  const atkSlots = { weapon: 2.1, ring: 0.9, neck: 0.75, shoulder: 0.5, head: 0.4 };
  const defSlots = { chest: 1.5, pants: 1.15, head: 1.0, shoulder: 0.95, legs: 0.7, neck: 0.25, ring: 0.25 };
  if (atkSlots[slotId]) it.atk = Math.max(1, Math.round(base * atkSlots[slotId] * rnd(0.9, 1.12)));
  if (defSlots[slotId]) it.def = Math.max(1, Math.round(base * defSlots[slotId] * rnd(0.9, 1.12)));
  if (slotId === 'chest' || slotId === 'head' || slotId === 'pants') it.hp = Math.round(base * (slotId === 'chest' ? 11 : 6) * rnd(0.85, 1.15));
  if (slotId === 'neck' || slotId === 'ring') { it.crit = +(0.01 + rar.tier * 0.012 + rnd(0, 0.012)).toFixed(3); it.mp = Math.round(base * 2.2); }
  if (slotId === 'weapon' && rar.tier >= 2) it.crit = +(0.01 + rar.tier * 0.008).toFixed(3);
  if (slotId === 'legs') it.def += Math.round(base * 0.3);
  return it;
}

function itemScore(it) { return it ? (it.atk || 0) * 2.2 + (it.def || 0) * 1.6 + (it.hp || 0) * 0.22 + (it.crit || 0) * 260 + (it.mp || 0) * 0.06 : 0; }
function itemTooltip(it) {
  if (!it) return '';
  const r = RARITY_BY_ID[it.rarity];
  const lines = [`<b style="color:${r.color}">${it.name}</b>`, `<span style="color:#a99a78">${SLOT_BY_ID[it.slot].name} · ${r.name} · ${it.ilvl}레벨</span>`];
  if (it.atk) lines.push(`공격력 +${it.atk}`);
  if (it.def) lines.push(`방어력 +${it.def}`);
  if (it.hp) lines.push(`생명력 +${it.hp}`);
  if (it.mp) lines.push(`마나 +${it.mp}`);
  if (it.crit) lines.push(`치명타 +${(it.crit * 100).toFixed(1)}%`);
  return lines.join('<br>');
}

/* ---------- 몬스터 정의 ---------- */
const MOB_TYPES = {
  wolf: { name: '굶주린 늑대', lvl: 3, hp: 92, dmg: 9, atkSpeed: 1.9, speed: 4.4, aggro: 13, zone: 0, xp: 24, scale: 1, loot: 0.55, kind: 'beast' },
  boar: { name: '성난 멧돼지', lvl: 4, hp: 135, dmg: 12, atkSpeed: 2.2, speed: 3.8, aggro: 12, zone: 0, xp: 30, scale: 1.05, loot: 0.6, kind: 'beast' },
  skeleton: { name: '되살아난 해골', lvl: 6, hp: 168, dmg: 15, atkSpeed: 2.0, speed: 3.6, aggro: 14, zone: 1, xp: 42, scale: 1, loot: 0.65, kind: 'undead' },
  wraith: { name: '폐허의 원혼', lvl: 7, hp: 150, dmg: 18, atkSpeed: 2.4, speed: 3.2, aggro: 15, zone: 1, xp: 48, scale: 1, loot: 0.65, kind: 'spirit' },
  elemental: { name: '화염 정령', lvl: 9, hp: 235, dmg: 21, atkSpeed: 2.1, speed: 3.4, aggro: 15, zone: 2, xp: 62, scale: 1.05, loot: 0.75, kind: 'fire' },
  boss: { name: '불꽃 군주 아그니르', lvl: 12, hp: 1500, dmg: 30, atkSpeed: 1.7, speed: 3.9, aggro: 22, zone: 2, xp: 800, scale: 2.05, loot: 1, kind: 'boss', elite: true }
};

const ZONES = [
  { id: 0, name: '구릉지 초원', en: 'Golden Hills', fog: 0xbfd7e8, fogNear: 55, fogFar: 265, skyTop: 0x2f6bb0, skyHor: 0xd6e6f2, hemi: 0.65, sun: 2.5, ambient: 0x8fb3c8, quests: ['q_wolves', 'q_chest'] },
  { id: 1, name: '저주받은 폐허', en: 'Cursed Ruins', fog: 0x6a6078, fogNear: 30, fogFar: 170, skyTop: 0x2c2444, skyHor: 0x8a7c9c, hemi: 0.7, sun: 1.9, ambient: 0x8a7ca0, amb: 0.4, exp: 1.05, quests: ['q_skel', 'q_crystal'] },
  { id: 2, name: '화산 요새', en: 'Ember Citadel', fog: 0x7d3220, fogNear: 32, fogFar: 185, skyTop: 0x2a1116, skyHor: 0xc2602e, hemi: 1.18, sun: 2.4, ambient: 0xd08a60, amb: 0.9, exp: 1.28, quests: ['q_elem', 'q_boss'] }
];

const QUESTS = [
  { id: 'q_wolves', zone: 0, title: '구릉지의 늑대', obj: '굶주린 늑대 처치', kind: 'kill', target: 'wolf', need: 8, xp: 130, item: true },
  { id: 'q_chest', zone: 0, title: '잃어버린 짐', obj: '버려진 궤짝 회수', kind: 'collect', target: 'chest', need: 3, xp: 110, item: true },
  { id: 'q_skel', zone: 1, title: '폐허의 군단', obj: '되살아난 해골 처치', kind: 'kill', target: 'skeleton', need: 8, xp: 240, item: true },
  { id: 'q_crystal', zone: 1, title: '고대의 수정', obj: '폐허의 수정 회수', kind: 'collect', target: 'crystal', need: 4, xp: 210, item: true },
  { id: 'q_elem', zone: 2, title: '불의 정령', obj: '화염 정령 처치', kind: 'kill', target: 'elemental', need: 6, xp: 380, item: true },
  { id: 'q_boss', zone: 2, title: '화산 요새의 군주', obj: '불꽃 군주 아그니르 처치', kind: 'kill', target: 'boss', need: 1, xp: 900, item: true }
];
const QUEST_BY_ID = {}; QUESTS.forEach(q => QUEST_BY_ID[q.id] = q);

/* ---------- 게임 상태 ---------- */
const state = {
  cls: 'warrior', name: '수수', lvl: 1, xp: 0, xpNext: 120,
  hp: 240, maxHp: 240, mp: 70, maxMp: 70,
  atk: 15, def: 10, crit: 0.12,
  potions: 5,
  equip: { head: null, shoulder: null, chest: null, pants: null, legs: null, neck: null, ring: null, weapon: null },
  inv: [],
  quests: {}, doneQuests: {}, zone: 0, kills: 0,
  bossDead: false, started: false, dead: false,
  playtime: 0
};
function xpNeeded(l) { return Math.round(110 + Math.pow(l, 1.75) * 52); }

function recalcStats() {
  const c = CLASSES[state.cls];
  let atk = c.atk + (state.lvl - 1) * 2.6;
  let def = c.def + (state.lvl - 1) * 1.4;
  let hp = c.hp + (state.lvl - 1) * 22;
  let mp = c.mp + (state.lvl - 1) * 9;
  let crit = 0.10;
  for (const s in state.equip) {
    const it = state.equip[s]; if (!it) continue;
    atk += it.atk || 0; def += it.def || 0; hp += it.hp || 0; mp += it.mp || 0; crit += it.crit || 0;
  }
  state.atk = Math.round(atk); state.def = Math.round(def);
  state.maxHp = Math.round(hp); state.maxMp = Math.round(mp);
  state.crit = Math.min(0.6, crit);
  if (state.hp > state.maxHp) state.hp = state.maxHp;
  if (state.mp > state.maxMp) state.mp = state.maxMp;
}

/* ---------- 저장 / 복원 ---------- */
function saveGame() {
  if (!state.started || state.dead) return;
  try {
    const data = {
      v: 3, cls: state.cls, name: state.name, lvl: state.lvl, xp: state.xp,
      hp: Math.round(state.hp), mp: Math.round(state.mp),
      x: player ? +player.pos.x.toFixed(2) : CFG.spawn.x, z: player ? +player.pos.z.toFixed(2) : CFG.spawn.z,
      potions: state.potions, equip: state.equip, inv: state.inv,
      quests: state.quests, doneQuests: state.doneQuests, zone: state.zone,
      kills: state.kills, bossDead: state.bossDead, playtime: Math.round(state.playtime)
    };
    localStorage.setItem(CFG.saveKey, JSON.stringify(data));
  } catch (e) { /* 저장 실패는 조용히 */ }
}
function loadGame() {
  try {
    const raw = localStorage.getItem(CFG.saveKey);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || !d.cls) return null;
    return d;
  } catch (e) { return null; }
}
