import test from 'node:test'
import assert from 'node:assert/strict'
import { newStaffRound, staffRecord } from '../public/staff-reading.js'
import { describeAttempt } from '../public/progress.js'
import { unitOne } from '../public/skills.js'

test('both prompts stay within C4–G4 and a new pair starts with a different note', () => {
  let previous
  for (let i = 0; i < 40; i++) {
    const round = newStaffRound(previous)
    for (const index of [round.identify, round.place]) assert.ok([0, 1, 2, 3, 4].includes(index))
    assert.notEqual(round.identify, previous?.identify)
    assert.notEqual(round.place, round.identify)
    previous = round
  }
})

test('first identification, pending placement and each completed score stay distinct', () => {
  for (const identified of [false, true]) {
    for (const placed of [false, true]) {
      const round = newStaffRound()
      round.named = identified ? round.identify : (round.identify + 1) % 5
      round.checkedAt = new Date().toISOString()
      round.selected = placed ? round.place : (round.place + 1) % 5
      const partial = staffRecord(round, 'learner')
      assert.deepEqual([partial.identified, partial.placed], [identified, null])
      round.submitted = true
      assert.deepEqual(staffRecord(round, 'learner'), { ...partial, placed })
      const row = { skill_id: unitOne.staff.id, first_identification: identified, first_placement: null }
      assert.match(describeAttempt(row), /Placement pending/)
      assert.ok(describeAttempt({ ...row, first_placement: placed }).endsWith(
        `Identification ${Number(identified)}/1 · Placement ${Number(placed)}/1`))
    }
  }
})
