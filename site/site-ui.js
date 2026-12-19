// Pure helpers for the website's move list, gameplay window and atlas.
const siteUi = (() => {
  'use strict';
  // The fighters planned for the demo, in tab order.
  const DEMO_FIGHTERS = ['hope', 'arghal'];

  // Labels for each step of an input, e.g. [['D'],['F','hp']] → [['↓'],['→','I']].
  const badges = (steps, glyph) => steps.map(step => step.map(glyph));

  // Translate, in percent of the map, that centres a marker at (x, y)% after
  // scaling about the map's centre. Clamped so the map still fills its box.
  function zoomOrigin(x, y, scale) {
    const limit = (scale - 1) / 2 * 100;
    const shift = position => {
      const value = Math.max(-limit, Math.min(limit, (50 - position) * scale));
      return Math.round(value * 1000) / 1000 || 0;
    };
    return {x: shift(x), y: shift(y)};
  }

  function clock(seconds) {
    const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  // Smooth 0→1 curve for the smoke density, clamped outside 0..1.
  function ease(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  // Background music level, 0..1: silent when the visitor turned sound off,
  // when the tab is hidden or while a video plays with its own sound.
  function musicLevel({on, hidden, videoSound}) {
    return on && !hidden && !videoSound ? 1 : 0;
  }

  return {DEMO_FIGHTERS, badges, zoomOrigin, clock, ease, musicLevel};
})();
if (typeof module !== 'undefined') module.exports = siteUi;
