// Partnerships: the scripts each partner produced (the spreadsheet's Produced by),
// as small covers that open the same spread as the Projects page; and a simple
// viewer for the partner photos.
{
  for (const box of document.querySelectorAll(".produced")) {
    const list = PROJECTS.filter(p => p.produced === box.dataset.produced);
    if (!list.length) { box.remove(); continue; }
    // As many covers to a shelf as fit at 118px or wider; any left over get a shelf of their own.
    let cols = 0;
    const layout = () => {
      const row = box.querySelector(".row"), gap = row ? parseFloat(getComputedStyle(row).columnGap) || 0 : 28;
      const n = Math.max(2, Math.min(list.length, Math.floor((box.clientWidth - 10 + gap) / (118 + gap))));
      if (n !== cols) {
        cols = n;
        let html = "";
        for (let r = 0; r < list.length; r += n) {
          html += `<div class="row" style="--cols:${n}">${list.slice(r, r + n).map((p, k) => SCRIPTS.cover(p, r + k)).join("")}</div><div class="plank tex"></div>`;
        }
        box.innerHTML = html;
        scuff(box);
      }
      SCRIPTS.fit(box);
    };
    layout();
    new ResizeObserver(layout).observe(box);
  }
  document.fonts?.ready.then(() => SCRIPTS.fit());
  SCRIPTS.fromHash();

  const dlg = document.querySelector("dialog.viewer"), img = dlg.querySelector("img");
  let set = [], at = 0, from = null;
  const show = i => {
    at = (i + set.length) % set.length;
    img.src = set[at].querySelector("img").src;
    img.alt = set[at].getAttribute("aria-label");
  };
  for (const b of document.querySelectorAll(".photos .ph")) {
    b.addEventListener("click", () => {
      set = [...b.parentElement.querySelectorAll(".ph")];
      from = b;
      show(set.indexOf(b));
      dlg.showModal();
    });
  }
  dlg.querySelector(".prev").addEventListener("click", () => show(at - 1));
  dlg.querySelector(".next").addEventListener("click", () => show(at + 1));
  dlg.querySelector(".close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });
  dlg.addEventListener("close", () => from?.focus({ preventScroll: true }));
}
