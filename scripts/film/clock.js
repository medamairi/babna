/**
 * Runs in the invitation page, before its own scripts (scripts/film/record.mjs). It gives the recorder the page's clock:
 * timers, requestAnimationFrame, dates, CSS animations and films all move only when `__film.step(ms)` is called, so a
 * slow machine films the opening perfectly smoothly, one frame at a time. Until `__film.arm()` everything runs normally
 * (the page loads and hydrates), except autoplaying films, which wait on their first frame.
 */
(() => {
  const native = {
    now: performance.now.bind(performance),
    raf: window.requestAnimationFrame.bind(window),
    interval: window.setInterval.bind(window),
    clear: window.clearInterval.bind(window),
    play: HTMLMediaElement.prototype.play,
    pause: HTMLMediaElement.prototype.pause,
    Date: window.Date,
  };
  const epoch = native.Date.now() - native.now();
  let armed = false;
  let time = 0;
  const now = () => (armed ? time : native.now());

  performance.now = now;
  window.Date = class extends native.Date {
    constructor(...a) {
      if (a.length) super(...a);
      else super(epoch + now());
    }
    static now() {
      return Math.floor(epoch + now());
    }
  };

  // Timers and animation frames
  let ids = 1;
  const timers = new Map();
  const add = (fn, ms, every, args) => {
    const wait = Math.max(0, Number(ms) || 0);
    timers.set(ids, { fn, args, at: now() + wait, every: every ? Math.max(1, wait) : 0 });
    return ids++;
  };
  const run = (fn, args) => {
    try {
      if (typeof fn === "function") fn(...args);
    } catch (e) {
      console.error(e);
    }
  };
  window.setTimeout = (fn, ms, ...args) => add(fn, ms, false, args);
  window.setInterval = (fn, ms, ...args) => add(fn, ms, true, args);
  window.clearTimeout = window.clearInterval = (id) => void timers.delete(id);
  let frames = new Map();
  window.requestAnimationFrame = (fn) => {
    frames.set(ids, fn);
    return ids++;
  };
  window.cancelAnimationFrame = (id) => void frames.delete(id);

  const pumpTimers = () => {
    const due = [...timers].filter(([, t]) => t.at <= now()).sort((a, b) => a[1].at - b[1].at);
    for (const [id, t] of due) {
      if (!timers.has(id)) continue; // cleared by an earlier one
      if (t.every) t.at += t.every;
      else timers.delete(id);
      run(t.fn, t.args);
    }
  };
  const pumpFrames = () => {
    const batch = frames;
    frames = new Map();
    for (const fn of batch.values()) run(fn, [now()]);
  };
  const live = native.interval(pumpTimers, 4);
  const liveFrame = () => {
    if (armed) return;
    pumpFrames();
    native.raf(liveFrame);
  };
  native.raf(liveFrame);

  // Films: autoplaying ones wait for the recorder, and once armed play() only marks a film as rolling
  const rolling = new Set();
  const positions = new WeakMap(); // where each film should be: the film itself cannot be trusted to have moved
  document.addEventListener(
    "play",
    (e) => {
      const v = e.target;
      if (armed || !(v instanceof HTMLVideoElement) || !v.autoplay) return;
      native.pause.call(v);
      v.currentTime = 0;
      rolling.add(v);
    },
    true,
  );
  HTMLMediaElement.prototype.play = function () {
    if (!armed) return native.play.call(this);
    if (this instanceof HTMLVideoElement) {
      rolling.add(this);
      this.dispatchEvent(new Event("play"));
      this.dispatchEvent(new Event("playing"));
    }
    return Promise.resolve(); // the host's song is never heard
  };
  HTMLMediaElement.prototype.pause = function () {
    rolling.delete(this);
    positions.delete(this);
    native.pause.call(this);
  };
  const seek = (v, t) =>
    new Promise((done) => {
      v.addEventListener("seeked", done, { once: true });
      v.currentTime = t;
    });

  // CSS animations and transitions: paused, then moved by hand at their own speed
  const held = new WeakSet();
  const moveAnimations = (ms) => {
    for (const a of document.getAnimations()) {
      if (!held.has(a)) {
        if (a.playState !== "running") continue;
        held.add(a);
        a.pause();
      } else if (a.playState !== "paused") continue;
      const end = Number(a.effect?.getComputedTiming().endTime ?? 0);
      const t = Number(a.currentTime ?? 0) + ms * a.playbackRate;
      if (t >= end) a.finish();
      else a.currentTime = t;
    }
  };

  window.__film = {
    arm() {
      native.clear(live);
      time = native.now();
      armed = true;
      moveAnimations(0);
    },
    rolling: () => rolling.size > 0,
    async step(ms) {
      time += ms;
      pumpTimers();
      pumpFrames();
      moveAnimations(ms);
      for (const v of [...rolling]) {
        if (!v.isConnected) {
          rolling.delete(v);
          continue;
        }
        const t = (positions.get(v) ?? v.currentTime) + (ms / 1000) * v.playbackRate;
        positions.set(v, t);
        if (t < v.duration - 0.01) {
          await seek(v, t);
          // a film sent without byte ranges goes back to 0: better no film than an opening that stays closed
          if (v.currentTime < t - 0.5) throw new Error(`the film of the opening does not advance (${v.currentTime.toFixed(2)} s instead of ${t.toFixed(2)} s)`);
        }
        else {
          rolling.delete(v);
          v.dispatchEvent(new Event("ended"));
        }
      }
      // one real frame: finished animations, scrolling and "is it on the screen" observers report here
      await new Promise((r) => native.raf(() => r()));
      await new Promise((r) => native.raf(() => r()));
    },
  };
})();
