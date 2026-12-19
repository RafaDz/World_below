// Move list and input glyphs for the Settings screen.
// An input is a list of steps; a step is a list of tokens pressed together.
// Tokens: F B D U (directions, shown facing right) and hp lp hk lk bl run orb.
// Rendered as steps joined by → and simultaneous tokens joined by +.
(() => {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;
  const { CHARS } = isNode ? require('./fighters.js') : globalThis.WorldBelow.fighters;
  const { MOVES } = isNode ? require('./moves.js') : globalThis.WorldBelow.moves;
  const { KEYMAP } = isNode ? require('../keyboard.js') : globalThis.WorldBelow.keyboard;

  // Facing right: forward is right, back is left.
  const DIRECTION_KEY = { F: 'r', B: 'l', D: 'd', U: 'u' };
  const KEY_LABEL = code => ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Space' })[code]
    ?? code.replace(/^Key/, '').replace(/^Numpad/, 'Num ');
  // Standard (Xbox) layout, as read by src/gamepad.js.
  const PAD = { F: '→', B: '←', D: '↓', U: '↑', hp: 'Y', hk: 'B', lp: 'X', lk: 'A', bl: 'RT', run: 'LB', orb: 'RB' };

  const DEVICES = {
    p1: { label: 'Player 1 keyboard', kind: 'key', glyph: t => KEY_LABEL(KEYMAP[0][DIRECTION_KEY[t] ?? t]) },
    p2: { label: 'Player 2 keyboard', kind: 'key', glyph: t => KEY_LABEL(KEYMAP[1][DIRECTION_KEY[t] ?? t]) },
    pad: { label: 'Controller', kind: 'pad', glyph: t => PAD[t] },
  };

  const BASIC = [
    { group: 'Movement', rows: [
      { label: 'Walk', input: [['F']], tag: 'hold', note: 'Hold back to walk away.' },
      { label: 'Run', input: [['F', 'run']], tag: 'hold' },
      { label: 'Crouch', input: [['D']], tag: 'hold' },
      { label: 'Jump', input: [['U']] },
      { label: 'Front flip', input: [['F', 'U']] },
      { label: 'Back flip', input: [['B', 'U']] },
      { label: 'Block', input: [['bl']], tag: 'hold' },
      { label: 'Crouch block', input: [['D', 'bl']], tag: 'hold', note: 'Low attacks must be blocked crouching.' },
    ] },
    { group: 'Attacks', rows: [
      { label: 'High punch', input: [['hp']], note: 'Misses a crouching opponent.' },
      { label: 'Low punch', input: [['lp']] },
      { label: 'High kick', input: [['hk']], note: 'Misses a crouching opponent.' },
      { label: 'Low kick', input: [['lk']] },
      { label: 'Uppercut', input: [['D', 'hp']], note: 'Launches.' },
      { label: 'Crouch punch', input: [['D', 'lp']] },
      { label: 'Crouch kick', input: [['D', 'lk']], note: 'Low.' },
      { label: 'Sweep', input: [['B', 'lk']], note: 'Low. Knocks down.' },
      { label: 'Roundhouse', input: [['B', 'hk']] },
      { label: 'Jump punch', input: [['hp']], tag: 'air' },
      { label: 'Jump kick', input: [['hk']], tag: 'air' },
    ] },
  ];
  const COMBOS = [
    { label: 'Chain combo', input: [['hp'], ['hp'], ['lk'], ['hk']], note: 'Each hit does 10% less damage than the one before.' },
    { label: 'Juggle', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['D', 'hp']], note: 'Finish the chain, then uppercut as they fall.' },
    { label: 'Re-chain juggle', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['lp'], ['hp'], ['hp']], note: 'Finish the chain, then start a new one as they fall. 7 hits.' },
    { label: 'Air juggle', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['F', 'U'], ['hk']], note: 'Jump forward and kick as they fall. 5 hits.' },
    { label: 'Jump-in juggle', input: [['F', 'U'], ['hp'], ['hp'], ['hp'], ['lk'], ['hk']], then: [['D', 'hp']],
      note: 'Jump punch on the way in, the chain, then uppercut as they fall. 6 hits.' },
    { label: 'Launcher loop', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['D', 'lp'], ['hp'], ['hp'], ['lk'], ['hk']],
      note: 'Crouch punch as they fall, then the chain again. Repeat the chain once more for 13 hits.' },
    { label: 'Corner juggle', tag: 'corner', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['D', 'hp'], ['hp'], ['hp'], ['lk'], ['hk']],
      note: 'Uppercut against the wall and chain again, then Low punch, High punch, Second punch, Shin kick, Launcher. 14 hits.' },
    { label: 'Double uppercut', tag: 'corner', input: [['D', 'hp']], then: [['D', 'hp']], note: 'Against the wall the uppercut juggles into itself.' },
  ];
  // The presses that reach each chain move a special can cancel from.
  const CHAIN_TO = { hp2: [['hp'], ['hp']], c3: [['hp'], ['hp'], ['lk']] };
  const TABS = [['basic', 'Basic'], ['specials', 'Specials'], ['orb', 'Orb'], ['combos', 'Combos']];

  const displayName = ch => ch.name[0] + ch.name.slice(1).toLowerCase();

  function specialInput(s) {
    const steps = s.seq.map(token => [token]);
    if (s.holdDown) { const button = steps.pop(); steps[steps.length - 1].push(...button); }
    return steps;
  }

  function moveList(id) {
    const ch = CHARS[id];
    const basic = BASIC.map(group => ({ ...group, rows: [...group.rows] }));
    // Fighter-specific basics carry their input on the fighter's commands.
    const own = (ch.commands ?? []).filter(c => c.input)
      .map(c => ({ label: MOVES[c.move].label, note: MOVES[c.move].note, input: c.input, tag: c.tag }));
    if (own.length) basic.push({ group: displayName(ch) + ' only', rows: own });

    const specials = ch.specials.map(s => ({ label: MOVES[s.move].label, note: MOVES[s.move].note, input: specialInput(s) }));
    if (ch.airSpecial) {
      const a = ch.airSpecial, hold = { down: 'D', fwd: 'F', back: 'B' }[a.hold];
      specials.push({ label: MOVES[a.move].label, note: MOVES[a.move].note, input: [[...(hold ? [hold] : []), a.button]], tag: 'air' });
    }
    const special = move => specialInput(ch.specials.find(sp => sp.move === move));
    // A cancel from a special shows that special's own command as the starter.
    const cancels = Object.entries(ch.specialCancels ?? {}).map(([from, move]) => ({
      label: MOVES[from].label + ' » ' + MOVES[move].label, input: CHAIN_TO[from] ?? special(from),
      then: special(move), note: 'On hit, enter the command straight away.' }));
    const blockCancels = ch.blockCancel ? [{
      label: 'Chain » ' + MOVES[ch.blockCancel.move].label, input: [['hp']], then: [['B'], ['B']],
      note: 'When a chain punch or kick is blocked, tap Back twice to slip away.' }] : [];

    const orb = [];
    if (ch.orbMove) orb.push({ label: MOVES[ch.orbMove].label, note: MOVES[ch.orbMove].note, input: [['orb']], tag: 'full orb' });
    if (ch.orbDownMove) orb.push({ label: MOVES[ch.orbDownMove].label, note: MOVES[ch.orbDownMove].note, input: [['D', 'orb']], tag: 'full orb' });

    return {
      basic,
      specials: [{ group: 'Special moves', rows: specials }],
      orb: [{ group: 'Orb’s energy', rows: orb,
        footer: 'The Orb fills as you take damage, block or land combo follow-ups. Unused charge carries between rounds.' }],
      combos: [{ group: 'Chains', rows: COMBOS }, ...(cancels.length ? [{ group: 'Special cancels', rows: cancels }] : []),
        ...(blockCancels.length ? [{ group: 'Block cancels', rows: blockCancels }] : []),
        ...(ch.combos?.length ? [{ group: displayName(ch) + ' juggles', rows: ch.combos }] : [])],
    };
  }

  // Plain-text form of an input, for tests and screen readers: "D → D → S + I".
  const inputText = (steps, device) => steps.map(step => step.map(DEVICES[device].glyph).join(' + ')).join(' → ');

  const api = { DEVICES, TABS, KEY_LABEL, moveList, inputText, displayName };
  if (isNode) module.exports = api;
  else (globalThis.WorldBelow ??= {}).controls = api;
})();
