(() => {
  const likeKey = 'arxiv-day:liked';
  const particleKey = 'arxiv-day:particles';
  const likeButton = document.querySelector('.like-button');
  const toggle = document.querySelector('.particle-toggle');
  const background = document.querySelector('.particle-background');
  const sparkles = document.querySelector('.particle-sparkles');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMotion = matchMedia('(min-width: 641px) and (hover: hover) and (pointer: fine)');
  const frameInterval = 1000 / 24;
  const backgroundIdleDelay = 1500;
  // Rectangles in the uncropped illustration, as fractions of its width and height.
  const characterParts = {
    cover: { shoulder: [.746, .375, .246, .35], hair: [.706, .318, .115, .29] },
    reconstruction: { shoulder: [.795, .46, .205, .29], hair: [.84, .28, .16, .29] },
    'detection-tracking': { shoulder: [.006, .465, .266, .38], hair: [.018, .28, .22, .325] },
    agents: { shoulder: [.739, .329, .203, .25], hair: [.679, .06, .142, .265] },
    'food-ai': { shoulder: [.126, .291, .242, .335], hair: [.231, .053, .146, .211] },
    conference: { shoulder: [.348, .268, .16, .105], hair: [.35, .106, .089, .151] },
  };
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
  let scrolling = false;
  let scrollTimer;
  let backgroundUntil = 0;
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
    width = window.innerWidth;
    height = window.innerHeight;
    const scale = Math.min(1, Math.sqrt(600_000 / (width * height)));
    for (const [canvas, context] of [[background, backgroundContext], [sparkles, sparkleContext]]) {
      canvas.width = Math.ceil(width * scale);
      canvas.height = Math.ceil(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    }
    const density = Math.max(14, Math.min(32, Math.round(width * height / 23_000)));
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
    context.strokeStyle = '#ac74da';
    context.globalAlpha = .19;
    context.beginPath();
    for (let index = 0; index < dots.length; index += 1) {
      const dot = dots[index];
      for (let other = index + 1; other < dots.length; other += 1) {
        const next = dots[other];
        const dx = dot.x - next.x;
        const dy = dot.y - next.y;
        const squared = dx * dx + dy * dy;
        if (squared >= linkDistance * linkDistance) continue;
        context.moveTo(dot.x, dot.y);
        context.lineTo(next.x, next.y);
      }
    }
    context.stroke();
    context.globalAlpha = .63;
    for (const dot of dots) {
      context.fillStyle = dot.color;
      context.beginPath();
      context.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function newSparks(x, y, count, like = false, trail = false) {
    if (!drawingAllowed() || (!desktopMotion.matches && !like)) return;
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
    if (sparks.length > 36) sparks.splice(0, sparks.length - 36);
    sparkles.hidden = false;
    requestFrame();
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

  function drawingAllowed() {
    return canAnimate && enabled && !motion.matches && !document.hidden && !scrolling;
  }

  function requestFrame() {
    if (frame === null) frame = requestAnimationFrame(animate);
  }

  function wakeBackground() {
    if (!drawingAllowed() || !desktopMotion.matches) return;
    backgroundUntil = performance.now() + backgroundIdleDelay;
    requestFrame();
  }

  function stopDrawing() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    pointer = null;
    sparks = [];
    if (!sparkles.hidden) sparkleContext.clearRect(0, 0, width, height);
    sparkles.hidden = true;
  }

  function animate(time) {
    frame = null;
    const drawNetwork = desktopMotion.matches && time < backgroundUntil;
    if (!drawNetwork && sparks.length === 0) {
      previousTime = null;
      return;
    }
    const elapsed = previousTime === null ? frameInterval : time - previousTime;
    if (elapsed >= frameInterval - .5) {
      previousTime = time;
      const step = Math.min(elapsed, 70) / 16.7;
      if (drawNetwork) drawBackground(step);
      if (sparks.length > 0) {
        drawSparkles(elapsed, step);
        sparkles.hidden = sparks.length === 0;
      }
    }
    if (drawNetwork || sparks.length > 0) requestFrame();
    else previousTime = null;
  }

  function syncMotion() {
    const motionEnabled = enabled && !motion.matches && !document.hidden;
    document.documentElement.classList.toggle('motion-enabled', motionEnabled);
    syncCharacters();
    toggle.hidden = motion.matches;
    toggle.setAttribute('aria-pressed', String(enabled));
    stopDrawing();
    background.hidden = !motionEnabled || !canAnimate || !desktopMotion.matches;
    if (motionEnabled && canAnimate) {
      resize();
      wakeBackground();
    }
  }

  likeButton.addEventListener('click', () => {
    liked = !liked;
    savePreference(likeKey, liked);
    updateLikeButton();
    if (liked) {
      const box = likeButton.getBoundingClientRect();
      newSparks(box.left + box.width / 2, box.top + box.height / 2, desktopMotion.matches ? 14 : 8, true);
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
    if (!drawingAllowed()) return;
    resize();
    wakeBackground();
  });
  window.addEventListener('scroll', () => {
    if (!enabled || motion.matches || !desktopMotion.matches) return;
    if (!scrolling) {
      scrolling = true;
      document.documentElement.classList.add('motion-scrolling');
      stopDrawing();
    }
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrolling = false;
      document.documentElement.classList.remove('motion-scrolling');
      if (drawingAllowed() && (width !== window.innerWidth || height !== window.innerHeight)) resize();
      wakeBackground();
    }, 160);
  }, { passive: true });
  window.addEventListener('blur', () => { pointer = null; });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('pointermove', event => {
    if (!drawingAllowed() || event.pointerType !== 'mouse' || !desktopMotion.matches) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    pointer = { x, y };
    wakeBackground();
    if (time - lastTrail.time >= 68 && Math.hypot(x - lastTrail.x, y - lastTrail.y) >= 18) {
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
  desktopMotion.addEventListener('change', syncMotion);
  const visibleCharacters = new Set();
  const characterLayers = new Map();

  function fitCharacter(art) {
    const rig = characterLayers.get(art);
    if (!rig || !visibleCharacters.has(art) || !desktopMotion.matches || !enabled || motion.matches || document.hidden) return;
    const { image, layers } = rig;
    if (!image.complete || !image.currentSrc || !image.naturalWidth) return;
    const { width: artWidth, height: artHeight } = image.getBoundingClientRect();
    const scale = Math.max(artWidth / image.naturalWidth, artHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const [x, y] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
    layers.style.width = `${width}px`;
    layers.style.height = `${height}px`;
    layers.style.left = `${(artWidth - width) * x / 100}px`;
    layers.style.top = `${(artHeight - height) * y / 100}px`;
    layers.style.setProperty('--character-image', `url(${JSON.stringify(image.currentSrc)})`);
  }

  function mountCharacter(art) {
    if (characterLayers.has(art)) {
      fitCharacter(art);
      return;
    }
    const image = art.querySelector('img');
    const layers = document.createElement('div');
    layers.className = 'character-layers';
    for (const [name, [x, y, width, height]] of Object.entries(characterParts[art.dataset.character])) {
      const part = document.createElement('span');
      part.className = `character-part character-${name}`;
      Object.assign(part.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` });
      part.style.setProperty('--part-background-size', `${100 / width}% ${100 / height}%`);
      part.style.setProperty('--part-background-position', `${x * 100 / (1 - width)}% ${y * 100 / (1 - height)}%`);
      layers.append(part);
    }
    characterLayers.set(art, { image, layers });
    art.append(layers);
    image.addEventListener('load', () => fitCharacter(art));
    fitCharacter(art);
  }

  function syncCharacters() {
    if (!desktopMotion.matches || !enabled || motion.matches || document.hidden) return;
    visibleCharacters.forEach(mountCharacter);
  }

  if ('IntersectionObserver' in window && 'ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) fitCharacter(entry.target);
    });
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const art = entry.target;
        art.toggleAttribute('data-in-view', entry.isIntersecting);
        if (entry.isIntersecting) {
          visibleCharacters.add(art);
          resizeObserver.observe(art);
        } else {
          visibleCharacters.delete(art);
          resizeObserver.unobserve(art);
        }
      }
      syncCharacters();
    }, { threshold: .1 });
    for (const art of document.querySelectorAll('[data-character]')) {
      if (Object.hasOwn(characterParts, art.dataset.character)) observer.observe(art);
    }
  }
  likeButton.hidden = false;
  updateLikeButton();
  syncMotion();
})();
