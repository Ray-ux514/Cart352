const $ = (id) => document.getElementById(id),
  c = $("scene"),
  ctx = c.getContext("2d");
const colors = [
  "#e18b91",
  "#e9d99a",
  "#8d9be5",
  "#91d8b2",
  "#d7a5d6",
  "#8fcbdc",
  "#e4a783",
  "#b9a4e3",
  "#b9d7a0",
  "#e5e2d7",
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
  selected = null,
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
const growth = (o) =>
  valid(o.employed) && o.employed > 0 && valid(o.annual?.["2035"]?.employment)
    ? (o.annual["2035"].employment - o.employed) / o.employed
    : null;
let seed = 1;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function rebuild() {
  seed = 17;
  particles = [];
  const sum = records.reduce(
    (s, o) =>
      s + (valid(val(o, "employment")) ? Math.max(0, val(o, "employment")) : 0),
    0
  );
  for (const o of records) {
    let n =
      valid(val(o, "employment")) && val(o, "employment") > 0
        ? Math.max(1, Math.round((12500 * val(o, "employment")) / sum))
        : 0;
    for (let i = 0; i < n; i++)
      particles.push({
        o,
        u: Math.acos(2 * rnd() - 1),
        v: rnd() * Math.PI * 2,
        r: Math.cbrt(rnd()),
        j: rnd(),
        x: 0,
        y: 0,
        z: 0,
      });
  }
  update();
}
function update() {
  $("period").textContent = year === "total" ? "2026–2035" : year;
  const o = selected || all;
  if (!o) return;
  let a = val(o, "openings"),
    b = val(o, "seekers");
  $("stats").textContent = `${o.name}\nEmployment: ${fmt(
    val(o, "employment")
  )}\nOpenings: ${fmt(a)}\nSeekers: ${fmt(b)}\nSeekers/opening: ${
    ratio(o)?.toFixed(2) ?? "Unavailable"
  }\n${
    year === "total"
      ? "Growth: " +
        fmt(o.employmentGrowth) +
        "\nRetirements: " +
        fmt(o.retirements) +
        "\nOther replacement: " +
        fmt(o.otherReplacement) +
        "\nSchool leavers: " +
        fmt(o.schoolLeavers) +
        "\nImmigration: " +
        fmt(o.immigration) +
        "\nOther seekers (net): " +
        fmt(o.otherSeekers) +
        "\nRecent outlook: " +
        o.recentOutlook +
        "\nProjected outlook: " +
        o.outlook
      : ""
  }`;
  $("note").textContent =
    [
      "Population: point count proportional to employment (minimum one for nonzero records); colour = NOC broad category.",
      "Distribution: same points separated by NOC broad category.",
      "Relationships: horizontal = seekers per opening (log scale); vertical = 2025–2035 employment growth. Missing ratios or growth omitted.",
    ][mode] + (year === "total" ? " Employment uses 2025 baseline." : "");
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
  if (!drag && mode !== 2) rot += 0.0015;
  let scale = Math.min(w * (w > 700 ? 0.52 : 0.85), h * 0.58) * 0.46 * zoom;
  let ox = w / 2,
    oy = h * 0.49;
  let t = performance.now() * 0.00035;
  let buckets = colors.map(() => []);
  for (const p of particles) {
    let o = p.o,
      g = +o.id[0],
      a = (g * Math.PI * 2) / 10,
      rr = ratio(o),
      gg = growth(o),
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
    } else {
      if (rr === null || gg === null) continue;
      x =
        Math.max(-1.25, Math.min(1.25, Math.log2(Math.max(0.03, rr)) * 0.48)) +
        (p.j - 0.5) * 0.045;
      y = -Math.max(-1.1, Math.min(1.1, gg * 2)) + (p.r - 0.5) * 0.05;
      z = 0;
    }
    p.x += (x - p.x) * 0.07;
    p.y += (y - p.y) * 0.07;
    p.z += (z - p.z) * 0.07;
    let xx = p.x,
      yy = p.y,
      zz = p.z;
    if (mode !== 2) {
      xx = p.x * Math.cos(rot) + p.z * Math.sin(rot);
      zz = -p.x * Math.sin(rot) + p.z * Math.cos(rot);
      yy = p.y * Math.cos(tilt) - zz * Math.sin(tilt);
      zz = p.y * Math.sin(tilt) + zz * Math.cos(tilt);
    }
    let perspective = 3.8 / (3.8 - zz);
    buckets[g]?.push([
      ox + xx * scale * perspective,
      oy + yy * scale * perspective,
      0.55 + p.j * 0.65,
      selected && selected !== o?.id ? 0 : 1,
      o === selected,
    ]);
  }
  for (let g = 0; g < 10; g++) {
    ctx.fillStyle = colors[g];
    for (const p of buckets[g]) {
      ctx.globalAlpha = selected ? (p[4] ? 1 : 0.1) : 0.76;
      ctx.fillRect(p[0], p[1], p[2], p[2]);
    }
  }
  ctx.globalAlpha = 1;
  if (mode === 2) {
    ctx.strokeStyle = "#555";
    ctx.beginPath();
    ctx.moveTo(ox, oy - scale * 1.2);
    ctx.lineTo(ox, oy + scale * 1.2);
    ctx.stroke();
    ctx.fillStyle = "#aaa";
    ctx.font = "10px monospace";
    ctx.fillText("1 seeker / opening", ox + 5, oy + scale * 1.25);
    ctx.fillText("← fewer seekers", ox - scale * 1.2, oy + scale * 1.4);
    ctx.fillText("more seekers →", ox + scale * 0.5, oy + scale * 1.4);
    ctx.fillText("↑ employment growth", ox + 5, oy - scale * 1.25);
  }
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
$("search").oninput = (e) => {
  let q = e.target.value.toLowerCase();
  selected = q
    ? records.find((o) =>
        [o.id, o.name, o.nameFr, ...(o.aliases || [])].some((s) =>
          String(s).toLowerCase().includes(q)
        )
      ) || null
    : null;
  update();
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
    for (const o of records) {
      let option = document.createElement("option");
      option.value = o.name;
      $("names").append(option);
    }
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
    $("stats").textContent =
      "Could not load occupations.json. Open using a local server.";
    console.error(e);
  });
