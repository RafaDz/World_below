// Smoke that billows over the atlas while it zooms into an arena, hiding the
// enlarged map before the arena pop-up opens.
const atlasSmoke = (() => {
  'use strict';
  const tau = Math.PI * 2;

  // One soft, lumpy cloud drawn once and reused for every puff.
  function puffSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 256;
    const brush = sprite.getContext('2d');
    let seed = 91;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    // Many small lumps, lighter on top like smoke lit from above.
    for (let i = 0; i < 70; i++) {
      const angle = random() * tau, reach = Math.sqrt(random()) * 78;
      const x = 128 + Math.cos(angle) * reach, y = 128 + Math.sin(angle) * reach;
      const radius = 14 + random() * 34 * (1 - reach / 120);
      const light = 0.45 + 0.55 * (1 - (y - 50) / 156) * random();
      const tone = [Math.round(70 + 90 * light), Math.round(58 + 72 * light), Math.round(78 + 88 * light)].join(',');
      const glow = brush.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, 'rgba(' + tone + ',.22)');
      glow.addColorStop(0.6, 'rgba(' + tone + ',.08)');
      glow.addColorStop(1, 'rgba(' + tone + ',0)');
      brush.fillStyle = glow;
      brush.fillRect(0, 0, 256, 256);
    }
    return sprite;
  }

  function create(canvas, ease, drawCover) {
    const ctx = canvas.getContext('2d');
    const sprite = puffSprite();
    let puffs = [], density = 0, fade = null, frame = 0, last = 0;

    function resize() {
      const scale = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function draw(now) {
      const dt = Math.min(50, now - (last || now)) / 1000;
      last = now;
      if (fade) {
        const t = Math.max(0, (now - fade.start) / fade.duration);
        density = fade.from + (fade.to - fade.from) * ease(t);
        if (t >= 1) { fade.done(); fade = null; }
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (drawCover) {
        drawCover(ctx, sprite, density, now);
      } else {
        ctx.fillStyle = 'rgba(14,9,20,' + (density * 0.5).toFixed(3) + ')';
        ctx.fillRect(0, 0, innerWidth, innerHeight);
      }
      for (const puff of puffs) {
        puff.age += dt;
        puff.x += puff.vx * dt; puff.y += puff.vy * dt;
        puff.vx *= 1 - dt * 0.8; puff.vy = puff.vy * (1 - dt * 0.8) - dt * 8;
        puff.size += puff.grow * dt;
        puff.spin += puff.turn * dt;
        const life = Math.min(1, puff.age / 0.35) * Math.max(0, 1 - puff.age / puff.span);
        const alpha = life * (0.35 + density * 0.4) * puff.weight;
        if (alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(puff.x, puff.y);
        ctx.rotate(puff.spin);
        ctx.drawImage(sprite, -puff.size / 2, -puff.size / 2, puff.size, puff.size);
        ctx.restore();
      }
      puffs = puffs.filter(puff => puff.age < puff.span);
      canvas.hidden = density <= 0.001 && !puffs.length && !fade;
      frame = canvas.hidden ? 0 : requestAnimationFrame(draw);
    }
    function wake() {
      if (frame) return;
      resize();
      canvas.hidden = false;
      last = 0;
      frame = requestAnimationFrame(draw);
    }

    // Puffs roll outward from a point on screen and keep spreading.
    function burst(x, y, count = 22) {
      const reach = Math.max(innerWidth, innerHeight);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * tau, speed = reach * (0.06 + Math.random() * 0.22);
        puffs.push({
          x: x + Math.cos(angle) * 30, y: y + Math.sin(angle) * 30,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.7,
          size: reach * (0.1 + Math.random() * 0.16), grow: reach * (0.12 + Math.random() * 0.16),
          spin: Math.random() * tau, turn: (Math.random() - 0.5) * 0.9,
          age: -Math.random() * 0.25, span: 1.6 + Math.random() * 1.1, weight: 0.55 + Math.random() * 0.45
        });
      }
      wake();
    }

    // Change the overall cover from its current level to `to` over `duration` ms.
    function to(level, duration) {
      fade?.done();
      return new Promise(done => {
        fade = {from: density, to: level, start: performance.now(), duration, done};
        wake();
      });
    }

    function clear() {
      fade?.done();
      fade = null; puffs = []; density = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.hidden = true;
      cancelAnimationFrame(frame);
      frame = 0;
    }

    addEventListener('resize', () => { if (frame) resize(); });
    return {burst, to, clear};
  }
  return {create};
})();
