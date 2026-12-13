/* iStudyJ — прописи: векторный образец с порядком штрихов, рисование, проверка формы. */
(function () {
  'use strict';

  const FONT = '"Yu Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Meiryo", sans-serif';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function setupCanvas(canvas, size) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.dataset.logical = String(size);
    canvas.dataset.dpr = String(dpr);
    return ctx;
  }

  function bindGuide(cell) {
    const svg = cell.querySelector('.hw-guide svg.stroke-guide');
    if (!svg || svg.dataset.ready === '1') return;
    const paths = [...svg.querySelectorAll('path.stroke-base')];
    paths.forEach((path, index) => {
      let len = 0;
      try { len = path.getTotalLength(); } catch (e) { len = 0; }
      if (!len) return;

      const addArrow = (fraction) => {
        const a = path.getPointAtLength(len * fraction);
        const b = path.getPointAtLength(Math.min(len, len * fraction + 0.8));
        const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        const arrow = document.createElementNS(SVG_NS, 'path');
        arrow.setAttribute('d', 'M-3.2,-3.2 L4.4,0 L-3.2,3.2 Z');
        arrow.setAttribute('transform', `translate(${a.x.toFixed(2)} ${a.y.toFixed(2)}) rotate(${angle.toFixed(1)})`);
        arrow.setAttribute('class', 'stroke-arrow');
        svg.appendChild(arrow);
      };

      // Для длинных штрихов — две стрелки, чтобы направление читалось.
      if (len > 120) addArrow(0.52);
      addArrow(0.83);

      const start = path.getPointAtLength(0);
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', start.x.toFixed(2));
      circle.setAttribute('cy', start.y.toFixed(2));
      circle.setAttribute('r', '3.5');
      circle.setAttribute('class', 'stroke-start');
      svg.appendChild(circle);

      const number = document.createElementNS(SVG_NS, 'text');
      number.setAttribute('x', start.x.toFixed(2));
      number.setAttribute('y', (start.y + 1.55).toFixed(2));
      number.setAttribute('class', 'stroke-num');
      number.textContent = String(index + 1);
      svg.appendChild(number);
    });
    svg.dataset.ready = '1';
  }

  function clearCell(cell) {
    const draw = cell.querySelector('.hw-draw');
    if (draw) {
      draw.getContext('2d').clearRect(0, 0, draw.width, draw.height);
      draw.dataset.ink = '';
    }
    cell.classList.remove('hw-good', 'hw-bad');
    cell.dataset.result = '';
  }

  function bindCell(cell) {
    const draw = cell.querySelector('.hw-draw');
    if (!draw || draw.dataset.ready === '1') return;
    const size = parseInt(cell.dataset.size || '210', 10);
    cell.style.width = size + 'px';
    cell.style.height = size + 'px';
    setupCanvas(draw, size);
    bindGuide(cell);

    const ctx = draw.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1d1f';
    ctx.lineWidth = Math.max(2.6, size * 0.026);

    let drawing = false;
    let last = null;

    function pos(e) {
      const r = draw.getBoundingClientRect();
      const logical = parseFloat(draw.dataset.logical || size);
      return {
        x: (e.clientX - r.left) * logical / Math.max(1, r.width),
        y: (e.clientY - r.top) * logical / Math.max(1, r.height)
      };
    }

    function begin(e) {
      drawing = true;
      cell.classList.remove('hw-good', 'hw-bad');
      cell.dataset.result = '';
      try { draw.setPointerCapture(e.pointerId); } catch (err) {}
      last = pos(e);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(last.x + 0.01, last.y + 0.01);
      ctx.stroke();
    }
    function move(e) {
      if (!drawing) return;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    }
    function end() {
      if (!drawing) return;
      drawing = false;
      draw.dataset.ink = '1';
    }

    draw.addEventListener('pointerdown', begin);
    draw.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => draw.addEventListener(ev, end));
    ['selectstart', 'contextmenu', 'dragstart'].forEach(ev => {
      cell.addEventListener(ev, e => e.preventDefault());
    });
    draw.style.touchAction = 'none';
    draw.dataset.ready = '1';
  }

  function bindAll(root) {
    (root || document).querySelectorAll('.hw-cell').forEach(bindCell);
  }

  function inkPoints(canvas) {
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pts = [];
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        const k = (y * canvas.width + x) * 4;
        if (img[k + 3] > 35 && (img[k] < 245 || img[k + 1] < 245 || img[k + 2] < 245)) pts.push([x, y]);
      }
    }
    return pts;
  }

  function referencePoints(text, w, h) {
    const ref = document.createElement('canvas');
    ref.width = w;
    ref.height = h;
    const ctx = ref.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let fontSize = h * 0.66;
    ctx.font = `500 ${fontSize}px ${FONT}`;
    const width = ctx.measureText(text).width;
    if (width > w * 0.86) {
      fontSize *= (w * 0.86) / width;
      ctx.font = `500 ${fontSize}px ${FONT}`;
    }
    ctx.fillText(text, w / 2, h / 2 + h * 0.03);
    const img = ctx.getImageData(0, 0, w, h).data;
    const pts = [];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (img[(y * w + x) * 4 + 3] > 40) pts.push([x, y]);
      }
    }
    return pts;
  }

  function strokeReferencePoints(char, w, h) {
    const paths = (window.STROKE_DATA || {})[char];
    if (!paths || !paths.length || typeof Path2D === 'undefined') return null;
    const ref = document.createElement('canvas');
    ref.width = w;
    ref.height = h;
    const ctx = ref.getContext('2d');
    const pad = w * 0.055;
    const scale = (w - pad * 2) / 109;
    ctx.save();
    ctx.translate(pad, pad);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    paths.forEach(d => {
      try { ctx.stroke(new Path2D(d)); } catch (e) {}
    });
    ctx.restore();
    const img = ctx.getImageData(0, 0, w, h).data;
    const pts = [];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (img[(y * w + x) * 4 + 3] > 40) pts.push([x, y]);
      }
    }
    return pts;
  }

  function bounds(points) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    points.forEach(([x, y]) => {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    });
    return { minX, minY, maxX, maxY };
  }

  function normalize(points) {
    const b = bounds(points);
    const w = Math.max(1, b.maxX - b.minX);
    const h = Math.max(1, b.maxY - b.minY);
    return points.map(([x, y]) => [30 + (x - b.minX) / w * 140, 30 + (y - b.minY) / h * 140]);
  }

  function coverageScore(userPoints, refPoints) {
    const a = normalize(userPoints);
    const b = normalize(refPoints);
    const setA = new Set(a.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`));
    const setB = new Set(b.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`));
    const near = (pts, set, r) => {
      let hit = 0;
      for (const [x, y] of pts) {
        let found = false;
        const xi = Math.round(x), yi = Math.round(y);
        for (let yy = yi - r; yy <= yi + r && !found; yy += 1) {
          for (let xx = xi - r; xx <= xi + r; xx += 1) {
            if (set.has(`${xx},${yy}`)) { found = true; break; }
          }
        }
        if (found) hit++;
      }
      return hit / Math.max(1, pts.length);
    };
    const precision = near(a, setB, 9);
    const recall = near(b, setA, 9);
    const f = 2 * precision * recall / Math.max(0.0001, precision + recall);
    return { score: f, precision, recall };
  }

  function compareCanvas(canvas, text) {
    if (!canvas || !text) return { empty: true };
    const ink = inkPoints(canvas);
    if (ink.length < 25) return { empty: true };
    const ref = referencePoints(text, canvas.width, canvas.height);
    if (!ref.length) return { empty: true };
    const result = coverageScore(ink, ref);
    const ratio = ink.length / ref.length;
    return {
      empty: false,
      score: result.score,
      ratio,
      accepted: result.score >= 0.47 && ratio > 0.13 && ratio < 4.2
    };
  }

  function compareCanvasToStrokes(canvas, char) {
    if (!canvas || !char) return { empty: true };
    const ink = inkPoints(canvas);
    if (ink.length < 25) return { empty: true };
    const ref = strokeReferencePoints(char, canvas.width, canvas.height);
    if (!ref || !ref.length) return { empty: true };
    const result = coverageScore(ink, ref);
    const ratio = ink.length / ref.length;
    return {
      empty: false,
      score: result.score,
      ratio,
      accepted: result.score >= 0.47 && ratio > 0.10 && ratio < 5.2
    };
  }

  function compareCanvasSmart(canvas, text) {
    return (window.STROKE_DATA || {})[text] ? compareCanvasToStrokes(canvas, text) : compareCanvas(canvas, text);
  }

  function checkCell(cell) {
    const draw = cell.querySelector('.hw-draw');
    const result = compareCanvasSmart(draw, cell.dataset.char);
    if (result.empty) return { empty: true };
    cell.classList.toggle('hw-good', result.accepted);
    cell.classList.toggle('hw-bad', !result.accepted);
    cell.dataset.result = result.accepted ? 'good' : 'bad';
    return result;
  }

  function checkAll(root) {
    const cells = [...(root || document).querySelectorAll('.hw-cell')];
    let filled = 0, good = 0;
    const details = cells.map(cell => {
      const r = checkCell(cell);
      if (!r.empty) filled++;
      if (r.accepted) good++;
      return r;
    });
    return { cells: cells.length, filled, good, details };
  }

  function clearAll(root) {
    (root || document).querySelectorAll('.hw-cell').forEach(clearCell);
  }

  function setGuide(root, visible) {
    (root || document).querySelectorAll('.hw-guide').forEach(c => {
      const cell = c.closest('.hw-cell');
      if (cell && cell.dataset.study) return; // учебные прописи сами управляют подсказкой
      c.style.opacity = visible ? '1' : '0';
    });
    (root || document).querySelectorAll('.hw-cell').forEach(c => {
      if (c.dataset.study) return;
      c.classList.toggle('guide-off', !visible);
    });
  }

  window.Handwriting = { bindAll, checkCell, checkAll, clearAll, setGuide, clearCell, compareCanvas, compareCanvasToStrokes, compareCanvasSmart };
})();
