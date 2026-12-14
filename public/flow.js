const address = document.getElementById("address"),
  notice = document.getElementById("notice");
address.textContent = location.origin + "/mcp";
let timeout;
document.getElementById("quickcopy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(address.textContent);
    notice.textContent = "Server URL copied";
  } catch {
    notice.textContent = "Select the URL to copy it";
  }
  clearTimeout(timeout);
  timeout = setTimeout(() => (notice.textContent = ""), 2300);
};
const canvas = document.querySelector(".intro canvas"),
  ctx = canvas.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let dots = [],
  w,
  h,
  frame,
  px = 0,
  py = 0,
  glow = 0,
  then = 0,
  inside = false;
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
  const scale = Math.min(122, h * 0.147, w * 0.285);
  const mid =
    document.querySelector(".welcome h1").getBoundingClientRect().top -
    canvas.getBoundingClientRect().top -
    scale * 1.08;
  dots = [];
  // Offset rows follow a twisted lemniscate, with depth separating the crossing.
  for (let i = 0; i < 164; i++) {
    const t = (i * Math.PI) / 82,
      c = Math.cos(t),
      s = Math.sin(t),
      dy = Math.cos(2 * t),
      len = Math.hypot(c, dy);
    for (let j = -5; j <= 5; j++) {
      const band = j * 0.043,
        twist = Math.cos(t + 0.65);
      const x = s - (band * dy * twist) / len,
        y = s * c + (band * c * twist) / len,
        z = c + band * Math.sin(t + 0.65);
      const a = w / 2 + scale * (x + 0.14 * y),
        b = mid + scale * (y - 0.14 * x);
      dots.push({
        a,
        b,
        x: a,
        y: b,
        u: 0,
        v: 0,
        z,
        r: scale * (0.0145 + 0.002 * z),
        color:
          "hsl(" +
          (246 + 14 * s) +
          " " +
          (20 + 45 * s * s) +
          "% " +
          (27 + 17 * (1 - z) + 8 * s * s) +
          "%)",
      });
    }
  }
  dots.sort((a, b) => a.z - b.z);
  start();
}
function draw(time) {
  frame = 0;
  const dt = Math.min(2, (time - then) / 16.67) || 1;
  then = time;
  ctx.clearRect(0, 0, w, h);
  glow += ((inside ? 1 : 0) - glow) * (1 - Math.exp(-0.13 * dt));
  if (glow > 0.003) {
    const light = ctx.createRadialGradient(px, py, 0, px, py, 110);
    light.addColorStop(0, "rgba(86,178,255," + glow * 0.38 + ")");
    light.addColorStop(0.23, "rgba(100,178,255," + glow * 0.14 + ")");
    light.addColorStop(1, "rgba(141,122,255,0)");
    ctx.fillStyle = light;
    ctx.fillRect(px - 110, py - 110, 220, 220);
    if (!inside || glow < 0.997) start();
  }
  for (const d of dots) {
    const x = d.a - px,
      y = d.b - py,
      r = Math.sqrt(x * x + y * y + 100);
    const f = inside ? (Math.max(0, 1 - r / 120) ** 2 * 56) / r : 0;
    const tx = d.a + (x - y * 0.82) * f,
      ty = d.b + (y + x * 0.82) * f;
    const decay = Math.exp(-0.24 * dt);
    d.u = (d.u + (tx - d.x) * 0.049 * dt) * decay;
    d.v = (d.v + (ty - d.y) * 0.049 * dt) * decay;
    d.x += d.u * dt;
    d.y += d.v * dt;
    if (
      Math.abs(tx - d.x) + Math.abs(ty - d.y) + Math.abs(d.u) + Math.abs(d.v) >
      0.035
    )
      start();
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
const intro = canvas.parentElement;
intro.addEventListener(
  "pointermove",
  (e) => {
    if (motion.matches) return;
    const rect = canvas.getBoundingClientRect();
    px = e.clientX - rect.left;
    py = e.clientY - rect.top;
    inside = true;
    start();
  },
  { passive: true },
);
function leave() {
  inside = false;
  start();
}
for (const ev of ["pointerleave", "pointercancel", "pointerup"])
  intro.addEventListener(ev, leave);
motion.addEventListener("change", () => {
  inside = false;
  glow = 0;
  layout();
});
new ResizeObserver(layout).observe(canvas);
layout();
