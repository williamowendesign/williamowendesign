document.addEventListener('DOMContentLoaded', () => {
  const panel   = document.querySelector('.project-panel');
  const cards   = document.querySelectorAll('.project-card');
  if (!panel || !cards.length) return;

  let activeCard = null;
  let activeSlideshow = null;

  // ── OPEN PANEL ON CLICK ──
  cards.forEach(card => {
    card.addEventListener('click', () => openPanel(card));
  });

  function openPanel(card) {
    if (activeCard === card) return;
    activeCard = card;

    cards.forEach(c => c.classList.toggle('active', c === card));
    populatePanel(card);

    panel.classList.add('visible');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('panel-open');
  }

  function closePanel() {
    if (activeSlideshow) { activeSlideshow.stop(); activeSlideshow = null; }
    panel.querySelectorAll('video').forEach(v => v.pause());
    panel.classList.remove('visible');
    panel.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('panel-open');
    cards.forEach(c => c.classList.remove('active'));
    activeCard = null;
  }

  // close button
  panel.querySelector('.panel-close')?.addEventListener('click', closePanel);

  // backdrop click to close (any click on the panel's background, not its inner content)
  panel.querySelector('.panel-backdrop')?.addEventListener('click', closePanel);

  // ESC key to close
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panel.classList.contains('visible')) closePanel();
  });

  // ── POPULATE PANEL ──
  function populatePanel(card) {
    const data = card.dataset;

    document.querySelector('.panel-title').textContent          = data.title       || '';
    document.querySelector('[data-panel-type]').textContent     = data.type        || '—';
    document.querySelector('[data-panel-year]').textContent     = data.year        || '—';
    document.querySelector('[data-panel-role]').textContent     = data.role        || '—';
    document.querySelector('[data-panel-venue]').textContent    = data.venue       || '—';
    document.querySelector('.panel-description').textContent    = data.description || '';
    document.querySelector('.panel-credits').innerHTML          = data.credits     || '';

    const mediaEl = document.querySelector('.panel-media');
    mediaEl.innerHTML = '';
    if (activeSlideshow) { activeSlideshow.stop(); activeSlideshow = null; }
    mediaEl.classList.remove('slideshow');

    // data-video may be a single path, or comma-separated list of paths for a montage.
    const videoList = (data.video || '').split(',').map(s => s.trim()).filter(Boolean);

    if (videoList.length > 1) {
      mediaEl.classList.add('slideshow');
      videoList.forEach(src => {
        const v = document.createElement('video');
        v.src = src;
        v.muted = true;
        v.playsInline = true;
        v.loop = false;
        mediaEl.appendChild(v);
      });
      if (window.initSlideshow) {
        activeSlideshow = window.initSlideshow(mediaEl, { maxVideoMs: Infinity, imageMs: 3500 });
      }
    } else if (videoList.length === 1) {
      const v = document.createElement('video');
      v.src = videoList[0];
      v.controls = true;
      v.autoplay = true;
      v.muted = true;
      v.playsInline = true;
      mediaEl.appendChild(v);
    } else if (data.image) {
      const img = document.createElement('img');
      img.src   = data.image;
      img.alt   = data.title || '';
      mediaEl.appendChild(img);
    } else {
      mediaEl.innerHTML = `<div class="panel-media-placeholder">▷<br>media coming soon</div>`;
    }
  }
});
