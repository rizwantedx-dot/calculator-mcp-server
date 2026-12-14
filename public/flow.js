const canvas = document.querySelector(".intro canvas"),
  ctx = canvas.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let dots = [],
  w,
  h,
  frame,
  px,
  py,
  glow = 0;
function start() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function layout() {
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.scale(ratio, ratio);
  const gap = Math.min(7, h * 0.008, w / 48);
  const mid =
    canvas.nextElementSibling.querySelector("h1").getBoundingClientRect().top -
    canvas.getBoundingClientRect().top -
    Math.min(145, h * 0.176);
  dots = [];
  for (let i = -12; i <= 12; i++)
    for (let j = -14; j <= 14; j++) {
      const x = Math.abs(i),
        y = Math.abs(j);
      const edge = Math.hypot(Math.max(0, x - 8), Math.max(0, y - 10));
      const dx = Math.abs(x - 6),
        dy = Math.abs(y - 7);
      const mark =
        j < 0 ? dy === 0 || (i < 0 && dx === 0) : i < 0 ? dx === dy : dy === 2;
      if (
        edge <= 4.2 &&
        (edge >= 2.5 || x === 0 || y === 0 || (mark && dx <= 3 && dy <= 3))
      ) {
        const a = w / 2 + i * gap,
          b = mid + j * gap;
        dots.push({
          a,
          b,
          x: a,
          y: b,
          v: 0,
          u: 0,
          r: gap * 0.35,
          purple: i > 0 && j > 0 && mark && dx <= 3,
        });
      }
    }
  start();
}
function draw() {
  frame = 0;
  ctx.clearRect(0, 0, w, h);
  if (glow > 0.01) {
    const light = ctx.createRadialGradient(px, py, 0, px, py, 85);
    light.addColorStop(0, "rgba(98,191,255," + glow * 0.48 + ")");
    light.addColorStop(1, "transparent");
    ctx.fillStyle = light;
    ctx.fillRect(px - 85, py - 85, 170, 170);
    glow *= 0.94;
    start();
  }
  for (const d of dots) {
    d.u = (d.u + (d.a - d.x) * 0.075) * 0.846;
    d.v = (d.v + (d.b - d.y) * 0.075) * 0.846;
    d.x += d.u;
    d.y += d.v;
    const drift = Math.hypot(d.x - d.a, d.y - d.b);
    if (drift + Math.abs(d.u) + Math.abs(d.v) > 0.04) start();
    ctx.fillStyle =
      drift > 2
        ? "hsl(" + (265 - Math.min(65, drift)) + ",82%,59%)"
        : d.purple
          ? "#753ef2"
          : "#343348";
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function flow(e) {
  if (motion.matches) return;
  const rect = canvas.getBoundingClientRect();
  px = e.clientX - rect.left;
  py = e.clientY - rect.top;
  glow = 1;
  for (const d of dots) {
    const x = d.x - px,
      y = d.y - py,
      r = Math.max(1, Math.hypot(x, y));
    if (r > 88) continue;
    const f = (10 * (1 - r / 88) ** 2) / r;
    d.u += (x - y * 0.6) * f;
    d.v += (y + x * 0.6) * f;
  }
  start();
}
canvas.parentElement.addEventListener("pointermove", flow, { passive: true });
motion.addEventListener("change", () => {
  glow = 0;
  layout();
});
new ResizeObserver(layout).observe(canvas);
layout();
