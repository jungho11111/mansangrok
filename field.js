// 『만상록(萬商錄)』 v0.5 거상식 오픈월드 지도 (field.js)
// 큰 동아시아 지도(assets/worldmap_bg.jpg)를 카메라 추적 + 드래그 이동 + 확대/축소로 걸어 다니는 오픈월드.
// · 8개 도시(한양·인천·개성·압록강·부산항·북경·오사카·고아)와 육로/해로 연결망 위를 상단이 직접 이동
// · 도시를 탭하면 도로를 따라 걸어가 도착 시 입장 (한양은 2D 걷는 마을, 나머지 도시는 도시 장시)
// · 지도를 배회하는 몬스터 무리(8종)를 탭하거나 부딪히면 초광각 12인 RTS 전투로 전환
// · 승리 후 [계속 사냥]을 누르면 조우한 바로 그 자리로 복귀한다.

(function () {
  const WORLD_W = 1344;
  const WORLD_H = 756;
  const FONT = "'Pretendard', 'Noto Sans KR', sans-serif";
  const SERIF = "'Noto Serif KR', 'Batang', 'Pretendard', serif";

  // 도시 이름표 배치 (마커 중심 기준 오프셋 px, 정렬)
  const CITY_LABEL = {
    hanyang: [0, -25, 'center'],
    incheon: [-18, 1, 'right'],
    gaeseong: [-20, 0, 'right'],
    amrok: [20, -2, 'left'],
    busan: [18, 12, 'left'],
    bukgyeong: [0, 27, 'center'],
    osaka: [-4, 27, 'center'],
    goa: [20, 2, 'left']
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  }

  class FieldEngine {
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
      this.bg.src = 'assets/worldmap_bg.jpg';

      this.active = false;
      this.locked = false;       // 전투·도시 입장 전환 중 중복 조우 방지
      this.time = 0;
      this.lastTs = 0;
      this.rafId = null;
      this.graceUntil = 0;       // 패배 후 재조우 유예 시간
      this.lastPackIdx = -1;
      this.encounterSpot = null;

      const D = window.MSR_DATA;

      // ── 도시 (px)
      this.cities = D.cities.map(c => ({
        id: c.id, name: c.name, seal: c.seal, region: c.region, zone: c.zone,
        xp: c.x, yp: c.y,
        px: c.x / 100 * WORLD_W, py: c.y / 100 * WORLD_H,
        def: c
      }));
      this.cityById = {};
      this.cities.forEach(c => { this.cityById[c.id] = c; });

      // ── 도로·해로 (경유지 폴리라인)
      this.routes = D.routes.map(r => {
        const a = this.cityById[r.from], b = this.cityById[r.to];
        const pts = [{ x: a.px, y: a.py }]
          .concat((r.via || []).map(v => ({ x: v[0] / 100 * WORLD_W, y: v[1] / 100 * WORLD_H })))
          .concat([{ x: b.px, y: b.py }]);
        let len = 0;
        for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        return { id: r.id, from: r.from, to: r.to, type: r.type, pts, len };
      });
      // 인접 그래프 (양방향)
      this.adj = {};
      this.cities.forEach(c => { this.adj[c.id] = []; });
      this.routes.forEach(r => {
        this.adj[r.from].push({ to: r.to, pts: r.pts, len: r.len });
        this.adj[r.to].push({ to: r.from, pts: r.pts.slice().reverse(), len: r.len });
      });

      // ── 배회 몬스터 무리
      this.packs = D.monsterPacks.map((p, i) => {
        const hx = p.x / 100 * WORLD_W, hy = p.y / 100 * WORLD_H;
        return {
          idx: i, id: p.id, def: p,
          name: p.name, foe: p.foe, lv: p.lv, zone: p.zone, members: p.members || [],
          hx, hy, rad: (p.r || 1.2) / 100 * WORLD_W,
          x: hx, y: hy, dir: i % 2 ? 1 : -1, phase: i * 1.3,
          path: [], wait: 0.5 + i * 0.5, speed: 12 + (i % 3) * 2,
          downUntil: 0,
          offsets: (p.members || []).map((m, k) => {
            const a = (k / Math.max(1, p.members.length)) * Math.PI * 2 + i * 0.6;
            const rr = 12 + (k % 2) * 9;
            return { x: Math.cos(a) * rr * 1.35, y: Math.sin(a) * rr * 0.6 };
          })
        };
      });

      // ── 플레이어 상단
      const st = D.worldStart;
      this.player = {
        x: st.x / 100 * WORLD_W, y: st.y / 100 * WORLD_H,
        dir: -1, phase: 0, moving: false,
        path: [], target: null, pendingCity: null, pendingPack: -1
      };
      this.speed = 96; // px/s (도보 상인 행렬)
      // v0.5: 흙먼지 파티클 · 퀘스트 목표 가이드
      this.dust = [];
      this.dustAcc = 0;
      this.guide = null;
      // v0.4: 가상 조이스틱(왼쪽 아래) + WASD/방향키
      this.joyState = (window.MSR_Joystick && document.getElementById('fieldJoystick'))
        ? window.MSR_Joystick.create(document.getElementById('fieldJoystick'))
        : { x: 0, y: 0, active: false };
      this.keys = window.MSR_Joystick ? window.MSR_Joystick.attachKeys() : { x: 0, y: 0 };

      // ── 카메라·뷰
      this.view = { w: 800, h: 500, dpr: 1 };
      this.baseZoom = 1;
      this.zoomFactor = 1.1;
      this.userZoomed = false;
      this.zoom = 1;
      this.cam = { x: this.player.x, y: this.player.y };
      this.follow = true;
      this.hover = null;        // { kind:'city'|'pack', id/index }
      this.pointer = { down: false, moved: false, sx: 0, sy: 0, camX: 0, camY: 0, id: -1 };
      this.lastZone = '';

      this.bindEvents();
      this.resize();
      this.snapCamera();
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
      if (halfW * 2 >= WORLD_W) this.cam.x = WORLD_W / 2;
      else this.cam.x = Math.max(halfW, Math.min(WORLD_W - halfW, this.cam.x));
      if (halfH * 2 >= WORLD_H) this.cam.y = WORLD_H / 2;
      else this.cam.y = Math.max(halfH, Math.min(WORLD_H - halfH, this.cam.y));
    }

    snapCamera() {
      this.cam.x = this.player.x; this.cam.y = this.player.y;
      this.clampCam();
    }

    // ══════════════════════════════════════════════════════════
    //  이벤트 (탭 이동 · 드래그 이동 · 휠 확대)
    // ══════════════════════════════════════════════════════════
    bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.active) return;
        const p = this.toWorld(e.clientX, e.clientY);
        this.pointer.down = true; this.pointer.moved = false;
        this.pointer.sx = e.clientX; this.pointer.sy = e.clientY;
        this.pointer.camX = this.cam.x; this.pointer.camY = this.cam.y;
        this.pointer.id = e.pointerId;
        try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.active) return;
        if (this.pointer.down) {
          const dx = e.clientX - this.pointer.sx, dy = e.clientY - this.pointer.sy;
          if (!this.pointer.moved && Math.hypot(dx, dy) > 8) this.pointer.moved = true;
          if (this.pointer.moved) {
            this.follow = false;
            this.cam.x = this.pointer.camX - dx / this.zoom;
            this.cam.y = this.pointer.camY - dy / this.zoom;
            this.clampCam();
          }
          return;
        }
        if (e.pointerType === 'touch') return;
        const p = this.toWorld(e.clientX, e.clientY);
        this.hover = this.hitAt(p.x, p.y);
        this.canvas.style.cursor = this.hover ? 'pointer' : 'grab';
      });

      const endPointer = (e) => {
        if (!this.pointer.down) return;
        const wasMoved = this.pointer.moved;
        this.pointer.down = false; this.pointer.moved = false;
        try { this.canvas.releasePointerCapture(this.pointer.id); } catch (err) { /* ignore */ }
        if (!this.active || wasMoved) return;
        const p = this.toWorld(e.clientX, e.clientY);
        this.handleTap(p.x, p.y);
      };
      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', () => { this.pointer.down = false; this.pointer.moved = false; });

      this.canvas.addEventListener('wheel', (e) => {
        if (!this.active) return;
        e.preventDefault();
        const dir = e.deltaY > 0 ? -1 : 1;
        this.zoomBy(dir);
      }, { passive: false });
    }

    zoomBy(step) {
      this.userZoomed = true;
      this.zoomFactor = Math.max(0.92, Math.min(2.6, this.zoomFactor + step * 0.18));
      this.zoom = this.baseZoom * this.zoomFactor;
      this.clampCam();
    }

    hitAt(x, y) {
      // 도시 (전환 중이어도 하이라이트용으로는 허용)
      for (const c of this.cities) {
        if (Math.hypot(x - c.px, y - c.py) < 22) return { kind: 'city', id: c.id };
      }
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        if (Math.hypot(x - g.x, y - (g.y - 10)) < 28) return { kind: 'pack', index: g.idx };
        for (let k = 0; k < g.offsets.length; k++) {
          const o = g.offsets[k];
          if (Math.hypot(x - (g.x + o.x), y - (g.y + o.y - 8)) < 16) return { kind: 'pack', index: g.idx };
        }
      }
      return null;
    }

    handleTap(x, y) {
      if (this.locked) return;
      this.cb.onManual && this.cb.onManual('tap');
      const hit = this.hitAt(x, y);
      if (hit && hit.kind === 'city') { this.walkToCity(hit.id); return; }
      if (hit && hit.kind === 'pack') { this.walkToPack(hit.index); return; }
      // 빈 땅 탭 → 그 자리로 도보 이동
      this.walkToPoint(x, y);
    }

    // v0.5: 빈 땅 좌표로 도보 이동
    walkToPoint(x, y) {
      const dest = { x: Math.max(14, Math.min(WORLD_W - 14, x)), y: Math.max(20, Math.min(WORLD_H - 10, y)) };
      const P = this.player;
      P.pendingCity = null; P.pendingPack = -1;
      P.path = [dest]; P.target = dest;
      this.follow = true;
      this.cb.sfx && this.cb.sfx('step');
    }

    // v0.5: 목표 가이드 마커 (퀘스트 목적지)
    setGuide(x, y, label) {
      if (x == null) { this.guide = null; return; }
      this.guide = { x, y, label: label || '목표' };
    }

    // ══════════════════════════════════════════════════════════
    //  경로 (도시 간 도로망 다익스트라 + 폴리라인)
    // ══════════════════════════════════════════════════════════
    nearestCity(x, y) {
      let best = this.cities[0], bd = Infinity;
      for (const c of this.cities) {
        const d = Math.hypot(c.px - x, c.py - y);
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    }

    roadPath(sx, sy, targetCity) {
      const start = this.nearestCity(sx, sy);
      if (start.id === targetCity.id) return [{ x: targetCity.px, y: targetCity.py }];
      // 다익스트라
      const dist = {}, prev = {}, done = {};
      this.cities.forEach(c => { dist[c.id] = Infinity; });
      dist[start.id] = 0;
      for (;;) {
        let u = null, ud = Infinity;
        for (const c of this.cities) {
          if (!done[c.id] && dist[c.id] < ud) { ud = dist[c.id]; u = c.id; }
        }
        if (u == null) break;
        if (u === targetCity.id) break;
        done[u] = true;
        for (const e of this.adj[u]) {
          if (done[e.to]) continue;
          const nd = ud + e.len;
          if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = { from: u, pts: e.pts }; }
        }
      }
      if (!prev[targetCity.id]) return [{ x: targetCity.px, y: targetCity.py }];
      const segs = [];
      let cur = targetCity.id, guard = 0;
      while (cur !== start.id && prev[cur] && guard++ < 20) {
        segs.unshift(prev[cur].pts);
        cur = prev[cur].from;
      }
      const out = [];
      // 시작 지점 → 출발 도시
      out.push({ x: start.px, y: start.py });
      segs.forEach(seg => { seg.forEach(pt => out.push({ x: pt.x, y: pt.y })); });
      // 중복 제거
      return out.filter((p, i) => i === 0 || Math.hypot(p.x - out[i - 1].x, p.y - out[i - 1].y) > 1.5);
    }

    walkToCity(cityId) {
      const c = this.cityById[cityId];
      if (!c || this.locked) return;
      const P = this.player;
      if (Math.hypot(c.px - P.x, c.py - P.y) < 22) { this.arriveCity(c); return; }
      P.pendingCity = cityId; P.pendingPack = -1;
      P.path = this.roadPath(P.x, P.y, c);
      P.target = P.path.length ? P.path[P.path.length - 1] : null;
      this.follow = true;
      this.cb.sfx && this.cb.sfx('click');
    }

    walkToPack(idx) {
      const g = this.packs[idx];
      if (!g || this.locked || g.downUntil > this.time) return;
      const P = this.player;
      P.pendingPack = idx; P.pendingCity = null;
      P.path = [{ x: g.x, y: g.y }];
      P.target = { x: g.x, y: g.y };
      this.follow = true;
      this.cb.sfx && this.cb.sfx('click');
    }

    arriveCity(c) {
      this.locked = true;
      const P = this.player;
      P.path = []; P.target = null; P.pendingCity = null; P.pendingPack = -1; P.moving = false;
      this.cb.sfx && this.cb.sfx('click');
      this.cb.onCityArrive && this.cb.onCityArrive(c.id);
    }

    // 성문 밖 → 한양 앞 오픈월드로
    enterFromTown() {
      const st = window.MSR_DATA.worldStart;
      this.locked = false;
      const P = this.player;
      P.x = st.x / 100 * WORLD_W; P.y = st.y / 100 * WORLD_H;
      P.path = []; P.target = null; P.pendingCity = null; P.pendingPack = -1; P.moving = false;
      P.dir = -1;
      this.follow = true;
      this.snapCamera();
    }

    // 빠른 이동/역참 도착 등으로 특정 도시 앞에 상단 배치
    placeAtCity(cityId) {
      const c = this.cityById[cityId];
      if (!c) return;
      this.locked = false;
      const P = this.player;
      P.x = c.px + 14; P.y = c.py + 20;
      P.path = []; P.target = null; P.pendingCity = null; P.pendingPack = -1; P.moving = false;
      this.follow = true;
      this.snapCamera();
    }

    // 전투에서 복귀 — 조우한 바로 그 자리 그대로
    resumeAfterBattle(win) {
      const g = this.packs[this.lastPackIdx];
      if (g) {
        if (win) {
          g.downUntil = this.time + 26;
          g.x = g.hx; g.y = g.hy; g.path = []; g.wait = 2.5;
        } else {
          // 패배: 무리를 소굴로 돌려보내고 잠시 재조우를 막는다
          g.x = g.hx; g.y = g.hy; g.path = []; g.wait = 2.5;
          this.graceUntil = this.time + 3.5;
          const P = this.player;
          const dx = P.x - g.hx, dy = P.y - g.hy, d = Math.hypot(dx, dy) || 1;
          P.x += (dx / d) * 30; P.y += (dy / d) * 30;
        }
      }
      const P = this.player;
      this.locked = false;
      P.path = []; P.target = null; P.pendingCity = null; P.pendingPack = -1; P.moving = false;
      this.follow = true;
      this.clampCam();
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
      this.baseZoom = Math.max(this.view.w / WORLD_W, this.view.h / WORLD_H);
      if (!this.userZoomed) this.zoomFactor = this.view.w < 900 ? 1.3 : 1.1;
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

      // ── 상단 이동
      P.moving = false;
      let movedDist = 0;
      const jx = (this.joyState.active ? this.joyState.x : 0) + this.keys.x;
      const jy = (this.joyState.active ? this.joyState.y : 0) + this.keys.y;
      const jm = Math.hypot(jx, jy);
      if (jm > 0.14 && !this.locked) {
        // v0.4 가상 조이스틱 / WASD: 도로 경로·목적을 끊고 직접 360° 이동
        // v0.5: 조이스틱 입력은 퀘스트 자동 이동을 즉시 취소한다
        if (P.path.length || P.pendingCity || P.pendingPack >= 0) this.cb.onManual && this.cb.onManual('joy');
        P.path = []; P.target = null; P.pendingCity = null; P.pendingPack = -1;
        this.follow = true;
        const mag = Math.min(1, jm);
        const spd = this.speed * 1.55 * mag;
        const ox = P.x, oy = P.y;
        P.x = Math.max(14, Math.min(WORLD_W - 14, P.x + (jx / jm) * spd * dt));
        P.y = Math.max(22, Math.min(WORLD_H - 10, P.y + (jy / jm) * spd * dt));
        movedDist += Math.hypot(P.x - ox, P.y - oy);
        P.dir = jx >= 0 ? 1 : -1;
        P.phase += spd * dt * 0.085;
        P.moving = true;
      } else if (P.path.length) {
        let step = this.speed * dt;
        while (step > 0 && P.path.length) {
          const wp = P.path[0];
          const dx = wp.x - P.x, dy = wp.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d <= step) { movedDist += d; P.x = wp.x; P.y = wp.y; step -= d; P.path.shift(); }
          else {
            P.x += (dx / d) * step; P.y += (dy / d) * step;
            P.dir = dx >= 0 ? 1 : -1; P.phase += step * 0.085; P.moving = true; movedDist += step; step = 0;
          }
        }
        if (P.moving && P.path[0]) P.dir = (P.path[0].x - P.x) >= 0 ? 1 : -1;
      }
      if (!P.moving) P.phase += dt * 1.5;
      if (!P.path.length) P.target = null;

      // v0.5: 발밑 흙먼지 퍼프 + 이동 거리 콜백
      if (movedDist > 0) {
        this.cb.onMove && this.cb.onMove(movedDist);
        this.dustAcc += movedDist;
        while (this.dustAcc > 20) {
          this.dustAcc -= 20;
          this.emitDust(P.x - P.dir * 4, P.y + 1, -P.dir, 1);
        }
      } else this.dustAcc = 0;
      for (let i = this.dust.length - 1; i >= 0; i--) {
        const d = this.dust[i];
        d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 8 * dt; d.vx *= Math.pow(0.2, dt);
        if (d.life <= 0) this.dust.splice(i, 1);
      }

      // ── 몬스터 무리 배회
      for (const g of this.packs) {
        if (g.downUntil > this.time) { g.path = []; continue; }
        if (g.path.length) {
          let step = g.speed * dt;
          while (step > 0 && g.path.length) {
            const wp = g.path[0];
            const dx = wp.x - g.x, dy = wp.y - g.y;
            const d = Math.hypot(dx, dy);
            if (d <= step) { g.x = wp.x; g.y = wp.y; step -= d; g.path.shift(); }
            else { g.x += (dx / d) * step; g.y += (dy / d) * step; g.dir = dx >= 0 ? 1 : -1; g.phase += step * 0.13; step = 0; }
          }
          if (!g.path.length) g.wait = 1.4 + Math.random() * 2.4;
        } else {
          g.wait -= dt;
          if (g.wait <= 0) {
            const a = Math.random() * Math.PI * 2, rr = Math.random() * g.rad;
            const nx = Math.max(16, Math.min(WORLD_W - 16, g.hx + Math.cos(a) * rr));
            const ny = Math.max(16, Math.min(WORLD_H - 16, g.hy + Math.sin(a) * rr * 0.66));
            g.path = [{ x: nx, y: ny }];
          }
        }
      }

      // ── 카메라 추적
      if (this.follow) {
        const k = 1 - Math.pow(0.001, dt);
        this.cam.x += (P.x - this.cam.x) * k;
        this.cam.y += (P.y - this.cam.y) * k;
        this.clampCam();
      }

      // 구역 이름 변경 알림
      const zone = this.zoneLabel();
      if (zone !== this.lastZone) { this.lastZone = zone; this.cb.onZone && this.cb.onZone(zone); }

      if (this.locked) return;

      // ── 탭한 무리 추격
      if (P.pendingPack >= 0) {
        const g = this.packs[P.pendingPack];
        if (!g || g.downUntil > this.time) { P.pendingPack = -1; }
        else {
          const d = Math.hypot(g.x - P.x, g.y - P.y);
          if (d < 34) { this.triggerEncounter(g); return; }
          P.path = [{ x: g.x, y: g.y }];
        }
      }

      // ── 조우 판정 (부딪힘)
      // v0.5: 퀘스트 자동 이동 중에는 목표 무리(pendingPack)만 조우하고 배회 무리와의 우연한 조우는 건너뛴다
      const questAutoOn = !!(this.cb.autoTravel && this.cb.autoTravel());
      if (this.time > this.graceUntil && !questAutoOn) {
        for (const g of this.packs) {
          if (g.downUntil > this.time) continue;
          if (Math.hypot(g.x - P.x, g.y - P.y) < 26) { this.triggerEncounter(g); return; }
        }
      }

      // ── 도시 도착 판정
      if (P.pendingCity) {
        const c = this.cityById[P.pendingCity];
        if (c && Math.hypot(c.px - P.x, c.py - P.y) < 22) { this.arriveCity(c); return; }
        if (c && !P.path.length && Math.hypot(c.px - P.x, c.py - P.y) < 30) { this.arriveCity(c); return; }
      }
    }

    triggerEncounter(g) {
      this.locked = true;
      this.lastPackIdx = g.idx;
      const P = this.player;
      P.path = []; P.target = null; P.pendingPack = -1; P.pendingCity = null; P.moving = false;
      this.encounterSpot = { x: P.x, y: P.y };
      this.cb.sfx && this.cb.sfx('horn');
      this.cb.onEncounter && this.cb.onEncounter(g.idx);
    }

    emitDust(x, y, dir, scale) {
      const s = scale || 1;
      this.dust.push({
        x, y,
        vx: dir * (8 + Math.random() * 12) * s,
        vy: -(3 + Math.random() * 7) * s,
        r: (2.2 + Math.random() * 2.2) * s,
        life: 0.34 + Math.random() * 0.2, maxLife: 0.54
      });
    }

    zoneLabel() {
      const P = this.player;
      const curId = (this.cb.getCityId && this.cb.getCityId()) || '';
      let c = this.cities[0], dc = Infinity;
      for (const cc of this.cities) {
        const raw = Math.hypot(cc.px - P.x, cc.py - P.y);
        const d = (cc.id === curId && raw < 70) ? raw * 0.35 : raw;
        if (d < dc) { dc = d; c = cc; }
      }
      const dcRaw = Math.hypot(c.px - P.x, c.py - P.y);
      let best = null, bd = Infinity;
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        const d = Math.hypot(g.hx - P.x, g.hy - P.y);
        if (d < g.rad + 46 && d < bd) { bd = d; best = g; }
      }
      if (best && bd < Math.min(dc, dcRaw)) {
        const region = this.nearestCity(best.hx, best.hy).region;
        return `${region} · ${best.zone}`;
      }
      return `${c.region} · ${c.zone}`;
    }

    // ══════════════════════════════════════════════════════════
    //  렌더링
    // ══════════════════════════════════════════════════════════
    render() {
      const ctx = this.ctx;
      const { w, h } = this.view;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#17120c'; ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.cam.x, -this.cam.y);

      if (this.bgLoaded) ctx.drawImage(this.bg, 0, 0, WORLD_W, WORLD_H);
      else { ctx.fillStyle = '#c9b58d'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); }

      this.drawRegions(ctx);
      this.drawRoutes(ctx);
      this.drawPath(ctx);

      // v0.5: 발밑 흙먼지 퍼프
      const softS = (window.MSR_Sprite && window.MSR_Sprite.softShadow) ? window.MSR_Sprite.softShadow : null;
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

      // 몬스터 구성원 (Y 정렬) → 명패 → 도시(항상 이름이 가리지 않게 위에) → 내 상단
      const ents = [];
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        g.members.forEach((m, k) => {
          const o = g.offsets[k] || { x: 0, y: 0 };
          ents.push({
            y: g.y + o.y + 10, kind: 'mob', g, role: m, k,
            x: g.x + o.x + Math.sin(this.time * 1.2 + k) * 2.2,
            yy: g.y + o.y + Math.sin(this.time * 1.6 + k * 1.3) * 1.4
          });
        });
      }
      ents.sort((a, b) => a.y - b.y);
      for (const e of ents) {
        const g = e.g;
        ctx.save();
        ctx.translate(e.x, e.yy + 8);
        const srx = e.role === 'beast' ? 30 : (e.role === 'tiger' ? 23 : (e.role === 'boar' || e.role === 'cavalry' ? 17 : 14));
        const sry = e.role === 'beast' ? 12.5 : (e.role === 'tiger' ? 9.5 : (e.role === 'boar' || e.role === 'cavalry' ? 7 : 6));
        if (softS) softS(ctx, 0, 1.2, srx, sry, 0.5);
        else { ctx.fillStyle = 'rgba(18,12,8,0.36)'; ctx.beginPath(); ctx.ellipse(0, 1, srx * 0.8, sry * 0.9, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.scale(g.dir, 1);
        if (window.MSR_Sprite) {
          ctx.save();
          ctx.scale(0.84, 0.84);
          window.MSR_Sprite.unit(ctx, e.role, { phase: g.phase + e.k * 0.8, moving: g.path.length > 0, attackAnim: 0, time: this.time, variant: e.k % 2 });
          ctx.restore();
        }
        ctx.restore();
      }

      // 무리 명패
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        this.drawPackLabel(ctx, g);
      }

      // 도시 마커 (몬스터·명패 위에 그려 이름이 가리지 않게)
      const curCityId = (this.cb.getCityId && this.cb.getCityId()) || '';
      for (const c of this.cities) this.drawCity(ctx, c, c.id === curCityId);

      this.drawPlayer(ctx);

      ctx.restore();

      this.renderMinimap();
    }

    drawRegions(ctx) {
      const regs = window.MSR_DATA.regions || [];
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 30px ${SERIF}`;
      regs.forEach(r => {
        const x = r.x / 100 * WORLD_W, y = r.y / 100 * WORLD_H;
        ctx.fillStyle = 'rgba(52,36,20,0.34)';
        ctx.fillText(r.name, x + 1.4, y + 1.4);
        ctx.fillStyle = 'rgba(246,236,214,0.85)';
        ctx.fillText(r.name, x, y);
      });
      ctx.restore();
    }

    strokePolyline(ctx, pts) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }

    drawRoutes(ctx) {
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const r of this.routes) {
        if (r.type === 'sea') {
          ctx.setLineDash([9, 8]);
          ctx.lineDashOffset = -this.time * 8;
          ctx.strokeStyle = 'rgba(30,46,54,0.5)'; ctx.lineWidth = 5.2;
          this.strokePolyline(ctx, r.pts);
          ctx.strokeStyle = 'rgba(222,236,232,0.85)'; ctx.lineWidth = 2.2;
          this.strokePolyline(ctx, r.pts);
        } else {
          ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(52,35,18,0.55)'; ctx.lineWidth = 5.6;
          this.strokePolyline(ctx, r.pts);
          ctx.strokeStyle = '#e6cf9a'; ctx.lineWidth = 2.6;
          this.strokePolyline(ctx, r.pts);
          ctx.strokeStyle = 'rgba(110,78,42,0.55)'; ctx.lineWidth = 1.0;
          ctx.setLineDash([5, 7]);
          this.strokePolyline(ctx, r.pts);
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawCity(ctx, c, isCurrent) {
      const hovered = this.hover && this.hover.kind === 'city' && this.hover.id === c.id;
      const pending = this.player.pendingCity === c.id;
      const R = 13.5;

      ctx.save();
      ctx.translate(c.px, c.py);

      // 바닥 그림자 + 선택 링
      ctx.fillStyle = 'rgba(20,14,8,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 4, R + 5, (R + 5) * 0.5, 0, 0, Math.PI * 2); ctx.fill();

      if (hovered || pending) {
        ctx.strokeStyle = pending ? 'rgba(244,208,85,0.95)' : 'rgba(246,236,214,0.9)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash(pending ? [7, 5] : []);
        ctx.lineDashOffset = -this.time * 18;
        ctx.beginPath(); ctx.ellipse(0, 3, R + 9, (R + 9) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (isCurrent) {
        ctx.strokeStyle = 'rgba(155,63,50,0.75)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 3, R + 6, (R + 6) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // 원형 인장 배지
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = isCurrent ? '#9b3f32' : (hovered ? '#f6ecd6' : '#efe1c4');
      ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = isCurrent ? '#f6ebd5' : '#3a2a1a';
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R - 3.2, 0, Math.PI * 2);
      ctx.lineWidth = 1; ctx.strokeStyle = isCurrent ? 'rgba(246,235,213,0.5)' : 'rgba(110,78,42,0.55)';
      ctx.stroke();

      // 인장 글자
      ctx.fillStyle = isCurrent ? '#f6ebd5' : '#3a2a1a';
      ctx.font = `700 14px ${SERIF}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.seal, 0, 1);

      // 이름표
      const lp = CITY_LABEL[c.id] || [0, 26, 'center'];
      const label = c.name;
      ctx.font = `700 12.5px ${FONT}`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 16, bh = 19;
      let lx, ly;
      if (lp[2] === 'left') { lx = lp[0]; ly = lp[1]; ctx.textAlign = 'left'; }
      else if (lp[2] === 'right') { lx = lp[0] - bw; ly = lp[1]; ctx.textAlign = 'left'; }
      else { lx = lp[0] - bw / 2; ly = lp[1] - bh / 2; ctx.textAlign = 'left'; }
      roundRect(ctx, lx, ly, bw, bh, 4);
      ctx.fillStyle = isCurrent ? 'rgba(84,30,22,0.94)' : 'rgba(30,21,14,0.9)'; ctx.fill();
      ctx.strokeStyle = isCurrent ? '#e2b566' : '#a07a44'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = isCurrent ? '#fbe9c8' : '#ecd9b4';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + bw / 2, ly + bh / 2 + 0.6);

      // 호버 시 도시 요약
      if (hovered) {
        const d = c.def;
        const sp = (d.specialty || []).map(id => (window.MSR_DATA.goods.find(g => g.id === id) || {}).name || id);
        const text = `${d.tag} · 특산 ${sp.join('·')}`;
        ctx.font = `600 11px ${FONT}`;
        const w2 = ctx.measureText(text).width + 16;
        const bx = Math.max(-w2 / 2, -c.px + 6) - 0; // 클램프는 화면 밖이라 생략
        const by = -R - 30;
        roundRect(ctx, bx, by, w2, 20, 4);
        ctx.fillStyle = 'rgba(246,236,214,0.97)'; ctx.fill();
        ctx.strokeStyle = '#6e4e2a'; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.fillStyle = '#33241a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, bx + w2 / 2, by + 10.5);
      }
      ctx.restore();
    }

    drawPackLabel(ctx, g) {
      const hovered = (this.hover && this.hover.kind === 'pack' && this.hover.index === g.idx) || this.player.pendingPack === g.idx;
      const label = g.name;
      const lvText = `Lv.${g.lv}`;
      const side = g.def.labelSide || 'top';
      ctx.save();
      ctx.font = `700 11.5px ${FONT}`;
      const tw = ctx.measureText(label).width;
      ctx.font = `700 10px ${FONT}`;
      const lw = ctx.measureText(lvText).width;
      const bw = 14 + tw + 7 + lw + 7;
      const bh = 18;
      let x0, y0;
      if (side === 'left') {
        x0 = g.x - bw - 26;
        y0 = g.y - 24 + Math.sin(this.time * 2 + g.idx) * 1.4;
      } else if (side === 'right') {
        x0 = g.x + 26;
        y0 = g.y - 34 + Math.sin(this.time * 2 + g.idx) * 1.4;
      } else if (side === 'bottom') {
        x0 = g.x - bw / 2;
        y0 = g.y + 12 + Math.sin(this.time * 2 + g.idx) * 1.4;
      } else {
        x0 = g.x - bw / 2;
        y0 = g.y - 56 + Math.sin(this.time * 2 + g.idx) * 1.4;
      }

      roundRect(ctx, x0, y0, bw, bh, 5);
      ctx.fillStyle = hovered ? 'rgba(92,30,22,0.95)' : 'rgba(34,21,15,0.9)'; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = hovered ? '#f4705c' : '#b8523f'; ctx.stroke();
      // 꼬리 (무리 쪽을 가리킴)
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(x0 + bw - 0.5, y0 + bh / 2 - 5); ctx.lineTo(x0 + bw + 7, y0 + bh / 2); ctx.lineTo(x0 + bw - 0.5, y0 + bh / 2 + 5);
      } else if (side === 'right') {
        ctx.moveTo(x0 + 0.5, y0 + bh / 2 - 5); ctx.lineTo(x0 - 7, y0 + bh / 2); ctx.lineTo(x0 + 0.5, y0 + bh / 2 + 5);
      } else if (side === 'bottom') {
        ctx.moveTo(g.x - 5, y0 + 0.5); ctx.lineTo(g.x, y0 - 6); ctx.lineTo(g.x + 5, y0 + 0.5);
      } else {
        ctx.moveTo(g.x - 5, y0 + bh - 0.5); ctx.lineTo(g.x, y0 + bh + 6); ctx.lineTo(g.x + 5, y0 + bh - 0.5);
      }
      ctx.closePath();
      ctx.fillStyle = hovered ? 'rgba(92,30,22,0.95)' : 'rgba(34,21,15,0.9)'; ctx.fill();
      ctx.strokeStyle = hovered ? '#f4705c' : '#b8523f'; ctx.lineWidth = 1.1; ctx.stroke();
      // 붉은 점
      ctx.fillStyle = '#e05446'; ctx.beginPath(); ctx.arc(x0 + 8, y0 + bh / 2, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7e6cf'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillText(label, x0 + 14, y0 + bh / 2 + 0.5);
      ctx.fillStyle = '#f0b28e'; ctx.font = `700 10px ${FONT}`;
      ctx.fillText(lvText, x0 + 14 + tw + 6, y0 + bh / 2 + 0.5);

      if (hovered) {
        const sub = `${g.foe} · ${(g.def.enemies || []).length}기 · 보상 ${Math.round(g.def.reward).toLocaleString('ko-KR')}냥`;
        ctx.font = `600 10.5px ${FONT}`;
        const sw = ctx.measureText(sub).width + 14;
        const sx = Math.max(8, Math.min(WORLD_W - sw - 8, g.x - sw / 2));
        roundRect(ctx, sx, y0 - 22, sw, 18, 4);
        ctx.fillStyle = 'rgba(246,236,214,0.97)'; ctx.fill();
        ctx.strokeStyle = '#6e4e2a'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sub, sx + sw / 2, y0 - 12.6);
      }
      ctx.restore();
    }

    drawPath(ctx) {
      const P = this.player;
      if (!P.path.length || !P.target) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(104,238,132,0.95)';
      ctx.lineWidth = 2.3;
      ctx.setLineDash([8, 7]);
      ctx.lineDashOffset = -this.time * 28;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(P.x, P.y - 1);
      for (const wp of P.path) ctx.lineTo(wp.x, wp.y - 1);
      ctx.stroke();
      ctx.setLineDash([]);
      // 목적지 점
      const tgt = P.target;
      const pulse = 1 + Math.sin(this.time * 4) * 0.18;
      ctx.strokeStyle = 'rgba(104,238,132,0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 9 * pulse, 5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(104,238,132,0.35)';
      ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 5 * pulse, 2.8 * pulse, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    drawPlayer(ctx) {
      const P = this.player;
      ctx.save();
      ctx.translate(P.x, P.y);
      const bob = P.moving ? Math.abs(Math.sin(P.phase)) * 1.5 : Math.sin(P.phase * 0.8) * 0.5;
      const sh = 1 - bob * 0.035;
      // v0.5: 부드러운 타원형 접지 그림자
      if (window.MSR_Sprite && window.MSR_Sprite.softShadow) window.MSR_Sprite.softShadow(ctx, 0, 1.4, 22 * sh, 9.4 * sh, 0.58);
      else { ctx.fillStyle = 'rgba(18,12,7,0.42)'; ctx.beginPath(); ctx.ellipse(0, 1.2, 12, 4.8, 0, 0, Math.PI * 2); ctx.fill(); }
      // 발밑 초록 링
      ctx.strokeStyle = 'rgba(104,238,132,0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(104,238,132,0.3)'; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.translate(0, -bob);
      ctx.scale(P.dir, 1);
      // v0.5: 걷기 보폭 기울임 (4프레임 걷기 시트와 함께)
      if (P.moving) ctx.rotate(Math.sin(P.phase) * 0.055);
      if (window.MSR_Sprite) {
        ctx.save();
        ctx.scale(0.92, 0.92);
        window.MSR_Sprite.merchant(ctx, { phase: P.phase, moving: P.moving, time: this.time });
        ctx.restore();
      }
      ctx.restore();

      // v0.5: 퀘스트 목표 가이드 마커
      if (this.guide) {
        const gx = this.guide.x, gy = this.guide.y;
        const pu = 0.5 + 0.5 * Math.sin(this.time * 4.4);
        ctx.save();
        ctx.strokeStyle = `rgba(246,208,110,${(0.55 + 0.4 * pu).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(gx, gy, 16 + pu * 6, 7.4 + pu * 2.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(246,208,110,${(0.16 + 0.18 * pu).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(gx, gy, 14 + pu * 6, 6.4 + pu * 2.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.font = "700 12px 'Pretendard', sans-serif";
        const tw = ctx.measureText(this.guide.label).width + 20;
        const ay = gy - 34 - pu * 4;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(gx - tw / 2, ay - 19, tw, 20, 5); else ctx.rect(gx - tw / 2, ay - 19, tw, 20);
        ctx.fillStyle = 'rgba(46,27,12,0.92)'; ctx.fill(); ctx.strokeStyle = '#f6d06e'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = '#fbe9c0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.guide.label, gx, ay - 8.5);
        ctx.restore();
      }
    }

    renderMinimap() {
      const m = this.mctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mw = this.mini.width / dpr, mh = this.mini.height / dpr;
      if (mw <= 0 || mh <= 0) return;
      m.clearRect(0, 0, mw, mh);
      // 16:9 월드 전체를 미니맵에 맞춘다 (cover)
      const sc = Math.max(mw / WORLD_W, mh / WORLD_H);
      const ox = (mw - WORLD_W * sc) / 2, oy = (mh - WORLD_H * sc) / 2;
      const map = (x, y) => ({ x: ox + x * sc, y: oy + y * sc });

      if (this.bgLoaded) {
        m.drawImage(this.bg, 0, 0, WORLD_W, WORLD_H, ox, oy, WORLD_W * sc, WORLD_H * sc);
        m.fillStyle = 'rgba(16,11,7,0.22)'; m.fillRect(0, 0, mw, mh);
      } else { m.fillStyle = '#2c2517'; m.fillRect(0, 0, mw, mh); }

      // 도로
      m.strokeStyle = 'rgba(230,207,154,0.55)'; m.lineWidth = 1;
      for (const r of this.routes) {
        m.beginPath();
        const p0 = map(r.pts[0].x, r.pts[0].y); m.moveTo(p0.x, p0.y);
        for (let i = 1; i < r.pts.length; i++) { const p = map(r.pts[i].x, r.pts[i].y); m.lineTo(p.x, p.y); }
        if (r.type === 'sea') m.setLineDash([2, 2]); else m.setLineDash([]);
        m.stroke();
      }
      m.setLineDash([]);

      // 도시 (노랑 / 현재 도시는 주황)
      const curCityId = (this.cb.getCityId && this.cb.getCityId()) || '';
      for (const c of this.cities) {
        const p = map(c.px, c.py);
        m.fillStyle = c.id === curCityId ? '#f08a4b' : '#f4cf55';
        m.strokeStyle = 'rgba(30,20,8,0.85)'; m.lineWidth = 1;
        m.beginPath(); m.arc(p.x, p.y, Math.max(2.4, mw * 0.022), 0, Math.PI * 2); m.fill(); m.stroke();
      }
      // 몬스터 무리 (빨강)
      for (const g of this.packs) {
        if (g.downUntil > this.time) continue;
        const p = map(g.x, g.y);
        m.fillStyle = '#e05446'; m.strokeStyle = 'rgba(40,10,6,0.8)'; m.lineWidth = 1;
        m.beginPath(); m.arc(p.x, p.y, Math.max(2.2, mw * 0.02), 0, Math.PI * 2); m.fill(); m.stroke();
      }
      // 현재 시야 사각형
      const halfW = this.view.w / (2 * this.zoom), halfH = this.view.h / (2 * this.zoom);
      const tl = map(this.cam.x - halfW, this.cam.y - halfH);
      m.strokeStyle = 'rgba(246,236,214,0.7)'; m.lineWidth = 1;
      m.strokeRect(Math.max(0, tl.x), Math.max(0, tl.y), Math.min(mw, halfW * 2 * sc), Math.min(mh, halfH * 2 * sc));

      // 내 상단 (초록)
      const pp = map(this.player.x, this.player.y);
      const px = Math.max(3, Math.min(mw - 3, pp.x)), py = Math.max(3, Math.min(mh - 3, pp.y));
      // v0.5: 퀘스트 목표 금빛 링
      if (this.guide) {
        const gp = map(this.guide.x, this.guide.y);
        m.strokeStyle = '#f6d06e'; m.lineWidth = 1.6;
        m.beginPath(); m.arc(gp.x, gp.y, Math.max(3.4, mw * 0.032), 0, Math.PI * 2); m.stroke();
      }
      m.fillStyle = '#74ff8c'; m.strokeStyle = '#0f2a15'; m.lineWidth = 1.4;
      m.beginPath(); m.arc(px, py, Math.max(3, mw * 0.03), 0, Math.PI * 2); m.fill(); m.stroke();
    }
  }

  window.MSR_FieldEngine = FieldEngine;
})();
