/* 만상록 — 한양 성문 밖 들판 (TownScene) : Phaser 3 타일맵 · Y-sort · A* · 흐르는 시냇물 · 구름 그림자 · 바람에 흔들리는 갈대 */
(function () {
  const U = MSR.util, $ = U.$;
  const T = 64;
  const FONT = '"Noto Sans CJK KR", "Noto Serif CJK KR", sans-serif';

  class TownScene extends Phaser.Scene {
    constructor() { super('Town'); }

    create(data) {
      const map = this.cache.json.get('townMap');
      this.map = map; this.grid = map.terrain; this.W = map.width; this.H = map.height;
      const st = MSR.state;
      this.st = st;

      // ── 바닥 (그리드선 없는 회화 타일맵) ──
      this.add.image(0, 0, 'town_ground').setOrigin(0, 0).setDepth(-1000);

      // ── 흐르는 시냇물 (TileSprite + 강 폴리곤 마스크) — S자 곡선 강둑 전체를 덮도록 넓게 깐다 ──
      this.water = this.add.tileSprite(840, 0, 600, this.H, 'fx_water').setOrigin(0, 0).setDepth(-900).setAlpha(0.92);
      this.waterHL = this.add.tileSprite(840, 0, 600, this.H, 'fx_water_hl').setOrigin(0, 0).setDepth(-899).setAlpha(0.5);
      const pts = map.river.poly.map((p) => new Phaser.Geom.Point(p[0], p[1]));
      this.riverPoly = new Phaser.Geom.Polygon(pts);
      const mg = this.add.graphics().setVisible(false);
      mg.fillStyle(0xffffff, 1); mg.fillPoints(pts, true);
      const mask = mg.createGeometryMask();
      this.water.setMask(mask); this.waterHL.setMask(mask);
      this.waterMaskG = mg;

      // ── 성벽 (가로 TileSprite) ──
      map.walls.forEach((w) => {
        this.add.tileSprite(w.x0, w.y - 60, w.x1 - w.x0, 60, 'sp_wall_seg_tile').setOrigin(0, 0).setDepth(w.y);
      });

      // ── 나무다리 · 성문 ──
      this.add.image(map.bridge.x, map.bridge.y, 'sp_bridge_wood').setDepth(map.bridge.depth);
      this.add.image(map.gate.x, map.gate.y, 'sp_gate').setOrigin(0.5, 1).setDepth(map.gate.y);

      // ── 오브젝트 (Y-sort: 발 위치 기준) ──
      this.sway = [];
      map.objects.forEach((o, i) => {
        if (o.kind === 'fence') {
          this.add.tileSprite(o.x, o.y, o.w, o.h, 'sp_fence_tile').setOrigin(0.5, 1).setDepth(o.y);
          return;
        }
        const img = this.add.image(o.x, o.y, 'sp_' + o.kind).setOrigin(0.5, 1).setDepth(o.y);
        if (o.kind === 'pine_tree' || o.kind === 'willow_tree' || o.kind === 'banner_pole') {
          this.tweens.add({ targets: img, angle: { from: -1.3, to: 1.3 }, duration: 2100 + (i % 5) * 260, delay: (i * 137) % 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
      });

      // ── 둑 가장자리 조약돌 (장식, 통행 무관) ──
      (map.bank_rocks || []).forEach((b) => {
        const rock = this.add.image(b.x, b.y, 'sp_rock').setOrigin(0.5, 0.82).setDepth(Math.round(b.y)).setScale(b.s || 0.5);
        if (b.flip) rock.setFlipX(true);
      });

      // ── 갈대 (바람에 흔들림, 통과 가능) ──
      map.reeds.forEach((r, i) => {
        const img = this.add.image(r.x, r.y, 'sp_reeds').setOrigin(0.5, 1).setDepth(r.y).setScale(r.s || 1);
        if (r.flip) img.setFlipX(true);
        this.tweens.add({ targets: img, angle: { from: -5.5, to: 5.5 }, duration: 1300 + (i % 7) * 140, delay: (i * 211) % 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.sway.push(img);
      });

      // ── NPC ──
      this.npcs = map.npcs.map((n) => {
        const sp = this.add.image(n.x, n.y, 'sp_' + n.kind).setOrigin(0.5, 0.94).setDepth(n.y);
        if (n.tint) sp.setTint(n.tint);
        const sh = this.add.image(n.x, n.y - 1, 'fx_shadow').setDepth(n.y - 2).setAlpha(0.8).setScale(0.78, 0.72);
        const tag = this.add.text(n.x, n.y - sp.height - 10, n.name, { fontFamily: FONT, fontSize: '12px', color: '#ffe9b0', stroke: '#1a1108', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(9000);
        return Object.assign({}, n, { sp, sh, tag, bob: Math.random() * 6 });
      });

      // ── 몬스터 무리 (배회) ──
      this.packs = map.packs.map((p, pi) => {
        const sprites = [];
        const n = p.members.length;
        p.members.forEach((m, i) => {
          const ang = (i / n) * Math.PI * 2 + pi;
          const ox = Math.cos(ang) * p.r * (0.5 + (i % 2) * 0.4);
          const oy = Math.sin(ang) * p.r * 0.55 * (0.5 + (i % 3) * 0.3);
          const isCrow = m === 'crow';
          const img = this.add.image(p.x + ox, p.y + oy - (isCrow ? 34 : 0), 'sp_' + m).setOrigin(0.5, 0.94).setDepth(p.y + oy);
          if (img.width > 80) img.setScale(0.82);
          if (pi % 2 === 1) img.setFlipX(true);
          const sh = this.add.image(p.x + ox, p.y + oy - 1, 'fx_shadow').setDepth(p.y + oy - 2).setAlpha(0.72).setScale(isCrow ? 0.4 : 0.72, isCrow ? 0.3 : 0.68);
          sprites.push({ img, sh, ox, oy, isCrow, phase: Math.random() * 6.28, baseScale: img.scaleX });
        });
        const label = this.add.text(p.x, p.y - 74, p.name, { fontFamily: FONT, fontSize: '12px', color: '#ffd0a0', stroke: '#1a1108', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(9000).setAlpha(0);
        return Object.assign({}, p, { sprites, label, phase: pi * 1.7, homeX: p.x, homeY: p.y });
      });

      // ── 주인공 (Blender 3D→2D 8방향 시트: 걷기·대기·공격) ──
      const sx = st.pos.x, sy = st.pos.y;
      const hero8 = MSR8.has('hero', 'walk') && MSR8.has('hero', 'idle');
      let heroSprite;
      if (hero8) {
        const hi = MSR8.info('hero', 'idle');
        heroSprite = this.add.sprite(sx, sy, hi.imgKey, 'dS_0').setOrigin(hi.anchor[0], hi.anchor[1])
          .setScale(MSR8.heroScale * hi.scaleCorr).setDepth(sy + 1);
      } else {
        heroSprite = this.add.image(sx, sy, 'sp_hero').setOrigin(0.5, 0.94).setDepth(sy + 1);
      }
      this.hero = {
        x: sx, y: sy, path: [], speed: 236, moving: false, flip: false, bobT: 0, stepT: 0, auto: null,
        eight: hero8, dir: 'S', curAnim: null, sprite: heroSprite,
        shadow: this.add.image(sx, sy - 1, 'fx_shadow').setOrigin(0.5, 0.5).setDepth(sy).setAlpha(0.8).setScale(0.8, 0.74),
      };
      if (hero8) this.hero.curAnim = MSR8.apply(this.hero.sprite, 'hero', 'idle', 'S', MSR8.heroScale, null);
      this.clickMark = this.add.image(0, 0, 'fx_ring').setDepth(-50).setAlpha(0).setScale(0.7);

      // ── 구름 그림자 (천천히 흘러감) ──
      this.clouds = [];
      const cp = [[300, 180, 2.6, 9], [1000, 560, 2.0, 12], [1620, 260, 2.4, 8], [2130, 900, 2.2, 11], [560, 1120, 1.9, 10], [1520, 1380, 2.1, 9]];
      cp.forEach(([cx, cy, sc, sp]) => {
        const c = this.add.image(cx, cy, 'fx_cloud').setScale(sc).setDepth(4000).setAlpha(0.9);
        this.clouds.push({ img: c, sp });
      });

      // ── 카메라 ──
      this.cameras.main.setBounds(0, 0, this.W, this.H);
      this.focus = this.add.rectangle(sx, sy, 2, 2).setVisible(false);
      this.cameras.main.startFollow(this.focus, true, 0.14, 0.14);
      this.cameras.main.fadeIn(260, 0, 0, 0);

      // ── 미니맵 ──
      this.minimap = MSR.hud.setMinimap('town', map, {
        decorate: (c, S, cw, ch) => {
          // 나무다리 표시
          c.fillStyle = '#a67a48'; c.fillRect(Math.floor(14 * cw), Math.floor(11 * ch), Math.ceil(6 * cw), Math.ceil(3 * ch));
        },
      });

      // ── 입력 ──
      this.input.on('pointerdown', (p) => { if (p.leftButtonDown() || p.pointerType === 'touch') this.onPointer(p); });
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,C');

      // ── HUD ──
      const hud = MSR.hud;
      hud.setScene('Town');
      hud.onMenu = (m) => {
        if (m === 'menu') U.toast('메뉴 — v1에는 도감·일행만 있습니다', 1500);
        else if (m === 'bag') U.toast(`가방 — 전리품 ${Object.keys(st.loot).length}종 · 은화 ${st.coins}냥`, 1700);
        else if (m === 'party') U.toast(`일행 — 상단주 + 용병 ${st.hired ? 1 : 0}명`, 1700);
      };
      $('btnGuideMove').onclick = () => { U.Snd.click(); this.guideMove(); };
      this.refreshHud();

      // ── 전투에서 복귀한 경우 ──
      if (data && data.afterBattle) {
        // (Quest는 Battle에서 이미 갱신됨)
      }
      this.events.on('shutdown', () => { this.input.off('pointerdown'); });

      // 외부 검증용 핸들
      this._lastT = 0;
      MSR.town = this;
      MSR.app = { scene: 'Town' };
      // 부트 오버레이(타이틀·슬롯·생성) 중에는 들판을 잠시 멈춰 둔다 — 키보드 캡처가 이름 입력칸의 영문(W/A/S/D/C)을 가로채지 않게.
      // [게임 시작/입장]으로 들판에 들어오면 MSR.boot.resumeTown()이 깨운다.
      if (MSR.boot && MSR.boot.state && !MSR.boot.state.entered) MSR.boot.suspendTown(this);
    }

    // 구도용 카메라 (성문·시냇물·나무다리·밭고랑을 한 화면에)
    overview(x, y, zoom) {
      const cam = this.cameras.main;
      cam.stopFollow(); cam.setZoom(zoom || 0.76); cam.centerOn(x || 800, y || 500);
      cam.setBounds(-600, -400, this.W + 1200, this.H + 800);
    }
    followHero() { const cam = this.cameras.main; cam.setZoom(1); cam.setBounds(0, 0, this.W, this.H); cam.startFollow(this.focus, true, 0.14, 0.14); }

    // ═══════ HUD ═══════
    curQuest() {
      const Q = MSR_DATA.QUESTS; return this.st.questIdx < Q.length ? Q[this.st.questIdx] : null;
    }
    refreshHud() {
      const st = this.st, q = this.curQuest();
      MSR.hud.setBars(st.hp, st.maxHp, st.mp, st.maxMp, st.heroName, st.heroLv, st.coins);
      if (q) MSR.hud.setQuest(q, st.questProg);
      else {
        $('qId').textContent = '완료'; $('qTitle').textContent = '초반 사다리 완료';
        $('qDesc').textContent = '들판에서 자유롭게 사냥하고 전리품을 모으시오. [수행원에게 이동]은 가장 가까운 몬스터 무리로 안내합니다.';
        $('qProg').textContent = '4 / 4'; $('qReward').textContent = '보상: 신진 거상';
      }
    }

    // ═══════ 클릭 / 이동 ═══════
    onPointer(p) {
      const wp = this.cameras.main.getWorldPoint(p.x, p.y);
      const wx = wp.x, wy = wp.y;
      // 몬스터 무리 클릭 → 전투
      for (const pk of this.packs) {
        if (U.dist(wx, wy, pk.x, pk.y) < 86) { this.startBattle(pk); return; }
      }
      // NPC 클릭
      for (const n of this.npcs) {
        if (U.dist(wx, wy, n.x, n.y - 30) < 56) { this.walkToNpc(n); return; }
      }
      this.walkTo(wx, wy);
    }

    heroTile() { return [Math.floor(this.hero.x / T), Math.floor((this.hero.y - 8) / T)]; }

    walkTo(wx, wy, auto) {
      const [hx, hy] = this.heroTile();
      const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
      const path = U.findPath(this.grid, hx, hy, tx, ty);
      if (!path || path.length === 0) { U.toast('그곳으로는 갈 수 없습니다', 1100); return false; }
      // 마지막 지점: 클릭 지점이 걸을 수 있는 타일이면 그 타일 안쪽으로
      const pts = path.slice(1).map((n) => ({ x: n.x * T + T / 2, y: n.y * T + T / 2 }));
      const last = path[path.length - 1];
      if (last.x === tx && last.y === ty && U.isWalkable(this.grid, tx, ty)) {
        const cx = U.clamp(wx, tx * T + 14, tx * T + T - 14), cy = U.clamp(wy, ty * T + 18, ty * T + T - 10);
        if (pts.length) pts[pts.length - 1] = { x: cx, y: cy }; else pts.push({ x: cx, y: cy });
      }
      this.hero.path = pts; this.hero.auto = auto || null;
      if (pts.length) {
        const m = pts[pts.length - 1];
        this.clickMark.setPosition(m.x, m.y).setAlpha(0.85).setScale(0.7);
        this.tweens.add({ targets: this.clickMark, scale: 1.05, alpha: 0, duration: 480, ease: 'Quad.easeOut' });
      }
      return true;
    }

    walkToNpc(n) {
      // NPC 곁 타일까지
      const [hx, hy] = this.heroTile();
      const ntx = Math.floor(n.x / T), nty = Math.floor((n.y - 8) / T);
      // NPC 주변 8칸 중 가장 가까운 걸을 수 있는 타일
      let best = null, bd = 1e9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const tx = ntx + dx, ty = nty + dy;
        if (!U.isWalkable(this.grid, tx, ty)) continue;
        const d = Math.hypot(tx * T + T / 2 - n.x, ty * T + T / 2 - n.y) + Math.hypot(tx - hx, ty - hy) * 0.4;
        if (d < bd) { bd = d; best = [tx, ty]; }
      }
      if (!best) return;
      const path = U.findPath(this.grid, hx, hy, best[0], best[1]);
      if (!path) return;
      const pts = path.slice(1).map((q) => ({ x: q.x * T + T / 2, y: q.y * T + T / 2 }));
      if (!pts.length) pts.push({ x: best[0] * T + T / 2, y: best[1] * T + T / 2 });
      this.hero.path = pts; this.hero.auto = 'npc:' + n.id;
      this._autoNpc = n; this._npcRetry = false;
    }

    guideMove() {
      const q = this.curQuest();
      if (!q) { this.moveToNearestPack(); return; }
      if (q.type === 'npc') {
        const n = this.npcs.find((n) => n.id === q.npc);
        if (n) { this.walkToNpc(n); U.toast(`${n.name}에게 이동합니다`, 1200); }
      } else {
        this.moveToNearestPack();
      }
    }
    moveToNearestPack() {
      const h = this.hero;
      let best = null, bd = 1e9;
      this.packs.forEach((p) => { const d = U.dist(h.x, h.y, p.x, p.y); if (d < bd) { bd = d; best = p; } });
      if (!best) return;
      // 무리 서쪽 앞 타일로
      const tx = Math.floor((best.x - 70) / T), ty = Math.floor(best.y / T);
      let tgt = [tx, ty];
      if (!U.isWalkable(this.grid, tx, ty)) {
        outer: for (let r = 1; r <= 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (U.isWalkable(this.grid, tx + dx, ty + dy)) { tgt = [tx + dx, ty + dy]; break outer; }
        }
      }
      U.toast(`${best.name}에게 이동합니다`, 1200);
      this.walkTo(tgt[0] * T + 32, tgt[1] * T + 32, 'pack:' + best.id);
    }

    // ═══════ NPC 대화 · 퀘스트 ═══════
    interactNpc(n) {
      const st = this.st, q = this.curQuest();
      if (n.id === 'guide') {
        if (q && q.id === 'q1') {
          MSR.hud.showDialog({ name: '수행원', portrait: 'spearman', lines: [
            '자네가 새로 온 상단주인가? 성문 밖 들판으로 나가 보게.',
            '다리 동쪽에 산적과 늑대가 들끓는다. 산적과 늑대를 6마리만 처치하면 첫 상재를 도울 수 있겠지. 하늘의 까마귀는 각궁수와 도술사만 노릴 수 있다네.' ] }, () => {
            this.completeQuest();
          });
        } else if (q && q.id === 'q2') {
          MSR.hud.showDialog({ name: '수행원', portrait: 'spearman', lines: ['동쪽 들판은 나무다리를 건너야 한다. [수행원에게 이동]을 누르면 가까운 무리로 안내하지.', `지금 처치한 수: ${st.questProg} / 6`] });
        } else if (q && q.id === 'q4') {
          MSR.hud.showDialog({ name: '수행원', portrait: 'spearman', lines: ['성문 안 용병소에 주인장이 기다린다네. 성문을 지나 북쪽으로 조금만 올라가게.'] });
        } else {
          MSR.hud.showDialog({ name: '수행원', portrait: 'spearman', lines: ['자네 덕에 들길이 다시 조용해졌군. 성문 안 용병소에서 다음 길을 열 수 있지.'] });
        }
      } else if (n.id === 'peddler') {
        if (q && q.id === 'q3') {
          const st2 = this.st;
          const price = { '늑대 가죽': 40, '산적 두건': 30, '무쇠 도끼': 120, '까마귀 깃털': 10 };
          let total = 0; const lines = [];
          Object.keys(st2.loot).forEach((k) => { const c = st2.loot[k]; if (price[k]) total += price[k] * c; });
          lines.push('어서 오게, 전리품을 상재(商財)하러 왔는가?');
          if (total > 0) {
            const detail = Object.keys(st2.loot).map((k) => `${k}×${st2.loot[k]}`).join(', ');
            lines.push(`${detail} … 값을 매겨 주지. 은화 ${total}냥이다.`);
            lines.push('상재는 좌판과 달리 수수료가 붙지 않는다네. 자, 은화를 챙기게.');
          } else {
            lines.push('팔 물건이 없군. 들판에서 산적과 늑대를 잡아 전리품을 모아 오게.');
            total = 0;
          }
          MSR.hud.showDialog({ name: '상재 노인', portrait: 'npc_master', lines }, () => {
            if (total > 0) {
              st2.coins += total; st2.loot = {};
              U.toast(`상재 완료 — 은화 ${total}냥 획득`, 1800);
              this.completeQuest();
            } else {
              U.toast('전리품이 없습니다', 1200);
            }
            this.refreshHud();
          });
        } else {
          MSR.hud.showDialog({ name: '상재 노인', portrait: 'npc_master', lines: ['상재는 좌판과 달리 수수료가 없지. 전리품이 생기면 언제든 가져오게.'] });
        }
      } else if (n.id === 'hire') {
        if (q && q.id === 'q4') {
          MSR.hud.showDialog({ name: '용병소 주인', portrait: 'npc_master', lines: [
            '용병을 찾는가? 마침 창을 잘 다루는 창잡이 한 명이 기다리고 있지.',
            '고용하면 전직 길이 열린다 — 창잡이는 의병장으로, 각궁수는 신궁으로, 승려는 도승으로, 도술사는 천사(天師)로 오르지.',
            '첫 용병 고용과 전직 등록을 마쳤다. 상단에 힘이 붙었군!' ] }, () => {
            st.hired = true;
            U.toast('창잡이 1명 합류 — 전직 길(창잡이→의병장) 열림', 2200);
            this.completeQuest();
          });
        } else {
          MSR.hud.showDialog({ name: '용병소 주인', portrait: 'npc_master', lines: ['용병 고용과 전직은 준비가 되면 다시 오게. 도감에서 용병·장수 계열을 먼저 살펴보게나.'] });
        }
      }
    }

    completeQuest() {
      const st = this.st, q = this.curQuest();
      if (!q) return;
      st.coins += q.coins || 0;
      st.questIdx++; st.questProg = 0;
      U.Snd.win();
      U.toast(`${q.id.toUpperCase()} 완료 — ${q.rewardText}`, 2200);
      if (st.questIdx >= MSR_DATA.QUESTS.length) this.refreshHud();
      else this.refreshHud();
      this.refreshHud();
    }

    // ═══════ 전투 시작 ═══════
    startBattle(pack) {
      if (this._battleStarting) return;
      this._battleStarting = true;
      this.st.pos = { x: this.hero.x, y: this.hero.y };
      this.cameras.main.fadeOut(240, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('Battle', { packId: pack.id, packName: pack.name, members: pack.members });
      });
    }

    // ═══════ update ═══════
    update(time, delta) {
      // 실제 프레임 간격 기준 (Phaser 보정 delta 대신 실제 시각 차이 — 저프레임에서도 이동 속도 일정)
      let dt = this._lastT ? (time - this._lastT) / 1000 : 1 / 60; this._lastT = time;
      dt = Math.min(Math.max(dt, 0), 0.12);
      const t = time / 1000;
      // 물결
      this.water.tilePositionY -= 30 * dt;
      this.waterHL.tilePositionY -= 62 * dt;
      this.waterHL.tilePositionX += 7 * dt;
      // 구름 그림자
      this.clouds.forEach((c) => {
        c.img.x += c.sp * dt;
        if (c.img.x > this.W + 560) c.img.x = -560;
      });
      // 주인공 이동
      this.updateHero(dt, t);
      // 몬스터 무리 배회
      this.updatePacks(t);
      // 미니맵
      this._mmT = (this._mmT || 0) + dt;
      if (this._mmT > 0.1) { this._mmT = 0; this.drawMinimap(); }
    }

    updateHero(dt, t) {
      const h = this.hero, k = this.keys;
      let vx = 0, vy = 0;
      if (k.A.isDown || k.LEFT.isDown) vx -= 1;
      if (k.D.isDown || k.RIGHT.isDown) vx += 1;
      if (k.W.isDown || k.UP.isDown) vy -= 1;
      if (k.S.isDown || k.DOWN.isDown) vy += 1;
      const joy = MSR.hud.joy;
      if (joy.active && (Math.abs(joy.dx) > 0.12 || Math.abs(joy.dy) > 0.12)) { vx += joy.dx; vy += joy.dy; }
      let moving = false, mvx = 0, mvy = 0;
      if (vx || vy) {
        h.path.length = 0; h.auto = null; this._autoNpc = null;
        const len = Math.hypot(vx, vy); vx /= len; vy /= len;
        this.tryMove(vx * h.speed * dt, vy * h.speed * dt);
        mvx = vx; mvy = vy; moving = true;
      } else if (h.path.length) {
        const tgt = h.path[0];
        const dx = tgt.x - h.x, dy = tgt.y - h.y, d = Math.hypot(dx, dy);
        if (d < 5) { h.path.shift(); }
        else {
          const step = Math.min(d, h.speed * dt);
          const nx = dx / d * step, ny = dy / d * step;
          const moved = this.tryMove(nx, ny);
          mvx = dx / d; mvy = dy / d; moving = true;
          if (!moved) { h.path.length = 0; }
        }
      }
      if (mvx) { if (mvx < -0.15) h.flip = true; else if (mvx > 0.15) h.flip = false; }
      h.moving = moving;
      if (h.eight) {
        // 8방향 시트: 이동 벡터로 방향 결정 → 걷기/대기 애니메이션 (발 앵커·배율은 MSR8.apply가 보정)
        const dir = moving ? MSR8.dirFromVec(mvx, mvy) : h.dir;
        h.dir = dir;
        h.curAnim = MSR8.apply(h.sprite, 'hero', moving ? 'walk' : 'idle', dir, MSR8.heroScale, h.curAnim);
        h.sprite.setPosition(h.x, h.y);
        if (moving) {
          h.stepT += dt;
          if (h.stepT > 0.32) { h.stepT = 0; this.puff(h.x + U.rand(-8, 8), h.y + U.rand(-2, 3), 0.42, 0.28, 0.55); }
        }
      } else {
        // 절차형 2D 프리뷰 (시트 없을 때)
        if (moving) {
          h.bobT += dt; h.stepT += dt;
          const bob = Math.abs(Math.sin(h.bobT * 9.5)) * 3.2;
          h.sprite.setPosition(h.x, h.y - bob);
          h.sprite.setScale(1 + Math.sin(h.bobT * 19) * 0.012, 1 - Math.sin(h.bobT * 19) * 0.018);
          if (h.stepT > 0.3) {
            h.stepT = 0;
            this.puff(h.x + U.rand(-8, 8), h.y + U.rand(-2, 3), 0.42, 0.28, 0.55);
          }
        } else {
          h.bobT = 0;
          h.sprite.setPosition(h.x, h.y);
          h.sprite.setScale(1, 1);
        }
        h.sprite.setFlipX(h.flip);
      }
      h.sprite.setDepth(Math.round(h.y) + 1);
      h.shadow.setPosition(h.x, h.y - 1).setDepth(Math.round(h.y));
      this.focus.setPosition(h.x, h.y - 20);

      // 도착 판정 (자동 도보)
      if (!moving && h.path.length === 0 && h.auto) {
        if (h.auto.startsWith('npc:')) {
          const n = this._autoNpc;
          if (n && U.dist(h.x, h.y, n.x, n.y) < 110) { h.auto = null; this.interactNpc(n); }
          else if (n && !this._npcRetry) { this._npcRetry = true; this.auto = null; h.auto = null; this.walkToNpc(n); }
          else { h.auto = null; this._npcRetry = false; }
        } else if (h.auto.startsWith('pack:')) {
          const id = h.auto.slice(5);
          const pk = this.packs.find((p) => p.id === id);
          if (pk && U.dist(h.x, h.y, pk.x, pk.y) < 120) { h.auto = null; this.startBattle(pk); }
          else h.auto = null;
        }
      }
      // 걸어가다 무리 근처에 닿으면 전투
      if (moving) {
        for (const pk of this.packs) {
          if (U.dist(h.x, h.y, pk.x, pk.y) < 76) { this.startBattle(pk); break; }
        }
      }
    }

    tryMove(dx, dy) {
      const h = this.hero;
      let moved = false;
      if (dx) {
        if (this.canStand(h.x + dx, h.y)) { h.x += dx; moved = true; }
      }
      if (dy) {
        if (this.canStand(h.x, h.y + dy)) { h.y += dy; moved = true; }
      }
      h.x = U.clamp(h.x, 12, this.W - 12); h.y = U.clamp(h.y, 20, this.H - 12);
      return moved;
    }
    canStand(px, py) {
      const r = 11;
      const pts = [[px - r, py - 10], [px + r, py - 10], [px - r, py + 2], [px + r, py + 2]];
      for (const [x, y] of pts) if (!U.isWalkable(this.grid, Math.floor(x / T), Math.floor(y / T))) return false;
      return true;
    }

    updatePacks(t) {
      const h = this.hero;
      this.packs.forEach((pk) => {
        const cx = pk.homeX + Math.sin(t * 0.13 + pk.phase) * 26;
        const cy = pk.homeY + Math.cos(t * 0.11 + pk.phase * 1.3) * 16;
        pk.x = cx; pk.y = cy;
        pk.sprites.forEach((s, i) => {
          const ox = cx + s.ox + Math.sin(t * 0.6 + s.phase) * 12;
          const oy = cy + s.oy + Math.cos(t * 0.5 + s.phase) * 7;
          if (s.isCrow) {
            const fly = -34 - Math.abs(Math.sin(t * 5 + s.phase)) * 6;
            s.img.setPosition(ox, oy + fly);
            s.img.setScale(s.baseScale * (1 + Math.sin(t * 9 + s.phase) * 0.05), s.baseScale);
            s.sh.setPosition(ox, oy - 2).setScale(0.4, 0.3);
            s.img.setDepth(Math.round(oy));
          } else {
            s.img.setPosition(ox, oy);
            s.sh.setPosition(ox, oy - 1);
            s.img.setDepth(Math.round(oy));
            s.sh.setDepth(Math.round(oy) - 1);
          }
        });
        const near = U.dist(h.x, h.y, pk.x, pk.y) < 320;
        pk.label.setPosition(pk.x, pk.y - 78).setAlpha(Phaser.Math.Linear(pk.label.alpha, near ? 1 : 0, 0.15));
      });
    }

    puff(x, y, scale, life, alpha) {
      const d = this.add.image(x, y, 'fx_dust').setDepth(Math.round(y) - 1).setAlpha(alpha).setScale(scale * 0.6);
      this.tweens.add({ targets: d, alpha: 0, scale: scale * 1.5, y: y - 6, duration: life * 1000, ease: 'Quad.easeOut', onComplete: () => d.destroy() });
    }

    drawMinimap() {
      const st = this.st, h = this.hero, cam = this.cameras.main;
      const dots = [];
      this.npcs.forEach((n) => dots.push({ x: n.x, y: n.y, c: '#7fd6e8', r: 2.4 }));
      this.packs.forEach((p) => dots.push({ x: p.x, y: p.y, c: '#e0563a', r: 2.8 }));
      dots.push({ x: h.x, y: h.y, c: '#ffe88a', r: 3.2, ring: '#fff6c8' });
      const view = cam.worldView;
      this.minimap.draw(dots, { x0: view.x, y0: view.y, x1: view.right, y1: view.bottom });
    }
  }

  window.TownScene = TownScene;
})();
