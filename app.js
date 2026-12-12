(function () {
  const data = window.PORTFOLIO_DATA;
  if (!data) return;

  const worksGrid       = document.getElementById('worksGrid');
  const filtersWrap     = document.getElementById('projectFilters');
  const manifestoQuote  = document.getElementById('manifestoQuote');
  const manifestoBody   = document.getElementById('manifestoBody');
  const brandsHeadline  = document.getElementById('brandsHeadline');
  const brandsIntro     = document.getElementById('brandsIntro');
  const brandsPoints    = document.getElementById('brandsPoints');
  const brandsFormats   = document.getElementById('brandsFormats');

  const modal       = document.getElementById('caseModal');
  const modalScroll = document.getElementById('modalScroll');
  const modalStage  = document.getElementById('modalStage');
  const modalExtra  = document.getElementById('modalExtra');
  const modalClose  = document.getElementById('modalClose');
  const modalPrev   = document.getElementById('modalPrev');
  const modalNext   = document.getElementById('modalNext');

  const lightbox        = document.getElementById('lightbox');
  const lightboxImg     = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose   = document.getElementById('lightboxClose');
  const lightboxPrev    = document.getElementById('lightboxPrev');
  const lightboxNext    = document.getElementById('lightboxNext');

  let activeFilter = 'all';
  let currentProjectIndex = 0;
  let lightboxItems = [];
  let lightboxIndex = 0;

  // --------------------------------------------------------------------------
  // 0. RUSSIAN TYPOGRAF (NO HANGING PREPOSITIONS, 1-3 LETTER WORDS, OR ORPHANS)
  // --------------------------------------------------------------------------

  function fixTypography(str) {
    if (!str || typeof str !== 'string') return str;
    let out = str;
    // Bind em-dash to preceding word
    out = out.replace(/ +—/g, '\u00A0—');
    // Bind Russian particles (бы, же, ли) to preceding word
    out = out.replace(/ +(бы|же|ли)(?=[\s.,!?;:»)\u00A0]|$)/gi, '\u00A0$1');
    // Bind ALL words of 1–3 letters to the following word (looped for chains)
    const shortWordRe = /(^|[\s«(„"'\u00A0])([А-Яа-яЁёA-Za-z]{1,3}) +(?=[А-Яа-яЁёA-Za-z0-9«(„"'])/g;
    let prev;
    do {
      prev = out;
      out = out.replace(shortWordRe, '$1$2\u00A0');
    } while (out !== prev);
    // Bind numbers to following noun ("20 лет", "5 полос", "7 кадров")
    out = out.replace(/(^|[\s«(„"'\u00A0])(\d+) +(?=[А-Яа-яЁёA-Za-z])/g, '$1$2\u00A0');
    // Prevent a lonely short orphan word at the very end of a paragraph
    const parts = out.trim().split(/ +/);
    if (parts.length >= 4) {
      out = out.replace(/ +([^\s\u00A0]{1,7}[.!?»)]?)$/, '\u00A0$1');
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // 1. FILL EDITORIAL TEXT SECTIONS FROM DATA.JS
  // --------------------------------------------------------------------------

  document.getElementById('authorRole').textContent = `${data.author.role} · ${data.author.city}`;
  document.getElementById('introLead').textContent  = fixTypography(data.author.introLead);
  document.getElementById('introBio').textContent   = fixTypography(data.author.introBio);

  manifestoQuote.innerHTML = `<span class="quote-mark quote-open">“</span>${fixTypography(data.manifesto.quote)}<span class="quote-mark quote-close">”</span>`;
  manifestoBody.innerHTML = data.manifesto.paragraphs
    .map(item => `
      <div class="manifesto-item">
        <h3>${fixTypography(item.heading)}</h3>
        <p>${fixTypography(item.text)}</p>
      </div>
    `)
    .join('');

  brandsHeadline.textContent = fixTypography(data.forBrands.headline);
  brandsIntro.textContent    = fixTypography(data.forBrands.intro);
  brandsFormats.textContent  = fixTypography(data.forBrands.formatsNote);
  brandsPoints.innerHTML = data.forBrands.points
    .map(pt => `
      <div class="brand-point">
        <h3>${fixTypography(pt.title)}</h3>
        <p>${fixTypography(pt.text)}</p>
      </div>
    `)
    .join('');

  // --------------------------------------------------------------------------
  // 2. FILTERS & TRUE-PROPORTION WORKS GALLERY
  // --------------------------------------------------------------------------

  function getFilteredProjects() {
    if (activeFilter === 'all') return data.projects;
    return data.projects.filter(p => p.category === activeFilter);
  }

  function aspectClass(aspect) {
    if (aspect === '9:16')  return 'ratio-9-16';
    if (aspect === '12:17') return 'ratio-12-17';
    if (aspect === '3:4')   return 'ratio-3-4';
    return 'ratio-16-9';
  }

  function renderFilters() {
    filtersWrap.innerHTML = data.categories
      .map(cat => {
        const activeClass = cat.id === activeFilter ? ' is-active' : '';
        return `
          <button
            type="button"
            class="filter-btn${activeClass}"
            data-filter="${cat.id}"
            role="tab"
            aria-selected="${cat.id === activeFilter}"
          >${cat.label}</button>
        `;
      })
      .join('');
  }

  function buildCardHtml(p) {
    let mediaHtml = '';

    if (p.id === 'menshikov' && p.gallery && p.gallery.length >= 3) {
      mediaHtml = `
        <div class="work-triptych">
          ${p.gallery.slice(0, 3).map(img => `
            <div class="work-triptych-item">
              <img src="${img.src}" alt="${p.title}" loading="lazy" />
            </div>
          `).join('')}
        </div>
      `;
    } else if (p.type === 'video') {
      mediaHtml = `
        <div class="work-media ${aspectClass(p.aspect)}">
          <img class="work-poster" src="${p.poster}" alt="${p.title}" loading="lazy" />
          <video
            class="work-preview-video"
            data-src="${p.video}"
            muted
            loop
            playsinline
            preload="none"
          ></video>
          <span class="work-play-cue">▶ Смотреть</span>
        </div>
      `;
    } else {
      mediaHtml = `
        <div class="work-media ${aspectClass(p.aspect)}">
          <img class="work-poster" src="${p.poster}" alt="${p.title}" loading="lazy" />
        </div>
      `;
    }

    return `
      <button
        type="button"
        class="work-card"
        data-id="${p.id}"
        data-open-project="${p.id}"
      >
        ${mediaHtml}
        <div class="work-info">
          <div class="work-head">
            <h3 class="work-title">${fixTypography(p.title)}</h3>
            <span class="work-sub">${p.subtitle}</span>
          </div>
          <p class="work-desc">${fixTypography(p.shortDesc)}</p>
        </div>
      </button>
    `;
  }

  function renderWorks() {
    const items = getFilteredProjects();
    worksGrid.dataset.filter = activeFilter;

    // Group WYSH (9:16) + TOPTOP (849:1200) in an exact equal-height proportional row
    const hasWysh   = items.some(p => p.id === 'wysh');
    const hasToptop = items.some(p => p.id === 'toptop');

    if (hasWysh && hasToptop) {
      const wysh   = items.find(p => p.id === 'wysh');
      const toptop = items.find(p => p.id === 'toptop');
      const rest   = items.filter(p => p.id !== 'wysh' && p.id !== 'toptop');
      worksGrid.innerHTML =
        `<div class="works-pair-vertical">${buildCardHtml(wysh)}${buildCardHtml(toptop)}</div>` +
        rest.map(buildCardHtml).join('');
    } else {
      worksGrid.innerHTML = items.map(buildCardHtml).join('');
    }

    bindHoverPreviews();
  }

  function bindHoverPreviews() {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!canHover) return;

    worksGrid.querySelectorAll('.work-card').forEach(card => {
      const vid = card.querySelector('.work-preview-video');
      if (!vid) return;

      card.addEventListener('mouseenter', () => {
        if (!vid.src && vid.dataset.src) {
          vid.src = vid.dataset.src;
        }
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => card.classList.add('is-playing'))
            .catch(() => {});
        }
      });

      card.addEventListener('mouseleave', () => {
        card.classList.remove('is-playing');
        vid.pause();
      });
    });
  }

  filtersWrap.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    renderFilters();
    renderWorks();
  });

  // --------------------------------------------------------------------------
  // 3. CASE SCREENING MODAL (GUARANTEED SILENT CLOSE + INGREDIENTS)
  // --------------------------------------------------------------------------

  function stopModalVideo() {
    modalStage.querySelectorAll('video').forEach(v => {
      v.pause();
      v.muted = true;
      v.removeAttribute('autoplay');
      v.removeAttribute('src');
      v.querySelectorAll('source').forEach(s => s.remove());
      v.load();
    });
    modalStage.innerHTML = '';
  }

  function openProjectById(id) {
    const idx = data.projects.findIndex(p => p.id === id);
    if (idx === -1) return;
    currentProjectIndex = idx;
    renderModal(data.projects[idx]);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modalScroll.scrollTop = 0;
  }

  function closeModal() {
    stopModalVideo();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  function renderModal(p) {
    stopModalVideo();

    document.getElementById('modalCategory').textContent = p.categoryLabel;
    document.getElementById('modalStatus').textContent   = fixTypography(p.status);
    document.getElementById('modalTitle').textContent    = fixTypography(p.title);
    document.getElementById('modalSubtitle').textContent = `${p.subtitle} · ${p.year}`;
    document.getElementById('modalConcept').textContent  = fixTypography(p.concept);
    document.getElementById('modalRole').textContent     = fixTypography(p.role);
    document.getElementById('modalValue').textContent    = fixTypography(p.value);

    // 1. Main cinema / gallery stage
    if (p.type === 'video') {
      const orientClass = p.aspect === '9:16' ? 'is-vertical' : 'is-horizontal';
      modalStage.innerHTML = `
        <div class="modal-video-wrap ${orientClass}">
          <video controls playsinline autoplay poster="${p.poster}" src="${p.video}"></video>
        </div>
      `;
    } else if (p.gallery) {
      const spreadsClass = p.id === 'toptop' ? ' is-spreads' : '';
      modalStage.innerHTML = `
        <div class="modal-gallery-stage${spreadsClass}">
          ${p.gallery.map((g, i) => `
            <button type="button" class="gallery-thumb" data-lb-group="gallery" data-lb-index="${i}">
              <img src="${g.src}" alt="${g.caption}" loading="lazy" />
              <span class="gallery-thumb-cap">${fixTypography(g.caption)}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    // 2. Extra blocks: «Из чего собран проект» + product comparison + stills
    let extraHtml = '';

    if (p.ingredients && p.ingredients.length) {
      extraHtml += `
        <div class="extra-section">
          <h3 class="extra-heading">${fixTypography('Из чего собран проект')}</h3>
          <p class="extra-note">${fixTypography('Исходные материалы, кастинг, одежда, продукт и референсы, из которых выстраивался визуальный мир работы.')}</p>
          <div class="ingredients-grid">
            ${p.ingredients.map((item, i) => `
              <figure class="ingredient-card" data-lb-group="ingredients" data-lb-index="${i}">
                <div class="ingredient-frame">
                  <img src="${item.src}" alt="${item.caption}" loading="lazy" />
                </div>
                <figcaption class="ingredient-cap">${fixTypography(item.caption)}</figcaption>
              </figure>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (p.comparison) {
      extraHtml += `
        <div class="extra-section">
          <h3 class="extra-heading">${fixTypography(p.comparison.title)}</h3>
          <div class="comparison-grid">
            <figure class="comparison-card" data-lb-group="comparison" data-lb-index="0">
              <div class="comparison-frame">
                <img src="${p.comparison.leftImg}" alt="${p.comparison.leftLabel}" loading="lazy" />
              </div>
              <figcaption>${p.comparison.leftLabel}</figcaption>
            </figure>
            <figure class="comparison-card" data-lb-group="comparison" data-lb-index="1">
              <div class="comparison-frame">
                <img src="${p.comparison.rightImg}" alt="${p.comparison.rightLabel}" loading="lazy" />
              </div>
              <figcaption>${p.comparison.rightLabel}</figcaption>
            </figure>
          </div>
        </div>
      `;
    }

    if (p.stills && p.stills.length) {
      const vertClass = p.aspect === '9:16' ? ' is-vertical' : '';
      extraHtml += `
        <div class="extra-section">
          <h3 class="extra-heading">${fixTypography('Кадры из ролика')}</h3>
          <div class="stills-grid">
            ${p.stills.map((src, i) => `
              <button type="button" class="still-btn${vertClass}" data-lb-group="stills" data-lb-index="${i}">
                <img src="${src}" alt="${p.title} — кадр ${i + 1}" loading="lazy" />
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    modalExtra.innerHTML = extraHtml;
  }

  // Click delegation
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-open-project]');
    if (trigger) {
      openProjectById(trigger.dataset.openProject);
      return;
    }

    const lbBtn = e.target.closest('[data-lb-group]');
    if (lbBtn) {
      const p = data.projects[currentProjectIndex];
      const group = lbBtn.dataset.lbGroup;
      const idx = Number(lbBtn.dataset.lbIndex) || 0;

      if (group === 'gallery' && p.gallery) {
        openLightbox(p.gallery, idx);
      } else if (group === 'ingredients' && p.ingredients) {
        openLightbox(p.ingredients, idx);
      } else if (group === 'stills' && p.stills) {
        openLightbox(p.stills.map((src, i) => ({ src, caption: `${p.title} · Кадр ${i + 1}` })), idx);
      } else if (group === 'comparison' && p.comparison) {
        openLightbox([
          { src: p.comparison.leftImg,  caption: p.comparison.leftLabel },
          { src: p.comparison.rightImg, caption: p.comparison.rightLabel }
        ], idx);
      }
    }
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });

  modalPrev.addEventListener('click', () => {
    currentProjectIndex = (currentProjectIndex - 1 + data.projects.length) % data.projects.length;
    renderModal(data.projects[currentProjectIndex]);
    modalScroll.scrollTop = 0;
  });

  modalNext.addEventListener('click', () => {
    currentProjectIndex = (currentProjectIndex + 1) % data.projects.length;
    renderModal(data.projects[currentProjectIndex]);
    modalScroll.scrollTop = 0;
  });

  // --------------------------------------------------------------------------
  // 4. FULLSCREEN LIGHTBOX
  // --------------------------------------------------------------------------

  function openLightbox(items, startIndex) {
    lightboxItems = items;
    lightboxIndex = startIndex;
    updateLightbox();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function updateLightbox() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;
    lightboxImg.src = item.src;
    lightboxImg.alt = item.caption || '';
    lightboxCaption.textContent = item.caption || '';
    const multi = lightboxItems.length > 1;
    lightboxPrev.style.display = multi ? 'flex' : 'none';
    lightboxNext.style.display = multi ? 'flex' : 'none';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });
  lightboxPrev.addEventListener('click', () => {
    lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
    updateLightbox();
  });
  lightboxNext.addEventListener('click', () => {
    lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
    updateLightbox();
  });

  document.addEventListener('keydown', e => {
    if (lightbox.classList.contains('is-open')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft')  { lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length; updateLightbox(); }
      if (e.key === 'ArrowRight') { lightboxIndex = (lightboxIndex + 1) % lightboxItems.length; updateLightbox(); }
      return;
    }
    if (modal.classList.contains('is-open') && e.key === 'Escape') {
      closeModal();
    }
  });

  // --------------------------------------------------------------------------
  // 5. COPY EMAIL
  // --------------------------------------------------------------------------

  const copyBtn = document.getElementById('copyEmailBtn');
  const copyTxt = document.getElementById('copyEmailText');
  if (copyBtn && copyTxt) {
    copyBtn.addEventListener('click', () => {
      const email = copyBtn.dataset.email;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(() => {
          copyTxt.textContent = 'Скопировано ✓';
          setTimeout(() => { copyTxt.textContent = 'Скопировать адрес'; }, 2200);
        }).catch(() => {
          window.location.href = `mailto:${email}`;
        });
      } else {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  renderFilters();
  renderWorks();
})();
