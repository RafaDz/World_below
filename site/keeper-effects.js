// Coordinates refer to the 1859 x 846 sanctuary painting.
const keeperEffects = (() => {
  const tau = Math.PI * 2;

  // Start the mechanism gently as the light comes up.
  function angles(time) {
    const t = Math.max(0, time - 2);
    const travel = t - 1 + Math.exp(-t);
    return [travel * 0.062, -travel * 0.034];
  }

  function rings(ctx, time) {
    ctx.save();
    ctx.translate(1295, 202);
    ctx.scale(1, 1.055);
    const rotation = angles(time);
    // The painted crossbars and diagonal braces sit in front of the tracks.
    for (const [index, radius, count] of [[0, 165, 60], [1, 223, 88]]) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = tau * i / 8;
        const gap = i % 2 ? 0.045 : 0.091;
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 240, a + gap, a + tau / 8 - gap);
      }
      ctx.clip();
      ctx.rotate(rotation[index]);
      for (let i = 0; i < count; i++) {
        ctx.rotate(tau / count);
        const major = i % 4 === 0;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0.013, tau / count - 0.013);
        ctx.lineWidth = major ? 4 : 2;
        ctx.strokeStyle = '#ffad45';
        ctx.stroke();
        ctx.fillStyle = major ? '#fff5bb' : '#f7a53d';
        ctx.fillRect(radius - (major ? 6 : 3), -1, major ? 12 : 6, 2);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Generate one seamless strip of multi-scale value noise at startup.
  function fogTexture() {
    const tile = document.createElement('canvas');
    tile.width = 512;
    tile.height = 96;
    const brush = tile.getContext('2d');
    const pixels = brush.createImageData(tile.width, tile.height);
    let seed = 417;
    const field = new Float32Array(512 * 96);
    const smooth = t => t*t*(3-2*t);
    for (const size of [32, 16, 8, 4, 2, 1]) {
      const cols = 512 / size;
      const grid = Float32Array.from({length: cols * (96 / size + 1)}, () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296 - 0.5;
      });
      for (let y = 0; y < 96; y++) {
        const row = Math.floor(y / size) * cols;
        const v = smooth(y % size / size);
        for (let x = 0; x < 512; x++) {
          const col = Math.floor(x / size);
          const u = smooth(x % size / size);
          const sample = r => grid[r + col]*(1-u) + grid[r + (col+1)%cols]*u;
          field[y*512+x] += ((1-v)*sample(row) + v*sample(row+cols))*Math.sqrt(size);
        }
      }
    }
    field.forEach((value, i) => {
      const fade = Math.sin(Math.PI * Math.floor(i/512) / 95);
      pixels.data.set([195, 153, 220, Math.max(0, 1.5 + value)*29*fade*fade], i*4);
    });
    brush.putImageData(pixels, 0, 0);
    return tile;
  }

  function mist(ctx, tile, time, front) {
    const width = front ? 1440 : 1920;
    const offset = (time * (front ? 27 : 13)) % width;
    const y = (front ? 615 : 479) + 9*Math.sin(time*0.39);
    for (let x = offset - width; x < 1859; x += width) {
      ctx.drawImage(tile, x, y, width, front ? 133 : 213);
    }
  }

  // Loose mantle ends hang from the elbows. Wind travels down each fold,
  // with no displacement at the seam and maximum drag at the free tip.
  function fold(t, time, side) {
    const wave = Math.sin(2.2*time - 5*t + side) + 0.36*Math.sin(3.7*time - 8*t);
    return 77 + 38*t + t*t*(22 + side*12*wave);
  }

  function mantle(ctx, time) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(1295, 372);
      ctx.scale(side, 1);
      const length = side === 1 ? 209 : 226;
      const fabric = ctx.createLinearGradient(81, 0, 149, 0);
      fabric.addColorStop(0, '#100914');
      fabric.addColorStop(0.48, '#241024');
      fabric.addColorStop(0.73, '#471e30');
      fabric.addColorStop(1, '#170c1d');
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const t = i/48;
        ctx.lineTo(fold(t,time,side), length*t);
      }
      ctx.strokeStyle = '#c16c30';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      for (let i = 48; i >= 0; i--) {
        const t = i/48;
        ctx.lineTo(fold(t,time,side) - 32*(1-t**4), length*t);
      }
      ctx.fillStyle = fabric;
      ctx.fill();
      ctx.restore();
    }
  }

  function intro(time) {
    return [2.5, 3.2, 3.7, 5.1].map(start => Math.max(0, Math.min(1, (time-start)/0.9)));
  }
  function ramp(progress, from, to) {
    const x = Math.min(1, Math.max(0, (progress-from)/(to-from)));
    return x*x*(3-2*x);
  }
  // Every layer follows the same scroll position, including on the way back.
  function descent(progress) {
    const ease = (from, to) => ramp(progress, from, to);
    return {
      departure: ease(0, 0.72),
      title: 1 - ease(0.01, 0.29),
      street: ease(0.34, 0.68),
      fog: ease(0.12, 0.5) * (1 - ease(0.5, 0.89)),
      rain: ease(0.45, 0.68) * (1 - ease(0.73, 1)),
      arrival: ease(0.38, 1),
      story: ease(0.69, 0.98)
    };
  }
  // Second leg: a gust carries the camera from the street to Hui's temple.
  // The street's story leaves before the temple's arrives.
  function gust(progress) {
    const ease = (from, to) => ramp(progress, from, to);
    return {
      leave: 1 - ease(0, 0.2),
      wind: ease(0.06, 0.42) * (1 - ease(0.68, 0.97)),
      sweep: ease(0.22, 0.8),
      settle: ease(0.3, 1),
      story: ease(0.74, 0.98)
    };
  }
  // Third leg: frost closes over the temple, then melts from the middle to
  // show the cryo lab. The temple's story leaves before the lab's arrives.
  function chill(progress) {
    const ease = (from, to) => ramp(progress, from, to);
    return {
      leave: 1 - ease(0, 0.2),
      frost: ease(0.05, 0.45) * (1 - ease(0.62, 0.95)),
      breeze: ease(0.1, 0.4) * (1 - ease(0.7, 1)),
      reveal: ease(0.35, 0.85),
      settle: ease(0.4, 1),
      story: ease(0.76, 0.98)
    };
  }
  // Last leg: blood runs down over the lab and Hope's street is uncovered
  // from the top behind it. The lab's story leaves before Hope's arrives.
  function bleed(progress) {
    const ease = (from, to) => ramp(progress, from, to);
    return {
      leave: 1 - ease(0, 0.2),
      drip: ease(0.03, 0.2) * (1 - ease(0.72, 0.95)),
      flood: ease(0.3, 0.55) * (1 - ease(0.68, 0.95)),
      reveal: ease(0.35, 0.85),
      settle: ease(0.4, 1),
      story: ease(0.76, 0.98)
    };
  }
  // A drop of blood that beads at the top of the frame, runs down, slows and
  // fades, then starts again somewhere else. Heights are fractions of the frame.
  function drip(item, seconds) {
    const period = 5 + item.depth * 4;
    const run = seconds / period + item.phase;
    const lap = Math.floor(run);
    const t = run - lap;
    const fall = Math.min(1, Math.max(0, (t - 0.15) / 0.65));
    return {
      x: (item.x + lap * 0.371) % 1,
      head: (0.2 + item.depth * 0.55) * (1 - (1 - fall) ** 2),
      bulb: Math.min(1, t / 0.15),
      alpha: 1 - Math.min(1, Math.max(0, (t - 0.8) / 0.2)),
      // The bead lets go once the run has stopped, and falls away.
      drop: Math.min(1, Math.max(0, (t - 0.8) / 0.2))
    };
  }
  // The last fall, from Hope's street down to the Orb: his street goes dark,
  // sparks rush up past the camera, a golden light swells from below and the
  // sanctuary rises into view.
  function fall(progress) {
    const ease = (from, to) => ramp(progress, from, to);
    return {
      leave: 1 - ease(0, 0.2),
      dark: ease(0.05, 0.35) * (1 - ease(0.55, 0.85)),
      rush: ease(0.1, 0.35) * (1 - ease(0.6, 0.9)),
      glow: ease(0.3, 0.6) * (1 - ease(0.75, 1)),
      reveal: ease(0.4, 0.85),
      settle: ease(0.4, 1),
      story: ease(0.78, 0.98)
    };
  }
  // An ember rising from the glowing stairs, swaying as it climbs and
  // burning out before it reaches the top.
  function ember(item, seconds, w, h) {
    const period = 5 + item.depth * 6;
    const run = seconds / period + item.phase;
    const lap = Math.floor(run);
    const t = run - lap;
    const x = (((item.x + lap * 0.293) % 1) + 1) % 1;
    return {
      x: x * w + Math.sin(seconds * (0.6 + item.depth) + item.phase * 3) * w * 0.02,
      y: h * (1.05 - t * (0.75 + item.depth * 0.4)),
      size: 0.6 + item.depth * 1.8,
      alpha: Math.sin(Math.PI * t) * (0.4 + 0.6 * item.depth)
    };
  }
  // A heart at about 70 beats a minute: a strong beat, then a softer echo.
  function heartbeat(seconds) {
    const t = seconds % 0.86;
    return Math.exp(-((t / 0.06) ** 2)) + 0.6 * Math.exp(-(((t - 0.28) / 0.07) ** 2));
  }
  // An ice crystal carried right to left on the cold breeze, sinking slowly
  // and catching the light now and then.
  function crystal(item, seconds, width, height) {
    const run = item.x - seconds * (0.015 + item.depth * 0.04);
    const lap = Math.floor(run);
    const across = run - lap;
    // Laps count down as the crystal travels left, so wrap from both sides.
    const sink = ((item.y + seconds * (0.008 + item.depth * 0.015) + lap * 0.618) % 1 + 1) % 1;
    return {
      x: across * (width + 40) - 20,
      y: sink * height + Math.sin(seconds * 0.6 + item.phase) * height * 0.01,
      glint: Math.max(0, Math.sin(seconds * (2 + item.depth * 3) + item.phase * 3)) ** 3,
      size: 0.8 + item.depth * 2.2
    };
  }
  // Wind strength rises and falls in gusts, between about 0.55 and 1.
  function gustiness(seconds) {
    return 0.55 + 0.45 * (0.5 + 0.5*Math.sin(seconds*0.45)) * (0.5 + 0.5*Math.sin(seconds*0.27 + 1));
  }
  // A maple leaf carried left to right. It speeds up and slows down, sinks a
  // little, flutters and tumbles about two axes. `seconds` may be real time
  // or scroll-driven, so the same leaf can replay in reverse.
  function leaf(item, seconds, width, height) {
    const speed = 0.06 + item.depth * 0.12;
    // Always moving forward: the surge term never outweighs the steady drift.
    const run = item.x + speed * (seconds + 0.8*Math.sin(seconds*0.5 + item.phase));
    const lap = Math.floor(run);
    const across = run - lap;
    const flutter = Math.sin(seconds*(1.9 + item.depth) + item.phase);
    const row = ((item.y + lap*0.381) % 1) * 0.85 + across * 0.14;
    return {
      x: across * (width + 160) - 80,
      y: row*height + flutter*height*0.03*(0.6 + item.depth) + Math.sin(seconds*0.7 + item.phase*2)*height*0.02,
      angle: item.phase + seconds*(0.8 + item.depth*1.6)*(item.phase > 3.14 ? 1 : -1) + flutter*0.4,
      tiltX: Math.cos(seconds*(1.6 + item.depth*1.4) + item.phase),
      tiltY: Math.cos(seconds*(1.1 + item.depth*0.9) + item.phase*1.7),
      size: 6 + item.depth * 14
    };
  }
  // A thread of moving air, as a fraction of the frame. It waves gently as it
  // travels; `lap` changes when it wraps back to the left edge.
  function stream(item, seconds) {
    const run = item.x + seconds * (0.09 + item.depth * 0.16);
    const x = run - Math.floor(run);
    return {
      x,
      lap: Math.floor(run),
      y: item.y + 0.035*Math.sin(x*7 + seconds*0.9 + item.phase) + 0.012*Math.sin(x*19 + item.phase*2)
    };
  }
  // Air circling Hui in the 1672 x 941 temple painting: an arc of the
  // painted swirl whose radius breathes as it turns.
  function swirl(index, seconds) {
    return {
      radius: 420 + index * 28,
      head: index * 2.39 + seconds * (0.22 + (index % 4) * 0.05),
      length: 0.7 + (index * 0.37) % 0.9,
      alpha: (0.1 + 0.06*Math.sin(seconds*0.8 + index)) * gustiness(seconds + index*0.4),
      wobble: angle => 1 + 0.05*Math.sin(angle*3 + index)
    };
  }
  // Time-based travel keeps the same fall speed at different display rates.
  function raindrop(drop, seconds, width, height) {
    const length = 5 + drop.depth ** 2 * 23;
    const fall = drop.y + seconds * (0.65 + drop.depth * 1.15);
    const y = (fall % 1) * (height + length) - length;
    const wind = 0.14 + 0.035 * Math.sin(seconds * 1.2 + drop.depth);
    const x = ((drop.x + Math.floor(fall)*0.618) % 1) * (width + height*0.18) - y*wind;
    return {x, y, length, wind};
  }

  // Cache the fire inside the painted rim. Feather the edge before the
  // four metal supports so they remain stationary throughout the turn.
  function createOrb(hall) {
    const x = 1291, y = 215, radius = 130;
    const core = document.createElement('canvas');
    core.width = core.height = radius * 2;
    const brush = core.getContext('2d');
    brush.drawImage(hall, radius - x, radius - y);
    const mask = brush.createRadialGradient(radius, radius, 98, radius, radius, radius);
    mask.addColorStop(0, '#000');
    mask.addColorStop(1, 'transparent');
    brush.globalCompositeOperation = 'destination-in';
    brush.fillStyle = mask;
    brush.fillRect(0, 0, core.width, core.height);

    return function drawOrb(ctx, seconds) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(seconds * tau / 24);
      ctx.drawImage(core, -radius, -radius);
      ctx.restore();
    };
  }

  function paintScene(ctx, hall, keeper, fog, time, drawOrb) {
    function light(x,y,r,color,opacity) {
      const glow = ctx.createRadialGradient(x,y,0,x,y,r);
      glow.addColorStop(0,color);
      glow.addColorStop(1,color+'00');
      ctx.globalAlpha = opacity;
      ctx.fillStyle = glow;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function reveal(start,duration) {
      const t = Math.max(0,Math.min(1,(time-start)/duration));
      return t*t*(3-2*t);
    }
    const pulse = (1 + Math.sin(time*1.45))/2;
    ctx.fillStyle = 'black';
    ctx.fillRect(0,0,1859,846);
    ctx.save();
    ctx.globalAlpha = reveal(0.65,3.8);
    ctx.drawImage(hall,0,0);
    drawOrb?.(ctx, time);
    ctx.globalAlpha = reveal(1.8,2.6)*0.53;
    rings(ctx,time);
    ctx.globalAlpha = reveal(1,3)*0.38;
    mist(ctx,fog,time,false);
    ctx.globalCompositeOperation = 'lighter';
    const strength = reveal(0.5,2.5);
    light(1295,215,350,'#ff861d',strength*(0.07+0.18*pulse));
    for (const [x,y] of [[935,506],[1621,488],[1088,535],[1482,529]]) {
      light(x,y,72,'#ff9f35',strength*(0.24+0.05*Math.sin(time*6+x)+0.04*Math.sin(time*11+y)));
    }
    ctx.restore();
    ctx.save();
    ctx.translate(1295,669);
    ctx.scale(1,0.1);
    light(0,0,222,'#090413',0.98);
    ctx.restore();
    // Keep the hem fixed on the stair and use the same scale on both axes.
    ctx.globalAlpha = reveal(0.58,3.1);
    mantle(ctx,time);
    ctx.drawImage(keeper,1116,143,358,537);
    ctx.save();
    ctx.globalAlpha = reveal(1.6,3)*0.31;
    mist(ctx,fog,time,true);
    ctx.globalCompositeOperation = 'lighter';
    for (const x of [1287,1304]) {
      light(x,202,14,'#ff6600',reveal(0,1)*(0.4+0.23*pulse));
      light(x,202,4,'#ffe49a',reveal(0,0.85));
    }
    for (let i=0;i<105;i++) {
      const age = (i*0.618 + time/(5+i%9))%1;
      const x = 660+i*137%1199 + Math.sin(time*0.6+i)*23 - age*48;
      const y = 820 - i*83%405 - age*420;
      const a = Math.sin(Math.PI*age)*reveal(2,3);
      light(x,y,6,'#ff6910',a*0.38);
      light(x,y,1.8+i%3,'#ffb552',a);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  return {createOrb, paintScene, angles, rings, fogTexture, mist, fold, mantle, intro, descent, gust, chill, crystal, bleed, drip, heartbeat, fall, ember, gustiness, leaf, stream, swirl, raindrop};
})();
if (typeof module !== 'undefined') module.exports = keeperEffects;
