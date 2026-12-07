(() => {
  const firstImage = 13;
  const imageCount = 20;
  const imageModules = import.meta.glob('./assets/carousel/*.webp', {
    eager: true,
    query: '?url',
    import: 'default'
  });
  const imageSources = Object.keys(imageModules).sort().map(path => imageModules[path]);
  const baseSlideWidth = 400;
  const baseGap = 40;
  let slideWidth = baseSlideWidth;
  let slideHeight = 500;
  let gap = baseGap;
  let step = slideWidth + gap;
  let span = imageCount * step;
  const minScale = 0.1;
  const maxScale = 2.5;
  const dim = 0.85;
  const wheelMultiplier = 1;
  const dragMultiplier = 1.5;
  const ease = 0.02;
  const stage = document.getElementById('carousel-stage');
  const track = document.getElementById('carousel-track');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = Array.from({ length: imageCount }, (_, index) => {
    const imageNumber = firstImage + index;
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.setAttribute('role', 'listitem');
    slide.setAttribute('aria-label', `Imagem ${imageNumber}`);

    const image = document.createElement('img');
    image.src = imageSources[index];
    image.alt = `Imagem ${imageNumber} da coleção`;
    image.draggable = false;
    image.loading = index === 0 ? 'eager' : 'lazy';
    image.decoding = 'async';
    slide.append(image);
    track.append(slide);
    return slide;
  });

  let viewportWidth = 0;
  let target = 0;
  let current = 0;
  let lastFrame = 0;
  let pointerId = null;
  let lastPointerX = 0;
  let animationFrame = 0;
  let stageVisible = true;
  let pageVisible = document.visibilityState !== 'hidden';

  function wake() {
    if (animationFrame || !viewportWidth || !stageVisible || !pageVisible) return;
    lastFrame = 0;
    animationFrame = requestAnimationFrame(draw);
  }

  function measure() {
    viewportWidth = stage.clientWidth;
    if (viewportWidth <= 0) return;

    const nextWidth = Math.min(baseSlideWidth, viewportWidth * 0.9);
    const nextGap = Math.min(baseGap, nextWidth * 0.1);
    const nextStep = nextWidth + nextGap;

    if (nextStep !== step) {
      const ratio = nextStep / step;
      current *= ratio;
      target *= ratio;
      slideWidth = nextWidth;
      slideHeight = slideWidth * 1.25;
      gap = nextGap;
      step = nextStep;
      span = imageCount * step;
      slides.forEach(slide => {
        slide.style.width = `${slideWidth}px`;
        slide.style.height = `${slideHeight}px`;
      });
    }

    stage.classList.add('is-ready');
  }

  function wrap(value, length) {
    return ((value % length) + length) % length;
  }

  function draw(now) {
    animationFrame = 0;
    if (!viewportWidth || !stageVisible || !pageVisible) return;

    const delta = lastFrame
      ? Math.min((now - lastFrame) / 1000, 0.1)
      : 1 / 60;
    lastFrame = now;

    if (current > span || current < -span) {
      const shift = Math.trunc(current / span) * span;
      current -= shift;
      target -= shift;
    }

    if (reduceMotion) {
      current = target;
    } else {
      const factor = 1 - Math.pow(1 - ease, delta * 60);
      current += (target - current) * factor;
    }

    const padding = (viewportWidth - slideWidth) / 2;
    const halfWidth = viewportWidth / 2;

    slides.forEach((slide, index) => {
      const raw = index * step - current + padding;
      const x = wrap(raw + step, span) - step;
      const distance = x + slideWidth / 2 - halfWidth;
      let scale;
      let push = 0;

      if (distance > 0) {
        scale = Math.min(maxScale, 1 + distance / viewportWidth);
        push = (scale - 1) * slideWidth * 0.75;
      } else {
        scale = Math.max(minScale, 1 + distance / viewportWidth);
      }

      slide.style.transform = `translate3d(${x + push}px, -50%, 0) scale(${scale})`;

      if (scale < 1) {
        const progress = (1 - scale) / (1 - minScale);
        slide.style.filter = `brightness(${1 - progress * dim})`;
      } else {
        slide.style.filter = 'none';
      }
    });

    if (!reduceMotion && Math.abs(target - current) > 0.01) {
      animationFrame = requestAnimationFrame(draw);
    }
  }

  stage.addEventListener('wheel', event => {
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      ? event.deltaX
      : event.deltaY;
    target += delta * wheelMultiplier;
    wake();
  }, { passive: false });

  stage.addEventListener('pointerdown', event => {
    if (pointerId !== null || event.button !== 0) return;
    pointerId = event.pointerId;
    lastPointerX = event.clientX;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
  });

  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    const delta = event.clientX - lastPointerX;
    lastPointerX = event.clientX;
    target -= delta * dragMultiplier;
    wake();
  });

  function finishDrag(event) {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    stage.classList.remove('is-dragging');
    if (stage.hasPointerCapture(event.pointerId)) {
      stage.releasePointerCapture(event.pointerId);
    }
  }

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      target += step;
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      target -= step;
    }
    wake();
  });

  new ResizeObserver(() => {
    measure();
    wake();
  }).observe(stage);
  new IntersectionObserver(entries => {
    stageVisible = entries.some(entry => entry.isIntersecting);
    wake();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    pageVisible = document.visibilityState !== 'hidden';
    wake();
  });
  measure();
  document.getElementById('year').textContent = new Date().getFullYear();
  wake();
})();
