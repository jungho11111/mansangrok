// 『만상록(萬商錄)』 v0.3 앱 컨트롤러 (app.js)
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
  const meta = (() => {
    try { return Object.assign({ server: null, lastSlot: null, muted: false }, JSON.parse(localStorage.getItem('ms_v02_meta')) || {}); }
    catch (e) { return { server: null, lastSlot: null, muted: false }; }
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
    switch (role) {
      case 'hero':
        return `<svg viewBox="0 0 32 32" fill="none"><ellipse cx="16" cy="11" rx="11" ry="2.6" fill="#201914" stroke="#c5a66e" stroke-width="1"/><rect x="11.5" y="6" width="9" height="5.5" rx="1" fill="#201914" stroke="#c5a66e" stroke-width="1"/><circle cx="16" cy="15.5" r="4.5" fill="#ebd0aa"/><path d="M9 28c1-6 13-6 14 0" fill="#3a6289" stroke="#e8dcc4" stroke-width="1"/></svg>`;
      case 'spear':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M7 27L24 7" stroke="#d5c29c" stroke-width="2"/><polygon points="26,5 21,7 24,10" fill="#dce3e6"/><circle cx="15" cy="16" r="4.5" fill="#ebd0aa"/><path d="M8 28c1-5 13-5 14 0" fill="#354863"/></svg>`;
      case 'shield':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M16 5l9 4v7c0 6-4 9-9 11-5-2-9-5-9-11V9l9-4z" fill="#6b4d2e" stroke="#c5a66e" stroke-width="1.8"/><path d="M16 8v16" stroke="#c5a66e" stroke-width="1.2"/></svg>`;
      case 'archer':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M13 6c7 5 7 15 0 20" stroke="#c5a66e" stroke-width="2.4"/><line x1="13" y1="6" x2="13" y2="26" stroke="#e8dcc4" stroke-width="1"/><line x1="8" y1="16" x2="25" y2="16" stroke="#e8dcc4" stroke-width="1.6"/><polygon points="27,16 22,13.5 22,18.5" fill="#e8dcc4"/></svg>`;
      case 'gunner':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M5 24L18 16" stroke="#96693c" stroke-width="3.4" stroke-linecap="round"/><path d="M15 17.6L27 11" stroke="#5b6167" stroke-width="2.4" stroke-linecap="round"/><circle cx="26.5" cy="11.2" r="2.4" fill="#f0a14a"/><rect x="17" y="13.4" width="3" height="4" fill="#c5a66e"/></svg>`;
      case 'cannon':
        return `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="13" width="18" height="7" rx="2" fill="#2c2a28" stroke="#c5a66e" stroke-width="1.2"/><circle cx="12" cy="22" r="5" fill="#5e4126" stroke="#c5a66e" stroke-width="1.4"/><circle cx="26" cy="14" r="3" fill="#e8a14a"/></svg>`;
      case 'monk':
        return `<svg viewBox="0 0 32 32" fill="none"><polygon points="16,5 6,13 26,13" fill="#f2ede1" stroke="#b8a586" stroke-width="1"/><circle cx="16" cy="17" r="4" fill="#ebd0aa"/><path d="M9 28c1-5 13-5 14 0" fill="#d49a3a"/></svg>`;
      case 'mpmonk':
        return `<svg viewBox="0 0 32 32" fill="none"><path d="M10 29L15 11" stroke="#4c6a78" stroke-width="2"/><circle cx="17.5" cy="8" r="4.2" fill="#7fe2ff" stroke="#1f78b4" stroke-width="1.4"/><path d="M11 10a6.5 6.5 0 0 1 11 0" stroke="#d9c48c" stroke-width="1.8"/><circle cx="21" cy="4.6" r="1.2" fill="#bdefff"/></svg>`;
      case 'cavalry':
        return `<svg viewBox="0 0 32 32" fill="none"><line x1="9" y1="5" x2="9" y2="27" stroke="#c5a66e" stroke-width="1.8"/><path d="M9 6h14l-3 5 3 5H9z" fill="#9b3f32" stroke="#f0d7a2" stroke-width="1"/></svg>`;
      case 'cart':
        return `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="12" width="18" height="10" rx="2" fill="#8b6a43" stroke="#e8dcc4" stroke-width="1"/><circle cx="10" cy="23" r="4" fill="#4f3721" stroke="#c5a66e" stroke-width="1"/><circle cx="20" cy="23" r="4" fill="#4f3721" stroke="#c5a66e" stroke-width="1"/></svg>`;
      default:
        return `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="8" fill="#8c734b"/></svg>`;
    }
  }

  function spotSvg(id) {
    switch (id) {
      case 'inn': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13L12 5l9 8"/><path d="M6 12v8h12v-8"/><path d="M10 20v-5h4v5"/></svg>`;
      case 'market': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16l-2 9H6z"/><path d="M8 10l2-5M16 10l-2-5"/><path d="M9 14h6"/></svg>`;
      case 'forge': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h12"/><path d="M6 19v-4h8v4"/><path d="M13 12l4-7 2 1-3 7"/></svg>`;
      case 'stall': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" stroke="none"/></svg>`;
      case 'post': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`;
      case 'gather': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/></svg>`;
      case 'gate': return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M8 20v-8a4 4 0 0 1 8 0v8"/><path d="M3 20h18"/></svg>`;
      default: return '';
    }
  }

  // ══════════════════════════════════════════════════════════
  //  교역품 아이콘 (24px 잉크+담채 SVG)
  // ══════════════════════════════════════════════════════════
  function goodIconSvg(id) {
    const K = '#2b1e13';
    const S = `fill="none" stroke="${K}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"`;
    switch (id) {
      case 'hongsam':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M12 8c-1.9 0-3.1-1.4-3.1-3.1C8.9 3.3 10.2 2.2 12 2.2s3.1 1.1 3.1 2.7C15.1 6.6 13.9 8 12 8z" fill="#c98a54"/><path d="M10.5 8.2c-.7 2.6-.3 4.6-1.5 6.7-.6 1.1-1.4 2-2.3 2.9M13.5 8.2c.3 2.4 1.1 4 1.2 6.2.1 1.4-.2 2.5-.5 3.4M12 8.3v8.6"/><path d="M12 5.4c1.5-1.9 3.1-2.6 4.9-2.3-.4 1.7-1.6 2.7-3.5 2.9M12 5.4C10.6 3.7 9.1 3.2 7.5 3.5c.3 1.5 1.4 2.3 3 2.5" fill="#4f7d58" stroke-width="1"/></svg>`;
      case 'sansam':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M12 9.4c-2 0-3.2-1.3-3.2-2.9C8.8 4.9 10.2 3.8 12 3.8s3.2 1.1 3.2 2.7c0 1.6-1.2 2.9-3.2 2.9z" fill="#ead7b0"/><path d="M10.7 9.6c-.8 2.4-.2 4.2-1.7 6.2-.8 1-1.8 1.8-2.6 2.8M13.3 9.6c.5 2.3 1.4 3.9 1.3 6-.1 1.5-.6 2.4-.9 3.3M12 9.7v8"/><circle cx="12" cy="2.4" r="1.1" fill="#9b3f32"/><path d="M12 6c1.4-1.5 2.8-2 4.6-1.8-.3 1.5-1.4 2.4-3.2 2.5M12 6c-1.3-1.3-2.6-1.7-4.1-1.5.3 1.3 1.3 2 2.8 2.2" fill="#4f7d58" stroke-width="1"/></svg>`;
      case 'silk':
        return `<svg viewBox="0 0 24 24" ${S}><rect x="3" y="6" width="18" height="5.4" rx="2.7" fill="#b9567a"/><path d="M7 6v5.4M12 6v5.4M17 6v5.4" stroke-width=".9"/><rect x="5" y="12.6" width="14" height="5.2" rx="2.6" fill="#d8b25a"/><path d="M9 12.6v5.2M14 12.6v5.2" stroke-width=".9"/><path d="M3.4 19.2c3-.9 5.4.8 8.6.1 2.5-.5 5 .4 8.6-.3" stroke="#7a2a3f"/></svg>`;
      case 'celadon':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M10 2.8h4l-.5 2.6c2.3 1 3.5 3 3.5 5.8 0 4.5-1.5 7.2-2.6 9H9.6c-1.1-1.8-2.6-4.5-2.6-9 0-2.8 1.2-4.8 3.5-5.8L10 2.8z" fill="#8fb8a4"/><path d="M7.4 12c1.6.9 7.6.9 9.2 0" stroke-width=".9"/><path d="M8.6 16.4c2 .7 4.8.7 6.8 0" stroke-width=".9"/></svg>`;
      case 'herbs':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M7 10.6c0-2 2.2-3.4 5-3.4s5 1.4 5 3.4c0 1.2-.7 1.9-.7 2.9 0 2.3 1 4.6.4 6.6-.5 1.4-2.3 1.9-4.7 1.9s-4.2-.5-4.7-1.9c-.6-2 .4-4.3.4-6.6 0-1-.7-1.7-.7-2.9z" fill="#c7a26a"/><path d="M8.4 10.4c2.4 1.2 4.8 1.2 7.2 0" stroke="#7a4b24"/><path d="M12 7.2c-.4-2 .4-3.4 2-4.4M11.8 5.6c-1.4-.6-2.4-.2-3.2.8" stroke="#4f7d58"/></svg>`;
      case 'jade':
        return `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="9.4" r="6.2" fill="#7fae8c"/><circle cx="12" cy="9.4" r="2.4" fill="#efe1c4"/><path d="M12 15.8v3.4" stroke="#9b3f32"/><path d="M10.6 19.2h2.8l1.4 2.6h-5.6z" fill="#9b3f32"/></svg>`;
      case 'sword':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M19.6 3.4l1 1c.6.6.6 1.5 0 2.1L9.8 17.3l-3.1-3.1L17.5 3.4c.6-.6 1.5-.6 2.1 0z" fill="#dfe3e4"/><path d="M5.6 13.2l5.2 5.2"/><path d="M6.6 15.4l-2.4 2.4M4.2 17.8l2.2 2.2" stroke="#8a5a2a"/><path d="M3.2 20.8c.6-1.4 1.4-2.4 2.4-3.2" stroke="#9b3f32" stroke-width="2.2"/></svg>`;
      case 'spice':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M5.4 18.6l7-12.4 3 1.8-7 12.4z" fill="#a5622f"/><path d="M10.2 19.4L17 7l2.8 1.6-6.8 12.4z" fill="#c07c3e"/><path d="M13.4 20.2l4.6-8.2 2.4 1.4-4.6 8.2z" fill="#8a4b22"/><path d="M7.8 9.2l2.8 1.8M12.2 9.4l2.6 1.6M15.6 11.6l2.2 1.4" stroke-width=".9"/></svg>`;
      case 'salt':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M3.4 19.6c2.2-4.2 5-7.4 8.6-7.4s6.4 3.2 8.6 7.4c-5.2 1.4-12 1.4-17.2 0z" fill="#f1ece0"/><path d="M9 13.4l1.6-2.2 1.4 2.6M13.6 12.8l1.8-2 1.2 2.8" stroke-width=".9"/><path d="M19 5.4v2.2M17.9 6.5h2.2M5.2 8.4v1.6M4.4 9.2h1.6" stroke="#8a7a5a" stroke-width=".9"/></svg>`;
      case 'iron':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M3.4 15.6l4-5.2h9.2l4 5.2-1.4 3.6H4.8z" fill="#6f747a"/><path d="M7.4 10.4l-1.4 5.2h12l-1.4-5.2" stroke-width=".9"/><path d="M9 10.4V8.2h6v2.2" fill="#8b9096"/></svg>`;
      case 'hanji':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M5 3.6h11l3 3v13.8H5z" fill="#efe3c8"/><path d="M16 3.6v3h3" stroke-width=".9"/><path d="M8 9h8M8 12h8M8 15h5" stroke-width=".9"/><path d="M18.6 14.6l-5.4 5.4-2.4.6.6-2.4 5.4-5.4z" fill="#5a3d24"/></svg>`;
      case 'tea':
        return `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="14" r="7.2" fill="#8a6a3c"/><circle cx="12" cy="14" r="4.4" fill="#a98550" stroke-width=".9"/><path d="M12 11.8v4.4M9.8 14h4.4" stroke-width=".9"/><path d="M9 5.4c-1 1.2.8 1.8-.2 3M12 4.6c-1 1.2.8 1.8-.2 3M15 5.4c-1 1.2.8 1.8-.2 3" stroke="#6e5a40"/></svg>`;
      case 'silver':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M3.4 13.4c2.6-2.6 4.8-3.8 8.6-3.8s6 .6 8.6 3.8c-1.4 2.6-4.4 4.4-8.6 4.4s-7.2-1.8-8.6-4.4z" fill="#cfd3d6"/><path d="M7.4 13.4c1.4-1 2.8-1.4 4.6-1.4s3.2.4 4.6 1.4" stroke-width=".9"/><path d="M8 6.2c2.6-1 5.4-1 8 0" stroke="#8a949a" stroke-width=".9"/></svg>`;
      case 'linen':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M4 8.4c2.6-1.6 13.4-1.6 16 0v10.2c-2.6 1.6-13.4 1.6-16 0z" fill="#e6dcc2"/><path d="M4 8.4l2.4 2.2h11.2L20 8.4M6.4 10.6v8.6M17.6 10.6v8.6" stroke-width=".9"/><circle cx="12" cy="4.6" r="2.2" fill="#f4efe2"/><path d="M9.8 4.6c1.4-1 3-1 4.4 0" stroke-width=".9"/></svg>`;
      case 'porcelain':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M9.6 3h4.8l-.8 2.4c2.2 1 3.4 3 3.4 5.9 0 4.4-1.4 7-2.4 9.2H9.4c-1-2.2-2.4-4.8-2.4-9.2 0-2.9 1.2-4.9 3.4-5.9L9.6 3z" fill="#f4efe4"/><path d="M8.2 9.8c2.2 1 5.4 1 7.6 0" stroke="#3a5f8a" stroke-width="1.1"/><path d="M8.6 12c2 1 4.8 1 6.8 0" stroke="#3a5f8a" stroke-width=".8"/></svg>`;
      case 'pearl':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M3.6 13.6c2.6-4.2 5.4-6 8.4-6s5.8 1.8 8.4 6c-1.6 3.6-4.6 5.8-8.4 5.8s-6.8-2.2-8.4-5.8z" fill="#9a8f82"/><path d="M5.4 13.2c2.2-2.6 4.4-3.8 6.6-3.8s4.4 1.2 6.6 3.8" stroke-width=".9"/><circle cx="12" cy="11.4" r="3.1" fill="#f6f1e6"/><circle cx="11.2" cy="10.5" r=".9" fill="#fff"/></svg>`;
      case '_junk':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M4 8l8-4 8 4v8l-8 4-8-4z" fill="#c2a878"/><path d="M4 8l8 4 8-4M12 12v8" stroke-width=".9"/></svg>`;
      case '_forge':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M4 19h13"/><path d="M6 19v-4h9v4" fill="#7a6244"/><path d="M13 12l4-7 2.4 1.2-3.4 7z" fill="#9aa0a6"/><path d="M17 5l1-2" stroke="#e8a14a" stroke-width="1.8"/></svg>`;
      case '_hire':
        return `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="8" r="3.6" fill="#e9d3ae"/><path d="M5 21c.8-4.6 3.4-7 7-7s6.2 2.4 7 7" fill="#3a6289"/><path d="M4.4 9.4c1-3.2 3.4-5 7.6-5s6.6 1.8 7.6 5" stroke="#c5a66e"/></svg>`;
      case '_stall':
        return `<svg viewBox="0 0 24 24" ${S}><path d="M4 9h16l-2 10H6z" fill="#c9a25c"/><path d="M8 9l2-5M16 9l-2-5"/><path d="M9 13h6" /></svg>`;
      default:
        return `<svg viewBox="0 0 24 24" ${S}><rect x="4" y="5" width="16" height="14" rx="2" fill="#d8c7a5"/></svg>`;
    }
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

  function newCharacter(nation, nick) {
    return {
      v: 2, nick, nation,
      createdAt: Date.now(),
      level: 1, xp: 0, gold: 24850, creditXp: 120,
      cityId: 'hanyang',
      inventory: { hongsam: 2, herbs: 5 },
      avgCost: { hongsam: 11800, herbs: 1400 },
      upgrades: {}, hires: {},
      junk: {}, materials: {},
      gather: { date: todayKST(), used: 0, active: null },
      listings: [],
      packIdx: 0,
      stats: { wins: 0, battles: 0, earned: 0 }
    };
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
    creatingSlot: -1, creatingNation: 'joseon',
    selectedCityId: 'hanyang',
    marketCityId: 'hanyang',
    viewCityId: 'hanyang',
    lastOutcome: null,
    goodsScroll: 0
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

  // ══════════════════════════════════════════════════════════
  //  ENGINES
  // ══════════════════════════════════════════════════════════
  const town = new window.MSR_TownEngine($('townCanvas'), $('townMinimap'), {
    onSpot: (id) => handleTownSpot(id),
    sfx: playSfx
  });
  const field = new window.MSR_FieldEngine($('fieldCanvas'), $('fieldMinimap'), {
    onEncounter: (packIdx) => { fadeThrough(() => startBattle(packIdx)); },
    onCityArrive: (cityId) => { fadeThrough(() => handleCityArrive(cityId), 170); },
    onZone: (zone) => { const z = $('fieldZoneName'); if (z) z.textContent = zone; },
    getCityId: () => (App.ch ? App.ch.cityId : 'hanyang'),
    sfx: playSfx
  });
  const engine = new window.MSR_BattleEngine($('battleCanvas'), $('minimapCanvas'), {
    sfx: playSfx,
    toast,
    getUpgrades: () => (App.ch ? App.ch.upgrades : {}),
    getLevel: () => (App.ch ? App.ch.level : 1),
    onOutcome: (res, packIdx) => handleBattleOutcome(res, packIdx),
    onState: (snap) => updateBattleHud(snap)
  });

  // ══════════════════════════════════════════════════════════
  //  BOOT FLOW
  // ══════════════════════════════════════════════════════════
  function goBoot(view) {
    App.screen = 'boot';
    document.body.dataset.screen = 'boot';
    $('bootLayer').classList.remove('is-hidden');
    $('appShell').hidden = true;
    document.querySelectorAll('.boot-screen').forEach(s => s.classList.toggle('is-active', s.dataset.boot === view));
    if (view === 'title') updateTitlePill();
    if (view === 'server') renderServers();
    if (view === 'chars') {
      const srv = D.servers.find(s => s.id === meta.server) || D.servers[0];
      $('charsServerName').textContent = srv.name;
      App.confirmDelete = -1;
      renderSlots();
    }
  }

  function updateTitlePill() {
    const pill = $('titleServerPill'), txt = $('titleServerText');
    if (meta.server) {
      const s = D.servers.find(x => x.id === meta.server);
      pill.classList.add('is-set');
      txt.textContent = `● ${s ? s.name : meta.server}`;
    } else {
      pill.classList.remove('is-set');
      txt.textContent = '최초: 서버를 선택해 주세요';
    }
  }

  const SERVER_SEAL = { hanyang: '朝', bukgyeong: '明', osaka: '日', goa: '印' };
  function renderServers() {
    $('serverList').innerHTML = D.servers.map(s => `
      <button type="button" class="server-card ${s.open ? 'is-open' : 'is-locked'}" data-srv="${s.id}" ${s.open ? '' : 'disabled'}>
        <span class="server-seal">${SERVER_SEAL[s.id] || s.name.slice(0, 1)}</span>
        <span class="server-info">
          <span class="server-name">${esc(s.name)} <small style="font-family:var(--font-ui);font-size:11px;color:#bca889">· ${esc(s.region)}</small></span>
          <span class="server-desc">${esc(s.desc)}</span>
        </span>
        <span class="server-load">${esc(s.load)}</span>
      </button>`).join('');
  }

  function renderSlots() {
    const grid = $('slotGrid');
    let html = '';
    for (let i = 0; i < 3; i++) {
      const c = loadSlot(meta.server, i);
      if (c) {
        const nat = D.nations.find(n => n.id === c.nation) || D.nations[0];
        const cl = Math.min(10, 1 + Math.floor((c.creditXp || 0) / 200));
        const confirming = App.confirmDelete === i;
        html += `
          <div class="slot-card is-used" data-slot="${i}">
            <div class="slot-top">
              <span class="slot-num">슬롯 ${i + 1} · ${meta.lastSlot === i ? '최근 접속' : '캐릭터'}</span>
              <span class="slot-nation" style="--nc:${nat.color}">${nat.seal} ${esc(nat.name)}</span>
            </div>
            <div class="slot-name">${esc(c.nick)}</div>
            <div class="slot-meta">Lv.${c.level || 1} · 신용 ${cl}급 ${creditName(cl)} · ${fmt(c.gold || 0)}냥</div>
            <div class="slot-sub">${esc(nat.hub)} 상단 · 모든 국적이 한양에서 시작</div>
            <div class="slot-actions">
              <button type="button" class="btn-jade" data-act="enter" data-slot="${i}">이 캐릭터로 입장</button>
              <button type="button" class="btn-ghost ${confirming ? 'is-confirm' : ''}" data-act="delete" data-slot="${i}">${confirming ? '정말 삭제?' : '삭제'}</button>
            </div>
          </div>`;
      } else {
        html += `
          <div class="slot-card is-empty" data-slot="${i}" role="button" tabindex="0">
            <div class="slot-top"><span class="slot-num">슬롯 ${i + 1}</span><span class="slot-empty-tag">비어 있음</span></div>
            <div class="slot-plus">＋</div>
            <div class="slot-sub">새 캐릭터를 만들어 한양에서 상단을 시작하세요</div>
            <div class="slot-actions"><button type="button" class="btn-jade" data-act="create" data-slot="${i}">새 캐릭터 생성</button></div>
          </div>`;
      }
    }
    grid.innerHTML = html;
  }

  function renderNationPicker() {
    $('nationPicker').innerHTML = D.nations.map(n => `
      <button type="button" class="nation-card ${App.creatingNation === n.id ? 'is-selected' : ''}" data-nation="${n.id}">
        <span class="nation-seal" style="--nc:${n.color}">${n.seal}</span>
        <span class="nation-info">
          <span class="nation-name">${esc(n.name)}</span>
          <span class="nation-motto">${esc(n.motto)} · ${esc(n.element)}</span>
          <span class="nation-note">${esc(n.hub)} · ${esc(n.note.split('—')[1] || '')}</span>
        </span>
      </button>`).join('');
  }

  function openCreate(slot) {
    App.creatingSlot = slot;
    App.creatingNation = 'joseon';
    $('createSlotTag').textContent = `슬롯 ${slot + 1}`;
    $('nickInput').value = '';
    $('createMsg').textContent = ''; $('createMsg').classList.remove('is-ok');
    renderNationPicker();
    $('createModal').classList.add('is-open');
    $('createModal').setAttribute('aria-hidden', 'false');
    setTimeout(() => { try { $('nickInput').focus(); } catch (e) { /* ignore */ } }, 40);
    playSfx('click');
  }
  function closeCreate() {
    $('createModal').classList.remove('is-open');
    $('createModal').setAttribute('aria-hidden', 'true');
  }
  function confirmCreate() {
    const msg = $('createMsg');
    const nick = $('nickInput').value.trim();
    if (!/^[가-힣A-Za-z0-9]{2,8}$/.test(nick)) {
      msg.classList.remove('is-ok');
      msg.textContent = '상호는 한글·영문·숫자 2~8글자로 지어 주세요. (공백·기호 불가)';
      return;
    }
    for (let i = 0; i < 3; i++) {
      if (i === App.creatingSlot) continue;
      const other = loadSlot(meta.server, i);
      if (other && other.nick === nick) {
        msg.classList.remove('is-ok');
        msg.textContent = '이 서버의 다른 슬롯에 같은 상호가 이미 있습니다.';
        return;
      }
    }
    const ch = newCharacter(App.creatingNation, nick);
    try { localStorage.setItem(slotKey(meta.server, App.creatingSlot), JSON.stringify(ch)); } catch (e) { /* ignore */ }
    msg.classList.add('is-ok'); msg.textContent = '생성 완료!';
    const idx = App.creatingSlot;
    closeCreate();
    playSfx('coin');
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
    toast(`${c.nick} 님, 한양 장시 거리에 입장했습니다`);
  }

  function exitToCharSelect() {
    saveCh();
    town.setActive(false); field.setActive(false); engine.active = false;
    App.ch = null; App.slotIdx = -1;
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
    if (!App.ch.cityId) App.ch.cityId = 'hanyang';
    if (App.ch.packIdx == null) App.ch.packIdx = 0;
    App.selectedCityId = App.ch.cityId;
    App.marketCityId = App.ch.cityId;
    App.viewCityId = App.ch.cityId;
    App.lastOutcome = null;
    normalizeGather();
    initMarket();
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
    $('hudCredit').textContent = `${ch.nick} · Lv.${ch.level} · 신용 ${lv}급 ${creditName(lv)}`;
    $('btnMute').textContent = meta.muted ? '음소거' : '소리';
    $('btnMute').classList.toggle('is-active', !meta.muted);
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
      field: '거상 오픈월드',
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
    if (name === 'town') $('townPlaceName').textContent = '한양 · 장시 거리';
    if (name === 'field') { const z = $('fieldZoneName'); if (z) z.textContent = field.zoneLabel(); }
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
      toast('성문 밖 거상 오픈월드로 나섰습니다');
    }, 150);
  }

  function handleTownSpot(id) {
    if (!App.ch) return;
    if (id === 'inn') { openSheet('inn'); return; }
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
      return;
    }
    App.viewCityId = cityId;
    goScreen('city');
    toast(`${city.name} 장시에 들어섰습니다`);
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
          ${city.id === 'hanyang' ? '<button type="button" id="btnCityTown">한양 마을 들어가기</button>' : ''}
          <button type="button" id="btnCityMap">월드맵으로</button>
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
          ${arb.map(a => `<div class="arb-row"><span class="arb-good">${esc(a.name)}</span><span class="arb-route">${fmt(a.buy)}냥 매입 → ${esc(a.sellCity)} ${fmt(a.sell)}냥</span><span class="arb-gain ${a.gain > 0 ? 'is-up' : ''}">${a.gain > 0 ? '+' : ''}${a.gain}%</span></div>`).join('')}
        </div>
        <div class="city-note">특산품을 싸게 사서 수요 도시로 실어 가면 차익이 납니다. 도시 사이는 <b>월드맵</b>에서 도로를 따라 걸어 옮겨 다닙니다.</div>
      </div>`;
  }

  // ══════════════════════════════════════════════════════════
  //  TOWN SHEET (주막 · 채집·채광 · 메뉴)
  // ══════════════════════════════════════════════════════════
  function openSheet(kind) {
    App.sheet.kind = kind;
    $('sheetBackdrop').classList.add('is-open');
    $('townSheet').classList.add('is-open');
    $('townSheet').setAttribute('aria-hidden', 'false');
    renderSheet(true);
    playSfx('click');
  }
  function closeSheet() {
    App.sheet.kind = null;
    $('sheetBackdrop').classList.remove('is-open');
    $('townSheet').classList.remove('is-open');
    $('townSheet').setAttribute('aria-hidden', 'true');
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
  function innHtml() {
    const tab = App.sheet.innTab;
    let html = `
      <div class="sheet-tabs">
        <button type="button" class="sheet-tab ${tab === 'squad' ? 'is-active' : ''}" data-action="inntab" data-tab="squad">내 부대 12기</button>
        <button type="button" class="sheet-tab ${tab === 'roster' ? 'is-active' : ''}" data-action="inntab" data-tab="roster">용병 도감 48종 · 장수 12명</button>
      </div>`;
    if (tab === 'squad') {
      html += `<p class="sheet-lead">출전 부대는 <b>주인공 1 + 용병 11 = 12기</b>로 고정 편성됩니다. 전투 화면 하단 12칸과 같은 구성이며, <b>산수술사(기력 회복)</b>와 <b>산승(치유)</b>이 기력·체력을 함께 받칩니다.</p>`;
      html += '<div class="squad-grid">' + D.initialSquad.map((u, i) => {
        const isMp = u.role === 'mpmonk', isHeal = u.role === 'monk';
        return `
          <div class="squad-card ${isMp ? 'is-support' : ''} ${isHeal ? 'is-heal' : ''}">
            <div class="squad-card-top">
              <span class="squad-ic">${unitSvg(u.role)}</span>
              <span style="min-width:0">
                <span class="squad-name">${i + 1}. ${esc(u.name)}</span><br>
                <span class="squad-tag">${esc(u.roleTag || u.label)}</span>
              </span>
            </div>
            <div class="squad-stats">
              <span>체력 ${fmt(u.maxHp)}</span><span>공격 ${u.atk}</span><span>사거리 ${u.range}</span>${u.maxMp ? `<span>기력 <b>${u.maxMp}</b></span>` : ''}
            </div>
            ${isMp ? '<span class="sheet-role-badge is-mp">기력 회복 서포터 · 4.4초마다 주변 기력 +14</span>' : ''}
            ${isHeal ? '<span class="sheet-role-badge is-heal">치유 서포터 · 범위 치유 · 자동 회복</span>' : ''}
          </div>`;
      }).join('') + '</div>';
    } else {
      const nations = ['joseon', 'ming', 'japan', 'india'];
      const cur = App.sheet.innNation || 'joseon';
      html += `
        <div class="sheet-tabs">
          ${nations.map(nid => {
            const n = D.roster[nid];
            return `<button type="button" class="sheet-tab ${cur === nid ? 'is-active' : ''}" data-action="innnation" data-nation="${nid}" style="${cur === nid ? '' : ''}">${esc(n.name)} 12종</button>`;
          }).join('')}
        </div>`;
      const nat = D.roster[cur];
      html += `<p class="sheet-lead">${esc(nat.name)} — 12종 중 <b>★3종만 장수로 전직</b> 가능합니다. 나머지 9종은 지원·교역·상재·합체 재료 역할입니다. (4개국 48종 용병 + 12명 장수)</p>`;
      html += '<div class="roster-grid">' + nat.mercs.map(m => `
        <div class="roster-card ${m.promote ? 'is-promote' : ''}">
          <div class="roster-top">
            <span class="roster-name">${esc(m.name)}</span>
            <span class="el-chip">${esc(m.el)}</span>
          </div>
          <span class="roster-tag">${esc(m.tag)}</span>
          ${m.promote ? `<span class="badge-promote">★ 전직 가능 → ${esc(m.general)}</span>` : '<span class="badge-plain">일반 용병 (전직 불가)</span>'}
        </div>`).join('') + '</div>';
      html += `<p class="sheet-lead">용병 도감은 4개국 48종과 장수 12명을 모두 볼 수 있습니다. 고용은 상단 교역소의 <b>용병 고용</b> 탭에서 합니다.</p>`;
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
    return `
      <div class="menu-card">
        <h4>${esc(ch.nick)} <span style="font-size:12px;font-family:var(--font-ui);color:#4e4033">· ${esc(nat.seal)} ${esc(nat.name)} 상단 · ${esc(city.name)} 주둔</span></h4>
        <div class="menu-row"><span>레벨</span><span>Lv.${ch.level} (경험치 ${fmt(ch.xp)} / ${fmt(need)})</span></div>
        <div class="g-progress"><div style="width:${pct.toFixed(1)}%"></div></div>
        <div class="menu-row"><span>신용등급</span><span>${lv}급 ${creditName(lv)} (신용 경험치 ${fmt(ch.creditXp)})</span></div>
        <div class="menu-row"><span>보유 냥</span><span>${fmt(ch.gold)}냥</span></div>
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
              <span class="good-price-row"><span>${fmt(cur)}</span><span class="${up ? 'delta-up' : 'delta-down'}">${up ? '▲' : '▼'}${Math.abs(pct)}%</span></span>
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
            <span class="${isUp ? 'delta-up' : 'delta-down'}">${isUp ? '+' : ''}${diffPct}%</span>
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
            <span class="good-ic">${goodIconSvg('_junk')}</span>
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
          <span class="good-ic is-lg">${goodIconSvg('_junk')}</span>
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
            <span class="good-ic">${goodIconSvg('_hire')}</span>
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
          <span class="good-ic is-lg">${goodIconSvg('_hire')}</span>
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
          <span class="good-ic">${goodIconSvg(l.kind === 'good' ? l.itemId : '_stall')}</span>
          <span class="good-main">
            <span class="good-top"><span class="good-name">${esc(listingName(l))}</span><span class="good-qty">×${l.qty}</span></span>
            <span class="good-price-row"><span>${fmt(l.price)}냥</span></span>
          </span>
          <button type="button" class="btn-ghost stall-out" data-act="stall-cancel" data-lid="${l.id}">내리기</button>
        </div>`).join('') : `<div class="good-card is-dim" style="grid-column:1/-1"><span class="good-main"><span class="good-name">올린 물건이 없습니다</span><span class="good-sub">오른쪽에서 품목을 골라 좌판에 올려 보세요.</span></span></div>`;

      const opts = ownedItemOptions();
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
        <div class="stall-form">
          <div><label for="stallItem">품목</label><select id="stallItem">${opts.map(o => `<option value="${o.key}">${esc(o.label)}</option>`).join('')}</select></div>
          <div><label for="stallQty">수량</label><input id="stallQty" type="number" min="1" step="1" value="1"></div>
          <div><label for="stallPrice">희망가(냥)</label><input id="stallPrice" type="number" min="1" step="10" value="${opts[0].hint}"></div>
          <div><button type="button" class="btn-jade" data-act="stall-register">좌판에 올리기</button></div>
        </div>` : `<p class="ex-note">좌판에 올릴 수 있는 보유 품목이 없습니다. 사냥·채집·교역으로 물건을 모은 뒤 다시 시도하세요.</p>`}
        <div class="ex-kv"><span>보유 자산</span><span>교역품 ${inv}종 · 채집 재료 ${mats}종 · 상재 잡템 ${junks}종</span></div>`;
    }
    head.scrollTop = 0;
    grid.scrollTop = prevScroll;
    updateCenterTitle();
  }


  function listingName(l) {
    if (l.kind === 'good') { const g = D.goods.find(x => x.id === l.itemId); return g ? g.name : l.itemId; }
    if (l.kind === 'mat') { const m = D.materials[l.itemId]; return m ? m.name : l.itemId; }
    const j = D.junkItems.find(x => x.id === l.itemId); return j ? j.name : l.itemId;
  }
  function ownedItemOptions() {
    const ch = App.ch; const out = [];
    D.goods.forEach(g => { const q = ch.inventory[g.id] || 0; if (q > 0) out.push({ key: `good:${g.id}`, label: `${g.name} ×${q} (교역품)`, hint: Math.round(cityPrice(ch.cityId || 'hanyang', g.id)) }); });
    Object.keys(D.materials).forEach(k => { const q = (ch.materials || {})[k] || 0; if (q > 0) out.push({ key: `mat:${k}`, label: `${D.materials[k].name} ×${q} (채집 재료)`, hint: D.materials[k].value }); });
    D.junkItems.forEach(j => { const q = (ch.junk || {})[j.id] || 0; if (q > 0) out.push({ key: `junk:${j.id}`, label: `${j.name} ×${q} (상재 잡템)`, hint: j.value }); });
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
      updateHud(); renderExchange(); return;
    }
    if (act === 'sell') {
      const g = D.goods.find(x => x.id === App.exSel.good);
      const owned = ch.inventory[g.id] || 0;
      if (owned < App.qty) { toast('보유 수량이 부족해요.'); return; }
      const total = cityPrice(city.id, g.id) * App.qty;
      ch.gold += total; ch.inventory[g.id] = owned - App.qty; ch.creditXp += 14 * App.qty;
      saveCh(); playSfx('coin'); toast(`${city.name}에서 ${g.name} ${App.qty}개 매도 (+${fmt(total)}냥)`);
      updateHud(); renderExchange(); return;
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
      if (!m || ch.hires[m.id]) return;
      if (ch.gold < m.cost) { toast('보유 냥이 부족해요.'); return; }
      ch.gold -= m.cost; ch.hires[m.id] = true;
      saveCh(); playSfx('horn'); toast(`${m.name} 합류! (12기 고정 편성)`);
      updateHud(); renderExchange(); return;
    }
    if (act === 'stall-register') {
      const key = $('stallItem') ? $('stallItem').value : '';
      const qty = Math.max(1, parseInt(($('stallQty') || {}).value, 10) || 1);
      const price = Math.max(1, parseInt(($('stallPrice') || {}).value, 10) || 0);
      if (!key) return;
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
    $('battleBanner').classList.remove('is-open');
    engine.speed = 1; engine.auto = true; engine.orderMode = 'attack'; engine.aimSkill = null;
    engine.loadPack(packIdx);
    engine.running = true;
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
    const btnRetry = $('btnRetry'), btnHunt = $('btnContinueHunt'), btnTown = $('btnReturnTown');
    ch.stats.battles = (ch.stats.battles || 0) + 1;
    banner.classList.add('is-open');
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
      seal.textContent = '勝'; seal.classList.remove('is-lose');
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
    } else {
      seal.textContent = '敗'; seal.classList.add('is-lose');
      title.textContent = '부대 퇴각';
      desc.textContent = '산수술사의 기력 회복과 산승의 치유를 아껴 쓰고, 포격은 몰린 적에게 떨어뜨려 보세요. 대장간·주막에서 단련과 고용을 끝내고 다시 도전!';
      rew.innerHTML = '';
      btnRetry.style.display = ''; btnHunt.style.display = 'none'; btnTown.style.display = '';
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
          <div class="unit-slot-icon">${unitSvg(u.role)}</div>
          <span class="unit-slot-name">${esc(u.label)}</span>
          <div class="mini-bars">
            <div class="bar-track"><div class="bar-fill-hp" style="width:100%"></div></div>
            <div class="bar-track"><div class="bar-fill-mp" style="width:100%"></div></div>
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
    if (App.screen === 'battle') updateCenterTitle();
  }

  // ══════════════════════════════════════════════════════════
  //  EVENT BINDINGS
  // ══════════════════════════════════════════════════════════
  function bindEvents() {
    // ── 부팅
    $('bootTitle').addEventListener('click', () => { playSfx('click'); goBoot('server'); });
    document.querySelectorAll('[data-boot-back]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); playSfx('click'); goBoot(b.dataset.bootBack); }));
    $('btnCharsTitle').addEventListener('click', () => { playSfx('click'); goBoot('title'); });

    $('serverList').addEventListener('click', (e) => {
      const card = e.target.closest('.server-card'); if (!card || card.disabled) return;
      meta.server = card.dataset.srv; saveMeta(); playSfx('click'); goBoot('chars');
    });

    $('slotGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.slot-card'); if (!card) return;
      const slot = Number(card.dataset.slot);
      const actBtn = e.target.closest('[data-act]');
      if (!actBtn) { if (card.classList.contains('is-empty')) openCreate(slot); return; }
      const act = actBtn.dataset.act;
      if (act === 'enter') { playSfx('click'); enterGame(slot); }
      else if (act === 'create') openCreate(slot);
      else if (act === 'delete') {
        if (App.confirmDelete !== slot) {
          App.confirmDelete = slot; renderSlots();
          setTimeout(() => { if (App.screen === 'boot' && App.confirmDelete === slot) { App.confirmDelete = -1; if ($('bootChars').classList.contains('is-active')) renderSlots(); } }, 3200);
        } else {
          deleteSlot(meta.server, slot); App.confirmDelete = -1;
          if (meta.lastSlot === slot) { meta.lastSlot = null; saveMeta(); }
          playSfx('click'); toast(`슬롯 ${slot + 1} 캐릭터를 삭제했습니다`); renderSlots();
        }
      }
    });

    $('nationPicker').addEventListener('click', (e) => {
      const card = e.target.closest('.nation-card'); if (!card) return;
      App.creatingNation = card.dataset.nation; playSfx('click'); renderNationPicker();
    });
    $('btnCreateConfirm').addEventListener('click', confirmCreate);
    $('btnCreateClose').addEventListener('click', () => { playSfx('click'); closeCreate(); });
    $('nickInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmCreate(); });
    $('createModal').addEventListener('click', (e) => { if (e.target === $('createModal')) closeCreate(); });

    // ── 상단 HUD
    $('btnMute').addEventListener('click', () => { meta.muted = !meta.muted; saveMeta(); updateHud(); if (!meta.muted) playSfx('click'); });
    $('btnMenu').addEventListener('click', () => openSheet('menu'));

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
    $('btnSelectAll').addEventListener('click', () => engine.selectUnit('all'));
    document.querySelectorAll('.cmd-btn').forEach(b => b.addEventListener('click', () => engine.setOrder(b.dataset.cmd)));
    document.querySelectorAll('.skill-btn').forEach(b => b.addEventListener('click', () => engine.triggerSkill(b.dataset.skill)));

    $('btnContinueHunt').addEventListener('click', () => {
      $('battleBanner').classList.remove('is-open');
      playSfx('click');
      fadeThrough(() => {
        field.resumeAfterBattle(App.lastOutcome === 'win');
        goScreen('field');
        const z = $('fieldZoneName'); if (z) z.textContent = field.zoneLabel();
        toast('조우한 자리로 돌아왔습니다');
      }, 140);
    });
    $('btnReturnTown').addEventListener('click', () => {
      $('battleBanner').classList.remove('is-open');
      playSfx('click');
      fadeThrough(() => {
        if (App.lastOutcome === 'win') field.resumeAfterBattle(true);
        App.ch.cityId = 'hanyang'; saveCh();
        goScreen('town'); town.enterFromGate(); toast('한양 마을로 복귀했습니다');
      }, 140);
    });
    $('btnRetry').addEventListener('click', () => {
      $('battleBanner').classList.remove('is-open');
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

    // 키보드 접근성: 빈 슬롯 카드 Enter
    $('slotGrid').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.slot-card.is-empty'); if (!card) return;
      e.preventDefault(); openCreate(Number(card.dataset.slot));
    });
  }

  // ══════════════════════════════════════════════════════════
  //  BOOT / TIMERS
  // ══════════════════════════════════════════════════════════
  buildQuickDock();
  bindEvents();
  updateTitlePill();
  goBoot('title');
  town.start(); field.start(); engine.start();
  setInterval(tickMarket, 4500);
  setInterval(tickVoyage, 500);
  setInterval(tickGather, 1000);
  window.addEventListener('resize', () => {
    if (App.screen === 'town') town.resize();
    if (App.screen === 'field') field.resize();
    if (App.screen === 'battle') engine.resize();
  });

  // 테스트·디버그용 (읽기 전용 훅)
  window.MSR_APP = { App, town, field, engine, meta };
})();