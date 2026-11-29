import { pitches } from './music.js'
import { enableDragging } from './staff.js'

const positions = [
  'First ledger line below the staff', 'Space just below the staff', 'Bottom line',
  'First space inside the staff', 'Second line from the bottom'
]

function choosePitch(exclude) {
  const choices = pitches.map((_, index) => index).filter(index => index !== exclude)
  return choices[Math.floor(Math.random() * choices.length)]
}

function locationOf(pitch) {
  const preposition = pitch % 2 === 0 ? 'on' : 'in'
  return preposition + ' the ' + positions[pitch].toLowerCase()
}

export function newStaffRound(previous) {
  const identify = choosePitch(previous?.identify)
  return {
    identify, place: choosePitch(identify), naming: true, named: null, selected: null, placementHistory: [],
    submitted: false, attempt: null, checkedAt: null
  }
}

// Both snapshots carry the original identification, even if an offline final save arrives first.
export function staffRecord(round, learner) {
  round.attempt ??= crypto.randomUUID()
  return {
    learner, attempt: round.attempt, checked_at: round.checkedAt,
    phrase: `${pitches[round.identify]}4 ${pitches[round.place]}4`,
    identified: round.named === round.identify,
    placed: round.submitted ? round.selected === round.place : null
  }
}

function drawNote(host, pitch, onPlace) {
  const { Renderer, Stave, StaveNote, TickContext } = VexFlow
  host.replaceChildren()
  const renderer = new Renderer(host, Renderer.Backends.SVG)
  renderer.resize(200, 100)
  host.style.removeProperty('width')
  host.style.removeProperty('height')
  const context = renderer.getContext()
  context.setViewBox(0, 0, 200, 100)
  const stave = new Stave(4, 0, 192).addClef('treble').setContext(context)
  stave.draw()
  const svg = host.querySelector('svg')
  svg.style.removeProperty('width')
  svg.style.removeProperty('height')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', pitch === null ? 'Empty treble staff' : `Treble staff with a note ${locationOf(pitch)}.`)
  const note = new StaveNote({ keys: [pitches[pitch ?? 0].toLowerCase() + '/4'], duration: 'q' })
  note.setStave(stave).setContext(context)
  new TickContext().addTickable(note).preFormat().setX(65)
  if (pitch !== null) note.draw()
  if (!onPlace) return
  const step = stave.getSpacingBetweenLines() / 2
  const middleC = stave.getYForLine(5)
  const x = stave.getNoteStartX()
  // A short guide makes the ledger-line position visible on an empty staff.
  const center = note.getAbsoluteX() + note.getGlyphWidth() / 2
  svg.insertAdjacentHTML('beforeend', `<path d="M${center - 10} ${middleC}h20" class="ledger-guide"/>`)
  positions.forEach((_, index) => {
    const top = middleC - step * (index + 0.5)
    svg.insertAdjacentHTML('beforeend', `<rect x="${x}" y="${top}" width="${194 - x}" height="${step}" class="staff-position" data-position="${index}"/>`)
  })
  if (pitch !== null) {
    const y = note.getYs()[0]
    const top = note.getStemExtents().topY
    svg.insertAdjacentHTML('beforeend', `<rect class="placement-handle" tabindex="-1" x="${center - 10}" y="${top - 3}"
      width="20" height="${y - top + 11}" fill="none" stroke="none" pointer-events="all"/>`)
    const handle = svg.lastElementChild
    const position = { note: { pitch, beats: 1 }, x: note.getAbsoluteX(), y, group: note.getSVGElement() }
    enableDragging(svg, step, target => target === handle ? position : null, {
      selected: position.note, onPitch: onPlace, onDrop: (_, newPitch) => onPlace(newPitch)
    })
  }
  svg.addEventListener('click', event => {
    const index = event.target.dataset.position
    if (index !== undefined) onPlace(Number(index))
  })
}

export function renderStaffReading(container, round, save, nextRound) {
  const { naming, named, selected, submitted, identify, place } = round
  const name = pitch => pitches[pitch] + '4'
  const title = naming ? 'Identify the note' : submitted ? 'Staff-reading results' : `Place ${name(place)} on the staff`
  const instruction = naming ? 'Which note is shown on the treble staff?'
    : submitted ? `The staff shows ${name(place)} in its correct position.`
    : 'Tap the staff or use the position menu to place your note. Drag it up or down to change it, or undo a placement before checking.'
  container.innerHTML = `<h2 id="exercise-title" tabindex="-1">${title}</h2>
    <p class="instruction">${instruction}</p><div class="score"><div class="reading-staff"></div></div>
    <div class="reading-controls"></div>`
  const controls = container.querySelector('.reading-controls')
  const redraw = selector => {
    renderStaffReading(container, round, save, nextRound)
    container.querySelector(selector)?.focus({ preventScroll: true })
  }
  const staff = container.querySelector('.reading-staff')
  const updatePlacement = () => {
    controls.querySelector('select').value = round.selected === null ? '' : String(round.selected)
    controls.querySelector('.undo-placement').disabled = !round.placementHistory.length
    controls.querySelector('.primary').disabled = round.selected === null
    drawNote(staff, round.selected, selectPosition)
  }
  const selectPosition = pitch => {
    if (round.selected === pitch) return
    round.placementHistory.push(round.selected)
    round.selected = pitch
    updatePlacement()
  }
  const displayed = naming ? identify : submitted ? place : selected
  drawNote(staff, displayed, !naming && !submitted ? selectPosition : null)
  if (naming && named === null) {
    controls.innerHTML = `<div class="row">${pitches.map((p, i) =>
      `<button class="note" type="button" data-name="${i}">${p}4</button>`).join('')}</div>`
    controls.addEventListener('click', event => {
      if (event.target.dataset.name === undefined || round.named !== null) return
      round.named = Number(event.target.dataset.name)
      round.checkedAt = new Date().toISOString()
      save(round)
      redraw('.feedback')
    })
  } else if (naming) {
    const matched = named === identify
    controls.innerHTML = `<div class="feedback ${matched ? 'correct' : 'retry'}" tabindex="-1">
      <p><strong>${matched ? 'Correct.' : 'You chose ' + name(named) + '.'}</strong> ${name(identify)} sits ${locationOf(identify)}.</p>
      </div><div class="footer"><button class="btn primary">Continue to placement →</button></div>`
    controls.querySelector('button').onclick = () => { round.naming = false; redraw('h2') }
  } else if (!submitted) {
    controls.innerHTML = `<label class="field-label" for="staff-position">Staff position</label>
      <div class="row"><select id="staff-position" class="btn"><option value="" disabled ${selected === null ? 'selected' : ''}>Choose a position</option>
      ${positions.map((label, i) => `<option value="${i}" ${selected === i ? 'selected' : ''}>${label}</option>`).join('')}</select>
      <button type="button" class="btn undo-placement" ${round.placementHistory.length ? '' : 'disabled'}>Undo placement</button></div>
      <div class="footer"><button class="btn primary" ${selected === null ? 'disabled' : ''}>Check placement</button></div>`
    controls.querySelector('select').onchange = event => selectPosition(Number(event.target.value))
    controls.querySelector('.undo-placement').onclick = () => {
      round.selected = round.placementHistory.pop()
      updatePlacement()
      if (round.selected === null) controls.querySelector('select').focus()
    }
    controls.querySelector('.primary').onclick = () => {
      if (round.selected === null || round.submitted) return
      round.submitted = true
      save(round)
      redraw('h2')
    }
  } else {
    const identified = named === identify
    const placed = selected === place
    controls.innerHTML = `<div class="feedback">
      <p><strong>Identification ${identified ? '1/1' : '0/1'}</strong> · You named ${name(named)}. The note was ${name(identify)}.</p>
      <p><strong>Placement ${placed ? '1/1' : '0/1'}</strong> · ${placed ? 'Correct.' : 'You placed ' + name(selected) + '.'} ${name(place)} sits ${locationOf(place)}.</p>
      </div><div class="footer"><button class="btn primary">Practice another pair →</button></div>`
    controls.querySelector('button').onclick = nextRound
  }
}
