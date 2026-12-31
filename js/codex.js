/* 만상록 — 3단 도감 모달 (몬스터 / 용병·장수 / 장비) */
(function () {
  const U = MSR.util, $ = U.$;
  const D = MSR_DATA;
  const C = {
    tab: 'monster', sel: { monster: 0, merc: 0, equip: 0 }, open_: false,

    init() {
      document.querySelectorAll('.cx-tab').forEach((b) => {
        b.addEventListener('click', () => { U.Snd.click(); C.show(b.getAttribute('data-tab')); });
      });
      $('codexClose').addEventListener('click', () => { U.Snd.click(); C.close(); });
      $('codex').addEventListener('click', (e) => { if (e.target === $('codex')) C.close(); });
    },
    open(tab) {
      C.open_ = true; $('codex').classList.remove('hidden');
      C.show(tab || C.tab);
    },
    close() { C.open_ = false; $('codex').classList.add('hidden'); },
    show(tab) {
      C.tab = tab;
      document.querySelectorAll('.cx-tab').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
      C.renderList(); C.renderDetail();
    },
    items() {
      if (C.tab === 'monster') return Object.values(D.MONSTERS).map((m) => ({ id: m.id, name: m.name, sub: 'Lv.' + m.lv + (m.air ? ' · 공중' : ' · 지상'), img: 'assets/portraits/' + (m.portrait || m.sprite) + '.png', raw: m }));
      if (C.tab === 'merc') return D.MERCS.map((m) => ({ id: m.id, name: m.name, sub: m.nation + ' · ' + m.role, img: 'assets/portraits/' + m.pt + '.png', raw: m }));
      return D.EQUIPS.map((e, i) => ({ id: 'e' + i, name: e.name, sub: e.slot + ' · Lv.' + e.lv, em: e.slot === '무기' ? '刃' : e.slot === '방어구' ? '甲' : '玉', raw: e }));
    },
    renderList() {
      const list = $('cxList'); list.innerHTML = '';
      C.items().forEach((it, i) => {
        const el = U.el('div', 'cx-item' + (C.sel[C.tab] === i ? ' active' : ''));
        el.innerHTML = (it.img ? `<img src="${it.img}" alt="">` : `<div class="em">${it.em}</div>`) + `<span>${it.name}</span><span class="sub">${it.sub}</span>`;
        el.addEventListener('click', () => { U.Snd.click(); C.sel[C.tab] = i; C.renderList(); C.renderDetail(); });
        list.appendChild(el);
      });
    },
    renderDetail() {
      const det = $('cxDetail');
      const it = C.items()[C.sel[C.tab]];
      if (!it) { det.innerHTML = ''; return; }
      if (C.tab === 'monster') det.innerHTML = C.monsterHtml(it.raw);
      else if (C.tab === 'merc') det.innerHTML = C.mercHtml(it.raw);
      else det.innerHTML = C.equipHtml(it.raw);
    },
    monsterHtml(m) {
      const drops = m.drops.map((d) => `<div class="cx-drop"><span>${d[0]}</span><span>${d[1]}%</span></div>`).join('');
      return `
      <div class="cx-top">
        <img class="cx-portrait" src="assets/portraits/${m.portrait || m.sprite}.png" alt="">
        <div>
          <div class="cx-dtitle">${m.name}</div>
          <div class="cx-tags"><span>Lv.${m.lv}</span><span class="${m.air ? 't-air' : 't-ground'}">${m.air ? '공중' : '지상'}</span><span>${m.air ? '하늘 몬스터' : '들판 몬스터'}</span></div>
          <div class="cx-stats">
            <div>생명력 <b>${m.hp}</b></div><div>공격 <b>${m.atk}</b></div>
            <div>타격저항 <b>${m.resS}</b></div><div>마법저항 <b>${m.resM}</b></div>
            <div>공격 간격 <b>${m.atkTime}초</b></div><div>이동 속도 <b>${m.spd}</b></div>
          </div>
        </div>
      </div>
      <div class="cx-sec">저항</div>
      <div class="cx-res">타격 <div class="vbar"><i class="r" style="width:${Math.min(100, m.resS)}%"></i></div> ${m.resS} / 100</div>
      <div class="cx-res">마법 <div class="vbar"><i class="m" style="width:${Math.min(100, m.resM)}%"></i></div> ${m.resM} / 100</div>
      <div class="cx-sec">출현 위치</div>
      <div class="cx-desc">${m.spawn}</div>
      <div class="cx-sec">드롭</div>
      ${drops}
      <div class="cx-sec">설명</div>
      <div class="cx-desc">${m.desc}</div>`;
    },
    mercHtml(m) {
      const tree = m.promote && m.promote.length ? `${m.name} → ${m.promote.join(' → ')}` : `${m.name} (최종 전직)`;
      return `
      <div class="cx-top">
        <img class="cx-portrait" src="assets/portraits/${m.pt}.png" alt="">
        <div>
          <div class="cx-dtitle">${m.name}</div>
          <div class="cx-tags"><span>${m.nation}</span><span>${m.kind}</span><span>${m.role} 계열</span><span>주력 ${m.stat}</span></div>
          <div class="cx-stats">
            <div>기준 레벨 <b>Lv.${m.lv}</b></div><div>계열 <b>${m.role}</b></div>
            <div>주력 스탯 <b>${m.stat}</b></div><div>전직 <b>${m.promote.length ? m.promote.join(', ') : '없음'}</b></div>
            <div>고유 스킬 <b>${m.skill}</b></div>
          </div>
          <div class="cx-desc">${m.states}</div>
        </div>
      </div>
      <div class="cx-sec">전직 트리</div>
      <div class="cx-desc">${tree}</div>
      <div class="cx-sec">고유 스킬 — ${m.skill}</div>
      <div class="cx-desc">${m.skillDesc}</div>
      <div class="cx-sec">설명</div>
      <div class="cx-desc">${m.desc}</div>`;
    },
    equipHtml(e) {
      const em = e.slot === '무기' ? '刃' : e.slot === '방어구' ? '甲' : '玉';
      return `
      <div class="cx-top">
        <div class="cx-portrait em" style="display:flex;align-items:center;justify-content:center;font-size:52px;color:#ffe0a0;background:radial-gradient(circle at 40% 30%, #6a4a28, #2a1c12);">${em}</div>
        <div>
          <div class="cx-dtitle">${e.name}</div>
          <div class="cx-tags"><span>${e.slot}</span><span>착용 Lv.${e.lv}</span><span>${e.kind} 계열</span></div>
          <div class="cx-stats"><div>착용 레벨 <b>Lv.${e.lv}</b></div><div>계열 <b>${e.kind}</b></div><div>효과 <b>${e.stats}</b></div></div>
        </div>
      </div>
      <div class="cx-sec">설명</div>
      <div class="cx-desc">${e.desc}</div>`;
    },
  };
  window.MSR.codex = C;
})();
