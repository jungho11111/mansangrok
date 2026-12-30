// 『만상록(萬商錄)』 2.5D 쿼터뷰 실시간 RTS 전투 엔진
// 상태 머신: idle / move / attack / hit / die
// 향후 spriteUrl이 지정되면 단일/시트 스프라이트로 즉시 교체 가능하도록 렌더러 분리

(function () {
  const WORLD_W = 1000;
  const WORLD_H = 562;

  class BattleEngine {
    constructor(canvas, minimapCanvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.mini = minimapCanvas;
      this.mctx = minimapCanvas.getContext('2d');
      this.cb = callbacks || {};

      this.bgImg = new Image();
      this.bgLoaded = false;
      this.bgImg.onload = () => { this.bgLoaded = true; };
      this.bgImg.src = 'assets/battlefield_bg.jpg';

      this.units = [];
      this.projectiles = [];
      this.particles = [];
      this.floats = [];
      this.rings = [];
      this.zones = [];

      this.stageIdx = 0;
      this.running = true;
      this.outcome = null; // 'win' | 'lose' | null
      this.speed = 1;
      this.auto = true;
      this.orderMode = 'attack'; // move | attack | hold | retreat
      this.selectedIds = new Set(['hero']);
      this.aimSkill = null; // 'barrage' | 'heal' | null
      this.pointerWorld = { x: WORLD_W * 0.65, y: WORLD_H * 0.42 };

      this.buffAtkTimer = 0;
      this.buffDefTimer = 0;
      this.skillCd = { barrage: 0, rally: 0, heal: 0, guard: 0 };
      this.skillMaxCd = { barrage: 9, rally: 14, heal: 12, guard: 13 };

      this.shake = 0;
      this.time = 0;
      this.lastTs = 0;
      this.hudAccum = 0;
      this.rafId = null;

      // View transform (world -> canvas CSS pixels)
      this.view = { scale: 1, ox: 0, oy: 0, w: 360, h: 240 };

      // Ambient wind dust motes
      this.motes = Array.from({ length: 18 }, () => ({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 1 + Math.random() * 1.6,
        vx: 8 + Math.random() * 12,
        vy: -2 + Math.random() * 4,
        a: 0.14 + Math.random() * 0.18
      }));

      this.spriteCache = {};
      this.bindEvents();
      this.resize();
    }

    getUpgradeMultipliers() {
      const up = (this.cb.getUpgrades && this.cb.getUpgrades()) || {};
      return {
        atk: up.atk_up ? 1.15 : 1.0,
        hp: up.hp_up ? 1.18 : 1.0,
        cannon: up.cannon_up ? 1.25 : 1.0
      };
    }

    loadStage(stageIdx) {
      this.stageIdx = Math.max(0, Math.min(window.MSR_DATA.stages.length - 1, stageIdx));
      const stage = window.MSR_DATA.stages[this.stageIdx];
      const mult = this.getUpgradeMultipliers();

      this.units = [];
      this.projectiles = [];
      this.particles = [];
      this.floats = [];
      this.rings = [];
      this.zones = [];
      this.outcome = null;
      this.aimSkill = null;
      this.buffAtkTimer = 0;
      this.buffDefTimer = 0;
      this.skillCd = { barrage: 0, rally: 0, heal: 0, guard: 0 };

      // 아군 12기 생성
      window.MSR_DATA.initialSquad.forEach((def, idx) => {
        const u = this.makeUnit(def, 'ally', mult, idx);
        this.units.push(u);
      });

      // 적군 생성
      stage.enemies.forEach((def, idx) => {
        const u = this.makeUnit({
          ...def,
          id: `enemy_${idx}`,
          maxMp: 0,
          kind: 'melee',
          spriteUrl: null
        }, 'enemy', { atk: 1, hp: 1, cannon: 1 }, idx);
        this.units.push(u);
      });

      this.selectedIds = new Set(['hero']);
      this.running = true;
      this.emitState();
    }

    makeUnit(def, team, mult, idx) {
      const maxHp = Math.round(def.maxHp * (team === 'ally' ? mult.hp : 1));
      const atk = Math.round(def.atk * (team === 'ally' ? mult.atk * (def.role === 'cannon' ? mult.cannon : 1) : 1));
      const u = {
        id: def.id,
        team,
        role: def.role,
        name: def.name,
        label: def.label || def.name,
        kind: def.kind || 'melee',
        x: def.x * WORLD_W,
        y: def.y * WORLD_H,
        homeX: def.x * WORLD_W,
        homeY: def.y * WORLD_H,
        hp: maxHp,
        maxHp,
        mp: def.maxMp || 0,
        maxMp: def.maxMp || 0,
        atk,
        def: def.def || 4,
        range: def.range || 40,
        speed: def.speed || 50,
        atkCd: def.cooldown || 1.1,
        cdTimer: Math.random() * 0.4,
        dir: team === 'ally' ? 1 : -1,
        state: 'idle', // idle | move | attack | hit | die
        animPhase: idx * 0.7,
        attackAnim: 0,
        hitFlash: 0,
        dieFade: 1,
        targetId: null,
        moveDest: null,
        lungeX: 0,
        lungeY: 0,
        spriteUrl: def.spriteUrl || null
      };
      if (u.spriteUrl && !this.spriteCache[u.spriteUrl]) {
        const img = new Image();
        img.src = u.spriteUrl;
        this.spriteCache[u.spriteUrl] = img;
      }
      return u;
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.view.w = Math.max(240, rect.width);
      this.view.h = Math.max(180, rect.height);
      this.canvas.width = Math.round(this.view.w * dpr);
      this.canvas.height = Math.round(this.view.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Cover scale so terrain fills edge to edge
      const sx = this.view.w / WORLD_W;
      const sy = this.view.h / WORLD_H;
      this.view.scale = Math.max(sx, sy);
      this.view.ox = (this.view.w - WORLD_W * this.view.scale) / 2;
      this.view.oy = (this.view.h - WORLD_H * this.view.scale) / 2;

      // Minimap sizing
      const mrect = this.mini.parentElement.getBoundingClientRect();
      if (mrect.width > 0 && mrect.height > 0) {
        this.mini.width = Math.round(mrect.width * dpr);
        this.mini.height = Math.round(mrect.height * dpr);
        this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    screenToWorld(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect();
      const sx = clientX - r.left;
      const sy = clientY - r.top;
      return {
        x: Math.max(24, Math.min(WORLD_W - 24, (sx - this.view.ox) / this.view.scale)),
        y: Math.max(48, Math.min(WORLD_H - 22, (sy - this.view.oy) / this.view.scale))
      };
    }

    bindEvents() {
      const onPointerMove = (e) => {
        if (!this.aimSkill) return;
        this.pointerWorld = this.screenToWorld(e.clientX, e.clientY);
      };

      const onPointerDown = (e) => {
        if (this.outcome) return;
        const p = this.screenToWorld(e.clientX, e.clientY);
        this.pointerWorld = p;

        // 1) 스킬 범위 조준 중이면 그 좌표에 즉시 시전
        if (this.aimSkill) {
          this.castSkillAt(this.aimSkill, p.x, p.y);
          return;
        }

        // 2) 적 유닛을 탭했으면 집중 공격 명령
        const enemyHit = this.findUnitAt(p.x, p.y, 'enemy', 30);
        if (enemyHit) {
          const actors = this.getCommandableAllies();
          actors.forEach(u => {
            u.targetId = enemyHit.id;
            u.moveDest = null;
          });
          this.rings.push({ x: enemyHit.x, y: enemyHit.y, r: 8, maxR: 34, color: '#e05b4b', life: 0.45, maxLife: 0.45 });
          this.cb.sfx && this.cb.sfx('click');
          return;
        }

        // 3) 아군 유닛을 탭했으면 선택 전환
        const allyHit = this.findUnitAt(p.x, p.y, 'ally', 26);
        if (allyHit) {
          this.selectedIds = new Set([allyHit.id]);
          this.cb.sfx && this.cb.sfx('click');
          this.emitState();
          return;
        }

        // 4) 지형 탭 -> 이동 명령
        const actors = this.getCommandableAllies();
        actors.forEach((u, i) => {
          const col = (i % 3) - 1;
          const row = Math.floor(i / 3) - 1;
          u.moveDest = {
            x: Math.max(40, Math.min(WORLD_W - 40, p.x + col * 24)),
            y: Math.max(70, Math.min(WORLD_H - 30, p.y + row * 18))
          };
          u.targetId = null;
        });
        this.orderMode = 'move';
        this.rings.push({ x: p.x, y: p.y, r: 6, maxR: 30, color: '#6fd88a', life: 0.45, maxLife: 0.45 });
        this.cb.sfx && this.cb.sfx('click');
        this.emitState();
      };

      this.canvas.addEventListener('pointermove', onPointerMove);
      this.canvas.addEventListener('pointerdown', onPointerDown);

      this.mini.addEventListener('pointerdown', (e) => {
        const r = this.mini.getBoundingClientRect();
        const wx = ((e.clientX - r.left) / r.width) * WORLD_W;
        const wy = ((e.clientY - r.top) / r.height) * WORLD_H;
        const actors = this.getCommandableAllies();
        actors.forEach((u, i) => {
          u.moveDest = {
            x: Math.max(40, Math.min(WORLD_W - 40, wx + ((i % 2) - 0.5) * 18)),
            y: Math.max(70, Math.min(WORLD_H - 30, wy + (Math.floor(i / 2) % 2 - 0.5) * 14))
          };
          u.targetId = null;
        });
        this.rings.push({ x: wx, y: wy, r: 6, maxR: 28, color: '#6fd88a', life: 0.4, maxLife: 0.4 });
      });

      window.addEventListener('resize', () => this.resize());
    }

    findUnitAt(x, y, team, radius) {
      let best = null;
      let bestD = radius;
      for (const u of this.units) {
        if (u.hp <= 0 || (team && u.team !== team)) continue;
        const d = Math.hypot(u.x - x, (u.y - 12) - y);
        if (d < bestD) { bestD = d; best = u; }
      }
      return best;
    }

    getCommandableAllies() {
      const alive = this.units.filter(u => u.team === 'ally' && u.hp > 0);
      if (this.selectedIds.size === 0) return alive;
      const picked = alive.filter(u => this.selectedIds.has(u.id));
      return picked.length ? picked : alive;
    }

    selectUnit(id) {
      if (id === 'all') {
        const allIds = this.units.filter(u => u.team === 'ally' && u.hp > 0).map(u => u.id);
        this.selectedIds = new Set(allIds);
      } else {
        this.selectedIds = new Set([id]);
      }
      this.cb.sfx && this.cb.sfx('click');
      this.emitState();
    }

    setOrder(mode) {
      this.aimSkill = null;
      this.orderMode = mode;
      const allies = this.getCommandableAllies();
      if (mode === 'hold') {
        allies.forEach(u => { u.moveDest = null; u.targetId = null; });
      } else if (mode === 'retreat') {
        allies.forEach(u => {
          u.moveDest = { x: u.homeX * 0.85, y: Math.min(WORLD_H - 36, u.homeY + 10) };
          u.targetId = null;
        });
      } else if (mode === 'attack') {
        allies.forEach(u => { u.moveDest = null; });
      }
      this.cb.sfx && this.cb.sfx('click');
      this.emitState();
    }

    triggerSkill(skillId) {
      if (this.outcome) return;
      if (this.skillCd[skillId] > 0) {
        this.cb.toast && this.cb.toast('스킬 재사용 대기 중이에요.');
        return;
      }

      if (skillId === 'barrage' || skillId === 'heal') {
        this.aimSkill = (this.aimSkill === skillId) ? null : skillId;
        if (this.aimSkill) {
          // 기본 조준점을 적/아군 중심으로 미리 잡아줌
          const target = skillId === 'barrage'
            ? this.units.find(u => u.team === 'enemy' && u.hp > 0)
            : this.units.find(u => u.team === 'ally' && u.hp > 0);
          if (target) this.pointerWorld = { x: target.x, y: target.y };
        }
        this.emitState();
        return;
      }

      if (skillId === 'rally') {
        this.skillCd.rally = this.skillMaxCd.rally;
        this.buffAtkTimer = 9;
        this.units.filter(u => u.team === 'ally' && u.hp > 0).forEach(u => {
          this.rings.push({ x: u.x, y: u.y, r: 6, maxR: 28, color: '#f0c869', life: 0.55, maxLife: 0.55 });
        });
        this.floats.push({ x: WORLD_W * 0.32, y: WORLD_H * 0.54, text: '일제 사격! 공속↑', color: '#f8d888', life: 1.2, maxLife: 1.2 });
        this.cb.sfx && this.cb.sfx('horn');
      }

      if (skillId === 'guard') {
        this.skillCd.guard = this.skillMaxCd.guard;
        this.buffDefTimer = 8;
        this.units.filter(u => u.team === 'ally' && u.hp > 0).forEach(u => {
          this.rings.push({ x: u.x, y: u.y, r: 8, maxR: 32, color: '#8ac9c9', life: 0.55, maxLife: 0.55 });
        });
        this.floats.push({ x: WORLD_W * 0.4, y: WORLD_H * 0.62, text: '방진 태세! 피해↓', color: '#a5e6e6', life: 1.2, maxLife: 1.2 });
        this.cb.sfx && this.cb.sfx('horn');
      }
      this.emitState();
    }

    castSkillAt(skillId, x, y) {
      this.aimSkill = null;
      this.skillCd[skillId] = this.skillMaxCd[skillId];

      if (skillId === 'barrage') {
        const mult = this.getUpgradeMultipliers();
        const origin = this.units.find(u => u.role === 'cannon' && u.hp > 0) || this.units.find(u => u.team === 'ally' && u.hp > 0);
        const sx = origin ? origin.x : 180;
        const sy = origin ? origin.y - 12 : 420;
        this.zones.push({ x, y, r: 95, color: 'rgba(87,199,223,0.35)', stroke: '#57c7df', life: 0.9, maxLife: 0.9 });
        for (let i = 0; i < 5; i++) {
          const ang = (Math.PI * 2 * i) / 5;
          const dist = i === 0 ? 0 : 28 + Math.random() * 26;
          this.projectiles.push({
            kind: 'cannon',
            team: 'ally',
            sx, sy,
            tx: x + Math.cos(ang) * dist,
            ty: y + Math.sin(ang) * dist * 0.65,
            t: -i * 0.12,
            dur: 0.68,
            dmg: Math.round(78 * mult.cannon),
            splash: 66
          });
        }
        this.cb.sfx && this.cb.sfx('cannon');
      }

      if (skillId === 'heal') {
        this.zones.push({ x, y, r: 105, color: 'rgba(114,207,145,0.28)', stroke: '#72cf91', life: 1.4, maxLife: 1.4 });
        this.units.filter(u => u.team === 'ally' && u.hp > 0).forEach(u => {
          if (Math.hypot(u.x - x, u.y - y) <= 115) {
            const amt = Math.round(u.maxHp * 0.36);
            u.hp = Math.min(u.maxHp, u.hp + amt);
            this.floats.push({ x: u.x, y: u.y - 28, text: `+${amt}`, color: '#7ff0a4', life: 1.0, maxLife: 1.0 });
            this.rings.push({ x: u.x, y: u.y, r: 6, maxR: 26, color: '#7ff0a4', life: 0.5, maxLife: 0.5 });
          }
        });
        this.cb.sfx && this.cb.sfx('heal');
      }
      this.emitState();
    }

    start() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const loop = (ts) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        if (this.running) {
          this.update(rawDt * this.speed);
        }
        this.render();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      this.time += dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 22);
      if (this.buffAtkTimer > 0) this.buffAtkTimer = Math.max(0, this.buffAtkTimer - dt);
      if (this.buffDefTimer > 0) this.buffDefTimer = Math.max(0, this.buffDefTimer - dt);
      Object.keys(this.skillCd).forEach(k => {
        if (this.skillCd[k] > 0) this.skillCd[k] = Math.max(0, this.skillCd[k] - dt);
      });

      // Ambient motes
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x > WORLD_W) m.x = 0;
        if (m.y < 0) m.y = WORLD_H;
        if (m.y > WORLD_H) m.y = 0;
      }

      if (this.outcome) return;

      // Update units
      for (const u of this.units) {
        if (u.hp <= 0) {
          u.state = 'die';
          u.dieFade = Math.max(0, u.dieFade - dt * 0.9);
          continue;
        }

        u.animPhase += dt * (u.state === 'move' ? 9.5 : 2.6);
        u.hitFlash = Math.max(0, u.hitFlash - dt * 4.5);
        u.attackAnim = Math.max(0, u.attackAnim - dt * 3.8);
        u.lungeX *= Math.pow(0.04, dt);
        u.lungeY *= Math.pow(0.04, dt);

        const rateBoost = (u.team === 'ally' && this.buffAtkTimer > 0) ? 1.42 : 1.0;
        u.cdTimer = Math.max(0, u.cdTimer - dt * rateBoost);

        // 보급 우마차: 주변 아군 소량 지속 회복
        if (u.role === 'cart') {
          if (u.cdTimer <= 0) {
            u.cdTimer = 3.2;
            const hurt = this.units.find(a => a.team === 'ally' && a.hp > 0 && a.hp < a.maxHp && a.id !== u.id);
            if (hurt) {
              hurt.hp = Math.min(hurt.maxHp, hurt.hp + 14);
              this.rings.push({ x: hurt.x, y: hurt.y, r: 4, maxR: 18, color: '#9ee8b5', life: 0.4, maxLife: 0.4 });
            }
          }
          u.state = 'idle';
          continue;
        }

        // 이동 명령 우선
        if (u.moveDest) {
          const dx = u.moveDest.x - u.x;
          const dy = u.moveDest.y - u.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            u.moveDest = null;
          } else {
            u.dir = dx >= 0 ? 1 : -1;
            u.x += (dx / dist) * u.speed * dt;
            u.y += (dy / dist) * u.speed * dt;
            u.state = 'move';
            if (Math.random() < dt * 4) {
              this.particles.push({ x: u.x, y: u.y + 2, vx: -dx * 0.1, vy: -8, r: 3.5, color: 'rgba(182,158,118,0.55)', life: 0.35, maxLife: 0.35 });
            }
            continue;
          }
        }

        // 산승: 체력 낮은 아군 자동 치유
        if (u.role === 'monk' && u.mp >= 10) {
          const hurtAlly = this.units
            .filter(a => a.team === 'ally' && a.hp > 0 && a.hp < a.maxHp * 0.92)
            .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
          if (hurtAlly && Math.hypot(hurtAlly.x - u.x, hurtAlly.y - u.y) <= u.range) {
            u.dir = hurtAlly.x >= u.x ? 1 : -1;
            u.state = 'idle';
            if (u.cdTimer <= 0) {
              u.cdTimer = u.atkCd;
              u.mp = Math.max(0, u.mp - 10);
              const heal = 34;
              hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + heal);
              this.floats.push({ x: hurtAlly.x, y: hurtAlly.y - 26, text: `+${heal}`, color: '#83f0a7', life: 0.85, maxLife: 0.85 });
              this.rings.push({ x: hurtAlly.x, y: hurtAlly.y, r: 5, maxR: 22, color: '#83f0a7', life: 0.45, maxLife: 0.45 });
            }
            continue;
          }
        }

        // MP 서서히 회복
        if (u.maxMp > 0) u.mp = Math.min(u.maxMp, u.mp + dt * 3.5);

        // 타겟 선택
        let target = this.units.find(t => t.id === u.targetId && t.hp > 0);
        if (!target) {
          target = this.findNearestEnemy(u);
          if (target) u.targetId = target.id;
        }
        if (!target) { u.state = 'idle'; continue; }

        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const dist = Math.hypot(dx, dy);
        u.dir = dx >= 0 ? 1 : -1;

        if (dist <= u.range) {
          u.state = 'attack';
          if (u.cdTimer <= 0) {
            u.cdTimer = u.atkCd;
            u.attackAnim = 1;
            this.performAttack(u, target);
          }
        } else if (u.team === 'enemy' || this.auto || this.orderMode === 'attack') {
          if (this.orderMode !== 'hold' || u.team === 'enemy') {
            u.x += (dx / dist) * u.speed * dt;
            u.y += (dy / dist) * u.speed * dt;
            u.state = 'move';
            if (Math.random() < dt * 2.5) {
              this.particles.push({ x: u.x, y: u.y + 2, vx: -dx * 0.06, vy: -6, r: 3, color: 'rgba(182,158,118,0.45)', life: 0.3, maxLife: 0.3 });
            }
          }
        } else {
          u.state = 'idle';
        }
      }

      // Soft separation so units don't stack identically
      for (let i = 0; i < this.units.length; i++) {
        const a = this.units[i];
        if (a.hp <= 0) continue;
        for (let j = i + 1; j < this.units.length; j++) {
          const b = this.units[j];
          if (b.hp <= 0) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const minD = (a.role === 'cart' || b.role === 'cart') ? 28 : 20;
          if (d > 0.1 && d < minD) {
            const push = (minD - d) * 0.16;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push; a.y -= ny * push * 0.65;
            b.x += nx * push; b.y += ny * push * 0.65;
          }
        }
        a.x = Math.max(26, Math.min(WORLD_W - 26, a.x));
        a.y = Math.max(66, Math.min(WORLD_H - 22, a.y));
      }

      // Update projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt / p.dur;
        if (p.t >= 1) {
          this.onProjectileHit(p);
          this.projectiles.splice(i, 1);
        }
      }

      // Update particles / rings / zones / floats
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.grav) p.vy += p.grav * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        z.life -= dt;
        if (z.life <= 0) this.zones.splice(i, 1);
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= dt;
        f.y -= 24 * dt;
        if (f.life <= 0) this.floats.splice(i, 1);
      }

      // Check victory / defeat
      const aliveEnemies = this.units.filter(u => u.team === 'enemy' && u.hp > 0).length;
      const aliveAllies = this.units.filter(u => u.team === 'ally' && u.hp > 0 && u.role !== 'cart').length;
      if (aliveEnemies === 0) {
        this.outcome = 'win';
        this.cb.sfx && this.cb.sfx('win');
        this.cb.onOutcome && this.cb.onOutcome('win', this.stageIdx);
        this.emitState();
      } else if (aliveAllies === 0) {
        this.outcome = 'lose';
        this.cb.onOutcome && this.cb.onOutcome('lose', this.stageIdx);
        this.emitState();
      }

      this.hudAccum += dt;
      if (this.hudAccum >= 0.16) {
        this.hudAccum = 0;
        this.emitState();
      }
    }

    findNearestEnemy(u) {
      let best = null;
      let bestD = Infinity;
      for (const t of this.units) {
        if (t.hp <= 0 || t.team === u.team) continue;
        const d = Math.hypot(t.x - u.x, t.y - u.y);
        if (d < bestD) { bestD = d; best = t; }
      }
      return best;
    }

    performAttack(u, target) {
      if (u.kind === 'ranged' || u.role === 'monk') {
        u.lungeX = -u.dir * 3.5;
        this.projectiles.push({
          kind: u.role === 'monk' ? 'orb' : 'arrow',
          team: u.team,
          sx: u.x + u.dir * 8,
          sy: u.y - 16,
          tx: target.x,
          ty: target.y - 12,
          t: 0,
          dur: Math.max(0.24, Math.hypot(target.x - u.x, target.y - u.y) / 480),
          dmg: u.atk,
          targetId: target.id
        });
        this.cb.sfx && this.cb.sfx('bow');
      } else if (u.kind === 'cannon') {
        u.lungeX = -u.dir * 7;
        this.shake = Math.min(8, this.shake + 3);
        // Muzzle flash smoke
        for (let i = 0; i < 7; i++) {
          this.particles.push({
            x: u.x + u.dir * 16,
            y: u.y - 12,
            vx: u.dir * (30 + Math.random() * 55),
            vy: -12 + (Math.random() - 0.5) * 30,
            r: 4 + Math.random() * 5,
            color: i < 2 ? 'rgba(245,180,82,0.9)' : 'rgba(92,86,78,0.6)',
            life: 0.45,
            maxLife: 0.45
          });
        }
        this.projectiles.push({
          kind: 'cannon',
          team: u.team,
          sx: u.x + u.dir * 16,
          sy: u.y - 14,
          tx: target.x,
          ty: target.y,
          t: 0,
          dur: 0.56,
          dmg: u.atk,
          splash: 48
        });
        this.cb.sfx && this.cb.sfx('cannon');
      } else {
        // Melee lunge + slash arc
        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        u.lungeX = (dx / d) * 11;
        u.lungeY = (dy / d) * 7;
        this.applyDamage(target, u.atk, u.team);
        this.particles.push({
          x: (u.x + target.x) * 0.5,
          y: (u.y + target.y) * 0.5 - 12,
          vx: (Math.random() - 0.5) * 20,
          vy: -20,
          r: 10,
          kind: 'slash',
          dir: u.dir,
          color: '#f2e4c4',
          life: 0.18,
          maxLife: 0.18
        });
      }
    }

    onProjectileHit(p) {
      if (p.kind === 'cannon') {
        this.shake = Math.min(12, this.shake + 5);
        this.rings.push({ x: p.tx, y: p.ty, r: 6, maxR: p.splash || 50, color: '#e6a053', life: 0.42, maxLife: 0.42 });
        for (let i = 0; i < 12; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 25 + Math.random() * 80;
          this.particles.push({
            x: p.tx,
            y: p.ty - 4,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd * 0.55 - 45,
            grav: 160,
            r: 3 + Math.random() * 5,
            color: i < 4 ? 'rgba(240,145,62,0.9)' : (i < 8 ? 'rgba(72,62,54,0.72)' : 'rgba(165,134,92,0.8)'),
            life: 0.55,
            maxLife: 0.55
          });
        }
        const foeTeam = p.team === 'ally' ? 'enemy' : 'ally';
        this.units.forEach(u => {
          if (u.hp > 0 && u.team === foeTeam && Math.hypot(u.x - p.tx, u.y - p.ty) <= (p.splash || 50)) {
            this.applyDamage(u, p.dmg, p.team);
          }
        });
      } else {
        const t = this.units.find(u => u.id === p.targetId && u.hp > 0);
        if (t) this.applyDamage(t, p.dmg, p.team);
      }
    }

    applyDamage(target, rawDmg, attackerTeam) {
      const defFactor = (target.team === 'ally' && this.buffDefTimer > 0) ? 0.5 : 1.0;
      const dmg = Math.max(4, Math.round((rawDmg - target.def * 0.45) * defFactor * (0.9 + Math.random() * 0.2)));
      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlash = 1;
      target.lungeX += (attackerTeam === 'ally' ? 5 : -5);
      const isCrit = dmg >= rawDmg * 1.04;
      this.floats.push({
        x: target.x + (Math.random() - 0.5) * 14,
        y: target.y - 28,
        text: isCrit ? `${dmg}!` : `${dmg}`,
        color: target.team === 'enemy' ? (isCrit ? '#ffd978' : '#fff1d2') : '#ff9482',
        life: 0.78,
        maxLife: 0.78,
        big: isCrit
      });
    }

    render() {
      const ctx = this.ctx;
      const { w, h, scale, ox, oy } = this.view;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
      const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
      ctx.translate(ox + sx, oy + sy);
      ctx.scale(scale, scale);

      // 1) Painted Joseon Battlefield Background
      if (this.bgLoaded) {
        ctx.drawImage(this.bgImg, 0, 0, WORLD_W, WORLD_H);
      } else {
        ctx.fillStyle = '#5c5439';
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      }

      // Warm daylight vignette matching battle_v5
      const vig = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.22, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(26,18,10,0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 2) AoE Zones
      for (const z of this.zones) {
        const a = z.life / z.maxLife;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = z.color;
        ctx.strokeStyle = z.stroke;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r, z.r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 3) Ground rings (move / attack / buff)
      for (const r of this.rings) {
        const p = 1 - r.life / r.maxLife;
        const rad = r.r + (r.maxR - r.r) * p;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rad, rad * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4) Skill Aiming Ring (Cyan dashed AoE ring like v5!)
      if (this.aimSkill) {
        const rx = this.aimSkill === 'barrage' ? 88 : 102;
        const px = this.pointerWorld.x;
        const py = this.pointerWorld.y;
        const origin = this.units.find(u => u.id === 'hero' && u.hp > 0);
        if (origin) {
          ctx.save();
          ctx.strokeStyle = 'rgba(87,199,223,0.85)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(origin.x, origin.y - 4);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = this.aimSkill === 'barrage' ? 'rgba(87,199,223,0.18)' : 'rgba(114,207,145,0.18)';
        ctx.strokeStyle = this.aimSkill === 'barrage' ? '#62e0f5' : '#7ef0a2';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, rx * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 5) Y-sorted Units (proper 2.5D depth!)
      const sorted = [...this.units].sort((a, b) => a.y - b.y);
      for (const u of sorted) {
        if (u.hp <= 0 && u.dieFade <= 0.02) continue;
        this.drawUnit(ctx, u);
      }

      // 6) Projectiles (parabolic arrows, cannonballs, orbs)
      for (const p of this.projectiles) {
        if (p.t < 0) continue;
        const t = Math.min(1, p.t);
        const x = p.sx + (p.tx - p.sx) * t;
        const arc = p.kind === 'cannon' ? 88 : (p.kind === 'arrow' ? 32 : 18);
        const y = p.sy + (p.ty - p.sy) * t - Math.sin(t * Math.PI) * arc;
        if (p.kind === 'cannon') {
          // Ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(x, p.sy + (p.ty - p.sy) * t, 6, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e1c1a';
          ctx.beginPath();
          ctx.arc(x, y, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f2b866';
          ctx.beginPath();
          ctx.arc(x - 1.5, y - 1.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'arrow') {
          const ang = Math.atan2(p.ty - p.sy - Math.cos(t * Math.PI) * arc, p.tx - p.sx);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.strokeStyle = '#3b2b1a';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke();
          ctx.fillStyle = '#f2e8cf';
          ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(5, -2.5); ctx.lineTo(5, 2.5); ctx.closePath(); ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = '#f5da82';
          ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 7) Particles & Slash Arcs
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        if (p.kind === 'slash') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 13, p.dir > 0 ? -0.9 : 2.2, p.dir > 0 ? 0.9 : 4.0);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * a), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 8) Ambient wind dust motes
      ctx.fillStyle = '#f4e6c4';
      for (const m of this.motes) {
        ctx.globalAlpha = m.a;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 9) Floating Damage/Heal Numbers
      for (const f of this.floats) {
        const a = Math.max(0, f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `700 ${f.big ? 16 : 13}px 'Pretendard', sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(20,14,9,0.88)';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      ctx.restore();
      this.renderMinimap();
    }

    drawUnit(ctx, u) {
      const selected = u.team === 'ally' && this.selectedIds.has(u.id);
      const bob = u.state === 'move' ? Math.abs(Math.sin(u.animPhase)) * 3.8 : Math.sin(u.animPhase) * 0.9;
      const sway = u.state === 'move' ? Math.sin(u.animPhase) * 0.08 : 0;

      ctx.save();
      ctx.translate(u.x + u.lungeX, u.y + u.lungeY);
      if (u.hp <= 0) {
        ctx.globalAlpha = u.dieFade;
        ctx.rotate(u.dir * 1.15);
      }

      // Selection / Team ring on ground
      if (u.hp > 0) {
        ctx.strokeStyle = selected ? '#73f0ff' : (u.team === 'ally' ? 'rgba(98,214,120,0.82)' : 'rgba(218,76,62,0.58)');
        ctx.lineWidth = selected ? 2.6 : 1.7;
        ctx.beginPath();
        ctx.ellipse(0, 1, u.role === 'cart' ? 24 : (u.role === 'bear' ? 20 : 14), u.role === 'cart' ? 11 : 7, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Contact shadow
        ctx.fillStyle = 'rgba(24,18,10,0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 2, u.role === 'cart' ? 22 : (u.role === 'bear' ? 18 : 11), 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Custom image sprite hook (future production art drop-in!)
      if (u.spriteUrl && this.spriteCache[u.spriteUrl]?.complete) {
        const img = this.spriteCache[u.spriteUrl];
        ctx.save();
        ctx.scale(u.dir, 1);
        ctx.drawImage(img, -24, -46 - bob, 48, 48);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(0, -bob);
        ctx.rotate(sway);
        ctx.scale(u.dir, 1);
        this.drawProceduralSprite(ctx, u);
        ctx.restore();
      }

      // Hit white flash overlay
      if (u.hitFlash > 0.12 && u.hp > 0) {
        ctx.fillStyle = `rgba(255,244,220,${u.hitFlash * 0.55})`;
        ctx.beginPath();
        ctx.ellipse(0, -16, 12, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp overhead HP bar when damaged or selected/boss
      if (u.hp > 0 && (u.hp < u.maxHp || selected || u.role === 'hero' || u.role === 'bear')) {
        const bw = u.role === 'bear' ? 38 : 28;
        const bh = 4;
        const bx = -bw / 2;
        const by = u.role === 'cavalry' ? -52 : (u.role === 'bear' ? -46 : -40);
        ctx.fillStyle = 'rgba(18,13,9,0.85)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = u.team === 'ally' ? '#6cc77d' : '#d65344';
        ctx.fillRect(bx, by, bw * (u.hp / u.maxHp), bh);
      }

      ctx.restore();
    }

    drawProceduralSprite(ctx, u) {
      const stride = u.state === 'move' ? Math.sin(u.animPhase) * 4.5 : 0;
      const outline = '#1b140e';

      if (u.role === 'boar') {
        ctx.fillStyle = '#5a3a29'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -10, 14, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3b2519';
        ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(4, -20); ctx.lineTo(10, -14); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#efe5cf'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(18, -13); ctx.stroke();
        ctx.strokeStyle = '#3b2519'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(-7 - stride, 2); ctx.moveTo(7, -4); ctx.lineTo(7 + stride, 2); ctx.stroke();
        return;
      }

      if (u.role === 'wolf') {
        ctx.fillStyle = '#6f6c66'; ctx.strokeStyle = outline; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, -10, 13, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(11, -14, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-20, -15); ctx.stroke();
        ctx.strokeStyle = '#4e4c47'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-7, -5); ctx.lineTo(-7 - stride, 2); ctx.moveTo(7, -5); ctx.lineTo(7 + stride, 2); ctx.stroke();
        return;
      }

      if (u.role === 'bear') {
        ctx.fillStyle = '#34261c'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -18, 19, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(12, -26, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4a3627';
        ctx.beginPath(); ctx.arc(8, -33, 3.2, 0, Math.PI * 2); ctx.arc(16, -33, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#241a13'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-8, -7); ctx.lineTo(-8 - stride, 2); ctx.moveTo(8, -7); ctx.lineTo(8 + stride, 2); ctx.stroke();
        return;
      }

      if (u.role === 'cart') {
        // Ox
        ctx.fillStyle = '#7e5638'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(18, -11, 10, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(26, -15, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Wagon
        ctx.fillStyle = '#8b6a43';
        ctx.fillRect(-16, -20, 26, 14);
        ctx.strokeRect(-16, -20, 26, 14);
        ctx.fillStyle = '#d4c39e';
        ctx.beginPath(); ctx.arc(-3, -20, 12, Math.PI, 0); ctx.fill(); ctx.stroke();
        // Wheels
        ctx.fillStyle = '#4a3521';
        ctx.beginPath(); ctx.arc(-10, -4, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(4, -4, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        return;
      }

      if (u.role === 'cannon') {
        // Wooden carriage
        ctx.fillStyle = '#6c4d2f'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
        ctx.fillRect(-12, -13, 22, 8); ctx.strokeRect(-12, -13, 22, 8);
        // Iron barrel
        ctx.fillStyle = '#2d2d2e';
        ctx.beginPath();
        ctx.moveTo(-6, -17); ctx.lineTo(18, -19); ctx.lineTo(18, -11); ctx.lineTo(-6, -9);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Wheel
        ctx.fillStyle = '#4f3721';
        ctx.beginPath(); ctx.arc(-3, -5, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Operator behind
        ctx.fillStyle = '#3c4e6b';
        ctx.fillRect(-18, -24, 9, 13); ctx.strokeRect(-18, -24, 9, 13);
        ctx.fillStyle = '#e7c9a1'; ctx.beginPath(); ctx.arc(-13.5, -28, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2b2420'; ctx.fillRect(-19, -32, 11, 2.5);
        return;
      }

      if (u.role === 'cavalry') {
        // Horse
        ctx.fillStyle = '#6d4429'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -14, 17, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(11, -18); ctx.lineTo(19, -29); ctx.lineTo(24, -25); ctx.lineTo(16, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#3c2415'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-10, -7); ctx.lineTo(-10 - stride, 2); ctx.moveTo(10, -7); ctx.lineTo(10 + stride, 2); ctx.stroke();
        // Fluttering Vermilion Flag
        ctx.strokeStyle = '#4d3a24'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(-6, -48); ctx.stroke();
        ctx.fillStyle = '#9c362c';
        const fl = Math.sin(this.time * 6 + u.animPhase) * 3;
        ctx.beginPath();
        ctx.moveTo(-6, -47); ctx.lineTo(-22, -44 + fl); ctx.lineTo(-20, -35 + fl); ctx.lineTo(-6, -36);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Rider
        ctx.fillStyle = '#536270'; ctx.fillRect(-6, -31, 11, 14); ctx.strokeRect(-6, -31, 11, 14);
        ctx.fillStyle = '#e7c9a1'; ctx.beginPath(); ctx.arc(0, -35, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8b2e26'; ctx.beginPath(); ctx.arc(0, -37, 5, Math.PI, 0); ctx.fill();
        return;
      }

      // Humanoid Joseon Infantry / Hero / Monk / Bandit
      const isBandit = u.team === 'enemy';
      const tunic = u.role === 'hero' ? '#3a6289'
        : u.role === 'monk' ? '#d49a3a'
        : u.role === 'spear' ? '#354863'
        : u.role === 'shield' ? '#4a5248'
        : u.role === 'archer' ? '#465445'
        : '#6b4c39';

      // Legs
      ctx.strokeStyle = isBandit ? '#3a2b20' : '#262930';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-3, -10); ctx.lineTo(-3 - stride * 0.7, 1);
      ctx.moveTo(3, -10); ctx.lineTo(3 + stride * 0.7, 1);
      ctx.stroke();

      // Robe / Torso
      ctx.fillStyle = tunic;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, -9); ctx.lineTo(-6, -24); ctx.lineTo(6, -24); ctx.lineTo(8, -9);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Head
      ctx.fillStyle = '#ebd0aa';
      ctx.beginPath(); ctx.arc(0, -28, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Headgear
      if (u.role === 'monk') {
        ctx.fillStyle = '#f2ede1';
        ctx.beginPath(); ctx.moveTo(-11, -30); ctx.lineTo(0, -38); ctx.lineTo(11, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (u.role === 'hero' || u.role === 'spear' || u.role === 'archer') {
        ctx.fillStyle = '#201b17';
        ctx.beginPath(); ctx.ellipse(0, -31.5, 9.5, 2.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-3.8, -36, 7.6, 5);
      } else if (u.role === 'shield') {
        ctx.fillStyle = '#3d3933';
        ctx.beginPath(); ctx.arc(0, -30, 5.5, Math.PI, 0); ctx.fill();
      } else {
        // Bandit cloth wrap
        ctx.fillStyle = '#8b2f26';
        ctx.fillRect(-5.5, -32.5, 11, 2.6);
      }

      // Weapons & Shields
      if (u.role === 'spear') {
        ctx.strokeStyle = '#4e3b28'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(22, -24 + u.attackAnim * 5); ctx.stroke();
        ctx.fillStyle = '#d7dde0';
        ctx.beginPath(); ctx.moveTo(27, -26 + u.attackAnim * 5); ctx.lineTo(20, -26 + u.attackAnim * 5); ctx.lineTo(21, -22 + u.attackAnim * 5); ctx.closePath(); ctx.fill();
      } else if (u.role === 'shield') {
        ctx.fillStyle = '#6c4d2e'; ctx.strokeStyle = '#9a7b4c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(4, -25, 10, 18, 3); ctx.fill(); ctx.stroke();
      } else if (u.role === 'archer' || u.role === 'hero') {
        ctx.strokeStyle = '#4d321c'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(5, -18, 9, -1.2, 1.2); ctx.stroke();
        ctx.strokeStyle = '#e5dcc7'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(8, -26); ctx.lineTo(8, -10); ctx.stroke();
      } else if (u.role === 'monk') {
        ctx.strokeStyle = '#9b7b44'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(10, -34); ctx.stroke();
        ctx.strokeStyle = '#f2d37c';
        ctx.beginPath(); ctx.arc(10, -34, 3.2, 0, Math.PI * 2); ctx.stroke();
      } else if (isBandit) {
        ctx.strokeStyle = '#cfd4d6'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(6, -16); ctx.lineTo(16, -25 + u.attackAnim * 8); ctx.stroke();
      }
    }

    renderMinimap() {
      const m = this.mctx;
      const mw = this.mini.width / Math.min(window.devicePixelRatio || 1, 2);
      const mh = this.mini.height / Math.min(window.devicePixelRatio || 1, 2);
      if (mw <= 0 || mh <= 0) return;

      m.clearRect(0, 0, mw, mh);
      if (this.bgLoaded) {
        m.drawImage(this.bgImg, 0, 0, mw, mh);
        m.fillStyle = 'rgba(20,14,10,0.34)';
        m.fillRect(0, 0, mw, mh);
      } else {
        m.fillStyle = '#332d21';
        m.fillRect(0, 0, mw, mh);
      }

      for (const u of this.units) {
        if (u.hp <= 0) continue;
        const x = (u.x / WORLD_W) * mw;
        const y = (u.y / WORLD_H) * mh;
        m.fillStyle = u.team === 'ally' ? '#63e37c' : '#e05446';
        m.beginPath();
        m.arc(x, y, u.role === 'hero' || u.role === 'bear' ? 3.2 : 2.3, 0, Math.PI * 2);
        m.fill();
      }
    }

    emitState() {
      if (!this.cb.onState) return;
      const stage = window.MSR_DATA.stages[this.stageIdx];
      this.cb.onState({
        stageIdx: this.stageIdx,
        stageTitle: stage.title,
        allyAlive: this.units.filter(u => u.team === 'ally' && u.hp > 0).length,
        allyTotal: this.units.filter(u => u.team === 'ally').length,
        enemyAlive: this.units.filter(u => u.team === 'enemy' && u.hp > 0).length,
        enemyTotal: stage.enemies.length,
        speed: this.speed,
        auto: this.auto,
        orderMode: this.orderMode,
        aimSkill: this.aimSkill,
        selectedIds: Array.from(this.selectedIds),
        skillCd: { ...this.skillCd },
        units: this.units.filter(u => u.team === 'ally').map(u => ({
          id: u.id, role: u.role, label: u.label, hp: u.hp, maxHp: u.maxHp, mp: u.mp, maxMp: u.maxMp
        }))
      });
    }
  }

  window.MSR_BattleEngine = BattleEngine;
})();
