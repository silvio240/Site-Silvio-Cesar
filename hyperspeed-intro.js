(() => {
  const intro = document.getElementById('hyperspeed-intro');
  const canvas = document.getElementById('hyperspeed-canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!intro || !canvas || reduce) {
    intro?.remove();
    return;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    console.error('Hyperspeed intro could not create a 2D canvas context.');
    intro.remove();
    return;
  }

  const duration = 1400;
  const accent = '#0da80a';
  const streaks = Array.from({ length: 100 }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
    depth: Math.random() * 0.92 + 0.08,
    speed: Math.random() * 0.012 + 0.006,
    length: Math.random() * 0.025 + 0.012
  }));
  let width = 0;
  let height = 0;
  let frame = 0;
  let startTime = 0;
  let lastTime = 0;

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const finish = () => {
    cancelAnimationFrame(frame);
    removeEventListener('resize', resize);
    intro.classList.add('is-finished');
    setTimeout(() => intro.remove(), 400);
  };

  const project = (x, y, depth, scale, centerX, centerY) => ({
    x: centerX + x * scale / depth,
    y: centerY + y * scale / depth
  });

  const draw = time => {
    if (!startTime) startTime = time;
    const elapsed = time - startTime;
    const delta = Math.min((time - lastTime) / 16.67 || 1, 2.5);
    lastTime = time;

    ctx.fillStyle = '#08080a';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    const centerX = width / 2;
    const centerY = height * 0.48;
    const scale = Math.min(width, height) * 0.48;
    const boost = 1 + Math.min(elapsed / duration, 1) * 2;

    for (const streak of streaks) {
      streak.depth -= streak.speed * delta * boost;
      if (streak.depth <= 0.045) {
        streak.x = Math.random() * 2 - 1;
        streak.y = Math.random() * 2 - 1;
        streak.depth = 1;
        streak.speed = Math.random() * 0.012 + 0.006;
        streak.length = Math.random() * 0.025 + 0.012;
      }

      const head = project(streak.x, streak.y, streak.depth, scale, centerX, centerY);
      const tail = project(streak.x, streak.y, Math.min(streak.depth + streak.length, 1), scale, centerX, centerY);
      const intensity = Math.min(1, (1 - streak.depth) * 1.4 + 0.12);
      ctx.globalAlpha = intensity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(0.7, 2.2 * (1 - streak.depth));
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (elapsed >= duration) {
      finish();
      return;
    }
    frame = requestAnimationFrame(draw);
  };

  resize();
  addEventListener('resize', resize, { passive: true });
  frame = requestAnimationFrame(draw);
})();
