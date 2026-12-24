// The logo's orbit in 3D: rings and spheres projected onto two canvases, one behind the host's content, one in front.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sphere = (a, b) => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), f = g.createRadialGradient(22, 18, 2, 32, 32, 31);
    f.addColorStop(0, "#fff"); f.addColorStop(.3, a); f.addColorStop(1, b);
    g.fillStyle = f; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill();
    return c;
  };
  const balls = {dark: sphere("#6fc3ff", "#123a7a"), light: sphere("#4c93e0", "#0a1f4d")};
  // [radius, tilt, roll, speed, spheres]
  const RINGS = [[1, .36, -.32, .34, 2], [.86, .52, .46, -.26, 1], [.68, .3, 1.15, .5, 1]];
  let px = 0;
  addEventListener("pointermove", e => px = e.clientX / innerWidth - .5);

  // One frame loop for every canvas: skips what is off screen or hidden, and draws once if motion is reduced.
  function loop(host, layers, paint) {
    const draw = ms => {
      if (!host.isConnected) return;
      if (!calm) requestAnimationFrame(draw);
      const box = host.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight || host.checkVisibility?.({visibilityProperty: true}) === false) return;
      const w = host.clientWidth, h = host.clientHeight, d = Math.min(devicePixelRatio || 1, 2), t = calm ? 2 : ms / 1000;
      paint(layers.map(c => {
        if (c.width !== Math.round(w * d)) c.width = Math.round(w * d);
        if (c.height !== Math.round(h * d)) c.height = Math.round(h * d);
        const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return g;
      }), w, h, t);
    };
    requestAnimationFrame(draw);
    if (calm) addEventListener("scroll", () => requestAnimationFrame(draw), {passive: true});
  }

  window.orbit = (host, light = false) => {
    const layers = ["o-back", "o-front"].map(name => {
      const c = document.createElement("canvas"); c.className = name; c.setAttribute("aria-hidden", "true"); host.append(c); return c;
    });
    loop(host, layers, ([back, front], w, h, t) => {
      const size = Math.min(w * .42, h * .55), yaw = Math.sin(t * .25) * .35 + px * .9;
      for (const [r, tilt, roll, speed, count] of RINGS) {
        const at = a => {
          let x = r * Math.cos(a), y = 0, z = r * Math.sin(a);
          [y, z] = [y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
          [x, y] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
          [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
          const k = 3 / (3 - z);
          return [w / 2 + x * size * k, h / 2 + y * size * k, z, k];
        };
        for (let i = 0; i < 96; i++) {
          const p = at(i / 96 * 6.2832), q = at((i + 1) / 96 * 6.2832), g = p[2] < 0 ? back : front;
          g.strokeStyle = `rgba(${light ? "20,86,168" : "150,200,255"},${.2 + .5 * (p[2] + 1) / 2})`;
          g.lineWidth = 1.6 * p[3]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
        }
        for (let i = 0; i < count; i++) {
          const [x, y, z, k] = at(t * speed * 2 + i * 6.2832 / count + r * 5), s = size * .075 * k;
          (z < 0 ? back : front).drawImage(balls[light ? "light" : "dark"], x - s / 2, y - s / 2, s, s);
        }
      }
    });
  };

  // Rotating laboratory objects, drawn from real 3D points.
  const atoms = {blue: balls.dark, navy: balls.light, white: sphere("#eef4ff", "#8fa3c4"), teal: sphere("#5fe0d2", "#0b6b6f")};
  const rim = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)];
  const SHAPES = {
    molecule() {
      const pts = [], lines = [];
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, p = rim(.56, 0, a), q = rim(.95, i % 2 ? .22 : -.22, a);
        pts.push([p, i % 2 ? "blue" : "navy", .3], [q, i % 3 ? "white" : "teal", .2]);
        lines.push([p, rim(.56, 0, a + Math.PI / 3)], [p, q]);
      }
      return {pts, lines};
    },
    helix() {
      const pts = [], lines = [];
      for (let i = 0; i < 13; i++) {
        const a = i * .52, y = i / 6 - 1, p = rim(.42, y, a), q = rim(.42, y, a + Math.PI);
        pts.push([p, "blue", .17], [q, "teal", .17]); lines.push([p, q]);
      }
      return {pts, lines};
    },
    flask() {
      // [radius, height] from the lip down; rows from index 3 hold the liquid.
      const profile = [[.27, -1], [.21, -.93], [.21, -.38], [.46, .12], [.74, .66], [.8, .84], [.68, .92], [0, .92]], faces = [];
      for (let j = 0; j + 1 < profile.length; j++) for (let i = 0; i < 24; i++) {
        const a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832, [r, y] = profile[j], [s, z] = profile[j + 1];
        faces.push({v: [rim(r, y, a), rim(r, y, b), rim(s, z, b), rim(s, z, a)], a: (a + b) / 2, liquid: j >= 3});
      }
      return {faces};
    }
  };
  window.solid = (host, kind) => {
    const c = document.createElement("canvas"); c.className = "obj " + kind; c.setAttribute("aria-hidden", "true"); host.append(c);
    const {pts = [], lines = [], faces = []} = SHAPES[kind]();
    loop(c, [c], ([g], w, h, t) => {
      const yaw = t * .7 + px * 1.5, pitch = .38, size = Math.min(w * .44, h * .42);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const at = ([x, y, z]) => {
        [x, z] = [x * cy + z * sy, z * cy - x * sy];
        [y, z] = [y * cp + z * sp, z * cp - y * sp];
        const k = 4 / (4 - z);
        return [w / 2 + x * size * k, h / 2 + y * size * k, z, k];
      };
      const jobs = [];
      for (const f of faces) {
        const q = f.v.map(at), z = (q[0][2] + q[2][2]) / 2, lit = .5 + .5 * Math.cos(f.a + yaw - 2.2);
        jobs.push([z, () => {
          g.fillStyle = f.liquid ? `rgba(${40 + 90 * lit | 0},${150 + 80 * lit | 0},255,.5)` : `rgba(${170 + 80 * lit | 0},${200 + 55 * lit | 0},255,${.14 + .22 * lit})`;
          g.beginPath(); q.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath(); g.fill();
        }]);
      }
      for (const [a, b] of lines) {
        const p = at(a), q = at(b);
        jobs.push([(p[2] + q[2]) / 2, () => { g.strokeStyle = "rgba(120,170,235,.85)"; g.lineWidth = size * .045; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }]);
      }
      for (const [point, tint, d] of pts) {
        const [x, y, z, k] = at(point), s = d * size * k;
        jobs.push([z, () => g.drawImage(atoms[tint], x - s / 2, y - s / 2, s, s)]);
      }
      jobs.sort((a, b) => a[0] - b[0]).forEach(j => j[1]());
      if (faces.length) for (const [r, y] of [[.27, -1], [.62, .42], [.8, .84]]) {
        g.strokeStyle = "rgba(215,235,255,.9)"; g.lineWidth = 1.4; g.beginPath();
        for (let i = 0; i <= 40; i++) { const p = at(rim(r, y, i / 40 * 6.2832)); g[i ? "lineTo" : "moveTo"](p[0], p[1]); }
        g.stroke();
      }
    });
  };

  // 3D tilt that follows a mouse; touch screens and reduced motion keep things still.
  if (calm || !matchMedia("(pointer: fine)").matches) return;
  let last;
  const rest = () => { for (const v of ["--rx", "--ry", "--mx", "--my"]) last?.style.removeProperty(v); last = null; };
  addEventListener("pointermove", e => {
    const t = e.target.closest?.(".stage, .shot, .tiles a, .gate");
    if (t !== last) rest();
    if (!t) return;
    last = t;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    t.style.setProperty("--ry", `${x * 16}deg`); t.style.setProperty("--rx", `${-y * 16}deg`);
    t.style.setProperty("--mx", `${(x + .5) * 100}%`); t.style.setProperty("--my", `${(y + .5) * 100}%`);
  });
  document.documentElement.addEventListener("pointerleave", rest);
})();
