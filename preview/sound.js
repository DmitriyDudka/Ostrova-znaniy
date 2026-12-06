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
  const reactions = new Set(['feed','play','pat','wave','tickle','nap','dance']);
  let enabled = true, ac, resuming, tapTimer, voices = [], until = 0, revision = 0;
  const clipCache = new Map();
  const recordings = {feed: 'plusha-bite.wav', play: 'plusha-giggle.wav', tickle: 'plusha-giggle.wav'};
  const recordingBytes = new Map(), recordingClips = new Map();
  // Only the pet room downloads recordings. Load bytes ahead of the tap, but
  // never create or resume AudioContext until the browser receives a gesture.
  const scriptUrl = document.currentScript?.src;
  if (document.body?.dataset?.roomMode && scriptUrl && typeof fetch === 'function') {
    for (const file of new Set(Object.values(recordings))) {
      try {
        const url = new URL('audio/' + file, scriptUrl);
        if (url.origin !== window.location?.origin) continue;
        fetch(url, {mode:'same-origin'}).then(response => response.ok ? response.arrayBuffer() : null)
          .then(bytes => { if (bytes && bytes.byteLength <= 300000) recordingBytes.set(file, bytes); })
          .catch(() => {});
      } catch {}
    }
  }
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
    output.connect(gain);
    gain.connect(engine.destination);
    schedule(gain.gain);
    source.start(start);
    source.stop(end);
    voices.push({source, gain, end});
    until = Math.max(until, end);
  }
  // Render each reaction into one short, local PCM clip. A single source node is
  // more reliable on mobile Safari than a set of independently scheduled effects.
  function petClip(engine, kind, style) {
    const fruit = kind === 'feed' && typeof style === 'string' && /^(?:banana|pear|berry|berries|carrot|apple|strawberry|cookie|blueberry|peach)$/.test(style.toLowerCase())
      ? style.toLowerCase() : '';
    const id = kind + ':' + fruit;
    if (clipCache.has(id)) return clipCache.get(id);
    const rate = 24000, duration = {feed:.66,play:.69,pat:.58,wave:.45,tickle:.73,nap:.78,dance:.85}[kind];
    const buffer = engine.createBuffer(1, Math.round(duration * rate), rate);
    const data = buffer.getChannelData(0);
    let seed=787, lowNoise=0;
    const each = (offset, length, fn) => {
      const from=Math.round(rate*offset), size=Math.round(rate*length);
      for(let i=0;i<size && from+i<data.length;i++) data[from+i]+=fn(i/rate,i/size);
    };
    const env = (p, attack=.14) => p<attack ? (p/attack)**2 : ((1-p)/(1-attack))**1.75;
    function vowel(offset,length,from,range,end,amp,timbre=1) {
      let phase=0, airy=0;
      each(offset,length,(t,p)=>{
        const glide = p<.38 ? from+range*Math.sin((p/.38)*Math.PI/2) : from+range+(end-from-range)*((p-.38)/.62)**.85;
        phase+= (glide + 4*Math.sin(t*44))*Math.PI*2/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        airy=.68*airy+.32*(seed/2147483648-1);
        const voiced=.65*Math.sin(phase)+timbre*(.23*Math.sin(phase*2+.20)+.085*Math.sin(phase*3)+.04*Math.sin(phase*4));
        return amp*env(p,.19)*(voiced + .11*airy);
      });
    }
    function munch(offset,length,amp,softness) {
      lowNoise=0;
      each(offset,length,(t,p)=>{
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        lowNoise=.82*lowNoise+.18*noise;
        return amp*env(p,.055)*(.43+.57*Math.sin(t*270)**2)*
          ((.68-softness)*noise+(1.16+softness)*lowNoise+.12*Math.sin(t*1480));
      });
    }
    switch (kind) {
      case 'feed': {
        const soft=['banana','pear','peach'].includes(fruit);
        munch(.014,.112,.48,soft?.31:0); munch(.167,.12,.40,soft?.31:0);
        vowel(.338,.275,266,63,209,.43,.72); break;
      }
      case 'play':
        vowel(.012,.19,306,164,325,.58,1.13);vowel(.196,.17,342,148,315,.57,1.20);
        vowel(.37,.135,362,129,293,.51,1.13);vowel(.504,.172,315,86,210,.45,.92);break;
      case 'tickle':
        vowel(.009,.11,390,136,447,.52,1.23);vowel(.126,.112,420,158,379,.47,1.19);
        vowel(.235,.125,374,181,412,.50,1.21);vowel(.366,.13,357,152,321,.48,1.16);
        vowel(.508,.197,325,88,229,.43,.89);break;
      case 'pat':
        vowel(.01,.33,238,40,203,.39,.67);vowel(.254,.30,228,41,162,.32,.66);break;
      case 'wave':
        vowel(.013,.185,349,113,333,.42,1.06);vowel(.202,.222,322,123,426,.44,.88);break;
      case 'nap':
        vowel(.02,.28,209,38,170,.37,.62);munch(.305,.155,.19,.44);vowel(.442,.31,205,28,147,.33,.59);break;
      case 'dance':
        vowel(.018,.16,263,89,264,.47,1.10);vowel(.192,.152,343,74,307,.48,1.08);
        vowel(.371,.151,317,85,290,.44,1.10);vowel(.549,.278,407,96,339,.43,1.02);break;
    }
    let peak=0;
    for(const x of data) peak=Math.max(peak,Math.abs(x));
    // Normalize against the ordinary UI tap, leaving ample digital headroom.
    const target={feed:.185,play:.22,pat:.158,wave:.18,tickle:.204,nap:.125,dance:.18}[kind];
    if(peak>0)for(let i=0;i<data.length;i++)data[i]*=target/peak;
    clipCache.set(id, buffer);
    return buffer;
  }
  function unlock(engine) {
    if(engine.state==='running')return null;
    if(!resuming){
      const current=engine.resume();
      resuming=Promise.resolve(current).finally(()=>{resuming=undefined;});
      resuming.catch(()=>{});
    }
    return resuming;
  }
  // A bounded PCM reader avoids asynchronous decodeAudioData and its extra
  // race with iOS's short-lived user activation. Accept RIFF metadata chunks.
  function recordingClip(engine, kind) {
    const file = recordings[kind], bytes = recordingBytes.get(file);
    if (recordingClips.has(file)) return recordingClips.get(file);
    if (!bytes) return null;
    let result = null;
    try {
      const view = new DataView(bytes);
      const riff = view.getUint32(0), wave = view.getUint32(8);
      const limit = Math.min(view.byteLength, view.getUint32(4,true) + 8);
      if (riff !== 0x52494646 || wave !== 0x57415645) throw Error('WAV header');
      let fmt = 0, block = 0, size = 0;
      for (let off = 12; off + 8 <= limit;) {
        const tag = view.getUint32(off), n = view.getUint32(off + 4,true), start = off + 8;
        if (n > limit - start) throw Error('WAV chunk');
        if (tag === 0x666d7420 && n >= 16) fmt = start;
        if (tag === 0x64617461 && n > 0 && !(n % 2)) { block = start; size = n; }
        off = start + n + (n % 2);
      }
      const sampleRate = fmt && view.getUint32(fmt + 4,true);
      if (!fmt || !block || view.getUint16(fmt,true) !== 1 || view.getUint16(fmt + 2,true) !== 1 ||
          view.getUint16(fmt + 12,true) !== 2 || view.getUint16(fmt + 14,true) !== 16 ||
          sampleRate < 16000 || sampleRate > 48000 || size / (2 * sampleRate) > 3) throw Error('WAV format');
      const frames = size / 2;
      let peak = 0;
      for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(view.getInt16(block + i * 2,true)));
      if (peak < 128) throw Error('WAV empty');
      const out = engine.createBuffer(1, frames, sampleRate), samples = out.getChannelData(0);
      const edge = Math.max(1, Math.round(sampleRate * .004));
      const gain = Math.min(1.5 / 32768, .43 / peak);
      for (let i = 0; i < frames; i++) {
        const fade = Math.min(1, i / edge, (frames - 1 - i) / edge);
        samples[i] = fade ? view.getInt16(block + i * 2,true) * gain * fade : 0;
      }
      result = out;
    } catch {}
    recordingBytes.delete(file);
    recordingClips.set(file, result);
    return result;
  }
  function react(engine, kind, now, style) {
    const source=engine.createBufferSource();
    source.buffer=recordingClip(engine,kind) ?? petClip(engine,kind,style);
    voice(engine,source,source,now,now+source.buffer.duration,g=>g.setValueAtTime(1,now));
  }
  function play(kind = 'tap', style) {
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
        if (reactions.has(kind)) { react(engine, kind, now, style); return; }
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
      else unlock(engine)?.then(ring).catch(() => {});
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
    if (!enabled) return;
    // Ask to resume synchronously in the *trusted capture event*. iOS can
    // reject a second attempt after activation is gone while this one is pending.
    try {
      const engine = context();
      if (engine) unlock(engine);
    } catch {}
    if (target.matches('[data-answer], [data-action="preview-audio"], #number-answer [type="submit"]')) return;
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
