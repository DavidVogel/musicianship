import { baseSpec, beatCount, isRest, measures, noteName, pitchName, pitchesOf } from './music.js'

const clefNames = { treble: 'Treble', bass: 'Bass' }
const meterNames = { 2: 'two-four', 3: 'three-four', 4: 'four-four' }

export function describeStaff(notes, spec = baseSpec) {
  const descriptions = measures(notes, spec).map((bar, i) => {
    const values = bar.map(note => noteName(note) + ' for ' + note.beats + (note.beats === 1 ? ' beat' : ' beats'))
    return 'Measure ' + (i + 1) + ': ' + (values.join(', ') || 'empty')
  })
  return `${clefNames[spec.clef]} clef, ${meterNames[spec.beats]} time. ` + descriptions.join('. ')
}

export function vexKey(pitch) {
  const name = pitchName(pitch)
  return name[0].toLowerCase() + '/' + name.slice(1)
}

// Middle C sits on the first ledger line below the treble staff and above the bass staff.
export function middleCY(stave, clef) {
  return stave.getYForLine(clef === 'bass' ? -1 : 5)
}

function noteGlyph(beats) {
  const { noteQuarterUp, noteHalfUp, noteWhole } = VexFlow.Glyphs
  return beats === 1 ? noteQuarterUp : beats === 4 ? noteWhole : noteHalfUp
}

// Half and whole rests are told apart by the staff line they touch, so the icon draws one.
export function durationIcon(beats, rest = false) {
  const { augmentationDot, restQuarter, restHalf, restWhole } = VexFlow.Glyphs
  const head = !rest ? noteGlyph(beats) : beats === 1 ? restQuarter : beats === 4 ? restWhole : restHalf
  const dot = beats === 3 ? '<tspan dx="2">' + augmentationDot + '</tspan>' : ''
  const line = rest && beats > 1 ? '<path d="M5 19h22" stroke="currentColor" stroke-width="1"/>' : ''
  return `<svg aria-hidden="true" viewBox="0 0 32 36" class="duration-symbol">${line}
    <text x="16" y="${rest ? 19 : 28}" text-anchor="middle" fill="currentColor" font-family="Bravura" font-size="28">${head}${dot}</text>
  </svg>`
}

function previewGlyph(beats) {
  const { augmentationDot } = VexFlow.Glyphs
  return `<text font-family="Bravura" font-size="40">${noteGlyph(beats)}</text>
    ${beats === 3 ? `<text class="entry-dot" x="15" font-family="Bravura" font-size="40">${augmentationDot}</text>` : ''}`
}

export function draggedPitch(startPitch, rise, step, low = baseSpec.low, high = baseSpec.high) {
  return Math.max(low, Math.min(high, startPitch + Math.round(rise / step)))
}

// `entry.low` and `entry.high` limit the pitches a drag or click can reach.
export function enableDragging(svg, step, positionFor, entry) {
  const { low = baseSpec.low, high = baseSpec.high } = entry
  let drag
  let ignoreClick = false
  const localY = event => new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse()).y

  function update(event) {
    if (!drag || event.pointerId !== drag.id || drag.cancelled) return
    const rise = drag.startY - localY(event)
    if (!drag.preview && Math.abs(rise) < step * 0.65) return
    const { note, x, y, group } = drag.position
    if (!drag.preview) {
      svg.classList.add('dragging')
      group.setAttribute('visibility', 'hidden')
      svg.insertAdjacentHTML('beforeend', `<g class="drag-preview" aria-hidden="true" pointer-events="none">
        <path d="M-4 0h20" stroke="currentColor"/>${previewGlyph(note.beats)}</g>`)
      drag.preview = svg.lastElementChild
    }
    const pitch = draggedPitch(note.pitch, rise, step, low, high)
    if (pitch !== drag.pitch) entry.onAudition?.(pitch)
    drag.pitch = pitch
    drag.preview.setAttribute('transform', `translate(${x} ${y - (drag.pitch - note.pitch) * step})`)
    drag.preview.querySelector('path').setAttribute('visibility', drag.pitch === 0 ? 'visible' : 'hidden')
    drag.preview.querySelector('.entry-dot')?.setAttribute('y', drag.pitch % 2 === 0 ? -step : 0)
  }

  function clearPreview() {
    drag.preview?.remove()
    drag.position.group.removeAttribute('visibility')
    svg.classList.remove('dragging')
  }

  svg.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return
    ignoreClick = false
    const position = positionFor(event.target)
    if (!position) return
    event.target.focus({ preventScroll: true })
    entry.onDragStart?.()
    event.target.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, position, startY: localY(event), pitch: position.note.pitch }
  })
  svg.addEventListener('pointermove', update)
  svg.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.id) return
    update(event)
    const { preview, position, pitch, cancelled } = drag
    ignoreClick = Boolean(preview || cancelled)
    clearPreview()
    drag = null
    if (preview && !cancelled) entry.onDrop(position.note, pitch)
  })
  svg.addEventListener('lostpointercapture', event => {
    if (event.pointerId !== drag?.id) return
    entry.onDragCancel?.()
    clearPreview()
    drag = null
    ignoreClick = true
  })
  svg.addEventListener('keydown', event => {
    if (!drag || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    drag.cancelled = true
    entry.onDragCancel?.()
    clearPreview()
  })
  svg.addEventListener('click', event => {
    if (ignoreClick && event.detail) {
      ignoreClick = false
      event.stopPropagation()
      return
    }
    // A simple click in the selected note's column still sets a pitch by height.
    const pos = positionFor(event.target)
    if (!pos || pos.note !== entry.selected || !event.detail) return
    const pitch = pos.note.pitch + Math.round((pos.y - localY(event)) / step)
    if (pitch >= low && pitch <= high) {
      event.stopPropagation()
      entry.onPitch(pitch)
    }
  }, true)
}

// Transparent strips follow the staff's own geometry, so SVG hit testing also
// handles browser zoom, scrolling and the responsive layout. Every system accepts
// a click. The guide and preview sit where the next note will be written.
function addPitchTargets(svg, rows, active, right, nextX, entry, spec) {
  const step = active.stave.getSpacingBetweenLines() / 2
  const range = Array.from({ length: spec.high - spec.low + 1 }, (_, i) => spec.low + i)
  const targets = rows.flatMap(row => {
    const middleC = middleCY(row.stave, spec.clef)
    return range.map(pitch =>
      `<rect x="${row.start}" y="${middleC - (pitch + 0.5) * step}" width="${right - row.start}" height="${step}" data-pitch="${pitch}"/>`)
  }).join('')
  const middleC = middleCY(active.stave, spec.clef)
  svg.insertAdjacentHTML('beforeend', `
    <g aria-hidden="true" class="entry-guide" stroke="none" pointer-events="none">
      <rect x="${nextX - 4}" y="${middleC - (spec.high + 0.5) * step}" width="20"
        height="${range.length * step}" rx="3"/>
      ${spec.low <= 0 && spec.high >= 0 ? `<path d="M${nextX - 4} ${middleC}h20"/>` : ''}
    </g>
    <g aria-hidden="true" class="entry-preview" visibility="hidden" pointer-events="none">
      ${previewGlyph(entry.beats)}
    </g>
    <g aria-hidden="true" class="pitch-targets" fill="none" stroke="none" pointer-events="all">${targets}</g>`)
  const preview = svg.querySelector('.entry-preview')
  const dot = preview.querySelector('.entry-dot')
  const hits = svg.querySelector('.pitch-targets')
  function showPitch(event) {
    const pitch = Number(event.target.dataset.pitch)
    if (!Number.isInteger(pitch)) return
    preview.setAttribute('transform', `translate(${nextX} ${middleC - pitch * step})`)
    preview.setAttribute('visibility', 'visible')
    if (dot) dot.setAttribute('y', pitch % 2 === 0 ? -step : 0)
  }
  hits.addEventListener('pointerover', showPitch)
  hits.addEventListener('pointerleave', () => preview.setAttribute('visibility', 'hidden'))
  hits.addEventListener('click', event => {
    if (event.target.hasAttribute('data-pitch')) entry.onPitch(Number(event.target.dataset.pitch))
  })
}

function splitTargets(startX, endX, beats, startBeat, measure, y) {
  const buttons = []
  for (let offset = 1; offset < beats; offset++) {
    const x = startX + (endX - startX) * offset / beats
    const beat = startBeat + offset
    const label = `Split at beat ${beat} in measure ${measure}`
    buttons.push(`<g class="insert-target split-target" role="button" tabindex="0" aria-label="${label}"
      data-action="split-${offset}" transform="translate(${x} ${y})" pointer-events="all">
      <title>${label}</title><rect x="-16" y="-16" width="32" height="32" fill="none" stroke="none"/>
      <circle r="11"/><text text-anchor="middle" y="4">${beat}</text></g>`)
  }
  return buttons.join('')
}

const vexDurations = { 1: 'q', 2: 'h', 3: 'h', 4: 'w' }
const restKeys = { treble: 'b/4', bass: 'd/3' }

// The clickable area covers the note head and its stem, whichever way the stem points.
export function noteSpan(engraved, y) {
  try {
    const { topY, baseY } = engraved.getStemExtents()
    return [Math.min(topY, baseY, y), Math.max(topY, baseY, y)]
  } catch {
    return [y - 30, y]
  }
}

// Size the drawing and lay out one stave per measure, up to four to a row.
// Four measures need two systems on a narrow screen.
function layStaves(container, width, spec, count, rowHeight) {
  const { Barline, Renderer, Stave } = VexFlow
  container.replaceChildren()
  const renderer = new Renderer(container, Renderer.Backends.SVG)
  const perRow = Math.min(count, width < 640 ? 2 : 4)
  const rowCount = Math.ceil(count / perRow)
  const height = rowHeight * rowCount
  renderer.resize(width, height)
  // VexFlow sizes its host inline. Keep the host fluid for the next layout change.
  container.style.removeProperty('width')
  const context = renderer.getContext()
  context.setViewBox(0, 0, width, height)
  context.setFillStyle('currentColor').setStrokeStyle('currentColor')
  const margin = 6
  const rows = []
  const staves = []
  for (let row = 0; row < rowCount; row++) {
    const top = row * rowHeight
    const inRow = Math.min(perRow, count - row * perRow)
    // Reserve the clef and meter width before dividing the remaining music area.
    const lead = new Stave(margin, top + 8, width - 2 * margin).addClef(spec.clef)
    if (row === 0) lead.addTimeSignature(spec.beats + '/4')
    const start = lead.getNoteStartX()
    const each = (width - margin - start) / inRow
    lead.setWidth(start - margin + each)
    rows.push({ stave: lead, start, top })
    staves.push(lead)
    for (let i = 1; i < inRow; i++) {
      staves.push(new Stave(start + i * each, top + 8, each).setBegBarType(Barline.type.NONE))
    }
  }
  staves.at(-1).setEndBarType(Barline.type.END)
  return { context, svg: container.querySelector('svg'), rows, staves, perRow, margin }
}

// `counts` writes the beat numbers under each note, for lesson examples.
function drawStaff(container, notes, width, entry, spec, counts) {
  const { Dot, Formatter, GhostNote, StaveNote, Voice } = VexFlow
  const bars = measures(notes, spec)
  const selectedBar = entry?.selected ? bars[entry.selected.measure] : []
  const { context, svg, rows, staves, perRow, margin } = layStaves(container, width, spec, spec.bars, selectedBar.length > 1 ? 150 : counts ? 134 : 120)
  svg.setAttribute('role', entry ? 'group' : 'img')
  svg.setAttribute('aria-label', describeStaff(notes, spec))
  svg.classList.toggle('pitch-editable', Boolean(entry?.onPitch))

  let nextX
  let nextRow = rows[0]
  const noteTargets = []
  const positions = new Map()
  bars.forEach((bar, index) => {
    const stave = staves[index]
    const row = rows[Math.floor(index / perRow)]
    stave.setContext(context).draw()
    if (!bar.length && index !== entry?.measure) return
    const tickables = bar.map(source => {
      const { pitch, beats } = source
      const note = new StaveNote({
        // A rest is engraved around the middle line of its staff.
        keys: pitch === null ? [restKeys[spec.clef]] : pitchesOf(source).map(vexKey),
        clef: spec.clef,
        duration: vexDurations[beats] + (pitch === null ? 'r' : ''),
        dots: beats === 3 ? 1 : 0,
        autoStem: true
      })
      if (beats === 3) Dot.buildAndAttach([note])
      return note
    })
    // Unentered beats reserve space without marking silence in the student's answer.
    for (let beat = beatCount(bar); beat < spec.beats; beat++) tickables.push(new GhostNote('q'))
    const voice = new Voice({ numBeats: spec.beats, beatValue: 4 }).addTickables(tickables)
    new Formatter().joinVoices([voice]).formatToStave([voice], stave)
    voice.draw(context, stave)
    if (counts) {
      let beat = 1
      bar.forEach((source, position) => {
        // The beat a note starts on is bold. Beats it is held through, and rests, are lighter.
        const numbers = Array.from({ length: source.beats }, (_, held) => beat + held)
        beat += source.beats
        const [attack, ...held] = isRest(source) ? ['', ...numbers] : numbers
        noteTargets.push(`<text class="beat-count" aria-hidden="true" x="${tickables[position].getAbsoluteX() + 2}" y="${row.top + 126}">${attack}${held.map((number, index) => `<tspan dx="${attack || index ? 5 : 0}">${number}</tspan>`).join('')}</text>`)
      })
    }
    if (!entry) return
    const setNext = x => { nextX = x; nextRow = row }
    if (!entry.selected && !entry.insertBefore && index === entry.measure) setNext(tickables[bar.length].getAbsoluteX())
    const selectedPosition = bar.indexOf(entry.selected)
    const hasRoom = beatCount(bar) < spec.beats
    bar.forEach((source, position) => {
      const engraved = tickables[position]
      const x = engraved.getAbsoluteX()
      if (hasRoom && position > 0) {
        const gapX = (tickables[position - 1].getAbsoluteX() + x) / 2 + 6
        const active = entry.insertBefore === source
        if (active) setNext(gapX - 6)
        const label = `Insert between notes ${position} and ${position + 1} in measure ${index + 1}`
        noteTargets.push(`<g class="insert-target" role="button" tabindex="0" aria-label="${label}"
          aria-pressed="${active}" data-action="insert-${notes.indexOf(source)}"
          transform="translate(${gapX} ${row.top + 23})" pointer-events="all"><title>${label}</title>
          <rect x="-16" y="-16" width="32" height="32" fill="none" stroke="none"/>
          <circle r="10"/><path d="M-4 0h8M0 -4v8"/></g>`)
      }
      if (selectedPosition >= 0 && Math.abs(position - selectedPosition) === 1) {
        const earlier = Math.min(position, selectedPosition) + 1
        const label = `Merge notes ${earlier} and ${earlier + 1} in measure ${index + 1}`
        const center = Math.min(x + 6, width - 26)
        noteTargets.push(`<g class="merge-target" role="button" tabindex="0" aria-label="${label}"
          data-action="merge-${notes.indexOf(source)}" transform="translate(${center} ${row.top + 131})" pointer-events="all">
          <title>${label}</title><rect x="-23" y="-14" width="46" height="28" rx="7"/>
          <text text-anchor="middle" y="4">Merge</text></g>`)
      }
      const y = engraved.getYs()[0]
      const [top, bottom] = isRest(source) ? [y - 12, y + 6] : noteSpan(engraved, y)
      const selected = source === entry.selected
      if (selected) {
        setNext(x)
        if (source.beats > 1) {
          const endX = tickables[position + 1]?.getAbsoluteX() ?? stave.getNoteEndX()
          const startBeat = 1 + beatCount(bar.slice(0, position))
          noteTargets.push(splitTargets(x + 6, endX, source.beats, startBeat, index + 1, row.top + 23))
        }
      }
      const issue = entry.grading?.[index].noteIssues[position]
      const group = engraved.getSVGElement()
      if (issue) {
        group.classList.add('incorrect-note')
        // Keep the cross below the lowest ledger line, clear of the notation.
        group.insertAdjacentHTML('beforeend', `<path aria-hidden="true" pointer-events="none"
          class="note-error-mark" transform="translate(${x + 6} ${stave.getYForLine(5) + 13})"
          d="M-3 -3L3 3M3 -3L-3 3"/>`)
      }
      const label = `Edit measure ${index + 1}, note ${position + 1}, ${noteName(source)}, ${source.beats} ${source.beats === 1 ? 'beat' : 'beats'}${issue ? '. This note is ' + issue + '.' : ''}`
      const action = 'select-' + notes.indexOf(source)
      // Only sounding notes can be dragged to a new pitch.
      if (!isRest(source)) positions.set(action, { note: source, x, y, group })
      noteTargets.push(`<rect class="note-target" data-action="${action}"
        role="button" tabindex="0" aria-label="${label}" aria-pressed="${selected}"
        x="${x - 4}" y="${top - 6}" width="${source.beats === 3 ? 25 : 20}" height="${bottom - top + 14}" rx="4"
        fill="none" stroke="none" pointer-events="all">${issue ? `<title>This note is ${issue}.</title>` : ''}</rect>`)
    })
  })
  if (entry?.onPitch && nextX !== undefined) addPitchTargets(svg, rows, nextRow, width - margin, nextX, entry, spec)
  // Note selection takes priority over the pitch strips underneath each note.
  svg.insertAdjacentHTML('beforeend', noteTargets.join(''))
  if (entry?.onPitch && positions.size) {
    enableDragging(svg, rows[0].stave.getSpacingBetweenLines() / 2, target => positions.get(target.dataset.action),
      { ...entry, low: spec.low, high: spec.high })
  }
}

// The colour of `.incorrect-note` in the stylesheet, for one wrong notehead in a chord.
const wrongInk = '#a33f2d'
const heardDurations = { 0.5: '8', 1: 'q', 1.5: 'q', 2: 'h', 3: 'h', 4: 'w' }
const spellings = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b']

// A recorded take, as measures of { midis, beats, tied, flagged, off }. A rest has no
// midis. Unlike a written phrase it may hold half beats, accidentals and ties.
function drawHeard(container, bars, width, spec, label) {
  const { Accidental, Dot, Formatter, StaveNote, StaveTie, Voice } = VexFlow
  const { context, svg, staves, perRow } = layStaves(container, width, spec, bars.length, 120)
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', label)
  let held = null
  bars.forEach((bar, index) => {
    const stave = staves[index]
    stave.setContext(context).draw()
    const tickables = bar.map(({ midis, beats, off }) => {
      const rest = !midis.length
      const names = midis.map(midi => spellings[((midi % 12) + 12) % 12])
      const dotted = beats === 1.5 || beats === 3
      const note = new StaveNote({
        keys: rest ? [restKeys[spec.clef]] : midis.map((midi, index) => names[index] + '/' + (Math.floor(midi / 12) - 1)),
        clef: spec.clef,
        duration: heardDurations[beats] + (rest ? 'r' : ''),
        dots: dotted ? 1 : 0,
        autoStem: true
      })
      names.forEach((name, index) => {
        if (name.length > 1) note.addModifier(new Accidental(name[1]), index)
        if (off.includes(midis[index])) note.setKeyStyle(index, { fillStyle: wrongInk, strokeStyle: wrongInk })
      })
      if (dotted) Dot.buildAndAttach([note])
      return note
    })
    const voice = new Voice({ numBeats: spec.beats, beatValue: 4 }).addTickables(tickables)
    new Formatter().joinVoices([voice]).formatToStave([voice], stave)
    voice.draw(context, stave)
    bar.forEach(({ tied, flagged }, position) => {
      const note = tickables[position]
      if (flagged) note.getSVGElement().classList.add('incorrect-note')
      // A tie that would cross to the next system is drawn as two open halves.
      const sameRow = held && (position > 0 || index % perRow > 0)
      const ties = !held ? [] : sameRow ? [[held, note]] : [[held, null], [null, note]]
      for (const [firstNote, lastNote] of ties) {
        new StaveTie({ firstNote, lastNote, firstIndexes: [0], lastIndexes: [0] }).setContext(context).draw()
      }
      held = tied ? note : null
    })
  })
}

// Each staff is redrawn when its container changes width.
const observers = new Map()
export function keepFitted(container, draw) {
  for (const [host, observer] of observers) {
    if (host === container || !host.isConnected) {
      observer.disconnect()
      observers.delete(host)
    }
  }
  let previousWidth = 0
  function fit() {
    const width = container.clientWidth
    if (width > 0 && width !== previousWidth) {
      previousWidth = width
      draw(width)
    }
  }
  fit()
  const observer = new ResizeObserver(fit)
  observer.observe(container)
  observers.set(container, observer)
}

export function displayStaff(container, notes, entry, spec = baseSpec, { counts = false } = {}) {
  keepFitted(container, width => drawStaff(container, notes, width, entry, spec, counts))
}

export function displayHeard(container, bars, spec, label) {
  keepFitted(container, width => drawHeard(container, bars, width, spec, label))
}
