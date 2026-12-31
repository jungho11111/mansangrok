// 『만상록(萬商錄)』 v0.3 초광각 12인 RTS 전투 엔진
// 상태 머신: idle / move / attack / die · 카메라 추적(초광각) · 기력(MP) 회복 서포터(산수술사) + 치유(산승)
// 조준형 스킬: 포격(barrage) / 치유(heal) / 기력 회복(mpheal) + 즉발 일제(rally)
// 렌더링: sprites.js(MSR_Sprite) 절차형 조선 실루엣 · spriteUrl이 있으면 즉시 이미지로 교체

(function () {
  const WORLD_W = 1000;
  const WORLD_H = 562;
  const FONT = "'Pretendard', 'Noto Sans KR', sans-serif";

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
      this.strikes = [];   // v0.6: 다단히트 광역 스킬 예약 타격
      this.killCount = 0;  // v0.6: 처치 수(EXP·드랍 알림)
      this.shakeK = 1;     // v0.6: 화면 흔들림 배율

      this.packIdx = 0;
      this.running = false;   // 활성 화면일 때만 update
      this.active = false;    // 전투 화면 표시 여부 (render 제어)
      this.outcome = null;
      this.speed = 1;
      this.auto = true;
      this.orderMode = 'attack';
      this.reserve = false;      // v0.7: 예약 연사 (쿨이 돌 때마다 스킬을 자동으로 연사)
      this.reserveCd = 0;
      this.squadGroup = 'hero';  // v0.7: 1 본캐 / 2 격수 / 3 지원 / 4 전체
      this.hitStacks = {};       // v0.7: 연속 타격 숫자 세로 적층
      this.selectedIds = new Set(['hero']);
      this.aimSkill = null;
      this.pointerWorld = { x: WORLD_W * 0.65, y: WORLD_H * 0.42 };

      this.buffAtkTimer = 0;
      this.skillCd = { barrage: 0, rally: 0, heal: 0, mpheal: 0 };
      this.skillMaxCd = { barrage: 9, rally: 14, heal: 12, mpheal: 15 };

      this.shake = 0;
      this.time = 0;
      this.lastTs = 0;
      this.hudAccum = 0;
      this.rafId = null;

      this.view = { scale: 1, ox: 0, oy: 0, w: 360, h: 240 };
      this.cam = { x: WORLD_W / 2, y: WORLD_H / 2 };

      this.motes = Array.from({ length: 16 }, () => ({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 1 + Math.random() * 1.5,
        vx: 8 + Math.random() * 12,
        vy: -2 + Math.random() * 4,
        a: 0.1 + Math.random() * 0.14
      }));

      this.spriteCache = {};
      this.bindEvents();
      this.resize();
    }

    getUpgradeMultipliers() {
      const up = (this.cb.getUpgrades && this.cb.getUpgrades()) || {};
      const lv = (this.cb.getLevel && this.cb.getLevel()) || 1;
      const lvBonus = 1 + 0.035 * Math.max(0, lv - 1);
      return {
        atk: (up.atk_up ? 1.15 : 1.0) * lvBonus,
        hp: (up.hp_up ? 1.18 : 1.0) * (1 + 0.03 * Math.max(0, lv - 1)),
        cannon: up.cannon_up ? 1.25 : 1.0,
        mp: up.mp_up ? 1.2 : 1.0,
        sangjae: up.sangjae_up ? 10 : 0
      };
    }

    // ── 몬스터 무리 로드 (오픈월드 조우 → 전투)
    loadPack(packIdx) {
      this.packIdx = Math.max(0, Math.min(window.MSR_DATA.monsterPacks.length - 1, packIdx));
      const stage = window.MSR_DATA.monsterPacks[this.packIdx];
      const mult = this.getUpgradeMultipliers();

      this.units = [];
      this.projectiles = [];
      this.particles = [];
      this.floats = [];
      this.rings = [];
      this.zones = [];
      this.strikes = [];
      this.killCount = 0;
      this.outcome = null;
      this.aimSkill = null;
      this.buffAtkTimer = 0;
      this.skillCd = { barrage: 0, rally: 0, heal: 0, mpheal: 0 };
      this.hitStacks = {};
      this.reserveCd = 0.3;
      this.squadGroup = 'hero';
      this.time = 0;

      // 아군 12기 (주인공 1 + 용병 11)
      window.MSR_DATA.initialSquad.forEach((def, idx) => {
        this.units.push(this.makeUnit(def, 'ally', mult, idx));
      });

      // 적군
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

      // v0.6: 캐릭터 생성 스탯 배분 + 장착 장비 보너스를 주인공에게 반영
      const hs = this.cb.getHeroStats && this.cb.getHeroStats();
      if (hs) {
        const hero = this.units.find(u => u.id === 'hero');
        if (hero) {
          hero.maxHp += (hs.hp || 0); hero.hp = hero.maxHp;
          hero.atk += (hs.atk || 0);
          hero.def += (hs.def || 0);
          hero.maxMp += (hs.mp || 0); hero.mp = hero.maxMp;
        }
      }

      this.selectedIds = new Set(['hero']);
      this.running = true;
      this.snapCamera();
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
        state: 'idle',
        animPhase: idx * 0.7,
        attackAnim: 0,
        hitFlash: 0,
        debuffT: 0,      // v0.7: 주박청음(저항 감소) 남은 시간
        dieFade: 1,
        targetId: null,
        moveDest: null,
        lungeX: 0,
        lungeY: 0,
        spriteUrl: def.spriteUrl || null,
        variant: def.variant != null ? def.variant : (idx % 2),
        auraCd: 0.6 + (idx % 3) * 0.5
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

      const sx = this.view.w / WORLD_W;
      const sy = this.view.h / WORLD_H;
      // cover 스케일: 지형이 화면을 꽉 채우고, 카메라가 부대 무리 중심을 따라간다
      this.view.scale = Math.max(sx, sy);
      this.clampCamera();

      const mrect = this.mini.parentElement.getBoundingClientRect();
      if (mrect.width > 0 && mrect.height > 0) {
        this.mini.width = Math.round(mrect.width * dpr);
        this.mini.height = Math.round(mrect.height * dpr);
        this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    camBounds() {
      const halfW = this.view.w / (2 * this.view.scale);
      const halfH = this.view.h / (2 * this.view.scale);
      return {
        minX: halfW >= WORLD_W / 2 ? WORLD_W / 2 : halfW,
        maxX: halfW >= WORLD_W / 2 ? WORLD_W / 2 : WORLD_W - halfW,
        minY: halfH >= WORLD_H / 2 ? WORLD_H / 2 : halfH,
        maxY: halfH >= WORLD_H / 2 ? WORLD_H / 2 : WORLD_H - halfH
      };
    }

    clampCamera() {
      const b = this.camBounds();
      this.cam.x = Math.max(b.minX, Math.min(b.maxX, this.cam.x));
      this.cam.y = Math.max(b.minY, Math.min(b.maxY, this.cam.y));
      this.view.ox = this.view.w / 2 - this.cam.x * this.view.scale;
      this.view.oy = this.view.h / 2 - this.cam.y * this.view.scale;
    }

    snapCamera() {
      const b = this.camBounds();
      this.cam.x = (b.minX + b.maxX) / 2;
      this.cam.y = (b.minY + b.maxY) / 2;
      this.clampCamera();
    }

    updateCamera(dt) {
      const alive = this.units.filter(u => u.hp > 0);
      if (!alive.length) return;
      let sx = 0, sy = 0, sw = 0;
      for (const u of alive) {
        const w = u.role === 'hero' ? 1.6 : 1;
        sx += u.x * w; sy += u.y * w; sw += w;
      }
      const tx = sx / sw, ty = sy / sw;
      const k = Math.min(1, dt * 1.9);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
      this.clampCamera();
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
        if (!this.active || this.outcome) return;
        const p = this.screenToWorld(e.clientX, e.clientY);
        this.pointerWorld = p;

        // 1) 스킬 범위 조준 중이면 그 좌표에 즉시 시전
        if (this.aimSkill) {
          this.castSkillAt(this.aimSkill, p.x, p.y);
          return;
        }

        // 2) 적 유닛을 탭 → 집중 공격
        const enemyHit = this.findUnitAt(p.x, p.y, 'enemy', 30);
        if (enemyHit) {
          const actors = this.getCommandableAllies();
          actors.forEach(u => { u.targetId = enemyHit.id; u.moveDest = null; });
          this.rings.push({ x: enemyHit.x, y: enemyHit.y, r: 8, maxR: 34, color: '#e05b4b', life: 0.45, maxLife: 0.45 });
          this.cb.sfx && this.cb.sfx('click');
          return;
        }

        // 3) 아군 유닛 탭 → 선택
        const allyHit = this.findUnitAt(p.x, p.y, 'ally', 26);
        if (allyHit) {
          this.selectedIds = new Set([allyHit.id]);
          this.cb.sfx && this.cb.sfx('click');
          this.emitState();
          return;
        }

        // 4) 지형 탭 → 이동 명령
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
        if (!this.active || this.outcome) return;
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
        this.squadGroup = 'all';
      } else {
        this.selectedIds = new Set([id]);
        this.squadGroup = (id === 'hero') ? 'hero' : null;
      }
      this.cb.sfx && this.cb.sfx('click');
      this.emitState();
    }

    // v0.7: 부대 선택 단축 (1 본캐 / 2 격수 / 3 지원 / 4 전체)
    selectGroup(group) {
      const alive = this.units.filter(u => u.team === 'ally' && u.hp > 0);
      if (!alive.length) return;
      const DPS = ['spear', 'shield', 'archer', 'gunner', 'cannon', 'cavalry'];
      const SUP = ['monk', 'mpmonk', 'cart'];
      let ids;
      if (group === 'all') ids = alive.map(u => u.id);
      else if (group === 'hero') ids = alive.filter(u => u.id === 'hero' || u.role === 'hero').map(u => u.id);
      else if (group === 'dps') ids = alive.filter(u => DPS.includes(u.role)).map(u => u.id);
      else ids = alive.filter(u => SUP.includes(u.role)).map(u => u.id);
      if (!ids.length) ids = alive.map(u => u.id);
      this.squadGroup = ids.length && group !== 'all' && ids.length === alive.length ? 'all' : group;
      this.selectedIds = new Set(ids);
      this.cb.sfx && this.cb.sfx('click');
      this.emitState();
    }

    // v0.7: 예약 연사 토글
    setReserve(on) {
      this.reserve = !!on;
      this.reserveCd = 0.22;
      this.cb.sfx && this.cb.sfx('click');
      this.emitState();
    }

    // 쿨이 돌아온 스킬을 우선순위대로 자동 시전 (거상식 연사)
    updateReserve(dt) {
      this.reserveCd -= dt;
      if (this.reserveCd > 0 || this.outcome || !this.reserve) return;
      if (this.aimSkill) this.aimSkill = null;
      const foes = this.units.filter(u => u.team === 'enemy' && u.hp > 0);
      const allies = this.units.filter(u => u.team === 'ally' && u.hp > 0);
      if (!foes.length || !allies.length) return;
      // 1) 화살비(일제) — 쿨이 돌면 바로
      if (this.skillCd.rally <= 0) {
        this._autoCast = true;
        this.triggerSkill('rally');
        this._autoCast = false;
        this.reserveCd = 0.24;
        return;
      }
      // 2) 치유 — 체력 78% 미만 아군이 있을 때
      const hurt = allies.filter(u => u.role !== 'cart' && u.hp < u.maxHp * 0.78).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
      if (hurt && this.skillCd.heal <= 0) {
        this._autoCast = true;
        this.castSkillAt('heal', hurt.x, hurt.y);
        this._autoCast = false;
        this.reserveCd = 0.24;
        return;
      }
      // 3) 기력 파동 — 기력이 60% 미만인 아군이 있을 때
      const lowMp = allies.filter(u => u.maxMp > 0 && u.mp < u.maxMp * 0.6).sort((a, b) => (a.mp / a.maxMp) - (b.mp / b.maxMp))[0];
      if (lowMp && this.skillCd.mpheal <= 0) {
        this._autoCast = true;
        this.castSkillAt('mpheal', lowMp.x, lowMp.y);
        this._autoCast = false;
        this.reserveCd = 0.24;
        return;
      }
      // 4) 포격 — 적이 가장 몰린 자리
      if (this.skillCd.barrage <= 0) {
        let best = foes[0], bs = -1;
        for (const f of foes) {
          let s = 0;
          for (const o of foes) if (Math.hypot(o.x - f.x, o.y - f.y) < 95) s++;
          if (s > bs) { bs = s; best = f; }
        }
        this._autoCast = true;
        this.castSkillAt('barrage', best.x + (Math.random() - 0.5) * 14, best.y + (Math.random() - 0.5) * 8);
        this._autoCast = false;
        this.reserveCd = 0.24;
        return;
      }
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
      if (!this.active || this.outcome) return;
      if (this.skillCd[skillId] > 0) {
        this.cb.toast && this.cb.toast('스킬 재사용 대기 중이에요.');
        return;
      }

      if (skillId === 'barrage' || skillId === 'heal' || skillId === 'mpheal') {
        this.aimSkill = (this.aimSkill === skillId) ? null : skillId;
        if (this.aimSkill) {
          let target = null;
          if (skillId === 'barrage') target = this.units.find(u => u.team === 'enemy' && u.hp > 0);
          else if (skillId === 'heal') target = this.units.filter(u => u.team === 'ally' && u.hp > 0).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
          else target = this.units.find(u => u.role === 'cannon' && u.hp > 0) || this.units.find(u => u.team === 'ally' && u.hp > 0);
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
        const hero = this.units.find(u => u.id === 'hero') || this.units[0];
        this.floats.push({ x: hero.x, y: hero.y - 46, text: '일제 사격! 공격 속도 ↑', color: '#f8d888', life: 1.3, maxLife: 1.3 });
        this.cb.sfx && this.cb.sfx('horn');
        if (!this._autoCast) this.cb.onCutin && this.cb.onCutin('rally');
        // v0.6: 장수 화살비 — 3파도 다단히트 화살 폭우 + 미세 화면 흔들림 + 연속 붓 데미지
        const mult = this.getUpgradeMultipliers();
        for (let w = 0; w < 3; w++) {
          this.strikes.push({
            t: 0.12 + w * 0.26,
            fn: () => {
              this.shake = Math.min(11, this.shake + 3.4);
              const foes = this.units.filter(u => u.team === 'enemy' && u.hp > 0);
              if (!foes.length) return;
              // 적이 몰린 중심으로 화살이 쏟아진다
              let cx = 0, cy = 0; foes.forEach(e => { cx += e.x; cy += e.y; }); cx /= foes.length; cy /= foes.length;
              this.zones.push({ x: cx, y: cy, r: 96, color: 'rgba(246,206,120,0.10)', stroke: 'rgba(246,206,120,0.55)', life: 0.55, maxLife: 0.55 });
              const shots = Math.min(foes.length, 7);
              for (let k = 0; k < shots; k++) {
                const e = foes[(k + w * 3) % foes.length];
                this.projectiles.push({
                  kind: 'arrow', team: 'ally',
                  sx: e.x + (Math.random() - 0.5) * 46, sy: e.y - 240,
                  tx: e.x + (Math.random() - 0.5) * 10, ty: e.y - 12,
                  t: -(k * 0.035 + Math.random() * 0.04), dur: 0.30,
                  dmg: Math.round(30 * mult.atk), targetId: e.id
                });
              }
              this.cb.sfx && this.cb.sfx('bow');
            }
          });
        }
      }
      this.emitState();
    }

    castSkillAt(skillId, x, y) {
      this.aimSkill = null;
      this.skillCd[skillId] = this.skillMaxCd[skillId];
      const autoCast = !!this._autoCast; // 예약 연사가 부른 시전이면 컷인 배너를 띄우지 않는다
      const mult = this.getUpgradeMultipliers();

      if (skillId === 'barrage') {
        // v0.6: 화염 폭격 — 3파도 다단히트 포탄 세례 + 얼음 파편·불꽃 파티클 + 화면 흔들림 + 연쇄 붓 데미지
        const origin = this.units.find(u => u.role === 'cannon' && u.hp > 0) || this.units.find(u => u.team === 'ally' && u.hp > 0);
        const sx = origin ? origin.x : 180;
        const sy = origin ? origin.y - 12 : 420;
        this.zones.push({ x, y, r: 100, color: 'rgba(232,140,70,0.20)', stroke: '#f0a056', life: 1.7, maxLife: 1.7 });
        this.zones.push({ x, y, r: 74, color: 'rgba(110,200,232,0.12)', stroke: 'rgba(120,214,240,0.75)', life: 1.5, maxLife: 1.5 });
        this.shake = Math.min(12, this.shake + 5.5);
        for (let w = 0; w < 3; w++) {
          this.strikes.push({
            t: 0.04 + w * 0.26,
            fn: () => {
              this.shake = Math.min(13, this.shake + 3.2);
              const n = w === 2 ? 7 : 5;
              for (let i = 0; i < n; i++) {
                const ang = (Math.PI * 2 * i) / n + w * 0.5;
                const dist = i === 0 ? 0 : 22 + Math.random() * 44;
                this.projectiles.push({
                  kind: 'cannon', team: 'ally', sx, sy,
                  tx: x + Math.cos(ang) * dist, ty: y + Math.sin(ang) * dist * 0.62,
                  t: -i * 0.045, dur: 0.36 + w * 0.03,
                  dmg: Math.round((w === 2 ? 66 : 40) * mult.cannon), splash: w === 2 ? 78 : 58, element: w === 1 ? 'ice' : 'fire'
                });
              }
              if (w === 0) { this.cb.sfx && this.cb.sfx('cannon'); if (!autoCast) this.cb.onCutin && this.cb.onCutin('barrage'); }
            }
          });
        }
      }

      if (skillId === 'heal') {
        this.zones.push({ x, y, r: 108, color: 'rgba(114,207,145,0.28)', stroke: '#72cf91', life: 1.5, maxLife: 1.5 });
        this.units.filter(u => u.team === 'ally' && u.hp > 0).forEach((u, i) => {
          if (Math.hypot(u.x - x, u.y - y) <= 118) {
            const amt = Math.round(u.maxHp * 0.36);
            u.hp = Math.min(u.maxHp, u.hp + amt);
            this.floats.push({ x: u.x, y: u.y - 34, text: `+${amt}`, num: amt, plus: true, style: 1, color: '#7ff0a4', life: 1.0, maxLife: 1.0, delay: i * 0.05 });
            this.rings.push({ x: u.x, y: u.y, r: 6, maxR: 30, color: '#7ff0a4', life: 0.6, maxLife: 0.6 });
            this.rings.push({ x: u.x, y: u.y, r: 4, maxR: 20, color: '#c8ffd8', life: 0.45, maxLife: 0.45 });
            for (let k = 0; k < 5; k++) {
              const a = Math.random() * Math.PI * 2;
              this.particles.push({ x: u.x + Math.cos(a) * 10, y: u.y - 8 - Math.random() * 10, vx: Math.cos(a) * 14, vy: -26 - Math.random() * 16, r: 1.8 + Math.random() * 1.6, color: k % 2 ? 'rgba(150,240,170,0.9)' : 'rgba(232,255,210,0.85)', life: 0.6, maxLife: 0.6 });
            }
          }
        });
        this.shake = Math.min(6, this.shake + 1.4);
        this.cb.sfx && this.cb.sfx('heal');
        if (!autoCast) this.cb.onCutin && this.cb.onCutin('heal');
      }

      if (skillId === 'mpheal') {
        // v0.6: 기력 파동 — 3중 확산 파도 링 + 상승하는 수기 파티클 + 연쇄 기력 회복
        this.zones.push({ x, y, r: 112, color: 'rgba(96,200,255,0.34)', stroke: '#9be2ff', life: 1.5, maxLife: 1.5 });
        for (let w = 0; w < 3; w++) {
          this.strikes.push({
            t: 0.03 + w * 0.22,
            fn: () => {
              this.shake = Math.min(8, this.shake + 1.8);
              this.rings.push({ x, y, r: 18, maxR: 124 + w * 14, color: 'rgba(120,216,255,0.95)', life: 0.78, maxLife: 0.78, aura: true });
              this.rings.push({ x, y, r: 8, maxR: 80, color: 'rgba(205,242,255,0.92)', life: 0.58, maxLife: 0.58 });
              this.rings.push({ x, y, r: 4, maxR: 56, color: 'rgba(255,255,255,0.85)', life: 0.42, maxLife: 0.42 });
              this.units.filter(u => u.team === 'ally' && u.hp > 0).forEach((u, i) => {
                if (Math.hypot(u.x - x, u.y - y) > 120) return;
                const add = Math.round(18 * mult.mp);
                const before = u.mp;
                u.mp = Math.min(u.maxMp, u.mp + add);
                const got = Math.round(u.mp - before);
                if (u.maxMp > 0 && got > 0) {
                  this.floats.push({ x: u.x + (Math.random() - 0.5) * 8, y: u.y - 42, text: `기력 +${got}`, color: '#a6e8ff', life: 0.95, maxLife: 0.95, small: true, delay: i * 0.04 });
                  for (let k = 0; k < 7; k++) {
                    this.particles.push({ x: u.x + (Math.random() - 0.5) * 18, y: u.y - 6 - Math.random() * 20, vx: (Math.random() - 0.5) * 24, vy: -36 - Math.random() * 26, r: 1.6 + Math.random() * 1.5, color: k % 2 ? 'rgba(140,222,255,0.95)' : 'rgba(226,248,255,0.9)', life: 0.6, maxLife: 0.6 });
                  }
                }
                this.rings.push({ x: u.x, y: u.y, r: 5, maxR: 26, color: '#6fd0ff', life: 0.5, maxLife: 0.5 });
              });
              // v0.7: 기력 파동에 휩쓸린 적은 주박청음(저항 감소)에 걸린다
              this.units.forEach(e => {
                if (e.team === 'enemy' && e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= 130) this.applyDebuff(e, 6);
              });
              if (w === 0) this.cb.sfx && this.cb.sfx('focus');
            }
          });
        }
        if (!autoCast) this.cb.onCutin && this.cb.onCutin('mpheal');
      }
      this.emitState();
    }

    start() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const loop = (ts) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        if (this.active) {
          if (this.running) this.update(rawDt * this.speed);
          this.render();
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      this.time += dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 22);
      if (this.buffAtkTimer > 0) this.buffAtkTimer = Math.max(0, this.buffAtkTimer - dt);
      Object.keys(this.skillCd).forEach(k => {
        if (this.skillCd[k] > 0) this.skillCd[k] = Math.max(0, this.skillCd[k] - dt);
      });

      // v0.7: 예약 연사 — 쿨이 돌아온 스킬을 자동으로 이어서 시전
      if (this.reserve && !this.outcome) this.updateReserve(dt);

      // v0.6: 예약된 다단히트 타격
      for (let i = this.strikes.length - 1; i >= 0; i--) {
        const s = this.strikes[i];
        s.t -= dt;
        if (s.t <= 0) { this.strikes.splice(i, 1); try { s.fn(); } catch (e) { /* ignore */ } }
      }

      for (const m of this.motes) {
        m.x += m.vx * dt; m.y += m.vy * dt;
        if (m.x > WORLD_W) m.x = 0;
        if (m.y < 0) m.y = WORLD_H;
        if (m.y > WORLD_H) m.y = 0;
      }

      if (this.outcome) return;

      const mult = this.getUpgradeMultipliers();

      for (const u of this.units) {
        if (u.hp <= 0) {
          u.state = 'die';
          u.dieFade = Math.max(0, u.dieFade - dt * 0.9);
          continue;
        }

        u.animPhase += dt * (u.state === 'move' ? 9.5 : 2.6);
        if (u.debuffT > 0) u.debuffT = Math.max(0, u.debuffT - dt);
        u.hitFlash = Math.max(0, u.hitFlash - dt * 4.5);
        u.attackAnim = Math.max(0, u.attackAnim - dt * 3.8);
        u.lungeX *= Math.pow(0.04, dt);
        u.lungeY *= Math.pow(0.04, dt);

        const rateBoost = (u.team === 'ally' && this.buffAtkTimer > 0) ? 1.42 : 1.0;
        u.cdTimer = Math.max(0, u.cdTimer - dt * rateBoost);

        // 보급 우마차(조선 짐꾼): 주변 아군 소량 지속 회복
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
            if (Math.random() < dt * 5) {
              this.particles.push({ x: u.x, y: u.y + 2, vx: -dx * 0.1, vy: -8, r: 3.6, color: 'rgba(196,172,132,0.5)', life: 0.42, maxLife: 0.42 });
            }
            this.regenMp(u, dt);
            continue;
          }
        }

        // 산승: 체력 낮은 아군 자동 치유 (기력 12 소모)
        if (u.role === 'monk') {
          const hurtAlly = this.units
            .filter(a => a.team === 'ally' && a.hp > 0 && a.hp < a.maxHp * 0.92)
            .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
          if (hurtAlly && u.mp >= 12 && Math.hypot(hurtAlly.x - u.x, hurtAlly.y - u.y) <= Math.max(u.range, 150)) {
            u.dir = hurtAlly.x >= u.x ? 1 : -1;
            u.state = 'idle';
            if (u.cdTimer <= 0) {
              u.cdTimer = u.atkCd;
              u.mp = Math.max(0, u.mp - 12);
              u.attackAnim = 1;
              const heal = 36;
              hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + heal);
              this.floats.push({ x: hurtAlly.x, y: hurtAlly.y - 34, text: `+${heal}`, num: heal, plus: true, style: 1, color: '#83f0a7', life: 0.85, maxLife: 0.85 });
              this.rings.push({ x: hurtAlly.x, y: hurtAlly.y, r: 5, maxR: 22, color: '#83f0a7', life: 0.45, maxLife: 0.45 });
              this.projectiles.push({ kind: 'orb', team: 'ally', sx: u.x + u.dir * 8, sy: u.y - 30, tx: hurtAlly.x, ty: hurtAlly.y - 16, t: 0, dur: 0.28, dmg: 0, noHit: true });
            }
            this.regenMp(u, dt);
            continue;
          }
        }

        // 산수술사: 기력(MP) 회복 오라 — 주변 아군 기력 +14 (기력 16 소모)
        if (u.role === 'mpmonk') {
          u.auraCd -= dt;
          if (u.auraCd <= 0 && u.mp >= 16) {
            u.auraCd = 4.4;
            u.mp -= 16;
            u.attackAnim = 1;
            const radius = 185;
            const add = Math.round(14 * mult.mp);
            this.rings.push({ x: u.x, y: u.y, r: 14, maxR: radius, color: 'rgba(111,208,255,0.75)', life: 0.75, maxLife: 0.75, aura: true });
            this.floats.push({ x: u.x, y: u.y - 56, text: '기력 회복', color: '#9fe6ff', life: 1.0, maxLife: 1.0, small: true });
            // 산수술사 도술: 오라 반경의 적에게 주박청음
            this.units.forEach(e => {
              if (e.team === 'enemy' && e.hp > 0 && Math.hypot(e.x - u.x, e.y - u.y) <= radius) this.applyDebuff(e, 4.5);
            });
            this.units.forEach(a => {
              if (a.team !== 'ally' || a.hp <= 0 || a.id === u.id || a.maxMp <= 0) return;
              if (Math.hypot(a.x - u.x, a.y - u.y) > radius) return;
              const before = a.mp;
              a.mp = Math.min(a.maxMp, a.mp + add);
              const got = Math.round(a.mp - before);
              if (got > 0) {
                this.floats.push({ x: a.x + (Math.random() - 0.5) * 8, y: a.y - 42, text: `기력 +${got}`, color: '#8ee0ff', life: 0.8, maxLife: 0.8, small: true });
                for (let k = 0; k < 2; k++) {
                  this.particles.push({ x: a.x + (Math.random() - 0.5) * 12, y: a.y - 8 - Math.random() * 12, vx: 0, vy: -26, r: 1.5, color: 'rgba(150,225,255,0.85)', life: 0.5, maxLife: 0.5 });
                }
              }
            });
          }
        }

        this.regenMp(u, dt);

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
            if (u.role === 'cannon' && u.mp < 10) {
              // 화약·기력 부족: 산수술사의 기력 회복을 기다린다
              continue;
            }
            u.cdTimer = u.atkCd;
            u.attackAnim = 1;
            if (u.role === 'cannon') u.mp = Math.max(0, u.mp - 10);
            this.performAttack(u, target);
          }
        } else if (u.team === 'enemy' || this.auto || this.orderMode === 'attack') {
          if (this.orderMode !== 'hold' || u.team === 'enemy' || this.auto) {
            u.x += (dx / dist) * u.speed * dt;
            u.y += (dy / dist) * u.speed * dt;
            u.state = 'move';
            if (Math.random() < dt * 2.5) {
              this.particles.push({ x: u.x, y: u.y + 2, vx: -dx * 0.06, vy: -6, r: 2.8, color: 'rgba(182,158,118,0.42)', life: 0.3, maxLife: 0.3 });
            }
          }
        } else {
          u.state = 'idle';
        }
      }

      // Soft separation
      for (let i = 0; i < this.units.length; i++) {
        const a = this.units[i];
        if (a.hp <= 0) continue;
        for (let j = i + 1; j < this.units.length; j++) {
          const b = this.units[j];
          if (b.hp <= 0) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const minD = (a.role === 'cart' || b.role === 'cart') ? 28 : (a.role === 'cavalry' || b.role === 'cavalry' || a.role === 'bear' ? 26 : 20);
          if (d > 0.1 && d < minD) {
            const push = (minD - d) * 0.16;
            const nx = dx / d, ny = dy / d;
            a.x -= nx * push; a.y -= ny * push * 0.65;
            b.x += nx * push; b.y += ny * push * 0.65;
          }
        }
        a.x = Math.max(26, Math.min(WORLD_W - 26, a.x));
        a.y = Math.max(66, Math.min(WORLD_H - 22, a.y));
      }

      // Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt / p.dur;
        if (p.t >= 1) {
          if (!p.noHit) this.onProjectileHit(p);
          this.projectiles.splice(i, 1);
        }
      }

      // Particles / rings / zones / floats
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.grav) p.vy += p.grav * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i]; r.life -= dt;
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i]; z.life -= dt;
        if (z.life <= 0) this.zones.splice(i, 1);
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        if (f.delay > 0) { f.delay -= dt; continue; }
        f.life -= dt; f.y -= (f.exp ? 30 : 24) * dt;
        if (f.life <= 0) this.floats.splice(i, 1);
      }

      this.updateCamera(dt);
      if (this.shake > 0) { /* camera shake applied at render */ }

      // 승패 판정
      const aliveEnemies = this.units.filter(u => u.team === 'enemy' && u.hp > 0).length;
      const aliveAllies = this.units.filter(u => u.team === 'ally' && u.hp > 0 && u.role !== 'cart').length;
      if (aliveEnemies === 0) {
        this.outcome = 'win';
        this.cb.sfx && this.cb.sfx('win');
        this.cb.onOutcome && this.cb.onOutcome('win', this.packIdx);
        this.emitState();
      } else if (aliveAllies === 0) {
        this.outcome = 'lose';
        this.cb.onOutcome && this.cb.onOutcome('lose', this.packIdx);
        this.emitState();
      }

      this.hudAccum += dt;
      if (this.hudAccum >= 0.16) {
        this.hudAccum = 0;
        this.emitState();
      }
    }

    regenMp(u, dt) {
      if (u.maxMp > 0) u.mp = Math.min(u.maxMp, u.mp + dt * 1.1);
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
      if (u.kind === 'ranged' || u.kind === 'healer' || u.kind === 'mp') {
        u.lungeX = -u.dir * 3.5;
        this.projectiles.push({
          kind: u.kind === 'ranged' ? 'arrow' : 'orb',
          team: u.team,
          sx: u.x + u.dir * 8,
          sy: u.y - 18,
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
        for (let i = 0; i < 7; i++) {
          this.particles.push({
            x: u.x + u.dir * 16, y: u.y - 12,
            vx: u.dir * (30 + Math.random() * 55), vy: -12 + (Math.random() - 0.5) * 30,
            r: 4 + Math.random() * 5,
            color: i < 2 ? 'rgba(245,180,82,0.9)' : 'rgba(92,86,78,0.6)',
            life: 0.45, maxLife: 0.45
          });
        }
        this.projectiles.push({
          kind: 'cannon', team: u.team, sx: u.x + u.dir * 16, sy: u.y - 14,
          tx: target.x, ty: target.y, t: 0, dur: 0.56, dmg: u.atk, splash: 48
        });
        this.cb.sfx && this.cb.sfx('cannon');
      } else {
        const dx = target.x - u.x, dy = target.y - u.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        u.lungeX = (dx / d) * 11;
        u.lungeY = (dy / d) * 7;
        this.applyDamage(target, u.atk, u.team);
        this.particles.push({
          x: (u.x + target.x) * 0.5, y: (u.y + target.y) * 0.5 - 14,
          vx: (Math.random() - 0.5) * 20, vy: -20,
          r: 10, kind: 'slash', dir: u.dir, color: '#f2e4c4', life: 0.18, maxLife: 0.18
        });
      }
    }

    onProjectileHit(p) {
      if (p.kind === 'cannon') {
        const ice = p.element === 'ice';
        this.shake = Math.min(14, this.shake + ((p.splash || 50) >= 70 ? 7 : 4.4));
        this.rings.push({ x: p.tx, y: p.ty, r: 6, maxR: p.splash || 50, color: ice ? '#8fdcf2' : '#e6a053', life: 0.45, maxLife: 0.45 });
        this.rings.push({ x: p.tx, y: p.ty, r: 3, maxR: (p.splash || 50) * 0.6, color: ice ? 'rgba(200,244,255,0.9)' : 'rgba(255,220,150,0.9)', life: 0.32, maxLife: 0.32 });
        const cnt = p.splash >= 70 ? 22 : 15;
        for (let i = 0; i < cnt; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 30 + Math.random() * 105;
          let col;
          if (ice) col = i < 8 ? 'rgba(150,226,250,0.92)' : (i < 14 ? 'rgba(226,246,255,0.9)' : 'rgba(90,140,170,0.7)');
          else col = i < 6 ? 'rgba(250,160,70,0.95)' : (i < 11 ? 'rgba(255,222,140,0.9)' : (i < 16 ? 'rgba(72,62,54,0.72)' : 'rgba(165,134,92,0.8)'));
          this.particles.push({
            x: p.tx, y: p.ty - 4, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd * 0.55 - 48, grav: 170,
            r: 2.2 + Math.random() * (ice ? 3.4 : 4.6),
            color: col, life: 0.5 + Math.random() * 0.25, maxLife: 0.7
          });
        }
        // 기둥처럼 치솟는 불꽃/서리
        this.particles.push({ x: p.tx, y: p.ty - 8, vx: 0, vy: -70, r: ice ? 9 : 11, color: ice ? 'rgba(220,246,255,0.35)' : 'rgba(255,210,130,0.38)', life: 0.3, maxLife: 0.3 });
        const foeTeam = p.team === 'ally' ? 'enemy' : 'ally';
        let hitIdx = 0;
        this.units.forEach(u => {
          if (u.hp > 0 && u.team === foeTeam && Math.hypot(u.x - p.tx, u.y - p.ty) <= (p.splash || 50)) {
            this.applyDamage(u, p.dmg, p.team, hitIdx * 0.035);
            if (foeTeam === 'enemy') this.applyDebuff(u, 6);
            hitIdx++;
          }
        });
      } else {
        const t = this.units.find(u => u.id === p.targetId && u.hp > 0);
        if (t) {
          this.applyDamage(t, p.dmg, p.team);
          if (p.kind === 'arrow') {
            for (let k = 0; k < 3; k++) {
              this.particles.push({ x: t.x + (Math.random() - 0.5) * 10, y: t.y - 8 - Math.random() * 10, vx: (Math.random() - 0.5) * 26, vy: -18 - Math.random() * 16, grav: 60, r: 2 + Math.random() * 2.2, color: 'rgba(196,170,128,0.6)', life: 0.4, maxLife: 0.4 });
            }
          }
        }
      }
    }

    // v0.7: 주박청음 — 음양술 저주. 적 저항(방어)을 깎아 받는 피해 +22%, 6초 지속
    applyDebuff(u, dur) {
      if (!u || u.team !== 'enemy' || u.hp <= 0) return;
      const fresh = u.debuffT <= 0;
      u.debuffT = Math.max(u.debuffT, dur || 6);
      if (fresh) {
        // 같은 순간 여러 적이 걸려도 글자는 한 번만 띄운다(겹침 방지)
        if (this.time - (this._lastDebuffTxt || -99) > 0.5) {
          this._lastDebuffTxt = this.time;
          this.floats.push({ x: u.x, y: u.y - 58, text: '주박청음', color: '#d9a6ff', purple: true, life: 1.1, maxLife: 1.1, small: true, delay: 0.05 });
        }
        this.rings.push({ x: u.x, y: u.y, r: 6, maxR: 36, color: '#b47cff', life: 0.55, maxLife: 0.55 });
      }
    }

    applyDamage(target, rawDmg, attackerTeam, delay) {
      // v0.7: 주박청음(저항 감소) 중인 적은 피해 +22%
      const shred = target.debuffT > 0 ? 1.22 : 1;
      const dmg = Math.max(4, Math.round((rawDmg * shred - target.def * 0.45) * (0.9 + Math.random() * 0.2)));
      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlash = 1;
      target.lungeX += (attackerTeam === 'ally' ? 5 : -5);
      const isCrit = dmg >= rawDmg * 1.04;
      const d0 = delay || 0;
      if (target.team === 'enemy') {
        // v0.7: 거상식 세로 적층 노란 피해 숫자 — 연속 타격일수록 위로 쌓인다 (1353 / 1354 / 1354…)
        const st = this.hitStacks[target.id] || (this.hitStacks[target.id] = { n: 0, last: -99 });
        st.n = (this.time - st.last < 1.3) ? Math.min(st.n + 1, 9) : 0;
        st.last = this.time;
        const col = Math.floor(st.n / 5), row = st.n % 5; // 5개씩 세로로 쌓고 다음 열로
        this.floats.push({
          x: target.x + (col ? (col % 2 ? 24 : -24) : (row % 2 ? 3 : -3)) + (Math.random() - 0.5) * 3,
          y: target.y - 30 - row * 21 - d0 * 24,
          text: isCrit ? `${dmg}!` : `${dmg}`,
          num: dmg, yellow: true, crit: isCrit, big: isCrit || row >= 2,
          color: isCrit ? '#ffef6b' : '#ffe14a',
          life: 0.95, maxLife: 0.95, delay: d0
        });
        if (row >= 1) this.shake = Math.min(9, this.shake + 1.0); // 다단히트 미세 화면 흔들림
      } else {
        this.floats.push({
          x: target.x + (Math.random() - 0.5) * 16,
          y: target.y - 34 - d0 * 30,
          text: isCrit ? `${dmg}!` : `${dmg}`,
          num: dmg, style: isCrit ? 2 : 0, crit: isCrit,
          color: '#ff9482',
          life: 0.78, maxLife: 0.78, big: isCrit, delay: d0
        });
      }
      if (target.hp <= 0) {
        const wasEnemy = target.team === 'enemy';
        for (let k = 0; k < 5; k++) {
          this.particles.push({
            x: target.x + (Math.random() - 0.5) * 12, y: target.y - 8 - Math.random() * 14,
            vx: (Math.random() - 0.5) * 34, vy: -18 - Math.random() * 20, grav: 60,
            r: 2.5 + Math.random() * 3, color: 'rgba(170,140,100,0.7)', life: 0.5, maxLife: 0.5
          });
        }
        if (wasEnemy && attackerTeam === 'ally') {
          // v0.6: 보라색 떠오르는 +EXP + 실시간 아이템 드랍 알림
          this.killCount++;
          const stage = window.MSR_DATA.monsterPacks[this.packIdx] || window.MSR_DATA.monsterPacks[0];
          const xpGain = Math.max(8, Math.round((stage.xp || 60) / Math.max(1, stage.enemies.length)));
          this.floats.push({
            x: target.x, y: target.y - 50, text: `+${xpGain} EXP`, exp: true, color: '#d4b0ff',
            life: 1.15, maxLife: 1.15, big: true, delay: 0.12
          });
          const junk = stage.junk || [];
          if (junk.length && (this.killCount === 1 || Math.random() < 0.6)) {
            const j = junk[(this.killCount - 1) % junk.length];
            const jd = (window.MSR_DATA.junkItems.find(x => x.id === j.id) || { name: j.id });
            this.cb.onDrop && this.cb.onDrop({ itemId: j.id, name: jd.name, qty: 1 });
          }
        }
      }
    }

    // ════════════════════════════════════════════════════════════
    //  RENDER
    // ════════════════════════════════════════════════════════════
    render() {
      const ctx = this.ctx;
      const { w, h, scale, ox, oy } = this.view;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      const shx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
      const shy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
      ctx.translate(ox + shx, oy + shy);
      ctx.scale(scale, scale);

      // 1) 배경
      if (this.bgLoaded) ctx.drawImage(this.bgImg, 0, 0, WORLD_W, WORLD_H);
      else { ctx.fillStyle = '#5c5439'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); }

      // 비네트
      const vig = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.24, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.74);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(26,18,10,0.30)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 2) AoE zones (스킬 장판)
      for (const z of this.zones) {
        const a = z.life / z.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.3);
        ctx.fillStyle = z.color;
        ctx.strokeStyle = z.stroke;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 3) Ground rings (이동·포격·치유·기력 오라)
      for (const r of this.rings) {
        const p = 1 - r.life / r.maxLife;
        const rad = r.r + (r.maxR - r.r) * (1 - Math.pow(1 - p, 2));
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * (r.aura ? 0.9 : 1));
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.aura ? 2.6 : 2.2;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
        if (r.aura) {
          ctx.globalAlpha *= 0.35;
          ctx.fillStyle = r.color;
          ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.58, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 4) 스킬 조준 링
      if (this.aimSkill) {
        const rx = this.aimSkill === 'barrage' ? 92 : (this.aimSkill === 'heal' ? 105 : 110);
        const px = this.pointerWorld.x;
        const py = this.pointerWorld.y;
        const colStroke = this.aimSkill === 'barrage' ? '#62e0f5' : (this.aimSkill === 'heal' ? '#7ef0a2' : '#79d4ff');
        const colFill = this.aimSkill === 'barrage' ? 'rgba(87,199,223,0.16)' : (this.aimSkill === 'heal' ? 'rgba(114,207,145,0.16)' : 'rgba(90,190,255,0.16)');
        const origin = this.units.find(u => u.role === (this.aimSkill === 'barrage' ? 'cannon' : (this.aimSkill === 'heal' ? 'monk' : 'mpmonk')) && u.hp > 0)
          || this.units.find(u => u.id === 'hero' && u.hp > 0);
        if (origin) {
          ctx.save();
          ctx.strokeStyle = 'rgba(87,199,223,0.8)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.time * 30;
          ctx.beginPath(); ctx.moveTo(origin.x, origin.y - 4); ctx.lineTo(px, py); ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = colFill;
        ctx.strokeStyle = colStroke;
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 7]);
        ctx.lineDashOffset = -this.time * 24;
        ctx.beginPath(); ctx.ellipse(px, py, rx, rx * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 5) Y 정렬 유닛
      const sorted = [...this.units].sort((a, b) => a.y - b.y);
      for (const u of sorted) {
        if (u.hp <= 0 && u.dieFade <= 0.02) continue;
        this.drawUnit(ctx, u);
      }

      // 6) 투사체
      for (const p of this.projectiles) {
        if (p.t < 0) continue;
        const t = Math.min(1, p.t);
        const x = p.sx + (p.tx - p.sx) * t;
        const arc = p.kind === 'cannon' ? 88 : (p.kind === 'arrow' ? 32 : 18);
        const y = p.sy + (p.ty - p.sy) * t - Math.sin(t * Math.PI) * arc;
        if (p.kind === 'cannon') {
          ctx.fillStyle = 'rgba(0,0,0,0.26)';
          ctx.beginPath(); ctx.ellipse(x, p.sy + (p.ty - p.sy) * t, 6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e1c1a';
          ctx.beginPath(); ctx.arc(x, y, 5.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f2b866';
          ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 1.7, 0, Math.PI * 2); ctx.fill();
        } else if (p.kind === 'arrow') {
          const ang = Math.atan2(p.ty - p.sy - Math.cos(t * Math.PI) * arc, p.tx - p.sx);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          ctx.strokeStyle = '#3b2b1a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(8, 0); ctx.stroke();
          ctx.fillStyle = '#f2e8cf';
          ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(5.5, -2.6); ctx.lineTo(5.5, 2.6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(240,230,200,0.5)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-15, 0); ctx.stroke();
          ctx.restore();
        } else {
          const col = p.team === 'ally' ? '#8fe4ff' : '#f5da82';
          const g = ctx.createRadialGradient(x, y, 0.5, x, y, 8);
          g.addColorStop(0, 'rgba(255,255,255,0.95)');
          g.addColorStop(0.35, col);
          g.addColorStop(1, 'rgba(120,200,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 7) 파티클 & 참격
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        if (p.kind === 'slash') {
          ctx.strokeStyle = p.color; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(p.x, p.y, 14, p.dir > 0 ? -0.9 : 2.2, p.dir > 0 ? 0.9 : 4.0); ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * a), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 8) 바람 티끌
      ctx.fillStyle = '#f4e6c4';
      for (const m of this.motes) {
        ctx.globalAlpha = m.a;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 9) 브러시 데미지/치유 숫자 (Ahri-Studio n0/n1/n2 0~9 붓글씨 PNG) + 일반 텍스트
      const ART = window.MSR_ART;
      for (const f of this.floats) {
        if (f.delay > 0) continue;
        const a = Math.max(0, Math.min(1, f.life / f.maxLife * 1.4));
        ctx.save();
        ctx.globalAlpha = a;
        if (f.num != null && ART && !f.yellow) {
          const str = (f.plus ? '+' : '') + String(f.num);
          const H = f.crit ? 46 : (f.small ? 20 : 27);
          const style = f.style || 0;
          const items = [];
          let total = 0;
          for (const ch of str) {
            if (ch === '+') { items.push({ text: '+', w: H * 0.42 }); total += H * 0.42; continue; }
            const di = ART.digitImage(style, Number(ch));
            const w = di ? (di.naturalWidth / di.naturalHeight) * H : H * 0.6;
            items.push({ img: di, w, ch });
            total += w + 1.2;
          }
          let dx = f.x - total / 2;
          const pop = f.crit ? 1 + Math.max(0, (f.life / f.maxLife) - 0.72) * 1.3 : 1;
          const dy = f.y - H * (pop - 1) * 0.6;
          ctx.imageSmoothingEnabled = true;
          for (const it of items) {
            if (it.img) ctx.drawImage(it.img, dx, dy - H, it.w * pop, H * pop);
            else {
              ctx.font = `900 ${H * 0.9}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
              ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,9,0.9)'; ctx.strokeText(it.text, dx, dy - 2);
              ctx.fillStyle = '#f2d27c'; ctx.fillText(it.text, dx, dy - 2);
            }
            dx += it.w * pop + 1.2;
          }
        } else {
          const size = f.exp ? 15 : (f.yellow ? (f.big ? 23 : 19) : (f.small ? 10.5 : (f.big ? 16 : 13)));
          const pop = f.yellow ? 1 + Math.max(0, (f.life / f.maxLife) - 0.78) * 1.6 : 1;
          ctx.font = `${(f.exp || f.yellow) ? 900 : 700} ${size * pop}px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = f.yellow ? 4.4 : (f.small ? 2.6 : 3.6);
          ctx.strokeStyle = f.exp ? 'rgba(34,16,56,0.92)' : (f.yellow ? 'rgba(22,14,6,0.95)' : 'rgba(20,14,9,0.9)');
          ctx.lineJoin = 'round';
          ctx.strokeText(f.text, f.x, f.y);
          if (f.exp) { ctx.shadowColor = 'rgba(190,128,255,0.9)'; ctx.shadowBlur = 8; }
          if (f.purple) { ctx.shadowColor = 'rgba(170,110,255,0.95)'; ctx.shadowBlur = 7; }
          if (f.yellow) { ctx.shadowColor = 'rgba(255,170,40,0.45)'; ctx.shadowBlur = 6; }
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }

      ctx.restore();
      this.renderMinimap();
    }

    drawUnit(ctx, u) {
      const selected = u.team === 'ally' && this.selectedIds.has(u.id);
      const moving = u.state === 'move';
      const bob = moving ? Math.abs(Math.sin(u.animPhase)) * 2.8 : Math.sin(u.animPhase) * 0.6;
      const sway = moving ? Math.sin(u.animPhase) * 0.05 : 0;
      const big = u.role === 'cart' || u.role === 'cavalry' || u.role === 'bear' || u.role === 'beast' || u.role === 'tiger' || u.role === 'banditboss' || u.role === 'marauder' || u.role === 'wokou';

      ctx.save();
      ctx.translate(u.x + u.lungeX, u.y + u.lungeY);

      // v0.7: 주박청음(저항 감소) — 발밑 보라 원진 + 회전 부적 표식
      if (u.hp > 0 && u.team === 'enemy' && u.debuffT > 0) {
        const rr = big ? 27 : 21;
        const pulse = 0.72 + 0.28 * Math.sin(this.time * 5 + u.animPhase);
        ctx.save();
        ctx.globalAlpha = Math.min(1, 0.6 + u.debuffT * 0.1) * pulse;
        ctx.strokeStyle = '#b47cff';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, 1.4, rr, rr * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(150,90,235,0.16)';
        ctx.beginPath(); ctx.ellipse(0, 1.4, rr, rr * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(205,160,255,0.9)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]); ctx.lineDashOffset = this.time * 26;
        ctx.beginPath(); ctx.ellipse(0, 1.4, rr + 5, rr * 0.5 + 2.8, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e0bcff';
        for (let i = 0; i < 4; i++) {
          const a = this.time * 1.5 + i * Math.PI / 2;
          const px = Math.cos(a) * (rr + 5), py = 1.4 + Math.sin(a) * (rr * 0.5 + 2.8);
          ctx.beginPath(); ctx.moveTo(px, py - 4.6); ctx.lineTo(px + 3.4, py); ctx.lineTo(px, py + 4.6); ctx.lineTo(px - 3.4, py); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      if (u.hp <= 0) {
        ctx.globalAlpha = Math.max(0, u.dieFade);
        ctx.translate(0, (1 - u.dieFade) * 4);
        ctx.rotate(u.dir * 1.2);
        ctx.scale(0.92, 0.92);
      }

      // 선택/진영 링 + v0.5 부드러운 타원형 접지 그림자
      if (u.hp > 0) {
        const rx = u.role === 'cart' ? 24 : (u.role === 'beast' ? 26 : (big ? 20 : 14));
        const ry = u.role === 'cart' ? 11 : (u.role === 'beast' ? 12 : (big ? 9 : 6.4));
        if (window.MSR_Sprite && window.MSR_Sprite.softShadow) window.MSR_Sprite.softShadow(ctx, 0, 1.8, rx * 1.08, ry * 1.08, 0.58);
        else { ctx.fillStyle = 'rgba(22,16,9,0.42)'; ctx.beginPath(); ctx.ellipse(0, 1.6, rx * 0.86, ry * 0.9, 0, 0, Math.PI * 2); ctx.fill(); }
        // v0.6: 선택 유닛 노란 사거리/선택 링
        if (selected) {
          const rr = Math.max(u.range || 50, 66);
          ctx.save();
          ctx.fillStyle = 'rgba(255,212,90,0.07)';
          ctx.strokeStyle = 'rgba(255,212,90,0.62)';
          ctx.lineWidth = 1.8; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -this.time * 16;
          ctx.beginPath(); ctx.ellipse(0, 1.4, rr, rr * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = selected ? '#ffd45a' : (u.team === 'ally' ? 'rgba(92,226,120,0.92)' : 'rgba(224,82,68,0.72)');
        ctx.lineWidth = selected ? 3 : 1.8;
        ctx.beginPath(); ctx.ellipse(0, 1.4, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        if (selected) {
          ctx.strokeStyle = 'rgba(255,212,90,0.4)';
          ctx.lineWidth = 5.5;
          ctx.beginPath(); ctx.ellipse(0, 1.4, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,232,150,0.85)';
          ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.lineDashOffset = this.time * 20;
          ctx.beginPath(); ctx.ellipse(0, 1.4, rx + 6, ry + 3, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 정식 스프라이트 훅 (spriteUrl 이미지가 있으면 즉시 교체)
      if (u.spriteUrl && this.spriteCache[u.spriteUrl] && this.spriteCache[u.spriteUrl].complete) {
        const img = this.spriteCache[u.spriteUrl];
        ctx.save();
        ctx.scale(u.dir, 1);
        ctx.drawImage(img, -24, -50 - bob, 48, 48);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(0, -bob);
        ctx.rotate(sway);
        ctx.scale(u.dir, 1);
        if (window.MSR_Sprite) {
          window.MSR_Sprite.unit(ctx, u.role, {
            phase: u.animPhase, moving, attackAnim: u.attackAnim, time: this.time, variant: u.variant
          });
        }
        ctx.restore();
      }

      // 피격 백색 섬광
      if (u.hitFlash > 0.12 && u.hp > 0) {
        ctx.save();
        ctx.globalAlpha = u.hitFlash * 0.5;
        ctx.fillStyle = '#fff4dc';
        ctx.beginPath(); ctx.ellipse(0, -22, 13, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 머리 위 HP 바 (+ 아군 MP 바) — v0.4: 스프라이트 높이(MSR_ART.SPRITE_SIZE)에 맞춰 머리 위에 띄운다
      if (u.hp > 0) {
        const showHp = u.team === 'ally' || u.hp < u.maxHp || big;
        if (showHp) {
          const bw = u.role === 'beast' ? 52 : (u.role === 'bear' ? 40 : (u.role === 'tiger' ? 42 : (big ? 34 : 28)));
          const bh = 3.6;
          const bx = -bw / 2;
          const sprH = (window.MSR_ART && window.MSR_ART.SPRITE_SIZE[window.MSR_ART.spriteKeyForRole(u.role, u.variant)]) || 0;
          const by = sprH ? -(sprH + 8) : (u.role === 'cavalry' ? -64 : (u.role === 'cart' ? -40 : (u.role === 'beast' ? -84 : (u.role === 'bear' ? -56 : (u.role === 'tiger' ? -64 : (u.role === 'hound' ? -36 : (u.role === 'banditboss' ? -54 : (u.role === 'cannon' ? -40 : -51))))))));
          ctx.fillStyle = 'rgba(16,12,8,0.86)';
          ctx.fillRect(bx - 1.2, by - 1.2, bw + 2.4, bh + 2.4);
          const ratio = Math.max(0, u.hp / u.maxHp);
          ctx.fillStyle = u.team === 'ally' ? (ratio < 0.35 ? '#e2a53e' : '#6fce81') : '#dd5a49';
          ctx.fillRect(bx, by, bw * ratio, bh);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(bx, by, bw * ratio, 1.1);
          // 기력(MP) 바
          if (u.team === 'ally' && u.maxMp > 0) {
            const mw = bw - 4;
            const my = by + bh + 1.6;
            ctx.fillStyle = 'rgba(16,12,8,0.82)';
            ctx.fillRect(bx + 2 - 1, my - 1, mw + 2, 3.2);
            ctx.fillStyle = '#5fc0ee';
            ctx.fillRect(bx + 2, my, mw * Math.max(0, u.mp / u.maxMp), 1.9);
          }
        }
      }

      ctx.restore();
    }

    renderMinimap() {
      const m = this.mctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mw = this.mini.width / dpr;
      const mh = this.mini.height / dpr;
      if (mw <= 0 || mh <= 0) return;

      m.clearRect(0, 0, mw, mh);
      if (this.bgLoaded) {
        m.drawImage(this.bgImg, 0, 0, mw, mh);
        m.fillStyle = 'rgba(20,14,10,0.36)';
        m.fillRect(0, 0, mw, mh);
      } else {
        m.fillStyle = '#332d21'; m.fillRect(0, 0, mw, mh);
      }

      // 현재 카메라 시야 사각형
      const halfW = this.view.w / (2 * this.view.scale);
      const halfH = this.view.h / (2 * this.view.scale);
      const vx = ((this.cam.x - halfW) / WORLD_W) * mw;
      const vy = ((this.cam.y - halfH) / WORLD_H) * mh;
      m.strokeStyle = 'rgba(244,230,200,0.55)';
      m.lineWidth = 1;
      m.strokeRect(Math.max(0, vx), Math.max(0, vy), Math.min(mw, (halfW * 2 / WORLD_W) * mw), Math.min(mh, (halfH * 2 / WORLD_H) * mh));

      for (const u of this.units) {
        if (u.hp <= 0) continue;
        const x = (u.x / WORLD_W) * mw;
        const y = (u.y / WORLD_H) * mh;
        m.fillStyle = u.team === 'ally' ? '#63e37c' : '#e05446';
        m.beginPath();
        m.arc(x, y, u.role === 'hero' || u.role === 'bear' || u.role === 'banditboss' ? 3 : 2.1, 0, Math.PI * 2);
        m.fill();
      }
    }

    emitState() {
      if (!this.cb.onState) return;
      const stage = window.MSR_DATA.monsterPacks[this.packIdx];
      const selUnit = this.units.find(u => u.team === 'ally' && this.selectedIds.has(u.id)) || null;
      this.cb.onState({
        packIdx: this.packIdx,
        packTitle: `${stage.name} · ${stage.foe} Lv.${stage.lv}`,
        allyAlive: this.units.filter(u => u.team === 'ally' && u.hp > 0).length,
        allyTotal: this.units.filter(u => u.team === 'ally').length,
        enemyAlive: this.units.filter(u => u.team === 'enemy' && u.hp > 0).length,
        enemyTotal: stage.enemies.length,
        speed: this.speed,
        auto: this.auto,
        reserve: this.reserve,
        squadGroup: this.squadGroup,
        orderMode: this.orderMode,
        aimSkill: this.aimSkill,
        selectedIds: Array.from(this.selectedIds),
        selected: selUnit ? {
          id: selUnit.id, role: selUnit.role, name: selUnit.label || selUnit.name,
          hp: Math.round(selUnit.hp), maxHp: selUnit.maxHp, mp: Math.round(selUnit.mp), maxMp: selUnit.maxMp,
          atk: selUnit.atk, def: selUnit.def, count: this.selectedIds.size
        } : null,
        skillCd: { ...this.skillCd },
        units: this.units.filter(u => u.team === 'ally').map(u => ({
          id: u.id, role: u.role, label: u.label, hp: u.hp, maxHp: u.maxHp, mp: Math.round(u.mp), maxMp: u.maxMp,
          atk: u.atk, def: u.def
        }))
      });
    }
  }

  window.MSR_BattleEngine = BattleEngine;
})();
