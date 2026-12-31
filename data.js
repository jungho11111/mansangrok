// 『만상록(萬商錄)』 v0.5 게임 데이터 — 거상식 오픈월드 지도 (도시 선택형 스테이지 없음)
// 4개국 8도시 · 도시간 육로/해로 연결망 · 16종 교역품 도시별 시세(특산 매입↓ / 수요 매도↑)
// · 12기 부대(기력 회복 산수술사 + 치유 산승 포함) · 48종 용병 + 12명 장수 도감
// · 하루 2회 360분 자동 채집/채광 · 상재 잡템 · 오픈월드 배회 몬스터 무리 8종

(function () {
  // 전투 진형 배치 헬퍼 (전장 1000×562 기준 % 좌표)
  const FORM = (list) => list.map((d, i) => {
    const col = i % 4, row = (i / 4) | 0;
    return Object.assign({}, d, {
      x: Math.round((0.655 + col * 0.056 + (row % 2) * 0.02) * 1000) / 1000,
      y: Math.round((0.30 + row * 0.088 + (col % 2) * 0.016) * 1000) / 1000
    });
  });

  window.MSR_DATA = {
    version: '0.7.0',

    // ── 서버 목록 (v0.6: 타이틀 화면 통합 서버 선택 — 한양 운영중, 나머지 준비중)
    servers: [
      { id: 'hanyang', name: '한양', region: '조선', desc: '조선 거점 · 거상 오픈월드', load: '추천 · 운영중', status: '운영중', open: true },
      { id: 'bukgyeong', name: '북경', region: '명', desc: '대륙 교역 서버', load: '준비중', status: '준비중', open: false },
      { id: 'osaka', name: '오사카', region: '일본', desc: '해상 교역 서버', load: '준비중', status: '준비중', open: false },
      { id: 'goa', name: '고아', region: '인도', desc: '향신 교역 서버', load: '준비중', status: '준비중', open: false }
    ],

    // ── v0.6 캐릭터 생성: 4개국 × 남/녀 = 오리지널 8인 (수묵화 생성 화면 2×4 그리드)
    createChars: [
      { id: 'joseon_m', nation: 'joseon', nationName: '조선', sex: '남', name: '한양 상단주', portrait: 'hero_joseon', start: '한양',
        traits: ['상재 안목 — 상재 판매 보너스 +2%', '균형 성장 — 모든 능력치 고르게 성장'],
        desc: '거상의 길을 걷는 조선 상단의 주인공. 한양 장시에서 시작해 8도와 4개국을 누빕니다.' },
      { id: 'joseon_f', nation: 'joseon', nationName: '조선', sex: '여', name: '한복 상녀', portrait: 'hero_joseon_f', start: '한양',
        traits: ['눈썰미 — 신용 경험치 +5%', '민첩한 걸음 — 이동 속도 +4%'],
        desc: '장부와 셈에 밝은 조선의 여상. 한양 저잣거리에서 상단을 일으킵니다.' },
      { id: 'ming_m', nation: 'ming', nationName: '명', sex: '남', name: '대륙 대상주', portrait: 'hero_ming', start: '한양',
        traits: ['대상의 안목 — 교역품 매입 1% 할인', '화포 친화 — 포격 피해 +5%'],
        desc: '비단과 보이차를 싣고 대륙을 오가는 명의 대상. 북경 관문으로 이어지는 길을 압니다.' },
      { id: 'ming_f', nation: 'ming', nationName: '명', sex: '여', name: '비단 상녀', portrait: 'hero_ming_f', start: '한양',
        traits: ['비단 결 — 매도 수익 +1%', '인내심 — 최대 생명력 +4%'],
        desc: '명 황실에 비단을 납품하던 상가의 딸. 우아한 부채결로 거래를 풀어 갑니다.' },
      { id: 'japan_m', nation: 'japan', nationName: '일본', sex: '남', name: '해상 상단주', portrait: 'hero_japan', start: '한양',
        traits: ['해상 감각 — 부산항 바닷길에 밝음', '결단 — 공격력 +4%'],
        desc: '은괴와 명검을 싣고 항해하는 일본의 해상 상단. 오사카 포구로 이어지는 바닷길을 아우릅니다.' },
      { id: 'japan_f', nation: 'japan', nationName: '일본', sex: '여', name: '오사카 상녀', portrait: 'hero_japan_f', start: '한양',
        traits: ['주판 셈 — 교역품 매입 1% 할인', '재빠름 — 기력 회복 +5%'],
        desc: '작은 칠함 하나를 들고 조선과 오사카를 오가는 여상. 인정과 셈이 모두 빠릅니다.' },
      { id: 'india_m', nation: 'india', nationName: '인도', sex: '남', name: '향신 상단주', portrait: 'hero_india', start: '한양',
        traits: ['향신 지식 — 교역품 매도 수익 +1%', '강건함 — 최대 생명력 +5%'],
        desc: '계피 향신료를 싣고 말라바를 오가는 고아의 상단. 남방 밀림의 길을 잘 압니다.' },
      { id: 'india_f', nation: 'india', nationName: '인도', sex: '여', name: '계피 상녀', portrait: 'hero_india_f', start: '한양',
        traits: ['향료 조제 — 기력 회복 +5%', '침착 — 방어력 +4%'],
        desc: '후추와 계피의 향을 알아보는 고아의 여상. 고요한 미소로 흥정을 마무리합니다.' }
    ],

    // ── v0.6 장비·가방 — 생성 즉시 지급되는 훈련생의 무기(거래불가)
    itemSlots: [
      { id: 'helm', name: '투구' }, { id: 'weapon', name: '무기' }, { id: 'armor', name: '갑옷' },
      { id: 'gloves', name: '장갑' }, { id: 'boots', name: '신발' }, { id: 'trinket', name: '장신구' }
    ],
    items: {
      trainer_weapon: {
        id: 'trainer_weapon', name: '훈련생의 무기', slot: 'weapon', slotName: '무기', trade: '거래불가',
        reqLv: 1, atk: 12, def: 0, hp: 0, mp: 0, weight: 8,
        desc: '상단 신입에게 지급되는 수련용 목검. 손에 익는 가벼운 무게가 장점입니다.',
        special: '장착 시 공격력 +12', icon: 'assets/art/items/trainer_weapon.png'
      },
      scholar_hat: {
        id: 'scholar_hat', name: '유생의 갓', slot: 'helm', slotName: '투구', trade: '거래불가',
        reqLv: 1, atk: 0, def: 3, hp: 20, mp: 5, weight: 3,
        desc: '한양 성균관 유생이 쓰던 검은 갓. 먼지가 앉아 있어도 단정합니다.',
        special: '방어력 +3 · 최대 생명력 +20', icon: 'assets/ui/guard.png'
      },
      hemp_armor: {
        id: 'hemp_armor', name: '무명 도포', slot: 'armor', slotName: '갑옷', trade: '거래불가',
        reqLv: 1, atk: 0, def: 5, hp: 30, mp: 0, weight: 6,
        desc: '째임새가 좋은 무명 도포. 거친 길을 걷기에 알맞습니다.',
        special: '방어력 +5 · 최대 생명력 +30', icon: 'assets/ui/defence.png'
      }
    },

    // ── v0.6 큰 지도 검색 — NPC/임무 탭 목록
    mapNpcs: [
      { id: 'npc_inn', name: '주막 주모', where: '한양 마을 · 주막', hint: '용병 고용 · 장수 전직', target: { kind: 'town', spot: 'inn' } },
      { id: 'npc_market', name: '시장 상인', where: '한양 마을 · 시장', hint: '한양 장시 교역품', target: { kind: 'town', spot: 'market' } },
      { id: 'npc_forge', name: '대장간 장인', where: '한양 마을 · 대장간', hint: '장비 단련', target: { kind: 'town', spot: 'forge' } },
      { id: 'npc_stall', name: '좌판 상인', where: '한양 마을 · 좌판', hint: '내 좌판', target: { kind: 'town', spot: 'stall' } },
      { id: 'npc_post', name: '역참 마부', where: '한양 마을 · 역참', hint: '교역 지도 · 출항', target: { kind: 'town', spot: 'post' } },
      { id: 'npc_herb', name: '약초 소녀', where: '한양 마을 · 채집밭', hint: '채집 · 채광', target: { kind: 'town', spot: 'gather' } },
      { id: 'npc_gate', name: '한양 성문 수문장', where: '한양 성문 밖', hint: '한양 마을 입구', target: { kind: 'gate', city: 'hanyang' } },
      { id: 'npc_incheon', name: '인천 포구지기', where: '인천 포구', hint: '서해 포구 장시', target: { kind: 'gate', city: 'incheon' } },
      { id: 'npc_gaeseong', name: '개성 성문지기', where: '개성 성문', hint: '송악 상단 장시', target: { kind: 'gate', city: 'gaeseong' } },
      { id: 'npc_busan', name: '부산항 선장', where: '부산항 포구', hint: '남해 포구 · 바닷길', target: { kind: 'gate', city: 'busan' } },
      { id: 'npc_amrok', name: '압록강 관문지기', where: '압록강 관문', hint: '국경 성채', target: { kind: 'gate', city: 'amrok' } },
      { id: 'npc_bukgyeong', name: '북경 관문지기', where: '북경 가는 관문', hint: '대륙 관문 장시', target: { kind: 'gate', city: 'bukgyeong' } },
      { id: 'npc_osaka', name: '오사카 포구지기', where: '오사카 포구', hint: '세토 해안 장시', target: { kind: 'gate', city: 'osaka' } },
      { id: 'npc_goa', name: '고아 포구지기', where: '고아 포구', hint: '말라바 해안 장시', target: { kind: 'gate', city: 'goa' } }
    ],

    // ── v0.6 하단 채팅 바 샘플 알림 (일반 | 상단 | 파티)
    chatLines: {
      general: [
        '한양 장시에 한지와 약재가 새로 들어왔습니다.',
        '성문 밖 남쪽 길에 들개 떼가 또 나타났다는 소문입니다.',
        '인천 포구로 가는 길, 다리 위 바람이 셉니다.',
        '[거상] 오늘 북경행 비단 시세가 오름세입니다.',
        '[상인] 개성 홍삼을 한양에 실어 오면 차익이 큽니다.'
      ],
      guild: [
        '상단 공지 — 훈련생의 무기는 가방에서 장착할 수 있습니다.',
        '상단 공지 — 메인 퀘스트를 따라가면 장수 전직까지 안내합니다.'
      ],
      party: [
        '파티 채팅은 아직 조용합니다.',
        '같이 사냥할 동료를 기다리는 중입니다.'
      ]
    },

    // ── 4개국 (모든 국적이 한양 거점에서 시작)
    nations: [
      { id: 'joseon', name: '조선', hub: '한양', element: '토', seal: '朝', color: '#3a6289', motto: '근면·상재의 상단', note: '한양·인천·개성·압록강·부산항' },
      { id: 'ming', name: '명', hub: '북경', element: '화', seal: '明', color: '#9b3f32', motto: '대륙의 대상단', note: '북경 — 비단 · 백자 · 보이차 · 옥 패물' },
      { id: 'japan', name: '일본', hub: '오사카', element: '풍', seal: '日', color: '#4e7a63', motto: '해상의 상단', note: '오사카 — 해동 은괴 · 명검' },
      { id: 'india', name: '인도', hub: '고아', element: '수', seal: '印', color: '#8a5a32', motto: '향신의 상단', note: '고아 — 계피 향신료 · 목화 원단' }
    ],

    // ── v0.5 캐릭터 생성: 국적별 주인공 외형 3종 (portrait_frame 안에 실제 초상화 표시)
    appearances: {
      joseon: [
        { id: 'joseon_merchant', name: '한양 상단주', tag: '균형 · 상재', portrait: 'hero_joseon', desc: '거상의 길을 걷는 조선 상단의 주인공' },
        { id: 'joseon_archer', name: '각궁 명사수', tag: '원거리 · 각궁', portrait: 'archer', desc: '바람을 읽는 조선의 각궁수' },
        { id: 'joseon_spear', name: '장창 선봉', tag: '전열 · 장창', portrait: 'spear', desc: '긴 창으로 전열을 지키는 선봉장' }
      ],
      ming: [
        { id: 'ming_leader', name: '대륙 대상단주', tag: '균형 · 교역', portrait: 'hero_ming', desc: '비단과 보이차를 싣고 오는 명의 대상' },
        { id: 'ming_cannon', name: '화포 책사', tag: '중화기 · 포격', portrait: 'cannon', desc: '화약을 다루는 명의 포술가' },
        { id: 'ming_shield', name: '철벽 방패수', tag: '전열 · 방패', portrait: 'shield', desc: '큰 방패로 부대를 가리는 수호자' }
      ],
      japan: [
        { id: 'japan_merchant', name: '해상 상단주', tag: '균형 · 해상', portrait: 'hero_japan', desc: '은괴와 명검을 싣고 항해하는 해상 상단' },
        { id: 'japan_gunner', name: '조총 사수', tag: '원거리 · 조총', portrait: 'gunner', desc: '오사카 상단이 고용한 조총수' },
        { id: 'japan_cavalry', name: '기마 무사', tag: '기동 · 기병', portrait: 'cavalry', desc: '빠른 돌파력의 일본 기병' }
      ],
      india: [
        { id: 'india_merchant', name: '향신 상단주', tag: '균형 · 향신', portrait: 'hero_india', desc: '계피 향신료를 싣고 말라바를 오가는 상단' },
        { id: 'india_monk', name: '요가 수행승', tag: '치유 · 범위', portrait: 'monk', desc: '침묵과 치유의 인도 수행자' },
        { id: 'india_mpmonk', name: '주술 술사', tag: '기력 · 도술', portrait: 'mpmonk', desc: '기력을 다루는 인도 주술사' }
      ]
    },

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
      { id: 'claw', name: '흑곰 발톱', desc: '약재·장식용 희귀 전리품.', value: 720 },
      { id: 'dog_fur', name: '들개 가죽', desc: '거친 들개 가죽. 방한용으로 거래된다.', value: 210 },
      { id: 'steppe_strap', name: '마적 가죽허리띠', desc: '초원 마적이 차던 두꺼운 허리띠.', value: 780 },
      { id: 'pirate_charm', name: '왜구 부적', desc: '낡은 놋쇠 부적. 장식용으로 값이 나간다.', value: 920 },
      { id: 'tiger_pelt', name: '호랑이 가죽', desc: '압록강 고개에서만 얻는 귀한 가죽.', value: 1450 },
      { id: 'ivory_chip', name: '상아 조각', desc: '밀림 거대 야수에게서 얻은 상아 파편.', value: 2200 }
    ],

    // ── 채집·채광 재료
    materials: {
      wild_herb: { name: '산약초', kind: 'herb', value: 120 },
      heal_potion: { name: '회복약', kind: 'herb', value: 420 },
      spirit_herb: { name: '영약초', kind: 'herb', value: 1300 },
      iron_ingot: { name: '무쇠 주괴', kind: 'mine', value: 220 },
      enhance_stone: { name: '강화석', kind: 'mine', value: 560 },
      promote_ticket: { name: '전직 패', kind: 'mine', value: 1900 },
      awaken_stone: { name: '각성 영석', kind: 'both', value: 3600 },
      train_book: { name: '훈련서', kind: 'etc', value: 900 }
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

    // ── 오픈월드 8개 도시 (worldmap_bg.jpg 좌표 % 기준)
    // specialty: 그 도시 특산품(매입 저렴 −24%) / demand: 그 도시 수요품(매도 고가 +34%)
    cities: [
      {
        id: 'hanyang', name: '한양', seal: '漢', region: '조선', nation: 'joseon',
        x: 66.7, y: 39.3, zone: '경기의 들판', tag: '조선 수도 · 장시',
        specialty: ['hanji', 'herbs', 'celadon'], demand: ['silk', 'jade', 'sword', 'pearl', 'linen'],
        travelSec: 3,
        desc: '육조거리와 장시가 늘어선 조선의 수도. 한지를 비롯한 조선 특산품이 놓여 있고, 명의 비단과 일본의 명검을 찾는 상인들이 모인다.'
      },
      {
        id: 'incheon', name: '인천', seal: '仁', region: '조선', nation: 'joseon',
        x: 61.3, y: 41.6, zone: '서해 포구', tag: '서해 포구 · 해상 무역',
        specialty: ['salt', 'pearl'], demand: ['silk', 'spice', 'silver', 'tea'],
        travelSec: 4,
        desc: '서해로 뻗은 포구. 갯벌의 천일염과 남해 진주가 쏟아지고, 바다로 건너온 명 비단과 인도 향신료가 이곳에서 팔린다.'
      },
      {
        id: 'gaeseong', name: '개성', seal: '開', region: '조선', nation: 'joseon',
        x: 63.3, y: 36.3, zone: '송악 상단길', tag: '인삼 · 상단 중심',
        specialty: ['hongsam', 'sansam'], demand: ['silk', 'porcelain', 'jade', 'salt', 'linen'],
        travelSec: 4,
        desc: '고려 홍삼과 천년 산삼을 캐어 내는 상단의 고장. 개성 홍삼은 북경과 오사카에서 가장 비싸게 팔린다.'
      },
      {
        id: 'amrok', name: '압록강', seal: '關', region: '조선', nation: 'joseon',
        x: 65.0, y: 25.0, zone: '압록강 국경', tag: '국경 관문 · 국제 교역',
        specialty: ['sansam'], demand: ['silk', 'sword', 'silver', 'celadon', 'salt', 'iron'],
        travelSec: 6,
        desc: '조선과 명을 잇는 국경 관문 성채. 국경을 넘는 상단이 이곳에서 물자를 바꾸며, 고갯길에는 도적단과 호랑이가 출몰한다.'
      },
      {
        id: 'busan', name: '부산항', seal: '釜', region: '조선', nation: 'joseon',
        x: 68.2, y: 49.2, zone: '남해 포구', tag: '일본 해상 연결',
        specialty: ['iron', 'pearl'], demand: ['silk', 'silver', 'tea', 'spice', 'porcelain', 'linen'],
        travelSec: 5,
        desc: '일본으로 가는 배가 오가는 남해의 큰 포구. 동래 철기와 남해 진주를 싣고 왜관(倭館)으로 향하는 상단이 끊이지 않는다.'
      },
      {
        id: 'bukgyeong', name: '북경', seal: '京', region: '명', nation: 'ming',
        x: 32.5, y: 41.5, zone: '연경 평야', tag: '비단 · 도자기 · 철기',
        specialty: ['silk', 'porcelain', 'tea', 'jade'], demand: ['hongsam', 'sansam', 'silver', 'spice', 'sword', 'pearl', 'hanji'],
        travelSec: 12,
        desc: '대륙의 황성. 비단과 백자, 보이차, 옥 패물이 쏟아지고 조선 홍삼과 일본 은괴를 사들이는 대상단이 모인다.'
      },
      {
        id: 'osaka', name: '오사카', seal: '坂', region: '일본', nation: 'japan',
        x: 85.2, y: 51.8, zone: '세토 해안', tag: '은 · 조총 · 해상',
        specialty: ['silver', 'sword'], demand: ['silk', 'hongsam', 'hanji', 'celadon', 'herbs', 'spice', 'tea', 'porcelain'],
        travelSec: 10,
        desc: '성곽 아래 오사카 상인의 물류 거점. 해동 은괴와 명검이 쏟아지고, 조선의 인삼과 한지, 명의 비단을 비싸게 사 간다.'
      },
      {
        id: 'goa', name: '고아', seal: '高', region: '인도', nation: 'india',
        x: 12.8, y: 82.5, zone: '말라바 해안', tag: '향신료 · 보석 · 코끼리',
        specialty: ['spice', 'linen'], demand: ['silk', 'jade', 'celadon', 'hanji', 'porcelain', 'sword'],
        travelSec: 20,
        desc: '인도 서해안의 항구 도시. 계피 향신료와 목화 원단이 이곳에서 시작해 동방의 모든 도시로 실려 나간다.'
      }
    ],

    // ── 오픈월드 도로·해로 연결망 (via: 중간 경유지 % 좌표)
    routes: [
      { id: 'hanyang-incheon', from: 'hanyang', to: 'incheon', type: 'land', via: [[64.6, 40.6]] },
      { id: 'hanyang-gaeseong', from: 'hanyang', to: 'gaeseong', type: 'land', via: [[65.4, 38.0]] },
      { id: 'gaeseong-amrok', from: 'gaeseong', to: 'amrok', type: 'land', via: [[62.8, 31.6]] },
      { id: 'amrok-bukgyeong', from: 'amrok', to: 'bukgyeong', type: 'land', via: [[58.5, 21.0], [52.0, 21.5], [46.5, 27.5], [40.0, 32.5], [36.0, 37.0]] },
      { id: 'hanyang-busan', from: 'hanyang', to: 'busan', type: 'land', via: [[67.6, 44.6]] },
      { id: 'incheon-bukgyeong', from: 'incheon', to: 'bukgyeong', type: 'sea', via: [[57.5, 43.0], [52.5, 44.5], [46.0, 46.0], [40.0, 45.0], [36.0, 43.5]] },
      { id: 'busan-osaka', from: 'busan', to: 'osaka', type: 'sea', via: [[71.0, 51.5], [75.0, 53.5], [79.5, 53.0], [82.5, 52.5]] },
      { id: 'busan-goa', from: 'busan', to: 'goa', type: 'sea', via: [[67.6, 54.0], [58.0, 70.0], [50.0, 83.0], [40.0, 91.0], [28.0, 96.0], [16.0, 99.0], [4.0, 94.0], [6.0, 86.5]] }
    ],

    // ── 오픈월드 배회 몬스터 무리 8종 (스테이지 선택 없음 — 지도 위를 떠돌아다닌다)
    monsterPacks: [
      {
        id: 'hanyang_plain', name: '한양 남쪽 들판', foe: '늑대·들개 무리', zone: '경기 남부 들판',
        lv: 2, x: 64.0, y: 47.5, r: 0.7, labelSide: 'left',
        members: ['hound', 'hound', 'wolf', 'hound', 'wolf'],
        desc: '한양 장시로 드나드는 상단의 짐마차를 노리는 들개와 회색늑대 떼.',
        reward: 2200, xp: 80, credit: 40,
        junk: [{ id: 'dog_fur', qty: 2 }, { id: 'pelt', qty: 1 }],
        enemies: FORM([
          { role: 'hound', name: '들개', maxHp: 120, atk: 12, def: 2, range: 32, speed: 58, cooldown: 1.0 },
          { role: 'hound', name: '들개', maxHp: 120, atk: 12, def: 2, range: 32, speed: 58, cooldown: 1.0 },
          { role: 'hound', name: '들개', maxHp: 120, atk: 12, def: 2, range: 32, speed: 58, cooldown: 1.0 },
          { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 16, def: 3, range: 34, speed: 66, cooldown: 0.95 },
          { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 16, def: 3, range: 34, speed: 66, cooldown: 0.95 },
          { role: 'wolf', name: '회색늑대', maxHp: 150, atk: 16, def: 3, range: 34, speed: 66, cooldown: 0.95 }
        ])
      },
      {
        id: 'gaeseong_forest', name: '개성 북쪽 숲', foe: '멧돼지·산적', zone: '송악 북쪽 숲',
        lv: 4, x: 64.4, y: 31.0, r: 0.7, labelSide: 'left',
        members: ['boar', 'boar', 'bandit', 'boar', 'banditboss'],
        desc: '개성에서 국경으로 가는 숲길을 차지한 멧돼지 떼와 산적 무리.',
        reward: 4200, xp: 150, credit: 65,
        junk: [{ id: 'tusk', qty: 3 }, { id: 'pelt', qty: 2 }, { id: 'cloth', qty: 1 }, { id: 'bandana', qty: 1 }],
        enemies: FORM([
          { role: 'boar', name: '멧돼지', maxHp: 195, atk: 18, def: 6, range: 34, speed: 58, cooldown: 1.1 },
          { role: 'boar', name: '멧돼지', maxHp: 195, atk: 18, def: 6, range: 34, speed: 58, cooldown: 1.1 },
          { role: 'boar', name: '멧돼지', maxHp: 195, atk: 18, def: 6, range: 34, speed: 58, cooldown: 1.1 },
          { role: 'bandit', name: '산적', maxHp: 165, atk: 15, def: 4, range: 36, speed: 46, cooldown: 1.2 },
          { role: 'bandit', name: '산적', maxHp: 165, atk: 15, def: 4, range: 36, speed: 46, cooldown: 1.2 },
          { role: 'bandit', name: '산적', maxHp: 165, atk: 15, def: 4, range: 36, speed: 46, cooldown: 1.2, variant: 1 },
          { role: 'banditboss', name: '산적두목', maxHp: 320, atk: 23, def: 8, range: 40, speed: 48, cooldown: 1.1 }
        ])
      },
      {
        id: 'hwangha_ferry', name: '황하 나루', foe: '수적 무리', zone: '황하 나루',
        lv: 5, x: 42.5, y: 48.5, r: 1.3,
        members: ['bandit', 'wokou', 'bandit', 'boar', 'banditboss'],
        desc: '황하 나루에 자리 잡은 수적. 인천과 북경을 오가는 상단의 배와 짐을 노린다.',
        reward: 5200, xp: 185, credit: 75,
        junk: [{ id: 'cloth', qty: 2 }, { id: 'tusk', qty: 2 }, { id: 'bandana', qty: 1 }, { id: 'arrowhead', qty: 2 }],
        enemies: FORM([
          { role: 'bandit', name: '수적', maxHp: 180, atk: 17, def: 5, range: 36, speed: 46, cooldown: 1.15 },
          { role: 'bandit', name: '수적', maxHp: 180, atk: 17, def: 5, range: 36, speed: 46, cooldown: 1.15, variant: 1 },
          { role: 'bandit', name: '수적', maxHp: 180, atk: 17, def: 5, range: 36, speed: 46, cooldown: 1.15 },
          { role: 'wokou', name: '수적 괴수', maxHp: 210, atk: 19, def: 5, range: 38, speed: 54, cooldown: 1.1, variant: 1 },
          { role: 'boar', name: '들멧돼지', maxHp: 220, atk: 20, def: 7, range: 34, speed: 58, cooldown: 1.1 },
          { role: 'boar', name: '들멧돼지', maxHp: 220, atk: 20, def: 7, range: 34, speed: 58, cooldown: 1.1 },
          { role: 'banditboss', name: '수적 두목', maxHp: 360, atk: 25, def: 9, range: 40, speed: 50, cooldown: 1.1 }
        ])
      },
      {
        id: 'liaodong_plain', name: '요동 벌판', foe: '마적·산적', zone: '요동 벌판',
        lv: 6, x: 51.5, y: 23.0, r: 1.4,
        members: ['marauder', 'marauder', 'bandit', 'marauder', 'banditboss'],
        desc: '압록강과 북경을 잇는 관도(官道)를 노리는 초원 마적과 떠돌이 산적.',
        reward: 6600, xp: 230, credit: 85,
        junk: [{ id: 'steppe_strap', qty: 2 }, { id: 'cloth', qty: 2 }, { id: 'bandana', qty: 2 }],
        enemies: FORM([
          { role: 'marauder', name: '마적', maxHp: 210, atk: 21, def: 6, range: 34, speed: 56, cooldown: 1.1 },
          { role: 'marauder', name: '마적', maxHp: 210, atk: 21, def: 6, range: 34, speed: 56, cooldown: 1.1 },
          { role: 'marauder', name: '마적', maxHp: 210, atk: 21, def: 6, range: 34, speed: 56, cooldown: 1.1 },
          { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 46, cooldown: 1.15, variant: 1 },
          { role: 'bandit', name: '산적', maxHp: 185, atk: 18, def: 5, range: 36, speed: 46, cooldown: 1.15 },
          { role: 'wolf', name: '회색늑대', maxHp: 170, atk: 21, def: 4, range: 34, speed: 68, cooldown: 0.95 },
          { role: 'banditboss', name: '마적 두목', maxHp: 380, atk: 26, def: 9, range: 40, speed: 50, cooldown: 1.1 }
        ])
      },
      {
        id: 'japan_coast', name: '일본 해안', foe: '왜구', zone: '세토 해안',
        lv: 7, x: 81.3, y: 53.0, r: 1.0,
        members: ['wokou', 'wokou', 'wokou', 'wokou', 'banditboss'],
        desc: '오사카 앞바다에 상륙한 왜구 무리. 조선 상단의 배를 노린다.',
        reward: 7800, xp: 270, credit: 95,
        junk: [{ id: 'pirate_charm', qty: 2 }, { id: 'arrowhead', qty: 2 }, { id: 'cloth', qty: 1 }],
        enemies: FORM([
          { role: 'wokou', name: '왜구', maxHp: 230, atk: 24, def: 5, range: 38, speed: 58, cooldown: 1.05 },
          { role: 'wokou', name: '왜구', maxHp: 230, atk: 24, def: 5, range: 38, speed: 58, cooldown: 1.05, variant: 1 },
          { role: 'wokou', name: '왜구', maxHp: 230, atk: 24, def: 5, range: 38, speed: 58, cooldown: 1.05 },
          { role: 'wokou', name: '왜구', maxHp: 230, atk: 24, def: 5, range: 38, speed: 58, cooldown: 1.05, variant: 1 },
          { role: 'wokou', name: '왜구', maxHp: 230, atk: 24, def: 5, range: 38, speed: 58, cooldown: 1.05 },
          { role: 'banditboss', name: '왜구 두목', maxHp: 420, atk: 29, def: 9, range: 40, speed: 52, cooldown: 1.05 }
        ])
      },
      {
        id: 'amrok_pass', name: '압록강 고개', foe: '호랑이·도적단', zone: '압록강 고갯길',
        lv: 8, x: 59.5, y: 22.0, r: 0.9, labelSide: 'top',
        members: ['tiger', 'bandit', 'tiger', 'banditboss', 'bandit'],
        desc: '국경 고갯길에 자리 잡은 도적단과 굶주린 호랑이.',
        reward: 9400, xp: 310, credit: 110,
        junk: [{ id: 'tiger_pelt', qty: 2 }, { id: 'claw', qty: 1 }, { id: 'bandana', qty: 2 }, { id: 'pelt', qty: 2 }],
        enemies: FORM([
          { role: 'tiger', name: '호랑이', maxHp: 480, atk: 34, def: 9, range: 46, speed: 52, cooldown: 1.35 },
          { role: 'tiger', name: '호랑이', maxHp: 480, atk: 34, def: 9, range: 46, speed: 52, cooldown: 1.35 },
          { role: 'bandit', name: '도적', maxHp: 200, atk: 20, def: 6, range: 36, speed: 48, cooldown: 1.1 },
          { role: 'bandit', name: '도적', maxHp: 200, atk: 20, def: 6, range: 36, speed: 48, cooldown: 1.1, variant: 1 },
          { role: 'bandit', name: '도적', maxHp: 200, atk: 20, def: 6, range: 36, speed: 48, cooldown: 1.1 },
          { role: 'wolf', name: '회색늑대', maxHp: 180, atk: 22, def: 4, range: 34, speed: 68, cooldown: 0.95 },
          { role: 'banditboss', name: '도적단 두목', maxHp: 460, atk: 30, def: 10, range: 40, speed: 50, cooldown: 1.05 }
        ])
      },
      {
        id: 'ming_steppe', name: '명나라 초원', foe: '마적단', zone: '연북 초원',
        lv: 9, x: 40.5, y: 30.5, r: 1.5,
        members: ['marauder', 'marauder', 'tiger', 'marauder', 'banditboss'],
        desc: '북경 북쪽 초원을 휩쓰는 마적단. 말을 몰고 관도를 습격한다.',
        reward: 11200, xp: 350, credit: 125,
        junk: [{ id: 'steppe_strap', qty: 3 }, { id: 'tiger_pelt', qty: 1 }, { id: 'cloth', qty: 2 }],
        enemies: FORM([
          { role: 'marauder', name: '마적', maxHp: 250, atk: 26, def: 7, range: 34, speed: 58, cooldown: 1.05 },
          { role: 'marauder', name: '마적', maxHp: 250, atk: 26, def: 7, range: 34, speed: 58, cooldown: 1.05 },
          { role: 'marauder', name: '마적', maxHp: 250, atk: 26, def: 7, range: 34, speed: 58, cooldown: 1.05 },
          { role: 'marauder', name: '마적', maxHp: 250, atk: 26, def: 7, range: 34, speed: 58, cooldown: 1.05 },
          { role: 'tiger', name: '호랑이', maxHp: 480, atk: 34, def: 9, range: 46, speed: 52, cooldown: 1.35 },
          { role: 'wolf', name: '회색늑대', maxHp: 190, atk: 23, def: 5, range: 34, speed: 68, cooldown: 0.95 },
          { role: 'wolf', name: '회색늑대', maxHp: 190, atk: 23, def: 5, range: 34, speed: 68, cooldown: 0.95 },
          { role: 'banditboss', name: '마적 두목', maxHp: 540, atk: 33, def: 11, range: 42, speed: 54, cooldown: 1.0 }
        ])
      },
      {
        id: 'india_jungle', name: '인도 밀림', foe: '거대 야수', zone: '데칸 밀림',
        lv: 10, x: 21.5, y: 86.0, r: 1.5,
        members: ['beast', 'tiger', 'beast', 'tiger', 'banditboss'],
        desc: '고아 뒤편 데칸 밀림의 지배자. 거대 야수와 밀림 약탈자가 길을 막는다.',
        reward: 14000, xp: 420, credit: 150,
        junk: [{ id: 'ivory_chip', qty: 2 }, { id: 'tiger_pelt', qty: 2 }, { id: 'claw', qty: 2 }],
        enemies: FORM([
          { role: 'beast', name: '거대 야수', maxHp: 760, atk: 42, def: 13, range: 50, speed: 44, cooldown: 1.4 },
          { role: 'beast', name: '거대 야수', maxHp: 760, atk: 42, def: 13, range: 50, speed: 44, cooldown: 1.4 },
          { role: 'tiger', name: '호랑이', maxHp: 520, atk: 36, def: 10, range: 46, speed: 54, cooldown: 1.3 },
          { role: 'tiger', name: '호랑이', maxHp: 520, atk: 36, def: 10, range: 46, speed: 54, cooldown: 1.3 },
          { role: 'bandit', name: '밀림 약탈자', maxHp: 230, atk: 24, def: 7, range: 36, speed: 52, cooldown: 1.1 },
          { role: 'bandit', name: '밀림 약탈자', maxHp: 230, atk: 24, def: 7, range: 36, speed: 52, cooldown: 1.1, variant: 1 },
          { role: 'banditboss', name: '밀림 우두머리', maxHp: 620, atk: 38, def: 12, range: 42, speed: 52, cooldown: 1.05 }
        ])
      }
    ],

    // ── 마을 핫스팟 (hanyang_town_bg.jpg 좌표 %) — 탭 이동 + 모서리 퀵이동 공용
    townSpots: [
      { id: 'inn', name: '주막', sub: '용병소 · 부대 편성', plaque: { x: 0.385, y: 0.155 }, walk: { x: 0.37, y: 0.38 }, hit: { x1: 0.28, y1: 0.09, x2: 0.50, y2: 0.31 } },
      { id: 'market', name: '시장', sub: '상점 · 교역품 · 상재', plaque: { x: 0.525, y: 0.25 }, walk: { x: 0.48, y: 0.55 }, hit: { x1: 0.40, y1: 0.25, x2: 0.64, y2: 0.52 } },
      { id: 'forge', name: '대장간', sub: '공방 · 장비 단련', plaque: { x: 0.745, y: 0.365 }, walk: { x: 0.775, y: 0.585 }, hit: { x1: 0.66, y1: 0.37, x2: 0.84, y2: 0.54 } },
      { id: 'stall', name: '좌판', sub: '거래소', plaque: { x: 0.79, y: 0.775 }, walk: { x: 0.775, y: 0.835 }, hit: { x1: 0.63, y1: 0.70, x2: 0.93, y2: 0.88 } },
      { id: 'post', name: '역참', sub: '황소 역참 · 교역 지도', plaque: { x: 0.085, y: 0.35 }, walk: { x: 0.115, y: 0.52 }, hit: { x1: 0.0, y1: 0.36, x2: 0.14, y2: 0.50 } },
      { id: 'gather', name: '채집·채광', sub: '하루 2회 · 360분', plaque: { x: 0.685, y: 0.165 }, walk: { x: 0.69, y: 0.18 }, hit: { x1: 0.63, y1: 0.06, x2: 0.745, y2: 0.24 } },
      { id: 'gate', name: '성문 밖', sub: '거상 오픈월드', plaque: { x: 0.815, y: 0.165 }, walk: { x: 0.78, y: 0.345 }, hit: { x1: 0.745, y1: 0.05, x2: 0.92, y2: 0.33 }, exit: true }
    ],
    townStart: { x: 0.585, y: 0.555 },
    townPlaza: { x: 0.585, y: 0.555 },
    worldStart: { x: 69.5, y: 45.4 },

    // ── 지도 지역 이름표 (교역 지도 화면)
    regions: [
      { name: '조선', x: 71.5, y: 30 },
      { name: '명', x: 37, y: 51 },
      { name: '일본', x: 89.5, y: 60 },
      { name: '인도', x: 20, y: 69 }
    ],

    // ── 16종 교역품 시세 데이터 (도시별 특산 −24% / 수요 +34% 배율)
    goods: [
      { id: 'hongsam', name: '고려 홍삼', origin: '개성', base: 12500, vol: 0.085, tier: '전설', desc: '개성 상단이 기른 최고급 홍삼. 북경과 오사카에서 값이 크게 오릅니다.' },
      { id: 'sansam', name: '천년 산삼', origin: '개성', base: 18200, vol: 0.095, tier: '희귀', desc: '깊은 산속에서 캔 산삼. 물량이 귀해 북경에서 높은 값에 팔립니다.' },
      { id: 'silk', name: '비단 필', origin: '북경', base: 4200, vol: 0.065, tier: '고급', desc: '북경 황실에 납품하던 매끈한 비단. 어느 도시에서나 찾습니다.' },
      { id: 'celadon', name: '청자 매병', origin: '한양', base: 7600, vol: 0.072, tier: '희귀', desc: '비색 유약이 고운 청자. 오사카와 고아에서 비싸게 팔립니다.' },
      { id: 'herbs', name: '약재 주머니', origin: '한양', base: 1450, vol: 0.055, tier: '일반', desc: '한양 약재상의 기본 생약 묶음. 가격이 안정적입니다.' },
      { id: 'jade', name: '옥 패물', origin: '북경', base: 9800, vol: 0.08, tier: '희귀', desc: '맑은 녹빛 옥 장신구. 고아와 한양 귀족층이 찾습니다.' },
      { id: 'sword', name: '명검 백랑', origin: '오사카', base: 11200, vol: 0.078, tier: '고급', desc: '날이 선 일본도. 한양과 압록강, 북경에서 값이 나갑니다.' },
      { id: 'spice', name: '계피 향신료', origin: '고아', base: 6300, vol: 0.092, tier: '희귀', desc: '고아에서 건너온 향신료. 조선과 명의 부엌에서 귀합니다.' },
      { id: 'salt', name: '천일염', origin: '인천', base: 620, vol: 0.04, tier: '일반', desc: '인천 갯벌의 천일염. 마진은 얇지만 손실 위험이 적습니다.' },
      { id: 'iron', name: '동래 철기', origin: '부산항', base: 2800, vol: 0.058, tier: '일반', desc: '부산항에서 단조한 무쇠 농기구와 무기. 압록강 국경에서 찾습니다.' },
      { id: 'hanji', name: '한지', origin: '한양', base: 1950, vol: 0.048, tier: '일반', desc: '질기고 오래가는 닥종이. 북경 서적상들이 꾸준히 찾습니다.' },
      { id: 'tea', name: '보이차', origin: '북경', base: 3400, vol: 0.062, tier: '고급', desc: '은은한 밤향이 도는 고급 녹차. 부산항과 오사카에서 인기입니다.' },
      { id: 'silver', name: '해동 은괴', origin: '오사카', base: 8900, vol: 0.052, tier: '고급', desc: '교역 결제에 쓰는 정련 은괴. 조선과 명에서 수요가 큽니다.' },
      { id: 'linen', name: '목화 원단', origin: '고아', base: 2150, vol: 0.05, tier: '일반', desc: '고아에서 짠 가벼운 목화 원단. 조선의 여름 옷감으로 팔립니다.' },
      { id: 'porcelain', name: '백자 항아리', origin: '북경', base: 5400, vol: 0.068, tier: '고급', desc: '단정한 곡선의 백자. 조선과 오사카에서 선물용으로 찾습니다.' },
      { id: 'pearl', name: '남해 진주', origin: '부산항', base: 14800, vol: 0.088, tier: '전설', desc: '부산항 앞바다의 천연 진주. 북경에서 큰 차익을 노릴 수 있습니다.' }
    ],

    // ── 도시별 시세 배율: 특산(매입 저렴) / 수요(매도 고가) / 일반
    cityMarket: {
      specialtyMul: 0.76,
      demandMul: 1.34,
      neutralSpread: 0.04
    },

    // ── 대장간/공방 장비 단련
    upgrades: [
      { id: 'atk_up', name: '장창·각궁 단련', tier: '공격 +15%', cost: 4500, desc: '전 부대 기본 공격력을 영구적으로 높입니다.', effect: '전 부대 공격 +15%' },
      { id: 'hp_up', name: '갑옷·방패 보강', tier: '체력 +18%', cost: 4200, desc: '전 부대 최대 체력을 영구적으로 높입니다.', effect: '전 부대 최대 체력 +18%' },
      { id: 'cannon_up', name: '화약 정제술', tier: '포격 +25%', cost: 6800, desc: '화포 일제사격과 포탄 폭발 범위를 강화합니다.', effect: '화포 공격력 +25% · 포격 피해 +25%' },
      { id: 'mp_up', name: '기력 단전 수련', tier: '기력 회복 +20%', cost: 5200, desc: '산수술사의 기력 회복량과 기력 회복 스킬이 +20% 강해집니다.', effect: '기력 회복량 +20%' },
      { id: 'sangjae_up', name: '상재 안목', tier: '상재 +10%', cost: 6000, desc: '상점에 전리품을 팔 때 상재 보너스가 +10% 늘어납니다.', effect: '상재 보너스 +10%' }
    ],

    // ── 주막 용병 고용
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
})();
