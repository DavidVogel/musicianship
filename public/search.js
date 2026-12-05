import { lessons } from './lessons.js'
import { glossary, references } from './reference.js'
import { skillStages } from './mastery.js'
import { planned } from './home.js'

// Search over the course's own text, done in the browser. Each entry is a place a
// result can open: { where, title, text, action }. `action` is one the app acts on.
const plain = html => html.replace(/<[^>]+>/g, '')
function blockText(block) {
  if (typeof block === 'string') return plain(block)
  return [block.list, block.questions?.flat(), block.table?.head, block.table?.rows.flat(), block.label, block.caption].flat().filter(Boolean).map(plain).join(' ')
}

export function buildIndex(units) {
  const entries = [
    { where: 'Home', title: 'Introduction and contents', action: 'home', text: 'What musicianship is, how a unit works, what you need (headphones or speakers, a microphone, a piano or keyboard, MIDI) and the list of units.' },
    { where: 'Progress', title: 'Your progress', action: 'progress', text: 'Which skills are not started, practicing, mastered or due for review, the mastery rules and your recent results. Sign in to save results.' }
  ]
  for (const unit of units) {
    const lesson = lessons[unit.id]
    const name = 'Unit ' + unit.id
    entries.push({ where: name, title: `${unit.title} ${unit.emphasis}`, action: 'unit-' + unit.id, text: `${unit.summary} Key: ${unit.key}. Meter: ${unit.meter}.` })
    entries.push({ where: name + ' / Lesson', title: lesson.title, action: `practice-${unit.id}-lesson`, text: [lesson.intro, ...lesson.goals].join(' ') })
    lesson.sections.forEach((section, index) => entries.push({
      where: name + ' / Lesson', title: section.title, action: `find-${unit.id}-lesson-${index}`, text: section.blocks.map(blockText).filter(Boolean).join(' ')
    }))
    // Glossary terms are found one by one, in the unit that introduces them.
    const reference = references[unit.id]
    reference.sections.forEach((section, index) => {
      const found = `find-${unit.id}-reference-${index}`
      if (section.blocks.some(block => block.terms)) {
        for (const [term, meaning] of glossary[unit.id]) entries.push({ where: name + ' / Glossary', title: term, action: found, text: meaning })
      } else entries.push({ where: name + ' / Reference', title: section.title, action: found, text: section.blocks.map(blockText).filter(Boolean).join(' ') })
    })
    for (const [skill, stage] of skillStages) {
      const { title, constraints, response } = unit.skills[skill]
      entries.push({ where: name + ' / Practice', title, action: `practice-${unit.id}-${stage}`, text: `${response} ${constraints}` })
    }
  }
  for (const [id, title] of planned) entries.push({ where: `Unit ${id} / Planned`, title, action: 'home', text: 'This unit is planned and not yet available.' })
  return entries
}

const escapeHtml = text => text.replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character])
// Words keep the characters that matter in music: 3/4, F#, C4.
const wordsOf = query => query.toLowerCase().split(/[^a-z0-9/#]+/).filter(Boolean)
// A word matches at the start of a word in the text: "rest" finds "rests", not "interest".
// A word of one or two characters, such as a note name, must match a whole word.
const pattern = word => word.replace(/[/#]/g, '\\$&') + (word.length < 3 ? '(?![a-z0-9#])' : '')
const finder = (words, flags) => new RegExp(`(?<![a-z0-9])(?:${words.map(pattern).join('|')})`, flags)
function marked(text, words) {
  const find = finder(words, 'gi')
  let html = ''
  let from = 0
  for (const match of text.matchAll(find)) {
    html += escapeHtml(text.slice(from, match.index)) + `<mark>${escapeHtml(match[0])}</mark>`
    from = match.index + match[0].length
  }
  return html + escapeHtml(text.slice(from))
}
// About a line and a half of text around the first match, cut at word boundaries.
function excerpt(text, words, length = 150) {
  const phrase = text.toLowerCase().indexOf(words.join(' '))
  const at = phrase < 0 ? text.search(finder(words, 'i')) : phrase
  if (text.length <= length) return text
  let start = Math.max(0, Math.min(at - 45, text.length - length))
  if (start) start = text.indexOf(' ', start) + 1
  let end = Math.min(text.length, start + length)
  if (end < text.length) end = text.lastIndexOf(' ', end)
  return (start ? '… ' : '') + text.slice(start, end) + (end < text.length ? ' …' : '')
}

// Entries that contain every word of the query, best first. A match in a title counts
// for more than matches in the text, and the words together count for more than apart. `title` and `snippet` are HTML with matches marked.
export function search(index, query, limit = 8) {
  const words = wordsOf(query)
  if (!words.join('').length || query.trim().length < 2) return []
  const count = (text, word) => [...text.matchAll(finder([word], 'gi'))].length
  const phrase = words.join(' ')
  return index.map((entry, order) => {
    let score = words.length < 2 ? 0 : (entry.title.toLowerCase().includes(phrase) ? 20 : 0) + (entry.text.toLowerCase().includes(phrase) ? 8 : 0)
    for (const word of words) {
      const inTitle = count(entry.title, word) + count(entry.where, word)
      const inText = count(entry.text, word)
      if (!inTitle && !inText) return null
      score += (inTitle ? 10 : 0) + Math.min(inText, 5)
    }
    return { entry, order, score }
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.order - b.order).slice(0, limit).map(({ entry }) => ({
    where: entry.where, action: entry.action, title: marked(entry.title, words), snippet: marked(excerpt(entry.text, words), words)
  }))
}
