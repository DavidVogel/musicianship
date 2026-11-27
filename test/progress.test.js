import test from 'node:test'
import assert from 'node:assert/strict'
import { firstResult, pendingWrites } from '../public/progress.js'
import { publicConfig } from '../scripts/site.js'

test('first submission keeps separate pitch and rhythm evidence', () => {
  const record = firstResult('a', [{ pitch: 0, beats: 2 }], [{ pitch: true, rhythm: true }, { pitch: false, rhythm: true }])
  assert.deepEqual([record.phrase, record.pitch, record.rhythm, record.bars, record.finished], ['0/2', 1, 2, 2, false])
})

test('pending checks and corrections survive a reload and stay with their owner', () => {
  class Storage {
    setItem(key, value) { this[key] = value }
    getItem(key) { return this[key] }
    removeItem(key) { delete this[key] }
  }
  const store = new Storage()
  const open = user => pendingWrites(() => store, user)
  const record = { learner: 'a', attempt: '1', finished: false }
  open('a').add(record)
  open('a').add({ ...record, finished: true })
  assert.equal(open('b').list().size, 0)
  const pending = open('a').list()
  assert.deepEqual([...pending.values()].map(row => row.finished), [false, true])
  for (const key of pending.keys()) open('a').acknowledge(key)
  assert.equal(open('a').list().size, 0)
})

test('only the local preview may omit managed auth config', () => {
  assert.equal(publicConfig({}, true), null)
  assert.throws(() => publicConfig({}))
  const config = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }
  assert.deepEqual(publicConfig(config).providers, ['google', 'github'])
  assert.throws(() => publicConfig({ ...config, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_test' }))
  assert.throws(() => publicConfig({ ...config, AUTH_PROVIDERS: 'unknown' }))
})
