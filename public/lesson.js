import { lessons } from './lessons.js'
import { references } from './reference.js'
import { durationNames, pitchLetter, pitchName } from './music.js'
import { displayStaff, durationIcon, keepFitted, vexKey } from './staff.js'

// Draws a unit's lesson or its reference page: text, figures and examples that can be played.
const pages = { lesson: lessons, reference: references }
// The skill that names each practice tab.
const tabSkills = { staff: 'staff', sing: 'singing', keyboard: 'keyboard', dictate: 'melody', rhythm: 'rhythm' }

const blockOf = (unit, action) => {
  const [, kind, section, block] = /^(lesson|reference)-(\d+)-(\d+)$/.exec(action) ?? []
  return pages[kind]?.[unit.id]?.sections[section]?.blocks[block]
}

// What a play button on either page sounds: `notes`, after `clicks` metronome clicks.
export function lessonClip(unit, action) {
  const block = blockOf(unit, action)
  if (block?.beats) return { notes: [], clicks: block.beats }
  if (block?.phrase) return { notes: block.phrase, clicks: block.spec.beats }
  if (!block?.staves) return null
  // Staves are heard from the lowest up. A note written on both is played once.
  const pitches = [...new Set(block.staves.flatMap(staff => staff.pitches).filter(pitch => pitch !== null))].sort((a, b) => a - b)
  return { notes: pitches.map(pitch => ({ pitch, beats: 1 })), clicks: 0 }
}

function valueTable({ values, rests }) {
  const rows = values.map(beats => `<tr><td>${durationIcon(beats)}</td>${rests ? `<td>${durationIcon(beats, true)}</td>` : ''}
    <th scope="row">${durationNames[beats]}${rests ? '' : ' note'}</th><td>${beats} ${beats === 1 ? 'beat' : 'beats'}</td></tr>`).join('')
  return `<table class="values"><thead><tr><th scope="col">Note</th>${rests ? '<th scope="col">Rest</th>' : ''}<th scope="col">Name</th><th scope="col">Lasts</th></tr></thead><tbody>${rows}</tbody></table>`
}

// White keys are buttons that sound their note. Black keys only show the pattern.
function keyboard({ low, high, hands }) {
  const width = 30
  const height = 118
  const keys = Array.from({ length: high - low + 1 }, (_, index) => low + index)
  const fingerOf = pitch => hands.flatMap(hand => hand.pitches.includes(pitch) ? [hand.fingers[hand.pitches.indexOf(pitch)]] : [])[0]
  const whites = keys.map((pitch, index) => {
    const finger = fingerOf(pitch)
    const x = index * width
    return `<g class="key${finger ? ' held' : ''}" role="button" tabindex="0" data-action="key-${pitch}" aria-label="Play ${pitchName(pitch)}${pitch === 0 ? ', middle C' : ''}${finger ? ', finger ' + finger : ''}">
      <rect x="${x + 0.5}" y="0.5" width="${width - 1}" height="${height}" rx="3"/>
      ${finger ? `<circle cx="${x + width / 2}" cy="${height - 35}" r="9"/><text class="finger" x="${x + width / 2}" y="${height - 31}">${finger}</text>` : ''}
      <text x="${x + width / 2}" y="${height - 10}">${pitchLetter(pitch)}</text></g>`
  }).join('')
  // A black key follows every white key except E and B.
  const blacks = keys.slice(0, -1).map((pitch, index) => [2, 6].includes(((pitch % 7) + 7) % 7) ? ''
    : `<rect class="black-key" x="${(index + 1) * width - 9}" y="0" width="18" height="70" rx="2"/>`).join('')
  const names = hands.map(hand => {
    const from = keys.indexOf(hand.pitches[0])
    const to = keys.indexOf(hand.pitches.at(-1)) + 1
    return `<path class="hand-span" d="M${from * width + 4} -8v-5h${(to - from) * width - 8}v5"/>
      <text class="hand-name" x="${(from + to) * width / 2}" y="-19">${hand.name}</text>`
  }).join('')
  const middle = keys.includes(0) ? `<text class="hand-name" x="${(keys.indexOf(0) + 0.5) * width}" y="${height + 17}">middle C</text>` : ''
  const total = keys.length * width
  return `<svg class="keys" viewBox="-1 -34 ${total + 2} ${height + 58}" style="max-width:${total * 1.25}px" role="group"
    aria-label="Keyboard from ${pitchName(low)} to ${pitchName(high)}. ${hands.map(hand => `${hand.name}: ${hand.pitches.map((pitch, index) => `finger ${hand.fingers[index]} on ${pitchName(pitch)}`).join(', ')}`).join('. ')}.">
    ${whites}${blacks}${names}${middle}</svg>`
}

// Whole notes at shared positions across one or two staves, with a letter under each
// position. Two staves are joined as a grand staff. A long row scrolls sideways on a
// narrow screen so the notes keep their spacing.
function drawNotes(host, width, { staves, labels, mark = [] }) {
  const { Renderer, Stave, StaveConnector, StaveNote, TickContext } = VexFlow
  host.replaceChildren()
  const slots = labels.length
  const grand = staves.length > 1
  const left = grand ? 20 : 6
  const full = Math.max(width, left + 70 + slots * 32)
  const apart = 92
  const height = 118 + (staves.length - 1) * apart
  const renderer = new Renderer(host, Renderer.Backends.SVG)
  renderer.resize(full, height)
  host.style.removeProperty('width')
  host.style.removeProperty('height')
  const context = renderer.getContext()
  context.setViewBox(0, 0, full, height)
  context.setFillStyle('currentColor').setStrokeStyle('currentColor')
  const svg = host.querySelector('svg')
  svg.style.width = full > width ? full + 'px' : '100%'
  svg.style.height = 'auto'
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', staves.map(({ clef, pitches }) =>
    `${clef === 'bass' ? 'Bass' : 'Treble'} staff: ${pitches.filter(pitch => pitch !== null).map(pitchName).join(', ')}`).join('. ') + '.')
  const drawn = staves.map(({ clef }, index) => new Stave(left, index * apart - 16, full - left - 6).addClef(clef).setContext(context))
  for (const stave of drawn) stave.draw()
  if (grand) {
    for (const type of [StaveConnector.type.BRACE, StaveConnector.type.SINGLE_LEFT]) {
      new StaveConnector(drawn[0], drawn[1]).setType(type).setContext(context).draw()
    }
  }
  const start = Math.max(...drawn.map(stave => stave.getNoteStartX()))
  const each = (full - 10 - start) / slots
  const centers = []
  staves.forEach(({ clef, pitches }, index) => {
    pitches.forEach((pitch, slot) => {
      if (pitch === null) return
      const note = new StaveNote({ keys: [vexKey(pitch)], clef, duration: 'w' })
      note.setStave(drawn[index]).setContext(context)
      new TickContext().addTickable(note).preFormat().setX(start - drawn[index].getNoteStartX() + (slot + 0.5) * each - 8)
      note.draw()
      centers[slot] = { x: note.getAbsoluteX() + note.getGlyphWidth() / 2, marked: mark.includes(pitch) }
    })
  })
  // A landmark note has its letter in a filled circle.
  svg.insertAdjacentHTML('beforeend', labels.map((label, slot) => !centers[slot] ? ''
    : `<g class="note-label${centers[slot].marked ? ' landmark' : ''}" aria-hidden="true"><circle cx="${centers[slot].x}" cy="${height - 13}" r="10"/>
      <text x="${centers[slot].x}" y="${height - 8.5}">${label}</text></g>`).join(''))
}

// `clip` makes a play button and `button` an ordinary one, as the practice tabs do.
export function renderLesson(container, unit, { clip, button }, kind = 'lesson') {
  const lesson = pages[kind][unit.id]
  const table = ({ head, rows }) => `<table class="values chart"><thead><tr>${head.map(cell => `<th scope="col">${cell}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([name, ...cells]) => `<tr><th scope="row">${name}</th>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  const figures = []
  const figure = (block, body, action) => `<figure class="${block.staves || block.phrase ? 'notated' : ''}">${body}
    ${action ? `<div class="row">${clip(action, block.label)}</div>` : ''}${block.caption ? `<figcaption>${block.caption}</figcaption>` : ''}</figure>`
  const sections = lesson.sections.map((section, s) => {
    const blocks = section.blocks.map((block, b) => {
      const action = `${kind}-${s}-${b}`
      if (typeof block === 'string') return `<p>${block}</p>`
      if (block.list) return `<${block.ordered ? 'ol' : 'ul'}>${block.list.map(item => `<li>${item}</li>`).join('')}</${block.ordered ? 'ol' : 'ul'}>`
      if (block.terms) return `<dl class="terms">${block.terms.map(([term, meaning]) => `<div><dt>${term}</dt><dd>${meaning}</dd></div>`).join('')}</dl>`
      if (block.table) return figure(block, table(block.table))
      if (block.questions) return block.questions.map(([question, answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join('')
      if (block.beats) return figure(block, '', action)
      if (block.values) return figure(block, valueTable(block))
      if (block.keyboard) return figure(block, keyboard(block.keyboard))
      figures.push(block)
      return figure(block, `<div class="score"><div class="${block.phrase ? 'stave' : 'note-row'}" data-figure="${figures.length - 1}"></div></div>`, action)
    }).join('')
    const title = section.practice && unit.skills[tabSkills[section.practice]].title
    return `<section><h3 id="section-${s}" tabindex="-1">${section.title}</h3>${blocks}
      ${title ? `<p class="to-practice">${button(section.practice, `Practice this in ${title} →`, 'class="btn"')}</p>` : ''}</section>`
  }).join('')
  const reading = kind === 'lesson'
  // A reference page opens with links to its sections, as it is for looking things up.
  const opening = reading ? `<div class="goals"><h3>After this lesson you can</h3><ul>${lesson.goals.map(goal => `<li>${goal}</li>`).join('')}</ul></div>`
    : `<nav class="jump" aria-label="Sections">${lesson.sections.map((section, s) => `<a href="#section-${s}" data-jump="${s}">${section.title}</a>`).join('')}</nav>`
  container.innerHTML = `<div class="lesson-page ${kind}-page" data-lesson="${kind}-${unit.id}">
    <p class="eyebrow">${reading ? `Lesson ${unit.id} <span>/</span> about ${lesson.minutes} minutes` : `Reference ${unit.id}`}</p>
    <h2 id="exercise-title" tabindex="-1">${lesson.title}</h2>
    <p class="instruction">${lesson.intro}</p>
    ${opening}
    ${sections}
    <div class="footer">${reading ? button('staff', `Start practicing: ${unit.skills.staff.title} →`, 'class="btn primary"') : button('lesson', 'Back to the lesson →', 'class="btn"')}</div></div>`
  for (const host of container.querySelectorAll('[data-figure]')) {
    const block = figures[host.dataset.figure]
    if (block.phrase) displayStaff(host, block.phrase, undefined, block.spec, { counts: true })
    else keepFitted(host, width => drawNotes(host, width, block))
  }
}
