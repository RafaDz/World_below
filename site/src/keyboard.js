(() => {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;

  const keys = {};
  const KEYMAP = [
    { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', hp: 'KeyU', hk: 'KeyI', lp: 'KeyJ', lk: 'KeyK', bl: 'KeyL', run: 'Space', orb: 'KeyO' },
    { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', hp: 'Numpad4', hk: 'Numpad5', lp: 'Numpad1', lk: 'Numpad2', bl: 'Numpad3', run: 'Numpad0', orb: 'Numpad6' },
  ];
  function keysRaw(i) {
    const m = KEYMAP[i], o = {};
    for (const k in m) o[k] = keys[m[k]] ? 1 : 0;
    if (o.l && o.r) o.l = o.r = 0;
    return o;
  }

  if (isNode) module.exports = { keys, KEYMAP, keysRaw };
  else (globalThis.WorldBelow ??= {}).keyboard = { keys, KEYMAP, keysRaw };
})();
