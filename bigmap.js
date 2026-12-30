// 『만상록(萬商錄)』 v0.6 큰 지도 검색 모달 (bigmap.js) — worldmap_bg.jpg 는 오직 이 창 전용
// · 상단 필터 탭: 마을 | 교역품 | 사냥터 | NPC/임무 | 내 위치
// · 중앙: 동아시아 도로망 지도(드래그·휠·± 확대) + 활성 탭 핀 강조
// · 우측: 실시간 검색창 + 가나다순 스크롤 목록 → 항목/핀 클릭 시 핀 하이라이트 + 실제 오픈필드 해당 성문/도시/무리로 자동 도보 이동

(function () {
  const $ = (id) => document.getElementById(id);
  const FONT = "'Pretendard', 'Noto Sans KR', sans-serif";
  const SERIF = "'Noto Serif KR', 'Batang', 'Pretendard', serif";
  const MW = 1344, MH = 756;

  const TABS = [
    ['town', '마을'], ['goods', '교역품'], ['hunt', '사냥터'], ['npc', 'NPC/임무'], ['me', '내 위치']
  ];

  // 필드 세계 좌표(4800×3200) → 큰 지도 % 추정 (8개 성문 기준 역거리 가중 보간)
  const ANCHORS = [
    { wx: 2400, wy: 1534, mx: 66.7, my: 39.3 }, { wx: 560, wy: 1770, mx: 61.3, my: 41.6 },
    { wx: 2540, wy: 876, mx: 63.3, my: 36.3 }, { wx: 2520, wy: 2960, mx: 68.2, my: 49.2 },
    { wx: 1830, wy: 300, mx: 65.0, my: 25.0 }, { wx: 330, wy: 440, mx: 32.5, my: 41.5 },
    { wx: 4400, wy: 2560, mx: 85.2, my: 51.8 }, { wx: 360, wy: 2620, mx: 12.8, my: 82.5 }
  ];
  function fieldMapPos(wx, wy) {
    let sw = 0, sx = 0, sy = 0;
    for (const a of ANCHORS) {
      const d2 = Math.pow(wx - a.wx, 2) + Math.pow(wy - a.wy, 2);
      const w = 1 / Math.max(4000, d2);
      sw += w; sx += a.mx * w; sy += a.my * w;
    }
    return { x: (sx / sw) / 100 * MW, y: (sy / sw) / 100 * MH };
  }

  let ctx = null;
  const st = {
    open: false, tab: 'town', raf: 0, t0: 0, time: 0,
    w: 0, h: 0, dpr: 1,
    k: 1, cx: MW / 2, cy: MH / 2,
    selected: null, hover: null, query: '',
    entries: [], bgLoaded: false, bg: null,
    drag: null, pickTimer: null
  };

  function loadBg() {
    if (st.bg) return;
    st.bg = new Image();
    st.bg.onload = () => { st.bgLoaded = true; };
    st.bg.src = 'assets/worldmap_bg.jpg';
  }

  function init(c) {
    ctx = c;
    loadBg();
    const modal = $('bigMapModal');
    if (!modal) return;
    $('bigMapClose').addEventListener('click', () => close());
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    const tabsEl = $('bmTabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-bmtab]'); if (!b) return;
        st.tab = b.dataset.bmtab;
        st.selected = null; st.query = '';
        const inp = $('bigMapSearch'); if (inp) inp.value = '';
        if (ctx.sfx) ctx.sfx('click');
        refresh();
      });
    }
    const inp = $('bigMapSearch');
    if (inp) inp.addEventListener('input', () => { st.query = inp.value.trim(); renderList(); });
    const list = $('bigMapList');
    if (list) {
      list.addEventListener('click', (e) => {
        const b = e.target.closest('.bm-item'); if (!b) return;
        selectEntry(b.dataset.key, true);
      });
    }
    const zi = $('bmZoomIn'), zo = $('bmZoomOut');
    if (zi) zi.addEventListener('click', () => zoomAt(1.28));
    if (zo) zo.addEventListener('click', () => zoomAt(1 / 1.28));

    const cv = $('bigMapCanvas');
    cv.addEventListener('pointerdown', (e) => {
      st.drag = { x: e.clientX, y: e.clientY, cx: st.cx, cy: st.cy, moved: false };
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      if (st.drag) {
        const dx = e.clientX - st.drag.x, dy = e.clientY - st.drag.y;
        if (Math.hypot(dx, dy) > 5) st.drag.moved = true;
        if (st.drag.moved) {
          st.cx = st.drag.cx - dx / st.k; st.cy = st.drag.cy - dy / st.k;
          clampView();
        }
        return;
      }
      const p = toMap(r, e.clientX, e.clientY);
      st.hover = hitPin(p.x, p.y);
      cv.style.cursor = st.hover ? 'pointer' : 'grab';
      updateTip();
    });
    const endDrag = (e) => {
      if (!st.drag) return;
      const moved = st.drag.moved;
      st.drag = null;
      if (moved) return;
      const r = cv.getBoundingClientRect();
      const p = toMap(r, e.clientX, e.clientY);
      const hit = hitPin(p.x, p.y);
      if (hit) selectEntry(hit.key, true);
    };
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', () => { st.drag = null; });
    cv.addEventListener('wheel', (e) => {
      if (!st.open) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const p = toMap(r, e.clientX, e.clientY);
      zoomAt(e.deltaY > 0 ? 1 / 1.15 : 1.15, p);
    }, { passive: false });

    window.addEventListener('resize', () => { if (st.open) resize(); });
    window.addEventListener('keydown', (e) => { if (st.open && e.key === 'Escape') close(); });
  }

  // ── 좌표 ────────────────────────────────────────────────────
  function toScreen(mx, my) {
    return { x: (mx - st.cx) * st.k + st.w / 2, y: (my - st.cy) * st.k + st.h / 2 };
  }
  function toMap(r, clientX, clientY) {
    const sx = clientX - r.left, sy = clientY - r.top;
    return { x: (sx - st.w / 2) / st.k + st.cx, y: (sy - st.h / 2) / st.k + st.cy };
  }
  function clampView() {
    const halfW = st.w / (2 * st.k), halfH = st.h / (2 * st.k);
    st.cx = halfW * 2 >= MW ? MW / 2 : Math.max(halfW, Math.min(MW - halfW, st.cx));
    st.cy = halfH * 2 >= MH ? MH / 2 : Math.max(halfH, Math.min(MH - halfH, st.cy));
  }
  function zoomAt(f, focus) {
    const before = focus || { x: st.cx, y: st.cy };
    const nk = Math.max(1, Math.min(3.4, st.k * f));
    if (nk === st.k) return;
    // focus 지점이 화면 같은 위치에 남도록 중심 보정
    const sx = (before.x - st.cx) * st.k, sy = (before.y - st.cy) * st.k;
    st.k = nk;
    st.cx = before.x - sx / st.k;
    st.cy = before.y - sy / st.k;
    clampView();
  }
  function focusOn(x, y, k) {
    st.k = Math.max(st.k, k || 1.7);
    st.cx = x; st.cy = y;
    clampView();
  }

  function resize() {
    const cv = $('bigMapCanvas');
    const wrap = $('bigMapStage');
    if (!cv || !wrap) return;
    const r = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    st.w = Math.max(200, r.width); st.h = Math.max(120, r.height); st.dpr = dpr;
    cv.width = Math.round(st.w * dpr); cv.height = Math.round(st.h * dpr);
    cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    if (st.k === 1) { st.cx = MW / 2; st.cy = MH / 2; }
    clampView();
  }

  // ── 항목 구축 ───────────────────────────────────────────────
  function cityByName(name) {
    const D = window.MSR_DATA;
    const c = D.cities.find(x => x.name === name || x.id === name);
    return c ? c.id : 'hanyang';
  }
  function buildEntries(tab) {
    const D = window.MSR_DATA;
    const fd = ctx.field;
    const out = [];
    const rnd = (i, r) => ({ dx: Math.cos(i * 2.4) * r, dy: Math.sin(i * 2.4) * r * 0.6 });
    if (tab === 'town') {
      fd.gates.forEach((g, i) => {
        out.push({
          key: 'gate:' + g.id, name: g.name, sub: `${g.region} · ${g.def.tag}`,
          hint: '성문/포구 — 탭하면 실제 오픈필드에서 그곳까지 자동 도보 이동 후 입장',
          x: g.mx / 100 * MW, y: g.my / 100 * MH, color: '#f4cf55',
          pick: { kind: 'gate', city: g.id }
        });
      });
    } else if (tab === 'goods') {
      D.goods.forEach((g, i) => {
        const cid = cityByName(g.origin);
        const c = D.cities.find(x => x.id === cid) || D.cities[0];
        const o = rnd(i, 34);
        out.push({
          key: 'good:' + g.id, name: g.name, sub: `특산 ${g.origin} · 기본 ${Math.round(g.base).toLocaleString('ko-KR')}냥`,
          hint: `${g.origin} 장시 — 탭하면 특산 도시 성문으로 자동 이동`,
          x: c.x / 100 * MW + o.dx, y: c.y / 100 * MH + o.dy, color: '#7fd3a6',
          pick: { kind: 'gate', city: cid }
        });
      });
    } else if (tab === 'hunt') {
      fd.packs.forEach((p, i) => {
        out.push({
          key: 'pack:' + p.idx, name: p.name, sub: `${p.foe} · Lv.${p.lv} · ${p.region} ${p.zone}`,
          hint: `보상 ${Math.round(p.def.reward).toLocaleString('ko-KR')}냥 — 탭하면 무리에게 자동 도보 이동`,
          x: p.def.x / 100 * MW, y: p.def.y / 100 * MH, color: '#e05446',
          pick: { kind: 'pack', index: p.idx }
        });
      });
    } else if (tab === 'npc') {
      (D.mapNpcs || []).forEach((n, i) => {
        let x, y;
        let pick;
        if (n.target.kind === 'town') {
          const o = rnd(i % 7, 26);
          const hn = D.cities.find(c => c.id === 'hanyang');
          x = hn.x / 100 * MW + o.dx; y = hn.y / 100 * MH + o.dy + 8;
          pick = { kind: 'town', spot: n.target.spot };
        } else {
          const c = D.cities.find(c => c.id === n.target.city) || D.cities[0];
          const o = rnd(i, 22);
          x = c.x / 100 * MW + o.dx; y = c.y / 100 * MH + o.dy;
          pick = { kind: 'gate', city: n.target.city };
        }
        out.push({
          key: 'npc:' + n.id, name: n.name, sub: `${n.where} · ${n.hint}`,
          hint: '탭하면 이 NPC가 있는 곳으로 자동 도보 이동',
          x, y, color: '#f0a85e', pick
        });
      });
      const q = ctx.getQuestTarget && ctx.getQuestTarget();
      if (q) {
        let x, y;
        if (q.screen === 'town') {
          const hn = D.cities.find(c => c.id === 'hanyang');
          x = hn.x / 100 * MW; y = hn.y / 100 * MH + 26;
        } else {
          const p = fieldMapPos(q.x, q.y); x = p.x; y = p.y;
        }
        out.push({
          key: 'quest:main', name: `메인 퀘스트 · ${q.label}`, sub: `목표 — ${q.label}`,
          hint: '탭하면 메인 퀘스트 목표까지 자동 이동',
          x, y, color: '#f6d06e', pick: { kind: 'quest' }
        });
      }
    } else {
      // 내 위치
      const P = fd.player;
      const p = fieldMapPos(P.x, P.y);
      out.push({
        key: 'me:pos', name: `내 위치 · ${fd.zoneLabel()}`,
        sub: `세계 좌표 (${Math.round(P.x)}, ${Math.round(P.y)})`,
        hint: '지도에서 현재 위치를 비춥니다',
        x: p.x, y: p.y, color: '#74ff8c', pick: { kind: 'me' }
      });
    }
    return out;
  }

  function refresh() {
    st.entries = buildEntries(st.tab);
    document.querySelectorAll('.bm-tab').forEach(b => b.classList.toggle('is-active', b.dataset.bmtab === st.tab));
    renderList();
    if (st.tab === 'me' && st.entries.length) {
      focusOn(st.entries[0].x, st.entries[0].y, 2.0);
      st.selected = st.entries[0].key;
    }
    updateTip();
  }

  function filtered() {
    const q = st.query.toLowerCase();
    const arr = !q ? st.entries.slice() : st.entries.filter(e => (e.name + ' ' + e.sub).toLowerCase().includes(q));
    arr.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    return arr;
  }

  function renderList() {
    const list = $('bigMapList'); if (!list) return;
    const arr = filtered();
    const cnt = $('bigMapCount');
    if (cnt) cnt.textContent = `${arr.length}개 항목`;
    if (!arr.length) {
      list.innerHTML = `<div class="bm-empty">검색 결과가 없습니다.</div>`;
      return;
    }
    list.innerHTML = arr.map(e => `
      <button type="button" class="bm-item ${st.selected === e.key ? 'is-selected' : ''}" data-key="${e.key}">
        <span class="bm-dot" style="background:${e.color}"></span>
        <span class="bm-item-main"><span class="bm-item-name">${esc(e.name)}</span><span class="bm-item-sub">${esc(e.sub)}</span></span>
      </button>`).join('');
  }

  function entryByKey(key) { return st.entries.find(e => e.key === key) || null; }

  function selectEntry(key, doPick) {
    const e = entryByKey(key);
    if (!e) return;
    st.selected = key;
    focusOn(e.x, e.y, 1.8);
    renderList();
    updateTip();
    if (ctx.sfx) ctx.sfx('click');
    if (doPick) {
      clearTimeout(st.pickTimer);
      // 핀 하이라이트를 잠깐 보여 주고 바로 실제 오픈필드 자동 도보 이동
      st.pickTimer = setTimeout(() => {
        const pick = e.pick;
        if (pick.kind === 'me') { updateTip(); return; }
        close();
        if (ctx.onPick) ctx.onPick(pick);
      }, 420);
    }
  }

  function hitPin(mx, my) {
    // 화면 좌표 기준 반경 16px 이내 핀
    for (let i = st.entries.length - 1; i >= 0; i--) {
      const e = st.entries[i];
      const sx = (e.x - st.cx) * st.k + st.w / 2, sy = (e.y - st.cy) * st.k + st.h / 2;
      if (sx < -20 || sx > st.w + 20 || sy < -20 || sy > st.h + 20) continue;
      if (Math.hypot(mx - e.x, my - e.y) * st.k < 16) return e;
    }
    return null;
  }

  function updateTip() {
    const tip = $('bigMapTip'); if (!tip) return;
    const e = st.hover || entryByKey(st.selected);
    if (!e) { tip.textContent = ''; return; }
    tip.textContent = `${e.name} — ${e.hint}`;
  }

  // ── 그리기 ──────────────────────────────────────────────────
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

  function strokePoly(c, pts) {
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
  }

  function draw() {
    const cv = $('bigMapCanvas'); if (!cv) return;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, st.w, st.h);
    c.fillStyle = '#14100b'; c.fillRect(0, 0, st.w, st.h);

    c.save();
    c.translate(st.w / 2, st.h / 2);
    c.scale(st.k, st.k);
    c.translate(-st.cx, -st.cy);

    // 지도 배경
    if (st.bgLoaded) c.drawImage(st.bg, 0, 0, MW, MH);
    else { c.fillStyle = '#c9b58d'; c.fillRect(0, 0, MW, MH); }

    // 도로·해로
    const D = window.MSR_DATA;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    (D.routes || []).forEach(r => {
      const a = D.cities.find(x => x.id === r.from), b = D.cities.find(x => x.id === r.to);
      if (!a || !b) return;
      const pts = [{ x: a.x / 100 * MW, y: a.y / 100 * MH }]
        .concat((r.via || []).map(v => ({ x: v[0] / 100 * MW, y: v[1] / 100 * MH })))
        .concat([{ x: b.x / 100 * MW, y: b.y / 100 * MH }]);
      if (r.type === 'sea') {
        c.setLineDash([9, 7]); c.lineDashOffset = -st.time * 9;
        c.strokeStyle = 'rgba(20,34,40,0.55)'; c.lineWidth = 6; strokePoly(c, pts);
        c.strokeStyle = 'rgba(226,240,236,0.9)'; c.lineWidth = 2.4; strokePoly(c, pts);
      } else {
        c.setLineDash([]);
        c.strokeStyle = 'rgba(52,35,18,0.55)'; c.lineWidth = 5; strokePoly(c, pts);
        c.strokeStyle = '#ecd7a4'; c.lineWidth = 2.2; strokePoly(c, pts);
      }
    });
    c.setLineDash([]); c.restore();

    // 핀 (활성 탭)
    for (const e of st.entries) {
      const sel = st.selected === e.key;
      const hov = st.hover && st.hover.key === e.key;
      const sx = e.x, sy = e.y;
      if (sx < st.cx - st.w / (2 * st.k) - 80 || sx > st.cx + st.w / (2 * st.k) + 80) continue;
      if (sy < st.cy - st.h / (2 * st.k) - 40 || sy > st.cy + st.h / (2 * st.k) + 40) continue;
      const r = (sel ? 9.5 : (hov ? 8.5 : 6.8)) / Math.sqrt(st.k);
      if (sel) {
        const pu = 0.5 + 0.5 * Math.sin(st.time * 4.4);
        c.save();
        c.strokeStyle = `rgba(246,208,110,${(0.6 + 0.4 * pu).toFixed(2)})`;
        c.lineWidth = 2.4 / Math.sqrt(st.k);
        c.beginPath(); c.arc(sx, sy, (14 + pu * 5) / Math.sqrt(st.k), 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      c.save();
      c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2);
      c.fillStyle = e.color; c.fill();
      c.lineWidth = 2 / Math.sqrt(st.k); c.strokeStyle = sel ? '#fff4d6' : 'rgba(30,20,10,0.9)'; c.stroke();
      c.beginPath(); c.arc(sx, sy, r * 0.36, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
      // 이름표
      const fs = 12 / Math.sqrt(st.k);
      c.font = `700 ${fs}px ${FONT}`;
      const label = e.name + (e.sub && st.tab === 'hunt' ? '' : '');
      const tw = c.measureText(label).width + 14 / Math.sqrt(st.k);
      const bh = 19 / Math.sqrt(st.k);
      const ly = sy - r - bh - 4 / Math.sqrt(st.k);
      rr(c, sx - tw / 2, ly, tw, bh, 4 / Math.sqrt(st.k));
      c.fillStyle = sel ? 'rgba(84,30,22,0.95)' : (hov ? 'rgba(66,48,26,0.95)' : 'rgba(30,21,14,0.9)'); c.fill();
      c.strokeStyle = sel ? '#f6d06e' : (hov ? '#f0c27a' : '#a07a44'); c.lineWidth = 1.1 / Math.sqrt(st.k); c.stroke();
      c.fillStyle = sel ? '#fff3d2' : '#ecd9b4';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(label, sx, ly + bh / 2 + 0.6 / Math.sqrt(st.k));
      c.restore();
    }

    // 내 위치 초록 링 (다른 탭에서도 항상 표시)
    if (ctx.field) {
      const pp = fieldMapPos(ctx.field.player.x, ctx.field.player.y);
      const pu = 0.5 + 0.5 * Math.sin(st.time * 5);
      c.save();
      c.strokeStyle = `rgba(116,255,140,${(0.55 + 0.35 * pu).toFixed(2)})`;
      c.lineWidth = 2.2 / Math.sqrt(st.k);
      c.beginPath(); c.arc(pp.x, pp.y, (8 + pu * 4) / Math.sqrt(st.k), 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#74ff8c'; c.strokeStyle = '#0f2a15'; c.lineWidth = 1.6 / Math.sqrt(st.k);
      c.beginPath(); c.arc(pp.x, pp.y, 4.6 / Math.sqrt(st.k), 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    }

    // 퀘스트 목표 금빛 링 (목표가 있으면 모든 탭에서 표시)
    const q = ctx.getQuestTarget && ctx.getQuestTarget();
    if (q) {
      let qp;
      if (q.screen === 'town') {
        const hn = D.cities.find(x => x.id === 'hanyang');
        qp = { x: hn.x / 100 * MW, y: hn.y / 100 * MH + 14 };
      } else qp = fieldMapPos(q.x, q.y);
      const pu = 0.5 + 0.5 * Math.sin(st.time * 4.2);
      c.save();
      c.strokeStyle = `rgba(246,208,110,${(0.6 + 0.35 * pu).toFixed(2)})`;
      c.lineWidth = 2 / Math.sqrt(st.k);
      c.beginPath(); c.arc(qp.x, qp.y, (11 + pu * 4) / Math.sqrt(st.k), 0, Math.PI * 2); c.stroke();
      c.restore();
    }

    c.restore();

    // 안쪽 테두리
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

  function open(kind) {
    if (!ctx) return;
    st.open = true; st.hover = null; st.t0 = 0; st.time = 0;
    st.tab = st.tab || 'town';
    st.selected = null; st.query = '';
    st.k = 1; st.cx = MW / 2; st.cy = MH / 2;
    const inp = $('bigMapSearch'); if (inp) inp.value = '';
    const modal = $('bigMapModal');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    refresh();
    resize();
    if (ctx.sfx) ctx.sfx('click');
    cancelAnimationFrame(st.raf);
    st.raf = requestAnimationFrame(loop);
  }

  function close() {
    if (!st.open) return;
    st.open = false; st.hover = null; st.drag = null;
    clearTimeout(st.pickTimer);
    cancelAnimationFrame(st.raf);
    const modal = $('bigMapModal');
    if (modal) { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); }
  }

  function isOpen() { return st.open; }

  window.MSR_BigMap = { init, open, close, isOpen, fieldMapPos };
})();
