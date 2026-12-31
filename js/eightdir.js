/* 만상록 — 8방향 스프라이트 시트 로더 훅 (Blender 3D→2D 베이크 시트)
 *
 * 시트 1장 = key + anim (예: hero_walk / hero_idle / hero_attack).
 *   1) assets/sprites8/ 폴더에  hero_walk.png + hero_walk.json  등을 둔다.
 *   2) assets/sprites8/manifest.json:
 *        { "sheets": [ { "key": "hero", "anim": "walk",   "png": "assets/sprites8/hero_walk.png",   "json": "assets/sprites8/hero_walk.json" },
 *                      { "key": "hero", "anim": "idle",   "png": "...", "json": "..." },
 *                      { "key": "hero", "anim": "attack", "png": "...", "json": "..." } ] }
 *   3) BootScene.init() → MSR8.initFromManifest(scene) (preload 큐잉) → create() → MSR8.attachQueued(scene)
 *      → 프레임(`d{DIR}_{f}`)과 애니메이션(`{key}_{anim}_{DIR}`) 등록.
 *
 * JSON 규격 (Blender 베이크의 hero_*.json 그대로):
 *   { "cell":[160,160], "grid":{"cols":8,"rows":8}, "row_order":["S","SW","W","NW","N","NE","E","SE"],
 *     "anchor_px":{"S":[80,124.89], ...}, "playback_fps":10, "loop":true,
 *     "manifests":{"attack":{"world_scale_correction":1.223, ...}} }
 *   프레임 배치 = row-major (행=방향, 열=프레임). anchor_px = 발 접지점(월드 원점)의 셀 픽셀 좌표.
 *   world_scale_correction = 같은 월드 크기로 보이게 하는 배율 (공격 시트는 ortho 3.4로 구워 1.223×).
 *
 * 시트가 없으면 절차형 2D 프리뷰(보행 바운스·기울임·발밑 그림자)로 구동한다.
 */
window.MSR8 = (function () {
  const DIRS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];
  const S = {
    DIRS,
    manifestPath: 'assets/sprites8/manifest.json',
    manifest: { sheets: [] },
    heroScale: 0.85,   // 주인공 8방향 셀(160px) 기본 배율 → 캐릭터 키 ≈ 100px (다른 용병 100px 기준과 통일)
    sheets: {},      // sheetId -> { ready, meta, imgKey, key, anim, fw, fh, cols, rows, dirs, fps, loop, anchor, anchorPx, scaleCorr, duration }
    _queued: [],
  };

  S.sheetId = function (key, anim) { return anim ? key + '_' + anim : key; };

  // ── 매니페스트를 동기로 읽어 preload 전에 시트를 큐에 넣는다 ──
  S.initFromManifest = function (scene) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', S.manifestPath, false);
      xhr.send();
      if (xhr.status === 200 || xhr.status === 0) {
        const j = JSON.parse(xhr.responseText || '{}');
        if (j && Array.isArray(j.sheets)) S.manifest = j;
      }
    } catch (e) { S.manifest = { sheets: [] }; }
    (S.manifest.sheets || []).forEach((sh) => {
      if (sh && sh.key && sh.png && sh.json) S.load8DirSheet(scene, sh);
    });
  };

  // ── preload 단계에서 파일 큐잉 ──
  // 새 형식: load8DirSheet(scene, {key, anim, png, json}) / 옛 형식: load8DirSheet(scene, key, png, json)
  S.load8DirSheet = function (scene, shOrKey, pngUrl, jsonUrl) {
    let key, anim, png, json, fps, loop;
    if (typeof shOrKey === 'object') {
      key = shOrKey.key; anim = shOrKey.anim || null; png = shOrKey.png; json = shOrKey.json; fps = shOrKey.fps; loop = shOrKey.loop;
    } else { key = shOrKey; anim = null; png = pngUrl; json = jsonUrl; }
    const sid = S.sheetId(key, anim);
    if (!scene.textures.exists('8img_' + sid)) scene.load.image('8img_' + sid, png);
    scene.load.json('8json_' + sid, json);
    S._queued.push({ sid, key, anim, png, json, fps, loop });
    return S;
  };

  // ── create 단계에서 프레임·애니메이션 등록 ──
  S.attach = function (scene, qOrSid) {
    const q = (typeof qOrSid === 'string') ? { sid: qOrSid, key: qOrSid, anim: null } : qOrSid;
    const sid = q.sid || S.sheetId(q.key, q.anim);
    const img = scene.textures.exists('8img_' + sid) ? '8img_' + sid : null;
    const meta = scene.cache.json.get('8json_' + sid);
    if (!img || !meta) { S.sheets[sid] = { ready: false, meta: null }; return false; }

    const fw = (meta.cell && meta.cell[0]) || meta.frameWidth || 160;
    const fh = (meta.cell && meta.cell[1]) || meta.frameHeight || 160;
    const dirs = meta.row_order || meta.dirs || DIRS;
    const cols = (meta.grid && meta.grid.cols) || meta.cols || meta.framesPerDir || 8;
    const fps = q.fps || meta.playback_fps || meta.fps || 10;
    const loop = (q.loop != null) ? q.loop : (meta.loop != null ? meta.loop : true);
    const animName = q.anim || 'walk';
    const sub = (meta.manifests && meta.manifests[animName]) || null;

    // 발 앵커(셀 픽셀 좌표) — 시트 JSON 최상위 anchor_px 우선
    const anchorMap = meta.anchor_px || (sub && sub.anchor_px) || null;
    const anchorPx = (anchorMap && (anchorMap.S || anchorMap[dirs[0]])) || [fw / 2, fh * 0.78];
    // 월드 크기 보정 (걷기 1.0 기준, 공격 시트 1.223 등)
    const scaleCorr = (sub && sub.world_scale_correction != null) ? sub.world_scale_correction
      : (meta.world_scale_correction != null ? meta.world_scale_correction : 1);

    const tex = scene.textures.get(img);
    for (let d = 0; d < dirs.length; d++) {
      const names = [];
      for (let f = 0; f < cols; f++) {
        const cx = f * fw, cy = d * fh;
        const fname = `d${dirs[d]}_${f}`;
        if (!tex.has(fname)) tex.add(fname, 0, cx, cy, fw, fh);
        names.push({ key: img, frame: fname });
      }
      const akey = `${sid}_${dirs[d]}`;
      if (!scene.anims.exists(akey)) {
        scene.anims.create({ key: akey, frames: names, frameRate: fps, repeat: loop ? -1 : 0 });
      }
    }
    S.sheets[sid] = {
      ready: true, meta, imgKey: img, key: q.key, anim: q.anim || null,
      fw, fh, cols, rows: dirs.length, dirs, fps, loop,
      anchor: [anchorPx[0] / fw, anchorPx[1] / fh], anchorPx: [anchorPx[0], anchorPx[1]],
      scaleCorr, duration: cols / fps,
    };
    return true;
  };

  S.attachQueued = function (scene) {
    S._queued.forEach((q) => S.attach(scene, q));
    S._queued = [];
  };

  // key(+anim) 시트가 준비됐는가
  S.has = function (key, anim) {
    const sid = S.sheetId(key, anim);
    return !!(S.sheets[sid] && S.sheets[sid].ready);
  };
  S.info = function (key, anim) { return S.sheets[S.sheetId(key, anim)] || null; };
  S.animKey = function (key, anim, dir) { return `${S.sheetId(key, anim)}_${dir}`; };

  // 진행 벡터 → 8방향 이름
  S.dirFromVec = function (dx, dy) {
    if (!dx && !dy) return 'S';
    const ang = Math.atan2(dx, -dy);           // 0=북, 시계방향
    const idx = Math.round(((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][idx];
  };

  // 스프라이트에 8방향 애니메이션 적용 (텍스처·발 앵커·월드 크기 보정까지 한 번에).
  // curAnim(문자열 상태)을 돌려준다. 바뀐 게 없으면 그대로 반환.
  S.apply = function (sprite, key, anim, dir, baseScale, curAnim) {
    const info = S.info(key, anim);
    if (!info || !info.ready) return curAnim;
    const akey = S.animKey(key, anim, dir);
    if (curAnim !== akey) {
      if (sprite.texture.key !== info.imgKey) sprite.setTexture(info.imgKey);
      sprite.setOrigin(info.anchor[0], info.anchor[1]);
      if (baseScale != null) sprite.setScale(baseScale * info.scaleCorr);
      sprite.play(akey, true);
    }
    return akey;
  };

  return S;
})();
