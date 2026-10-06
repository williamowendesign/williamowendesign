// Reusable slideshow: cycles a container's children with cross-fade.
// Videos play their natural duration (capped at the maxVideoMs option, default 5s for thumbs);
// images show for the imageMs option (default 3s).

(function () {
  function initSlideshow(container, opts = {}) {
    const slides = Array.from(container.children);
    if (slides.length < 2) {
      // ensure a single slide still displays normally
      if (slides[0]) {
        slides[0].style.width = '100%';
        slides[0].style.height = '100%';
        slides[0].style.objectFit = 'cover';
      }
      return;
    }

    const maxVideoMs = opts.maxVideoMs ?? 5000;
    const imageMs    = opts.imageMs    ?? 3000;

    container.style.position = 'relative';

    let current = 0;

    slides.forEach((s, i) => {
      s.style.position   = 'absolute';
      s.style.inset      = '0';
      s.style.width      = '100%';
      s.style.height     = '100%';
      s.style.objectFit  = 'cover';
      s.style.opacity    = i === 0 ? '1' : '0';
      s.style.transition = 'opacity 0.6s ease';
    });

    function getDuration(slide) {
      if (slide.tagName === 'VIDEO') {
        return new Promise(resolve => {
          const finish = () => {
            // Prefer the clip's own length; fall back to 10s if metadata is missing.
            const dur = slide.duration > 0 ? slide.duration * 1000 : 10000;
            resolve(Math.min(dur, maxVideoMs));
          };
          if (slide.readyState >= 1) finish();
          else slide.addEventListener('loadedmetadata', finish, { once: true });
        });
      }
      return Promise.resolve(imageMs);
    }

    let stopped = false;
    async function advance() {
      if (stopped) return;
      const next = (current + 1) % slides.length;

      if (slides[next].tagName === 'VIDEO') {
        slides[next].currentTime = 0;
        slides[next].play().catch(() => {});
      }

      const holdMs = await getDuration(slides[current]);
      await new Promise(r => setTimeout(r, holdMs));
      if (stopped) return;

      slides[next].style.opacity = '1';
      slides[current].style.opacity = '0';
      current = next;

      advance();
    }

    if (slides[0].tagName === 'VIDEO') {
      slides[0].play().catch(() => {});
    }

    advance();

    // return a stop handle so callers can tear it down (used when panel closes)
    return { stop() { stopped = true; slides.forEach(s => { if (s.tagName === 'VIDEO') s.pause(); }); } };
  }

  // Expose for other scripts
  window.initSlideshow = initSlideshow;

  // Auto-init thumbnails on page load
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.project-card-thumb.slideshow').forEach(thumb => initSlideshow(thumb));
  });
})();
