// The cursor as a registration crosshair: thin red guides across the page,
// a target ring, and a coordinate readout. Anything marked data-target gets
// red corner brackets snapped around it while pointed at, like a box drawn
// round a surface when mapping a projector. On touch screens a tap flashes
// the crosshair and brackets where the finger lands.
// Also here: the SVG filters behind .rough / .rough-s, scuff() for the
// per-element texture offsets, and the theme switch.
{
  const xh = document.createElement("div");
  xh.className = "xh";
  xh.setAttribute("aria-hidden", "true");
  xh.innerHTML = `<div class="h"></div><div class="v"></div><div class="c"></div><div class="lbl"></div>`;
  const mark = document.createElement("div");
  mark.className = "mark";
  mark.setAttribute("aria-hidden", "true");
  mark.innerHTML = "<i></i><i></i><i></i><i></i>";
  document.body.append(xh, mark);

  // Ragged ink edges for .rough type
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="rough-s" x="-5%" y="-10%" width="110%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="rough-nav" x="-5%" y="-15%" width="110%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="11" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.9" xChannelSelector="R" yChannelSelector="G"/>
    </filter></svg>`);
  // Give every distressed element its own patch of the texture, so no two wear the same way.
  window.scuff = (root = document) => root.querySelectorAll(".worn, .worn-light, .tex").forEach(el => {
    el.style.setProperty("--wx", -Math.random() * 900 + "px");
    el.style.setProperty("--wy", -Math.random() * 900 + "px");
  });
  scuff();
  const [h, v, c, lbl] = xh.children;
  const pad = n => String(Math.round(n)).padStart(4, "0");

  let x = 0, y = 0, raf = 0, target = null;
  function draw() {
    raf = 0;
    h.style.top = y + "px"; v.style.left = x + "px";
    c.style.left = x + "px"; c.style.top = y + "px";
    lbl.textContent = `X ${pad(x)}  Y ${pad(y)}`;
    const right = x > innerWidth - 150;
    lbl.style.left = (right ? x - 14 - lbl.offsetWidth : x + 16) + "px";
    lbl.style.top = (y > 30 ? y - 22 : y + 16) + "px";
    if (target) {
      const r = target.getBoundingClientRect(), g = 6;
      Object.assign(mark.style, { left: r.left - g + "px", top: r.top - g + "px", width: r.width + g * 2 + "px", height: r.height + g * 2 + "px" });
    }
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function aim(el) {
    target = el;
    mark.classList.toggle("on", !!el);
    queue();
  }
  const hide = () => { xh.classList.remove("on"); aim(null); };

  addEventListener("pointermove", e => {
    x = e.clientX; y = e.clientY;
    if (e.pointerType === "mouse") xh.classList.add("on");
    aim(e.target.closest?.("[data-target]") || null);
  }, { passive: true });
  // Hide when the mouse leaves the window (no element to go to) or the window loses focus.
  document.addEventListener("mouseout", e => { if (!e.relatedTarget) hide(); });
  addEventListener("blur", hide);
  addEventListener("scroll", () => target && queue(), { passive: true });

  let t;
  addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    x = e.clientX; y = e.clientY;
    xh.classList.add("on");
    aim(e.target.closest?.("[data-target]") || null);
    clearTimeout(t);
    t = setTimeout(hide, 700);
  }, { passive: true });

  // Theme switch: on = dark. Remembers the choice where it can.
  const root = document.documentElement, sw = document.querySelector(".theme");
  const dark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const label = () => sw?.setAttribute("aria-checked", dark());
  label();
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", label);
  sw?.addEventListener("click", () => {
    root.dataset.theme = dark() ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    label();
  });
}
