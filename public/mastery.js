import { isNotation, isPerformed, isRhythmSkill } from './skills.js'
import { describeAttempt } from './progress.js'

// The thresholds follow "Mastery and review" in CURRICULUM.md.
const day = 24 * 60 * 60 * 1000
export const reviewAfterDays = 7
export const historyDepth = 20
const notationItems = 20
const notationPass = 18
const dictations = 5
const dictationPass = 0.8
const performances = 3

// Skill keys in the order of the practice tabs, with the tab each one opens.
export const skillStages = [['staff', 'staff'], ['singing', 'sing'], ['keyboard', 'keyboard'], ['melody', 'dictate'], ['rhythm', 'rhythm']]
const stateLabels = { new: 'Not started', practicing: 'Practicing', mastered: 'Mastered', review: 'Review due' }
const marks = { new: '○', practicing: '◐', mastered: '●', review: '↻' }

// `rows` holds one skill's attempts, newest first.
export function skillProgress(id, rows = [], now = Date.now()) {
  // Self-ratings made before takes were recorded and graded no longer count.
  if (isPerformed(id)) rows = rows.filter(row => row.self_assessment == null)
  if (!rows.length) return { state: 'new', detail: '' }
  let mastered, detail
  if (isPerformed(id)) {
    // One slip is one measure wrong in pitch or in rhythm.
    const recent = rows.slice(0, performances)
    const clean = recent.filter(row => row.first_pitch + row.first_rhythm >= 2 * row.measure_count - 1).length
    mastered = clean === performances
    detail = `${clean} of last ${recent.length} recorded ${recent.length === 1 ? 'take' : 'takes'} with no more than one slip`
  } else if (isNotation(id)) {
    // Naming and placing are separate items. A placement not yet answered is left out.
    const items = rows.flatMap(row => row.first_placement == null ? [row.first_identification] : [row.first_placement, row.first_identification]).slice(0, notationItems)
    const right = items.filter(Boolean).length
    mastered = items.length === notationItems && right >= notationPass
    detail = `${right} of last ${items.length} correct`
  } else {
    const recent = rows.slice(0, dictations)
    const total = key => recent.reduce((sum, row) => sum + row[key], 0)
    const bars = total('measure_count')
    const rhythm = total('first_rhythm')
    const rhythmOnly = isRhythmSkill(id)
    const pitch = rhythmOnly ? bars : total('first_pitch')
    mastered = recent.length === dictations && Math.min(rhythm, pitch) >= dictationPass * bars
    const span = recent.length === 1 ? 'last dictation' : `last ${recent.length} dictations`
    detail = (rhythmOnly ? `${rhythm} of ${bars} measures` : `pitch ${pitch} of ${bars}, rhythm ${rhythm} of ${bars} measures`) + ` on first check, ${span}`
  }
  const days = Math.floor((now - Date.parse(rows[0].first_checked_at)) / day)
  if (mastered && days >= reviewAfterDays) return { state: 'review', detail: `last practiced ${days} days ago` }
  return { state: mastered ? 'mastered' : 'practicing', detail }
}

// A unit is complete when every skill is mastered. Singing and keyboard need recorded takes.
export function unitProgress(unit, history, now) {
  const skills = skillStages.map(([key, stage]) => {
    const skill = unit.skills[key]
    return { ...skill, stage, ...skillProgress(skill.id, history?.get(skill.id), now) }
  })
  const held = skill => skill.state === 'mastered' || skill.state === 'review'
  return {
    skills, mastered: skills.filter(held).length,
    complete: skills.every(held)
  }
}

export function progressHtml(units, progress, now) {
  const notes = {
    guest: 'You are practicing as a guest, so nothing is being tracked. Sign in below to keep your progress.',
    off: 'Practice history is off in the local preview.',
    loading: 'Loading your practice history…',
    error: 'Your practice history could not be loaded. Use Retry sync below.'
  }
  const note = notes[progress.status] ? `<p class="hint" role="status">${notes[progress.status]}</p>` : ''
  const sections = units.map(unit => {
    const { skills, mastered, complete } = unitProgress(unit, progress.history, now)
    const rows = skills.map(skill => `<li class="skill ${skill.state}">
      <span class="skill-mark" aria-hidden="true">${marks[skill.state]}</span>
      <span class="skill-title">${skill.title}</span>
      <span class="skill-state">${stateLabels[skill.state]}</span>
      <span class="skill-detail">${skill.detail}</span>
      <button type="button" class="btn" data-action="practice-${unit.id}-${skill.stage}" aria-label="${skill.state === 'review' ? 'Review' : 'Practice'} ${skill.title}, Unit ${unit.id}">${skill.state === 'review' ? 'Review' : 'Practice'}</button>
    </li>`).join('')
    const status = complete ? 'Unit complete' : `${mastered} of ${skills.length} mastered`
    return `<section class="unit-progress" aria-labelledby="progress-${unit.id}">
      <div class="unit-head"><h2 id="progress-${unit.id}"><small>Unit ${unit.id}</small> ${unit.title} ${unit.emphasis}</h2>
        <p class="unit-status${complete ? ' complete' : ''}">${status}</p></div>
      <ul class="skills">${rows}</ul></section>`
  }).join('')
  const recent = progress.recent?.length ? `<section class="recent"><h3>Recent practice</h3><ul>${progress.recent.map(row =>
    `<li>${new Date(row.first_checked_at).toLocaleDateString()} · ${describeAttempt(row)}</li>`).join('')}</ul></section>` : ''
  return `${note}${sections}
    <details class="rules"><summary>How mastery is measured</summary><ul>
      <li><strong>Read and place notes:</strong> ${notationPass} of your last ${notationItems} first answers correct. Naming and placing count separately.</li>
      <li><strong>Dictation:</strong> ${dictationPass * 100} percent of measures correct on the first check across your last ${dictations} dictations, for pitch and for rhythm.</li>
      <li><strong>Sight singing and keyboard:</strong> your last ${performances} recorded takes each have no more than one measure wrong in pitch or in rhythm. Only the first take of a phrase counts, and practice without recording is not tracked.</li>
      <li><strong>Review:</strong> a mastered skill is due for review after ${reviewAfterDays} days without practice. Results that slip below the mark return it to practicing.</li>
      <li><strong>Unit complete:</strong> all five skills are mastered.</li>
    </ul></details>${recent}`
}
