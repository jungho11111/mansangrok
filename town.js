// 『만상록(萬商錄)』 v0.5 2D 쿼터뷰 걷는 한양 마을 (town.js)
// - 탭 이동(A* 격자 길찾기 + 얇은 초록 발밑 링 + 초록 점선 경로 + 목적지 점)
// - 핫스팟: 주막 / 시장 / 대장간 / 좌판 / 역참 / 채집·채광 / 성문 밖 (캔버스 탭 + 모서리 퀵이동)
// - 우상단 사각 미니맵: 초록 점(플레이어) + 노란 점(NPC)
// - 격자 길찾기(MSR_Nav)는 사냥터 필드(field.js)와 공용

(function () {
  const WORLD_W = 1344;
  const WORLD_H = 756;
  const CELL = 28;

  // ── 격자 길찾기 (A* + 시야 보정 스무딩) ─────────────────────────
  class Nav {
    constructor(w, h, cell, blockRects) {
      this.w = w; this.h = h; this.cell = cell;
      this.cols = Math.ceil(w / cell);
      this.rows = Math.ceil(h / cell);
      this.grid = new Uint8Array(this.cols * this.rows);
      for (const r of blockRects) this.blockRect(r[0], r[1], r[2], r[3]);
    }
    blockRect(x1, y1, x2, y2) {
      for (let iy = 0; iy < this.rows; iy++) {
        const cy = (iy + 0.5) * this.cell;
        if (cy < y1 || cy > y2) continue;
        for (let ix = 0; ix < this.cols; ix++) {
          const cx = (ix + 0.5) * this.cell;
          if (cx >= x1 && cx <= x2) this.grid[iy * this.cols + ix] = 1;
        }
      }
    }
    idx(ix, iy) { return iy * this.cols + ix; }
    inBounds(ix, iy) { return ix >= 0 && iy >= 0 && ix < this.cols && iy < this.rows; }
    blocked(ix, iy) {
      if (!this.inBounds(ix, iy)) return true;
      return this.grid[this.idx(ix, iy)] === 1;
    }
    cellCenter(ix, iy) { return { x: (ix + 0.5) * this.cell, y: (iy + 0.5) * this.cell }; }
    cellOf(x, y) { return { ix: Math.floor(x / this.cell), iy: Math.floor(y / this.cell) }; }
    isFreeAt(x, y) {
      const c = this.cellOf(x, y);
      return !this.blocked(c.ix, c.iy);
    }
    // 막힌 칸이면 가장 가까운 빈 칸 중심을 찾아준다 (BFS 링 탐색)
    nearestFree(x, y, maxRing) {
      const c = this.cellOf(x, y);
      if (!this.blocked(c.ix, c.iy)) return { x, y, ix: c.ix, iy: c.iy, exact: true };
      const R = maxRing || 10;
      for (let ring = 1; ring <= R; ring++) {
        let best = null, bestD = Infinity;
        for (let dy = -ring; dy <= ring; dy++) {
          for (let dx = -ring; dx <= ring; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
            const ix = c.ix + dx, iy = c.iy + dy;
            if (this.blocked(ix, iy)) continue;
            const p = this.cellCenter(ix, iy);
            const d = Math.hypot(p.x - x, p.y - y);
            if (d < bestD) { bestD = d; best = { x: p.x, y: p.y, ix, iy, exact: false }; }
          }
        }
        if (best) return best;
      }
      return null;
    }
    lineFree(ax, ay, bx, by) {
      const d = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.ceil(d / (this.cell * 0.45)));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (!this.isFreeAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
      }
      return true;
    }
    // A* (4방향) → 스무딩된 웨이포인트 배열
    findPath(sx, sy, tx, ty) {
      const goal = this.nearestFree(tx, ty, 10);
      if (!goal) return [];
      const startFree = this.nearestFree(sx, sy, 4);
      if (!startFree) return [];
      const sIx = startFree.ix, sIy = startFree.iy;
      const gIx = goal.ix, gIy = goal.iy;
      if (sIx === gIx && sIy === gIy) return [{ x: goal.x, y: goal.y }];

      const N = this.cols * this.rows;
      const gScore = new Float32Array(N).fill(Infinity);
      const fScore = new Float32Array(N).fill(Infinity);
      const came = new Int32Array(N).fill(-1);
      const closed = new Uint8Array(N);
      const open = [];
      const startIdx = this.idx(sIx, sIy), goalIdx = this.idx(gIx, gIy);
      gScore[startIdx] = 0;
      fScore[startIdx] = Math.abs(gIx - sIx) + Math.abs(gIy - sIy);
      open.push(startIdx);

      while (open.length) {
        // 가장 f가 낮은 노드
        let bi = 0;
        for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bi]]) bi = i;
        const cur = open[bi];
        open[bi] = open[open.length - 1]; open.pop();
        if (cur === goalIdx) break;
        if (closed[cur]) continue;
        closed[cur] = 1;
        const cx = cur % this.cols, cy = (cur / this.cols) | 0;
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const d of dirs) {
          const nx = cx + d[0], ny = cy + d[1];
          if (this.blocked(nx, ny)) continue;
          const ni = this.idx(nx, ny);
          if (closed[ni]) continue;
          const ng = gScore[cur] + 1;
          if (ng < gScore[ni]) {
            gScore[ni] = ng;
            fScore[ni] = ng + Math.abs(gIx - nx) + Math.abs(gIy - ny);
            came[ni] = cur;
            open.push(ni);
          }
        }
      }

      if (came[goalIdx] === -1 && goalIdx !== startIdx) return [];
      const cells = [];
      let cur = goalIdx;
      let guard = 0;
      while (cur !== -1 && guard++ < 4000) {
        cells.push(cur);
        if (cur === startIdx) break;
        cur = came[cur];
      }
      cells.reverse();
      let pts = cells.map(i => this.cellCenter(i % this.cols, (i / this.cols) | 0));

      // 시야 보정(스트링 풀링)
      const smoothed = [];
      let ax = sx, ay = sy;
      let i = 0;
      while (i < pts.length) {
        let j = i;
        while (j + 1 < pts.length && this.lineFree(ax, ay, pts[j + 1].x, pts[j + 1].y)) j++;
        smoothed.push(pts[j]);
        ax = pts[j].x; ay = pts[j].y;
        i = j + 1;
      }
      // 마지막 점은 정확한 목표 좌표(빈 칸이면)
      if (goal.exact) smoothed[smoothed.length - 1] = { x: tx, y: ty };
      return smoothed;
    }
  }

  // ── 마을 건물 충돌 영역 (% → px) ────────────────────────────────
  const TOWN_BLOCKS_PCT = [
    [0, 0, 37, 28],      // 북서쪽 한옥 저택
    [28, 9, 50, 31],     // 주막(초가)
    [46, 25, 64, 43],    // 시장 기와 상점
    [40, 33, 54, 51],    // 천막 좌판
    [15, 45, 31, 63],    // 서쪽 기와집
    [0, 36, 14, 50],     // 천막·건초 더미
    [0, 62, 14, 82],     // 남서 초가 창고
    [66, 37, 84, 54],    // 대장간
    [84, 42, 100, 62],   // 대장간 야드
    [84, 62, 100, 86],   // 남동 한옥
    [32, 78, 53, 100],   // 남쪽 큰 한옥
    [52, 87, 63, 100],   // 남쪽 초가
    [0, 88, 16, 100],    // 남서 모퉁이 지붕
    [54, 0, 78, 10],     // 성벽(성문 왼쪽)
    [74, 0, 100, 22],    // 성문 누각 + 성벽
    [92, 22, 100, 42]    // 동쪽 성벽·소나무
  ];

  // ── 마을 주민 NPC (노란 점) ─────────────────────────────────────
  const NPC_DEFS = [
    { name: '주막 주모', look: { style: 'woman', robe: ['#f1e7d2', '#cfc2a4'], skirt: ['#3f5d82', '#273b56'], sash: '#8a3b2e', hat: 'bun' }, home: { x: 0.355, y: 0.385 }, radius: 0.028 },
    { name: '대장간 장인', look: { style: 'man', robe: ['#6f5a44', '#44382a'], hat: 'headband', bandCol: '#3a2e22', sash: '#a9542e', weapon: 'club' }, home: { x: 0.79, y: 0.57 }, radius: 0.03 },
    { name: '시장 상인', look: { style: 'man', robe: ['#d8ccb0', '#a99a7e'], hat: 'gat', sash: '#6a4a2a' }, home: { x: 0.455, y: 0.545 }, radius: 0.035 },
    { name: '좌판 상인', look: { style: 'woman', robe: ['#e6d3ae', '#bfa67c'], skirt: ['#7b4a3a', '#4e2d23'], hat: 'bun' }, home: { x: 0.80, y: 0.815 }, radius: 0.03 },
    { name: '역참 마부', look: { style: 'man', robe: ['#8a8474', '#575246'], hat: 'straw', sash: '#5a4a34' }, home: { x: 0.13, y: 0.515 }, radius: 0.035 },
    { name: '약초 소녀', look: { style: 'woman', robe: ['#f0d7d2', '#cfa9a0'], skirt: ['#8a6a44', '#5c4429'], hat: 'bun' }, home: { x: 0.675, y: 0.215 }, radius: 0.018 },
    { name: '행인', look: { style: 'man', robe: ['#5d7a5c', '#3a5139'], hat: 'gat', sash: '#b8965a' }, home: { x: 0.55, y: 0.63 }, radius: 0.05 },
    { name: '보부상', look: { style: 'man', robe: ['#b9a47c', '#7f6f4f'], hat: 'straw', sash: '#6a4a2a' }, home: { x: 0.38, y: 0.66 }, radius: 0.05 },
    { name: '동네 아이', look: { style: 'man', robe: ['#c8674a', '#8a3f2c'], hat: 'topknot', sash: '#3a3a3a', scale: 0.84 }, home: { x: 0.52, y: 0.70 }, radius: 0.04 },
    { name: '노인', look: { style: 'man', robe: ['#d2cabb', '#9c9282'], hat: 'gat', sash: '#7a6a54' }, home: { x: 0.615, y: 0.50 }, radius: 0.03 }
  ];

  class TownEngine {
    constructor(canvas, minimap, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.mini = minimap;
      this.mctx = minimap.getContext('2d');
      this.cb = callbacks || {};

      this.W = WORLD_W; this.H = WORLD_H;
      this.bg = new Image();
      this.bgLoaded = false;
      this.bg.onload = () => { this.bgLoaded = true; };
      this.bg.src = 'assets/hanyang_town_bg.jpg';

      this.active = false;
      this.time = 0;
      this.lastTs = 0;
      this.rafId = null;
      this.hoverSpot = null;

      const D = window.MSR_DATA;
      const blocksPx = TOWN_BLOCKS_PCT.map(b => [b[0] / 100 * WORLD_W, b[1] / 100 * WORLD_H, b[2] / 100 * WORLD_W, b[3] / 100 * WORLD_H]);
      this.nav = new Nav(WORLD_W, WORLD_H, CELL, blocksPx);

      this.spots = D.townSpots.map(s => ({
        ...s,
        px: s.plaque.x * WORLD_W, py: s.plaque.y * WORLD_H,
        wx: s.walk.x * WORLD_W, wy: s.walk.y * WORLD_H,
        hitPx: s.hit ? [s.hit.x1 * WORLD_W, s.hit.y1 * WORLD_H, s.hit.x2 * WORLD_W, s.hit.y2 * WORLD_H] : null
      }));

      const st = D.townPlaza || D.townStart;
      this.plaza = { x: st.x * WORLD_W, y: st.y * WORLD_H };
      this.player = {
        x: this.plaza.x, y: this.plaza.y, dir: 1, phase: 0, moving: false,
        path: [], target: null, pendingSpot: null
      };
      this.speed = 168;
      // v0.5: 흙먼지 파티클 · 부드러운 카메라 포커스 · 퀘스트 목표 가이드 마커
      this.dust = [];
      this.dustAcc = 0;
      this.cam = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1 };
      this.guide = null;
      // v0.4: 가상 조이스틱(왼쪽 아래) + WASD/방향키
      this.joyState = (window.MSR_Joystick && document.getElementById('townJoystick'))
        ? window.MSR_Joystick.create(document.getElementById('townJoystick'))
        : { x: 0, y: 0, active: false };
      this.keys = window.MSR_Joystick ? window.MSR_Joystick.attachKeys() : { x: 0, y: 0 };
      this.avoidBottomY = 0;

      this.npcs = NPC_DEFS.map((d, i) => ({
        name: d.name, look: d.look,
        homeX: d.home.x * WORLD_W, homeY: d.home.y * WORLD_H,
        radius: d.radius * WORLD_W,
        x: d.home.x * WORLD_W, y: d.home.y * WORLD_H,
        dir: i % 2 ? 1 : -1, phase: i * 0.8, moving: false,
        path: [], wait: 0.6 + Math.random() * 2.5, speed: 44 + (i % 3) * 8
      }));
      this.npcPaths = [];
      this.npcTargets = [];

      this.view = { scale: 1, ox: 0, oy: 0, w: 800, h: 500 };

      // 미니맵용 배경(정사각 크롭 캐시)
      this.miniBg = null;

      this.bindEvents();
      this.resize();
    }

    bindEvents() {
      const toWorld = (e) => {
        const r = this.canvas.getBoundingClientRect();
        const sx = e.clientX - r.left;
        const sy = e.clientY - r.top;
        return { x: (sx - this.view.ox) / this.view.scale, y: (sy - this.view.oy) / this.view.scale };
      };

      this.canvas.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const p = toWorld(e);
        const hit = this.spotAt(p.x, p.y);
        this.hoverSpot = hit ? hit.id : null;
        this.canvas.style.cursor = hit ? 'pointer' : 'default';
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.active) return;
        const p = toWorld(e);
        if (p.x < -20 || p.y < -20 || p.x > WORLD_W + 20 || p.y > WORLD_H + 20) return;
        this.cb.onManual && this.cb.onManual('tap');
        const hit = this.spotAt(p.x, p.y);
        if (hit) {
          this.walkToSpot(hit.id);
          this.cb.sfx && this.cb.sfx('click');
          return;
        }
        // 지형 탭 → 그 자리로 걸어간다
        this.walkToPoint(p.x, p.y);
      });
    }

    // v0.5: 지형 좌표로 자동 걷기 (A* 경로 + 초록 점선)
    walkToPoint(x, y) {
      const dest = this.nav.nearestFree(
        Math.max(20, Math.min(WORLD_W - 20, x)),
        Math.max(30, Math.min(WORLD_H - 14, y)), 10
      );
      this.player.pendingSpot = null;
      if (!dest) return false;
      this.player.path = this.nav.findPath(this.player.x, this.player.y, dest.x, dest.y);
      this.player.target = this.player.path.length ? this.player.path[this.player.path.length - 1] : null;
      if (this.player.path.length) this.cb.sfx && this.cb.sfx('step');
      return this.player.path.length > 0;
    }

    // v0.5: 목표 가이드 마커 (자동 이동/퀘스트 목적지)
    setGuide(x, y, label) {
      if (x == null) { this.guide = null; return; }
      this.guide = { x, y, label: label || '목표' };
    }

    // v0.5: 중앙 광장 스폰 + 카메라가 주인공에게 부드럽게 포커스
    spawnAtPlaza() {
      const free = this.nav.nearestFree(this.plaza.x, this.plaza.y, 6) || this.plaza;
      const P = this.player;
      P.x = free.x; P.y = free.y; P.path = []; P.target = null; P.pendingSpot = null; P.moving = false; P.dir = 1; P.phase = 0;
      this.cam.zoom = 1.18; this.cam.x = P.x; this.cam.y = P.y;
      this.applyCamera();
    }

    // 화면 좌표 → 핫스팟 (명패 또는 건물 영역)
    plaqueY(s) {
      // v0.4: 하단 퀵이동 독과 겹치는 명패는 독 위로 들어올린다
      const py = s.py;
      if (this.avoidBottomY && py + 16 > this.avoidBottomY) return this.avoidBottomY - 22;
      return py;
    }

    spotAt(x, y) {
      for (const s of this.spots) {
        const pw = this.plaqueSize(s).w / 2 + 6;
        const ph = 16;
        if (Math.abs(x - s.px) <= pw && Math.abs(y - (this.plaqueY(s) - 2)) <= ph) return s;
      }
      for (const s of this.spots) {
        if (s.hitPx) {
          const b = s.hitPx;
          if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return s;
        }
      }
      return null;
    }

    plaqueSize(spot) {
      this.ctx.save();
      this.ctx.font = "700 13px 'Pretendard', sans-serif";
      const tw = this.ctx.measureText(spot.name).width;
      this.ctx.restore();
      return { w: Math.max(58, tw + 34), h: 24 };
    }

    walkToSpot(id) {
      const s = this.spots.find(x => x.id === id);
      if (!s) return;
      this.player.path = this.nav.findPath(this.player.x, this.player.y, s.wx, s.wy);
      this.player.target = { x: s.wx, y: s.wy };
      this.player.pendingSpot = id;
    }

    // 퀵이동: 그 자리로 순간이동 (패널 열기는 app.js에서 호출)
    teleportToSpot(id) {
      const s = this.spots.find(x => x.id === id);
      if (!s) return;
      const free = this.nav.nearestFree(s.wx, s.wy, 4) || { x: s.wx, y: s.wy };
      this.player.x = free.x; this.player.y = free.y;
      this.player.path = []; this.player.target = null; this.player.pendingSpot = null; this.player.moving = false;
      this.player.dir = s.id === 'post' ? 1 : (s.id === 'stall' || s.id === 'gate' ? -1 : 1);
    }

    enterFromGate() {
      this.teleportToSpot('gate');
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.view.w = Math.max(240, rect.width);
      this.view.h = Math.max(160, rect.height);
      this.canvas.width = Math.round(this.view.w * dpr);
      this.canvas.height = Math.round(this.view.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // cover 스케일 + v0.5 카메라(줌·중심) 반영
      this.applyCamera();

      const mrect = this.mini.parentElement ? this.mini.parentElement.getBoundingClientRect() : { width: 0, height: 0 };
      if (mrect.width > 0 && mrect.height > 0) {
        this.mini.width = Math.round(mrect.width * dpr);
        this.mini.height = Math.round(mrect.height * dpr);
        this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    // v0.5: 스케일(cover × zoom)과 중심(cam)으로 화면 오프셋 계산 (월드 밖으로는 비워지지 않게 클램프)
    applyCamera() {
      const { w, h } = this.view;
      const sc = Math.max(w / WORLD_W, h / WORLD_H) * (this.cam.zoom || 1);
      let ox = w / 2 - this.cam.x * sc;
      let oy = h / 2 - this.cam.y * sc;
      ox = Math.min(0, Math.max(w - WORLD_W * sc, ox));
      oy = Math.min(0, Math.max(h - WORLD_H * sc, oy));
      this.view.scale = sc; this.view.ox = ox; this.view.oy = oy;
    }

    setActive(on) {
      this.active = !!on;
      if (on) {
        this.resize();
        this.lastTs = performance.now();
      }
    }

    start() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const loop = (ts) => {
        const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        if (this.active) {
          this.update(dt);
          this.render();
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      this.time += dt;
      const P = this.player;
      P.moving = false;
      let movedDist = 0;
      const jx = (this.joyState.active ? this.joyState.x : 0) + this.keys.x;
      const jy = (this.joyState.active ? this.joyState.y : 0) + this.keys.y;
      const jm = Math.hypot(jx, jy);
      if (jm > 0.14) {
        // v0.4 가상 조이스틱 / WASD: 진행 중인 A* 경로를 끊고 즉시 360° 이동 (축 분리 충돌 클램프)
        // v0.5: 조이스틱을 밀면 퀘스트 자동 이동 즉시 취소 (유저 제어 우선)
        if (P.path.length || P.pendingSpot) this.cb.onManual && this.cb.onManual('joy');
        P.path = []; P.target = null; P.pendingSpot = null;
        const mag = Math.min(1, jm);
        const spd = this.speed * mag;
        const nx = P.x + (jx / jm) * spd * dt;
        const ny = P.y + (jy / jm) * spd * dt;
        let tx = P.x, ty = P.y;
        if (nx > 16 && nx < WORLD_W - 16 && this.nav.isFreeAt(nx, P.y)) tx = nx;
        if (ny > 26 && ny < WORLD_H - 8 && this.nav.isFreeAt(tx, ny)) ty = ny;
        movedDist += Math.hypot(tx - P.x, ty - P.y);
        P.x = tx; P.y = ty;
        P.dir = jx >= 0 ? 1 : -1;
        P.phase += spd * dt * 0.075;
        P.moving = true;
      } else if (P.path.length) {
        let step = this.speed * dt;
        while (step > 0 && P.path.length) {
          const wp = P.path[0];
          const dx = wp.x - P.x, dy = wp.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d <= step) {
            movedDist += d;
            P.x = wp.x; P.y = wp.y;
            step -= d;
            P.path.shift();
          } else {
            P.x += (dx / d) * step;
            P.y += (dy / d) * step;
            P.dir = dx >= 0 ? 1 : -1;
            P.phase += step * 0.075;
            movedDist += step;
            P.moving = true;
            step = 0;
          }
        }
        if (P.moving) {
          const wp = P.path[0] || P.target;
          if (wp) P.dir = (wp.x - P.x) >= 0 ? 1 : -1;
        }
        if (!P.path.length) {
          P.target = null;
          P.phase = 0;
          if (P.pendingSpot) {
            const s = this.spots.find(x => x.id === P.pendingSpot);
            P.pendingSpot = null;
            if (s && Math.hypot(P.x - s.wx, P.y - s.wy) < 26) {
              const id = s.id;
              // 도착 후 살짝 여운을 두고 실행
              setTimeout(() => { if (this.active) this.cb.onSpot && this.cb.onSpot(id); }, 90);
            }
          }
        }
      }
      if (!P.moving) P.phase += dt * 1.6;

      // v0.5: 이동 거리 누적(퀘스트 Q1) + 발밑 흙먼지 퍼프
      if (movedDist > 0) {
        this.cb.onMove && this.cb.onMove(movedDist);
        this.dustAcc += movedDist;
        while (this.dustAcc > 24) {
          this.dustAcc -= 24;
          this.emitDust(P.x - P.dir * 5 + (Math.random() - 0.5) * 5, P.y + 0.5 + Math.random() * 1.6, -P.dir, 1);
        }
      } else {
        this.dustAcc = 0;
      }
      for (let i = this.dust.length - 1; i >= 0; i--) {
        const d = this.dust[i];
        d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 9 * dt; d.vx *= Math.pow(0.2, dt);
        if (d.life <= 0) this.dust.splice(i, 1);
      }

      // NPC 배회
      for (const n of this.npcs) {
        if (n.path.length) {
          let step = n.speed * dt;
          while (step > 0 && n.path.length) {
            const wp = n.path[0];
            const dx = wp.x - n.x, dy = wp.y - n.y;
            const d = Math.hypot(dx, dy);
            if (d <= step) { n.x = wp.x; n.y = wp.y; step -= d; n.path.shift(); }
            else { n.x += (dx / d) * step; n.y += (dy / d) * step; n.dir = dx >= 0 ? 1 : -1; n.phase += step * 0.085; step = 0; }
          }
          n.moving = n.path.length > 0;
          if (!n.path.length) n.wait = 1.6 + Math.random() * 4.2;
          n.dustAcc = (n.dustAcc || 0) + n.speed * dt;
          if (n.moving && n.dustAcc > 42) {
            n.dustAcc = 0;
            this.emitDust(n.x - n.dir * 4, n.y + 0.5, -n.dir, 0.7);
          }
        } else {
          n.moving = false;
          n.wait -= dt;
          if (n.wait <= 0) {
            const ang = Math.random() * Math.PI * 2;
            const rr = Math.random() * n.radius;
            const dest = this.nav.nearestFree(n.homeX + Math.cos(ang) * rr, n.homeY + Math.sin(ang) * rr * 0.7, 4);
            if (dest) {
              n.path = this.nav.findPath(n.x, n.y, dest.x, dest.y);
              if (!n.path.length) n.wait = 1.2;
            } else n.wait = 1.2;
          }
        }
      }

      // v0.5: 부드러운 카메라 포커스 (진입 시 줌인 → 전체 지도로 천천히 복귀)
      if (this.cam.zoom > 1.002) this.cam.zoom += (1 - this.cam.zoom) * (1 - Math.pow(0.16, dt));
      else this.cam.zoom = 1;
      const tx = this.cam.zoom > 1.01 ? P.x : WORLD_W / 2;
      const ty = this.cam.zoom > 1.01 ? P.y : WORLD_H / 2;
      const ck = 1 - Math.pow(0.02, dt);
      this.cam.x += (tx - this.cam.x) * ck;
      this.cam.y += (ty - this.cam.y) * ck;
      this.applyCamera();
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

    render() {
      const ctx = this.ctx;
      const { w, h, scale, ox, oy } = this.view;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#19120d';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      // 배경
      if (this.bgLoaded) ctx.drawImage(this.bg, 0, 0, WORLD_W, WORLD_H);
      else { ctx.fillStyle = '#6b5b45'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); }

      const P = this.player;

      // 이동 경로: 목적지 점 + 초록 점선
      if (P.path.length && P.target) {
        const tgt = P.target || P.path[P.path.length - 1];
        // 점선 경로
        ctx.save();
        ctx.strokeStyle = 'rgba(108,240,136,0.95)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 7]);
        ctx.lineDashOffset = -this.time * 26;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(P.x, P.y - 1);
        for (const wp of P.path) ctx.lineTo(wp.x, wp.y - 1);
        ctx.stroke();
        ctx.restore();
        // 목적지 점(펄스)
        const pulse = 0.72 + 0.28 * Math.sin(this.time * 6);
        ctx.save();
        ctx.strokeStyle = `rgba(116,244,144,${(0.9 * pulse).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 11, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(116,244,144,${(0.95 * pulse).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 4.6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Y 정렬: NPC + 플레이어
      const soft = (window.MSR_Sprite && window.MSR_Sprite.softShadow) ? window.MSR_Sprite.softShadow : null;
      const drawShadow = (rx, ry, a) => {
        if (soft) soft(ctx, 0, 1.4, rx, ry, a);
        else { ctx.fillStyle = `rgba(16,10,6,${a})`; ctx.beginPath(); ctx.ellipse(0, 1.2, rx * 0.72, ry * 0.85, 0, 0, Math.PI * 2); ctx.fill(); }
      };

      // v0.5: 발밑 흙먼지 퍼프 (캐릭터 뒤 레이어)
      for (const d of this.dust) {
        const t = Math.max(0, d.life / d.maxLife);
        ctx.save();
        ctx.globalAlpha = t * 0.5;
        const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * (1.7 - t * 0.7));
        g.addColorStop(0, 'rgba(214,190,150,0.75)');
        g.addColorStop(0.6, 'rgba(190,164,124,0.42)');
        g.addColorStop(1, 'rgba(180,154,116,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1.7 - t * 0.7), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      const ents = [];
      for (const n of this.npcs) ents.push({ y: n.y, kind: 'npc', ref: n });
      ents.push({ y: P.y, kind: 'player', ref: P });
      ents.sort((a, b) => a.y - b.y);

      for (const e of ents) {
        if (e.kind === 'npc') {
          const n = e.ref;
          ctx.save();
          ctx.translate(n.x, n.y);
          // v0.5: 부드러운 타원형 접지 그림자
          drawShadow(17, 7.2, 0.46);
          const bob = n.moving ? Math.abs(Math.sin(n.phase)) * 1.4 : Math.sin(n.phase * 0.9) * 0.35;
          ctx.translate(0, -bob);
          ctx.scale(n.dir, 1);
          // v0.5: 걸을 때 경쾌한 보폭 기울임
          if (n.moving) ctx.rotate(Math.sin(n.phase) * 0.045);
          if (window.MSR_Sprite) window.MSR_Sprite.villager(ctx, n.look, { phase: n.phase, moving: n.moving, time: this.time });
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(P.x, P.y);
          const bob = P.moving ? Math.abs(Math.sin(P.phase)) * 1.3 : Math.sin(P.phase * 0.8) * 0.5;
          const sh = 1 - bob * 0.035;
          // v0.5: 부드러운 타원형 접지 그림자 (발밑에 붙어 떠 보이지 않게)
          drawShadow(22 * sh, 9.4 * sh, 0.55);
          // 발밑 얇은 초록 링
          ctx.save();
          ctx.strokeStyle = 'rgba(104,238,132,0.95)';
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(104,238,132,0.32)';
          ctx.lineWidth = 4.4;
          ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          ctx.translate(0, -bob);
          ctx.scale(P.dir, 1);
          // v0.5: 걷기 보폭 스쿼시·스트레치(기울임) — 4프레임 걷기 시트와 함께 경쾌하게
          if (P.moving) ctx.rotate(Math.sin(P.phase) * 0.055);
          if (window.MSR_Sprite) window.MSR_Sprite.merchant(ctx, { phase: P.phase, moving: P.moving, time: this.time });
          ctx.restore();
        }
      }

      // v0.5: 퀘스트 목표 가이드 마커 (금빛 펄스 링 + 기둥)
      if (this.guide) {
        const gx = this.guide.x, gy = this.guide.y;
        const pu = 0.5 + 0.5 * Math.sin(this.time * 4.4);
        ctx.save();
        ctx.strokeStyle = `rgba(246,208,110,${(0.55 + 0.4 * pu).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(gx, gy, 17 + pu * 6, 7.6 + pu * 2.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(246,208,110,${(0.16 + 0.18 * pu).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(gx, gy, 15 + pu * 6, 6.6 + pu * 2.6, 0, 0, Math.PI * 2); ctx.fill();
        // 위에서 내려오는 화살표
        const ay = gy - 46 - pu * 4;
        ctx.fillStyle = '#f6d06e'; ctx.strokeStyle = 'rgba(40,22,8,0.8)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(gx - 6, ay); ctx.lineTo(gx + 6, ay); ctx.lineTo(gx, ay + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
        // 라벨
        ctx.font = "700 11px 'Pretendard', sans-serif";
        const tw = ctx.measureText(this.guide.label).width + 20;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(gx - tw / 2, ay - 20, tw, 19, 5); else ctx.rect(gx - tw / 2, ay - 20, tw, 19);
        ctx.fillStyle = 'rgba(46,27,12,0.92)'; ctx.fill(); ctx.strokeStyle = '#f6d06e'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#fbe9c0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.guide.label, gx, ay - 10);
        ctx.restore();
      }

      // 핫스팟 명패 — 하단 퀵이동 독 영역 계산 (명패가 독 뒤로 숨지 않게 위로 들어올림)
      const dockPx = (this.cb.dockHeightPx && this.cb.dockHeightPx()) || 62;
      this.avoidBottomY = (this.view.h - dockPx - 4 - this.view.oy) / this.view.scale;
      for (let i = 0; i < this.spots.length; i++) {
        const s = this.spots[i];
        const hovered = this.hoverSpot === s.id || P.pendingSpot === s.id;
        this.drawPlaque(ctx, s, hovered, i);
      }

      ctx.restore();
      this.renderMinimap();
    }

    drawPlaque(ctx, s, hl, i) {
      const size = this.plaqueSize(s);
      const bob = Math.sin(this.time * 2.2 + i * 1.3) * 1.4;
      const cx = s.px, cyAnchor = s.py + bob;
      const cy = this.plaqueY(s) + bob;
      const lifted = (s.py + 16 > this.avoidBottomY);
      const x0 = cx - size.w / 2, y0 = cy - 12, hh = 24;
      ctx.save();
      // 그림자
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x0 + 1.5, y0 + 2.5, size.w, hh, 6); ctx.fill(); }
      // 명패 본체
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x0, y0, size.w, hh, 6); else ctx.rect(x0, y0, size.w, hh);
      const g = ctx.createLinearGradient(0, y0, 0, y0 + hh);
      g.addColorStop(0, hl ? '#5a4226' : '#3a2b1d');
      g.addColorStop(1, hl ? '#33241a' : '#1d150f');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = hl ? '#f2d591' : '#c2a267'; ctx.lineWidth = hl ? 2 : 1.5; ctx.stroke();
      // 아래 꼬리 (독 위로 들어올린 경우 건물 쪽으로 가는 실선 지시자)
      if (lifted) {
        ctx.beginPath();
        ctx.moveTo(cx, y0 + hh); ctx.lineTo(cx, cyAnchor - 4); ctx.strokeStyle = hl ? '#f2d591' : '#c2a267'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(cx, cyAnchor - 3, 2.2, 0, Math.PI * 2); ctx.fillStyle = hl ? '#f2d591' : '#c2a267'; ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - 5, y0 + hh - 1); ctx.lineTo(cx, y0 + hh + 6); ctx.lineTo(cx + 5, y0 + hh - 1); ctx.closePath();
        ctx.fillStyle = hl ? '#33241a' : '#1d150f'; ctx.fill();
        ctx.strokeStyle = hl ? '#f2d591' : '#c2a267'; ctx.lineWidth = 1.3; ctx.stroke();
      }
      // 아이콘 점(붉은 인장)
      ctx.fillStyle = s.exit ? '#c2513f' : '#a98b52';
      ctx.beginPath(); ctx.arc(x0 + 12, cy, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 0.8; ctx.stroke();
      // 이름
      ctx.font = "700 13px 'Pretendard', sans-serif";
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = hl ? '#fff3d2' : '#f3e3bf';
      ctx.fillText(s.name, x0 + 20, cy + 0.5);
      ctx.restore();
    }

    renderMinimap() {
      const m = this.mctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mw = this.mini.width / dpr, mh = this.mini.height / dpr;
      if (mw <= 0 || mh <= 0) return;
      m.clearRect(0, 0, mw, mh);
      if (this.bgLoaded) {
        // 정사각 중앙 크롭
        const side = WORLD_H;
        const sx0 = (WORLD_W - side) / 2;
        m.drawImage(this.bg, sx0, 0, side, side, 0, 0, mw, mh);
        m.fillStyle = 'rgba(18,12,8,0.28)';
        m.fillRect(0, 0, mw, mh);
      } else { m.fillStyle = '#2c2318'; m.fillRect(0, 0, mw, mh); }

      // 좌표 변환: 미니맵은 중앙 정사각 크롭
      const side = WORLD_H;
      const sx0 = (WORLD_W - side) / 2;
      const toMini = (x, y) => ({ x: ((x - sx0) / side) * mw, y: (y / side) * mh });

      // NPC 노란 점
      for (const n of this.npcs) {
        const p = toMini(n.x, n.y);
        if (p.x < -4 || p.x > mw + 4) continue;
        m.fillStyle = '#f4cf55';
        m.strokeStyle = 'rgba(30,20,8,0.8)'; m.lineWidth = 1;
        m.beginPath(); m.arc(p.x, p.y, Math.max(2.2, mw * 0.024), 0, Math.PI * 2); m.fill(); m.stroke();
      }
      // 플레이어 초록 점
      const pp = toMini(this.player.x, this.player.y);
      // v0.5: 퀘스트 목표 금빛 점
      if (this.guide) {
        const gp = toMini(this.guide.x, this.guide.y);
        m.strokeStyle = '#f6d06e'; m.lineWidth = 1.6;
        m.beginPath(); m.arc(gp.x, gp.y, Math.max(3.2, mw * 0.032), 0, Math.PI * 2); m.stroke();
      }
      m.fillStyle = '#74ff8c';
      m.strokeStyle = '#0f2a15'; m.lineWidth = 1.4;
      m.beginPath(); m.arc(Math.max(3, Math.min(mw - 3, pp.x)), Math.max(3, Math.min(mh - 3, pp.y)), Math.max(3.4, mw * 0.036), 0, Math.PI * 2); m.fill(); m.stroke();
      m.fillStyle = 'rgba(255,255,255,0.75)';
      m.beginPath(); m.arc(Math.max(3, Math.min(mw - 3, pp.x)) - 1, Math.max(3, Math.min(mh - 3, pp.y)) - 1, 1, 0, Math.PI * 2); m.fill();
    }
  }

  window.MSR_Nav = Nav;
  window.MSR_TownEngine = TownEngine;
})();
