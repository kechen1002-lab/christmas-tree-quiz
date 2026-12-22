/**
 * 极简离线 QR Code 生成器 (ISO/IEC 18004 Byte Mode, ECC Level L, Version 1–8)
 * 零外部依赖，确保海报在离线/本地 file:// 环境下也能导出真实可扫二维码
 */
(function (globalScope) {
  'use strict';

  // Version 1..8, ECC Level L 参数: [totalCodewords, ecCodewordsPerBlock, numBlocks]
  // 所有 Version 1..8 Level L 均为单块或等分块，方便严格计算
  const VERSION_TABLE = [
    null,
    { size: 21, dataBytes: 19,  ecPerBlock: 7,  blocks: 1, align: [] },
    { size: 25, dataBytes: 34,  ecPerBlock: 10, blocks: 1, align: [6, 18] },
    { size: 29, dataBytes: 55,  ecPerBlock: 15, blocks: 1, align: [6, 22] },
    { size: 33, dataBytes: 80,  ecPerBlock: 20, blocks: 1, align: [6, 26] },
    { size: 37, dataBytes: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
    { size: 41, dataBytes: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
    { size: 45, dataBytes: 156, ecPerBlock: 20, blocks: 2, align: [6, 22, 38] },
    { size: 49, dataBytes: 194, ecPerBlock: 24, blocks: 2, align: [6, 24, 42] }
  ];

  // GF(256) 乘除表（本原多项式 x^8 + x^4 + x^3 + x^2 + 1 = 0x11D）
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Array(ecCount).fill(0);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem.shift();
      rem.push(0);
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 128) out.push(c);
      else if (c < 2048) out.push((c >> 6) | 192, (c & 63) | 128);
      else out.push((c >> 12) | 224, ((c >> 6) & 63) | 128, (c & 63) | 128);
    }
    return out;
  }

  function encodeData(bytes, version) {
    const spec = VERSION_TABLE[version];
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }
    // Byte mode indicator: 0100
    pushBits(0b0100, 4);
    // Character count indicator: 8 bits for versions 1–9
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }
    // Terminator (up to 4 zero bits)
    const maxBits = spec.dataBytes * 8;
    const term = Math.min(4, maxBits - bits.length);
    pushBits(0, term);
    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);
    // Convert to bytes
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    // Pad codewords 0xEC, 0x11
    let padToggle = true;
    while (data.length < spec.dataBytes) {
      data.push(padToggle ? 0xec : 0x11);
      padToggle = !padToggle;
    }

    // Split into blocks & compute Reed-Solomon EC
    const blockSize = Math.floor(spec.dataBytes / spec.blocks);
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < spec.blocks; b++) {
      const slice = data.slice(offset, offset + blockSize);
      offset += blockSize;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, spec.ecPerBlock));
    }

    // Interleave data codewords, then EC codewords
    const finalBytes = [];
    for (let i = 0; i < blockSize; i++) {
      for (let b = 0; b < spec.blocks; b++) {
        finalBytes.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) {
        finalBytes.push(ecBlocks[b][i]);
      }
    }

    // Remainder bits for versions 2-6: 7 bits; versions 7-8: 0 bits
    const finalBits = [];
    for (let i = 0; i < finalBytes.length; i++) {
      for (let bit = 7; bit >= 0; bit--) {
        finalBits.push((finalBytes[i] >>> bit) & 1);
      }
    }
    const remBits = version >= 2 && version <= 6 ? 7 : 0;
    for (let i = 0; i < remBits; i++) finalBits.push(0);
    return finalBits;
  }

  function computeFormatBits(eccLevelBits, maskPattern) {
    const data = (eccLevelBits << 3) | maskPattern;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function computeVersionBits(version) {
    let rem = version;
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    }
    return (version << 12) | rem;
  }

  function generateMatrix(text) {
    const bytes = utf8Bytes(String(text || ''));
    let version = 1;
    for (let v = 1; v < VERSION_TABLE.length; v++) {
      // 4 mode bits + 8 len bits = 12 bits => overhead 2 bytes
      if (bytes.length <= VERSION_TABLE[v].dataBytes - 2) {
        version = v;
        break;
      }
      if (v === VERSION_TABLE.length - 1) {
        version = v;
      }
    }
    const spec = VERSION_TABLE[version];
    const size = spec.size;
    // Truncate safely if exceptionally long
    const safeBytes = bytes.slice(0, spec.dataBytes - 2);
    const codeBits = encodeData(safeBytes, version);

    const modules = Array.from({ length: size }, function () { return new Array(size).fill(false); });
    const isFunc = Array.from({ length: size }, function () { return new Array(size).fill(false); });

    function setFunc(r, c, val) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = !!val;
        isFunc[r][c] = true;
      }
    }

    // Finder patterns + separators
    function drawFinder(top, left) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = top + dr;
          const c = left + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
          setFunc(r, c, dist !== 2 && dist !== 4);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 0; i < size; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const pos = spec.align;
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const r0 = pos[i];
        const c0 = pos[j];
        if (isFunc[r0][c0]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(r0 + dr, c0 + dc, dist !== 1);
          }
        }
      }
    }

    // Reserve format info & dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = size - 8; i < size; i++) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
    setFunc(size - 8, 8, true); // Dark module

    // Reserve version info for version >= 7
    if (version >= 7) {
      const vBits = computeVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits in upward/downward zigzag
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let offset = 0; offset < 2; offset++) {
          const c = col - offset;
          if (!isFunc[row][c]) {
            modules[row][c] = bitIdx < codeBits.length ? codeBits[bitIdx] === 1 : false;
            bitIdx++;
          }
        }
      }
      upward = !upward;
    }

    // Apply mask pattern 0 ((r + c) % 2 === 0) or pick best of 0..7
    const maskFns = [
      function (r, c) { return (r + c) % 2 === 0; },
      function (r) { return r % 2 === 0; },
      function (r, c) { return c % 3 === 0; },
      function (r, c) { return (r + c) % 3 === 0; },
      function (r, c) { return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; },
      function (r, c) { return ((r * c) % 2) + ((r * c) % 3) === 0; },
      function (r, c) { return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; },
      function (r, c) { return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; }
    ];

    function applyMask(maskIdx) {
      const copy = modules.map(function (row) { return row.slice(); });
      const fn = maskFns[maskIdx];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && fn(r, c)) {
            copy[r][c] = !copy[r][c];
          }
        }
      }
      // Write format bits (ECC L = 0b01)
      const fBits = computeFormatBits(0b01, maskIdx);
      for (let i = 0; i <= 5; i++) copy[8][i] = ((fBits >>> (14 - i)) & 1) !== 0;
      copy[8][7] = ((fBits >>> 8) & 1) !== 0;
      copy[8][8] = ((fBits >>> 7) & 1) !== 0;
      copy[7][8] = ((fBits >>> 6) & 1) !== 0;
      for (let i = 9; i < 15; i++) copy[14 - i][8] = ((fBits >>> (14 - i)) & 1) !== 0;

      for (let i = 0; i < 8; i++) copy[8][size - 1 - i] = ((fBits >>> i) & 1) !== 0;
      for (let i = 8; i < 15; i++) copy[size - 15 + i][8] = ((fBits >>> i) & 1) !== 0;
      copy[size - 8][8] = true;
      return copy;
    }

    function penaltyScore(grid) {
      let score = 0;
      // Adjacent modules in row/col
      for (let r = 0; r < size; r++) {
        let runColor = grid[r][0], runLen = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === runColor) {
            runLen++;
            if (runLen === 5) score += 3;
            else if (runLen > 5) score += 1;
          } else {
            runColor = grid[r][c];
            runLen = 1;
          }
        }
      }
      for (let c = 0; c < size; c++) {
        let runColor = grid[0][c], runLen = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === runColor) {
            runLen++;
            if (runLen === 5) score += 3;
            else if (runLen > 5) score += 1;
          } else {
            runColor = grid[r][c];
            runLen = 1;
          }
        }
      }
      // 2x2 blocks
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
            score += 3;
          }
        }
      }
      return score;
    }

    let bestGrid = null;
    let bestPenalty = Infinity;
    for (let m = 0; m < 8; m++) {
      const candidate = applyMask(m);
      const p = penaltyScore(candidate);
      if (p < bestPenalty) {
        bestPenalty = p;
        bestGrid = candidate;
      }
    }

    return bestGrid;
  }

  /**
   * 绘制到 Canvas（自动含静区 quietZone）
   */
  function drawToCanvas(ctx, text, x, y, sizePx, options) {
    const opts = options || {};
    const dark = opts.dark || '#11161D';
    const light = opts.light || '#F6F3EC';
    const quiet = typeof opts.quiet === 'number' ? opts.quiet : 3;

    const grid = generateMatrix(text);
    const n = grid.length;
    const total = n + quiet * 2;
    const cell = sizePx / total;

    ctx.save();
    ctx.fillStyle = light;
    ctx.fillRect(x, y, sizePx, sizePx);

    ctx.fillStyle = dark;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          // 略微 +0.3px 防亚像素缝隙
          ctx.fillRect(
            x + (c + quiet) * cell,
            y + (r + quiet) * cell,
            Math.ceil(cell + 0.25),
            Math.ceil(cell + 0.25)
          );
        }
      }
    }
    ctx.restore();
  }

  globalScope.MinimalQR = {
    generateMatrix: generateMatrix,
    drawToCanvas: drawToCanvas
  };
})(typeof window !== 'undefined' ? window : globalThis);
