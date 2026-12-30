// 『만상록(萬商錄)』 1차 기본틀 게임 데이터
// 기획 종합본 v0.4 기준: 조선 12기 핵심 부대 + 4개국 8개 도시 + 16종 특산물

window.MSR_DATA = {
  // ── 1차 기본틀 아군 12기 부대 (향후 spriteUrl 추가만으로 실제 스프라이트 교체 가능)
  initialSquad: [
    { id: 'hero', role: 'hero', name: '김상단', label: '지휘', maxHp: 320, maxMp: 100, atk: 28, def: 12, range: 135, speed: 68, cooldown: 1.05, kind: 'ranged', spriteUrl: null, x: 0.34, y: 0.66 },
    { id: 'spear1', role: 'spear', name: '장창병', label: '장창', maxHp: 210, maxMp: 20, atk: 22, def: 9, range: 48, speed: 58, cooldown: 1.15, kind: 'melee', spriteUrl: null, x: 0.25, y: 0.56 },
    { id: 'spear2', role: 'spear', name: '장창병', label: '장창', maxHp: 210, maxMp: 20, atk: 22, def: 9, range: 48, speed: 58, cooldown: 1.15, kind: 'melee', spriteUrl: null, x: 0.29, y: 0.59 },
    { id: 'spear3', role: 'spear', name: '장창병', label: '장창', maxHp: 210, maxMp: 20, atk: 22, def: 9, range: 48, speed: 58, cooldown: 1.15, kind: 'melee', spriteUrl: null, x: 0.32, y: 0.52 },
    { id: 'shield1', role: 'shield', name: '방패군', label: '방패', maxHp: 310, maxMp: 20, atk: 15, def: 16, range: 36, speed: 50, cooldown: 1.35, kind: 'melee', spriteUrl: null, x: 0.42, y: 0.68 },
    { id: 'shield2', role: 'shield', name: '방패군', label: '방패', maxHp: 310, maxMp: 20, atk: 15, def: 16, range: 36, speed: 50, cooldown: 1.35, kind: 'melee', spriteUrl: null, x: 0.45, y: 0.72 },
    { id: 'archer1', role: 'archer', name: '각궁수', label: '각궁', maxHp: 135, maxMp: 30, atk: 24, def: 4, range: 210, speed: 54, cooldown: 1.25, kind: 'ranged', spriteUrl: null, x: 0.16, y: 0.62 },
    { id: 'archer2', role: 'archer', name: '각궁수', label: '각궁', maxHp: 135, maxMp: 30, atk: 24, def: 4, range: 210, speed: 54, cooldown: 1.25, kind: 'ranged', spriteUrl: null, x: 0.19, y: 0.68 },
    { id: 'cannon1', role: 'cannon', name: '화포수', label: '화포', maxHp: 170, maxMp: 60, atk: 56, def: 6, range: 265, speed: 34, cooldown: 2.7, kind: 'cannon', spriteUrl: null, x: 0.22, y: 0.74 },
    { id: 'monk1', role: 'monk', name: '산승', label: '산승', maxHp: 160, maxMp: 120, atk: 16, def: 6, range: 175, speed: 50, cooldown: 1.65, kind: 'healer', spriteUrl: null, x: 0.27, y: 0.77 },
    { id: 'cavalry1', role: 'cavalry', name: '기마장', label: '기병', maxHp: 360, maxMp: 50, atk: 34, def: 13, range: 52, speed: 84, cooldown: 1.0, kind: 'melee', spriteUrl: null, x: 0.52, y: 0.79 },
    { id: 'cart1', role: 'cart', name: '보급차', label: '보급', maxHp: 260, maxMp: 0, atk: 0, def: 10, range: 0, speed: 30, cooldown: 3.0, kind: 'support', spriteUrl: null, x: 0.29, y: 0.85 }
  ],

  // ── 스테이지별 적 웨이브
  stages: [
    {
      act: 1,
      title: '한양 외곽 · 1막',
      desc: '산적 무리 토벌',
      reward: 3200,
      enemies: [
        { role: 'bandit', name: '산적', maxHp: 130, atk: 13, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.67, y: 0.34 },
        { role: 'bandit', name: '산적', maxHp: 130, atk: 13, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.71, y: 0.37 },
        { role: 'bandit', name: '산적', maxHp: 130, atk: 13, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.74, y: 0.31 },
        { role: 'bandit', name: '산적', maxHp: 130, atk: 13, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.76, y: 0.38 },
        { role: 'boar', name: '멧돼지', maxHp: 165, atk: 16, def: 5, range: 34, speed: 52, cooldown: 1.15, x: 0.69, y: 0.42 },
        { role: 'boar', name: '멧돼지', maxHp: 165, atk: 16, def: 5, range: 34, speed: 52, cooldown: 1.15, x: 0.75, y: 0.43 },
        { role: 'bandit', name: '산적', maxHp: 130, atk: 13, def: 3, range: 36, speed: 44, cooldown: 1.25, x: 0.80, y: 0.34 }
      ]
    },
    {
      act: 2,
      title: '죽령 고개 · 2막',
      desc: '야생 멧돼지 떼와 늑대',
      reward: 5800,
      enemies: [
        { role: 'boar', name: '멧돼지', maxHp: 195, atk: 19, def: 6, range: 34, speed: 58, cooldown: 1.1, x: 0.64, y: 0.30 },
        { role: 'boar', name: '멧돼지', maxHp: 195, atk: 19, def: 6, range: 34, speed: 58, cooldown: 1.1, x: 0.69, y: 0.36 },
        { role: 'boar', name: '멧돼지', maxHp: 195, atk: 19, def: 6, range: 34, speed: 58, cooldown: 1.1, x: 0.73, y: 0.41 },
        { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 21, def: 3, range: 34, speed: 68, cooldown: 0.95, x: 0.78, y: 0.33 },
        { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 21, def: 3, range: 34, speed: 68, cooldown: 0.95, x: 0.82, y: 0.38 },
        { role: 'bandit', name: '산적두목', maxHp: 340, atk: 25, def: 8, range: 40, speed: 48, cooldown: 1.1, x: 0.76, y: 0.28 },
        { role: 'bandit', name: '산적', maxHp: 165, atk: 16, def: 4, range: 36, speed: 46, cooldown: 1.2, x: 0.68, y: 0.27 },
        { role: 'bandit', name: '산적', maxHp: 165, atk: 16, def: 4, range: 36, speed: 46, cooldown: 1.2, x: 0.81, y: 0.44 }
      ]
    },
    {
      act: 3,
      title: '대관령 목책 · 3막',
      desc: '흑곰과 산적 정예단',
      reward: 9500,
      enemies: [
        { role: 'bear', name: '흑곰', maxHp: 560, atk: 32, def: 11, range: 46, speed: 40, cooldown: 1.4, x: 0.68, y: 0.34 },
        { role: 'boar', name: '멧돼지', maxHp: 220, atk: 20, def: 7, range: 34, speed: 58, cooldown: 1.1, x: 0.64, y: 0.41 },
        { role: 'boar', name: '멧돼지', maxHp: 220, atk: 20, def: 7, range: 34, speed: 58, cooldown: 1.1, x: 0.74, y: 0.43 },
        { role: 'wolf', name: '회색늑대', maxHp: 170, atk: 23, def: 4, range: 34, speed: 70, cooldown: 0.9, x: 0.79, y: 0.30 },
        { role: 'wolf', name: '회색늑대', maxHp: 170, atk: 23, def: 4, range: 34, speed: 70, cooldown: 0.9, x: 0.82, y: 0.38 },
        { role: 'bandit', name: '산적두목', maxHp: 400, atk: 28, def: 10, range: 40, speed: 50, cooldown: 1.05, x: 0.73, y: 0.27 },
        { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 48, cooldown: 1.15, x: 0.77, y: 0.36 },
        { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 48, cooldown: 1.15, x: 0.84, y: 0.42 },
        { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 48, cooldown: 1.15, x: 0.69, y: 0.25 }
      ]
    }
  ],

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

  // ── 장비 단련 & 용병 고용 탭 샘플
  upgrades: [
    { id: 'atk_up', name: '장창·각궁 단련', tier: '공격 +15%', cost: 4500, desc: '전 부대 기본 공격력을 영구적으로 높입니다.' },
    { id: 'hp_up', name: '갑옷·방패 보강', tier: '체력 +18%', cost: 4200, desc: '전 부대 최대 체력을 영구적으로 높입니다.' },
    { id: 'cannon_up', name: '화약 정제술', tier: '포격 +25%', cost: 6800, desc: '화포 일제사격과 포탄 폭발 범위를 강화합니다.' }
  ],

  mercenaries: [
    { id: 'hire_cavalry', name: '정예 기마병', tier: '공격형', cost: 8500, desc: '빠른 돌파력으로 적 원거리와 보스를 끊어냅니다.' },
    { id: 'hire_monk', name: '고승 현진', tier: '지원형', cost: 7200, desc: '치유진 회복량과 재사용 속도가 뛰어납니다.' }
  ]
};
