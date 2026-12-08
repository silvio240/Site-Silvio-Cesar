(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  document.getElementById('year').textContent = new Date().getFullYear();
  requestAnimationFrame(() => document.body.classList.add('loaded'));

  /* troca de retratos com dissolução em pixels */
  const portrait = $('.hero-photo img');
  const pixelCanvas = $('.hero-photo-pixels');
  if (portrait && pixelCanvas) {
    const portraitSources = [
      new URL('./assets/portraits/portrait-1.webp', import.meta.url).href,
      new URL('./assets/portraits/portrait-2.webp', import.meta.url).href,
      new URL('./assets/portraits/portrait-3.webp', import.meta.url).href,
      new URL('./assets/portraits/portrait-4.webp', import.meta.url).href,
      new URL('./assets/portraits/portrait-5.webp', import.meta.url).href
    ];
    const portraits = [portrait];
    const context = pixelCanvas.getContext('2d');

    if (!context) {
      console.error('Não foi possível iniciar a animação em pixels da foto.');
    } else {
      let currentIndex = 0;
      let isTransitioning = false;
      const transitionDuration = 1700;
      const tileSize = 22;
      const loadPortrait = index => {
        if (portraits[index]) return portraits[index];
        const image = new Image();
        image.decoding = 'async';
        image.addEventListener('error', () => {
          console.error(`Não foi possível carregar a foto: ${portraitSources[index]}`);
        });
        image.src = portraitSources[index];
        portraits[index] = image;
        return image;
      };

      const fitImage = (image, width, height) => {
        const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
        const drawWidth = image.naturalWidth * scale;
        const drawHeight = image.naturalHeight * scale;
        return {
          x: (width - drawWidth) / 2,
          y: (height - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight
        };
      };

      const drawTile = (image, fit, tile, alpha, scale) => {
        const x = Math.max(tile.x, fit.x);
        const y = Math.max(tile.y, fit.y);
        const right = Math.min(tile.x + tile.width, fit.x + fit.width);
        const bottom = Math.min(tile.y + tile.height, fit.y + fit.height);
        const width = right - x;
        const height = bottom - y;
        if (width <= 0 || height <= 0 || alpha <= 0 || scale <= 0) return;

        const sourceX = (x - fit.x) * image.naturalWidth / fit.width;
        const sourceY = (y - fit.y) * image.naturalHeight / fit.height;
        const sourceWidth = width * image.naturalWidth / fit.width;
        const sourceHeight = height * image.naturalHeight / fit.height;
        const drawWidth = width * scale;
        const drawHeight = height * scale;
        context.globalAlpha = alpha;
        context.drawImage(
          image,
          sourceX, sourceY, sourceWidth, sourceHeight,
          x + (width - drawWidth) / 2,
          y + (height - drawHeight) / 2,
          drawWidth, drawHeight
        );
      };

      const transitionTo = (nextImage, nextIndex) => {
        const bounds = pixelCanvas.getBoundingClientRect();
        const width = bounds.width;
        const height = bounds.height;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        pixelCanvas.width = Math.round(width * pixelRatio);
        pixelCanvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        const currentImage = portraits[currentIndex];
        const currentFit = fitImage(currentImage, width, height);
        const nextFit = fitImage(nextImage, width, height);
        const tiles = [];
        for (let y = 0; y < height; y += tileSize) {
          for (let x = 0; x < width; x += tileSize) {
            tiles.push({
              x,
              y,
              width: Math.min(tileSize, width - x),
              height: Math.min(tileSize, height - y)
            });
          }
        }
        for (let i = tiles.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
        }
        tiles.forEach((tile, index) => {
          tile.order = index / tiles.length;
          tile.finished = false;
        });

        context.clearRect(0, 0, width, height);
        context.drawImage(
          currentImage,
          currentFit.x, currentFit.y, currentFit.width, currentFit.height
        );
        $('.hero-photo').classList.add('is-pixel-transitioning');
        isTransitioning = true;
        const startedAt = performance.now();

        const animate = now => {
          const progress = Math.min((now - startedAt) / transitionDuration, 1);
          tiles.forEach(tile => {
            const localProgress = Math.max(
              0,
              Math.min(1, (progress - tile.order * 0.82) / 0.18)
            );
            if (localProgress === 0 || tile.finished) return;

            context.clearRect(tile.x, tile.y, tile.width, tile.height);
            const oldProgress = Math.min(localProgress / 0.46, 1);
            const newProgress = Math.max(0, Math.min((localProgress - 0.54) / 0.46, 1));
            drawTile(currentImage, currentFit, tile, 1 - oldProgress, 1 - oldProgress * 0.55);
            drawTile(nextImage, nextFit, tile, newProgress, 0.25 + newProgress * 0.75);
            if (localProgress === 1) tile.finished = true;
          });
          context.globalAlpha = 1;

          if (progress < 1) {
            requestAnimationFrame(animate);
            return;
          }

          portrait.src = portraitSources[nextIndex];
          currentIndex = nextIndex;
          loadPortrait((currentIndex + 1) % portraitSources.length);
          isTransitioning = false;
          $('.hero-photo').classList.remove('is-pixel-transitioning');
          context.clearRect(0, 0, width, height);
        };

        requestAnimationFrame(animate);
      };

      window.setTimeout(() => loadPortrait(1), 1200);
      window.setInterval(() => {
        if (document.hidden || isTransitioning) return;
        const nextIndex = (currentIndex + 1) % portraits.length;
        const nextImage = loadPortrait(nextIndex);
        if (!nextImage.complete || !nextImage.naturalWidth) return;

        if (reduce) {
          portrait.src = portraitSources[nextIndex];
          currentIndex = nextIndex;
          loadPortrait((currentIndex + 1) % portraitSources.length);
          return;
        }
        transitionTo(nextImage, nextIndex);
      }, 5000);
    }
  }

  /* menu mobile */
  const toggle = $('.nav-toggle'), menu = $('#menu'), menuHeader = $('#nav');
  const menuBackdrop = $('#menu-backdrop'), menuLinks = $$('#menu a');
  const pageMain = $('#main'), pageFooter = $('footer');
  const menuBreakpoint = matchMedia('(max-width: 900px)');
  const setMenuOpen = (open, restoreFocus = true) => {
    menu.classList.toggle('open', open);
    menuHeader.classList.toggle('menu-open', open);
    menuBackdrop.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
    $('.nav-toggle-label', toggle).textContent = open ? 'Fechar' : 'Menu';
    pageMain.inert = open;
    pageFooter.inert = open;

    if (open) {
      menuHeader.classList.remove('hide');
      menuLinks[0].focus({ preventScroll: true });
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };
  toggle.addEventListener('click', () => setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menuBackdrop.addEventListener('click', () => setMenuOpen(false));
  menuLinks.forEach(link => link.addEventListener('click', () => setMenuOpen(false, false)));
  menuHeader.querySelector('.brand').addEventListener('click', () => {
    if (menu.classList.contains('open')) setMenuOpen(false, false);
  });
  document.addEventListener('keydown', event => {
    if (!menu.classList.contains('open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = [menuHeader.querySelector('.brand'), toggle, ...menuLinks];
    if (event.shiftKey && document.activeElement === focusable[0]) {
      event.preventDefault();
      focusable[focusable.length - 1].focus();
    } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
      event.preventDefault();
      focusable[0].focus();
    }
  });
  menuBreakpoint.addEventListener('change', event => {
    if (!event.matches && menu.classList.contains('open')) setMenuOpen(false, false);
  });

  /* nav esconde ao rolar para baixo */
  const nav = $('#nav'); let lastY = 0;

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15 });
  $$('.reveal').forEach(el => io.observe(el));

  /* texto palavra por palavra */
  $$('.words').forEach(el => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t.trim()) return frag.append(t);
          const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(el);
  });
  const words = $$('.words .w');

  /* sticky cards */
  const cards = $$('.card');
  const photo = $('[data-parallax]');

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    nav.classList.toggle('hide', y > lastY && y > 200);
    lastY = y;
    if (reduce) return;
    words.forEach(w => w.classList.toggle('on', w.getBoundingClientRect().top < vh * .8));
    cards.forEach((c, i) => {
      const next = cards[i + 1]; if (!next) return;
      const p = Math.min(Math.max(1 - next.getBoundingClientRect().top / vh, 0), 1);
      c.style.transform = `scale(${1 - p * .06})`;
      c.style.filter = `brightness(${1 - p * .25})`;
    });
    if (photo) photo.querySelector('img').style.transform = `scale(1.1) translateY(${y * +photo.dataset.parallax}px)`;
  };
  let ticking = false;
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
  }, { passive: true });
  onScroll();

  if (reduce) return;

  /* luz do cursor */
  const light = $('.cursor-light');
  addEventListener('pointermove', e => {
    light.style.transform = `translate(${e.clientX - 210}px, ${e.clientY - 210}px)`;
  }, { passive: true });

  /* botão magnético */
  $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
    });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });

  /* grid interativo em canvas */
  const cv = $('#grid'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  let W, H, gap = 34, mx = -999, my = -999, visible = false;
  const size = () => {
    const d = Math.min(devicePixelRatio, 2);
    W = cv.offsetWidth; H = cv.offsetHeight;
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  new ResizeObserver(size).observe(cv); size();
  cv.parentElement.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
  });
  cv.parentElement.addEventListener('pointerleave', () => { mx = my = -999; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) draw(); }).observe(cv);

  function draw(t = 0) {
    if (!visible) return;
    ctx.clearRect(0, 0, W, H);
    for (let x = gap / 2; x < W; x += gap) for (let y = gap / 2; y < H; y += gap) {
      const d = Math.hypot(x - mx, y - my), f = Math.max(0, 1 - d / 180);
      const wave = Math.sin(t / 900 + x * .02 + y * .015) * .5 + .5;
      ctx.globalAlpha = .12 + wave * .1 + f * .8;
      ctx.fillStyle = f > .05 ? accent : '#ffffff';
      const s = 1.5 + f * 4;
      ctx.fillRect(x - s / 2 + (x - mx) * f * .15, y - s / 2 + (y - my) * f * .15, s, s);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }
})();
