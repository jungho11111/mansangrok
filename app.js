// 『만상록(萬商錄)』 v0.5 앱 컨트롤러 (app.js)
// 부팅(타이틀→서버→3슬롯) → 걷는 한양 마을 → 거상 오픈월드 지도(8도시 · 배회 몬스터 무리) → 도시 장시(도시별 시세 차익) → 초광각 12인 RTS 전투
// + 교역 지도(역참) · 상단 교역소(교역품/상재/장비 단련/용병 고용/좌판) · 채집·채광 · 주막(용병단·도감)
// localStorage는 서버·슬롯별로 분리 저장(ms_v02_<server>_slot<n>) — 3슬롯이 서로 덮어쓰지 않는다.

(function () {
  const D = window.MSR_DATA;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;

  // ══════════════════════════════════════════════════════════
  //  SFX (Web Audio 합성 — 외부 파일 없음)
  // ══════════════════════════════════════════════════════════
  let audioCtx = null;
  // v0.6: 첫 터치에 '딱' 소리가 나지 않도록 기본은 소리 꺼짐(무음) — 상단 바 [소리] 버튼을 눌러야 AudioContext를 만든다
  const meta = (() => {
    let m = { server: null, lastSlot: null, muted: true, soundVer: 'v06' };
    try { m = Object.assign(m, JSON.parse(localStorage.getItem('ms_v02_meta')) || {}); }
    catch (e) { /* ignore */ }
    if (m.soundVer !== 'v06') { m.muted = true; m.soundVer = 'v06'; }
    return m;
  })();
  function saveMeta() { try { localStorage.setItem('ms_v02_meta', JSON.stringify(meta)); } catch (e) { /* ignore */ } }

  function getAudio() {
    if (meta.muted) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function playSfx(type) {
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    if (type === 'click') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(190, now + 0.05);
      gain.gain.setValueAtTime(0.07, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06); osc.start(now); osc.stop(now + 0.065);
    } else if (type === 'step') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(210, now); osc.frequency.exponentialRampToValueAtTime(150, now + 0.04);
      gain.gain.setValueAtTime(0.03, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05); osc.start(now); osc.stop(now + 0.055);
    } else if (type === 'bow') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
      gain.gain.setValueAtTime(0.045, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1); osc.start(now); osc.stop(now + 0.11);
    } else if (type === 'cannon') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(125, now); osc.frequency.exponentialRampToValueAtTime(36, now + 0.24);
      gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26); osc.start(now); osc.stop(now + 0.27);
    } else if (type === 'heal') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(480, now); osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
      gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2); osc.start(now); osc.stop(now + 0.22);
    } else if (type === 'focus') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(440, now); osc.frequency.setValueAtTime(660, now + 0.08); osc.frequency.setValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.055, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28); osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'coin') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(880, now); osc.frequency.setValueAtTime(1180, now + 0.06);
      gain.gain.setValueAtTime(0.07, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19); osc.start(now); osc.stop(now + 0.2);
    } else if (type === 'horn' || type === 'win') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(220, now); osc.frequency.setValueAtTime(330, now + 0.12); osc.frequency.setValueAtTime(440, now + 0.24);
      gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45); osc.start(now); osc.stop(now + 0.46);
    } else {
      osc.disconnect(); gain.disconnect();
    }
  }

  // ══════════════════════════════════════════════════════════
  //  아이콘 (순수 SVG — 조선 톤)
  // ══════════════════════════════════════════════════════════
  function unitSvg(role) {
    // v0.4: Ahri-Studio 병과 문장(cls_*.png) — 역할별 금테 원형 문장
    const A = window.MSR_ART;
    const cls = (A && A.ROLE_CREST[role]) || 'cls_infantry';
    return A ? A.crestTag(cls) : '';
  }

  function spotSvg(id) {
    // v0.4: Ahri-Studio 지형·건물 아이콘 (camp/coin/attack/merit/village/forest/flag)
    const A = window.MSR_ART;
    const name = (A && A.SPOT_ICON[id]) || 'flag';
    return A ? A.iconTag(name) : '';
  }

  // ══════════════════════════════════════════════════════════
  //  교역품 아이콘 (24px 잉크+담채 SVG)
  // ══════════════════════════════════════════════════════════
  function goodIconSvg(id) {
    // v0.4: 교역품 16종은 새로 그린 회화 아이콘(assets/art/goods/*.png), 잡템·재료·단련·고용·좌판은 킷 아이콘
    return window.MSR_ART ? window.MSR_ART.goodIconTag(id) : '';
  }


  // ══════════════════════════════════════════════════════════
  //  UTIL
  // ══════════════════════════════════════════════════════════
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  const todayKST = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const CREDIT_NAMES = ['행상', '보부상', '객주', '거상', '도상', '포상', '상왕', '거부', '천하객주', '만상지왕'];
  function creditName(lv) { return CREDIT_NAMES[Math.max(0, Math.min(9, lv - 1))]; }

  // ── 도시별 시세: 특산(매입 저렴 −24%) · 수요(매도 고가 +34%) · 일반
  function cityMul(cityId, goodId) {
    const c = D.cities.find(x => x.id === cityId) || D.cities[0];
    if (c && c.specialty && c.specialty.includes(goodId)) return D.cityMarket.specialtyMul;
    if (c && c.demand && c.demand.includes(goodId)) return D.cityMarket.demandMul;
    const s = cityId + ':' + goodId;
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    return 1 + (h / 996 - 0.5) * 2 * D.cityMarket.neutralSpread;
  }
  function cityPrice(cityId, goodId) {
    const g = D.goods.find(x => x.id === goodId);
    if (!g) return 0;
    const base = (App.prices && App.prices[goodId]) || g.base;
    return Math.max(10, Math.round(base * cityMul(cityId, goodId) / 10) * 10);
  }
  function cityTag(cityId, goodId) {
    const c = D.cities.find(x => x.id === cityId);
    if (c && c.specialty.includes(goodId)) return 'specialty';
    if (c && c.demand.includes(goodId)) return 'demand';
    return 'neutral';
  }
  function bestSellCity(goodId, fromCityId) {
    let best = null;
    D.cities.forEach(c => {
      if (c.id === fromCityId) return;
      const p = cityPrice(c.id, goodId);
      if (!best || p > best.price) best = { city: c, price: p };
    });
    return best;
  }
  function goodName(id) { const g = D.goods.find(x => x.id === id); return g ? g.name : id; }
  function xpNeed(level) { return 100 + (level - 1) * 70; }

  // ══════════════════════════════════════════════════════════
  //  STORAGE (서버·슬롯별 분리)
  // ══════════════════════════════════════════════════════════
  const slotKey = (srv, i) => `ms_v02_${srv}_slot${i}`;
  function loadSlot(srv, i) {
    try { const raw = localStorage.getItem(slotKey(srv, i)); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function deleteSlot(srv, i) { try { localStorage.removeItem(slotKey(srv, i)); } catch (e) { /* ignore */ } }

  // ══════════════════════════════════════════════════════════
  //  v0.6 캐릭터 생성 데이터 (4개국 × 남/녀 8인 · 스탯 배분 · 장비/가방)
  // ══════════════════════════════════════════════════════════
  function newCharacter(charDef, nick, alloc) {
    return {
      v: 4, nick,
      charId: charDef.id, nation: charDef.nation, nationName: charDef.nationName, sex: charDef.sex,
      appearance: charDef.id, appearanceName: charDef.name,
      alloc: { str: alloc.str || 0, agi: alloc.agi || 0, vit: alloc.vit || 0, int: alloc.int || 0 },
      generals: {}, title: '',
      quest: { stage: 1, walkPx: 0, q3Bought: 0, q3Sold: 0, completed: [], tutSeen: [] },
      createdAt: Date.now(),
      level: 1, xp: 0, gold: 24850, creditXp: 120,
      cityId: 'hanyang',
      inventory: { hongsam: 2, herbs: 5 },
      avgCost: { hongsam: 11800, herbs: 1400 },
      upgrades: {}, hires: {},
      junk: {}, materials: {},
      bag: { trainer_weapon: 1 }, equip: {},
      gather: { date: todayKST(), used: 0, active: null },
      listings: [],
      packIdx: 0,
      stats: { wins: 0, battles: 0, earned: 0 }
    };
  }

  function charDefOf(c) {
    const list = D.createChars || [];
    if (!c) return list[0];
    if (c.charId) { const d = list.find(x => x.id === c.charId); if (d) return d; }
    const legacy = {
      joseon_merchant: 'joseon_m', joseon_archer: 'joseon_m', joseon_spear: 'joseon_m',
      ming_leader: 'ming_m', ming_cannon: 'ming_m', ming_shield: 'ming_m',
      japan_merchant: 'japan_m', japan_gunner: 'japan_m', japan_cavalry: 'japan_m',
      india_merchant: 'india_m', india_monk: 'india_m', india_mpmonk: 'india_m'
    };
    const id = legacy[c.appearance] || ((c.nation || 'joseon') + '_m');
    return list.find(x => x.id === id) || list[0];
  }
  function appearanceOf(c) {
    const d = charDefOf(c);
    return { id: d.id, name: d.name, tag: `${d.nationName} · ${d.sex}`, portrait: d.portrait, def: d };
  }
  function appearancePortrait(c) {
    const d = charDefOf(c);
    return window.MSR_ART.portraitPath((d && d.portrait) || 'hero_joseon');
  }

  // ── v0.6 스탯 배분 + 장착 장비 → 주인공 보너스 ─────────────────
  function heroBonus(ch) {
    const a = (ch && ch.alloc) || {};
    const b = { hp: (a.vit || 0) * 6, mp: (a.int || 0) * 3, atk: Math.round((a.str || 0) * 1.5), def: Math.round((a.agi || 0) * 0.4) };
    if (ch && ch.equip) {
      Object.keys(ch.equip).forEach(slot => {
        const it = D.items && D.items[ch.equip[slot]];
        if (it) { b.hp += it.hp || 0; b.mp += it.mp || 0; b.atk += it.atk || 0; b.def += it.def || 0; }
      });
    }
    return b;
  }
  function heroTotals(ch) {
    const b = heroBonus(ch);
    return { hp: 340 + b.hp, mp: 100 + b.mp, atk: 30 + b.atk, def: 12 + b.def };
  }
  function itemIconPath(id) {
    if (D.items && D.items[id] && D.items[id].icon) return D.items[id].icon;
    if (window.MSR_ART && window.MSR_ART.GOOD_IDS.includes(id)) return `assets/art/goods/${id}.png`;
    if (window.MSR_ART && window.MSR_ART.JUNK_ICON[id]) return `assets/ui/${window.MSR_ART.JUNK_ICON[id]}.png`;
    if (window.MSR_ART && window.MSR_ART.MAT_ICON[id]) return `assets/ui/${window.MSR_ART.MAT_ICON[id]}.png`;
    return 'assets/ui/merit.png';
  }
  function weightOf(ch) {
    let w = 0;
    Object.keys(ch.equip || {}).forEach(slot => { const it = D.items[ch.equip[slot]]; if (it) w += it.weight || 0; });
    Object.keys(ch.bag || {}).forEach(id => { const it = D.items[id]; if (it && ch.bag[id] > 0) w += (it.weight || 0) * ch.bag[id]; });
    Object.keys(ch.inventory || {}).forEach(id => { w += (ch.inventory[id] || 0) * 1; });
    Object.keys(ch.materials || {}).forEach(id => { w += (ch.materials[id] || 0) * 1; });
    Object.keys(ch.junk || {}).forEach(id => { w += (ch.junk[id] || 0) * 1; });
    return Math.round(w);
  }

  // ══════════════════════════════════════════════════════════
  //  APP STATE
  // ══════════════════════════════════════════════════════════
  const App = {
    screen: 'boot',
    slotIdx: -1,
    ch: null,
    exTab: 'goods',
    exSel: { good: 'hongsam', junk: null, upgrade: 'atk_up', hire: 'hire_cavalry' },
    range: '1h', qty: 1,
    voyage: null,
    prices: {}, history: {},
    sheet: { kind: null, innTab: 'squad', innNation: 'joseon', gJob: 'herb', gZone: 'z1' },
    confirmDelete: -1,
    creatingSlot: -1, creatingCharId: 'joseon_m', creatingAlloc: { str: 0, agi: 0, vit: 0, int: 0 }, creatingBonus: 8,
    selSlot: -1, deleteConfirm: -1,
    gear: { open: false, sel: null },
    chatTab: 'general', chatIdx: { general: 0, guild: 0, party: 0 },
    mapWalk: null,
    questAuto: null,
    selectedCityId: 'hanyang',
    marketCityId: 'hanyang',
    viewCityId: 'hanyang',
    lastOutcome: null,
    goodsScroll: 0,
    stallKey: null, stallQty: 1, stallPrice: 0
  };

  function saveCh() { if (App.ch) { try { localStorage.setItem(slotKey(meta.server, App.slotIdx), JSON.stringify(App.ch)); } catch (e) { /* ignore */ } } }
  function creditLevel() { return App.ch ? Math.min(10, 1 + Math.floor((App.ch.creditXp || 0) / 200)) : 1; }
  function sangjaeBonus() { return 5 + (creditLevel() - 1) * 2 + (App.ch && App.ch.upgrades.sangjae_up ? 10 : 0); }
  function gainXp(n) {
    const ch = App.ch; ch.xp += n; let ups = 0;
    while (ch.xp >= xpNeed(ch.level)) { ch.xp -= xpNeed(ch.level); ch.level += 1; ups += 1; }
    return ups;
  }

  // ══════════════════════════════════════════════════════════
  //  TOAST / FADE
  // ══════════════════════════════════════════════════════════
  let toastTimer = null;
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('is-open');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('is-open'), 2300);
  }
  let fading = false;
  function fadeThrough(fn, ms) {
    if (fading) return; fading = true;
    const ov = $('fadeOverlay'); ov.classList.add('is-on');
    setTimeout(() => {
      try { fn(); } finally {
        setTimeout(() => { ov.classList.remove('is-on'); fading = false; }, 70);
      }
    }, ms == null ? 190 : ms);
  }

  // 안내 힌트 필: 화면에 들어온 뒤 몇 초 지나면 자동으로 사라져 건물 명패를 가리지 않는다
  const hintTimers = {};
  function flashHints() {
    document.querySelectorAll('.place-hint').forEach(el => {
      el.classList.remove('is-faded');
      const key = el.id || 'hint';
      clearTimeout(hintTimers[key]);
      hintTimers[key] = setTimeout(() => el.classList.add('is-faded'), 4200);
    });
  }

  // ══════════════════════════════════════════════════════════
  //  ENGINES
  // ══════════════════════════════════════════════════════════
  const town = new window.MSR_TownEngine($('townCanvas'), $('townMinimap'), {
    onSpot: (id) => handleTownSpot(id),
    onMove: (dist) => { if (App.ch && MSR_QUEST.onMove(dist)) afterQuestChange(); },
    onManual: () => cancelQuestAuto(),
    sfx: playSfx,
    dockHeightPx: () => { const d = $('townQuickDock'); return d ? Math.max(54, Math.round(d.getBoundingClientRect().height) + 14) : 62; }
  });
  const field = new window.MSR_FieldEngine($('fieldCanvas'), $('fieldMinimap'), {
    onEncounter: (packIdx) => { fadeThrough(() => startBattle(packIdx)); },
    onCityArrive: (cityId) => { fadeThrough(() => handleCityArrive(cityId), 170); },
    onZone: (zone) => { const z = $('fieldZoneName'); if (z) z.textContent = zone; },
    onManual: () => { cancelQuestAuto(); App.mapWalk = null; },
    onGather: (name) => {
      if (!App.ch) return;
      App.ch.materials = App.ch.materials || {};
      App.ch.materials.wild_herb = (App.ch.materials.wild_herb || 0) + 1;
      saveCh(); updateHud();
      toast(`${name}를 채집했습니다 (+1 산약초)`);
    },
    autoTravel: () => !!App.questAuto || !!App.mapWalk,
    getCityId: () => (App.ch ? App.ch.cityId : 'hanyang'),
    sfx: playSfx
  });
  const engine = new window.MSR_BattleEngine($('battleCanvas'), $('minimapCanvas'), {
    sfx: playSfx,
    toast,
    getUpgrades: () => (App.ch ? App.ch.upgrades : {}),
    getLevel: () => (App.ch ? App.ch.level : 1),
    getHeroStats: () => (App.ch ? heroBonus(App.ch) : null),
    onDrop: (d) => showDrop(d),
    onOutcome: (res, packIdx) => handleBattleOutcome(res, packIdx),
    onState: (snap) => updateBattleHud(snap),
    onCutin: (skillId) => showCutin(skillId)
  });

  // ══════════════════════════════════════════════════════════
  //  스킬 컷인 (cut_ally 붓 배너 + crit_bg + 초상화)
  // ══════════════════════════════════════════════════════════
  const CUTIN = {
    barrage: { name: '포격', kicker: '화포수 · 중화기', pf: 'cannon', crit: 'crit_bg_1' },
    mpheal: { name: '기력 회복', kicker: '산수술사 · 도술', pf: 'mpmonk', crit: 'crit_bg_2' },
    heal: { name: '치유진', kicker: '산승 · 범위 치유', pf: 'monk', crit: 'crit_bg_3' },
    rally: { name: '일제 사격', kicker: '주인공 · 지휘', pf: 'hero', crit: 'crit_burst' }
  };
  let cutinTimer = null;
  function showCutin(skillId) {
    const def = CUTIN[skillId]; const el = $('skillCutin'); if (!def || !el) return;
    const nm = $('cutName'), kk = $('cutKicker'), pf = $('cutPortrait'), cr = $('cutCrit');
    if (nm) nm.textContent = def.name;
    if (kk) kk.textContent = def.kicker;
    if (pf) pf.src = (def.pf === 'hero' && App.ch) ? appearancePortrait(App.ch) : window.MSR_ART.rolePortraitPath(def.pf);
    if (cr) cr.src = window.MSR_ART.ui(def.crit);
    el.classList.add('is-on');
    clearTimeout(cutinTimer);
    cutinTimer = setTimeout(() => el.classList.remove('is-on'), 1100);
  }

  // ══════════════════════════════════════════════════════════
  //  BOOT FLOW
  // ══════════════════════════════════════════════════════════
  function goBoot(view) {
    App.screen = 'boot';
    document.body.dataset.screen = 'boot';
    $('bootLayer').classList.remove('is-hidden');
    $('appShell').hidden = true;
    document.querySelectorAll('.boot-screen').forEach(s => s.classList.toggle('is-active', s.dataset.boot === view));
    if (view === 'title') { renderServers(); updateTitleFsBtn(); updateTitlePill(); }
    if (view === 'chars') {
      const srv = D.servers.find(s => s.id === meta.server) || D.servers[0];
      $('charsServerName').textContent = `${srv.name} 서버`;
      App.deleteConfirm = -1;
      hideSlotConfirm();
      // 기본 선택: 지난 슬롯 → 첫 빈 슬롯 → 0
      if (App.selSlot < 0 || App.selSlot > 2) App.selSlot = -1;
      if (App.selSlot < 0) {
        if (meta.lastSlot != null && loadSlot(meta.server, meta.lastSlot)) App.selSlot = meta.lastSlot;
        else {
          let firstEmpty = -1;
          for (let i = 0; i < 3; i++) if (!loadSlot(meta.server, i)) { firstEmpty = i; break; }
          App.selSlot = firstEmpty >= 0 ? firstEmpty : 0;
        }
      }
      renderSlots();
    }
    if (view === 'create') renderCreateScreen();
  }

  function updateTitlePill() {
    const s = D.servers.find(x => x.id === meta.server) || D.servers[0];
    const foot = document.querySelector('.ts-foot');
    if (foot) foot.textContent = `© 만상록 · ${s.name} 서버 (${s.status}) · 조선·명·일본·인도 거상 오픈월드`;
  }

  function updateTitleFsBtn() {
    const b = $('btnTitleFs'); if (!b) return;
    b.textContent = '전체화면';
    b.classList.toggle('is-active', isFullscreen());
  }

  // ── 타이틀 + 서버 선택 (통합 화면 · 좌 55% 일러스트 / 우 45% 로고·서버 목록·버튼) ──
  function renderServers() {
    if (!meta.server) { meta.server = 'hanyang'; saveMeta(); }
    const list = $('serverList'); if (!list) return;
    list.innerHTML = D.servers.map((s, i) => `
      <button type="button" class="ts-server ${s.open ? '' : 'is-locked'} ${meta.server === s.id ? 'is-selected' : ''}" data-srv="${s.id}" ${s.open ? '' : 'disabled'} role="option" aria-selected="${meta.server === s.id ? 'true' : 'false'}">
        <span class="ts-server-num">${i + 1}</span>
        <span class="ts-server-name">${esc(s.name)}</span>
        <span class="ts-server-status ${s.open ? 'is-open' : 'is-soon'}">(${esc(s.status)})</span>
        ${s.open ? '<span class="ts-server-rec">추천</span>' : ''}
      </button>`).join('');
  }

  // ── 3슬롯 캐릭터 선택 (세로 칠기·황동 카드 3장 + 전장 금액) ─────────
  function renderSlots() {
    const grid = $('slotGrid');
    let html = '', totalGold = 0, created = 0;
    for (let i = 0; i < 3; i++) {
      const c = loadSlot(meta.server, i);
      const sel = App.selSlot === i;
      if (c) {
        created++; totalGold += c.gold || 0;
        const cd = charDefOf(c);
        const nat = D.nations.find(n => n.id === c.nation) || D.nations[0];
        const cl = Math.min(10, 1 + Math.floor((c.creditXp || 0) / 200));
        html += `
          <div class="cs-card is-used ${sel ? 'is-selected' : ''}" data-slot="${i}" role="button" tabindex="0" aria-pressed="${sel}">
            <div class="cs-card-head"><span class="cs-card-num">${i + 1}번 슬롯</span>${meta.lastSlot === i ? '<span class="cs-card-recent">최근 접속</span>' : ''}</div>
            <div class="cs-pf"><img class="cs-pf-img" src="${appearancePortrait(c)}" alt=""><img class="cs-pf-frame" src="assets/ui/portrait_frame.png" alt=""></div>
            <div class="cs-rows">
              <div class="cs-row is-name"><span>상호</span><b>${esc(c.nick)}</b></div>
              <div class="cs-row"><span>레벨</span><b>LV. ${c.level || 1}</b></div>
              <div class="cs-row"><span>소지금</span><b>${fmt(c.gold || 0)}냥</b></div>
              <div class="cs-row"><span>신용등급</span><b>${cl}급 ${creditName(cl)}</b></div>
            </div>
            <div class="cs-card-foot">${nat.seal} ${esc(nat.name)} · ${esc(cd.name)}${c.title ? ` · 「${esc(c.title)}」` : ''}</div>
          </div>`;
      } else {
        html += `
          <div class="cs-card is-empty ${sel ? 'is-selected' : ''}" data-slot="${i}" role="button" tabindex="0" aria-pressed="${sel}">
            <div class="cs-card-head"><span class="cs-card-num">${i + 1}번 슬롯</span><span class="cs-card-recent">빈 슬롯</span></div>
            <div class="cs-pf is-empty"><span class="cs-pf-plus">＋</span></div>
            <div class="cs-rows is-empty"><div class="cs-empty-msg">새 상단을 만들어<br>한양에서 시작하세요</div></div>
            <div class="cs-card-foot">캐릭터 생성으로 새 상단을 만듭니다</div>
          </div>`;
      }
    }
    grid.innerHTML = html;
    $('slotTotalGold').textContent = `${fmt(totalGold)}냥`;
    $('charsCount').textContent = `캐릭터 ${created} / 3`;
    const cur = App.selSlot >= 0 ? loadSlot(meta.server, App.selSlot) : null;
    $('btnSlotEnter').disabled = !cur;
    $('btnSlotDelete').disabled = !cur;
    $('btnSlotCreate').disabled = created >= 3;
  }

  function hideSlotConfirm() {
    const el = $('slotConfirm'); if (!el) return;
    el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true');
  }
  function showSlotConfirm() {
    const el = $('slotConfirm'); if (!el) return;
    const c = App.selSlot >= 0 ? loadSlot(meta.server, App.selSlot) : null;
    if (!c) return;
    $('slotConfirmTitle').textContent = '캐릭터 삭제';
    $('slotConfirmBody').textContent = `슬롯 ${App.selSlot + 1}의 「${c.nick}」 캐릭터를 정말 삭제할까요? 냥·교역품·퀘스트 기록이 함께 사라지며 되돌릴 수 없습니다.`;
    el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false');
  }

  // ── 수묵화 캐릭터 생성 화면 (4개국 × 남/녀 8인 + 스탯 배분) ──
  const STAT_DEFS = [
    { id: 'str', name: '힘', desc: '공격력 +1.5/pt' },
    { id: 'agi', name: '민첩성', desc: '방어력 +0.4/pt' },
    { id: 'vit', name: '생명력', desc: '최대 HP +6/pt' },
    { id: 'int', name: '지력', desc: '최대 MP +3/pt' }
  ];
  function openCreate(slot) {
    App.creatingSlot = slot;
    App.creatingCharId = 'joseon_m';
    App.creatingAlloc = { str: 0, agi: 0, vit: 0, int: 0 };
    App.creatingBonus = 8;
    if ($('nickInput')) $('nickInput').value = '';
    if ($('createMsg')) $('createMsg').textContent = '';
    if ($('createDescExtra')) $('createDescExtra').hidden = true;
    goBoot('create');
  }
  function createCharDef() { return (D.createChars || []).find(x => x.id === App.creatingCharId) || D.createChars[0]; }
  function renderCreateScreen() {
    const list = D.createChars || [];
    const def = createCharDef();
    $('createGrid').innerHTML = list.map(d => `
      <button type="button" class="cc-tile ${App.creatingCharId === d.id ? 'is-selected' : ''}" data-char="${d.id}" aria-pressed="${App.creatingCharId === d.id ? 'true' : 'false'}" aria-label="${esc(d.nationName)} ${esc(d.sex)} ${esc(d.name)}">
        <span class="cc-tile-pf"><img src="${window.MSR_ART.portraitPath(d.portrait)}" alt=""></span>
        <span class="cc-tile-tag">${esc(d.nationName)} · ${esc(d.sex)}</span>
      </button>`).join('');
    $('createPfImg').src = window.MSR_ART.portraitPath(def.portrait);
    $('createName').textContent = def.name;
    $('createNation').textContent = `${def.nationName} · ${def.sex} · 시작 도시 ${def.start}`;
    $('createDesc').textContent = def.desc;
    $('createTraits').innerHTML = def.traits.map(t => `<span class="cc-trait">${esc(t)}</span>`).join('');
    $('createDescExtra').innerHTML = `
      <b>「${esc(def.name)}」 상세</b><br>
      국적 ${esc(def.nationName)} · ${esc(def.sex)} · 시작 도시 <b>${esc(def.start)}</b><br>
      ${def.traits.map(t => `· ${esc(t)}`).join('<br>')}<br>
      <span class="cc-extra-note">힘·민첩성·생명력·지력에 보너스 8pt를 나눠 배분하면 주인공의 전투 능력치에 반영됩니다. 생성 시 <b>훈련생의 무기(거래불가)</b>가 가방에 지급됩니다.</span>`;
    $('createPickInfo').innerHTML = `선택한 상단: <b>${esc(def.nationName)} · ${esc(def.sex)} — ${esc(def.name)}</b>`;
    $('statAlloc').innerHTML = STAT_DEFS.map(st => {
      const v = App.creatingAlloc[st.id] || 0;
      return `
        <div class="cc-stat">
          <span class="cc-stat-name">${st.name}<small>${st.desc}</small></span>
          <button type="button" class="cc-stat-btn" data-stat="${st.id}" data-delta="-1" ${v <= 0 ? 'disabled' : ''} aria-label="${st.name} 줄이기">−</button>
          <span class="cc-stat-val" data-statval="${st.id}">${5 + v}</span>
          <button type="button" class="cc-stat-btn" data-stat="${st.id}" data-delta="1" ${App.creatingBonus <= 0 ? 'disabled' : ''} aria-label="${st.name} 늘리기">+</button>
        </div>`;
    }).join('');
    $('statBonusLeft').textContent = String(App.creatingBonus);
  }
  function closeCreate() { goBoot('chars'); }
  function confirmCreate() {
    const msg = $('createMsg');
    const nick = $('nickInput').value.trim();
    const setErr = (t) => { msg.classList.remove('is-ok'); msg.textContent = t; };
    if (!/^[가-힣A-Za-z0-9]{2,8}$/.test(nick)) { setErr('이름은 한글·영문·숫자 2~8글자로 지어 주세요. (공백·기호 불가)'); return; }
    if (App.creatingBonus !== 0) { setErr(`남은 보너스 포인트 ${App.creatingBonus}pt를 모두 배분해 주세요.`); return; }
    for (let i = 0; i < 3; i++) {
      if (i === App.creatingSlot) continue;
      const other = loadSlot(meta.server, i);
      if (other && other.nick === nick) { setErr('이 서버의 다른 슬롯에 같은 이름이 이미 있습니다.'); return; }
    }
    const def = createCharDef();
    const ch = newCharacter(def, nick, App.creatingAlloc);
    try { localStorage.setItem(slotKey(meta.server, App.creatingSlot), JSON.stringify(ch)); } catch (e) { /* ignore */ }
    msg.classList.add('is-ok'); msg.textContent = '상단 생성 완료!';
    const idx = App.creatingSlot;
    App.selSlot = idx;
    enterGame(idx);
  }

  // ══════════════════════════════════════════════════════════
  //  GAME SESSION
  // ══════════════════════════════════════════════════════════
  function enterGame(i) {
    const c = loadSlot(meta.server, i);
    if (!c) return;
    App.slotIdx = i; App.ch = c;
    meta.lastSlot = i; saveMeta();
    $('bootLayer').classList.add('is-hidden');
    $('appShell').hidden = false;
    initGameSession();
    goScreen('town');
    // v0.5: 한양 중앙 광장 스폰 + 카메라 부드럽게 포커스 + 첫 퀘스트 튜토리얼
    town.spawnAtPlaza();
    MSR_QUEST.render();
    updateGuides();
    setTimeout(() => { if (App.screen === 'town' && App.ch) MSR_QUEST.maybeTutorial(false); }, 520);
    toast(`${c.nick} 님, 한양 중앙 광장에 입장했습니다 — 훈련생의 무기(거래불가)가 가방에 지급되었습니다`);
  }

  function exitToCharSelect() {
    saveCh();
    closeGear();
    town.setActive(false); field.setActive(false); engine.active = false;
    App.ch = null; App.slotIdx = -1;
    App.questAuto = null; App.mapWalk = null;
    clearGuides(); MSR_QUEST.hideTutorial(); MSR_BigMap.close();
    closeSheet();
    goBoot('chars');
  }

  function normalizeGather() {
    const g = App.ch.gather || (App.ch.gather = { date: todayKST(), used: 0, active: null });
    if (g.date !== todayKST()) { g.date = todayKST(); g.used = 0; }
    if (typeof g.used !== 'number') g.used = 0;
    return g;
  }

  function initMarket() {
    if (Object.keys(App.prices).length) return;
    D.goods.forEach(g => {
      const hist = [];
      let p = g.base * (0.94 + Math.random() * 0.12);
      for (let i = 0; i < 28; i++) {
        p = Math.max(g.base * 0.72, Math.min(g.base * 1.38, p * (1 + (Math.random() - 0.49) * g.vol * 0.65)));
        hist.push(Math.round(p / 10) * 10);
      }
      App.history[g.id] = hist;
      App.prices[g.id] = hist[hist.length - 1];
    });
  }

  function tickMarket() {
    if (!Object.keys(App.prices).length) return;
    D.goods.forEach(g => {
      const prev = App.prices[g.id];
      const drift = (g.base - prev) * 0.08;
      const shock = (Math.random() - 0.495) * g.base * g.vol * 0.7;
      const next = Math.max(Math.round(g.base * 0.7), Math.min(Math.round(g.base * 1.42), Math.round((prev + drift + shock) / 10) * 10));
      App.prices[g.id] = next;
      App.history[g.id].push(next);
      if (App.history[g.id].length > 28) App.history[g.id].shift();
    });
    if (App.screen === 'exchange' && App.exTab === 'goods' && App.ch) renderExchange();
  }

  function initGameSession() {
    App.voyage = null;
    App.exTab = 'goods'; App.qty = 1; App.range = '1h';
    App.exSel = { good: 'hongsam', junk: null, upgrade: D.upgrades[0].id, hire: D.mercenaries[0].id };
    App.sheet = { kind: null, innTab: 'squad', innNation: 'joseon', gJob: 'herb', gZone: 'z1' };
    App.stallKey = null; App.stallQty = 1; App.stallPrice = 0;
    if (!App.ch.cityId) App.ch.cityId = 'hanyang';
    if (App.ch.packIdx == null) App.ch.packIdx = 0;
    App.selectedCityId = App.ch.cityId;
    App.marketCityId = App.ch.cityId;
    App.viewCityId = App.ch.cityId;
    App.lastOutcome = null;
    App.questAuto = null;
    App.mapWalk = null;
    if (App.ch) {
      MSR_QUEST.ensure(App.ch);
      if (!App.ch.generals) App.ch.generals = {};
      if (!App.ch.bag) App.ch.bag = { trainer_weapon: 1 };
      if (!App.ch.equip) App.ch.equip = {};
      if (!App.ch.alloc) App.ch.alloc = { str: 0, agi: 0, vit: 0, int: 0 };
    }
    closeGear();
    clearGuides(); MSR_QUEST.hideTutorial(); MSR_BigMap.close();
    normalizeGather();
    initMarket();
    updateChatLine();
    $('battleBanner').classList.remove('is-open');
    engine.loadPack(App.ch.packIdx || 0);
    engine.running = false;
    engine.speed = 1; engine.auto = true; engine.orderMode = 'attack';
    updateHud();
  }

  // ══════════════════════════════════════════════════════════
  //  HUD / SCREEN SWITCH
  // ══════════════════════════════════════════════════════════
  function updateHud() {
    const ch = App.ch; if (!ch) return;
    $('hudGold').textContent = `${fmt(ch.gold)}냥`;
    const lv = creditLevel();
    $('hudCredit').textContent = `${ch.nick} · Lv.${ch.level} · 신용 ${lv}급 ${creditName(lv)}${ch.title ? ` · ${ch.title}` : ''}`;
    // v0.6: 소리 버튼은 꺼짐/켜짐을 분명히 — 기본은 조용함(꺼짐)
    const mb = $('btnMute');
    if (mb) {
      mb.textContent = meta.muted ? '소리 끔' : '소리 켬';
      mb.classList.toggle('is-active', !meta.muted);
      mb.classList.toggle('is-muted', meta.muted);
      mb.setAttribute('aria-pressed', meta.muted ? 'false' : 'true');
      mb.setAttribute('aria-label', meta.muted ? '효과음 켜기' : '효과음 끄기');
    }
    // v0.6 클래식 하단 HUD (LV · 냥 · 무게)
    if ($('whLv')) $('whLv').textContent = String(ch.level || 1);
    if ($('whGold')) $('whGold').textContent = fmt(ch.gold || 0);
    if ($('whWeight')) $('whWeight').textContent = String(weightOf(ch));
    updateCenterTitle();
  }

  function updateCenterTitle() {
    const el = $('hudCenterTitle');
    if (App.screen === 'battle') {
      const st = D.monsterPacks[engine.packIdx] || D.monsterPacks[0];
      el.textContent = `${st.name} · Lv.${st.lv}`;
      return;
    }
    const cid = App.screen === 'city' ? App.viewCityId : (App.screen === 'exchange' ? App.marketCityId : (App.ch && App.ch.cityId));
    const city = D.cities.find(c => c.id === cid) || D.cities[0];
    const map = {
      town: '한양 마을',
      field: '리얼 오픈필드',
      city: `${city.region} · ${city.name}`,
      map: '교역 지도',
      exchange: App.exTab === 'goods' ? `${city.name} 장시` : '상단 교역소'
    };
    el.textContent = map[App.screen] || '만상록';
  }

  function goScreen(name) {
    App.screen = name;
    document.body.dataset.screen = name;
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('is-active', s.dataset.screen === name));
    town.setActive(name === 'town');
    field.setActive(name === 'field');
    engine.active = (name === 'battle');
    if (name === 'battle') { engine.resize(); engine.snapCamera(); }
    if (name === 'map') renderMap();
    if (name === 'exchange') renderExchange();
    if (name === 'city') renderCity();
    updateHud();
    if (name === 'town' || name === 'field') flashHints();
    if (name === 'town') $('townPlaceName').textContent = '한양 · 장시 거리';
    if (name === 'field') { const z = $('fieldZoneName'); if (z) z.textContent = field.zoneLabel(); }
    if (name !== 'battle') { MSR_QUEST.render(); updateGuides(); }
  }

  // ══════════════════════════════════════════════════════════
  //  v0.5: 메인 퀘스트 자동 이동 (Q1→Q5) · 목표 가이드 · 큰 지도
  // ══════════════════════════════════════════════════════════
  function clearGuides() {
    if (town.setGuide) town.setGuide(null);
    if (field.setGuide) field.setGuide(null);
  }

  // 의미 타깃 → 월드 px 좌표 (가이드 마커·큰 지도 핀 공용)
  function questTargetPx(t) {
    if (!t) return null;
    if (t.kind === 'town-point') return { screen: 'town', x: t.x * town.W, y: t.y * town.H, label: t.label };
    if (t.kind === 'town-spot') {
      const s = town.spots.find(x => x.id === t.spot);
      return s ? { screen: 'town', x: s.wx, y: s.wy, label: t.label } : null;
    }
    if (t.kind === 'field-pack') {
      const g = field.packs[t.pack];
      return g ? { screen: 'field', x: g.hx, y: g.hy, label: t.label } : null;
    }
    if (t.kind === 'field-city') {
      const c = field.cityById[t.city];
      return c ? { screen: 'field', x: c.px, y: c.py, label: t.label } : null;
    }
    return null;
  }

  function updateGuides() {
    clearGuides();
    if (!App.ch) return;
    const px = questTargetPx(MSR_QUEST.target(App.ch));
    if (!px) return;
    if (px.screen === 'town' && App.screen === 'town') town.setGuide(px.x, px.y, px.label);
    if (px.screen === 'field' && App.screen === 'field') field.setGuide(px.x, px.y, px.label);
  }

  // 큰 지도 모달에 건네는 현재 퀘스트 목표 핀
  function getQuestTarget() {
    if (!App.ch) return null;
    const px = questTargetPx(MSR_QUEST.target(App.ch));
    if (!px) return null;
    return { screen: px.screen, x: px.x, y: px.y, label: px.label };
  }

  // ── v0.6 큰 지도 검색 → 실제 오픈필드 자동 도보 이동 ──────────
  function handleMapPick(pick) {
    if (!App.ch || !pick) return;
    if (pick.kind === 'quest') {
      if (App.screen === 'town' || App.screen === 'field') startQuestAuto();
      else if (App.screen === 'city') fadeThrough(() => { field.placeAtCity(App.viewCityId); goScreen('field'); resumeQuestAuto(); }, 140);
      return;
    }
    if (pick.kind === 'town') {
      App.questAuto = null;
      if (App.screen === 'town') { playSfx('click'); town.walkToSpot(pick.spot); updateGuides(); return; }
      App.mapWalk = pick;
      if (App.screen === 'field') { field.walkToCity('hanyang'); return; }
      if (App.screen === 'city') { fadeThrough(() => { field.placeAtCity(App.viewCityId); goScreen('field'); field.walkToCity('hanyang'); }, 140); return; }
      return;
    }
    if (pick.kind === 'gate' || pick.kind === 'pack') {
      App.questAuto = null;
      App.mapWalk = pick;
      if (App.screen === 'field') { doMapWalk(); return; }
      if (App.screen === 'town') {
        playSfx('horn');
        fadeThrough(() => { field.enterFromTown(); goScreen('field'); doMapWalk(); toast('지도에서 고른 곳으로 자동으로 걸어갑니다'); }, 150);
        return;
      }
      if (App.screen === 'city') {
        fadeThrough(() => { field.placeAtCity(App.viewCityId); goScreen('field'); doMapWalk(); }, 140);
        return;
      }
      if (App.screen === 'exchange' || App.screen === 'map') {
        fadeThrough(() => { goScreen('town'); town.enterFromGate(); leaveToWorld(); doMapWalk(); }, 140);
      }
      if (App.screen === 'battle') setTimeout(() => handleMapPick(pick), 700);
    }
  }
  function doMapWalk() {
    const mw = App.mapWalk; if (!mw || App.screen !== 'field') return;
    if (mw.kind === 'gate') field.walkToCity(mw.city);
    else if (mw.kind === 'pack') field.walkToPack(mw.index);
    else if (mw.kind === 'town') field.walkToCity('hanyang');
    updateGuides();
  }

  function afterQuestChange() {
    App.questAuto = null;
    MSR_QUEST.render();
    updateGuides();
    if (App.screen === 'city') renderCity();
  }

  function cancelQuestAuto() {
    if (!App.questAuto) return;
    App.questAuto = null;
    updateGuides();
  }
  // 퀘스트 카드 탭 → 목표까지 자동 이동 시작
  function startQuestAuto() {
    if (!App.ch || App.screen === 'battle') return;
    const q = MSR_QUEST.current(App.ch);
    if (!q) { toast('모든 메인 퀘스트를 완료했습니다. 오픈월드를 자유롭게 여행해 보세요!'); return; }
    const t = MSR_QUEST.target(App.ch);
    if (!t) return;
    App.questAuto = { id: q.id, target: t };
    playSfx('click');
    MSR_QUEST.hideTutorial();
    resumeQuestAuto();
  }

  // 현재 화면에서 자동 이동의 다음 구간을 이어간다
  function resumeQuestAuto() {
    const qa = App.questAuto; if (!qa || !App.ch) return;
    // 페이드 전환 중이면 전환이 끝난 뒤로 미룬다 (중첩 페이드 방지)
    if (fading) { setTimeout(resumeQuestAuto, 160); return; }
    const t = MSR_QUEST.target(App.ch);
    if (!t) { App.questAuto = null; return; }
    qa.target = t;
    const scr = App.screen;
    if (t.kind === 'town-point' || t.kind === 'town-spot') {
      const px = questTargetPx(t);
      if (scr === 'town') {
        if (t.kind === 'town-spot') town.walkToSpot(t.spot);
        else if (px) town.walkToPoint(px.x, px.y);
        updateGuides();
      } else if (scr === 'field') {
        field.walkToCity('hanyang');
      } else if (scr === 'city') {
        const fromCity = App.viewCityId;
        fadeThrough(() => { field.placeAtCity(fromCity); goScreen('field'); resumeQuestAuto(); }, 140);
      }
      return;
    }
    // 오픈월드 목표 (몬스터 무리 · 도시 장시)
    if (scr === 'field') {
      if (t.kind === 'field-pack') field.walkToPack(t.pack);
      else if (t.kind === 'field-city') {
        const c = field.cityById[t.city];
        const near = c && Math.hypot(field.player.x - c.px, field.player.y - c.py) < 46;
        if (near && t.market) { questOpenMarket(t.city, t.market); return; }
        field.walkToCity(t.city);
      }
      updateGuides();
    } else if (scr === 'town') {
      town.walkToSpot('gate');
    } else if (scr === 'city') {
      const fromCity = App.viewCityId;
      fadeThrough(() => { field.placeAtCity(fromCity); goScreen('field'); resumeQuestAuto(); }, 140);
    }
  }

  // 도착한 도시의 장시를 퀘스트 품목으로 바로 열기
  function questOpenMarket(cityId, market) {
    if (fading) { setTimeout(() => questOpenMarket(cityId, market), 160); return; }
    App.questAuto = null;
    if (!App.ch) return;
    if (market && market.good) { App.exSel.good = market.good; App.qty = 1; }
    openExchange('goods', cityId);
    updateGuides();
  }

  // ── v0.5: 전체화면 토글 (Android Chrome 주소창 숨김) ───────────
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function updateFullscreenBtn() {
    const b = $('btnFullscreen'); if (!b) return;
    const on = isFullscreen();
    b.textContent = '전체화면';
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? '전체화면 끄기' : '전체화면 켜기');
  }
  function requestFullscreenSafe() {
    try {
      const el = document.documentElement;
      const fn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!fn || isFullscreen()) return;
      const p = fn.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* 무음 무시 */ }
    try {
      if (screen.orientation && screen.orientation.lock) {
        const lp = screen.orientation.lock('landscape');
        if (lp && lp.catch) lp.catch(() => {});
      }
    } catch (e) { /* 무음 무시 */ }
  }
  function exitFullscreenSafe() {
    try {
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      if (!fn) return;
      const p = fn.call(document);
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* 무시 */ }
  }

  // ══════════════════════════════════════════════════════════
  //  TOWN HOTSPOTS · OPEN WORLD · CITY HUB
  // ══════════════════════════════════════════════════════════
  function buildQuickDock() {
    const dock = $('townQuickDock');
    dock.innerHTML = D.townSpots.map(s => `
      <button type="button" class="quick-btn ${s.exit ? 'is-exit' : ''}" data-spot="${s.id}" aria-label="${esc(s.name)} · ${esc(s.sub)}">
        ${spotSvg(s.id)}<span>${s.exit ? '성문 밖 →' : esc(s.name)}</span>
      </button>`).join('');
  }

  function leaveToWorld() {
    playSfx('horn');
    if (App.ch && App.ch.cityId !== 'hanyang') { App.ch.cityId = 'hanyang'; saveCh(); }
    fadeThrough(() => {
      field.enterFromTown();
      goScreen('field');
      const z = $('fieldZoneName'); if (z) z.textContent = field.zoneLabel();
      toast('한양 성문 밖 — 리얼 오픈필드로 나섰습니다');
      if (App.questAuto) setTimeout(resumeQuestAuto, 120);
      if (App.mapWalk) setTimeout(doMapWalk, 120);
    }, 150);
  }

  function handleTownSpot(id) {
    if (!App.ch) return;
    if (id === 'inn') {
      // v0.5: 퀘스트 자동 이동으로 주막에 도착하면 해당 탭을 바로 연다
      if (App.questAuto && App.questAuto.target && App.questAuto.target.kind === 'town-spot' && App.questAuto.target.spot === 'inn') {
        App.sheet.innTab = App.questAuto.target.tab || 'hire';
        App.questAuto = null;
        openSheet('inn');
        updateGuides();
        return;
      }
      openSheet('inn'); return;
    }
    if (id === 'gather') { openSheet('gather'); return; }
    if (id === 'market') { openExchange('goods', 'hanyang'); return; }
    if (id === 'forge') { openExchange('upgrades', 'hanyang'); return; }
    if (id === 'stall') { openExchange('stall', 'hanyang'); return; }
    if (id === 'post') { playSfx('click'); fadeThrough(() => goScreen('map'), 140); return; }
    if (id === 'gate') { leaveToWorld(); }
  }

  function onQuickSpot(id) {
    if (!App.ch) return;
    const sp = D.townSpots.find(s => s.id === id);
    if (!sp) return;
    playSfx('click');
    town.teleportToSpot(id);
    if (sp.exit) { leaveToWorld(); }
    else { handleTownSpot(id); }
  }

  // 도시 도착: 한양은 걷는 2D 마을, 나머지 도시는 도시 장시 화면
  function handleCityArrive(cityId) {
    if (!App.ch) return;
    App.ch.cityId = cityId; saveCh();
    const city = D.cities.find(c => c.id === cityId) || D.cities[0];
    if (cityId === 'hanyang') {
      goScreen('town'); town.enterFromGate();
      toast('한양 장시 거리에 들어섰습니다');
      if (App.mapWalk && App.mapWalk.kind === 'town') {
        const spot = App.mapWalk.spot; App.mapWalk = null;
        setTimeout(() => { if (App.screen === 'town') { town.walkToSpot(spot); updateGuides(); } }, 220);
        return;
      }
      if (App.questAuto) setTimeout(resumeQuestAuto, 200);
      return;
    }
    App.viewCityId = cityId;
    goScreen('city');
    toast(`${city.name} 장시에 들어섰습니다`);
    // v0.5: 퀘스트 목표 도시에 도착하면 그 도시 장시를 해당 품목으로 바로 연다
    if (App.questAuto && App.questAuto.target && App.questAuto.target.kind === 'field-city' && App.questAuto.target.city === cityId && App.questAuto.target.market) {
      const market = App.questAuto.target.market;
      setTimeout(() => { if (App.ch && App.screen === 'city' && App.viewCityId === cityId) questOpenMarket(cityId, market); }, 380);
    } else if (App.questAuto) {
      setTimeout(resumeQuestAuto, 220);
    }
  }

  function renderCity() {
    const ch = App.ch; if (!ch) return;
    const city = D.cities.find(c => c.id === App.viewCityId) || D.cities[0];
    $('cityTitle').textContent = `${city.region} · ${city.name}`;
    $('cityGold').textContent = `${fmt(ch.gold)}냥`;
    const sp = city.specialty.map(id => ({ id, name: goodName(id), price: cityPrice(city.id, id) }));
    const dq = city.demand.map(id => ({ id, name: goodName(id), price: cityPrice(city.id, id) }));
    const arb = sp.map(s => {
      const best = bestSellCity(s.id, city.id);
      const gain = best ? Math.round((best.price / s.price - 1) * 100) : 0;
      return { name: s.name, buy: s.price, sellCity: best ? best.city.name : '-', sell: best ? best.price : 0, gain };
    }).sort((a, b) => b.gain - a.gain).slice(0, 4);

    $('cityBody').innerHTML = `
      <div class="quest-tracker in-city" data-quest-widget role="button" tabindex="0" aria-label="메인 퀘스트 — 탭하면 목표까지 자동 이동"></div>
      <div class="city-card">
        <div class="city-card-head">
          <span class="city-seal">${esc(city.seal)}</span>
          <div>
            <h2>${esc(city.name)}</h2>
            <div class="city-tag">${esc(city.region)} · ${esc(city.tag)}</div>
          </div>
        </div>
        <p class="city-desc">${esc(city.desc)}</p>
        <div class="city-actions">
          <button type="button" class="btn-jade" id="btnCityMarket">${esc(city.name)} 장시 열기</button>
          ${city.id === 'hanyang' ? '<button type="button" class="btn-jade" id="btnCityTown">한양 마을 들어가기</button>' : ''}
          <button type="button" class="a-btn" id="btnCityMap">월드맵으로</button>
        </div>
      </div>
      <div class="city-card">
        <h4>특산품 <span>매입 저렴 −24%</span></h4>
        <div class="city-goods">
          ${sp.map(s => `<button type="button" class="city-good" data-city-good="${s.id}"><span class="good-ic">${goodIconSvg(s.id)}</span><span class="cg-name">${esc(s.name)}</span><span class="cg-price">${fmt(s.price)}냥</span></button>`).join('')}
        </div>
        <h4>수요품 <span>매도 고가 +34%</span></h4>
        <div class="city-goods">
          ${dq.map(s => `<button type="button" class="city-good is-demand" data-city-good="${s.id}"><span class="good-ic">${goodIconSvg(s.id)}</span><span class="cg-name">${esc(s.name)}</span><span class="cg-price">${fmt(s.price)}냥</span></button>`).join('')}
        </div>
      </div>
      <div class="city-card">
        <h4>교역 차익 한눈에</h4>
        <div class="arb-list">
          ${arb.map(a => `<div class="arb-row"><span class="arb-good">${esc(a.name)}</span><span class="arb-route">${fmt(a.buy)}냥 매입 → ${esc(a.sellCity)} ${fmt(a.sell)}냥</span><span class="arb-gain ${a.gain > 0 ? 'is-up' : ''}"><img class="delta-ic" src="assets/ui/arrow_${a.gain > 0 ? 'up' : 'down'}.png" alt="">${a.gain > 0 ? '+' : ''}${a.gain}%</span></div>`).join('')}
        </div>
        <div class="city-note">특산품을 싸게 사서 수요 도시로 실어 가면 차익이 납니다. 도시 사이는 <b>월드맵</b>에서 도로를 따라 걸어 옮겨 다닙니다.</div>
      </div>`;
    MSR_QUEST.render();
  }

  // ══════════════════════════════════════════════════════════
  //  TOWN SHEET (주막 · 채집·채광 · 메뉴)
  // ══════════════════════════════════════════════════════════
  function openSheet(kind) {
    App.sheet.kind = kind;
    MSR_QUEST.hideTutorial();
    $('sheetBackdrop').classList.add('is-open');
    $('townSheet').classList.add('is-open');
    $('townSheet').setAttribute('aria-hidden', 'false');
    renderSheet(true);
    playSfx('click');
  }
  function closeSheet() {
    const wasOpen = App.sheet.kind != null;
    App.sheet.kind = null;
    $('sheetBackdrop').classList.remove('is-open');
    $('townSheet').classList.remove('is-open');
    $('townSheet').setAttribute('aria-hidden', 'true');
    if (wasOpen && (App.screen === 'town' || App.screen === 'field')) MSR_QUEST.flushPending();
  }

  function renderSheet(resetScroll) {
    const body = $('sheetBody'); const kind = App.sheet.kind;
    if (!kind) return;
    const st = resetScroll ? 0 : body.scrollTop;
    let kicker = '', title = '';
    if (kind === 'inn') { kicker = '한양 주막 · 용병소'; title = '용병단 편성 · 용병 도감'; body.innerHTML = innHtml(); }
    else if (kind === 'gather') { kicker = '성벽 아래 약초밭 · 채석장'; title = '채집 · 채광'; body.innerHTML = gatherHtml(); }
    else if (kind === 'menu') { kicker = '상단 수첩'; title = '메뉴'; body.innerHTML = menuHtml(); }
    $('sheetKicker').textContent = kicker;
    $('sheetTitle').textContent = title;
    body.scrollTop = st;
  }

  // ── 주막: 내 부대 12기 + 48종 용병 / 12명 장수 도감 ──
  // ── v0.5: 조선 3인방 장수 전직 · 용병 고용 공용 헬퍼 ─────────────────
  const PROMO = {
    spear: { name: '장창병', general: '충무장창장', el: '토' },
    archer: { name: '각궁수', general: '화랑명궁', el: '풍' },
    mpmonk: { name: '산수술사', general: '도산선인', el: '수' }
  };
  function hasAnyHire(ch) { return Object.keys(ch.hires || {}).some(k => ch.hires[k]); }
  function hirePortrait(m) { return `assets/art/portraits/${m.id === 'hire_cavalry' ? 'hire_cavalry' : 'hire_monk'}.png`; }

  function doHire(m) {
    const ch = App.ch; if (!m || !ch || ch.hires[m.id]) return false;
    if (ch.gold < m.cost) { toast('보유 냥이 부족해요.'); return false; }
    ch.gold -= m.cost; ch.hires[m.id] = true;
    saveCh(); playSfx('horn');
    const done = MSR_QUEST.onHire();
    if (done) {
      afterQuestChange();
      // Q4 완료 → 바로 장수 전직 탭으로 이어 안내
      if (App.sheet.kind === 'inn') { App.sheet.innTab = 'promote'; renderSheet(true); }
    } else {
      toast(`${m.name} 합류! (12기 고정 편성)`);
      MSR_QUEST.render();
    }
    updateHud();
    return true;
  }

  function doPromote(role) {
    const ch = App.ch; const def = PROMO[role]; if (!def || !ch) return false;
    ch.generals = ch.generals || {};
    if (ch.generals[role]) return false;
    if (!hasAnyHire(ch)) { toast('장수 전직 조건: 용병을 1명 이상 고용하세요.'); return false; }
    ch.generals[role] = def.general;
    saveCh(); playSfx('win');
    const done = MSR_QUEST.onPromote();
    if (done) afterQuestChange();
    else { toast(`${def.name} → 장수 「${def.general}」 전직 완료!`); MSR_QUEST.render(); }
    updateHud();
    if (App.sheet.kind === 'inn') renderSheet(false);
    return true;
  }

  function innHtml() {
    const ch = App.ch; ch.generals = ch.generals || {};
    const tab = App.sheet.innTab || 'squad';
    const tabs = [
      ['squad', '내 부대 12기'],
      ['hire', '용병 고용'],
      ['promote', '장수 전직'],
      ['roster', '용병 도감 48종 · 장수 12명']
    ];
    let html = `<div class="sheet-tabs">` + tabs.map(([id, label]) =>
      `<button type="button" class="sheet-tab ${tab === id ? 'is-active' : ''}" data-action="inntab" data-tab="${id}">${label}</button>`).join('') + `</div>`;
    if (tab === 'squad') {
      html += `<p class="sheet-lead">출전 부대는 <b>주인공 1 + 용병 11 = 12기</b>로 고정 편성됩니다. 전투 화면 하단 12칸과 같은 구성이며, <b>산수술사(기력 회복)</b>와 <b>산승(치유)</b>이 기력·체력을 함께 받칩니다.</p>`;
      html += '<div class="squad-grid">' + D.initialSquad.map((u, i) => {
        const isMp = u.role === 'mpmonk', isHeal = u.role === 'monk';
        const gen = ch.generals[u.role];
        return `
          <div class="squad-card ${isMp ? 'is-support' : ''} ${isHeal ? 'is-heal' : ''} ${gen ? 'is-general' : ''}">
            <div class="squad-card-top">
              <span class="squad-ic"><img class="squad-pf-img" src="${window.MSR_ART.rolePortraitPath(u.role)}" alt=""><i class="squad-pf-ring"></i></span>
              <span style="min-width:0">
                <span class="squad-name">${i + 1}. ${esc(gen || u.name)}</span><br>
                <span class="squad-tag">${esc(u.roleTag || u.label)}${gen ? ' · ★장수' : ''}</span>
              </span>
            </div>
            <div class="squad-stats">
              <span>체력 ${fmt(u.maxHp)}</span><span>공격 ${u.atk}</span><span>사거리 ${u.range}</span>${u.maxMp ? `<span>기력 <b>${u.maxMp}</b></span>` : ''}
            </div>
            ${gen ? `<span class="sheet-role-badge is-gen">★ 장수 「${esc(gen)}」 전직 완료</span>` : ''}
            ${isMp ? '<span class="sheet-role-badge is-mp">기력 회복 서포터 · 4.4초마다 주변 기력 +14</span>' : ''}
            ${isHeal ? '<span class="sheet-role-badge is-heal">치유 서포터 · 범위 치유 · 자동 회복</span>' : ''}
          </div>`;
      }).join('') + '</div>';
    } else if (tab === 'hire') {
      html += `<p class="sheet-lead">주막 용병소 — 상단에 <b>용병 1명</b>을 고용해 12기 부대를 증원하세요. 병과·속성·초상화를 확인한 뒤 [고용하기]를 누르면 바로 합류합니다.</p>`;
      html += `<div class="tut-callout"><span class="tut-badge">Q4 튜토리얼</span><b>용병 고용</b><p>${esc((MSR_QUEST.QUESTS[3] || {}).tut ? MSR_QUEST.QUESTS[3].tut.body : '')}</p></div>`;
      html += '<div class="hire-grid">' + D.mercenaries.map(m => {
        const hired = !!ch.hires[m.id];
        return `
          <div class="hire-card ${hired ? 'is-hired' : ''}">
            <span class="hire-pf"><img src="${hirePortrait(m)}" alt=""><i></i></span>
            <div class="hire-main">
              <div class="hire-top"><span class="hire-name">${esc(m.name)}</span><span class="el-chip">${esc(m.tier)}</span></div>
              <div class="hire-desc">${esc(m.desc)}</div>
              <div class="hire-cost">${hired ? '상단 소속 — 합류 완료' : `${fmt(m.cost)}냥`}</div>
            </div>
            <button type="button" class="${hired ? 'btn-ghost' : 'btn-jade'}" data-action="hire" data-hid="${m.id}" ${hired || ch.gold < m.cost ? 'disabled' : ''}>${hired ? '고용 완료' : (ch.gold < m.cost ? '보유 냥 부족' : '고용하기')}</button>
          </div>`;
      }).join('') + '</div>';
    } else if (tab === 'promote') {
      const hired = hasAnyHire(ch);
      html += `<p class="sheet-lead">조선 3인방 — <b>장창병 · 각궁수 · 산수술사</b> 중 조건을 갖춘 1명을 장수(★)로 전직시킵니다. 용병을 1명 이상 고용하면 전직이 열립니다.</p>`;
      html += `<div class="tut-callout is-gold"><span class="tut-badge">Q5 튜토리얼</span><b>장수 전직</b><p>${esc((MSR_QUEST.QUESTS[4] || {}).tut ? MSR_QUEST.QUESTS[4].tut.body : '')}</p></div>`;
      html += '<div class="promo-grid">' + Object.keys(PROMO).map(role => {
        const d = PROMO[role]; const doneGen = ch.generals[role]; const can = hired && !doneGen;
        return `
          <div class="promo-card ${doneGen ? 'is-done' : (can ? 'is-ready' : '')}">
            <span class="promo-pf"><img src="${window.MSR_ART.rolePortraitPath(role)}" alt=""><i></i></span>
            <div class="promo-main">
              <div class="promo-top"><span class="promo-name">${d.name}</span><span class="el-chip">${d.el}</span></div>
              <div class="promo-gen">${doneGen ? `장수 「${esc(doneGen)}」` : `→ 장수 「${d.general}」`}</div>
              <div class="promo-cond">${doneGen ? '전직 완료' : (hired ? '조건 충족 · 전직 가능' : '조건: 용병 1명 이상 고용')}</div>
            </div>
            <button type="button" class="${doneGen ? 'btn-ghost' : 'btn-jade'}" data-action="promote" data-role="${role}" ${doneGen || !hired ? 'disabled' : ''}>${doneGen ? '장수' : '전직하기'}</button>
          </div>`;
      }).join('') + '</div>';
    } else {
      const nations = ['joseon', 'ming', 'japan', 'india'];
      const cur = App.sheet.innNation || 'joseon';
      html += `
        <div class="sheet-tabs">
          ${nations.map(nid => {
            const n = D.roster[nid];
            return `<button type="button" class="sheet-tab ${cur === nid ? 'is-active' : ''}" data-action="innnation" data-nation="${nid}">${esc(n.name)} 12종</button>`;
          }).join('')}
        </div>`;
      const nat = D.roster[cur];
      html += `<p class="sheet-lead">${esc(nat.name)} — 12종 중 <b>★3종만 장수로 전직</b> 가능합니다. 나머지 9종은 지원·교역·상재·합체 재료 역할입니다. (4개국 48종 용병 + 12명 장수)</p>`;
      html += '<div class="roster-grid">' + nat.mercs.map(m => `
        <div class="roster-card ${m.promote ? 'is-promote' : ''}">
          <div class="roster-top">
            <img class="crest-ic" src="assets/ui/${window.MSR_ART.crestForTag(m.tag)}.png" alt="">
            <span class="roster-name">${esc(m.name)}</span>
            <span class="el-chip">${esc(m.el)}</span>
          </div>
          <span class="roster-tag">${esc(m.tag)}</span>
          ${m.promote ? `<span class="badge-promote">★ 전직 가능 → ${esc(m.general)}</span>` : '<span class="badge-plain">일반 용병 (전직 불가)</span>'}
        </div>`).join('') + '</div>';
      html += `<p class="sheet-lead">용병 도감은 4개국 48종과 장수 12명을 모두 볼 수 있습니다. 고용은 주막의 <b>용병 고용</b> 탭에서 합니다.</p>`;
    }
    return html;
  }

  // ── 채집·채광 ──
  function gatherTick(job, zone, t) {
    const src = zone[job]; const out = {};
    const add = (o) => { if (!o) return; Object.keys(o).forEach(k => { out[k] = (out[k] || 0) + o[k]; }); };
    add(src.per);
    if (t % 3 === 0) add(src.e3);
    if (t % 6 === 0) add(src.e6);
    if (t % 12 === 0) add(src.e12);
    return out;
  }
  function gatherBundle(job, zone, fromTick, toTick) {
    const out = {};
    for (let t = Math.max(1, fromTick); t <= toTick; t++) {
      const b = gatherTick(job, zone, t);
      Object.keys(b).forEach(k => { out[k] = (out[k] || 0) + b[k]; });
    }
    return out;
  }
  function bundleText(b) {
    const ks = Object.keys(b).filter(k => b[k] > 0);
    return ks.length ? ks.map(k => `${D.materials[k].name}×${b[k]}`).join(' · ') : '없음';
  }
  function gatherInfo(g) {
    const a = g.active;
    const tickMs = D.gather.tickMin * 60000;
    const elapsed = Math.max(0, Date.now() - a.startedAt);
    const completed = Math.max(0, Math.min(D.gather.maxTicks, Math.floor(elapsed / tickMs)));
    const claimable = Math.max(0, completed - (a.claimedTicks || 0));
    const nextIn = tickMs - (elapsed % tickMs);
    return { elapsed, completed, claimable, nextIn, done: completed >= D.gather.maxTicks, tickMs };
  }
  function addMaterials(bundle) {
    const mat = App.ch.materials || (App.ch.materials = {});
    Object.keys(bundle).forEach(k => { mat[k] = (mat[k] || 0) + bundle[k]; });
  }
  function matsChips() {
    const mat = App.ch.materials || {};
    const ks = Object.keys(mat).filter(k => mat[k] > 0);
    if (!ks.length) return '<span class="mat-chip">보유한 채집 재료가 아직 없습니다</span>';
    return ks.map(k => `<span class="mat-chip">${esc(D.materials[k].name)} <b>×${mat[k]}</b></span>`).join('');
  }

  function gatherHtml() {
    const g = normalizeGather();
    const lv = creditLevel();
    const tickMin = D.gather.tickMin;
    const job = App.sheet.gJob;
    const jobDef = D.gather.jobs.find(j => j.id === job) || D.gather.jobs[0];
    const zoneList = D.gather.zones;
    let zone = zoneList.find(z => z.id === App.sheet.gZone) || zoneList[0];
    if (lv < zone.lv) { zone = zoneList[0]; App.sheet.gZone = zone.id; }

    let html = '';
    html += `<p class="sheet-lead">하루 <b>${D.gather.dailyLimit}회</b> · 1회 <b>${D.gather.totalMin}분(6시간)</b> 자동 진행 · <b>${tickMin}분마다 확정 획득</b>. 중도에 중단해도 진행 시간만큼 100% 받습니다. 오늘 남은 횟수 <b>${Math.max(0, D.gather.dailyLimit - g.used)}/${D.gather.dailyLimit}</b></p>`;

    if (g.active) {
      const az = zoneList.find(z => z.id === g.active.zoneId) || zoneList[0];
      const aj = D.gather.jobs.find(j => j.id === g.active.job) || jobDef;
      const info = gatherInfo(g);
      const claimBundle = gatherBundle(g.active.job, az, (g.active.claimedTicks || 0) + 1, info.completed);
      const remMin = Math.max(0, Math.ceil((info.tickMs - info.nextIn) / 60000));
      const totalPct = (info.completed / D.gather.maxTicks) * 100;
      html += `
        <div class="g-active">
          <h4>진행 중 — ${esc(aj.name)} · ${esc(az.name)}</h4>
          <div class="g-progress"><div style="width:${totalPct.toFixed(1)}%"></div></div>
          <div class="paper-row"><span>진행 시간</span><span>${Math.floor(info.elapsed / 60000)}분 / ${D.gather.totalMin}분 (확정 ${info.completed}/${D.gather.maxTicks}틱)</span></div>
          <div class="paper-row"><span>다음 확정 획득까지</span><span>${info.done ? '완료' : `${remMin}분 후 (${tickMin}분 단위)`}</span></div>
          <div class="paper-row"><span>수령 대기 보상</span><span>${info.claimable > 0 ? esc(bundleText(claimBundle)) : '아직 없음'}</span></div>
          <div class="g-btn-row">
            <button type="button" class="btn-jade" data-action="gclaim" ${info.claimable > 0 ? '' : 'disabled'}>완료분 수령${info.claimable > 0 ? ` (${info.claimable}틱)` : ''}</button>
            <button type="button" class="btn-vermilion" data-action="gstop">수령하고 중단</button>
          </div>
          <div class="paper-note">중단해도 지금까지 확정된 ${tickMin}분 단위 보상은 그대로 들어옵니다. 사용 횟수는 돌아오지 않습니다.</div>
        </div>`;
    } else {
      html += `
        <div>
          <div class="g-preview-head" style="margin-bottom:4px"><span>1. 직업 선택</span><span style="font-weight:500;color:#bca889;font-size:11px">${esc(jobDef.desc)}</span></div>
          <div class="g-job-row">
            ${D.gather.jobs.map(j => `
              <button type="button" class="g-job-card ${job === j.id ? 'is-active' : ''}" data-action="gjob" data-job="${j.id}">
                <span class="g-job-name">${esc(j.name)}</span>
                <span class="g-job-desc">${esc(j.desc)}</span>
              </button>`).join('')}
          </div>
        </div>
        <div>
          <div class="g-preview-head" style="margin-bottom:4px"><span>2. 채집지 (신용등급으로 순차 해금)</span><span style="font-weight:500;color:#bca889;font-size:11px">현재 신용 ${lv}급 ${creditName(lv)}</span></div>
          <div class="g-zone-list">
            ${zoneList.map(z => {
              const locked = lv < z.lv;
              return `
                <button type="button" class="g-zone ${zone.id === z.id ? 'is-active' : ''} ${locked ? 'is-locked' : ''}" data-action="gzone" data-zone="${z.id}">
                  <span>${locked ? '🔒 ' : ''}${esc(z.name)}</span>
                  <span class="g-zone-meta">${locked ? `신용 ${z.lv}급 필요` : (z.fee > 0 ? `입장료 ${fmt(z.fee)}냥` : '입장료 무료')}</span>
                </button>`;
            }).join('')}
          </div>
        </div>
        <div>
          <div class="g-preview-head" style="margin-bottom:4px"><span>3. ${tickMin}분 단위 확정 획득 미리보기 (${esc(zone.name)})</span><span style="font-weight:500;color:#bca889;font-size:11px">총 ${D.gather.maxTicks}틱 · 풀 진행 시 ${esc(bundleText(gatherBundle(job, zone, 1, D.gather.maxTicks)))}</span></div>
          <div class="g-preview-grid">
            ${Array.from({ length: D.gather.maxTicks }, (_, i) => i + 1).map(t => {
              const b = gatherTick(job, zone, t);
              const key = (t % 6 === 0 || t % 12 === 0);
              return `<div class="g-tick ${key ? 'is-key' : ''}"><b>${t * tickMin}분</b><span>${esc(bundleText(b))}</span></div>`;
            }).join('')}
          </div>
        </div>
        <div class="g-btn-row">
          <button type="button" class="btn-jade" data-action="gstart" ${g.used >= D.gather.dailyLimit ? 'disabled' : ''}>
            ${g.used >= D.gather.dailyLimit ? '오늘 횟수 모두 사용' : `채집 시작 — ${tickMin}분마다 확정 획득 (오늘 ${D.gather.dailyLimit - g.used}회 남음${zone.fee > 0 ? ` · 입장료 ${fmt(zone.fee)}냥` : ''})`}
          </button>
        </div>`;
    }

    html += `
      <div>
        <div class="g-preview-head" style="margin-bottom:4px"><span>보유 채집 재료</span></div>
        <div class="mats-row">${matsChips()}</div>
      </div>`;
    return html;
  }

  function startGather() {
    const g = normalizeGather();
    if (g.used >= D.gather.dailyLimit) { toast('오늘 채집 횟수(2회)를 모두 사용했습니다.'); return; }
    const zone = D.gather.zones.find(z => z.id === App.sheet.gZone) || D.gather.zones[0];
    if (creditLevel() < zone.lv) { toast(`신용 ${zone.lv}급부터 입장할 수 있는 채집지입니다.`); return; }
    if (App.ch.gold < zone.fee) { toast('입장 수수료 냥이 부족합니다.'); return; }
    App.ch.gold -= zone.fee;
    g.used += 1;
    g.active = { job: App.sheet.gJob, zoneId: zone.id, startedAt: Date.now(), claimedTicks: 0 };
    saveCh(); playSfx('coin');
    const jn = (D.gather.jobs.find(j => j.id === App.sheet.gJob) || {}).name || '채집';
    toast(`${zone.name}에서 ${jn} 시작! ${D.gather.tickMin}분마다 확정 획득`);
    updateHud(); renderSheet(true);
  }

  function claimGather(stop) {
    const g = normalizeGather();
    if (!g.active) return;
    const zone = D.gather.zones.find(z => z.id === g.active.zoneId) || D.gather.zones[0];
    const info = gatherInfo(g);
    if (info.claimable <= 0) {
      if (stop) { g.active = null; saveCh(); toast('진행분 없이 채집을 중단했습니다. (사용 횟수는 차감 유지)'); renderSheet(true); }
      else toast('아직 10분이 지나지 않아 수령할 확정 보상이 없습니다.');
      return;
    }
    const bundle = gatherBundle(g.active.job, zone, (g.active.claimedTicks || 0) + 1, info.completed);
    addMaterials(bundle);
    g.active.claimedTicks = info.completed;
    if (stop || info.completed >= D.gather.maxTicks) g.active = null;
    saveCh(); playSfx('coin');
    toast(`채집 보상 수령: ${bundleText(bundle)}`);
    renderSheet(true);
  }

  function autoClaimGather() {
    const g = normalizeGather();
    if (!g.active) return;
    const zone = D.gather.zones.find(z => z.id === g.active.zoneId) || D.gather.zones[0];
    const info = gatherInfo(g);
    const bundle = gatherBundle(g.active.job, zone, (g.active.claimedTicks || 0) + 1, info.completed);
    addMaterials(bundle);
    g.active = null;
    saveCh(); playSfx('coin');
    toast(`채집 완료! 보상 도착: ${bundleText(bundle)}`);
    if (App.sheet.kind === 'gather') renderSheet(false);
  }

  function tickGather() {
    if (!App.ch) return;
    const g = normalizeGather();
    if (g.active) {
      const info = gatherInfo(g);
      if (info.done) { autoClaimGather(); return; }
    }
    if (App.sheet.kind === 'gather' && App.screen === 'town') renderSheet(false);
  }

  // ── 메뉴 시트 ──
  function menuHtml() {
    const ch = App.ch;
    const nat = D.nations.find(n => n.id === ch.nation) || D.nations[0];
    const lv = creditLevel();
    const need = xpNeed(ch.level);
    const pct = Math.min(100, (ch.xp / need) * 100);
    const city = D.cities.find(c => c.id === ch.cityId) || D.cities[0];
    const ap = appearanceOf(ch);
    return `
      <div class="menu-card">
        <h4>${esc(ch.nick)} <span style="font-size:12px;font-family:var(--font-ui);color:#4e4033">· ${esc(nat.seal)} ${esc(nat.name)} 상단 · ${esc(city.name)} 주둔</span></h4>
        <div class="menu-row"><span>외형</span><span>${esc(ap.name)} (${esc(ap.tag)})</span></div>
        <div class="menu-row"><span>레벨</span><span>Lv.${ch.level} (경험치 ${fmt(ch.xp)} / ${fmt(need)})</span></div>
        <div class="g-progress"><div style="width:${pct.toFixed(1)}%"></div></div>
        <div class="menu-row"><span>신용등급</span><span>${lv}급 ${creditName(lv)} (신용 경험치 ${fmt(ch.creditXp)})</span></div>
        <div class="menu-row"><span>보유 냥</span><span>${fmt(ch.gold)}냥</span></div>
        <div class="menu-row"><span>칭호</span><span>${ch.title ? `「${esc(ch.title)}」` : '없음'}</span></div>
        <div class="menu-row"><span>메인 퀘스트</span><span>${(MSR_QUEST.current(ch) ? `${MSR_QUEST.current(ch).code} ${MSR_QUEST.current(ch).title}` : '5/5 완료')}</span></div>
        <div class="menu-row"><span>전투 기록</span><span>${ch.stats.wins || 0}승 / ${ch.stats.battles || 0}전투</span></div>
        <div class="menu-row"><span>채집</span><span>오늘 ${Math.max(0, D.gather.dailyLimit - normalizeGather().used)}/${D.gather.dailyLimit}회 남음</span></div>
      </div>
      <div class="menu-card">
        <h4>조작 안내</h4>
        <div class="run-note" style="font-size:12px;line-height:1.55;color:#4e4033">
          · 마을: 땅 탭 = 걸어가기 · 건물/명패 탭 = 입장 · 하단 빠른 이동 버튼<br>
          · 오픈월드: 빈 땅 탭 = 이동 · 드래그 = 지도 밀기 · 도시 탭 = 입장 · 몬스터 무리 탭/접촉 = 전투<br>
          · 전투: 유닛 탭 선택 · 지형 탭 이동 · 적 탭 집중공격 · 스킬 4종(포격·기력 회복·치유·일제) · AUTO/1×·2×
        </div>
      </div>
      <div class="menu-actions">
        <button type="button" class="btn-vermilion" data-action="to-chars">캐릭터 선택으로 돌아가기</button>
        <button type="button" class="btn-ghost" data-action="menu-close">계속 플레이</button>
      </div>`;
  }

  // ══════════════════════════════════════════════════════════
  //  EXCHANGE (교역품 / 상재 / 장비 단련 / 용병 고용 / 좌판) — 좌: 품목 목록 · 우: 차트·매입/매도
  // ══════════════════════════════════════════════════════════
  function openExchange(tab, cityId) {
    App.exTab = tab || 'goods';
    App.marketCityId = cityId || 'hanyang';
    playSfx('click');
    if (App.screen === 'exchange') { renderExchange(); return; }
    fadeThrough(() => { goScreen('exchange'); }, 120);
  }

  function renderExchange() {
    const ch = App.ch; if (!ch) return;
    const city = D.cities.find(c => c.id === App.marketCityId) || D.cities[0];
    const cityMode = city.id !== 'hanyang';
    if (cityMode) App.exTab = 'goods';
    document.querySelectorAll('.ex-tab').forEach(b => b.classList.toggle('is-active', b.dataset.extab === App.exTab));
    $('exchangeTopbar').classList.toggle('is-city-market', cityMode);
    $('btnExchangeBack').textContent = cityMode ? `← ${city.name} 거리` : '← 마을';
    const placeNames = { goods: '상단 교역소 · 시세판', junk: '상단 교역소 · 상재', upgrades: '대장간 · 장비 단련', hires: '주막 · 용병 고용', stall: '좌판 · 거래소' };
    $('exPlace').textContent = cityMode ? `${city.name} 장시` : (placeNames[App.exTab] || '한양 장시');
    const head = $('exListHead'), grid = $('goodsGrid'), detail = $('exPanelDetail');
    const prevScroll = grid.scrollTop;

    if (App.exTab === 'goods') {
      head.innerHTML = `<span>${esc(city.name)} 시세 16종</span><span class="sub">보유 냥 ${fmt(ch.gold)}냥</span>`;
      grid.innerHTML = D.goods.map(g => {
        const cur = cityPrice(city.id, g.id);
        const pct = (((cur - g.base) / g.base) * 100).toFixed(1);
        const up = cur >= g.base;
        const qty = ch.inventory[g.id] || 0;
        const tag = cityTag(city.id, g.id);
        return `
          <button type="button" class="good-card ${g.id === App.exSel.good ? 'is-selected' : ''}" data-act="sel-good" data-gid="${g.id}">
            <span class="good-ic">${goodIconSvg(g.id)}</span>
            <span class="good-main">
              <span class="good-top"><span class="good-name">${esc(g.name)}</span>${qty > 0 ? `<span class="good-qty">×${qty}</span>` : ''}</span>
              <span class="good-price-row"><span>${fmt(cur)}</span><span class="${up ? 'delta-up' : 'delta-down'}"><img class="delta-ic" src="assets/ui/arrow_${up ? 'up' : 'down'}.png" alt="">${Math.abs(pct)}%</span></span>
            </span>
            ${tag !== 'neutral' ? `<span class="good-tag is-${tag}">${tag === 'specialty' ? '특산' : '수요'}</span>` : ''}
          </button>`;
      }).join('');

      const g = D.goods.find(x => x.id === App.exSel.good) || D.goods[0];
      const cur = cityPrice(city.id, g.id);
      const diffPct = (((cur - g.base) / g.base) * 100).toFixed(1);
      const isUp = cur >= g.base;
      const owned = ch.inventory[g.id] || 0;
      const avg = ch.avgCost[g.id] || 0;
      const tag = cityTag(city.id, g.id);
      const tagLabel = tag === 'specialty' ? `${city.name} 특산 · 매입 저렴` : (tag === 'demand' ? `${city.name} 수요 · 매도 고가` : `${city.name} 시세`);
      const best = bestSellCity(g.id, city.id);
      const gain = best ? Math.round((best.price / cur - 1) * 100) : 0;
      detail.innerHTML = `
        <div class="ex-good-head">
          <span class="good-ic is-lg">${goodIconSvg(g.id)}</span>
          <div class="ex-good-title">
            <h3>${esc(g.name)}</h3>
            <span class="good-tag is-${tag} is-wide">${esc(tagLabel)}</span>
          </div>
          <div class="ex-good-price">
            <b>${fmt(cur)}냥</b>
            <span class="${isUp ? 'delta-up' : 'delta-down'}"><img class="delta-ic" src="assets/ui/arrow_${isUp ? 'up' : 'down'}.png" alt="">${isUp ? '+' : ''}${diffPct}%</span>
          </div>
        </div>
        <div class="ex-good-desc">${esc(g.desc)}</div>
        <div class="chart-paper ex-chart-paper"><svg id="priceChart" viewBox="0 0 320 108"></svg></div>
        <div class="ex-good-mid">
          <div class="range-row">
            ${[['1h', '1시간'], ['24h', '24시간'], ['7d', '7일']].map(([r, label]) => `<button type="button" class="range-btn ${App.range === r ? 'is-active' : ''}" data-act="range" data-range="${r}">${label}</button>`).join('')}
          </div>
          <div class="arb-line">${best ? `최고 매도 <b>${esc(best.city.name)}</b> ${fmt(best.price)}냥 · 차익 <b class="${gain > 0 ? 'delta-up' : 'delta-down'}">${gain > 0 ? '+' : ''}${gain}%</b>` : ''}</div>
        </div>
        <div class="ex-trade-row">
          <div class="stepper compact">
            <button type="button" data-act="qty-minus" aria-label="수량 줄이기">−</button>
            <div class="stepper-val">×${App.qty}</div>
            <button type="button" data-act="qty-plus" aria-label="수량 늘리기">+</button>
          </div>
          <button type="button" class="btn-jade" data-act="buy">매입 ${fmt(cur * App.qty)}냥</button>
          <button type="button" class="btn-vermilion" data-act="sell">매도 ${fmt(cur * App.qty)}냥</button>
        </div>
        <div class="detail-meta-row ex-meta-dark">
          <span>보유 ${owned}개</span>
          <span>${owned > 0 ? `평균 매입 ${fmt(avg)}냥` : '보유 물량 없음'}</span>
        </div>`;
      renderChart(g, cur);
    } else if (App.exTab === 'junk') {
      const bonus = sangjaeBonus();
      const owned = D.junkItems.map(j => Object.assign({}, j, { qty: ch.junk[j.id] || 0 }));
      const totalQty = owned.reduce((a, j) => a + j.qty, 0);
      const totalBase = owned.reduce((a, j) => a + j.qty * j.value, 0);
      const totalBonus = Math.round(totalBase * (1 + bonus / 100));
      if (!owned.find(j => j.id === App.exSel.junk && j.qty > 0)) {
        const firstOwned = owned.find(j => j.qty > 0) || owned[0];
        App.exSel.junk = firstOwned.id;
      }
      head.innerHTML = `<span>상재 잡템</span><span class="sub">보유 ${fmt(totalQty)}개 · 보너스 +${bonus}%</span>`;
      grid.innerHTML = owned.map(j => {
        const unit = Math.round(j.value * (1 + bonus / 100));
        return `
          <button type="button" class="good-card ${j.id === App.exSel.junk ? 'is-selected' : ''} ${j.qty <= 0 ? 'is-dim' : ''}" data-act="sel-junk" data-jid="${j.id}">
            <span class="good-ic">${goodIconSvg(j.id)}</span>
            <span class="good-main">
              <span class="good-top"><span class="good-name">${esc(j.name)}</span><span class="good-qty">×${j.qty}</span></span>
              <span class="good-price-row"><span>${fmt(unit)}냥</span><span class="delta-up">+${bonus}%</span></span>
            </span>
          </button>`;
      }).join('');
      const sel = owned.find(j => j.id === App.exSel.junk) || owned[0];
      const selUnit = Math.round(sel.value * (1 + bonus / 100));
      detail.innerHTML = `
        <div class="ex-good-head">
          <span class="good-ic is-lg">${goodIconSvg(sel.id)}</span>
          <div class="ex-good-title"><h3>${esc(sel.name)}</h3><span class="good-tag is-specialty is-wide">상재 잡템 · +${bonus}%</span></div>
          <div class="ex-good-price"><b>${fmt(selUnit)}냥</b><span class="delta-up">기본 ${fmt(sel.value)}냥</span></div>
        </div>
        <div class="ex-good-desc">${esc(sel.desc)} 사냥 전리품은 상점에 곧바로 냥으로 바꿀 수 있습니다.</div>
        <div class="ex-kv"><span>기본 상재 보너스</span><b class="plus">+5%</b></div>
        <div class="ex-kv"><span>신용 ${creditLevel()}급 ${creditName(creditLevel())} 보정</span><b class="plus">+${(creditLevel() - 1) * 2}%</b></div>
        <div class="ex-kv"><span>상재 안목 단련</span><b class="${ch.upgrades.sangjae_up ? 'plus' : ''}">${ch.upgrades.sangjae_up ? '+10%' : '미단련'}</b></div>
        <div class="ex-kv is-big"><span>보유 잡템 ${fmt(totalQty)}개 정산 예정</span><b>${fmt(totalBonus)}냥</b></div>
        <div class="ex-trade-row">
          <button type="button" class="btn-jade" data-act="junk-sell" data-jid="${sel.id}" ${sel.qty <= 0 ? 'disabled' : ''}>이 품목 전부 판매 (${fmt(selUnit * sel.qty)}냥)</button>
          <button type="button" class="btn-vermilion" data-act="junk-sell-all" ${totalQty <= 0 ? 'disabled' : ''}>전체 상재 판매 (${fmt(totalQty)}개)</button>
        </div>`;
    } else if (App.exTab === 'upgrades') {
      const list = D.upgrades;
      if (!App.exSel.upgrade) App.exSel.upgrade = list[0].id;
      head.innerHTML = `<span>장비 단련</span><span class="sub">대장간 · 보유 냥 ${fmt(ch.gold)}냥</span>`;
      grid.innerHTML = list.map(u => {
        const bought = !!ch.upgrades[u.id];
        return `
          <button type="button" class="good-card ${u.id === App.exSel.upgrade ? 'is-selected' : ''}" data-act="sel-upgrade" data-uid="${u.id}">
            <span class="good-ic">${goodIconSvg('_forge')}</span>
            <span class="good-main">
              <span class="good-top"><span class="good-name">${esc(u.name)}</span><span class="good-qty">${bought ? '완료' : esc(u.tier)}</span></span>
              <span class="good-price-row"><span>${bought ? '적용 중' : `${fmt(u.cost)}냥`}</span></span>
            </span>
          </button>`;
      }).join('');
      const u = list.find(x => x.id === App.exSel.upgrade) || list[0];
      const bought = !!ch.upgrades[u.id];
      detail.innerHTML = `
        <div class="ex-good-head">
          <span class="good-ic is-lg">${goodIconSvg('_forge')}</span>
          <div class="ex-good-title"><h3>${esc(u.name)}</h3><span class="good-tag is-demand is-wide">${esc(u.tier)}</span></div>
          <div class="ex-good-price"><b>${bought ? '단련 완료' : `${fmt(u.cost)}냥`}</b></div>
        </div>
        <div class="ex-good-desc">${esc(u.desc)}</div>
        <div class="ex-kv"><span>효과</span><b class="plus">${esc(u.effect || u.tier)}</b></div>
        <div class="ex-kv"><span>단련 현황</span><span>${list.filter(x => ch.upgrades[x.id]).length} / ${list.length}</span></div>
        <div class="ex-trade-row">
          <button type="button" class="${bought ? 'btn-ghost' : 'btn-jade'}" data-act="upgrade-buy" data-uid="${u.id}" ${bought || ch.gold < u.cost ? 'disabled' : ''}>${bought ? '이미 단련 완료' : (ch.gold < u.cost ? '보유 냥 부족' : `단련하기 (${fmt(u.cost)}냥)`)}</button>
        </div>
        <div class="ex-note">단련 효과는 다음 전투부터 적용됩니다. 공격 +15% · 체력 +18% · 포격 +25% · 기력 회복 +20% · 상재 +10%.</div>`;
    } else if (App.exTab === 'hires') {
      const list = D.mercenaries;
      if (!App.exSel.hire) App.exSel.hire = list[0].id;
      head.innerHTML = `<span>용병 고용</span><span class="sub">주막 · 보유 냥 ${fmt(ch.gold)}냥</span>`;
      grid.innerHTML = list.map(m => {
        const hired = !!ch.hires[m.id];
        return `
          <button type="button" class="good-card ${m.id === App.exSel.hire ? 'is-selected' : ''}" data-act="sel-hire" data-hid="${m.id}">
            <span class="good-ic"><img class="good-img" src="assets/art/portraits/${m.id === 'hire_cavalry' ? 'hire_cavalry' : 'hire_monk'}.png" alt=""></span>
            <span class="good-main">
              <span class="good-top"><span class="good-name">${esc(m.name)}</span><span class="good-qty">${hired ? '합류' : esc(m.tier)}</span></span>
              <span class="good-price-row"><span>${hired ? '상단 소속' : `${fmt(m.cost)}냥`}</span></span>
            </span>
          </button>`;
      }).join('');
      const m = list.find(x => x.id === App.exSel.hire) || list[0];
      const hired = !!ch.hires[m.id];
      detail.innerHTML = `
        <div class="ex-good-head">
          <span class="good-ic is-lg"><img class="good-img" src="assets/art/portraits/${m.id === 'hire_cavalry' ? 'hire_cavalry' : 'hire_monk'}.png" alt=""></span>
          <div class="ex-good-title"><h3>${esc(m.name)}</h3><span class="good-tag is-demand is-wide">${esc(m.tier)}</span></div>
          <div class="ex-good-price"><b>${hired ? '고용 완료' : `${fmt(m.cost)}냥`}</b></div>
        </div>
        <div class="ex-good-desc">${esc(m.desc)}</div>
        <div class="ex-kv"><span>부대 편성</span><span>주인공 1 + 용병 11 = 12기 고정</span></div>
        <div class="ex-trade-row">
          <button type="button" class="${hired ? 'btn-ghost' : 'btn-jade'}" data-act="hire-buy" data-hid="${m.id}" ${hired || ch.gold < m.cost ? 'disabled' : ''}>${hired ? '이미 고용함' : (ch.gold < m.cost ? '보유 냥 부족' : `고용하기 (${fmt(m.cost)}냥)`)}</button>
        </div>
        <div class="ex-note">내 부대 12기: ${D.initialSquad.map(u => esc(u.name)).join(' · ')}</div>`;
    } else if (App.exTab === 'stall') {
      const listings = ch.listings || (ch.listings = []);
      head.innerHTML = `<span>내 좌판</span><span class="sub">등록 ${listings.length}건</span>`;
      grid.innerHTML = listings.length ? listings.map(l => `
        <div class="good-card is-listing">
          <span class="good-ic">${goodIconSvg(l.kind === 'good' ? l.itemId : (l.kind === 'junk' ? l.itemId : '_stall'))}</span>
          <span class="good-main">
            <span class="good-top"><span class="good-name">${esc(listingName(l))}</span><span class="good-qty">×${l.qty}</span></span>
            <span class="good-price-row"><span>${fmt(l.price)}냥</span></span>
          </span>
          <button type="button" class="btn-ghost stall-out" data-act="stall-cancel" data-lid="${l.id}">내리기</button>
        </div>`).join('') : `<div class="good-card is-dim" style="grid-column:1/-1"><span class="good-main"><span class="good-name">올린 물건이 없습니다</span><span class="good-sub">오른쪽에서 품목을 골라 좌판에 올려 보세요.</span></span></div>`;

      const opts = ownedItemOptions();
      if (!opts.find(o => o.key === App.stallKey)) {
        App.stallKey = opts.length ? opts[0].key : null;
        App.stallQty = 1;
        App.stallPrice = 0;
      }
      const selOpt = opts.find(o => o.key === App.stallKey) || null;
      if (selOpt) {
        App.stallQty = Math.max(1, Math.min(selOpt.qty, App.stallQty || 1));
        if (!App.stallPrice) App.stallPrice = selOpt.hint;
      }
      const inv = Object.keys(ch.inventory).filter(k => ch.inventory[k] > 0).length;
      const mats = Object.keys(ch.materials || {}).filter(k => ch.materials[k] > 0).length;
      const junks = Object.keys(ch.junk || {}).filter(k => ch.junk[k] > 0).length;
      detail.innerHTML = `
        <div class="ex-good-head">
          <span class="good-ic is-lg">${goodIconSvg('_stall')}</span>
          <div class="ex-good-title"><h3>내 좌판</h3><span class="good-tag is-specialty is-wide">등록 ${listings.length}건 · 판매 수수료 5%</span></div>
          <div class="ex-good-price"><b>${fmt(ch.gold)}냥</b></div>
        </div>
        <div class="ex-good-desc">좌판에는 아직 다른 상인의 물건이 없습니다. 내 물건을 올려 값을 매겨 두는 것만 할 수 있고, 실제로 팔리지는 않습니다.</div>
        ${opts.length ? `
        <div class="stall-pick-wrap">
          <div class="g-preview-head" style="margin-top:0"><span>올릴 품목 고르기</span><span class="stall-pick-sel">${selOpt ? `${esc(selOpt.name)} · ${esc(selOpt.kindLabel)} · 보유 ×${selOpt.qty}` : ''}</span></div>
          <div class="stall-pick-grid" role="listbox" aria-label="좌판에 올릴 품목">
            ${opts.map(o => `
              <button type="button" role="option" aria-selected="${o.key === App.stallKey}" class="stall-pick ${o.key === App.stallKey ? 'is-selected' : ''}" data-act="stall-pick" data-key="${o.key}" aria-label="${esc(o.name)} ×${o.qty}">
                <span class="stall-pick-ic">${goodIconSvg(o.itemId)}</span>
                <span class="stall-pick-name">${esc(o.name)}</span>
                <span class="stall-pick-qty">×${o.qty}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="stall-form">
          <div class="stall-qty-box"><label>수량</label>
            <div class="stepper compact">
              <button type="button" data-act="stall-qty-minus" aria-label="수량 줄이기">−</button>
              <div class="stepper-val">×${App.stallQty}</div>
              <button type="button" data-act="stall-qty-plus" aria-label="수량 늘리기">+</button>
            </div>
          </div>
          <div class="stall-price-box"><label for="stallPrice">희망가(냥)</label><input id="stallPrice" type="number" inputmode="numeric" min="1" step="10" value="${App.stallPrice || (selOpt ? selOpt.hint : 1)}"></div>
          <div class="stall-go"><button type="button" class="btn-jade a-btn" data-act="stall-register">좌판에 올리기 (${fmt((App.stallPrice || (selOpt ? selOpt.hint : 0)) * App.stallQty)}냥)</button></div>
        </div>` : `<p class="ex-note">좌판에 올릴 수 있는 보유 품목이 없습니다. 사냥·채집·교역으로 물건을 모은 뒤 다시 시도하세요.</p>`}
        <div class="ex-kv"><span>보유 자산</span><span>교역품 ${inv}종 · 채집 재료 ${mats}종 · 상재 잡템 ${junks}종</span></div>`;
    }
    head.scrollTop = 0;
    grid.scrollTop = prevScroll;
    detail.scrollTop = 0;
    updateCenterTitle();
  }


  function listingName(l) {
    if (l.kind === 'good') { const g = D.goods.find(x => x.id === l.itemId); return g ? g.name : l.itemId; }
    if (l.kind === 'mat') { const m = D.materials[l.itemId]; return m ? m.name : l.itemId; }
    const j = D.junkItems.find(x => x.id === l.itemId); return j ? j.name : l.itemId;
  }
  function ownedItemOptions() {
    const ch = App.ch; const out = [];
    D.goods.forEach(g => { const q = ch.inventory[g.id] || 0; if (q > 0) out.push({ key: `good:${g.id}`, itemId: g.id, kind: 'good', name: g.name, kindLabel: '교역품', qty: q, label: `${g.name} ×${q} (교역품)`, hint: Math.round(cityPrice(ch.cityId || 'hanyang', g.id)) }); });
    Object.keys(D.materials).forEach(k => { const q = (ch.materials || {})[k] || 0; if (q > 0) out.push({ key: `mat:${k}`, itemId: k, kind: 'mat', name: D.materials[k].name, kindLabel: '채집 재료', qty: q, label: `${D.materials[k].name} ×${q} (채집 재료)`, hint: D.materials[k].value }); });
    D.junkItems.forEach(j => { const q = (ch.junk || {})[j.id] || 0; if (q > 0) out.push({ key: `junk:${j.id}`, itemId: j.id, kind: 'junk', name: j.name, kindLabel: '상재 잡템', qty: q, label: `${j.name} ×${q} (상재 잡템)`, hint: j.value }); });
    return out;
  }

  function renderChart(g, curPrice) {
    const svg = $('priceChart'); if (!svg) return;
    const mul = curPrice / ((App.prices && App.prices[g.id]) || g.base);
    const histAll = (App.history[g.id] || [g.base]).map(v => Math.round(v * mul));
    const sliceLen = App.range === '1h' ? 12 : (App.range === '24h' ? 20 : histAll.length);
    const pts = histAll.slice(-sliceLen);
    // 실제 픽셀 폭에 맞춰 viewBox를 잡아 글씨가 과하게 커지지 않게 한다
    const W = Math.max(240, Math.round(svg.getBoundingClientRect().width || 320));
    const H = window.innerHeight < 460 ? 68 : Math.max(86, Math.min(112, Math.round(W * 0.16)));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const padX = 10, padY = 14;
    const min = Math.min(...pts) * 0.96;
    const max = Math.max(...pts) * 1.04;
    const span = Math.max(10, max - min);
    const coords = pts.map((v, i) => {
      const x = padX + (i / Math.max(1, pts.length - 1)) * (W - padX * 2);
      const y = H - padY - ((v - min) / span) * (H - padY * 2);
      return [x, y, v];
    });
    const isUp = pts[pts.length - 1] >= pts[0];
    const lineColor = isUp ? '#386b4f' : '#9b3f32';
    const areaColor = isUp ? 'rgba(56,107,79,0.16)' : 'rgba(155,63,50,0.16)';
    const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
    const lastC = coords[coords.length - 1], firstC = coords[0];
    const areaD = `${pathD} L${lastC[0].toFixed(1)},${H - padY} L${firstC[0].toFixed(1)},${H - padY} Z`;
    const gridLines = [0.25, 0.5, 0.75].map(r => {
      const y = padY + (H - padY * 2) * r;
      return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="#c6b390" stroke-dasharray="3 3"/>`;
    }).join('');
    const bars = coords.map((c, i) => {
      const prev = i > 0 ? coords[i - 1][2] : c[2];
      const up = c[2] >= prev;
      const maxBar = H * 0.2;
      const bh = 4 + Math.abs(c[2] - prev) / span * maxBar * 1.6;
      return `<rect x="${(c[0] - 2.2).toFixed(1)}" y="${(H - padY - Math.min(maxBar, bh)).toFixed(1)}" width="4.4" height="${Math.min(maxBar, bh).toFixed(1)}" fill="${up ? 'rgba(56,107,79,0.38)' : 'rgba(155,63,50,0.38)'}"/>`;
    }).join('');
    svg.innerHTML = `
      ${gridLines}${bars}
      <path d="${areaD}" fill="${areaColor}"/>
      <path d="${pathD}" fill="none" stroke="${lineColor}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="${lastC[0]}" cy="${lastC[1]}" r="3.6" fill="${lineColor}" stroke="#f6ebd5" stroke-width="1.4"/>
      <text x="${W - padX}" y="11" text-anchor="end" font-size="10.5" font-weight="700" fill="#4e4033">고점 ${fmt(max)}냥</text>
      <text x="${padX}" y="${H - 3}" font-size="10.5" font-weight="600" fill="#4e4033">저점 ${fmt(min)}냥</text>`;
  }

  function onExchangeClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.dataset.act;
    const ch = App.ch; if (!ch) return;
    const city = D.cities.find(c => c.id === App.marketCityId) || D.cities[0];
    if (act === 'sel-good') { App.exSel.good = el.dataset.gid; App.qty = 1; playSfx('click'); renderExchange(); return; }
    if (act === 'sel-junk') { App.exSel.junk = el.dataset.jid; playSfx('click'); renderExchange(); return; }
    if (act === 'sel-upgrade') { App.exSel.upgrade = el.dataset.uid; playSfx('click'); renderExchange(); return; }
    if (act === 'sel-hire') { App.exSel.hire = el.dataset.hid; playSfx('click'); renderExchange(); return; }
    if (act === 'range') { App.range = el.dataset.range; playSfx('click'); renderExchange(); return; }
    if (act === 'qty-minus') { App.qty = Math.max(1, App.qty - 1); playSfx('click'); renderExchange(); return; }
    if (act === 'qty-plus') { App.qty = Math.min(50, App.qty + 1); playSfx('click'); renderExchange(); return; }

    if (act === 'buy') {
      const g = D.goods.find(x => x.id === App.exSel.good);
      const price = cityPrice(city.id, g.id); const total = price * App.qty;
      if (ch.gold < total) { toast('보유 냥이 부족해요.'); return; }
      const prevQty = ch.inventory[g.id] || 0, prevAvg = ch.avgCost[g.id] || 0;
      ch.gold -= total; ch.inventory[g.id] = prevQty + App.qty;
      ch.avgCost[g.id] = Math.round(((prevQty * prevAvg) + total) / ch.inventory[g.id]);
      ch.creditXp += 10 * App.qty;
      saveCh(); playSfx('coin'); toast(`${city.name}에서 ${g.name} ${App.qty}개 매입 (-${fmt(total)}냥)`);
      const qr = MSR_QUEST.onBuy(city.id, g.id, App.qty);
      updateHud(); renderExchange();
      if (qr) afterQuestChange();
      return;
    }
    if (act === 'sell') {
      const g = D.goods.find(x => x.id === App.exSel.good);
      const owned = ch.inventory[g.id] || 0;
      if (owned < App.qty) { toast('보유 수량이 부족해요.'); return; }
      const total = cityPrice(city.id, g.id) * App.qty;
      ch.gold += total; ch.inventory[g.id] = owned - App.qty; ch.creditXp += 14 * App.qty;
      saveCh(); playSfx('coin'); toast(`${city.name}에서 ${g.name} ${App.qty}개 매도 (+${fmt(total)}냥)`);
      const sold = MSR_QUEST.onSell(city.id, g.id, App.qty);
      updateHud(); renderExchange();
      if (sold) afterQuestChange();
      return;
    }
    if (act === 'junk-sell' || act === 'junk-sell-all') {
      const bonus = sangjaeBonus();
      const items = act === 'junk-sell' ? [el.dataset.jid] : Object.keys(ch.junk || {});
      let gain = 0, cnt = 0;
      items.forEach(id => {
        const j = D.junkItems.find(x => x.id === id); const q = ch.junk[id] || 0;
        if (!j || q <= 0) return;
        gain += Math.round(j.value * (1 + bonus / 100)) * q; cnt += q; ch.junk[id] = 0;
      });
      if (cnt <= 0) { toast('상재할 잡템이 없어요.'); return; }
      ch.gold += gain; ch.creditXp += Math.ceil(cnt / 2);
      saveCh(); playSfx('coin'); toast(`상재 판매 +${fmt(gain)}냥 (${cnt}개 · 보너스 +${bonus}%)`);
      updateHud(); renderExchange(); return;
    }
    if (act === 'upgrade-buy') {
      const u = D.upgrades.find(x => x.id === el.dataset.uid);
      if (!u || ch.upgrades[u.id]) return;
      if (ch.gold < u.cost) { toast('보유 냥이 부족해요.'); return; }
      ch.gold -= u.cost; ch.upgrades[u.id] = true;
      saveCh(); playSfx('coin'); toast(`${u.name} 단련 완료! 다음 전투부터 적용됩니다.`);
      updateHud(); renderExchange(); return;
    }
    if (act === 'hire-buy') {
      const m = D.mercenaries.find(x => x.id === el.dataset.hid);
      if (doHire(m)) renderExchange();
      return;
    }
    if (act === 'stall-pick') {
      const pi = $('stallPrice'); if (pi) App.stallPrice = Math.max(0, parseInt(pi.value, 10) || 0);
      const opt = ownedItemOptions().find(o => o.key === el.dataset.key);
      if (!opt) return;
      App.stallKey = opt.key; App.stallQty = 1; App.stallPrice = opt.hint;
      playSfx('click'); renderExchange(); return;
    }
    if (act === 'stall-qty-minus' || act === 'stall-qty-plus') {
      const pi = $('stallPrice'); if (pi) App.stallPrice = Math.max(0, parseInt(pi.value, 10) || 0);
      const opt = ownedItemOptions().find(o => o.key === App.stallKey);
      const maxQ = opt ? opt.qty : 1;
      App.stallQty = Math.max(1, Math.min(maxQ, (App.stallQty || 1) + (act === 'stall-qty-plus' ? 1 : -1)));
      playSfx('click'); renderExchange(); return;
    }
    if (act === 'stall-register') {
      const key = App.stallKey || '';
      const opt = ownedItemOptions().find(o => o.key === key);
      const qty = Math.max(1, Math.min(opt ? opt.qty : 1, App.stallQty || 1));
      const price = Math.max(1, parseInt(($('stallPrice') || {}).value, 10) || 0);
      if (!key || !opt) return;
      const [kind, itemId] = key.split(':');
      let have = 0;
      if (kind === 'good') have = ch.inventory[itemId] || 0;
      else if (kind === 'mat') have = (ch.materials || {})[itemId] || 0;
      else if (kind === 'junk') have = ch.junk[itemId] || 0;
      if (qty > have) { toast(`보유 수량(${have}개)보다 많이 올릴 수 없어요.`); return; }
      if (kind === 'good') ch.inventory[itemId] -= qty;
      else if (kind === 'mat') ch.materials[itemId] -= qty;
      else ch.junk[itemId] -= qty;
      ch.listings.push({ id: 'l' + Date.now() + Math.floor(Math.random() * 1000), kind, itemId, qty, price, at: Date.now() });
      saveCh(); playSfx('click'); toast('좌판에 올렸습니다.');
      renderExchange(); return;
    }
    if (act === 'stall-cancel') {
      const lid = el.dataset.lid;
      const idx = (ch.listings || []).findIndex(l => l.id === lid);
      if (idx < 0) return;
      const l = ch.listings[idx];
      if (l.kind === 'good') ch.inventory[l.itemId] = (ch.inventory[l.itemId] || 0) + l.qty;
      else if (l.kind === 'mat') ch.materials[l.itemId] = (ch.materials[l.itemId] || 0) + l.qty;
      else ch.junk[l.itemId] = (ch.junk[l.itemId] || 0) + l.qty;
      ch.listings.splice(idx, 1);
      saveCh(); playSfx('click'); toast('좌판에서 내렸습니다. 품목이 되돌아왔어요.');
      renderExchange(); return;
    }
  }

  // ══════════════════════════════════════════════════════════
  //  교역 지도 (역참 · 상단 출항)
  // ══════════════════════════════════════════════════════════
  function routePoints(r) {
    const a = D.cities.find(c => c.id === r.from), b = D.cities.find(c => c.id === r.to);
    return [[a.x, a.y]].concat(r.via || []).concat([[b.x, b.y]]);
  }

  function renderMap() {
    const ch = App.ch; if (!ch) return;
    const svg = $('mapSvg'), pinsLayer = $('mapPins'), regLayer = $('mapRegions');
    svg.innerHTML = D.routes.map(r => {
      const pts = routePoints(r).map(p => `${p[0]},${p[1]}`).join(' ');
      if (r.type === 'sea') return `<polyline points="${pts}" fill="none" stroke="#e4efeb" stroke-width="2.4" stroke-dasharray="6 6" opacity="0.9" vector-effect="non-scaling-stroke"/>`;
      return `<polyline points="${pts}" fill="none" stroke="#4c351e" stroke-width="2.6" opacity="0.8" vector-effect="non-scaling-stroke"/>`;
    }).join('');
    let voyageDot = '';
    if (App.voyage) {
      const v = App.voyage;
      const from = D.cities.find(c => c.id === v.from), to = D.cities.find(c => c.id === v.to);
      const p = Math.min(1, (Date.now() - v.start) / (v.dur * 1000));
      const x = from.x + (to.x - from.x) * p, y = from.y + (to.y - from.y) * p;
      voyageDot = `<div class="voyage-dot" style="left:${x}%;top:${y}%"></div>`;
    }
    regLayer.innerHTML = D.regions.map(r => `<div class="map-region-label" style="left:${r.x}%;top:${r.y}%">${esc(r.name)}</div>`).join('');
    pinsLayer.innerHTML = voyageDot + D.cities.map(c => {
      const isCur = c.id === ch.cityId, isSel = c.id === App.selectedCityId;
      return `
        <button type="button" class="city-pin ${isCur ? 'is-current' : ''} ${isSel ? 'is-selected' : ''}" style="left:${c.x}%;top:${c.y}%" data-city="${c.id}">
          <span class="city-dot"></span><span class="city-name-tag">${esc(c.name)}</span>
        </button>`;
    }).join('');
    const sel = D.cities.find(c => c.id === App.selectedCityId) || D.cities[0];
    $('mapCityName').textContent = `${sel.region} · ${sel.name}`;
    $('mapCitySpec').textContent = sel.tag;
    $('mapCityMeta').textContent = `특산: ${sel.specialty.map(goodName).join(' · ')} / 수요: ${sel.demand.map(goodName).join(' · ')}`;
    const goBtn = $('btnSailCity');
    if (sel.id === ch.cityId) { goBtn.textContent = '이 도시 장시 열기'; goBtn.disabled = false; }
    else if (App.voyage) { goBtn.textContent = '상단 이동 중…'; goBtn.disabled = true; }
    else { goBtn.textContent = `${sel.name}으로 상단 출항`; goBtn.disabled = false; }
  }

  function startVoyage(toCityId) {
    const ch = App.ch;
    if (toCityId === ch.cityId) { openExchange('goods', ch.cityId); return; }
    const target = D.cities.find(c => c.id === toCityId);
    if (!target || App.voyage) return;
    App.voyage = { from: ch.cityId, to: toCityId, start: Date.now(), dur: Math.max(2, target.travelSec) };
    playSfx('horn'); toast(`${target.name}으로 상단을 보냈어요! (${target.travelSec}초)`);
    renderMap();
  }

  function tickVoyage() {
    if (!App.ch) return;
    if (!App.voyage) { const pill = $('voyagePill'); if (pill) pill.classList.remove('is-active'); return; }
    const elapsed = (Date.now() - App.voyage.start) / 1000;
    const left = Math.max(0, Math.ceil(App.voyage.dur - elapsed));
    const dest = D.cities.find(c => c.id === App.voyage.to);
    const pill = $('voyagePill');
    pill.textContent = `${dest.name}행 상단 이동 중 · ${left}초 남음`;
    pill.classList.add('is-active');
    if (elapsed >= App.voyage.dur) {
      App.ch.cityId = App.voyage.to; App.voyage = null;
      const bonus = 1400 + Math.floor(Math.random() * 900);
      App.ch.gold += bonus; App.ch.creditXp += 35;
      App.selectedCityId = App.ch.cityId;
      field.placeAtCity(App.ch.cityId);
      saveCh(); playSfx('coin'); toast(`${dest.name} 도착! 교역 정산 +${fmt(bonus)}냥`);
      updateHud(); pill.classList.remove('is-active');
    }
    if (App.screen === 'map') renderMap();
  }

  // ══════════════════════════════════════════════════════════
  //  BATTLE
  // ══════════════════════════════════════════════════════════
  function startBattle(packIdx) {
    if (!App.ch) return;
    const pack = D.monsterPacks[packIdx] || D.monsterPacks[0];
    App.lastOutcome = null;
    MSR_QUEST.hideTutorial();
    document.body.classList.remove('banner-open');
    $('battleBanner').classList.remove('is-open');
    engine.speed = 1; engine.auto = true; engine.orderMode = 'attack'; engine.aimSkill = null;
    engine.loadPack(packIdx);
    engine.running = true;
    // v0.6: 아이템 팝업·획득 로그 초기화
    const dp = $('dropPopup'); if (dp) { dp.classList.remove('is-show'); dp.setAttribute('aria-hidden', 'true'); }
    const bl = $('battleLogLine'); if (bl) { bl.textContent = ''; bl.classList.remove('is-show'); }
    goScreen('battle');
    engine.resize(); engine.snapCamera(); engine.emitState();
    playSfx('horn');
    toast(`${pack.name} · ${pack.foe} Lv.${pack.lv} — 전투 시작!`);
  }

  function handleBattleOutcome(res, packIdx) {
    const ch = App.ch; const pack = D.monsterPacks[packIdx] || D.monsterPacks[0];
    App.lastOutcome = res;
    ch.packIdx = packIdx;
    const banner = $('battleBanner'), seal = $('bannerSeal'), title = $('bannerTitle'), desc = $('bannerDesc'), rew = $('bannerRewards');
    const sealImg = $('bannerSealImg'), sealText = seal.querySelector('.banner-seal-text');
    const btnRetry = $('btnRetry'), btnHunt = $('btnContinueHunt'), btnTown = $('btnReturnTown');
    ch.stats.battles = (ch.stats.battles || 0) + 1;
    banner.classList.add('is-open');
    document.body.classList.add('banner-open');
    if (res === 'win') {
      ch.stats.wins = (ch.stats.wins || 0) + 1;
      const gained = {}; let junkCount = 0;
      pack.junk.forEach(j => {
        const q = j.qty + (Math.random() < 0.35 ? 1 : 0);
        ch.junk[j.id] = (ch.junk[j.id] || 0) + q;
        gained[j.id] = q; junkCount += q;
      });
      ch.gold += pack.reward; ch.creditXp += pack.credit;
      ch.stats.earned = (ch.stats.earned || 0) + pack.reward;
      const ups = gainXp(pack.xp);
      saveCh(); updateHud();
      if (sealText) sealText.textContent = '勝'; seal.classList.remove('is-lose'); if (sealImg) sealImg.src = 'assets/ui/stamp_win.png';
      title.textContent = `${pack.name} 승리`;
      const junkText = Object.keys(gained).map(id => `${(D.junkItems.find(x => x.id === id) || { name: id }).name}×${gained[id]}`).join(', ');
      desc.textContent = `${pack.foe}을 물리쳤습니다. 상재 잡템(${junkText})과 냥·신용도·경험치를 획득했습니다.`;
      const chips = [
        `<span class="reward-chip is-gold">냥 +${fmt(pack.reward)}</span>`,
        `<span class="reward-chip is-credit">신용도 +${pack.credit}</span>`,
        `<span class="reward-chip is-credit">경험치 +${pack.xp}</span>`,
        `<span class="reward-chip">상재 잡템 ${junkCount}개</span>`
      ];
      if (ups) chips.push(`<span class="reward-chip is-lv">레벨 업! Lv.${ch.level}</span>`);
      rew.innerHTML = chips.join('');
      btnRetry.style.display = 'none'; btnHunt.style.display = ''; btnTown.style.display = '';
      // v0.5: Q2 — 한양 남쪽 들판 무리 처치
      if (MSR_QUEST.onBattleWin(packIdx, pack.id)) afterQuestChange();
    } else {
      if (sealText) sealText.textContent = '敗'; seal.classList.add('is-lose'); if (sealImg) sealImg.src = 'assets/ui/stamp_lose.png';
      title.textContent = '부대 퇴각';
      desc.textContent = '산수술사의 기력 회복과 산승의 치유를 아껴 쓰고, 포격은 몰린 적에게 떨어뜨려 보세요. 대장간·주막에서 단련과 고용을 끝내고 다시 도전!';
      rew.innerHTML = '';
      btnRetry.style.display = ''; btnHunt.style.display = 'none'; btnTown.style.display = '';
      App.questAuto = null; updateGuides();
      saveCh();
    }
  }

  function updateBattleHud(snap) {
    if (!snap) return;
    $('waveTitle').textContent = snap.packTitle;
    $('waveCount').textContent = `적 ${snap.enemyAlive}/${snap.enemyTotal} · 아군 ${snap.allyAlive}/${snap.allyTotal}`;
    const speedBtn = $('btnSpeed');
    speedBtn.textContent = `${snap.speed}×`;
    speedBtn.classList.toggle('is-on', snap.speed === 2);
    $('btnAuto').classList.toggle('is-on', snap.auto);
    // v0.7: 부대 선택 단축(1 본캐·2 격수·3 지원·4 전체) + 예약 연사 토글 상태
    document.querySelectorAll('#squadQuick .sq-btn').forEach(b => {
      b.classList.toggle('is-on', b.dataset.squad === snap.squadGroup);
    });
    const rb = $('btnReserve');
    if (rb) {
      rb.classList.toggle('is-on', !!snap.reserve);
      rb.setAttribute('aria-pressed', snap.reserve ? 'true' : 'false');
    }
    const aimHint = $('skillAimHint');
    if (snap.aimSkill) {
      aimHint.textContent = snap.aimSkill === 'barrage' ? '포격을 떨어뜨릴 전장 위치를 탭하세요'
        : (snap.aimSkill === 'heal' ? '치유진을 펼칠 아군 위치를 탭하세요' : '기력 회복 장판을 펼칠 위치를 탭하세요');
      aimHint.classList.add('is-visible');
    } else aimHint.classList.remove('is-visible');

    document.querySelectorAll('.cmd-btn').forEach(b => b.classList.toggle('is-active', b.dataset.cmd === snap.orderMode));
    ['barrage', 'mpheal', 'heal', 'rally'].forEach(sk => {
      const btn = document.querySelector(`.skill-btn[data-skill="${sk}"]`);
      if (!btn) return;
      const cd = Math.ceil(snap.skillCd[sk] || 0);
      btn.classList.toggle('is-cooldown', cd > 0);
      btn.classList.toggle('is-aiming', snap.aimSkill === sk);
      btn.querySelector('.cd-overlay').textContent = cd > 0 ? `${cd}` : '';
    });

    const strip = $('squadStrip');
    if (strip.children.length !== snap.units.length) {
      strip.innerHTML = snap.units.map(u => `
        <button type="button" class="unit-slot" data-uid="${u.id}" aria-label="${esc(u.label)}">
          <span class="unit-pf"><img class="unit-pf-img" src="${window.MSR_ART.rolePortraitPath(u.role)}" alt=""><i class="unit-pf-frame"></i></span>
          <span class="unit-slot-name">${esc(u.label)}</span>
          <div class="mini-bars">
            <div class="bar-track"><div class="bar-fill-hp" style="width:100%"></div></div>
            <div class="bar-track mp"><div class="bar-fill-mp" style="width:100%"></div></div>
          </div>
        </button>`).join('');
    }
    snap.units.forEach((u, idx) => {
      const slot = strip.children[idx];
      if (!slot) return;
      slot.classList.toggle('is-selected', snap.selectedIds.includes(u.id));
      slot.classList.toggle('is-dead', u.hp <= 0);
      slot.querySelector('.bar-fill-hp').style.width = `${Math.max(0, (u.hp / u.maxHp) * 100)}%`;
      slot.querySelector('.bar-fill-mp').style.width = u.maxMp > 0 ? `${Math.max(0, (u.mp / u.maxMp) * 100)}%` : '0%';
    });

    // v0.6: 우상단 선택 유닛 미니 카드 (초상화 + HP/MP/공격력/방어력)
    const sel = snap.selected;
    if (sel) {
      $('ucName').textContent = sel.name + (sel.count > 1 ? ` 외 ${sel.count - 1}기` : '');
      $('ucCount').textContent = sel.count > 1 ? `${sel.count}기 선택` : '';
      $('ucPf').src = window.MSR_ART.rolePortraitPath(sel.role);
      $('ucHpBar').style.width = `${Math.max(0, (sel.hp / Math.max(1, sel.maxHp)) * 100)}%`;
      $('ucMpBar').style.width = sel.maxMp > 0 ? `${Math.max(0, (sel.mp / sel.maxMp) * 100)}%` : '0%';
      $('ucHp').textContent = `${fmt(sel.hp)} / ${fmt(sel.maxHp)}`;
      $('ucMp').textContent = sel.maxMp > 0 ? `${fmt(sel.mp)} / ${fmt(sel.maxMp)}` : '- ';
      $('ucAtk').textContent = String(sel.atk);
      $('ucDef').textContent = String(sel.def);
      $('unitCard').classList.toggle('is-dead', sel.hp <= 0);
    }
    if (App.screen === 'battle') updateCenterTitle();
  }

  // ══════════════════════════════════════════════════════════
  //  v0.6: 아이템 획득 알림 (상단 중앙 황동 프레임 팝업 + 좌상단 로그)
  // ══════════════════════════════════════════════════════════
  let dropTimer = null, battleLogTimer = null;
  function showDrop(d) {
    const pop = $('dropPopup'); if (!pop) return;
    $('dropPopupImg').src = itemIconPath(d.itemId);
    $('dropPopupName').textContent = d.name;
    pop.classList.remove('is-show'); void pop.offsetWidth; pop.classList.add('is-show');
    pop.setAttribute('aria-hidden', 'false');
    clearTimeout(dropTimer);
    dropTimer = setTimeout(() => { pop.classList.remove('is-show'); pop.setAttribute('aria-hidden', 'true'); }, 1800);
    const log = $('battleLogLine');
    if (log && App.ch) {
      log.textContent = `[${App.ch.nick}]님이 [${d.name}] ${d.qty || 1}개를 획득하였습니다`;
      log.classList.add('is-show');
      clearTimeout(battleLogTimer);
      battleLogTimer = setTimeout(() => log.classList.remove('is-show'), 5000);
    }
  }

  // ══════════════════════════════════════════════════════════
  //  v0.6: 가방 · 장비 모달
  // ══════════════════════════════════════════════════════════
  const SLOT_PLACEHOLDER = { helm: 'guard', weapon: 'attack', armor: 'defence', gloves: 'power', boots: 'move', trinket: 'merit' };
  function bagList(ch) {
    const out = [];
    Object.keys(ch.bag || {}).forEach(id => { if (ch.bag[id] > 0 && D.items[id]) out.push({ id, qty: ch.bag[id], kind: 'equip' }); });
    Object.keys(ch.inventory || {}).forEach(id => { if (ch.inventory[id] > 0) out.push({ id, qty: ch.inventory[id], kind: 'good' }); });
    Object.keys(ch.materials || {}).forEach(id => { if (ch.materials[id] > 0) out.push({ id, qty: ch.materials[id], kind: 'mat' }); });
    Object.keys(ch.junk || {}).forEach(id => { if (ch.junk[id] > 0) out.push({ id, qty: ch.junk[id], kind: 'junk' }); });
    return out;
  }
  function openGear() {
    if (!App.ch) return;
    App.gear.open = true;
    App.gear.sel = null;
    renderGear();
    $('gearModal').classList.add('is-open');
    $('gearModal').setAttribute('aria-hidden', 'false');
    playSfx('click');
  }
  function closeGear() {
    App.gear.open = false;
    const el = $('gearModal'); if (!el) return;
    el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true');
  }
  function renderGear() {
    const ch = App.ch; if (!ch) return;
    const def = charDefOf(ch);
    const tot = heroTotals(ch);
    $('gearPfImg').src = appearancePortrait(ch);
    $('gearName').textContent = ch.nick;
    $('gearLv').textContent = String(ch.level || 1);
    $('gearNation').textContent = `${def.nationName} · ${def.name}`;
    $('gearHpBar').style.width = '100%';
    $('gearMpBar').style.width = '100%';
    $('gearHpTxt').textContent = `HP ${fmt(tot.hp)} / ${fmt(tot.hp)}`;
    $('gearMpTxt').textContent = `MP ${fmt(tot.mp)} / ${fmt(tot.mp)}`;
    $('gearWeight').textContent = String(weightOf(ch));

    // 6 장비 슬롯 (투구·무기·갑옷·장갑·신발·장신구)
    $('gearSlots').innerHTML = D.itemSlots.map(sl => {
      const cur = ch.equip && ch.equip[sl.id] ? D.items[ch.equip[sl.id]] : null;
      const sel = cur && App.gear.sel === cur.id;
      return `
        <button type="button" class="gear-slot ${cur ? 'is-equipped' : ''} ${sel ? 'is-selected' : ''}" data-gearslot="${sl.id}" data-item="${cur ? cur.id : ''}" aria-label="${esc(sl.name)} 슬롯${cur ? ' — ' + esc(cur.name) : ' — 비어 있음'}">
          <span class="gs-ic"><img src="${cur ? cur.icon : 'assets/ui/' + SLOT_PLACEHOLDER[sl.id] + '.png'}" alt=""></span>
          <span class="gs-name">${esc(clamp(sl.name))}</span>
          <span class="gs-item">${cur ? esc(cur.name) : '비어 있음'}</span>
        </button>`;
    }).join('');

    // 가방 아이콘 그리드
    const items = bagList(ch);
    $('gearBag').innerHTML = items.length ? items.map(it => {
      const equipped = it.kind === 'equip' && ch.equip && Object.values(ch.equip).includes(it.id);
      return `
        <button type="button" class="gear-item ${equipped ? 'is-equipped' : ''} ${App.gear.sel === it.id ? 'is-selected' : ''}" data-item="${it.id}" data-kind="${it.kind}" aria-label="${esc(itemName(it))}">
          <span class="gi-ic"><img src="${itemIconPath(it.id)}" alt=""></span>
          <span class="gi-qty">${it.qty > 1 ? '×' + it.qty : ''}</span>
          ${equipped ? '<span class="gi-eq">장착중</span>' : ''}
        </button>`;
    }).join('') : '<div class="gear-tip-empty">가방이 비어 있습니다</div>';

    // 툴팁
    renderGearTip();
  }
  function clamp(s) { return s; }
  function itemName(it) {
    if (it.kind === 'equip') return D.items[it.id] ? D.items[it.id].name : it.id;
    if (it.kind === 'good') return goodName(it.id);
    if (it.kind === 'mat') return (D.materials[it.id] || {}).name || it.id;
    if (it.kind === 'junk') return (D.junkItems.find(j => j.id === it.id) || {}).name || it.id;
    return it.id;
  }
  function renderGearTip() {
    const tip = $('gearTip'); if (!tip) return;
    const ch = App.ch;
    const id = App.gear.sel;
    const eq = D.items[id];
    if (!id || !eq) {
      tip.innerHTML = '<div class="gear-tip-empty">가방의 아이템을 탭하면 공격력·방어력·요구 레벨·무게·특수효과를 볼 수 있습니다</div>';
      return;
    }
    const equippedSlot = Object.keys(ch.equip || {}).find(s => ch.equip[s] === id);
    tip.innerHTML = `
      <div class="gear-tip-main">
        <span class="gt-ic"><img src="${eq.icon}" alt=""></span>
        <div class="gt-info">
          <div class="gt-name">${esc(eq.name)} <span class="gt-trade">(${esc(eq.trade)})</span></div>
          <div class="gt-meta">전투력 ${eq.atk + eq.def + Math.floor((eq.hp || 0) / 5)} · 공격력 ${eq.atk} · 방어력 ${eq.def}${eq.hp ? ` · 생명력 +${eq.hp}` : ''}${eq.mp ? ` · 기력 +${eq.mp}` : ''}</div>
          <div class="gt-meta">요구 레벨 ${eq.reqLv || 1} · 무게 ${eq.weight || 0}근 · 슬롯 ${esc(eq.slotName)}</div>
          <div class="gt-special">${esc(eq.special || '')}</div>
          <div class="gt-desc">${esc(eq.desc || '')}</div>
        </div>
        <button type="button" class="${equippedSlot ? 'a-btn' : 'btn-jade'} gt-act" data-gearact="${equippedSlot ? 'unequip' : 'equip'}">${equippedSlot ? '해제' : '장착'}</button>
      </div>`;
  }
  function toggleEquip(id, equip) {
    const ch = App.ch; const it = D.items[id]; if (!ch || !it) return;
    ch.equip = ch.equip || {};
    if (equip) {
      ch.equip[it.slot] = id;
      toast(`${it.name}을(를) 장착했습니다 — ${it.special || it.slotName}`);
    } else {
      if (ch.equip[it.slot] === id) delete ch.equip[it.slot];
      toast(`${it.name}을(를) 해제했습니다`);
    }
    saveCh(); updateHud(); renderGear();
  }

  // ══════════════════════════════════════════════════════════
  //  v0.6: 하단 채팅 바 (일반 | 상단 | 파티)
  // ══════════════════════════════════════════════════════════
  function updateChatLine() {
    const line = $('whChatLine'); if (!line) return;
    const tab = App.chatTab || 'general';
    document.querySelectorAll('.wh-chat-tab').forEach(b => b.classList.toggle('is-active', b.dataset.chattab === tab));
    const arr = (D.chatLines && D.chatLines[tab]) || ['-'];
    const idx = (App.chatIdx[tab] || 0) % arr.length;
    line.textContent = arr[idx];
  }
  function tickChat() {
    if (!App.ch) return;
    App.chatIdx[App.chatTab] = ((App.chatIdx[App.chatTab] || 0) + 1);
    updateChatLine();
  }

  // ══════════════════════════════════════════════════════════
  //  EVENT BINDINGS
  // ══════════════════════════════════════════════════════════
  function bindEvents() {
    // ── 부팅 (v0.6: 타이틀+서버 통합 → 3슬롯 → 수묵화 생성)
    // 첫 터치·접속 버튼에서는 효과음을 재생하지 않는다(기본 무음) — [소리] 버튼으로만 소리를 켠다.
    $('serverList').addEventListener('click', (e) => {
      const b = e.target.closest('.ts-server'); if (!b || b.disabled) return;
      meta.server = b.dataset.srv; saveMeta(); renderServers(); updateTitlePill();
    });
    $('btnConnect').addEventListener('click', () => {
      if (!meta.server) { meta.server = 'hanyang'; saveMeta(); }
      goBoot('chars');
    });
    $('btnTitleFs').addEventListener('click', (e) => {
      e.stopPropagation();
      if (isFullscreen()) exitFullscreenSafe(); else requestFullscreenSafe();
      updateTitleFsBtn();
    });

    $('slotGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.cs-card'); if (!card) return;
      App.selSlot = Number(card.dataset.slot);
      renderSlots();
    });
    $('slotGrid').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.cs-card'); if (!card) return;
      e.preventDefault(); App.selSlot = Number(card.dataset.slot); renderSlots();
    });
    $('btnSlotCreate').addEventListener('click', () => {
      let slot = App.selSlot;
      if (slot < 0 || loadSlot(meta.server, slot)) {
        slot = -1;
        for (let i = 0; i < 3; i++) if (!loadSlot(meta.server, i)) { slot = i; break; }
      }
      if (slot < 0) { toast('3개 슬롯이 모두 찼습니다. 먼저 캐릭터를 삭제해 주세요.'); return; }
      openCreate(slot);
    });
    $('btnSlotDelete').addEventListener('click', () => {
      if (App.selSlot < 0 || !loadSlot(meta.server, App.selSlot)) { toast('삭제할 캐릭터 슬롯을 먼저 고르세요.'); return; }
      showSlotConfirm();
    });
    $('btnSlotConfirmNo').addEventListener('click', hideSlotConfirm);
    $('btnSlotConfirmYes').addEventListener('click', () => {
      const slot = App.selSlot;
      deleteSlot(meta.server, slot);
      if (meta.lastSlot === slot) { meta.lastSlot = null; saveMeta(); }
      App.deleteConfirm = -1;
      hideSlotConfirm();
      toast(`슬롯 ${slot + 1} 캐릭터를 삭제했습니다`);
      renderSlots();
    });
    $('btnSlotEnter').addEventListener('click', () => {
      if (App.selSlot < 0 || !loadSlot(meta.server, App.selSlot)) { toast('입장할 캐릭터 슬롯을 먼저 고르세요.'); return; }
      enterGame(App.selSlot);
    });
    $('btnSlotBack').addEventListener('click', () => { goBoot('title'); });

    // ── 수묵화 캐릭터 생성 화면
    $('createGrid').addEventListener('click', (e) => {
      const t = e.target.closest('.cc-tile'); if (!t) return;
      App.creatingCharId = t.dataset.char;
      renderCreateScreen();
    });
    $('statAlloc').addEventListener('click', (e) => {
      const b = e.target.closest('[data-stat]'); if (!b || b.disabled) return;
      const id = b.dataset.stat, d = Number(b.dataset.delta);
      if (d > 0 && App.creatingBonus <= 0) return;
      if (d < 0 && (App.creatingAlloc[id] || 0) <= 0) return;
      App.creatingAlloc[id] = (App.creatingAlloc[id] || 0) + d;
      App.creatingBonus -= d;
      renderCreateScreen();
    });
    $('btnCreateDesc').addEventListener('click', () => {
      const ex = $('createDescExtra'); if (!ex) return;
      ex.hidden = !ex.hidden;
    });
    $('btnCreateConfirm').addEventListener('click', confirmCreate);
    $('btnCreateBack').addEventListener('click', closeCreate);
    $('btnCreateBackTop').addEventListener('click', closeCreate);
    $('nickInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmCreate(); });
    $('nickInput').addEventListener('input', () => { $('createMsg').textContent = ''; });

    // ── 상단 HUD
    $('btnMute').addEventListener('click', () => {
      meta.muted = !meta.muted; saveMeta(); updateHud();
      if (!meta.muted) playSfx('click'); // 사용자가 직접 켠 순간에만 첫 소리
    });
    $('btnMenu').addEventListener('click', () => openSheet('menu'));
    $('btnFullscreen').addEventListener('click', () => { if (isFullscreen()) exitFullscreenSafe(); else requestFullscreenSafe(); playSfx('click'); });
    document.addEventListener('fullscreenchange', () => { updateFullscreenBtn(); updateTitleFsBtn(); });
    document.addEventListener('webkitfullscreenchange', () => { updateFullscreenBtn(); updateTitleFsBtn(); });

    // ── v0.6 클래식 하단 HUD 채팅 탭 + 퀵 아이콘
    $('whChatTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.wh-chat-tab'); if (!b) return;
      App.chatTab = b.dataset.chattab;
      updateChatLine();
      playSfx('click');
    });
    $('whQuick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-whact]'); if (!b || !App.ch) return;
      const act = b.dataset.whact;
      playSfx('click');
      if (act === 'bag') openGear();
      else if (act === 'quest') startQuestAuto();
      else if (act === 'map') MSR_BigMap.open(App.screen === 'field' ? 'field' : 'town');
      else if (act === 'merc') openSheet('inn');
      else if (act === 'menu') openSheet('menu');
    });

    // ── v0.6 가방·장비 모달
    $('gearClose').addEventListener('click', () => { playSfx('click'); closeGear(); });
    $('gearClose2').addEventListener('click', () => { playSfx('click'); closeGear(); });
    $('gearModal').addEventListener('click', (e) => {
      if (e.target === $('gearModal')) { closeGear(); return; }
      const act = e.target.closest('[data-gearact]');
      if (act) { toggleEquip(App.gear.sel, act.dataset.gearact === 'equip'); return; }
      const pick = e.target.closest('[data-item]');
      if (pick) {
        const id = pick.dataset.item;
        if (!id) { App.gear.sel = null; renderGear(); return; }
        App.gear.sel = id;
        renderGear();
      }
    });


    // ── 메인 퀘스트 추적 위젯(마을·오픈월드) 클릭 → 자동 이동
    document.querySelectorAll('[data-quest-widget]').forEach(el => {
      el.addEventListener('click', startQuestAuto);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startQuestAuto(); } });
    });
    $('qtClose').addEventListener('click', () => { playSfx('click'); MSR_QUEST.hideTutorial(); });

    // ── 미니맵 클릭 → 큰 지도 모달
    $('townMiniBtn').addEventListener('click', () => { MSR_BigMap.open('town'); });
    $('fieldMiniBtn').addEventListener('click', () => { MSR_BigMap.open('field'); });

    // ── 마을 퀵이동
    $('townQuickDock').addEventListener('click', (e) => {
      const b = e.target.closest('.quick-btn'); if (!b) return;
      onQuickSpot(b.dataset.spot);
    });

    // ── 시트
    $('sheetClose').addEventListener('click', () => { playSfx('click'); closeSheet(); });
    $('sheetBackdrop').addEventListener('click', () => closeSheet());
    $('sheetBody').addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]'); if (!el) return;
      const act = el.dataset.action;
      if (act === 'inntab') { App.sheet.innTab = el.dataset.tab; playSfx('click'); renderSheet(true); }
      else if (act === 'hire') { const m = D.mercenaries.find(x => x.id === el.dataset.hid); if (doHire(m) && App.sheet.kind === 'inn') renderSheet(true); }
      else if (act === 'promote') { doPromote(el.dataset.role); }
      else if (act === 'innnation') { App.sheet.innNation = el.dataset.nation; playSfx('click'); renderSheet(true); }
      else if (act === 'gjob') { App.sheet.gJob = el.dataset.job; playSfx('click'); renderSheet(true); }
      else if (act === 'gzone') {
        const z = D.gather.zones.find(x => x.id === el.dataset.zone);
        if (z && creditLevel() < z.lv) { toast(`신용 ${z.lv}급 ${creditName(z.lv)}부터 입장할 수 있습니다.`); return; }
        App.sheet.gZone = el.dataset.zone; playSfx('click'); renderSheet(true);
      }
      else if (act === 'gstart') startGather();
      else if (act === 'gclaim') claimGather(false);
      else if (act === 'gstop') claimGather(true);
      else if (act === 'to-chars') { playSfx('click'); exitToCharSelect(); }
      else if (act === 'menu-close') closeSheet();
    });

    // ── 오픈월드 지도
    $('btnFieldTown').addEventListener('click', () => {
      playSfx('click');
      fadeThrough(() => { goScreen('town'); town.enterFromGate(); toast('한양 마을로 돌아왔습니다'); }, 140);
    });
    $('btnZoomIn').addEventListener('click', () => { field.zoomBy(1); playSfx('click'); });
    $('btnZoomOut').addEventListener('click', () => { field.zoomBy(-1); playSfx('click'); });

    // ── 도시 거리
    $('btnCityBack').addEventListener('click', () => {
      playSfx('click');
      fadeThrough(() => {
        field.placeAtCity(App.viewCityId);
        goScreen('field');
        const z = $('fieldZoneName'); if (z) z.textContent = field.zoneLabel();
      }, 140);
    });
    $('cityBody').addEventListener('click', (e) => {
      if (e.target.closest('.quest-tracker')) { startQuestAuto(); return; }
      if (e.target.closest('#btnCityMarket')) { openExchange('goods', App.viewCityId); return; }
      if (e.target.closest('#btnCityTown')) { playSfx('click'); fadeThrough(() => { goScreen('town'); town.enterFromGate(); }, 140); return; }
      if (e.target.closest('#btnCityMap')) { playSfx('click'); fadeThrough(() => { goScreen('map'); }, 140); return; }
      const gg = e.target.closest('[data-city-good]');
      if (gg) { App.exSel.good = gg.dataset.cityGood; App.qty = 1; openExchange('goods', App.viewCityId); }
    });

    // ── 전투
    $('squadStrip').addEventListener('click', (e) => {
      const slot = e.target.closest('.unit-slot'); if (!slot) return;
      engine.selectUnit(slot.dataset.uid);
    });
    $('btnSpeed').addEventListener('click', () => { engine.speed = engine.speed === 1 ? 2 : 1; playSfx('click'); engine.emitState(); });
    $('btnAuto').addEventListener('click', () => { engine.auto = !engine.auto; playSfx('click'); toast(engine.auto ? '자동 교전을 켰어요.' : '수동 지휘 모드예요.'); engine.emitState(); });
    // v0.7: 부대 선택 단축 바 + 예약 연사 + 키보드 1~4
    const squadQuick = $('squadQuick');
    if (squadQuick) squadQuick.addEventListener('click', (e) => {
      const b = e.target.closest('.sq-btn'); if (!b) return;
      engine.selectGroup(b.dataset.squad);
    });
    const btnReserve = $('btnReserve');
    if (btnReserve) btnReserve.addEventListener('click', () => {
      engine.setReserve(!engine.reserve);
      toast(engine.reserve ? '예약 연사 켜짐 — 쿨이 돌 때마다 스킬을 이어서 쏩니다.' : '예약 연사 꺼짐.');
    });
    window.addEventListener('keydown', (e) => {
      if (App.screen !== 'battle' || !engine.active) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      const map = { '1': 'hero', '2': 'dps', '3': 'support', '4': 'all' };
      const g = map[e.key];
      if (g) { e.preventDefault(); engine.selectGroup(g); }
    });
    document.querySelectorAll('.cmd-btn').forEach(b => b.addEventListener('click', () => engine.setOrder(b.dataset.cmd)));
    document.querySelectorAll('.skill-btn').forEach(b => b.addEventListener('click', () => engine.triggerSkill(b.dataset.skill)));

    $('btnContinueHunt').addEventListener('click', () => {
      $('battleBanner').classList.remove('is-open');
      document.body.classList.remove('banner-open');
      playSfx('click');
      fadeThrough(() => {
        field.resumeAfterBattle(App.lastOutcome === 'win');
        goScreen('field');
        const z = $('fieldZoneName'); if (z) z.textContent = field.zoneLabel();
        toast('조우한 자리로 돌아왔습니다');
        if (App.questAuto) setTimeout(resumeQuestAuto, 180);
        setTimeout(() => MSR_QUEST.flushPending(), 220);
      }, 140);
    });
    $('btnReturnTown').addEventListener('click', () => {
      $('battleBanner').classList.remove('is-open');
      document.body.classList.remove('banner-open');
      playSfx('click');
      fadeThrough(() => {
        if (App.lastOutcome === 'win') field.resumeAfterBattle(true);
        App.ch.cityId = 'hanyang'; saveCh();
        goScreen('town'); town.enterFromGate(); toast('한양 마을로 복귀했습니다');
        setTimeout(() => MSR_QUEST.flushPending(), 220);
        if (App.questAuto) setTimeout(resumeQuestAuto, 240);
      }, 140);
    });
    $('btnRetry').addEventListener('click', () => {
      $('battleBanner').classList.remove('is-open');
      document.body.classList.remove('banner-open');
      playSfx('horn');
      engine.loadPack(engine.packIdx);
      engine.speed = 1; engine.running = true;
      engine.emitState();
    });

    // ── 교역 지도
    $('mapPins').addEventListener('click', (e) => {
      const btn = e.target.closest('.city-pin'); if (!btn) return;
      App.selectedCityId = btn.dataset.city; playSfx('click'); renderMap();
    });
    $('btnSailCity').addEventListener('click', () => { if (!App.ch) return; startVoyage(App.selectedCityId); });
    $('btnGoTownFromMap').addEventListener('click', () => { playSfx('click'); fadeThrough(() => { goScreen('town'); town.enterFromGate(); }, 120); });
    $('btnMapBack').addEventListener('click', () => { playSfx('click'); fadeThrough(() => { goScreen('town'); town.enterFromGate(); }, 120); });

    // ── 교역소
    $('exTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.ex-tab'); if (!b) return;
      App.exTab = b.dataset.extab; playSfx('click'); renderExchange();
    });
    $('exchangeWrap').addEventListener('click', onExchangeClick);
    $('btnExchangeBack').addEventListener('click', () => {
      playSfx('click');
      if (App.marketCityId !== 'hanyang') fadeThrough(() => { goScreen('city'); }, 120);
      else fadeThrough(() => { goScreen('town'); }, 120);
    });

    // 키보드 접근성: 빈 슬롯 카드 Enter — v0.6 카드 선택은 전역 위임으로 처리(중복 제거)
  }

  // ══════════════════════════════════════════════════════════
  //  v0.5: 퀘스트 · 큰 지도 모듈 연결
  // ══════════════════════════════════════════════════════════
  MSR_QUEST.init({
    getCh: () => App.ch,
    save: saveCh,
    hud: updateHud,
    toast,
    sfx: playSfx,
    portrait: () => (App.ch ? appearancePortrait(App.ch) : window.MSR_ART.portraitPath('hero_joseon')),
    isBlocked: () => App.screen === 'battle' || (App.screen === 'town' && App.sheet.kind != null),
    cityPrice
  });
  MSR_BigMap.init({
    field,
    sfx: playSfx,
    getCityId: () => (App.ch ? App.ch.cityId : 'hanyang'),
    getQuestTarget,
    onPick: handleMapPick
  });

  // ══════════════════════════════════════════════════════════
  //  BOOT / TIMERS
  // ══════════════════════════════════════════════════════════
  buildQuickDock();
  bindEvents();
  goBoot('title');
  updateFullscreenBtn();
  updateTitleFsBtn();
  town.start(); field.start(); engine.start();
  setInterval(tickMarket, 4500);
  setInterval(tickVoyage, 500);
  setInterval(tickGather, 1000);
  setInterval(tickChat, 6500);
  window.addEventListener('resize', () => {
    if (App.screen === 'town') town.resize();
    if (App.screen === 'field') field.resize();
    if (App.screen === 'battle') engine.resize();
  });

  // 테스트·디버그용 (읽기 전용 훅)
  window.MSR_APP = { App, town, field, engine, meta, quest: MSR_QUEST, bigmap: MSR_BigMap };
  window.MSR_App = App;
})();