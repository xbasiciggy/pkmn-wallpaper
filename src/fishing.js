// Fishing: cast a hook, wait for a bite, reel against the pull, then catch with a Poké Ball.
// Loaded after the main script and shares its canvas, fish, visitor and pixel helpers.
var Fishing = (function () {
  var on = false, st = "aim", t0 = 0, now = 0, hook = {x: 0, y: 0}, aim = {x: 0, y: 0};
  var target = null, tier = 0, holding = false, progress = 0, tension = 0, pulling = false, phaseAt = 0;
  var msg = "", msgAt = -9, biteAt = 0, escapeShake = 0;
  // Per tier: seconds to react to a bite, reel speed, how fast a pull strains the line, chance the ball holds.
  var TIERS = [
    {name: "Common", react: 1.4, reel: .34, strain: .55, hold: 1},
    {name: "Uncommon", react: 1.1, reel: .25, strain: .8, hold: .92},
    {name: "Rare", react: .9, reel: .19, strain: 1.05, hold: .78},
    {name: "Legendary", react: .7, reel: .14, strain: 1.35, hold: .55}];
  var caught = [];
  try { caught = JSON.parse(localStorage.getItem("pokequarium-caught")) || []; } catch (e) {}
  function save() { try { localStorage.setItem("pokequarium-caught", JSON.stringify(caught)); } catch (e) {} }

  function nameOf(f) {
    var id = f.id, n = FISHDATA.names[id] || (id[0] === "9" && FISHDATA.names["0" + id.slice(1)]) || "Pokémon";
    return (f.shiny ? "Shiny " : "") + n;
  }
  function tierOf(f) {
    var m = DATA.meters[f.id], v = 0;
    if (f === visit) return 3;
    if (f.id[0] === "M" && /^M\d/.test(f.id)) v = 3;
    else if (/^(MpalH|0350|9350|0691|0131|9131)$/.test(f.id) || m >= 2) v = 2;
    else if (m >= 1 && !/^(0129|MkarpF)$/.test(f.id)) v = 1;
    return Math.min(3, v + (f.shiny ? 1 : 0));
  }
  function say(text) { msg = text; msgAt = now; }
  function go(s) { st = s; t0 = now; }
  function release() {
    if (target) { target.hooked = false; target.hidden = false; target.busy = false; }
    target = null; holding = false;
  }
  function flee(text) {
    if (target && target !== visit) { target.v = (target.x < W / 2 ? -1 : 1) * 70; }
    release(); say(text); go("aim");
  }
  function pickTarget() {
    var low = hook.y > H * .74;
    var list = fish.filter(function (f) {
      return !f.busy && !f.zap && !f.mine && f.id !== "0025" && (low ? f.walks : !f.walks) && f.x > 0 && f.x < W;
    });
    if (visit && !visit.busy && !low && visit.x > 0 && visit.x < W) list.push(visit);
    if (!list.length) return null;
    list.sort(function (a, b) { return Math.hypot(a.x - hook.x, a.y - hook.y) - Math.hypot(b.x - hook.x, b.y - hook.y); });
    return list[Math.floor(Math.random() * Math.min(4, list.length))];
  }
  function art(x, y) { var k = H / innerHeight; return {x: x * k, y: y * k}; }
  function leave() {
    set(false);
    try { webkit.messageHandlers.fishing.postMessage("exit"); } catch (e) {}
  }
  function set(v) {
    on = v; release(); go("aim"); msgAt = -9;
    document.body.style.cursor = v ? "crosshair" : "";
    if (v) { aim.x = W / 2; aim.y = H / 2; drawn = 0; }
  }

  addEventListener("mousemove", function (e) { if (on) aim = art(e.clientX, e.clientY); });
  addEventListener("keydown", function (e) { if (on && e.key === "Escape") leave(); });
  addEventListener("mouseup", function () { holding = false; });
  addEventListener("mousedown", function (e) {
    if (!on) return;
    var p = art(e.clientX, e.clientY);
    if (p.x > W - 90 && p.y < 64) { leave(); return; }
    if (st === "aim" || st === "done") {
      hook.x = p.x; hook.tx = p.x; hook.ty = Math.min(p.y, H * .95); hook.y = 0;
      release(); go("cast"); biteAt = 0;
    } else if (st === "wait" || st === "approach") { release(); go("aim"); }
    else if (st === "bite") { go("reel"); progress = 0; tension = .2; pulling = false; phaseAt = now + 1; holding = true; }
    else if (st === "reel") holding = true;
  });

  function update(t, dt) {
    now = t;
    // Whatever you have caught lives in the tank, wearing a little ball.
    if (fish.length) caught.slice(-10).forEach(function (c) {
      if (land() || fish.some(function (f) { return f.mine === c.key; }) || !DATA.meters[c.id]) return;
      var free = fish.filter(function (f) { return !f.mine && !f.busy && !f.hooked && f.walks === c.walks; });
      var f = free[Math.floor(Math.random() * free.length)];
      if (f) { f.id = c.id; f.shiny = c.shiny; f.mine = c.key; }
    });
    if (!on) return;
    var e = t - t0, T = TIERS[tier];
    if (st === "cast") {
      hook.y += (hook.ty - hook.y) * Math.min(1, 4 * dt);
      if (Math.abs(hook.ty - hook.y) < 3) { go("wait"); biteAt = t + (food.length ? .6 : 1.2) + Math.random() * 2.4; }
    } else if (st === "wait") {
      if (t > biteAt) {
        target = pickTarget();
        if (target) { target.busy = true; target.hooked = true; tier = tierOf(target); go("approach"); }
        else { biteAt = t + 1.5; say(hook.y > H * .74 ? "Nobody on the sand yet..." : "Nothing nearby..."); }
      }
    } else if (st === "approach") {
      var dx = hook.x - target.x, dy = hook.y - target.y, d = Math.hypot(dx, dy), sp = Math.min(d, 95 * dt);
      if (d > 8) { target.x += dx / d * sp; target.y += dy / d * sp; }
      if (Math.abs(dx) > 4) target.v = dx > 0 ? Math.abs(target.v) : -Math.abs(target.v);
      target.face = target.v < 0 ? 6 : 2;
      if (d < 14 || e > 7) { target.x = hook.x; target.y = hook.y; go("bite"); }
    } else if (st === "bite") {
      hook.y = hook.ty + Math.sin(t * 24) * 3;
      target.x = hook.x; target.y = hook.y;
      if (e > T.react) flee("Too slow!");
    } else if (st === "reel") {
      if (t > phaseAt) {
        pulling = !pulling;
        phaseAt = t + (pulling ? .7 + Math.random() * (.5 + tier * .35) : 1 + Math.random() * (1.7 - tier * .3));
      }
      if (holding) {
        tension += (pulling ? T.strain : -.18) * dt;
        progress += (pulling ? T.reel * .2 : T.reel) * dt;
      } else {
        tension -= .75 * dt;
        progress -= (pulling ? .07 + tier * .025 : .015) * dt;
      }
      tension = Math.max(0, tension); progress = Math.max(0, progress);
      var run = pulling ? Math.sin(t * (3 + tier)) * (30 + tier * 28) : Math.sin(t * 2) * 8;
      hook.x = Math.max(30, Math.min(W - 30, hook.tx + run));
      hook.y = hook.ty + (H * .16 - hook.ty) * Math.min(1, progress);
      target.x = hook.x; target.y = hook.y + (target.walks ? 14 : 0);
      target.v = (run < 0 ? -1 : 1) * Math.abs(target.v || 10); target.face = target.v < 0 ? 6 : 2;
      if (tension >= 1) flee("The line snapped!");
      else if (progress >= 1) { go("ball"); escapeShake = Math.random() < T.hold ? 9 : 1 + Math.floor(Math.random() * 3); }
    } else if (st === "ball") {
      if (e > .75) target.hidden = true;
      var shake = Math.floor((e - 1.3) / .8) + 1;
      if (escapeShake < 9 && shake > escapeShake) flee(nameOf(target) + " broke free!");
      else if (e > 1.3 + 2.6) {
        var f = target, key = Date.now() + "-" + Math.random();
        caught.push({id: f.id, shiny: !!f.shiny, walks: !!f.walks, key: key, at: Date.now()}); save();
        say(nameOf(f) + " was caught!");
        if (f === visit) visit = null; else { f.mine = key; f.hooked = false; f.hidden = false; f.busy = false; f.y = f.walks ? H * .9 : H * .3; }
        target = null; go("done");
      }
    } else if (st === "done" && e > 2.2) go("aim");
  }

  function ball(x, y, r, tilt) {
    return Items.ball(x, y, r, tilt);
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(tilt);
    for (var j = -r; j < r; j += 2) {
      var half = Math.round(Math.sqrt(Math.max(0, r * r - (j + 1) * (j + 1))) / 2) * 2;
      if (!half) continue;
      g.fillStyle = "#1b1420"; g.fillRect(-half - 2, j, half * 2 + 4, 2);
      g.fillStyle = j < -2 ? "#e3342f" : j < 2 ? "#1b1420" : "#f4f1ea"; g.fillRect(-half, j, half * 2, 2);
      if (j >= 2) { g.fillStyle = "#c9c4bd"; g.fillRect(half - 4, j, 4, 2); }
      else if (j < -2) { g.fillStyle = "#a51d2a"; g.fillRect(half - 4, j, 4, 2); }
    }
    var c = Math.max(3, Math.round(r / 3));
    g.fillStyle = "#1b1420"; g.fillRect(-c - 2, -c, c * 2 + 4, c * 2); g.fillRect(-c, -c - 2, c * 2, c * 2 + 4);
    g.fillStyle = "#f4f1ea"; g.fillRect(-c, -c, c * 2, c * 2);
    g.restore();
  }
  function label(text, x, y, color) {
    g.font = "bold 14px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    var w = Math.ceil(g.measureText(text).width) + 20;
    x = Math.round(Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x))); y = Math.round(y);
    g.fillStyle = "#13213a"; g.fillRect(x - w / 2, y - 13, w, 26);
    g.fillStyle = "#f4f7ef"; g.fillRect(x - w / 2 + 2, y - 11, w - 4, 22);
    g.fillStyle = color || "#13213a"; g.fillText(text, x, y + 1);
  }
  function drawHook(x, y, taut) {
    g.fillStyle = taut ? "#ff6b5e" : "#eef6ff";
    var sx = aim.x * .15 + x * .85;
    for (var k = 0; k < y - 8; k += 2) g.fillRect(Math.round(sx + (x - sx) * k / y), k, 2, 2);
    var hx = Math.round(x), hy = Math.round(y);
    g.fillStyle = "#e3342f"; g.fillRect(hx - 4, hy - 18, 10, 6);
    g.fillStyle = "#f4f1ea"; g.fillRect(hx - 4, hy - 12, 10, 6);
    g.fillStyle = "#1b1420"; g.fillRect(hx, hy - 6, 2, 12); g.fillRect(hx - 6, hy + 4, 8, 2); g.fillRect(hx - 6, hy - 2, 2, 6);
  }
  function draw(t) {
    fish.forEach(function (f) {
      if (f.mine && !f.hidden && !f.hooked) {
        var h = 26 * Math.sqrt(DATA.meters[f.id]) * (f.walks ? 1 : .6);
        ball(f.x, f.y - h - (f.walks ? 8 : 4) + Math.sin(t * 2 + f.ph), 5, 0);
      }
    });
    if (!on) return;
    var e = t - t0;
    label("✕ Done", W - 48, 44);
    if (caught.length) label("Caught " + caught.length, 68, 44);
    if (st === "aim") label("Click to cast", W / 2, H - 90);
    if (st === "cast" || st === "wait" || st === "approach" || st === "bite" || st === "reel") drawHook(hook.x, hook.y, st === "reel" && tension > .7);
    if (st === "bite") { label("!", hook.x, hook.y - 46, "#e3342f"); label("Click!", W / 2, H - 90, "#e3342f"); }
    if (st === "reel") {
      var bw = 220, bx = Math.round(W / 2 - bw / 2), by = H - 108;
      label(pulling ? "It's pulling, let go!" : "Hold to reel", W / 2, by - 26, pulling ? "#e3342f" : "#13213a");
      label(TIERS[tier].name + "  " + nameOf(target), W / 2, 44);
      [[0, progress, "#4bd16b"], [16, tension, tension > .7 ? "#ef5350" : "#f5c542"]].forEach(function (b) {
        g.fillStyle = "#13213a"; g.fillRect(bx - 2, by + b[0] - 2, bw + 4, 14);
        g.fillStyle = "#3a4658"; g.fillRect(bx, by + b[0], bw, 10);
        g.fillStyle = b[2]; g.fillRect(bx, by + b[0], Math.round(bw * Math.min(1, b[1])), 10);
      });
    }
    if (st === "ball" && target) {
      var drop = Math.min(1, e / .7), by2 = -30 + (hook.y + 30) * drop * drop, tilt = 0;
      if (e > 1.3) { var ph = ((e - 1.3) % .8) / .8; tilt = ph < .5 ? Math.sin(ph * Math.PI * 4) * .5 : 0; }
      ball(hook.x, by2, 16, tilt);
    }
    if (t - msgAt < 2.6 && msg) label(msg, W / 2, H * .24);
  }
  return {update: update, draw: draw, set: set, active: function () { return on; },
          debug: {state: function () { return {st: st, progress: progress, tension: tension, pulling: pulling, tier: tier, caught: caught.length, id: target && target.id}; },
                  hold: function (v) { holding = v; }, clear: function () { caught = []; save(); fish.forEach(function (f) { delete f.mine; }); }}};
})();
