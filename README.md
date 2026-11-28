# Musicianship

A browser-based musicianship practice app for students preparing for college and students in aural skills courses. Unit 1, **Pulse, pitch and short phrases**, includes staff reading, sight singing, functional keyboard, melodic dictation, and single-pitch rhythmic dictation. The [skill catalog](public/skills.js) defines all five objectives, including staff reading and functional keyboard practice.

The [training system plan](docs/training-system-plan.md) outlines the proposed curriculum, progress tracking and student pilot.

## Run locally

With Node.js 22+ installed, run `npm ci`, then `npm start` and open <http://127.0.0.1:4173>. Run `npm test` for the notation, phrase, and grading checks. The local server serves VexFlow with the bundled Bravura music font for both the staff and duration controls.

## Try sight singing

Play **Starting pitch** and sing the two measures from the staff. The hint names the notes of a skip and the beat where it lands. Play **Reference melody**, then choose how closely your singing matched. Choose **Sing another phrase** to try a different contour, or continue to dictation.

Guests can complete successive rounds. Signed-in history keeps one entry per response labeled **Self-assessed**. Before publishing this version, apply the [sight-singing migration](supabase/migrations/202611280003_sight_singing.sql) after the staff-reading migration.

## Try functional keyboard

From sight singing, choose **Play this phrase on your keyboard**. The staff and reference melody use the same two measures you just sang. Play them on your physical keyboard, compare with the reference, and choose how closely your playing matched. You can revisit either exercise from the practice tabs. **Sing another phrase** starts a new pair.

Guests can practice both skills. Signed-in history shows separate **Sight singing** and **Functional keyboard** self-assessments for the same phrase. Apply the [functional keyboard migration](supabase/migrations/202611280004_functional_keyboard.sql) after the sight-singing migration and before publishing the frontend.

## Try staff reading

Choose **Read and place notes**. Name the displayed treble-clef note from C4 through G4, then continue to placement. Tap the staff or use the staff-position menu to place the requested note. You can move it until you select **Check placement**. Each round reports identification and placement separately, each out of one.

Guests can practice immediately. Signed-in history saves identification as soon as you answer and shows placement as pending until you submit it. Both results belong to one round. Before publishing this version, apply the [staff-reading migration](supabase/migrations/202611280002_staff_reading.sql) after the existing dictation migrations.

## Try rhythmic dictation

Choose **Rhythmic dictation** and play the pattern. Three count-in clicks establish the pulse. Each tap on a duration adds a middle C to the two-measure answer. Select a note to change its length, split it, or merge it with a neighbor. Check the answer, replay a missed measure, and correct it before moving to a fresh rhythm.

Guests can complete the whole exercise. Signed-in history shows how many measures matched on the first check and whether the student later corrected the pattern. Switching exercises keeps each draft in the tab. Before deploying this version to an existing project, apply the [rhythm evidence migration](supabase/migrations/202611280001_rhythm_evidence.sql) after the [initial migration](supabase/migrations/202611270001_practice_attempts.sql).

## Try melodic dictation

1. Play the starting pitch, sing the written phrase, and compare with the reference. Sight singing is self-assessed.
2. Continue to dictation and play the new phrase. Select the quarter, half, or dotted-half note symbol and click or tap the staff at the desired pitch, from middle C to G. The shaded column marks the next beat. You can also enter pitches with the buttons.
3. Drag an entered note up or down and release to set its pitch. You hear each new pitch as the note snaps to a line or space from C4 through G4. You can also select an entered note (click, tap, or Tab to it and press Enter). Choose a duration or pitch to revise it, then select **Done editing**. Later notes in that measure move to fit. The other measure keeps its notes. To insert a missing note, choose **+** above the gap between its neighbors, then choose a duration and enter its pitch on the staff or with a pitch button. In a full measure, select the held note and choose the numbered beat above the staff where the second note should start. It starts at the original pitch and is selected so you can drag it or choose its pitch. **Undo split** rejoins the two notes. To fix an extra note, select either note in the pair and choose **Merge** beneath its neighbor in the same measure. The earlier pitch lasts for their combined duration. **Undo merge** restores both original notes. **Undo last note** removes the newest entry, including one inserted in the middle.
4. Check the answer to see which measures match. Notes to revise turn red and have a small cross beneath them. Select a marked note to edit it, or hover to read the reason. For a missed attack, the note held through that beat is marked. After the first check, the marks and written feedback update with each edit. Fixing the last error unlocks the next melody. Replay a missed measure to try the correction.

If the first check misses a rhythm, **Practice this rhythm** opens the same two measures on middle C. You can return to your original melody and its edits at any time during that exercise. After matching the rhythm, choose **Try a fresh melody** for a different pitch contour. When available, it keeps the rhythm of the originally missed measures. The focused exercise and the new melody each have their own first-check result.

Playback uses Web Audio. Students can practice and check answers immediately as guests. Guest results last for the current exercise. For signed-in students, checking a dictation saves the first result and correcting it updates the same attempt. The latest five results and total follow the account across devices. Unsubmitted notes stay in the tab. Running locally without configuration opens an untracked preview.

See [Account and hosting setup](docs/accounts-and-hosting.md) to configure providers, initialize the database, and build or publish the static site.
