// A checked answer and its later correction share one attempt in the database.
export function firstResult(learner, target, result) {
  return {
    learner, attempt: crypto.randomUUID(), skill: 'dictation.steps-skips.v1',
    phrase: target.map(note => note.pitch + '/' + note.beats).join(' '),
    checked_at: new Date().toISOString(), pitch: result.filter(bar => bar.pitch).length,
    rhythm: result.filter(bar => bar.rhythm).length, bars: result.length,
    finished: result.every(bar => bar.pitch && bar.rhythm)
  }
}

// Keep unacknowledged writes through reloads. Separate keys let tabs flush safely.
export function pendingWrites(storage, learner) {
  const prefix = 'musicianship.pending.v1.' + learner + '.'
  const memory = new Map()
  return {
    add(record) {
      const key = prefix + record.attempt + (record.finished ? '.finished' : '.first')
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
