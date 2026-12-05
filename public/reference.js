// A unit's reference page: everything taught up to and including that unit, arranged
// for looking things up. It is a page of sections and blocks like a lesson (see
// lessons.js), with two more kinds of block that lesson.js draws:
//   { table: { head, rows } }  a chart, with the first cell of each row as its heading
//   { terms }                  a glossary of [term, definition] pairs
const rightHand = { name: 'Right hand', pitches: [0, 1, 2, 3, 4], fingers: [1, 2, 3, 4, 5] }
const leftHand = { name: 'Left hand', pitches: [-7, -6, -5, -4, -3], fingers: [5, 4, 3, 2, 1] }

// The terms each unit introduces. A unit's glossary holds its own and all earlier ones.
export const glossary = {
  '1.1': [
    ['Bar line', 'A vertical line across the staff that separates one measure from the next.'],
    ['Beat', 'The steady pulse of the music, the thing you tap your foot to. Note lengths are measured in beats.'],
    ['C major scale', 'The notes C, D, E, F, G, A and B, in order, with C as the tonic. On a keyboard it uses only white keys.'],
    ['C position', 'A hand placed with one finger on each of the five notes C, D, E, F and G, so that no finger has to move to another key.'],
    ['Clef', 'The sign at the start of a staff that fixes which letter belongs to which line.'],
    ['Count-in', 'One measure of clicks before the music starts. It gives the tempo and, by the number of clicks, the meter.'],
    ['Dot', 'A dot after a note adds half of that note’s own length.'],
    ['Dotted half note', 'A note that lasts three beats: a half note, two beats, plus a dot, one more.'],
    ['Double bar line', 'Two bar lines together, the second one thick, that mark the end of the music.'],
    ['Downbeat', 'Beat 1 of a measure. It carries a little more weight than the other beats.'],
    ['Finger numbers', 'The fingers of each hand numbered from the thumb outward: the thumb is 1 and the little finger is 5.'],
    ['Half note', 'A note that lasts two beats. It has an open head and a stem.'],
    ['Ledger line', 'A short line that extends the staff for a note above or below it. Middle C sits on one.'],
    ['Measure', 'One group of beats, between two bar lines. Also called a bar.'],
    ['Meter', 'How the beats are grouped, such as in threes or in fours.'],
    ['Middle C', 'The C nearest the middle of a piano, also named C4. In treble clef it is on the first ledger line below the staff.'],
    ['Octave number', 'The number in a note name such as C4 or G4. It tells which C or which G is meant. The number goes up by one at each C.'],
    ['Pitch', 'How high or low a note sounds. Pitches are named with the letters A through G.'],
    ['Quarter note', 'A note that lasts one beat. It has a filled head and a stem.'],
    ['Skip', 'A move from one note to another that passes over one or more letters, such as C to E.'],
    ['Staff', 'The five lines and four spaces that notes are written on. Higher on the staff sounds higher.'],
    ['Step', 'A move from one note to the next letter up or down, such as C to D. On the staff it goes from a line to the next space or from a space to the next line.'],
    ['Tempo', 'How fast the beats go, in beats per minute. ♩ = 84 means 84 quarter-note beats in a minute.'],
    ['Time signature', 'The two numbers at the start of the music. The top number is how many beats are in each measure. The bottom number is the note value that gets one beat, and 4 means the quarter note.'],
    ['Tonic', 'The home note of a scale, the note that sounds finished. In C major the tonic is C.'],
    ['Treble clef', 'The clef for higher notes. It curls around the second line from the bottom and makes that line G.'],
    ['Whole note', 'A note that lasts four beats. It has an open head and no stem.']
  ],
  '1.2': [
    ['Bass clef', 'The clef for lower notes. Its two dots sit on either side of the second line from the top and make that line F.'],
    ['Brace', 'The curved bracket that joins the two staves of a grand staff.'],
    ['Grand staff', 'A treble staff and a bass staff joined by a brace, used for keyboard music. Middle C lies between the two.'],
    ['Half rest', 'Two beats of silence. It is a small block that sits on top of the middle line.'],
    ['Landmark', 'A note you know by sight without working it out, used as a starting point for reading the notes near it.'],
    ['Octave', 'The distance from one note to the next note with the same letter, eight notes away counting both ends.'],
    ['Phrase', 'A short musical thought, like one line of a song. The phrases in Unit 1.2 are four measures long.'],
    ['Quarter rest', 'One beat of silence.'],
    ['Rest', 'A sign for silence of a set length. The beat keeps going through it.'],
    ['Whole rest', 'Four beats of silence. It is a small block that hangs under the second line from the top.']
  ]
}

const meters = {
  head: ['Time signature', 'Beats in a measure', 'Count', 'One note that fills it'],
  rows: [
    ['2/4', '2', '<b>one</b> two', 'Half note'],
    ['3/4', '3', '<b>one</b> two three', 'Dotted half note'],
    ['4/4', '4', '<b>one</b> two three four', 'Whole note']
  ]
}
const trebleFive = { staves: [{ clef: 'treble', pitches: [0, 1, 2, 3, 4] }], labels: ['C', 'D', 'E', 'F', 'G'], mark: [0, 4], label: 'Hear these notes' }
const habits = [
  '<b>Read the time signature first</b>, or count the clicks of the count-in when you are listening.',
  '<b>Hold long notes for their full length.</b> A half note is not over until beat 2 is over.',
  '<b>Find the starting note, then read by step.</b> Each note is the same as the one before it, one step up or one step down.',
  '<b>Listen as often as you like before you answer.</b> Only your first check of an exercise counts toward Progress.'
]

const first = {
  title: 'Unit 1.1 at a glance',
  intro: 'Everything from this unit in one place, for looking things up while you practice. The lesson explains each idea in full.',
  sections: [
    {
      title: 'Key ideas',
      blocks: [{ list: [
        '<b>Rhythm is measured in beats.</b> The beat is steady, and each note lasts a set number of beats.',
        '<b>Beats are grouped into measures.</b> The time signature says how many beats each measure holds, and the notes in a measure always add up to exactly that number.',
        '<b>The staff shows pitch.</b> Higher on the staff sounds higher. Notes sit on lines and in spaces, and the clef says which letter each one is.',
        '<b>The letters run A to G and then repeat.</b> This unit uses C, D, E, F and G, starting from middle C.',
        '<b>Melodies here move by step or repeat a note.</b> They end on C, the tonic, which is why they sound finished.',
        '<b>On a keyboard, C is the white key to the left of two black keys.</b> In the C position each of the five notes has its own finger.'
      ] }]
    },
    {
      title: 'Note values',
      blocks: [
        { values: [1, 2, 3, 4] },
        'Two quarter notes last as long as one half note, and two half notes as long as one whole note. A dot adds half of the note’s own length.'
      ]
    },
    {
      title: 'Meters',
      blocks: [
        { table: { head: meters.head, rows: meters.rows.slice(1) } },
        'The count-in is one measure long: three clicks for 3/4 and four clicks for 4/4. The tempo throughout is ♩ = 84.'
      ]
    },
    {
      title: 'Notes on the staff',
      blocks: [
        { ...trebleFive, caption: 'Treble clef, C4 to G4. Middle C is on a ledger line below the staff. G is on the line the clef curls around.' },
        { table: { head: ['Note', 'Where it sits'], rows: [
          ['C (C4)', 'Ledger line below the staff'], ['D (D4)', 'Space under the bottom line'], ['E (E4)', 'Bottom line'], ['F (F4)', 'First space'], ['G (G4)', 'Second line']
        ] } }
      ]
    },
    {
      title: 'On the keyboard',
      blocks: [
        { keyboard: { low: -7, high: 6, hands: [rightHand] }, caption: 'Right-hand C position: thumb, finger 1, on middle C. Select a white key to hear it.' }
      ]
    },
    {
      title: 'Habits that help',
      blocks: [{ list: habits }]
    },
    {
      title: 'Glossary',
      blocks: [{ terms: glossary['1.1'] }]
    }
  ]
}

const second = {
  title: 'Units 1.1 and 1.2 at a glance',
  intro: 'Everything so far in one place, for looking things up while you practice. It covers this unit and Unit 1.1. The lessons explain each idea in full.',
  sections: [
    {
      title: 'Key ideas',
      blocks: [
        'New in this unit:',
        { list: [
          '<b>The C major scale runs for a full octave</b>, from middle C up to C5. Both C’s are the tonic.',
          '<b>Bass clef is for lower notes.</b> The same line or space has a different letter than in treble clef.',
          '<b>The grand staff joins the two clefs.</b> Middle C lies between them and can be written on either staff.',
          '<b>2/4 has two beats in a measure.</b> An exercise may be in 2/4, 3/4 or 4/4.',
          '<b>A rest is silence with a length.</b> The beat keeps going through it, and the sound must stop on time.',
          '<b>Phrases are four measures long.</b> Read and listen for the shape of the whole line, then work in halves.',
          '<b>The left hand has its own C position</b>, with the little finger on C3 and the thumb on G.'
        ] },
        'From Unit 1.1:',
        { list: [
          '<b>Rhythm is measured in beats</b>, and beats are grouped into measures that the time signature sets.',
          '<b>The staff shows pitch.</b> Higher on the staff sounds higher, and the clef says which letter each line and space is.',
          '<b>Melodies move by step or repeat a note</b>, and end on the tonic, C.'
        ] }
      ]
    },
    {
      title: 'Note values and rests',
      blocks: [
        { values: [1, 2, 3, 4] },
        { values: [1, 2, 4], rests: true },
        'The half rest sits on top of the middle line. The whole rest hangs under the line above it. The phrases in this unit use quarter and half rests.'
      ]
    },
    {
      title: 'Meters',
      blocks: [
        { table: meters },
        'The count-in is one measure long, so the number of clicks tells you the meter. The tempo throughout is ♩ = 84.'
      ]
    },
    {
      title: 'Notes on the staff',
      blocks: [
        { staves: [{ clef: 'treble', pitches: [0, 1, 2, 3, 4, 5, 6, 7] }], labels: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], mark: [0, 4, 7], label: 'Hear the treble notes', caption: 'Treble clef, C4 to C5. Landmarks: middle C, the G line and C5 in the third space.' },
        { staves: [{ clef: 'bass', pitches: [-11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0] }], labels: ['F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], mark: [-7, -4, 0], label: 'Hear the bass notes', caption: 'Bass clef, F2 to middle C. Landmarks: C3 in the second space, F3 on the line between the dots and middle C above the staff.' },
        { table: { head: ['Clef', 'Lines, bottom to top', 'Spaces, bottom to top'], rows: [['Treble', 'E G B D F', 'F A C E'], ['Bass', 'G B D F A', 'A C E G']] } }
      ]
    },
    {
      title: 'On the keyboard',
      blocks: [
        { keyboard: { low: -7, high: 6, hands: [leftHand, rightHand] }, caption: 'Both C positions. The thumb is finger 1 on each hand. Select a white key to hear it.' }
      ]
    },
    {
      title: 'Habits that help',
      blocks: [{ list: [
        ...habits.slice(0, 3),
        '<b>Check the clef before you name a note.</b> Treble habits do not carry over to bass clef.',
        '<b>Keep counting through rests</b>, and stop the sound when the rest begins.',
        '<b>Look a beat ahead</b> when you sing or play, and use long notes to read what comes next.',
        habits[3]
      ] }]
    },
    {
      title: 'Glossary',
      blocks: [{ terms: [...glossary['1.1'], ...glossary['1.2']].sort(([a], [b]) => a.localeCompare(b)) }]
    }
  ]
}

export const references = { '1.1': first, '1.2': second }
