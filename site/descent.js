(() => {
  const main = document.querySelector('main');
  const city = document.querySelector('#city');
  const temple = document.querySelector('#temple');
  const lab = document.querySelector('#lab');
  const hunger = document.querySelector('#hunger');
  const below = document.querySelector('#below');
  const atlas = document.querySelector('#atlas');
  const profile = document.querySelector('#profile');
  const chapterLinks = [...document.querySelectorAll('.chapters a')];
  const layer = document.querySelector('.passage');
  const brush = layer.getContext('2d');
  const drops = Array.from({length: 250}, () => ({
    x: Math.random(), y: Math.random(), depth: Math.random()
  }));
  // Fixed seeds keep the gust identical every time it is scrolled through.
  let seed = 91;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let travel, target, distance, climb, descend, plunge, sink;

  function looping(canvas, draw, rest) {
    const motion = {frame: undefined, previous: undefined, elapsed: 0, active: false};
    function step(now) {
      if (motion.previous !== undefined) motion.elapsed += Math.min((now - motion.previous)/1000, 0.08);
      motion.previous = now;
      draw(motion.elapsed);
      motion.frame = requestAnimationFrame(step);
    }
    motion.sync = () => {
      cancelAnimationFrame(motion.frame);
      motion.previous = undefined;
      canvas.hidden = reduced.matches && paused;
      if (motion.active && !paused && !document.hidden) {
        motion.frame = requestAnimationFrame(step);
      } else if (rest) {
        rest();
      }
    };
    motion.show = active => {
      if (motion.active !== active) {
        motion.active = active;
        motion.sync();
      }
    };
    window.addEventListener('site-motion', motion.sync);
    document.addEventListener('visibilitychange', motion.sync);
    return motion;
  }

  // Rain in the street.
  const rain = city.querySelector('.rain');
  const water = rain.getContext('2d');
  const bands = [[], [], []];
  const rainMotion = looping(rain, elapsed => {
    const {width, height} = rain;
    water.clearRect(0, 0, width, height);
    for (const [index, band] of bands.entries()) {
      water.strokeStyle = ['#aecfff55', '#c0e2ff73', '#e1f4ff98'][index];
      water.lineWidth = [0.65, 0.9, 1.25][index];
      water.beginPath();
      for (const drop of band) {
        const {x,y,length,wind} = keeperEffects.raindrop(drop,elapsed,width,height);
        water.moveTo(x,y);
        water.lineTo(x-length*wind,y+length);
      }
      water.stroke();
    }
  });
  new ResizeObserver(() => {
    if (!rain.clientWidth || !rain.clientHeight) return;
    rain.width = Math.round(rain.clientWidth * Math.min(devicePixelRatio, 1.5));
    rain.height = Math.round(rain.clientHeight * Math.min(devicePixelRatio, 1.5));
    for (const band of bands) band.length = 0;
    const count = Math.min(850, Math.ceil(370 * rain.clientWidth / rain.clientHeight));
    for (let i = 0; i < count; i++) {
      const depth = Math.random() ** 1.6;
      bands[Math.floor(depth * 3)].push({x:Math.random(), y:Math.random(), depth});
    }
  }).observe(rain);

  // Maple leaves are drawn once into small images, then stamped each frame.
  // Every colour has a lit front, a darker back and a soft (out of focus) copy.
  const lobes = [[0, 1], [0.87, 0.9], [-0.87, 0.9], [1.92, 0.55], [-1.92, 0.55]];
  const outline = Array.from({length: 241}, (_, i) => {
    const a = -Math.PI + i/240*Math.PI*2;
    let r = 0.3;
    for (const [centre, length] of lobes) {
      const d = Math.abs(a - centre);
      if (d < 0.62) {
        // Pointed lobes with small teeth along their edges.
        const teeth = 1 + 0.09*Math.max(0, Math.sin(d*26));
        r = Math.max(r, length*Math.pow(1 - d/0.62, 0.9)*teeth);
      }
    }
    return [Math.sin(a)*r, -Math.cos(a)*r];
  });
  const palettes = [
    ['#f0a23a', '#c9381c', '#7d1414'], ['#f2b04a', '#d8521f', '#8f2414'],
    ['#e06a2c', '#b0221b', '#5e0f12'], ['#f4c35a', '#e07a22', '#9a3a12'],
    ['#d94a2a', '#9c1b1b', '#4f0c10']
  ];
  function paintLeaf([light, middle, edge], back) {
    const art = document.createElement('canvas');
    art.width = art.height = 128;
    const ink = art.getContext('2d');
    ink.translate(64, 64);
    ink.scale(54, 54);
    ink.beginPath();
    for (const [x, y] of outline) ink.lineTo(x, y);
    ink.closePath();
    const fill = ink.createRadialGradient(0, 0.1, 0, 0, 0.1, 1.05);
    fill.addColorStop(0, light);
    fill.addColorStop(0.55, middle);
    fill.addColorStop(1, edge);
    ink.fillStyle = fill;
    ink.fill();
    ink.lineWidth = 0.03;
    ink.strokeStyle = edge;
    ink.stroke();
    ink.lineCap = 'round';
    ink.strokeStyle = back ? '#00000033' : '#ffe0a055';
    ink.lineWidth = 0.025;
    for (const [angle, length] of lobes) {
      ink.beginPath();
      ink.moveTo(0, 0.12);
      ink.lineTo(Math.sin(angle)*length*0.85, -Math.cos(angle)*length*0.85);
      ink.stroke();
    }
    ink.strokeStyle = edge;
    ink.lineWidth = 0.05;
    ink.beginPath();
    ink.moveTo(0, 0.12);
    ink.lineTo(0.04, 0.8);
    ink.stroke();
    if (back) {
      ink.globalCompositeOperation = 'source-atop';
      ink.fillStyle = '#1a050a66';
      ink.fillRect(-2, -2, 4, 4);
    }
    return art;
  }
  function soften(art) {
    const small = document.createElement('canvas');
    small.width = small.height = 20;
    small.getContext('2d').drawImage(art, 0, 0, 20, 20);
    return small;
  }
  const leafArt = palettes.map(colours => {
    const front = paintLeaf(colours, false);
    return {front, back: paintLeaf(colours, true), soft: soften(front)};
  });
  function drawLeaf(ctx, item, state, alpha, scale = 1) {
    const {x, y, angle, tiltX, tiltY} = state;
    const size = state.size * scale;
    const art = leafArt[item.colour];
    // The nearest and farthest leaves sit outside the focus plane.
    const image = item.depth > 0.85 || item.depth < 0.2 ? art.soft : tiltX*tiltY < 0 ? art.back : art.front;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(Math.sign(tiltX || 1)*Math.max(0.12, Math.abs(tiltX)), Math.sign(tiltY || 1)*Math.max(0.12, Math.abs(tiltY)));
    ctx.globalAlpha = alpha * (0.55 + item.depth*0.45);
    ctx.drawImage(image, -size*1.2, -size*1.2, size*2.4, size*2.4);
    ctx.restore();
  }
  const scatter = (count, extra = {}) => Array.from({length: count}, () => ({
    x: random(), y: random(), depth: random(), phase: random()*6.28,
    colour: Math.floor(random()*palettes.length), ...extra
  }));

  // Air is drawn small and stretched to full size, which softens it like
  // moving mist. Each thread is one filled ribbon, thinnest and faintest at
  // its ends, so overlapping pieces never bead along it.
  function thread(ctx, points, width, alpha) {
    const runs = [[]];
    for (const point of points) {
      if (point) runs[runs.length-1].push(point);
      else if (runs[runs.length-1].length) runs.push([]);
    }
    const total = points.length - 1;
    let index = 0;
    for (const run of runs) {
      if (run.length < 2) { index += run.length + 1; continue; }
      const left = [], right = [];
      run.forEach(([x, y], k) => {
        const [px, py] = run[Math.max(0, k-1)], [nx, ny] = run[Math.min(run.length-1, k+1)];
        const length = Math.hypot(nx-px, ny-py) || 1;
        const half = width * Math.sin(Math.PI * (index + k) / total) / 2;
        left.push([x - (ny-py)/length*half, y + (nx-px)/length*half]);
        right.push([x + (ny-py)/length*half, y - (nx-px)/length*half]);
      });
      const [sx, sy] = run[0], [ex, ey] = run[run.length-1];
      const tint = ctx.createLinearGradient(sx, sy, ex, ey);
      tint.addColorStop(0, 'rgba(223,232,255,0)');
      tint.addColorStop(0.55, `rgba(223,232,255,${alpha.toFixed(3)})`);
      tint.addColorStop(1, 'rgba(223,232,255,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = tint;
      ctx.beginPath();
      for (const [x, y] of left) ctx.lineTo(x, y);
      for (const [x, y] of right.reverse()) ctx.lineTo(x, y);
      ctx.fill();
      index += run.length + 1;
    }
  }
  function trail(item, seconds, spacing, samples, width, height) {
    const head = keeperEffects.stream(item, seconds);
    return Array.from({length: samples}, (_, j) => {
      const point = keeperEffects.stream(item, seconds - (samples - 1 - j)*spacing);
      // Break the thread where it wraps from the right edge to the left.
      return point.lap === head.lap ? [point.x*(width + 200) - 100, point.y*height] : null;
    });
  }

  // Wind around Hui: circling air, low gusts across the ground, dust and leaves.
  const wind = temple.querySelector('.wind');
  const air = wind.getContext('2d');
  const haze = document.createElement('canvas');
  const blur = haze.getContext('2d');
  const leaves = scatter(30);
  const currents = scatter(34, {y: 0});
  for (const current of currents) current.y = 0.45 + random()*0.5;
  const dust = scatter(70);
  // The gust between the street and the temple.
  const gustStreams = scatter(80);
  const gustLeaves = scatter(40);
  // The frost between the temple and the lab.
  const frostStreams = scatter(60);
  const frostCrystals = scatter(140);
  // The blood between the lab and Hope's street.
  const bloodDrips = scatter(46);
  // The sparks that rush past on the way down to the Orb.
  const fallSparks = scatter(90);
  // The wind's own clock runs faster in a gust and never backwards.
  let windClock = 0, lastElapsed = 0;
  const windMotion = looping(wind, elapsed => {
    const {width, height} = wind;
    const strength = keeperEffects.gustiness(elapsed);
    windClock += Math.max(0, elapsed - lastElapsed) * strength;
    lastElapsed = elapsed;
    blur.setTransform(1, 0, 0, 1, 0, 0);
    blur.clearRect(0, 0, haze.width, haze.height);
    // Match the painting's object-fit: cover, anchored centre top.
    const scale = Math.max(haze.width/1672, haze.height/941);
    blur.save();
    blur.translate((haze.width - 1672*scale)/2, 0);
    blur.scale(scale, scale);
    blur.translate(930, 470);
    blur.rotate(-0.12);
    for (let i = 0; i < 16; i++) {
      const {radius, head, length, alpha, wobble} = keeperEffects.swirl(i, elapsed);
      const points = Array.from({length: 26}, (_, k) => {
        const angle = head - length*(1 - k/25);
        const r = radius*wobble(angle);
        return [Math.cos(angle)*r, Math.sin(angle)*r*0.42];
      });
      thread(blur, points, (6 + (i % 4)*5), alpha);
    }
    blur.restore();
    for (const current of currents) {
      thread(blur, trail(current, windClock*1.4, 0.05, 18, haze.width, haze.height),
        (1 + current.depth*2.5)*haze.height/300, (0.05 + current.depth*0.12)*strength);
    }
    air.setTransform(1, 0, 0, 1, 0, 0);
    air.clearRect(0, 0, width, height);
    air.globalCompositeOperation = 'lighter';
    air.drawImage(haze, 0, 0, width, height);
    air.globalCompositeOperation = 'source-over';
    // Specks of dust race along with the strongest air.
    air.fillStyle = '#e8dccb';
    for (const speck of dust) {
      const {x, y} = keeperEffects.stream(speck, windClock*(1.6 + speck.depth*1.6));
      air.globalAlpha = (0.15 + speck.depth*0.35)*strength;
      air.fillRect(x*width, y*height, 1 + speck.depth*2.2, 0.8 + speck.depth);
    }
    for (const item of leaves) {
      drawLeaf(air, item, keeperEffects.leaf(item, windClock*1.1, width, height), 1, height/700);
    }
    air.globalAlpha = 1;
  });
  new ResizeObserver(() => {
    if (!wind.clientWidth || !wind.clientHeight) return;
    wind.width = Math.round(wind.clientWidth * Math.min(devicePixelRatio, 1.5));
    wind.height = Math.round(wind.clientHeight * Math.min(devicePixelRatio, 1.5));
    haze.width = Math.ceil(wind.clientWidth/3);
    haze.height = Math.ceil(wind.clientHeight/3);
  }).observe(wind);

  // Cold in the lab: vapour rolling off the pod across the floor, a slow
  // pulse in the glass and ice crystals drifting on the breeze.
  const coldFog = document.createElement('canvas');
  coldFog.width = fog.width;
  coldFog.height = fog.height;
  const tint = coldFog.getContext('2d');
  tint.drawImage(fog, 0, 0);
  tint.globalCompositeOperation = 'source-atop';
  tint.fillStyle = '#d9ecff';
  tint.fillRect(0, 0, coldFog.width, coldFog.height);
  // The pod's glow is painted once and faded in and out each frame.
  const podGlow = document.createElement('canvas');
  podGlow.width = podGlow.height = 128;
  const halo = podGlow.getContext('2d');
  const light = halo.createRadialGradient(64, 64, 0, 64, 64, 64);
  light.addColorStop(0, 'rgba(111,216,255,0.1)');
  light.addColorStop(1, 'rgba(111,216,255,0)');
  halo.fillStyle = light;
  halo.fillRect(0, 0, 128, 128);
  const chillCanvas = lab.querySelector('.chill');
  const cold = chillCanvas.getContext('2d');
  const frostHaze = document.createElement('canvas');
  const soft = frostHaze.getContext('2d');
  const crystals = scatter(110);
  const drafts = scatter(16);
  for (const draft of drafts) draft.y = 0.55 + draft.y*0.4;
  function sparkle(ctx, x, y, size, glint, alpha) {
    ctx.globalAlpha = alpha * (0.35 + 0.65*glint);
    ctx.fillRect(x - size/2, y - size/2, size, size);
    if (glint > 0.7 && size > 2) {
      // The brightest crystals flash a small cross of light.
      const arm = size * 3 * glint;
      ctx.globalAlpha = alpha * glint * 0.6;
      ctx.fillRect(x - arm, y - 0.4, arm*2, 0.8);
      ctx.fillRect(x - 0.4, y - arm, 0.8, arm*2);
    }
  }
  const chillMotion = looping(chillCanvas, elapsed => {
    const {width, height} = chillCanvas;
    // Glow, vapour and drafts are all soft, so they share the small canvas.
    soft.setTransform(1, 0, 0, 1, 0, 0);
    soft.clearRect(0, 0, frostHaze.width, frostHaze.height);
    // Match the painting's object-fit: cover, anchored centre top.
    const scale = Math.max(frostHaze.width/1672, frostHaze.height/941);
    soft.save();
    soft.translate((frostHaze.width - 1672*scale)/2, 0);
    soft.scale(scale, scale);
    soft.globalAlpha = 0.5 + 0.5*Math.sin(elapsed*0.9);
    soft.drawImage(podGlow, 750, -50, 860, 860);
    // Vapour spills from the pod's base and rolls left along the floor.
    for (let i = 0; i < 3; i++) {
      const span = 1300 + i*320;
      const shift = (elapsed * (22 + i*12)) % span;
      soft.globalAlpha = 0.34 - i*0.08;
      for (let x = -shift; x < 1672; x += span) {
        soft.drawImage(coldFog, x, 735 + i*45 + 6*Math.sin(elapsed*0.4 + i), span, 170 - i*40);
      }
    }
    soft.restore();
    // Soft threads of cold air drift right to left, low across the room.
    for (const draft of drafts) {
      const points = trail(draft, elapsed*0.8, 0.05, 18, frostHaze.width, frostHaze.height)
        .map(point => point && [frostHaze.width - point[0], point[1]]);
      thread(soft, points, (1 + draft.depth*2.5)*frostHaze.height/300, 0.05 + draft.depth*0.09);
    }
    cold.setTransform(1, 0, 0, 1, 0, 0);
    cold.clearRect(0, 0, width, height);
    cold.globalCompositeOperation = 'lighter';
    cold.drawImage(frostHaze, 0, 0, width, height);
    cold.globalCompositeOperation = 'source-over';
    cold.fillStyle = '#e6f6ff';
    for (const item of crystals) {
      const {x, y, glint, size} = keeperEffects.crystal(item, elapsed, width, height);
      sparkle(cold, x, y, size*height/700, glint, 0.35 + item.depth*0.5);
    }
    cold.globalAlpha = 1;
  });
  new ResizeObserver(() => {
    if (!chillCanvas.clientWidth || !chillCanvas.clientHeight) return;
    chillCanvas.width = Math.round(chillCanvas.clientWidth * Math.min(devicePixelRatio, 1.5));
    chillCanvas.height = Math.round(chillCanvas.clientHeight * Math.min(devicePixelRatio, 1.5));
    frostHaze.width = Math.ceil(chillCanvas.clientWidth/3);
    frostHaze.height = Math.ceil(chillCanvas.clientHeight/3);
  }).observe(chillCanvas);

  // Blood: a narrow rivulet that wanders a little as it runs, swelling into a
  // heavy bead at its tip. Dark and thick at the edges, a deeper red inside,
  // with a broken wet highlight and a glint on the bead.
  function drawDrip(ctx, x, top, head, width, alpha, seed = 0) {
    if (alpha <= 0 || head <= top + 1) return;
    const r = width * 1.25;
    const length = head - top;
    const steps = Math.max(6, Math.min(28, Math.round(length / 14)));
    const left = [], right = [], middle = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const y = top + length*f;
      const wander = width*0.6*Math.sin(y*0.021 + seed*7) + width*0.3*Math.sin(y*0.057 + seed*3);
      // Wide where it leaves the pool, thinning, then swelling into the bead.
      const half = width*(0.55 - 0.25*f + 0.12*Math.sin(y*0.04 + seed*11)) + r*0.6*Math.max(0, f - 0.82)/0.18;
      middle.push([x + wander*f, y]);
      left.push([x + wander*f - half, y]);
      right.push([x + wander*f + half, y]);
    }
    const [tipX] = middle[steps];
    ctx.globalAlpha = alpha;
    const body = ctx.createLinearGradient(0, top, 0, head + r);
    body.addColorStop(0, '#2b0003');
    body.addColorStop(0.6, '#5a0007');
    body.addColorStop(1, '#7a000b');
    ctx.fillStyle = body;
    ctx.strokeStyle = 'rgba(20,0,2,0.7)';
    ctx.lineWidth = Math.max(0.8, width*0.18);
    ctx.beginPath();
    ctx.moveTo(...left[0]);
    for (const point of left) ctx.lineTo(...point);
    ctx.arc(tipX, head, r, Math.PI, 0, true);
    for (let i = steps; i >= 0; i--) ctx.lineTo(...right[i]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Deeper red where the blood is thickest: down the middle and in the bead.
    const core = ctx.createRadialGradient(tipX + r*0.15, head + r*0.1, 0, tipX, head, r*1.1);
    core.addColorStop(0, 'rgba(160,6,20,0.9)');
    core.addColorStop(1, 'rgba(160,6,20,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(tipX, head, r*1.1, 0, Math.PI*2);
    ctx.fill();
    // A wet sheen that catches the light in pieces down the left side.
    ctx.strokeStyle = 'rgba(255,150,150,0.4)';
    ctx.lineWidth = Math.max(0.6, width*0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 1; i < steps - 1; i++) {
      if ((i + Math.floor(seed*5)) % 4 === 3) continue;
      const half = (right[i][0] - left[i][0]) / 2;
      ctx.moveTo(middle[i][0] - half*0.45, middle[i][1]);
      ctx.lineTo(middle[i+1][0] - half*0.45, middle[i+1][1]);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,215,215,0.75)';
    ctx.beginPath();
    ctx.ellipse(tipX - r*0.4, head - r*0.05, r*0.16, r*0.3, 0.3, 0, Math.PI*2);
    ctx.fill();
  }
  // A drop that has let go: a falling teardrop, stretched by its speed.
  function drawFall(ctx, x, y, size, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#6e000a';
    ctx.beginPath();
    ctx.moveTo(x, y - size*3);
    ctx.quadraticCurveTo(x + size, y - size*0.6, x, y + size);
    ctx.quadraticCurveTo(x - size, y - size*0.6, x, y - size*3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,200,0.6)';
    ctx.beginPath();
    ctx.arc(x - size*0.35, y - size*0.1, size*0.22, 0, Math.PI*2);
    ctx.fill();
  }
  // Blood soaking down from the top edge, uneven, with heavier lobes where
  // the drips gather. `depth` is its deepest reach in pixels.
  function drawPool(ctx, width, depth, alpha, seed) {
    if (alpha <= 0 || depth <= 0) return;
    const edge = [];
    for (let i = 0; i <= 96; i++) {
      const x = width*i/96;
      const lobes = 0.5 + 0.22*Math.sin(x*0.013 + seed) + 0.18*Math.sin(x*0.037 + seed*2.3) + 0.1*Math.sin(x*0.11 + seed*5.1);
      edge.push([x, depth*Math.max(0.15, lobes)]);
    }
    ctx.globalAlpha = alpha;
    const soak = ctx.createLinearGradient(0, 0, 0, depth);
    soak.addColorStop(0, '#1c0002');
    soak.addColorStop(1, '#5a0007');
    ctx.fillStyle = soak;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    for (const point of edge) ctx.lineTo(...point);
    ctx.lineTo(width, -2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,140,0.12)';
    ctx.lineWidth = Math.max(1, depth*0.03);
    ctx.beginPath();
    for (const [x, y] of edge) ctx.lineTo(x, y - depth*0.08);
    ctx.stroke();
  }
  function sprite(size, stops) {
    const art = document.createElement('canvas');
    art.width = art.height = size;
    const ink = art.getContext('2d');
    const shade = ink.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    for (const [at, colour] of stops) shade.addColorStop(at, colour);
    ink.fillStyle = shade;
    ink.fillRect(0, 0, size, size);
    return art;
  }
  // Heartbeat: the frame's edges flush red and the veins in Hope's face glow.
  const vignette = sprite(256, [[0, 'rgba(90,0,8,0)'], [0.55, 'rgba(90,0,8,0)'], [1, 'rgba(90,0,8,0.95)']]);
  const veins = sprite(128, [[0, 'rgba(255,40,40,0.5)'], [1, 'rgba(255,40,40,0)']]);
  const bloodCanvas = hunger.querySelector('.blood');
  const gore = bloodCanvas.getContext('2d');
  const hopeArt = hunger.querySelector('.street');
  const bloodDrops = scatter(9);
  const bloodMotion = looping(bloodCanvas, elapsed => {
    const {width, height} = bloodCanvas;
    const beat = keeperEffects.heartbeat(elapsed);
    gore.setTransform(1, 0, 0, 1, 0, 0);
    gore.clearRect(0, 0, width, height);
    gore.globalAlpha = 0.12 + 0.3*beat;
    gore.drawImage(vignette, -width*0.1, -height*0.1, width*1.2, height*1.2);
    // Match the painting's object-fit: cover, anchored centre top.
    const scale = Math.max(width/1670, height/942);
    gore.save();
    gore.translate((width - 1670*scale)/2, 0);
    gore.scale(scale, scale);
    gore.globalCompositeOperation = 'lighter';
    gore.globalAlpha = 0.2 + 0.6*beat;
    gore.drawImage(veins, 700, 200, 380, 380);
    gore.restore();
    const rim = height*0.035;
    drawPool(gore, width, rim, 0.9, 1.7);
    for (const item of bloodDrops) {
      const {x, head, bulb, alpha, drop} = keeperEffects.drip(item, elapsed);
      const size = (4 + item.depth*6)*height/800;
      const tip = rim*0.4 + head*height + size*bulb;
      drawDrip(gore, x*width, rim*0.3, tip, size*(0.5 + 0.5*bulb), alpha*0.95, item.phase);
      if (drop > 0) drawFall(gore, x*width, tip + drop*drop*height*1.2, size*0.9, 1 - drop*0.3);
    }
    gore.globalAlpha = 1;
    hopeArt.style.scale = 1 + 0.006*beat;
  }, () => { hopeArt.style.scale = ''; });
  new ResizeObserver(() => {
    if (!bloodCanvas.clientWidth || !bloodCanvas.clientHeight) return;
    bloodCanvas.width = Math.round(bloodCanvas.clientWidth * Math.min(devicePixelRatio, 1.5));
    bloodCanvas.height = Math.round(bloodCanvas.clientHeight * Math.min(devicePixelRatio, 1.5));
  }).observe(bloodCanvas);

  // The Orb's sanctuary: embers rise from the glowing stairs and the Orb
  // breathes slowly. The painting sits 68% across, as set in the CSS.
  const spark = sprite(64, [[0, 'rgba(255,214,140,0.9)'], [0.25, 'rgba(255,150,50,0.45)'], [1, 'rgba(255,110,20,0)']]);
  const orbLight = sprite(128, [[0, 'rgba(255,190,90,0.55)'], [0.5, 'rgba(255,150,50,0.2)'], [1, 'rgba(255,120,30,0)']]);
  const emberCanvas = below.querySelector('.embers');
  const fire = emberCanvas.getContext('2d');
  const embers = scatter(70);
  const emberMotion = looping(emberCanvas, elapsed => {
    const {width, height} = emberCanvas;
    fire.setTransform(1, 0, 0, 1, 0, 0);
    fire.clearRect(0, 0, width, height);
    fire.globalCompositeOperation = 'lighter';
    const scale = Math.max(width/1859, height/846);
    const left = (width - 1859*scale)*0.68, top = (height - 846*scale)/2;
    const breath = 0.5 + 0.5*Math.sin(elapsed*1.2);
    const reach = 560*scale*(0.95 + 0.1*breath);
    fire.globalAlpha = 0.25 + 0.3*breath;
    fire.drawImage(orbLight, left + 1290*scale - reach/2, top + 210*scale - reach/2, reach, reach);
    const unit = height/700;
    for (const item of embers) {
      const {x, y, size, alpha} = keeperEffects.ember(item, elapsed, width, height);
      const glow = size*14*unit;
      fire.globalAlpha = alpha;
      fire.drawImage(spark, x - glow/2, y - glow/2, glow, glow);
    }
    fire.globalCompositeOperation = 'source-over';
    fire.globalAlpha = 1;
  });
  new ResizeObserver(() => {
    if (!emberCanvas.clientWidth || !emberCanvas.clientHeight) return;
    emberCanvas.width = Math.round(emberCanvas.clientWidth * Math.min(devicePixelRatio, 1.5));
    emberCanvas.height = Math.round(emberCanvas.clientHeight * Math.min(devicePixelRatio, 1.5));
  }).observe(emberCanvas);

  // Fighters step out beside the ending: hovering or focusing a roster tile
  // plays that fighter's select-screen animation on their side. The atlas
  // pages are large, so they load on first use and only the three most
  // recent fighters stay in memory.
  const selection = globalThis.WorldBelow?.selection;
  const champions = [...below.querySelectorAll('.champion')].map(canvas => {
    return {canvas, ctx: canvas.getContext('2d'), fighter: null, started: 0, fading: 0};
  });
  const atlases = new Map();
  // A small canvas for each figure's soft shadow, stretched when drawn.
  const umbra = document.createElement('canvas');
  umbra.width = 228;
  umbra.height = 289;
  const umbraCtx = umbra.getContext('2d');
  function pages(fighter) {
    let images = atlases.get(fighter.id);
    atlases.delete(fighter.id);
    if (!images) {
      const load = path => {
        const image = new Image();
        image.decoding = 'async';
        image.src = 'assets/ui/select/' + path;
        return image;
      };
      images = {atlas: load(fighter.clip.image), secondPage: fighter.clip.secondPage && load(fighter.clip.secondPage)};
    }
    atlases.set(fighter.id, images);
    while (atlases.size > 3) {
      const [oldest, expired] = atlases.entries().next().value;
      if (champions.some(champion => champion.fighter?.id === oldest)) break;
      atlases.delete(oldest);
      for (const image of Object.values(expired)) image?.removeAttribute('src');
    }
    return images;
  }
  function paintChampion(champion, now) {
    const {canvas, ctx, fighter} = champion;
    if (!canvas.clientHeight) return;
    const height = Math.round(Math.min(1108, canvas.clientHeight * Math.min(devicePixelRatio, 1.5)));
    if (canvas.height !== height) {
      canvas.height = height;
      canvas.width = Math.round(height * 864 / 1108);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!fighter) return;
    const clip = fighter.clip;
    const {atlas, secondPage} = pages(fighter);
    let pose = paused ? 0 : selection.poseAt(clip, now - champion.started);
    const onSecond = clip.secondPage && pose >= clip.framesPerPage;
    let source = onSecond ? secondPage : atlas;
    let cell = onSecond ? pose - clip.framesPerPage : pose;
    // Hold the opening stance while the second page is still loading.
    if (!source?.complete || !source.naturalWidth) {
      if (!atlas.complete || !atlas.naturalWidth) return;
      source = atlas;
      cell = 0;
    }
    const [w, h] = clip.cell;
    const sx = (cell % clip.columns)*w, sy = Math.floor(cell/clip.columns)*h;
    // A soft dark shadow of the figure goes down first, so the same amount of
    // scene shows through on both sides, whether the figure stands over the
    // dark cavern or in front of the bright Orb.
    umbraCtx.globalCompositeOperation = 'source-over';
    umbraCtx.clearRect(0, 0, umbra.width, umbra.height);
    umbraCtx.filter = 'blur(4px)';
    umbraCtx.drawImage(source, sx, sy, w, h, 6, 6, umbra.width - 12, umbra.height - 12);
    umbraCtx.filter = 'none';
    umbraCtx.globalCompositeOperation = 'source-in';
    umbraCtx.fillStyle = '#0a0612';
    umbraCtx.fillRect(0, 0, umbra.width, umbra.height);
    ctx.globalAlpha = 0.7;
    ctx.drawImage(umbra, 0, 0, umbra.width, umbra.height, -canvas.width*6/(umbra.width-12), -canvas.height*6/(umbra.height-12), canvas.width*umbra.width/(umbra.width-12), canvas.height*umbra.height/(umbra.height-12));
    ctx.globalAlpha = 1;
    ctx.drawImage(source, sx, sy, w, h, 0, 0, canvas.width, canvas.height);
    // Light the figure from the Orb's side and sink its legs into shadow.
    const toOrb = canvas.classList.contains('left');
    ctx.globalCompositeOperation = 'source-atop';
    const glow = ctx.createLinearGradient(toOrb ? canvas.width : 0, 0, toOrb ? 0 : canvas.width, 0);
    glow.addColorStop(0, 'rgba(255,165,60,0.28)');
    glow.addColorStop(0.6, 'rgba(255,165,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shade = ctx.createLinearGradient(0, canvas.height*0.45, 0, canvas.height);
    shade.addColorStop(0, 'rgba(40,12,58,0)');
    shade.addColorStop(1, 'rgba(40,12,58,0.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  let championFrame;
  function championLoop(now) {
    championFrame = null;
    for (const champion of champions) {
      if (champion.fighter && champion.fading && now > champion.fading) {
        champion.fighter = null;
        champion.fading = 0;
      }
      paintChampion(champion, now);
    }
    if (!document.hidden && champions.some(c => c.fighter && (c.fading || !paused || !pages(c.fighter).atlas.complete))) {
      championFrame = requestAnimationFrame(championLoop);
    }
  }
  function summon(link) {
    const fighter = selection?.tiles.find(tile => tile?.id === link.dataset.fighter);
    if (!fighter?.clip) return;
    const index = [...below.querySelectorAll('.roster button')].indexOf(link);
    const champion = champions[index < 3 ? 0 : 1];
    if (champion.fighter !== fighter || champion.fading) {
      if (champion.fighter !== fighter) champion.started = performance.now();
      champion.fighter = fighter;
    }
    champion.fading = 0;
    champion.canvas.classList.add('shown');
    if (!championFrame) championFrame = requestAnimationFrame(championLoop);
  }
  function dismiss(link) {
    const index = [...below.querySelectorAll('.roster button')].indexOf(link);
    const champion = champions[index < 3 ? 0 : 1];
    champion.canvas.classList.remove('shown');
    // Keep drawing through the fade, then let the fighter go.
    champion.fading = performance.now() + 500;
    if (champion.fighter && !championFrame) championFrame = requestAnimationFrame(championLoop);
  }
  for (const link of below.querySelectorAll('.roster button')) {
    link.addEventListener('click', () => {
      dismiss(link);
    });
    link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') summon(link); });
    link.addEventListener('focus', () => summon(link));
    link.addEventListener('pointerleave', () => dismiss(link));
    link.addEventListener('blur', () => dismiss(link));
  }
  function resumeChampions() {
    if (!document.hidden && !championFrame && champions.some(champion => champion.fighter)) {
      championFrame = requestAnimationFrame(championLoop);
    }
  }
  window.addEventListener('site-motion', resumeChampions);
  document.addEventListener('visibilitychange', resumeChampions);

  // Frost on the camera's glass: a pale rim and branching crystals that
  // grow thicker towards the edges. Drawn once from fixed seeds.
  const frost = document.createElement('canvas');
  frost.width = 960;
  frost.height = 540;
  const rime = frost.getContext('2d');
  const rim = rime.createRadialGradient(480, 270, 140, 480, 270, 560);
  rim.addColorStop(0, 'rgba(214,234,255,0)');
  rim.addColorStop(0.55, 'rgba(214,234,255,0.16)');
  rim.addColorStop(1, 'rgba(228,242,255,0.85)');
  rime.fillStyle = rim;
  rime.fillRect(0, 0, 960, 540);
  rime.strokeStyle = 'rgba(238,248,255,0.55)';
  rime.lineCap = 'round';
  function branch(x, y, angle, length, depth) {
    const ex = x + Math.cos(angle)*length, ey = y + Math.sin(angle)*length;
    rime.lineWidth = 1.1 - depth*0.25;
    rime.beginPath();
    rime.moveTo(x, y);
    rime.lineTo(ex, ey);
    rime.stroke();
    if (depth < 3) {
      branch(ex, ey, angle + 0.6 + random()*0.2, length*0.5, depth + 1);
      branch(ex, ey, angle - 0.6 - random()*0.2, length*0.5, depth + 1);
      branch(ex, ey, angle + (random() - 0.5)*0.3, length*0.7, depth + 1);
    }
  }
  // Frost gathers thickly at the edges and leaves the middle clear.
  for (let i = 0; i < 1400; i++) {
    const x = random()*960, y = random()*540;
    const edge = Math.max(Math.abs(x - 480)/480, Math.abs(y - 270)/270);
    if (random() > edge**5) continue;
    branch(x, y, random()*Math.PI*2, 3 + random()*10*edge, 0);
  }

  function weather(progress, state, onward, gust, third, chill, fourth, bleed, fifth, end) {
    layer.classList.toggle('active', state.fog + state.rain + gust.wind + chill.frost + chill.breeze + bleed.drip + bleed.flood + end.dark + end.rush + end.glow > 0);
    if (!layer.classList.contains('active')) return;
    const {width, height} = layer;
    brush.clearRect(0, 0, width, height);
    brush.globalAlpha = state.fog;
    brush.fillStyle = '#120b20c7';
    brush.fillRect(0, 0, width, height);
    // The same cloud texture crosses the camera at three depths.
    brush.globalAlpha = state.fog*0.62;
    for (let i = 0; i < 3; i++) {
      const span = 1480 + i*360;
      const shift = (progress * (i+1) * 530) % span;
      const y = height*(0.36 + i*0.33 - progress*1.19);
      for (let x = shift-span; x < width; x+=span) {
        brush.drawImage(fog, x, y, span, span*fog.height/fog.width);
      }
    }
    brush.globalAlpha = state.rain;
    brush.strokeStyle = '#b9e3ff85';
    brush.beginPath();
    for (const drop of drops) {
      const y = (drop.y + progress*(2.5 + drop.depth*3)) % 1 * (height+45) - 45;
      const x = drop.x*(width+height*0.15) - y*0.15;
      const length = 6 + drop.depth*26;
      brush.moveTo(x, y);
      brush.lineTo(x-length*0.15, y+length);
    }
    brush.stroke();
    if (gust.wind) gustLayer(width, height, onward, gust);
    if (chill.frost + chill.breeze) frostLayer(width, height, third, chill);
    if (bleed.drip + bleed.flood) bloodLayer(width, height, fourth, bleed);
    if (end.dark + end.rush + end.glow) fallLayer(width, height, fifth, end);
    brush.globalAlpha = 1;
  }
  function fallLayer(width, height, fifth, end) {
    // Hope's street goes dark...
    brush.globalAlpha = end.dark*0.88;
    brush.fillStyle = '#050208';
    brush.fillRect(0, 0, width, height);
    brush.globalCompositeOperation = 'lighter';
    // ...sparks rush upwards past the camera as it falls...
    for (const item of fallSparks) {
      const y = height*(1.15 - ((fifth*(2 + item.depth*3) + item.y) % 1)*1.3);
      const length = (20 + item.depth*130)*end.rush*height/540;
      const x = item.x*width;
      const streak = brush.createLinearGradient(0, y, 0, y + length);
      streak.addColorStop(0, 'rgba(255,214,150,0.9)');
      streak.addColorStop(1, 'rgba(255,120,30,0)');
      brush.globalAlpha = end.rush*(0.3 + 0.7*item.depth);
      brush.strokeStyle = streak;
      brush.lineWidth = 0.6 + item.depth*1.8;
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x, y + length);
      brush.stroke();      const head = (4 + item.depth*10)*height/540;
      brush.drawImage(spark, x - head/2, y - head/2, head, head);
    }
    // ...and a golden light swells from below.
    const light = brush.createRadialGradient(width*0.6, height*1.15, 0, width*0.6, height*1.15, height*1.3);
    light.addColorStop(0, 'rgba(255,170,70,0.85)');
    light.addColorStop(0.5, 'rgba(200,90,30,0.3)');
    light.addColorStop(1, 'rgba(120,40,60,0)');
    brush.globalAlpha = end.glow;
    brush.fillStyle = light;
    brush.fillRect(0, 0, width, height);
    brush.globalCompositeOperation = 'source-over';
  }
  function bloodLayer(width, height, fourth, bleed) {
    // Drops run down from the top, each starting a little after the last.
    for (const item of bloodDrips) {
      const start = 0.03 + item.y*0.35;
      const grow = Math.min(1, Math.max(0, (fourth - start) / (0.25 + item.depth*0.25)));
      const size = (1.5 + item.depth*4.5)*height/540;
      const head = grow**0.8 * height*(0.7 + item.depth*0.6);
      drawDrip(brush, item.x*width, 0, head, size, bleed.drip, item.phase);
    }
    drawPool(brush, width, height*(0.04 + 0.14*Math.min(1, fourth*3)), bleed.drip, 0.6);
    // Then the frame floods red, darkest from the top.
    const flood = brush.createLinearGradient(0, 0, 0, height);
    flood.addColorStop(0, '#2a0003');
    flood.addColorStop(1, '#5c0008');
    brush.globalAlpha = bleed.flood*0.8;
    brush.fillStyle = flood;
    brush.fillRect(0, 0, width, height);
  }
  function frostLayer(width, height, third, chill) {
    // An icy veil, then frost closing in from the edges of the glass.
    brush.globalAlpha = chill.frost*0.3;
    brush.fillStyle = '#9cc4ea';
    brush.fillRect(0, 0, width, height);
    brush.globalAlpha = chill.frost;
    brush.drawImage(frost, 0, 0, width, height);
    // Cold air and ice race right to left across the camera.
    brush.globalAlpha = chill.breeze*0.5;
    for (let i = 0; i < 2; i++) {
      const span = 1700 + i*500;
      const shift = (third * (i+2) * 1300) % span;
      for (let x = -shift; x < width; x += span) {
        brush.drawImage(coldFog, x, height*(0.2 + i*0.42), span, height*0.4);
      }
    }
    for (const current of frostStreams) {
      const points = trail(current, third*7, 0.06, 20, width, height)
        .map(point => point && [width - point[0], point[1]]);
      thread(brush, points, 0.8 + current.depth*3.5, chill.breeze*(0.05 + current.depth*0.2));
    }
    brush.fillStyle = '#eef8ff';
    for (const item of frostCrystals) {
      const {x, y, glint, size} = keeperEffects.crystal(item, third*30, width, height);
      // Fast crystals are drawn as short streaks along their path.
      const streak = 3 + item.depth*14;
      brush.globalAlpha = chill.breeze*(0.3 + item.depth*0.6)*(0.5 + 0.5*glint);
      brush.fillRect(x, y - size/3, streak, Math.max(0.6, size*0.6));
    }
  }
  function gustLayer(width, height, onward, gust) {
    // The gust: mist and streaks race sideways, carrying leaves with them.
    brush.globalAlpha = gust.wind*0.45;
    brush.fillStyle = '#0d0c18';
    brush.fillRect(0, 0, width, height);
    for (let i = 0; i < 2; i++) {
      const span = 1700 + i*500;
      const shift = (onward * (i+2) * 1400) % span;
      brush.globalAlpha = gust.wind*(0.55 - i*0.2);
      for (let x = shift-span; x < width; x+=span) {
        brush.drawImage(fog, x, height*(0.18 + i*0.4), span, height*0.42);
      }
    }
    // Threads of air rush past, longest and brightest for the nearest.
    for (const current of gustStreams) {
      thread(brush, trail(current, onward*7, 0.06, 20, width, height),
        0.8 + current.depth*4, gust.wind*(0.06 + current.depth*0.24));
    }
    // Leaves are drawn with two fading copies behind them for motion blur.
    for (const item of gustLeaves) {
      for (const lag of [0.06, 0.03, 0]) {
        drawLeaf(brush, item, keeperEffects.leaf(item, onward*9 - lag, width, height),
          gust.wind*(lag ? 0.25 : 1), Math.min(1, width/height)*0.9);
      }
    }
    brush.globalAlpha = 1;
  }

  function render() {
    const progress = Math.min(1, Math.max(0, scrollY / distance));
    const onward = Math.min(1, Math.max(0, (scrollY - distance) / climb));
    const state = keeperEffects.descent(progress);
    const gust = keeperEffects.gust(onward);
    const third = Math.min(1, Math.max(0, (scrollY - distance - climb) / descend));
    const chill = keeperEffects.chill(third);
    const fourth = Math.min(1, Math.max(0, (scrollY - distance - climb - descend) / plunge));
    const bleed = keeperEffects.bleed(fourth);
    const fifth = Math.min(1, Math.max(0, (scrollY - distance - climb - descend - plunge) / sink));
    const end = keeperEffects.fall(fifth);
    main.classList.toggle('cinematic', !reduced.matches);
    const set = (element, key, value) => element.style.setProperty('--'+key, value);
    set(main, 'zoom', 1 + state.departure*0.62);
    set(main, 'title', state.title);
    // The later scenes stay pinned to the screen until the last one.
    const pinnedEnd = distance + climb + descend + plunge + sink;
    const pinned = Math.min(scrollY, pinnedEnd);
    const cityStory = state.story * gust.leave;
    set(city, 'lift', pinned - distance + 'px');
    set(city, 'street', state.street);
    set(city, 'distance', 1 + (1-state.arrival)*0.29 + gust.sweep*0.1);
    set(city, 'story', cityStory);
    set(city, 'rise', 50*(1-state.story) - 40*(1-gust.leave) + 'px');
    set(temple, 'lift', pinned - distance - climb + 'px');
    set(temple, 'street', 1);
    const templeStory = gust.story * chill.leave;
    set(temple, 'distance', 1 + (1-gust.settle)*0.16 + chill.reveal*0.08);
    set(temple, 'story', templeStory);
    set(temple, 'rise', 50*(1-gust.story) - 40*(1-chill.leave) + 'px');
    set(lab, 'lift', pinned - distance - climb - descend + 'px');
    set(lab, 'street', 1);
    const labStory = chill.story * bleed.leave;
    set(lab, 'distance', 1 + (1-chill.settle)*0.12 + bleed.reveal*0.06);
    set(lab, 'story', labStory);
    set(lab, 'rise', 50*(1-chill.story) - 40*(1-bleed.leave) + 'px');
    set(hunger, 'lift', pinned - distance - climb - descend - plunge + 'px');
    set(hunger, 'street', 1);
    const hungerStory = bleed.story * end.leave;
    set(hunger, 'distance', 1 + (1-bleed.settle)*0.1 + end.rush*0.14);
    set(hunger, 'story', hungerStory);
    set(hunger, 'rise', 50*(1-bleed.story) - 40*(1-end.leave) + 'px');
    set(below, 'lift', pinned - distance - climb - descend - plunge - sink + 'px');
    set(below, 'street', 1);
    set(below, 'distance', 1 + (1-end.settle)*0.22);
    set(below, 'story', end.story);
    set(below, 'rise', 50*(1-end.story) + 'px');
    // The sanctuary rises into view from the bottom, under the golden light.
    const dawn = end.reveal*135 - 35;
    set(below, 'rise-mask', end.reveal < 1 ? `linear-gradient(0deg,#000 ${dawn.toFixed(2)}%,transparent ${(dawn+35).toFixed(2)}%)` : 'none');
    below.classList.toggle('away', !reduced.matches && !end.reveal);
    below.classList.toggle('met', end.story > 0.6);
    // Hope's street appears from the top down, behind the running blood.
    const stain = bleed.reveal*135 - 35;
    set(hunger, 'bleed-mask', bleed.reveal < 1 ? `linear-gradient(180deg,#000 ${stain.toFixed(2)}%,transparent ${(stain+35).toFixed(2)}%)` : 'none');
    hunger.classList.toggle('away', !reduced.matches && !bleed.reveal);
    // The lab shows through as the frost melts from the middle outwards.
    const thaw = chill.reveal*150 - 30;
    set(lab, 'thaw-mask', chill.reveal < 1 ? `radial-gradient(ellipse at 66% 42%,#000 ${thaw.toFixed(2)}%,transparent ${(thaw+30).toFixed(2)}%)` : 'none');
    lab.classList.toggle('away', !reduced.matches && !chill.reveal);
    // The temple is uncovered from left to right behind the gust.
    const edge = gust.sweep*160 - 60;
    // Once a scene is fully shown its mask is dropped, so the animation
    // inside it is not re-masked every frame.
    set(temple, 'sweep-mask', gust.sweep < 1 ? `linear-gradient(100deg,#000 ${edge.toFixed(2)}%,transparent ${(edge+50).toFixed(2)}%)` : 'none');
    temple.classList.toggle('away', !reduced.matches && !gust.sweep);
    weather(progress, state, onward, gust, third, chill, fourth, bleed, fifth, end);
    rain.style.opacity = state.arrival * (1 - gust.sweep);
    rainMotion.show(state.arrival > 0 && gust.sweep < 1);
    windMotion.show(reduced.matches || (gust.sweep > 0 && chill.reveal < 1));
    chillMotion.show(reduced.matches || (chill.reveal > 0 && bleed.reveal < 1));
    bloodMotion.show(reduced.matches || (bleed.reveal > 0 && end.reveal < 1));
    emberMotion.show(end.reveal > 0 && scrollY < atlas.offsetTop);
    opening.inert = !reduced.matches && !state.title;
    city.inert = !reduced.matches && !cityStory;
    temple.inert = !reduced.matches && !templeStory;
    lab.inert = !reduced.matches && !labStory;
    hunger.inert = !reduced.matches && !hungerStory;
    below.inert = !reduced.matches && !end.story;
    // The chapter rail marks the scene that is more than half arrived.
    const anchors = [0, distance, distance + climb, distance + climb + descend, distance + climb + descend + plunge, pinnedEnd, atlas.offsetTop];
    let current = 0;
    for (let i = 1; i < anchors.length; i++) {
      if (scrollY >= anchors[i] - (anchors[i] - anchors[i-1])*0.4) current = i;
    }
    if (!chapterLinks[current].hasAttribute('aria-current')) {
      for (const link of chapterLinks) link.removeAttribute('aria-current');
      chapterLinks[current].setAttribute('aria-current', 'location');
    }
    const onScreen = reduced.matches ? progress < 1 : state.street < 1;
    if (onScreen !== visible) {
      visible = onScreen;
      refresh();
    }
  }

  function measure() {
    // The wrappers are never transformed, so their anchors remain in normal flow.
    distance = city.offsetTop;
    climb = temple.offsetTop - distance;
    descend = lab.offsetTop - distance - climb;
    plunge = hunger.offsetTop - lab.offsetTop;
    sink = below.offsetTop - hunger.offsetTop;
    layer.width = Math.round(layer.height * innerWidth / innerHeight);
    render();
  }

  const veil = document.createElement('div');
  veil.className = 'veil';
  document.body.append(veil);
  let cut;
  function cancel() {
    cancelAnimationFrame(travel);
    clearTimeout(cut);
    veil.classList.remove('shut');
    target = null;
  }
  function navigate(event) {
    if (event.currentTarget.closest('#profile')) profile.close();
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || reduced.matches) return;
    // Links to other pages leave normally.
    if (!event.currentTarget.hash || event.currentTarget.pathname !== location.pathname) return;
    event.preventDefault();
    cancel();
    target = document.querySelector(event.currentTarget.hash);
    const start = scrollY;
    const end = target === opening ? 0 : target.offsetTop;
    // Back to the Keeper, or more than one scene away: cut straight there
    // through a brief fade instead of replaying every scene on the way.
    if (target === opening || Math.abs(end - start) > distance*1.5) {
      const arrival = target;
      veil.classList.add('shut');
      cut = setTimeout(() => {
        window.scrollTo({top: end, behavior: 'instant'});
        render();
        history.pushState(null, '', '#'+arrival.id);
        arrival.focus({preventScroll:true});
        veil.classList.remove('shut');
        target = null;
      }, 360);
      return;
    }
    // Each scene passed adds the same travel time.
    const duration = 1800 * Math.max(1, Math.abs(end - start) / distance);
    const begin = performance.now();
    function step(now) {
      const t = Math.min(1, (now-begin)/duration);
      window.scrollTo(0, start + (end-start)*t*t*(3-2*t));
      if (t < 1) {
        travel = requestAnimationFrame(step);
      } else {
        render();
        history.pushState(null, '', '#'+target.id);
        target.focus({preventScroll:true});
        target = null;
      }
    }
    travel = requestAnimationFrame(step);
  }
  for (const link of document.querySelectorAll('.enter,.back,.chapters a')) link.addEventListener('click',navigate);
  for (const type of ['wheel','touchstart','pointerdown','keydown','popstate']) {
    window.addEventListener(type, cancel, {passive:true});
  }
  reduced.addEventListener('change', () => { cancel(); measure(); });
  window.addEventListener('scroll', render, {passive:true});
  window.addEventListener('resize', measure);
  new ResizeObserver(measure).observe(opening);
  measure();
})();
