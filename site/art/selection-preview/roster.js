(() => {
  'use strict';

  // Heights share the original mockup's floor and keep the reference pack's
  // relative stature for fighters that do not have a drawn clip yet.
  const roster = [
    ['arghal', 'Arghal', 'Arghal', 523],
    ['destiny', 'Destiny', 'Destiny', 503],
    ['ergo', 'Ergo', 'Ergo', 503],
    ['forge', 'Forge', 'Forge', 503],
    ['george', 'George', 'George', 507],
    ['hope', 'Hope', 'Hope', 503],
    ['hui', 'Hui', 'Hui', 458],
    ['jean-paul', 'Jean Paul', 'Jean_Paul', 503],
    ['mara-voss', 'Dr Mara Voss', 'Dr_Mara_Voss', 503],
    ['mortis', 'Mortis', 'Mortis', 503],
    ['guardian', 'The Guardian', 'The_Guardian', 520],
    ['stinger', 'Stinger', 'Stinger', 514],
    ['thorg', 'Thorg', 'Thorg', 530],
    ['veronica', 'Veronica', 'Veronica', 503],
    ['keeper', 'The Keeper', 'The_Keeper', 510]
  ];

  // Timed 60 Hz atlas cells from each clip.json. The draw origin is in cell pixels.
  const clips = {
    'arghal': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/arghal/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 9, 10, 11, 12, 9, 10, 11, 12, 13, 14, 15, 1],
      ticks: [39, 3, 3, 4, 4, 3, 4, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 11]
    },
    'destiny': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/destiny/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [52, 4, 3, 2, 1, 2, 3, 8, 1, 2, 2, 5, 6, 7, 6, 7]
    },
    'ergo': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/ergo/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 7, 8, 9, 10, 11, 12, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [41, 4, 4, 4, 8, 5, 4, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 7, 7]
    },
    'forge': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/forge/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
      ticks: [42, 3, 3, 4, 3, 6, 3, 3, 3, 4, 6, 5, 5, 5, 5, 5, 11, 2, 2, 2, 2, 4, 3, 2, 3, 3]
    },
    'george': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/george/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [46, 4, 4, 4, 4, 5, 7, 4, 4, 5, 6, 6, 18, 4, 5, 9]
    },
    'hope': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/hope/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 9, 8, 7, 6, 5, 4, 3, 2, 1],
      ticks: [48, 2, 2, 2, 2, 2, 4, 4, 4, 13, 2, 2, 2, 2, 2, 2, 17, 3, 3, 4, 3, 2, 2, 2, 6]
    },
    'hui': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/hui/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [44, 4, 4, 3, 4, 3, 3, 3, 3, 3, 14, 4, 6, 5, 5, 5]
    },
    'jean-paul': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/jean-paul/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
      ticks: [51, 3, 3, 3, 3, 3, 3, 4, 4, 4, 30, 3, 3, 3, 3, 3, 34, 4, 4, 4, 4, 4, 4, 3, 3, 2]
    },
    'mara-voss': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/mara-voss/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 3, 2, 5, 6, 7, 8, 9, 10, 11, 10, 9, 8, 12, 13, 5, 14, 15],
      ticks: [48, 2, 2, 3, 13, 1, 2, 2, 2, 2, 2, 2, 2, 44, 2, 1, 2, 2, 2, 2, 2, 2]
    },
    'mortis': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/mortis/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [48, 8, 4, 4, 26, 2, 3, 4, 5, 4, 5, 7, 4, 4, 4, 3]
    },
    'keeper': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/keeper/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [39, 5, 4, 4, 5, 6, 4, 4, 5, 20, 7, 5, 5, 5, 6, 9]
    },
    'guardian': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/guardian/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [38, 5, 5, 4, 3, 4, 9, 6, 19, 7, 4, 4, 5, 5, 6, 8]
    },
    'stinger': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/stinger/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [42, 4, 4, 4, 4, 7, 3, 2, 3, 3, 4, 4, 4, 4, 5, 10]
    },
    'thorg': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/thorg/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ticks: [42, 4, 4, 10, 2, 2, 6, 5, 15, 4, 4, 3, 3, 4, 5, 8]
    },
    'veronica': {
      cell: [864, 1108], origin: [432, 1054], columns: 4,
      density: 2, framesPerPage: 8, secondPage: 'animation/veronica/atlas-2.webp',
      poses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
      ticks: [48, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 2, 43, 2, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]
    }
  };

  const tiles = roster.map(entry => {
    if (!entry) return null;
    const [id, name, portraitFile, height] = entry;
    const clip = clips[id];
    return {
      id, name, height,
      portrait: ['arghal', 'forge', 'jean-paul', 'veronica', 'hope', 'mara-voss', 'mortis', 'destiny'].includes(id) ? 'animation/' + id + '/portrait.png' : '../../story/roster/detailed/' + portraitFile + '.png',
      neutral: clip?.density === 2 ? 'animation/' + id + '/neutral.png' : '../../old_art/art/roster-references/' + id + '/front-neutral.png',
      clip: clip && {
        ...clip, image: 'animation/' + id + '/atlas.webp',
        totalTicks: clip.ticks.reduce((total, duration) => total + duration, 0)
      }
    };
  });

  // Clockwise from the top of the Orb.
  const ring = [14, 2, 3, 6, 9, 8, 10, 11, 12, 13, 4, 5, 0, 1, 7];
  const ringStep = {
    KeyW: 1, KeyD: 1, ArrowUp: 1, ArrowRight: 1,
    KeyS: -1, KeyA: -1, ArrowDown: -1, ArrowLeft: -1
  };
  function stepRing(index, direction) {
    return ring[(ring.indexOf(index) + direction + ring.length) % ring.length];
  }

  function createSelection({ p1 = 'jean-paul', p2 = 'george' } = {}) {
    const columns = 5;
    const players = [p1, p2].map(id => ({
      index: tiles.findIndex(fighter => fighter?.id === id),
      locked: false
    }));
    if (players.some(player => player.index < 0)) throw new RangeError('Unknown roster ID');

    function pick(slot, index) {
      const player = players[slot];
      if (player.locked || !tiles[index] || player.index === index) return false;
      player.index = index;
      return true;
    }

    function move(slot, dx, dy) {
      const { index, locked } = players[slot];
      if (locked || Math.abs(dx) + Math.abs(dy) !== 1) return false;
      const rows = tiles.length / columns;
      let x = index % columns;
      let y = Math.floor(index / columns);
      for (let step = 1; step < (dx ? columns : rows); step++) {
        x = (x + dx + columns) % columns;
        y = (y + dy + rows) % rows;
        if (pick(slot, y * columns + x)) return true;
      }
      return false;
    }

    function setLocked(slot, locked) {
      players[slot].locked = locked;
    }

    function matchup() {
      if (!players.every(player => player.locked)) return null;
      return { p1: tiles[players[0].index].id, p2: tiles[players[1].index].id };
    }

    return { pick, move, setLocked, matchup, player: slot => ({ ...players[slot] }) };
  }

  function poseAt(clip, elapsed) {
    let tick = Math.floor(Math.max(0, elapsed) * 60 / 1000) % clip.totalTicks;
    for (let i = 0; i < clip.poses.length; i++) {
      if (tick < clip.ticks[i]) return clip.poses[i];
      tick -= clip.ticks[i];
    }
  }

  // Each panel pins its fighter. Mirror picks share the same images. Only
  // the last two fighters to leave both panels stay warm for backtracking.
  function createPreviewCache(panels, loadImage, { includeNeutral = false } = {}) {
    const recent = new Map();

    function dispose(images) {
      for (const image of Object.values(images)) {
        if (!image) continue;
        image.onload = image.onerror = null;
        image.removeAttribute('src');
      }
    }

    function release(panel) {
      const { fighter, images } = panel;
      if (!fighter) return;
      panel.fighter = panel.images = null;
      if (panels.some(other => other.images === images)) return;
      recent.set(fighter.id, images);
      if (recent.size > 2) {
        const [oldest, expired] = recent.entries().next().value;
        recent.delete(oldest);
        dispose(expired);
      }
    }

    function pick(panel, fighter) {
      if (panel.fighter === fighter) return;
      // Take a hit out of the queue before pushing the outgoing fighter.
      let images = recent.get(fighter.id) ??
        panels.find(other => other.fighter === fighter)?.images;
      recent.delete(fighter.id);
      release(panel);
      const clip = fighter.clip;
      if (!images) {
        images = {
          atlas: clip && loadImage(clip.image),
          secondPage: clip?.secondPage && loadImage(clip.secondPage),
          neutral: includeNeutral && loadImage(fighter.neutral)
        };
      }
      panel.fighter = fighter;
      panel.images = images;
      // Keep the CSS size fixed while drawing HD cels one-to-one.
      const density = clip?.density ?? 1;
      if (panel.canvas.width !== 432 * density) {
        panel.canvas.width = 432 * density;
        panel.canvas.height = 780 * density;
      }
    }

    function clear() {
      for (const panel of panels) {
        release(panel);
        panel.canvas.width = panel.canvas.height = 0;
      }
      recent.forEach(dispose);
      recent.clear();
    }

    return { pick, clear };
  }

  function drawClip(panel, elapsed) {
    const { canvas, ctx, fighter, images } = panel;
    const { atlas, secondPage, neutral } = images;
    const clip = fighter.clip;
    const density = clip?.density ?? 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.shadowColor = 'rgba(5, 3, 14, 0.65)';
    ctx.shadowBlur = 10 * density;
    ctx.shadowOffsetY = 4 * density;
    if (!clip) return null;
    const [w, h] = clip.cell, [x, y] = clip.origin;
    let pose = poseAt(clip, elapsed);
    const onSecond = clip.secondPage && pose >= clip.framesPerPage;
    let source = onSecond ? secondPage : atlas;
    let cell = onSecond ? pose - clip.framesPerPage : pose;
    // Hold the opening stance if a page is still loading or unavailable.
    if (!source?.naturalWidth) {
      source = atlas?.naturalWidth ? atlas : neutral;
      if (!source?.naturalWidth || (source === neutral &&
          (neutral.naturalWidth !== w || neutral.naturalHeight !== h))) return null;
      cell = pose = 0;
    }
    ctx.drawImage(source, (cell % clip.columns) * w, Math.floor(cell / clip.columns) * h, w, h,
      canvas.width / 2 - x, 638 * density - y, w, h);
    return pose;
  }

  const api = { tiles, ring, ringStep, stepRing, createSelection, poseAt, createPreviewCache, drawClip };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (globalThis.WorldBelow ??= {}).selection = api;
})();
