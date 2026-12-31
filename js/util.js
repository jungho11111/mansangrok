/* 만상록 — 유틸: A* 길찾기 · 좌표 · 사운드(첫 터치 무음) */
window.MSR = window.MSR || {};

(function () {
  const U = {};

  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  U.lerp = (a, b, t) => a + (b - a) * t;

  // ── A* (8방향, 대각선 모서리 끼임 방지) ──
  // grid: array of strings, 'g','r','f','b' = walkable
  U.WALKABLE = 'grfb';

  U.isWalkable = function (grid, tx, ty) {
    if (ty < 0 || ty >= grid.length || tx < 0 || tx >= grid[0].length) return false;
    return U.WALKABLE.indexOf(grid[ty][tx]) >= 0;
  };

  U.findPath = function (grid, sx, sy, gx, gy, maxIter) {
    const rows = grid.length, cols = grid[0].length;
    sx = U.clamp(sx, 0, cols - 1); sy = U.clamp(sy, 0, rows - 1);
    gx = U.clamp(gx, 0, cols - 1); gy = U.clamp(gy, 0, rows - 1);
    if (!U.isWalkable(grid, sx, sy) || !U.isWalkable(grid, gx, gy)) {
      if (!U.isWalkable(grid, gx, gy)) {
        // 가까운 걸을 수 있는 타일 탐색 (반경 6)
        let found = null, best = 1e9;
        for (let r = 1; r <= 6 && !found; r++) {
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            const nx = gx + dx, ny = gy + dy;
            if (U.isWalkable(grid, nx, ny)) { const d = dx * dx + dy * dy; if (d < best) { best = d; found = [nx, ny]; } }
          }
        }
        if (!found) return null;
        gx = found[0]; gy = found[1];
      }
      if (!U.isWalkable(grid, sx, sy)) {
        // 시작점이 막혀 있으면 주변에서 가장 가까운 타일
        let found = null, best = 1e9;
        for (let r = 1; r <= 4 && !found; r++) {
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            const nx = sx + dx, ny = sy + dy;
            if (U.isWalkable(grid, nx, ny)) { const d = dx * dx + dy * dy; if (d < best) { best = d; found = [nx, ny]; } }
          }
        }
        if (!found) return null;
        sx = found[0]; sy = found[1];
      }
    }
    const N = rows * cols;
    const gScore = new Float32Array(N).fill(Infinity);
    const fScore = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const start = sy * cols + sx, goal = gy * cols + gx;
    const open = [start];
    gScore[start] = 0; fScore[start] = 0;
    const h = (i) => {
      const x = i % cols, y = (i / cols) | 0;
      const dx = Math.abs(x - gx), dy = Math.abs(y - gy);
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };
    let iter = 0;
    maxIter = maxIter || 6000;
    while (open.length && iter++ < maxIter) {
      // pop lowest f
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bi]]) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === goal) {
        const path = [];
        let c = cur;
        while (c !== -1) { path.push({ x: c % cols, y: (c / cols) | 0 }); c = came[c]; }
        path.reverse();
        return path;
      }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % cols, cy = (cur / cols) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (!U.isWalkable(grid, nx, ny)) continue;
        if (dx && dy && (!U.isWalkable(grid, cx + dx, cy) || !U.isWalkable(grid, cx, cy + dy))) continue; // 모서리 끼임 금지
        const ni = ny * cols + nx;
        if (closed[ni]) continue;
        const step = (dx && dy) ? Math.SQRT2 : 1;
        const ng = gScore[cur] + step;
        if (ng < gScore[ni]) {
          gScore[ni] = ng; came[ni] = cur; fScore[ni] = ng + h(ni);
          open.push(ni);
        }
      }
    }
    return null;
  };

  // ── 사운드: 첫 터치 무음. 사용자가 [소리 켬]을 누를 때만 AudioContext 생성 ──
  const Snd = {
    enabled: false, ctx: null, master: null,
    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled && !this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.16;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx) { if (this.enabled) this.ctx.resume(); }
      return this.enabled;
    },
    tone(freq, dur, type, gain, slideTo) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(gain || 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.02);
    },
    click() { this.tone(520, 0.06, 'triangle', 0.5, 380); },
    step()  { this.tone(140, 0.05, 'sine', 0.25); },
    hit()   { this.tone(170, 0.09, 'square', 0.35, 90); },
    arrow() { this.tone(880, 0.08, 'sine', 0.3, 300); },
    ko()    { this.tone(240, 0.35, 'sawtooth', 0.4, 60); },
    win()   { this.tone(440, 0.12, 'triangle', 0.5); setTimeout(() => this.tone(660, 0.2, 'triangle', 0.5), 130); },
  };
  U.Snd = Snd;

  // ── DOM 헬퍼 ──
  U.$ = (id) => document.getElementById(id);
  U.el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  let toastTimer = null;
  U.toast = function (msg, ms) {
    const t = U.$('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms || 1900);
  };

  window.MSR.util = U;
})();
