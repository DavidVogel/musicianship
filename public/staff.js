import { baseSpec, beatCount, isRest, measures, noteName, pitchName } from './music.js'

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

function drawStaff(container, notes, width, entry, spec) {
  const { Barline, Dot, Formatter, GhostNote, Renderer, Stave, StaveNote, Voice } = VexFlow
  container.replaceChildren()
  const renderer = new Renderer(container, Renderer.Backends.SVG)
  const bars = measures(notes, spec)
  const selectedBar = entry?.selected ? bars[entry.selected.measure] : []
  // Four measures need two systems on a narrow screen.
  const perRow = Math.min(spec.bars, width < 640 ? 2 : 4)
  const rowCount = Math.ceil(spec.bars / perRow)
  const rowHeight = selectedBar.length > 1 ? 150 : 120
  const height = rowHeight * rowCount
  renderer.resize(width, height)
  // VexFlow sizes its host inline. Keep the host fluid for the next layout change.
  container.style.removeProperty('width')
  const context = renderer.getContext()
  context.setViewBox(0, 0, width, height)
  context.setFillStyle('currentColor').setStrokeStyle('currentColor')
  const svg = container.querySelector('svg')
  svg.setAttribute('role', entry ? 'group' : 'img')
  svg.setAttribute('aria-label', describeStaff(notes, spec))
  svg.classList.toggle('pitch-editable', Boolean(entry?.onPitch))

  const margin = 6
  const rows = []
  const staves = []
  for (let row = 0; row < rowCount; row++) {
    const top = row * rowHeight
    const count = Math.min(perRow, spec.bars - row * perRow)
    // Reserve the clef and meter width before dividing the remaining music area.
    const lead = new Stave(margin, top + 8, width - 2 * margin).addClef(spec.clef)
    if (row === 0) lead.addTimeSignature(spec.beats + '/4')
    const start = lead.getNoteStartX()
    const each = (width - margin - start) / count
    lead.setWidth(start - margin + each)
    rows.push({ stave: lead, start, top })
    staves.push(lead)
    for (let i = 1; i < count; i++) {
      staves.push(new Stave(start + i * each, top + 8, each).setBegBarType(Barline.type.NONE))
    }
  }
  staves.at(-1).setEndBarType(Barline.type.END)

  let nextX
  let nextRow = rows[0]
  const noteTargets = []
  const positions = new Map()
  bars.forEach((bar, index) => {
    const stave = staves[index]
    const row = rows[Math.floor(index / perRow)]
    stave.setContext(context).draw()
    if (!bar.length && index !== entry?.measure) return
    const tickables = bar.map(({ pitch, beats }) => {
      const note = new StaveNote({
        // A rest is engraved around the middle line of its staff.
        keys: [pitch === null ? restKeys[spec.clef] : vexKey(pitch)],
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

let observer
export function displayStaff(container, notes, entry, spec = baseSpec) {
  observer?.disconnect()
  let previousWidth = 0
  function fit() {
    const width = container.clientWidth
    if (width > 0 && width !== previousWidth) {
      previousWidth = width
      drawStaff(container, notes, width, entry, spec)
    }
  }
  fit()
  observer = new ResizeObserver(fit)
  observer.observe(container)
}
