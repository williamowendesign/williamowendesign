// The Media page: press clippings from js/press-data.js, newest first, filed under
// their year. Needs js/icons.js, js/projects-data.js and js/press-data.js first.
{
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const jit = a => (Math.random() * 2 - 1) * a;
  const file = document.querySelector(".file");

  // Which project each article is about (by the start of its `show`), so the sticker can
  // carry that script's title and shelf icon. Anything without a project names its own.
  const SHOWS = [
    ["Broke People Play Festival", { title: "Broke People Play Festival", icon: "ticket" }],
    ["Moonstone Orchard", "moonstone-orchard"],
    ["Swinewomb, The Red Pavilion", "swinewomb-2025"],
    ["Swinewomb, The West End", "swinewomb-2026"],
    ["The Sexiest Man Alive", "the-sexiest-man-alive"],
    ["Get F*cked", "get-f-cked"],
    ["The Game", "the-game"],
    ["Fantasia III", "fantasia-iii"],
  ];
  const projects = Object.fromEntries(PROJECTS.map(p => [p.slug, p]));
  const tag = p => {
    const hit = SHOWS.find(([k]) => p.show.startsWith(k));
    const s = hit && (typeof hit[1] === "string" ? projects[hit[1]] : hit[1]);
    if (!s) return "";
    // Swinewomb is on the shelf twice, so its sticker carries the year.
    const ed = /^\d{4}$/.test(s.edition || "") ? s.edition : "";
    return `<span class="tag" style="--hx:${(-Math.random() * 700).toFixed(0)}px;--hy:${(-Math.random() * 700).toFixed(0)}px" aria-label="${esc(s.title)}${ed ? " " + ed : ""}">` +
      `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[s.icon] || ""}</svg><b aria-hidden="true">${esc(s.title)}</b>${ed ? `<small aria-hidden="true">${ed}</small>` : ""}</span>`;
  };

  const list = [...PRESS].sort((a, b) => b.date.localeCompare(a.date));
  const years = [];
  for (const p of list) {
    const y = p.date.slice(0, 4);
    if (!years.length || years.at(-1).y !== y) years.push({ y, items: [] });
    years.at(-1).items.push(p);
  }
  file.innerHTML = years.map(({ y, items }) => `
    <section class="year" aria-labelledby="y${y}">
      <h2 id="y${y}" class="worn rough">${y}</h2>
      <ol>${items.map(p => {
        const [, m, d] = p.date.split("-").map(Number);
        const when = p.approx ? MON[m - 1] : `${MON[m - 1]} ${d}`;
        return `<li><a class="clip tex" href="${esc(p.url)}" target="_blank" rel="noopener" data-target
            style="--r:${jit(.5).toFixed(2)}deg;--sr:${jit(3).toFixed(1)}deg;--kr:${jit(3).toFixed(1)}deg;--fy:${(14 + Math.random() * 30).toFixed(0)}px">
          ${p.featured ? '<span class="flag" aria-hidden="true"></span>' : ""}
          <span class="stamp">${when}<b>${y}</b></span>
          <span class="what">
            <span class="outlet">${esc(p.outlet)}</span>
            <span class="headline"${p.lang ? ` lang="${esc(p.lang)}"` : ""}>${esc(p.headline)}</span>
          </span>
          ${tag(p)}
          <span class="vh">${p.featured ? "Interview with William Owen. " : ""}Opens in a new tab</span>
        </a></li>`;
      }).join("")}</ol>
    </section>`).join("");
  scuff(file);
}
