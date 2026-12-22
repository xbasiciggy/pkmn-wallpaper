// Lavender Town: dusk sky, the Pokémon Tower on the hill, gravestones, lanterns, fog, and a Gengar that comes up out of its shadow.
var lavArt = null;
function lavMake(w, h, draw) {
  var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  var x = cv.getContext("2d");
  draw(function (px, py, pw, ph, c) { x.fillStyle = c; x.fillRect(px, py, pw, ph); });
  return cv;
}
function lavShade(list, v, x, y) {
  var f = Math.max(0, Math.min(.999, v)) * (list.length - 1), i = Math.floor(f);
  return list[(f - i) > dith(x, y) ? i + 1 : i];
}
var LAV_STONE = ["#c9bfe0", "#aa9ec8", "#8b7dab", "#6d608f", "#514670"], LAV_LINE = "#231a3c";
// Isometric building blocks, GBA style: 2:1 edges, a lit left face, a shaded right face.
// (cx, by) is the front bottom corner; a and b are how far the left and right faces run.
function isoBox(R, cx, by, a, b, hgt, left, right, seed) {
  for (var x = -a; x <= b; x++) {
    var base = Math.round(by - Math.abs(x) / 2), L = x < 0, pal = L ? left : right;
    for (var k = 0; k < hgt; k++) {
      var y = base - k, edge = x === -a || x === b || x === 0 || k === 0;
      R(cx + x, y, 1, 1, edge ? LAV_LINE : lavShade(pal, (L ? (x + a) / a : x / b) * .6 + (1 - k / hgt) * .35, x + seed, k));
    }
  }
}
function isoRoof(R, cx, by, a, b, rh, over, left, right) {
  a += over; b += over; by += over / 2;
  var F = [0, 0], L = [-a, -a / 2], Rr = [b, -b / 2], A = [(b - a) / 2, -(a + b) / 4 - rh];
  function inTri(px, py, p, q, r) {
    function s(u, v) { return (px - v[0]) * (u[1] - v[1]) - (u[0] - v[0]) * (py - v[1]); }
    var d1 = s(p, q), d2 = s(q, r), d3 = s(r, p);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }
  for (var y = Math.floor(A[1]); y <= 0; y++) for (var x = -a; x <= b; x++) {
    var l = inTri(x, y, F, L, A), r = !l && inTri(x, y, F, Rr, A);
    if (!l && !r) continue;
    var out = function (dx, dy) { return !inTri(x + dx, y + dy, F, L, A) && !inTri(x + dx, y + dy, F, Rr, A); };
    var course = ((y - Math.round(Math.abs(x) / -2)) % 5 + 5) % 5 === 0;
    var c = out(1, 0) || out(-1, 0) || out(0, 1) || out(0, -1) ? LAV_LINE : course ? "#33194f" : lavShade(l ? left : right, (y - A[1]) / -A[1] * .75, x + 400, y + 400);
    R(cx + x, Math.round(by + y), 1, 1, c);
  }
}
// A window lying flat on one face; u is how far along the face it starts, k how far up.
function isoWin(R, cx, by, u, k, w, h, fill, hi) {
  for (var i = -1; i <= w; i++) {
    var x = u + i, base = Math.round(by - Math.abs(x) / 2) - k;
    for (var j = -1; j <= h; j++) {
      var edge = i < 0 || i === w || j < 0 || j === h || i === (w >> 1);
      R(cx + x, base - j, 1, 1, edge ? LAV_LINE : j >= h - 2 ? hi : fill);
    }
  }
}
var ISO_WALL_L = ["#c3b1d3", "#a895be", "#8c78a7"], ISO_WALL_R = ["#7b679b", "#634f84", "#4d3a6e"];
var ISO_ROOF_L = ["#b473c4", "#9354aa", "#713a8d"], ISO_ROOF_R = ["#6d3788", "#54276f", "#3d1a56"];
// Tombstones: a shaped front face pulled back into an isometric solid, so each one has a front, a side and a lit top.
function lavGrave(kind) {
  var w = 60, h = 72;
  return lavMake(w, h, function (R) {
    var FRONT = ["#8b79a9", "#7b6999", "#6b5989", "#5b4a79"], SIDE = ["#4f3e6e", "#433361", "#382954"], TOP = ["#b4a2cc", "#9f8cbb"];
    function solid(W0, T, ox, oy, shape, deco) {
      var px = {};
      for (var d = T; d >= 0; d--) for (var i = 0; i < W0; i++) {
        var col = shape(i); if (!col) continue;
        for (var k = col[0]; k < col[1]; k++) {
          var x = ox + i - d, y = oy - Math.floor(i / 2) - Math.floor(d / 2) - k, c;
          if (d === 0) c = k === col[1] - 1 ? TOP[1] : i === 0 ? TOP[1] : lavShade(FRONT, i / W0 * .55 + (1 - k / col[1]) * .5, x, y);
          else c = k >= col[1] - 2 ? lavShade(TOP, d / T, x, y) : lavShade(SIDE, d / T * .5 + (1 - k / col[1]) * .5, x, y);
          px[x + "," + y] = c;
        }
      }
      if (deco) deco(function (i, k, c) {
        var key = (ox + i) + "," + (oy - Math.floor(i / 2) - k);
        if (px[key]) px[key] = c;
      });
      for (var key in px) {
        var p = key.split(","), X = +p[0], Y = +p[1];
        var edge = !px[(X - 1) + "," + Y] || !px[(X + 1) + "," + Y] || !px[X + "," + (Y - 1)] || !px[X + "," + (Y + 1)];
        R(X, Y, 1, 1, edge ? "#3a2957" : px[key]);
      }
    }
    var bx = 17, by = h - 4;
    g0: {
      for (var sy = -9; sy <= 4; sy++) for (var sx = -20; sx <= 40; sx++) {
        var e = Math.pow((sx - 10) / 30, 2) + Math.pow((sy + 2 + (sx - 10) * .35) / 7, 2);
        if (e < 1 && dith(sx + 40, sy + 40) > e) R(bx + sx, by + sy - 4, 1, 1, "rgba(22,10,42,.38)");
      }
    }
    function flat(k) { return function () { return [0, k]; }; }
    var SW = 23, shape;
    if (kind === 0) shape = function (i) { var u = (i - (SW - 1) / 2) / (SW / 2); return [0, Math.round(27 + 10 * Math.sqrt(Math.max(0, 1 - u * u)))]; };
    else if (kind === 1) shape = function (i) { return [0, Math.round(28 + 9 * (1 - Math.abs(i - (SW - 1) / 2) / (SW / 2)))]; };
    else shape = function (i) { var c = Math.abs(i - (SW - 1) / 2); return c < 4.5 ? [0, 43] : [25, 34]; };
    solid(SW, 5, bx + 1, by - 4, shape, function (D) {
      var ink = "#3b2d5c", hi = "#cabde0";
      function cut(i, k) { D(i, k, ink); D(i + 1, k - 1, hi); }
      if (kind === 0) {
        var rip = ["11100100111", "10100100101", "11000100111", "10100100100", "10100100100"];
        for (var r = 0; r < 5; r++) for (var q = 0; q < 11; q++) if (rip[r][q] === "1") D(6 + q, 27 - r, ink);
        for (var l = 0; l < 2; l++) for (var q2 = 6; q2 < 17 - l * 3; q2++) cut(q2, 15 - l * 4);
      } else if (kind === 1) {
        for (var a = 0; a < 13; a++) { cut(11, 16 + a); D(12, 16 + a, ink); }
        for (var b = 7; b < 17; b++) { cut(b, 24); D(b, 23, ink); }
        for (var q3 = 6; q3 < 17; q3++) cut(q3, 10);
      } else {
        for (var a2 = 10; a2 < 37; a2 += 7) cut(11, a2);
      }
      var crack = kind === 2 ? [[10, 20], [11, 19], [11, 18], [12, 17], [12, 16], [13, 15]] : [[18, 27], [17, 26], [17, 25], [16, 24], [16, 23], [17, 22], [15, 22], [14, 21]];
      crack.forEach(function (p) { D(p[0], p[1], ink); });
      for (var m = 0; m < SW; m++) for (var j = 0, top = 2 + Math.round(4 * noise(m + kind * 30)); j < top; j++)
        if (dith(m, j) > j / (top + 1)) D(m, j, j % 2 ? "#4d3e66" : "#3f3253");
    });
    for (var my = -6; my <= 5; my++) for (var mx = -7; mx <= 32; mx++) {
      var yy = my + (mx - 12) * .5, me = Math.pow((mx - 12) / 20, 2) + Math.pow(yy / 4.5, 2);
      if (me < 1 && dith(mx + 40, my + 40) > me * me) R(bx + mx, by - 9 + my, 1, 1, lavShade(["#76678e", "#645579", "#514465"], yy / 9 + .5, mx + 40, my + 40));
    }
    for (var n = 0; n < 16; n++) {
      var gi = Math.round(noise(n + kind * 7) * 32), gx = bx + gi - (n % 3) * 3, gy = by - Math.floor(gi / 2) + 2, gh = 3 + Math.round(noise(n + 50) * 6);
      R(gx, gy - gh, 1, gh, n % 2 ? "#b3a2c9" : "#3f3253");
    }
  });
}
function lavTower() {
  var w = 230, h = 290, wins = [];
  var cv = lavMake(w, h, function (R) {
    var cx = w / 2, by = h - 4;
    for (var f = 0; f < 6; f++) {
      var s = 74 - f * 8, fh = 30;
      isoBox(R, cx, by, s, s, fh, ISO_WALL_L, ISO_WALL_R, f * 7);
      var n = f < 3 ? 3 : 2;
      for (var k = 0; k < n; k++) {
        var step = s / n, u = Math.round(step * k + step / 2 - 4);
        [u - s, u].forEach(function (uu) {
          isoWin(R, cx, by, uu, 9, 9, 13, "#2a1d48", "#2a1d48");
          wins.push({x: cx + uu, y: by, u: uu, k: 9});
        });
      }
      isoRoof(R, cx, by - fh, s, s, f === 5 ? 34 : 9, 14, ISO_ROOF_L, ISO_ROOF_R);
      by -= fh + 7;
    }
    var top = by - 30 - (74 - 40) / 2 - 24;
    R(cx - 2, top - 26, 4, 34, LAV_LINE); R(cx - 6, top - 19, 12, 3, LAV_LINE); R(cx - 4, top - 10, 8, 3, LAV_LINE);
  });
  return {img: cv, wins: wins};
}
function lavTree(seed) {
  var w = 170, h = 190;
  return lavMake(w, h, function (R) {
    function branch(x, y, a, len, th, d) {
      for (var s = 0; s < len; s++) {
        var t = Math.max(1, Math.round(th * (1 - s / len * .35))), px = Math.round(x + Math.cos(a) * s), py = Math.round(y + Math.sin(a) * s);
        R(px - (t >> 1), py, t, 2, "#241838");
        if (t > 2) R(px - (t >> 1), py, Math.max(1, t / 3 | 0), 2, "#574070");
      }
      if (d === 0) return;
      var ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      branch(ex, ey, a - .42 - noise(seed + d) * .35, len * .7, th * .62, d - 1);
      branch(ex, ey, a + .38 + noise(seed + d + 9) * .35, len * .66, th * .6, d - 1);
    }
    branch(w / 2, h - 2, -1.57 + (noise(seed) - .5) * .25, 54, 11, 4);
  });
}
function lavLantern() {
  return lavMake(28, 54, function (R) {
    function block(x, y, w, h) {
      R(x, y, w, h, LAV_LINE);
      for (var py = 1; py < h - 1; py++) for (var px = 1; px < w - 1; px++) R(x + px, y + py, 1, 1, lavShade(LAV_STONE, px / w * .9 + .08, px, py));
    }
    block(11, 30, 6, 20); block(5, 48, 18, 6); block(4, 14, 20, 18); block(0, 6, 28, 10); block(10, 0, 8, 7);
    R(9, 18, 10, 10, LAV_LINE); R(10, 19, 8, 8, "#2a1d48");
  });
}
function lavSky(t) {
  for (var i = 0; i < 70; i++) {
    var a = .35 + .55 * Math.abs(Math.sin(t * (.3 + noise(i) * .7) + i));
    var x = Math.round(noise(i + 5) * W), y = Math.round(noise(i + 80) * H * .46);
    g.fillStyle = "rgba(235,225,255," + a.toFixed(2) + ")"; g.fillRect(x, y, 2, 2);
    if (i % 9 === 0) { g.fillStyle = "rgba(235,225,255," + (a * .45).toFixed(2) + ")"; g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); }
  }
  var mx = W * .2, my = H * .25;
  g.save(); g.globalAlpha = .08; orb(mx, my, 96, "#d9c8ff"); g.globalAlpha = .12; orb(mx, my, 64, "#e6d9ff"); g.restore();
  orb(mx, my, 40, "#f3ecff");
  orb(mx - 12, my + 8, 7, "#ddcff5"); orb(mx + 14, my - 10, 9, "#ddcff5"); orb(mx + 10, my + 19, 4, "#ddcff5");
}
function lavFog(t, y, alpha, speed) {
  g.save(); g.fillStyle = "#d8c9f2"; g.globalAlpha = alpha;
  for (var x = 0; x < W; x += 4) {
    var u = x + t * speed, top = y + 9 * Math.sin(u / 130) + 5 * Math.sin(u / 47 + 1), h = 26 + 14 * Math.sin(u / 171 + 2);
    for (var j = 0; j < h; j += 4) if (dith(Math.floor(u / 4), j / 4 | 0) < .85 * Math.sin(j / h * Math.PI) * (.55 + .45 * Math.sin(u / 210))) g.fillRect(x, Math.round(top + j), 4, 4);
  }
  g.restore();
}
function lavFlame(x, y, t, seed, size) {
  var f = Math.sin(t * 7 + seed) * 1.5;
  g.save(); g.globalAlpha = .13 + .04 * Math.sin(t * 3 + seed); orb(x, y, size * 6, "#b58cff"); g.restore();
  orb(x, y, size * 1.5, "#9b6cf0"); orb(x, y - size + f * .4, size, "#c9a6ff"); orb(x, y - size * 1.9 + f, size * .6, "#f0e2ff");
}
// The rare one: a shadow spreads on the ground, a grin opens in it, and Gengar rises up and sinks back.
var gengar = null, nextGengar = 35;
function lavGengar(t) {
  if (!gengar && t > nextGengar) gengar = {x: W * (.15 + Math.random() * .7), y: H * (.93 + Math.random() * .035), t0: t, shiny: Math.random() < .16};
  if (!gengar) return;
  var e = t - gengar.t0;
  if (e > 16) { gengar = null; nextGengar = t + 90 + Math.random() * 180; return; }
  var q = gengar;
  props.push({y: q.y, draw: function () {
    var open = Math.max(0, Math.min(1, e / 1.5, (16 - e) / 1.5)), up = Math.max(0, Math.min(1, (e - 4.5) / 1.8, (14 - e) / 1.8));
    g.fillStyle = "rgba(20,6,38,.6)";
    for (var j = -14; j <= 14; j += P) for (var i = -74; i <= 74; i += P) {
      var d = i * i / (5400 * open * open + 1) + j * j / (190 * open * open + 1);
      if (d < 1 && dith(i / P | 0, j / P | 0) > d - .45) cell(q.x + i, q.y + j);
    }
    if (e > 1.6 && e < 5 && Math.sin(e * 2.2) > -.75) {
      orb(q.x - 17, q.y - 5, 5, "#ff3b4e"); orb(q.x + 17, q.y - 5, 5, "#ff3b4e");
      for (var k = -24; k <= 24; k += 2) { g.fillStyle = k % 8 ? "#fff" : "#cbb8f0"; cell(q.x + k, q.y + 5 + 5 * Math.cos(k / 16)); cell(q.x + k, q.y + 7 + 5 * Math.cos(k / 16)); }
    }
    if (up <= 0) return;
    var s = q.shiny && sheet("9094"); if (!s || !s.side) s = sheet("0094");
    if (!s || !s.side) return;
    var b = s.body[0], k2 = span("0094") * 1.25 / s.side, w = b.w * k2, h = b.h * k2;
    g.save(); g.beginPath(); g.rect(q.x - w, q.y - h * 2, w * 2, h * 2 + 4); g.clip();
    g.drawImage(s.img, (Math.floor(t * 5) % s.n) * s.fw + b.x, b.y, b.w, b.h, Math.round(q.x - w / 2), Math.round(q.y + 4 - h * up), w, h);
    g.restore();
  }});
}
// The backdrop, painted once in layers from far to near, each one darker and sharper than the one behind it.
function lavPaint(w, h) {
  var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  var x2 = cv.getContext("2d");
  function R(x, y, pw, ph, c) { x2.fillStyle = c; x2.fillRect(Math.round(x), Math.round(y), pw, ph); }
  function ramp(list, v, x, y) { return lavShade(list, v, x, y); }
  var hz = Math.round(h * .7), x, y;
  var sky = ["#120c30", "#1c1147", "#2c1a61", "#42277c", "#613993", "#8c56a6", "#bd7bb3", "#e3a3bd"];
  for (y = 0; y < hz; y++) for (x = 0; x < w; x++) R(x, y, 1, 1, ramp(sky, Math.pow(y / hz, 1.25), x, y));
  function peaks(base, amp, seed, pal, rim, haze) {
    function top(x) {
      var a = Math.abs(((x / 230 + seed) % 2 + 2) % 2 - 1), b = Math.abs(((x / 97 + seed * 3) % 2 + 2) % 2 - 1);
      return Math.round(base - amp * (.7 * a + .3 * b) - 4 * Math.sin(x / 11 + seed));
    }
    for (var x = 0; x < w; x++) {
      var t0 = top(x), lit = top(x + 3) < t0;
      for (var y = t0; y < hz; y++) {
        var d = (y - t0) / amp;
        var c = y - t0 < 2 ? rim : ramp(pal, (lit ? .05 : .42) + d * .55, x, y);
        if (haze && y > base - amp * .35 && dith(x, y) < (y - (base - amp * .35)) / (amp * .9)) c = haze;
        R(x, y, 1, 1, c);
      }
    }
  }
  peaks(h * .6, h * .25, .4, ["#8765ad", "#72529c", "#5e418b"], "#b795cf", "#9a70ab");
  peaks(h * .655, h * .19, 1.55, ["#5c3f8b", "#4b3079", "#3b2465"], "#8b67b4", "#6b4892");
  function pines(base, size, gap, pal, rim, seed) {
    for (var cx = -20, n = seed; cx < w + 40; cx += gap * (.55 + noise(n) * .9), n++) {
      var s = size * (.65 + noise(n + 5) * .6), by = base + noise(n + 9) * 8;
      for (var r = 0; r < s; r++) {
        var tier = (r % (s / 4)) / (s / 4), half = Math.round((r / s * .34 + tier * .13) * s) + 1;
        for (var k = -half; k <= half; k++)
          R(cx + k, by - s + r, 1, 1, k === -half ? rim : ramp(pal, (k + half) / (2 * half + 1), Math.round(cx + k), r));
      }
    }
    R(0, base + 3, w, hz - base + 6, pal[pal.length - 1]);
  }
  pines(h * .655, 34, 110, ["#412b69", "#33205a", "#291848"], "#654595", 3);
  // the hill the town sits on
  for (x = 0; x < w; x++) {
    var ht = Math.round(h * .655 - 16 * Math.sin(x / 190 + 2) - 26 * Math.exp(-Math.pow((x - w * .7 - 75) / 190, 2)));
    for (y = ht; y < hz + 6; y++) R(x, y, 1, 1, y - ht < 2 ? "#6a4f91" : ramp(["#453061", "#372452", "#2a1a43"], (y - ht) / 70, x, y));
  }
  function house(cx, base, s, n) {
    var a = Math.round(34 * s), b = Math.round(46 * s), bh = Math.round(30 * s);
    cx = Math.round(cx - (b - a) / 2); base = Math.round(base);
    isoBox(R, cx, base, a, b, bh, ISO_WALL_L, ISO_WALL_R, n);
    function win(u, k, ww, wh, on) { isoWin(R, cx, base, Math.round(u), Math.round(k), Math.round(ww), Math.round(wh), on ? "#ffd58c" : "#2a1d48", on ? "#fff0c4" : "#2a1d48"); }
    win(-a * .72, bh * .38, 10 * s, 11 * s, noise(n * 2) > .2);
    win(b * .18, bh * .38, 10 * s, 11 * s, noise(n * 2 + 1) > .2);
    win(b * .6, bh * .05, 9 * s, 18 * s, false);
    isoRoof(R, cx, base - bh, a, b, Math.round(19 * s), Math.round(7 * s), ISO_ROOF_L, ISO_ROOF_R);
  }
  var spots = [[.045, .684, .95], [.105, .672, .78], [.175, .69, 1.05], [.255, .678, .85], [.33, .694, 1], [.445, .683, .9], [.515, .672, .75], [.585, .691, 1], [.955, .688, 1]];
  // ground, darker toward the viewer
  var grass = ["#9b8bb3", "#867599", "#706083", "#5c4e70", "#4a3d5e", "#392e4c"], stone = ["#cfc3dc", "#b3a5c6", "#9686ad", "#7a6b93"];
  for (x = 0; x < w; x++) for (y = hz + Math.round(3 * Math.sin(x / 70)); y < h; y++) {
    var d = (y - hz) / (h - hz), c = ramp(grass, .12 + d * .8 + .1 * Math.sin(x / 53 + y / 9) + .07 * Math.sin(x / 17 - y / 5), x, y);
    var off = Math.abs(y - h * (.885 + .035 * Math.sin(x / 150 + 1))) / (h * (.034 + .008 * Math.sin(x / 61)));
    if (off < 1) {
      var iu = x / 2 + y + 4000, iv = y - x / 2 + 4000, fu = iu % 11, fv = iv % 11;
      c = fu < 1 || fv < 1 ? "#514468" : ramp(stone, off * .6 + (fu < 3 || fv < 3 ? -.12 : .12) + noise(Math.floor(iu / 11) * 31 + Math.floor(iv / 11)) * .45, x, y);
      if (off > .82 && dith(x, y) < (off - .82) * 5) c = ramp(grass, .5, x, y);
    }
    R(x, y, 1, 1, c);
  }
  for (var n = 0; n < w * .06; n++) {
    var gx = noise(n + 100) * w, gy = hz + 14 + noise(n + 300) * (h - hz - 18);
    if (Math.abs(gy - h * (.885 + .035 * Math.sin(gx / 150 + 1))) < h * .047) continue;
    var s = 3 + Math.round((gy - hz) / (h - hz) * 7);
    R(gx, gy - s, 1, s, "#b3a2c9"); R(gx - 2, gy - s * .7, 1, Math.round(s * .7), "#3f3253"); R(gx + 2, gy - s * .8, 1, Math.round(s * .8), "#4d3e66");
    if (noise(n + 700) > .72) { R(gx - 1, gy - s - 6, 3, 7, "#c58be6"); R(gx, gy - s - 8, 1, 2, "#f0d2ff"); R(gx + 1, gy - s - 5, 1, 5, "#8a4fb5"); }
  }
  return cv;
}
function lavScenery(t) {
  if (!lavArt) lavArt = {tower: lavTower(), graves: [0, 1, 2].map(lavGrave), trees: [3, 17, 29].map(lavTree), lantern: lavLantern()};
  lavSky(t);
  lavFog(t, H * .6, .11, 5);
  lavFog(t + 90, H * .735, .12, 9);
  function put(img, fx, fy, after, sc) {
    var x = Math.round(W * fx), y = Math.round(H * fy);
    props.push({y: y, draw: function () {
      g.drawImage(img, x, y - img.height * (sc || 1), img.width * (sc || 1), img.height * (sc || 1)); if (after) after(x, y);
    }});
  }
  var T = lavArt.trees, G = lavArt.graves;
  put(T[0], -.06, .81); put(T[2], .55, .775); put(T[1], .88, .81);
  [[.07, .77, 0], [.275, .782, 2], [.485, .765, 1], [.695, .786, 0], [.905, .772, 2]].forEach(function (p) { put(G[p[2]], p[0], p[1], null, .7); });

  lavGengar(t);
}
