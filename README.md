# Musicianship

A browser-based musicianship practice app for students preparing for college and students in aural skills courses. The first lesson pairs sight singing with two-measure melodic dictation in C major and 3/4.

The [training system plan](docs/training-system-plan.md) outlines the proposed curriculum, progress tracking and student pilot.

## Run locally

With Node.js 22+ installed, run `npm ci`, then `npm start` and open <http://127.0.0.1:4173>. Run `npm test` for the notation, phrase, and grading checks. The local server serves VexFlow with the bundled Bravura music font for both the staff and duration controls.

## Try the lesson

1. Play the starting pitch, sing the written phrase, and compare with the reference. Sight singing is self-assessed.
2. Continue to dictation and play the new phrase. Select the quarter, half, or dotted-half note symbol and click or tap the staff at the desired pitch, from middle C to G. The shaded column marks the next beat. You can also enter pitches with the buttons.
3. Drag an entered note up or down and release to set its pitch. You hear each new pitch as the note snaps to a line or space from C4 through G4. You can also select an entered note (click, tap, or Tab to it and press Enter). Choose a duration or pitch to revise it, then select **Done editing**. Later notes in that measure move to fit. The other measure keeps its notes. To insert a missing note, choose **+** above the gap between its neighbors, then choose a duration and enter its pitch on the staff or with a pitch button. In a full measure, select the held note and choose the numbered beat above the staff where the second note should start. It starts at the original pitch and is selected so you can drag it or choose its pitch. **Undo split** rejoins the two notes. To fix an extra note, select either note in the pair and choose **Merge** beneath its neighbor in the same measure. The earlier pitch lasts for their combined duration. **Undo merge** restores both original notes. **Undo last note** removes the newest entry, including one inserted in the middle.
4. Check the answer to see which measures match. Notes to revise turn red and have a small cross beneath them. Select a marked note to edit it, or hover to read the reason. For a missed attack, the note held through that beat is marked. After the first check, the marks and written feedback update with each edit. Fixing the last error unlocks the next melody. Replay a missed measure to try the correction.

Playback uses Web Audio. Students can practice and check answers immediately as guests. Guest results last for the current exercise. For signed-in students, checking a dictation saves the first result and correcting it updates the same attempt. The latest five results and total follow the account across devices. Unsubmitted notes stay in the tab. Running locally without configuration opens an untracked preview.

See [Account and hosting setup](docs/accounts-and-hosting.md) to configure providers, initialize the database, and build or publish the static site.
