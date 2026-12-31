/* 만상록 萬商錄 — 정적 데이터 (몬스터 · 용병/장수 · 장비 · 퀘스트) */
window.MSR_DATA = (function () {

  // ── 아군 직업 (전투 로스터 · 도감 공용) ──
  const CLASSES = {
    hero:   { name: '상단주',   nation: '조선', role: '타격',       stat: '힘',   sprite: 'hero',     portrait: 'hero',
              hp: 420, mp: 80,  atk: 26, resS: 22, resM: 16, range: 48,  canGround: true,  canAir: false, atkTime: 0.95, spd: 118,
              skill: '허영갑주', promote: '거상', desc: '만상록의 주인공. 갓을 눌러쓴 조선의 상단주로, 한 자루 환도와 장부로 상단을 이끈다.' },
    spearman:{ name: '창잡이',  nation: '조선', role: '타격',       stat: '힘',   sprite: 'spearman', portrait: 'spearman',
              hp: 300, mp: 40,  atk: 22, resS: 26, resM: 14, range: 54,  canGround: true,  canAir: false, atkTime: 1.05, spd: 108,
              skill: '단창 찌르기', promote: '의병장', desc: '긴 창을 세워 적의 앞을 막는 조선의 보병. 지상의 적만 노릴 수 있다.' },
    archer: { name: '각궁수',   nation: '조선', role: '원거리',     stat: '민첩', sprite: 'archer',   portrait: 'archer',
              hp: 190, mp: 50,  atk: 17, resS: 14, resM: 16, range: 300, canGround: true,  canAir: true,  atkTime: 0.9,  spd: 112,
              skill: '예약 연사', promote: '신궁', desc: '각궁으로 지상과 하늘을 모두 노린다. 예약 연사를 켜면 세 발을 잇달아 쏘아 올린다.' },
    monk:   { name: '승려',     nation: '조선', role: '치유',       stat: '지력', sprite: 'monk',     portrait: 'monk',
              hp: 170, mp: 100, atk: 8,  resS: 18, resM: 28, range: 220, canGround: true,  canAir: true,  atkTime: 1.2,  spd: 100,
              skill: '치유 염불', promote: '도승', desc: '목탁 소리로 다친 아군을 치료한다. 마력이 닿는 대로 가장 지친 이부터 돌본다.' },
    taoist: { name: '도술사',   nation: '조선', role: '마법',       stat: '지력', sprite: 'taoist',   portrait: 'taoist',
              hp: 160, mp: 120, atk: 20, resS: 10, resM: 34, range: 260, canGround: true,  canAir: true,  atkTime: 1.1,  spd: 104,
              skill: '주박청음', promote: '천사', desc: '부적을 흔들어 마법을 쏘고, 주박청음으로 적의 마법 저항을 깎는다. 하늘의 적도 노린다.' },
    porter: { name: '짐꾼',     nation: '조선', role: '보조',       stat: '체력', sprite: 'porter',   portrait: 'porter',
              hp: 260, mp: 20,  atk: 12, resS: 24, resM: 10, range: 46,  canGround: true,  canAir: false, atkTime: 1.15, spd: 102,
              skill: '몸통 박치기', promote: '표두', desc: '지게를 진 든든한 일꾼. 공격은 약하지만 앞에 서서 시간을 벌어 준다.' },
  };

  // ── 전투 편성 12인 (주인공 1 + 11기) ──
  // 아군 초기 진형 = 우측/우상단 3열 대각선 (전열 창잡이 → 중열 상단주·각궁수 → 후열 각궁수·승려·도술사·짐꾼)
  // 적 무리는 좌측/좌하단에서 대각선으로 마주 본다 (원조 거상 전투 구도).
  const ROSTER = [
    { id: 'hero',   cls: 'hero',     lv: 12, squad: 4, x: 1220, y: 535, name: '상단주' },
    { id: 'spear1', cls: 'spearman', lv: 11, squad: 1, x: 1153, y: 561 },
    { id: 'spear2', cls: 'spearman', lv: 11, squad: 1, x: 1124, y: 486 },
    { id: 'spear3', cls: 'spearman', lv: 11, squad: 1, x: 1096, y: 412 },
    { id: 'spear4', cls: 'spearman', lv: 10, squad: 1, x: 1067, y: 337 },
    { id: 'arch1',  cls: 'archer',   lv: 10, squad: 2, x: 1192, y: 461 },
    { id: 'arch2',  cls: 'archer',   lv: 10, squad: 2, x: 1163, y: 386 },
    { id: 'arch3',  cls: 'archer',   lv: 11, squad: 2, x: 1134, y: 311 },
    { id: 'arch4',  cls: 'archer',   lv: 10, squad: 2, x: 1287, y: 510 },
    { id: 'monk',   cls: 'monk',     lv: 9,  squad: 3, x: 1259, y: 435 },
    { id: 'taoist', cls: 'taoist',   lv: 10, squad: 3, x: 1230, y: 360 },
    { id: 'porter', cls: 'porter',   lv: 8,  squad: 4, x: 1202, y: 285 },
  ];
  const SQUADS = {
    1: { name: '1부대 창잡이', classes: ['spearman'] },
    2: { name: '2부대 각궁수', classes: ['archer'] },
    3: { name: '3부대 승려·도술사', classes: ['monk', 'taoist'] },
    4: { name: '4부대 주인공·짐꾼', classes: ['hero', 'porter'] },
  };

  // ── 몬스터 ──
  const MONSTERS = {
    wolf:    { id: 'wolf', name: '회색 늑대', sprite: 'wolf', lv: 10, hp: 175, atk: 16, resS: 15, resM: 5,  ground: true, air: false,
               range: 42, atkTime: 1.1, spd: 108, desc: '성문 동쪽 들판을 떠도는 회색 늑대. 무리로 몰려와 물어뜯는다.',
               spawn: '한양 성문 동쪽 들판 · 밭고랑 남동쪽', drops: [['늑대 가죽', 45], ['은화 30냥', 70]] },
    bandit:  { id: 'bandit', name: '산적', sprite: 'bandit', lv: 11, hp: 255, atk: 20, resS: 30, resM: 10, ground: true, air: false,
               range: 46, atkTime: 1.2, spd: 82, desc: '들판을 오가며 행인을 노리는 산적. 가죽 옷을 걸쳐 타격에 단단하다.',
               spawn: '동쪽 사냥터 갈림길 · 산적 패거리 무리', drops: [['산적 두건', 30], ['은화 60냥', 75]] },
    bandit2: { id: 'bandit2', name: '산적 도끼잡이', sprite: 'bandit2', lv: 12, hp: 340, atk: 26, resS: 36, resM: 12, ground: true, air: false,
               range: 50, atkTime: 1.35, spd: 74, desc: '무쇠 도끼를 든 산적의 두목급. 한 방이 무겁다.',
               spawn: '동쪽 사냥터 갈림길 · 산적 패거리 무리', drops: [['무쇠 도끼', 10], ['은화 90냥', 80]] },
    crow:    { id: 'crow', name: '검은 까마귀', sprite: 'crow', lv: 9, hp: 95, atk: 10, resS: 20, resM: 0, ground: false, air: true,
               range: 38, atkTime: 1.0, spd: 128, desc: '하늘을 나는 까마귀. 창처럼 지상만 노리는 무기는 닿지 않는다 — 각궁수와 도술사만 잡을 수 있다.',
               spawn: '동쪽 사냥터 · 산적 무리와 함께 하늘에', drops: [['까마귀 깃털', 55], ['은화 15냥', 50]] },
  };

  // ── 용병 · 장수 도감 ──
  const MERCS = [
    { id: 'hero',   name: '상단주', nation: '조선', kind: '주인공', role: '타격',       stat: '힘',   lv: 12, img: 'hero',      pt: 'hero',
      skill: '허영갑주', skillDesc: '적의 타격 저항을 8초간 크게 낮춘다.',
      promote: ['거상'], desc: '만상록의 주인공. 갓을 눌러쓴 조선의 상단주로, 한 자루 환도와 장부로 상단을 이끈다.', states: 'HP 420 · 공격 26 · 지상' },
    { id: 'spearman', name: '창잡이', nation: '조선', kind: '용병', role: '타격',     stat: '힘',   lv: 11, img: 'spearman',  pt: 'spearman',
      skill: '단창 찌르기', skillDesc: '가까운 지상의 적을 세 번 연달아 찌른다.',
      promote: ['의병장'], desc: '긴 창을 세워 적의 앞을 막는 조선의 보병. 지상의 적만 노릴 수 있다.', states: 'HP 300 · 공격 22 · 사거리 54' },
    { id: 'archer', name: '각궁수', nation: '조선', kind: '용병', role: '원거리',     stat: '민첩', lv: 10, img: 'archer',    pt: 'archer',
      skill: '예약 연사', skillDesc: '켜면 세 발을 예약해 잇달아 쏘아 올린다.',
      promote: ['신궁'], desc: '각궁으로 지상과 하늘을 모두 노린다. 예약 연사를 켜면 세 발을 잇달아 쏘아 올린다.', states: 'HP 190 · 공격 17 · 사거리 300' },
    { id: 'monk',   name: '승려', nation: '조선', kind: '용병', role: '치유',         stat: '지력', lv: 9,  img: 'monk',      pt: 'monk',
      skill: '치유 염불', skillDesc: '가장 지친 아군 한 명의 생명력을 회복시킨다.',
      promote: ['도승'], desc: '목탁 소리로 다친 아군을 치료한다. 마력이 닿는 대로 가장 지친 이부터 돌본다.', states: 'HP 170 · 치유 26 · 사거리 220' },
    { id: 'taoist', name: '도술사', nation: '조선', kind: '용병', role: '마법',       stat: '지력', lv: 10, img: 'taoist',    pt: 'taoist',
      skill: '주박청음', skillDesc: '부적을 날려 주변 적의 마법 저항을 8초간 낮춘다.',
      promote: ['천사'], desc: '부적을 흔들어 마법을 쏘고, 주박청음으로 적의 마법 저항을 깎는다. 하늘의 적도 노린다.', states: 'HP 160 · 마법 20 · 사거리 260' },
    { id: 'porter', name: '짐꾼', nation: '조선', kind: '용병', role: '보조',         stat: '체력', lv: 8,  img: 'porter',    pt: 'porter',
      skill: '몸통 박치기', skillDesc: '어깨로 밀어내며 지상의 적을 비켜 세운다.',
      promote: ['표두'], desc: '지게를 진 든든한 일꾼. 공격은 약하지만 앞에 서서 시간을 벌어 준다.', states: 'HP 260 · 공격 12 · 지상' },
    { id: 'uibyeong', name: '의병장', nation: '조선', kind: '장수', role: '타격',    stat: '힘',   lv: 20, img: 'spearman',  pt: 'spearman',
      skill: '의병 돌격', skillDesc: '줄지어 달려가 지상의 적 전열을 무너뜨린다.',
      promote: [], desc: '창잡이의 전직. 붉은 띠를 두른 의병대의 우두머리.', states: 'HP 460 · 공격 38 · 지상' },
    { id: 'singung', name: '신궁', nation: '조선', kind: '장수', role: '원거리',     stat: '민첩', lv: 20, img: 'archer',    pt: 'archer',
      skill: '백발백중', skillDesc: '하늘의 적을 우선 노려 반드시 맞힌다.',
      promote: [], desc: '각궁수의 전직. 백 걸음 밖의 까마귀도 떨어뜨린다.', states: 'HP 300 · 공격 30 · 사거리 360' },
    { id: 'cheonsa', name: '천사(天師)', nation: '조선', kind: '장수', role: '마법', stat: '지력', lv: 20, img: 'taoist',    pt: 'taoist',
      skill: '뇌법 낙뢰', skillDesc: '주박에 걸린 적에게 큰 마법 피해를 준다.',
      promote: [], desc: '도술사의 전직. 하늘의 기운을 빌어 벼락을 부른다.', states: 'HP 240 · 마법 34 · 사거리 300' },
    { id: 'dogsung', name: '도승', nation: '조선', kind: '장수', role: '치유',      stat: '지력', lv: 20, img: 'monk',      pt: 'monk',
      skill: '대흑천 염불', skillDesc: '아군 전원의 생명력을 조금씩 함께 회복시킨다.',
      promote: [], desc: '승려의 전직. 산사의 종소리로 온 편성을 감싼다.', states: 'HP 260 · 치유 40 · 사거리 260' },
    { id: 'chulgibyeong', name: '철기병', nation: '명', kind: '용병', role: '타격',  stat: '체력', lv: 14, img: 'spearman',  pt: 'spearman',
      skill: '철갑 방패', skillDesc: '방패를 세워 받는 피해를 줄인다.',
      promote: [], desc: '명의 중갑 보병. 느리지만 좀처럼 쓰러지지 않는다.', states: 'HP 420 · 공격 24 · 지상' },
    { id: 'samurai', name: '사무라이', nation: '일본', kind: '용병', role: '타격',  stat: '힘',   lv: 15, img: 'bandit2',  pt: 'bandit2',
      skill: '거합 베기', skillDesc: '한 번에 넓은 앞을 베어 낸다.',
      promote: [], desc: '일본의 무사. 긴 칼 한 자루로 승부를 낸다.', states: 'HP 360 · 공격 30 · 지상' },
  ];

  // ── 장비 도감 ──
  const EQUIPS = [
    { name: '목검',           slot: '무기',   lv: 1,  kind: '타격',   stats: '공격 +4',                   desc: '나무를 깎아 만든 수련용 검. 초보 상단주가 처음 쥔다.' },
    { name: '대나무 활',      slot: '무기',   lv: 1,  kind: '원거리', stats: '공격 +3',                   desc: '가벼운 대나무 활. 사거리는 짧지만 다루기 쉽다.' },
    { name: '청동 창',        slot: '무기',   lv: 5,  kind: '타격',   stats: '공격 +9',                   desc: '청동 촉을 단 단창. 창잡이의 기본 무기.' },
    { name: '각궁',           slot: '무기',   lv: 8,  kind: '원거리', stats: '공격 +12 · 사거리 +20',     desc: '물소뿔과 힘줄로 붙인 조선의 각궁. 멀리, 세게 날아간다.' },
    { name: '승려 목탁',      slot: '무기',   lv: 6,  kind: '치유',   stats: '치유 +12',                  desc: '참나무 목탁. 두드릴 때마다 염불이 울린다.' },
    { name: '도교 부적',      slot: '무기',   lv: 8,  kind: '마법',   stats: '마력 +14',                  desc: '붉은 주사로 그린 부적 다발. 주박청음의 힘을 키운다.' },
    { name: '베옷 도포',      slot: '방어구', lv: 1,  kind: '방어',   stats: '방어 +3',                   desc: '굵은 베로 지은 도포. 가볍고 통기성이 좋다.' },
    { name: '면갑',           slot: '방어구', lv: 5,  kind: '방어',   stats: '방어 +8 · 타격저항 +5',     desc: '무명을 누빈 갑옷. 베기와 둔기에 제법 버틴다.' },
    { name: '철갑',           slot: '방어구', lv: 10, kind: '방어',   stats: '방어 +14',                  desc: '철편을 엮은 중갑. 무겁지만 믿음직하다.' },
    { name: '갓',             slot: '방어구', lv: 1,  kind: '방어',   stats: '마법저항 +4',               desc: '머리카락으로 촘촘히 엮은 갓. 비를 막고 기운을 가린다.' },
    { name: '짚신',           slot: '방어구', lv: 1,  kind: '방어',   stats: '이동속도 +4%',              desc: '볏짚으로 삼은 신. 들길을 걷기에 가볍다.' },
    { name: '가죽 장화',      slot: '방어구', lv: 6,  kind: '방어',   stats: '방어 +3 · 이동속도 +2%',    desc: '무두질한 소가죽 장화. 돌길에서도 발이 안전하다.' },
    { name: '행수패',         slot: '장신구', lv: 3,  kind: '상업',   stats: '상재 특성 +5%',             desc: '상단 행수의 패. 상재로 팔 때 값을 조금 더 쳐준다.' },
    { name: '옥 노리개',      slot: '장신구', lv: 7,  kind: '방어',   stats: '마법저항 +8',               desc: '옥으로 깎은 노리개. 마법의 기운을 눌러 준다.' },
    { name: '늑대 이빨 목걸이', slot: '장신구', lv: 9,  kind: '타격', stats: '공격 +6',                   desc: '회색 늑대의 송곳니를 꿴 목걸이.' },
    { name: '은 팔찌',        slot: '장신구', lv: 10, kind: '방어',   stats: '방어 +5 · 마법저항 +5',     desc: '순은을 두드려 만든 팔찌. 상단의 재력을 과시한다.' },
  ];

  // ── 퀘스트 (2008 클래식 거상 초반 4단 사다리) ──
  const QUESTS = [
    { id: 'q1', title: '초보자 군영으로', desc: '성문 앞 길에서 서쪽 군영의 수행원을 찾아가 초보자 안내를 받으시오.',
      type: 'npc', npc: 'guide', goal: 1, rewardText: '은화 100냥 · 목검', coins: 100 },
    { id: 'q2', title: '산적과 늑대를 처치하라', desc: '다리 동쪽 들판에서 산적과 늑대를 처치하시오. 하늘의 까마귀는 각궁수·도술사만 노릴 수 있다.',
      type: 'pack', goal: 6, rewardText: '은화 250냥', coins: 250 },
    { id: 'q3', title: '전리품을 상재하라', desc: '전리품을 성문 광장의 상재 노인에게 팔아 은화로 바꾸시오.',
      type: 'npc', npc: 'peddler', goal: 1, rewardText: '은화 180냥', coins: 180 },
    { id: 'q4', title: '첫 용병을 고용하라', desc: '성문 안 용병소 주인을 찾아가 첫 용병을 고용하고 전직 길을 여시오.',
      type: 'npc', npc: 'hire', goal: 1, rewardText: '용병 1명 합류 · 은화 300냥', coins: 300 },
  ];

  return { CLASSES, ROSTER, SQUADS, MONSTERS, MERCS, EQUIPS, QUESTS };
})();
