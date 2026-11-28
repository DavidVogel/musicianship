import { selfAssessments, unitOne } from './skills.js'
import { measureMatches } from './music.js'

function phraseKey(target) {
  return target.map(note => note.pitch + '/' + note.beats).join(' ')
}

export function performanceResult(learner, target, assessment, skill) {
  return {
    learner, attempt: crypto.randomUUID(), skill: skill.id, phrase: phraseKey(target),
    checked_at: new Date().toISOString(), assessment
  }
}

// A checked answer and its later correction share one attempt in the database.
export function firstResult(learner, target, result, skill = unitOne.melody) {
  return {
    learner, attempt: crypto.randomUUID(), skill: skill.id,
    phrase: phraseKey(target),
    checked_at: new Date().toISOString(),
    pitch: skill.id === unitOne.rhythm.id ? null : result.filter(bar => bar.pitch).length,
    rhythm: result.filter(bar => bar.rhythm).length, bars: result.length,
    finished: result.every(measureMatches)
  }
}

export function describeAttempt(row) {
  if (row.skill_id === unitOne.singing.id || row.skill_id === unitOne.keyboard.id) {
    const skill = row.skill_id === unitOne.keyboard.id ? unitOne.keyboard : unitOne.singing
    return `${skill.title} · Self-assessed · ${selfAssessments[row.self_assessment]}`
  }
  if (row.skill_id === unitOne.staff.id) {
    const placement = row.first_placement === null ? 'pending' : row.first_placement ? '1/1' : '0/1'
    return `${unitOne.staff.title} · Identification ${row.first_identification ? '1/1' : '0/1'} · Placement ${placement}`
  }
  const rhythmOnly = row.skill_id === unitOne.rhythm.id
  const skill = rhythmOnly ? unitOne.rhythm : unitOne.melody
  const firstPass = row.first_rhythm === row.measure_count && (rhythmOnly || row.first_pitch === row.measure_count)
  const outcome = firstPass ? 'Correct on first check' : row.completed ? 'Corrected after feedback' : 'Needs practice'
  const pitch = rhythmOnly ? '' : `pitch ${row.first_pitch}/${row.measure_count} measures, `
  return `${skill.title} · ${outcome} · First check: ${pitch}rhythm ${row.first_rhythm}/${row.measure_count} measures.`
}

// Keep unacknowledged writes through reloads. Separate keys let tabs flush safely.
export function pendingWrites(storage, learner) {
  const prefix = 'musicianship.pending.v1.' + learner + '.'
  const memory = new Map()
  return {
    add(record) {
      const key = prefix + record.attempt + (record.finished || record.placed != null ? '.finished' : '.first')
      memory.set(key, record)
      try { storage().setItem(key, JSON.stringify(record)) } catch { /* Retry from memory. */ }
    },
    list() {
      const entries = new Map(memory)
      try {
        const store = storage()
        for (const key of Object.keys(store)) {
          if (key.startsWith(prefix)) {
            const record = JSON.parse(store.getItem(key))
            if (record?.learner === learner) entries.set(key, record)
          }
        }
      } catch { /* Storage may be unavailable in private browsing. */ }
      return entries
    },
    acknowledge(key) {
      memory.delete(key)
      try { storage().removeItem(key) } catch { /* A later retry is idempotent. */ }
    }
  }
}
