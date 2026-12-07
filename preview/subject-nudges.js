'use strict';
((root, factory) => {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IslandsSubjectNudges = api;
})(typeof window === 'object' ? window : globalThis, (root) => {
  const ids = ['math', 'russian', 'reading', 'world', 'english'];
  const idSet = new Set(ids);
  const DAY_MS = 86400000;
  const WAIT_DAYS = 4;
  const activeDay = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  };
  function dayIndex(value) {
    if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return null;
    const stamp = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value ? stamp / DAY_MS : null;
  }
  function lessonSubject(lesson) {
    if (!lesson) return '';
    const match = typeof lesson.id === 'string' && /^daily-quest-(math|russian)-[0-6]$/.exec(lesson.id);
    const subject = match ? match[1] : (lesson.subject === 'multiplication' ? 'math' : lesson.subject);
    return idSet.has(subject) ? subject : '';
  }
  function selectSubjects(state, lessons, visits, today) {
    const now = dayIndex(today);
    if (now === null || !Array.isArray(lessons)) return [];
    const index = new Map();
    const validLessons = new Set();
    lessons.forEach(l => {
      validLessons.add(l.id);
      const subject = lessonSubject(l);
      if (subject) index.set(l.id, subject);
    });
    const last = new Map();
    const workedDays = new Set();
    const record = (lessonId, date) => {
      const subject = index.get(lessonId);
      const time = dayIndex(date);
      if (time !== null && time <= now) {
        if (subject) last.set(subject, Math.max(last.get(subject) ?? -Infinity, time));
        // A genuine completed activity is evidence the learner has settled in.
        if (validLessons.has(lessonId)) workedDays.add(time);
      }
    };
    for (const [id, completed] of Object.entries(state?.completed || {})) record(id, completed?.last);
    for (const [date, completed] of Object.entries(state?.days || {})) {
      if (Array.isArray(completed)) for (const id of completed) record(id, date);
    }
    // Wait until the learner has practiced on at least two separate days.
    if (workedDays.size < 2) return [];
    for (const subject of ids) {
      const time = dayIndex(visits?.[subject]);
      if (time !== null && time <= now) last.set(subject, Math.max(last.get(subject) ?? -Infinity, time));
    }
    const known = new Set(index.values());
    return ids.filter(subject => known.has(subject) && now - (last.get(subject) ?? -Infinity) >= WAIT_DAYS)
      .sort((a, b) => (last.get(a) ?? -Infinity) - (last.get(b) ?? -Infinity) || ids.indexOf(a) - ids.indexOf(b))
      .slice(0, 2).map(id => ({id, never: !last.has(id)}));
  }

  const memory = new Map();
  let shown = null;
  function readKey(key) {
    const prior = memory.get(key) || {visits:{}};
    try {
      const parsed = JSON.parse(root.localStorage.getItem(key));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const copy = {visits:{...prior.visits}, day:prior.day};
        if (dayIndex(parsed.day) !== null && (!copy.day || parsed.day > copy.day)) copy.day = parsed.day;
        for (const id of ids) {
          const v = parsed.visits?.[id];
          if (dayIndex(v) !== null && (!copy.visits[id] || v > copy.visits[id])) copy.visits[id] = v;
        }
        return copy;
      }
    } catch {}
    return prior;
  }
  function writeKey(key, data) {
    memory.set(key, data);
    try { root.localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  function close(restore) {
    if (!shown) return;
    const node = shown.node;
    const comesFromCard = node.contains(root.document.activeElement);
    node.remove();
    if (restore && comesFromCard) root.document.querySelector('#main')?.focus();
    root.document.removeEventListener('keydown', handleEscape);
    shown = null;
  }
  function handleEscape(event) {
    if (event.key !== 'Escape' || root.document.querySelector('dialog[open]')) return;
    close(true);
  }
  function node(doc, tag, cls, content) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (content) el.textContent = content;
    return el;
  }
  function renderPanel(suggestions, subjects) {
    const doc = root.document;
    const card = node(doc, 'aside', 'subject-nudges');
    card.id = 'subject-nudges';
    card.setAttribute('aria-labelledby', 'subject-nudges-title');
    const body = node(doc, 'div', 'subject-nudges-intro');
    const compass = node(doc, 'span', 'subject-nudges-mark', '✦');
    compass.setAttribute('aria-hidden', 'true');
    const copy = node(doc, 'div');
    const heading = node(doc, 'h2', '', 'Заглянем на другие острова?');
    heading.id = 'subject-nudges-title';
    copy.appendChild(heading);
    copy.appendChild(node(doc, 'p', '', 'Хочешь выбрать одно короткое задание?'));
    body.appendChild(compass);
    body.appendChild(copy);
    card.appendChild(body);
    const options = node(doc, 'div', 'subject-nudges-options');
    for (const pick of suggestions) {
      const subject = subjects.find(s => s.id === pick.id);
      if (!subject) continue;
      const link = node(doc, 'a', 'subject-nudges-link');
      link.href = '#subject/' + pick.id;
      const icon = node(doc, 'span', 'subject-nudges-icon', subject.icon);
      icon.setAttribute('aria-hidden','true');
      link.appendChild(icon);
      link.appendChild(node(doc, 'span', '', subject.name));
      link.addEventListener('click', () => close(false));
      options.appendChild(link);
    }
    if (!options.children.length) return null;
    card.appendChild(options);
    const defer = node(doc, 'button', 'subject-nudges-defer', 'Не сегодня');
    defer.type = 'button';
    defer.addEventListener('click', () => close(true));
    card.appendChild(defer);
    return card;
  }

  function refresh({state, lessons, subjects, key} = {}) {
    const doc = root.document;
    if (!doc || !state || typeof key !== 'string' || !key || !Array.isArray(subjects)) return;
    const hash = root.location.hash.replace(/^#/, '');
    const storageKey = key + ':subject-nudges:v1';
    const date = root.IslandsDailyQuest?.day?.() ?? activeDay();
    const data = readKey(storageKey);
    const visited = /^(?:subject\/)(math|russian|reading|world|english)$/.exec(hash);
    const openLesson = /^lesson\/([^/]+)$/.exec(hash);
    const latestSubject = visited ? visited[1] : /^multiplication(?:\/|$)/.test(hash) ? 'math' :
      openLesson && Array.isArray(lessons) ? lessonSubject(lessons.find(l => l.id === openLesson[1])) : '';
    if (latestSubject && data.visits[latestSubject] !== date) {
      data.visits[latestSubject] = date;
      writeKey(storageKey, data);
    }
    const canShow = (!hash || hash === 'home') && !state.active &&
      (!root.islandsPilotChildId || root.islandsLearningReady === true) &&
      !doc.querySelector('dialog[open], #game-shell[inert]');
    if (shown && (!canShow || shown.key !== storageKey || shown.day !== date)) close(false);
    if (!canShow || shown || data.day === date) return;
    const suggestions = selectSubjects(state, lessons, data.visits, date);
    if (!suggestions.length) return;
    const card = renderPanel(suggestions, subjects);
    const main = doc.querySelector('#main');
    if (!card || !main?.parentNode) return;
    // Keep the card outside #main so subsequent home renders don't remove it.
    main.parentNode.insertBefore(card, main.nextSibling);
    shown = {key:storageKey, day:date, node:card};
    doc.addEventListener('keydown', handleEscape);
    data.day = date;
    writeKey(storageKey, data);
  }

  return {refresh, selectSubjects, dayIndex};
});
