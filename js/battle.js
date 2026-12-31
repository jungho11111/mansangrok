/* 만상록 — 클래식 12인 전투 (BattleScene) : Phaser 3 60fps · 부대지정 · 예약 연사 · 저항 디버프 · 화살/흙먼지/노란 숫자 */
(function () {
  const U = MSR.util;
  const FONT = '"Noto Sans CJK KR", "Noto Serif CJK KR", sans-serif';
  // 적 무리 초기 진형 = 좌측/좌하단 3열 대각선 (아군 우측/우상단과 대각선으로 대치) — 원조 거상 전투 구도
  const ENEMY_SLOTS = [
    [557, 488], [586, 563], [614, 637], [643, 712],
    [494, 512], [522, 587], [551, 662], [579, 736],
    [430, 536], [459, 611], [487, 686], [516, 761],
  ];
  const TARGET_H = 100;   // 모든 인간형 유닛의 렌더 키 기준(px) — 주인공 8방향(≈100px)과 등신 통일

  class BattleScene extends Phaser.Scene {
    constructor() { super('Battle'); }

    init(data) {
      this.packId = data.packId || 'p2';
      this.packName = data.packName || '산적과 늑대';
      this.members = data.members || ['bandit', 'bandit', 'bandit2', 'wolf', 'wolf'];
    }

    create() {
      const map = this.cache.json.get('battleMap');
      this.map = map; this.W = map.width; this.H = map.height;
      this.st = MSR.state;
      this.D = MSR_DATA;
      this.add.image(0, 0, 'battle_ground').setOrigin(0, 0).setDepth(-1000);

      // 구름 그림자
      this.clouds = [];
      [[360, 200, 2.6, 8], [980, 520, 2.2, 11], [1500, 260, 2.4, 9], [760, 820, 1.9, 10]].forEach(([cx, cy, sc, sp]) => {
        this.clouds.push({ img: this.add.image(cx, cy, 'fx_cloud').setScale(sc).setDepth(4000).setAlpha(0.9), sp });
      });

      // ── 상태 ──
      this.units = []; this.allies = []; this.enemies = [];
      this.projectiles = []; this.pendingShots = []; this.floaters = [];
      this.selectedSquad = 0; this.auto = false; this.reserveVolley = false;
      this.outcome = null; this.skillCd = 0; this.pendingPuffs = 0;
      this.killed = 0; this.kills = { wolf: 0, bandit: 0, bandit2: 0, crow: 0 };
      this.lootCoins = 0; this.lootItems = {}; this.selectedUnit = null;
      this.time0 = this.time.now; this._startT = null; this.elapsed = 0;

      // ── 아군 12인 ──
      this.D.ROSTER.forEach((r) => {
        const c = this.D.CLASSES[r.cls];
        const u = this.makeUnit({
          team: 'ally', cls: r.cls, name: r.name || c.name, lv: r.lv, squad: r.squad,
          x: r.x, y: r.y, sprite: c.sprite, portrait: c.portrait,
          hp: c.hp, mp: c.mp, atk: c.atk, resS: c.resS, resM: c.resM, range: c.range,
          canGround: c.canGround, canAir: c.canAir, atkTime: c.atkTime, spd: c.spd,
          role: c.role, isRanged: c.role === '원거리', isMagic: c.role === '마법', isHealer: c.role === '치유',
        });
        this.allies.push(u);
      });
      // ── 적 (무리 구성) ──
      this.members.forEach((m, i) => {
        const md = this.D.MONSTERS[m];
        const [ex, ey] = ENEMY_SLOTS[i % ENEMY_SLOTS.length];
        const u = this.makeUnit({
          team: 'enemy', cls: m, name: md.name, lv: md.lv, squad: 0,
          x: ex, y: ey, sprite: md.sprite, portrait: md.sprite,
          hp: md.hp, mp: 0, atk: md.atk, resS: md.resS, resM: md.resM, range: md.range,
          canGround: md.ground, canAir: md.air, atkTime: md.atkTime, spd: md.spd,
          air: md.air, isRanged: false, isMagic: false, isHealer: false,
        });
        this.enemies.push(u);
      });

      // ── 카메라 ──
      this.cameras.main.setBounds(0, 0, this.W, this.H);
      this.cameras.main.centerOn(map.camera.x, map.camera.y);
      this.cameras.main.fadeIn(240, 0, 0, 0);

      // ── HUD ──
      const hud = MSR.hud;
      hud.setScene('Battle');
      hud.buildBattleSlots(this.D.ROSTER, this.D.CLASSES);
      hud.onCommand = (c) => this.onCommand(c);
      hud.onSquad = (n) => this.setSquad(n);
      hud.onSlot = (i) => { const u = this.allies[i]; if (!u) return; this.selectedUnit = u; if (u.alive) this.setSquad(u.squad); MSR.hud.setUnitCard(u); };
      hud.setCmdState({ volley: false, auto: false, spell: false, break: false });
      hud.setSquad(0);
      this.selectedUnit = this.allies[0];
      hud.setUnitCard(this.selectedUnit);
      hud.setBattleTimer(0);
      hud.setBattleBuffs([]);
      hud.resetDropUi();
      U.$('battlePackName').textContent = this.packName;
      U.$('battleKills').textContent = `0 / ${this.enemies.length}`;
      U.$('resultPanel').classList.add('hidden');
      this.updateSelectionVisual();

      // ── 미니맵 ──
      this.minimap = hud.setMinimap('battle', map);

      // ── 입력 ──
      this.input.on('pointerdown', (p) => this.onPointer(p));
      this.keys = this.input.keyboard.addKeys('ONE,TWO,THREE,FOUR,SPACE,ESC');

      this._lastT = 0;
      MSR.battle = this;
      MSR.app = { scene: 'Battle' };
      this.events.on('shutdown', () => { this.input.off('pointerdown'); });
    }

    // ═══════ 유닛 생성 ═══════
    makeUnit(d) {
      const air = !!d.air;
      const isWolf = d.sprite === 'wolf';
      const isCrow = d.sprite === 'crow';
      // 주인공(상단주)만 Blender 8방향 시트(걷기·대기·공격) 사용
      const use8 = d.cls === 'hero' && d.team === 'ally' && MSR8.has('hero', 'walk') && MSR8.has('hero', 'idle') && MSR8.has('hero', 'attack');
      let sprite, scale;
      if (use8) {
        const info = MSR8.info('hero', 'idle');
        scale = MSR8.heroScale;
        sprite = this.add.sprite(d.x, d.y, info.imgKey, 'dS_0').setOrigin(info.anchor[0], info.anchor[1])
          .setScale(scale * info.scaleCorr).setDepth(d.y + 1);
      } else {
        sprite = this.add.image(d.x, d.y - (air ? 42 : 0), 'sp_' + d.sprite).setOrigin(0.5, 0.94).setDepth(d.y + 1);
        if (d.team === 'enemy' && !air) sprite.setFlipX(true);
        // 인간형은 전원 같은 키(TARGET_H)로 통일 — 승려·짐꾼·산적 등 유독 크거나 작은 유닛 제거
        scale = isWolf ? 0.82 : (isCrow ? 1.0 : TARGET_H / sprite.height);
        sprite.setScale(scale);
      }
      const shadow = this.add.image(d.x, d.y - 1, 'fx_shadow').setDepth(d.y - 2).setAlpha(0.82)
        .setScale(air ? 0.42 : (isWolf ? 0.8 : 0.76), air ? 0.3 : (isWolf ? 0.56 : 0.7));
      const ring = this.add.image(d.x, d.y - 1, d.team === 'ally' ? 'fx_ring' : 'fx_ring_red').setDepth(d.y - 3)
        .setScale(isWolf ? 0.62 : 0.74, isWolf ? 0.6 : 0.72).setAlpha(d.team === 'ally' ? 1 : 0);
      const topOff = air ? 42 + 34 : (use8 ? TARGET_H : sprite.displayHeight * 0.94);
      const lvText = this.add.text(d.x, d.y - topOff - 6, 'Lv.' + d.lv, {
        fontFamily: FONT, fontSize: d.team === 'ally' ? '12px' : '11.5px', fontStyle: 'bold', color: '#fff4dc', stroke: '#1a1108', strokeThickness: 4,
      }).setOrigin(0.5, 1).setDepth(6500);
      const u = {
        team: d.team, cls: d.cls, name: d.name, lv: d.lv, squad: d.squad || 0, portrait: d.portrait || d.sprite,
        x: d.x, y: d.y, homeX: d.x, homeY: d.y, air,
        hp: d.hp, maxHp: d.hp, mp: d.mp, maxMp: d.mp || 1, atk: d.atk, resS: d.resS, resM: d.resM,
        range: d.range, canGround: d.canGround, canAir: d.canAir, atkTime: d.atkTime, spd: d.spd,
        role: d.role, isRanged: !!d.isRanged, isMagic: !!d.isMagic, isHealer: !!d.isHealer,
        atkTimer: U.rand(0.15, 0.6), target: null, moveGoal: null,
        debS: 0, debM: 0, alive: true, phase: Math.random() * 6.28,
        lunge: 0, lungeDX: 0, lungeDY: 0, castT: 0, flashT: 0,
        sprite, shadow, ring, lvText, scale, isWolf, eight: use8,
        dir: 'S', atkDir: null, atkAnimT: 0, curAnim: null, stepped: false, lastDx: 0, lastDy: 0,
        topOff8: TARGET_H,
      };
      this.units.push(u);
      return u;
    }

    // ═══════ 선택 / 명령 ═══════
    setSquad(n) {
      this.selectedSquad = n;
      MSR.hud.setSquad(n);
      if (this.selectedUnit && (!this.selectedUnit.alive || (n !== 0 && this.selectedUnit.squad !== n))) {
        const cand = this.allies.find((a) => a.alive && (n === 0 || a.squad === n));
        if (cand) this.selectedUnit = cand;
      }
      this.updateSelectionVisual();
    }
    updateSelectionVisual() {
      const sq = this.selectedSquad;
      this.allies.forEach((u) => {
        if (!u.alive) return;
        const sel = sq === 0 || u.squad === sq;
        u.ring.setAlpha(sel ? 1 : 0.25);
        const base = u.isWolf ? 0.62 : 0.74;
        u.ring.setScale(sel ? base * 1.06 : base * 0.9, sel ? (u.isWolf ? 0.6 : 0.72) * 1.06 : (u.isWolf ? 0.6 : 0.72) * 0.9);
      });
    }
    selectedAllies() { const sq = this.selectedSquad; return this.allies.filter((u) => u.alive && (sq === 0 || u.squad === sq)); }

    onPointer(p) {
      if (this.outcome) return;
      const wp = this.cameras.main.getWorldPoint(p.x, p.y);
      const wx = wp.x, wy = wp.y;
      // 적 클릭?
      let clicked = null, bd = 1e9;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const cx = e.x, cy = e.y - (e.air ? 52 : 36);
        const d = Math.hypot(wx - cx, wy - cy);
        if (d < (e.air ? 44 : 40) && d < bd) { bd = d; clicked = e; }
      });
      const sel = this.selectedAllies();
      if (clicked) {
        sel.forEach((u) => { if (this.canHit(u, clicked)) { u.target = clicked; u.moveGoal = null; } });
        this.markTarget(clicked);
        return;
      }
      // 이동
      const n = sel.length;
      sel.forEach((u, i) => {
        const col = i % 4, row = Math.floor(i / 4);
        const ox = (col - Math.min(3, n - 1) / 2) * 34 - row * 10;
        const oy = (row - 0.5) * 30;
        u.moveGoal = { x: U.clamp(wx + ox, 50, this.W - 50), y: U.clamp(wy + oy, 90, this.H - 30) };
        u.target = null;
      });
      const mk = this.add.image(wx, wy, 'fx_ring').setDepth(-50).setAlpha(0.8).setScale(0.7).setTint(0xbfe8a0);
      this.tweens.add({ targets: mk, alpha: 0, scale: 1.05, duration: 420, onComplete: () => mk.destroy() });
    }

    markTarget(t) {
      const r = this.add.image(t.x, t.y - 1, 'fx_ring_red').setDepth(t.y - 3).setScale(0.9).setAlpha(1);
      this.tweens.add({ targets: r, alpha: 0, scale: 1.3, duration: 420, onComplete: () => r.destroy() });
    }

    onCommand(cmd) {
      if (this.outcome) return;
      const sel = this.selectedAllies();
      if (cmd === 'attack') {
        sel.forEach((u) => {
          const t = this.nearestEnemy(u, true);
          if (t) { u.target = t; u.moveGoal = null; }
        });
        U.toast('공격!', 700);
      } else if (cmd === 'move') {
        U.toast('이동할 지점을 누르세요', 900);
      } else if (cmd === 'stop') {
        sel.forEach((u) => { u.target = null; u.moveGoal = null; });
        U.toast('정지', 700);
      } else if (cmd === 'rally') {
        const h = this.allies[0];
        sel.forEach((u, i) => {
          const a = (i / Math.max(1, sel.length)) * Math.PI * 2;
          u.moveGoal = { x: U.clamp(h.x + Math.cos(a) * 70, 40, this.W - 40), y: U.clamp(h.y + Math.sin(a) * 50, 80, this.H - 30) };
          u.target = null;
        });
        U.toast('집결!', 700);
      } else if (cmd === 'spell') this.castJubak();
      else if (cmd === 'break') this.castHeoyeong();
      else if (cmd === 'volley') {
        this.reserveVolley = !this.reserveVolley;
        MSR.hud.setCmdState({ volley: this.reserveVolley });
        U.toast(this.reserveVolley ? '예약 연사 — 각궁수가 세 발을 예약해 쏩니다' : '예약 연사 해제', 1300);
      } else if (cmd === 'auto') {
        this.auto = !this.auto;
        MSR.hud.setCmdState({ auto: this.auto });
        U.toast(this.auto ? 'AUTO 전투 — 자동으로 적을 찾아 싸웁니다' : 'AUTO 전투 해제', 1300);
      }
    }

    // ═══════ 스킬: 주박청음 / 허영갑주 ═══════
    castJubak() {
      const tao = this.allies.find((u) => u.alive && u.cls === 'taoist');
      if (!tao) { U.toast('도술사가 쓰러졌습니다', 1000); return; }
      if (this.skillCd > 0) return;
      if (tao.mp < 25) { U.toast('도술사의 마력이 부족합니다', 1000); return; }
      const tgt = this.pickSkillCenter(tao);
      if (!tgt) return;
      tao.mp -= 25; this.skillCd = 1.1; tao.castT = 0.5;
      let n = 0;
      this.enemies.forEach((e) => { if (e.alive && U.dist(e.x, e.y, tgt.x, tgt.y) < 108) { e.debM = 8; n++; } });
      this.debuffBurst(tgt.x, tgt.y, 0x7fa4ff, '주박청음', 2.4);
      U.toast(`주박청음 — 마법 저항 감소 (적 ${n}명)`, 1200);
    }
    castHeoyeong() {
      const hero = this.allies.find((u) => u.alive && u.cls === 'hero');
      if (!hero) return;
      if (this.skillCd > 0) return;
      if (hero.mp < 20) { U.toast('주인공의 마력이 부족합니다', 1000); return; }
      const tgt = this.pickSkillCenter(hero);
      if (!tgt) return;
      hero.mp -= 20; this.skillCd = 1.1; hero.castT = 0.5;
      if (hero.eight) { hero.atkAnimT = 0.6; hero.atkDir = MSR8.dirFromVec(tgt.x - hero.x, tgt.y - hero.y); hero.curAnim = null; }
      let n = 0;
      this.enemies.forEach((e) => { if (e.alive && U.dist(e.x, e.y, tgt.x, tgt.y) < 98) { e.debS = 8; n++; } });
      this.debuffBurst(tgt.x, tgt.y, 0xffa050, '허영갑주', 2.2);
      U.toast(`허영갑주 — 타격 저항 감소 (적 ${n}명)`, 1200);
    }
    pickSkillCenter(caster) {
      // 선택 부대가 노리는 적 → 없으면 가장 가까운 적
      const sel = this.selectedAllies();
      for (const u of sel) if (u.target && u.target.alive) return u.target;
      return this.nearestEnemy(caster, true);
    }
    debuffBurst(x, y, color, label, scaleTo) {
      const r = this.add.image(x, y - 6, 'fx_ring').setDepth(y + 20).setTint(color).setScale(0.8).setAlpha(0.95);
      this.tweens.add({ targets: r, scale: scaleTo, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
      const t = this.add.text(x, y - 86, label, { fontFamily: FONT, fontSize: '13px', fontStyle: 'bold', color: '#' + color.toString(16).padStart(6, '0'), stroke: '#1a1108', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(7000);
      this.tweens.add({ targets: t, y: y - 112, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
    }

    canHit(u, t) {
      if (t.air) return u.canAir;
      return u.canGround;
    }
    nearestEnemy(u, validOnly) {
      let best = null, bd = 1e9;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        if (validOnly && !this.canHit(u, e)) return;
        // 이미 여러 아군이 노리는 적은 살짝 멀게 쳐서 편성 전체가 흩어져 붙게 한다
        let load = 0;
        this.allies.forEach((a) => { if (a !== u && a.alive && a.target === e) load++; });
        const d = U.dist(u.x, u.y, e.x, e.y) + load * 85;
        if (d < bd) { bd = d; best = e; }
      });
      return best;
    }
    nearestAlly(e) {
      let best = null, bd = 1e9;
      this.allies.forEach((a) => {
        if (!a.alive) return;
        // 여러 적이 같은 아군에게 몰리지 않게 이미 붙은 적 수만큼 살짝 멀게 친다
        let load = 0;
        this.enemies.forEach((o) => { if (o !== e && o.alive && o.target === a) load++; });
        const d = U.dist(e.x, e.y, a.x, a.y) + load * 95;
        if (d < bd) { bd = d; best = a; }
      });
      return best;
    }

    // ═══════ update ═══════
    update(time, delta) {
      let dt = this._lastT ? (time - this._lastT) / 1000 : 1 / 60; this._lastT = time;
      dt = Math.min(Math.max(dt, 0), 0.12);
      const t = time / 1000;
      if (this._startT == null) this._startT = time;
      this.elapsed = (time - this._startT) / 1000;
      this.clouds.forEach((c) => { c.img.x += c.sp * dt; if (c.img.x > this.W + 560) c.img.x = -560; });
      this.skillCd = Math.max(0, this.skillCd - dt);

      // 예약 연사 대기열
      for (let i = this.pendingShots.length - 1; i >= 0; i--) {
        const s = this.pendingShots[i]; s.t -= dt;
        if (s.t <= 0) { this.pendingShots.splice(i, 1); if (s.u.alive && s.tgt.alive) this.fireArrow(s.u, s.tgt); }
      }
      // 유닛
      this.units.forEach((u) => this.updateUnit(u, dt, t));
      // 투사체
      this.updateProjectiles(dt);
      // 시각 갱신
      this.units.forEach((u) => this.updateUnitVisual(u, dt, t));

      // HUD
      this._hudT = (this._hudT || 0) + dt;
      if (this._hudT > 0.08) {
        this._hudT = 0;
        MSR.hud.updateBattleSlots(this.allies, this.selectedSquad);
        const cardU = (this.selectedUnit && (this.selectedUnit.alive || !this.selectedUnit.alive)) ? this.selectedUnit : this.allies[0];
        MSR.hud.setUnitCard(cardU);
        MSR.hud.setBattleTimer(this.elapsed);
        // 좌상단 버프 아이콘 (AUTO · 예약 연사 · 주박청음 · 허영갑주 — 남은 시간)
        const buffs = [];
        if (this.auto) buffs.push({ icon: 'auto', txt: 'AUTO' });
        if (this.reserveVolley) buffs.push({ icon: 'volley', txt: '연사' });
        let dm = 0, ds = 0;
        this.enemies.forEach((e) => { if (e.alive) { if (e.debM > dm) dm = e.debM; if (e.debS > ds) ds = e.debS; } });
        if (dm > 0) buffs.push({ icon: 'spell', txt: Math.ceil(dm) + 's' });
        if (ds > 0) buffs.push({ icon: 'break', txt: Math.ceil(ds) + 's' });
        MSR.hud.setBattleBuffs(buffs);
        this.drawMinimap();
      }
      // 승패
      if (!this.outcome) {
        if (this.enemies.every((e) => !e.alive)) this.finish('win');
        else if (this.allies.every((a) => !a.alive)) this.finish('lose');
      }
      // 스페이스 = AUTO 토글 (편의)
      if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) this.onCommand('auto');
      const K = this.keys;
      if (Phaser.Input.Keyboard.JustDown(K.ONE)) this.setSquad(1);
      if (Phaser.Input.Keyboard.JustDown(K.TWO)) this.setSquad(2);
      if (Phaser.Input.Keyboard.JustDown(K.THREE)) this.setSquad(3);
      if (Phaser.Input.Keyboard.JustDown(K.FOUR)) this.setSquad(4);
    }

    updateUnit(u, dt, t) {
      if (!u.alive) return;
      u.stepped = false;
      u.atkTimer -= dt; u.debS = Math.max(0, u.debS - dt); u.debM = Math.max(0, u.debM - dt);
      u.castT = Math.max(0, u.castT - dt); u.flashT = Math.max(0, u.flashT - dt); u.lunge = Math.max(0, u.lunge - dt);

      // 승려: 치유 (마력이 되는 대로)
      if (u.isHealer) {
        if (u.atkTimer <= 0 && u.mp >= 12) {
          let worst = null, wr = 1;
          this.allies.forEach((a) => { if (a.alive && a.hp < a.maxHp) { const r = a.hp / a.maxHp; if (r < wr) { wr = r; worst = a; } } });
          if (worst) {
            u.atkTimer = 2.3; u.mp -= 12; u.castT = 0.4;
            const heal = 26 + Math.round(U.rand(0, 6));
            worst.hp = Math.min(worst.maxHp, worst.hp + heal);
            this.floatText(worst.x, worst.y - 70, '+' + heal, '#9fe07a', 15);
            this.puff(worst.x, worst.y - 30, 0.55, 0.5, 0.35, 0xbfe8a0);
          } else u.atkTimer = 0.6;
        }
        return;
      }

      // 적 AI: 항상 가장 가까운 아군 추격
      if (u.team === 'enemy') {
        if (!u.target || !u.target.alive) u.target = this.nearestAlly(u);
      } else if (this.auto) {
        if (!u.target || !u.target.alive || !this.canHit(u, u.target)) {
          const t2 = this.nearestEnemy(u, true);
          if (t2) u.target = t2;
        }
      }

      // 지상 유닛 겹침 완화 (서로 부드럽게 밀어냄 — 최소 간격 48px, 뭉치지 않고 전열을 이룬다)
      if (!u.air) {
        let px = 0, py = 0;
        for (const o of this.units) {
          if (o === u || !o.alive || o.air) continue;
          const ox = u.x - o.x, oy = (u.y - o.y) * 1.5;
          const od = Math.hypot(ox, oy);
          if (od > 0.1 && od < 50) { const f = (50 - od) / 50; px += ox / od * f; py += oy / od * f; }
        }
        if (px || py) { u.x += px * 96 * dt; u.y += py * 96 * dt; this.clampUnit(u); }
      }

      // 목표 처리
      if (u.target && u.target.alive) {
        if (!this.canHit(u, u.target)) { if (u.team === 'ally') u.target = null; return; }
        const tg = u.target;
        const d = U.dist(u.x, u.y, tg.x, tg.y);
        const stopAt = u.range * (u.isRanged || u.isMagic ? 0.92 : 0.85);
        const melee = !u.air && !u.isRanged && !u.isMagic;
        let tx = tg.x, ty = tg.y, reach = stopAt;
        if (melee) {
          // 근접 유닛은 같은 적 주위에 둘레(링)로 자리를 나눠 선다 — 인원이 많으면 링 반경을 넓혀 몸이 겹치지 않게
          const mates = (u.team === 'ally' ? this.allies : this.enemies).filter((a) => a.alive && a.target === tg && !a.air && !a.isRanged && !a.isMagic);
          const k = Math.max(0, mates.indexOf(u)), n = Math.max(1, mates.length);
          const R = Math.min(84, Math.max(stopAt * 0.95, 30 / Math.sin(Math.PI / Math.max(2, n))));
          const ang = (k / n) * Math.PI * 2 + (u.team === 'ally' ? 2.55 : 0.6);
          tx = tg.x + Math.cos(ang) * R; ty = tg.y + Math.sin(ang) * R * 0.66;
          reach = Math.max(stopAt, R + 4);
        }
        if (d <= reach) {
          // 사거리 안 → 공격
          if (u.atkTimer <= 0) this.doAttack(u, tg);
        } else {
          this.steer(u, tx, ty, dt, melee ? 4 : reach - 8, true);
        }
      } else if (u.moveGoal) {
        const d = U.dist(u.x, u.y, u.moveGoal.x, u.moveGoal.y);
        if (d < 6) u.moveGoal = null;
        else this.steer(u, u.moveGoal.x, u.moveGoal.y, dt, 0, false);
      } else if (u.team === 'ally' && !this.auto) {
        // 대기: 사거리 안에 들어온 적만 자동 반격
        if (u.atkTimer <= 0) {
          const e = this.enemies.find((e) => e.alive && this.canHit(u, e) && U.dist(u.x, u.y, e.x, e.y) <= u.range);
          if (e) this.doAttack(u, e);
        }
      }
    }

    steer(u, tx, ty, dt, stopAt, chase) {
      const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1;
      if (d <= stopAt) return;
      // 유닛끼리 겹침 방지 (최소 간격 54px)
      let px = 0, py = 0;
      if (!u.air) {
        for (const o of this.units) {
          if (o === u || !o.alive || o.air) continue;
          const ox = u.x - o.x, oy = u.y - o.y;
          const od = Math.hypot(ox, oy);
          if (od > 0.1 && od < 58) { px += ox / od * (58 - od) * 1.6; py += oy / od * (58 - od) * 1.6; }
        }
      }
      const spd = u.spd * (u.debS > 0 ? 0.95 : 1);
      let mx = dx / d * spd + px * 6, my = dy / d * spd * 0.86 + py * 6;
      u.x += mx * dt; u.y += my * dt;
      u.stepped = true; u.lastDx = dx; u.lastDy = dy;
      if (chase) u.face = dx < 0 ? -1 : 1;
      this.clampUnit(u);
    }
    clampUnit(u) {
      u.x = U.clamp(u.x, 40, this.W - 40);
      u.y = U.clamp(u.y, u.air ? 80 : 96, this.H - 28);
    }

    doAttack(u, tg) {
      u.atkTimer = u.atkTime * U.rand(0.9, 1.12);
      const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy) || 1;
      u.lunge = 0.18; u.lungeDX = dx / d; u.lungeDY = dy / d;
      if (dx < 0) u.face = -1; else u.face = 1;
      if (u.eight) {
        // 주인공: 공격 방향 8방향으로 Sword_Attack 1회 재생 (world_scale_correction 1.223 배율·발 앵커는 MSR8.apply 가 보정)
        const ai = MSR8.info('hero', 'attack');
        u.atkAnimT = ai ? ai.duration : 0.6;
        u.atkDir = MSR8.dirFromVec(dx, dy);
        u.dir = u.atkDir; u.curAnim = null;
      }
      if (u.isRanged) {
        // 각궁수: 화살 (예약 연사면 3발)
        if (u.team === 'ally' && this.reserveVolley) {
          this.fireArrow(u, tg);
          this.pendingShots.push({ u, tgt: tg, t: 0.13 });
          this.pendingShots.push({ u, tgt: tg, t: 0.26 });
        } else this.fireArrow(u, tg);
        u.atkTimer *= this.reserveVolley ? 1.5 : 1;
      } else if (u.isMagic) {
        this.fireOrb(u, tg);
      } else {
        // 근접: 즉시 타격 + 흙먼지 + 베기 효과
        const kind = 'strike';
        this.puff(tg.x, tg.y - 12, 0.9, 0.5, 0.55);
        this.slashFx(tg.x - dx / d * 12, tg.y - 34, dx, dy);
        this.applyDamage(u, tg, u.atk, kind);
      }
    }

    fireArrow(u, tg) {
      const sx = u.x + (u.face < 0 ? -8 : 8), sy = u.y - 50;
      const ty = tg.y - (tg.air ? 56 : 30);
      const dist = U.dist(sx, sy, tg.x, ty);
      // 가늘고 날렵한 나무 화살 (fx_arrow 64×12, 깃털·작은 쇠촉) — 반투명·소형
      const img = this.add.image(sx, sy, 'fx_arrow').setDepth(5000).setScale(1.0).setAlpha(0.92);
      this.projectiles.push({ type: 'arrow', img, sx, sy, tx: tg.x, ty, t: 0, dur: 0.30 + dist / 2600, arc: 18 + dist * 0.05, src: u, tgt: tg, atk: u.atk, px: sx, py: sy });
      U.Snd.arrow();
    }
    fireOrb(u, tg) {
      const sx = u.x, sy = u.y - 50;
      const img = this.add.image(sx, sy, 'fx_orb').setDepth(5000).setTint(0x9fc6ff);
      this.projectiles.push({ type: 'orb', img, sx, sy, tx: tg.x, ty: tg.y - (tg.air ? 52 : 34), t: 0, dur: 0.34, arc: 6, src: u, tgt: tg, atk: u.atk });
    }

    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt;
        const k = Math.min(1, p.t / p.dur);
        const x = U.lerp(p.sx, p.tx, k), y = U.lerp(p.sy, p.ty, k) - Math.sin(Math.PI * k) * p.arc;
        p.img.setPosition(x, y);
        if (p.type === 'arrow') {
          // 실제 이동 벡터(포물선 접선)를 따라 화살촉이 향하도록 회전
          const vx = x - p.px, vy = y - p.py;
          if (vx || vy) p.img.setRotation(Math.atan2(vy, vx));
          p.px = x; p.py = y;
        }
        if (k >= 1) {
          p.img.destroy(); this.projectiles.splice(i, 1);
          if (p.tgt && p.tgt.alive && p.src.alive) {
            this.puff(p.tx, p.ty + 20, 0.75, 0.45, 0.5);
            if (p.type === 'orb') {
              const orb = this.add.image(p.tx, p.ty, 'fx_ring').setDepth(p.tgt.y + 5).setTint(0x9fc6ff).setScale(0.5).setAlpha(0.9);
              this.tweens.add({ targets: orb, scale: 1.2, alpha: 0, duration: 300, onComplete: () => orb.destroy() });
            }
            this.applyDamage(p.src, p.tgt, p.atk, p.type === 'orb' ? 'magic' : 'strike');
          }
        }
      }
    }

    applyDamage(src, tgt, baseAtk, kind) {
      if (!tgt.alive) return;
      const v = U.rand(0.85, 1.15);
      let res = kind === 'magic' ? tgt.resM * (tgt.debM > 0 ? 0.5 : 1) : tgt.resS * (tgt.debS > 0 ? 0.5 : 1);
      let dmg = Math.max(1, Math.round(baseAtk * v * (1 - res / 165)));
      if (tgt.team === 'enemy' && kind === 'strike' && src.isMagic) dmg = Math.max(1, dmg);
      tgt.hp -= dmg; tgt.flashT = 0.055;
      // 노란 세로 데미지 숫자
      const col = tgt.team === 'enemy' ? '#ffd83a' : '#ff8a6a';
      this.floatText(tgt.x + U.rand(-8, 8), tgt.y - (tgt.air ? 86 : 66), '-' + dmg, col, 18);
      U.Snd.hit();
      if (tgt.hp <= 0) this.kill(tgt, src);
    }

    floatText(x, y, str, color, size) {
      const t = this.add.text(x, y, str, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color, stroke: '#1c1208', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(7000);
      t._born = this.time.now;
      this.floaters.push(t);
      this.tweens.add({ targets: t, y: y - 46, duration: 900, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, delay: 520, duration: 380, onComplete: () => { const i = this.floaters.indexOf(t); if (i >= 0) this.floaters.splice(i, 1); t.destroy(); } });
    }

    slashFx(x, y, dx, dy) {
      const s = this.add.image(x, y, 'fx_slash').setDepth(y + 60).setRotation(Math.atan2(dy, dx)).setAlpha(0.85).setScale(0.9);
      this.tweens.add({ targets: s, alpha: 0, scale: 1.25, duration: 180, onComplete: () => s.destroy() });
    }
    puff(x, y, scale, life, alpha, tint) {
      const d = this.add.image(x, y, 'fx_dust').setDepth(Math.round(y) + 30).setAlpha(alpha).setScale(scale * 0.55);
      if (tint) d.setTint(tint);
      this.tweens.add({ targets: d, alpha: 0, scale: scale * 1.6, y: y - 14, duration: life * 1000, ease: 'Quad.easeOut', onComplete: () => d.destroy() });
    }

    kill(u, src) {
      u.alive = false; u.hp = 0;
      u.sprite.clearTint(); u._flashing = false; u._debM = false; u._debS = false;
      u.target = null; u.moveGoal = null;
      U.Snd.ko();
      if (u.team === 'enemy') {
        this.killed++; this.kills[u.cls] = (this.kills[u.cls] || 0) + 1;
        U.$('battleKills').textContent = `${this.killed} / ${this.enemies.length}`;
        this.puff(u.x, u.y - 14, 1.3, 0.6, 0.5);
        this.rollDrops(u);
      }
      this.tweens.add({ targets: u.sprite, alpha: 0, angle: u.team === 'enemy' ? 76 : -76, y: u.sprite.y + 8, duration: 620, ease: 'Quad.easeIn', onComplete: () => u.sprite.setVisible(false) });
      this.tweens.add({ targets: [u.shadow, u.ring, u.lvText], alpha: 0, duration: 520 });
    }

    updateUnitVisual(u, dt, t) {
      if (!u.alive) return;
      // 보행 판정: 이번 프레임에 실제로 발을 옮겼거나, 사거리 밖에서 추격 중
      const moving = u.stepped || (u.target && u.target.alive && U.dist(u.x, u.y, u.target.x, u.target.y) > u.range * 0.86) || (u.moveGoal && U.dist(u.x, u.y, u.moveGoal.x, u.moveGoal.y) > 6);
      let bob = 0;
      if (u.eight) {
        // ── 주인공 8방향 시트: 공격 > 걷기 > 대기 ──
        u.atkAnimT = Math.max(0, u.atkAnimT - dt);
        let anim = 'idle', dir = u.dir || 'S';
        if (u.atkAnimT > 0) { anim = 'attack'; dir = u.atkDir || dir; }
        else if (moving) { anim = 'walk'; dir = MSR8.dirFromVec(u.lastDx, u.lastDy); }
        u.dir = dir;
        u.curAnim = MSR8.apply(u.sprite, 'hero', anim, dir, u.scale, u.curAnim);
      } else if (moving) {
        u.phase += dt * 11;
        bob = Math.abs(Math.sin(u.phase)) * (u.air ? 4 : 2.6);
        u.sprite.setScale(u.scale * (1 + Math.sin(u.phase * 2) * 0.01), u.scale * (1 - Math.sin(u.phase * 2) * 0.016));
      } else {
        u.phase += dt * 2.2;
        bob = Math.sin(u.phase) * 0.8;
        u.sprite.setScale(u.scale, u.scale);
      }
      // 공격 돌진
      let lx = 0, ly = 0;
      if (u.lunge > 0) { const k = Math.sin((1 - u.lunge / 0.18) * Math.PI); lx = u.lungeDX * 8 * k * (u.team === 'ally' ? 1 : -1); ly = u.lungeDY * 5 * k * (u.team === 'ally' ? 1 : -1); }
      const airOff = u.air ? 42 + Math.sin(t * 4 + u.phase) * 3 : 0;
      const sx = u.x + lx, sy = u.y - bob + ly - airOff;
      u.sprite.setPosition(sx, sy);
      if (u.face != null && !u.eight) u.sprite.setFlipX(u.face < 0);
      // 피격 플래시
      if (u.flashT > 0) { if (!u._flashing) { u.sprite.setTintFill(u.team === 'enemy' ? 0xfff0dc : 0xfff6ea); u._flashing = true; } }
      else if (u._flashing) { u.sprite.clearTint(); u._flashing = false; }
      // 디버프 표시(은은한 색조)
      if (u.flashT <= 0) {
        if (u.debM > 0 && !u._debM) { u.sprite.setTint(0xa9c2ff); u._debM = true; }
        else if (u.debM <= 0 && u._debM) { u.sprite.clearTint(); u._debM = false; }
        if (u.debS > 0 && !u._debS) { u.sprite.setTint(0xffc49a); u._debS = true; }
        else if (u.debS <= 0 && u._debS) { u.sprite.clearTint(); u._debS = false; }
      }
      u.sprite.setDepth(Math.round(u.y) + (u.air ? 0 : 1));
      u.shadow.setPosition(u.x, u.y - 1).setDepth(Math.round(u.y) - 2);
      u.ring.setPosition(u.x, u.y - 1).setDepth(Math.round(u.y) - 3);
      const topOff = (u.air ? 42 + 34 : (u.eight ? u.topOff8 : u.sprite.displayHeight * 0.94)) + bob;
      u.lvText.setPosition(u.x, u.y - topOff - 6);
      if (u.atkTimer > u.atkTime - 0.08 && u.target) { /* swing cue */ }
    }

    // ═══════ 처치 즉시 드랍 판정: 좌상단 로그 + 상단 중앙 황동 드랍 팝업 ═══════
    rollDrops(u) {
      const md = this.D.MONSTERS[u.cls];
      if (!md) return;
      const who = this.st.heroName || '상단주';
      const got = [];
      (md.drops || []).forEach(([name, pct]) => {
        if (Math.random() * 100 >= pct) return;
        const m = name.match(/^은화 (\d+)냥$/);
        if (m) { this.lootCoins += +m[1]; got.push({ name, coin: true }); }
        else { this.lootItems[name] = (this.lootItems[name] || 0) + 1; got.push({ name, coin: false }); }
      });
      got.forEach((g) => {
        MSR.hud.pushDropLog(g.coin ? `[${who}]님이 [${g.name}]을 획득하였습니다` : `[${who}]님이 [${g.name}] 1개를 획득하였습니다`);
      });
      if (got.length) {
        const g = got[got.length - 1];
        MSR.hud.showDropPopup(g.coin ? g.name : `[${g.name}] 1개`);
      }
    }

    // ═══════ 종료 ═══════
    finish(kind) {
      if (this.outcome) return;
      this.outcome = kind;
      this.time.delayedCall(700, () => {
        const st = this.st;
        const panel = U.$('resultPanel'), title = U.$('resultTitle'), body = U.$('resultBody');
        panel.classList.remove('hidden');
        if (kind === 'win') {
          title.textContent = '승 리';
          // 전리품 = 처치 순간(rollDrops)에 이미 추첨·로그된 누적분
          const got = this.lootItems; const coins = this.lootCoins;
          // 은화가 하나도 안 나오면 최소 전리품 보장
          if (coins === 0 && Object.keys(got).length === 0) got['늑대 가죽'] = 1;
          st.coins += coins;
          Object.keys(got).forEach((k) => { st.loot[k] = (st.loot[k] || 0) + got[k]; });
          // 퀘스트 Q2 진행
          let extra = '';
          if (st.questIdx === 1) {
            const killOK = (this.kills.wolf || 0) + (this.kills.bandit || 0) + (this.kills.bandit2 || 0);
            st.questProg = Math.min(6, st.questProg + killOK);
            if (st.questProg >= 6) {
              st.questIdx = 2; st.questProg = 0; st.coins += 250;
              extra = `<div class="cx-sec" style="border-color:#d6a94e;color:#ffe2a0">Q2 완료 — 산적과 늑대 6마리 처치! 은화 250냥 · 다음: 전리품을 상재하라</div>`;
            }
          }
          const lootTxt = [coins ? `은화 ${coins}냥` : '', ...Object.keys(got).map((k) => `${k}×${got[k]}`)].filter(Boolean).join(' · ');
          body.innerHTML = `적 ${this.enemies.length}명 처치 — 전리품: ${lootTxt}${extra}`;
          U.Snd.win();
        } else {
          title.textContent = '패 배';
          body.innerHTML = '상단이 쓰러졌습니다. 한양 들판으로 돌아가 다시 힘을 기르시오.';
        }
        // 주인공 체력·마력을 마을 상태로 반영 (승리 시 회복)
        const h = this.allies[0];
        st.hp = kind === 'win' ? st.maxHp : Math.max(1, Math.round(h.hp));
        st.mp = kind === 'win' ? st.maxMp : Math.round(h.mp);
        st.pos = { x: 608, y: 472 };
        st.battles = (st.battles || 0) + 1;
        U.$('btnResultTown').onclick = () => { U.Snd.click(); this.scene.start('Town', { afterBattle: true }); };
      });
    }

    drawMinimap() {
      const dots = [];
      this.enemies.forEach((e) => { if (e.alive) dots.push({ x: e.x, y: e.y, c: '#e0563a', r: 2.5 }); });
      this.allies.forEach((a) => { if (a.alive) dots.push({ x: a.x, y: a.y, c: (this.selectedSquad === 0 || a.squad === this.selectedSquad) ? '#8fd0ff' : '#4f7fa8', r: 2.4 }); });
      const v = this.cameras.main.worldView;
      this.minimap.draw(dots, { x0: v.x, y0: v.y, x1: v.right, y1: v.bottom });
    }

    // 검증용 요약
    stats() {
      return {
        alliesAlive: this.allies.filter((u) => u.alive).length,
        enemiesAlive: this.enemies.filter((u) => u.alive).length,
        arrows: this.projectiles.filter((p) => p.type === 'arrow').length,
        orbs: this.projectiles.filter((p) => p.type === 'orb').length,
        floaters: this.floaters.length,
        debuffed: this.enemies.filter((e) => e.alive && (e.debM > 0 || e.debS > 0)).length,
        auto: this.auto, volley: this.reserveVolley, squad: this.selectedSquad,
        outcome: this.outcome, kills: this.killed,
      };
    }
  }

  window.BattleScene = BattleScene;
})();
