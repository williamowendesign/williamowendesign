// Script covers and the open script (spread), shared by the Projects and
// Partnerships pages. Needs js/icons.js and js/projects-data.js loaded first.
//   SCRIPTS.cover(p, i)    markup for one cover
//   SCRIPTS.fit(root)      sizes each cover's title and icon to the cover
//   SCRIPTS.open(slug)     opens a project's script; #slug in the address opens it too
{
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // With reduced motion, gallery videos wait for play instead of starting on their own.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const bySlug = Object.fromEntries(PROJECTS.map(p => [p.slug, p]));
  // Card-stock tone by project type: background, ink, dot print. Red is kept for the selected cover.
  // A new category needs its own grey: ask William.
  const stock = {
    Theatre: ["#141414", "#e9e8e4", "light"], Music: ["#f7f6f2", "#0f0f0f", "ink"], Event: ["#8e8c87", "#0f0f0f", "ink"],
    Installation: ["#c9c7c1", "#0f0f0f", "ink"], Dance: ["#403f3c", "#e9e8e4", "light"],
  };
  // The photo a cover shows on hover (tools/cover_photos.py). Touch screens don't hover, so
  // they don't load it. Until it has loaded, and for a project without media, hover is plain red.
  const hovers = matchMedia("(hover: hover)").matches;
  const photo = p => hovers && p.gallery?.length
    ? `<img class="ph" src="assets/covers/${esc(p.slug)}.jpg" alt="" loading="lazy" onload="this.parentElement.classList.add('lit')" onerror="this.remove()">` : "";
  const rnd = () => -Math.round(Math.random() * 700) + "px";
  const when = p => (p.month ? p.month + " " : "") + p.year;

  // Written by hand: each word, and each letter within it, sits at its own slight angle and height.
  const jig = n => (Math.random() * 2 - 1) * n;
  const hand = text => text.split(" ").map(w =>
    `<span style="--wr:${jig(4).toFixed(1)}deg;--wy:${jig(.1).toFixed(2)}em">` +
    [...w].map(ch => `<i style="--lr:${jig(9).toFixed(1)}deg;--ly:${jig(.09).toFixed(2)}em">${esc(ch)}</i>`).join("") +
    `</span>`).join(" ");

  // Coming soon: the title is taped over with "coming soon" written on the tape. The data
  // holds no title, only its word lengths, so the filler under the tape takes the same room.
  const soon = (p, i, bg, fg, dots) => `
    <div class="script soon" role="img" aria-label="Coming soon: ${esc(p.type)}, ${esc(when(p))}" data-dots="${dots}" data-target style="--c0:${bg};--f0:${fg};--hx:${rnd()};--hy:${rnd()};--r:${((i * 37) % 7 - 3) * .25}deg">
      <span class="coil" aria-hidden="true"></span>
      <span class="t" aria-hidden="true">${(p.words || [6]).map(n => "X".repeat(n)).join(" ")}</span>
      <span class="tape" aria-hidden="true"></span>
      <span class="cs" aria-hidden="true" style="--ca:${([-7, -1.5, -4.5][i % 3] + jig(1)).toFixed(1)}deg">${hand("Coming soon")}</span>
      <svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[p.icon] || ""}</svg>
      <span class="d" aria-hidden="true" style="--sx:${(Math.random() * 8 - 4).toFixed(1)}px;--sy:${(Math.random() * 4 - 2).toFixed(1)}px;--sr:${(Math.random() * 6 - 3).toFixed(1)}deg"><b>${esc(p.type)}</b>${esc(when(p))}</span>
    </div>`;

  const cover = (p, i) => {
    const [bg, fg, dots] = stock[p.type] || stock.Theatre;
    if (p.soon) return soon(p, i, bg, fg, dots);
    return `
    <button class="script" type="button" data-slug="${esc(p.slug)}" data-dots="${dots}" data-target style="--c0:${bg};--f0:${fg};--hx:${rnd()};--hy:${rnd()};--r:${((i * 37) % 7 - 3) * .25}deg">
      ${photo(p)}<span class="coil" aria-hidden="true"></span>${p.favorite ? `<span class="flag" aria-hidden="true" style="--fx:${30 + Math.round(Math.random() * 45)}%;--fr:${(Math.random() * 6 - 3).toFixed(1)}deg"></span>` : ""}
      <span class="t">${esc(p.title)}</span>
      <svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[p.icon] || ""}</svg>
      <span class="d" style="--sx:${(Math.random() * 8 - 4).toFixed(1)}px;--sy:${(Math.random() * 4 - 2).toFixed(1)}px;--sr:${(Math.random() * 6 - 3).toFixed(1)}deg"><b>${esc(p.type)}</b>${esc(when(p))}</span>
    </button>`;
  };

  // Per cover: the title gets the largest size at which no word overflows the width and it
  // stays within the top 40% of the cover; the icon then takes the space left between title
  // and sticker (within limits, so icons stay consistent from cover to cover).
  function fit(root = document) {
    for (const c of root.querySelectorAll(".script")) {
      const t = c.querySelector(".t"), d = c.querySelector(".d"), svg = c.querySelector("svg");
      const w = c.clientWidth, h = c.clientHeight, cs = getComputedStyle(c);
      if (!w) continue;
      const inner = h - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      let fs = w * .27;
      t.style.fontSize = fs + "px";
      while ((t.scrollWidth > t.clientWidth + 1 || t.offsetHeight > h * .4) && fs > 12) {
        fs -= w * .006;
        t.style.fontSize = fs + "px";
      }
      const room = inner - t.offsetHeight - d.offsetHeight - w * .12;
      const size = Math.max(w * .26, Math.min(w * .44, room));
      svg.style.width = svg.style.height = size + "px";
      if (c.classList.contains("soon")) tape(c, t);
    }
  }

  // One strip of tape per line of the hidden title, each torn and laid a little crooked,
  // with the writing centred across them. Strips are only remade when the line count changes.
  function tape(c, t) {
    const box = c.querySelector(".tape"), cs = c.querySelector(".cs");
    const n = Math.max(1, Math.round(t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight)));
    box.style.top = t.offsetTop + "px";
    box.style.height = t.offsetHeight + "px";
    if (box.childElementCount !== n) {
      box.innerHTML = Array.from({ length: n }, () => `<i style="--tr:${(Math.random() * 3 - 1.5).toFixed(2)}deg;--tl:${(Math.random() * 5).toFixed(1)}%;--te:${(Math.random() * 5).toFixed(1)}%"></i>`).join("");
    }
    cs.style.top = t.offsetTop + t.offsetHeight / 2 + "px";
  }

  // The open spread: inside cover with the gallery on the left, typed title page on the right.
  document.body.insertAdjacentHTML("beforeend", `
<dialog class="book" aria-labelledby="bk-title">
  <div class="spread">
    <section class="cover tex" aria-label="Photos and video">
      <div class="view">
        <div class="media"></div>
        <button class="prev" type="button" aria-label="Previous">‹</button>
        <button class="next" type="button" aria-label="Next">›</button>
      </div>
      <div class="thumbs"></div>
      <div class="credit"></div>
    </section>
    <article class="page tex">
      <div class="head">
        <h2 id="bk-title"></h2>
        <div class="ed"></div>
        <div class="by"></div>
      </div>
      <p class="desc"></p>
      <div class="facts"></div>
    </article>
  </div>
  <button class="close" type="button">Close</button>
</dialog>`);
  const dlg = document.querySelector("dialog.book");
  const $ = s => dlg.querySelector(s);
  scuff(dlg);
  let cur = null, at = 0;

  function showItem(i) {
    $(".media").pause?.();
    if (!cur.gallery.length) { $(".media").outerHTML = `<div class="media none">No photos or video yet</div>`; return; }
    at = (i + cur.gallery.length) % cur.gallery.length;
    const m = cur.gallery[at];
    $(".media").outerHTML = m.kind === "video"
      ? `<video class="media" src="${esc(m.src)}"${m.poster ? ` poster="${esc(m.poster)}"` : ""}${still.matches ? "" : " autoplay"} muted loop playsinline controls preload="${still.matches ? "metadata" : "none"}"></video>`
      : `<img class="media" src="${esc(m.src)}" alt="${esc(m.alt || `${cur.title}, photo ${at + 1} of ${cur.gallery.length}`)}">`;
    dlg.querySelectorAll(".thumbs button").forEach((b, k) => b.toggleAttribute("aria-current", k === at));
    dlg.querySelectorAll(".thumbs button")[at]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function open(slug) {
    cur = bySlug[slug];
    if (!cur || cur.soon) return;
    $("#bk-title").textContent = cur.title;
    $(".ed").textContent = cur.edition ? `(${cur.edition})` : "";
    $(".by").innerHTML = [
      cur.media && `<p>Media design by<br>${esc(cur.media)}</p>`,
      cur.direction && `<p>Directed by<br>${esc(cur.direction)}</p>`,
      cur.author && `<p>Written by<br>${esc(cur.author)}</p>`,
    ].filter(Boolean).join("");
    $(".desc").textContent = cur.desc || "";
    $(".facts").innerHTML = [cur.role && `Role: ${esc(cur.role)}`, cur.venue && `Venue: ${esc(cur.venue)}`, `${esc(cur.type)}, ${esc(when(cur))}`]
      .filter(Boolean).map(t => `<p>${t}</p>`).join("");
    $(".credit").textContent = cur.credit || "";
    $(".thumbs").innerHTML = cur.gallery.length < 2 ? "" : cur.gallery.map((m, k) =>
      `<button type="button" aria-label="${m.kind === "video" ? "Video" : "Photo"} ${k + 1}"><img src="${esc(m.thumb || m.poster || m.src)}" alt="" loading="lazy"></button>`).join("");
    dlg.querySelectorAll(".thumbs button").forEach((b, k) => b.addEventListener("click", () => showItem(k)));
    $(".page").scrollTop = 0;
    $(".spread").scrollTop = 0;
    dlg.querySelectorAll(".view button").forEach(b => b.hidden = cur.gallery.length < 2);
    showItem(0);
    if (!dlg.open) dlg.showModal();
    if (location.hash !== "#" + slug) history.replaceState(null, "", "#" + slug);
  }

  document.addEventListener("click", e => {
    const s = e.target.closest(".script[data-slug]");
    if (s) open(s.dataset.slug);
  });
  $(".prev").addEventListener("click", () => showItem(at - 1));
  $(".next").addEventListener("click", () => showItem(at + 1));
  $(".close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", e => {
    if (!cur || cur.gallery.length < 2 || e.target.closest("video")) return;
    if (e.key === "ArrowLeft") showItem(at - 1);
    if (e.key === "ArrowRight") showItem(at + 1);
  });
  dlg.addEventListener("close", () => {
    $(".media").pause?.();
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    // Back to the cover that opened it
    document.querySelector(`.script[data-slug="${CSS.escape(cur?.slug || "")}"]`)?.focus({ preventScroll: true });
  });
  const fromHash = () => { const s = decodeURIComponent(location.hash.slice(1)); if (bySlug[s]) open(s); };
  addEventListener("hashchange", fromHash);

  window.SCRIPTS = { cover, fit, open, fromHash };
}
