/* A still, layered lake with a separate moving skiff. No animation loop or external assets. */
(() => {
  'use strict';
  const path = (c, points) => {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  };
  function poly(c, colour, points) {
    path(c, points);
    c.closePath();
    c.fillStyle = colour;
    c.fill();
  }
  function line(c, colour, weight, points) {
    path(c, points);
    c.strokeStyle = colour;
    c.lineWidth = weight;
    c.stroke();
  }
  function oval(c, colour, x, y, rx, ry = rx) {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  function fade(c, y, end, colours) {
    const g = c.createLinearGradient(0, y, 0, end);
    colours.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  }
  function light(c, x, y, r, colour, opacity = 1) {
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, colour + '00');
    c.save();
    c.globalAlpha *= opacity;
    oval(c, glow, x, y, r);
    c.restore();
  }
  function star(c, x, y, r, colour) {
    const corners = [];
    for (let k = 0; k < 8; k++) {
      const scale = k % 2 ? r * 0.23 : r;
      corners.push([x + Math.cos(k * Math.PI / 4) * scale * 0.7, y + Math.sin(k * Math.PI / 4) * scale]);
    }
    poly(c, colour, corners);
  }
  function lamp(c, x, y, colour, size) {
    light(c, x, y, 6 * size, colour, 0.42);
    light(c, x, y, 2 * size, colour, 0.7);
    poly(c, '#fff0bd', [[x, y - size], [x + size * 0.66, y], [x, y + size], [x - size * 0.66, y]]);
  }
  function beacon(c, x, y, h, colour) {
    c.save();
    c.translate(x, y);
    c.scale(h / 110, h / 110);
    poly(c, '#12203a', [[-15, 0], [-6, -70], [6, -70], [15, 0]]);
    poly(c, '#39506a', [[-15, 0], [-6, -70], [0, -70], [-6, 0]]);
    poly(c, '#0d1c35', [[-12, -73], [0, -108], [12, -73], [0, -66]]);
    poly(c, '#7d93a6', [[-12, -73], [0, -108], [-2, -76]]);
    line(c, '#a5d6d7', 1.4, [[0, -144], [0, -94]]);
    line(c, '#12203a', 3, [[-14, -66], [14, -66]]);
    lamp(c, 0, -75, colour, 6);
    c.restore();
  }
  function ridge(c, w, y, height, fill, lit, seed) {
    const step = w / 17;
    const tops = [];
    for (let k = -1; k <= 18; k++) {
      const x = step * (k + 0.5 * seed());
      const lift = Math.min(1, Math.abs(x / w - 0.535) * 3.8);
      tops.push([x, y - height * (0.14 + seed() * 0.86) * (0.35 + lift * 0.65)]);
    }
    poly(c, fill, [[-step, 454], ...tops, [w + step, 454]]);
    for (let k = 1; k < tops.length - 1; k++) {
      const [x, py] = tops[k];
      const right = x < w * 0.54;
      const next = tops[k + (right ? 1 : -1)];
      if (next[1] > py) {
        poly(c, lit, [[x, py], next, [x + (right ? 1 : -1) * step * 0.34, py + (y - py) * 0.74]]);
      }
    }
  }
  function pine(c, x, y, h, colour) {
    poly(c, colour, [[x, y - h], [x - h * 0.13, y - h * 0.37], [x - h * 0.07, y - h * 0.39],
      [x - h * 0.19, y], [x + h * 0.18, y], [x + h * 0.08, y - h * 0.35], [x + h * 0.12, y - h * 0.33]]);
  }
  function tree(c, x, y, h, seed) {
    line(c, '#181c38', 3, [[x, y], [x, y - h * 0.56], [x - h * 0.24, y - h * 0.75]]);
    line(c, '#181c38', 2, [[x, y - h * 0.44], [x + h * 0.26, y - h * 0.76]]);
    for (let i = 0; i < 21; i++) {
      const dx = seed() - 0.5;
      const dy = seed() * 0.34 - 0.98 + dx * dx;
      oval(c, ['#a24762', '#e67c8b', '#ffb696'][i % 3], x + dx * h, y + dy * h, 0.12 * h, 0.1 * h);
    }
  }
  function skywheel(c, x, y, radius, colour, complete) {
    c.save();
    c.translate(x, y);
    light(c, 0, 0, radius * 3.8, colour, 0.4);
    for (const scale of [1.09, 1.34, 1.42]) {
      c.beginPath();
      c.arc(0, 0, radius * scale, 0, 2 * Math.PI);
      c.strokeStyle = '#ffe2b66b';
      c.lineWidth = scale === 1.09 ? 1.5 : 0.9;
      c.stroke();
    }
    for (let i = 0; i < 72; i++) {
      c.rotate(Math.PI / 36);
      const key = i % 6 === 5;
      line(c, key ? '#ffe9c1ce' : '#ffe9c159', key ? 1.6 : 0.75, [[0, -radius * 1.34], [0, -radius * (key ? 1.21 : 1.31)]]);
      if (key) {
        star(c, 0, -radius * 1.42, i % 18 === 17 ? 8 : 4, '#fff4d7');
      }
    }
    const moon = fade(c, -radius, radius, [[0, '#fefbe6'], [0.56, '#ffeab6'], [1, '#ffa984']]);
    oval(c, moon, 0, 0, radius);
    if (!complete) {
      const shadow = fade(c, -radius, radius, [[0, '#1d365d'], [1, '#c4827b']]);
      oval(c, shadow, -radius * 0.13, -radius * 0.2, radius * 0.858);
    }
    c.restore();
  }

  function lake(c, width, height, state) {
    const { route, ending, seen, memory } = state;
    const gold = '#ffbc71';
    const accent = route?.colour || gold;
    const result = ending === null ? '' : route.id + ending;
    const all = seen.length === 3;
    const h = 800;
    const w = width * h / height;
    const water = 444;
    const mx = w * 0.535;
    const r = Math.min(w * 0.122, 100);
    let n = 81643;
    const seed = () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
    c.save();
    c.scale(height / h, height / h);
    c.fillStyle = fade(c, 0, water, [[0, '#061127'], [0.35, '#133560'], [0.67, '#546092'], [0.86, '#fb947e'], [1, '#ffcb89']]);
    c.fillRect(0, 0, w, water + 3);
    light(c, mx, water, 370, accent, 0.59);
    for (let k = 0; k < 340; k++) {
      const x = seed() * w;
      const y = seed() * 330;
      const size = seed();
      if (size > 0.963) {
        star(c, x, y, 2 + seed() * 4, '#fce7b6df');
      } else {
        oval(c, '#f1f4ff95', x, y, size + 0.18);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = (0.11 + i * 0.18) * w;
      const y = i % 2 ? 95 : 154;
      line(c, '#abdaff42', 1.15, [[x + 75, y - 57], [x, y]]);
      star(c, x, y, 4, '#fff3ca');
    }
    skywheel(c, mx, 224, r, accent, !!result && all);
    for (let i = 0; i < 19; i++) {
      const x = seed() * w;
      const y = 258 + seed() * 117;
      const size = 35 + seed() * 193;
      poly(c, '#ffddc329', [[x - size, y], [x, y - seed() * 6 - 1], [x + size * 0.46, y]]);
    }
    ridge(c, w, water - 8, 207, '#424677', '#df9c978c', seed);
    ridge(c, w, water - 1, 165, '#253961', '#6288a590', seed);
    ridge(c, w, water + 1, 80, '#152947', '#85587a88', seed);
    for (const [fx, high] of [[0.22, 91], [0.28, 52], [0.325, 69], [0.8, 53], [0.84, 96], [0.89, 49]]) {
      beacon(c, w * fx, 417, high, accent);
    }
    const lamps = [];
    for (let i = 0; i < 42; i++) {
      const x = w * (seed() * 0.28 + (i % 2 ? 0.7 : 0.07));
      const y = 390 + seed() * 41;
      const size = 4 + seed() * 11;
      poly(c, '#13233f', [[x - size, y + 12], [x - size, y - 2], [x, y - size], [x + size, y], [x + size, y + 12]]);
      if (result !== 'bara0' && (i % 2 || result === 'tirta1')) {
        lamps.push([x, y, result === 'tirta1' ? accent : gold]);
      }
    }
    for (const [x, y, colour] of lamps) {
      lamp(c, x, y, colour, result === 'tirta1' ? 3.4 : 2);
    }
    if (result === 'tirta0') {
      const trail = [];
      for (let k = 0; k < 12; k++) {
        const x = (0.635 + k / 56 + Math.sin(k * 0.8) * 0.028) * w;
        trail.push([x, 433 - k * 8]);
      }
      line(c, '#a8edff', 2, trail);
      trail.forEach(([x, y]) => lamp(c, x, y, accent, 4.1));
    }
    if (route?.id === 'kasih') {
      for (let k = 0; k < 9; k++) {
        tree(c, (0.74 + k * 0.03) * w, 438, 38 + seed() * 33, seed);
      }
    }
    c.fillStyle = fade(c, water, h, [[0, '#c28a92'], [0.045, '#587399'], [0.18, '#2b537c'], [0.5, '#102e53'], [0.94, '#050f24']]);
    c.fillRect(0, water, w, h - water);
    for (let i = 0; i < 1260; i++) {
      const x = seed() * w;
      const d = seed();
      const y = water + 345 * d;
      const l = 0.7 + seed() * 44 * (d + 0.24);
      line(c, i % 3 ? '#8fd5ee3a' : '#020e2c60', 0.5 + d * 1.6, [[x, y], [x + l, y]]);
    }
    for (let i = 0; i < 335; i++) {
      const d = seed() ** 2;
      const x = mx + (seed() - 0.5) * r * (0.34 + 2.7 * d + seed() * 0.94);
      const y = water + d * 281;
      const l = 0.9 + seed() * (1 + d) * 18;
      line(c, i % 4 ? accent + '92' : '#fff6c6c9', 0.45 + seed() * 1.7, [[x - l, y], [x + l, y]]);
    }
    for (const [x, , colour] of lamps) {
      for (let i = 0; i < 6; i++) {
        const y = water + seed() * 43;
        line(c, colour + '77', 1.5, [[x - seed() * 7, y], [x + seed() * 6, y]]);
      }
    }
    for (let side = 0; side < 2; side++) {
      c.save();
      if (side) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      const headland = w * (side ? 0.158 : 0.17);
      poly(c, '#091931', [[0, 364], [headland * 0.6, 424], [headland, 475], [0, 488]]);
      for (let k = 0; k < 26; k++) {
        const x = seed() * headland;
        pine(c, x, 395 + x / headland * 80, (1.05 - x / headland) * (35 + 103 * seed()), '#091931');
      }
      poly(c, '#050f23', [[0, 655], [0.23 * w, 745], [0.33 * w, h], [0, h]]);
      for (let i = 0; i < 40; i++) {
        const x = seed() * 0.3 * w;
        const y = 695 + x / w * 342;
        const t = 38 + seed() * 85;
        line(c, '#061429', 3, [[x, y], [x - 8, y - t * 0.61], [x + 4, y - t]]);
        if (i % 4 === 0) {
          lamp(c, x + 4, y - t, accent, 1.9 + seed() * 2);
        }
      }
      c.restore();
    }
    if (result === 'kasih0') {
      tree(c, w * 0.87, 510, 147, seed);
      line(c, '#341f39', 5, [[w * 0.77, 487], [w * 0.77, 510]]);
      line(c, '#341f39', 5, [[w * 0.86, 487], [w * 0.86, 510]]);
      line(c, '#ffe6a6', 4, [[w * 0.75, 486], [w * 0.88, 486]]);
    } else if (result === 'kasih1') {
      oval(c, '#122445', mx + 100, 482, 78, 11);
      tree(c, mx + 100, 479, 85, seed);
      tree(c, mx + 60, 481, 62, seed);
    } else if (result === 'bara1') {
      for (let k = 0; k < 12; k++) {
        lamp(c, (0.125 + seed() * 0.75) * w, 132 + seed() * 231, gold, 4 + seed() * 9);
      }
    } else if (result === 'bara0') {
      for (let k = 0; k < 7; k++) {
        const x = (0.15 + seed() * 0.23) * w;
        const y = 198 + seed() * 130;
        line(c, '#171b33', 2.5, [[x - 12, y - 5], [x, y], [x + 12, y - 6]]);
      }
    }
    if (memory !== null) {
      // The compass remembers four possible ways into each story.
      const points = [[0.155, 0.21], [0.23, 0.14], [0.285, 0.19], [0.33, 0.125]];
      const shape = points.map(([x, y], i) => [x * w, y * h + (memory === i ? -26 : 0)]);
      line(c, '#bee6fb85', 1.4, shape);
      shape.forEach(([x, y], i) => star(c, x, y, i === memory ? 12 : 5, i === memory ? accent : '#fff9df'));
    }
    c.restore();
  }

  function skiff(c, width, height, state) {
    const accent = state.route?.colour || '#ff9b58';
    c.save();
    c.scale(width / 340, height / 300);
    for (let i = 0; i < 16; i++) {
      const length = 113 * (1 - i / 20);
      const x = 170 + Math.sin(2 * i) * 17;
      line(c, i % 2 ? '#0a162e8c' : '#f69f6c5c', 2.5, [[x - length, 238 + 4 * i], [x + length, 238 + 4 * i]]);
    }
    line(c, '#f2b878', 3, [[172, 22], [172, 216]]);
    line(c, '#fdd99e8c', 1.4, [[38, 208], [172, 40], [309, 206]]);
    poly(c, '#e78759', [[170, 28], [112, 43], [136, 45], [118, 52], [170, 43]]);
    poly(c, '#fff4ce', [[177, 54], [195, 117], [280, 184], [178, 177]]);
    poly(c, accent, [[177, 54], [225, 132], [280, 184], [193, 151]]);
    poly(c, '#fff6ca', [[177, 54], [224, 130], [190, 148]]);
    poly(c, '#180f3040', [[178, 166], [193, 151], [280, 184], [178, 177]]);
    poly(c, '#fcdfad', [[165, 67], [63, 179], [163, 158]]);
    poly(c, accent, [[165, 67], [63, 179], [128, 127]]);
    poly(c, '#211b3a', [[15, 197], [126, 210], [214, 209], [328, 188], [266, 231], [75, 231]]);
    poly(c, '#0b1225', [[15, 197], [130, 220], [264, 213], [328, 188], [266, 236], [75, 236]]);
    line(c, '#ffc776', 2.7, [[15, 197], [112, 207], [238, 205], [328, 188]]);
    line(c, '#fbb871', 1.3, [[66, 210], [93, 224], [260, 221], [292, 206]]);
    const traveller = (x, y, colour) => {
      poly(c, '#19203a', [[x, y - 30], [x + 15, y], [x - 16, y]]);
      poly(c, colour, [[x, y - 32], [x + 13, y - 4], [x + 2, y - 6]]);
      line(c, colour, 3.4, [[x, y - 23], [x - 15, y - 20], [x - 37, y - 23]]);
      lamp(c, x, y - 32, colour, 6.8);
    };
    traveller(115, 207, '#fff8d7');
    if (state.route) {
      traveller(227, 205, accent);
    }
    line(c, '#ffc39c', 1.7, [[300, 196], [300, 157], [310, 157], [310, 167]]);
    lamp(c, 310, 175, '#ffac61', 9);
    for (let i = 0; i < state.seen.length; i++) {
      lamp(c, 153 + i * 20, 216, accent, 4.4);
    }
    c.restore();
  }
  CH.FerryArt = { lake, skiff };
})();
