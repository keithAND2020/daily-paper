(() => {
  const likeKey = 'arxiv-day:liked';
  const particleKey = 'arxiv-day:particles';
  const likeButton = document.querySelector('.like-button');
  const toggle = document.querySelector('.particle-toggle');
  const background = document.querySelector('.particle-background');
  const sparkles = document.querySelector('.particle-sparkles');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-pointer: fine)');
  const artwork = document.querySelectorAll('.art-motion');
  const backgroundContext = background.getContext('2d');
  const sparkleContext = sparkles.getContext('2d');
  const canAnimate = Boolean(backgroundContext && sparkleContext);
  const colors = ['#ac74da', '#ce6faa', '#dc9680', '#8d66ca'];

  function readPreference(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      // The current page still responds when storage is unavailable.
    }
  }

  let liked = readPreference(likeKey) === 'true';
  let enabled = readPreference(particleKey) !== 'false';
  let width = 0;
  let height = 0;
  let frame = null;
  let previousTime = null;
  let dots = [];
  let sparks = [];
  let lastTrail = { x: 0, y: 0, time: -Infinity };
  let pointer = null;

  function updateLikeButton() {
    likeButton.setAttribute('aria-pressed', String(liked));
    likeButton.querySelector('.like-heart').textContent = liked ? '♥' : '♡';
    likeButton.querySelector('.like-label').textContent = liked ? '已点赞' : '点赞';
  }

  function resize() {
    width = background.clientWidth;
    height = background.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    for (const [canvas, context] of [[background, backgroundContext], [sparkles, sparkleContext]]) {
      canvas.width = Math.ceil(width * scale);
      canvas.height = Math.ceil(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    }
    const limit = finePointer.matches && width > 640 ? 64 : 24;
    const density = Math.max(10, Math.min(limit, Math.round(width * height / 15_000)));
    dots = Array.from({ length: density }, (_, index) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - .5) * .6,
      vy: (Math.random() - .5) * .6,
      radius: 1 + Math.random() * 1.55,
      color: colors[index % colors.length],
    }));
  }

  function drawBackground(step) {
    const context = backgroundContext;
    context.clearRect(0, 0, width, height);
    for (const dot of dots) {
      dot.x += dot.vx * step;
      dot.y += dot.vy * step;
      if (pointer) {
        const dx = pointer.x - dot.x;
        const dy = pointer.y - dot.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 152 && distance > 12) {
          const pull = (1 - distance / 152) * .75 * step;
          dot.x += dx / distance * pull;
          dot.y += dy / distance * pull;
        }
      }
      if (dot.x < -4) dot.x = width + 4;
      if (dot.x > width + 4) dot.x = -4;
      if (dot.y < -4) dot.y = height + 4;
      if (dot.y > height + 4) dot.y = -4;
    }

    const linkDistance = 107;
    context.lineWidth = .85;
    for (let index = 0; index < dots.length; index += 1) {
      const dot = dots[index];
      context.strokeStyle = dot.color;
      for (let other = index + 1; other < dots.length; other += 1) {
        const next = dots[other];
        const dx = dot.x - next.x;
        const dy = dot.y - next.y;
        const squared = dx * dx + dy * dy;
        if (squared >= linkDistance * linkDistance) continue;
        context.globalAlpha = (1 - Math.sqrt(squared) / linkDistance) * .4;
        context.beginPath();
        context.moveTo(dot.x, dot.y);
        context.lineTo(next.x, next.y);
        context.stroke();
      }
      context.globalAlpha = .63;
      context.fillStyle = dot.color;
      context.beginPath();
      context.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function newSparks(x, y, count, like = false, trail = false) {
    if (!enabled || frame === null) return;
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = trail ? .27 : .65 + Math.random() * 2.45;
      const duration = trail ? 370 : 480 + Math.random() * 360;
      sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (like ? .65 : .2),
        age: 0, duration,
        size: like ? 8 + Math.random() * 6 : 3 + Math.random() * 4,
        color: like && index % 2 === 0 ? '#d34c91' : colors[index % colors.length],
        heart: like && index % 3 === 0,
      });
    }
    if (sparks.length > 86) sparks.splice(0, sparks.length - 86);
  }

  function drawSparkles(elapsed, step) {
    const context = sparkleContext;
    context.clearRect(0, 0, width, height);
    sparks = sparks.filter(spark => (spark.age += elapsed) < spark.duration);
    for (const spark of sparks) {
      const radius = spark.size * (1 - .35 * spark.age / spark.duration);
      const { x, y } = spark;
      context.globalAlpha = (1 - spark.age / spark.duration) * .84;
      context.fillStyle = spark.color;
      if (spark.heart) {
        context.font = `${radius * 1.9}px "Segoe UI Symbol", sans-serif`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText('♥', x, y);
      } else {
        const tip = radius * .21;
        context.beginPath();
        context.moveTo(x, y - radius);
        context.quadraticCurveTo(x + tip, y - tip, x + radius, y);
        context.quadraticCurveTo(x + tip, y + tip, x, y + radius);
        context.quadraticCurveTo(x - tip, y + tip, x - radius, y);
        context.quadraticCurveTo(x - tip, y - tip, x, y - radius);
        context.fill();
      }
      spark.x += spark.vx * step;
      spark.y += spark.vy * step;
      spark.vy += .019 * step;
    }
    context.globalAlpha = 1;
  }

  function animate(time) {
    const elapsed = previousTime === null ? 16 : Math.min(time - previousTime, 40);
    previousTime = time;
    drawBackground(elapsed / 16.7);
    drawSparkles(elapsed, elapsed / 16.7);
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    const motionEnabled = enabled && !motion.matches && !document.hidden;
    const active = canAnimate && motionEnabled;
    document.documentElement.classList.toggle('motion-enabled', motionEnabled);
    toggle.hidden = motion.matches;
    toggle.setAttribute('aria-pressed', String(enabled));
    background.hidden = sparkles.hidden = !active;
    if (active && frame === null) {
      resize();
      frame = requestAnimationFrame(animate);
    } else if (!active && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
      previousTime = null;
      pointer = null;
      sparks = [];
    }
  }

  likeButton.addEventListener('click', () => {
    liked = !liked;
    savePreference(likeKey, liked);
    updateLikeButton();
    if (liked) {
      const box = likeButton.getBoundingClientRect();
      newSparks(box.left + box.width / 2, box.top + box.height / 2, 18, true);
    }
  });
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    savePreference(particleKey, enabled);
    syncMotion();
  });
  window.addEventListener('storage', event => {
    if (event.key === likeKey) {
      liked = event.newValue === 'true';
      updateLikeButton();
    }
    if (event.key === particleKey) {
      enabled = event.newValue !== 'false';
      syncMotion();
    }
  });
  window.addEventListener('resize', () => {
    if (frame !== null) resize();
  });
  window.addEventListener('blur', () => { pointer = null; });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('pointermove', event => {
    if (frame === null || event.pointerType !== 'mouse' || !finePointer.matches) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    pointer = { x, y };
    if (time - lastTrail.time >= 52 && Math.hypot(x - lastTrail.x, y - lastTrail.y) >= 16) {
      newSparks(x, y, 1, false, true);
      lastTrail = { x, y, time };
    }
  }, { passive: true });
  document.addEventListener('pointerdown', event => {
    if (event.button === 0 && !event.target.closest('.like-button, .particle-toggle, .figure-modal')) {
      newSparks(event.clientX, event.clientY, 8);
    }
  }, { passive: true });
  document.addEventListener('visibilitychange', syncMotion);
  motion.addEventListener('change', syncMotion);
  finePointer.addEventListener('change', () => {
    if (frame !== null) resize();
  });
  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.toggleAttribute('data-in-view', entry.isIntersecting);
    })
    : null;
  for (const art of artwork) {
    if (observer) observer.observe(art);
    else art.setAttribute('data-in-view', '');
    art.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !enabled || motion.matches) return;
      const bounds = art.getBoundingClientRect();
      const horizontal = (event.clientX - bounds.left) / bounds.width - .5;
      const vertical = (event.clientY - bounds.top) / bounds.height - .5;
      const travel = Math.min(bounds.width, bounds.height) * .045;
      art.style.setProperty('--parallax-x', `${horizontal * travel}px`);
      art.style.setProperty('--parallax-y', `${vertical * travel}px`);
    }, { passive: true });
    art.addEventListener('pointerleave', () => {
      art.style.removeProperty('--parallax-x');
      art.style.removeProperty('--parallax-y');
    });
  }
  likeButton.hidden = false;
  updateLikeButton();
  syncMotion();
})();
