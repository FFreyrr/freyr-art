/* Coordinates are taken from the original chart exports at a 250-unit display width.
   Only the plot is revealed; every visible reading comes from its original image. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const charts = {
    sleep: {left: 32, right: 205.5, top: 38.5, bottom: 134},
    oxygen: {left: 24, right: 213.5, top: 72, bottom: 154, marker: 87},
    temperature: {left: 24, right: 213.5, top: 72, bottom: 154, marker: 50},
    heart: {
      left: 32, right: 209, top: 72, bottom: 154, marker: 171,
      barTops: [134,127,127,120,127,120,134,114,125,131,137,137,137,134,128,127,120,128,120,112,98,125,131,137,137,137]
    },
    activity: {
      left: 32, right: 209, top: 71, bottom: 153, marker: 165,
      barTops: [133,126,null,null,null,null,null,112,139,142,144,136,136,132,null,null,null,144,142,109,98,146,147,149,149,148]
    }
  };

  // Sample the unmarked paper and horizontal grid at each row. A median excludes
  // curve crossings, columns and the selected measurement's vertical rule.
  function gridSample(image) {
    const xs = [26, 33, 56, 82, 116, 135, 180];
    const sourceScale = image.naturalWidth / 250;
    const height = Math.ceil(156 * sourceScale);
    const tile = document.createElement('canvas');
    tile.width = xs.length;
    tile.height = height;
    const ctx = tile.getContext('2d', {willReadFrequently:true});
    xs.forEach((x, i) => ctx.drawImage(image, Math.round(x * sourceScale), 0, 1, height, i, 0, 1, height));
    const pixels = ctx.getImageData(0, 0, xs.length, height).data;
    const strip = document.createElement('canvas');
    strip.width = 1;
    strip.height = height;
    const grid = strip.getContext('2d');
    const rows = grid.createImageData(1, height);
    for (let y = 0; y < height; y++) {
      const offsets = xs.map((_, i) => (y * xs.length + i) * 4);
      offsets.sort((a, b) => pixels[a + 1] - pixels[b + 1]);
      const middle = offsets[3];
      rows.data.set(pixels.subarray(middle, middle + 4), y * 4);
    }
    grid.putImageData(rows, 0, 0);
    return strip;
  }

  function animate(card, image, grid, finished) {
    const spec = charts[card.dataset.reportChart];
    const mask = document.createElement('canvas');
    mask.className = 'report-plot-mask';
    mask.setAttribute('aria-hidden', 'true');
    mask.width = Math.min(image.naturalWidth, Math.ceil(image.clientWidth * devicePixelRatio));
    mask.height = Math.round(mask.width * image.naturalHeight / image.naturalWidth);
    const ctx = mask.getContext('2d');
    ctx.scale(mask.width / 250, mask.width / 250);
    const sourceScale = image.naturalWidth / 250;
    const duration = 1500;
    const start = performance.now();
    let frame = 0;

    function paper(x, y, width, height) {
      ctx.drawImage(grid, 0, y * sourceScale, 1, height * sourceScale, x, y, width, height);
    }
    function draw(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      if (t === 1) {
        mask.remove();
        finished();
        return;
      }
      const {left, right, top, bottom} = spec;
      ctx.clearRect(0, 0, 250, 156);
      paper(left, top, right - left, bottom - top);
      if (spec.marker) paper(spec.marker - 22, 37, 44, top - 37);
      if (spec.barTops) {
        spec.barTops.forEach((edge, i) => {
          if (edge === null) return;
          const progress = Math.min(1, Math.max(0, (t - .4 * i / 25) / .44));
          const height = (bottom - edge + 1) * (1 - (1 - progress) ** 2);
          ctx.clearRect(37.1 + i * 6.7 - 2.3, bottom - height, 4.6, height + .1);
        });
      } else {
        const progress = Math.min(1, t / .84);
        ctx.clearRect(left, top, (right - left) * progress, bottom - top + .1);
      }
      // Uncover the original tooltip and highlighted sample after the series arrives.
      mask.style.opacity = String(Math.min(1, (1 - t) / .16));
      frame = requestAnimationFrame(draw);
    }
    card.append(mask);
    draw(start);
    return () => { cancelAnimationFrame(frame); mask.remove(); };
  }

  for (const card of document.querySelectorAll('[data-report-chart]')) {
    const image = card.querySelector('img');
    const layer = card.closest('[data-chapter-layer]');
    let visible = false;
    let completed = false;
    let grid;
    let stop;

    function play() {
      if (!motion.matches || layer?.inert || !image.complete || !image.naturalWidth) return;
      stop?.();
      grid ??= gridSample(image);
      stop = animate(card, image, grid, () => {
        completed = true;
        stop = null;
      });
    }

    function update() {
      if (!visible || !motion.matches || layer?.inert) {
        stop?.();
        stop = null;
        return;
      }
      if (!completed && !stop) play();
    }

    if (card.closest('.report-strip')) {
      card.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') play();
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .22;
      update();
    }, {threshold: .22});
    const layerObserver = new MutationObserver(update);
    if (layer) layerObserver.observe(layer, {attributes:true, attributeFilter:['inert']});
    image.addEventListener('load', update);
    motion.addEventListener('change', update);
    observer.observe(card);
  }
})();
