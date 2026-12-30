// 『만상록(萬商錄)』 v0.3 절차형 스프라이트 키트 (sprites.js)
// 조선 2D 실루엣: 갓·전립·삿갓·삭발(산승)·두건, 장창·방패·각궁·화승총·화포·석장·기력 지팡이·기병·우마차
// + 산적/산적두목/마적/왜구/멧돼지/늑대/들개/호랑이/흑곰/거대야수. 전투(battle.js)·오픈월드(field.js)·마을(town.js) 공용.
// 좌표 규약: 발바닥 원점 (0,0), 오른쪽(+x)이 정면. 호출부에서 ctx.scale(dir,1)로 좌우 반전.
// 정식 스프라이트(spriteUrl)가 준비되면 battle.js의 drawUnit에서 이미지로 바로 교체된다.

(function () {
  const TAU = Math.PI * 2;
  const OUT = '#1a120c';
  const INK = '#18110c';

  function lg(ctx, x0, y0, x1, y1, c0, c1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    return g;
  }
  function stroke(ctx, col, w) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ══════════════════════════════════════════════════════════════
  //  HUMAN — 조선 인물 공통 빌더
  // ══════════════════════════════════════════════════════════════
  function drawLeg(ctx, x0, y0, x1, y1, col, w) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = w + 2.0;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  function drawBoot(ctx, x, y, col) {
    ctx.fillStyle = col || '#241811';
    ctx.strokeStyle = '#0e0a07'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 2.6, y - 1.5, 5.8, 3.1, 1.3);
    else ctx.rect(x - 2.6, y - 1.5, 5.8, 3.1);
    ctx.fill(); ctx.stroke();
  }

  function sleeveArm(ctx, sx, sy, hx, hy, col, skin, wide) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 3.7;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    if (wide) {
      const dx = hx - sx, dy = hy - sy, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(hx - nx * 2.2, hy - ny * 2.2);
      ctx.lineTo(hx + nx * 2.6, hy + ny * 2.6);
      ctx.lineTo(hx - dx / len * 2.6 - nx * 4.2, hy - dy / len * 2.6 - ny * 4.2 + 4.4);
      ctx.lineTo(hx - dx / len * 3.4 + nx * 2.0, hy - dy / len * 3.4 + ny * 2.0 + 3.4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(hx, hy, 2.15, 0, TAU); ctx.fill(); ctx.stroke();
  }

  function drawHat(ctx, type, H, t) {
    // 머리 중심 (0,-41), 반지름 4.6
    if (type === 'gat') {
      // 갓: 넓은 챙 + 둥근 관 + 턱끈
      ctx.strokeStyle = '#161210'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-3.4, -42.4); ctx.lineTo(-0.4, -37.0); ctx.lineTo(3.4, -42.4); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -43.2, 11.6, 3.0, 0, 0, TAU);
      ctx.fillStyle = lg(ctx, 0, -46, 0, -40, '#332d28', '#14110e'); ctx.fill();
      ctx.strokeStyle = '#0b0907'; ctx.lineWidth = 1.1; ctx.stroke();
      // 챙 윗면 하이라이트
      ctx.strokeStyle = 'rgba(190,170,130,0.32)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(0, -43.6, 9.4, 2.0, 0, Math.PI * 1.08, Math.PI * 1.85); ctx.stroke();
      // 관
      ctx.beginPath();
      ctx.moveTo(-4.3, -43.0);
      ctx.quadraticCurveTo(-4.0, -50.4, 0, -50.6);
      ctx.quadraticCurveTo(4.0, -50.4, 4.3, -43.0);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, -4, -50, 4, -43, '#3b3430', '#1a1613'); ctx.fill();
      ctx.strokeStyle = '#0b0907'; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.strokeStyle = '#b9985a'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-3.8, -44.2); ctx.lineTo(3.8, -44.2); ctx.stroke();
    } else if (type === 'helmet') {
      // 전립(철모): 챙 + 철모 + 모정 붉은 술 + 목가리개
      ctx.fillStyle = '#2b2b2c'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-6.4, -42.0); ctx.lineTo(-5.0, -37.6); ctx.lineTo(-2.2, -38.4); ctx.lineTo(-3.2, -42.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -43.0, 8.6, 2.4, 0, 0, TAU);
      ctx.fillStyle = lg(ctx, -8, -45, 8, -41, '#8a9096', '#40454b'); ctx.fill();
      ctx.strokeStyle = '#131416'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.strokeStyle = '#a98b52'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(0, -42.9, 8.2, 2.1, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5.9, -43.3);
      ctx.quadraticCurveTo(-5.9, -49.4, 0, -49.8);
      ctx.quadraticCurveTo(5.9, -49.4, 5.9, -43.3);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, -5, -50, 5, -43, '#a4abb2', '#4b5157'); ctx.fill();
      ctx.strokeStyle = '#131416'; ctx.lineWidth = 1.1; ctx.stroke();
      // 세로 철판 줄
      ctx.strokeStyle = 'rgba(20,22,24,0.4)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(0, -49.6); ctx.lineTo(0, -43.3); ctx.stroke();
      // 모정 + 붉은 술
      ctx.strokeStyle = '#2a2a2c'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, -49.6); ctx.lineTo(0, -52.2); ctx.stroke();
      ctx.fillStyle = '#b2352b';
      ctx.beginPath();
      ctx.moveTo(0, -55.2);
      ctx.quadraticCurveTo(2.8, -53.6, 1.8, -50.4);
      ctx.lineTo(-1.8, -50.4);
      ctx.quadraticCurveTo(-2.8, -53.6, 0, -55.2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5e1810'; ctx.lineWidth = 0.7; ctx.stroke();
    } else if (type === 'straw' || type === 'sagat') {
      // 패랭이/삿갓: 넓은 원뿔
      const cA = type === 'sagat' ? '#cfd8d2' : '#e6c47d';
      const cB = type === 'sagat' ? '#7d929b' : '#a8813f';
      const tipY = type === 'sagat' ? -55.4 : -53.0;
      ctx.beginPath();
      ctx.ellipse(0, -42.9, 12.8, 3.2, 0, 0, TAU);
      ctx.fillStyle = 'rgba(40,26,12,0.55)'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, tipY);
      ctx.lineTo(-13.2, -42.4);
      ctx.quadraticCurveTo(0, -39.9, 13.2, -42.4);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, -6, tipY, 8, -41, cA, cB); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(50,34,16,0.35)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(0, tipY + 1); ctx.lineTo(-8.6, -42.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, tipY + 1); ctx.lineTo(-0.5, -41.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, tipY + 1); ctx.lineTo(8.6, -42.2); ctx.stroke();
      // 챙 테
      ctx.strokeStyle = 'rgba(40,26,12,0.6)'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-13.2, -42.4); ctx.quadraticCurveTo(0, -39.9, 13.2, -42.4); ctx.stroke();
      // 삿갓은 턱끈
      if (type === 'sagat') {
        ctx.strokeStyle = '#2a3438'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-4.8, -42.2); ctx.lineTo(-0.6, -37.4); ctx.lineTo(4.8, -42.2); ctx.stroke();
      }
    } else if (type === 'bald') {
      // 삭발 승려: 머리 둥근 광택 + 계점
      ctx.fillStyle = 'rgba(255,240,215,0.28)';
      ctx.beginPath(); ctx.ellipse(-1.3, -44.0, 2.4, 1.5, -0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a3b2c';
      ctx.beginPath(); ctx.arc(1.0, -43.4, 0.45, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(2.6, -44.2, 0.45, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-0.5, -44.9, 0.45, 0, TAU); ctx.fill();
    } else if (type === 'bandana' || type === 'headband') {
      // 머리카락 + 두건/머리띠
      ctx.fillStyle = '#2a1e15';
      ctx.beginPath(); ctx.arc(0, -41.6, 4.9, Math.PI * 1.02, Math.PI * 2.02); ctx.fill();
      const col = type === 'bandana' ? H.bandCol || '#8b2f26' : H.bandCol || '#c9b98f';
      ctx.fillStyle = col; ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-5.0, -43.2); ctx.lineTo(5.0, -43.2); ctx.lineTo(4.8, -40.8); ctx.lineTo(-4.8, -40.8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (type === 'bandana') {
        ctx.beginPath();
        ctx.moveTo(-4.9, -42.3); ctx.lineTo(-9.4 - Math.sin(t * 5) * 0.8, -41.4 + Math.sin(t * 6) * 0.8); ctx.lineTo(-8.6, -38.4); ctx.lineTo(-4.8, -40.6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (type === 'topknot') {
      ctx.fillStyle = '#2a1e15'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(0, -41.8, 4.9, Math.PI * 1.02, Math.PI * 2.02); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -47.2, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c5a66e'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-2.6, -47.8); ctx.lineTo(2.6, -46.6); ctx.stroke();
    } else if (type === 'bun') {
      ctx.fillStyle = '#241a13'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(0, -41.7, 5.0, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(-3.6, -43.6, 2.6, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c5a66e'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-5.8, -44.4); ctx.lineTo(-1.6, -42.6); ctx.stroke();
    } else if (type === 'fur') {
      // 초원 마적: 털 테두리 삿갓형 모자 + 귀덮개
      ctx.fillStyle = '#2a1e15';
      ctx.beginPath(); ctx.arc(0, -41.6, 4.9, Math.PI * 1.02, Math.PI * 2.02); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -45.2, 9.4, 4.6, 0, 0, TAU);
      ctx.fillStyle = lg(ctx, -8, -50, 8, -41, H.furCol ? H.furCol[0] : '#8a6a48', H.furCol ? H.furCol[1] : '#4a321f'); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -43.0, 9.6, 2.6, 0, 0, TAU);
      ctx.fillStyle = '#b99a6c'; ctx.fill(); stroke(ctx, OUT, 0.9);
      ctx.strokeStyle = 'rgba(40,26,12,0.5)'; ctx.lineWidth = 0.7;
      [-5, -1.5, 2, 5.5].forEach(dx => { ctx.beginPath(); ctx.moveTo(dx, -44.8); ctx.lineTo(dx + 0.8, -41.2); ctx.stroke(); });
      // 귀덮개
      ctx.fillStyle = '#6a4c30'; ctx.strokeStyle = OUT; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-4.8, -42.4); ctx.lineTo(-6.2, -35.4); ctx.lineTo(-2.6, -37.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (type === 'horned') {
      // 산적두목: 검은 철모 + 뿔 장식
      ctx.beginPath(); ctx.ellipse(0, -43.2, 9.4, 2.6, 0, 0, TAU);
      ctx.fillStyle = lg(ctx, -9, -46, 9, -41, '#5c554c', '#2a2521'); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6.2, -43.6); ctx.quadraticCurveTo(-6.4, -50.2, 0, -50.8); ctx.quadraticCurveTo(6.4, -50.2, 6.2, -43.6); ctx.closePath();
      ctx.fillStyle = lg(ctx, -5, -51, 5, -43, '#6b6357', '#302a25'); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e6dcc4'; ctx.strokeStyle = OUT; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-4.8, -47.2); ctx.quadraticCurveTo(-11.4, -48.2, -12.6, -53.8); ctx.quadraticCurveTo(-8.0, -52.2, -3.6, -49.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4.8, -47.2); ctx.quadraticCurveTo(11.4, -48.2, 12.6, -53.8); ctx.quadraticCurveTo(8.0, -52.2, 3.6, -49.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawWeapon(ctx, wpn, H, o, atk, t) {
    const skin = H.skin[0], rT = H.robe[0], rB = H.robe[1];
    if (wpn === 'spear') {
      const a = lerp(-1.1, -0.12, atk);
      const dx = Math.cos(a), dy = Math.sin(a);
      const hx = 5.2 + dx * 2.4, hy = -24.5 + dy * 2.4;
      sleeveArm(ctx, 0.2, -33.2, 1.4 + atk * 8, -21.2, rB, skin, false);
      sleeveArm(ctx, -2.2, -33.2, hx, hy, rT, skin, false);
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(hx - dx * 11, hy - dy * 11); ctx.lineTo(hx + dx * 31, hy + dy * 31); ctx.stroke();
      ctx.strokeStyle = '#7a5634'; ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.moveTo(hx - dx * 11, hy - dy * 11); ctx.lineTo(hx + dx * 31, hy + dy * 31); ctx.stroke();
      // 붉은 술
      ctx.fillStyle = '#b7332a'; ctx.strokeStyle = '#5e1810'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(hx + dx * 24.5, hy + dy * 24.5, 2.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(hx + dx * 31, hy + dy * 31); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-1.8, -2.1); ctx.lineTo(7.2, 0); ctx.lineTo(-1.8, 2.1); ctx.lineTo(-3.8, 0); ctx.closePath();
      ctx.fillStyle = lg(ctx, -2, -2, 7, 2, '#edf1f3', '#8b979f'); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.restore();
    } else if (wpn === 'shield') {
      const sa = lerp(-0.98, 0.12, atk);
      const sdx = Math.cos(sa), sdy = Math.sin(sa);
      // 검(뒤팔)
      sleeveArm(ctx, -2.2, -33.0, 2.0, -23.0, rB, skin, false);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(2.0, -23.0); ctx.lineTo(2.0 + sdx * 15, -23.0 + sdy * 15); ctx.stroke();
      ctx.strokeStyle = '#d6dde1'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(2.0, -23.0); ctx.lineTo(2.0 + sdx * 15, -23.0 + sdy * 15); ctx.stroke();
      // 방패(앞팔)
      const shX = 6.2 + atk * 1.4, shY = -22.4;
      sleeveArm(ctx, 4.6, -32.8, shX - 1.6, shY, rT, skin, false);
      ctx.save(); ctx.translate(shX, shY);
      ctx.beginPath();
      ctx.moveTo(-5.0, -11.4); ctx.quadraticCurveTo(2, -14.2, 8.6, -10.6);
      ctx.lineTo(8.0, 8.4); ctx.quadraticCurveTo(2, 13.0, -4.4, 9.2); ctx.closePath();
      ctx.fillStyle = lg(ctx, -5, -12, 8, 11, '#b08653', '#5e4124'); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke();
      // 철 테
      ctx.strokeStyle = '#3e3c39'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-3.8, -9.8); ctx.quadraticCurveTo(2, -12.0, 7.2, -9.2);
      ctx.lineTo(6.7, 7.4); ctx.quadraticCurveTo(2, 11.0, -3.3, 7.8); ctx.closePath(); ctx.stroke();
      // 나무결
      ctx.strokeStyle = 'rgba(30,20,10,0.35)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0.4, 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4.2, -10.6); ctx.lineTo(4.4, 9.8); ctx.stroke();
      // 놋쇠 못
      ctx.beginPath(); ctx.arc(1.8, -0.8, 2.9, 0, TAU);
      ctx.fillStyle = lg(ctx, 0, -3, 4, 2, '#f1d489', '#8a6a2e'); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
    } else if (wpn === 'bow') {
      const pull = atk;
      const hx = 8.8, hy = -25.2;
      const px = hx - 3.2 - pull * 4.8;
      sleeveArm(ctx, -1.8, -32.8, px + 1.0, hy + 0.6, rB, skin, false);
      sleeveArm(ctx, 2.2, -33.2, hx, hy, rT, skin, false);
      ctx.save(); ctx.translate(hx, hy);
      ctx.lineCap = 'round';
      // 각궁(활)
      ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(-1.0, -12.4); ctx.quadraticCurveTo(8.4, -6.4, 8.8, 0); ctx.quadraticCurveTo(8.4, 6.4, -1.0, 12.4); ctx.stroke();
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(-1.0, -12.4); ctx.quadraticCurveTo(8.4, -6.4, 8.8, 0); ctx.quadraticCurveTo(8.4, 6.4, -1.0, 12.4); ctx.stroke();
      ctx.strokeStyle = '#c5a66e'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-3.4, -13.2); ctx.lineTo(-1.0, -12.4); ctx.moveTo(-3.4, 13.2); ctx.lineTo(-1.0, 12.4); ctx.stroke();
      // 활시위
      ctx.strokeStyle = '#efe6d0'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-1.0, -12.4); ctx.lineTo(px - hx, 0); ctx.lineTo(-1.0, 12.4); ctx.stroke();
      if (pull > 0.06) {
        ctx.strokeStyle = '#3d2a18'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(px - hx, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.fillStyle = '#e8eedf';
        ctx.beginPath(); ctx.moveTo(14.6, 0); ctx.lineTo(10.4, -1.6); ctx.lineTo(10.4, 1.6); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (wpn === 'gun') {
      const rec = atk * 2.4;
      sleeveArm(ctx, -2.2, -33.0, 1.4, -21.6, rB, skin, false);
      sleeveArm(ctx, 2.2, -33.2, 4.8 - rec, -24.8, rT, skin, false);
      ctx.save(); ctx.translate(4.4 - rec, -25.4); ctx.rotate(-0.14);
      // 개머리판
      ctx.beginPath(); ctx.moveTo(-11.5, 4.4); ctx.lineTo(-4.0, 1.4); ctx.lineTo(1.6, -1.4); ctx.lineTo(1.6, 2.4); ctx.lineTo(-8.4, 6.4); ctx.closePath();
      ctx.fillStyle = lg(ctx, -11, 1, 2, 6, '#96693c', '#5a3c20'); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
      // 총열
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(0.6, -0.2); ctx.lineTo(24.5, -0.6); ctx.stroke();
      ctx.strokeStyle = '#565c63'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(0.6, -0.2); ctx.lineTo(24.5, -0.6); ctx.stroke();
      ctx.strokeStyle = '#c5a66e'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(13.4, -1.4); ctx.lineTo(13.4, 0.8); ctx.stroke();
      // 화승(불씨)
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(7.2, -1.0); ctx.quadraticCurveTo(10.2, -5.2, 13.6, -2.0); ctx.stroke();
      const gl = 0.55 + 0.45 * Math.sin(t * 11);
      ctx.fillStyle = `rgba(255,150,60,${gl.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(14.0, -2.2, 1.4, 0, TAU); ctx.fill();
      if (atk > 0.5) {
        const a = (atk - 0.5) / 0.5;
        const g2 = ctx.createRadialGradient(27, -0.6, 0.4, 27, -0.6, 6);
        g2.addColorStop(0, `rgba(255,236,170,${(0.95 * a).toFixed(2)})`);
        g2.addColorStop(0.45, `rgba(255,160,70,${(0.7 * a).toFixed(2)})`);
        g2.addColorStop(1, 'rgba(120,110,100,0)');
        ctx.fillStyle = g2;
        ctx.beginPath(); ctx.arc(27, -0.6, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(220,214,200,${(0.3 * a).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(31, -3.4 - a * 2, 3.4, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else if (wpn === 'staff') {
      // 산승 육환장(석장)
      const hx = 6.2, hy = -24.2 + atk * 1.5;
      sleeveArm(ctx, -2.0, -33.0, hx - 3.4, hy + 4.8, rB, skin, true);
      sleeveArm(ctx, 2.0, -33.2, hx, hy, rT, skin, true);
      const topX = hx + 1.6, topY = -48.4 - atk * 3.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(hx - 2.8, -5.2); ctx.lineTo(topX, topY); ctx.stroke();
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hx - 2.8, -5.2); ctx.lineTo(topX, topY); ctx.stroke();
      const glowA = 0.22 + 0.1 * Math.sin(t * 4);
      const gg = ctx.createRadialGradient(topX, topY - 4.2, 0.5, topX, topY - 4.2, 9);
      gg.addColorStop(0, `rgba(255,225,140,${glowA.toFixed(2)})`);
      gg.addColorStop(1, 'rgba(255,225,140,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(topX, topY - 4.2, 9, 0, TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(topX, topY - 4.2, 4.3, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#e2be68'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(topX, topY - 4.2, 4.3, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#e2be68'; ctx.strokeStyle = '#6a4d1f'; ctx.lineWidth = 0.5;
      [-1, 0, 1].forEach(i => {
        const rx = topX + i * 3.4, ry = topY - 1.0 + Math.abs(i) * 1.3 + Math.sin(t * 5 + i) * 0.5;
        ctx.beginPath(); ctx.arc(rx, ry, 1.4, 0, TAU); ctx.fill(); ctx.stroke();
      });
    } else if (wpn === 'orb') {
      // 산수술사: 기력(MP)을 다루는 지팡이 + 푸른 기운
      const hx = 6.0, hy = -24.6;
      sleeveArm(ctx, -2.0, -33.0, hx - 3.0, hy + 4.4, rB, skin, true);
      sleeveArm(ctx, 2.0, -33.2, hx, hy, rT, skin, true);
      const topX = hx + 2.0, topY = -48.8 - atk * 2.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(hx - 2.4, -4.8); ctx.lineTo(topX, topY); ctx.stroke();
      ctx.strokeStyle = '#4c6a78'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(hx - 2.4, -4.8); ctx.lineTo(topX, topY); ctx.stroke();
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.4);
      const ox = topX + 0.4, oy = topY - 4.6;
      const gg = ctx.createRadialGradient(ox, oy, 0.6, ox, oy, 11);
      gg.addColorStop(0, `rgba(150,230,255,${(0.55 + 0.2 * pulse).toFixed(2)})`);
      gg.addColorStop(1, 'rgba(90,190,255,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(ox, oy, 11, 0, TAU); ctx.fill();
      // 초승달 받침
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(ox, oy, 5.4, Math.PI * 0.58, Math.PI * 1.42); ctx.stroke();
      ctx.strokeStyle = '#d9c48c'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(ox, oy, 5.4, Math.PI * 0.58, Math.PI * 1.42); ctx.stroke();
      // 기력 구슬
      const og = ctx.createRadialGradient(ox - 1.2, oy - 1.4, 0.3, ox, oy, 3.8);
      og.addColorStop(0, '#f4fdff');
      og.addColorStop(0.45, '#7fe2ff');
      og.addColorStop(1, '#1f78b4');
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(ox, oy, 3.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#0c2a40'; ctx.lineWidth = 0.7; ctx.stroke();
      // 도는 기운 알갱이
      for (let k = 0; k < 2; k++) {
        const a = t * 2.6 + k * Math.PI;
        ctx.fillStyle = 'rgba(165,235,255,0.9)';
        ctx.beginPath(); ctx.arc(ox + Math.cos(a) * 6.4, oy + Math.sin(a) * 2.6, 0.9, 0, TAU); ctx.fill();
      }
    } else if (wpn === 'saber') {
      const a = lerp(-1.22, 0.18, atk);
      const hx = 5.6, hy = -24.2;
      sleeveArm(ctx, -2.0, -33.0, 2.6, -22.4, rB, skin, false);
      sleeveArm(ctx, 2.2, -33.0, hx, hy, rT, skin, false);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(a);
      ctx.fillStyle = '#4a3020'; ctx.fillRect(-2.6, -1.3, 4.4, 2.6);
      ctx.beginPath(); ctx.moveTo(1.6, -2.0); ctx.quadraticCurveTo(12, -4.2, 20, -0.4); ctx.quadraticCurveTo(11.4, -0.2, 1.6, 2.0); ctx.closePath();
      ctx.fillStyle = lg(ctx, 0, -3, 19, 1, '#e3e8ea', '#8d989f'); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.restore();
    } else if (wpn === 'club') {
      const a = lerp(-1.05, 0.15, atk);
      const hx = 5.4, hy = -24.0;
      const dx = Math.cos(a), dy = Math.sin(a);
      sleeveArm(ctx, -2.0, -33.0, 2.4, -22.6, rB, skin, false);
      sleeveArm(ctx, 2.2, -33.0, hx, hy, rT, skin, false);
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dx * 15, hy + dy * 15); ctx.stroke();
      ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dx * 15, hy + dy * 15); ctx.stroke();
      ctx.fillStyle = '#9a7144'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(hx + dx * 16.4, hy + dy * 16.4, 2.9, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      sleeveArm(ctx, -2.0, -33.0, 1.6, -22.0, rB, skin, false);
      sleeveArm(ctx, 2.0, -33.0, 5.4, -22.0, rT, skin, false);
    }
  }

  function drawHumanoid(ctx, H, o) {
    const s = H.scale || 1;
    ctx.save();
    ctx.scale(s, s);
    const moving = !!o.moving;
    const phase = o.phase || 0;
    const atk = o.attackAnim || 0;
    const t = o.time || 0;
    const stride = moving ? Math.sin(phase) * 3.3 : 0;

    // ── 다리 / 치마
    if (H.skirt) {
      ctx.beginPath();
      ctx.moveTo(-4.6, -24.5); ctx.lineTo(4.6, -24.5);
      ctx.quadraticCurveTo(8.6, -12, 8.9 + stride * 0.35, -1.6);
      ctx.quadraticCurveTo(0, 0.4, -8.9 + stride * 0.35, -1.6);
      ctx.quadraticCurveTo(-8.6, -12, -4.6, -24.5);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, -8, -24, 8, -1, H.skirt[0], H.skirt[1]); ctx.fill();
      stroke(ctx, INK, 1.2);
      ctx.strokeStyle = 'rgba(18,12,8,0.28)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-1.9, -22); ctx.quadraticCurveTo(-3.1, -12, -3.5, -2.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2.0, -22); ctx.quadraticCurveTo(3.1, -12, 3.7, -2.4); ctx.stroke();
      ctx.fillStyle = '#2a1d15';
      ctx.beginPath(); ctx.ellipse(3.2 + stride, -1.2, 2.6, 1.4, 0, 0, TAU); ctx.fill();
    } else {
      drawLeg(ctx, -2.8, -17.6, -2.8 + stride * 1.05, -2.4, H.pants[1], 4.4);
      drawLeg(ctx, 2.8, -17.6, 2.8 - stride * 1.05, -2.4, H.pants[0], 4.6);
      drawBoot(ctx, -2.8 + stride * 1.05, -1.7, H.boots);
      drawBoot(ctx, 2.8 - stride * 1.05, -1.7, H.boots);
    }

    // ── 상체 (두루마기/군복)
    ctx.beginPath();
    ctx.moveTo(-6.4, -35.0);
    ctx.quadraticCurveTo(-7.5, -29, -7.2, -23.5);
    ctx.lineTo(-7.9, -10.8);
    ctx.quadraticCurveTo(0, -8.8, 7.9, -10.8);
    ctx.lineTo(7.2, -23.5);
    ctx.quadraticCurveTo(7.5, -29, 6.4, -35.0);
    ctx.quadraticCurveTo(0, -37.2, -6.4, -35.0);
    ctx.closePath();
    ctx.fillStyle = lg(ctx, -7, -36, 7, -10, H.robe[0], H.robe[1]); ctx.fill();
    stroke(ctx, INK, 1.3);
    // 옷자락 음영
    ctx.strokeStyle = 'rgba(0,0,0,0.24)'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-7.4, -13.4); ctx.quadraticCurveTo(0, -11.5, 7.4, -13.4); ctx.stroke();
    if (H.frontLine) {
      ctx.strokeStyle = 'rgba(14,9,6,0.4)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(1.4, -33.6); ctx.quadraticCurveTo(2.0, -24, 2.4, -10.2); ctx.stroke();
    }
    // 고름(허리띠)
    if (H.sash) {
      ctx.fillStyle = H.sash; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.rect(-7.2, -23.6, 14.6, 3.4); ctx.fill(); ctx.stroke();
      if (H.sashTail) {
        ctx.beginPath(); ctx.moveTo(2.2, -20.4); ctx.lineTo(3.8, -20.4); ctx.lineTo(4.8, -13.4); ctx.lineTo(2.6, -13.8); ctx.closePath();
        ctx.fillStyle = H.sash; ctx.fill(); ctx.stroke();
      }
    }
    // 깃
    if (H.collar) {
      ctx.strokeStyle = H.collar; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2.8, -36.0); ctx.lineTo(0.9, -28.4); ctx.lineTo(3.1, -36.0); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,14,10,0.5)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(-0.4, -36.4); ctx.lineTo(0.9, -33.4); ctx.lineTo(0.4, -36.4); ctx.stroke();
    }
    // 망토/수건(산적 등)
    if (H.rag) {
      ctx.fillStyle = H.rag[0]; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-6.6, -34.6); ctx.lineTo(6.6, -34.6); ctx.lineTo(7.4, -24.4); ctx.lineTo(-7.4, -24.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // ── 머리
    ctx.beginPath(); ctx.arc(0, -41.0, 4.7, 0, TAU);
    ctx.fillStyle = lg(ctx, -3, -45, 3, -37, H.skin[0], H.skin[1]); ctx.fill();
    stroke(ctx, INK, 1.2);
    // 얼굴 힌트(오른쪽 응시)
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.arc(1.9, -41.2, 0.72, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,16,0.7)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(0.9, -43.0); ctx.lineTo(2.8, -42.8); ctx.stroke();
    if (H.beard) {
      ctx.fillStyle = H.beard; ctx.beginPath();
      ctx.moveTo(-1.6, -38.2); ctx.quadraticCurveTo(1.2, -36.0, 3.6, -38.6); ctx.quadraticCurveTo(1.0, -37.8, -1.6, -38.2); ctx.closePath(); ctx.fill();
    }
    drawHat(ctx, H.hat, H, t);

    // ── 팔 + 무기
    drawWeapon(ctx, H.weapon || 'none', H, o, atk, t);

    ctx.restore();
  }

  // ══════════════════════════════════════════════════════════════
  //  STYLES
  // ══════════════════════════════════════════════════════════════
  const SKIN = ['#f0d0a8', '#c79b6e'];
  const STYLES = {
    hero: { robe: ['#43719f', '#26476d'], sash: '#e3d6b8', sashTail: true, collar: '#f6eedb', pants: ['#2c3644', '#1b212b'], skin: SKIN, hat: 'gat', weapon: 'bow', frontLine: true, boots: '#1d1611' },
    spear: { robe: ['#4c6b8e', '#2c4361'], sash: '#b8965a', collar: '#e9e0cb', pants: ['#333c48', '#20262f'], skin: SKIN, hat: 'helmet', weapon: 'spear', frontLine: true, boots: '#1d1611' },
    shield: { robe: ['#5e6759', '#3a4137'], sash: '#a3844f', collar: '#e4dcc7', pants: ['#33392f', '#20241d'], skin: SKIN, hat: 'helmet', weapon: 'shield', frontLine: true, boots: '#1d1611' },
    archer: { robe: ['#616f51', '#3a4632'], sash: '#b8965a', sashTail: true, collar: '#e9e0cb', pants: ['#373d2f', '#22261c'], skin: SKIN, hat: 'gat', weapon: 'bow', frontLine: true, boots: '#1d1611' },
    gunner: { robe: ['#615a4b', '#3a352c'], sash: '#8a6a3e', collar: '#e4dcc7', pants: ['#35302a', '#211d19'], skin: SKIN, hat: 'gat', weapon: 'gun', frontLine: true, boots: '#1d1611' },
    monk: { robe: ['#dda843', '#a46f1f'], sash: '#8a5a1f', sashTail: true, collar: '#f3e5c4', pants: ['#8a6422', '#5e4214'], skin: SKIN, hat: 'bald', weapon: 'staff', frontLine: false, boots: '#3a2a16' },
    mpmonk: { robe: ['#e9efec', '#9fb4bd'], sash: '#3d8ea8', sashTail: true, collar: '#3f7a8c', pants: ['#6f8d99', '#48626d'], skin: SKIN, hat: 'sagat', weapon: 'orb', frontLine: false, boots: '#2a3a42' },
    banditA: { robe: ['#806c53', '#4d3e2e'], sash: '#7a2a22', collar: null, pants: ['#3a3027', '#241e18'], skin: ['#d9b68e', '#a67e58'], hat: 'headband', bandCol: '#c9b98f', weapon: 'club', frontLine: true, boots: '#201710' },
    banditB: { robe: ['#6c5a48', '#44372a'], sash: '#6a4a2a', collar: null, pants: ['#332a22', '#201a15'], skin: ['#d2ae86', '#9c7550'], hat: 'bandana', bandCol: '#8b2f26', weapon: 'saber', frontLine: true, boots: '#201710', beard: '#2a1e15' },
    banditBoss: { robe: ['#6e3b2e', '#3c2019'], sash: '#c5a04a', sashTail: true, collar: null, pants: ['#2e2520', '#1b1613'], skin: ['#d2ae86', '#9c7550'], hat: 'horned', weapon: 'saber', frontLine: true, boots: '#1a130e', beard: '#2a1e15', rag: ['#4a3327', '#2c1e17'], scale: 1.2 },
    marauderA: { robe: ['#6b5334', '#3a2b1a'], sash: '#8a2f22', sashTail: true, collar: null, pants: ['#33281e', '#1f1712'], skin: ['#d4ad84', '#9c7550'], hat: 'fur', furCol: ['#96744c', '#4f3620'], weapon: 'saber', frontLine: true, boots: '#1c130d', beard: '#2a1e15', scale: 1.06 },
    marauderB: { robe: ['#5c4a3a', '#30261c'], sash: '#b08a3e', collar: null, pants: ['#2e251d', '#1a1410'], skin: ['#cfa982', '#96714c'], hat: 'fur', furCol: ['#7a5c3c', '#3e2a18'], weapon: 'club', frontLine: true, boots: '#1a120c', rag: ['#4a3a2a', '#2a2018'] },
    wokouA: { robe: ['#3f5a66', '#22343c'], sash: '#d8cfb8', collar: null, pants: ['#2c2a2a', '#181616'], skin: ['#dcb48c', '#a37b56'], hat: 'bandana', bandCol: '#c9bea0', weapon: 'saber', frontLine: true, boots: '#18110c' },
    wokouB: { robe: ['#59463a', '#2f241d'], sash: '#9b3f32', collar: null, pants: ['#2b2521', '#181412'], skin: ['#d2ab84', '#9a744f'], hat: 'topknot', weapon: 'saber', frontLine: true, boots: '#18110c', rag: ['#3f4a52', '#232a30'] },
    villagerMan: { robe: ['#d9ceb4', '#a3957a'], sash: '#6f5a3a', collar: '#f2ead8', pants: ['#4a4336', '#2c281f'], skin: SKIN, hat: 'gat', weapon: 'none', frontLine: true },
    villagerWoman: { robe: ['#f0e6cf', '#cdbf9f'], skirt: ['#3f5d82', '#263a55'], skin: SKIN, hat: 'bun', weapon: 'none', collar: '#fbf4e4', sash: '#8a3b2e' }
  };

  // ══════════════════════════════════════════════════════════════
  //  ENEMY CREATURES
  // ══════════════════════════════════════════════════════════════
  function drawBoar(ctx, o) {
    const ph = o.phase || 0, moving = !!o.moving, atk = o.attackAnim || 0;
    const st = moving ? Math.sin(ph) * 3.0 : 0;
    const lunge = atk * 2.5;
    ctx.save(); ctx.translate(lunge, 0);
    // 다리(뒤)
    ctx.lineCap = 'round';
    const leg = (x0, x1, col, w) => {
      ctx.strokeStyle = INK; ctx.lineWidth = w + 1.6; ctx.beginPath(); ctx.moveTo(x0, -8); ctx.lineTo(x1, -1); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, -8); ctx.lineTo(x1, -1); ctx.stroke();
    };
    leg(-6.5, -6.5 - st, '#3a2518', 3.2);
    leg(6.8, 6.8 + st, '#3a2518', 3.2);
    // 몸통
    ctx.beginPath(); ctx.ellipse(-1, -12.2, 14.2, 8.6, -0.04, 0, TAU);
    ctx.fillStyle = lg(ctx, -6, -22, 4, -4, '#7a5338', '#3c2618'); ctx.fill();
    stroke(ctx, INK, 1.7);
    // 등 털 능선
    ctx.fillStyle = '#2c1b11'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-13.4, -15.2); ctx.lineTo(-10.6, -19.8); ctx.lineTo(-8.2, -17.2); ctx.lineTo(-5.4, -22.4); ctx.lineTo(-2.0, -19.6);
    ctx.lineTo(1.4, -23.4); ctx.lineTo(4.6, -20.4); ctx.lineTo(8.2, -19.2); ctx.lineTo(6.8, -16.4); ctx.lineTo(-12.4, -13.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 배 밝은 털
    ctx.fillStyle = 'rgba(190,150,110,0.28)';
    ctx.beginPath(); ctx.ellipse(1.4, -7.8, 9.4, 2.6, -0.04, 0, TAU); ctx.fill();
    // 머리 + 주둥이
    ctx.beginPath();
    ctx.moveTo(8.6, -18.6); ctx.quadraticCurveTo(15.6, -18.8, 21.2, -13.8);
    ctx.lineTo(21.4, -8.6); ctx.quadraticCurveTo(15.4, -5.6, 8.4, -6.8); ctx.closePath();
    ctx.fillStyle = lg(ctx, 8, -19, 20, -7, '#7c563a', '#452c1c'); ctx.fill(); stroke(ctx, INK, 1.6);
    // 귀
    ctx.fillStyle = '#4a3020'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(9.4, -17.8); ctx.lineTo(7.6, -23.4); ctx.lineTo(13.2, -19.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 주둥이 코판
    ctx.beginPath(); ctx.ellipse(21.2, -10.6, 2.2, 3.0, 0.12, 0, TAU); ctx.fillStyle = '#c7907a'; ctx.fill(); stroke(ctx, INK, 0.9);
    ctx.fillStyle = '#4a271c';
    ctx.beginPath(); ctx.arc(21.6, -11.4, 0.55, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(21.4, -9.4, 0.55, 0, TAU); ctx.fill();
    // 엄니
    ctx.strokeStyle = '#f3ead2'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(18.2, -7.4); ctx.quadraticCurveTo(20.6, -9.2, 20.2, -13.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16.4, -7.0); ctx.quadraticCurveTo(17.8, -8.4, 17.8, -11.2); ctx.stroke();
    // 눈
    ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.arc(14.6, -14.4, 0.95, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)'; ctx.beginPath(); ctx.arc(14.9, -14.7, 0.35, 0, TAU); ctx.fill();
    // 앞다리
    leg(9.6, 9.6 + st * 0.7 - lunge * 0.4, '#4a2f1e', 3.4);
    leg(2.2, 2.2 - st * 0.8, '#4a2f1e', 3.2);
    // 꼬리
    ctx.strokeStyle = '#3c2618'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-15.0, -13.8); ctx.quadraticCurveTo(-18.4, -14.6 + Math.sin(ph * 2) * 1.2, -18.0, -17.6); ctx.stroke();
    ctx.restore();
  }

  function drawWolf(ctx, o) {
    const ph = o.phase || 0, moving = !!o.moving, atk = o.attackAnim || 0;
    const st = moving ? Math.sin(ph * 1.25) * 4.2 : 0;
    const lunge = atk * 3;
    ctx.save(); ctx.translate(lunge, 0);
    ctx.lineCap = 'round';
    // 꼬리(뒤)
    ctx.strokeStyle = INK; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(-12.4, -14.4); ctx.quadraticCurveTo(-19.4, -12.6 + Math.sin(ph * 1.6) * 1.8, -21.2, -18.4 + Math.sin(ph * 1.6) * 1.2); ctx.stroke();
    ctx.strokeStyle = '#5b5852'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-12.4, -14.4); ctx.quadraticCurveTo(-19.4, -12.6 + Math.sin(ph * 1.6) * 1.8, -21.2, -18.4 + Math.sin(ph * 1.6) * 1.2); ctx.stroke();
    // 뒷다리
    const leg = (x0, y0, x1, y1, col, w) => {
      ctx.strokeStyle = INK; ctx.lineWidth = w + 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    };
    leg(-7.6, -13.6, -8.4 - st, -1.2, '#4c4a45', 2.6);
    leg(7.4, -14.2, 7.8 + st, -1.2, '#55534d', 2.6);
    // 몸통
    ctx.beginPath(); ctx.ellipse(-0.6, -13.8, 13.4, 6.6, -0.02, 0, TAU);
    ctx.fillStyle = lg(ctx, -4, -21, 2, -7, '#8e8b83', '#4a4842'); ctx.fill(); stroke(ctx, INK, 1.6);
    // 등 털
    ctx.fillStyle = '#3f3d38';
    ctx.beginPath(); ctx.moveTo(-11.6, -17.4); ctx.lineTo(-8.4, -20.6); ctx.lineTo(-6.2, -18.4); ctx.lineTo(-3.4, -21.6); ctx.lineTo(-0.6, -19.0); ctx.lineTo(2.4, -21.2); ctx.lineTo(5.4, -18.6); ctx.lineTo(7.6, -16.4); ctx.lineTo(-11.0, -15.8); ctx.closePath(); ctx.fill();
    // 배
    ctx.fillStyle = 'rgba(225,215,195,0.35)';
    ctx.beginPath(); ctx.ellipse(-0.6, -9.8, 9.6, 2.4, 0, 0, TAU); ctx.fill();
    // 목 + 머리
    ctx.beginPath(); ctx.moveTo(8.2, -18.4); ctx.lineTo(11.4, -22.4); ctx.lineTo(16.4, -19.6); ctx.lineTo(13.8, -13.4); ctx.closePath();
    ctx.fillStyle = '#7a7770'; ctx.fill(); stroke(ctx, INK, 1.3);
    ctx.beginPath(); ctx.ellipse(14.8, -19.4, 5.2, 4.4, -0.25, 0, TAU);
    ctx.fillStyle = lg(ctx, 10, -24, 18, -15, '#97948c', '#5a5750'); ctx.fill(); stroke(ctx, INK, 1.5);
    // 주둥이
    ctx.beginPath(); ctx.moveTo(17.4, -20.2); ctx.lineTo(24.4, -16.6); ctx.lineTo(22.4, -14.4); ctx.lineTo(16.4, -16.0); ctx.closePath();
    ctx.fillStyle = '#77746d'; ctx.fill(); stroke(ctx, INK, 1.2);
    // 코끝
    ctx.fillStyle = '#201a16'; ctx.beginPath(); ctx.arc(24.2, -16.2, 1.2, 0, TAU); ctx.fill();
    // 귀
    ctx.fillStyle = '#5c5952'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(11.4, -22.4); ctx.lineTo(10.6, -28.6); ctx.lineTo(14.8, -24.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15.6, -23.4); ctx.lineTo(16.6, -28.4); ctx.lineTo(18.6, -22.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 눈(호박색)
    ctx.fillStyle = '#f0b23e'; ctx.beginPath(); ctx.arc(15.6, -20.4, 1.05, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.arc(15.9, -20.4, 0.5, 0, TAU); ctx.fill();
    // 입 + 이빨
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(19.2, -15.4); ctx.lineTo(22.8, -15.4); ctx.stroke();
    ctx.fillStyle = '#f3ead2'; ctx.beginPath(); ctx.moveTo(19.8, -15.4); ctx.lineTo(20.5, -13.4); ctx.lineTo(21.2, -15.4); ctx.closePath(); ctx.fill();
    // 앞다리
    leg(10.2, -13.8, 11.2 + st * 0.6, -1.2, '#5f5c55', 2.6);
    leg(5.4, -12.8, 4.4 - st * 0.8, -1.2, '#53504a', 2.6);
    ctx.restore();
  }

  function drawBear(ctx, o) {
    const ph = o.phase || 0, moving = !!o.moving, atk = o.attackAnim || 0;
    const st = moving ? Math.sin(ph * 0.9) * 3.0 : 0;
    const rear = atk * 2.0;
    ctx.save(); ctx.translate(rear, 0);
    ctx.lineCap = 'round';
    // 뒷다리
    const leg = (x0, x1, col, w) => {
      ctx.strokeStyle = INK; ctx.lineWidth = w + 2.2; ctx.beginPath(); ctx.moveTo(x0, -14); ctx.lineTo(x1, -1.4); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, -14); ctx.lineTo(x1, -1.4); ctx.stroke();
    };
    leg(-10.5, -10.5 - st, '#241a13', 7.2);
    leg(8.2, 8.2 + st, '#2a1e16', 7.2);
    // 몸통
    ctx.beginPath(); ctx.ellipse(-1.6, -21.4, 20.4, 13.4, -0.03, 0, TAU);
    ctx.fillStyle = lg(ctx, -8, -34, 4, -8, '#46352a', '#1f1610'); ctx.fill(); stroke(ctx, INK, 1.9);
    // 어깨 혹
    ctx.beginPath(); ctx.ellipse(7.4, -30.4, 9.2, 7.4, 0.1, 0, TAU);
    ctx.fillStyle = '#3a2b21'; ctx.fill(); stroke(ctx, INK, 1.5);
    // 털결
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.9;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-15 + i * 5.2, -29.6 + (i % 2) * 1.4); ctx.quadraticCurveTo(-14 + i * 5.2, -24, -15.4 + i * 5.2, -19.4); ctx.stroke();
    }
    // 머리
    ctx.beginPath(); ctx.ellipse(17.4, -35.4, 8.8, 8.0, 0.08, 0, TAU);
    ctx.fillStyle = lg(ctx, 12, -42, 22, -28, '#4a382c', '#231912'); ctx.fill(); stroke(ctx, INK, 1.7);
    // 귀
    ctx.fillStyle = '#33251c'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(12.4, -42.8, 3.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(20.8, -43.2, 3.1, 0, TAU); ctx.fill(); ctx.stroke();
    // 주둥이
    ctx.beginPath(); ctx.ellipse(24.2, -32.6, 4.6, 3.7, 0.12, 0, TAU);
    ctx.fillStyle = lg(ctx, 20, -36, 27, -29, '#8a6c54', '#5e4535'); ctx.fill(); stroke(ctx, INK, 1.2);
    ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.ellipse(27.4, -33.6, 1.6, 1.2, 0, 0, TAU); ctx.fill();
    // 입
    ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(22.0, -30.4); ctx.quadraticCurveTo(24.6, -29.4, 27.0, -31.2); ctx.stroke();
    // 눈
    ctx.fillStyle = '#0e0a07'; ctx.beginPath(); ctx.arc(19.4, -36.6, 1.05, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,200,0.8)'; ctx.beginPath(); ctx.arc(19.7, -36.9, 0.36, 0, TAU); ctx.fill();
    // 앞발 + 발톱
    ctx.strokeStyle = INK; ctx.lineWidth = 10.4;
    ctx.beginPath(); ctx.moveTo(10.2, -20.4); ctx.lineTo(13.2 + st * 0.5, -3.2); ctx.stroke();
    ctx.strokeStyle = '#33251c'; ctx.lineWidth = 7.6;
    ctx.beginPath(); ctx.moveTo(10.2, -20.4); ctx.lineTo(13.2 + st * 0.5, -3.2); ctx.stroke();
    ctx.fillStyle = '#e6dcc4';
    [-2.4, 0, 2.4].forEach(dx => {
      ctx.beginPath(); ctx.moveTo(13.2 + st * 0.5 + dx - 0.9, -2.8); ctx.lineTo(13.2 + st * 0.5 + dx, -0.2); ctx.lineTo(13.2 + st * 0.5 + dx + 0.9, -2.8); ctx.closePath(); ctx.fill();
    });
    // 다른 앞발
    ctx.strokeStyle = INK; ctx.lineWidth = 9.4;
    ctx.beginPath(); ctx.moveTo(15.6, -26.4); ctx.lineTo(18.4 + atk * 4, -15.4 - atk * 5); ctx.stroke();
    ctx.strokeStyle = '#3a2b21'; ctx.lineWidth = 6.8;
    ctx.beginPath(); ctx.moveTo(15.6, -26.4); ctx.lineTo(18.4 + atk * 4, -15.4 - atk * 5); ctx.stroke();
    ctx.restore();
  }

  // 들개: 회색늑대보다 작고 갈색 털의 야생 개
  function drawHound(ctx, o) {
    ctx.save();
    ctx.scale(0.74, 0.74);
    drawBeastWolf(ctx, o, { tail: ['#5a4630', '#33271a'], body: ['#8a6c48', '#4e3a26'], back: '#3c2c1b', belly: 'rgba(215,190,150,0.34)', neck: '#7a5e3e', head: ['#96764f', '#57412b'], muzzle: '#7a5e40', ear: '#4a3520', legA: '#5a452e', legB: '#4e3b27', eye: '#e8b040' });
    ctx.restore();
  }

  // 호랑이: 늑대 골격에 주황 털 + 검은 줄무늬, 체구 1.5배
  function drawTiger(ctx, o) {
    ctx.save();
    ctx.scale(1.42, 1.42);
    drawBeastWolf(ctx, o, { tail: ['#c98a3a', '#8a5620'], body: ['#d79a45', '#9a5f24'], back: '#7a4517', belly: 'rgba(248,232,200,0.55)', neck: '#c98a3a', head: ['#e0a54d', '#a06628'], muzzle: '#f0e2c4', ear: '#7a4517', legA: '#b47a30', legB: '#a06a28', eye: '#f5d44a', stripes: true });
    ctx.restore();
  }

  // 늑대/들개/호랑이 공용 사족 짐승 드로잉 (palette로 털색 교체)
  function drawBeastWolf(ctx, o, P) {
    const ph = o.phase || 0, moving = !!o.moving, atk = o.attackAnim || 0;
    const st = moving ? Math.sin(ph * 1.25) * 4.2 : 0;
    const lunge = atk * 3;
    ctx.save(); ctx.translate(lunge, 0);
    ctx.lineCap = 'round';
    // 꼬리(뒤)
    const sw = Math.sin(ph * 1.6) * 1.6;
    ctx.strokeStyle = INK; ctx.lineWidth = 5.6;
    ctx.beginPath(); ctx.moveTo(-12.4, -14.4); ctx.quadraticCurveTo(-19.4, -12.6 + sw, -21.2, -18.4 + sw * 0.7); ctx.stroke();
    ctx.strokeStyle = P.tail[0]; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-12.4, -14.4); ctx.quadraticCurveTo(-19.4, -12.6 + sw, -21.2, -18.4 + sw * 0.7); ctx.stroke();
    // 뒷다리
    const leg = (x0, y0, x1, y1, col, w) => {
      ctx.strokeStyle = INK; ctx.lineWidth = w + 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    };
    leg(-7.6, -13.6, -8.4 - st, -1.2, P.legB, 2.8);
    leg(7.4, -14.2, 7.8 + st, -1.2, P.legA, 2.8);
    // 몸통
    ctx.beginPath(); ctx.ellipse(-0.6, -13.8, 13.6, 6.8, -0.02, 0, TAU);
    ctx.fillStyle = lg(ctx, -4, -21, 2, -7, P.body[0], P.body[1]); ctx.fill(); stroke(ctx, INK, 1.7);
    // 등 털 능선
    ctx.fillStyle = P.back;
    ctx.beginPath(); ctx.moveTo(-11.6, -17.4); ctx.lineTo(-8.4, -20.8); ctx.lineTo(-6.2, -18.4); ctx.lineTo(-3.4, -21.8); ctx.lineTo(-0.6, -19.0); ctx.lineTo(2.4, -21.4); ctx.lineTo(5.4, -18.6); ctx.lineTo(7.6, -16.4); ctx.lineTo(-11.0, -15.8); ctx.closePath(); ctx.fill();
    // 줄무늬(호랑이)
    if (P.stripes) {
      ctx.strokeStyle = 'rgba(26,16,8,0.9)'; ctx.lineWidth = 1.5;
      [-8.6, -5.4, -2.2, 1.0, 4.2].forEach((sx, i) => {
        ctx.beginPath(); ctx.moveTo(sx, -19.6 + (i % 2) * 0.8); ctx.quadraticCurveTo(sx + 0.9, -14.4, sx - 0.4, -9.6); ctx.stroke();
      });
      ctx.strokeStyle = 'rgba(26,16,8,0.85)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(13.4, -22.8); ctx.lineTo(15.2, -18.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16.4, -22.4); ctx.lineTo(17.6, -19.2); ctx.stroke();
    }
    // 배
    ctx.fillStyle = P.belly;
    ctx.beginPath(); ctx.ellipse(-0.6, -9.8, 9.6, 2.4, 0, 0, TAU); ctx.fill();
    // 목 + 머리
    ctx.beginPath(); ctx.moveTo(8.2, -18.4); ctx.lineTo(11.4, -22.4); ctx.lineTo(16.4, -19.6); ctx.lineTo(13.8, -13.4); ctx.closePath();
    ctx.fillStyle = P.neck; ctx.fill(); stroke(ctx, INK, 1.3);
    ctx.beginPath(); ctx.ellipse(14.8, -19.4, 5.4, 4.5, -0.25, 0, TAU);
    ctx.fillStyle = lg(ctx, 10, -24, 18, -15, P.head[0], P.head[1]); ctx.fill(); stroke(ctx, INK, 1.5);
    // 주둥이
    ctx.beginPath(); ctx.moveTo(17.4, -20.2); ctx.lineTo(24.8, -16.6); ctx.lineTo(22.6, -14.2); ctx.lineTo(16.4, -16.0); ctx.closePath();
    ctx.fillStyle = P.muzzle; ctx.fill(); stroke(ctx, INK, 1.2);
    // 코끝
    ctx.fillStyle = '#201a16'; ctx.beginPath(); ctx.arc(24.6, -16.2, 1.25, 0, TAU); ctx.fill();
    // 귀
    ctx.fillStyle = P.ear; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(11.4, -22.4); ctx.lineTo(10.6, -28.8); ctx.lineTo(14.8, -24.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15.6, -23.4); ctx.lineTo(16.6, -28.6); ctx.lineTo(18.8, -22.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 눈
    ctx.fillStyle = P.eye; ctx.beginPath(); ctx.arc(15.6, -20.4, 1.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.arc(15.9, -20.4, 0.52, 0, TAU); ctx.fill();
    // 입 + 이빨
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(19.2, -15.4); ctx.lineTo(23.0, -15.4); ctx.stroke();
    ctx.fillStyle = '#f3ead2'; ctx.beginPath(); ctx.moveTo(19.8, -15.4); ctx.lineTo(20.5, -13.2); ctx.lineTo(21.2, -15.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(21.8, -15.4); ctx.lineTo(22.5, -13.6); ctx.lineTo(23.2, -15.4); ctx.closePath(); ctx.fill();
    // 앞다리
    leg(10.2, -13.8, 11.2 + st * 0.6, -1.2, P.legA, 2.8);
    leg(5.4, -12.8, 4.4 - st * 0.8, -1.2, P.legB, 2.8);
    ctx.restore();
  }

  // ══════════════════════════════════════════════════════════════
  //  SPECIAL ALLY UNITS: 화포, 기병, 우마차
  // ══════════════════════════════════════════════════════════════
  function drawCannon(ctx, o) {
    const atk = o.attackAnim || 0;
    const t = o.time || 0;
    const rec = atk * 4.2;
    // 포수(뒤)
    ctx.save(); ctx.translate(-14.5, 0); ctx.scale(0.86, 0.86);
    drawHumanoid(ctx, { ...STYLES.gunner, hat: 'helmet' }, { phase: o.phase, moving: o.moving, attackAnim: atk, time: t });
    ctx.restore();
    // 포대(나무 받침)
    ctx.fillStyle = lg(ctx, -18, -14, 16, -4, '#7c5a38', '#4a3320'); ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-19, -9.4); ctx.lineTo(14.5, -11.4); ctx.lineTo(15.4, -6.0); ctx.lineTo(-18.4, -3.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 바퀴(뒤쪽)
    drawWheel(ctx, -6.2, -6.6, 6.6, o.phase, false);
    // 포신
    ctx.save(); ctx.translate(-rec, 0);
    ctx.beginPath();
    ctx.moveTo(-12.4, -22.6); ctx.lineTo(22.6, -25.8); ctx.lineTo(23.2, -19.0); ctx.lineTo(-12.2, -15.6); ctx.closePath();
    ctx.fillStyle = lg(ctx, 0, -27, 0, -15, '#6b6f74', '#26282b'); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    // 포구 테
    ctx.beginPath(); ctx.ellipse(23.0, -22.4, 2.0, 3.4, 0.08, 0, TAU);
    ctx.fillStyle = '#1a1b1d'; ctx.fill(); ctx.strokeStyle = '#0c0c0d'; ctx.lineWidth = 1.2; ctx.stroke();
    // 놋쇠 테
    ctx.fillStyle = '#b9985a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-1.0, -23.6); ctx.lineTo(1.8, -23.9); ctx.lineTo(2.2, -17.2); ctx.lineTo(-0.6, -16.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14.4, -24.8); ctx.lineTo(17.0, -25.0); ctx.lineTo(17.4, -18.6); ctx.lineTo(14.8, -18.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 포신 하이라이트
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-10, -21.4); ctx.lineTo(20, -24.2); ctx.stroke();
    // 꼬리 고리
    ctx.fillStyle = '#3c3f43'; ctx.beginPath(); ctx.arc(-14.2, -19.2, 2.3, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    // 화승 불씨
    const gl = 0.5 + 0.5 * Math.sin(t * 9);
    ctx.fillStyle = `rgba(255,150,60,${(0.5 + 0.4 * gl).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(2.6, -25.4, 1.3, 0, TAU); ctx.fill();
    // 발사 섬광
    if (atk > 0.55) {
      const a = (atk - 0.55) / 0.45;
      const g = ctx.createRadialGradient(27, -22.4, 0.6, 27, -22.4, 8);
      g.addColorStop(0, `rgba(255,240,180,${(0.95 * a).toFixed(2)})`);
      g.addColorStop(0.5, `rgba(255,150,60,${(0.7 * a).toFixed(2)})`);
      g.addColorStop(1, 'rgba(110,100,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(27, -22.4, 8, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 바퀴(앞쪽)
    drawWheel(ctx, 5.4, -6.4, 7.2, o.phase, true);
  }

  function drawWheel(ctx, x, y, r, phase, front) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = front ? '#5a3d24' : '#3a2817'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = front ? '#8a6a3e' : '#5e462a'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(0, 0, r - 1.6, 0, TAU); ctx.stroke();
    // 바퀴살(굴림)
    const rot = (phase || 0) * 0.9;
    ctx.strokeStyle = front ? '#c5a66e' : '#7a6240'; ctx.lineWidth = 1.0;
    for (let i = 0; i < 6; i++) {
      const a = rot + (Math.PI / 6) + (i * Math.PI) / 3;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 1.2, Math.sin(a) * 1.2); ctx.lineTo(Math.cos(a) * (r - 1.4), Math.sin(a) * (r - 1.4)); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, TAU); ctx.fillStyle = '#c5a66e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
  }

  function drawHorse(ctx, o, look) {
    const ph = o.phase || 0, moving = !!o.moving;
    const st = moving ? Math.sin(ph * 1.3) * 4.0 : 0;
    ctx.lineCap = 'round';
    // 꼬리
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(-15.4, -22.4); ctx.quadraticCurveTo(-22.6, -19.4 + Math.sin(ph * 1.4) * 1.6, -24.4, -10.4 + Math.sin(ph * 1.4) * 1.2); ctx.stroke();
    ctx.strokeStyle = '#2e1c10'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-15.4, -22.4); ctx.quadraticCurveTo(-22.6, -19.4 + Math.sin(ph * 1.4) * 1.6, -24.4, -10.4 + Math.sin(ph * 1.4) * 1.2); ctx.stroke();
    // 뒷다리
    const leg = (x0, y0, x1, col, w) => {
      ctx.strokeStyle = INK; ctx.lineWidth = w + 1.8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, -1.4); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, -1.4); ctx.stroke();
      ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.ellipse(x1, -1.2, 2.2, 1.3, 0, 0, TAU); ctx.fill();
    };
    leg(-10.4, -16.4, -11.0 - st, look.dark, 3.6);
    leg(9.2, -16.4, 9.8 + st * 0.6, look.dark, 3.6);
    // 몸통
    ctx.beginPath(); ctx.ellipse(-0.8, -20.4, 16.2, 8.6, -0.03, 0, TAU);
    ctx.fillStyle = lg(ctx, -6, -29, 2, -11, look.body[0], look.body[1]); ctx.fill(); stroke(ctx, INK, 1.7);
    // 배 하이라이트
    ctx.fillStyle = 'rgba(215,175,130,0.22)';
    ctx.beginPath(); ctx.ellipse(0, -15.4, 11.4, 2.6, 0, 0, TAU); ctx.fill();
    // 앞다리
    leg(12.8, -17.4, 12.4 - st * 0.7, look.body[1], 3.4);
    leg(6.4, -17.2, 5.4 - st, look.dark, 3.4);
    // 목
    ctx.beginPath();
    ctx.moveTo(8.6, -24.4); ctx.lineTo(15.4, -36.6); ctx.lineTo(20.6, -35.6); ctx.lineTo(15.6, -20.4); ctx.lineTo(10.2, -18.6); ctx.closePath();
    ctx.fillStyle = look.body[0]; ctx.fill(); stroke(ctx, INK, 1.6);
    // 머리
    ctx.beginPath();
    ctx.moveTo(14.8, -37.2); ctx.lineTo(21.4, -39.4); ctx.lineTo(27.4, -32.2); ctx.lineTo(26.2, -29.0); ctx.lineTo(19.4, -31.6); ctx.lineTo(15.4, -34.6); ctx.closePath();
    ctx.fillStyle = look.body[0]; ctx.fill(); stroke(ctx, INK, 1.6);
    // 갈기
    ctx.strokeStyle = '#241710'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(10.6, -27.4); ctx.quadraticCurveTo(11.4, -33.4, 15.6, -38.0); ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(11.4, -30.6); ctx.lineTo(8.4, -29.4 + Math.sin(ph * 2) * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12.8, -34.4); ctx.lineTo(9.8, -33.6 + Math.sin(ph * 2 + 1) * 0.9); ctx.stroke();
    // 귀
    ctx.fillStyle = look.body[1]; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(16.2, -37.6); ctx.lineTo(15.2, -42.6); ctx.lineTo(18.6, -38.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 눈 + 고삐
    ctx.fillStyle = '#120c08'; ctx.beginPath(); ctx.arc(20.8, -35.6, 0.95, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(26.6, -31.4); ctx.lineTo(17.4, -33.2); ctx.lineTo(9.4, -30.0); ctx.stroke();
    // 콧등 하이라이트
    ctx.fillStyle = 'rgba(240,210,170,0.5)'; ctx.beginPath(); ctx.ellipse(25.4, -30.8, 1.2, 0.8, 0.4, 0, TAU); ctx.fill();
  }

  function drawCavalry(ctx, o) {
    const t = o.time || 0, atk = o.attackAnim || 0;
    drawHorse(ctx, o, { body: ['#80542f', '#492b17'], dark: '#3a2110' });
    // 안장천
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-7.4, -27.4); ctx.lineTo(7.4, -27.8); ctx.lineTo(7.0, -18.8); ctx.lineTo(-6.8, -18.6); ctx.closePath();
    ctx.fillStyle = lg(ctx, -7, -28, 7, -18, '#a8433a', '#6e2922'); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = '#d8bd7e'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-6.8, -24.6); ctx.lineTo(7.0, -24.8); ctx.stroke();
    ctx.restore();
    // 기수(안장 위)
    ctx.save(); ctx.translate(0.4, -26.0); ctx.scale(0.95, 0.95);
    drawHumanoid(ctx, { ...STYLES.spear, hat: 'helmet', weapon: 'saber' }, { phase: o.phase, moving: o.moving, attackAnim: atk, time: t });
    ctx.restore();
    // 붉은 군기
    const fl = Math.sin(t * 6 + (o.phase || 0)) * 2.6;
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-6.8, -30.4); ctx.lineTo(-6.4, -66.6); ctx.stroke();
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-6.8, -30.4); ctx.lineTo(-6.4, -66.6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6.4, -66.0); ctx.quadraticCurveTo(-16, -65.0 + fl, -27.4, -61.4 + fl * 1.4); ctx.lineTo(-25.2, -51.8 + fl * 1.2); ctx.quadraticCurveTo(-16, -54.4 + fl * 0.6, -6.2, -54.0); ctx.closePath();
    ctx.fillStyle = lg(ctx, -27, -66, -6, -52, '#b6433a', '#74261f'); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = '#e6cf95'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-11.4, -62.4); ctx.quadraticCurveTo(-15.4, -61.4 + fl, -19.6, -59.4 + fl * 1.2); ctx.stroke();
  }

  function drawCart(ctx, o) {
    const ph = o.phase || 0, moving = !!o.moving;
    const st = moving ? Math.sin(ph * 1.25) * 2.6 : 0;
    // 천막 덮개(뒤쪽 원통)
    ctx.beginPath();
    ctx.moveTo(-17.4, -20.6); ctx.lineTo(-17.4, -28.6);
    ctx.bezierCurveTo(-13.4, -36.6, 6.0, -36.8, 9.4, -28.6);
    ctx.lineTo(9.4, -20.6); ctx.closePath();
    ctx.fillStyle = lg(ctx, -14, -37, 8, -20, '#e3d5b2', '#a28f6b'); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    // 덮개 갈대 골
    ctx.strokeStyle = 'rgba(60,44,24,0.35)'; ctx.lineWidth = 0.8;
    [-11, -5.6, -0.2, 5.2].forEach(x => {
      ctx.beginPath(); ctx.moveTo(x, -32.4 + Math.abs(x + 2) * 0.32); ctx.lineTo(x, -20.8); ctx.stroke();
    });
    // 짐칸 + 궤짝
    ctx.fillStyle = lg(ctx, -18, -22, 10, -12, '#8b643c', '#523620'); ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.rect(-18.2, -22.4, 28.4, 9.6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,12,6,0.4)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-18, -17.6); ctx.lineTo(10, -17.6); ctx.stroke();
    // 자루
    ctx.fillStyle = '#cbb489'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.ellipse(-1.6, -12.8, 4.4, 3.4, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(3.6, -12.4, 3.6, 2.9, -0.1, 0, TAU); ctx.fill(); ctx.stroke();
    // 바퀴
    drawWheel(ctx, -10.6, -6.6, 6.8, ph * 1.3, false);
    drawWheel(ctx, 1.8, -6.4, 7.2, ph * 1.3, true);
    // 황소
    ctx.save(); ctx.translate(13.4, 0);
    // 꼬리
    ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-10.4, -14.4); ctx.quadraticCurveTo(-13.2, -9.4 + Math.sin(ph * 2) * 1.2, -12.4, -5.4); ctx.stroke();
    // 다리
    const oleg = (x0, x1, col, w) => {
      ctx.strokeStyle = INK; ctx.lineWidth = w + 1.8; ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x1, -1.2); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x1, -1.2); ctx.stroke();
      ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.ellipse(x1, -1.0, 2.0, 1.2, 0, 0, TAU); ctx.fill();
    };
    oleg(-6.4, -6.6 - st, '#5e3f24', 3.4);
    oleg(7.2, 7.4 + st, '#5e3f24', 3.4);
    // 몸통
    ctx.beginPath(); ctx.ellipse(0.4, -14.6, 12.6, 8.0, 0, 0, TAU);
    ctx.fillStyle = lg(ctx, -4, -23, 2, -7, '#966c48', '#55381f'); ctx.fill(); stroke(ctx, INK, 1.6);
    // 혹
    ctx.fillStyle = '#7c5838';
    ctx.beginPath(); ctx.ellipse(-0.4, -21.8, 5.2, 3.2, 0, 0, TAU); ctx.fill(); stroke(ctx, INK, 1.1);
    // 머리
    ctx.beginPath(); ctx.ellipse(11.6, -15.0, 5.6, 5.0, 0.1, 0, TAU);
    ctx.fillStyle = lg(ctx, 8, -20, 15, -10, '#8a6244', '#52361f'); ctx.fill(); stroke(ctx, INK, 1.5);
    // 뿔
    ctx.strokeStyle = '#efe2c2'; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(9.2, -18.6); ctx.quadraticCurveTo(6.4, -22.2, 8.0, -24.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13.4, -18.8); ctx.quadraticCurveTo(16.2, -22.0, 14.8, -24.4); ctx.stroke();
    // 귀
    ctx.fillStyle = '#5e4128'; ctx.beginPath(); ctx.ellipse(8.0, -15.2, 2.4, 1.5, -0.4, 0, TAU); ctx.fill();
    // 코
    ctx.fillStyle = '#3a2618'; ctx.beginPath(); ctx.ellipse(16.2, -13.2, 1.4, 1.9, 0.1, 0, TAU); ctx.fill();
    // 눈
    ctx.fillStyle = '#120c08'; ctx.beginPath(); ctx.arc(13.0, -16.8, 0.85, 0, TAU); ctx.fill();
    // 멍에
    ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-3.4, -19.4); ctx.lineTo(-3.4, -13.4); ctx.stroke();
    ctx.restore();
  }

  // ══════════════════════════════════════════════════════════════
  //  PUBLIC
  // ══════════════════════════════════════════════════════════════
  // v0.5: 그림 있는 PNG 스프라이트 그리기 — 이동 중이면 4프레임 걷기 시트(_walk)를 재생한다
  function drawSpriteKey(ctx, key, o) {
    const ART = window.MSR_ART;
    const s = ART.SPRITE_SIZE[key] || 56;
    if (o && o.moving) {
      const sheet = ART.walkSheet(key);
      if (sheet) {
        const frames = ART.WALK_FRAMES[key] || 4;
        const fw = sheet.naturalWidth / frames, fh = sheet.naturalHeight;
        const f = ART.walkFrame(o.phase || 0) % frames;
        ctx.drawImage(sheet, f * fw, 0, fw, fh, -s / 2, -s, s, s);
        return true;
      }
    }
    const im = ART.spriteImage(key);
    if (im) { ctx.drawImage(im, -s / 2, -s, s, s); return true; }
    return false;
  }

  // v0.5: 모든 캐릭터 발밑에 깔리는 부드러운 타원형 접지 그림자 (가장자리로 갈수록 투명)
  function softShadow(ctx, cx, cy, rx, ry, alpha) {
    const a = alpha == null ? 0.5 : alpha;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(1, rx));
    const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
    g.addColorStop(0, `rgba(13,8,4,${a})`);
    g.addColorStop(0.5, `rgba(13,8,4,${(a * 0.66).toFixed(3)})`);
    g.addColorStop(0.82, `rgba(13,8,4,${(a * 0.22).toFixed(3)})`);
    g.addColorStop(1, 'rgba(13,8,4,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function unit(ctx, role, o) {
    o = o || {};
    // v0.4: 회화풍 PNG 스프라이트(assets/art/sprites)가 로드돼 있으면 그것을 그린다. (절차형은 폴백)
    // v0.5: 주인공(hero)은 이동 중 4프레임 걷기 시트(hero_walk.png)로 재생
    if (window.MSR_ART) {
      const key = window.MSR_ART.spriteKeyForRole(role, o.variant);
      if (key && drawSpriteKey(ctx, key, o)) return;
    }
    switch (role) {
      case 'hero': return drawHumanoid(ctx, STYLES.hero, o);
      case 'spear': return drawHumanoid(ctx, STYLES.spear, o);
      case 'shield': return drawHumanoid(ctx, STYLES.shield, o);
      case 'archer': return drawHumanoid(ctx, STYLES.archer, o);
      case 'gunner': return drawHumanoid(ctx, STYLES.gunner, o);
      case 'monk': return drawHumanoid(ctx, STYLES.monk, o);
      case 'mpmonk': return drawHumanoid(ctx, STYLES.mpmonk, o);
      case 'cannon': return drawCannon(ctx, o);
      case 'cavalry': return drawCavalry(ctx, o);
      case 'cart': return drawCart(ctx, o);
      case 'bandit': return drawHumanoid(ctx, o.variant ? STYLES.banditB : STYLES.banditA, o);
      case 'banditboss': return drawHumanoid(ctx, STYLES.banditBoss, o);
      case 'marauder': return drawHumanoid(ctx, o.variant ? STYLES.marauderB : STYLES.marauderA, o);
      case 'wokou': return drawHumanoid(ctx, o.variant ? STYLES.wokouB : STYLES.wokouA, o);
      case 'boar': return drawBoar(ctx, o);
      case 'wolf': return drawWolf(ctx, o);
      case 'hound': return drawHound(ctx, o);
      case 'tiger': return drawTiger(ctx, o);
      case 'bear': return drawBear(ctx, o);
      case 'beast':
        ctx.save(); ctx.scale(1.5, 1.5); drawBear(ctx, { ...o, isBeast: true }); ctx.restore(); return;
      default: return drawHumanoid(ctx, STYLES.banditA, o);
    }
  }

  // 마을 주인공 상인: 남색 한복 + 검은 갓 (v0.4 회화 스프라이트 'hero')
  function merchant(ctx, o) {
    if (window.MSR_ART && drawSpriteKey(ctx, 'hero', o || {})) return;
    drawHumanoid(ctx, STYLES.hero, { ...o, scale: 1.42 });
  }

  // 마을 주민: look = { style:'man'|'woman', robe:[c0,c1], skirt, hat, sash, scale, weapon }
  function villager(ctx, look, o) {
    if (window.MSR_ART) {
      const hat = (look && look.hat) || 'gat';
      let key = 'villager_gat';
      if (hat === 'bun') key = 'villager_woman';
      else if (hat === 'headband') key = 'villager_worker';
      else if (hat === 'straw') key = 'villager_straw';
      else if (hat === 'topknot') key = 'villager_worker';
      const im = window.MSR_ART.spriteImage(key);
      if (im) {
        const s = (window.MSR_ART.SPRITE_SIZE[key] || 56) * (look && look.scale ? (look.scale / 1.12) : 1);
        ctx.drawImage(im, -s / 2, -s, s, s);
        return;
      }
    }
    const base = look.style === 'woman' ? STYLES.villagerWoman : STYLES.villagerMan;
    const H = { ...base, ...look };
    H.scale = look.scale || 1.12;
    drawHumanoid(ctx, H, { ...o, attackAnim: 0 });
  }

  window.MSR_Sprite = { unit, merchant, villager, STYLES, softShadow };
})();
