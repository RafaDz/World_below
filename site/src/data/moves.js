(() => {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;
  const BEAM_STARTUP = 22;
  const BEAM_ACTIVE = 15;
  const POISON_CLOUD = { grow: 18, life: 150, fade: 30, poison: 210, impactSfx: 'venom' };
  const RUSH_TRAIL = { trailInterval: 2, trailLife: 30, trailOffsets: [[24, 7], [15, 63], [28, 120], [42, 187]] };

  /* ---------- Move data ----------
     su / ac / rc : startup, active, recovery frames
     hs / bs      : hitstun and blockstun given to the defender
     lvl          : high (misses crouchers), mid, low (must be crouch-blocked)
     box          : hitbox [x forward, y up(-), width, height] relative to the feet
     chain        : button -> next move, allowed after this move touches the opponent
     launch       : [vx, vy] puts the defender airborne (juggle state)            */
  const MOVES = {
    // ----- shared normals -----
    hp:    { label: 'High punch',    su: 5,  ac: 3,  rc: 9,  dmg: 5,  hs: 17, bs: 11, push: 5.5, lvl: 'high', box: [18, -158, 66, 26],  pose: 'punchHigh',  chain: { hp: 'hp2' } },
    hp2:   { label: 'Second punch',  su: 5,  ac: 3,  rc: 11, dmg: 5,  hs: 18, bs: 11, push: 5.5, lvl: 'high', box: [18, -158, 72, 26],  pose: 'punchHigh2', chain: { lk: 'c3' }, adv: 2.5 },
    c3:    { label: 'Shin kick',     su: 7,  ac: 3,  rc: 13, dmg: 6,  hs: 21, bs: 12, push: 5,   lvl: 'mid',  box: [18, -84, 76, 32],   pose: 'kickLow',    chain: { hk: 'c4' }, adv: 2.5 },
    c4:    { label: 'Launcher kick', su: 9,  ac: 4,  rc: 15, dmg: 8,  hs: 0,  bs: 14, push: 7,   lvl: 'mid',  box: [18, -172, 82, 64],  pose: 'kickHigh',   launch: [0.8, -15.5], adv: 5 },
    lp:    { label: 'Low punch',     su: 4,  ac: 3,  rc: 8,  dmg: 3,  hs: 15, bs: 10, push: 4.5, lvl: 'mid',  box: [18, -128, 62, 26],  pose: 'punchLow',   chain: { hp: 'hp' } },
    hk:    { label: 'High kick',     su: 8,  ac: 4,  rc: 14, dmg: 8,  hs: 20, bs: 13, push: 7,   lvl: 'high', box: [18, -166, 86, 30],  pose: 'kickHigh' },
    lk:    { label: 'Low kick',      su: 6,  ac: 3,  rc: 11, dmg: 6,  hs: 18, bs: 12, push: 6,   lvl: 'mid',  box: [18, -96, 80, 30],   pose: 'kickLow' },
    upper: { label: 'Uppercut',      su: 6,  ac: 5,  rc: 26, dmg: 15, hs: 0,  bs: 16, push: 8,   lvl: 'mid',  box: [10, -204, 58, 134], pose: 'uppercut',   launch: [4.5, -17.5], hitstop: 12, shake: 10 },
    sweep: { label: 'Sweep',         su: 9,  ac: 4,  rc: 22, dmg: 8,  hs: 0,  bs: 13, push: 6,   lvl: 'low',  box: [16, -34, 98, 34],   pose: 'sweep',      launch: [2.5, -6] },
    round: { label: 'Roundhouse',    su: 11, ac: 4,  rc: 22, dmg: 12, hs: 0,  bs: 15, push: 9,   lvl: 'high', box: [18, -172, 98, 38],  pose: 'round',      launch: [8, -8], shake: 6 },
    clk:   { label: 'Crouch kick',   su: 6,  ac: 3,  rc: 11, dmg: 4,  hs: 15, bs: 10, push: 5,   lvl: 'low',  box: [16, -36, 82, 30],   pose: 'crouchKick', crouch: true },
    clp:   { label: 'Crouch punch',  su: 5,  ac: 3,  rc: 9,  dmg: 3,  hs: 14, bs: 10, push: 4.5, lvl: 'mid',  box: [16, -92, 64, 26],   pose: 'crouchPunch', crouch: true },
    jp:    { label: 'Jump punch',    su: 5,  ac: 12, rc: 99, dmg: 7,  hs: 20, bs: 13, push: 5,   lvl: 'mid',  box: [8, -132, 62, 52],   pose: 'jumpPunch',  air: true },
    jk:    { label: 'Jump kick',     su: 5,  ac: 14, rc: 99, dmg: 9,  hs: 21, bs: 13, push: 6,   lvl: 'mid',  box: [8, -84, 76, 48],    pose: 'jumpKick',   air: true },

    // ----- Ember (fire) -----
    fireball:  { label: 'Fireball', note: 'Straight projectile.', su: 14, ac: 0, rc: 26, pose: 'throw', special: true, sfx: 'fire',
                 proj: { kind: 'orb', spd: 8.5, dmg: 9, chip: 2, hs: 20, bs: 14, push: 6, lvl: 'mid' } },
    flameDash: { label: 'Flame dash', note: 'Flying kick across the screen. Unsafe if blocked.', su: 8, ac: 10, rc: 24, dmg: 11, hs: 0, bs: 16, push: 7, lvl: 'mid',
                 box: [10, -124, 88, 54], pose: 'dashKick', launch: [7, -9], dash: 11, chip: 2, special: true, shake: 6, sfx: 'fire', trail: true },
    rising:    { label: 'Rising flame', note: 'Leaping uppercut. Cannot be hit as it starts, so it beats jump-ins.', su: 5, ac: 12, rc: 26, dmg: 13, hs: 0, bs: 16, push: 6, lvl: 'mid',
                 box: [4, -215, 78, 170], pose: 'uppercut', launch: [3, -16.5], hop: -11.5, invul: 8, chip: 2, special: true, shake: 8, hitstop: 11, sfx: 'fire', trail: true },

    // ----- Tide (water) -----
    wave:   { label: 'Tidal wave', note: 'Low wave along the floor. Block it crouching or jump it.', su: 16, ac: 0, rc: 26, pose: 'throwLow', special: true, sfx: 'water',
              proj: { kind: 'wave', spd: 6.2, dmg: 8, chip: 1, hs: 0, bs: 14, push: 5, lvl: 'low', launch: [2.2, -6.5], y: -24, w: 50, h: 48 } },
    geyser: { label: 'Geyser', note: 'Erupts under the opponent wherever they stand. Launches.', su: 8, ac: 0, rc: 38, pose: 'raise', special: true, sfx: 'water',
              remote: { kind: 'geyser', warm: 20, live: 9, dmg: 10, chip: 2, hs: 0, bs: 14, push: 3, lvl: 'mid', launch: [0.6, -15.5], w: 64, h: 200 } },
    slide:  { label: 'Undertow slide', note: 'Low slide that goes under high attacks and projectiles.', su: 6, ac: 12, rc: 20, dmg: 8, hs: 0, bs: 14, push: 5, lvl: 'low',
              box: [6, -34, 88, 34], pose: 'slide', dash: 10, launch: [2.5, -6.5], low: true, special: true, sfx: 'water', trail: true },

    // ----- Volt (storm) -----
    bolt:   { label: 'Lightning bolt', note: 'Very fast projectile, light damage.', su: 11, ac: 0, rc: 24, pose: 'throw', special: true, sfx: 'zap',
              proj: { kind: 'bolt', spd: 16, dmg: 6, chip: 1, hs: 17, bs: 12, push: 5, lvl: 'mid', w: 56, h: 20 } },
    blink:  { label: 'Blink', note: 'Vanish and reappear behind the opponent.', su: 10, ac: 0, rc: 12, pose: 'crouch', special: true, tele: true, sfx: 'zap' },
    smokeTeleport: {
      label: 'Smoke Teleport', note: 'Leave a poison cloud where Mortis casts and reappear behind the opponent.',
      su: 39, ac: 0, rc: 23, pose: 'throw', special: true, sfx: 'whoosh', sfx2: 'lunge',
      animation: [
        { key: 'guard', ticks: 4 }, { key: 'reach-vial', ticks: 4 }, { key: 'draw-vial', ticks: 4 },
        { key: 'release-vial', ticks: 4 }, { key: 'vial-break', ticks: 6 }, { key: 'dissolve-boots', ticks: 5 },
        { key: 'dissolve-legs', ticks: 4 }, { key: 'dissolve-torso', ticks: 4 }, { key: 'vanished', ticks: 4 },
        { key: 'return-boots', ticks: 7 }, { key: 'return-torso', ticks: 7 }, { key: 'return-guard', ticks: 9 },
      ],
      poisonVial: { ...POISON_CLOUD, releaseTick: 12, flightTicks: 4, distance: 0, halfWidth: 165, height: 270 },
      smokeTeleport: { hiddenTick: 35, exitDistance: 92 },
    },
    gasVial: {
      label: 'Gas Vial', note: 'Throw a vial that bursts into a poison cloud at range.',
      su: 23, ac: 0, rc: 25, pose: 'throw', special: true, sfx: 'whoosh', sfx2: 'lunge',
      animation: [
        { key: 'guard', ticks: 4 }, { key: 'reach-vial', ticks: 4 }, { key: 'draw-vial', ticks: 4 },
        { key: 'cock-elbow', ticks: 4 }, { key: 'windup', ticks: 4 }, { key: 'step-in', ticks: 3 },
        { key: 'throw-release', ticks: 3 }, { key: 'follow-through', ticks: 4 }, { key: 'rebalance', ticks: 4 },
        { key: 'recover', ticks: 4 }, { key: 'settle', ticks: 4 }, { key: 'return-guard', ticks: 6 },
      ],
      poisonVial: { ...POISON_CLOUD, releaseTick: 23, flightTicks: 16, distance: 300, halfWidth: 115, height: 220 },
    },
    smokeRush: {
      label: 'Smoke Rush', note: 'Rush forward into a high kick, trailing smoke.',
      su: 16, ac: 9, rc: 18, pose: 'kickHigh', special: true, sfx: 'lunge', sfx2: 'whoosh',
      dmg: 14, chip: 2, hs: 24, bs: 17, push: 7, hitPushDistance: 182, lvl: 'high', box: [18, -155, 96, 42],
      smokeRush: { ...RUSH_TRAIL, start: 7, slide: 16, end: 24, speed: 15, slideSpeed: 12 },
      animation: [
        { key: 'guard', ticks: 3 }, { key: 'load', ticks: 3 }, { key: 'drive', ticks: 3 },
        { key: 'run-step', ticks: 3 }, { key: 'lift', ticks: 2 }, { key: 'chamber', ticks: 2 },
        { key: 'kick-contact', ticks: 5 }, { key: 'extend', ticks: 4 }, { key: 'retract', ticks: 4 },
        { key: 'land', ticks: 4 }, { key: 'settle', ticks: 4 }, { key: 'return-guard', ticks: 6 },
      ],
    },
    airSmokeRush: {
      label: 'Air Smoke Rush', note: 'Glide forward in the air with a high side kick and a smoke trail.',
      su: 8, ac: 10, rc: 20, pose: 'jumpKick', air: true, special: true, sfx: 'lunge', sfx2: 'whoosh',
      dmg: 13, chip: 2, hs: 22, bs: 15, push: 7, hitPushDistance: 182, lvl: 'high', box: [18, -145, 96, 46],
      airRush: { ...RUSH_TRAIL, start: 3, end: 18, speed: 16, glideFall: 1.35, landingTick: 28 },
      animation: [
        { key: 'gather', ticks: 3 }, { key: 'coil', ticks: 3 }, { key: 'chamber', ticks: 2 },
        { key: 'release', ticks: 3 }, { key: 'kick-contact', ticks: 4 }, { key: 'extend', ticks: 3 },
        { key: 'retract', ticks: 3 }, { key: 'fall', ticks: 4 }, { key: 'prepare-land', ticks: 3 },
        { key: 'land', ticks: 3 }, { key: 'settle', ticks: 3 }, { key: 'return-guard', ticks: 4 },
      ],
    },
    beakHeadbutt: {
      label: 'Beak Headbutt', note: 'Step in and strike with the brass beak of Mortis’s mask.',
      su: 14, ac: 5, rc: 21, pose: 'beakThrust', special: true, sfx: 'whoosh', sfx2: 'lunge', hitSfx: 'heavy',
      adv: 5.8, advStart: 8, dmg: 12, chip: 2, hs: 23, bs: 16, push: 7, lvl: 'mid',
      box: [35, -163, 49, 60], hitstop: 8, shake: 5,
      animation: [
        { key: 'guard', ticks: 3 }, { key: 'draw-back', ticks: 3 }, { key: 'brace', ticks: 3 },
        { key: 'coil', ticks: 3 }, { key: 'drive', ticks: 2 }, { key: 'beak-contact', ticks: 3 },
        { key: 'follow-through', ticks: 3 }, { key: 'pull-back', ticks: 3 }, { key: 'recover', ticks: 4 },
        { key: 'balance', ticks: 4 }, { key: 'settle', ticks: 4 }, { key: 'return-guard', ticks: 5 },
      ],
    },
    storm:  { label: 'Storm fists', note: 'Advancing three-hit flurry. The last hit launches.', su: 7, ac: 18, rc: 20, dmg: 4, hs: 18, bs: 12, push: 2.5, lvl: 'mid',
              box: [14, -152, 76, 64], pose: 'punchHigh', poses: ['punchHigh', 'punchHigh2', 'punchHigh'], multi: 3, dash: 4.5, launch: [5, -10], chip: 1, special: true, sfx: 'zap', trail: true },

    // ----- Shade (venom) -----
    venom:   { label: 'Venom spit', note: 'Arcing shot that poisons for a few seconds. Sails over opponents who are very close.', su: 13, ac: 0, rc: 26, pose: 'throw', special: true, sfx: 'venom',
               proj: { kind: 'arc', spd: 6.8, vy: -6, g: 0.4, dmg: 5, chip: 1, hs: 18, bs: 12, push: 4, lvl: 'mid', poison: 210, y: -140 } },
    grab:    { label: 'Soul grab', note: 'Close-range grab that cannot be blocked. Heals Shade a little.', su: 8, ac: 3, rc: 28, dmg: 12, hs: 0, bs: 0, push: 0, lvl: 'mid',
               box: [8, -150, 58, 110], pose: 'throw', grab: true, launch: [5.5, -11], heal: 5, special: true, sfx: 'venom', shake: 7 },
    counter: { label: 'Mirror stance', note: 'Brief stance. A punch or kick that lands on it is thrown back at the attacker.', su: 3, ac: 24, rc: 16, pose: 'counter', special: true, sfx: 'venom',
               counter: { label: 'Mirror strike', dmg: 13, launch: [5, -13], hs: 0, bs: 0, push: 0, lvl: 'mid', shake: 8, hitstop: 14 } },

    // ----- Zarek (cosmic) -----
    beam:   { label: 'Prism beam', note: 'Charges, then fires a spiralling three-colour beam across the screen. Hits three times. Crouch or jump to avoid it.', su: BEAM_STARTUP, ac: BEAM_ACTIVE, rc: 30, dmg: 5, hs: 20, bs: 14, push: 4, lvl: 'high',
              box: [70, -176, 540, 34], pose: 'throw', multi: 3, launch: [6, -7], chip: 1, special: true, sfx: 'charge', sfx2: 'beam', beam: true,
              animation: [
                { key: 'charge', ticks: BEAM_STARTUP + 1 }, // The cast starts at move tick zero.
                { key: 'fire', ticks: BEAM_ACTIVE + 13 }, // Hold the firing pose into early recovery.
              ] },
    elbow:  { label: 'Comet elbow', note: 'Very fast lunging elbow that knocks down.', su: 5, ac: 8, rc: 18, dmg: 9, hs: 0, bs: 14, push: 6, lvl: 'mid',
              box: [10, -152, 72, 52], pose: 'elbow', dash: 14, launch: [6, -6.5], chip: 1, special: true, sfx: 'lunge', trail: true, shake: 5 },
    triple: { label: 'Skyward triple kick', note: 'Leaps up with three kicks. The last one launches. Good against jump-ins.', su: 6, ac: 21, rc: 22, dmg: 5, hs: 20, bs: 13, push: 2, lvl: 'mid',
              box: [6, -178, 84, 130], pose: 'kickHigh', poses: ['kickHigh', 'jumpKick', 'round'], multi: 3, hop: -12.5, dash: 3, launch: [4, -12], chip: 1, special: true, sfx: 'lunge', trail: true },

    // ----- Krag (forge) -----
    hammer:   { label: 'Hammer slam', note: 'Slow overhead hammer blow. Heavy damage, launches, and still hurts through a block.', su: 18, ac: 5, rc: 30, dmg: 17, hs: 0, bs: 20, push: 9, lvl: 'mid',
                box: [30, -170, 135, 170], pose: 'raise', spr: ['hammerUp', 'hammerDown'], hold: 0.8, launch: [4, -14], chip: 4, special: true, sfx: 'lunge', sfx2: 'slam', slam: [115], shake: 13, hitstop: 13 },
    quake:    { label: 'Ground slam', note: 'Punches the floor and shakes the ground on both sides of him. Low: block it crouching or jump.', su: 15, ac: 6, rc: 30, dmg: 10, hs: 0, bs: 16, push: 6, lvl: 'low',
                box: [-175, -44, 350, 44], pose: 'throwLow', spr: ['crouch', 'quake'], hold: 0.8, launch: [2.5, -11], chip: 2, special: true, sfx: 'lunge', sfx2: 'slam', slam: [-150, -75, 75, 150], shake: 11 },
    headbutt: { label: 'Ram headbutt', note: 'Charging headbutt. He shrugs off one hit on the way in without flinching.', su: 8, ac: 12, rc: 24, dmg: 12, hs: 0, bs: 16, push: 8, lvl: 'mid',
                box: [20, -150, 72, 72], pose: 'elbow', spr: ['headbutt', 'headbutt'], dash: 11.5, launch: [8, -7.5], chip: 2, armor: true, special: true, sfx: 'lunge', trail: true, shake: 7 },

    // The release ticks match Hope's reviewed body clips.
    coatSlip: { label: 'Coat Slip', note: 'Slip backward in a streak of color and dust. Hope can be hit during the retreat.', su: 11, ac: 0, rc: 17, adv: -3.6, slipTrail: true, pose: 'stand' },
    stepInElbow: { label: 'Step-in Elbow', note: 'Advancing mid strike that drives a grounded opponent back on hit.', su: 14, ac: 4, rc: 14,
      dmg: 9, hs: 19, bs: 13, push: 6, hitPushDistance: 250, lvl: 'mid', box: [24, -158, 67, 33],
      adv: 1.2, smudgeAt: 7, pose: 'elbow' },
    airHeelDrop: { label: 'Air Heel Drop', note: 'A descending kick with landing recovery.', su: 9, ac: 3, rc: 11,
      dmg: 10, hs: 20, bs: 14, push: 6, lvl: 'mid', box: [20, -32, 55, 40], fallSpeed: 9, pose: 'jumpKick', air: true },
    quickRise: { label: 'Quick Rise', note: 'Tap Jump on landing or within the first seven ticks of knockdown.', rc: 24 },
    silverBullet: { label: 'Silver Bullet', note: 'Fast high shot. Crouch underneath it.', su: 23, ac: 0, rc: 23, pose: 'throw', special: true, sfx: 'hope_gun_cock', sfx2: 'hope_silver_shot',
      proj: { kind: 'silverBullet', x: 76, y: -157, spd: 17, w: 44, h: 10, dmg: 8, chip: 1, hs: 18, bs: 13, push: 5, lvl: 'high', hitSfx: 'hope_silver_hit' } },
    bloodSpit: { label: 'Blood Spit', note: 'Crimson mid projectile with a medium travel range.', su: 22, ac: 0, rc: 25, pose: 'throw', special: true, sfx: 'hope_blood_gather', sfx2: 'hope_blood_spit',
      proj: { kind: 'bloodSpit', x: 66, y: -138, spd: 11, w: 46, h: 28, life: 34, dmg: 10, chip: 2, hs: 21, bs: 15, push: 6, lvl: 'mid', hitSfx: 'hope_blood_splat' } },
    raiseBats: { label: 'Raise Bats', note: 'Twelve bats fan out into a rising swarm that strikes once and flies through.', su: 26, ac: 0, rc: 23, pose: 'raise', special: true, sfx: 'hope_bat_summon', sfx2: 'hope_bat_swarm',
      proj: { kind: 'raiseBats', x: 87, y: -141, spd: 7.5, vy: -0.85, w: 72, h: 64, spread: { ticks: 12, w: 94, h: 78 }, life: 60, passThrough: true, dmg: 11, chip: 2, hs: 20, bs: 16, push: 5, lvl: 'mid', hitSfx: 'hope_bat_hit' } },
    orbStrike: { label: 'Orb’s energy', note: 'Launch into a rising knee, downward punch and aerial cartwheel kick. The knee can be blocked.',
      su: 15, ac: 4, rc: 25, dmg: 12, hs: 18, bs: 15, push: 6,
      lvl: 'mid', box: [35, -125, 61, 51], pose: 'jumpKick',
      orb: { title: 36, panel: 90, duration: 96, celTicks: 4, sfx: 'hope_orb_charge', hitSfx: 'hope_orb_hit',
        leap: { leapTick: 8, lift: -12, speed: 7, leapSfx: 'hope_leap' },
        beats: [
          { at: 0, hit: 16, dmg: 12, clip: 'orbKnee', pose: 'jumpKick' },
          { at: 32, hit: 48, dmg: 8, clip: 'orbDownPunch', pose: 'jumpPunch', impactHeight: 153 },
          { at: 64, hit: 80, dmg: 10, clip: 'orbCartwheel', pose: 'jumpKick', impactHeight: 113 },
        ],
        // [move tick, gap, Hope Y, target Y, target travel, extra launch separation]
        flight: [
          [22, 74, -131, -70, 76, 34],
          [31, 78, -174, -104, 127, 46],
          [40, 80, -190, -87, 157, 23],
          [48, 90, -175, -52, 185, 0],
          [54, 88, -136, -34, 275, 48],
          [63, 83, -104, -44, 345, 67],
          [72, 111, -86, -51, 389, 25],
          [80, 128, -84, -56, 410, 0],
          [86, 145, -70, -44, 488, 26],
          [91, 155, -30, -33, 550, 17],
          [96, 172, 0, -24, 590, 0],
        ],
      } },
    orbGroundCombo: { label: 'Ground Combo', note: 'Hold Down and press Orb at full energy to open a four-hit ground combo.',
      su: 10, ac: 4, rc: 20, dmg: 5, hs: 18, bs: 15, push: 6, adv: 6,
      lvl: 'mid', box: [24, -157, 67, 43], pose: 'elbow',
      orb: { duration: 96, hitSfx: 'hope_orb_hit', beats: [
        { at: 0, hit: 0, dmg: 5, clip: 'stepInElbow', pose: 'elbow' },
        { at: 16, hit: 26, dmg: 7, clip: 'hp2', pose: 'punchHigh2' },
        { at: 38, hit: 48, dmg: 8, clip: 'upper', pose: 'uppercut' },
        { at: 62, hit: 77, dmg: 10, clip: 'rightHighKick', pose: 'kickHigh' },
      ] } },
    mortisOrbCombo: {
      label: 'Orb’s energy', note: 'Land a forward kick, then switch sides through smoke for two more kicks.',
      su: 21, ac: 7, rc: 15, dmg: 10, hs: 18, bs: 15, push: 6,
      lvl: 'mid', box: [22, -132, 82, 43], pose: 'kickHigh', sfx: 'lunge',
      smokeRush: { ...RUSH_TRAIL, start: 4, end: 27, speed: 7.5 },
      animation: [
        { key: 'guard', ticks: 4 }, { key: 'lift', ticks: 4 }, { key: 'chamber', ticks: 6 },
        { key: 'thrust', ticks: 8 }, { key: 'contact', ticks: 5 }, { key: 'follow-through', ticks: 5 },
        { key: 'retract', ticks: 5 }, { key: 'settle', ticks: 6 },
      ],
      orb: { title: 36, panel: 90, duration: 105, sfx: 'charge', hitSfx: 'heavy',
        // Final launch [vx, vy]: the last kick sends the opponent about 260 px back.
        endLaunch: [11.8, -9],
        // Each kick slides the defender this far in the kick's direction over
        // `ticks`, easing out, before Mortis teleports to the far side.
        knock: { distance: 260, ticks: 14 },
        sideSwitch: { ticks: [18, 58], gap: 94, contactGap: 80, windup: 24, dissolve: 3, trail: RUSH_TRAIL },
        beats: [
          { at: 0, hit: 0, dmg: 10, pose: 'kickHigh', impactHeight: 116 },
          { at: 18, hit: 44, dmg: 10, pose: 'kickHigh', impactHeight: 116 },
          { at: 58, hit: 84, dmg: 12, pose: 'kickHigh', impactHeight: 116 },
        ],
      },
    },
    // ----- Arghal (fire) -----
    // Timings follow his reviewed body clips: each projectile leaves on its release
    // cel (Fire Arrow and Fire Stamp pose 07 at tick 24, Fire Shoot pose 07 at tick 36)
    // and Fire Fist Jump's active ticks are its pose-04 contact cel. Positions are source
    // pixels from the 640 px cels divided by the atlas scale (2.207: he is shown at 95%).
    // Damage and speeds are provisional balance. `fx` entries name display-only
    // effects (src/render/arghalFx.js); they never change the simulation.
    fireArrow: { label: 'Fire Arrow', note: 'Draw the bow and loose a flaming arrow at chest height. Crouch under it.',
      su: 24, ac: 0, rc: 10, pose: 'throw', special: true, sfx: 'whoosh', sfx2: 'fire', releaseFx: { type: 'flare', x: 45, y: -133, life: 12, size: 70 },
      proj: { kind: 'fireArrow', x: 53, y: -133, spd: 14, w: 70, h: 14, dmg: 9, chip: 1, hs: 18, bs: 13, push: 5, lvl: 'high', hitSfx: 'heavy',
        impactFx: 'fireBurst' } },
    fireStamp: { label: 'Fire Stamp', note: 'Stamp the ground and send a wall of fire along the floor. Block it crouching or jump it.',
      su: 24, ac: 0, rc: 12, pose: 'throwLow', special: true, sfx: 'lunge', sfx2: 'fire', slam: [48],
      releaseFx: { type: 'stampShock', x: 48, y: 0, life: 34, size: 1 },
      // The flame's leading edge starts at the stamping toe and runs 500 source px in
      // 30 ticks (310 world px), as previewed; the fire then dies down where it stopped.
      // It leaves burning flames behind it every 2 ticks, and its hitbox spans the
      // densest part of that wall behind the leading edge.
      proj: { kind: 'stampFire', x: 48, y: -26, spd: 10.33, w: 84, h: 52, back: 38, life: 37, hitLife: 30,
        trail: { every: 2, life: 26 }, impactFx: 'fireBurst',
        dmg: 10, chip: 2, hs: 0, bs: 14, push: 5, lvl: 'low', launch: [2.2, -7] } },
    fireShoot: { label: 'Fire Shoot', note: 'Throw a fireball straight up. It crashes down about 300 px ahead and explodes along the ground.',
      su: 36, ac: 0, rc: 12, pose: 'raise', special: true, sfx: 'charge', sfx2: 'whoosh', releaseFx: { type: 'flare', x: 0, y: -212, life: 14, size: 110 },
      proj: { kind: 'fireShoot', x: -2, y: -212, w: 46, h: 46, dropSfx: 'fire',
        // Rise offscreen, stay hidden, then fall to the floor at a fixed distance ahead
        // of the release. Only the explosion where it lands can hit.
        mortar: { rise: 14, top: -400, hidden: 8, drop: 16, distance: 230,
          // Hits anyone standing or crouching within 97 world px of the landing point.
          blast: { kind: 'fireBlast', warm: 0, live: 8, w: 150, h: 150, radial: true, sfx: 'slam', shake: 10,
            dmg: 12, chip: 2, hs: 0, bs: 16, push: 6, lvl: 'mid', launch: [4, -10], fx: { type: 'fireBlast', life: 56 } } } } },
    fireShadow: { label: 'Fire Shadow', note: 'Step back and emerge from the far edge. The shadow burns once in 2.5 seconds. Block high or low.',
      su: 4, ac: 0, rc: 32, pose: 'raise', special: true, sfx: 'whoosh',
      shadowStep: { vanish: 12, cross: 18, vulnerable: 24, inset: 92, speed: 6 },
      remote: { kind: 'fireShadow', warm: 0, live: 150, life: 150, w: 72, h: 178, radial: true,
        sfx: 'fire', shake: 0, dmg: 8, chip: 0, hs: 17, bs: 11, push: 4, lvl: 'mid', impactFx: 'fireBurst' } },
    fireFistJump: { label: 'Fire Fist Jump', note: 'Leap forward with a flaming punch that knocks down. Duck or block high.',
      su: 16, ac: 12, rc: 18, dmg: 10, chip: 1, hs: 20, bs: 14, push: 7, lvl: 'high', box: [31, -166, 66, 43],
      pose: 'punchHigh', special: true, sfx: 'whoosh', hitFx: 'fireBurst', launch: [4, -7],
      dive: { leapTick: 12, endTick: 33, lift: -9.6, speed: 5, leapSfx: 'fire' } },
    arghalOrbCombo: {
      label: 'Orb’s energy', note: 'Four burning punches, then a Fire Stamp whose ground flame launches the opponent.',
      su: 17, ac: 4, rc: 12, dmg: 7, hs: 18, bs: 15, push: 6, adv: 3, advStart: 1,
      lvl: 'mid', box: [16, -141, 70, 30], pose: 'punchHigh',
      orb: { title: 36, panel: 90, duration: 74, sfx: 'charge', hitSfx: 'heavy', hitFx: 'fireBurst',
        // The art was staged with the opponent 235 source px ahead (128 world px at his scale).
        gap: 128, endLaunch: [6, -11],
        // The body clip runs on from the opener's cels; a whiffed opener recovers through the jab.
        clipFromOpener: true, whiff: 'hp',
        groundFire: { tick: 64, x: 59 },
        beats: [
          { at: 0, hit: 0, dmg: 7, pose: 'punchHigh' },
          { at: 12, hit: 12, dmg: 6, pose: 'punchHigh2' },
          { at: 20, hit: 20, dmg: 6, pose: 'punchHigh' },
          { at: 32, hit: 32, dmg: 7, pose: 'punchHigh2' },
          { at: 66, hit: 66, dmg: 9, pose: 'kickLow', impactHeight: 30 },
        ] } },
    // ----- Destiny (energy) -----
    // Timings follow her reviewed body clips, played from tick 0 of each special:
    // Energy Clap releases on pose 05 (tick 16), Knee Jump strikes from pose 04 (tick 12),
    // Head Dive is active through the horizontal pose 05 (ticks 18–29) and Spiral Kick
    // through the extended turn (poses 03–10, one 48-tick pass). The art paints her lift,
    // so the simulation keeps her on the floor; Head Dive and Spiral Kick travel with `dash`.
    // Positions are source pixels from the 640 px cels divided by the atlas scale (2.097).
    // Damage, speeds and travel are provisional balance.
    // The rings leave at the reviewed chest height, which clears a crouching opponent.
    energyClap: { label: 'Energy Clap', note: 'Clap and push three pink rings forward at chest height. Crouch under them.',
      su: 16, ac: 0, rc: 18, pose: 'throw', special: true, sfx: 'hope_coat', sfx2: 'hope_leap',
      proj: { kind: 'energyRing', x: 94, y: -136, spd: 15.5, w: 32, h: 44, dmg: 9, chip: 2, hs: 20, bs: 14, push: 6, lvl: 'high',
        // On a hit or block the rings carry on past the opponent and fade (display only).
        hitSfx: 'hope_silver_hit', impactFx: 'energyRings' } },
    kneeJump: { label: 'Knee Jump', note: 'Rising knee that cannot be hit as it starts, so it beats jump-ins. Misses crouching opponents.',
      su: 12, ac: 8, rc: 16, dmg: 12, chip: 2, hs: 0, bs: 16, push: 6, lvl: 'mid', box: [36, -205, 66, 74],
      pose: 'uppercut', launch: [3, -14], invul: 12, special: true, shake: 8, hitstop: 11, sfx: 'hope_coat', sfx2: 'hope_leap', hitSfx: 'hope_orb_hit' },
    headDive: { label: 'Head Dive', note: 'Dive head-first across the floor and knock the opponent down. Unsafe if blocked.',
      su: 17, ac: 12, rc: 15, dmg: 13, chip: 2, hs: 0, bs: 14, push: 7, lvl: 'mid', box: [40, -140, 78, 56],
      pose: 'dashKick', dash: 9, launch: [6, -8], special: true, shake: 6, sfx: 'hope_coat', sfx2: 'hope_leap', hitSfx: 'hope_orb_hit' },
    spiralKick: { label: 'Spiral Kick', note: 'Spin forward on one leg for four kicks; the last one launches.',
      su: 8, ac: 32, rc: 8, multi: 4, dmg: 4, chip: 1, hs: 22, bs: 12, push: 1.5, lvl: 'mid', box: [0, -190, 104, 110],
      pose: 'round', dash: 3, launch: [4, -10], special: true, sfx: 'hope_coat', sfx2: 'hope_leap', hitSfx: 'hope_silver_hit' },
    destinyOrbCombo: {
      label: 'Orb’s energy', note: 'Two punches and a driving knee, then a forward flip that brings both heels down.',
      su: 10, ac: 4, rc: 14, dmg: 7, hs: 18, bs: 15, push: 6, adv: 4, advStart: 1,
      lvl: 'mid', box: [18, -166, 66, 28], pose: 'punchHigh',
      orb: { title: 36, panel: 90, duration: 56, sfx: 'hope_orb_charge', hitSfx: 'hope_orb_hit',
        gap: 128, endLaunch: [7, -10],
        // The opener winds up through the jab and connects on the combo's first cel;
        // a whiffed opener recovers through the jab.
        openerClip: 'hp', whiff: 'hp',
        // Hits on the reviewed effect beats: lead punch, rear punch, knee, paired heels.
        beats: [
          { at: 0, hit: 0, dmg: 7, pose: 'punchHigh', impactHeight: 155 },
          { at: 6, hit: 6, dmg: 6, pose: 'punchHigh2', impactHeight: 155 },
          { at: 16, hit: 16, dmg: 8, pose: 'kickHigh', impactHeight: 121 },
          { at: 38, hit: 38, dmg: 12, pose: 'jumpKick', impactHeight: 165 },
        ] } },
    crimsonDive: { label: 'Crimson Dive', note: 'Leap headfirst with a high claw strike and a rearward crimson trail. Block standing or duck under it.',
      su: 28, ac: 11, rc: 17, dmg: 13, chip: 2, hs: 22, bs: 16, push: 7,
      lvl: 'high', box: [60, -96, 55, 48], pose: 'jumpPunch', special: true, sfx: 'hope_coat', sfx2: 'hope_claw', hitSfx: 'hope_claw_hit',
      dive: { leapTick: 15, endTick: 48, lift: -14.85, speed: 5.6, leapSfx: 'hope_leap' } },
    crimsonPounce: { label: 'Crimson Pounce', note: 'Leap onto a standing opponent and hold them through six bites. Jump, crouch, or strike Hope before he catches you.',
      su: 26, ac: 8, rc: 36, box: [12, -151, 60, 84], pose: 'jumpPunch', grab: true, special: true, sfx: 'hope_coat',
      pounce: { leapTick: 12, speed: 5.7, lift: -13.2, leapSfx: 'hope_leap', biteSfx: 'hope_bite', hold: 144, bites: [12, 36, 72, 96, 120, 132], biteDamage: 4,
        offset: 78, height: 89 } },
  };

  if (isNode) module.exports = { MOVES };
  else (globalThis.WorldBelow ??= {}).moves = { MOVES };
})();
