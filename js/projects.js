// The Projects shelf: every script, newest first (js/projects-data.js is already
// sorted), filling shelf after shelf. Rows are rebuilt when the page width changes.
{
  const shelves = document.querySelector(".shelves");
  let cols = 0;
  function layout() {
    const w = shelves.clientWidth - 20;
    const n = Math.max(2, Math.min(6, Math.floor((w + 24) / (w < 600 ? 150 : 200))));
    if (n === cols) return;
    cols = n;
    let html = "";
    for (let r = 0; r < PROJECTS.length; r += n) {
      html += `<div class="row" style="--cols:${n}">${PROJECTS.slice(r, r + n).map((p, k) => SCRIPTS.cover(p, r + k)).join("")}</div><div class="plank tex"></div>`;
    }
    shelves.innerHTML = html;
    scuff(shelves);
  }
  layout();
  SCRIPTS.fit(shelves);
  document.fonts?.ready.then(() => SCRIPTS.fit(shelves));
  new ResizeObserver(() => { layout(); SCRIPTS.fit(shelves); }).observe(shelves);
  SCRIPTS.fromHash();
}
