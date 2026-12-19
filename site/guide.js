(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const { DEVICES, TABS, moveList, inputText } = WorldBelow.controls;
  const profile = $('#profile'), moves = $('#moves'), reel = $('#reel');
  const bios = {
    forge: ['The sergeant', 'Forge can predict a suspect’s next move. He can’t refuse an order. Somewhere below the city he hopes to find a way to make his own decisions.', 'Armoured police android'],
    thorg: ['The blacksmith', 'In a workshop beneath the streets, Thorg turns scrap into limbs his neighbours can afford. Every repair risks another visit from Forge.', 'Bionic strength and a heavy hammer'],
    hui: ['The last monk', 'Hui trained Ergo in the mountain temple. Now his student wears the very technology Hui wants to erase.', 'Temple martial arts'],
    'jean-paul': ['The magnate', 'His medicine has kept him young for centuries. As it starts to fail, Jean Paul turns his fortune toward the search for the Orb.', 'Collector of ancient secrets'],
    arghal: ['The ancient hunter', 'An expedition found him in Arctic ice beside his longbow. Twenty thousand years have passed. The fire he commands still burns.', 'Longbow and fire'],
    hope: ['The hunter', 'Behind the dark glasses, Hope is listening for a heartbeat. The hunt for the Orb has drawn his favourite prey into one place.', 'Blood techniques and aerial attacks']
  };
  const { DEMO_FIGHTERS, badges } = siteUi;
  const DEVICE_LABELS = {p1: 'Keyboard P1', p2: 'Keyboard P2', pad: 'Controller'};
  const view = {fighter: 'hope', kind: 'basic', device: 'p1'};
  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  const fighterTabs = [...moves.querySelectorAll('.fighters button')];
  const kindTabs = TABS.map(([id, label]) => {
    const tab = element('button', '', label);
    tab.setAttribute('role', 'tab');
    tab.dataset.kind = id;
    tab.onclick = () => { view.kind = id; commands(); };
    return tab;
  });
  moves.querySelector('.kinds').append(...kindTabs);
  const deviceButtons = Object.keys(DEVICES).map(id => {
    const button = element('button', '', DEVICE_LABELS[id] ?? DEVICES[id].label);
    button.dataset.device = id;
    button.onclick = () => { view.device = id; commands(); };
    return button;
  });
  moves.querySelector('.device').append(...deviceButtons);
  for (const tab of fighterTabs) tab.onclick = () => { view.fighter = tab.dataset.fighter; commands(); };
  // Arrow keys move between the tabs of a tab list.
  for (const list of moves.querySelectorAll('[role=tablist]')) {
    list.addEventListener('keydown', event => {
      const tabs = [...list.children];
      const step = {ArrowRight: 1, ArrowLeft: -1}[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });
  }

  function inputBadges(steps) {
    const holder = element('span', 'keys');
    badges(steps, DEVICES[view.device].glyph).forEach((step, i) => {
      if (i) holder.append(element('i', 'next', '›'));
      step.forEach((label, j) => {
        if (j) holder.append(element('i', 'with', '+'));
        holder.append(element('kbd', label.length > 2 ? 'wide' : '', label));
      });
    });
    return holder;
  }
  function commands() {
    if (!DEMO_FIGHTERS.includes(view.fighter)) view.fighter = DEMO_FIGHTERS[0];
    moves.dataset.fighter = view.fighter;
    moves.dataset.device = view.device;
    for (const tab of fighterTabs) tab.setAttribute('aria-selected', String(tab.dataset.fighter === view.fighter));
    for (const tab of kindTabs) tab.setAttribute('aria-selected', String(tab.dataset.kind === view.kind));
    for (const button of deviceButtons) button.setAttribute('aria-pressed', String(button.dataset.device === view.device));
    const list = $('#commands');
    list.replaceChildren();
    let count = 0;
    for (const group of moveList(view.fighter)[view.kind]) {
      if (!group.rows.length) continue;
      list.append(element('h3', '', group.group));
      for (const row of group.rows) {
        count++;
        const item = element('div', 'move');
        const name = element('div', 'name');
        name.append(element('strong', '', row.label));
        if (row.tag) name.append(element('span', 'tag', row.tag));
        if (row.note) name.append(element('small', '', row.note));
        const input = element('div', 'input');
        const said = [row.input, row.then].filter(Boolean).map(steps => inputText(steps, view.device)).join(' then ');
        input.setAttribute('aria-label', said);
        input.append(inputBadges(row.input));
        if (row.then) {
          input.append(element('i', 'then', 'then'));
          input.append(inputBadges(row.then));
        }
        item.append(name, input);
        list.append(item);
      }
      if (group.footer) list.append(element('p', 'footer', group.footer));
    }
    if (!count) list.append(element('p', 'empty', 'No moves of this type yet.'));
  }
  function showMoves(id, tab) {
    view.fighter = id;
    view.kind = tab;
    commands();
    if (!moves.open) moves.showModal();
    moves.scrollTop = 0;
  }
  $('#guide').onclick = () => showMoves('hope','basic');
  const tiles = [...document.querySelectorAll('.roster button')];
  const arena = $('#arena');
  const number = n => String(n).padStart(2, '0');
  let selected = 0;

  function turn(dialog, update) {
    const previous = dialog.querySelector('.browse button:first-child, .pager button:first-child');
    const next = dialog.querySelector('.browse button:last-child, .pager button:last-child');
    previous.onclick = () => update(-1);
    next.onclick = () => update(1);
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') update(-1);
      if (event.key === 'ArrowRight') update(1);
    });
  }

  function meet(index) {
    selected = (index + tiles.length) % tiles.length;
    const tile = tiles[selected];
    const id = tile.dataset.fighter;
    const [title, bio, style] = bios[id];
    profile.dataset.fighter = id;
    const image = $('.portrait img');
    image.src = 'art/portrait-' + id + '.webp';
    image.alt = tile.textContent;
    $('.folio').textContent = 'Fighter ' + number(selected + 1);
    $('#fighter-name').textContent = tile.textContent;
    $('#profile .chapter').textContent = title;
    $('.bio').textContent = bio;
    $('.style').textContent = style;
    $('.browse span').textContent = number(selected + 1) + '  /  ' + number(tiles.length);
    $('#profile .back').href = tile.dataset.story;
    const special = $('.specials');
    special.hidden = !DEMO_FIGHTERS.includes(id);
    if (!special.hidden) {
      special.textContent = moveList(id).specials[0].rows[0].label + ' · View moves →';
      special.onclick = () => showMoves(id, 'specials');
    }
    if (!profile.open) profile.showModal();
    profile.scrollTop = 0;
    if (!paused) {
      image.decode().then(() => {
        if (profile.open && profile.dataset.fighter === id) {
          image.animate([{opacity:0.2,transform:'scale(1.045)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'});
        }
      }).catch(() => {});
    }
  }
  tiles.forEach((tile,i) => tile.onclick = () => meet(i));
  turn(profile, delta => meet(selected + delta));
  const clip = $('#reel video');
  const toggle = reel.querySelector('.toggle'), bigPlay = reel.querySelector('.big-play');
  const seek = reel.querySelector('.seek'), time = reel.querySelector('.time');
  function reelState() {
    const ended = clip.ended, playing = !clip.paused && !ended;
    const label = playing ? 'Pause' : ended ? 'Replay' : 'Play';
    toggle.textContent = playing ? '❚❚' : ended ? '↻' : '▶';
    bigPlay.textContent = ended ? '↻' : '▶';
    toggle.setAttribute('aria-label', label);
    bigPlay.setAttribute('aria-label', label);
    reel.classList.toggle('playing', playing);
    const duration = clip.duration || 16;
    if (!seek.matches(':active')) seek.value = Math.round(clip.currentTime / duration * 1000);
    seek.style.setProperty('--progress', seek.value / 10 + '%');
    if (!clip.error) time.textContent = siteUi.clock(clip.currentTime) + ' / ' + siteUi.clock(duration);
  }
  function playPause() {
    if (clip.paused || clip.ended) clip.play().catch(() => {});
    else clip.pause();
  }
  for (const event of ['play','pause','ended','timeupdate','loadedmetadata','seeked']) clip.addEventListener(event, reelState);
  clip.addEventListener('error', () => {
    reel.classList.remove('playing');
    time.textContent = 'Video unavailable in this browser';
  });
  toggle.onclick = bigPlay.onclick = playPause;
  clip.onclick = playPause;
  seek.oninput = () => {
    if (clip.duration) clip.currentTime = seek.value / 1000 * clip.duration;
    seek.style.setProperty('--progress', seek.value / 10 + '%');
  };
  $('#watch').onclick = () => {
    reel.showModal();
    clip.currentTime = 0;
    reelState();
    clip.play().catch(reelState);
  };
  reel.addEventListener('keydown', event => {
    if (event.key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); playPause(); }
  });
  reel.onclose = () => clip.pause();
  for (const dialog of [moves, profile, reel]) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  }

  const descriptions = {
    'rain-dark-city': 'Forge and Felix patrol the passage beneath the city lights.',
    'military-base': 'On the training grounds by the water, Destiny learned to fight again.',
    'forest-refuge': 'Behind these gates, George and the escaped chimeras built a home.',
    'thorg-workshop': 'Beneath the streets, the fires of Thorg’s workshop burn late into the night.',
    'martinez-cryo-lab': 'Cold light spills from the containment wing of the Chimera Project.',
    'guardian-approach': 'Beyond the last terrace lies the chamber of the Orb.',
    'world-heart': 'All the paths converge here, in the light of the Orb.'
  };
  const arenas = Object.keys(descriptions).map(id => WorldBelow.storyMapData.LOCATIONS[id]);
  const preview = $('.view video');
  let current = 0;
  let closing = false;

  const arenaMotion = $('.arena-motion');
  arenaMotion.onclick = () => changeMotion(!paused);
  function playback() {
    arenaMotion.textContent = paused ? 'Play motion' : 'Pause motion';
    arena.classList.toggle('still', paused);
    if (!paused && arena.open && !document.hidden) preview.play().catch(() => {});
    else preview.pause();
  }

  // Measure in viewport coordinates after showModal, when the map is locked.
  // The pop-up condenses slowly out of the smoke, and dissolves back into it.
  function travel(back) {
    const frames = [
      {opacity: 0, filter: 'blur(18px) brightness(.55)', transform: 'scale(.9) translateY(24px)'},
      {opacity: .7, filter: 'blur(5px) brightness(.85)', transform: 'scale(.97) translateY(6px)', offset: .55},
      {opacity: 1, filter: 'blur(0) brightness(1)', transform: 'none'}
    ];
    return arena.animate(back ? frames.reverse() : frames, {
      duration: back ? 650 : 1500, easing: back ? 'cubic-bezier(.5,0,.75,0)' : 'cubic-bezier(.22,.6,.3,1)'
    });
  }

  // Zoom the atlas toward a marker before its arena opens.
  const map = $('.map'), mapFrame = $('.map-frame');
  const smoke = atlasSmoke.create($('canvas.smoke'), siteUi.ease);
  const ZOOM = 2.5;
  let zoom = null, zooming = false;
  function zoomTo(index, duration) {
    const {x, y} = arenas[index];
    const shift = siteUi.zoomOrigin(x, y, ZOOM);
    const from = getComputedStyle(map).transform;
    zoom?.cancel();
    mapFrame.classList.add('zoomed');
    zoom = map.animate([{transform: from === 'none' ? 'none' : from},
      {transform: 'translate(' + shift.x + '%,' + shift.y + '%) scale(' + ZOOM + ')'}],
      {duration, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards'});
    return zoom.finished.catch(() => {});
  }
  async function zoomOut() {
    if (!zoom) return;
    if (!paused) {
      const from = getComputedStyle(map).transform;
      zoom.cancel();
      zoom = map.animate([{transform: from}, {transform: 'none'}], {duration: 760, easing: 'cubic-bezier(.4,0,.2,1)'});
      await zoom.finished.catch(() => {});
    }
    zoom?.cancel();
    zoom = null;
    mapFrame.classList.remove('zoomed');
  }

  async function visit(index) {
    if (closing || zooming) return;
    const first = !arena.open;
    current = (index + arenas.length) % arenas.length;
    if (!paused) {
      if (first) {
        // Smoke billows out of the marker and covers the map as it zooms in.
        zooming = true;
        const pin = markers[current].getBoundingClientRect();
        smoke.burst(pin.left + pin.width / 2, pin.top + pin.height / 2);
        smoke.to(1, 700);
        const zoomed = zoomTo(current, 900);
        // Open before the zoom ends so the pop-up forms inside the thickest smoke.
        await new Promise(done => setTimeout(done, 560));
        zooming = false;
        smoke.burst(innerWidth / 2, innerHeight / 2, 14);
        smoke.to(0, 2000);
      } else zoomTo(current, 500); // Behind the pop-up, so closing returns to this arena.
    }
    const {stageId, name} = arenas[current];
    $('.pager small').textContent = 'Arena ' + number(current + 1) + ' / ' + number(arenas.length);
    $('#arena-name').textContent = name;
    $('.location p').textContent = descriptions[stageId];
    const view = $('.view');
    // Hold the last image behind the incoming clip while it decodes.
    view.style.backgroundImage = first ? 'none' : 'url("' + preview.poster + '")';
    preview.poster = 'media/' + stageId + '.jpg';
    preview.src = 'media/' + stageId + '.mp4';
    preview.setAttribute('aria-label',name);
    if (first) {
      arena.classList.toggle('still', paused);
      arena.showModal();
    }
    playback();
    if (!paused) {
      if (first) travel(false);
      else preview.animate([{opacity:0,transform:'scale(1.06)'},{opacity:1,transform:'none'}],
        {duration:520,easing:'ease-out'});
    }
  }

  async function returnToMap(event) {
    event.preventDefault();
    if (closing) return;
    closing = true;
    if (!paused) {
      for (const animation of arena.getAnimations()) animation.cancel();
      arena.classList.add('departing');
      // The pop-up sinks back into smoke, which clears as the map zooms out.
      smoke.burst(innerWidth / 2, innerHeight / 2, 18);
      smoke.to(1, 600);
      await travel(true).finished.catch(() => {});
    }
    arena.close();
    arena.classList.remove('departing');
    if (paused) smoke.clear();
    else smoke.to(0, 1400);
    await zoomOut();
    closing = false;
  }
  arena.oncancel = returnToMap;
  arena.querySelector('form').onsubmit = returnToMap;
  $('.atlas-return').onclick = returnToMap;
  arena.onclick = event => {
    if (event.target !== arena) return;
    const rect = arena.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) returnToMap(event);
  };
  arena.onclose = playback;
  const markers = arenas.map(({x,y,name,label},i) => {
    const pin = document.createElement('button');
    pin.setAttribute('aria-label', name);
    pin.setAttribute('aria-haspopup','dialog');
    pin.style.left = x+'%';
    pin.style.top = y+'%';
    pin.dataset.number = number(i+1);
    const caption = document.createElement('span');
    caption.textContent = label;
    pin.append(caption);
    pin.onclick = () => visit(i);
    $('.map').append(pin);
    const key = document.createElement('button');
    key.textContent = number(i+1) + '  ' + label;
    key.onclick = pin.onclick;
    $('.legend').append(key);
    return pin;
  });
  turn(arena, delta => visit(current + delta));
  window.addEventListener('site-motion',playback);
  document.addEventListener('visibilitychange',playback);

  // Background theme, "Beneath the Iron Maw" (audio_source/music/README.md).
  // The song ends with its own fade-out, then repeats after a short pause.
  // Browsers only allow sound after a click or key press, so the music begins
  // with the visitor's first one, unless they turned the sound off on an
  // earlier visit. It fades out while the gameplay video plays with its own sound.
  const sound = $('#sound');
  const MUSIC_LEVEL = 0.55;
  let audio, music, loading;
  const wanted = () => sound.getAttribute('aria-pressed') === 'true';
  function mix() {
    if (!audio) return;
    const level = siteUi.musicLevel({on: wanted(), hidden: document.hidden,
      videoSound: !clip.paused && !clip.ended && !clip.muted && clip.volume > 0}) * MUSIC_LEVEL;
    music.gain.setTargetAtTime(level, audio.currentTime, level ? 1.2 : 0.35);
    if (level) audio.resume();
    else setTimeout(() => { if (audio && !music.gain.value && !wanted()) audio.suspend(); }, 2500);
  }
  function start() {
    if (loading) return loading;
    audio = new AudioContext();
    music = audio.createGain();
    music.gain.value = 0;
    music.connect(audio.destination);
    const file = new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'media/iron-maw.ogg' : 'media/iron-maw.mp3';
    loading = fetch(file).then(response => response.arrayBuffer())
      .then(data => audio.decodeAudioData(data))
      .then(buffer => {
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(music);
        source.start();
        mix();
      }).catch(() => {});
    return loading;
  }
  function setSound(on, remember) {
    sound.setAttribute('aria-pressed', String(on));
    sound.textContent = on ? 'Sound on' : 'Sound off';
    if (remember) try { localStorage.setItem('wb-sound', on ? 'on' : 'off'); } catch {}
    if (on) start();
    mix();
  }
  sound.onclick = () => setSound(!wanted(), true);
  let saved = null;
  try { saved = localStorage.getItem('wb-sound'); } catch {}
  if (saved !== 'off') {
    const first = event => {
      removeEventListener('pointerdown', first, true);
      removeEventListener('keydown', first, true);
      if (event.target !== sound && !wanted()) setSound(true, false);
    };
    addEventListener('pointerdown', first, true);
    addEventListener('keydown', first, true);
  }
  ['play','pause','ended','volumechange'].forEach(type => clip.addEventListener(type, mix));
  document.addEventListener('visibilitychange', mix);
})();
