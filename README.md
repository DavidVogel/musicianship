# Musicianship

> [!WARNING]
> This is a work in progress and not yet ready for production use.

This is the source code for the "Musicianship" web app which is hosted at https://davidvogel.github.io/musicianship/. It is a browser-based practice app for building basic music skills such as are required for college preparation and freshman/sophomore aural skills courses.

If you wish to save your progress, you can sign in with a Google or GitHub account. The app will track your practice history across devices. You can also try the exercises as a guest, but your progress will not be saved.

## Run locally

With Node.js 22+ installed, run `npm ci`, then `npm start` and open <http://127.0.0.1:4173>. Run `npm test` for the notation, phrase, and grading checks. The local server serves VexFlow with the bundled Bravura music font for both the staff and duration controls.

## Curriculum

The full planned sequence, five levels across ten strands, is in [CURRICULUM.md](CURRICULUM.md). Unit 1.1 and the core of Unit 1.2 are implemented so far. The app opens on a Home page that introduces the course and lists its contents. A search box in the header finds lesson sections, units and practice tabs; it runs in the browser over the course's own text and uses no outside service. Each unit opens on a Lesson tab that teaches the theory its practice tabs test, written for students of about thirteen and up. Each unit ends with a Reference tab that gathers the key ideas, charts and a glossary of every term taught so far. Sight singing and keyboard phrases can be recorded from a microphone or MIDI keyboard and are checked in the browser; no audio is stored. The Progress page shows each skill as not started, practicing, mastered or due for review, using the thresholds in the plan's "Mastery and review" section.
