// 『만상록(萬商錄)』 v0.2 사냥터 필드 (field.js)
// 성문 밖 → 2D 쿼터뷰 들판(한양 외곽 · 죽령 고개 · 대관령) · 자유 이동(탭 이동)
// 배회하는 몬스터 무리(산적 무리 / 멧돼지·늑대 떼 / 흑곰·정예 산적)를 탭하거나 부딪히면
// 초광각 12인 RTS 전투(battle.js)로 전환된다. 우상단 미니맵에 아군(초록)·무리(빨강)·성문(노랑).

(function () {
  const WORLD_W = 1344;
  const WORLD_H = 756;
  const CELL = 28;

  // 들판 통행 불가 영역 (% → px): 강·밭·담장·소나무 숲
  const FIELD_BLOCKS_PCT = [
    [0, 0, 100, 18],     // 북쪽 강·논밭 띠
    [0, 22, 30, 47],     // 농가 + 밭 + 돌담
    [0, 47, 19, 64],     // 남서쪽 밭·돌담
    [44, 82, 68, 100],   // 남쪽 돌담
    [80, 44, 100, 82],   // 동쪽 소나무 숲
    [71, 56, 80, 74]     // 동쪽 돌담
  ];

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
      this.bg.src = 'assets/battlefield_bg.jpg';

      this.active = false;
      this.locked = false; // 전투 전환 중 중복 조우 방지
      this.time = 0;
      this.lastTs = 0;
      this.rafId = null;
      this.hoverGroup = -1;

      const D = window.MSR_DATA;
      const blocksPx = FIELD_BLOCKS_PCT.map(b => [b[0] / 100 * WORLD_W, b[1] / 100 * WORLD_H, b[2] / 100 * WORLD_W, b[3] / 100 * WORLD_H]);
      this.nav = new window.MSR_Nav(WORLD_W, WORLD_H, CELL, blocksPx);

      // 성문(마을로 돌아가는 길)
      this.gate = { x: 0.36 * WORLD_W, y: 0.86 * WORLD_H };
      this.gate.px = this.gate.x;
      this.gate.py = this.gate.y - 52;

      this.groups = D.fieldGroups.map((g, gi) => ({
        stageIdx: g.stageIdx, name: g.name, members: g.members,
        cx: g.x * WORLD_W, cy: g.y * WORLD_H, rad: g.r * WORLD_W,
        x: g.x * WORLD_W, y: g.y * WORLD_H,
        dir: gi % 2 ? 1 : -1, phase: gi * 1.7,
        path: [], wait: 0.4 + gi * 0.8, speed: 24,
        offsets: g.members.map((_, i) => {
          const a = (i / g.members.length) * Math.PI * 2 + gi * 0.7;
          const rr = 17 + (i % 2) * 16;
          return { x: Math.cos(a) * rr * 1.3, y: Math.sin(a) * rr * 0.62 };
        })
      }));

      this.player = { x: D.fieldStart.x * WORLD_W, y: D.fieldStart.y * WORLD_H, dir: 1, phase: 0, moving: false, path: [], target: null, pendingGroup: -1 };
      this.speed = 170;
      this.view = { scale: 1, ox: 0, oy: 0, w: 800, h: 500 };

      this.bindEvents();
      this.resize();
    }

    bindEvents() {
      const toWorld = (e) => {
        const r = this.canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) - this.view.ox) / this.view.scale,
          y: ((e.clientY - r.top) - this.view.oy) / this.view.scale
        };
      };

      this.canvas.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const p = toWorld(e);
        this.hoverGroup = this.groupAt(p.x, p.y);
        this.canvas.style.cursor = this.hoverGroup >= 0 ? 'pointer' : 'default';
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.active || this.locked) return;
        const p = toWorld(e);
        // 성문 표지
        if (Math.abs(p.x - this.gate.px) < 52 && Math.abs(p.y - this.gate.py) < 20) {
          this.walkToGate();
          return;
        }
        const gi = this.groupAt(p.x, p.y);
        if (gi >= 0) {
          this.player.pendingGroup = gi;
          const g = this.groups[gi];
          this.player.path = this.nav.findPath(this.player.x, this.player.y, g.x, g.y);
          this.player.target = { x: g.x, y: g.y };
          this.cb.sfx && this.cb.sfx('click');
          return;
        }
        const dest = this.nav.nearestFree(Math.max(20, Math.min(WORLD_W - 20, p.x)), Math.max(30, Math.min(WORLD_H - 14, p.y)), 10);
        if (!dest) return;
        this.player.path = this.nav.findPath(this.player.x, this.player.y, dest.x, dest.y);
        this.player.target = this.player.path.length ? this.player.path[this.player.path.length - 1] : null;
        this.player.pendingGroup = -1;
        if (this.player.path.length) this.cb.sfx && this.cb.sfx('step');
      });
    }

    groupAt(x, y) {
      for (let i = 0; i < this.groups.length; i++) {
        const g = this.groups[i];
        if (Math.hypot(x - g.x, y - (g.y - 14)) < 52) return i;
        for (let k = 0; k < g.offsets.length; k++) {
          if (Math.hypot(x - (g.x + g.offsets[k].x), y - (g.y + g.offsets[k].y - 8)) < 18) return i;
        }
      }
      return -1;
    }

    walkToGate() {
      this.player.pendingGroup = -1;
      this.player.path = this.nav.findPath(this.player.x, this.player.y, this.gate.x, this.gate.y);
      this.player.target = this.player.path.length ? this.player.path[this.player.path.length - 1] : null;
    }

    respawn() {
      const D = window.MSR_DATA;
      this.locked = false;
      this.player.x = D.fieldStart.x * WORLD_W; this.player.y = D.fieldStart.y * WORLD_H;
      this.player.path = []; this.player.target = null; this.player.pendingGroup = -1; this.player.moving = false;
      this.groups.forEach((g, gi) => {
        g.x = g.cx + (Math.random() - 0.5) * g.rad * 0.7;
        g.y = g.cy + (Math.random() - 0.5) * g.rad * 0.5;
        const free = this.nav.nearestFree(g.x, g.y, 6);
        if (free) { g.x = free.x; g.y = free.y; }
        g.path = []; g.wait = 0.8 + gi * 0.5;
      });
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.view.w = Math.max(240, rect.width);
      this.view.h = Math.max(160, rect.height);
      this.canvas.width = Math.round(this.view.w * dpr);
      this.canvas.height = Math.round(this.view.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.view.scale = Math.max(this.view.w / WORLD_W, this.view.h / WORLD_H);
      this.view.ox = (this.view.w - WORLD_W * this.view.scale) / 2;
      this.view.oy = (this.view.h - WORLD_H * this.view.scale) / 2;

      const mrect = this.mini.parentElement ? this.mini.parentElement.getBoundingClientRect() : { width: 0, height: 0 };
      if (mrect.width > 0 && mrect.height > 0) {
        this.mini.width = Math.round(mrect.width * dpr);
        this.mini.height = Math.round(mrect.height * dpr);
        this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    setActive(on) {
      this.active = !!on;
      if (on) { this.resize(); this.lastTs = performance.now(); }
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

    update(dt) {
      this.time += dt;
      const P = this.player;

      // ── 플레이어 이동
      P.moving = false;
      if (P.path.length) {
        let step = this.speed * dt;
        while (step > 0 && P.path.length) {
          const wp = P.path[0];
          const dx = wp.x - P.x, dy = wp.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d <= step) { P.x = wp.x; P.y = wp.y; step -= d; P.path.shift(); }
          else { P.x += (dx / d) * step; P.y += (dy / d) * step; P.dir = dx >= 0 ? 1 : -1; P.phase += step * 0.075; P.moving = true; step = 0; }
        }
        if (P.moving && P.path[0]) P.dir = (P.path[0].x - P.x) >= 0 ? 1 : -1;
      }
      if (!P.moving) P.phase += dt * 1.6;
      if (!P.path.length) P.target = null;

      // ── 몬스터 무리 배회
      for (const g of this.groups) {
        if (g.path.length) {
          let step = g.speed * dt;
          while (step > 0 && g.path.length) {
            const wp = g.path[0];
            const dx = wp.x - g.x, dy = wp.y - g.y;
            const d = Math.hypot(dx, dy);
            if (d <= step) { g.x = wp.x; g.y = wp.y; step -= d; g.path.shift(); }
            else { g.x += (dx / d) * step; g.y += (dy / d) * step; g.dir = dx >= 0 ? 1 : -1; g.phase += step * 0.11; step = 0; }
          }
          if (!g.path.length) g.wait = 1.2 + Math.random() * 2.6;
        } else {
          g.wait -= dt;
          if (g.wait <= 0) {
            const a = Math.random() * Math.PI * 2, rr = Math.random() * g.rad;
            const dest = this.nav.nearestFree(g.cx + Math.cos(a) * rr, g.cy + Math.sin(a) * rr * 0.62, 5);
            if (dest) { g.path = this.nav.findPath(g.x, g.y, dest.x, dest.y); if (!g.path.length) g.wait = 1.0; }
            else g.wait = 1.0;
          }
        }
      }

      if (this.locked) return;

      // ── 조우 판정: 탭한 무리 추격 / 부딪힘
      if (P.pendingGroup >= 0) {
        const g = this.groups[P.pendingGroup];
        const d = Math.hypot(g.x - P.x, g.y - P.y);
        if (d < 48) { this.triggerEncounter(g); return; }
        // 무리가 움직이면 경로 갱신
        if (!P.path.length || !P.target || Math.hypot(P.target.x - g.x, P.target.y - g.y) > 26) {
          P.path = this.nav.findPath(P.x, P.y, g.x, g.y);
          P.target = { x: g.x, y: g.y };
        }
      } else {
        for (const g of this.groups) {
          if (Math.hypot(g.x - P.x, g.y - P.y) < 42) { this.triggerEncounter(g); return; }
        }
      }

      // ── 성문 도착 → 마을로
      if (P.pendingGroup < 0 && !P.path.length && Math.hypot(this.gate.x - P.x, this.gate.y - P.y) < 30) {
        this.locked = true;
        this.cb.onTown && this.cb.onTown();
      }
    }

    triggerEncounter(g) {
      this.locked = true;
      this.player.path = [];
      this.player.pendingGroup = -1;
      this.cb.sfx && this.cb.sfx('horn');
      this.cb.onEncounter && this.cb.onEncounter(g.stageIdx, g.name);
    }

    render() {
      const ctx = this.ctx;
      const { w, h, scale, ox, oy } = this.view;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#19130d'; ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      if (this.bgLoaded) ctx.drawImage(this.bg, 0, 0, WORLD_W, WORLD_H);
      else { ctx.fillStyle = '#5c5439'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); }

      // 비네트
      const vig = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.26, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.75);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(22,15,8,0.32)');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      const P = this.player;

      // 경로 점선 + 목적지 점
      if (P.path.length && P.target) {
        ctx.save();
        ctx.strokeStyle = 'rgba(108,240,136,0.95)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 7]);
        ctx.lineDashOffset = -this.time * 26;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(P.x, P.y - 1);
        for (const wp of P.path) ctx.lineTo(wp.x, wp.y - 1);
        ctx.stroke();
        ctx.restore();
      }
      // 탭한 무리 조준 링
      if (P.pendingGroup >= 0) {
        const g = this.groups[P.pendingGroup];
        ctx.save();
        ctx.strokeStyle = 'rgba(104,232,250,0.9)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 7]);
        ctx.lineDashOffset = this.time * 26;
        ctx.beginPath(); ctx.ellipse(g.x, g.y + 4, 58, 30, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Y 정렬 엔티티
      const ents = [];
      this.groups.forEach((g, gi) => {
        g.members.forEach((m, mi) => {
          const off = g.offsets[mi];
          ents.push({
            y: g.y + off.y + 8, kind: 'mob', gi, mi, role: m,
            x: g.x + off.x + Math.sin(this.time * 1.3 + mi) * 2.5,
            yy: g.y + off.y + Math.sin(this.time * 1.7 + mi * 1.3) * 1.5
          });
        });
      });
      ents.push({ y: P.y, kind: 'player' });
      ents.push({ y: this.gate.y, kind: 'gate' });
      ents.sort((a, b) => a.y - b.y);

      for (const e of ents) {
        if (e.kind === 'mob') {
          const g = this.groups[e.gi];
          ctx.save();
          ctx.translate(e.x, e.yy + 8);
          // 접촉 그림자
          ctx.fillStyle = 'rgba(18,12,8,0.4)';
          ctx.beginPath(); ctx.ellipse(0, 1, e.role === 'bear' ? 18 : 11, e.role === 'bear' ? 8 : 4.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.scale(g.dir, 1);
          if (window.MSR_Sprite) {
            ctx.save();
            ctx.scale(0.95, 0.95);
            window.MSR_Sprite.unit(ctx, e.role, { phase: g.phase + e.mi * 0.8, moving: g.path.length > 0, attackAnim: 0, time: this.time, variant: e.mi % 2 });
            ctx.restore();
          }
          ctx.restore();
        } else if (e.kind === 'player') {
          ctx.save();
          ctx.translate(P.x, P.y);
          ctx.strokeStyle = 'rgba(104,238,132,0.95)'; ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(104,238,132,0.32)'; ctx.lineWidth = 4.4;
          ctx.beginPath(); ctx.ellipse(0, 1.5, 15, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(18,12,7,0.42)';
          ctx.beginPath(); ctx.ellipse(0, 1.2, 12, 4.8, 0, 0, Math.PI * 2); ctx.fill();
          const bob = P.moving ? Math.abs(Math.sin(P.phase)) * 1.6 : Math.sin(P.phase * 0.8) * 0.5;
          ctx.translate(0, -bob);
          ctx.scale(P.dir, 1);
          if (window.MSR_Sprite) window.MSR_Sprite.merchant(ctx, { phase: P.phase, moving: P.moving, time: this.time });
          ctx.restore();
        } else if (e.kind === 'gate') {
          // 성문 표지 (돌기둥 + 명패)
          const gx = this.gate.x, gy = this.gate.y;
          ctx.save();
          ctx.fillStyle = 'rgba(18,12,7,0.4)';
          ctx.beginPath(); ctx.ellipse(gx, gy + 2, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
          // 작은 이정표 기둥
          ctx.fillStyle = '#6a4c2e'; ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.rect(gx - 3, gy - 44, 6, 46); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#d9c8a2'; ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(gx - 30, gy - 58); ctx.lineTo(gx + 22, gy - 58); ctx.lineTo(gx + 34, gy - 50); ctx.lineTo(gx + 22, gy - 42); ctx.lineTo(gx - 30, gy - 42); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#3a2616'; ctx.font = "700 13px 'Pretendard', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('한양 성문', gx + 1, gy - 50);
          ctx.restore();
        }
      }

      // 무리 명패
      this.groups.forEach((g) => {
        const stage = window.MSR_DATA.stages[g.stageIdx];
        const label = `${g.name} · ${stage.enemies.length}기`;
        ctx.save();
        ctx.font = "700 13px 'Pretendard', sans-serif";
        const tw = ctx.measureText(label).width;
        const bw = tw + 26, bh = 24;
        const x0 = g.x - bw / 2, y0 = g.y - 78 + Math.sin(this.time * 2 + g.stageIdx) * 1.4;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x0, y0, bw, bh, 6); else ctx.rect(x0, y0, bw, bh);
        ctx.fillStyle = this.hoverGroup === g.stageIdx || P.pendingGroup === g.stageIdx ? 'rgba(74,26,20,0.94)' : 'rgba(38,22,16,0.88)';
        ctx.fill();
        ctx.strokeStyle = P.pendingGroup === g.stageIdx ? '#f4705c' : '#b8523f';
        ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(g.x - 5, y0 + bh - 1); ctx.lineTo(g.x, y0 + bh + 6); ctx.lineTo(g.x + 5, y0 + bh - 1); ctx.closePath();
        ctx.fillStyle = 'rgba(38,22,16,0.88)'; ctx.fill(); ctx.strokeStyle = '#b8523f'; ctx.lineWidth = 1.2; ctx.stroke();
        // 붉은 점
        ctx.fillStyle = '#e05446'; ctx.beginPath(); ctx.arc(x0 + 11, y0 + 12, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f7e6cf'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(label, x0 + 19, y0 + 12.5);
        // 등급 표시(막)
        ctx.font = "700 10.5px 'Pretendard', sans-serif";
        const sub = stage.subtitle;
        ctx.fillStyle = '#d8a48c'; ctx.textAlign = 'center';
        ctx.fillText(sub, g.x, y0 - 6);
        ctx.restore();
      });

      ctx.restore();
      this.renderMinimap();
    }

    renderMinimap() {
      const m = this.mctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mw = this.mini.width / dpr, mh = this.mini.height / dpr;
      if (mw <= 0 || mh <= 0) return;
      m.clearRect(0, 0, mw, mh);
      const side = WORLD_H;
      const sx0 = (WORLD_W - side) / 2;
      if (this.bgLoaded) {
        m.drawImage(this.bg, sx0, 0, side, side, 0, 0, mw, mh);
        m.fillStyle = 'rgba(18,12,8,0.32)'; m.fillRect(0, 0, mw, mh);
      } else { m.fillStyle = '#2c2a1a'; m.fillRect(0, 0, mw, mh); }
      const toMini = (x, y) => ({ x: ((x - sx0) / side) * mw, y: (y / side) * mh });

      // 성문(노랑)
      const gp = toMini(this.gate.x, this.gate.y);
      m.fillStyle = '#f4cf55'; m.strokeStyle = 'rgba(30,20,8,0.8)'; m.lineWidth = 1;
      m.beginPath(); m.arc(gp.x, gp.y, Math.max(2.4, mw * 0.026), 0, Math.PI * 2); m.fill(); m.stroke();

      // 몬스터 무리(빨강)
      for (const g of this.groups) {
        const p = toMini(g.x, g.y);
        if (p.x < -4 || p.x > mw + 4) continue;
        m.fillStyle = '#e05446'; m.strokeStyle = 'rgba(40,10,6,0.8)'; m.lineWidth = 1;
        m.beginPath(); m.arc(p.x, p.y, Math.max(2.8, mw * 0.032), 0, Math.PI * 2); m.fill(); m.stroke();
      }
      // 플레이어(초록)
      const pp = toMini(this.player.x, this.player.y);
      const px = Math.max(3, Math.min(mw - 3, pp.x)), py = Math.max(3, Math.min(mh - 3, pp.y));
      m.fillStyle = '#74ff8c'; m.strokeStyle = '#0f2a15'; m.lineWidth = 1.4;
      m.beginPath(); m.arc(px, py, Math.max(3.4, mw * 0.036), 0, Math.PI * 2); m.fill(); m.stroke();
    }
  }

  window.MSR_FieldEngine = FieldEngine;
})();
