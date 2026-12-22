// The name on the home page. Each letter is a box masked to its outline in
// Archivo (js/glyphs.js), roughened inside the mask with its own seed, over
// the highlight reel (assets/home/reel.mp4, made by tools/encode_reel.py).
// Every letter plays the same reel from its own start point, in red duotone,
// and only while it is revealed: hover on desktop, tap on touch screens.
{
  const lines = ["WILLIAM", "OWEN"];
  const top = 700, bottom = -16; // vertical extent in font units, overshoot included
  const h1 = document.querySelector(".name");
  const rough = (id, seed) =>
    `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="3" seed="${seed}"/>` +
    `<feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  let n = 0;
  h1.innerHTML = `<span class="vh">William Owen</span>` + lines.map(word => `<span class="line" aria-hidden="true">${[...word].map(ch => {
    const g = GLYPHS[ch], seed = n * 7 + 3, id = "e" + n++;
    const box = `${-20} ${-top - 20} ${g.w + 40} ${top - bottom + 40}`;
    // The letter's outline, roughened inside the mask itself, so the edges look worn
    // while the video inside is untouched.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${rough("r", seed)}` +
      `<path filter="url(#r)" transform="scale(1,-1)" d="${g.d}"/></svg>`;
    return `<span class="lt" data-target style="width:${(g.w + 40) / 1000}em;--m:url('data:image/svg+xml,${encodeURIComponent(svg)}')">` +
      `<video src="assets/home/reel.mp4" muted loop playsinline preload="metadata"></video><i></i>` +
      // The same roughened outline (same filter and seed as the mask), stroked red;
      // the mask trims its outer half so it sits on the inside edge.
      `<svg class="edge" viewBox="${box}" preserveAspectRatio="none" aria-hidden="true">${rough(id, seed)}` +
      `<path filter="url(#${id})" transform="scale(1,-1)" d="${g.d}" vector-effect="non-scaling-stroke"/></svg></span>`;
  }).join("")}</span>`).join("");
  scuff(h1);

  // Start points spread evenly through the reel, then shuffled so neighbouring letters
  // aren't a second apart, plus a little jitter. Each letter loops from there.
  const vids = [...h1.querySelectorAll("video")];
  const starts = vids.map((_, i) => i / vids.length);
  for (let i = starts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [starts[i], starts[j]] = [starts[j], starts[i]];
  }
  vids.forEach((v, i) => {
    const seek = () => { v.currentTime = (starts[i] + Math.random() * .5 / vids.length) * v.duration; };
    if (v.readyState >= 1) seek(); else v.addEventListener("loadedmetadata", seek, { once: true });
  });

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const show = (el, on) => {
    const v = el.querySelector("video");
    el.classList.toggle("on", on);
    // With reduced motion the letter shows a still frame of the reel instead of playing it.
    if (on && !still.matches) v.play().catch(() => {});
    else setTimeout(() => { if (!el.classList.contains("on")) v.pause(); }, 400);
  };
  for (const el of h1.querySelectorAll(".lt")) {
    el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") show(el, true); });
    el.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") show(el, false); });
    // Touch: a tap reveals the letter; tapping another letter moves the reveal.
    el.addEventListener("pointerup", e => {
      if (e.pointerType === "mouse") return;
      const was = el.classList.contains("on");
      h1.querySelectorAll(".lt.on").forEach(o => show(o, false));
      if (!was) show(el, true);
    });
  }
}
