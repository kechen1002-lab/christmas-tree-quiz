/**
 * 油画暮色视觉引擎 (8 幅定制油画场景 + 光学发光树顶星 + 12 盏灯串)
 */
(function (globalScope) {
  'use strict';

  const imageCache = {};

  function getAssetSrc(key) {
    if (globalScope.ChristmasTreeInlineAssets && globalScope.ChristmasTreeInlineAssets[key]) {
      return globalScope.ChristmasTreeInlineAssets[key];
    }
    if (key === 'cover') return './assets/cover.jpg';
    return './assets/trees/' + key + '.jpg';
  }

  function loadImage(key) {
    if (imageCache[key]) return imageCache[key];
    const p = new Promise(function (resolve, reject) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = function () { resolve(img); };
      img.onerror = function (err) {
        delete imageCache[key];
        reject(err);
      };
      img.src = getAssetSrc(key);
    });
    imageCache[key] = p;
    return p;
  }

  function preloadImage(key) {
    loadImage(key).catch(function () {});
  }

  /* ==========================================================================
   * 1. 六颗树顶星 · 雕塑感有机剪影系列（参考图1统一单色剪影美学，SVG 与海报 Canvas 共用路径）
   * ========================================================================== */
  function buildSoftPolyStarPath(points, outerR, innerR, cornerFrac) {
    const cx = 24;
    const cy = 24;
    const total = points * 2;
    const verts = [];
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      verts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    const f = cornerFrac || 0;
    if (f <= 0) {
      return 'M ' + verts.map(function (v) {
        return v.x.toFixed(2) + ' ' + v.y.toFixed(2);
      }).join(' L ') + ' Z';
    }
    let d = '';
    for (let i = 0; i < total; i++) {
      const prev = verts[(i - 1 + total) % total];
      const cur = verts[i];
      const next = verts[(i + 1) % total];
      const frac = i % 2 === 0 ? f : f * 0.85;
      const ax = cur.x + (prev.x - cur.x) * frac;
      const ay = cur.y + (prev.y - cur.y) * frac;
      const bx = cur.x + (next.x - cur.x) * frac;
      const by = cur.y + (next.y - cur.y) * frac;
      if (i === 0) d += 'M ' + ax.toFixed(2) + ' ' + ay.toFixed(2);
      else d += ' L ' + ax.toFixed(2) + ' ' + ay.toFixed(2);
      d += ' Q ' + cur.x.toFixed(2) + ' ' + cur.y.toFixed(2) + ' ' + bx.toFixed(2) + ' ' + by.toFixed(2);
    }
    return d + ' Z';
  }

  function buildRoundedBurstPath(arms, capCenterR, capR, valleyR, handleIn, valleyHandle) {
    const cx = 24;
    const cy = 24;
    const step = (Math.PI * 2) / arms;
    let d = '';
    for (let i = 0; i < arms; i++) {
      const a = i * step - Math.PI / 2;
      const ux = Math.cos(a), uy = Math.sin(a);
      const px = -uy, py = ux;

      const tx = cx + ux * capCenterR;
      const ty = cy + uy * capCenterR;
      const lx = tx - px * capR;
      const ly = ty - py * capR;
      const rx = tx + px * capR;
      const ry = ty + py * capR;

      const a2 = (i + 1) * step - Math.PI / 2;
      const u2x = Math.cos(a2), u2y = Math.sin(a2);
      const p2x = -u2y, p2y = u2x;
      const l2x = cx + u2x * capCenterR - p2x * capR;
      const l2y = cy + u2y * capCenterR - p2y * capR;

      const am = a + step / 2;
      const vmx = Math.cos(am), vmy = Math.sin(am);
      const pmx = -vmy, pmy = vmx;
      const vx = cx + vmx * valleyR;
      const vy = cy + vmy * valleyR;

      const r0x = rx - ux * handleIn;
      const r0y = ry - uy * handleIn;
      const vix = vx - pmx * valleyHandle;
      const viy = vy - pmy * valleyHandle;
      const vox = vx + pmx * valleyHandle;
      const voy = vy + pmy * valleyHandle;
      const l1x = l2x - u2x * handleIn;
      const l1y = l2y - u2y * handleIn;

      if (i === 0) d += 'M ' + lx.toFixed(2) + ' ' + ly.toFixed(2);
      d += ' A ' + capR.toFixed(2) + ' ' + capR.toFixed(2) + ' 0 0 1 ' + rx.toFixed(2) + ' ' + ry.toFixed(2);
      d += ' C ' + r0x.toFixed(2) + ' ' + r0y.toFixed(2) + ' ' + vix.toFixed(2) + ' ' + viy.toFixed(2) + ' ' + vx.toFixed(2) + ' ' + vy.toFixed(2);
      d += ' C ' + vox.toFixed(2) + ' ' + voy.toFixed(2) + ' ' + l1x.toFixed(2) + ' ' + l1y.toFixed(2) + ' ' + l2x.toFixed(2) + ' ' + l2y.toFixed(2);
    }
    return d + ' Z';
  }

  const STAR_PATHS = {
    // 勇气之星：利落内凹四角星芒（对应参考图锐利四角星）
    'four-point': 'M 24 3 C 24.9 15.8 32.2 23.1 45 24 C 32.2 24.9 24.9 32.2 24 45 C 23.1 32.2 15.8 24.9 3 24 C 15.8 23.1 23.1 15.8 24 3 Z',
    // 爱之星：温润圆端四角星（对应参考图第2行第2列饱满圆头四角星）
    'rose-star': buildRoundedBurstPath(4, 17.4, 2.45, 9.2, 5.4, 2.2),
    // 自由之星：修长利落六角星（对应参考图第4行第1列轻盈六角星）
    'compass-star': buildSoftPolyStarPath(6, 20.6, 6.2, 0.03),
    // 平静之星：柔和圆角五角星（对应参考图第1行第3列温厚五角星）
    'halo-star': buildSoftPolyStarPath(5, 20.2, 9.8, 0.16),
    // 梦想之星：饱满雕塑八角星（对应参考图第2行第3列稳重八角星）
    'eight-point': buildSoftPolyStarPath(8, 20.4, 7.8, 0.14),
    // 幸运之星：灵动八芒圆端放射星（对应参考图第1行第2列放射星）
    'spark-star': buildRoundedBurstPath(8, 18.8, 1.15, 7.4, 7.8, 1.55)
  };

  function getStarPathD(shape) {
    return STAR_PATHS[shape] || STAR_PATHS['four-point'];
  }

  function renderStarSVG(star, size, extraClass) {
    const s = size || 28;
    const c = star ? star.color : '#F3E9D8';
    const shape = star ? star.shape : 'four-point';
    return (
      '<svg class="star-svg ' + (extraClass || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" aria-hidden="true">' +
      '<path d="' + getStarPathD(shape) + '" fill="' + c + '"/>' +
      '</svg>'
    );
  }

  /* ==========================================================================
   * 2. 油画树顶发光星（与 SVG 共享 100% 一致的雕塑星形轮廓）
   * ========================================================================== */
  function drawPainterlyStarCanvas(ctx, star, cx, cy, r, isLightPaper) {
    if (!star) return;
    const c = star.color || '#E8C082';
    const shape = star.shape || 'four-point';

    ctx.save();
    ctx.translate(cx, cy);

    // 外层柔和星晕（自然融入夜空油画，无生硬十字线条）
    if (!isLightPaper) {
      const outer = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 3.0);
      outer.addColorStop(0, star.glow || 'rgba(232, 192, 130, 0.45)');
      outer.addColorStop(0.45, 'rgba(244, 224, 186, 0.12)');
      outer.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(0, 0, r * 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    const scale = r / 20;
    ctx.scale(scale, scale);
    ctx.translate(-24, -24);
    ctx.fillStyle = isLightPaper ? '#8A6F4E' : c;

    if (typeof Path2D !== 'undefined') {
      ctx.fill(new Path2D(getStarPathD(shape)));
    } else {
      ctx.beginPath();
      ctx.arc(24, 24, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* ==========================================================================
   * 3. 答题页 · 12 盏暖夜灯串（支持平滑原地更新 + 桌面端点击跳转）
   * ========================================================================== */
  function renderLampGarlandSVG(answersMap, currentIdx) {
    const W = 360;
    const H = 48;
    const count = 12;
    const padX = 18;
    const span = W - padX * 2;
    const pts = [];
    const questions = (globalScope.ChristmasTreeData && globalScope.ChristmasTreeData.QUESTIONS) || [];

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = padX + t * span;
      const sag = Math.sin(t * Math.PI) * 12;
      const y = 10 + sag;
      const q = questions[i];
      pts.push({
        x: x,
        y: y,
        qid: 'Q' + String(i + 1).padStart(2, '0'),
        idx: i + 1,
        title: q ? ('第 ' + (i + 1) + ' 题 · ' + q.shortTitle) : ('第 ' + (i + 1) + ' 题')
      });
    }

    const wireD = 'M ' + pts.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' L ');

    const lamps = pts.map(function (p) {
      const isLit = Boolean(answersMap && answersMap[p.qid]);
      const isCurrent = p.idx === currentIdx;
      const dropY = p.y + 10;
      return (
        '<g class="garland-lamp ' + (isLit ? 'is-lit' : '') + ' ' + (isCurrent ? 'is-current' : '') + '" data-lamp-idx="' + p.idx + '" data-action="jump-quiz" data-index="' + p.idx + '" tabindex="0" role="button" aria-label="' + p.title + '">' +
        '  <title>' + p.title + '</title>' +
        '  <circle cx="' + p.x.toFixed(1) + '" cy="' + dropY.toFixed(1) + '" r="12" fill="transparent"/>' +
        '  <line x1="' + p.x.toFixed(1) + '" y1="' + p.y.toFixed(1) + '" x2="' + p.x.toFixed(1) + '" y2="' + (dropY - 3).toFixed(1) + '" stroke="rgba(246,222,188,0.24)" stroke-width="0.9"/>' +
        '  <circle class="lamp-halo" cx="' + p.x.toFixed(1) + '" cy="' + dropY.toFixed(1) + '" r="' + (isLit ? '11' : '0') + '" fill="url(#lampWarmHalo)" opacity="' + (isLit ? '0.95' : '0') + '"/>' +
        '  <circle class="lamp-ring" cx="' + p.x.toFixed(1) + '" cy="' + dropY.toFixed(1) + '" r="7" fill="none" stroke="rgba(247,215,156,0.68)" stroke-width="1" opacity="' + (isCurrent ? '1' : '0') + '"/>' +
        '  <circle class="lamp-bulb" cx="' + p.x.toFixed(1) + '" cy="' + dropY.toFixed(1) + '" r="' + (isLit ? '3.6' : '2.4') + '" ' +
        'fill="' + (isLit ? '#F7D288' : '#251B16') + '" stroke="' + (isLit ? '#FFF7E4' : 'rgba(246,222,188,0.34)') + '" stroke-width="1"/>' +
        '</g>'
      );
    }).join('');

    return (
      '<svg class="lamp-garland-svg" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<defs>' +
      '  <radialGradient id="lampWarmHalo" cx="50%" cy="50%" r="50%">' +
      '    <stop offset="0%" stop-color="rgba(248, 198, 118, 0.72)"/>' +
      '    <stop offset="55%" stop-color="rgba(232, 152, 74, 0.25)"/>' +
      '    <stop offset="100%" stop-color="rgba(232, 152, 74, 0)"/>' +
      '  </radialGradient>' +
      '</defs>' +
      '<path d="' + wireD + '" fill="none" stroke="rgba(246,222,188,0.18)" stroke-width="0.95"/>' +
      lamps +
      '</svg>'
    );
  }

  function updateLampGarlandInPlace(svgEl, answersMap, currentIdx) {
    if (!svgEl) return;
    const lamps = svgEl.querySelectorAll('.garland-lamp');
    lamps.forEach(function (g) {
      const idx = parseInt(g.getAttribute('data-lamp-idx'), 10);
      const qid = 'Q' + String(idx).padStart(2, '0');
      const isLit = Boolean(answersMap && answersMap[qid]);
      const isCurrent = idx === currentIdx;
      g.classList.toggle('is-lit', isLit);
      g.classList.toggle('is-current', isCurrent);

      const halo = g.querySelector('.lamp-halo');
      const ring = g.querySelector('.lamp-ring');
      const bulb = g.querySelector('.lamp-bulb');
      if (halo) {
        halo.setAttribute('r', isLit ? '11' : '0');
        halo.setAttribute('opacity', isLit ? '0.95' : '0');
      }
      if (ring) ring.setAttribute('opacity', isCurrent ? '1' : '0');
      if (bulb) {
        bulb.setAttribute('r', isLit ? '3.6' : '2.4');
        bulb.setAttribute('fill', isLit ? '#F7D288' : '#251B16');
        bulb.setAttribute('stroke', isLit ? '#FFF7E4' : 'rgba(246,222,188,0.34)');
      }
    });
  }

  /* ==========================================================================
   * 3.5 极简顶栏圣诞灯笼徽标 & 向上箭头（呼应极简参考界面）
   * ========================================================================== */
  function renderEmblemSVG(litRatio) {
    const glowOp = Math.max(0.18, Math.min(1, litRatio || 0.25)).toFixed(2);
    return (
      '<svg class="stage-emblem-svg" width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">' +
      '  <circle cx="14" cy="12" r="8.5" stroke="currentColor" stroke-width="1.15" opacity="0.82"/>' +
      '  <path d="M14 6.6 L10.2 12.2 H12.2 L9.4 16.4 H18.6 L15.8 12.2 H17.8 L14 6.6 Z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" fill="rgba(235, 184, 107, ' + (glowOp * 0.26).toFixed(2) + ')"/>' +
      '  <circle cx="14" cy="5.6" r="1.4" fill="#F7D79C" opacity="' + glowOp + '"/>' +
      '  <line x1="10.2" y1="22.8" x2="17.8" y2="22.8" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.72"/>' +
      '  <line x1="12" y1="25.4" x2="16" y2="25.4" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.5"/>' +
      '</svg>'
    );
  }

  function renderChevronSVG(direction) {
    const path = direction === 'down'
      ? 'M6.5 9.5 L12 15 L17.5 9.5'
      : 'M6.5 14.5 L12 9 L17.5 14.5';
    return (
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '  <path d="' + path + '"/>' +
      '</svg>'
    );
  }

  /* ==========================================================================
   * 4. 题段极简单线小图标
   * ========================================================================== */
  function renderActMotifSVG(motif) {
    let body = '';
    if (motif === 'envelope') {
      body = '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 7.5 L12 13.5 L21 7.5"/>';
    } else if (motif === 'map') {
      body = '<path d="M3 6.5 L9 4.5 L15 7 L21 5 L21 17.5 L15 19.5 L9 17 L3 19 Z"/><line x1="9" y1="4.5" x2="9" y2="17"/><line x1="15" y1="7" x2="15" y2="19.5"/>';
    } else if (motif === 'star') {
      body = '<path d="M12 3 L13.8 10.2 L21 12 L13.8 13.8 L12 21 L10.2 13.8 L3 12 L10.2 10.2 Z"/>';
    } else {
      body = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 6.5 A5.5 5.5 0 0 1 17.5 12"/>';
    }
    return '<svg class="act-motif-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  /* ==========================================================================
   * 5. P03 许愿页 · 柔和油画感树影与树顶星槽
   * ========================================================================== */
  function renderWishSilhouetteSVG(selectedStar) {
    const starColor = selectedStar ? selectedStar.color : 'rgba(232,198,142,0.4)';
    const starGlow = selectedStar ? selectedStar.glow : 'rgba(232,198,142,0.12)';
    const lights = [
      [150, 92], [136, 114], [164, 118], [126, 140], [150, 142], [174, 138],
      [114, 166], [138, 168], [162, 165], [186, 170], [128, 192], [170, 190]
    ];

    const lightEls = lights.map(function (pt, idx) {
      return (
        '<g class="wish-light" style="animation-delay:' + ((idx * 0.22).toFixed(2)) + 's">' +
        '  <circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="7" fill="url(#wishLightBloom)"/>' +
        '  <circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="2.1" fill="#FFF4DC"/>' +
        '</g>'
      );
    }).join('');

    let topStarEl =
      '<circle cx="150" cy="54" r="10" fill="none" stroke="rgba(245,239,230,0.28)" stroke-width="1" stroke-dasharray="2.5 3"/>' +
      '<circle cx="150" cy="54" r="2" fill="rgba(245,239,230,0.38)"/>';

    if (selectedStar) {
      topStarEl =
        '<g class="wish-apex-star">' +
        '  <circle cx="150" cy="54" r="34" fill="url(#wishStarHalo)"/>' +
        '  <g transform="translate(132, 36)">' +
             renderStarSVG(selectedStar, 36).replace('<svg ', '<svg x="0" y="0" ') +
        '  </g>' +
        '</g>';
    }

    return (
      '<svg class="wish-silhouette-svg" viewBox="0 0 300 226" aria-hidden="true">' +
      '<defs>' +
      '  <radialGradient id="wishStarHalo" cx="50%" cy="50%" r="50%">' +
      '    <stop offset="0%" stop-color="' + starGlow + '"/>' +
      '    <stop offset="100%" stop-color="rgba(0,0,0,0)"/>' +
      '  </radialGradient>' +
      '  <radialGradient id="wishLightBloom" cx="50%" cy="50%" r="50%">' +
      '    <stop offset="0%" stop-color="rgba(248, 198, 118, 0.72)"/>' +
      '    <stop offset="58%" stop-color="rgba(232, 152, 74, 0.24)"/>' +
      '    <stop offset="100%" stop-color="rgba(232, 152, 74, 0)"/>' +
      '  </radialGradient>' +
      '  <linearGradient id="silTree" x1="0" y1="0" x2="0" y2="1">' +
      '    <stop offset="0%" stop-color="rgba(54, 86, 68, 0.34)"/>' +
      '    <stop offset="100%" stop-color="rgba(34, 48, 39, 0.14)"/>' +
      '  </linearGradient>' +
      '</defs>' +
      (selectedStar ? '<polygon points="150,54 88,208 212,208" fill="' + starColor + '" opacity="0.045"/>' : '') +
      '<path d="M150 70 C140 94 128 110 116 124 L131 124 C120 142 110 156 102 167 L120 167 C108 184 98 196 92 206 L208 206 C202 196 192 184 180 167 L198 167 C190 156 180 142 169 124 L184 124 C172 110 160 94 150 70 Z" fill="url(#silTree)" stroke="rgba(246,222,188,0.24)" stroke-width="1.1"/>' +
      '<line x1="150" y1="206" x2="150" y2="218" stroke="rgba(246,222,188,0.26)" stroke-width="1.5"/>' +
      '<ellipse cx="150" cy="216" rx="62" ry="8" fill="rgba(242,190,112,0.16)"/>' +
      lightEls +
      topStarEl +
      '</svg>'
    );
  }

  /* ==========================================================================
   * 6. 八棵树 · 真实定制油画场景渲染（含精确树顶发光星落位）
   * ========================================================================== */
  function renderTreeSceneHTML(treeId, star, options) {
    const opts = options || {};
    const hideStar = Boolean(opts.hideStar);
    const compact = Boolean(opts.compact);
    const tree = globalScope.ChristmasTreeData.TREES[treeId] || globalScope.ChristmasTreeData.TREES.aurora;
    const apex = tree.apexPct || { x: 50, y: 19 };
    const src = getAssetSrc(tree.id);
    const starSize = compact ? 22 : 34;

    let starHtml = '';
    if (!hideStar && star) {
      starHtml =
        '<div class="oil-apex-star" style="--apex-x:' + apex.x + '%;--apex-y:' + apex.y + '%;--star-glow:' + star.glow + ';' +
        (compact ? 'width:36px;height:36px;' : '') + '">' +
          renderStarSVG(star, starSize) +
        '</div>';
    }

    return (
      '<div class="oil-scene-frame">' +
      '  <img class="oil-scene-img" src="' + src + '" alt="' + tree.name + ' · ' + tree.location + '" loading="eager" decoding="async" />' +
      '  <div class="oil-scene-vignette"></div>' +
         starHtml +
      '</div>'
    );
  }

  globalScope.ChristmasTreeArt = {
    getAssetSrc: getAssetSrc,
    loadImage: loadImage,
    preloadImage: preloadImage,
    renderStarSVG: renderStarSVG,
    drawPainterlyStarCanvas: drawPainterlyStarCanvas,
    renderLampGarlandSVG: renderLampGarlandSVG,
    updateLampGarlandInPlace: updateLampGarlandInPlace,
    renderEmblemSVG: renderEmblemSVG,
    renderChevronSVG: renderChevronSVG,
    renderActMotifSVG: renderActMotifSVG,
    renderWishSilhouetteSVG: renderWishSilhouetteSVG,
    renderTreeSceneHTML: renderTreeSceneHTML
  };
})(typeof window !== 'undefined' ? window : globalThis);
