// 『만상록(萬商錄)』 v0.5 메인 퀘스트 Q1→Q5 · 단계별 튜토리얼 (quest.js)
// - 슬롯별 캐릭터(ch.quest)에 진행도를 저장하고, 메인퀘스트 추적 위젯/.quest-tracker과
//   튜토리얼 말풍선(#questTutorial, dialogue_box)을 갱신한다.
// - 실제 자동 이동(마을 A* · 오픈월드 도로 다익스트라)은 app.js가 target()을 받아 수행한다.

(function () {
  const $ = (id) => document.getElementById(id);

  const QUESTS = [
    {
      id: 'q1', code: 'Q1', title: '첫 발걸음', goal: '한양 광장에서 이동하기',
      reward: '500냥', rewardShort: '500냥',
      tut: { title: '이동 익히기', body: '왼쪽 아래 가상 조이스틱을 밀거나 바닥을 탭해 몇 걸음 걸어 보세요. 메인 퀘스트 카드를 탭하면 목표까지 자동으로 걸어갑니다.' }
    },
    {
      id: 'q2', code: 'Q2', title: '첫 전투 체험', goal: '한양 남쪽 들판의 늑대·들개 무리 처치',
      reward: '1,200냥 + 약재 주머니×2', rewardShort: '1,200냥 · 약재×2',
      tut: { title: '첫 전투 · 12인 RTS', body: '한양 남쪽 들판의 늑대·들개 무리를 처치하세요. 성문 밖으로 나가 무리를 탭하거나 부딪히면 12기 부대가 교전합니다. 스킬 4종(포격·기력 회복·치유·일제)과 AUTO를 활용하세요.' }
    },
    {
      id: 'q3', code: 'Q3', title: '거상의 첫 거래', goal: '개성에서 고려 홍삼 매입 → 한양·북경에서 매도',
      reward: '3,000냥 + 신용 경험치', rewardShort: '3,000냥 · 신용',
      tut: { title: '교역 튜토리얼 — 특산 0.76× → 수요 1.34×', body: '개성의 특산 고려 홍삼은 0.76×로 싸게 매입해, 수요 도시 한양·북경에서 1.34×로 되팔면 시세 차익이 납니다. 장시에서 매입한 뒤 도시로 실어 가 매도하세요.' }
    },
    {
      id: 'q4', code: 'Q4', title: '상단 증원', goal: '주막에서 용병 1명 고용',
      reward: '5,000냥 + 훈련서×1', rewardShort: '5,000냥 · 훈련서×1',
      tut: { title: '용병 고용 튜토리얼', body: '주막의 [용병 고용] 탭에서 용병 1명을 고용해 상단을 증원하세요. 병과·속성·초상화를 확인한 뒤 [고용하기]를 누르면 됩니다.' }
    },
    {
      id: 'q5', code: 'Q5', title: '장수의 탄생', goal: '조선 3인방 중 1명을 장수로 전직',
      reward: '10,000냥 + 칭호 「신진 거상」', rewardShort: '10,000냥 · 칭호',
      tut: { title: '장수 전직 튜토리얼', body: '조선 3인방(장창병·각궁수·산수술사) 중 1명을 장수로 전직시키세요. 용병을 1명 이상 고용하면 전직이 열립니다. 주막의 [장수 전직] 탭에서 [전직하기]를 누르면 완료!' }
    }
  ];

  let ctx = null;
  let tutTimer = null;

  function init(c) { ctx = c; }
  function ch() { return ctx && ctx.getCh ? ctx.getCh() : null; }

  function ensure(c) {
    const q = c.quest || (c.quest = {});
    if (typeof q.stage !== 'number' || q.stage < 1) q.stage = 1;
    if (typeof q.walkPx !== 'number') q.walkPx = 0;
    q.q3Bought = q.q3Bought ? 1 : 0;
    q.q3Sold = q.q3Sold ? 1 : 0;
    if (!Array.isArray(q.completed)) q.completed = [];
    if (!Array.isArray(q.tutSeen)) q.tutSeen = [];
    if (typeof q.tutPending !== 'boolean') q.tutPending = false;
    return q;
  }

  function current(c) {
    if (!c) return null;
    const q = ensure(c);
    if (q.stage > QUESTS.length) return null;
    return QUESTS[q.stage - 1];
  }

  function progress(c) {
    const q = ensure(c);
    switch (q.stage) {
      case 1: return `${q.walkPx >= 70 ? 1 : 0}/1`;
      case 2: return `${q.completed.includes('q2') ? 1 : 0}/1`;
      case 3: return `매입 ${q.q3Bought ? 1 : 0}/1 · 매도 ${q.q3Sold ? 1 : 0}/1`;
      case 4: return `${q.completed.includes('q4') ? 1 : 0}/1`;
      case 5: return `${q.completed.includes('q5') ? 1 : 0}/1`;
      default: return '5/5';
    }
  }

  function widgetHtml(c) {
    const qs = ensure(c);
    const q = current(c);
    if (!q) {
      return `<div class="qt-top"><span class="qt-code is-done">完</span><span class="qt-kicker">메인 퀘스트 완료</span></div>` +
        `<div class="qt-title">칭호 「신진 거상」</div>` +
        `<div class="qt-goal">5개 메인 퀘스트를 모두 마쳤습니다</div>` +
        `<div class="qt-foot"><span class="qt-prog">5/5</span><span class="qt-rew">오픈월드 자유 여행</span></div>`;
    }
    return `<div class="qt-top"><span class="qt-code">${q.code}</span><span class="qt-kicker">메인 퀘스트</span><span class="qt-go">자동 이동 ▸</span></div>` +
      `<div class="qt-title">${q.title}</div>` +
      `<div class="qt-goal">${q.goal}</div>` +
      `<div class="qt-foot"><span class="qt-prog">${progress(c)}</span><span class="qt-rew">보상 ${q.rewardShort}</span></div>` +
      `<button type="button" class="qt-walk" data-quest-walk aria-label="수행원에게 이동 — 목표까지 자동으로 걸어갑니다"><span class="qt-walk-ic" aria-hidden="true">➤</span><span>수행원에게 이동</span></button>`;
  }

  function render() {
    const c = ch(); if (!c) return;
    const html = widgetHtml(c);
    document.querySelectorAll('.quest-tracker').forEach(el => { el.innerHTML = html; el.classList.toggle('is-done', !current(c)); });
  }

  // ── 튜토리얼 말풍선 (dialogue_box) ─────────────────────────────
  function showTutorial(def, kicker) {
    const el = $('questTutorial'); if (!el || !def) return;
    const k = $('qtKicker'), t = $('qtTitle'), b = $('qtBody'), pf = $('qtPortrait');
    if (k) k.textContent = kicker || '튜토리얼';
    if (t) t.textContent = def.title || '';
    if (b) b.textContent = def.body || '';
    if (pf && ctx && ctx.portrait) { try { pf.src = ctx.portrait(); } catch (e) { /* ignore */ } }
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    clearTimeout(tutTimer);
    tutTimer = setTimeout(() => hideTutorial(), 12000);
  }
  function hideTutorial() {
    const el = $('questTutorial'); if (!el) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    clearTimeout(tutTimer);
  }

  // 단계 진입 튜토리얼 1회 표시 (전투 중·주막 시트가 열려 있으면 닫힌 뒤로 미룬다)
  function maybeTutorial(force) {
    const c = ch(); if (!c) return;
    const qs = ensure(c);
    if (ctx.isBlocked && ctx.isBlocked()) { qs.tutPending = true; if (ctx.save) ctx.save(); return; }
    const q = current(c);
    if (!q) {
      if (force || !qs.tutSeen.includes('done')) {
        qs.tutPending = false;
        qs.tutSeen.push('done');
        ctx.save && ctx.save();
        showTutorial({ title: '신진 거상', body: '모든 메인 퀘스트를 마쳤습니다! 칭호 「신진 거상」을 얻었습니다. 이제 오픈월드 8도시와 8개 몬스터 무리에 자유롭게 도전해 보세요.' }, '메인 퀘스트 완료');
      }
      return;
    }
    if (force || !qs.tutSeen.includes(q.id)) {
      qs.tutPending = false;
      if (!qs.tutSeen.includes(q.id)) qs.tutSeen.push(q.id);
      ctx.save && ctx.save();
      showTutorial(q.tut, `${q.code} 튜토리얼`);
    }
  }

  // 미뤄 둔 튜토리얼 표시 (전투·시트가 닫힌 뒤 app.js가 호출)
  function flushPending() {
    const c = ch(); if (!c) return;
    const qs = ensure(c);
    if (!qs.tutPending) return;
    if (ctx.isBlocked && ctx.isBlocked()) return;
    qs.tutPending = false;
    if (ctx.save) ctx.save();
    maybeTutorial(true);
  }

  // ── 완료 처리 ───────────────────────────────────────────────────
  function complete(stage) {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage !== stage) return false;
    const q = QUESTS[stage - 1];
    if (stage === 1) { c.gold += 500; }
    else if (stage === 2) { c.gold += 1200; c.inventory.herbs = (c.inventory.herbs || 0) + 2; }
    else if (stage === 3) { c.gold += 3000; c.creditXp += 100; }
    else if (stage === 4) { c.gold += 5000; c.materials = c.materials || {}; c.materials.train_book = (c.materials.train_book || 0) + 1; }
    else if (stage === 5) { c.gold += 10000; c.title = '신진 거상'; }
    qs.completed.push(q.id);
    qs.stage = stage + 1;
    if (ctx.save) ctx.save();
    if (ctx.hud) ctx.hud();
    if (ctx.sfx) ctx.sfx('win');
    if (ctx.toast) ctx.toast(`${q.code} ${q.title} 완료! ${q.reward}`);
    render();
    maybeTutorial(true);
    return true;
  }

  // ── 진행 훅 ─────────────────────────────────────────────────────
  function onMove(dist) {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage !== 1) return false;
    qs.walkPx += dist;
    if (qs.walkPx >= 70) return complete(1);
    return false;
  }
  function onBattleWin(packIdx, packId) {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage === 2 && (packId === 'hanyang_plain' || packIdx === 0)) return complete(2);
    return false;
  }
  function onBuy(cityId, goodId, qty) {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage === 3 && !qs.q3Bought && cityId === 'gaeseong' && goodId === 'hongsam') {
      qs.q3Bought = 1;
      if (ctx.save) ctx.save();
      render();
      if (ctx.sfx) ctx.sfx('coin');
      if (ctx.toast) ctx.toast('고려 홍삼 매입 완료! 이제 한양 또는 북경에서 매도하세요 (+34%)');
      showTutorial({ title: '한 걸음 남았습니다', body: '매입한 고려 홍삼을 수요 도시 한양·북경에서 매도하세요. 메인 퀘스트 카드를 탭하면 매도할 도시까지 자동으로 이동합니다.' }, 'Q3 튜토리얼');
      return 'step';
    }
    return false;
  }
  function onSell(cityId, goodId, qty) {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage === 3 && qs.q3Bought && !qs.q3Sold && goodId === 'hongsam' && (cityId === 'hanyang' || cityId === 'bukgyeong')) {
      qs.q3Sold = 1;
      return complete(3);
    }
    return false;
  }
  function onHire() {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage === 4) return complete(4);
    return false;
  }
  function onPromote() {
    const c = ch(); if (!c) return false;
    const qs = ensure(c);
    if (qs.stage === 5) return complete(5);
    return false;
  }

  // ── 현재 목표 정보 (자동 이동 · 큰 지도 마커 공용) ─────────────
  function target(c) {
    const qs = ensure(c);
    const q = current(c);
    if (!q) return null;
    if (q.id === 'q1') {
      const D = window.MSR_DATA; const p = D.townPlaza || D.townStart;
      // 광장 안 다른 지점으로 걸어가게 해 '이동' 목표를 자연스럽게 채운다
      return { kind: 'town-point', x: p.x - 0.075, y: p.y + 0.03, label: '한양 중앙 광장' };
    }
    if (q.id === 'q2') {
      const idx = window.MSR_DATA.monsterPacks.findIndex(p => p.id === 'hanyang_plain');
      return { kind: 'field-pack', pack: idx < 0 ? 0 : idx, label: '한양 남쪽 들판' };
    }
    if (q.id === 'q3') {
      if (!qs.q3Bought) {
        return { kind: 'field-city', city: 'gaeseong', market: { good: 'hongsam', action: 'buy' }, label: '개성 장시 · 고려 홍삼 매입' };
      }
      let best = 'bukgyeong', bp = -1;
      ['hanyang', 'bukgyeong'].forEach(cid => { const p = ctx.cityPrice ? ctx.cityPrice(cid, 'hongsam') : 0; if (p > bp) { bp = p; best = cid; } });
      const city = window.MSR_DATA.cities.find(x => x.id === best);
      return { kind: 'field-city', city: best, market: { good: 'hongsam', action: 'sell' }, label: `${city ? city.name : best} 장시 · 고려 홍삼 매도` };
    }
    if (q.id === 'q4') return { kind: 'town-spot', spot: 'inn', tab: 'hire', label: '한양 주막 · 용병 고용' };
    if (q.id === 'q5') return { kind: 'town-spot', spot: 'inn', tab: 'promote', label: '한양 주막 · 장수 전직' };
    return null;
  }

  window.MSR_QUEST = {
    QUESTS, init, ensure, current, progress, render, showTutorial, hideTutorial, maybeTutorial, flushPending,
    onMove, onBattleWin, onBuy, onSell, onHire, onPromote, target
  };
})();
