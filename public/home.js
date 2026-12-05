import { lessons } from './lessons.js'
import { references } from './reference.js'
import { skillStages } from './mastery.js'

// The landing page: what the course is, how a unit works and a table of contents.
// Units of Level 1 that are in CURRICULUM.md but not yet built.
export const planned = [
  ['1.3', 'Major scales, accidentals and eighth notes'],
  ['1.4', 'Intervals, dotted rhythms and the dominant'],
  ['1.5', 'All major keys and compound meter'],
  ['1.6', 'Minor keys and sixteenth notes'],
  ['1.7', 'Triads and seventh chords']
]

const parts = [
  ['Lesson', 'Read the theory first. Every idea comes with notation you can play back.'],
  ['Read and place notes', 'Name notes on the staff and put them where they belong.'],
  ['Sight singing', 'Sing a written phrase. Record it and the app shows the notes it heard.'],
  ['Functional keyboard', 'Play a written phrase on a piano or keyboard, by microphone or MIDI.'],
  ['Melodic dictation', 'Listen to a melody and write down its pitches and rhythm.'],
  ['Rhythmic dictation', 'Listen to a rhythm and write down how long each note lasts.'],
  ['Reference', 'Look things up: the key ideas, charts and a glossary of every term so far.']
]

// `button` makes a button that the app acts on, as on the practice tabs.
export function homeHtml(units, button) {
  const built = units.map(unit => {
    const lesson = lessons[unit.id]
    const practice = skillStages.map(([skill, stage]) => `<li>${button(`practice-${unit.id}-${stage}`, unit.skills[skill].title, 'class="link"')}</li>`).join('')
    return `<li class="toc-unit">
      <div><small>Unit ${unit.id}</small><h3>${unit.title} ${unit.emphasis}</h3><p>${unit.summary}</p>
        <ul class="toc-parts"><li>${button(`practice-${unit.id}-lesson`, `Lesson: ${lesson.title}`, 'class="link"')} <span>about ${lesson.minutes} minutes</span></li>${practice}<li>${button(`practice-${unit.id}-reference`, `Reference: ${references[unit.id].title}`, 'class="link"')}</li></ul></div>
      ${button('unit-' + unit.id, `Open Unit ${unit.id} →`, 'class="btn"')}</li>`
  }).join('')
  const later = planned.map(([id, title]) => `<li class="toc-unit planned"><div><small>Unit ${id} <span>/</span> planned</small><h3>${title}</h3></div></li>`).join('')
  return `<div class="home">
    <section><h2>How a unit works</h2>
      <p>Musicianship is the set of skills behind reading and understanding music: knowing what the page says, hearing it in your head, and being able to sing, play and write it. This course builds those skills together, a little at a time. It starts from the very beginning, so you do not need to read music yet.</p>
      <p>Each unit has seven tabs. Start with the lesson, then work through the practice tabs in any order. The reference tab is there whenever you need to look something up. Every exercise is new each time, so you can repeat a tab as often as you like.</p>
      <ol class="parts">${parts.map(([name, text]) => `<li><strong>${name}</strong><span>${text}</span></li>`).join('')}</ol>
    </section>
    <section><h2>What you need</h2>
      <ul>
        <li><strong>Sound.</strong> Headphones or speakers, to hear the examples and the dictation.</li>
        <li><strong>A microphone</strong>, to have your singing and playing checked. Recording is optional and nothing you record leaves your browser.</li>
        <li><strong>A piano or keyboard</strong> for the keyboard tab. Any instrument works by microphone. A MIDI keyboard can be connected directly in browsers that support it.</li>
      </ul>
      <p>You can practice without an account. Sign in at the bottom of the page to save your results and see them on the Progress page.</p>
    </section>
    <section aria-labelledby="contents"><h2 id="contents">Contents</h2>
      <p class="eyebrow">Level 1 <span>/</span> Fundamentals</p>
      <ol class="toc">${built}${later}</ol>
      <div class="toc-progress"><div><h3>Progress</h3><p>See which skills you are practicing, which you have mastered and which are due for review.</p></div>
        ${button('progress', 'Open Progress →', 'class="btn"')}</div>
    </section>
    <div class="footer">${button('unit-' + units[0].id, `Start with Unit ${units[0].id} →`, 'class="btn primary"')}</div></div>`
}
