'use strict';

(() => {
  const validMode = value => ['system', 'day', 'night'].includes(value) ? value : 'system';

  window.IslandsRoomTheme = {
    create({preview = false, onChange = () => {}} = {}) {
      const key = preview ? 'islands-preview-theme-v1' : 'islands-theme-v1';
      let media;
      try { media = window.matchMedia?.('(prefers-color-scheme: dark)'); } catch {}
      function read() {
        try { return validMode(window.localStorage.getItem(key)); } catch { return 'system'; }
      }
      let mode = read();
      const resolved = () => mode === 'night' || (mode === 'system' && media?.matches) ? 'night' : 'day';
      let lastPaintedMode = mode;
      let lastPaintedResolution = resolved();
      let disposed = false;

      function refresh() {
        const color = resolved();
        if (disposed || (mode === lastPaintedMode && color === lastPaintedResolution)) return;
        lastPaintedMode = mode;
        lastPaintedResolution = color;
        onChange(color, mode);
      }
      function reread() {
        mode = read();
        refresh();
      }
      function storageChanged(event) {
        if (event.key !== key && event.key !== null) return;
        try { if (event.storageArea && event.storageArea !== window.localStorage) return; } catch { return; }
        mode = event.key === null ? read() : validMode(event.newValue);
        refresh();
      }

      if (media?.addEventListener) media.addEventListener('change', refresh);
      else media?.addListener?.(refresh);
      window.addEventListener?.('storage', storageChanged);
      window.addEventListener?.('pageshow', reread);

      return {
        mode: () => mode,
        resolved,
        setMode(value) {
          if (disposed) return false;
          mode = validMode(value);
          let persisted = false;
          try {
            window.localStorage.setItem(key, mode);
            persisted = true;
          } catch {}
          refresh();
          return persisted;
        },
        dispose() {
          disposed = true;
          if (media?.removeEventListener) media.removeEventListener('change', refresh);
          else media?.removeListener?.(refresh);
          window.removeEventListener?.('storage', storageChanged);
          window.removeEventListener?.('pageshow', reread);
        }
      };
    }
  };
  // Match the game before CSS paints, including an explicit day override.
  const html = window.document?.documentElement;
  if (html?.dataset.roomMode) {
    let saved;
    try { saved = window.localStorage.getItem(html.dataset.roomMode === 'family' ? 'islands-theme-v1' : 'islands-preview-theme-v1'); } catch {}
    const mode = validMode(saved);
    const isDark = mode === 'night' || (mode === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
    html.dataset.theme = isDark ? 'night' : 'day';
    window.document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark ? '#191429' : '#f6f2ff');
  }
})();
