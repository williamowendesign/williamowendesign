// The board on the home page: pins up the notes in js/notes-data.js.
{
  const board = document.querySelector(".board");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // The same drawings as on the Contact page
  const icons = {
    email: `<rect x="4" y="9" width="40" height="30" rx="3"/><path d="M6 12l18 15 18-15"/>`,
    instagram: `<rect x="5" y="5" width="38" height="38" rx="11"/><circle cx="24" cy="24" r="9"/><circle class="dot" cx="35" cy="13" r="1.6"/>`,
  };
  // Stuck up by hand: each note has its own lean and nudge, plus a little chance on every visit.
  const jig = (base, n) => (base + (Math.random() * 2 - 1) * n).toFixed(1);
  const lay = [[-1.2, 0, 0], [1.6, 0, 2], [-5, 0, -4], [4, 0, 5]]; // lean in degrees, then px across and down
  const d = new Date(), today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  const live = NOTES.filter(n => !n.until || today <= n.until);
  if (!live.length) board.remove();
  board.style.setProperty("--r", jig(-.7, .2) + "deg");
  const strip = (at, r, w) => `<i class="bit" style="--tl:${jig(at, 5)}%;--tr:${jig(r, 4)}deg;--tw:${jig(w, 6)}px" aria-hidden="true"></i>`;
  board.innerHTML = `<ul>${live.map((n, i) => {
    const [r, x, y] = lay[i % lay.length], kind = n.main ? "main" : n.head ? "big" : "small";
    const out = /^https?:/.test(n.url) ? ` target="_blank" rel="noopener"` : "";
    const a = (inside, more = "") => `<a class="note tex" href="${esc(n.url)}"${out}${more} data-target>${inside}</a>`;
    return `<li class="${kind}" style="--r:${jig(r, kind === "small" ? 1.6 : .5)}deg;--x:${jig(x, 3)}px;--y:${jig(y, 2)}px">` + (
      n.main ? a(`<b class="worn-light rough">${esc(n.main)}</b>`) + strip(7, -24, 84) + strip(94, 18, 78)
      : n.head ? a(`<b class="worn-light rough-s">${esc(n.head)}</b><span class="what">${esc(n.text)}</span>${n.link ? `<span class="to">${esc(n.link)}</span>` : ""}`) + strip(46, 4, 66)
      : a(`<svg viewBox="0 0 48 48" aria-hidden="true">${icons[n.icon] || ""}</svg>`, ` aria-label="${esc(n.label)}"`) + strip(50, i % 2 ? 8 : -7, 42)) + `</li>`;
  }).join("")}</ul>`;
  scuff(board.parentElement);
}
