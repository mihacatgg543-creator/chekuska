// Orthographic cylinder. Project a wraparound label into vertical strips.
// Static artwork and lighting are cached between pointer events.
function createViewer(canvas) {
  const ctx = canvas.getContext("2d"),
    ink = "#163e30",
    tau = Math.PI * 2;
  function layer(w, h) {
    const el = document.createElement("canvas");
    el.width = w * 2;
    el.height = h * 2;
    const c = el.getContext("2d");
    c.scale(2, 2);
    return c;
  }
  const backdrop = layer(720, 680),
    label = layer(760, 480),
    sheen = layer(260, 540);
  let angle = 0,
    frame,
    seed = 13;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function oval(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fill();
  }
  function gradient(c, x, y, u, v, colors) {
    const g = c.createLinearGradient(x, y, u, v);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  function leaf(c, x, y, size, rotation) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(size, size);
    c.fillStyle = gradient(c, 0, -0.45, 0, 0.45, [
      "#8ca735",
      "#456e20",
      "#133f22",
      "#547c25",
    ]);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(0.28, -0.43, 0.68, -0.34, 1, -0.05);
    c.bezierCurveTo(0.8, 0.19, 0.3, 0.49, 0, 0);
    c.fill();
    c.strokeStyle = "#cdd96399";
    c.lineWidth = 0.009;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(0.5, -0.06, 0.96, -0.05);
    for (let i = 1; i < 8; i++) {
      const t = i / 10;
      for (const sign of [-1, 1]) {
        c.moveTo(t, -0.05 * t);
        c.quadraticCurveTo(
          t + 0.12,
          sign * 0.04,
          t + 0.18,
          sign * 0.21 * Math.sin((t + 0.15) * Math.PI) - 0.04,
        );
      }
    }
    c.stroke();
    c.restore();
  }
  function slice(c, f, x, y, r, rotation) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(r / 100, (r / 100) * 0.86);
    oval(c, 0, 6, 100, 100, f.edge);
    oval(c, 0, 0, 100, 100, f.color);
    oval(c, 0, 0, 94, 94, "#fff9d6");
    for (let i = 0; i < 10; i++) {
      c.rotate(tau / 10);
      c.beginPath();
      c.moveTo(9, 0);
      c.arc(0, 0, 87, -0.293, 0.293);
      c.closePath();
      c.fillStyle = gradient(c, 0, 0, 88, 0, ["#fff4bd", f.color, f.edge]);
      c.fill();
      for (let j = 0; j < 90; j++) {
        const a = (random() - 0.5) * 0.51,
          d = 20 + random() * 60;
        oval(
          c,
          d,
          d * a,
          2 + random() * 6,
          0.4 + random(),
          random() < 0.7 ? "#ffffff48" : "#98581c20",
        );
      }
    }
    c.restore();
  }
  function artwork(c, f) {
    leaf(c, -10, 0, 106, -2.45);
    leaf(c, -15, -4, 115, -1.23);
    c.save();
    c.rotate(-0.43);
    oval(
      c,
      -24,
      -8,
      83,
      60,
      gradient(c, -60, -70, 0, 52, ["#fff6a0", f.color, f.edge]),
    );
    for (let i = 0; i < 1100; i++) {
      const a = random() * tau,
        r = Math.sqrt(random());
      oval(
        c,
        -24 + 81 * r * Math.cos(a),
        -8 + 59 * r * Math.sin(a),
        1,
        1,
        random() < 0.55 ? "#fff5" : "#76480044",
      );
    }
    c.restore();
    slice(c, f, 39, 32, 68, -0.48);
    leaf(c, 12, 56, 95, 2.95);
  }
  function icon(f) {
    const c = layer(100, 100);
    c.translate(50, 56);
    c.scale(0.41, 0.41);
    artwork(c, f);
    return c.canvas.toDataURL();
  }
  function print(c, text, y, font, x = 190) {
    c.fillStyle = ink;
    c.font = font;
    c.textAlign = "center";
    c.fillText(text, x, y, 310);
  }
  function prepare(f) {
    seed = 13;
    const b = backdrop;
    b.clearRect(0, 0, 720, 680);
    oval(b, 360, 333, 274, 274, gradient(b, 0, 60, 0, 606, [f.light, f.color]));
    for (let i = 0; i < 54; i++) {
      const x = 100 + random() * 510,
        y = 140 + random() * 370,
        r = 2 + random() * 7;
      oval(b, x, y, r, r, "#ffffff40");
      oval(b, x - r * 0.28, y - r * 0.36, r * 0.32, r * 0.22, "#fffa");
    }
    leaf(b, 517, 215, 146, -0.68);
    leaf(b, 173, 351, 99, -2.45);
    slice(b, f, 560, 491, 82, 0.6);
    oval(
      b,
      337,
      614,
      214,
      21,
      gradient(b, 0, 593, 0, 635, ["#563a0000", "#563a0035", "#563a0000"]),
    );
    leaf(b, 196, 566, 135, -2.06);
    leaf(b, 164, 580, 128, -2.9);
    slice(b, f, 161, 548, 95, -0.34);
    const l = label;
    l.fillStyle = f.can;
    l.fillRect(0, 0, 760, 480);
    print(l, "Ф Р У К Т О В Ы Й   Л И М О Н А Д", 52, "bold 12px Arial");
    print(l, "Цедра", 153, "bold 112px Georgia");
    l.save();
    l.translate(190, 282);
    l.scale(1.09, 1.09);
    artwork(l, f);
    l.restore();
    print(l, f.name, 421, "bold 29px Georgia");
    print(l, "330  МЛ", 456, "bold 14px Arial");
    print(l, "Цедра", 132, "bold 65px Georgia", 570);
    f.ingredients
      .split(", ")
      .forEach((line, i) => print(l, line, 200 + i * 27, "20px Arial", 570));
    for (let i = 0; i < 550; i++) {
      const x = random() * 760,
        y = random() * 480,
        r = 0.55 + random() ** 4 * 4;
      oval(l, x, y, r, r * 1.15, "#54340037");
      oval(l, x, y - 0.5, r * 0.88, r, f.can + "99");
      oval(l, x - r * 0.32, y - r * 0.52, r * 0.36, r * 0.27, "#ffffffcf");
    }
    const s = sheen;
    s.clearRect(0, 0, 260, 540);
    s.fillStyle = gradient(s, 9, 0, 251, 0, [
      "#35240080",
      "#5d350022",
      "#ffffff55",
      "#ffffff15",
      "#fff0",
      "#fff0",
      "#491b0011",
      "#34190033",
      "#36170066",
      "#fff5",
      "#45240088",
    ]);
    s.fillRect(9, 30, 242, 480);
    const metal = gradient(s, 20, 0, 240, 0, [
      "#444",
      "#fffeef",
      "#999",
      "#eee",
      "#fff",
      "#aaa",
      "#555",
      "#ddd",
      "#666",
    ]);
    for (const sign of [1, -1]) {
      s.save();
      s.translate(130, 270);
      s.scale(1, sign);
      s.fillStyle = metal;
      s.beginPath();
      s.moveTo(-121, 240);
      s.lineTo(-106, 260);
      s.lineTo(106, 260);
      s.lineTo(121, 240);
      s.fill();
      s.fillRect(-109, 259, 218, 8);
      s.fillStyle = "#fffd";
      s.fillRect(-108, 260, 216, 2);
      s.fillStyle = "#4449";
      s.fillRect(-107, 266, 214, 1);
      s.restore();
    }
    rotate(0);
  }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 1440, 1360);
    ctx.drawImage(backdrop.canvas, 0, 0);
    ctx.translate(720, 648);
    ctx.rotate(0.20944);
    for (let x = -242; x < 242; x++) {
      const u =
        (380 + 1520 * (Math.asin((x + 0.5) / 242) / tau - angle / 360) + 1520) %
        1520;
      ctx.drawImage(label.canvas, u, 0, 1, 960, x, -480, 1, 960);
    }
    ctx.drawImage(sheen.canvas, -260, -540);
  }
  function rotate(a) {
    angle = ((Math.round(a) % 360) + 360) % 360;
    canvas.setAttribute("aria-valuenow", angle);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  let drag;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, angle };
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (drag)
      rotate(drag.angle + ((e.clientX - drag.x) * 540) / canvas.clientWidth);
  };
  canvas.onkeydown = (e) => {
    const steps = {
      ArrowLeft: angle - 15,
      ArrowRight: angle + 15,
      ArrowUp: angle + 15,
      ArrowDown: angle - 15,
      Home: 0,
      End: 359,
    };
    if (Object.hasOwn(steps, e.key)) {
      e.preventDefault();
      rotate(steps[e.key]);
    }
  };
  return { prepare, icon };
}
