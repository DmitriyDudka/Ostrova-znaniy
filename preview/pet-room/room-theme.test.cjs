'use strict';
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const source = readFileSync(join(__dirname, 'room-theme.js'), 'utf8');

function fixture({dark = false, seed = {}, noStorage = false, noMedia = false, legacy = false} = {}) {
  const values = new Map(Object.entries(seed)), windowEvents = new Map(), mediaEvents = new Set();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const media = {matches: dark};
  if (legacy) {
    media.addListener = cb => mediaEvents.add(cb);
    media.removeListener = cb => mediaEvents.delete(cb);
  } else {
    media.addEventListener = (_, cb) => mediaEvents.add(cb);
    media.removeEventListener = (_, cb) => mediaEvents.delete(cb);
  }
  const window = {
    get localStorage() { if (noStorage) throw Error('Storage disabled'); return storage; },
    addEventListener: (name, callback) => windowEvents.set(name, callback),
    removeEventListener: name => windowEvents.delete(name),
  };
  if (!noMedia) window.matchMedia = query => {
    assert.equal(query, '(prefers-color-scheme: dark)');
    return media;
  };
  vm.runInNewContext(source, {window});
  assert.equal(windowEvents.size + mediaEvents.size, 0, 'loading module never starts listeners');
  const changes = [];
  return {
    create: (extra = {}) => window.IslandsRoomTheme.create({onChange: (...event) => changes.push(event), ...extra}),
    changes, values, storage,
    emitSystem: matches => { media.matches = matches; mediaEvents.forEach(cb => cb()); },
    emitStorage: event => windowEvents.get('storage')?.(event),
    emitPageShow: () => windowEvents.get('pageshow')?.({persisted:true}),
    listenerCount: () => windowEvents.size + mediaEvents.size
  };
}

test('defaults to device theme, follows live changes, and skips initial no-op and duplicate notifications', () => {
  const f = fixture({dark: true}), controller = f.create();
  assert.equal(controller.mode(), 'system');
  assert.equal(controller.resolved(), 'night');
  assert.deepEqual(f.changes, []);
  f.emitSystem(false);
  f.emitSystem(false);
  f.emitSystem(true);
  assert.deepEqual(f.changes, [['day', 'system'], ['night', 'system']]);
  controller.dispose();
  assert.equal(f.listenerCount(), 0);
});

test('same family key and manual mode as the main app; returns to system on demand', () => {
  const f = fixture({seed: {'islands-theme-v1': 'night'}, legacy: true}), controller = f.create();
  assert.equal(controller.mode(), 'night');
  assert.equal(controller.resolved(), 'night');
  f.emitSystem(true);
  f.emitSystem(false);
  assert.deepEqual(f.changes, []);
  assert.equal(controller.setMode('system'), true);
  assert.equal(f.values.get('islands-theme-v1'), 'system');
  assert.deepEqual(f.changes, [['day', 'system']]);
  controller.dispose();
  assert.equal(f.listenerCount(), 0);
});

test('preview and family preferences remain isolated and mirror relevant local storage events', () => {
  const f = fixture({seed: {'islands-theme-v1': 'night', 'islands-preview-theme-v1': 'day'}}), controller = f.create({preview: true});
  assert.equal(controller.mode(), 'day');
  f.emitStorage({key: 'islands-theme-v1', newValue: 'night', storageArea: f.storage});
  f.emitStorage({key: 'islands-preview-theme-v1', newValue: 'night', storageArea: {}});
  assert.deepEqual(f.changes, []);
  f.emitStorage({key: 'islands-preview-theme-v1', newValue: 'night', storageArea: f.storage});
  assert.equal(controller.resolved(), 'night');
  f.values.clear();
  f.emitStorage({key: null, storageArea: f.storage});
  assert.deepEqual(f.changes, [['night', 'night'], ['day', 'system']]);
  assert.equal(controller.setMode('night'), true);
  assert.equal(f.values.get('islands-preview-theme-v1'), 'night');
  assert.equal(f.values.has('islands-theme-v1'), false);
});

test('still handles manual preference without usable storage or a media query API', () => {
  const f = fixture({noStorage: true, noMedia: true}), controller = f.create();
  assert.equal(controller.resolved(), 'day');
  assert.equal(controller.setMode('night'), false);
  assert.equal(controller.resolved(), 'night');
  assert.equal(controller.setMode('unknown'), false);
  assert.equal(controller.mode(), 'system');
  assert.deepEqual(f.changes, [['night', 'night'], ['day', 'system']]);
});

test('back-forward cache rereads a theme changed on the game page', () => {
  const f = fixture({seed: {'islands-theme-v1': 'night'}}), controller = f.create();
  f.values.set('islands-theme-v1','day');
  f.emitPageShow();
  assert.equal(controller.resolved(), 'day');
  assert.deepEqual(f.changes, [['day', 'day']]);
});
