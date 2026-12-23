// Now and then a trainer crosses the scene riding a big Pokémon: diving underwater, or along the trail.
window.Riders = (function () {
  // seat: where the rider sits on the mount, as a fraction of its body: [towards the head, down from the top]
  var SEATS = {"0131": [-.08, .55], "0350": [-.05, .55], "0226": [0, .42], "0130": [-.05, .5], "0319": [-.05, .25], "0149": [-.2, .42],
               "0473": [-.05, .2], "0221": [-.05, .22], "0234": [-.28, .55], "0217": [-.1, .38], "0229": [-.1, .42], "0059": [-.15, .4], "0078": [-.15, .48], "0112": [-.12, .3]};
  var SIZE = {"0131": 104, "0350": 112, "0226": 112, "0130": 134, "0319": 96, "0149": 108, "0473": 108, "0221": 84, "0234": 88, "0217": 88, "0229": 88, "0059": 100, "0078": 100, "0112": 96};
  var SEA = [["misty", "0131"], ["steven", "0226"], ["red", "0130"], ["cynthia", "0350"], ["blue", "0319"], ["silver", "0149"]];
  var LAND = {village: [["red", "0473"], ["misty", "0221"], ["cynthia", "0234"]], route: [["blue", "0234"], ["silver", "0221"], ["steven", "0473"]],
              lavender: [["sabrina", "0229"], ["agatha", "0229"]]};
  var faces = {}, ride = null, scene = null, next = 0, turn = 0, dir = 1;
  function face(who) {
    if (!faces[who]) { faces[who] = new Image(); faces[who].src = ROUTE.trainers[who] || LAV.trainers[who]; }
    return faces[who];
  }
  // scuba kit, drawn in the trainer sprite's own pixels (the sprite faces left, so the back is to the right)
  function px(c, x, y, w, h) { g.fillStyle = c; g.fillRect((x - 16) * 1.5, (y - 29) * 1.5, w * 1.5, h * 1.5); }
  function tank() {
    px("#1b1f2a", 18, 19, 7, 11); px("#ffcf3a", 19, 20, 5, 9); px("#fff0a8", 20, 20, 1, 9); px("#c98a12", 23, 20, 1, 9);
    px("#1b1f2a", 20, 17, 3, 2); px("#9aa4b5", 21, 17, 1, 2); px("#1b1f2a", 19, 23, 5, 1);
  }
  function mask() {
    px("#1b1f2a", 14, 18, 7, 1);                                                          // strap
    px("#1b1f2a", 8, 16, 8, 6); px("#7fe0f5", 9, 17, 6, 4); px("#e8fdff", 10, 17, 2, 1); px("#2b6f86", 12, 19, 1, 1);   // goggles
    px("#1b1f2a", 9, 22, 4, 3); px("#8a93a6", 10, 23, 2, 1);                              // regulator
    px("#1b1f2a", 13, 24, 2, 1); px("#1b1f2a", 15, 25, 3, 1); px("#1b1f2a", 18, 24, 1, 1); // hose to the tank
  }
  function update(t) {
    if (scene !== water) { scene = water; ride = null; next = t + 6; }
    var list = fest() ? Stages.cur().riders : land() ? LAND[water] : SEA;
    if (!ride) {
      if (t < next || !list) return;
      var pair = list[turn % list.length]; turn++; dir = -dir;
      ride = {who: pair[0], id: pair[1], t0: t, dir: dir, depth: .34 + Math.random() * .28};
    }
    face(ride.who); sheet(ride.id);
  }
  function draw(t) {
    if (!ride) return;
    var s = sheet(ride.id), c = face(ride.who);
    if (!s || !s.side || !c.width) { ride.t0 = t; return; }
    var row = ride.dir < 0 ? 6 : 2, b = s.body[row], k = Math.round(SIZE[ride.id] / s.side * S * 4) / 4 / S, w = b.w * k, h = b.h * k;
    var walking = land(), x = (ride.dir > 0 ? -w : W + w) + ride.dir * (walking ? 30 : 46) * (t - ride.t0);
    if ((ride.dir > 0 && x > W + w) || (ride.dir < 0 && x < -w)) { ride = null; next = t + 35 + Math.random() * 55; return; }
    var bob = walking ? 0 : Math.sin(t * 1.3) * 9, foot = walking ? trailY(x) + 6 : H * ride.depth + h / 2 + bob;
    var top = foot - h, fr = Math.floor(t * 6) % s.n, snap = function (v) { return Math.round(v * S) / S; };
    if (walking) { g.fillStyle = "rgba(3,18,30,.16)"; g.fillRect(snap(x - w * .35), snap(foot - 3), w * .7, 6); }
    g.drawImage(s.img, fr * s.fw + b.x, row * s.fh + b.y, b.w, b.h, snap(x - w / 2), snap(top), w, h);
    // the rider: head and shoulders from the trainer's walk sheet, legs hidden behind the mount's back
    var seat = SEATS[ride.id], rk = 1.5, cut = 29, rx = x + ride.dir * seat[0] * w, ry = top + seat[1] * h + (walking ? (fr % 2) * k : 0) + 3;
    g.save(); g.translate(snap(rx), snap(ry)); if (ride.dir > 0) g.scale(-1, 1);
    if (!walking) tank();
    g.drawImage(c, 0, 0, 32, cut, -16 * rk, -cut * rk, 32 * rk, cut * rk);
    if (!walking) mask();
    g.restore();
    if (!walking) for (var i = 0; i < 7; i++) {   // air bubbles from the diver
      var a = (t * .7 + i / 7) % 1;
      orb(rx + ride.dir * (8 - a * 40) + Math.sin(a * 9 + i) * 3, ry - 9 - a * 80, 2 + (i % 3), "rgba(190,230,255," + (.4 * (1 - a)).toFixed(2) + ")", "rgba(235,250,255," + (.85 * (1 - a)).toFixed(2) + ")");
    }
  }
  return {update: update, draw: draw, skip: function () { turn++; if (ride) { ride = null; turn--; } }};
})();
