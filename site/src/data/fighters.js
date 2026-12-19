(() => {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;

  const CHARS = {
    mortis: { name: 'MORTIS', style: 'Plague Doctor', el: 'venom', head: 'hood',
      orbMove: 'mortisOrbCombo', orbLine: 'You’re the ideal lab rat.',
      // Contact cel bounds in move units relative to the feet (ADR-016).
      hitBoxes: {
        clp: [16, -114, 63, 14],
        clk: [16, -85, 75, 34],
        sweep: [16, -25, 80, 17],
      },
      // Beak Headbutt » Smoke Rush chains one special into another (Second Opinion).
      specialCancels: { hp2: 'beakHeadbutt', c3: 'smokeRush', beakHeadbutt: 'smokeRush' },
      // Juggle routes after the shared launcher, shown in the move list (tests/sim.test.js).
      combos: [
        { label: 'Beak juggle', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['B'], ['F', 'hp']],
          note: 'Beak Headbutt as they fall. Cancel it into Smoke Rush for 6 hits.' },
        { label: 'Full Autopsy', input: [['hp'], ['hp'], ['lk'], ['hk'], ['hp'], ['hp']], then: [['B'], ['F', 'hp'], ['F'], ['F', 'hk']],
          note: 'Re-chain after the launcher, then Beak Headbutt into Smoke Rush. 8 hits.' },
        { label: 'Air Smoke Rush juggle', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['F', 'U'], ['F', 'hk']],
          note: 'Jump forward, then Forward + High Kick as they fall. Tight timing. 5 hits.' },
      ],
      look: { arms: 'sleeve', chest: 'closed', legs: 'tight', hands: 'bracer', flesh: '#8d7663' },
      skins: [{ label: 'Apothecary', main: '#655447', dark: '#302725', glow: '#b6d95f' },
              { label: 'Bone', main: '#d8d3c6', dark: '#8f897c', glow: '#b6d95f' }],
      specials: [{ seq: ['D', 'D', 'lp'], move: 'smokeTeleport', ai: 'close', strictDirections: true },
                 { seq: ['D', 'F', 'hp'], move: 'gasVial', ai: 'far', strictDirections: true },
                 { seq: ['F', 'F', 'hk'], move: 'smokeRush', ai: 'mid', strictDirections: true },
                 { seq: ['B', 'F', 'hp'], move: 'beakHeadbutt', ai: 'close', strictDirections: true }],
      airSpecial: { button: 'hk', hold: 'fwd', move: 'airSmokeRush' },
      commands: [{ move: 'airSmokeRush', command: 'Forward + High Kick in the air' },
                 { move: 'mortisOrbCombo', command: 'Orb at full energy' }] },
    // One colour: only the reviewed source palette exists, so a mirror match is identical.
    arghal: { name: 'ARGHAL', style: 'Archer', el: 'fire', head: 'band',
      orbMove: 'arghalOrbCombo', orbLine: 'The ice couldn’t kill me.',
      look: { arms: 'bare', chest: 'bare', legs: 'baggy', hands: 'wraps', flesh: '#c98f62' },
      skins: [{ label: 'Hunter', main: '#a8642e', dark: '#4a2c1c', glow: '#ffb347' }],
      specials: [{ seq: ['B', 'F', 'hp'], move: 'fireArrow', ai: 'far', strictDirections: true },
                 { seq: ['D', 'F', 'lk'], move: 'fireStamp', ai: 'mid' },
                 { seq: ['D', 'D', 'hp'], move: 'fireShoot', ai: 'mid', strictDirections: true },
                 { seq: ['D', 'B', 'hp'], move: 'fireShadow', ai: 'close', strictDirections: true },
                 { seq: ['F', 'F', 'hp'], move: 'fireFistJump', ai: 'close', strictDirections: true }],
      commands: [{ move: 'arghalOrbCombo', command: 'Orb at full energy' }] },
    // One colour: only the reviewed source palette exists. The left prosthesis swaps
    // legs when her cels are mirrored to face left (TF-102).
    destiny: { name: 'DESTINY', style: 'Augmented', el: 'energy', head: 'band',
      orbMove: 'destinyOrbCombo', orbLine: 'I’m bringing them home.',
      look: { arms: 'sleeve', chest: 'closed', legs: 'tight', hands: 'bracer', flesh: '#d9a07a' },
      skins: [{ label: 'Slate', main: '#3b4a78', dark: '#23283a', glow: '#ff31ad' }],
      specials: [{ seq: ['B', 'F', 'hp'], move: 'energyClap', ai: 'far', strictDirections: true },
                 { seq: ['D', 'F', 'hp'], move: 'kneeJump', ai: 'anti', strictDirections: true },
                 { seq: ['F', 'F', 'hk'], move: 'headDive', ai: 'mid', strictDirections: true },
                 { seq: ['D', 'D', 'hk'], move: 'spiralKick', ai: 'close', strictDirections: true }],
      commands: [{ move: 'destinyOrbCombo', command: 'Orb at full energy' }] },
    hope: { name: 'HOPE', style: 'Hunter', el: 'crimson', head: 'band', speed: 1.02, orbMove: 'orbStrike',
      // Down + Orb at full energy starts this instead of orbMove.
      orbDownMove: 'orbGroundCombo',
      // Run Down: the shin kick cancels into Step-in Elbow on a clean hit.
      specialCancels: { c3: 'stepInElbow' },
      // Juggle route after the shared launcher, shown in the move list (tests/sim.test.js).
      combos: [
        { label: 'Elbow juggle', input: [['hp'], ['hp'], ['lk'], ['hk']], then: [['B'], ['F', 'lp']],
          note: 'Step-in Elbow as they fall. 5 hits.' },
      ],
      // Shed the Coat: a blocked chain normal cancels into Coat Slip (tap Back twice).
      blockCancel: { move: 'coatSlip', from: ['lp', 'hp', 'hp2', 'c3', 'c4'] },
      look: { arms: 'sleeve', chest: 'closed', legs: 'tight', hands: 'bracer', flesh: '#956344' },
      skins: [{ label: 'Crimson', main: '#bc2227', dark: '#30232b', glow: '#ffd4c8' },
              { label: 'Violet', main: '#75269a', dark: '#261d36', glow: '#dcc8ff' },
              { label: 'Slate', main: '#805e60', dark: '#3a363a', glow: '#f6ded4' }],
      specials: [{ seq: ['F', 'F', 'hp'], move: 'crimsonPounce', ai: 'mid', strictDirections: true },
                 { seq: ['F', 'F', 'D', 'hk'], move: 'crimsonDive', ai: 'mid', strictDirections: true, holdDown: true,
                   command: 'Forward, Forward, Down + High Kick' },
                 { seq: ['B', 'F', 'hp'], move: 'silverBullet', ai: 'far' },
                 { seq: ['B', 'F', 'lp'], move: 'stepInElbow', ai: 'close', strictDirections: true },
                 { seq: ['D', 'F', 'lp'], move: 'bloodSpit', ai: 'mid' },
                 { seq: ['D', 'D', 'hk'], move: 'raiseBats', ai: 'far' }],
      airSpecial: { button: 'hk', hold: 'down', move: 'airHeelDrop' },
      commands: [
        { move: 'coatSlip', command: 'Tap Back twice', input: [['B'], ['B']] },
        { move: 'airHeelDrop', command: 'Down + high kick in the air' },
        { move: 'quickRise', command: 'Tap Jump on knockdown', input: [['U']], tag: 'on knockdown' },
      ] },
    ember: { name: 'EMBER', style: 'Fire', el: 'fire', head: 'band', look: { arms: 'bare', chest: 'vneck', legs: 'baggy', hands: 'wraps', flesh: '#d9a274' },
      skins: [{ label: 'Flame', main: '#f2a33a', dark: '#a8641c', glow: '#ffd27a' }, { label: 'Cinder', main: '#e2503a', dark: '#8c2a20', glow: '#ffb199' }, { label: 'Ash', main: '#e9e3d4', dark: '#9a927f', glow: '#ffcf70' }],
      specials: [{ seq: ['B', 'F', 'lp'], move: 'fireball', ai: 'far' }, { seq: ['F', 'F', 'hk'], move: 'flameDash', ai: 'mid' }, { seq: ['D', 'F', 'hp'], move: 'rising', ai: 'anti' }] },
    tide: { name: 'TIDE', style: 'Water', el: 'water', head: 'hood', look: { arms: 'sleeve', chest: 'closed', legs: 'tight', hands: 'bracer', flesh: '#c99a78' },
      skins: [{ label: 'Lagoon', main: '#38b6c9', dark: '#1c6f84', glow: '#a5f0ff' }, { label: 'Deep', main: '#4a78e6', dark: '#27438f', glow: '#bccdff' }, { label: 'Kelp', main: '#3fbf9a', dark: '#1f755c', glow: '#b4ffe6' }],
      specials: [{ seq: ['B', 'F', 'lp'], move: 'wave', ai: 'far' }, { seq: ['D', 'D', 'hp'], move: 'geyser', ai: 'far' }, { seq: ['F', 'F', 'lk'], move: 'slide', ai: 'mid' }] },
    volt: { name: 'VOLT', style: 'Storm', el: 'storm', head: 'crest', look: { arms: 'bare', chest: 'bare', legs: 'baggy', hands: 'wraps', flesh: '#b98558' },
      skins: [{ label: 'Spark', main: '#f5d33b', dark: '#9c7f14', glow: '#fff7b8' }, { label: 'Tempest', main: '#b06cf0', dark: '#6a379c', glow: '#ecd4ff' }, { label: 'Static', main: '#f0f0f5', dark: '#8b8b99', glow: '#9fd8ff' }],
      specials: [{ seq: ['B', 'F', 'hp'], move: 'bolt', ai: 'far' }, { seq: ['D', 'D', 'lk'], move: 'blink', ai: 'mid' }, { seq: ['F', 'F', 'hp'], move: 'storm', ai: 'mid' }] },
    shade: { name: 'SHADE', style: 'Venom', el: 'venom', head: 'horns', look: { arms: 'sleeve', chest: 'closed', legs: 'tight', hands: 'bracer', flesh: '#cfa98c' },
      skins: [{ label: 'Viper', main: '#8fd14f', dark: '#4c7a22', glow: '#e2ffb0' }, { label: 'Nightshade', main: '#9a5bd0', dark: '#55307a', glow: '#e6c8ff' }, { label: 'Blood moon', main: '#c9455e', dark: '#742336', glow: '#ffc0cc' }],
      specials: [{ seq: ['B', 'F', 'lp'], move: 'venom', ai: 'far' }, { seq: ['F', 'F', 'lp'], move: 'grab', ai: 'close' }, { seq: ['D', 'D', 'lp'], move: 'counter', ai: 'close' }] },
    zarek: { name: 'ZAREK', style: 'Cosmic', el: 'cosmic', head: 'alien', look: { arms: 'bare', chest: 'vneck', legs: 'baggy', hands: 'wraps', flesh: '#8fa6e8' },
      animations: { walk: [{ key: 'walk1', ticks: 8 }, { key: 'walk2', ticks: 8 }] },
      skins: [{ label: 'Nebula', main: '#1fa39a', dark: '#12645f', glow: '#ffe27a', skin: '#8fa6e8', skinDark: '#5d70ad', cape: '#c23b4a', capeDark: '#7d2230' },
              { label: 'Eclipse', main: '#4a7fd0', dark: '#2c4d85', glow: '#fff0a8', skin: '#b08fe6', skinDark: '#7459a8', cape: '#dc8a2e', capeDark: '#93581a' },
              { label: 'Void', main: '#93a4a6', dark: '#5c6a6c', glow: '#f0f4ff', skin: '#b4b8cc', skinDark: '#7b7f92', cape: '#a8868c', capeDark: '#6d5459' }],
      specials: [{ seq: ['B', 'F', 'hp'], move: 'beam', ai: 'far' }, { seq: ['F', 'F', 'lp'], move: 'elbow', ai: 'mid' }, { seq: ['D', 'F', 'hk'], move: 'triple', ai: 'anti' }] },
    krag: { name: 'KRAG', style: 'Forge', el: 'forge', head: 'horns', speed: 0.85, power: 1.15, look: { arms: 'bare', chest: 'bare', legs: 'baggy', hands: 'bracer', flesh: '#c98f62' },
      skins: [{ label: 'Forge', main: '#b3261e', dark: '#6e1612', glow: '#ffb347', cape: '#c98a3a' },
              { label: 'Ashen', main: '#8e7f7c', dark: '#57504e', glow: '#e8dccb', cape: '#b0a79a' },
              { label: 'Infernal', main: '#b8245a', dark: '#701436', glow: '#ff8a4a', cape: '#d0622e' }],
      specials: [{ seq: ['B', 'F', 'hp'], move: 'hammer', ai: 'mid' }, { seq: ['D', 'D', 'hp'], move: 'quake', ai: 'close' }, { seq: ['F', 'F', 'hp'], move: 'headbutt', ai: 'mid' }] },
  };
  const ELEMENT = {
    fire:  ['#ff8a2a', '#ffe08a'], water: ['#3fb8dc', '#d6f6ff'],
    storm: ['#f5e050', '#ffffff'], venom: ['#86d93f', '#e6ffb0'],
    cosmic: ['#c77dff', '#ffffff'], forge: ['#ff9a2a', '#ffe9a8'], crimson: ['#c9354b', '#ffd3ca'],
    energy: ['#ff31ad', '#ffdcf4'],
  };

  const skinOf = f => CHARS[f.ch].skins[f.skin];
  const elOf = f => ELEMENT[CHARS[f.ch].el];

  if (isNode) module.exports = { CHARS, skinOf, elOf };
  else (globalThis.WorldBelow ??= {}).fighters = { CHARS, skinOf, elOf };
})();
