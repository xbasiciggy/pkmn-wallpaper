// Christmas village: every so often a team of Stantler, led by one with a glowing red nose, flies Delibird's sleigh across the sky.
var SLEIGH_NOSE = [[30, 23], [28, 19], [29, 19], [34, 21], [35, 23], [31, 23]];  // nose pixel in each side-facing Walk frame
var SLEIGH_ART = [
  "..........................",
  ".....gg...................",
  "....gGGg..................",
  "...bbyybb..............yy.",
  "..bbbyybbb............yRRy",
  "..yyyyyyyy...........yRRRR",
  "..bbbyybbb..........yRRRRr",
  ".yyyyyyyyyyyyyyyyyyyyRRRRr",
  ".RRRRRRRRRRRRRRRRRRRRRRRRr",
  ".RRyRRRRRRRRRRRRRRRRRRRRr.",
  "..RRyyRRRRRRRRRRRRRRyyRRr.",
  "..rRRRRRRRRRRRRRRRRRRRRr..",
  "...rrrrrrrrrrrrrrrrrrrr...",
  ".....Y...........Y........",
  ".....Y...........Y.....YY.",
  "YYYYYYYYYYYYYYYYYYYYYYYY..",
  ".dddddddddddddddddddddd..."
];
var SLEIGH_PAL = {R: "#d8323c", r: "#8e1826", y: "#ffd34d", Y: "#e3a51e", d: "#8a5a0c", g: "#2f9e58", G: "#7ee39a", b: "#3b6fd4"};
var sleighArt = null;
function sleighCanvas() {
  if (sleighArt) return sleighArt;
  var cv = document.createElement("canvas"); cv.width = 26; cv.height = SLEIGH_ART.length;
  var x = cv.getContext("2d");
  SLEIGH_ART.forEach(function (row, j) {
    for (var i = 0; i < row.length; i++) if (row[i] !== ".") { x.fillStyle = SLEIGH_PAL[row[i]]; x.fillRect(i, j, 1, 1); }
  });
  return (sleighArt = cv);
}
function villageSleigh(t) {
  var deer = sheet("0234"), bird = sheet("0225");
  if (!deer || !deer.side || !bird || !bird.side) return;
  var speed = 85, span = W + 520, fly = span / speed, period = fly + 40;
  var run = Math.floor((t + period - 5) / period), at = t + period - 5 - run * period;
  if (at > fly) return;
  var dir = run % 2 ? 1 : -1, x0 = (dir > 0 ? -270 : W + 270) + dir * at * speed;
  var base = H * (.39 + .06 * noise(run + 5)), k = 1.5;
  function path(dx) { return base + Math.sin((x0 + dir * dx) / 105) * 16; }
  // Offsets run from the sleigh forward to the lead; the far side of each pair is drawn first.
  var team = [[62, -11, 2], [76, 2, 0], [112, -11, 4], [126, 2, 1], [174, -4, 3]].map(function (d) {
    return {x: x0 + dir * d[0], y: path(d[0]) + d[1], f: (Math.floor(t * 9) + d[2]) % 6};
  });
  var sy = path(0);
  g.save(); g.imageSmoothingEnabled = false;
  // Sparkles left behind the runners.
  for (var n = 0; n < 26; n++) {
    var q = (t * .7 + n / 26) % 1, back = 30 + q * 190;
    g.fillStyle = "rgba(255," + (225 + n % 3 * 15) + "," + (120 + n % 4 * 35) + "," + (.95 * (1 - q)).toFixed(2) + ")";
    var px = Math.round(x0 - dir * back), py = Math.round(path(-back) + 14 + (noise(n + 61) - .5) * 26 + q * 16), z = n % 5 ? 2 : 3;
    g.fillRect(px, py, z, z);
    if (z === 3) { g.fillRect(px - 2, py + 1, 7, 1); g.fillRect(px + 1, py - 2, 1, 7); }
  }
  // Reins, stepped in whole pixels.
  g.fillStyle = "#7a2a22";
  var from = {x: x0 + dir * 17, y: sy + 2};
  [team[1], team[3], team[4]].forEach(function (d) {
    var to = {x: d.x + dir * 6, y: d.y + 3}, steps = Math.ceil(Math.abs(to.x - from.x) / 2);
    for (var i = 0; i <= steps; i++) { var u = i / steps; g.fillRect(Math.round(from.x + (to.x - from.x) * u), Math.round(from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * 4), 2, 1); }
    from = to;
  });
  team.forEach(function (d, i) {
    g.save(); g.translate(Math.round(d.x), Math.round(d.y)); g.scale(dir * k, k);
    g.drawImage(deer.img, d.f * deer.fw, 2 * deer.fh, deer.fw, deer.fh, -21, -26, deer.fw, deer.fh);
    if (i === 4) {
      var nx = SLEIGH_NOSE[d.f][0] - 21 + .5, ny = SLEIGH_NOSE[d.f][1] - 26 + .5, pulse = .75 + .25 * Math.sin(t * 4);
      g.globalCompositeOperation = "lighter";
      var q = g.createRadialGradient(nx, ny, 0, nx, ny, 17);
      q.addColorStop(0, "rgba(255,50,40," + (.85 * pulse).toFixed(2) + ")"); q.addColorStop(.3, "rgba(255,30,30," + (.3 * pulse).toFixed(2) + ")"); q.addColorStop(1, "rgba(255,0,0,0)");
      g.fillStyle = q; g.fillRect(nx - 17, ny - 17, 34, 34);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#ff2a2a"; g.fillRect(nx - 1.5, ny - 1.5, 3, 3);
      g.fillStyle = "#ffd0c8"; g.fillRect(nx - .5, ny - 1.5, 1, 1);
    }
    g.restore();
  });
  // Delibird first, then the sleigh over their feet so they sit inside it.
  g.save(); g.translate(Math.round(x0), Math.round(sy)); g.scale(dir * k, k);
  var bf = Math.floor(t * 3) % Math.max(1, Math.floor(bird.img.width / bird.fw));
  g.drawImage(bird.img, bf * bird.fw, 2 * bird.fh, bird.fw, 20, -12, -17, bird.fw, 20);
  g.drawImage(sleighCanvas(), -18, -9, 39, 25.5);
  g.restore();
  g.restore();
}

// Pokémon dressed up as decorations. Positions are on the village painting, in its own 854 x 480 pixels.
var V_ORNAMENTS = [["0100",423,290],["0412",436,303],["0101",413,309],["0100",444,323],["0412",425,321],["0101",404,331],["0412",450,339],["0100",428,340]];
function villageFestive(t) {
  var m = villageMap(), k = m.s;
  function put(id, px, py, tall, angle, hang, frame) {
    var s = sheet(id); if (!s || !s.side) return false;
    var b = s.body[0], z = tall * k / b.h, w = b.w * z, h = b.h * z;
    g.save(); g.translate(m.x + px * k, m.y + py * k); g.rotate(angle);
    g.drawImage(s.img, (frame % s.n) * s.fw + b.x, b.y, b.w, b.h, -w / 2, hang ? 0 : -h, w, h);
    g.restore(); return true;
  }
  g.save(); g.imageSmoothingEnabled = false;
  V_ORNAMENTS.forEach(function (o, i) {
    g.fillStyle = "#ffd34d"; g.fillRect(Math.round(m.x + o[1] * k), Math.round(m.y + (o[2] - 3) * k), 1, Math.ceil(3 * k));
    put(o[0], o[1], o[2], o[0] === "0412" ? 15 : 14, Math.sin(t * 1.6 + i * 2.1) * .16, true, 0);
  });
  g.restore();
}

// Legendary encounters: one at a time, every minute or two. [id, name, size, aura, walks]
var V_LEGENDS = [
  ["0144","Articuno",84,"140,210,255",0], ["0384","Rayquaza",68,"120,255,170",0,1], ["0250","Ho-Oh",96,"255,190,90",0],
  ["0249","Lugia",96,"190,210,255",0], ["0380","Latias",64,"255,140,150",0], ["0381","Latios",70,"130,180,255",0],
  ["0488","Cresselia",66,"255,190,240",0], ["0385","Jirachi",38,"255,240,140",0], ["0151","Mew",37,"255,180,225",0],
  ["0251","Celebi",35,"170,255,160",0], ["0245","Suicune",62,"150,220,255",1], ["0378","Regice",64,"180,240,255",1],
  ["0646","Kyurem",88,"200,230,255",1], ["0716","Xerneas",84,"200,160,255",1]
];
var vLegend = null, nextLegend = 20, legendBag = [];
function villageLegend(t) {
  if (!vLegend) {
    if (nextLegend - t > 200) nextLegend = t + 20;
    if (t < nextLegend) return;
    if (!legendBag.length) legendBag = V_LEGENDS.slice().sort(function () { return Math.random() - .5; });
    vLegend = {d: legendBag.pop(), t0: t, dir: Math.random() < .5 ? -1 : 1};
  }
  var d = vLegend.d, s = sheet("L" + d[0]), e = t - vLegend.t0, size = d[2], walks = d[4], dir = vLegend.dir;
  if (!s || !s.side) { if (e > 8) vLegend = null; return; }
  var edge = size + 60, x, y, still = false, len;
  if (walks) {
    var half = W / 2 + edge, sp = 48, go = half / sp, rest = 6; len = go * 2 + rest;
    still = e > go && e < go + rest;
    var u = e < go ? e * sp : e < go + rest ? half : half + (e - go - rest) * sp;
    x = (dir > 0 ? -edge : W + edge) + dir * u; y = trailY(x) + 6;
  } else {
    var sp2 = d[5] ? 34 : 70; len = (W + edge * 2) / sp2;
    x = (dir > 0 ? -edge : W + edge) + dir * e * sp2; y = d[5] ? H * .4 + Math.sin(e * .8) * H * .025 : H * .5 + Math.sin(e * 1.1) * H * .055;
  }
  if (e > len) { vLegend = null; nextLegend = t + 60 + Math.random() * 70; return; }
  function draw() {
    var row = dir < 0 ? 6 : 2, b = s.body[row], k = size / Math.max(b.w, b.h), w = b.w * k, h = b.h * k;
    var fr = Math.floor(t * (still ? 2 : 7)) % s.n, cy = y - h / 2;
    g.save(); g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = "lighter";
    var r = size * .85, q = g.createRadialGradient(x, cy, 0, x, cy, r);
    q.addColorStop(0, "rgba(" + d[3] + "," + (.34 + .1 * Math.sin(t * 2.4)).toFixed(2) + ")"); q.addColorStop(1, "rgba(" + d[3] + ",0)");
    g.fillStyle = q; g.fillRect(x - r, cy - r, r * 2, r * 2);
    for (var n = 0; n < 22; n++) {
      var p = (t * .6 + n / 22) % 1, px, py;
      if (still) { px = x + (noise(n + 31) - .5) * w * 1.3; py = y - p * (h + 30); }
      else { px = x - dir * (w * .3 + p * 170); py = cy + (noise(n + 31) - .5) * h * .8 + p * 18; }
      g.fillStyle = "rgba(" + d[3] + "," + (.95 * (1 - p)).toFixed(2) + ")";
      var z = n % 4 ? 2 : 3; g.fillRect(Math.round(px), Math.round(py), z, z);
      if (z === 3) { g.fillRect(Math.round(px) - 2, Math.round(py) + 1, 7, 1); g.fillRect(Math.round(px) + 1, Math.round(py) - 2, 1, 7); }
    }
    g.globalCompositeOperation = "source-over";
    if (d[5]) { g.globalAlpha = .72; g.filter = "saturate(.65) brightness(.85)"; }   // haze, so it reads as far away
    if (walks) { g.fillStyle = "rgba(3,18,30,.14)"; g.fillRect(Math.round(x - w * .35), Math.round(y - 3), Math.round(w * .7), 6); }
    g.drawImage(s.img, fr * s.fw + b.x, row * s.fh + b.y, b.w, b.h, Math.round(x - w / 2), Math.round(y - h), w, h);
    g.filter = "none";
    g.font = "bold 9px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    var tag = "★ " + d[1].toUpperCase();
    g.fillStyle = "rgba(10,14,34,.9)"; g.fillText(tag, x + 1, y - h - 7);
    g.fillStyle = "rgb(" + d[3] + ")"; g.fillText(tag, x, y - h - 8);
    g.restore();
  }
  if (walks) props.push({y: y, draw: draw}); else draw();
}
