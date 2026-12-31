/* 만상록 — 부트 / 전역 상태 / Phaser 3 게임 설정 */
(function () {
  const U = MSR.util;

  // ── 전역 상태 (마을 ↔ 전투 공유) ──
  MSR.state = {
    heroName: '상단주', heroLv: 12, hp: 420, maxHp: 420, mp: 80, maxMp: 80, coins: 0,
    questIdx: 0, questProg: 0, loot: {}, kills: { wolf: 0, bandit: 0, bandit2: 0, crow: 0 },
    hired: false, pos: { x: 608, y: 472 }, battles: 0,
  };

  const SPRITES = ['hero', 'spearman', 'archer', 'monk', 'taoist', 'porter', 'bandit', 'bandit2', 'npc_master',
    'wolf', 'crow', 'gate', 'thatched_house', 'bridge_wood', 'pine_tree', 'willow_tree',
    'wall_seg_tile', 'fence_tile', 'reeds', 'jars', 'cart', 'haystack', 'rock', 'scarecrow', 'banner_pole'];
  const FX = ['water_tex', 'water_hl', 'cloud', 'dust', 'arrow', 'slash', 'ring', 'ring_red', 'shadow'];

  class BootScene extends Phaser.Scene {
    constructor() { super('Boot'); }
    preload() {
      // 8방향 Blender 시트 매니페스트를 먼저 큐잉 (preload 안에서 해야 Loader가 실제로 받는다)
      MSR8.initFromManifest(this);
      const L = this.load;
      SPRITES.forEach((k) => L.image('sp_' + k, 'assets/sprites/' + k + '.png'));
      FX.forEach((k) => L.image('fx_' + k.replace('_tex', '').replace('_hl', '_hl'), 'assets/fx/' + k + '.png'));
      L.image('town_ground', 'assets/maps/town_ground.jpg');
      L.image('battle_ground', 'assets/maps/battle_ground.jpg');
      L.json('townMap', 'assets/maps/town_map.json');
      L.json('battleMap', 'assets/maps/battle_map.json');
    }
    create() {
      MSR8.attachQueued(this);
      // 스킬 구체 텍스처 (도술사 마법탄)
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xdce8ff, 0.95); g.fillCircle(12, 12, 9);
      g.fillStyle(0x7fa4ff, 1); g.fillCircle(12, 12, 6.5);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(10, 10, 2.4);
      g.generateTexture('fx_orb', 24, 24); g.destroy();
      MSR.ready = true;
      this.scene.start('Town');
    }
  }

  const config = {
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#14100b',
    audio: { noAudio: true },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: { antialias: true, pixelArt: false, roundPixels: false, powerPreference: 'high-performance' },
    scene: [BootScene, window.TownScene, window.BattleScene],
  };

  window.addEventListener('load', () => {
    MSR.hud.init();
    MSR.codex.init();
    try {
      MSR.game = new Phaser.Game(config);
    } catch (e) {
      console.error('game boot failed', e);
    }
  });
})();
