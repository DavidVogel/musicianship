import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../public/lessons.js'
import { lessonClip } from '../public/lesson.js'
import { beatCount, measures } from '../public/music.js'
import { units } from '../public/units.js'

const blocks = unit => lessons[unit.id].sections.flatMap((section, s) => section.blocks.map((block, b) => ({ block, action: `lesson-${s}-${b}` })))

test('every unit has a lesson that points only at its own practice tabs', () => {
  for (const unit of units) {
    const lesson = lessons[unit.id]
    assert.ok(lesson.title && lesson.intro && lesson.goals.length && lesson.minutes)
    for (const section of lesson.sections) {
      assert.ok(section.title && section.blocks.length)
      if (section.practice) assert.ok(['staff', 'sing', 'keyboard', 'dictate', 'rhythm'].includes(section.practice))
    }
    assert.ok(lesson.sections.at(-1).blocks.some(block => block.questions?.every(pair => pair.length === 2)))
  }
})

test('notated examples fill their measures and use only what the unit teaches', () => {
  for (const unit of units) {
    const [low, high] = [Math.min(...unit.staves.map(staff => staff.low)), Math.max(...unit.staves.map(staff => staff.high))]
    const meters = unit.meter.split(', ').map(meter => Number(meter[0]))
    for (const { block } of blocks(unit)) {
      if (block.phrase) {
        assert.ok(meters.includes(block.spec.beats))
        assert.deepEqual(measures(block.phrase, block.spec).map(beatCount), Array(block.spec.bars).fill(block.spec.beats))
        assert.ok(block.phrase.every(note => unit.durations.includes(note.beats) && (note.pitch === null ? unit.rests : note.pitch >= low && note.pitch <= high)))
      }
      if (block.staves) {
        assert.ok(block.staves.every(staff => staff.pitches.length === block.labels.length))
        assert.ok(block.staves.flatMap(staff => staff.pitches).every(pitch => pitch === null || (pitch >= low && pitch <= high)))
      }
      if (block.values) assert.ok(block.values.every(beats => unit.durations.includes(beats)))
    }
  }
})

test('lesson play buttons sound the example after one measure of clicks', () => {
  const [first, second] = units
  const sounds = unit => blocks(unit).flatMap(({ block, action }) => block.label ? [{ block, clip: lessonClip(unit, action) }] : [])
  for (const unit of units) {
    for (const { block, clip } of sounds(unit)) {
      assert.ok(clip)
      if (block.phrase) assert.deepEqual([clip.notes, clip.clicks], [block.phrase, block.spec.beats])
    }
  }
  assert.deepEqual(sounds(first)[0].clip, { notes: [], clicks: 8 })
  const grand = sounds(second).find(({ block }) => block.staves?.length === 2).clip
  // Middle C is written on both staves and heard once.
  assert.deepEqual(grand.notes.map(note => note.pitch), [-4, -3, -2, -1, 0, 1, 2, 3, 4])
  assert.equal(lessonClip(first, 'lesson-0-0'), null)
  assert.equal(lessonClip(first, 'start'), null)
})
