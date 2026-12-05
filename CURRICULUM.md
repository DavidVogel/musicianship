# Musicianship Curriculum

A five-level sequence that takes a student from reading their first notes to the musicianship expected at the end of an undergraduate theory, aural skills and class piano sequence, with the applied skills a future band, orchestra or choir director needs: playing from chord symbols, harmonizing, improvising, reading scores and writing for transposing instruments.

This is a design document. Unit 1.1 and part of Unit 1.2 exist in the app today; everything else is the target.

The intended student is in late middle school or high school, about thirteen and up, or older. Explanations are written for that reader: plain and direct, without the games and slow pacing of materials for young children.

## Contents

- [Design principles](#design-principles)
- [Strands](#strands)
- [Levels at a glance](#levels-at-a-glance)
- [Strand progressions](#strand-progressions)
- [Level 1: Fundamentals](#level-1-fundamentals)
- [Level 2: Diatonic harmony](#level-2-diatonic-harmony)
- [Level 3: Chromatic harmony I, small forms and lead sheets](#level-3-chromatic-harmony-i-small-forms-and-lead-sheets)
- [Level 4: Chromatic harmony II, large forms and counterpoint](#level-4-chromatic-harmony-ii-large-forms-and-counterpoint)
- [Level 5: Twentieth-century materials and the teaching capstone](#level-5-twentieth-century-materials-and-the-teaching-capstone)
- [Activity types and grading](#activity-types-and-grading)
- [Mastery and review](#mastery-and-review)
- [Suggested build order](#suggested-build-order)

## Design principles

1. **One body of material per unit, met in every strand.** Unit 1.1 already works this way: the same stepwise C–G phrases are read, dictated, sung and played. Every later unit keeps that shape. A student who learns the Neapolitan chord writes it, hears it, sings its characteristic lowered second degree, plays it in a progression and uses it to reharmonize a tune, all in the same unit.
2. **Sound before symbol, then symbol to sound.** Each new element is first heard and imitated, then named and notated, then produced from notation.
3. **Produce, do not only recognize.** Multiple choice is used for first exposure. Mastery evidence comes from singing, playing, notating or writing.
4. **The keyboard is the lab bench.** Every harmonic concept is played, including by students whose main instrument is not piano. Keyboard technique is kept to what a school music teacher uses.
5. **Teacher skills are threaded early.** Error detection, transposition, singing one part while playing another, and conducting while performing rhythm start in Level 1 and grow each level. They are not left to a final methods unit.
6. **Every unit opens with a lesson.** The Lesson tab teaches the theory the unit's other tabs test, with notated and playable examples, and ends with questions the student can check alone. A student who has never read music should be able to start at Lesson 1.1 with no other help.
7. **Every unit closes with a reference.** The Reference tab gathers what has been taught up to that unit for looking things up: the key ideas, charts of note values, meters, staff notes and hand positions, and a glossary. The glossary is cumulative, and every term a lesson introduces in bold appears in it.
8. **Small constraint sets with explicit prerequisites.** Each skill names its pitch set, meter, rhythm vocabulary and key range, as the existing `skills.js` entries do, so exercises can be generated and evidence can be compared across attempts.

Instructor settings that apply throughout: solmization system (movable do with do-based or la-based minor, scale-degree numbers, or fixed do), rhythm syllables (counting, takadimi or Kodály), and vocal range for singing exercises. Unit descriptions below use scale-degree numbers to stay neutral.

## Strands

| Code | Strand | What the student does |
| --- | --- | --- |
| `theory` | Written theory | Reads, spells, analyzes and writes: notation, scales, intervals, chords, voice leading, form |
| `rhythm` | Rhythm | Reads, performs and dictates rhythm; taps two parts; conducts while performing |
| `singing` | Sight singing | Sings melodies at sight, sings chord arpeggiations and bass lines, sings one part while playing another |
| `dictation` | Dictation and aural analysis | Notates rhythm, melody, two-part and harmonic progressions; identifies intervals, chords, cadences and forms by ear |
| `error` | Error detection | Compares a performance with a score and locates pitch, rhythm, intonation and balance errors |
| `keyboard` | Keyboard proficiency | Technique, progressions, sight reading, transposition at the keyboard, accompanying |
| `leadsheet` | Chord symbols | Spells and voices chords from symbols; plays from lead sheets |
| `harmonize` | Harmonization and reharmonization | Chooses and plays chords for a melody; substitutes and enriches a given harmonization |
| `improv` | Improvisation | Creates rhythm, melody and accompaniment in real time within stated limits |
| `score` | Score reading and transposition | Reads C clefs, open scores and transposed parts; writes parts for transposing instruments; knows ranges |

These codes extend the skill ID prefixes already in use (`notation.`, `dictation.`, `singing.`, `keyboard.`).

## Levels at a glance

| Level | Rough equivalent | Units | Suggested pace | Exit benchmark |
| --- | --- | --- | --- | --- |
| 1. Fundamentals | Pre-college, fundamentals course | 7 | 12 to 16 weeks | Mock theory placement and audition aural test |
| 2. Diatonic harmony | Theory I, Aural Skills I, Class Piano I | 6 | One semester | Four-part writing, phrase-length harmonic dictation, all major scales |
| 3. Chromatic harmony I | Theory II, Aural Skills II, Class Piano II | 6 | One semester | Modulating dictation, lead-sheet performance, transposition of B♭ and E♭ parts |
| 4. Chromatic harmony II | Theory III, Aural Skills III, Class Piano III | 6 | One semester | Chromatic analysis, open-score choral reading, hymn transposition |
| 5. Twentieth century and capstone | Theory IV, Aural Skills IV, Class Piano IV, instrumentation | 6 | One semester | Mock piano proficiency exam, full-score error detection, arranging project |

Levels 1 and 2 are the priority for the stated use case: a student who completes them should place into, or out of, first-semester theory and aural skills and should not need remedial piano.

## Strand progressions

| Strand | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
| --- | --- | --- | --- | --- | --- |
| Theory | Notation, major and minor keys, intervals, triads, seventh chords | Four-part writing, diatonic harmony, non-chord tones, phrase forms, sequences | Secondary functions, modulation to close keys, binary and ternary, jazz harmony | Mixture, Neapolitan, augmented sixths, enharmonic modulation, sonata and rondo, fugue | Extended chromaticism, modes and collections, set theory, twelve-tone, instrumentation |
| Rhythm | Simple and compound meter to sixteenths, dots, ties, anacrusis | Syncopation, triplets and duplets, hemiola, two-part tapping | Quarter-note triplets, swing, 5/8 and 7/8 | Polyrhythm 3:2, 4:3, changing meter | Additive and mixed meter, metric modulation, polymeter |
| Sight singing | Stepwise, then leaps in I and V, major and minor | Leaps in all diatonic chords, V7, duets and sing-and-play | Chromatic neighbors and passing tones, tonicization, modulation to V and relative | Mixture, Neapolitan, distant modulation, canons | Modal, pentatonic, whole-tone, octatonic, short atonal lines |
| Dictation | Rhythm, 4-bar melody, intervals, triad quality | 8-bar melody, outer voices with Roman numerals, cadences | Modulating phrases, seventh-chord quality, four-voice chorale phrases | Chromatic chorale phrases, two-part counterpoint, form by ear | Modal and non-tonal melodies, trichords, excerpts from recordings |
| Error detection | One wrong note or rhythm in a single line | Two-part errors; wrong chord quality | Errors in three or four parts, including a transposed part | Errors in a choral or chamber open score | Errors against a full band or orchestral score, intonation and balance |
| Keyboard | Five-finger patterns, first scales, I–IV–V7 cadence, simple two-hand pieces | All major scales, cadences in all major keys, hymn on two staves | All harmonic minor scales, arpeggios, modulating progressions, melody transposition, sing-and-play | Chromatic progressions, hymn transposition, four-part open score | Proficiency exam repertoire, accompaniments, band score reduction |
| Chord symbols | Major and minor triads, then dim, aug and slash chords | Diatonic seventh chords, shell voicings, melody plus chords | Extensions, sus, altered dominants, comping patterns, blues | Borrowed and substitute chords in real tunes, two-hand voicings | Modal and quartal voicings, reading rhythm-section parts |
| Harmonization | I and V, then I, IV, V7 with accompaniment patterns | Add ii, vi and inversions; first substitutions | Secondary dominants, ii–V insertion, tritone substitution | Mixture, Neapolitan, chromatic bass lines | Modal harmonization, reharmonizing for an ensemble arrangement |
| Improvisation | Rhythmic echo and answer, pentachord melodies over a drone | Chord-tone melodies, embellishment, consequent phrases | Blues, guide tones, variations, modulating periods | Preludes over a progression, imitative answers | Modal vamps, free and textural improvisation, warm-up design |
| Score and transposition | Grand staff, octave transposers, alto clef, B♭ instruments | E♭ and F instruments, tenor clef, SATB open score, brass section | Woodwind and jazz ensemble scores, reading transposed parts at the piano | Strings, concert band and orchestral full score, horns and trumpets in other keys | Ranges and scoring for school ensembles, part preparation, score study |

## Level 1: Fundamentals

Goal: fluent reading in treble and bass clef, all major and minor keys, intervals, triads and seventh chords, with matching ear, voice and hands. A student finishing this level is ready for a college placement exam and audition aural test.

### 1.1 The beat, the staff and five notes *(implemented)*

The starting point for a student who has never read music. It keeps pitch as simple as it can be, five notes moving by step, so that the beat, note values and the time signature get the attention. Two meters are taught together because a time signature is easier to understand by contrast.

- **Lesson:** Beat and tempo; quarter, half, dotted-half and whole notes; measures, bar lines and the time signature; the staff, the treble clef and C4 to G4; steps and the tonic; the right-hand C position.
- **Theory:** Treble staff, natural notes C4 to G4.
- **Rhythm:** Two-measure dictation in 3/4 or 4/4.
- **Sing:** Two-measure stepwise phrases in C major, ending on C.
- **Hear:** Two-measure melodic dictation with the same limits.
- **Keyboard:** Play the phrase in the right-hand C position.

### 1.2 The grand staff, rests and longer phrases *(partly implemented)*

In the app so far: the lesson, both clefs in staff reading, four-measure rhythm and melodic dictation and sight singing in 2/4, 3/4 and 4/4 with quarter and half rests, and a left-hand bass-clef keyboard phrase. Still to build: the aural comparison drills, error detection, rhythmic echo improvisation, two-staff reading and hands-together keyboard playing.

- **Lesson:** The C major scale to C5 and the octave; the bass clef and its landmarks; the grand staff and middle C; 2/4; quarter, half and whole rests; working with four-measure phrases; the left-hand C position.
- **Theory:** Bass clef F2 to C4; treble extended to C5; 2/4; quarter, half and whole rests; measure completion.
- **Rhythm:** Four-measure reading and dictation in 2/4, 3/4 and 4/4; tap while counting aloud; begin conducting two, three and four patterns.
- **Sing:** Stepwise phrases across the whole C major scale; echo singing before reading.
- **Hear:** Higher or lower, step or skip or repeat, same or different phrase; four-measure stepwise dictation.
- **Error:** One changed pitch in a four-measure line: which measure?
- **Keyboard:** Left-hand C position; right and left hands alternating, then parallel motion.
- **Improvise:** Echo and answer a two-measure rhythm on one pitch.
- **Score:** Follow two staves at once: play one line while tracking the other.

Skips are first sung and written in Unit 1.3, inside the tonic triad.

### 1.3 Major scales, accidentals and eighth notes

- **Theory:** Half and whole steps; sharps, flats and naturals; major scale pattern; key signatures to two sharps and two flats; scale-degree numbers and names; ledger lines to two above and below.
- **Rhythm:** Paired eighth notes and eighth rests; four-measure dictation.
- **Sing:** Scales and tonic-triad skips (1–3–5–8) in C, G, D, F and B♭; phrases with skips inside the tonic triad.
- **Hear:** Scale-degree identification after a key-establishing cadence; four-measure dictation with tonic-triad skips.
- **Keyboard:** Major five-finger patterns in the five keys; one-octave scales, hands separate, in C, G and D; melody with a held left-hand fifth.
- **Chord symbols:** Major triads in root position from letter names.
- **Improvise:** Four-measure melodies on the major pentachord over a tonic drone, ending on 1.

### 1.4 Intervals, dotted rhythms and the dominant

- **Theory:** Interval number and quality for all simple intervals; inversion of intervals; consonance and dissonance; ties, dotted quarter plus eighth, anacrusis.
- **Rhythm:** Dotted quarter–eighth patterns, ties across the bar line, pickup measures.
- **Sing:** Ascending and descending intervals from a given note; melodies with leaps inside I and V.
- **Hear:** Melodic and harmonic interval identification, seconds through octave; four-measure dictation with leaps in I and V; tonic or dominant?
- **Error:** One wrong rhythm or one wrong pitch in a line with leaps.
- **Keyboard:** I–V6/5–I in close position, right hand then left hand, in C, G, D, F and B♭.
- **Harmonize:** Two-chord folk melodies with I and V7, one chord per measure, blocked left hand.
- **Score:** Octave transposers: piccolo, double bass, guitar, tenor voice in treble-8 clef, glockenspiel and xylophone.

### 1.5 All major keys and compound meter

- **Theory:** Circle of fifths; all fifteen major key signatures; enharmonic keys; 6/8 as two beats; simple versus compound classification.
- **Rhythm:** 6/8 with dotted quarter, quarter–eighth and three eighths; conduct in two.
- **Sing:** Melodies in 6/8; leaps of a sixth and octave inside I, IV and V.
- **Hear:** Simple or compound?; four-measure dictation in 6/8; I, IV or V from the bass.
- **Keyboard:** One-octave major scales, hands separate, in all white-key tonics; I–IV6/4–I–V6/5–I in those keys.
- **Chord symbols:** Major and minor triads in every key; play left-hand roots under a right-hand melody.
- **Harmonize:** Three-chord melodies with I, IV and V7; waltz and broken-chord left-hand patterns.
- **Score:** Alto clef note reading (viola).

### 1.6 Minor keys and sixteenth notes

- **Theory:** Natural, harmonic and melodic minor; relative and parallel keys; all minor key signatures; raised 6 and 7.
- **Rhythm:** Sixteenth-note groups in simple meter: four sixteenths, eighth plus two sixteenths and its reverse.
- **Sing:** Minor pentachord and three scale forms; melodies in minor with leaps in i and V.
- **Hear:** Major or minor; which form of minor; four-measure dictation in minor.
- **Keyboard:** Minor five-finger patterns in all keys; harmonic minor scales in A, E and D, hands separate; i–iv6/4–i–V6/5–i.
- **Chord symbols:** Diminished and augmented triads; minor-key lead sheets with i, iv and V7.
- **Improvise:** Question and answer phrases in minor over i and V7.
- **Score:** B♭ instruments (clarinet, trumpet): written pitch versus concert pitch; rewrite a concert-pitch melody for B♭ clarinet.

### 1.7 Triads and seventh chords

- **Theory:** Four triad qualities and inversions; figured-bass symbols; Roman numerals for diatonic triads in major and minor; five seventh-chord qualities in root position; 9/8 and 12/8.
- **Rhythm:** Compound subdivisions with sixteenths; dotted eighth–sixteenth in simple meter.
- **Sing:** Arpeggiate each triad quality up and down from a given note; arpeggiate I–IV–V7–I in a key.
- **Hear:** Triad quality and inversion; dominant seventh versus major triad; eight-measure melodic dictation in two phrases.
- **Error:** Wrong chord quality in a three-chord progression played from a score.
- **Keyboard:** Triads and inversions, blocked and broken, all major and minor triads; Alberti pattern.
- **Chord symbols:** Seventh-chord symbols (maj7, 7, m7, m7♭5, dim7) and slash chords, spelled and played in root position.
- **Harmonize:** Choose I, IV or V7 by ear for an unfamiliar melody, then play it with an accompaniment pattern.

### Level 1 benchmark

- Written, timed: 15 key signatures in 90 seconds; 20 intervals and 20 triads identified or spelled at 90 percent; all major and minor scales written.
- Aural: intervals and triad qualities at 85 percent; eight-measure rhythm and four-measure melodic dictation in three hearings.
- Performed: sight sing a diatonic eight-measure melody with leaps in I and V; play five major and three harmonic minor scales and the I–IV–I–V7–I cadence; harmonize a three-chord melody at sight.

## Level 2: Diatonic harmony

Goal: write, hear and play diatonic harmony in four parts and understand phrase-level form.

### 2.1 Melody, counterpoint and syncopation

- **Theory:** Principles of melodic writing; types of motion; first- and second-species counterpoint in two voices; forbidden parallels.
- **Rhythm:** Eighth- and quarter-level syncopation; two-part tapping, one line per hand.
- **Sing:** Melodies covering the full diatonic range with leaps in I, IV and V; simple duets with a recorded partner.
- **Hear:** Two-part dictation, note against note; identify parallel, similar, contrary and oblique motion.
- **Keyboard:** All major scales, two octaves, hands separate; two-voice pieces, one voice per hand.
- **Chord symbols:** Lead sheets with melody in the right hand and root-position triads in the left.
- **Improvise:** Embellish a given melody with passing and neighbor tones.
- **Score:** E♭ instruments (alto and baritone saxophone); tenor clef reading (trombone, bassoon, cello).

### 2.2 Tonic and dominant in four parts

- **Theory:** SATB ranges, spacing and doubling; root-position I, V and V7; tendency-tone resolution; authentic and half cadences.
- **Rhythm:** Eighth-note triplets; duplets in compound meter.
- **Sing:** Arpeggiate progressions from the bass up; sing the bass line of a heard progression.
- **Hear:** Cadence type; bass and soprano dictation with Roman numerals for I, V and V7.
- **Error:** Find parallel fifths and octaves by ear and by eye in short SATB examples.
- **Keyboard:** I–V7–I in keyboard style (three notes in the right hand, bass in the left) in three soprano positions, all major keys.
- **Harmonize:** Convert Level 1 left-hand chords to keyboard style with the melody on top.
- **Score:** F instruments (horn, English horn); play a hymn from two staves.

### 2.3 First inversion and the predominant

- **Theory:** I6, V6 and vii°6; IV, ii and ii6; the tonic–predominant–dominant–tonic phrase model; plagal motion.
- **Rhythm:** Sixteenth-level syncopation; dotted eighth–sixteenth in context.
- **Sing:** Leaps to scale degrees 2, 4 and 7; arpeggiate progressions that include ii6 and IV.
- **Hear:** Phrase-length outer-voice dictation with predominants; distinguish IV from ii6.
- **Keyboard:** I–IV–V7–I and I–ii6–V7–I in keyboard style, all major keys; major scales hands together.
- **Chord symbols:** Slash chords as inversions; smooth left-hand voice leading between nearby inversions.
- **Harmonize:** Add ii and inversions; decide harmonic rhythm.
- **Improvise:** Four-measure melodies over I–IV–V7–I with chord tones on strong beats.
- **Score:** Three-staff reading (SAB, or a trio with one transposed part).

### 2.4 Embellishing tones and six-four chords

- **Theory:** Passing and neighbor tones, suspensions, retardations, anticipations, appoggiaturas, escape tones and pedal points; cadential, passing, pedal and arpeggiating six-four chords.
- **Rhythm:** Ties creating suspensions; rhythm reading with rests on strong beats.
- **Sing:** Melodies with accented dissonances; sing a suspension chain against a played bass.
- **Hear:** Identify 4–3, 7–6 and 9–8 suspensions; dictation including a cadential six-four.
- **Error:** Two-part examples with one pitch and one rhythm error.
- **Keyboard:** I–IV–I6/4–V7–I in all major keys; harmonic minor scales hands separate, two octaves.
- **Harmonize:** Separate chord tones from embellishing tones in a melody before choosing chords.
- **Improvise:** Decorate a chord-tone skeleton with suspensions and passing tones.
- **Score:** SATB open score on four staves with tenor in treble-8 clef: play any two voices, then three.

### 2.5 Seventh chords and the rest of the diatonic set

- **Theory:** Inversions of V7; vii°7 and viiø7; ii7 and IV7; vi and iii; deceptive cadence; diatonic harmony in minor.
- **Rhythm:** Triplets against a duple pulse in the other hand (3:2 introduced).
- **Sing:** Leaps inside V7 and vii°7; minor-key melodies using all three scale forms.
- **Hear:** Inversions of V7 from the bass; deceptive versus authentic cadence; four-voice dictation of a five-chord progression.
- **Keyboard:** Progressions with V6/5, V4/3 and V4/2; I–vi–IV–ii–V7–I; all cadences in harmonic minor keys.
- **Chord symbols:** Diatonic seventh chords in any key; root–seventh and root–third shell voicings; ii–V–I in major.
- **Harmonize:** First reharmonization: replace I with vi and IV with ii where the melody allows.
- **Improvise:** Guide-tone lines (thirds and sevenths) through ii–V–I.
- **Score:** Write a concert-pitch melody for B♭, E♭ and F instruments, choosing a good key and octave for each.

### 2.6 Phrases, periods and sequences

- **Theory:** Motive, sentence and period; parallel, contrasting and double periods; phrase extension and elision; descending-fifths, ascending 5–6 and descending-thirds sequences.
- **Rhythm:** Hemiola; meter changes between simple meters.
- **Sing:** Sixteen-measure melodies; sing sequences on scale degrees.
- **Hear:** Diagram phrase structure and cadences of a heard passage; sequence dictation.
- **Error:** SATB phrase with errors in an inner voice.
- **Keyboard:** Descending-fifths sequence with seventh chords in major and minor; sight read simple hymn phrases.
- **Harmonize:** A complete sixteen-measure folk song with a style-appropriate accompaniment (march, waltz, ballad).
- **Improvise:** Play a consequent phrase to answer a given antecedent.
- **Score:** Brass section: trumpet, horn, trombone, euphonium in bass and treble clef, tuba; play two brass parts together at concert pitch.

### Level 2 benchmark

- Written: harmonize a soprano and realize a figured bass in four parts; analyze a period with Roman numerals, cadences and embellishing tones.
- Aural: eight-measure melodic dictation; outer voices and Roman numerals for a seven-chord phrase in four hearings; sight sing a melody with leaps in any diatonic chord.
- Performed: all major scales hands together and harmonic minor hands separate; I–IV–I6/4–V7–I in every major key; lead sheet with diatonic chords at sight; two voices of an SATB open score.
- Transposition: rewrite a sixteen-measure concert-pitch melody for B♭ clarinet, alto saxophone and horn in F.

## Level 3: Chromatic harmony I, small forms and lead sheets

Goal: handle tonicization and modulation, read and play from real lead sheets, and read transposed parts at the keyboard.

### 3.1 Secondary dominants

- **Theory:** V and V7 of V, IV, ii and vi; tonicization; cross relations; chromatic passing tones.
- **Rhythm:** Quarter-note triplets; syncopation in compound meter.
- **Sing:** Chromatic lower neighbors and passing tones; raised 4 resolving to 5.
- **Hear:** Locate the chromatic pitch and name the chord it belongs to; phrase dictation with V7/V.
- **Keyboard:** I–V7/IV–IV–V7/V–V7–I and similar in all major keys; harmonic minor scales hands together.
- **Chord symbols:** Dominant chains around the circle of fifths.
- **Harmonize:** Insert a secondary dominant before any diatonic target chord.
- **Improvise:** Aim for the chromatic chord tone when the secondary dominant arrives.
- **Score:** Woodwind section: flute, oboe, clarinets, bassoon and the saxophone family, including tenor saxophone and bass clarinet at the major ninth.

### 3.2 Secondary leading-tone chords and extended tonicization

- **Theory:** vii°7 and viiø7 of diatonic chords; secondary ii–V groups; deceptive resolutions of secondary dominants.
- **Rhythm:** Five- and seven-beat measures in 5/8 and 7/8 with fixed groupings.
- **Sing:** Leaps to chromatic tones; arpeggiate fully diminished sevenths and resolve them.
- **Hear:** Secondary dominant or secondary leading-tone chord?; seventh-chord quality identification.
- **Error:** Three-part example with one part transposed (B♭ clarinet): locate errors and name them at concert pitch.
- **Keyboard:** Resolve any diminished seventh to four tonics; major and minor arpeggios, two octaves, hands separate.
- **Harmonize:** Passing diminished chords between diatonic chords.
- **Score:** Play a B♭ part at concert pitch at sight; play an E♭ part at concert pitch (the bass-clef reading method is offered as one strategy).

### 3.3 Modulation to closely related keys

- **Theory:** Closely related keys; pivot-chord, direct and sequential modulation; analysis with pivot notation.
- **Rhythm:** Changing meter with a constant eighth note.
- **Sing:** Modulating melodies, re-labelling scale degrees at the pivot.
- **Hear:** Name the destination key by its relation to the first; modulating phrase dictation to V and to the relative key.
- **Keyboard:** Modulating formulas from I to V, vi, IV and ii, and from i to III and v; transpose a harmonized melody up and down a major second.
- **Harmonize:** Harmonize a melody that modulates and returns.
- **Improvise:** A parallel period whose consequent modulates to the dominant.
- **Score:** Mixed duet and trio reading at the piano (flute, B♭ clarinet, alto saxophone).

### 3.4 Binary, ternary and variation forms

- **Theory:** Simple, rounded and balanced binary; simple and compound ternary; theme and variations; tonal plans.
- **Rhythm:** Two-part rhythm with independent syncopation in each hand.
- **Sing:** Sing a melody while playing its bass line; sing a bass line while playing the melody.
- **Hear:** Label form from a recording with timestamps for sections and cadences.
- **Error:** Four-part chorale with errors in any voice, including a wrong accidental.
- **Keyboard:** Sing-and-play accompaniments for community and patriotic songs; arpeggios hands together.
- **Improvise:** Three variations on a short theme: rhythmic, melodic and change of mode.
- **Score:** String section: violin, viola, cello, bass; play alto and tenor clef lines together.

### 3.5 Extended chords and the lead sheet

- **Theory:** Ninth, eleventh and thirteenth chords; sus and add chords; altered dominants; chord-scale relationships; tritone substitution.
- **Rhythm:** Swing eighths; anticipations and off-beat comping rhythms.
- **Sing:** Arpeggiate seventh chords through ii–V–I in major and minor; sing roots, then guide tones, of a standard progression.
- **Hear:** Quality of extended chords; root motion of a pop or jazz progression; transcribe chord symbols from a recording.
- **Keyboard:** Rootless and shell voicings for ii–V–I in six keys, then twelve; two-hand comping.
- **Chord symbols:** Play standard lead sheets three ways: melody plus left-hand chords, two-hand comping, and solo arrangement.
- **Harmonize:** Reharmonize with ii–V insertion and tritone substitution.
- **Score:** Jazz ensemble score: saxophone, trumpet and trombone sections and rhythm-section notation.

### 3.6 The blues and improvising over changes

- **Theory:** Twelve-bar blues and common variants; blues scale; mixolydian and dorian as chord scales; rhythm changes at a survey level.
- **Rhythm:** Triplet-based swing figures; twelve-bar rhythmic call and response.
- **Sing:** Sing roots through a blues chorus; scat a two-measure response.
- **Hear:** Find your place in the form by ear; echo two-measure riffs on an instrument or by voice.
- **Keyboard:** Blues in F, B♭ and C with left-hand shells and right-hand melody.
- **Improvise:** Riff-based blues choruses; trade fours with a recorded partner; solo over ii–V–I using guide tones.
- **Score:** Transpose a blues head for B♭ and E♭ instruments so a mixed group can play it in unison.

### Level 3 benchmark

- Written: analyze a rounded-binary piece with tonicizations and a modulation; write a modulating four-part phrase.
- Aural: modulating melodic dictation; four-voice chorale phrase with one secondary dominant; error detection in four parts.
- Performed: all major and harmonic minor scales hands together; a lead sheet with extended chords; a modulating progression in any key; a melody transposed at sight by a major second; a B♭ and an E♭ part played at concert pitch.
- Created: two choruses of blues; a harmonization of a given melody followed by a reharmonization with at least two substitution techniques.

## Level 4: Chromatic harmony II, large forms and counterpoint

Goal: command of the full chromatic tonal vocabulary, large forms, and open-score reading for choir and ensembles.

### 4.1 Mode mixture

- **Theory:** Borrowed chords in major (iv, ii°, ♭VI, ♭III, ♭VII, vii°7); Picardy third; chromatic mediants.
- **Rhythm:** 3:2 and 2:3 between hands at several tempos.
- **Sing:** Lowered 3, 6 and 7 in major; melodies that shift between parallel modes.
- **Hear:** Diatonic or borrowed?; dictation with iv and ♭VI in major.
- **Keyboard:** I–iv–V7–I, I–♭VI–iv–V7–I and the ♭VI–♭VII–I cadence in all keys.
- **Harmonize:** Reharmonize a folk or pop melody using borrowed chords.
- **Improvise:** An eight-measure prelude over a given progression in a consistent figuration.
- **Score:** Concert band condensed score, then full score: identify doublings and play the concert-pitch reduction of any two lines.

### 4.2 Neapolitan and augmented-sixth chords

- **Theory:** N6 and its voice leading; Italian, French and German augmented sixths; their resolution to V and to the cadential six-four.
- **Rhythm:** 4:3 and 3:4.
- **Sing:** Lowered 2 falling to the leading tone; raised 4 and lowered 6 converging on 5.
- **Hear:** Identify the chromatic predominant; chorale dictation with one N6 or augmented sixth.
- **Error:** Choral open score with errors in two voices.
- **Keyboard:** i–N6–V7–i and i–iv6–Ger+6–V–i in all minor keys.
- **Harmonize:** Use N6 or an augmented sixth at a cadence in a minor-key melody.
- **Score:** Orchestral horns and trumpets in keys other than F and B♭; clarinet in A.

### 4.3 Enharmonic and distant modulation

- **Theory:** Enharmonic reinterpretation of diminished sevenths and of German sixths as dominant sevenths; common-tone and chromatic-mediant modulation; modulating sequences.
- **Rhythm:** Changing meter with changing beat unit.
- **Sing:** Melodies that modulate to distant keys.
- **Hear:** Type of modulation; dictation of a phrase that modulates by enharmonic pivot.
- **Keyboard:** Modulate between any two keys with a prepared formula; transpose a hymn up or down a second or third.
- **Improvise:** A bridge that leaves the home key and returns in eight measures.
- **Score:** Play a short passage for strings plus two transposing winds at concert pitch.

### 4.4 Sonata, rondo and larger forms

- **Theory:** Sonata form and its tonal argument; five- and seven-part rondo; sonata-rondo; concerto and ritornello principles.
- **Rhythm:** Long-range counting: rests, cues and re-entries in an ensemble part.
- **Sing:** Themes from the repertoire under study, in their original keys and transposed.
- **Hear:** Listening maps from recordings; name the key area of each section relative to tonic.
- **Error:** Follow a full score with a recording and mark where a doctored performance departs from it.
- **Keyboard:** Reduce a classical string quartet slow movement at sight, outer voices first.
- **Score:** Orchestral full score layout and order; follow and reduce.

### 4.5 Counterpoint, canon and fugue

- **Theory:** Eighteenth-century two-part counterpoint; invention procedures; fugue exposition with subject, answer and countersubject; invertible counterpoint.
- **Rhythm:** Three-part rhythm: two tapped, one spoken.
- **Sing:** Rounds and canons with recorded partners; sing one voice of an invention while playing the other.
- **Hear:** Two-part contrapuntal dictation; identify subject entries and whether an answer is real or tonal.
- **Keyboard:** Two-part contrapuntal pieces; four-part chorales at sight on two staves.
- **Improvise:** Answer a two-measure subject in imitation at the octave and the fifth.
- **Score:** Four-part choral open score with independent entries.

### 4.6 The choral and vocal score

- **Theory:** Text setting and prosody; voice ranges and tessitura, including the changing voice; divisi and voicing conventions for treble, tenor-bass and mixed choirs.
- **Rhythm:** Speak text in rhythm while conducting.
- **Sing:** Any voice part of an SATB score at sight, with octave adjustment.
- **Hear:** Find a starting pitch for each section from a single given note; identify which voice is out of tune.
- **Error:** SATB recording against open score: wrong pitches, rhythms and entrances.
- **Keyboard:** Play all four parts of an open score with tenor in treble-8 clef; play any three parts while singing the fourth; give pitches and rehearse a section from the keyboard.
- **Harmonize:** Build a warm-up sequence that modulates by half step with a simple accompaniment.

### Level 4 benchmark

- Written: full analysis of a chromatic passage with mixture, Neapolitan, augmented sixths and an enharmonic modulation; form diagram of a sonata exposition.
- Aural: chromatic chorale-phrase dictation; two-part contrapuntal dictation; error detection in a choral open score.
- Performed: a hymn at sight and transposed by a second; a four-part open score; chromatic progressions in any key; sing one part while playing three.

## Level 5: Twentieth-century materials and the teaching capstone

Goal: finish the theory and aural sequence and turn everything into the working skills of an ensemble director.

### 5.1 Late-Romantic chromaticism and extended tertian harmony

- **Theory:** Altered dominants; common-tone diminished sevenths and augmented sixths; omnibus progression; linear chromaticism; planing.
- **Rhythm:** Rubato and tempo change: perform with a written accelerando or ritardando against a click that drops out.
- **Sing:** Highly chromatic melodies with a tonal frame.
- **Hear:** Describe harmonic motion that resists Roman numerals: root motion, voice leading and chord quality.
- **Keyboard:** Chromatic sequences; an omnibus pattern in three keys.
- **Harmonize:** Chromatic bass-line reharmonization of a familiar melody.

### 5.2 Modes and other collections

- **Theory:** Diatonic modes; major and minor pentatonic; whole-tone, octatonic and hexatonic collections; pandiatonicism; quartal and quintal harmony.
- **Rhythm:** Additive rhythm and asymmetric groupings in changing meter.
- **Sing:** Modal folk melodies; whole-tone and octatonic segments.
- **Hear:** Identify the mode or collection; modal melodic dictation.
- **Keyboard:** Modal scales from any white key and transposed; quartal voicings.
- **Chord symbols:** Modal lead sheets with slash and sus chords over vamps.
- **Harmonize:** Harmonize a modal tune without a dominant seventh.
- **Improvise:** Dorian and mixolydian vamps; pentatonic improvisation over a drone suitable for leading a class.

### 5.3 Rhythm and meter after 1900

- **Theory:** Mixed and asymmetric meter; metric modulation; polymeter; ostinato; nonmetric notation.
- **Rhythm:** Perform and conduct mixed-meter passages from band literature; execute a metric modulation.
- **Hear:** Dictation in mixed meter; identify the grouping in asymmetric meter.
- **Error:** Rhythm errors in a mixed-meter percussion ensemble score.
- **Improvise:** Layered rhythmic ostinatos; body percussion pieces for a class.
- **Score:** Percussion section notation: battery, mallets, timpani and common auxiliary instruments.

### 5.4 Post-tonal theory

- **Theory:** Pitch class and interval class; normal order and prime form; set classes; transposition and inversion; twelve-tone rows and the matrix.
- **Sing:** Short atonal lines by interval; trichords from a given pitch.
- **Hear:** Trichord types; short atonal melodic dictation; identify row forms in a simple texture.
- **Keyboard:** Play set classes and row forms; read atonal passages slowly and accurately.
- **Improvise:** Textural and graphic-score improvisation with stated limits.

### 5.5 Instrumentation and arranging for school ensembles

- **Theory:** Sounding and written ranges for every band and orchestra instrument; practical ranges for beginning, intermediate and advanced players; registers, breaks and difficult keys; common doublings; score order and layout; voicing for limited or unbalanced instrumentation.
- **Hear:** Identify instruments and doublings in a tutti; identify which section is out of balance.
- **Error:** Proofread a set of transposed parts against a concert-pitch score.
- **Keyboard:** Reduce a grade 2 to 3 band score at the piano.
- **Harmonize:** Reharmonize and voice a chorale for the ensemble being written for.
- **Score:** Arrange a sixteen-measure chorale for concert band, for string orchestra and for SATB or SAB choir, producing a transposed score and parts within beginner ranges.

### 5.6 Score study and rehearsal preparation

- **Theory:** Complete analysis of one band, one orchestral and one choral work: form, harmony, texture, scoring and likely trouble spots.
- **Rhythm:** Conduct the piece while counting or speaking each section's rhythm.
- **Sing:** Sing any line of the full score at concert pitch while conducting.
- **Hear:** Full-ensemble recordings: pitch, rhythm, intonation, balance and articulation faults.
- **Error:** Full transposed band score with multiple simultaneous errors.
- **Keyboard:** Play any two transposing lines together at concert pitch; give starting pitches to each section.

### Level 5 benchmark

A mock piano proficiency exam and a mock teaching audition:

- Scales and arpeggios in all major and harmonic minor keys; cadential progressions in any key.
- Sight read a hymn; transpose a simple accompaniment; harmonize a melody at sight; play from a lead sheet; improvise over a given progression.
- Play a four-part open score; play two transposed band parts at concert pitch.
- Perform one prepared accompaniment and one prepared community song while singing.
- Find and describe errors in a recorded performance against a full transposed score.
- Submit the arranging project from 5.5 with correct transpositions and ranges.

## Activity types and grading

Each skill has an assessment mode, extending the existing `scored` and `self-assessed` values. The table shows what each activity needs so that work can be sequenced around the MIDI and audio milestones.

| Activity | Input | Before MIDI or audio | With MIDI | With audio |
| --- | --- | --- | --- | --- |
| Identify, spell and analyze (notes, keys, intervals, chords, Roman numerals, forms) | Click, staff entry, text | Scored | Answer by playing | – |
| Timed fluency drills | Click or key press | Scored with time | Scored with time | – |
| Rhythm reading | Tap on key, screen or pad | Scored on onset timing | Scored, two hands | Scored from claps or voice |
| Rhythm, melody and harmony dictation | Staff entry | Scored | Enter by playing | – |
| Sight singing | Voice | Self-assessed against reference | – | Scored on pitch and rhythm *(implemented; recording is optional)* |
| Error detection | Click on score | Scored | – | – |
| Part writing and counterpoint | Staff entry | Scored by rule checker, with instructor review for style | – | – |
| Keyboard technique and progressions | Keyboard | Self-assessed | Scored on notes, rhythm and tempo *(implemented for single-line phrases)* | Fallback scoring for acoustic pianos *(implemented for single-line phrases)* |
| Lead sheets, harmonization, sight reading, transposition at the keyboard | Keyboard | Self-assessed | Scored on harmony per beat, melody accuracy and continuity | – |
| Improvisation | Keyboard, voice or instrument | Self-assessed with a checklist | Scored on constraints (pitch set, chord tones on strong beats, phrase length), recording kept | Recording kept, instructor review |
| Sing-and-play | Voice and keyboard | Self-assessed | Keyboard scored | Both scored |
| Written transposition and arranging | Staff entry | Scored on pitch and range, instructor review for scoring choices | – | – |
| Playing on the student's own band or orchestra instrument | Instrument | Self-assessed | – | Scored on sounding pitch, with the instrument's transposition applied |

Notes for grading design:

- Open-ended tasks (harmonization, improvisation, arranging) are scored against constraints, not against a single answer key. A harmonization is correct when each chord supports the melody notes on strong beats and the progression follows a permitted function order.
- Keep first-attempt evidence separate from eventual completion, as the prototype does.
- Record the tempo of performed tasks. A slow, accurate performance and a fast one are different evidence.
- Instructor review is a real mode. Recordings and written work that cannot be graded automatically should queue for the teacher.

## Mastery and review

- **Three states per skill:** introduced, practicing, mastered. A skill unlocks when its prerequisites are at least practicing; a unit is complete when all of its scored skills are mastered. Skills that are still self-assessed need only to have been attempted at the target tempo.
- **Mastery threshold:** 90 percent first-attempt accuracy over the most recent 20 items for identification and spelling; 80 percent of measures correct on first check across five consecutive dictations; three consecutive performances at target tempo with no more than one error for performed skills.
- **Fluency targets:** fundamentals that later work depends on (key signatures, intervals, triad spelling, transposition intervals) have a time limit as well as an accuracy threshold.
- **Spaced review:** mastered skills return at widening intervals and drop back to practicing after two failed reviews. Each session mixes roughly two parts current-unit work with one part review.
- **Daily session shape:** about 25 minutes: five of fluency drills, ten of ear and voice, ten at the keyboard.
- **Benchmarks:** taken under exam conditions with limited hearings and no retries. Results are reported per strand so a student strong in theory but weak in keyboard can see it.

## Suggested build order

1. Finish Level 1 in the existing five activity types (staff, rhythm, singing, melody, keyboard) by widening constraint sets: more clefs, keys, meters and rhythm values. This needs no new input hardware.
2. Add identification and spelling drills with timing (key signatures, intervals, triads, seventh chords, chord symbols). These are the cheapest new activities and cover most of the Level 1 benchmark.
3. Add MIDI input and convert keyboard skills from self-assessed to scored. Harmonization and lead-sheet grading by constraint follows directly.
4. Add harmonic dictation and Roman-numeral entry, then the part-writing checker. Together these open Level 2.
5. Add the transposition engine: written-to-concert conversion and instrument range data. It serves the score strand at every level and the Level 5 arranging project.
6. Add audio pitch tracking for sight singing, then for band and orchestra instruments.
7. Add error detection with doctored playback, which reuses the score renderer and the playback engine.
8. Add instructor review queues for improvisation recordings and written projects.
