// 『만상록(萬商錄)』 v0.2 게임 데이터
// 기획 종합본 v0.5 기준: 4개국 8도시 · 16종 교역품 · 12기 부대(기력 회복 산수술사 + 치유 산승 포함)
// · 48종 용병 + 12명 장수 도감 · 하루 2회 360분 자동 채집/채광 · 상재 잡템

window.MSR_DATA = {
  version: '0.2.0',

  // ── 서버 목록 (확장 가능 구조: Phase 2에서 각국 거점 서버 오픈)
  servers: [
    { id: 'hanyang', name: '한양', region: '조선', desc: '조선 거점 · v0.2 프로토타입 서버', load: '원활', open: true },
    { id: 'bukgyeong', name: '북경', region: '명', desc: 'Phase 2 오픈 예정', load: '준비 중', open: false },
    { id: 'osaka', name: '오사카', region: '일본', desc: 'Phase 2 오픈 예정', load: '준비 중', open: false },
    { id: 'goa', name: '고아', region: '인도', desc: 'Phase 2 오픈 예정', load: '준비 중', open: false }
  ],

  // ── 4개국 (v0.2는 모든 국적이 한양 거점에서 시작)
  nations: [
    { id: 'joseon', name: '조선', hub: '한양', element: '토', seal: '朝', color: '#3a6289', motto: '근면·상재의 상단', note: '한양·부산 — 홍삼 · 한지 · 청자 · 범가죽' },
    { id: 'ming', name: '명', hub: '북경', element: '화', seal: '明', color: '#9b3f32', motto: '대륙의 대상단', note: '북경·소주 — 비단 · 보이차 · 화약 · 옥기' },
    { id: 'japan', name: '일본', hub: '오사카', element: '풍', seal: '日', color: '#4e7a63', motto: '해상의 상단', note: '오사카·나가사키 — 은광석 · 칠기 · 명검 · 유황' },
    { id: 'india', name: '인도', hub: '고아', element: '수', seal: '印', color: '#8a5a32', motto: '향신의 상단', note: '고아·칼리컷 — 향신료 · 목화 · 루비 · 상아' }
  ],

  // ── 아군 12기 부대 (주인공 1 + 용병 11) — spriteUrl에 정식 스프라이트를 넣으면 바로 교체됨
  initialSquad: [
    { id: 'hero', role: 'hero', name: '김상단', label: '지휘', roleTag: '주인공 · 각궁 지휘', maxHp: 340, maxMp: 100, atk: 30, def: 12, range: 150, speed: 70, cooldown: 1.0, kind: 'ranged', spriteUrl: null, x: 0.36, y: 0.67 },
    { id: 'spear1', role: 'spear', name: '장창병', label: '장창', roleTag: '전열 · 장창', maxHp: 220, maxMp: 20, atk: 24, def: 9, range: 50, speed: 58, cooldown: 1.15, kind: 'melee', spriteUrl: null, x: 0.27, y: 0.57 },
    { id: 'spear2', role: 'spear', name: '장창병', label: '장창', roleTag: '전열 · 장창', maxHp: 220, maxMp: 20, atk: 24, def: 9, range: 50, speed: 58, cooldown: 1.15, kind: 'melee', spriteUrl: null, x: 0.30, y: 0.61 },
    { id: 'shield1', role: 'shield', name: '방패군', label: '방패', roleTag: '전열 · 방패', maxHp: 340, maxMp: 20, atk: 16, def: 17, range: 38, speed: 50, cooldown: 1.35, kind: 'melee', spriteUrl: null, x: 0.40, y: 0.68 },
    { id: 'archer1', role: 'archer', name: '각궁수', label: '각궁', roleTag: '원거리 · 각궁', maxHp: 140, maxMp: 30, atk: 25, def: 4, range: 215, speed: 54, cooldown: 1.2, kind: 'ranged', spriteUrl: null, x: 0.17, y: 0.62 },
    { id: 'archer2', role: 'archer', name: '각궁수', label: '각궁', roleTag: '원거리 · 각궁', maxHp: 140, maxMp: 30, atk: 25, def: 4, range: 215, speed: 54, cooldown: 1.2, kind: 'ranged', spriteUrl: null, x: 0.20, y: 0.67 },
    { id: 'gunner1', role: 'gunner', name: '화승총병', label: '화승총', roleTag: '원거리 · 화승총', maxHp: 155, maxMp: 40, atk: 30, def: 5, range: 190, speed: 52, cooldown: 1.7, kind: 'ranged', spriteUrl: null, x: 0.235, y: 0.72 },
    { id: 'cannon1', role: 'cannon', name: '화포수', label: '화포', roleTag: '중화기 · 포격', maxHp: 180, maxMp: 60, atk: 58, def: 6, range: 265, speed: 34, cooldown: 2.7, kind: 'cannon', spriteUrl: null, x: 0.225, y: 0.785 },
    { id: 'monk1', role: 'monk', name: '산승', label: '산승', roleTag: '치유 · 범위 회복', maxHp: 170, maxMp: 120, atk: 16, def: 6, range: 180, speed: 50, cooldown: 1.65, kind: 'healer', spriteUrl: null, x: 0.30, y: 0.83 },
    { id: 'suksa1', role: 'mpmonk', name: '산수술사', label: '산수', roleTag: '기력 회복 · 도술', maxHp: 160, maxMp: 140, atk: 19, def: 5, range: 195, speed: 50, cooldown: 1.9, kind: 'mp', spriteUrl: null, x: 0.345, y: 0.83 },
    { id: 'cavalry1', role: 'cavalry', name: '기마장', label: '기병', roleTag: '기동 · 기병', maxHp: 380, maxMp: 50, atk: 36, def: 13, range: 54, speed: 86, cooldown: 1.0, kind: 'melee', spriteUrl: null, x: 0.52, y: 0.80 },
    { id: 'cart1', role: 'cart', name: '조선 짐꾼', label: '짐꾼', roleTag: '보급 · 우마차', maxHp: 280, maxMp: 0, atk: 0, def: 10, range: 0, speed: 30, cooldown: 3.0, kind: 'support', spriteUrl: null, x: 0.30, y: 0.89 }
  ],

  // ── 상재(즉시 판매) 잡템
  junkItems: [
    { id: 'cloth', name: '산적의 천 조각', desc: '찢어진 무명 베. 상점에 꾸준히 팔린다.', value: 180 },
    { id: 'arrowhead', name: '녹슨 화살촉', desc: '대장간에서 고철로 매입한다.', value: 260 },
    { id: 'tusk', name: '멧돼지 엄니', desc: '단단한 엄니. 장신구 재료로도 쓴다.', value: 340 },
    { id: 'pelt', name: '늑대 가죽', desc: '겨울 방한용으로 값이 나간다.', value: 450 },
    { id: 'bandana', name: '산적 두건', desc: '거친 무명 두건. 역참 마부들이 찾는다.', value: 240 },
    { id: 'claw', name: '흑곰 발톱', desc: '약재·장식용 희귀 전리품.', value: 720 }
  ],

  // ── 채집·채광 재료
  materials: {
    wild_herb: { name: '산약초', kind: 'herb', value: 120 },
    heal_potion: { name: '회복약', kind: 'herb', value: 420 },
    spirit_herb: { name: '영약초', kind: 'herb', value: 1300 },
    iron_ingot: { name: '무쇠 주괴', kind: 'mine', value: 220 },
    enhance_stone: { name: '강화석', kind: 'mine', value: 560 },
    promote_ticket: { name: '전직 패', kind: 'mine', value: 1900 },
    awaken_stone: { name: '각성 영석', kind: 'both', value: 3600 }
  },

  // ── 하루 2회 · 360분 자동 채집/채광 (10분 단위 확정 획득)
  gather: {
    dailyLimit: 2,
    tickMin: 10,
    maxTicks: 36,
    totalMin: 360,
    jobs: [
      { id: 'herb', name: '약초꾼', desc: '산약초 · 회복약 · 영약초 · 각성 영석', color: '#4f7d58' },
      { id: 'mine', name: '광부', desc: '무쇠 주괴 · 강화석 · 전직 패 · 각성 영석', color: '#7a6244' }
    ],
    zones: [
      { id: 'z1', name: '한양 뒷산 · 폐광 입구', lv: 1, fee: 0,
        herb: { per: { wild_herb: 2 }, e3: { heal_potion: 1 }, e6: { spirit_herb: 1 } },
        mine: { per: { iron_ingot: 2 }, e3: { enhance_stone: 1 }, e6: { promote_ticket: 1 } } },
      { id: 'z2', name: '청계산 중턱 · 채석장', lv: 2, fee: 400,
        herb: { per: { wild_herb: 3 }, e3: { heal_potion: 2 }, e6: { spirit_herb: 1 }, e12: { awaken_stone: 1 } },
        mine: { per: { iron_ingot: 3 }, e3: { enhance_stone: 2 }, e6: { promote_ticket: 1 }, e12: { awaken_stone: 1 } } },
      { id: 'z3', name: '강원 심산 · 철광산', lv: 4, fee: 1200,
        herb: { per: { wild_herb: 4 }, e3: { heal_potion: 2 }, e6: { spirit_herb: 2 }, e12: { awaken_stone: 1 } },
        mine: { per: { iron_ingot: 4 }, e3: { enhance_stone: 2 }, e6: { promote_ticket: 1 }, e12: { awaken_stone: 1 } } },
      { id: 'z4', name: '금강산 영약지 · 은광', lv: 6, fee: 3000,
        herb: { per: { wild_herb: 5 }, e3: { heal_potion: 3 }, e6: { spirit_herb: 2 }, e12: { awaken_stone: 2 } },
        mine: { per: { iron_ingot: 5 }, e3: { enhance_stone: 3 }, e6: { promote_ticket: 2 }, e12: { awaken_stone: 2 } } },
      { id: 'z5', name: '백두산 천지 · 명광', lv: 8, fee: 7000,
        herb: { per: { wild_herb: 7 }, e3: { heal_potion: 4 }, e6: { spirit_herb: 3 }, e12: { awaken_stone: 3 } },
        mine: { per: { iron_ingot: 7 }, e3: { enhance_stone: 4 }, e6: { promote_ticket: 3 }, e12: { awaken_stone: 3 } } }
    ]
  },

  // ── 사냥터 3막 (필드 조우 → 초광각 12인 RTS 전투)
  stages: [
    {
      act: 1,
      title: '한양 외곽',
      subtitle: '1막 · 산적 무리',
      fieldName: '산적 무리',
      desc: '성문 밖 길목을 노리는 산적과 들멧돼지',
      reward: 3200,
      xp: 110,
      credit: 60,
      junk: [{ id: 'cloth', qty: 2 }, { id: 'arrowhead', qty: 2 }, { id: 'tusk', qty: 1 }],
      enemies: [
        { role: 'bandit', name: '산적', maxHp: 168, atk: 14, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.67, y: 0.34 },
        { role: 'bandit', name: '산적', maxHp: 168, atk: 14, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.71, y: 0.37 },
        { role: 'bandit', name: '산적', maxHp: 168, atk: 14, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.74, y: 0.31 },
        { role: 'bandit', name: '산적', maxHp: 168, atk: 14, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.76, y: 0.38 },
        { role: 'boar', name: '멧돼지', maxHp: 205, atk: 17, def: 5, range: 34, speed: 52, cooldown: 1.15, x: 0.69, y: 0.42 },
        { role: 'boar', name: '멧돼지', maxHp: 205, atk: 17, def: 5, range: 34, speed: 52, cooldown: 1.15, x: 0.75, y: 0.43 },
        { role: 'bandit', name: '산적', maxHp: 168, atk: 14, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.80, y: 0.34 }
      ]
    },
    {
      act: 2,
      title: '죽령 고개',
      subtitle: '2막 · 멧돼지 떼',
      fieldName: '멧돼지·늑대 떼',
      desc: '고갯길을 점거한 멧돼지 떼와 회색늑대, 산적두목',
      reward: 5800,
      xp: 190,
      credit: 80,
      junk: [{ id: 'tusk', qty: 3 }, { id: 'pelt', qty: 2 }, { id: 'cloth', qty: 1 }, { id: 'bandana', qty: 1 }],
      enemies: [
        { role: 'boar', name: '멧돼지', maxHp: 195, atk: 19, def: 6, range: 34, speed: 58, cooldown: 1.1, x: 0.64, y: 0.30 },
        { role: 'boar', name: '멧돼지', maxHp: 195, atk: 19, def: 6, range: 34, speed: 58, cooldown: 1.1, x: 0.69, y: 0.36 },
        { role: 'boar', name: '멧돼지', maxHp: 195, atk: 19, def: 6, range: 34, speed: 58, cooldown: 1.1, x: 0.73, y: 0.41 },
        { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 21, def: 3, range: 34, speed: 68, cooldown: 0.95, x: 0.78, y: 0.33 },
        { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 21, def: 3, range: 34, speed: 68, cooldown: 0.95, x: 0.82, y: 0.38 },
        { role: 'banditboss', name: '산적두목', maxHp: 340, atk: 25, def: 8, range: 40, speed: 48, cooldown: 1.1, x: 0.76, y: 0.28 },
        { role: 'bandit', name: '산적', maxHp: 165, atk: 16, def: 4, range: 36, speed: 46, cooldown: 1.2, x: 0.68, y: 0.27 },
        { role: 'bandit', name: '산적', maxHp: 165, atk: 16, def: 4, range: 36, speed: 46, cooldown: 1.2, x: 0.81, y: 0.44 }
      ]
    },
    {
      act: 3,
      title: '대관령 목책',
      subtitle: '3막 · 흑곰과 정예 산적',
      fieldName: '흑곰·정예 산적',
      desc: '목책을 넘어온 흑곰과 산적 정예단',
      reward: 9500,
      xp: 300,
      credit: 110,
      junk: [{ id: 'claw', qty: 2 }, { id: 'pelt', qty: 3 }, { id: 'bandana', qty: 2 }, { id: 'arrowhead', qty: 2 }],
      enemies: [
        { role: 'bear', name: '흑곰', maxHp: 560, atk: 32, def: 11, range: 46, speed: 40, cooldown: 1.4, x: 0.68, y: 0.34 },
        { role: 'boar', name: '멧돼지', maxHp: 220, atk: 20, def: 7, range: 34, speed: 58, cooldown: 1.1, x: 0.64, y: 0.41 },
        { role: 'boar', name: '멧돼지', maxHp: 220, atk: 20, def: 7, range: 34, speed: 58, cooldown: 1.1, x: 0.74, y: 0.43 },
        { role: 'wolf', name: '회색늑대', maxHp: 170, atk: 23, def: 4, range: 34, speed: 70, cooldown: 0.9, x: 0.79, y: 0.30 },
        { role: 'wolf', name: '회색늑대', maxHp: 170, atk: 23, def: 4, range: 34, speed: 70, cooldown: 0.9, x: 0.82, y: 0.38 },
        { role: 'banditboss', name: '산적두목', maxHp: 400, atk: 28, def: 10, range: 40, speed: 50, cooldown: 1.05, x: 0.73, y: 0.27 },
        { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 48, cooldown: 1.15, x: 0.77, y: 0.36 },
        { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 48, cooldown: 1.15, x: 0.84, y: 0.42 },
        { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 48, cooldown: 1.15, x: 0.69, y: 0.25 }
      ]
    }
  ],

  // ── 사냥터 필드 배회 무리 (battlefield_bg.jpg 좌표 % 기준)
  fieldGroups: [
    { stageIdx: 0, name: '산적 무리', x: 0.68, y: 0.31, r: 0.05, members: ['bandit', 'bandit', 'bandit', 'bandit', 'boar'] },
    { stageIdx: 1, name: '멧돼지·늑대 떼', x: 0.57, y: 0.47, r: 0.045, members: ['boar', 'boar', 'wolf', 'banditboss'] },
    { stageIdx: 2, name: '흑곰·정예 산적', x: 0.65, y: 0.67, r: 0.04, members: ['bear', 'bandit', 'bandit', 'wolf'] }
  ],

  // ── 마을 핫스팟 (hanyang_town_bg.jpg 좌표 %) — 탭 이동 + 모서리 퀵이동 공용
  townSpots: [
    { id: 'inn', name: '주막', sub: '용병소 · 부대 편성', plaque: { x: 0.385, y: 0.155 }, walk: { x: 0.37, y: 0.38 }, hit: { x1: 0.28, y1: 0.09, x2: 0.50, y2: 0.31 } },
    { id: 'market', name: '시장', sub: '상점 · 교역품 · 상재', plaque: { x: 0.525, y: 0.25 }, walk: { x: 0.48, y: 0.55 }, hit: { x1: 0.40, y1: 0.25, x2: 0.64, y2: 0.52 } },
    { id: 'forge', name: '대장간', sub: '공방 · 장비 단련', plaque: { x: 0.745, y: 0.365 }, walk: { x: 0.775, y: 0.585 }, hit: { x1: 0.66, y1: 0.37, x2: 0.84, y2: 0.54 } },
    { id: 'stall', name: '좌판', sub: '거래소', plaque: { x: 0.79, y: 0.775 }, walk: { x: 0.775, y: 0.835 }, hit: { x1: 0.63, y1: 0.70, x2: 0.93, y2: 0.88 } },
    { id: 'post', name: '역참', sub: '황소 역참 · 세계 교역', plaque: { x: 0.085, y: 0.35 }, walk: { x: 0.115, y: 0.52 }, hit: { x1: 0.0, y1: 0.36, x2: 0.14, y2: 0.50 } },
    { id: 'gather', name: '채집·채광', sub: '하루 2회 · 360분', plaque: { x: 0.685, y: 0.165 }, walk: { x: 0.69, y: 0.18 }, hit: { x1: 0.63, y1: 0.06, x2: 0.745, y2: 0.24 } },
    { id: 'gate', name: '성문 밖', sub: '한양 외곽 사냥터', plaque: { x: 0.815, y: 0.165 }, walk: { x: 0.78, y: 0.345 }, hit: { x1: 0.745, y1: 0.05, x2: 0.92, y2: 0.33 }, exit: true }
  ],
  townStart: { x: 0.50, y: 0.62 },
  fieldStart: { x: 0.46, y: 0.72 },

  // ── 4개국 8개 도시 (worldmap_bg.jpg 좌표 % 기준)
  regions: [
    { name: '조선', x: 69, y: 31 },
    { name: '중원', x: 35, y: 45 },
    { name: '해동', x: 86, y: 55 },
    { name: '천축', x: 17, y: 74 }
  ],

  cities: [
    { id: 'hanyang', name: '한양', region: '조선', x: 64, y: 36, specialty: '고려 홍삼', bonus: '+12% 홍삼 매도', travelSec: 6 },
    { id: 'gaeseong', name: '개성', region: '조선', x: 62, y: 30, specialty: '천년 산삼', bonus: '-10% 산삼 매입', travelSec: 5 },
    { id: 'busan', name: '부산', region: '조선', x: 67, y: 44, specialty: '동래 철기', bonus: '+14% 수산물', travelSec: 7 },
    { id: 'nanjing', name: '남경', region: '중원', x: 47, y: 51, specialty: '비단 필', bonus: '+18% 인삼 수요', travelSec: 12 },
    { id: 'hangzhou', name: '항주', region: '중원', x: 50, y: 58, specialty: '백자 도기', bonus: '+15% 약재 수요', travelSec: 13 },
    { id: 'nagasaki', name: '나가사키', region: '해동', x: 76, y: 52, specialty: '해동 은괴', bonus: '+16% 도자기', travelSec: 10 },
    { id: 'edo', name: '에도', region: '해동', x: 84, y: 43, specialty: '명검 백랑', bonus: '+20% 비단 수요', travelSec: 14 },
    { id: 'calicut', name: '캘리컷', region: '천축', x: 16, y: 71, specialty: '계피 향신료', bonus: '+26% 전품목', travelSec: 20 }
  ],

  routes: [
    ['gaeseong', 'hanyang'],
    ['hanyang', 'busan'],
    ['busan', 'nagasaki'],
    ['nagasaki', 'edo'],
    ['hanyang', 'nanjing'],
    ['nanjing', 'hangzhou'],
    ['busan', 'hangzhou'],
    ['hangzhou', 'calicut']
  ],

  // ── 16종 특산물 시세 데이터
  goods: [
    { id: 'hongsam', name: '고려 홍삼', origin: '개성', base: 12500, vol: 0.085, tier: '전설', desc: '개성 특산 최고급 홍삼. 중원 상단 거래 시 높은 차익을 기대할 수 있습니다.' },
    { id: 'sansam', name: '천년 산삼', origin: '강원', base: 18200, vol: 0.095, tier: '희귀', desc: '깊은 산속에서 캔 산삼. 시세 등락폭이 커서 타이밍 매매가 핵심입니다.' },
    { id: 'silk', name: '비단 필', origin: '남경', base: 4200, vol: 0.065, tier: '고급', desc: '중원 황실에 납품되던 매끈한 비단. 해동 지역에서 수요가 높습니다.' },
    { id: 'celadon', name: '청자 매병', origin: '강진', base: 7600, vol: 0.072, tier: '희귀', desc: '비색 유약이 고운 고려청자. 나가사키 경매에서 비싸게 팔립니다.' },
    { id: 'herbs', name: '약재 주머니', origin: '한양', base: 1450, vol: 0.055, tier: '일반', desc: '기본 생약 묶음. 가격 변동이 안정적이라 초보 상단에 적합합니다.' },
    { id: 'jade', name: '옥 패물', origin: '남경', base: 9800, vol: 0.08, tier: '희귀', desc: '맑은 녹빛 옥 장신구. 귀족층 수요가 몰릴 때 급등합니다.' },
    { id: 'sword', name: '명검 백랑', origin: '에도', base: 11200, vol: 0.078, tier: '고급', desc: '날이 선 단조 검. 전투 용병단 단련과 무역 모두에 쓰입니다.' },
    { id: 'spice', name: '계피 향신료', origin: '캘리컷', base: 6300, vol: 0.092, tier: '희귀', desc: '천축 남단에서 건너온 향신료. 조선과 해동에서 귀한 대접을 받습니다.' },
    { id: 'salt', name: '천일염', origin: '부산', base: 620, vol: 0.04, tier: '일반', desc: '생활 필수품. 마진이 얇지만 손실 위험이 가장 낮습니다.' },
    { id: 'iron', name: '동래 철기', origin: '부산', base: 2800, vol: 0.058, tier: '일반', desc: '단단한 무쇠 농기구와 무기 재료.' },
    { id: 'hanji', name: '전주 한지', origin: '전주', base: 1950, vol: 0.048, tier: '일반', desc: '질기고 오래가는 닥종이. 중원 서적상들이 꾸준히 찾습니다.' },
    { id: 'tea', name: '항주 용정차', origin: '항주', base: 3400, vol: 0.062, tier: '고급', desc: '은은한 밤향이 도는 고급 녹차.' },
    { id: 'silver', name: '해동 은괴', origin: '나가사키', base: 8900, vol: 0.052, tier: '고급', desc: '교역 결제에 쓰이는 정련 은괴. 하락장 방어용으로 유리합니다.' },
    { id: 'linen', name: '안동 삼베', origin: '안동', base: 2150, vol: 0.05, tier: '일반', desc: '여름철 통기성이 뛰어난 전통 직물.' },
    { id: 'porcelain', name: '백자 항아리', origin: '항주', base: 5400, vol: 0.068, tier: '고급', desc: '단정한 곡선의 백자. 선물용 수요가 몰립니다.' },
    { id: 'pearl', name: '남해 진주', origin: '부산', base: 14800, vol: 0.088, tier: '전설', desc: '은은한 광택의 천연 진주. 큰 차익을 노릴 수 있는 고위험 품목입니다.' }
  ],

  // ── 대장간/공방 장비 단련
  upgrades: [
    { id: 'atk_up', name: '장창·각궁 단련', tier: '공격 +15%', cost: 4500, desc: '전 부대 기본 공격력을 영구적으로 높입니다.', effect: '전 부대 공격 +15%' },
    { id: 'hp_up', name: '갑옷·방패 보강', tier: '체력 +18%', cost: 4200, desc: '전 부대 최대 체력을 영구적으로 높입니다.', effect: '전 부대 최대 체력 +18%' },
    { id: 'cannon_up', name: '화약 정제술', tier: '포격 +25%', cost: 6800, desc: '화포 일제사격과 포탄 폭발 범위를 강화합니다.', effect: '화포 공격력 +25% · 포격 피해 +25%' },
    { id: 'mp_up', name: '기력 단전 수련', tier: '기력 회복 +20%', cost: 5200, desc: '산수술사의 기력 회복량과 기력 회복 스킬이 +20% 강해집니다.', effect: '기력 회복량 +20%' },
    { id: 'sangjae_up', name: '상재 안목', tier: '상재 +10%', cost: 6000, desc: '상점에 전리품을 팔 때 상재 보너스가 +10% 늘어납니다.', effect: '상재 보너스 +10%' }
  ],

  // ── 주막 용병 고용 (v0.1 계승)
  mercenaries: [
    { id: 'hire_cavalry', name: '정예 기마병', tier: '공격형', cost: 8500, desc: '빠른 돌파력으로 적 원거리와 보스를 끊어냅니다.' },
    { id: 'hire_monk', name: '고승 현진', tier: '지원형', cost: 7200, desc: '치유진 회복량과 재사용 속도가 뛰어납니다.' }
  ],

  // ── 48종 용병 + 12명 장수 도감 (국가당 12종, 그중 ★3종만 장수로 전직 가능)
  roster: {
    joseon: {
      name: '조선', color: '#3a6289',
      mercs: [
        { name: '장창병', tag: '전열 · 장창', el: '토', promote: true, general: '충무장창장' },
        { name: '각궁수', tag: '원거리 · 각궁', el: '풍', promote: true, general: '화랑명궁' },
        { name: '산수술사', tag: '기력 회복 · 도트', el: '수', promote: true, general: '도산선인' },
        { name: '방패군', tag: '탱커 · 방패', el: '토' },
        { name: '검병', tag: '근접 · 검', el: '화' },
        { name: '기마궁수', tag: '기동 · 원거리', el: '풍' },
        { name: '산승', tag: '범위 치유', el: '수' },
        { name: '의술사', tag: '단일 치유', el: '수' },
        { name: '포졸', tag: '근접 · 제어', el: '토' },
        { name: '화승총병', tag: '원거리 · 화승총', el: '화' },
        { name: '약초꾼', tag: '채집 보조', el: '풍' },
        { name: '조선 짐꾼', tag: '교역 적재', el: '토' }
      ]
    },
    ming: {
      name: '명', color: '#9b3f32',
      mercs: [
        { name: '철기병', tag: '중갑 돌격', el: '토', promote: true, general: '철갑대장군' },
        { name: '화포수', tag: '광역 포격', el: '화', promote: true, general: '홍이포장' },
        { name: '기공사', tag: '기력 · 버프', el: '풍', promote: true, general: '현천도사' },
        { name: '장창무사', tag: '근접 · 장창', el: '토' },
        { name: '대도병', tag: '근접 · 광역', el: '화' },
        { name: '권법가', tag: '연타 근접', el: '풍' },
        { name: '노궁수', tag: '원거리 · 강궁', el: '풍' },
        { name: '연노병', tag: '원거리 · 연사', el: '화' },
        { name: '도술 치유사', tag: '치유', el: '수' },
        { name: '화공병', tag: '화염 · 광역', el: '화' },
        { name: '석공', tag: '채광 보조', el: '토' },
        { name: '명나라 짐꾼', tag: '교역 적재', el: '토' }
      ]
    },
    japan: {
      name: '일본', color: '#4e7a63',
      mercs: [
        { name: '사무라이', tag: '근접 · 결전', el: '화', promote: true, general: '무사대장' },
        { name: '조총병', tag: '원거리 · 조총', el: '풍', promote: true, general: '화승총장' },
        { name: '음양사', tag: '저항 감소 · 제어', el: '수', promote: true, general: '대음양사' },
        { name: '창랑인', tag: '근접 · 창', el: '수' },
        { name: '닌자', tag: '암살 · 기습', el: '풍' },
        { name: '쌍검무사', tag: '근접 · 쌍검', el: '화' },
        { name: '장궁병', tag: '원거리 · 장궁', el: '풍' },
        { name: '봉술승', tag: '범위 치유', el: '수' },
        { name: '퇴마사', tag: '디버프', el: '화' },
        { name: '화약수', tag: '폭발 · 광역', el: '화' },
        { name: '풍수사', tag: '버프 · 지형', el: '토' },
        { name: '일본 짐꾼', tag: '교역 적재', el: '토' }
      ]
    },
    india: {
      name: '인도', color: '#8a5a32',
      mercs: [
        { name: '코끼리병', tag: '중갑 돌격', el: '토', promote: true, general: '상군대장' },
        { name: '투창수', tag: '원거리 · 투창', el: '풍', promote: true, general: '창성' },
        { name: '약초사', tag: '치유 · 부활', el: '수', promote: true, general: '대약사' },
        { name: '곡도병', tag: '근접 · 곡도', el: '화' },
        { name: '방패전사', tag: '탱커 · 방패', el: '토' },
        { name: '사막기병', tag: '기동 · 돌격', el: '풍' },
        { name: '강궁수', tag: '원거리 · 강궁', el: '풍' },
        { name: '대포병', tag: '광역 포격', el: '화' },
        { name: '요가수행자', tag: '기력 회복', el: '수' },
        { name: '주술사', tag: '저항 감소', el: '수' },
        { name: '코브라술사', tag: '독 · 지속피해', el: '풍' },
        { name: '인도 짐꾼', tag: '교역 적재', el: '토' }
      ]
    }
  }
};
