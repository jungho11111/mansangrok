// 『만상록(萬商錄)』 v0.4 아트 매니페스트 · 이미지 캐시 (art.js)
// Ahri-Studio 「East Asian Tactical RPG UI & System Icon Kit」 UI PNG(assets/ui/) + 조선 회화풍 생성 아트(assets/art/)
// - UI 프레임/버튼/게이지/숫자/아이콘은 킷 원본 픽셀 규격 그대로, 초상화·교역품 아이콘·2D 스프라이트는 새로 그린 회화 에셋.
// - spriteCache: 캔버스 렌더러(sprites.js/battle.js)가 같은 Image 객체를 공유한다.

(function () {
  const UI = 'assets/ui/';
  const PORTRAIT = 'assets/art/portraits/';
  const GOODS = 'assets/art/goods/';
  const SPRITE = 'assets/art/sprites/';

  // 부대 12기 역할 → 초상화/스프라이트 키
  const ROLE_PORTRAIT = {
    hero: 'hero_joseon', spear: 'spear', shield: 'shield', archer: 'archer', gunner: 'gunner',
    cannon: 'cannon', monk: 'monk', mpmonk: 'mpmonk', cavalry: 'cavalry', cart: 'cart'
  };
  const ROLE_SPRITE = {
    hero: 'hero', spear: 'spear', shield: 'shield', archer: 'archer', gunner: 'gunner',
    cannon: 'cannon', monk: 'monk', mpmonk: 'mpmonk', cavalry: 'cavalry', cart: 'cart',
    hound: 'hound', wolf: 'wolf', boar: 'boar', bandit: 'bandit', banditboss: 'banditboss',
    marauder: 'marauder', wokou: 'wokou', tiger: 'tiger', beast: 'beast', bear: 'beast'
  };
  // 월드 좌표(px) 기준 정사각 스프라이트 한 변 길이 — 발바닥 원점(0,0), 위로 size만큼 그린다
  const SPRITE_SIZE = {
    hero: 64, spear: 58, shield: 58, archer: 58, gunner: 58, cannon: 70, monk: 58, mpmonk: 58,
    cavalry: 80, cart: 90, hound: 40, wolf: 46, boar: 50, bandit: 58, banditboss: 68,
    marauder: 72, wokou: 58, tiger: 56, beast: 90,
    villager_gat: 56, villager_woman: 56, villager_worker: 56, villager_straw: 56
  };
  // 역할 → 킷 병과 문장(cls_*.png)
  const ROLE_CREST = {
    hero: 'cls_archer', spear: 'cls_spear', shield: 'cls_infantry', archer: 'cls_archer',
    gunner: 'cls_firearm', cannon: 'cls_firearm', monk: 'cls_monk', mpmonk: 'cls_magic',
    cavalry: 'cls_cavalry', cart: 'cls_support'
  };
  // 마을 건물/좌판 → 킷 아이콘
  const SPOT_ICON = { inn: 'camp', market: 'coin', forge: 'attack', stall: 'merit', post: 'village', gather: 'forest', gate: 'flag' };
  // 스킬 4종 → 킷 아이콘
  const SKILL_ICON = { barrage: 'skill', mpheal: 'spirit', heal: 'sk_support', rally: 'command' };
  // 전투 명령 4종 → 킷 아이콘
  const CMD_ICON = { move: 'move', attack: 'attack', hold: 'defence', retreat: 'rewind' };
  // 전투 결과 인장
  const STAMP = { win: 'stamp_win', lose: 'stamp_lose' };
  // 생성 교역품 16종
  const GOOD_IDS = ['hongsam', 'sansam', 'silk', 'celadon', 'herbs', 'jade', 'sword', 'spice', 'salt', 'iron', 'hanji', 'tea', 'silver', 'linen', 'porcelain', 'pearl'];
  // 상재 잡템 → 킷 아이콘 대체
  const JUNK_ICON = {
    cloth: 'flag', arrowhead: 'attack', tusk: 'crit', pelt: 'guard', bandana: 'st_alert', claw: 'power',
    dog_fur: 'escort', steppe_strap: 'counter', pirate_charm: 'st_seal', tiger_pelt: 'merit', ivory_chip: 'range'
  };
  // 채집 재료 → 킷 아이콘 대체
  const MAT_ICON = {
    wild_herb: 'forest', heal_potion: 'hp', spirit_herb: 'spirit', iron_ingot: 'mountain',
    enhance_stone: 'crit', promote_ticket: 'merit', awaken_stone: 'exp'
  };
  const NATION_HERO = { joseon: 'hero_joseon', ming: 'hero_ming', japan: 'hero_japan', india: 'hero_india' };
  // v0.5: 4프레임 걷기 스프라이트 시트 (가로 4칸 × 256px, 투명 배경) — 프레임 순서: 접지→통과→반대 접지→반대 통과
  const WALK_FRAMES = { hero: 4 };

  const cache = {};
  function img(path) {
    if (!cache[path]) {
      const im = new Image();
      im.src = path;
      cache[path] = im;
    }
    return cache[path];
  }
  function ready(path) {
    const im = img(path);
    return im.complete && im.naturalWidth > 0 ? im : null;
  }

  // ── 스프라이트(캔버스용)
  function spriteKeyForRole(role, variant) {
    if (role === 'bandit' && variant === 1) return 'bandit';
    return ROLE_SPRITE[role] || null;
  }
  function spriteImage(key) { return key ? ready(SPRITE + key + '.png') : null; }
  function spriteHeight(keyOrRole) {
    const key = ROLE_SPRITE[keyOrRole] || keyOrRole;
    return SPRITE_SIZE[key] || 56;
  }
  function walkSheet(key) {
    if (!WALK_FRAMES[key]) return null;
    const im = img(SPRITE + key + '_walk.png');
    return im && im.complete && im.naturalWidth > 0 ? im : null;
  }
  // phase(rad) → 0..3 프레임. 한 바퀴(2π)에 4프레임
  function walkFrame(phase) {
    const p = ((phase || 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(p / (Math.PI / 2)) % 4;
  }
  function preloadSprites() {
    Object.keys(SPRITE_SIZE).forEach(k => img(SPRITE + k + '.png'));
    Object.keys(WALK_FRAMES).forEach(k => img(SPRITE + k + '_walk.png'));
  }

  // ── 브러시 숫자(n0/n1/n2 0~9)
  function digitImage(style, d) { return ready(UI + 'n' + style + '_' + d + '.png'); }
  function preloadDigits() {
    for (let s = 0; s < 3; s++) for (let d = 0; d < 10; d++) img(UI + 'n' + s + '_' + d + '.png');
  }

  // ── HTML 헬퍼
  function url(p) { return p; }
  function ui(name) { return UI + name + '.png'; }
  function iconTag(name, cls) { return `<img class="ui-ic ${cls || ''}" src="${UI}${name}.png" alt="" draggable="false">`; }
  function crestTag(name, cls) { return `<img class="crest-ic ${cls || ''}" src="${UI}${name}.png" alt="" draggable="false">`; }
  function portraitPath(key) { return PORTRAIT + key + '.png'; }
  function rolePortraitPath(role) { return PORTRAIT + (ROLE_PORTRAIT[role] || 'hero_joseon') + '.png'; }
  function goodIconTag(id, cls) {
    if (GOOD_IDS.includes(id)) return `<img class="good-img ${cls || ''}" src="${GOODS}${id}.png" alt="" draggable="false">`;
    if (id === '_junk') return iconTag('merit', cls);
    if (id === '_forge') return iconTag('attack', cls);
    if (id === '_hire') return iconTag('command', cls);
    if (id === '_stall') return iconTag('flag', cls);
    if (JUNK_ICON[id]) return iconTag(JUNK_ICON[id], cls);
    if (MAT_ICON[id]) return iconTag(MAT_ICON[id], cls);
    return iconTag('merit', cls);
  }
  function crestForTag(tag) {
    const t = String(tag || '');
    if (/궁|활/.test(t)) return 'cls_archer';
    if (/창/.test(t)) return 'cls_spear';
    if (/기병|돌격|기동/.test(t)) return 'cls_cavalry';
    if (/화기|화승총|조총|화염|폭발|포격|화포|대포/.test(t)) return 'cls_firearm';
    if (/술법|도술|음양|주술|기공|도트/.test(t)) return 'cls_magic';
    if (/승|치유|약초|회복|부활/.test(t)) return 'cls_monk';
    if (/지원|적재|채집|채광|보급/.test(t)) return 'cls_support';
    return 'cls_infantry';
  }

  window.MSR_ART = {
    UI, PORTRAIT, GOODS, SPRITE,
    ROLE_PORTRAIT, ROLE_SPRITE, SPRITE_SIZE, ROLE_CREST, SPOT_ICON, SKILL_ICON, CMD_ICON, STAMP,
    GOOD_IDS, JUNK_ICON, MAT_ICON, NATION_HERO, WALK_FRAMES,
    img, ready, ui, iconTag, crestTag, portraitPath, rolePortraitPath, goodIconTag, crestForTag,
    spriteKeyForRole, spriteImage, spriteHeight, walkSheet, walkFrame,
    digitImage, preloadSprites, preloadDigits,
    goodsUrl: (id) => GOODS + id + '.png'
  };

  preloadSprites();
  preloadDigits();
})();
