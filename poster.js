/**
 * 圣诞树人格测试 · 1080 × 1440 (3:4) 画册级油画分享卡渲染引擎
 * 字体规范：全卡严格仅用 英文 Cormorant Garamond + 中文 Noto Serif SC，统一 400 字重，纯靠字号与留白区分层级
 * 画框规范：780 × 780 完整 1:1 零裁切油画展陈 + 150px 美术馆大留白边距
 */
(function (globalScope) {
  'use strict';

  const WIDTH = 1080;
  const HEIGHT = 1440;
  const EDITORIAL_FONT = '"Cormorant Garamond", "Noto Serif SC", serif';

  function wrapLines(ctx, text, maxWidth) {
    const raw = String(text || '');
    if (ctx.measureText(raw).width <= maxWidth) return [raw];

    const pauseIdx = raw.search(/[，。？]/);
    if (pauseIdx > 2 && pauseIdx < raw.length - 3) {
      const first = raw.slice(0, pauseIdx + 1);
      const second = raw.slice(pauseIdx + 1);
      if (ctx.measureText(first).width <= maxWidth && ctx.measureText(second).width <= maxWidth) {
        return [first, second];
      }
    }

    const chars = Array.from(raw);
    const lines = [];
    let current = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n') {
        lines.push(current);
        current = '';
        continue;
      }
      const next = current + ch;
      const isClosingPunct = /[」』”。，、？！]/.test(ch);
      if (ctx.measureText(next).width > maxWidth && current.length > 0 && !isClosingPunct) {
        lines.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawSpacedText(ctx, text, cx, cy, tracking) {
    const chars = Array.from(String(text || ''));
    if (!tracking || chars.length <= 1) {
      ctx.fillText(text, cx, cy);
      return;
    }
    const widths = chars.map(function (ch) { return ctx.measureText(ch).width; });
    const total = widths.reduce(function (a, b) { return a + b; }, 0) + tracking * (chars.length - 1);
    let x = cx - total / 2;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, cy);
      x += widths[i] + tracking;
    }
    ctx.textAlign = prevAlign;
  }

  function drawLinenGrain(ctx, w, h, isLight) {
    ctx.save();
    ctx.strokeStyle = isLight ? 'rgba(92, 78, 60, 0.016)' : 'rgba(255, 248, 236, 0.016)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 6) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let x = 0; x < w; x += 6) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }

    ctx.fillStyle = isLight ? 'rgba(84, 70, 52, 0.025)' : 'rgba(255, 250, 240, 0.022)';
    let seed = 20261225;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    for (let i = 0; i < 2200; i++) {
      const rx = rand() * w;
      const ry = rand() * h;
      const rs = rand() > 0.72 ? 2 : 1;
      ctx.fillRect(rx, ry, rs, rs);
    }
    ctx.restore();
  }

  function drawImageCover(ctx, img, dx, dy, dw, dh) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.max(dw / iw, dh / ih);
    const sw = dw / scale;
    const sh = dh / scale;
    const sx = (iw - sw) / 2;
    const sy = (ih - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    return { sx: sx, sy: sy, sw: sw, sh: sh, iw: iw, ih: ih };
  }

  function buildShareUrl(treeId, source) {
    const from = source || 'poster';
    try {
      const loc = window.location;
      if (loc.protocol === 'http:' || loc.protocol === 'https:') {
        const base = loc.origin + loc.pathname;
        return base + '?from=' + encodeURIComponent(from) + '&t=' + encodeURIComponent(treeId);
      }
    } catch (e) {
      // ignore
    }
    return 'https://christmas-tree-demo.local/?from=' + encodeURIComponent(from) + '&t=' + encodeURIComponent(treeId);
  }

  function renderPosterWithImage(img, tree, star, options) {
    const opts = options || {};
    const hideWish = Boolean(opts.hideWish);
    const theme = opts.theme === 'twilight' ? 'twilight' : 'ivory';
    const isIvory = theme === 'ivory';

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    const p = tree.palette;

    // 1. 底纸
    if (isIvory) {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bgGrad.addColorStop(0, '#F6F1E9');
      bgGrad.addColorStop(1, '#EFE8DC');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bgGrad.addColorStop(0, p.bgTop);
      bgGrad.addColorStop(0.62, p.bgBottom);
      bgGrad.addColorStop(1, '#0F131A');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    drawLinenGrain(ctx, WIDTH, HEIGHT, isIvory);

    const inkPrimary = isIvory ? '#1D222B' : (p.textLight || '#F5EFE6');
    const inkSecondary = isIvory ? '#5C574F' : 'rgba(245, 239, 230, 0.74)';
    const inkMuted = isIvory ? '#8B847A' : 'rgba(245, 239, 230, 0.48)';
    const inkAccent = isIvory ? '#8B694C' : p.accent;
    const hairline = isIvory ? 'rgba(36, 32, 26, 0.11)' : 'rgba(245, 239, 230, 0.13)';

    // 2. 顶部极简展陈眉标（150px 优雅大留白边距）
    const marginX = 140;
    const artSize = WIDTH - marginX * 2; // 800 × 800 完整 1:1 零裁切！
    const artX = marginX;
    const artY = 98;

    ctx.textBaseline = 'middle';
    ctx.font = '400 20px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkMuted;
    ctx.textAlign = 'left';
    ctx.fillText('MY CHRISTMAS TREE   ·   ' + (tree.code || 'NO. 01'), marginX, 62);
    ctx.textAlign = 'right';
    ctx.fillText('WINTER 2026', WIDTH - marginX, 62);

    // 3. 完整 1:1 油画画框（零裁切完整呈现雪脚印、花盆、公路与倒影）
    ctx.save();
    ctx.shadowColor = isIvory ? 'rgba(32, 24, 16, 0.14)' : 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = p.bgTop;
    ctx.fillRect(artX, artY, artSize, artSize);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(artX, artY, artSize, artSize);
    ctx.clip();

    if (img) {
      const crop = drawImageCover(ctx, img, artX, artY, artSize, artSize);

      const vig = ctx.createRadialGradient(
        artX + artSize / 2, artY + artSize * 0.48, artSize * 0.28,
        artX + artSize / 2, artY + artSize * 0.5, artSize * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10,13,18,0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(artX, artY, artSize, artSize);

      if (!hideWish && star) {
        const apex = tree.apexPct || { x: 50, y: 31 };
        const imgApexX = (apex.x / 100) * crop.iw;
        const imgApexY = (apex.y / 100) * crop.ih;
        const drawApexX = artX + ((imgApexX - crop.sx) / crop.sw) * artSize;
        const drawApexY = artY + ((imgApexY - crop.sy) / crop.sh) * artSize;
        globalScope.ChristmasTreeArt.drawPainterlyStarCanvas(ctx, star, drawApexX, drawApexY, 20, false);
      }
    }
    ctx.restore();

    ctx.strokeStyle = isIvory ? 'rgba(28, 24, 20, 0.09)' : 'rgba(245, 239, 230, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(artX, artY, artSize, artSize);

    // 4. 下方纯粹字号阶梯排版（全部统一 400 字重，仅英文+中文两种衬线体）
    ctx.textAlign = 'center';

    // 第一层级：树名大字 (56px)
    ctx.font = '400 56px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkPrimary;
    drawSpacedText(ctx, tree.name, WIDTH / 2, 962, 12);

    // 第二层级：英文副题与短称 (22px)
    ctx.font = '400 22px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkAccent;
    ctx.fillText(tree.enName.toUpperCase() + '   ·   ' + tree.archetype, WIDTH / 2, 1012);

    // 第三层级：签名诗句 (30px)
    ctx.font = '400 30px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkPrimary;
    const quoteLines = wrapLines(ctx, '「' + tree.signature + '」', artSize);
    const quoteY = quoteLines.length === 1 ? 1080 : 1068;
    quoteLines.forEach(function (line, idx) {
      ctx.fillText(line, WIDTH / 2, quoteY + idx * 44);
    });

    // 第四层级：三个标签 (20px)
    const tagsY = quoteY + quoteLines.length * 44 + 22;
    ctx.font = '400 20px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkSecondary;
    ctx.fillText(tree.tags.join('   ·   '), WIDTH / 2, tagsY);

    // 第五层级：树顶星心愿 (19px)
    if (!hideWish && star) {
      const wishY = Math.min(1232, tagsY + 46);
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2 - 40, wishY - 22);
      ctx.lineTo(WIDTH / 2 + 40, wishY - 22);
      ctx.stroke();

      const wishLine = star.name + '  ·  ' + star.posterWish;
      ctx.font = '400 19px ' + EDITORIAL_FONT;
      const textW = ctx.measureText(wishLine).width;
      const startX = WIDTH / 2 - textW / 2 + 10;

      globalScope.ChristmasTreeArt.drawPainterlyStarCanvas(ctx, star, startX - 22, wishY + 3, 7.5, isIvory);
      ctx.textAlign = 'left';
      ctx.fillStyle = inkSecondary;
      ctx.fillText(wishLine, startX - 4, wishY + 4);
    }

    // 5. 底部留白页脚 + 融合式极简二维码
    ctx.strokeStyle = hairline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(marginX, 1276);
    ctx.lineTo(WIDTH - marginX, 1276);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '400 24px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkPrimary;
    ctx.fillText('测测你是哪一棵圣诞树', marginX, 1326);

    ctx.font = '400 18px ' + EDITORIAL_FONT;
    ctx.fillStyle = inkMuted;
    ctx.fillText('扫码点亮 12 盏灯 · 约 90 秒', marginX, 1360);

    const qrUrl = buildShareUrl(tree.id, 'poster');
    const qrSize = 94;
    const qrX = WIDTH - marginX - qrSize;
    const qrY = 1290;
    globalScope.MinimalQR.drawToCanvas(ctx, qrUrl, qrX, qrY, qrSize, {
      dark: isIvory ? '#23262E' : '#141820',
      light: isIvory ? '#F1EAE0' : '#F4EFE6',
      quiet: 2
    });

    const dataUrl = canvas.toDataURL('image/png');
    const blobPromise = new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
      } else {
        resolve(null);
      }
    });

    return {
      canvas: canvas,
      dataUrl: dataUrl,
      blobPromise: blobPromise,
      qrUrl: qrUrl
    };
  }

  function renderPosterAsync(tree, star, options) {
    const fontsReady = (document.fonts && document.fonts.ready)
      ? document.fonts.ready.catch(function () {})
      : Promise.resolve();

    return Promise.all([
      fontsReady,
      globalScope.ChristmasTreeArt.loadImage(tree.id).catch(function () { return null; })
    ]).then(function (results) {
      return renderPosterWithImage(results[1], tree, star, options);
    });
  }

  globalScope.ChristmasTreePoster = {
    renderPosterAsync: renderPosterAsync,
    buildShareUrl: buildShareUrl
  };
})(typeof window !== 'undefined' ? window : globalThis);
