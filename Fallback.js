function createFallback(canvas) {
  const ctx = canvas.getContext("2d"),
    tau = Math.PI * 2;
  let seed = 1567;
  function rand() {
    return (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(tau * rand());
  function layer() {
    let c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    let g = c.getContext("2d");
    g.scale(3.6, 3.6);
    return g;
  }
  function glow(g, x, y, r, color, a = 1, s = 1, angle = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(1, s);
    let f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    for (let [p, k] of [
      [0, 1],
      [0.15, 0.63],
      [0.43, 0.21],
      [1, 0],
    ])
      f.addColorStop(p, "rgba(" + color + "," + a * k + ")");
    g.fillStyle = f;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  const sky = layer(),
    base = layer(),
    front = layer();
  sky.fillStyle = "#020104";
  sky.fillRect(0, 0, 300, 534);
  sky.globalCompositeOperation = "lighter";
  for (let i = 0; i < 19000; i++) {
    let x = rand() * 300,
      y = rand() * 534,
      d = rand(),
      b = rand() ** 7;
    if (d < 0.8) {
      let a = rand() * tau,
        r = 303 + normal() * 13 + 7 * Math.sin(a * 8);
      x = 228 + r * Math.cos(a);
      y = 201 + r * 0.8 * Math.sin(a);
      if (i % 7 === 0) glow(sky, x, y, rand() * 19, "88,84,143", 0.026);
    }
    sky.fillStyle = "rgba(196,196,239," + (0.05 + b * 0.58) + ")";
    let size = 0.08 + rand() ** 9 * 0.55;
    sky.fillRect(x, y, size, size);
    if (b > 0.97) glow(sky, x, y, 2, "190,189,255", 0.22);
  }
  const X = 259,
    Y = 217,
    R = 108;
  function orient(g) {
    g.translate(X, Y);
    g.rotate(-0.299);
  }
  base.canvas.width = 2160;
  base.scale(3.6, 3.6);
  base.translate(100, 0);
  orient(base);
  let halo = base.createRadialGradient(0, 0, 0, 0, 0, 222);
  for (let [r, c] of [
    [0, "#09060a"],
    [68, "#100b10"],
    [90, "#291918"],
    [103, "#784339"],
    [108, "#ffcfb8"],
    [112, "#ffefe1"],
    [121, "#9b4924"],
    [144, "#491d10"],
    [170, "#1a0c09cc"],
    [222, "#08040700"],
  ])
    halo.addColorStop(r / 222, c);
  base.fillStyle = halo;
  base.fillRect(-230, -230, 460, 460);
  base.globalCompositeOperation = "lighter";
  const gold = "255,119,42",
    cream = "255,208,168";
  glow(base, -117, -14, 106, gold, 0.52);
  glow(base, -160, -3, 196, gold, 0.46, 0.21);
  glow(base, -30, 3, 220, gold, 0.53, 0.14);
  glow(base, -208, 0, 154, cream, 0.42, 0.13);
  glow(base, -136, -13, 52, cream, 0.58, 0.7);
  glow(base, -94, 61, 60, gold, 0.29);
  function line(g, color, w, a) {
    g.lineWidth = w;
    g.strokeStyle = "rgba(" + color + "," + Math.min(1, a) + ")";
    g.stroke();
  }
  // Light from the far side of the disk bends around the shadow.
  function arc(g, r, a, len, w, alpha, color) {
    g.beginPath();
    for (let j = 0; j <= 12; j++) {
      let u = a + (j * len) / 12,
        h = Math.sin(u),
        k = Math.cos(u);
      let spread = 1 - 0.51 * h + 0.52 * Math.max(0, h) + 0.33 * Math.max(0, -k);
      let radius = R + (r - R) * spread;
      let x = radius * k,
        y = radius * h + 4;
      if (j) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    line(g, color, w, alpha);
  }
  for (let i = 0; i < 9500; i++) {
    let a = rand() * tau,
      dr = rand() ** 1.4 * 47;
    if (a < Math.PI && a > 2.94) continue;
    let power =
      Math.exp((-dr * dr) / (a > Math.PI ? 505 : 355)) *
      (0.7 + 0.32 * Math.cos(dr * 1.34) + 0.12 * Math.sin(dr * 4));
    arc(
      base,
      R + dr,
      a,
      0.025 + rand() * 0.19,
      0.15 + rand() ** 4 * 1.35,
      power * (a > Math.PI ? 0.72 : 0.21),
      dr < 24 ? cream : gold,
    );
  }
  function stream(g, x, z, len, w, a, c) {
    g.beginPath();
    for (let i = 0; i <= 9; i++) {
      let p = x + (len * i) / 9,
        edge = Math.max(0, Math.min(1, (-p - 90) / 170));
      let y = 3 + z * (0.54 + edge * 0.9);
      if (z < 0) y += z * 0.72 * Math.exp(-((p + 135) ** 2) / 1900);
      if (i) g.lineTo(p, y);
      else g.moveTo(p, y);
    }
    line(g, c, w, a);
  }
  for (let i = 0; i < 3600; i++) {
    let x = -340 + rand() * 660,
      z = normal() * 11;
    stream(
      base,
      x,
      z,
      rand() * 56,
      0.1 + rand() ** 4 * 0.78,
      (x < -165 ? 0.21 : 0.099) * Math.exp(-Math.abs(z) / 13),
      Math.abs(z) < 6 ? cream : gold,
    );
  }
  front.translate(106.5, 288.5);
  let moon = front.createRadialGradient(-3, 6, 1, 0, 0, 11.2);
  moon.addColorStop(0, "#010104");
  moon.addColorStop(0.79, "#08050a");
  moon.addColorStop(1, "#140c10");
  front.beginPath();
  front.arc(0, 0, 11.1, 0, tau);
  front.fillStyle = moon;
  front.fill();
  front.beginPath();
  front.arc(0, 0, 11.1, -2.42, -0.3);
  line(front, cream, 0.36, 0.7);
  glow(front, 4, -10, 4, cream, 0.3);
  // A packet shares one velocity and phase so its fine trails stay together.
  const packets = [];
  for (let i = 0; i < 205; i++) {
    const bend = i < 100,
      phase = rand(),
      z = bend ? rand() ** 1.5 * 47 : normal() * 11;
    const speed = bend ? 1 : Math.abs(z) < 6 ? 3 : 2;
    for (let j = 0; j < 9; j++)
      packets.push({
        bend,
        phase: phase + normal() * 0.021,
        z: z + normal() * 1.55,
        speed,
        len: 2 + rand() ** 2 * 32,
        w: 0.18 + rand() ** 3 * 1.6,
        b: rand() ** 2,
        seed: rand() * tau,
      });
  }
  const sparks = [];
  for (let i = 0; i < 76; i++) {
    const a = rand() * tau,
      r = i < 39 ? 174 + normal() * 8 : 133 + rand() * 22;
    for (let j = 0; j < 14; j++)
      sparks.push({
        a: a + normal() * 0.048,
        r: r + normal() * 1.9,
        speed: r > 158 ? 1 : 2,
        w: 0.12 + rand() ** 4 * 0.85,
        len: 0.003 + rand() ** 3 * 0.11,
        b: rand() ** 3,
        seed: rand() * tau,
      });
  }
  // Soft transition between the incoming stream and the lensed upper arc.
  function pathPoint(s, z, bend, phase) {
    if (!bend) {
      const edge = Math.min(1, Math.max(0, (-s - 90) / 175));
      return [s, 3 + z * (0.6 + edge * 0.69) + (0.32 + edge) * Math.sin(0.069 * s + phase)];
    }

    const travel = s / 142;
    const band = Math.min(1, Math.max(0, z / 47));
    const R = 1 + 0.09 * band,
      K = 0.04 + 0.11 * band * band,
      offset = 0.06 - 0.09 * band;
    const delta = travel * travel - R - offset;
    const h = 0.5 * (Math.sqrt(delta * delta + 4 * K) - delta);
    const y = h - offset,
      x = travel * Math.sqrt(Math.max(0, R + delta + h + y));
    return [108 * x, 2 - 108 * y + Math.sin(phase + 0.04 * s)];
  }
  function frame(t) {
    t = t % 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = ctx.createPattern(sky.canvas, "repeat");
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.save();
    ctx.translate(190, -255);
    ctx.drawImage(base.canvas, -360, 0);
    ctx.save();
    ctx.scale(3.6, 3.6);
    orient(ctx);
    ctx.globalCompositeOperation = "lighter";
    for (const f of sparks) {
      const a = f.a + tau * t * f.speed,
        strength = 0.14 + 0.86 * Math.pow(0.5 + 0.5 * Math.sin(f.seed + 4 * a), 2);
      const b = f.b * strength * (f.r > 158 ? 1.18 : 0.58);
      if (b < 0.024 || Math.cos(a) > 0.64) continue;
      const radius = f.r + 1.4 * Math.sin(3 * a + f.r * 0.11);
      ctx.beginPath();
      ctx.arc(0, 3, radius, a - f.len, a);
      line(ctx, cream, f.w, b);
      if (b > 0.39)
        glow(
          ctx,
          radius * Math.cos(a),
          3 + radius * Math.sin(a),
          6,
          cream,
          b * 0.52,
          0.25,
          a + Math.PI / 2,
        );
    }
    for (const p of packets) {
      const q = (p.phase + 1 + t * p.speed) % 1;
      const s = p.bend ? q * 604 - 302 : q * 720 - 380;
      const phase = p.seed * 0.22 + 0.15 * p.z + tau * t * 3;
      const b =
        p.b *
        (0.65 + 0.35 * Math.sin(phase + s * 0.051)) *
        Math.exp(-Math.abs(p.z) / (p.bend ? 29 : 13)) *
        Math.min(1, q * 14, (1 - q) * 12);
      if (b < 0.022) continue;
      const [x, y] = pathPoint(s, p.z, p.bend, phase);
      if (x > 130 || y < -238) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = p.bend ? 7 : 3;
      for (let j = 1; j <= steps; j++) {
        const [px, py] = pathPoint(s - (p.len * j) / steps, p.z, p.bend, phase);
        ctx.lineTo(px, py);
      }
      line(ctx, Math.abs(p.z) < 14 ? cream : gold, p.w, b * 0.9);
      if (b > 0.23) {
        const [px, py] = pathPoint(s - 3, p.z, p.bend, phase);
        const angle = Math.atan2(y - py, x - px);
        glow(ctx, x, y, 10, cream, b * 0.48, 0.28, angle);
        glow(ctx, x, y, 3.6, "255,244,221", b, 0.35, angle);
      }
    }
    glow(ctx, -121, -6, 46, cream, 0.53 + 0.09 * Math.sin(t * tau * 3), 0.65);
    ctx.restore();
    ctx.drawImage(front.canvas, 0, 0);
    ctx.restore();
  }

  return frame;
}
