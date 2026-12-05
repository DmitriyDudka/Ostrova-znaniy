'use strict';
(() => {
  const key = 'islands-sound-v1';
  // Short, original bell motifs. The retry motif resolves upward, never to a buzzer.
  const melodies = {
    tap: [[520, 0, .062, .026]],
    answer: [[587, 0, .11, .038], [784, .068, .13, .032]],
    retry: [[440, 0, .13, .034], [523, .092, .15, .032]],
    win: [[523, 0, .14, .044], [659, .075, .15, .044], [784, .15, .18, .040], [1047, .24, .24, .035]],
    encourage: [[392, 0, .15, .038], [523, .105, .18, .035], [587, .22, .22, .032]],
    open: [[494, 0, .10, .035], [659, .065, .11, .033], [784, .13, .15, .028]],
    feed: [[392, 0, .12, .033], [523, .09, .13, .030]],
    play: [[494, 0, .10, .036], [698, .07, .14, .033]],
    pat: [[523, 0, .12, .031], [659, .09, .14, .029]]
  };
  let enabled = true, ac, tapTimer, voices = [], until = 0, revision = 0;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  function update() {
    document.querySelectorAll('[data-island-sound]').forEach(button => {
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? 'Звук: вкл.' : 'Звук: выкл.';
    });
  }
  function cancel() {
    revision++;
    clearTimeout(tapTimer);
    for (const voice of voices) {
      if (voice.end <= ac.currentTime) continue;
      const now = ac.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(.0001, now, .007);
      try { voice.osc.stop(now + .025); } catch {}
    }
    voices = [];
    until = 0;
  }
  function context() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ac && AC) ac = new AC();
    return ac;
  }
  function play(kind = 'tap') {
    if (!enabled || !Object.hasOwn(melodies, kind)) return;
    clearTimeout(tapTimer);
    try {
      const engine = context();
      if (!engine || (kind === 'tap' && engine.currentTime < until)) return;
      if (kind !== 'tap') cancel();
      const request = ++revision;
      function ring() {
        if (!enabled || request !== revision || engine.state !== 'running') return;
        voices = voices.filter(v => v.end > engine.currentTime);
        const now = engine.currentTime + .008;
        for (const [pitch, delay, duration, volume] of melodies[kind]) {
          const start = now + delay, end = start + duration;
          const osc = engine.createOscillator(), gain = engine.createGain();
          osc.type = 'sine';
          osc.frequency.value = pitch;
          osc.connect(gain).connect(engine.destination);
          gain.gain.setValueAtTime(.0001, start);
          gain.gain.exponentialRampToValueAtTime(volume, start + .012);
          gain.gain.exponentialRampToValueAtTime(.0001, end);
          osc.start(start);
          osc.stop(end);
          voices.push({osc, gain, end});
          until = Math.max(until, end);
        }
      }
      if (engine.state === 'running') ring();
      else engine.resume().then(ring).catch(() => {});
    } catch {}
  }
  window.IslandsSound = {play, cancel};
  document.addEventListener('click', e => {
    const target = e.target.closest?.('button, a[href], summary, [role="button"], input[type="checkbox"], input[type="radio"], select');
    if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true' || !e.isTrusted) return;
    if (target.matches('[data-island-sound]')) {
      enabled = !enabled;
      try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
      cancel();
      update();
      if (enabled) play();
      return;
    }
    // Answer/result handlers play their own motif. Speech uses its own audio channel.
    if (target.matches('[data-answer], [data-action="preview-audio"], #number-answer [type="submit"]')) return;
    if (!enabled) return;
    // Unlock audio in the physical gesture, including on iOS, before delegating the click.
    try {
      const engine = context();
      if (engine && engine.state !== 'running') engine.resume().catch(() => {});
    } catch {}
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => play(), 0);
  }, true);
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    enabled = e.newValue !== 'off';
    if (!enabled) cancel();
    update();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  update();
})();
