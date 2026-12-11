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
  }

  setState(s) {
    if (this.state !== s) { this.state = s; this.stateT = 0; }
  }
  flash() { this.flashT = 0.16; }
  setOpacity(v) {
    this.fade = v;
    this.material.opacity = v;
    this.shadowMat.opacity = 0.6 * v;
    this.auraMat.opacity = Math.min(this.auraMat.opacity, v);
    this.runeMat.opacity = Math.min(this.runeMat.opacity, v);
  }

  update(dt, t, camPos) {
    this.stateT += dt;
    /* 프레임 선택 */
    let fr = 0;
    if (this.state === 'walk') fr = 1 + (Math.floor(this.stateT * 4.2) % 2);
    else if (this.state === 'run') fr = 1 + (Math.floor(this.stateT * 7.5) % 2);
    else if (this.state === 'attack') fr = 3;
    else fr = 0;
    this.frame = fr;
    const sh = this.material.userData.shader;
    if (sh) sh.uniforms.uFrame.value = fr;

    /* 바운스 */
    const speedBob = (this.state === 'run') ? 0.075 : (this.state === 'walk') ? 0.045 : 0.012;
    this.mesh.position.y = Math.abs(Math.sin(t * (this.state === 'run' ? 9 : 5.5) + this.bob)) * speedBob;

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
