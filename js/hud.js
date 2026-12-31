/* 만상록 — HUD (DOM 오버레이) + 마름모 미니맵 + 조이스틱 + 대화 */
window.MSR = window.MSR || {};

(function () {
  const U = MSR.util;
  const $ = U.$;

  // ═══════════════ 마름모 미니맵 ═══════════════
  class Minimap {
    constructor(canvasId, map, opts) {
      this.cv = $(canvasId);
      this.ctx = this.cv.getContext('2d');
      this.map = map; this.opts = opts || {};
      const W = this.W = this.cv.width, H = this.H = this.cv.height;
      this.cx = W / 2; this.cy = H / 2 + 2;
      this.a = W / 2 - 16; this.b = H / 2 - 12;
      this.buildTerrain();
    }
    buildTerrain() {
      const S = 128, m = this.map;
      const oc = document.createElement('canvas'); oc.width = S; oc.height = S;
      const c = oc.getContext('2d');
      const col = { g: '#6a6638', r: '#9a8259', f: '#6e5c3c', w: '#456461', b: '#8a6640', x: '#4a4032' };
      const cw = S / m.cols, ch = S / m.rows;
      for (let r = 0; r < m.rows; r++) for (let q = 0; q < m.cols; q++) {
        c.fillStyle = col[m.terrain[r][q]] || col.g;
        c.fillRect(Math.floor(q * cw), Math.floor(r * ch), Math.ceil(cw), Math.ceil(ch));
      }
      if (this.opts.decorate) this.opts.decorate(c, S, cw, ch);
      this.terrain = oc;
    }
    toScreen(x, y) {
      const u = x / this.map.width - 0.5, v = y / this.map.height - 0.5;
      return [this.cx + (u - v) * this.a, this.cy + (u + v) * this.b];
    }
    draw(dots, cam) {
      const ctx = this.ctx, W = this.W, H = this.H, cx = this.cx, cy = this.cy, a = this.a, b = this.b;
      ctx.clearRect(0, 0, W, H);
      // 바깥 그림자 받침
      ctx.save();
      ctx.beginPath(); ctx.moveTo(cx, cy - b); ctx.lineTo(cx + a, cy); ctx.lineTo(cx, cy + b); ctx.lineTo(cx - a, cy); ctx.closePath();
      ctx.fillStyle = 'rgba(14,10,6,0.85)'; ctx.fill();
      ctx.clip();
      // 지형 (회전 투영)
      ctx.save();
      ctx.setTransform(a / 64, b / 64, -a / 64, b / 64, cx, cy - b);
      ctx.drawImage(this.terrain, 0, 0);
      ctx.restore();
      // 테두리 안쪽 음영
      const grd = ctx.createRadialGradient(cx, cy, a * 0.35, cx, cy, a * 1.05);
      grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(10,7,4,0.62)');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
      // 카메라 시야 사각형
      if (cam) {
        const pts = [this.toScreen(cam.x0, cam.y0), this.toScreen(cam.x1, cam.y0), this.toScreen(cam.x1, cam.y1), this.toScreen(cam.x0, cam.y1)];
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath(); ctx.strokeStyle = 'rgba(240,220,170,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
      }
      // 점 마커
      (dots || []).forEach((d) => {
        const [sx, sy] = this.toScreen(d.x, d.y);
        ctx.beginPath(); ctx.arc(sx, sy, d.r || 2.6, 0, Math.PI * 2);
        ctx.fillStyle = d.c; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.stroke();
        if (d.ring) { ctx.beginPath(); ctx.arc(sx, sy, (d.r || 2.6) + 2.4, 0, Math.PI * 2); ctx.strokeStyle = d.ring; ctx.lineWidth = 1.2; ctx.stroke(); }
      });
      ctx.restore();
      // 마름모 테두리 (청동)
      ctx.save();
      ctx.beginPath(); ctx.moveTo(cx, cy - b); ctx.lineTo(cx + a, cy); ctx.lineTo(cx, cy + b); ctx.lineTo(cx - a, cy); ctx.closePath();
      ctx.lineWidth = 3.2; ctx.strokeStyle = '#8a6a3c'; ctx.stroke();
      ctx.lineWidth = 1.2; ctx.strokeStyle = '#e2c078'; ctx.stroke();
      // 네 모서리 장식
      [[cx, cy - b], [cx + a, cy], [cx, cy + b], [cx - a, cy]].forEach(([px, py]) => {
        ctx.beginPath(); ctx.arc(px, py, 3.1, 0, Math.PI * 2); ctx.fillStyle = '#c79a58'; ctx.fill(); ctx.strokeStyle = '#3a2713'; ctx.lineWidth = 1; ctx.stroke();
      });
      ctx.restore();
    }
  }

  // ═══════════════ HUD 컨트롤러 ═══════════════
  const H = {
    joy: { active: false, dx: 0, dy: 0, id: null },
    onCommand: null, onSquad: null, onSlot: null, onMenu: null,
    dlg: null, slotsEls: [], cmdBtns: {},

    init() {
      // 조이스틱
      const joy = $('joystick'), knob = $('joyKnob');
      const R = () => joy.getBoundingClientRect().width / 2;
      const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx * (R() - 22)}px, ${dy * (R() - 22)}px)`; };
      const onDown = (e) => {
        e.preventDefault();
        H.joy.active = true; H.joy.id = e.pointerId;
        try { joy.setPointerCapture(e.pointerId); } catch (_) {}
        move(e);
      };
      const move = (e) => {
        if (!H.joy.active) return;
        const r = joy.getBoundingClientRect();
        let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        const len = Math.hypot(dx, dy);
        if (len > 1) { dx /= len; dy /= len; }
        H.joy.dx = dx; H.joy.dy = dy; setKnob(dx, dy);
      };
      const onUp = (e) => { H.joy.active = false; H.joy.dx = 0; H.joy.dy = 0; setKnob(0, 0); };
      joy.addEventListener('pointerdown', onDown);
      joy.addEventListener('pointermove', move);
      joy.addEventListener('pointerup', onUp);
      joy.addEventListener('pointercancel', onUp);

      // 소리 토글
      $('btnSound').addEventListener('click', () => {
        const on = U.Snd.toggle();
        $('btnSound').textContent = on ? '소리 켬' : '소리 끔';
        if (on) U.Snd.click();
      });
      // 전체화면 토글 (미지원 브라우저 안전 가드 — MSR.boot.toggleFullscreen)
      const fsBtn = $('btnFullscreen');
      if (fsBtn) fsBtn.addEventListener('click', () => {
        U.Snd.click();
        if (MSR.boot && MSR.boot.toggleFullscreen) MSR.boot.toggleFullscreen();
      });
      // 도감 / 메뉴 버튼
      $('btnCodex').addEventListener('click', () => MSR.codex && MSR.codex.open('monster'));
      document.querySelectorAll('.bar-btn').forEach((b) => {
        b.addEventListener('click', () => {
          const m = b.getAttribute('data-menu');
          if (m === 'codex') { MSR.codex && MSR.codex.open('monster'); return; }
          if (H.onMenu) H.onMenu(m);
        });
      });
      // 전투 커맨드
      document.querySelectorAll('.cmd-btn').forEach((b) => {
        const cmd = b.getAttribute('data-cmd');
        H.cmdBtns[cmd] = b;
        b.addEventListener('click', () => { U.Snd.click(); if (H.onCommand) H.onCommand(cmd); });
      });
      document.querySelectorAll('.squad-tab').forEach((b) => {
        b.addEventListener('click', () => { U.Snd.click(); if (H.onSquad) H.onSquad(+b.getAttribute('data-squad')); });
      });
      // 대화 계속
      $('dlgNext').addEventListener('click', () => {
        U.Snd.click();
        if (!H.dlg) return;
        H.dlg.i++;
        if (H.dlg.i >= H.dlg.lines.length) { const cb = H.dlg.done; H.dlg = null; $('dialog').classList.add('hidden'); if (cb) cb(); }
        else H._renderDialog();
      });
    },

    // ── 씬 전환 ──
    setScene(name) {
      const town = name === 'Town';
      $('questPanel').classList.toggle('hidden', !town);
      $('townTopRight').classList.toggle('hidden', !town);
      $('joystick').classList.toggle('hidden', !town);
      $('townBar').classList.toggle('hidden', !town);
      $('battleHud').classList.toggle('hidden', town);
      if (!town) { $('resultPanel').classList.add('hidden'); H.resetDropUi(); }
      $('dialog').classList.add('hidden'); H.dlg = null;
    },

    // ── 퀘스트 패널 ──
    setQuest(q, progress) {
      $('qId').textContent = q.id.toUpperCase();
      $('qTitle').textContent = q.title;
      $('qDesc').textContent = q.desc;
      $('qProg').textContent = `${Math.min(progress, q.goal)} / ${q.goal}`;
      $('qReward').textContent = '보상: ' + q.rewardText;
    },
    setBars(hp, maxHp, mp, maxMp, name, lv, coins) {
      $('hpFill').style.width = Math.max(0, Math.min(100, hp / maxHp * 100)) + '%';
      $('mpFill').style.width = Math.max(0, Math.min(100, mp / maxMp * 100)) + '%';
      $('hpTxt').textContent = `${Math.max(0, Math.ceil(hp))} / ${maxHp}`;
      $('mpTxt').textContent = `${Math.ceil(mp)} / ${maxMp}`;
      if (name) $('heroName').textContent = name;
      if (lv) $('heroLv').textContent = 'Lv.' + lv;
      if (coins != null) $('coinTxt').textContent = `은화 ${coins}냥`;
    },
    // (구) 체력바 전용 — 새 유닛 상세 카드(setUnitCard)로 대체, 호환용 유지
    setBattleHeroBars(hp, maxHp, mp, maxMp) {
      if ($('ucHp')) $('ucHp').style.width = Math.max(0, Math.min(100, hp / maxHp * 100)) + '%';
      if ($('ucMp')) $('ucMp').style.width = Math.max(0, Math.min(100, mp / (maxMp || 1) * 100)) + '%';
    },

    // ── 우상단: 선택된 유닛 상세 카드 (초상화 + HP/MP/공격력/방어력) ──
    setUnitCard(u) {
      if (!u || !$('ucName')) return;
      $('ucName').textContent = u.name || '';
      $('ucLv').textContent = 'Lv.' + u.lv;
      $('ucHp').style.width = Math.max(0, Math.min(100, u.hp / u.maxHp * 100)) + '%';
      $('ucMp').style.width = Math.max(0, Math.min(100, u.mp / (u.maxMp || 1) * 100)) + '%';
      $('ucHpTxt').textContent = Math.max(0, Math.ceil(u.hp));
      $('ucMpTxt').textContent = Math.ceil(u.mp || 0);
      $('ucAtk').textContent = u.atk;
      $('ucDef').textContent = u.resS;
      const src = 'assets/portraits/' + (u.portrait || 'hero') + '.png';
      const img = $('ucPortrait');
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    },

    // ── 좌상단: 전투 타이머 · 버프 아이콘 · 드랍 로그 ──
    setBattleTimer(sec) {
      const s = Math.max(0, Math.floor(sec || 0));
      const t = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      const el = $('battleTimerTxt'); if (el && el.textContent !== t) el.textContent = t;
    },
    setBattleBuffs(list) {
      const el = $('battleBuffBar'); if (!el) return;
      const key = (list || []).map((b) => b.icon + ':' + b.txt).join('|');
      if (el._key === key) return; el._key = key;
      el.innerHTML = (list || []).map((b) => `<span class="buff-chip" title="${b.txt}"><img src="assets/icons/${b.icon}.png" alt=""><em>${b.txt || ''}</em></span>`).join('');
    },
    pushDropLog(text) {
      const el = $('battleDropLog'); if (!el) return;
      const d = U.el('div', 'drop-log-line', text);
      el.appendChild(d);
      while (el.children.length > 3) el.removeChild(el.firstChild);
      setTimeout(() => { if (d.parentNode === el) el.removeChild(d); }, 8000);
    },
    showDropPopup(text) {
      const el = $('dropPopup'); if (!el) return;
      $('dropPopupTxt').textContent = text;
      el.classList.remove('hidden'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 1600);
    },
    resetDropUi() {
      const log = $('battleDropLog'); if (log) { log.innerHTML = ''; log._key = ''; }
      const pop = $('dropPopup'); if (pop) { pop.classList.add('hidden'); clearTimeout(pop._t); }
      const bar = $('battleBuffBar'); if (bar) { bar.innerHTML = ''; bar._key = ''; }
    },

    // ── 대화 ──
    showDialog(opts, done) {
      H.dlg = { name: opts.name, portrait: opts.portrait, lines: opts.lines.slice(), i: 0, done };
      $('dialog').classList.remove('hidden');
      H._renderDialog();
    },
    _renderDialog() {
      const d = H.dlg;
      $('dlgName').textContent = d.name;
      $('dlgPortrait').src = 'assets/portraits/' + d.portrait + '.png';
      $('dlgText').textContent = d.lines[d.i];
      $('dlgNext').textContent = d.i >= d.lines.length - 1 ? '닫기' : '계속';
    },

    // ── 전투 HUD ──
    buildBattleSlots(roster, classes) {
      const bar = $('slotBar'); bar.innerHTML = ''; H.slotsEls = [];
      roster.forEach((r, i) => {
        const c = classes[r.cls];
        const el = U.el('div', 'slot');
        el.setAttribute('data-i', i);
        el.innerHTML = `<img src="assets/portraits/${c.portrait}.png" alt=""><span class="lv">${r.lv}</span><div class="hp"><i></i></div>`;
        el.addEventListener('click', () => { U.Snd.click(); if (H.onSlot) H.onSlot(i); });
        bar.appendChild(el); H.slotsEls.push(el);
      });
    },
    updateBattleSlots(units, selectedSquad) {
      units.forEach((u, i) => {
        const el = H.slotsEls[i]; if (!el) return;
        const bar = el.querySelector('.hp i');
        bar.style.width = Math.max(0, u.hp / u.maxHp * 100) + '%';
        el.classList.toggle('dead', u.hp <= 0);
        el.classList.toggle('sel', u.hp > 0 && (selectedSquad === 0 || u.squad === selectedSquad));
      });
    },
    setSquad(sq) {
      document.querySelectorAll('.squad-tab').forEach((b) => b.classList.toggle('on', +b.getAttribute('data-squad') === sq));
    },
    setCmdState(states) {
      Object.keys(states).forEach((k) => { if (H.cmdBtns[k]) H.cmdBtns[k].classList.toggle('on', !!states[k]); });
    },

    setMinimap(name, map, opts) {
      H.minimaps = H.minimaps || {};
      if (!H.minimaps[name]) H.minimaps[name] = new Minimap(name === 'town' ? 'minimapTown' : 'minimapBattle', map, opts);
      return H.minimaps[name];
    },
  };

  window.MSR.hud = H;
})();
