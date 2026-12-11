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

/* ---------- 환경(배경) 텍스처 · 교차 빌보드 ---------- */
const ENV_TEX = {};
const ENV_SWAY = [];
const ENV_MATS = [];
const PLANE_UP = new T.PlaneGeometry(1, 1);
PLANE_UP.translate(0, 0.5, 0);    /* 바닥이 원점 */
let mountainMat = null;
const BEAMS = [];
const HAZES = [];

function loadEnvTextures(done) {
  const loader = new T.TextureLoader();
  const imgs = ['env_pine', 'env_maple', 'env_broadleaf', 'env_fern', 'env_grass', 'env_mountains'];
  const tiles = ['tex_grass', 'tex_dirt', 'tex_rock'];
  let left = imgs.length + tiles.length;
  const fin = () => { left--; if (left <= 0 && done) done(); };
  imgs.forEach(k => loader.load('sprites/' + k + '.png', tex => {
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    ENV_TEX[k] = tex; fin();
  }, undefined, () => fin()));
  tiles.forEach(k => loader.load('sprites/' + k + '.jpg', tex => {
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    ENV_TEX[k] = tex; fin();
  }, undefined, () => fin()));
}

/* 바람에 살짝 흔들리는 버텍스 셰이더 */
function addWindSway(mat, amp) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = { value: 0 };
    sh.uniforms.uSway = { value: amp === undefined ? 1 : amp };
    sh.vertexShader = 'uniform float uTime;\nuniform float uSway;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      {
        vec3 iOff = vec3(0.0);
        #ifdef USE_INSTANCING
          iOff = instanceMatrix[3].xyz;
        #endif
        float hgt = max(position.y, 0.0);
        float w1 = sin(uTime * 1.15 + iOff.x * 0.29 + iOff.z * 0.21);
        float w2 = sin(uTime * 2.35 + iOff.z * 0.37 + iOff.x * 0.13 + 1.7);
        float k = uSway * hgt * hgt * 0.06;
        transformed.x += (w1 * 0.72 + w2 * 0.28) * k;
        transformed.z += (w2 * 0.62 - w1 * 0.38) * k * 0.7;
      }`);
    mat.userData.shader = sh;
  };
  mat.customProgramCacheKey = () => 'susuEnvSway';
  ENV_SWAY.push(mat);
  return mat;
}

function envMat(key, opt) {
  opt = opt || {};
  const tex = ENV_TEX[key] || null;
  const at = opt.alphaTest === undefined ? 0.45 : opt.alphaTest;
  const mat = new T.MeshStandardMaterial({
    map: tex, alphaTest: at, side: T.DoubleSide,
    roughness: opt.rough === undefined ? 0.95 : opt.rough, metalness: 0,
    color: opt.color === undefined ? 0xffffff : opt.color, transparent: false
  });
  if (tex) {
    mat.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking, map: tex, alphaTest: at + 0.05, side: T.DoubleSide
    });
  }
  if (opt.sway !== 0) addWindSway(mat, opt.sway);
  ENV_MATS.push(mat);
  return mat;
}

/* 같은 나무/수풀을 90도 교차한 두 장으로 세워 입체감을 준다 */
function billboardField(key, spots, opt) {
  opt = opt || {};
  if (!spots.length) return;
  const mat = envMat(key, opt);
  const n = spots.length;
  const imA = new T.InstancedMesh(PLANE_UP, mat, n);
  const imB = new T.InstancedMesh(PLANE_UP, mat, n);
  imA.frustumCulled = false; imB.frustumCulled = false;
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  const v = new T.Vector3(), sc = new T.Vector3();
  const h0 = opt.h0 === undefined ? 2 : opt.h0, h1 = opt.h1 === undefined ? h0 * 1.3 : opt.h1;
  const aspect = opt.aspect === undefined ? 0.7 : opt.aspect;
  for (let i = 0; i < n; i++) {
    const p = spots[i];
    const x = p[0], z = p[1];
    const y = p[2] === undefined ? terrainHeight(x, z) : p[2];
    const h = h0 + Math.random() * Math.max(0.001, h1 - h0);
    const w = h * aspect * (0.9 + Math.random() * 0.22);
    const rot = p[3] === undefined ? Math.random() * TAU : p[3];
    e.set(0, rot, 0); q.setFromEuler(e);
    v.set(x, y - 0.06, z); sc.set(w, h, 1);
    m4.compose(v, q, sc); imA.setMatrixAt(i, m4);
    e.set(0, rot + Math.PI / 2, 0); q.setFromEuler(e);
    m4.compose(v, q, sc); imB.setMatrixAt(i, m4);
    if (opt.tintFn) {
      const c = opt.tintFn(x, z, i);
      if (c) { imA.setColorAt(i, c); imB.setColorAt(i, c); }
    }
  }
  imA.castShadow = imB.castShadow = opt.shadow !== false;
  imA.receiveShadow = imB.receiveShadow = true;
  scene.add(imA); scene.add(imB);
}

/* 햇살 빛줄기 텍스처 */
function makeBeamTexture() {
  const W = 128, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, 'rgba(255,246,214,0.85)');
  grd.addColorStop(0.35, 'rgba(255,232,180,0.30)');
  grd.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = x / (W - 1);
      const f = Math.pow(Math.sin(Math.PI * t), 1.6);
      d[(y * W + x) * 4 + 3] *= f;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/* 따뜻한 아침 빛줄기 · 원경 안개 */
function buildAtmosphere() {
  const beamTex = makeBeamTexture();
  const sunAz = Math.atan2(0.72, 0.55);
  for (let i = 0; i < 8; i++) {
    const a = sunAz + wr(-0.55, 0.55);
    const r = wr(105, 215);
    const mat = new T.SpriteMaterial({
      map: beamTex, color: 0xffe9bc, transparent: true, opacity: wr(0.05, 0.12),
      blending: T.AdditiveBlending, depthWrite: false, fog: false
    });
    const sp = new T.Sprite(mat);
    sp.position.set(Math.cos(a) * r, wr(52, 92), Math.sin(a) * r);
    sp.scale.set(wr(24, 58), wr(120, 210), 1);
    sp.userData.ph = wr(0, TAU);
    sp.userData.baseOp = mat.opacity;
    scene.add(sp); BEAMS.push(sp);
  }
  for (let i = 0; i < 5; i++) {
    const a = sunAz + wr(-0.9, 0.9);
    const r = wr(150, 250);
    const mat = new T.SpriteMaterial({
      map: GLOW_TEX, color: 0xffdcae, transparent: true, opacity: 0.10,
      blending: T.AdditiveBlending, depthWrite: false, fog: false
    });
    const sp = new T.Sprite(mat);
    sp.position.set(Math.cos(a) * r, wr(10, 34), Math.sin(a) * r);
    sp.scale.setScalar(wr(120, 240));
    sp.userData.ph = wr(0, TAU);
    sp.userData.baseOp = mat.opacity;
    scene.add(sp); HAZES.push(sp);
  }
}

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

  sun = new T.DirectionalLight(0xfff0d2, 2.4);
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
  /* 잔디 텍스처에 곱해지는 지역별 색조(밝게 유지) */
  const tintGrassA = new T.Color(0xf6f8ea), tintGrassB = new T.Color(0xd8dc9a);
  const tintRuin = new T.Color(0x6c626e), tintRuinB = new T.Color(0x433c48);
  const tintAsh = new T.Color(0x5c3630), tintLava = new T.Color(0x7c3a24);
  const tintRock = new T.Color(0xb8b4ac), tintDirt = new T.Color(0xd8b78e);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    const zn = zoneAt(x, z);
    const p = pathNearest(x, z);
    const n1 = fbm(x * 0.07 + 3, z * 0.07 + 7, 3);
    const n2 = fbm(x * 0.21, z * 0.21, 2);

    if (zn === 0) {
      c.copy(tintGrassA).lerp(tintGrassB, clamp(n1 * 1.4 - 0.2, 0, 1));
      c.offsetHSL(0, 0, (n2 - 0.5) * 0.10);
    } else if (zn === 1) {
      c.copy(tintRuin).lerp(tintRuinB, clamp(n1 * 1.2 - 0.15, 0, 1) * 0.8);
      c.offsetHSL(0, -0.05, (n2 - 0.5) * 0.08);
    } else {
      c.copy(tintAsh).lerp(tintLava, clamp(n1 * 1.3 - 0.3, 0, 1) * 0.8);
      c.offsetHSL(0, 0.06, (n2 - 0.5) * 0.06);
    }
    /* 경사면 바위 */
    const hx = terrainHeight(x + 1.6, z) - h, hz = terrainHeight(x, z + 1.6) - h;
    const slope = Math.min(1, Math.hypot(hx, hz) / 2.3);
    if (slope > 0.22) c.lerp(tintRock, smoothstep(0.22, 0.8, slope) * 0.85);
    /* 산책로 주변 흙색 */
    if (p.dist < 5.6) {
      const t = smoothstep(5.6, 3.4, p.dist);
      c.lerp(tintDirt, t * 0.85);
    }
    c.offsetHSL(0, 0, (n2 - 0.5) * 0.03);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const gTex = ENV_TEX.tex_grass || null;
  if (gTex) { gTex.wrapS = gTex.wrapT = T.MirroredRepeatWrapping; gTex.repeat.set(150, 150); }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map: gTex, roughness: 0.97, metalness: 0.0 });
  terrainMesh = new T.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  /* 먼 산맥 — 그려진 파노라마 실루엣 링 */
  const mTex = ENV_TEX.env_mountains || null;
  if (mTex) {
    mTex.wrapS = T.RepeatWrapping; mTex.wrapT = T.ClampToEdgeWrapping;
    mTex.repeat.set(4, 1);
  }
  mountainMat = new T.MeshBasicMaterial({
    map: mTex, transparent: true, alphaTest: 0.5, side: T.BackSide,
    depthWrite: false, fog: false, color: 0xd6e2ee
  });
  const mGeo = new T.CylinderGeometry(470, 470, 84, 96, 1, true);
  const mMesh = new T.Mesh(mGeo, mountainMat);
  mMesh.position.y = 29;
  mMesh.renderOrder = -1;
  mMesh.frustumCulled = false;
  scene.add(mMesh);
}

/* ---------- 돌길 리본 ---------- */
function buildPath() {
  const geos = [];
  const W = 3.5;
  const N = PATH_LEN;
  const posArr = [], colArr = [], idxArr = [], uvArr = [];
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
      const base = zn === 0 ? [1.0, 0.90, 0.74] : zn === 1 ? [0.80, 0.78, 0.74] : [0.74, 0.52, 0.42];
      const j = 0.86 + n * 0.28;
      colArr.push(base[0] * j, base[1] * j, base[2] * j);
      uvArr.push(k / 2, i * 0.34);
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
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idxArr);
  geo.computeVertexNormals();
  const dTex = ENV_TEX.tex_dirt || null;
  if (dTex) { dTex.wrapS = dTex.wrapT = T.MirroredRepeatWrapping; dTex.repeat.set(1, 1); }
  pathMesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, map: dTex, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1 }));
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);

  /* 길 위 판석 */
  const slabGeo = new T.BoxGeometry(0.92, 0.06, 0.72);
  paintGeo(slabGeo, 0xefe6d6, 0.10);
  const rTex = ENV_TEX.tex_rock || null;
  const slabMat = new T.MeshStandardMaterial({ vertexColors: true, map: rTex, roughness: 0.95 });
  const slabM = [];
  for (let i = 0; i < 300; i++) {
    const p = PATH_SAMPLES[Math.floor(wr(0, PATH_LEN - 1))];
    const ox = wr(-2.6, 2.6), oz = wr(-1.4, 1.4);
    const x = p.x + ox, z = p.z + oz;
    const m = new T.Matrix4();
    m.compose(new T.Vector3(x, terrainHeight(x, z) + 0.02, z), new T.Quaternion().setFromEuler(new T.Euler(0, wr(0, TAU), 0)), new T.Vector3(wr(0.6, 1.1), 1, wr(0.6, 1.05)));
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

function makeRockGeo(seed) {
  const g = new T.IcosahedronGeometry(1, 2);
  const pos = g.attributes.position;
  const v = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = (fbm(v.x * 1.7 + seed, v.z * 1.7 + seed * 0.7, 3) - 0.5) * 0.6
            + (fbm(v.y * 2.4 + seed, v.x * 2.4 + seed, 2) - 0.5) * 0.32;
    const s = 1 + n;
    pos.setXYZ(i, v.x * s, v.y * s * 0.82, v.z * s);
  }
  g.computeVertexNormals();
  return g;
}

function buildForest() {
  /* ── 소나무 숲 (일러스트 교차 카드) ── */
  const pinePos = scatterPositions(150, 0, 7, [[CFG.spawn.x, CFG.spawn.z, 12], [8, -60, 10]]);
  for (let i = 3; i < PATH_LEN - 4; i += 5) {
    const p = PATH_SAMPLES[i];
    if (zoneAt(p.x, p.z) > 0) continue;
    const p0 = PATH_SAMPLES[i - 1], p2 = PATH_SAMPLES[i + 1];
    const tx = p2.x - p0.x, tz = p2.z - p0.z, l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    for (const side of [-1, 1]) {
      if (wr(0, 1) > 0.78) continue;
      const off = wr(11, 27);
      const x = p.x + nx * off * side + wr(-2, 2), z = p.z + nz * off * side + wr(-2, 2);
      pinePos.push([x, z]);
      if (wr(0, 1) < 0.4) {
        const off2 = off + wr(4, 9);
        const x2 = p.x + nx * off2 * side, z2 = p.z + nz * off2 * side;
        pinePos.push([x2, z2]);
      }
    }
  }
  pinePos.forEach(p => TREES.push([p[0], p[1], 1.9]));
  billboardField('env_pine', pinePos, {
    h0: 7.2, h1: 11.5, aspect: 0.53, sway: 0.8,
    tintFn: () => new T.Color(0.86 + Math.random() * 0.2, 0.9 + Math.random() * 0.14, 0.8 + Math.random() * 0.18)
  });

  /* 시작 지점을 감싸는 소나무 군락 */
  const framePines = [[-96, 22], [-104, 12], [-112, 30], [-84, 30], [-78, 20], [-120, 44], [-60, 30], [-52, 20], [-128, 62], [-70, 52],
    [-82, -14], [-93, -24], [-63, -20], [-75, -34], [-99, -40], [-57, -38], [-88, -54], [-70, -58], [-106, -58], [-52, -52],
    [-46, -12], [-40, -28], [-112, -12], [-118, -34], [-34, -46], [-126, -50]];
  billboardField('env_pine', framePines.map(p => [p[0] + wr(-2, 2), p[1] + wr(-2, 2)]), {
    h0: 8.6, h1: 13, aspect: 0.53, sway: 0.7
  });

  /* ── 들풀 · 야생화 ── */
  const gPos = scatterPositions(isMobile() ? 1100 : 1600, 0, 1.2);
  /* 길을 따라 촘촘한 풀숲 (플레이어가 다니는 곳을 초록으로) */
  const nearPath = [];
  const gN = isMobile() ? 1800 : 2800;
  for (let i = 0; i < gN; i++) {
    const sp = PATH_SAMPLES[Math.floor(Math.random() * (PATH_LEN - 1))];
    const ang = Math.random() * TAU;
    const off = 2.6 + Math.pow(Math.random(), 0.65) * 24;
    const x = sp.x + Math.cos(ang) * off, z = sp.z + Math.sin(ang) * off;
    if (zoneAt(x, z) !== 0) continue;
    nearPath.push([x, z]);
  }
  billboardField('env_grass', gPos.concat(nearPath), {
    h0: 0.55, h1: 1.3, aspect: 1.42, sway: 2.6, shadow: false,
    tintFn: () => new T.Color(0.86 + Math.random() * 0.16, 1.02 + Math.random() * 0.1, 0.7 + Math.random() * 0.14)
  });
  billboardField('env_grass', scatterPositions(560, 1, 1.4), {
    h0: 0.45, h1: 0.9, aspect: 1.42, sway: 2.4, shadow: false,
    tintFn: () => new T.Color(0.58, 0.64, 0.55)
  });

  /* ── 단풍나무 ── */
  const autumnPos = scatterPositions(70, 0, 9, [[CFG.spawn.x, CFG.spawn.z, 14]]);
  for (let i = 10; i < PATH_LEN - 4; i += 13) {
    const p = PATH_SAMPLES[i];
    if (zoneAt(p.x, p.z) > 0) continue;
    const p0 = PATH_SAMPLES[i - 1], p2 = PATH_SAMPLES[i + 1];
    const tx = p2.x - p0.x, tz = p2.z - p0.z, l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    const side = wr(0, 1) < 0.5 ? -1 : 1;
    const off = wr(6, 14);
    autumnPos.push([p.x + nx * off * side, p.z + nz * off * side]);
  }
  [[-58, -10], [-84, -6], [-46, -30], [-104, -34], [-64, -46]].forEach(p2 => autumnPos.push([p2[0], p2[1]]));
  autumnPos.forEach(p => TREES.push([p[0], p[1], 2.1]));
  billboardField('env_maple', autumnPos, {
    h0: 6.4, h1: 9.8, aspect: 1.0, sway: 0.62,
    tintFn: () => new T.Color(0.95 + Math.random() * 0.12, 0.9 + Math.random() * 0.12, 0.85 + Math.random() * 0.12)
  });

  /* ── 정글 활엽수 ── */
  const junglePos = scatterPositions(58, 0, 9, [[CFG.spawn.x, CFG.spawn.z, 16]])
    .concat(scatterPositions(46, 1, 6));
  junglePos.forEach(p => TREES.push([p[0], p[1], 2.3]));
  billboardField('env_broadleaf', junglePos, {
    h0: 8.5, h1: 13.5, aspect: 0.9, sway: 0.5,
    tintFn: () => new T.Color(0.78, 0.92 + Math.random() * 0.1, 0.76)
  });

  /* ── 수풀 · 양치식물 ── */
  const fernPos = scatterPositions(150, 0, 5.5).concat(scatterPositions(70, 1, 4.5));
  billboardField('env_fern', fernPos, {
    h0: 0.85, h1: 1.6, aspect: 1.55, sway: 1.7,
    tintFn: () => new T.Color(0.85 + Math.random() * 0.15, 0.95, 0.8)
  });

  /* ── 바위 (울퉁불퉁한 자연석 + 이끼 텍스처) ── */
  const rockPos = scatterPositions(110, 0, 6).concat(scatterPositions(70, 1, 5)).concat(scatterPositions(60, 2, 5));
  const rTex = ENV_TEX.tex_rock || null;
  if (rTex) { rTex.wrapS = rTex.wrapT = T.MirroredRepeatWrapping; rTex.repeat.set(1.4, 1.4); }
  const rockMat = new T.MeshStandardMaterial({ map: rTex, roughness: 0.95, metalness: 0.03 });
  const rGeos = [makeRockGeo(2.1), makeRockGeo(9.3), makeRockGeo(17.7)];
  rGeos.forEach((g2, vi) => {
    const sel = rockPos.filter((_, i) => i % 3 === vi);
    if (!sel.length) return;
    const im = new T.InstancedMesh(g2, rockMat, sel.length);
    im.frustumCulled = false;
    sel.forEach((p, i) => {
      const s = wr(0.6, 2.4);
      const m = new T.Matrix4();
      m.compose(new T.Vector3(p[0], p[2] + s * 0.18, p[1]),
        new T.Quaternion().setFromEuler(new T.Euler(wr(-0.22, 0.22), wr(0, TAU), wr(-0.22, 0.22))),
        new T.Vector3(s * wr(0.9, 1.45), s * wr(0.55, 0.9), s * wr(0.9, 1.45)));
      im.setMatrixAt(i, m);
      const zn = zoneAt(p[0], p[1]);
      const col = zn === 0 ? new T.Color(0xa9a394) : zn === 1 ? new T.Color(0x8b8290) : new T.Color(0x6b4a42);
      col.offsetHSL(0, 0, wr(-0.07, 0.08));
      im.setColorAt(i, col);
    });
    im.castShadow = true; im.receiveShadow = true;
    scene.add(im);
  });

  /* ── 죽은 나무 (폐허) ── */
  const deadGeos = [];
  const dtree = paintGeo(new T.CylinderGeometry(0.2, 0.45, 4.2, 5).translate(0, 2.1, 0), 0x4b4038, 0.06);
  deadGeos.push(dtree);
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

  /* ── 화산 흑요석 가시 ── */
  const spikeGeo = paintGeo(new T.ConeGeometry(0.75, 3.8, 5).translate(0, 1.9, 0), 0x2c2024, 0.05);
  const spikeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const spikePos = scatterPositions(46, 2, 6);
  const imSpike = new T.InstancedMesh(spikeGeo, spikeMat, spikePos.length);
  spikePos.forEach(p => TREES.push([p[0], p[1], 1.5]));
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
  buildAtmosphere();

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

  /* 바람에 흔들리는 풀·나뭇잎 */
  for (let i = 0; i < ENV_SWAY.length; i++) {
    const m = ENV_SWAY[i];
    if (m.userData.shader) m.userData.shader.uniforms.uTime.value = t;
  }
  /* 햇살 빗줄기 · 원경 안개 호흡 */
  for (let i = 0; i < BEAMS.length; i++) {
    const sp = BEAMS[i];
    sp.material.opacity = sp.userData.baseOp * (0.7 + Math.sin(t * 0.55 + sp.userData.ph) * 0.3);
    sp.material.rotation += 0.0004;
  }
  for (let i = 0; i < HAZES.length; i++) {
    const sp = HAZES[i];
    sp.material.opacity = sp.userData.baseOp * (0.75 + Math.sin(t * 0.4 + sp.userData.ph) * 0.25);
  }
  /* 먼 산맥은 안개색에 녹여 깊이감을 준다 */
  if (mountainMat) {
    mountainMat.color.copy(fogColorCur).lerp(new T.Color(0xffffff), 0.42);
  }

  /* 카메라 흔들림 */
  if (camShake > 0) {
    camShake = Math.max(0, camShake - dt * 2.6);
    camera.position.x += (Math.random() - 0.5) * camShake * 0.5;
    camera.position.y += (Math.random() - 0.5) * camShake * 0.5;
  }
}
/* ============================================================
   Part 3 · 애니메이션 스프라이트 빌보드 엔진
   (AI로 생성한 4프레임 아틀라스를 3D 월드에 표시)
   ============================================================ */

function std(color, rough, metal, emissive, eInt) {
  return new T.MeshStandardMaterial({
    color: color, roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0,
    emissive: emissive || 0x000000, emissiveIntensity: eInt === undefined ? 1 : eInt
  });
}
function mesh(geo, mat, x, y, z) {
  const m = new T.Mesh(geo, mat);
  if (x !== undefined) m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

const SPRITE_DEFS = {
  warrior_back: { cells: 4, height: 2.05 },
  mage_back: { cells: 4, height: 2.05 },
  hunter_back: { cells: 4, height: 2.05 },
  wolf: { cells: 4, height: 1.55 },
  skeleton: { cells: 4, height: 2.0 },
  wraith: { cells: 4, height: 2.25 },
  elemental: { cells: 4, height: 2.35 },
  boss: { cells: 4, height: 3.7 }
};
const SPRITE_TEX = {};
const SPRITE_READY = { loaded: 0, total: 0 };

function loadSpriteTextures(onDone) {
  const loader = new T.TextureLoader();
  const keys = Object.keys(SPRITE_DEFS);
  SPRITE_READY.total = keys.length;
  let done = 0;
  const finish = () => { done++; SPRITE_READY.loaded = done; if (done === keys.length && onDone) onDone(); };
  keys.forEach(k => {
    loader.load('sprites/' + k + '.png', tex => {
      tex.colorSpace = T.SRGBColorSpace;
      tex.wrapS = T.ClampToEdgeWrapping;
      tex.wrapT = T.ClampToEdgeWrapping;
      tex.minFilter = T.LinearMipmapLinearFilter;
      tex.magFilter = T.LinearFilter;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      SPRITE_TEX[k] = tex;
      finish();
    }, undefined, err => { console.warn('[sprite] load fail', k, err && err.message); finish(); });
  });
}

/* 스프라이트 프레임(UV 오프셋)을 유니폼으로 처리하는 머티리얼 */
function makeSpriteMaterial(tex) {
  const mat = new T.MeshBasicMaterial({
    map: tex, transparent: true, alphaTest: 0.16, side: T.DoubleSide,
    depthWrite: true, fog: true, toneMapped: false
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFrame = { value: 0 };
    shader.uniforms.uCells = { value: 4 };
    shader.vertexShader = 'varying vec2 vSpriteUv;\n' + shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\n vSpriteUv = uv;'
    );
    shader.fragmentShader = 'uniform float uFrame; uniform float uCells; varying vec2 vSpriteUv;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D( map, vec2( vSpriteUv.x / uCells + uFrame / uCells, vSpriteUv.y ) );
        diffuseColor *= sampledDiffuseColor;
      #endif`
    );
    mat.userData.shader = shader;
  };
  mat.customProgramCacheKey = () => 'susuSpriteFrame';
  return mat;
}

const SHADOW_TEX = new T.TextureLoader().load('sprites/shadow.png');
const PILLAR_TEX = new T.TextureLoader().load('sprites/pillar.png');
const RING_TEX = new T.TextureLoader().load('sprites/ring.png');

class Actor {
  constructor(kind, opts) {
    opts = opts || {};
    this.kind = kind;
    this.def = SPRITE_DEFS[kind];
    this.group = new T.Group();
    this.pos = this.group.position;
    const tex = SPRITE_TEX[kind];
    const imgW = tex && tex.image ? tex.image.width : this.def.cells * 400;
    const imgH = tex && tex.image ? tex.image.height : 520;
    const aspect = (imgW / this.def.cells) / imgH;
    this.height = opts.height || this.def.height;
    this.width = this.height * aspect;

    const geo = new T.PlaneGeometry(this.width, this.height);
    geo.translate(0, this.height / 2, 0);
    this.material = makeSpriteMaterial(tex);
    this.baseColor = new T.Color(opts.tint || 0xffffff);
    this.material.color.copy(this.baseColor);
    this.mesh = new T.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.group.add(this.mesh);

    /* 부드러운 3D 바닥 그림자 */
    const shGeo = new T.PlaneGeometry(this.width * 1.05, this.width * 0.62);
    this.shadowMat = new T.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, opacity: 0.6, depthWrite: false, color: 0x000000 });
    this.shadow = new T.Mesh(shGeo, this.shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.04;
    this.shadow.renderOrder = 1;
    this.group.add(this.shadow);

    /* 발밑 오라 링 (등급/직업) */
    this.auraMat = new T.MeshBasicMaterial({ map: RING_TEX, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, color: 0xffffff });
    this.aura = new T.Mesh(new T.PlaneGeometry(this.width * 1.15, this.width * 1.15), this.auraMat);
    this.aura.rotation.x = -Math.PI / 2;
    this.aura.position.y = 0.06;
    this.aura.renderOrder = 1;
    this.group.add(this.aura);

    /* 룬 마법진 */
    this.runeMat = new T.MeshBasicMaterial({ map: RUNE_TEX.arcane, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, color: 0xffffff });
    this.rune = new T.Mesh(new T.PlaneGeometry(this.width * 1.9, this.width * 1.9), this.runeMat);
    this.rune.rotation.x = -Math.PI / 2;
    this.rune.position.y = 0.05;
    this.rune.renderOrder = 1;
    this.group.add(this.rune);

    /* 등급 빛기둥 (영웅 이상) */
    this.pillarMat = new T.MeshBasicMaterial({ map: PILLAR_TEX, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, color: 0xffffff });
    this.pillar = new T.Mesh(new T.PlaneGeometry(this.width * 0.9, this.height * 1.5), this.pillarMat);
    this.pillar.position.y = this.height * 0.7;
    this.pillar.visible = false;
    this.group.add(this.pillar);

    this.state = 'idle';
    this.stateT = 0;
    this.frame = 0;
    this.flashT = 0;
    this.fade = 1;
    this.bob = 0;
    this.flipX = 1;
    this.attackDur = 0.5;      /* 공격 포즈 유지 시간 */
    this.hitT = 0;             /* 피격 반동 */
    this.deathT = -1;          /* 사망 넘어짐 */
    this.dustOn = true;        /* 발밑 먼지 */
    this.stepAcc = 0;
  }

  setState(s) {
    if (this.state !== s) { this.state = s; this.stateT = 0; }
  }
  flash() { this.flashT = 0.16; }
  hitReact() { this.hitT = 0.26; }
  playDeath() { this.deathT = 0; this.state = 'idle'; }
  resetDeath() { this.deathT = -1; this.mesh.rotation.z = 0; }
  setOpacity(v) {
    this.fade = v;
    this.material.opacity = v;
    this.shadowMat.opacity = 0.6 * v;
    this.auraMat.opacity = Math.min(this.auraMat.opacity, v);
    this.runeMat.opacity = Math.min(this.runeMat.opacity, v);
  }

  /* 발밑 먼지 파티클(걷기·달리기 발딛는 순간) */
  spawnDust(run, camPos) {
    if (typeof addEffect !== 'function' || !GLOW_TEX) return;
    const cp = camPos || (typeof camera !== 'undefined' ? camera.position : null);
    if (cp && this.pos.distanceTo(cp) > 30) return;
    if (!run && Math.random() < 0.35) return;
    const n = run ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const mat = new T.SpriteMaterial({ map: GLOW_TEX, color: 0xbcaa86, transparent: true, opacity: 0, depthWrite: false });
      const sp = new T.Sprite(mat);
      sp.position.set(this.pos.x + rnd(-0.24, 0.24), this.pos.y + 0.10, this.pos.z + rnd(-0.24, 0.24));
      sp.scale.setScalar(run ? 0.5 : 0.36);
      const grow = run ? 0.75 : 0.5;
      addEffect(sp, run ? 0.5 : 0.62, (e, p) => {
        mat.opacity = (1 - p) * (run ? 0.38 : 0.26);
        sp.position.y += 0.004 + p * 0.005;
        sp.scale.setScalar((run ? 0.5 : 0.36) * (0.7 + p * grow));
      });
    }
  }

  update(dt, t, camPos) {
    this.stateT += dt;
    const prevFrame = this.frame;

    /* ── 프레임 선택: 걷기·달리기 전환을 눈에 띄게 빠르게 ── */
    let fr = 0;
    if (this.state === 'walk') fr = 1 + (Math.floor(this.stateT * 7.4) % 2);
    else if (this.state === 'run') fr = 1 + (Math.floor(this.stateT * 11.5) % 2);
    else if (this.state === 'attack') fr = 3;
    else fr = 0;
    this.frame = fr;
    const sh = this.material.userData.shader;
    if (sh) sh.uniforms.uFrame.value = fr;

    const h = this.height / 2.05;                    /* 키 보정 */
    const flip = this.mesh.scale.x < 0 ? -1 : 1;     /* 좌우 반전 유지 */
    let offX = 0, offY = 0, roll = 0, scX = 1, scY = 1;

    /* ── 걷기 / 달리기: 상하 바운스 + 좌우 기울기 + 찌그러짐 ── */
    if (this.state === 'walk' || this.state === 'run') {
      const run = this.state === 'run';
      const rate = run ? 11.5 : 7.4;
      const phase = this.stateT * rate;
      const bounce = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);   /* 발 딛을 때 1 */
      offY = bounce * (run ? 0.22 : 0.11) * h;
      roll = (fr === 1 ? 1 : -1) * (run ? 0.075 : 0.055);
      scX = 1 - bounce * (run ? 0.035 : 0.02);
      scY = 1 + bounce * (run ? 0.055 : 0.035);
      if (fr !== prevFrame && this.dustOn) this.spawnDust(run, camPos);
    }
    /* ── 대기: 숨쉬기 ── */
    else if (this.state === 'idle') {
      const br = Math.sin(t * 1.7 + this.bob);
      offY = br * 0.012 * h;
      scY = 1 + br * 0.012;
      roll = br * 0.006;
    }
    /* ── 공격: 앞으로 확 치고 나가는 런지 + 반동 기울기 ── */
    else if (this.state === 'attack') {
      const dur = this.attackDur || 0.45;
      const a = clamp(this.stateT / dur, 0, 1);
      const lunge = Math.sin(clamp(a * 1.25, 0, 1) * Math.PI);      /* 약 0.2초에 정점 */
      offY = lunge * 0.16 * h;
      offX = -flip * lunge * 0.12 * h;
      roll = -flip * lunge * 0.20;
      scX = 1 + lunge * 0.10;
      scY = 1 + lunge * 0.04;
    }

    /* ── 피격 반동 ── */
    if (this.hitT > 0) {
      this.hitT = Math.max(0, this.hitT - dt);
      const k = Math.sin((1 - this.hitT / 0.26) * Math.PI);
      offX += flip * k * 0.13 * h;
      roll += k * 0.12;
      scX += k * 0.04;
    }

    /* ── 사망: 옆으로 쓰러지며 주저앉음 ── */
    if (this.deathT >= 0) {
      this.deathT += dt;
      const p = clamp(this.deathT / 0.8, 0, 1);
      roll += p * 1.3;
      offY -= p * 0.16 * h;
      scY *= 1 - p * 0.22;
    }

    this.mesh.position.set(offX, offY, 0);
    this.mesh.rotation.z = roll;
    this.mesh.scale.set(flip * scX, scY, 1);

    /* 빌보드 (Y축만 회전 → 항상 수직) */
    const dx = camPos.x - this.pos.x, dz = camPos.z - this.pos.z;
    this.mesh.rotation.y = Math.atan2(dx, dz);
    this.shadow.rotation.z = 0;
    if (this.pillar.visible) this.pillar.rotation.y = Math.atan2(dx, dz);

    /* 피격 플래시 */
    if (this.flashT > 0) {
      this.flashT -= dt;
      const k = Math.max(0, this.flashT / 0.16);
      this.material.color.setRGB(this.baseColor.r * (1 + k * 1.4), this.baseColor.g * (1 + k * 0.5), this.baseColor.b * (1 + k * 0.5));
    } else {
      this.material.color.copy(this.baseColor);
    }

    /* 그림자 / 오라 숨쉬기 */
    const pulse = 0.5 + Math.sin(t * 2.4 + this.bob) * 0.5;
    /* 그림자는 바운스에 맞춰 살짝 줄었다 커진다 */
    const shr = 1 - clamp(offY, 0, 0.4) * 0.55;
    this.shadow.scale.set(shr, shr, 1);
    this.shadowMat.opacity = 0.6 * this.fade * (0.8 + 0.2 * shr);
    if (this.auraMat.opacity > 0.01) {
      this.auraMat.opacity = (this.auraBase || 0.3) * (0.55 + pulse * 0.45);
      this.aura.rotation.z += dt * 0.35;
    }
    if (this.runeMat.opacity > 0.01) {
      this.rune.rotation.z -= dt * 0.2;
      this.runeMat.opacity = (this.runeBase || 0.16) * (0.5 + pulse * 0.5);
    }
    if (this.pillar.visible) {
      this.pillarMat.opacity = (this.pillarBase || 0.3) * (0.7 + pulse * 0.3);
    }
  }
}

/* ---------- 액터 생성 ---------- */
function spawnSprite(kind, opts) {
  const a = new Actor(kind, opts);
  scene.add(a.group);
  return a;
}

/* ---------- 플레이어 등급 아우라 ---------- */
function applyPlayerAura(actor) {
  const eq = state.equip;
  let maxTier = -1, glow = CLASSES[state.cls].accent;
  for (const s in eq) {
    if (!eq[s]) continue;
    const r = RARITY_BY_ID[eq[s].rarity];
    if (r.tier > maxTier) { maxTier = r.tier; glow = r.glow; }
  }
  actor.auraBase = maxTier >= 2 ? 0.30 + maxTier * 0.06 : 0.26;
  actor.auraMat.color.setHex(maxTier >= 0 ? glow : CLASSES[state.cls].accent);
  actor.auraMat.opacity = actor.auraBase;
  actor.runeBase = maxTier >= 2 ? 0.20 + maxTier * 0.05 : 0.14;
  actor.runeMat.color.setHex(maxTier >= 3 ? glow : CLASSES[state.cls].accent);
  actor.runeMat.opacity = actor.runeBase;
  const showPillar = maxTier >= 3;
  actor.pillar.visible = showPillar;
  actor.pillarBase = 0.22 + maxTier * 0.05;
  actor.pillarMat.color.setHex(glow);
  actor.maxTier = maxTier;
}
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
