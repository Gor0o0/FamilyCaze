import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, normalizePreferences, readPreferences, settingsKey } from '../src/features/settings/preferences.ts'

test('settings preserve supported device preferences and discard unknown keys', () => {
  assert.deepEqual(normalizePreferences({ startPage: '/inventory', headerArt: false, motion: 'reduce', audio: 10 }), {
    startPage: '/inventory', headerArt: false, motion: 'reduce',
  })
})

test('old, malformed, or untrusted preferences fall back independently', () => {
  for (const invalid of [null, false, 'reduce', [], { startPage: '//external.test', headerArt: 0, motion: 'instant' }, { startPage: 'constructor' }, { startPage: '/rooms/live/123' }]) {
    assert.deepEqual(normalizePreferences(invalid), defaults)
  }
  assert.deepEqual(normalizePreferences({ headerArt: false, startPage: 'bad' }), { ...defaults, headerArt: false })
  assert.notEqual(normalizePreferences(null), defaults)
})

test('settings can be read from storage and tolerate blocked or corrupt storage', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const install = getItem => Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem } })
  try {
    install(key => { assert.equal(key, settingsKey); return JSON.stringify({ startPage: '/mailbox' }) })
    assert.deepEqual(readPreferences(), { ...defaults, startPage: '/mailbox' })
    install(() => '{broken')
    assert.deepEqual(readPreferences(), defaults)
    install(() => { throw Error('Storage disabled') })
    assert.deepEqual(readPreferences(), defaults)
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})
