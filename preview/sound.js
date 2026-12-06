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
    unlock: [[587, 0, .16, .025], [880, .07, .16, .026], [1175, .15, .20, .018], [1568, .23, .21, .012]],
    equip: [[660, 0, .08, .023], [990, .06, .14, .018]]
  };
  const reactions = new Set(['feed', 'play', 'pat']);
  let enabled = true, ac, noise, tapTimer, voices = [], until = 0, revision = 0;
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
      try { voice.source.stop(now + .025); } catch {}
    }
    voices = [];
    until = 0;
  }
  function context() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ac && AC) ac = new AC();
    return ac;
  }
  function voice(engine, source, output, start, end, schedule) {
    const gain = engine.createGain();
    gain.gain.value = .0001;
    output.connect(gain).connect(engine.destination);
    schedule(gain.gain);
    source.start(start);
    source.stop(end);
    voices.push({source, gain, end});
    until = Math.max(until, end);
  }
  function shaped(engine, time, duration, pitch, peak, endPitch, cutoff, volume) {
    const wave = engine.createOscillator(), mellow = engine.createBiquadFilter();
    const end = time + duration;
    wave.type = 'triangle';
    wave.frequency.setValueAtTime(pitch, time);
    wave.frequency.exponentialRampToValueAtTime(peak, time + duration * .31);
    wave.frequency.exponentialRampToValueAtTime(endPitch, end);
    mellow.type = 'lowpass';
    mellow.frequency.value = cutoff;
    mellow.Q.value = .6;
    wave.connect(mellow);
    voice(engine, wave, mellow, time, end, g => {
      g.setValueAtTime(.0001, time);
      g.exponentialRampToValueAtTime(volume, time + duration * .22);
      g.exponentialRampToValueAtTime(volume * .64, time + duration * .56);
      g.exponentialRampToValueAtTime(.0001, end);
    });
  }
  function bite(engine, time, duration, cutoff, volume) {
    if (!noise) {
      // A tiny procedurally generated buffer: crunchy rather than harsh white noise.
      noise = engine.createBuffer(1, Math.ceil(engine.sampleRate * .14), engine.sampleRate);
      const samples = noise.getChannelData(0);
      let value = 0, seed = 5527;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        value = value * .46 + (seed / 2147483648 - 1) * .54;
        samples[i] = value;
      }
    }
    const rustle = engine.createBufferSource(), soft = engine.createBiquadFilter();
    rustle.buffer = noise;
    soft.type = 'bandpass';
    soft.frequency.value = cutoff;
    soft.Q.value = .68;
    rustle.connect(soft);
    voice(engine, rustle, soft, time, time + duration, g => {
      g.setValueAtTime(.0001, time);
      g.exponentialRampToValueAtTime(volume, time + .008);
      g.exponentialRampToValueAtTime(volume * .42, time + .025);
      g.exponentialRampToValueAtTime(.0001, time + duration);
    });
  }
  function react(engine, kind, now) {
    if (kind === 'feed') {
      bite(engine, now, .093, 1420, .060);
      bite(engine, now + .13, .10, 990, .058);
      shaped(engine, now + .29, .21, 183, 142, 118, 420, .036);
    } else if (kind === 'play') {
      // Three little open-vowel bursts with lively glides form a toy-like chuckle.
      shaped(engine, now, .125, 290, 420, 325, 1420, .046);
      shaped(engine, now + .123, .14, 312, 467, 349, 1610, .044);
      shaped(engine, now + .262, .18, 296, 411, 240, 1190, .042);
    } else {
      // A softly pulsing, descending hum; the dark timbre sounds like a contented sigh.
      shaped(engine, now, .20, 162, 188, 132, 440, .041);
      shaped(engine, now + .155, .27, 149, 169, 99, 335, .031);
    }
  }
  function play(kind = 'tap') {
    if (!enabled || !(Object.hasOwn(melodies, kind) || reactions.has(kind))) return;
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
        if (reactions.has(kind)) { react(engine, kind, now); return; }
        for (const [pitch, delay, duration, volume] of melodies[kind]) {
          const start = now + delay, end = start + duration;
          const osc = engine.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = pitch;
          voice(engine, osc, osc, start, end, g => {
            g.setValueAtTime(.0001, start);
            g.exponentialRampToValueAtTime(volume, start + .012);
            g.exponentialRampToValueAtTime(.0001, end);
          });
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
