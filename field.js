// 『만상록(萬商錄)』 v0.7 회화 오픈필드 (field.js) — 3×3 수묵·수채 원화 섹터 위를 걷는 도보형 MMORPG 필드
// · 4800×3200 세계 좌표 · v0.7: 회화 원화 9섹터(1700×1150)를 150px 페더로 겹쳐 그리고, 강·바다 물 레이어·구름 그림자·페인팅 성문·성벽·다리·배 스프라이트를 얹는다
// · 한양 성문 밖(허브) ↔ 경기 들판(남) ↔ 부산항 포구·바닷길(남동) ↔ 인천 포구(서·돌다리)
//   ↔ 개성 성문·개성 북쪽 숲(북) ↔ 압록강 고개·요동 벌판·명나라 초원·북경 관문(북서)
//   ↔ 일본 해안·오사카 포구(동쪽 해협 다리) ↔ 고아 포구·인도 밀림(남서)
// · 캐릭터 등신·카메라는 town.js와 동일한 배율(cover × zoom) — 거인 캐릭터가 대륙을 걷는 방식 폐기
// · 몬스터 무리 8종 배회(접지 그림자·흙먼지·명패) · 접촉/탭 → RTS 전투 · 승리 후 조우 좌표 그대로 복귀
// · 도시 성문/포구를 걸어 통과하면 도시 입장 · 부산항 나루에서 오사카·북경·고아행 배 탑승

(function () {
  const W = 4800;
  const H = 3200;
  const FONT = "'Pretendard', 'Noto Sans KR', sans-serif";
  const SERIF = "'Noto Serif KR', 'Batang', 'Pretendard', serif";

  // ══════════════════════════════════════════════════════════
  //  v0.7 회화 오픈필드 아트 — 절차형 잔디·직선 흙길·동그란 나무 0%
  //  수묵·수채 원화 9섹터(1700×1150 × 3×3)가 150px 페더로 겹쳐 이어지고,
  //  강·바다는 회화 물 레이어, 성문·성벽·다리·나루·배는 페인팅 스프라이트
  // ══════════════════════════════════════════════════════════
  const FEATHER = 150;
  const SECTORS = [
    { key: 'nw', src: 'assets/field/field_nw.jpg', x: 0,    y: 0,    w: 1700, h: 1150, fadeL: false, fadeT: false },
    { key: 'n',  src: 'assets/field/field_n.jpg',  x: 1550, y: 0,    w: 1700, h: 1150, fadeL: true,  fadeT: false },
    { key: 'ne', src: 'assets/field/field_ne.jpg', x: 3100, y: 0,    w: 1700, h: 1150, fadeL: true,  fadeT: false },
    { key: 'w',  src: 'assets/field/field_w.jpg',  x: 0,    y: 1025, w: 1700, h: 1150, fadeL: false, fadeT: true  },
    { key: 'c',  src: 'assets/field/field_c.jpg',  x: 1550, y: 1025, w: 1700, h: 1150, fadeL: true,  fadeT: true  },
    { key: 'e',  src: 'assets/field/field_e.jpg',  x: 3100, y: 1025, w: 1700, h: 1150, fadeL: true,  fadeT: true  },
    { key: 'sw', src: 'assets/field/field_sw.jpg', x: 0,    y: 2050, w: 1700, h: 1150, fadeL: false, fadeT: true  },
    { key: 's',  src: 'assets/field/field_s.jpg',  x: 1550, y: 2050, w: 1700, h: 1150, fadeL: true,  fadeT: true  },
    { key: 'se', src: 'assets/field/field_se.jpg', x: 3100, y: 2050, w: 1700, h: 1150, fadeL: true,  fadeT: true  }
  ];
  const SPRITES = {
    gate_fortress: 'assets/field/gate_fortress.png',
    gate_frontier: 'assets/field/gate_frontier.png',
    gate_port: 'assets/field/gate_port.png',
    boat: 'assets/field/boat.png',
    pier_v: 'assets/field/pier_v.png'
  };

  // ══════════════════════════════════════════════════════════
  //  세계 지형 상수 (강·바다·다리·선착장·성벽)
  // ══════════════════════════════════════════════════════════
  const BRIDGES = []; // v0.7: 다리는 회화 배경에 직접 그려져 있어 코드 스프라이트 미사용
  const PIERS = [
    { x1: 2680, y1: 3000, x2: 2760, y2: 3140 },
    { x1: 2840, y1: 3000, x2: 2920, y2: 3140 },
    { x1: 3000, y1: 3000, x2: 3080, y2: 3140 }
  ];
  const WALL_RECTS = []; // v0.7: 회화 담장이 배경에 있음 — 코드 성벽·충돌 없음
  const WALL_BANDS = [];
  // 도시 성문/포구 (걸어 들어가면 도시 장시·한양 마을 입장)
  const GATE_DEFS = [
    { id: 'hanyang', name: '한양 성문', px: 2097, py: 1475, style: 'fortress', zone: '한양 성문 밖' },
    { id: 'incheon', name: '인천 포구', px: 560, py: 1770, style: 'port', zone: '인천 포구' },
    { id: 'gaeseong', name: '개성 성문', px: 2540, py: 876, style: 'fortress', zone: '개성 성문' },
    { id: 'busan', name: '부산항', px: 2520, py: 2960, style: 'port', zone: '부산항' },
    { id: 'amrok', name: '압록강 관문', px: 1830, py: 300, style: 'fortress', zone: '압록강 관문' },
    { id: 'bukgyeong', name: '북경 가는 관문', px: 330, py: 440, style: 'gate', zone: '북경 가는 관문' },
    { id: 'osaka', name: '오사카 포구', px: 4400, py: 2560, style: 'port', zone: '오사카 포구' },
    { id: 'goa', name: '고아 포구', px: 360, py: 2620, style: 'port', zone: '고아 포구' }
  ];
  // 부산항 바닷길 나루 — 오사카·북경·고아행 배 (탑승하면 해당 도시 장시로)
  const BOATS = [
    { id: 'boat_osaka', city: 'osaka', name: '오사카행 배', px: 2720, py: 3052 },
    { id: 'boat_bukgyeong', city: 'bukgyeong', name: '북경행 배', px: 2880, py: 3052 },
    { id: 'boat_goa', city: 'goa', name: '고아행 배', px: 3040, py: 3052 }
  ];
  // 도로망 (흙길 폴리라인)
  const ROADS = [
    // v0.7: 그림 속 한양 성문 → 길목 교차로
    [[2097, 1475], [2230, 1500], [2400, 1534]],
    // 한양 남문 → 경기 들판 → 부산항
    [[2400, 1534], [2405, 1760], [2410, 1950], [2400, 2240], [2430, 2520], [2500, 2790], [2520, 2960]],
    // 부산항 갈림길 → 나루 → 해협 다리 → 오사카 포구
    [[2430, 2520], [2760, 2700], [3000, 2810], [3320, 2858], [3600, 2882], [3984, 2882], [4140, 2780], [4330, 2610], [4400, 2560]],
    // 한양 → 서쪽 돌다리 → 인천 포구
    [[2400, 1534], [2280, 1620], [2050, 1638], [1750, 1632], [1552, 1622], [1451, 1622], [1350, 1622], [1180, 1668], [950, 1700], [700, 1745], [560, 1770]],
    // 인천 갈림길 → 남해안 → 인도 밀림
    [[700, 1745], [640, 2050], [600, 2380], [580, 2700], [555, 2920], [520, 2960]],
    [[600, 2380], [470, 2460], [380, 2560], [360, 2620]],
    // 한양 → 개성 성문(성벽 통로) → 개성 북쪽 숲
    [[2400, 1534], [2400, 1250], [2400, 980], [2400, 874], [2400, 800], [2540, 690], [2700, 560], [2790, 470]],
    // 개성 → 압록강 고개 → 나무다리 → 요동 벌판 → 명나라 초원 → 북경 관문
    [[2400, 800], [2230, 630], [2060, 470], [1970, 400], [1830, 410], [1650, 410], [1524, 412], [1318, 412], [1140, 470], [860, 550], [560, 630], [420, 520], [330, 440]]
  ];
  // 몬스터 무리 배치 (data.monsterPacks 인덱스 순서와 1:1)
  const PACK_POS = [
    { x: 2400, y: 2240, rad: 230, zone: '경기 들판', region: '조선' },
    { x: 2790, y: 470, rad: 200, zone: '개성 북쪽 숲', region: '조선' },
    { x: 900, y: 2260, rad: 220, zone: '황해 나루', region: '조선' },
    { x: 1140, y: 470, rad: 200, zone: '요동 벌판', region: '명' },
    { x: 4210, y: 2800, rad: 210, zone: '일본 해안', region: '일본' },
    { x: 1970, y: 400, rad: 160, zone: '압록강 고개', region: '조선' },
    { x: 560, y: 630, rad: 210, zone: '명나라 초원', region: '명' },
    { x: 520, y: 2940, rad: 190, zone: '인도 밀림', region: '인도' }
  ];
  // 구역 이름표 (원형 영역)
  const ZONES = [
    { region: '조선', zone: '한양 성문 밖', x: 2320, y: 1530, r: 420 },
    { region: '조선', zone: '경기 들판', x: 2400, y: 2200, r: 420 },
    { region: '조선', zone: '황해 나루', x: 900, y: 2260, r: 350 },
    { region: '조선', zone: '인천 포구', x: 560, y: 1770, r: 330 },
    { region: '조선', zone: '서쪽 돌다리', x: 1450, y: 1622, r: 190 },
    { region: '조선', zone: '개성 성문', x: 2400, y: 880, r: 320 },
    { region: '조선', zone: '개성 북쪽 숲', x: 2790, y: 470, r: 330 },
    { region: '조선', zone: '압록강 고개', x: 1900, y: 390, r: 330 },
    { region: '명', zone: '요동 벌판', x: 1140, y: 470, r: 330 },
    { region: '명', zone: '명나라 초원', x: 560, y: 640, r: 320 },
    { region: '명', zone: '북경 가는 관문', x: 330, y: 440, r: 300 },
    { region: '조선', zone: '부산항', x: 2540, y: 2930, r: 320 },
    { region: '조선', zone: '남해 바닷길', x: 3250, y: 2880, r: 360 },
    { region: '일본', zone: '일본 해안', x: 4210, y: 2820, r: 360 },
    { region: '일본', zone: '오사카 포구', x: 4400, y: 2560, r: 290 },
    { region: '인도', zone: '고아 포구', x: 370, y: 2620, r: 320 },
    { region: '인도', zone: '인도 밀림', x: 520, y: 2940, r: 320 }
  ];
  // 채집 포인트 (약초밭)
  const GATHER_SPOTS = [
    { id: 'g1', x: 2160, y: 1210, name: '산약초' }, { id: 'g2', x: 2680, y: 600, name: '산약초' },
    { id: 'g3', x: 760, y: 2010, name: '산약초' }, { id: 'g4', x: 1180, y: 620, name: '산약초' },
    { id: 'g5', x: 4060, y: 2640, name: '산약초' }, { id: 'g6', x: 640, y: 2680, name: '산약초' }
  ];
  // 필드 NPC (도로·나룻가 배회)
  const FIELD_NPCS = [
    { name: '보부상', look: { style: 'man', hat: 'straw', scale: 0.9 }, pts: [[950, 1700], [700, 1745]], speed: 26 },
    { name: '약초꾼', look: { style: 'woman', hat: 'bun' }, pts: [[2620, 640], [2760, 520]], speed: 22 },
    { name: '어부', look: { style: 'man', hat: 'straw', scale: 0.9 }, pts: [[2440, 2860], [2620, 2920]], speed: 20 },
    { name: '행상', look: { style: 'man', hat: 'gat', scale: 0.92 }, pts: [[2405, 1800], [2408, 2020]], speed: 28 },
    { name: '뱃사공', look: { style: 'man', hat: 'headband', scale: 0.9 }, pts: [[2560, 3000], [2660, 3010]], speed: 18 }
  ];

  // ── 판정 헬퍼 ─────────────────────────────────────────────
  function inRect(x, y, r) { return x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2; }
  function waterAt(x, y) { return false; }
  function blockedAt(x, y) {
    if (x < 24 || x > W - 24 || y < 24 || y > H - 24) return true;
    return false;
  }

  // ── 결정론적 노이즈(물결 위상 · 구름 그림자 배치용) ─────────
  function hash2(x, y) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function prng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  class FieldEngine {
    constructor(canvas, minimap, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.mini = minimap;
      this.mctx = minimap.getContext('2d');
      this.cb = callbacks || {};
      this.W = W; this.H = H;
      this.bgLoaded = true;
      this.active = false;
      this.locked = false;
      this.time = 0;
      this.lastTs = 0;
      this.rafId = null;
      this.graceUntil = 0;
      this.lastPackIdx = -1;
      this.encounterSpot = null;
      this.lastZone = '';

      const D = window.MSR_DATA;

      // ── 도시 성문/포구
      this.gates = GATE_DEFS.map(g => {
        const def = D.cities.find(c => c.id === g.id) || D.cities[0];
        return {
          id: g.id, name: g.name, seal: def.seal, region: def.region, zone: g.zone, style: g.style,
          px: g.px, py: g.py, def,
          mx: def.x, my: def.y,
          xp: def.x, yp: def.y,           // v0.5 호환(큰 지도 %)
          hx: g.px, hy: g.py
        };
      });
      this.cities = this.gates;
      this.cityById = {};
      this.gates.forEach(c => { this.cityById[c.id] = c; });

      // 배회 몬스터 무리 8종
      this.packs = D.monsterPacks.map((p, i) => {
        const pos = PACK_POS[i] || PACK_POS[0];
        const members = p.members || [];
        return {
          idx: i, id: p.id, def: p, name: p.name, foe: p.foe, lv: p.lv, zone: pos.zone, region: pos.region,
          members,
          hx: pos.x, hy: pos.y, rad: pos.rad,
          x: pos.x, y: pos.y, dir: i % 2 ? 1 : -1, phase: i * 1.3, moving: false,
          path: [], wait: 0.6 + i * 0.45, speed: 20 + (i % 3) * 4,
          downUntil: 0,
          offsets: members.map((m, k) => {
            const a = (k / Math.max(1, members.length)) * Math.PI * 2 + i * 0.6;
            const rr = 26 + (k % 2) * 16;
            return { x: Math.cos(a) * rr * 1.35, y: Math.sin(a) * rr * 0.62 };
          })
        };
      });

      // 나루 배
      this.boats = BOATS.map(b => Object.assign({}, b));

      // 채집 포인트
      this.gather = GATHER_SPOTS.map(g => Object.assign({ coolUntil: 0 }, g));

      // 도보 NPC
      this.npcs = FIELD_NPCS.map((d, i) => ({
        name: d.name, look: d.look, pts: d.pts, speed: d.speed,
        x: d.pts[0][0], y: d.pts[0][1], dir: 1, phase: i * 0.9, moving: false,
        wp: 1, wait: 0.4 + i * 0.7
      }));

      // 플레이어 상단 — 한양 성문 앞 길바닥
      const hg0 = this.cityById['hanyang'];
      const exit = { x: hg0 ? hg0.px : 2097, y: hg0 ? hg0.py + 116 : 1591 };
      this.player = {
        x: exit.x, y: exit.y, dir: -1, phase: 0, moving: false,
        path: [], target: null, pendingCity: null, pendingPack: -1, pendingBoat: null, pendingGather: null
      };
      this.speed = 182;
      this.dust = [];
      this.dustAcc = 0;
      this.guide = null;

      this.joyState = (window.MSR_Joystick && document.getElementById('fieldJoystick'))
        ? window.MSR_Joystick.create(document.getElementById('fieldJoystick'))
        : { x: 0, y: 0, active: false };
      this.keys = window.MSR_Joystick ? window.MSR_Joystick.attachKeys() : { x: 0, y: 0 };

      // 카메라·뷰 (town.js와 동일한 cover 배율)
      this.view = { w: 800, h: 500, dpr: 1 };
      this.baseZoom = 1;
      this.zoomFactor = 1.0;
      this.zoom = 1;
      this.cam = { x: this.player.x, y: this.player.y };
      this.hover = null;
      this.pointer = { down: false, moved: false, sx: 0, sy: 0, id: -1 };
      this.lastPathT = 0;

      // v0.7: 회화 섹터·스프라이트·물 레이어·구름 그림자
      this.sectors = SECTORS.map(s => Object.assign({ cv: null, ready: false }, s));
      this.sectorLoaded = 0;
      this.terrainReady = false;
      this.cloudCv = null;
      this.sprites = {};
      this.miniCanvas = null;

      // 길찾기 격자 (town.js MSR_Nav 재사용 + 물/성벽 셀 막기)
      this.cell = 40;
      this.nav = new window.MSR_Nav(W, H, this.cell, WALL_RECTS.map(r => [r.x1, r.y1, r.x2, r.y2]));
      for (let iy = 0; iy < this.nav.rows; iy++) {
        for (let ix = 0; ix < this.nav.cols; ix++) {
          const cx = (ix + 0.5) * this.cell, cy = (iy + 0.5) * this.cell;
          if (cx < 26 || cx > W - 26 || cy < 26 || cy > H - 26 || waterAt(cx, cy)) this.nav.grid[iy * this.nav.cols + ix] = 1;
        }
      }

      this.buildCloudLayer();
      this.loadArt();
      this.buildMinimap();

      this.bindEvents();
      this.resize();
      this.snapCamera();
    }

    // ══════════════════════════════════════════════════════════
    //  v0.7 회화 아트 로드 — 9섹터 원화 + 가장자리 페더(뒤에 그릴 섹터가 먼저 위를 덮음)
    // ══════════════════════════════════════════════════════════
    loadArt() {
      this.sectors.forEach(s => {
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement('canvas');
          cv.width = s.w; cv.height = s.h;
          const g = cv.getContext('2d');
          g.drawImage(img, 0, 0, s.w, s.h);
          if (s.fadeL || s.fadeT) {
            g.globalCompositeOperation = 'destination-in';
            if (s.fadeL) {
              const gr = g.createLinearGradient(0, 0, FEATHER, 0);
              gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
              g.fillStyle = gr; g.fillRect(0, 0, s.w, s.h);
            }
            if (s.fadeT) {
              const gr = g.createLinearGradient(0, 0, 0, FEATHER);
              gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
              g.fillStyle = gr; g.fillRect(0, 0, s.w, s.h);
            }
            g.globalCompositeOperation = 'source-over';
          }
          s.cv = cv; s.ready = true;
          this.sectorLoaded++;
          if (this.sectorLoaded >= this.sectors.length) {
            this.terrainReady = true;
            this.buildMinimap();
            this.cb.onArtReady && this.cb.onArtReady();
          }
        };
        img.src = s.src;
        s.img = img;
      });
      Object.keys(SPRITES).forEach(k => {
        const im = new Image();
        im.src = SPRITES[k];
        this.sprites[k] = im;
      });
    }
    spriteOk(img) { return !!(img && img.complete && img.naturalWidth > 0); }

    // ══════════════════════════════════════════════════════════
    //  v0.7 흘러가는 구름 그림자 (타일 1400×1000, 20초에 한 바퀴)
    // ══════════════════════════════════════════════════════════
    buildCloudLayer() {
      const cw = 1400, ch = 1000;
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      const rnd = prng(4471);
      for (let i = 0; i < 12; i++) {
        const R = 190 + rnd() * 170;
        const cx = R * 1.2 + rnd() * Math.max(1, cw - R * 2.4);
        const cy = R * 0.8 + rnd() * Math.max(1, ch - R * 1.6);
        for (let k = 0; k < 4; k++) {
          const ox = cx + (rnd() - 0.5) * R * 1.3, oy = cy + (rnd() - 0.5) * R * 0.7;
          const rr = R * (0.5 + rnd() * 0.45);
          g.save();
          g.translate(ox, oy); g.scale(1, 0.62); g.translate(-ox, -oy);
          const gr = g.createRadialGradient(ox, oy, 0, ox, oy, rr);
          gr.addColorStop(0, 'rgba(16,20,16,0.20)');
          gr.addColorStop(0.55, 'rgba(16,20,16,0.11)');
          gr.addColorStop(1, 'rgba(18,22,18,0)');
          g.fillStyle = gr;
          g.beginPath(); g.arc(ox, oy, rr, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      }
      this.cloudCv = c;
    }

    // ── 미니맵 정적 베이스 (회화 섹터 축소 + 물 레이어 + 도로) ──
    buildMinimap() {
      const c = document.createElement('canvas');
      const MW = 240, MH = 160;
      c.width = MW; c.height = MH;
      const g = c.getContext('2d');
      g.fillStyle = '#77714d'; g.fillRect(0, 0, MW, MH);
      const sx = MW / W, sy = MH / H;
      if (this.terrainReady) {
        for (const s of this.sectors) if (s.cv) g.drawImage(s.cv, s.x * sx, s.y * sy, s.w * sx, s.h * sy);
      }
      // 도로 (지도 위 표시용)
      g.strokeStyle = 'rgba(244,224,178,0.72)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const rd of ROADS) {
        g.beginPath();
        g.moveTo(rd[0][0] * sx, rd[0][1] * sy);
        for (let i = 1; i < rd.length; i++) g.lineTo(rd[i][0] * sx, rd[i][1] * sy);
        g.stroke();
      }
      this.miniCanvas = c;
    }

    // ══════════════════════════════════════════════════════════
    //  좌표 변환
    // ══════════════════════════════════════════════════════════
    toWorld(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect();
      const sx = clientX - r.left, sy = clientY - r.top;
      return {
        x: this.cam.x + (sx - this.view.w / 2) / this.zoom,
        y: this.cam.y + (sy - this.view.h / 2) / this.zoom,
        sx, sy
      };
    }
    clampCam() {
      const halfW = this.view.w / (2 * this.zoom);
      const halfH = this.view.h / (2 * this.zoom);
      if (halfW * 2 >= W) this.cam.x = W / 2;
      else this.cam.x = Math.max(halfW, Math.min(W - halfW, this.cam.x));
      if (halfH * 2 >= H) this.cam.y = H / 2;
      else this.cam.y = Math.max(halfH, Math.min(H - halfH, this.cam.y));
    }
    snapCamera() {
      this.cam.x = this.player.x; this.cam.y = this.player.y;
      this.clampCam();
    }
    zoomBy(step) {
      this.zoomFactor = Math.max(0.82, Math.min(1.36, this.zoomFactor + step * 0.12));
      this.zoom = this.baseZoom * this.zoomFactor;
      this.clampCam();
    }

    // ══════════════════════════════════════════════════════════
    //  이벤트 (탭 이동 · 탭 상호작용)
    // ══════════════════════════════════════════════════════════
    bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.active) return;
        this.pointer.down = true; this.pointer.moved = false;
        this.pointer.sx = e.clientX; this.pointer.sy = e.clientY;
        this.pointer.id = e.pointerId;
      });
      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.active) return;
        if (this.pointer.down) {
          const dx = e.clientX - this.pointer.sx, dy = e.clientY - this.pointer.sy;
          if (Math.hypot(dx, dy) > 9) this.pointer.moved = true;
          return;
        }
        if (e.pointerType === 'touch') return;
        const p = this.toWorld(e.clientX, e.clientY);
        this.hover = this.hitAt(p.x, p.y);
        this.canvas.style.cursor = this.hover ? 'pointer' : 'default';
      });
      const endPointer = (e) => {
        if (!this.pointer.down) return;
        const wasMoved = this.pointer.moved;
        this.pointer.down = false; this.pointer.moved = false;
        if (!this.active || wasMoved) return;
        const p = this.toWorld(e.clientX, e.clientY);
        this.handleTap(p.x, p.y);
      };
      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', () => { this.pointer.down = false; this.pointer.moved = false; });
      this.canvas.addEventListener('wheel', (e) => {
        if (!this.active) return;
        e.preventDefault();
        this.zoomBy(e.deltaY > 0 ? -1 : 1);
      }, { passive: false });
    }

    hitAt(x, y) {
      for (const b of this.boats) {
        if (Math.hypot(x - b.px, y - b.py) < 46) return { kind: 'boat', id: b.id };
      }
      for (const c of this.gates) {
        const sz = this.gateSize(c.style);
        const dx = Math.abs(x - c.px), dy = y - c.py;
        if (dx < sz.Wd * 0.46 && dy > -sz.Hh * 0.86 && dy < 24) return { kind: 'gate', id: c.id };
      }
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        if (Math.hypot(x - g.x, y - g.y + 12) < 44) return { kind: 'pack', index: g.idx };
        for (let k = 0; k < g.offsets.length; k++) {
          const o = g.offsets[k];
          if (Math.hypot(x - (g.x + o.x), y - (g.y + o.y) + 8) < 22) return { kind: 'pack', index: g.idx };
        }
      }
      for (const gp of this.gather) {
        if (gp.coolUntil > this.time) continue;
        if (Math.hypot(x - gp.x, y - gp.y) < 22) return { kind: 'gather', id: gp.id };
      }
      return null;
    }

    handleTap(x, y) {
      if (this.locked) return;
      this.cb.onManual && this.cb.onManual('tap');
      const hit = this.hitAt(x, y);
      if (hit) {
        if (hit.kind === 'gate') { this.walkToCity(hit.id); return; }
        if (hit.kind === 'boat') { this.walkToBoat(hit.id); return; }
        if (hit.kind === 'pack') { this.walkToPack(hit.index); return; }
        if (hit.kind === 'gather') { this.walkToGather(hit.id); return; }
      }
      this.walkToPoint(x, y);
    }

    // ── 이동 명령 ───────────────────────────────────────────────
    clearPending() {
      const P = this.player;
      P.pendingCity = null; P.pendingPack = -1; P.pendingBoat = null; P.pendingGather = null;
    }
    walkToPoint(x, y) {
      const dest = this.nav.nearestFree(Math.max(30, Math.min(W - 30, x)), Math.max(40, Math.min(H - 24, y)), 8) || { x, y };
      const P = this.player;
      this.clearPending();
      P.path = this.nav.findPath(P.x, P.y, dest.x, dest.y);
      if (!P.path.length) P.path = [dest];
      P.target = P.path[P.path.length - 1];
      this.cb.sfx && this.cb.sfx('step');
    }
    walkToCity(cityId) {
      const c = this.cityById[cityId];
      if (!c || this.locked) return;
      const P = this.player;
      if (Math.hypot(c.px - P.x, c.py - P.y) < 50) { this.arriveCity(c); return; }
      this.clearPending();
      P.pendingCity = cityId;
      P.path = this.nav.findPath(P.x, P.y, c.px, c.py + 10);
      if (!P.path.length) P.path = [{ x: c.px, y: c.py + 10 }];
      P.target = { x: c.px, y: c.py + 10 };
      this.cb.sfx && this.cb.sfx('click');
    }
    walkToBoat(id) {
      const b = this.boats.find(x => x.id === id);
      if (!b || this.locked) return;
      const P = this.player;
      if (Math.hypot(b.px - P.x, b.py - P.y) < 46) { this.arriveBoat(b); return; }
      this.clearPending();
      P.pendingBoat = id;
      P.path = this.nav.findPath(P.x, P.y, b.px, b.py);
      if (!P.path.length) P.path = [{ x: b.px, y: b.py }];
      P.target = { x: b.px, y: b.py };
      this.cb.sfx && this.cb.sfx('click');
    }
    walkToPack(idx) {
      const g = this.packs[idx];
      if (!g || this.locked || g.downUntil > this.time) return;
      const P = this.player;
      this.clearPending();
      P.pendingPack = idx;
      P.path = [{ x: g.x, y: g.y }];
      P.target = { x: g.x, y: g.y };
      this.lastPathT = 0;
      this.cb.sfx && this.cb.sfx('click');
    }
    walkToGather(id) {
      const gp = this.gather.find(x => x.id === id);
      if (!gp || this.locked) return;
      const P = this.player;
      if (Math.hypot(gp.x - P.x, gp.y - P.y) < 26) { this.collect(gp); return; }
      this.clearPending();
      P.pendingGather = id;
      P.path = this.nav.findPath(P.x, P.y, gp.x, gp.y);
      if (!P.path.length) P.path = [{ x: gp.x, y: gp.y }];
      P.target = P.path[P.path.length - 1];
      this.cb.sfx && this.cb.sfx('click');
    }
    collect(gp) {
      gp.coolUntil = this.time + 30;
      const P = this.player;
      P.pendingGather = null; P.path = []; P.target = null;
      this.cb.sfx && this.cb.sfx('coin');
      this.cb.onGather && this.cb.onGather(gp.name);
    }

    arriveCity(c) {
      this.locked = true;
      const P = this.player;
      P.path = []; P.target = null; P.moving = false;
      this.clearPending();
      this.cb.sfx && this.cb.sfx('click');
      this.cb.onCityArrive && this.cb.onCityArrive(c.id);
    }
    arriveBoat(b) {
      this.locked = true;
      const P = this.player;
      P.path = []; P.target = null; P.moving = false;
      this.clearPending();
      this.cb.sfx && this.cb.sfx('horn');
      this.cb.onCityArrive && this.cb.onCityArrive(b.city);
    }

    // 성문 밖 → 한양 남문 앞 오픈필드로
    enterFromTown() {
      this.locked = false;
      const P = this.player;
      const hg = this.cityById['hanyang'];
      const sp = this.nav.nearestFree(hg ? hg.px : 2097, hg ? hg.py + 116 : 1591, 10) || { x: 2097, y: 1591 };
      P.x = sp.x; P.y = sp.y;
      P.path = []; P.target = null; P.moving = false; P.dir = -1;
      this.clearPending();
      this.graceUntil = this.time + 0.8;
      this.snapCamera();
    }
    // 도시 장시에서 돌아오거나 항로 도착 — 그 성문/포구 앞에 상단 배치
    placeAtCity(cityId) {
      const c = this.cityById[cityId];
      if (!c) return;
      this.locked = false;
      const P = this.player;
      // v0.7: 성문 지붕이 아니라 성문 앞쪽 길바닥에 선다
      const sp = this.nav.nearestFree(c.px, c.py + 100, 10) || { x: c.px, y: c.py + 100 };
      P.x = sp.x; P.y = sp.y;
      P.path = []; P.target = null; P.moving = false;
      this.clearPending();
      this.graceUntil = this.time + 0.9;
      this.snapCamera();
    }
    // 전투에서 복귀 — 조우한 바로 그 좌표 그대로
    resumeAfterBattle(win) {
      const g = this.packs[this.lastPackIdx];
      if (g) {
        g.x = g.hx; g.y = g.hy; g.path = []; g.wait = 2.4; g.moving = false;
        if (win) g.downUntil = this.time + 24;
      }
      const P = this.player;
      if (this.encounterSpot) { P.x = this.encounterSpot.x; P.y = this.encounterSpot.y; }
      this.locked = false;
      P.path = []; P.target = null; P.moving = false;
      this.clearPending();
      this.graceUntil = this.time + 1.4;
      this.snapCamera();
    }
    setGuide(x, y, label) {
      if (x == null) { this.guide = null; return; }
      this.guide = { x, y, label: label || '목표' };
    }

    // ══════════════════════════════════════════════════════════
    //  크기·활성화·루프
    // ══════════════════════════════════════════════════════════
    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.view.w = Math.max(240, rect.width);
      this.view.h = Math.max(160, rect.height);
      this.view.dpr = dpr;
      this.canvas.width = Math.round(this.view.w * dpr);
      this.canvas.height = Math.round(this.view.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // town.js와 동일한 cover 배율 → 캐릭터 등신이 마을과 똑같다
      this.baseZoom = Math.max(this.view.w / 1344, this.view.h / 756);
      this.zoom = this.baseZoom * this.zoomFactor;
      this.clampCam();

      const mrect = this.mini.parentElement ? this.mini.parentElement.getBoundingClientRect() : { width: 0, height: 0 };
      if (mrect.width > 0 && mrect.height > 0) {
        this.mini.width = Math.round(mrect.width * dpr);
        this.mini.height = Math.round(mrect.height * dpr);
        this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    setActive(on) {
      this.active = !!on;
      if (on) { this.resize(); this.lastTs = performance.now(); this.snapCamera(); }
    }
    start() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const loop = (ts) => {
        const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        if (this.active) { this.update(dt); this.render(); }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    // ══════════════════════════════════════════════════════════
    //  업데이트
    // ══════════════════════════════════════════════════════════
    update(dt) {
      this.time += dt;
      const P = this.player;
      P.moving = false;
      let movedDist = 0;
      const jx = (this.joyState.active ? this.joyState.x : 0) + this.keys.x;
      const jy = (this.joyState.active ? this.joyState.y : 0) + this.keys.y;
      const jm = Math.hypot(jx, jy);

      if (jm > 0.14 && !this.locked) {
        if (P.path.length || P.pendingCity || P.pendingPack >= 0 || P.pendingBoat || P.pendingGather) this.cb.onManual && this.cb.onManual('joy');
        P.path = []; P.target = null; this.clearPending();
        const mag = Math.min(1, jm);
        const spd = this.speed * mag;
        const nx = P.x + (jx / jm) * spd * dt;
        const ny = P.y + (jy / jm) * spd * dt;
        let tx = P.x, ty = P.y;
        if (!blockedAt(nx, P.y)) tx = nx;
        if (!blockedAt(tx, ny)) ty = ny;
        movedDist += Math.hypot(tx - P.x, ty - P.y);
        P.x = tx; P.y = ty;
        if (Math.abs(jx) > 0.1) P.dir = jx >= 0 ? 1 : -1;
        P.phase += spd * dt * 0.075;
        P.moving = true;
      } else if (P.path.length && !this.locked) {
        let step = this.speed * dt;
        while (step > 0 && P.path.length) {
          const wp = P.path[0];
          const dx = wp.x - P.x, dy = wp.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d <= step) { movedDist += d; P.x = wp.x; P.y = wp.y; step -= d; P.path.shift(); }
          else {
            P.x += (dx / d) * step; P.y += (dy / d) * step;
            P.dir = dx >= 0 ? 1 : -1; P.phase += step * 0.075; P.moving = true; movedDist += step; step = 0;
          }
        }
        if (!P.path.length) P.target = null;
      }
      if (!P.moving) P.phase += dt * 1.5;

      if (movedDist > 0) {
        this.dustAcc += movedDist;
        while (this.dustAcc > 24) {
          this.dustAcc -= 24;
          this.emitDust(P.x - P.dir * 5 + (Math.random() - 0.5) * 5, P.y + 0.5 + Math.random() * 1.6, -P.dir, 1);
        }
      } else this.dustAcc = 0;
      for (let i = this.dust.length - 1; i >= 0; i--) {
        const d = this.dust[i];
        d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 9 * dt; d.vx *= Math.pow(0.2, dt);
        if (d.life <= 0) this.dust.splice(i, 1);
      }

      // ── 몬스터 무리 배회
      for (const g of this.packs) {
        if (g.downUntil > this.time) { g.path = []; g.moving = false; continue; }
        if (g.path.length) {
          let step = g.speed * dt;
          g.moving = true;
          while (step > 0 && g.path.length) {
            const wp = g.path[0];
            const dx = wp.x - g.x, dy = wp.y - g.y;
            const d = Math.hypot(dx, dy);
            if (d <= step) { g.x = wp.x; g.y = wp.y; step -= d; g.path.shift(); }
            else { g.x += (dx / d) * step; g.y += (dy / d) * step; g.dir = dx >= 0 ? 1 : -1; g.phase += step * 0.09; step = 0; }
          }
          if (!g.path.length) { g.wait = 1.6 + Math.random() * 2.6; g.moving = false; }
        } else {
          g.moving = false;
          g.wait -= dt;
          if (g.wait <= 0) {
            for (let tries = 0; tries < 6; tries++) {
              const a = Math.random() * Math.PI * 2, rr = Math.random() * g.rad;
              const nx = g.hx + Math.cos(a) * rr, ny = g.hy + Math.sin(a) * rr * 0.66;
              if (!blockedAt(nx, ny) && nx > 30 && nx < W - 30 && ny > 30 && ny < H - 30) { g.path = [{ x: nx, y: ny }]; break; }
            }
            if (!g.path.length) g.wait = 0.8;
          }
        }
      }

      // ── 필드 NPC 배회 (두 지점 왕복)
      for (const n of this.npcs) {
        const tgt = n.pts[n.wp];
        const dx = tgt[0] - n.x, dy = tgt[1] - n.y;
        const d = Math.hypot(dx, dy);
        if (d < 6) {
          n.moving = false; n.wait -= dt;
          if (n.wait <= 0) { n.wp = (n.wp + 1) % n.pts.length; n.wait = 0.4; }
        } else {
          const st = n.speed * dt;
          n.x += (dx / d) * st; n.y += (dy / d) * st;
          n.dir = dx >= 0 ? 1 : -1; n.phase += st * 0.075; n.moving = true;
        }
      }

      // ── 카메라: 주인공을 화면 중앙에 부드럽게 추적
      const k = 1 - Math.pow(0.0012, dt);
      this.cam.x += (P.x - this.cam.x) * k;
      this.cam.y += (P.y - this.cam.y) * k;
      this.clampCam();

      const zone = this.zoneLabel();
      if (zone !== this.lastZone) { this.lastZone = zone; this.cb.onZone && this.cb.onZone(zone); }

      if (this.locked) return;

      // ── 탭한 무리 추격 (장애물 우회 경로를 주기적으로 갱신)
      if (P.pendingPack >= 0) {
        const g = this.packs[P.pendingPack];
        if (!g || g.downUntil > this.time) { P.pendingPack = -1; P.path = []; P.target = null; }
        else {
          const d = Math.hypot(g.x - P.x, g.y - P.y);
          if (d < 40) { this.triggerEncounter(g); return; }
          if (this.time - this.lastPathT > 0.45) {
            this.lastPathT = this.time;
            P.path = this.nav.findPath(P.x, P.y, g.x, g.y);
            if (!P.path.length) P.path = [{ x: g.x, y: g.y }];
            P.target = { x: g.x, y: g.y };
          }
        }
      }
      // ── 채집 포인트 도착
      if (P.pendingGather) {
        const gp = this.gather.find(x => x.id === P.pendingGather);
        if (!gp || gp.coolUntil > this.time) { P.pendingGather = null; }
        else if (!P.path.length && Math.hypot(gp.x - P.x, gp.y - P.y) < 46) { this.collect(gp); return; }
      }
      // ── 걸어서 성문 돌파 (pending 없이도 근처를 지나면 입장)
      if (this.time > this.graceUntil) {
        for (const c of this.gates) {
          if (Math.hypot(c.px - P.x, c.py - P.y) < 40) { this.arriveCity(c); return; }
        }
        for (const b of this.boats) {
          if (Math.hypot(b.px - P.x, b.py - P.y) < 38) { this.arriveBoat(b); return; }
        }
      }
      // ── 탭한 성문/배 도착 판정 (성문 기단에 막혀 가까운 빈 칸에 멈춘 경우까지)
      if (P.pendingCity) {
        const c = this.cityById[P.pendingCity];
        if (c) {
          const dd = Math.hypot(c.px - P.x, c.py - P.y);
          if (dd < 46 || (!P.path.length && dd < 100)) { this.arriveCity(c); return; }
        }
      }
      if (P.pendingBoat) {
        const b = this.boats.find(x => x.id === P.pendingBoat);
        if (b) {
          const dd = Math.hypot(b.px - P.x, b.py - P.y);
          if (dd < 44 || (!P.path.length && dd < 80)) { this.arriveBoat(b); return; }
        }
      }
      // ── 우연한 조우 (부딪힘) — 퀘스트 자동 이동 중에는 목표 무리만
      const questAutoOn = !!(this.cb.autoTravel && this.cb.autoTravel());
      if (this.time > this.graceUntil && !questAutoOn) {
        for (const g of this.packs) {
          if (g.downUntil > this.time) continue;
          if (Math.hypot(g.x - P.x, g.y - P.y) < 36) { this.triggerEncounter(g); return; }
        }
      }
    }

    triggerEncounter(g) {
      this.locked = true;
      this.lastPackIdx = g.idx;
      const P = this.player;
      P.path = []; P.target = null; P.moving = false;
      this.clearPending();
      this.encounterSpot = { x: P.x, y: P.y };
      this.cb.sfx && this.cb.sfx('horn');
      this.cb.onEncounter && this.cb.onEncounter(g.idx);
    }

    emitDust(x, y, dir, scale) {
      const s = scale || 1;
      this.dust.push({
        x, y,
        vx: dir * (8 + Math.random() * 14) * s,
        vy: -(4 + Math.random() * 9) * s,
        r: (2.2 + Math.random() * 2.4) * s,
        life: 0.34 + Math.random() * 0.2, maxLife: 0.54
      });
    }

    zoneLabel() {
      const P = this.player;
      let best = null, bd = Infinity;
      for (const z of ZONES) {
        const d = Math.hypot(z.x - P.x, (z.y - P.y) * 1.25);
        if (d < z.r && d < bd) { bd = d; best = z; }
      }
      if (best) return `${best.region} · ${best.zone}`;
      let region = '조선';
      if (P.x >= 3940) region = '일본';
      else if (P.x < 1000 && P.y < 1150) region = '명';
      else if (P.x < 900 && P.y > 2350) region = '인도';
      return `${region} · 들길`;
    }

    // ══════════════════════════════════════════════════════════
    //  렌더링
    // ══════════════════════════════════════════════════════════
    render() {
      const ctx = this.ctx;
      const w = this.view.w, h = this.view.h, zoom = this.zoom;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#17120c'; ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-this.cam.x, -this.cam.y);

      const halfW = w / (2 * zoom), halfH = h / (2 * zoom);
      const vx0 = this.cam.x - halfW, vx1 = this.cam.x + halfW;
      const vy0 = this.cam.y - halfH, vy1 = this.cam.y + halfH;

      // 1) v0.7 회화 오픈필드 — 3×3 수묵·수채 원화 섹터 (시야 컬링 · 150px 페더 겹침)
      if (this.terrainReady) {
        for (const s of this.sectors) {
          if (s.x >= vx1 || s.x + s.w <= vx0 || s.y >= vy1 || s.y + s.h <= vy0) continue;
          ctx.drawImage(s.cv, s.x, s.y, s.w, s.h);
        }
      } else {
        ctx.fillStyle = '#6e6a45'; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
      }

      // 2) 다리·성벽은 회화 원화에 직접 그려져 있음 — 나루 배·성문만 스프라이트로 얹는다
      // 3) 나루 배·성문 (페인팅 스프라이트)
      this.drawPiersAndBoats(ctx, vx0, vy0, vx1, vy1);
      this.drawGates(ctx, vx0, vy0, vx1, vy1);
      // 4) 흘러가는 구름 그림자 (지형·건물 위, 캐릭터 아래)
      this.drawClouds(ctx, vx0, vy0, vx1, vy1);
      // 5) 경로 점선
      this.drawPath(ctx);

      // 6) 흙먼지 (캐릭터 뒤)
      for (const d of this.dust) {
        const t = Math.max(0, d.life / d.maxLife);
        ctx.save();
        ctx.globalAlpha = t * 0.5;
        const rr = d.r * (1.7 - t * 0.7);
        const gd = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, rr);
        gd.addColorStop(0, 'rgba(214,190,150,0.75)'); gd.addColorStop(0.6, 'rgba(190,164,124,0.42)'); gd.addColorStop(1, 'rgba(180,154,116,0)');
        ctx.fillStyle = gd;
        ctx.beginPath(); ctx.arc(d.x, d.y, rr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 7) Y 정렬 엔티티 — NPC + 채집터 + 몬스터 무리 + 플레이어 (배경 나무·바위는 원화에 포함)
      const ents = [];
      for (const n of this.npcs) {
        if (n.x < vx0 - 60 || n.x > vx1 + 60 || n.y < vy0 - 20 || n.y > vy1 + 80) continue;
        ents.push({ y: n.y, kind: 'npc', ref: n });
      }
      for (const gp of this.gather) {
        if (gp.x < vx0 - 30 || gp.x > vx1 + 30 || gp.y < vy0 - 30 || gp.y > vy1 + 60) continue;
        ents.push({ y: gp.y, kind: 'gather', ref: gp });
      }
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        if (g.x < vx0 - 160 || g.x > vx1 + 160 || g.y < vy0 - 40 || g.y > vy1 + 150) continue;
        g.members.forEach((m, k) => {
          const o = g.offsets[k] || { x: 0, y: 0 };
          ents.push({
            y: g.y + o.y + 10, kind: 'mob', g, role: m, k,
            x: g.x + o.x + Math.sin(this.time * 1.1 + k + g.idx) * 2.2,
            yy: g.y + o.y + Math.sin(this.time * 1.7 + k * 1.3) * 1.4
          });
        });
      }
      ents.push({ y: this.player.y, kind: 'player' });
      ents.sort((a, b) => a.y - b.y);
      for (const e of ents) {
        if (e.kind === 'npc') this.drawFieldNpc(ctx, e.ref);
        else if (e.kind === 'gather') this.drawGather(ctx, e.ref);
        else if (e.kind === 'mob') this.drawMob(ctx, e);
        else this.drawPlayer(ctx);
      }

      // 8) 무리 명패
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        if (g.x < vx0 - 120 || g.x > vx1 + 120 || g.y < vy0 - 20 || g.y > vy1 + 120) continue;
        this.drawPackLabel(ctx, g);
      }
      // 9) 퀘스트 목표 가이드
      if (this.guide) this.drawGuide(ctx);

      ctx.restore();
      this.renderMinimap();
    }

    // ── v0.7 흘러가는 구름 그림자 ───────────────────────────────
    drawClouds(ctx, vx0, vy0, vx1, vy1) {
      if (!this.cloudCv) return;
      const cw = 1400, ch = 1000;
      const dx = (this.time * 13) % cw, dy = (this.time * 4.5) % ch;
      const x0 = Math.floor((vx0 + dx) / cw) * cw - dx;
      const y0 = Math.floor((vy0 + dy) / ch) * ch - dy;
      for (let y = y0; y < vy1; y += ch) for (let x = x0; x < vx1; x += cw) ctx.drawImage(this.cloudCv, x, y);
    }

    // ── 부산항 나루(페인팅 부두)와 돛배 ───────────────────────────
    drawPiersAndBoats(ctx, vx0, vy0, vx1, vy1) {
      const pierImg = this.sprites.pier_v;
      for (let i = 0; i < PIERS.length; i++) {
        const p = PIERS[i];
        if (p.x2 < vx0 || p.x1 > vx1 || p.y2 < vy0 || p.y1 > vy1) continue;
        const pw = p.x2 - p.x1, ph = p.y2 - p.y1;
        ctx.save();
        ctx.fillStyle = 'rgba(10,18,22,0.30)';
        ctx.fillRect(p.x1 + 5, p.y1 + 8, pw, ph);
        if (this.spriteOk(pierImg)) {
          const fullH = pw * pierImg.naturalHeight / pierImg.naturalWidth;
          const frac = Math.min(1, ph / fullH);
          const sh = pierImg.naturalHeight * frac;
          const sy = (pierImg.naturalHeight - sh) / 2;
          ctx.drawImage(pierImg, 0, sy, pierImg.naturalWidth, sh, p.x1, p.y1, pw, ph);
        } else {
          ctx.fillStyle = '#9a7a4e'; ctx.fillRect(p.x1, p.y1, pw, ph);
        }
        ctx.restore();
      }
      const boatImg = this.sprites.boat;
      for (const b of this.boats) {
        if (b.px < vx0 - 120 || b.px > vx1 + 120 || b.py < vy0 - 100 || b.py > vy1 + 120) continue;
        const hovered = this.hover && this.hover.kind === 'boat' && this.hover.id === b.id;
        const pending = this.player.pendingBoat === b.id;
        const bob = Math.sin(this.time * 1.8 + b.px) * 2.2;
        ctx.save();
        ctx.translate(b.px, b.py + 34 + bob);
        ctx.fillStyle = 'rgba(8,16,22,0.36)';
        ctx.beginPath(); ctx.ellipse(0, 22, 46, 11, 0, 0, Math.PI * 2); ctx.fill();
        if (this.spriteOk(boatImg)) {
          const bh = 116, bw = bh * boatImg.naturalWidth / boatImg.naturalHeight;
          ctx.drawImage(boatImg, -bw / 2, -bh + 12, bw, bh);
        }
        ctx.restore();
        this.smallTag(ctx, b.px, b.py + 92 + bob, b.name, pending ? 'rgba(84,30,22,0.96)' : 'rgba(30,21,14,0.9)', pending ? '#f6d06e' : '#c08a4c', 11.5);
        if (hovered || pending) this.groundRing(ctx, b.px, b.py, 46, pending ? '#f6d06e' : '#f6ecd6', pending);
      }
    }

    // ── 도시 성문/포구 (페인팅 스프라이트 + 현판·인장 배지) ──────
    gateSprite(style) {
      return style === 'fortress' ? this.sprites.gate_fortress : (style === 'port' ? this.sprites.gate_port : this.sprites.gate_frontier);
    }
    gateSize(style) {
      const img = this.gateSprite(style);
      const Wd = style === 'fortress' ? 154 : (style === 'port' ? 168 : 146);
      const ar = this.spriteOk(img) ? img.naturalHeight / img.naturalWidth : 0.9;
      return { Wd, Hh: Math.round(Wd * ar) };
    }
    drawGates(ctx, vx0, vy0, vx1, vy1) {
      for (const c of this.gates) {
        if (c.px + 150 < vx0 || c.px - 150 > vx1 || c.py + 80 < vy0 || c.py - 260 > vy1) continue;
        const hovered = this.hover && this.hover.kind === 'gate' && this.hover.id === c.id;
        const pending = this.player.pendingCity === c.id;
        const cur = (this.cb.getCityId && this.cb.getCityId()) === c.id;
        const img = this.gateSprite(c.style);
        const sz = this.gateSize(c.style);
        ctx.save();
        ctx.translate(c.px, c.py);
        // 접지 그림자 (넓고 옅은 그림자 + 발치 짙은 그림자)
        ctx.fillStyle = 'rgba(18,13,8,0.22)';
        ctx.beginPath(); ctx.ellipse(0, 7, sz.Wd * 0.56, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(12,9,6,0.34)';
        ctx.beginPath(); ctx.ellipse(0, 4, sz.Wd * 0.40, 13, 0, 0, Math.PI * 2); ctx.fill();
        if (this.spriteOk(img)) {
          ctx.drawImage(img, -sz.Wd / 2, -sz.Hh + 10, sz.Wd, sz.Hh);
        } else {
          ctx.fillStyle = '#8f886f'; ctx.fillRect(-sz.Wd / 2, -sz.Hh + 10, sz.Wd * 0.7, sz.Hh - 10);
        }
        // 현판
        const py2 = -sz.Hh - 4;
        ctx.font = `700 13px ${SERIF}`;
        const tw = ctx.measureText(c.name).width + 26;
        this.roundRect(ctx, -tw / 2, py2 - 14, tw, 22, 5);
        ctx.fillStyle = cur ? 'rgba(84,30,22,0.96)' : 'rgba(28,20,13,0.94)'; ctx.fill();
        ctx.strokeStyle = cur ? '#f0c97a' : '#c9a260'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = cur ? '#fff0d2' : '#f3e3bf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.name, 0, py2 - 2.4);
        // 인장 배지
        ctx.beginPath(); ctx.arc(-tw / 2 - 14, py2 - 3, 11, 0, Math.PI * 2);
        ctx.fillStyle = cur ? '#9b3f32' : '#efe1c4'; ctx.fill();
        ctx.strokeStyle = cur ? '#f6ebd5' : '#3a2a1a'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = cur ? '#f6ebd5' : '#3a2a1a'; ctx.font = `700 11px ${SERIF}`; ctx.fillText(c.seal, -tw / 2 - 14, py2 - 2);
        // 포구 표식 (닻)
        if (c.style === 'port') {
          ctx.strokeStyle = '#c9a260'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(-sz.Wd * 0.5 - 10, -sz.Hh * 0.42, 5.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-sz.Wd * 0.5 - 10, -sz.Hh * 0.42 - 9); ctx.lineTo(-sz.Wd * 0.5 - 10, -sz.Hh * 0.42 + 9); ctx.stroke();
        }
        ctx.restore();
        if (hovered || pending) this.groundRing(ctx, c.px, c.py + 4, 64, pending ? '#f6d06e' : '#f6ecd6', pending);
      }
    }

    groundRing(ctx, x, y, rad, col, dash) {
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      if (dash) { ctx.setLineDash([8, 6]); ctx.lineDashOffset = -this.time * 20; }
      ctx.beginPath(); ctx.ellipse(x, y, rad, rad * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    }
    smallTag(ctx, cx, cy, text, bg, border, size) {
      ctx.save();
      ctx.font = `700 ${size || 11}px ${FONT}`;
      const tw = ctx.measureText(text).width + 16, bh = (size || 11) + 8;
      this.roundRect(ctx, cx - tw / 2, cy - bh / 2, tw, bh, 4);
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = border; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#f3e3bf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy + 0.5);
      ctx.restore();
    }

    drawFieldNpc(ctx, n) {
      ctx.save();
      ctx.translate(n.x, n.y);
      if (window.MSR_Sprite && window.MSR_Sprite.softShadow) window.MSR_Sprite.softShadow(ctx, 0, 1.4, 17, 7.2, 0.46);
      const bob = n.moving ? Math.abs(Math.sin(n.phase)) * 1.4 : Math.sin(n.phase * 0.9) * 0.35;
      ctx.translate(0, -bob);
      ctx.scale(n.dir, 1);
      if (n.moving) ctx.rotate(Math.sin(n.phase) * 0.045);
      if (window.MSR_Sprite) window.MSR_Sprite.villager(ctx, n.look, { phase: n.phase, moving: n.moving, time: this.time });
      ctx.restore();
      ctx.save();
      ctx.font = `600 10.5px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,0.8)';
      ctx.strokeText(n.name, n.x, n.y - 54);
      ctx.fillStyle = '#f2e3c2'; ctx.fillText(n.name, n.x, n.y - 54);
      ctx.restore();
    }

    drawGather(ctx, gp) {
      const gone = gp.coolUntil > this.time;
      const pu = 0.5 + 0.5 * Math.sin(this.time * 3.4 + gp.x);
      ctx.save();
      ctx.translate(gp.x, gp.y);
      if (window.MSR_Sprite && window.MSR_Sprite.softShadow) window.MSR_Sprite.softShadow(ctx, 0, 1, 12, 5.5, 0.36);
      ctx.fillStyle = gone ? '#6b6a52' : '#4f7d58';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 4, 0); ctx.quadraticCurveTo(i * 7, -10, i * 11, -16); ctx.quadraticCurveTo(i * 4, -10, i * 2, 0); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = gone ? '#a59d7a' : '#f0e3a8';
      ctx.beginPath(); ctx.arc(-6, -15, 2.6, 0, Math.PI * 2); ctx.arc(7, -17, 2.6, 0, Math.PI * 2); ctx.fill();
      if (!gone) {
        ctx.strokeStyle = `rgba(246,225,150,${(0.4 + 0.4 * pu).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 1, 18 + pu * 5, 8 + pu * 2, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    drawMob(ctx, e) {
      const g = e.g;
      ctx.save();
      ctx.translate(e.x, e.yy + 8);
      const srx = e.role === 'beast' ? 30 : (e.role === 'tiger' ? 23 : (e.role === 'boar' || e.role === 'cavalry' ? 17 : 14));
      const sry = e.role === 'beast' ? 12.5 : (e.role === 'tiger' ? 9.5 : (e.role === 'boar' || e.role === 'cavalry' ? 7 : 6));
      if (window.MSR_Sprite && window.MSR_Sprite.softShadow) window.MSR_Sprite.softShadow(ctx, 0, 1.2, srx, sry, 0.5);
      else { ctx.fillStyle = 'rgba(18,12,8,0.36)'; ctx.beginPath(); ctx.ellipse(0, 1, srx * 0.8, sry * 0.9, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.scale(g.dir, 1);
      if (window.MSR_Sprite) {
        ctx.save();
        ctx.scale(0.86, 0.86);
        window.MSR_Sprite.unit(ctx, e.role, { phase: g.phase + e.k * 0.8, moving: g.moving, attackAnim: 0, time: this.time, variant: e.k % 2 });
        ctx.restore();
      }
      ctx.restore();
    }

    drawPackLabel(ctx, g) {
      const hovered = (this.hover && this.hover.kind === 'pack' && this.hover.index === g.idx) || this.player.pendingPack === g.idx;
      const label = g.name;
      const lvText = `Lv.${g.lv}`;
      ctx.save();
      ctx.font = `700 11.5px ${FONT}`;
      const tw = ctx.measureText(label).width;
      ctx.font = `700 10px ${FONT}`;
      const lw = ctx.measureText(lvText).width;
      const bw = 14 + tw + 7 + lw + 8;
      const bh = 19;
      const x0 = g.x - bw / 2;
      const y0 = g.y - 92 + Math.sin(this.time * 2 + g.idx) * 1.6;
      // 꼬리
      ctx.beginPath(); ctx.moveTo(g.x - 6, y0 + bh - 0.5); ctx.lineTo(g.x, y0 + bh + 8); ctx.lineTo(g.x + 6, y0 + bh - 0.5); ctx.closePath();
      ctx.fillStyle = hovered ? 'rgba(92,30,22,0.96)' : 'rgba(34,21,15,0.92)'; ctx.fill();
      ctx.strokeStyle = hovered ? '#f6d06e' : '#b8523f'; ctx.lineWidth = 1.3; ctx.stroke();
      this.roundRect(ctx, x0, y0, bw, bh, 5);
      ctx.fillStyle = hovered ? 'rgba(92,30,22,0.96)' : 'rgba(34,21,15,0.92)'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = hovered ? '#f6d06e' : '#b8523f'; ctx.stroke();
      ctx.fillStyle = '#e05446'; ctx.beginPath(); ctx.arc(x0 + 9, y0 + bh / 2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7e6cf'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillText(label, x0 + 16, y0 + bh / 2 + 0.5);
      ctx.fillStyle = '#f0b28e'; ctx.font = `700 10px ${FONT}`;
      ctx.fillText(lvText, x0 + 16 + tw + 6, y0 + bh / 2 + 0.5);
      if (hovered) {
        const sub = `${g.foe} · ${(g.def.enemies || []).length}기 · 보상 ${Math.round(g.def.reward).toLocaleString('ko-KR')}냥`;
        ctx.font = `600 10.5px ${FONT}`;
        const sw = ctx.measureText(sub).width + 16;
        const sx = Math.max(8, Math.min(W - sw - 8, g.x - sw / 2));
        this.roundRect(ctx, sx, y0 - 23, sw, 19, 4);
        ctx.fillStyle = 'rgba(246,236,214,0.97)'; ctx.fill();
        ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sub, sx + sw / 2, y0 - 13);
      }
      ctx.restore();
    }

    drawPath(ctx) {
      const P = this.player;
      if (!P.path.length || !P.target) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(104,238,132,0.95)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([9, 8]);
      ctx.lineDashOffset = -this.time * 26;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(P.x, P.y - 1);
      const lim = Math.min(P.path.length, 80);
      for (let i = 0; i < lim; i++) ctx.lineTo(P.path[i].x, P.path[i].y - 1);
      ctx.stroke();
      ctx.setLineDash([]);
      const tgt = P.target;
      const pulse = 1 + Math.sin(this.time * 4) * 0.18;
      ctx.strokeStyle = 'rgba(104,238,132,0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 10 * pulse, 5.2 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(104,238,132,0.35)';
      ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 5 * pulse, 2.8 * pulse, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    drawGuide(ctx) {
      const g = this.guide;
      const pu = 0.5 + 0.5 * Math.sin(this.time * 4.4);
      ctx.save();
      ctx.strokeStyle = `rgba(246,208,110,${(0.55 + 0.4 * pu).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(g.x, g.y, 17 + pu * 6, 7.6 + pu * 2.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(246,208,110,${(0.16 + 0.18 * pu).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(g.x, g.y, 15 + pu * 6, 6.6 + pu * 2.6, 0, 0, Math.PI * 2); ctx.fill();
      const ay = g.y - 54 - pu * 4;
      ctx.fillStyle = '#f6d06e'; ctx.strokeStyle = 'rgba(40,22,8,0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(g.x - 6, ay); ctx.lineTo(g.x + 6, ay); ctx.lineTo(g.x, ay + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.font = `700 12px ${FONT}`;
      const tw = ctx.measureText(g.label).width + 20;
      this.roundRect(ctx, g.x - tw / 2, ay - 20, tw, 20, 5);
      ctx.fillStyle = 'rgba(46,27,12,0.92)'; ctx.fill(); ctx.strokeStyle = '#f6d06e'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#fbe9c0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(g.label, g.x, ay - 9.6);
      ctx.restore();
    }

    drawPlayer(ctx) {
      const P = this.player;
      const soft = (window.MSR_Sprite && window.MSR_Sprite.softShadow) ? window.MSR_Sprite.softShadow : null;
      ctx.save();
      ctx.translate(P.x, P.y);
      const bob = P.moving ? Math.abs(Math.sin(P.phase)) * 1.3 : Math.sin(P.phase * 0.8) * 0.5;
      const sh = 1 - bob * 0.035;
      if (soft) soft(ctx, 0, 1.4, 22 * sh, 9.4 * sh, 0.55);
      else { ctx.fillStyle = 'rgba(16,10,6,0.5)'; ctx.beginPath(); ctx.ellipse(0, 1.2, 15 * sh, 6 * sh, 0, 0, Math.PI * 2); ctx.fill(); }
      // 발밑 얇은 초록 링 (마을과 동일)
      ctx.strokeStyle = 'rgba(104,238,132,0.95)'; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(104,238,132,0.3)'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.translate(0, -bob);
      ctx.scale(P.dir, 1);
      if (P.moving) ctx.rotate(Math.sin(P.phase) * 0.055);
      if (window.MSR_Sprite) {
        ctx.save();
        ctx.scale(0.94, 0.94);
        window.MSR_Sprite.merchant(ctx, { phase: P.phase, moving: P.moving, time: this.time });
        ctx.restore();
      }
      ctx.restore();
    }

    // ── 미니맵 (정적 베이스 + 실시간 점) ────────────────────────
    renderMinimap() {
      const m = this.mctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mw = this.mini.width / dpr, mh = this.mini.height / dpr;
      if (mw <= 0 || mh <= 0) return;
      m.clearRect(0, 0, mw, mh);
      if (this.miniCanvas) {
        // 240×160 (3:2) 월드를 미니맵에 맞춰 cover
        const sc = Math.max(mw / 240, mh / 160);
        const dw = 240 * sc, dh = 160 * sc;
        const ox = (mw - dw) / 2, oy = (mh - dh) / 2;
        m.drawImage(this.miniCanvas, ox, oy, dw, dh);
        m.fillStyle = 'rgba(16,11,7,0.16)'; m.fillRect(0, 0, mw, mh);
        const sx = W / 240, sy = H / 160;
        const toMini = (x, y) => ({ x: ox + (x / sx) * sc, y: oy + (y / sy) * sc });
        const curCityId = (this.cb.getCityId && this.cb.getCityId()) || '';
        for (const c of this.gates) {
          const p = toMini(c.px, c.py);
          m.fillStyle = c.id === curCityId ? '#f08a4b' : '#f4cf55';
          m.strokeStyle = 'rgba(30,20,8,0.85)'; m.lineWidth = 1;
          m.beginPath(); m.arc(p.x, p.y, Math.max(2.2, mw * 0.024), 0, Math.PI * 2); m.fill(); m.stroke();
        }
        for (const g of this.packs) {
          if (g.downUntil > this.time) continue;
          const p = toMini(g.x, g.y);
          m.fillStyle = '#e05446'; m.strokeStyle = 'rgba(40,10,6,0.8)'; m.lineWidth = 1;
          m.beginPath(); m.arc(p.x, p.y, Math.max(2, mw * 0.02), 0, Math.PI * 2); m.fill(); m.stroke();
        }
        // 현재 시야
        const halfW = this.view.w / (2 * this.zoom), halfH = this.view.h / (2 * this.zoom);
        const tl = toMini(this.cam.x - halfW, this.cam.y - halfH);
        const br = toMini(this.cam.x + halfW, this.cam.y + halfH);
        m.strokeStyle = 'rgba(246,236,214,0.75)'; m.lineWidth = 1;
        m.strokeRect(Math.max(0, tl.x), Math.max(0, tl.y), Math.min(mw, br.x - tl.x), Math.min(mh, br.y - tl.y));
        if (this.guide) {
          const gp = toMini(this.guide.x, this.guide.y);
          m.strokeStyle = '#f6d06e'; m.lineWidth = 1.6;
          m.beginPath(); m.arc(gp.x, gp.y, Math.max(3.2, mw * 0.034), 0, Math.PI * 2); m.stroke();
        }
        const pp = toMini(this.player.x, this.player.y);
        m.fillStyle = '#74ff8c'; m.strokeStyle = '#0f2a15'; m.lineWidth = 1.4;
        m.beginPath(); m.arc(Math.max(3, Math.min(mw - 3, pp.x)), Math.max(3, Math.min(mh - 3, pp.y)), Math.max(3, mw * 0.032), 0, Math.PI * 2); m.fill(); m.stroke();
      } else {
        m.fillStyle = '#2c2517'; m.fillRect(0, 0, mw, mh);
      }
    }
  }

  window.MSR_FieldEngine = FieldEngine;
})();
