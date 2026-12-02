const $ = (id) => document.getElementById(id),
  c = $("scene"),
  ctx = c.getContext("2d");
const colors = [
  "#ff829f",
  "#ffe078",
  "#9295ff",
  "#65e6b1",
  "#ed94df",
  "#62d9ef",
  "#ffad66",
  "#b69aff",
  "#c7ed79",
  "#ffffff",
];
const groups = [
  "Management",
  "Business & finance",
  "Natural & applied sciences",
  "Health",
  "Education, law & social services",
  "Art, culture & recreation",
  "Sales & service",
  "Trades & transport",
  "Natural resources",
  "Manufacturing & utilities",
];
let records = [],
  all,
  particles = [],
  mode = 0,
  year = "total",
  rot = 0.4,
  tilt = 0.2,
  zoom = 1,
  drag = false,
  lastX,
  lastY;
const valid = (v) => typeof v === "number" && Number.isFinite(v),
  fmt = (v) => (valid(v) ? v.toLocaleString("en-CA") : "Unavailable");
const val = (o, k) =>
  year === "total"
    ? o[
        {
          employment: "employed",
          openings: "projectedOpenings",
          seekers: "projectedSeekers",
        }[k]
      ]
    : o.annual?.[year]?.[k];
const ratio = (o) =>
  valid(val(o, "openings")) &&
  val(o, "openings") > 0 &&
  valid(val(o, "seekers"))
    ? val(o, "seekers") / val(o, "openings")
    : null;

let unit = 1;
let seed = 1;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function rebuild() {
  seed = 17;
  particles = [];
  const keys = ["openings", "seekers"];
  const sum = records.reduce(
    (s, o) =>
      s +
      keys.reduce(
        (n, k) => n + (valid(val(o, k)) ? Math.max(0, val(o, k)) : 0),
        0
      ),
    0
  );
  unit = Math.max(1, Math.ceil(sum / 12500));
  for (const o of records)
    for (const k of keys) {
      const value = val(o, k);
      const n = valid(value) && value > 0 ? Math.round(value / unit) : 0;
      for (let i = 0; i < n; i++)
        particles.push({
          o,
          opening: k === "openings",
          u: Math.acos(2 * rnd() - 1),
          v: rnd() * Math.PI * 2,
          r: Math.cbrt(rnd()),
          j: rnd(),
          x: 0,
          y: 0,
          z: 0,
        });
    }
  $("particle-scale").textContent =
    "1 mark ≈ " + fmt(unit) + " openings or seekers (rounded)";
  update();
}
function update() {
  $("period").textContent = year === "total" ? "2026–2035" : year;
  $("opening-key").hidden = mode === 0;
  $("note").textContent =
    mode === 0
      ? "Labour flows: projected job seekers across all occupational categories."
      : "Distribution: projected job openings and seekers grouped by occupational category.";
  $("particle-scale").textContent =
    "1 mark ≈ " +
    fmt(unit) +
    " " +
    (mode === 0 ? "seekers" : "openings or seekers") +
    " (rounded)";
}

function draw() {
  let w = c.clientWidth,
    h = c.clientHeight,
    d = Math.min(devicePixelRatio, 2);
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!drag) rot += 0.0015;
  let scale = Math.min(w * (w > 700 ? 0.52 : 0.85), h * 0.68) * 0.48 * zoom;
  let ox = w / 2,
    oy = h * 0.49;
  let t = performance.now() * 0.00035;
  let buckets = colors.map(() => []);
  for (const p of particles) {
    if (mode === 0 && p.opening) continue;
    let o = p.o,
      g = +o.id[0],
      a = (g * Math.PI * 2) / 10,
      x,
      y,
      z;
    let f =
      (0.65 + 0.35 * p.r) *
      (1 +
        0.18 * Math.sin(3 * p.v + 2 * p.u + t) +
        0.12 * Math.cos(5 * p.u - 2 * p.v));
    if (mode === 0) {
      let v = a + (p.v / Math.PI / 2 - 0.5) * 0.85;
      x = Math.sin(p.u) * Math.cos(v) * f;
      y = Math.cos(p.u) * f * 1.12;
      z = Math.sin(p.u) * Math.sin(v) * f;
    } else if (mode === 1) {
      let r = 0.22 + 0.18 * p.r;
      x = Math.cos(a) * 0.9 + Math.sin(p.u) * Math.cos(p.v) * r;
      y = Math.sin(a) * 0.9 + Math.cos(p.u) * r;
      z = Math.sin(p.u) * Math.sin(p.v) * r;
    }
    p.x += (x - p.x) * 0.07;
    p.y += (y - p.y) * 0.07;
    p.z += (z - p.z) * 0.07;
    let xx = p.x,
      yy = p.y,
      zz = p.z;
    {
      xx = p.x * Math.cos(rot) + p.z * Math.sin(rot);
      zz = -p.x * Math.sin(rot) + p.z * Math.cos(rot);
      yy = p.y * Math.cos(tilt) - zz * Math.sin(tilt);
      zz = p.y * Math.sin(tilt) + zz * Math.cos(tilt);
    }
    let perspective = 3.8 / (3.8 - zz);
    buckets[g]?.push([
      ox + xx * scale * perspective,
      oy + yy * scale * perspective,
      p.opening ? 3.0 + p.j * 1.65 : 1.15 + p.j * 1.35,
      p.opening,
    ]);
  }
  for (let g = 0; g < 10; g++) {
    ctx.fillStyle = ctx.strokeStyle = colors[g];
    ctx.lineWidth = 1.2;
    for (const p of buckets[g]) {
      ctx.globalAlpha = p[3] ? 0.25 : 0.85;
      ctx.beginPath();
      ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
      if (p[3]) ctx.stroke();
      else ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}
c.onpointerdown = (e) => {
  drag = true;
  lastX = e.clientX;
  lastY = e.clientY;
  c.setPointerCapture(e.pointerId);
};
c.onpointerup = c.onpointercancel = () => (drag = false);
c.onpointermove = (e) => {
  if (drag) {
    rot += (e.clientX - lastX) * 0.008;
    tilt += (e.clientY - lastY) * 0.008;
    lastX = e.clientX;
    lastY = e.clientY;
  }
};
c.onwheel = (e) => {
  e.preventDefault();
  zoom = Math.max(0.5, Math.min(2.5, zoom * Math.exp(-e.deltaY * 0.001)));
};
document.querySelectorAll("[data-mode]").forEach(
  (b) =>
    (b.onclick = () => {
      mode = +b.dataset.mode;
      document
        .querySelectorAll("[data-mode]")
        .forEach((x) => x.classList.toggle("active", x === b));
      update();
    })
);
$("year").oninput = (e) => {
  year = e.target.value;
  rebuild();
};
$("total").onclick = () => {
  year = "total";
  rebuild();
};
fetch("./data/occupations.json")
  .then((r) => {
    if (!r.ok) throw Error("JSON unavailable");
    return r.json();
  })
  .then((data) => {
    let list = Object.values(data.occupations || data);
    all = list.find((o) => o.id === "00000");
    records = list.filter((o) => /^\d{5}$/.test(o.id) && o.id !== "00000");
    groups.forEach((g, i) => {
      let el = document.createElement("div");
      el.textContent = "● " + g;
      el.style.color = colors[i];
      $("legend").append(el);
    });
    rebuild();
    draw();
  })
  .catch((e) => {
    $("note").textContent =
      "Could not load occupations.json. Open using a local server.";
    console.error(e);
  });
