// 『만상록(萬商錄)』 v0.5 미니맵 클릭 → 큰 지도 모달 (bigmap.js)
// - 마을(town): 건물·명패 핀 + 주민 NPC + 내 위치(초록 링) + 메인퀘스트 목표 핀
// - 오픈월드(field): 8개 도시 + 배회 몬스터 무리 8종 + 도로/해로 + 내 위치 + 목표 핀
// - 지도에서 건물·도시·몬스터 무리·빈 땅을 탭하면 모달이 닫히고 그 좌표로 자동 이동한다.

(function () {
  const $ = (id) => document.getElementById(id);
  const FONT = "'Pretendard', 'Noto Sans KR', sans-serif";
  const SERIF = "'Noto Serif KR', 'Batang', 'Pretendard', serif";

  let ctx = null;
  const st = {
    open: false, kind: 'town', raf: 0, t0: 0, time: 0,
    w: 0, h: 0, dpr: 1, sc: 1, ox: 0, oy: 0,
    hover: null, hoverDirty: false
  };

  function init(c) {
    ctx = c;
    const modal = $('bigMapModal');
    if (!modal) return;
    $('bigMapClose').addEventListener('click', () => close());
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    const cv = $('bigMapCanvas');
    cv.addEventListener('pointermove', (e) => {
      const p = toWorld(e);
      st.hover = hitAt(p.x, p.y);
      if (st.hover) cv.style.cursor = 'pointer'; else cv.style.cursor = 'default';
      updateTip();
    });
    cv.addEventListener('pointerleave', () => { st.hover = null; updateTip(); });
    cv.addEventListener('click', (e) => {
      const p = toWorld(e);
      const hit = hitAt(p.x, p.y);
      if (hit) pick(hit); else pick({ kind: 'point', x: p.x, y: p.y });
    });
    window.addEventListener('resize', () => { if (st.open) resize(); });
    window.addEventListener('keydown', (e) => { if (st.open && e.key === 'Escape') close(); });
  }

  function engine() { return st.kind === 'town' ? ctx.town : ctx.field; }
  function worldSize() { const e = engine(); return { W: e.W || e.WORLD_W, H: e.H || e.WORLD_H }; }

  function resize() {
    const cv = $('bigMapCanvas');
    const wrap = $('bigMapStage');
    const r = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    st.w = Math.max(200, r.width); st.h = Math.max(120, r.height); st.dpr = dpr;
    cv.width = Math.round(st.w * dpr); cv.height = Math.round(st.h * dpr);
    cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    const ws = worldSize();
    st.sc = Math.min(st.w / ws.W, st.h / ws.H);
    st.ox = (st.w - ws.W * st.sc) / 2;
    st.oy = (st.h - ws.H * st.sc) / 2;
  }

  function toScreen(x, y) { return { x: st.ox + x * st.sc, y: st.oy + y * st.sc }; }
  function toWorld(e) {
    const r = $('bigMapCanvas').getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    return { x: (sx - st.ox) / st.sc, y: (sy - st.oy) / st.sc };
  }

  // ── 히트 테스트 ────────────────────────────────────────────────
  function hitAt(wx, wy) {
    if (st.kind === 'town') {
      const tn = ctx.town;
      const sp = toScreen(wx, wy);
      // 1) 핀/명패 라벨
      for (const s of tn.spots) {
        const p = toScreen(s.px, s.py);
        if (Math.abs(sp.x - p.x) <= 46 && Math.abs(sp.y - p.y) <= 18) return { kind: 'spot', id: s.id, ref: s };
      }
      // 2) 건물 영역
      for (const s of tn.spots) {
        if (!s.hitPx) continue;
        const b = s.hitPx;
        if (wx >= b[0] && wx <= b[2] && wy >= b[1] && wy <= b[3]) return { kind: 'spot', id: s.id, ref: s };
      }
      return null;
    }
    const fd = ctx.field;
    const sp = toScreen(wx, wy);
    for (const c of fd.cities) {
      const p = toScreen(c.px, c.py);
      if (Math.hypot(sp.x - p.x, sp.y - p.y) <= 24) return { kind: 'city', id: c.id, ref: c };
      if (Math.abs(sp.x - p.x) <= 34 && sp.y > p.y + 10 && sp.y < p.y + 34) return { kind: 'city', id: c.id, ref: c };
    }
    for (const g of fd.packs) {
      const p = toScreen(g.x, g.y);
      if (Math.hypot(sp.x - p.x, sp.y - p.y) <= 22) return { kind: 'pack', index: g.idx, ref: g };
    }
    return null;
  }

  function updateTip() {
    const tip = $('bigMapTip'); if (!tip) return;
    const h = st.hover;
    if (!h) { tip.textContent = ''; return; }
    if (h.kind === 'spot') tip.textContent = `${h.ref.name} · ${h.ref.sub} — 탭하면 그곳으로 자동 이동`;
    else if (h.kind === 'city') tip.textContent = `${h.ref.region} · ${h.ref.name} — 탭하면 도로를 따라 자동 이동`;
    else if (h.kind === 'pack') tip.textContent = `${h.ref.name} · ${h.ref.foe} Lv.${h.ref.lv} — 탭하면 조우하러 자동 이동`;
  }

  function pick(h) {
    const kind = st.kind;
    close();
    if (kind === 'town') {
      if (h.kind === 'spot') ctx.onPickTown({ spot: h.id });
      else ctx.onPickTown({ point: { x: h.x, y: h.y } });
    } else {
      if (h.kind === 'city') ctx.onPickField({ city: h.id });
      else if (h.kind === 'pack') ctx.onPickField({ pack: h.index });
      else ctx.onPickField({ point: { x: h.x, y: h.y } });
    }
  }

  // ── 그리기 헬퍼 ────────────────────────────────────────────────
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  }
  function tag(c, cx, cy, text, opt) {
    opt = opt || {};
    c.save();
    c.font = `${opt.bold === false ? 600 : 700} ${opt.size || 12}px ${FONT}`;
    const tw = c.measureText(text).width;
    const bw = tw + (opt.padX == null ? 18 : opt.padX), bh = opt.h || 20;
    const x = cx - bw / 2, y = cy - bh / 2;
    rr(c, x, y, bw, bh, 5);
    c.fillStyle = opt.bg || 'rgba(30,21,14,0.92)'; c.fill();
    c.strokeStyle = opt.border || '#a07a44'; c.lineWidth = opt.lw || 1.2; c.stroke();
    c.fillStyle = opt.color || '#f3e3bf'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, cx, cy + 0.5);
    c.restore();
  }
  function ringPulse(c, sx, sy, baseR, col, t) {
    const pu = 0.5 + 0.5 * Math.sin(t * 4.2);
    c.save();
    c.strokeStyle = col; c.lineWidth = 2.2;
    c.beginPath(); c.ellipse(sx, sy, baseR + pu * 4, (baseR + pu * 4) * 0.62, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = col.replace(/[\d.]+\)$/, '0.16)');
    c.beginPath(); c.ellipse(sx, sy, baseR + pu * 4, (baseR + pu * 4) * 0.62, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawQuestTarget(c, q, t) {
    if (!q) return;
    const p = toScreen(q.x, q.y);
    ringPulse(c, p.x, p.y, 17, 'rgba(246,208,110,0.95)', t);
    // 목표 화살표
    const ay = p.y - 28 - Math.sin(t * 4.2) * 2.4;
    c.save();
    c.fillStyle = '#f6d06e'; c.strokeStyle = 'rgba(40,22,8,0.85)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(p.x - 6, ay); c.lineTo(p.x + 6, ay); c.lineTo(p.x, ay + 9); c.closePath(); c.fill(); c.stroke();
    c.restore();
    tag(c, p.x, ay - 18, `목표 · ${q.label}`, { bg: 'rgba(64,36,12,0.95)', border: '#f6d06e', color: '#fbe9c0', size: 12 });
  }

  function drawPlayerMark(c, px, py, label, t) {
    const p = toScreen(px, py);
    const pu = 0.5 + 0.5 * Math.sin(t * 5);
    c.save();
    c.strokeStyle = `rgba(116,255,140,${(0.65 + 0.35 * pu).toFixed(2)})`; c.lineWidth = 2.4;
    c.beginPath(); c.arc(p.x, p.y, 11 + pu * 5, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#74ff8c'; c.strokeStyle = '#0f2a15'; c.lineWidth = 2;
    c.beginPath(); c.arc(p.x, p.y, 6.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
    tag(c, p.x, p.y - 22, label || '내 위치', { bg: 'rgba(18,44,24,0.92)', border: '#74ff8c', color: '#d9ffe2', size: 11, h: 18 });
  }

  // ── 마을 큰 지도 ───────────────────────────────────────────────
  function drawTown(c, t) {
    const tn = ctx.town;
    const { W, H } = worldSize();
    if (tn.bgLoaded) c.drawImage(tn.bg, 0, 0, W, H);
    else { c.fillStyle = '#6b5b45'; c.fillRect(0, 0, W, H); }

    // 건물 영역 강조
    c.save();
    for (const s of tn.spots) {
      if (!s.hitPx) continue;
      const b = s.hitPx;
      const a = toScreen(b[0], b[1]), d = toScreen(b[2], b[3]);
      const hov = st.hover && st.hover.kind === 'spot' && st.hover.id === s.id;
      rr(c, a.x, a.y, d.x - a.x, d.y - a.y, 6);
      c.fillStyle = hov ? 'rgba(246,208,110,0.24)' : 'rgba(246,208,110,0.08)'; c.fill();
      c.strokeStyle = hov ? 'rgba(246,208,110,0.95)' : 'rgba(246,208,110,0.45)'; c.lineWidth = hov ? 2 : 1.2;
      c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
    }
    c.restore();

    // 주민 NPC 노란 점
    c.save();
    for (const n of tn.npcs) {
      const p = toScreen(n.x, n.y);
      c.fillStyle = '#f4cf55'; c.strokeStyle = 'rgba(30,20,8,0.9)'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(p.x, p.y, 4.4, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    c.restore();

    // 건물·명패 핀
    for (const s of tn.spots) {
      const p = toScreen(s.px, s.py);
      const hov = st.hover && st.hover.kind === 'spot' && st.hover.id === s.id;
      c.save();
      c.fillStyle = s.exit ? '#c2513f' : '#3a2b1d';
      c.strokeStyle = hov ? '#f6d06e' : '#c2a267'; c.lineWidth = hov ? 2.2 : 1.5;
      c.beginPath(); c.arc(p.x, p.y - 2, hov ? 9 : 7.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#f6d06e'; c.beginPath(); c.arc(p.x, p.y - 2, 2.6, 0, Math.PI * 2); c.fill();
      c.restore();
      tag(c, p.x, p.y - 22, s.name, { bg: hov ? 'rgba(92,46,20,0.96)' : 'rgba(30,21,14,0.92)', border: hov ? '#f6d06e' : '#a07a44', color: hov ? '#fff3d2' : '#f3e3bf', size: 12.5 });
    }

    const q = ctx.getQuestTarget('town');
    drawQuestTarget(c, q, t);
    drawPlayerMark(c, tn.player.x, tn.player.y, '내 위치', t);
  }

  // ── 오픈월드 큰 지도 ───────────────────────────────────────────
  function strokePoly(c, pts) {
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
  }
  function cityLabelPos(id) {
    return { hanyang: [0, 26], incheon: [-18, 2], gaeseong: [-20, 0], amrok: [22, -2], busan: [20, 14], bukgyeong: [0, 26], osaka: [0, 26], goa: [24, 2] }[id] || [0, 26];
  }
  function drawField(c, t) {
    const fd = ctx.field;
    const { W, H } = worldSize();
    if (fd.bgLoaded) c.drawImage(fd.bg, 0, 0, W, H);
    else { c.fillStyle = '#c9b58d'; c.fillRect(0, 0, W, H); }

    // 도로·해로
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const r of fd.routes) {
      if (r.type === 'sea') {
        c.setLineDash([7, 6]); c.lineDashOffset = -t * 10;
        c.strokeStyle = 'rgba(24,40,48,0.55)'; c.lineWidth = 6; strokePoly(c, r.pts);
        c.strokeStyle = 'rgba(226,240,236,0.9)'; c.lineWidth = 2.4; strokePoly(c, r.pts);
      } else {
        c.setLineDash([]);
        c.strokeStyle = 'rgba(52,35,18,0.6)'; c.lineWidth = 6.4; strokePoly(c, r.pts);
        c.strokeStyle = '#ecd7a4'; c.lineWidth = 2.8; strokePoly(c, r.pts);
      }
    }
    c.setLineDash([]); c.restore();

    // 몬스터 무리
    for (const g of fd.packs) {
      const p = toScreen(g.x, g.y);
      const gone = g.downUntil > fd.time;
      const hov = st.hover && st.hover.kind === 'pack' && st.hover.index === g.idx;
      c.save();
      c.globalAlpha = gone ? 0.32 : 1;
      c.fillStyle = hov ? '#f4705c' : '#e05446'; c.strokeStyle = 'rgba(40,10,6,0.9)'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(p.x, p.y, hov ? 10.5 : 8.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff1e4'; c.font = `700 10px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('!', p.x, p.y + 0.5);
      c.restore();
      if (!gone) tag(c, p.x, p.y - 22, `${g.name} Lv.${g.lv}`, { bg: hov ? 'rgba(92,30,22,0.96)' : 'rgba(34,21,15,0.92)', border: hov ? '#f4705c' : '#b8523f', color: '#f7e6cf', size: 11.5, h: 19 });
    }

    // 도시 (인장 배지 + 이름표)
    const curCityId = (ctx.getCityId && ctx.getCityId()) || '';
    for (const ct of fd.cities) {
      const p = toScreen(ct.px, ct.py);
      const hov = st.hover && st.hover.kind === 'city' && st.hover.id === ct.id;
      const cur = ct.id === curCityId;
      c.save();
      c.fillStyle = 'rgba(20,14,8,0.4)';
      c.beginPath(); c.ellipse(p.x, p.y + 4, 21, 11, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(p.x, p.y, hov ? 17 : 15, 0, Math.PI * 2);
      c.fillStyle = cur ? '#9b3f32' : (hov ? '#f6ecd6' : '#efe1c4'); c.fill();
      c.lineWidth = 2.4; c.strokeStyle = cur ? '#f6ebd5' : '#3a2a1a'; c.stroke();
      c.beginPath(); c.arc(p.x, p.y, 11.4, 0, Math.PI * 2);
      c.lineWidth = 1; c.strokeStyle = cur ? 'rgba(246,235,213,0.5)' : 'rgba(110,78,42,0.55)'; c.stroke();
      c.fillStyle = cur ? '#f6ebd5' : '#3a2a1a'; c.font = `700 15px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(ct.seal, p.x, p.y + 1);
      c.restore();
      const off = cityLabelPos(ct.id);
      tag(c, p.x + off[0], p.y + off[1], ct.name, { bg: cur ? 'rgba(84,30,22,0.95)' : (hov ? 'rgba(66,48,26,0.96)' : 'rgba(30,21,14,0.92)'), border: cur ? '#e2b566' : (hov ? '#f6d06e' : '#a07a44'), color: cur ? '#fbe9c8' : '#ecd9b4', size: 13, h: 21 });
    }

    const q = ctx.getQuestTarget('field');
    drawQuestTarget(c, q, t);
    drawPlayerMark(c, fd.player.x, fd.player.y, '내 위치', t);
  }

  function draw() {
    const cv = $('bigMapCanvas');
    const c = cv.getContext('2d');
    c.clearRect(0, 0, st.w, st.h);
    c.fillStyle = '#171009'; c.fillRect(0, 0, st.w, st.h);
    if (st.kind === 'town') drawTown(c, st.time); else drawField(c, st.time);
    // 테두리 안쪽 비네트
    c.save();
    c.strokeStyle = 'rgba(20,12,6,0.55)'; c.lineWidth = 2;
    c.strokeRect(1, 1, st.w - 2, st.h - 2);
    c.restore();
  }

  function loop(ts) {
    if (!st.open) return;
    if (!st.t0) st.t0 = ts;
    st.time = (ts - st.t0) / 1000;
    draw();
    st.raf = requestAnimationFrame(loop);
  }

  const LEGEND = {
    town: '<span><i class="lg-dot is-me"></i>내 위치</span><span><i class="lg-dot is-city"></i>건물·명패</span><span><i class="lg-dot is-quest"></i>퀘스트 목표</span>',
    field: '<span><i class="lg-dot is-city"></i>도시</span><span><i class="lg-dot is-pack"></i>몬스터 무리</span><span><i class="lg-dot is-me"></i>내 위치</span><span><i class="lg-dot is-quest"></i>퀘스트 목표</span>'
  };

  function open(kind) {
    if (!ctx) return;
    st.kind = kind === 'field' ? 'field' : 'town';
    st.open = true; st.hover = null; st.t0 = 0; st.time = 0;
    const modal = $('bigMapModal');
    $('bigMapKicker').textContent = st.kind === 'town' ? '한양 마을' : '거상 오픈월드';
    $('bigMapTitle').textContent = st.kind === 'town' ? '한양 큰 지도' : '동아시아 큰 지도';
    $('bigMapLegend').innerHTML = LEGEND[st.kind];
    $('bigMapHint').textContent = st.kind === 'town'
      ? '건물·명패·빈 땅을 탭하면 그곳으로 바로 걸어갑니다 (조이스틱을 밀면 수동 전환)'
      : '도시·몬스터 무리·빈 땅을 탭하면 그곳으로 바로 이동합니다 (조이스틱을 밀면 수동 전환)';
    $('bigMapTip').textContent = '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    resize();
    if (ctx.sfx) ctx.sfx('click');
    cancelAnimationFrame(st.raf);
    st.raf = requestAnimationFrame(loop);
  }

  function close() {
    if (!st.open) return;
    st.open = false; st.hover = null;
    cancelAnimationFrame(st.raf);
    const modal = $('bigMapModal');
    if (modal) { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); }
  }

  function isOpen() { return st.open; }

  window.MSR_BigMap = { init, open, close, isOpen };
})();
