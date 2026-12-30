// 『만상록(萬商錄)』 1차 기본틀 앱 컨트롤러
// 전투(2.5D RTS) · 세계 교역 지도 · 상단 교역소 연동 + localStorage 개별 키 저장

(function () {
  const D = window.MSR_DATA;

  // ── 안전 AudioContext 효과음 (iOS 구버전 보호)
  let audioCtx = null;
  function getAudio() {
    if (state.muted) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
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
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now); osc.stop(now + 0.065);
    } else if (type === 'bow') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now); osc.stop(now + 0.11);
    } else if (type === 'cannon') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.24);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now); osc.stop(now + 0.27);
    } else if (type === 'heal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now); osc.stop(now + 0.22);
    } else if (type === 'coin') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1180, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.start(now); osc.stop(now + 0.2);
    } else if (type === 'horn' || type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(330, now + 0.12);
      osc.frequency.setValueAtTime(440, now + 0.24);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now); osc.stop(now + 0.46);
    }
  }

  // ── 클래스별 순수 벡터 SVG 아이콘 (조선 톤 · 일본풍 모티프 0%)
  function unitSvg(role) {
    switch (role) {
      case 'hero':
        return `<svg viewBox="0 0 32 32" fill="none"><ellipse cx="16" cy="11" rx="11" ry="2.6" fill="#201914" stroke="#c5a66e" stroke-width="1"/><rect x="11.5" y="6" width="9" height="5.5" rx="1" fill="#201914" stroke="#c5a66e" stroke-width="1"/><circle cx="16" cy="15.5" r="4.5" fill="#ebd0aa"/><path d="M9 28c1-6 13-6 14 0" fill="#3a6289" stroke="#e8dcc4" stroke-width="1"/></svg>`;
      case 'spear':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M7 27L24 7" stroke="#d5c29c" stroke-width="2"/><polygon points="26,5 21,7 24,10" fill="#dce3e6"/><circle cx="15" cy="16" r="4.5" fill="#ebd0aa"/><path d="M8 28c1-5 13-5 14 0" fill="#354863"/></svg>`;
      case 'shield':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M16 5l9 4v7c0 6-4 9-9 11-5-2-9-5-9-11V9l9-4z" fill="#6b4d2e" stroke="#c5a66e" stroke-width="1.8"/><path d="M16 8v16" stroke="#c5a66e" stroke-width="1.2"/></svg>`;
      case 'archer':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M13 6c7 5 7 15 0 20" stroke="#c5a66e" stroke-width="2.4"/><line x1="13" y1="6" x2="13" y2="26" stroke="#e8dcc4" stroke-width="1"/><line x1="8" y1="16" x2="25" y2="16" stroke="#e8dcc4" stroke-width="1.6"/><polygon points="27,16 22,13.5 22,18.5" fill="#e8dcc4"/></svg>`;
      case 'cannon':
        return `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="13" width="18" height="7" rx="2" fill="#2c2a28" stroke="#c5a66e" stroke-width="1.2"/><circle cx="12" cy="22" r="5" fill="#5e4126" stroke="#c5a66e" stroke-width="1.4"/><circle cx="26" cy="14" r="3" fill="#e8a14a"/></svg>`;
      case 'monk':
        return `<svg viewBox="0 0 32 32" fill="none"><polygon points="16,5 6,13 26,13" fill="#f2ede1" stroke="#b8a586" stroke-width="1"/><circle cx="16" cy="17" r="4" fill="#ebd0aa"/><path d="M9 28c1-5 13-5 14 0" fill="#d49a3a"/></svg>`;
      case 'cavalry':
        return `<svg viewBox="0 0 32 32" fill="none"><line x1="9" y1="5" x2="9" y2="27" stroke="#c5a66e" stroke-width="1.8"/><path d="M9 6h14l-3 5 3 5H9z" fill="#9b3f32" stroke="#f0d7a2" stroke-width="1"/></svg>`;
      case 'cart':
        return `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="12" width="18" height="10" rx="2" fill="#8b6a43" stroke="#e8dcc4" stroke-width="1"/><circle cx="10" cy="23" r="4" fill="#4f3721" stroke="#c5a66e" stroke-width="1"/><circle cx="20" cy="23" r="4" fill="#4f3721" stroke="#c5a66e" stroke-width="1"/></svg>`;
      default:
        return `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="8" fill="#8c734b"/></svg>`;
    }
  }

  // ── 상태 로드 (localStorage 개별 키 읽기, 로드시 자동 덮어쓰기 금지)
  function readNum(k, fallback) {
    const v = localStorage.getItem(k);
    if (v === null) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function readJson(k, fallback) {
    const v = localStorage.getItem(k);
    if (!v) return fallback;
    try { return JSON.parse(v); } catch { return fallback; }
  }

  const state = {
    tab: 'battle',
    gold: readNum('ms_gold', 24850),
    creditXp: readNum('ms_credit_xp', 120),
    stageIdx: readNum('ms_stage', 0),
    cityId: localStorage.getItem('ms_city') || 'hanyang',
    selectedCityId: localStorage.getItem('ms_city') || 'hanyang',
    inventory: readJson('ms_inventory', { hongsam: 2, herbs: 5 }),
    avgCost: readJson('ms_avg_cost', { hongsam: 11800, herbs: 1400 }),
    upgrades: readJson('ms_upgrades', {}),
    hires: readJson('ms_hires', {}),
    muted: localStorage.getItem('ms_muted') === '1',
    exTab: 'goods',
    selectedGoodId: 'hongsam',
    range: '1h',
    qty: 1,
    voyage: null,
    prices: {},
    history: {}
  };

  function persist(key, value) {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  function creditLevel() {
    return 1 + Math.floor(state.creditXp / 200);
  }

  // ── 시세 초기화 및 4.5초 실시간 틱 시뮬레이션
  function initMarket() {
    D.goods.forEach(g => {
      const hist = [];
      let p = g.base * (0.94 + Math.random() * 0.12);
      for (let i = 0; i < 24; i++) {
        p = Math.max(g.base * 0.72, Math.min(g.base * 1.38, p * (1 + (Math.random() - 0.49) * g.vol * 0.65)));
        hist.push(Math.round(p / 10) * 10);
      }
      state.history[g.id] = hist;
      state.prices[g.id] = hist[hist.length - 1];
    });
  }

  function tickMarket() {
    D.goods.forEach(g => {
      const prev = state.prices[g.id];
      const drift = (g.base - prev) * 0.08;
      const shock = (Math.random() - 0.495) * g.base * g.vol * 0.7;
      const next = Math.max(Math.round(g.base * 0.7), Math.min(Math.round(g.base * 1.42), Math.round((prev + drift + shock) / 10) * 10));
      state.prices[g.id] = next;
      state.history[g.id].push(next);
      if (state.history[g.id].length > 28) state.history[g.id].shift();
    });
    if (state.tab === 'exchange') {
      renderExchange();
    }
  }

  // ── 토스트
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-open'), 2100);
  }

  // ── 공통 상단 HUD 업데이트
  function updateTopHud() {
    document.getElementById('hudGold').textContent = `${state.gold.toLocaleString()}냥`;
    document.getElementById('hudCredit').textContent = `신용 ${creditLevel()}급`;
    const curCity = D.cities.find(c => c.id === state.cityId) || D.cities[0];
    const st = D.stages[state.stageIdx] || D.stages[0];
    document.getElementById('hudCenterTitle').textContent = `${curCity.name} · ${st.title}`;
    const muteBtn = document.getElementById('btnMute');
    muteBtn.textContent = state.muted ? '음소거' : '소리';
    muteBtn.classList.toggle('is-active', !state.muted);
  }

  // ── 탭 전환
  function switchTab(tab) {
    state.tab = tab;
    playSfx('click');
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('is-active', s.dataset.screen === tab));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('is-active', b.dataset.tab === tab));
    if (tab === 'battle') {
      engine.resize();
      engine.running = true;
    } else {
      engine.running = false;
    }
    if (tab === 'map') renderMap();
    if (tab === 'exchange') renderExchange();
    updateTopHud();
  }

  // ── 전투 엔진 연결
  const engine = new window.MSR_BattleEngine(
    document.getElementById('battleCanvas'),
    document.getElementById('minimapCanvas'),
    {
      sfx: playSfx,
      toast,
      getUpgrades: () => state.upgrades,
      onOutcome: (res, stIdx) => {
        const st = D.stages[stIdx];
        const banner = document.getElementById('battleBanner');
        const seal = document.getElementById('bannerSeal');
        const title = document.getElementById('bannerTitle');
        const desc = document.getElementById('bannerDesc');
        const nextBtn = document.getElementById('btnNextStage');
        banner.classList.add('is-open');

        if (res === 'win') {
          state.gold += st.reward;
          state.creditXp += 60;
          persist('ms_gold', String(state.gold));
          persist('ms_credit_xp', String(state.creditXp));
          updateTopHud();
          seal.textContent = '勝';
          seal.classList.remove('is-lose');
          title.textContent = `${st.title} 승리`;
          desc.textContent = `전리품 ${st.reward.toLocaleString()}냥과 신용도 +60을 얻었습니다. 교역소에서 시세 차익을 노려 보세요.`;
          nextBtn.style.display = stIdx < D.stages.length - 1 ? 'inline-block' : 'none';
          nextBtn.textContent = stIdx < D.stages.length - 1 ? '다음 막 출정' : '처음부터';
        } else {
          seal.textContent = '敗';
          seal.classList.add('is-lose');
          title.textContent = '부대 퇴각';
          desc.textContent = '장비를 단련하거나 방진·치유진을 먼저 전개해 다시 도전해 보세요.';
          nextBtn.style.display = 'none';
        }
      },
      onState: (snap) => {
        document.getElementById('waveTitle').textContent = snap.stageTitle;
        document.getElementById('waveCount').textContent = `적 ${snap.enemyAlive}/${snap.enemyTotal} · 아군 ${snap.allyAlive}/${snap.allyTotal}`;

        const speedBtn = document.getElementById('btnSpeed');
        speedBtn.textContent = `${snap.speed}×`;
        speedBtn.classList.toggle('is-on', snap.speed === 2);

        const autoBtn = document.getElementById('btnAuto');
        autoBtn.classList.toggle('is-on', snap.auto);

        const aimHint = document.getElementById('skillAimHint');
        if (snap.aimSkill) {
          aimHint.textContent = snap.aimSkill === 'barrage'
            ? '포격을 떨어뜨릴 전장 위치를 탭하세요'
            : '치유진을 펼칠 아군 위치를 탭하세요';
          aimHint.classList.add('is-visible');
        } else {
          aimHint.classList.remove('is-visible');
        }

        // Order active highlights
        document.querySelectorAll('.cmd-btn').forEach(b => {
          b.classList.toggle('is-active', b.dataset.cmd === snap.orderMode);
        });

        // Skills cooldown
        ['barrage', 'rally', 'heal', 'guard'].forEach(sk => {
          const btn = document.querySelector(`.skill-btn[data-skill="${sk}"]`);
          const cd = Math.ceil(snap.skillCd[sk] || 0);
          btn.classList.toggle('is-cooldown', cd > 0);
          btn.classList.toggle('is-aiming', snap.aimSkill === sk);
          btn.querySelector('.cd-overlay').textContent = cd > 0 ? `${cd}` : '';
        });

        // Squad strip
        const strip = document.getElementById('squadStrip');
        if (strip.children.length !== snap.units.length) {
          strip.innerHTML = snap.units.map(u => `
            <button type="button" class="unit-slot" data-uid="${u.id}" aria-label="${u.label}">
              <div class="unit-slot-icon">${unitSvg(u.role)}</div>
              <span class="unit-slot-name">${u.label}</span>
              <div class="mini-bars">
                <div class="bar-track"><div class="bar-fill-hp" style="width:100%"></div></div>
                <div class="bar-track"><div class="bar-fill-mp" style="width:100%"></div></div>
              </div>
            </button>`).join('');
          strip.querySelectorAll('.unit-slot').forEach(btn => {
            btn.addEventListener('click', () => engine.selectUnit(btn.dataset.uid));
          });
        }

        snap.units.forEach((u, idx) => {
          const slot = strip.children[idx];
          if (!slot) return;
          slot.classList.toggle('is-selected', snap.selectedIds.includes(u.id));
          slot.classList.toggle('is-dead', u.hp <= 0);
          slot.querySelector('.bar-fill-hp').style.width = `${Math.max(0, (u.hp / u.maxHp) * 100)}%`;
          slot.querySelector('.bar-fill-mp').style.width = u.maxMp > 0 ? `${Math.max(0, (u.mp / u.maxMp) * 100)}%` : '0%';
        });
      }
    }
  );

  // ── 세계 교역 지도 렌더링
  function renderMap() {
    const svg = document.getElementById('mapSvg');
    const pinsLayer = document.getElementById('mapPins');
    const regLayer = document.getElementById('mapRegions');

    // Dotted routes
    svg.innerHTML = D.routes.map(([aId, bId]) => {
      const a = D.cities.find(c => c.id === aId);
      const b = D.cities.find(c => c.id === bId);
      return `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="#4c351e" stroke-width="2" stroke-dasharray="5 5" opacity="0.72"/>`;
    }).join('');

    if (state.voyage) {
      const v = state.voyage;
      const from = D.cities.find(c => c.id === v.from);
      const to = D.cities.find(c => c.id === v.to);
      const p = Math.min(1, (Date.now() - v.start) / (v.dur * 1000));
      const x = from.x + (to.x - from.x) * p;
      const y = from.y + (to.y - from.y) * p;
      svg.innerHTML += `<circle cx="${x}%" cy="${y}%" r="6" fill="#9b3f32" stroke="#f6ebd5" stroke-width="2"/>`;
    }

    regLayer.innerHTML = D.regions.map(r =>
      `<div class="map-region-label" style="left:${r.x}%;top:${r.y}%">${r.name}</div>`
    ).join('');

    pinsLayer.innerHTML = D.cities.map(c => {
      const isCur = c.id === state.cityId;
      const isSel = c.id === state.selectedCityId;
      return `
        <button type="button" class="city-pin ${isCur ? 'is-current' : ''} ${isSel ? 'is-selected' : ''}"
          style="left:${c.x}%;top:${c.y}%" data-city="${c.id}">
          <span class="city-dot"></span>
          <span class="city-name-tag">${c.name}</span>
        </button>`;
    }).join('');

    pinsLayer.querySelectorAll('.city-pin').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedCityId = btn.dataset.city;
        playSfx('click');
        renderMap();
      });
    });

    // Bottom sheet
    const sel = D.cities.find(c => c.id === state.selectedCityId) || D.cities[0];
    document.getElementById('mapCityName').textContent = `${sel.region} · ${sel.name}`;
    document.getElementById('mapCitySpec').textContent = sel.specialty;
    document.getElementById('mapCityMeta').textContent =
      `특산물: ${sel.specialty} (${sel.bonus}) · 이동 소요 약 ${sel.travelSec}초`;

    const goBtn = document.getElementById('btnSailCity');
    if (sel.id === state.cityId) {
      goBtn.textContent = '현재 주둔지 (교역소 열기)';
      goBtn.disabled = false;
    } else if (state.voyage) {
      goBtn.textContent = '상단 이동 중…';
      goBtn.disabled = true;
    } else {
      goBtn.textContent = `${sel.name}으로 상단 출항`;
      goBtn.disabled = false;
    }
  }

  function startVoyage(toCityId) {
    if (toCityId === state.cityId) {
      switchTab('exchange');
      return;
    }
    const target = D.cities.find(c => c.id === toCityId);
    if (!target || state.voyage) return;
    state.voyage = { from: state.cityId, to: toCityId, start: Date.now(), dur: target.travelSec };
    playSfx('horn');
    toast(`${target.name}으로 상단을 보냈어요! (${target.travelSec}초)`);
    renderMap();
  }

  function tickVoyage() {
    if (!state.voyage) {
      document.getElementById('voyagePill').classList.remove('is-active');
      return;
    }
    const elapsed = (Date.now() - state.voyage.start) / 1000;
    const left = Math.max(0, Math.ceil(state.voyage.dur - elapsed));
    const dest = D.cities.find(c => c.id === state.voyage.to);
    const pill = document.getElementById('voyagePill');
    pill.textContent = `${dest.name}행 상단 이동 중 · ${left}초 남음`;
    pill.classList.add('is-active');

    if (elapsed >= state.voyage.dur) {
      state.cityId = state.voyage.to;
      state.voyage = null;
      const bonus = 1400 + Math.floor(Math.random() * 900);
      state.gold += bonus;
      state.creditXp += 35;
      persist('ms_city', state.cityId);
      persist('ms_gold', String(state.gold));
      persist('ms_credit_xp', String(state.creditXp));
      playSfx('coin');
      toast(`${dest.name} 도착! 교역 정산 +${bonus.toLocaleString()}냥`);
      updateTopHud();
      pill.classList.remove('is-active');
    }
    if (state.tab === 'map') renderMap();
  }

  // ── 상단 교역소 렌더링
  function renderExchange() {
    document.querySelectorAll('.ex-tab').forEach(b => b.classList.toggle('is-active', b.dataset.extab === state.exTab));
    const grid = document.getElementById('goodsGrid');

    if (state.exTab === 'goods') {
      grid.innerHTML = D.goods.map(g => {
        const cur = state.prices[g.id];
        const prev = state.history[g.id][Math.max(0, state.history[g.id].length - 2)] || g.base;
        const pct = (((cur - g.base) / g.base) * 100).toFixed(1);
        const up = cur >= g.base;
        const qty = state.inventory[g.id] || 0;
        return `
          <button type="button" class="good-card ${g.id === state.selectedGoodId ? 'is-selected' : ''}" data-gid="${g.id}">
            <div class="good-top">
              <span class="good-name">${g.name}</span>
              ${qty > 0 ? `<span class="good-qty">×${qty}</span>` : ''}
            </div>
            <div class="good-price-row">
              <span>${cur.toLocaleString()}</span>
              <span class="${up ? 'delta-up' : 'delta-down'}">${up ? '▲' : '▼'}${Math.abs(pct)}%</span>
            </div>
          </button>`;
      }).join('');
      grid.querySelectorAll('.good-card').forEach(b => {
        b.addEventListener('click', () => {
          state.selectedGoodId = b.dataset.gid;
          state.qty = 1;
          playSfx('click');
          renderExchange();
        });
      });
    } else if (state.exTab === 'upgrades') {
      grid.innerHTML = D.upgrades.map(u => {
        const bought = !!state.upgrades[u.id];
        return `
          <button type="button" class="good-card ${bought ? 'is-selected' : ''}" data-upid="${u.id}">
            <div class="good-top">
              <span class="good-name">${u.name}</span>
              <span class="good-qty">${bought ? '완료' : u.tier}</span>
            </div>
            <div class="good-price-row">
              <span>${bought ? '적용 중' : `${u.cost.toLocaleString()}냥`}</span>
            </div>
            <span style="font-size:11px;color:#4e4033">${u.desc}</span>
          </button>`;
      }).join('');
      grid.querySelectorAll('[data-upid]').forEach(b => {
        b.addEventListener('click', () => {
          const u = D.upgrades.find(x => x.id === b.dataset.upid);
          if (state.upgrades[u.id]) return toast('이미 단련이 완료된 항목이에요.');
          if (state.gold < u.cost) return toast('보유 냥이 부족해요.');
          state.gold -= u.cost;
          state.upgrades[u.id] = true;
          persist('ms_gold', String(state.gold));
          persist('ms_upgrades', state.upgrades);
          playSfx('coin');
          toast(`${u.name} 완료! 다음 전투부터 적용돼요.`);
          updateTopHud();
          renderExchange();
        });
      });
    } else {
      grid.innerHTML = D.mercenaries.map(m => {
        const hired = !!state.hires[m.id];
        return `
          <button type="button" class="good-card ${hired ? 'is-selected' : ''}" data-hid="${m.id}">
            <div class="good-top">
              <span class="good-name">${m.name}</span>
              <span class="good-qty">${hired ? '합류' : m.tier}</span>
            </div>
            <div class="good-price-row">
              <span>${hired ? '상단 소속' : `${m.cost.toLocaleString()}냥`}</span>
            </div>
            <span style="font-size:11px;color:#4e4033">${m.desc}</span>
          </button>`;
      }).join('');
      grid.querySelectorAll('[data-hid]').forEach(b => {
        b.addEventListener('click', () => {
          const m = D.mercenaries.find(x => x.id === b.dataset.hid);
          if (state.hires[m.id]) return toast('이미 고용한 용병이에요.');
          if (state.gold < m.cost) return toast('보유 냥이 부족해요.');
          state.gold -= m.cost;
          state.hires[m.id] = true;
          persist('ms_gold', String(state.gold));
          persist('ms_hires', state.hires);
          playSfx('horn');
          toast(`${m.name} 합류! (본 제작에서 슬롯 확장 반영)`);
          updateTopHud();
          renderExchange();
        });
      });
    }

    // Selected Good Detail + SVG Chart
    const g = D.goods.find(x => x.id === state.selectedGoodId) || D.goods[0];
    const cur = state.prices[g.id];
    const diffPct = (((cur - g.base) / g.base) * 100).toFixed(1);
    const isUp = cur >= g.base;
    const owned = state.inventory[g.id] || 0;
    const avg = state.avgCost[g.id] || 0;

    document.getElementById('detailName').textContent = g.name;
    document.getElementById('detailOrigin').textContent = `${g.origin} · ${g.tier}`;
    document.getElementById('detailDesc').textContent = g.desc;
    document.getElementById('detailPrice').textContent = `${cur.toLocaleString()}냥`;
    const deltaEl = document.getElementById('detailDelta');
    deltaEl.textContent = `${isUp ? '+' : ''}${diffPct}% (${isUp ? '▲' : '▼'})`;
    deltaEl.className = isUp ? 'delta-up' : 'delta-down';
    document.getElementById('qtyVal').textContent = `×${state.qty}`;
    document.getElementById('detailOwned').textContent = `보유: ${owned}개`;
    document.getElementById('detailAvg').textContent = owned > 0 ? `평균 매입: ${avg.toLocaleString()}냥` : '보유 물량 없음';

    renderChart(g);
  }

  function renderChart(g) {
    const svg = document.getElementById('priceChart');
    const histAll = state.history[g.id] || [g.base];
    const sliceLen = state.range === '1h' ? 12 : (state.range === '24h' ? 20 : histAll.length);
    const pts = histAll.slice(-sliceLen);
    const W = 320, H = 150, padX = 12, padY = 18;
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
    const areaD = `${pathD} L${coords[coords.length - 1][0].toFixed(1)},${H - padY} L${coords[0][0].toFixed(1)},${H - padY} Z`;

    const gridLines = [0.25, 0.5, 0.75].map(r => {
      const y = padY + (H - padY * 2) * r;
      return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="#c6b390" stroke-dasharray="3 3"/>`;
    }).join('');

    const bars = coords.map((c, i) => {
      const prev = i > 0 ? coords[i - 1][2] : c[2];
      const up = c[2] >= prev;
      const bh = 8 + Math.abs(c[2] - prev) / span * 55;
      return `<rect x="${(c[0] - 2.5).toFixed(1)}" y="${(H - padY - Math.min(26, bh)).toFixed(1)}" width="5" height="${Math.min(26, bh).toFixed(1)}" fill="${up ? 'rgba(56,107,79,0.38)' : 'rgba(155,63,50,0.38)'}"/>`;
    }).join('');

    const last = coords[coords.length - 1];
    svg.innerHTML = `
      ${gridLines}
      ${bars}
      <path d="${areaD}" fill="${areaColor}"/>
      <path d="${pathD}" fill="none" stroke="${lineColor}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="${lineColor}" stroke="#f6ebd5" stroke-width="1.5"/>
      <text x="${W - padX}" y="13" text-anchor="end" font-size="11" font-weight="700" fill="#4e4033">고점 ${Math.round(max).toLocaleString()}냥</text>
      <text x="${padX}" y="${H - 4}" font-size="11" font-weight="600" fill="#4e4033">저점 ${Math.round(min).toLocaleString()}냥</text>
    `;
  }

  // ── UI 이벤트 연결
  document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  document.getElementById('btnMute').addEventListener('click', () => {
    state.muted = !state.muted;
    persist('ms_muted', state.muted ? '1' : '0');
    updateTopHud();
  });

  // Battle controls
  document.getElementById('btnSpeed').addEventListener('click', () => {
    engine.speed = engine.speed === 1 ? 2 : 1;
    engine.emitState();
  });
  document.getElementById('btnAuto').addEventListener('click', () => {
    engine.auto = !engine.auto;
    toast(engine.auto ? '자동 교전을 켰어요.' : '수동 지휘 모드예요.');
    engine.emitState();
  });
  document.getElementById('btnSelectAll').addEventListener('click', () => engine.selectUnit('all'));
  document.getElementById('btnRetry').addEventListener('click', () => {
    document.getElementById('battleBanner').classList.remove('is-open');
    engine.loadStage(engine.stageIdx);
  });
  document.getElementById('btnNextStage').addEventListener('click', () => {
    document.getElementById('battleBanner').classList.remove('is-open');
    const next = engine.stageIdx < D.stages.length - 1 ? engine.stageIdx + 1 : 0;
    state.stageIdx = next;
    persist('ms_stage', String(next));
    engine.loadStage(next);
    updateTopHud();
  });

  document.querySelectorAll('.cmd-btn').forEach(b => {
    b.addEventListener('click', () => engine.setOrder(b.dataset.cmd));
  });
  document.querySelectorAll('.skill-btn').forEach(b => {
    b.addEventListener('click', () => engine.triggerSkill(b.dataset.skill));
  });

  // Map
  document.getElementById('btnSailCity').addEventListener('click', () => startVoyage(state.selectedCityId));
  document.getElementById('btnGoBattleFromMap').addEventListener('click', () => switchTab('battle'));

  // Exchange
  document.querySelectorAll('.ex-tab').forEach(b => {
    b.addEventListener('click', () => {
      state.exTab = b.dataset.extab;
      playSfx('click');
      renderExchange();
    });
  });
  document.querySelectorAll('.range-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.range = b.dataset.range;
      document.querySelectorAll('.range-btn').forEach(x => x.classList.toggle('is-active', x === b));
      renderExchange();
    });
  });
  document.getElementById('btnQtyMinus').addEventListener('click', () => { state.qty = Math.max(1, state.qty - 1); renderExchange(); });
  document.getElementById('btnQtyPlus').addEventListener('click', () => { state.qty = Math.min(50, state.qty + 1); renderExchange(); });

  document.getElementById('btnBuy').addEventListener('click', () => {
    const g = D.goods.find(x => x.id === state.selectedGoodId);
    const price = state.prices[g.id];
    const total = price * state.qty;
    if (state.gold < total) return toast('보유 냥이 부족해요.');
    const prevQty = state.inventory[g.id] || 0;
    const prevAvg = state.avgCost[g.id] || 0;
    state.gold -= total;
    state.inventory[g.id] = prevQty + state.qty;
    state.avgCost[g.id] = Math.round(((prevQty * prevAvg) + total) / state.inventory[g.id]);
    state.creditXp += 10 * state.qty;
    persist('ms_gold', String(state.gold));
    persist('ms_inventory', state.inventory);
    persist('ms_avg_cost', state.avgCost);
    persist('ms_credit_xp', String(state.creditXp));
    playSfx('coin');
    toast(`${g.name} ${state.qty}개 매입 (-${total.toLocaleString()}냥)`);
    updateTopHud();
    renderExchange();
  });

  document.getElementById('btnSell').addEventListener('click', () => {
    const g = D.goods.find(x => x.id === state.selectedGoodId);
    const owned = state.inventory[g.id] || 0;
    if (owned < state.qty) return toast('보유 수량이 부족해요.');
    const price = state.prices[g.id];
    const total = price * state.qty;
    state.gold += total;
    state.inventory[g.id] = owned - state.qty;
    state.creditXp += 14 * state.qty;
    persist('ms_gold', String(state.gold));
    persist('ms_inventory', state.inventory);
    persist('ms_credit_xp', String(state.creditXp));
    playSfx('coin');
    toast(`${g.name} ${state.qty}개 매도 (+${total.toLocaleString()}냥)`);
    updateTopHud();
    renderExchange();
  });

  // ── 시작
  initMarket();
  updateTopHud();
  engine.loadStage(state.stageIdx);
  engine.start();
  setInterval(tickMarket, 4500);
  setInterval(tickVoyage, 500);
})();
