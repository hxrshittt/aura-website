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

  window.orbit = (host, light = false) => {
    const layers = ["o-back", "o-front"].map(name => {
      const c = document.createElement("canvas"); c.className = name; c.setAttribute("aria-hidden", "true"); host.append(c); return c;
    });
    const draw = ms => {
      if (!host.isConnected) return;
      if (!calm) requestAnimationFrame(draw);
      const box = host.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight || host.checkVisibility?.({visibilityProperty: true}) === false) return;
      const w = host.clientWidth, h = host.clientHeight, d = Math.min(devicePixelRatio || 1, 2), t = calm ? 2 : ms / 1000;
      const [back, front] = layers.map(c => {
        if (c.width !== Math.round(w * d)) c.width = Math.round(w * d);
        if (c.height !== Math.round(h * d)) c.height = Math.round(h * d);
        const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return g;
      });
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
    };
    requestAnimationFrame(draw);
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
