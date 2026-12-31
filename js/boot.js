/* 만상록 萬商錄 — 타이틀 → 서버 선택 → 3슬롯 캐릭터 선택 → 캐릭터 생성 → 들판(TownScene) 진입
   · Phaser 화면 위에 얹는 HTML 오버레이. 게임 씬(들판·전투)은 건드리지 않는다.
   · localStorage: 서버·슬롯별 분리 저장(ms_v02_<server>_slot<n>) + ms_v02_meta
   · 첫 터치 무음 규칙 유지: 여기서는 AudioContext를 절대 만들지 않는다. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n || 0).toLocaleString('ko-KR');
  const pad2 = (n) => (n < 10 ? '0' : '') + n;

  // ══════════════ 정적 데이터 ══════════════
  const SERVERS = [
    { id: 'hanyang', name: '한양', region: '조선', desc: '조선 거점 · 거상 오픈월드', status: '운영중', open: true },
    { id: 'bukgyeong', name: '북경', region: '명', desc: '대륙 교역 서버', status: '준비중', open: false },
    { id: 'osaka', name: '오사카', region: '일본', desc: '해상 교역 서버', status: '준비중', open: false },
    { id: 'goa', name: '고아', region: '인도', desc: '향신 교역 서버', status: '준비중', open: false },
  ];

  // 4개국 × 남/녀 = 8인 (초상화 선택 = 국적 + 외형)
  const CHARS = [
    { id: 'joseon_m', nation: 'joseon', nationName: '조선', sex: '남', name: '한양 상단주', portrait: 'hero_joseon', start: '한양',
      traits: ['상재 안목 — 상재 판매 보너스 +2%', '균형 성장 — 모든 능력치 고르게 성장'],
      desc: '거상의 길을 걷는 조선 상단의 주인공. 한양 장시에서 시작해 8도와 4개국을 누빕니다.' },
    { id: 'joseon_f', nation: 'joseon', nationName: '조선', sex: '여', name: '한복 상녀', portrait: 'hero_joseon_f', start: '한양',
      traits: ['눈썰미 — 신용 경험치 +5%', '민첩한 걸음 — 이동 속도 +4%'],
      desc: '장부와 셈에 밝은 조선의 여상. 한양 저잣거리에서 상단을 일으킵니다.' },
    { id: 'ming_m', nation: 'ming', nationName: '명', sex: '남', name: '대륙 대상주', portrait: 'hero_ming', start: '한양',
      traits: ['대상의 안목 — 교역품 매입 1% 할인', '화포 친화 — 포격 피해 +5%'],
      desc: '비단과 보이차를 싣고 대륙을 오가는 명의 대상. 북경 관문으로 이어지는 길을 압니다.' },
    { id: 'ming_f', nation: 'ming', nationName: '명', sex: '여', name: '비단 상녀', portrait: 'hero_ming_f', start: '한양',
      traits: ['비단 결 — 매도 수익 +1%', '인내심 — 최대 생명력 +4%'],
      desc: '명 황실에 비단을 납품하던 상가의 딸. 우아한 부채결로 거래를 풀어 갑니다.' },
    { id: 'japan_m', nation: 'japan', nationName: '일본', sex: '남', name: '해상 상단주', portrait: 'hero_japan', start: '한양',
      traits: ['해상 감각 — 부산항 바닷길에 밝음', '결단 — 공격력 +4%'],
      desc: '은괴와 명검을 싣고 항해하는 일본의 해상 상단. 오사카 포구로 이어지는 바닷길을 아우릅니다.' },
    { id: 'japan_f', nation: 'japan', nationName: '일본', sex: '여', name: '오사카 상녀', portrait: 'hero_japan_f', start: '한양',
      traits: ['주판 셈 — 교역품 매입 1% 할인', '재빠름 — 기력 회복 +5%'],
      desc: '작은 칠함 하나를 들고 조선과 오사카를 오가는 여상. 인정과 셈이 모두 빠릅니다.' },
    { id: 'india_m', nation: 'india', nationName: '인도', sex: '남', name: '향신 상단주', portrait: 'hero_india', start: '한양',
      traits: ['향신 지식 — 교역품 매도 수익 +1%', '강건함 — 최대 생명력 +5%'],
      desc: '계피 향신료를 실어 말라바를 오가는 고아의 상단. 남방 밀림의 길을 잘 압니다.' },
    { id: 'india_f', nation: 'india', nationName: '인도', sex: '여', name: '계피 상녀', portrait: 'hero_india_f', start: '한양',
      traits: ['향료 조제 — 기력 회복 +5%', '침착 — 방어력 +4%'],
      desc: '후추와 계피의 향을 알아보는 고아의 여상. 고요한 미소로 흥정을 마무리합니다.' },
  ];
  const NATIONS = {
    joseon: { name: '조선', seal: '朝' }, ming: { name: '명', seal: '明' },
    japan: { name: '일본', seal: '日' }, india: { name: '인도', seal: '印' },
  };
  const STAT_DEFS = [
    { id: 'str', name: '힘', desc: '공격력 +1.5/pt' },
    { id: 'agi', name: '민첩', desc: '방어력 +0.4/pt' },
    { id: 'vit', name: '생명', desc: '최대 HP +6/pt' },
    { id: 'int', name: '지력', desc: '최대 MP +3/pt' },
  ];
  const BONUS_TOTAL = 8;
  const CREDIT_NAMES = ['행상', '보부상', '객주', '거상', '도상', '포상', '상왕', '거부', '천하객주', '만상지왕'];

  // ══════════════ 저장소 ══════════════
  const META_KEY = 'ms_v02_meta';
  const slotKey = (srv, i) => `ms_v02_${srv}_slot${i}`;
  let meta = { server: 'hanyang', lastSlot: null };
  try { meta = Object.assign(meta, JSON.parse(localStorage.getItem(META_KEY) || '{}')); } catch (e) { /* ignore */ }
  if (!SERVERS.some((s) => s.id === meta.server && s.open)) meta.server = 'hanyang';
  function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ } }
  function loadSlot(srv, i) {
    try { const raw = localStorage.getItem(slotKey(srv, i)); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function saveSlot(srv, i, ch) { try { localStorage.setItem(slotKey(srv, i), JSON.stringify(ch)); return true; } catch (e) { return false; } }
  function deleteSlot(srv, i) { try { localStorage.removeItem(slotKey(srv, i)); } catch (e) { /* ignore */ } }

  function charDefOf(c) {
    if (!c) return CHARS[0];
    if (c.charId) { const d = CHARS.find((x) => x.id === c.charId); if (d) return d; }
    return CHARS.find((x) => x.nation === (c.nation || 'joseon')) || CHARS[0];
  }
  function portraitOf(c) { return 'assets/art/portraits/' + charDefOf(c).portrait + '.png'; }
  function creditLevel(c) { return Math.min(10, 1 + Math.floor(((c && c.creditXp) || 0) / 200)); }

  // ══════════════ 전체화면 (안전 가드) ══════════════
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function requestFullscreenSafe() {
    try {
      if (isFullscreen()) return;
      const el = document.documentElement;
      const fn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!fn) return;
      const r = fn.call(el);
      if (r && typeof r.catch === 'function') r.catch(() => { /* 브라우저가 거부해도 정상 진행 */ });
    } catch (e) { /* 미지원 브라우저 무시 */ }
  }
  function exitFullscreenSafe() {
    try {
      if (!isFullscreen()) return;
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      if (!fn) return;
      const r = fn.call(document);
      if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch (e) { /* ignore */ }
  }
  function toggleFullscreen() { if (isFullscreen()) exitFullscreenSafe(); else requestFullscreenSafe(); }
  function updateFsButtons() {
    const on = isFullscreen();
    const t = $('btnTitleFs');
    if (t) { t.textContent = on ? '창 모드' : '전체화면'; t.classList.toggle('is-on', on); }
    const h = $('btnFullscreen');
    if (h) { h.textContent = on ? '창 모드' : '전체화면'; h.setAttribute('aria-pressed', on ? 'true' : 'false'); h.classList.toggle('on', on); }
  }

  // ══════════════ 상태 ══════════════
  const Boot = {
    view: 'title', selSlot: -1, creatingSlot: -1, creatingCharId: 'joseon_m',
    creatingAlloc: { str: 2, agi: 2, vit: 2, int: 2 }, entered: false, slot: -1, char: null,
  };
  const bonusLeft = () => BONUS_TOTAL - STAT_DEFS.reduce((s, st) => s + (Boot.creatingAlloc[st.id] || 0), 0);

  // ══════════════ 화면 전환 ══════════════
  function show(view) {
    Boot.view = view;
    document.querySelectorAll('#bootLayer .boot-screen').forEach((s) => s.classList.toggle('is-active', s.dataset.boot === view));
    if (view === 'title') renderServers();
    else if (view === 'chars') { openChars(); }
    else if (view === 'create') renderCreate();
    updateFsButtons();
  }

  function openChars() {
    const srv = SERVERS.find((s) => s.id === meta.server) || SERVERS[0];
    $('charsServerName').textContent = srv.name + ' 서버';
    hideSlotConfirm();
    if (Boot.selSlot < 0 || Boot.selSlot > 2) Boot.selSlot = -1;
    if (Boot.selSlot < 0) {
      if (meta.lastSlot != null && loadSlot(meta.server, meta.lastSlot)) Boot.selSlot = meta.lastSlot;
      else {
        let firstEmpty = -1;
        for (let i = 0; i < 3; i++) if (!loadSlot(meta.server, i)) { firstEmpty = i; break; }
        Boot.selSlot = firstEmpty >= 0 ? firstEmpty : 0;
      }
    }
    renderSlots();
  }

  // ── 1. 타이틀 + 서버 목록 ──
  function renderServers() {
    const list = $('serverList'); if (!list) return;
    list.innerHTML = SERVERS.map((s, i) => `
      <button type="button" class="ts-server ${s.open ? '' : 'is-locked'} ${meta.server === s.id ? 'is-selected' : ''}" data-srv="${s.id}" ${s.open ? '' : 'disabled'} role="option" aria-selected="${meta.server === s.id ? 'true' : 'false'}">
        <span class="ts-server-num">${i + 1}</span>
        <span class="ts-server-name">${esc(s.name)}</span>
        <span class="ts-server-status ${s.open ? 'is-open' : 'is-soon'}">(${esc(s.status)})</span>
        ${s.open ? '<span class="ts-server-rec">추천</span>' : ''}
      </button>`).join('');
    const cur = SERVERS.find((s) => s.id === meta.server) || SERVERS[0];
    const foot = document.querySelector('#bootLayer .ts-foot');
    if (foot) foot.textContent = `© 만상록 · ${cur.name} 서버 (${cur.status}) · 조선·명·일본·인도 거상 오픈월드`;
  }

  // ── 2. 3슬롯 ──
  function renderSlots() {
    const grid = $('slotGrid'); if (!grid) return;
    let html = '', totalGold = 0, created = 0;
    for (let i = 0; i < 3; i++) {
      const c = loadSlot(meta.server, i);
      const sel = Boot.selSlot === i;
      if (c) {
        created++; totalGold += c.gold || 0;
        const cd = charDefOf(c);
        const nat = NATIONS[c.nation] || NATIONS[cd.nation] || NATIONS.joseon;
        const cl = creditLevel(c);
        html += `
          <div class="cs-card is-used ${sel ? 'is-selected' : ''}" data-slot="${i}" data-used="1" role="button" tabindex="0" aria-pressed="${sel}">
            <div class="cs-card-head"><span class="cs-card-num">${i + 1}번 슬롯</span>${meta.lastSlot === i ? '<span class="cs-card-recent">최근 접속</span>' : ''}</div>
            <div class="cs-pf"><img class="cs-pf-img" src="${portraitOf(c)}" alt=""><img class="cs-pf-frame" src="assets/ui/portrait_frame.png" alt=""></div>
            <div class="cs-rows">
              <div class="cs-row is-name"><span>상호</span><b>${esc(c.nick)}</b></div>
              <div class="cs-row"><span>레벨</span><b>LV. ${c.level || 1}</b></div>
              <div class="cs-row"><span>소지금</span><b>${fmt(c.gold || 0)}냥</b></div>
              <div class="cs-row"><span>신용등급</span><b>${cl}급 ${CREDIT_NAMES[cl - 1]}</b></div>
            </div>
            <div class="cs-card-foot">${nat.seal} ${esc(nat.name)} · ${esc(cd.name)}</div>
          </div>`;
      } else {
        html += `
          <div class="cs-card is-empty ${sel ? 'is-selected' : ''}" data-slot="${i}" data-used="0" role="button" tabindex="0" aria-pressed="${sel}">
            <div class="cs-card-head"><span class="cs-card-num">${i + 1}번 슬롯</span><span class="cs-card-recent">빈 슬롯</span></div>
            <div class="cs-pf is-empty"><span class="cs-pf-plus">＋</span></div>
            <div class="cs-rows is-empty"><div class="cs-empty-msg">눌러서 새 상단을<br>만들고 한양으로 시작하세요</div></div>
            <div class="cs-card-foot">캐릭터 생성으로 새 상단을 만듭니다</div>
          </div>`;
      }
    }
    grid.innerHTML = html;
    $('slotTotalGold').textContent = `${fmt(totalGold)}냥`;
    $('charsCount').textContent = `캐릭터 ${created} / 3`;
    const cur = Boot.selSlot >= 0 ? loadSlot(meta.server, Boot.selSlot) : null;
    $('btnSlotEnter').disabled = !cur;
    $('btnSlotDelete').disabled = !cur;
    $('btnSlotCreate').disabled = created >= 3;
  }

  function hideSlotConfirm() { const el = $('slotConfirm'); if (el) { el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true'); } }
  function showSlotConfirm() {
    const el = $('slotConfirm'); if (!el) return;
    const c = Boot.selSlot >= 0 ? loadSlot(meta.server, Boot.selSlot) : null;
    if (!c) return;
    $('slotConfirmTitle').textContent = '캐릭터 삭제';
    $('slotConfirmBody').textContent = `슬롯 ${Boot.selSlot + 1}의 「${c.nick}」 캐릭터를 정말 삭제할까요? 이 슬롯의 기록이 사라지며 되돌릴 수 없습니다.`;
    el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false');
  }

  // ── 3. 캐릭터 생성 ──
  function createCharDef() { return CHARS.find((x) => x.id === Boot.creatingCharId) || CHARS[0]; }
  function openCreate(slot) {
    Boot.creatingSlot = slot;
    Boot.creatingCharId = 'joseon_m';
    Boot.creatingAlloc = { str: 2, agi: 2, vit: 2, int: 2 };
    $('nickInput').value = '';
    $('createMsg').textContent = ''; $('createMsg').classList.remove('is-ok');
    $('createDescExtra').hidden = true;
    show('create');
  }
  function renderCreate() {
    const def = createCharDef();
    $('createGrid').innerHTML = CHARS.map((d) => `
      <button type="button" class="cc-tile ${Boot.creatingCharId === d.id ? 'is-selected' : ''}" data-char="${d.id}" aria-pressed="${Boot.creatingCharId === d.id}">
        <span class="cc-tile-pf"><img src="assets/art/portraits/${d.portrait}.png" alt="${esc(d.nationName)} ${esc(d.sex)} ${esc(d.name)}"></span>
        <span class="cc-tile-tag">${esc(d.nationName)} · ${esc(d.sex)}</span>
      </button>`).join('');
    $('createPfImg').src = 'assets/art/portraits/' + def.portrait + '.png';
    $('createName').textContent = def.name;
    $('createNation').textContent = `${def.nationName} · ${def.sex} · 시작 도시 ${def.start}`;
    $('createDesc').textContent = def.desc;
    $('createTraits').innerHTML = def.traits.map((t) => `<span class="cc-trait">${esc(t)}</span>`).join('');
    $('createDescExtra').innerHTML = `
      <b>「${esc(def.name)}」 상세</b><br>
      국적 ${esc(def.nationName)} · ${esc(def.sex)} · 시작 도시 <b>${esc(def.start)}</b><br>
      ${def.traits.map((t) => '· ' + esc(t)).join('<br>')}<br>
      <span class="cc-extra-note">힘·민첩·생명·지력에 보너스 8pt를 나눠 배분하면 새 상단의 기본 능력치가 됩니다.</span>`;
    $('createPickInfo').innerHTML = `선택한 상단: <b>${esc(def.nationName)} · ${esc(def.sex)} — ${esc(def.name)}</b>`;
    const left = bonusLeft();
    $('statAlloc').innerHTML = STAT_DEFS.map((st) => {
      const v = Boot.creatingAlloc[st.id] || 0;
      return `
        <div class="cc-stat">
          <span class="cc-stat-name">${st.name}<small>${st.desc}</small></span>
          <button type="button" class="cc-stat-btn" data-stat="${st.id}" data-delta="-1" ${v <= 0 ? 'disabled' : ''} aria-label="${st.name} 줄이기">−</button>
          <span class="cc-stat-val" data-statval="${st.id}">${5 + v}</span>
          <button type="button" class="cc-stat-btn" data-stat="${st.id}" data-delta="1" ${left <= 0 ? 'disabled' : ''} aria-label="${st.name} 늘리기">+</button>
        </div>`;
    }).join('');
    $('statBonusLeft').textContent = String(left);
  }
  function closeCreate() { show('chars'); }
  function confirmCreate() {
    const msg = $('createMsg');
    const nick = $('nickInput').value.trim();
    const setErr = (t) => { msg.classList.remove('is-ok'); msg.textContent = t; };
    if (!/^[가-힣A-Za-z0-9]{2,8}$/.test(nick)) { setErr('상호/닉네임은 한글·영문·숫자 2~8글자로 지어 주세요. (공백·기호 불가)'); return; }
    if (bonusLeft() !== 0) { setErr(`남은 보너스 포인트 ${bonusLeft()}pt를 모두 배분해 주세요.`); return; }
    for (let i = 0; i < 3; i++) {
      if (i === Boot.creatingSlot) continue;
      const other = loadSlot(meta.server, i);
      if (other && other.nick === nick) { setErr('이 서버의 다른 슬롯에 같은 이름이 이미 있습니다.'); return; }
    }
    const def = createCharDef();
    const ch = {
      v: 1, nick, charId: def.id, nation: def.nation, nationName: def.nationName, sex: def.sex,
      appearance: def.id, appearanceName: def.name, alloc: Object.assign({}, Boot.creatingAlloc),
      createdAt: Date.now(), lastPlayed: Date.now(), level: 1, gold: 0, creditXp: 0, server: meta.server,
    };
    const slot = Boot.creatingSlot;
    if (!saveSlot(meta.server, slot, ch)) { setErr('저장 공간이 부족해 캐릭터를 저장하지 못했습니다.'); return; }
    meta.lastSlot = slot; saveMeta();
    Boot.selSlot = slot;
    msg.classList.add('is-ok'); msg.textContent = '상단 생성 완료!';
    enterGame(slot);
  }

  // ══════════════ 입장 (들판으로) ══════════════
  function suspendTown(scene) {
    try { if (scene.input && scene.input.keyboard) { scene.input.keyboard.clearCaptures(); scene.input.keyboard.enabled = false; } } catch (e) { /* ignore */ }
    try { scene.scene.pause(); } catch (e) { /* ignore */ }
  }
  function resumeTown() {
    const t = MSR.town; if (!t) return;
    try { t.scene.resume(); } catch (e) { /* ignore */ }
    try {
      if (t.input && t.input.keyboard) {
        t.input.keyboard.enabled = true;
        t.input.keyboard.addCapture('W,A,S,D,UP,DOWN,LEFT,RIGHT,C');
      }
    } catch (e) { /* ignore */ }
  }

  function enterGame(i) {
    const c = loadSlot(meta.server, i);
    if (!c) return false;
    Boot.selSlot = i; Boot.slot = i; Boot.char = c;
    meta.lastSlot = i; saveMeta();
    const U = MSR.util;
    if (MSR.state) {
      MSR.state.heroName = c.nick || '상단주';
      MSR.state.heroLv = c.level || 1;
      MSR.state.charId = c.charId || 'joseon_m';
      MSR.state.appearance = c.appearance || c.charId || 'joseon_m';
    }
    const layer = $('bootLayer');
    if (layer) layer.classList.add('is-hidden');
    document.body.classList.remove('booting');
    Boot.entered = true;
    document.title = `만상록 萬商錄 — ${c.nick}의 한양 들판`;
    resumeTown();
    if (MSR.town && MSR.town.refreshHud) MSR.town.refreshHud();
    if (MSR.hud && MSR.hud.setBars && MSR.state) MSR.hud.setBars(MSR.state.hp, MSR.state.maxHp, MSR.state.mp, MSR.state.maxMp, MSR.state.heroName, MSR.state.heroLv, MSR.state.coins);
    if (U && U.toast) U.toast(`${c.nick} 님, 한양 성문 밖 들판에 입장했습니다`, 2400);
    return true;
  }
  function enterSlot(i) {
    if (i < 0 || i > 2) return false;
    if (!loadSlot(meta.server, i)) { openCreate(i); return false; }
    return enterGame(i);
  }

  // ══════════════ 이벤트 ══════════════
  function bind() {
    // 타이틀: 서버 선택
    $('serverList').addEventListener('click', (e) => {
      const b = e.target.closest('.ts-server'); if (!b || b.disabled) return;
      meta.server = b.dataset.srv; saveMeta(); Boot.selSlot = -1; renderServers();
    });
    // 타이틀: 게임 시작 — 첫 클릭에서 전체화면 자동 시도(실패해도 정상 진입), AudioContext는 만들지 않음
    $('btnConnect').addEventListener('click', () => { requestFullscreenSafe(); Boot.selSlot = -1; show('chars'); });
    $('btnTitleFs').addEventListener('click', () => { toggleFullscreen(); });
    // 3슬롯
    $('slotGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.cs-card'); if (!card) return;
      const i = Number(card.dataset.slot);
      if (card.dataset.used === '1') { Boot.selSlot = i; renderSlots(); }
      else { openCreate(i); }
    });
    $('slotGrid').addEventListener('dblclick', (e) => {
      const card = e.target.closest('.cs-card'); if (!card || card.dataset.used !== '1') return;
      enterSlot(Number(card.dataset.slot));
    });
    $('slotGrid').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.cs-card'); if (!card) return;
      e.preventDefault(); card.click();
    });
    $('btnSlotCreate').addEventListener('click', () => {
      let slot = Boot.selSlot;
      if (slot < 0 || loadSlot(meta.server, slot)) {
        slot = -1;
        for (let i = 0; i < 3; i++) if (!loadSlot(meta.server, i)) { slot = i; break; }
      }
      if (slot < 0) return;
      openCreate(slot);
    });
    $('btnSlotDelete').addEventListener('click', () => {
      if (Boot.selSlot < 0 || !loadSlot(meta.server, Boot.selSlot)) return;
      showSlotConfirm();
    });
    $('btnSlotConfirmNo').addEventListener('click', hideSlotConfirm);
    $('btnSlotConfirmYes').addEventListener('click', () => {
      const slot = Boot.selSlot;
      deleteSlot(meta.server, slot);
      if (meta.lastSlot === slot) { meta.lastSlot = null; saveMeta(); }
      hideSlotConfirm();
      Boot.selSlot = slot;
      renderSlots();
    });
    $('btnSlotEnter').addEventListener('click', () => { enterSlot(Boot.selSlot); });
    $('btnSlotBack').addEventListener('click', () => { Boot.selSlot = -1; show('title'); });
    // 캐릭터 생성
    $('createGrid').addEventListener('click', (e) => {
      const t = e.target.closest('.cc-tile'); if (!t) return;
      Boot.creatingCharId = t.dataset.char; renderCreate();
    });
    $('statAlloc').addEventListener('click', (e) => {
      const b = e.target.closest('.cc-stat-btn'); if (!b || b.disabled) return;
      const id = b.dataset.stat, d = Number(b.dataset.delta), v = Boot.creatingAlloc[id] || 0;
      if (d > 0 && bonusLeft() > 0) Boot.creatingAlloc[id] = v + 1;
      else if (d < 0 && v > 0) Boot.creatingAlloc[id] = v - 1;
      else return;
      renderCreate();
    });
    $('btnCreateDesc').addEventListener('click', () => { const ex = $('createDescExtra'); if (ex) ex.hidden = !ex.hidden; });
    $('btnCreateConfirm').addEventListener('click', confirmCreate);
    $('btnCreateBack').addEventListener('click', closeCreate);
    $('btnCreateBackTop').addEventListener('click', closeCreate);
    $('nickInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmCreate(); });
    $('nickInput').addEventListener('input', () => { $('createMsg').textContent = ''; $('createMsg').classList.remove('is-ok'); });
    // 전체화면 상태 동기화
    document.addEventListener('fullscreenchange', updateFsButtons);
    document.addEventListener('webkitfullscreenchange', updateFsButtons);
  }

  function init() {
    document.body.classList.add('booting');
    bind();
    show('title');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.MSR = window.MSR || {};
  MSR.boot = {
    state: Boot, SERVERS, CHARS, show, openCreate, enterGame, enterSlot, renderSlots, suspendTown, resumeTown,
    isFullscreen, requestFullscreenSafe, exitFullscreenSafe, toggleFullscreen, updateFsButtons,
    slotKey,
  };
})();
