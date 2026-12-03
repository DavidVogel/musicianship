// The theory behind each unit's practice tabs, written for a reader of about thirteen
// and up who may never have read music. A lesson is a list of sections. A section's
// blocks are paragraphs of HTML or figures, which lesson.js draws:
//   { beats }                 a button that plays that many metronome clicks
//   { values, rests }         a table of note values, with their rests when `rests` is set
//   { phrase, spec }          a notated example with the beats counted beneath it
//   { staves, labels, mark }  whole notes at shared positions on one or two staves, with
//                             the letters of the `mark` pitches picked out as landmarks
//   { keyboard }              a keyboard with hand positions and finger numbers
//   { list, ordered }         a bulleted or numbered list
//   { questions }             self-check questions with hidden answers
// `practice` names the tab that drills the section.
const n = (pitch, beats = 1) => ({ pitch, beats })
const rest = beats => ({ pitch: null, beats })
const onC = beats => beats.map(value => n(0, value))
const rightHand = { name: 'Right hand', pitches: [0, 1, 2, 3, 4], fingers: [1, 2, 3, 4, 5] }
const leftHand = { name: 'Left hand', pitches: [-7, -6, -5, -4, -3], fingers: [5, 4, 3, 2, 1] }

const first = {
  title: 'Reading your first notes',
  minutes: 10,
  intro: 'Written music answers two questions about every note: how long it lasts and how high it sounds. This lesson covers both, using five notes and two meters. Everything the other tabs in this unit ask for is explained here.',
  goals: [
    'Count a steady beat in three and in four.',
    'Read quarter, half, dotted-half and whole notes.',
    'Name the notes from middle C up to G on the treble staff.',
    'Find those five notes on a keyboard.',
    'Follow a melody that moves by step and ends on its home note.'
  ],
  sections: [
    {
      title: 'The beat',
      blocks: [
        'Most music has a steady pulse you could tap your foot to. That pulse is the <b>beat</b>. Everything about rhythm is measured against it.',
        'How fast the beats go is the <b>tempo</b>, given in beats per minute. The exercises in this unit all run at ♩ = 84, which is 84 beats per minute, a little faster than one per second.',
        { beats: 8, label: 'Hear eight beats' },
        'Tap along. Keeping that tap even while you read, sing or play is the most useful habit you can build at this stage.'
      ]
    },
    {
      title: 'How long: note values',
      blocks: [
        'The shape of a note shows how many beats it lasts. This unit uses four shapes.',
        { values: [1, 2, 3, 4] },
        'Each one follows from the others. A half note lasts as long as two quarter notes, and a whole note as long as two half notes. A <b>dot</b> after a note adds half of that note’s own length, so a dotted half note is 2 + 1 = 3 beats.',
        'In the example, the numbers under the staff are the beats. A bold number is where a note begins. A lighter number is a beat to count through while the note keeps sounding. Listen and count aloud.',
        { phrase: onC([1, 1, 1, 1, 2, 2, 3, 1, 4]), spec: { beats: 4, bars: 4, clef: 'treble', low: 0, high: 0 }, label: 'Play the example' },
        'The usual mistake is cutting long notes short. A half note is not finished until beat 2 is over.'
      ]
    },
    {
      title: 'Measures and time signatures',
      practice: 'rhythm',
      blocks: [
        'Beats come in groups. Each group is a <b>measure</b>, also called a bar, and vertical <b>bar lines</b> separate one measure from the next. A double bar line marks the end.',
        'The <b>time signature</b>, the two numbers at the start, tells you the grouping. The top number is how many beats are in each measure. The bottom number says which note value gets one beat, and 4 means the quarter note. So 3/4 is three quarter-note beats to a measure and 4/4 is four. The grouping is called the <b>meter</b>.',
        { phrase: onC([1, 1, 1, 2, 1, 1, 2, 3]), spec: { beats: 3, bars: 4, clef: 'treble', low: 0, high: 0 }, label: 'Play in 3/4', caption: 'Three beats to a measure: <b>one</b> two three, <b>one</b> two three.' },
        { phrase: onC([1, 1, 2, 2, 1, 1, 3, 1, 4]), spec: { beats: 4, bars: 4, clef: 'treble', low: 0, high: 0 }, label: 'Play in 4/4', caption: 'Four beats to a measure: <b>one</b> two three four.' },
        'Beat 1 of every measure, the downbeat, carries a little more weight than the others. That weight is how you can hear the meter without seeing it.',
        'The notes in a measure always add up to exactly the number of beats in the time signature. A dotted half note fills a measure of 3/4. A whole note fills a measure of 4/4 and cannot fit in 3/4 at all.',
        'Before this app plays a rhythm or a melody for you to write down, it clicks one empty measure, called the count-in. Three clicks mean 3/4 and four clicks mean 4/4. The count-in also gives you the tempo, so start counting with it.'
      ]
    },
    {
      title: 'How high: the staff and the treble clef',
      practice: 'staff',
      blocks: [
        '<b>Pitch</b> is how high or low a note sounds. Notes are written on a <b>staff</b> of five lines and the four spaces between them. The higher a note sits on the staff, the higher it sounds. A note is either on a line, with the line running through its middle, or in a space.',
        'Pitches are named with the first seven letters of the alphabet, A through G. After G the letters start over at A.',
        'A <b>clef</b> at the start of the staff fixes which letter belongs to which line. The <b>treble clef</b> curls around the second line from the bottom and makes that line G. Every other note is counted from there.',
        { staves: [{ clef: 'treble', pitches: [0, 1, 2, 3, 4] }], labels: ['C', 'D', 'E', 'F', 'G'], mark: [0, 4], label: 'Hear the five notes', caption: 'The five notes of this unit. Middle C and the G line, circled, are the two to memorize first.' },
        'This unit uses the five notes from C up to G. This C is <b>middle C</b>. It sits just below the staff on a short line of its own, called a <b>ledger line</b>. From there the notes alternate between space and line as they climb: D hangs under the bottom line, E is on the bottom line, F is in the first space and G is on the second line.',
        'A note name often carries a number, as in C4 or G4. The number tells you which C or which G is meant, since each letter comes back again higher and lower. Middle C is C4, and the four notes above it are D4, E4, F4 and G4.'
      ]
    },
    {
      title: 'Steps and the home note',
      practice: 'sing',
      blocks: [
        'From one note to the next, a melody can do three things: repeat the same note, move by <b>step</b> to the next letter up or down, or skip over one or more letters. On the staff a step always goes from a line to the space beside it, or from a space to the line beside it.',
        'Every melody in this unit moves by step or repeats a note. Skips come in a later unit.',
        'The five notes C, D, E, F and G are the first five notes of the <b>C major scale</b>. C is its <b>tonic</b>, the note that sounds like home. A melody that stops on the tonic sounds finished. Every melody in this unit ends on C, and begins on C, E or G.',
        { phrase: [n(0), n(1), n(2, 2), n(1, 2), n(0, 2)], spec: { beats: 4, bars: 2, clef: 'treble', low: 0, high: 4 }, label: 'Play the melody', caption: 'Up two steps from C to E, then back down by step to C.' },
        'To sing from the staff, look the phrase over before you make a sound. Where does it start? Where does it go up and where down? Which notes are long? Then play the starting pitch, hum it until your voice matches, and sing in time. You can sing letter names, the numbers 1 to 5 counted up from C, the syllables do re mi fa sol, or simply “la.” Any octave that is comfortable for your voice is fine.'
      ]
    },
    {
      title: 'The five notes on a keyboard',
      practice: 'keyboard',
      blocks: [
        'On a keyboard, moving to the right goes higher. The black keys come in groups of two and three, and those groups are how you find your place. <b>C is the white key just to the left of any group of two black keys.</b> Middle C is the C nearest the middle of a piano.',
        'The white keys follow the alphabet to the right: C, D, E, F, G, A, B, then C again.',
        { keyboard: { low: -7, high: 6, hands: [rightHand] }, caption: 'Select a white key to hear it. The numbers are right-hand fingers.' },
        'Fingers are numbered from the thumb outward: the thumb is 1 and the little finger is 5. Put your right thumb on middle C and let the next four fingers rest on D, E, F and G, one finger to a key. This is the <b>C position</b>. Every note in this unit is now under a finger, so you can keep your eyes on the page and not on your hand.',
        'Keep the fingers curved and close to the keys, and hold each note for its full value before the next finger plays.'
      ]
    },
    {
      title: 'Using the practice tabs',
      blocks: [
        'Each tab works on the same material from a different direction. A good order for a first session is the one below.',
        { ordered: true, list: [
          '<b>Read and place notes.</b> Name a note you are shown, then put a named note on the staff. Aim to answer without counting up from C every time.',
          '<b>Rhythmic dictation.</b> You hear a rhythm on one pitch and write its note values. Count with the count-in and keep counting.',
          '<b>Functional keyboard.</b> Play a written phrase in the C position. You need a piano or a keyboard for this tab.',
          '<b>Sight singing.</b> Sing a written phrase after hearing only its first note.',
          '<b>Melodic dictation.</b> You hear a melody and write it down. Work in passes: first the rhythm, then whether each note moves up, moves down or repeats. The Tonic button plays C whenever you need to check where home is.'
        ] },
        'You can listen as many times as you like before you answer. Only your first check of each exercise counts toward the Progress tab, so listen first and answer when you are ready.',
        'Singing and playing can be recorded and checked from a microphone, and playing also from a MIDI keyboard. Recording is optional and no audio leaves your device.'
      ]
    },
    {
      title: 'Check yourself',
      blocks: [
        { questions: [
          ['How many beats does a dotted half note last?', 'Three. The half note is two beats and the dot adds half of that, one more.'],
          ['Which single note fills a whole measure of 3/4? Of 4/4?', 'A dotted half note fills 3/4. A whole note fills 4/4.'],
          ['Which note is on the bottom line of the treble staff?', 'E. Middle C is on the ledger line below the staff, D is in the space under the bottom line, and E is on the line.'],
          ['You are on F and the melody moves down one step. Where are you, and is it a line or a space?', 'E, on the bottom line. A step from a space always lands on a line.'],
          ['How do you find C on a keyboard without counting from the end?', 'Find a group of two black keys. C is the white key just to its left.'],
          ['You hear four clicks before a rhythm starts. What is the time signature?', '4/4. The count-in is one measure long.']
        ] }
      ]
    }
  ]
}

const second = {
  title: 'Two clefs, silence and longer phrases',
  minutes: 12,
  intro: 'Unit 1.1 used five notes on one staff. This unit finishes the C major scale, adds the staff for lower notes, and brings in silence as part of the rhythm. The phrases grow from two measures to four.',
  goals: [
    'Read the whole C major scale in treble clef, from C4 to C5.',
    'Read bass clef from F2 up to middle C.',
    'Explain how the two staves of the grand staff fit together.',
    'Count 2/4 as well as 3/4 and 4/4.',
    'Read and count quarter and half rests.',
    'Set your left hand in its C position.'
  ],
  sections: [
    {
      title: 'The rest of the scale',
      blocks: [
        'Keep stepping up from G and you reach A in the second space, B on the middle line and C in the third space. That C is C5. It is one <b>octave</b> above middle C: the same letter, eight notes higher counting both ends, and a sound so closely related that the two share a name.',
        { staves: [{ clef: 'treble', pitches: [0, 1, 2, 3, 4, 5, 6, 7] }], labels: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], mark: [0, 4, 7], label: 'Hear the scale', caption: 'The C major scale from C4 to C5. The circled letters are good landmarks.' },
        'These eight notes are the <b>C major scale</b>. Both C’s are the tonic. Melodies in this unit begin on C, E or G and end on one of the two C’s.',
        'From the bottom up, the lines of the treble staff are E, G, B, D and F, and the spaces are F, A, C and E, which spell FACE. Sayings such as “Every Good Boy Does Fine” help at first. Reading gets fast when you stop reciting and instead know a few landmarks by sight, then read by step from the nearest one. Good landmarks here are middle C, the G line that the clef curls around, and C5 in the third space.',
        'Read and place notes now asks for the letter only, without the octave number.'
      ]
    },
    {
      title: 'The bass clef',
      practice: 'staff',
      blocks: [
        'Lower sounds, such as a low voice, a cello or the left hand at the piano, are written in <b>bass clef</b>. Its two dots sit above and below the second line from the top and make that line F. This is F3, the F below middle C.',
        'The staff looks the same but the letters are in different places, so treble habits do not carry over. From the bottom up, the bass lines are G, B, D, F and A, and the spaces are A, C, E and G.',
        { staves: [{ clef: 'bass', pitches: [-11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0] }], labels: ['F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], mark: [-7, -4, 0], label: 'Hear these notes', caption: 'Bass clef from F2 to middle C. The circled landmarks are C3 in the second space, F3 on the line between the dots, and middle C above the staff.' },
        'Middle C appears here too, on one ledger line above the staff. Learn three landmarks: C3 in the second space, F3 on the clef’s line and middle C on its ledger line. Every other note is a step or two from one of them.'
      ]
    },
    {
      title: 'The grand staff',
      blocks: [
        'Keyboard music joins a treble staff and a bass staff with a brace. Together they are the <b>grand staff</b>. As a rule the right hand reads the upper staff and the left hand reads the lower one.',
        { staves: [{ clef: 'treble', pitches: [null, null, null, null, 0, 1, 2, 3, 4] }, { clef: 'bass', pitches: [-4, -3, -2, -1, 0, null, null, null, null] }], labels: ['F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], mark: [0], label: 'Hear the notes', caption: 'One line of notes climbing through middle C. The two notes above the circled C are the same pitch and the same key.' },
        'Middle C is where the staves meet. Written on a ledger line above the bass staff or below the treble staff, it is one and the same note. The notes of the bass staff run up to it and the notes of the treble staff continue from it.',
        'For now the exercises use one staff at a time. Reading both at once comes later.'
      ]
    },
    {
      title: 'A third meter: 2/4',
      blocks: [
        'In 2/4 there are two quarter-note beats in a measure: <b>one</b> two, <b>one</b> two, like the left and right of a march. A half note fills the measure. Dotted half notes and whole notes are too long to fit.',
        { phrase: onC([1, 1, 2, 1, 1, 2]), spec: { beats: 2, bars: 4, clef: 'treble', low: 0, high: 0 }, label: 'Play in 2/4' },
        'An exercise in this unit may be in 2/4, 3/4 or 4/4. Read the time signature before anything else. When you are listening and not reading, count the clicks of the count-in: two, three or four.'
      ]
    },
    {
      title: 'Rests',
      practice: 'rhythm',
      blocks: [
        'Silence has a length too. Every note value has a <b>rest</b> that lasts the same number of beats.',
        { values: [1, 2, 4], rests: true },
        'The half rest and the whole rest are the same small block. The half rest sits on top of the middle line. The whole rest hangs under the line above it. The phrases in this unit use quarter and half rests.',
        'The beat does not stop for a rest, so keep counting straight through it. In the example the lighter numbers under a rest are beats to count in silence.',
        { phrase: [n(2), n(3), n(4, 2), n(5), rest(1), n(4, 2), n(3), n(2), n(1), rest(1), n(0, 4)], spec: { beats: 4, bars: 4, clef: 'treble', low: 0, high: 7 }, label: 'Play the melody' },
        'When you sing or play, a rest means the sound stops on time. Holding a note through the rest that follows it is a rhythm mistake, just as cutting a note short is. In dictation, listen for where the sound stops, not only for where notes begin, and enter the silence with the Rest button.'
      ]
    },
    {
      title: 'Four-measure phrases',
      practice: 'dictate',
      blocks: [
        'The phrases are now four measures long, about the length of one line of a song. That is too much to hold in your head one note at a time, so work with larger pieces.',
        { list: [
          '<b>Find the shape first.</b> Does the line rise to a high point and come back, or fall and return? Where is the highest note?',
          '<b>Use what is fixed.</b> Every phrase moves by step or repeats a note, begins on C, E or G, and ends on a C that fills the last measure.',
          '<b>Work in halves.</b> In dictation, settle measures 1 and 2 before you worry about 3 and 4. Write the rhythm first if the pitches will not stay in your memory.',
          '<b>Look ahead.</b> When you sing or play, keep your eyes a beat ahead of the sound, and use each long note to read what comes next.'
        ] },
        'The melodies now cover a whole octave. When you sing, choose a starting octave that leaves room for the highest and lowest notes of the phrase. Any octave is accepted.'
      ]
    },
    {
      title: 'The left hand',
      practice: 'keyboard',
      blocks: [
        'Finger numbers mirror each other: the thumb is 1 on both hands. In the left-hand <b>C position</b> the little finger, 5, takes the C below middle C, which is C3. Fingers 4, 3 and 2 take D, E and F, and the thumb takes G.',
        { keyboard: { low: -7, high: 6, hands: [leftHand, rightHand] }, caption: 'Both C positions. The keyboard exercises in this unit are for the left hand, reading bass clef.' },
        'Find C3 the same way you found middle C: it is the next white key to the left of a group of two black keys, one octave down. As the notes on the staff go up, the left hand moves toward the thumb.'
      ]
    },
    {
      title: 'Check yourself',
      blocks: [
        { questions: [
          ['Which note is on the middle line of the treble staff? Of the bass staff?', 'B in treble clef and D in bass clef. The same line has a different letter in each clef.'],
          ['The two dots of the bass clef sit on either side of which note?', 'F, the F below middle C (F3), on the second line from the top.'],
          ['Where is middle C written in bass clef?', 'On the first ledger line above the staff.'],
          ['What is the longest single note that fits in a measure of 2/4?', 'A half note, two beats.'],
          ['How do you tell a half rest from a whole rest?', 'The half rest sits on top of the middle line and lasts two beats. The whole rest hangs below the line above it and lasts four.'],
          ['In the left-hand C position, which finger plays E?', 'Finger 3, the middle finger. The little finger, 5, is on C and the thumb, 1, is on G.']
        ] }
      ]
    }
  ]
}

export const lessons = { '1.1': first, '1.2': second }
