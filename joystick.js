// 『만상록(萬商錄)』 v0.4 가상 조이스틱 · 키보드(WASD/방향키) 이동 (joystick.js)
// - 마을(town.js)·오픈월드(field.js) 공용. pointer 이벤트(터치+마우스)로 360° 벡터(-1..1)를 만든다.
// - 조이스틱을 움직이면 진행 중인 A* / 도로 경로를 끊고 그 방향으로 직접 걷는다(탭 이동은 그대로 동작).
// - 바깥 UI(Ahri-Studio medallion + wait_seal_normal + slot_ring_gold)는 style.css의 .joystick 규칙이 담당.

(function () {
  function create(el) {
    const knob = el.querySelector('.joy-knob');
    const state = { x: 0, y: 0, active: false, id: null, mag: 0 };
    let cx = 0, cy = 0, travel = 26;

    function measure() {
      const r = el.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      travel = Math.max(12, r.width * 0.3);
    }
    function apply(e) {
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > travel) { dx = dx / d * travel; dy = dy / d * travel; }
      const nx = dx / travel, ny = dy / travel;
      state.x = Math.abs(nx) < 0.14 ? 0 : nx;
      state.y = Math.abs(ny) < 0.14 ? 0 : ny;
      state.mag = Math.min(1, Math.hypot(state.x, state.y));
      if (knob) knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
    function reset() {
      state.x = 0; state.y = 0; state.active = false; state.id = null; state.mag = 0;
      el.classList.remove('is-active');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    }
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      measure();
      state.active = true; state.id = e.pointerId;
      el.classList.add('is-active');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      apply(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (!state.active || e.pointerId !== state.id) return;
      e.preventDefault(); e.stopPropagation();
      apply(e);
    });
    const end = (e) => {
      if (!state.active) return;
      if (e && e.pointerId != null && e.pointerId !== state.id) return;
      reset();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    // 컨텍스트 메뉴·스크롤 차단
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    measure();
    window.addEventListener('resize', measure);
    return state;
  }

  // 키보드 WASD / 방향키 → {x, y} (-1..1)
  function attachKeys() {
    const st = { x: 0, y: 0, set: {} };
    const MAP = { w: 'w', a: 'a', s: 's', d: 'd', arrowup: 'w', arrowleft: 'a', arrowdown: 's', arrowright: 'd' };
    function recalc() {
      const k = st.set;
      st.x = (k.d ? 1 : 0) - (k.a ? 1 : 0);
      st.y = (k.s ? 1 : 0) - (k.w ? 1 : 0);
    }
    window.addEventListener('keydown', (e) => {
      const tg = e.target && e.target.tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
      const m = MAP[String(e.key).toLowerCase()];
      if (!m) return;
      if (String(e.key).startsWith('Arrow')) e.preventDefault();
      st.set[m] = true; recalc();
    });
    window.addEventListener('keyup', (e) => {
      const m = MAP[String(e.key).toLowerCase()];
      if (!m) return;
      st.set[m] = false; recalc();
    });
    window.addEventListener('blur', () => { st.set = {}; recalc(); });
    return st;
  }

  window.MSR_Joystick = { create, attachKeys };
})();
