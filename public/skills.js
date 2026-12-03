// Unit 1.1: The beat, the staff and five notes. IDs also identify the evidence in history.
// The ID prefix (notation, dictation, singing, keyboard) decides which evidence a skill stores.
// An ID is never reused for different material. The first version of this unit, in 3/4
// with a skip in every phrase, stored its evidence under other IDs that are no longer read.
export const unitOne = {
  staff: {
    id: 'notation.treble-c4-g4.v1', title: 'Read and place notes',
    prerequisites: ['Lesson 1.1'],
    constraints: 'Natural notes from C4 through G4 in treble clef.',
    response: 'Name the displayed note, then place a requested note on the staff.',
    assessment: 'scored', evidence: 'First response for identification and placement separately.'
  },
  rhythm: {
    id: 'dictation.two-measure-rhythm.v1', title: 'Rhythmic dictation',
    prerequisites: ['Lesson 1.1'],
    constraints: 'Two measures of 3/4 or 4/4 on middle C, using quarter, half, dotted-half and whole notes.',
    response: 'Listen and enter the duration of each note.',
    assessment: 'scored', evidence: 'Measures with matching attacks and durations on the first check, and eventual completion.'
  },
  singing: {
    id: 'singing.five-note-steps.v1', title: 'Sight singing',
    prerequisites: ['notation.treble-c4-g4.v1'],
    constraints: 'Two stepwise measures of 3/4 or 4/4 in C major from C4 through G4, ending on C.',
    response: 'Sing from the starting pitch, in any octave. A recorded take is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  },
  melody: {
    id: 'dictation.five-note-steps.v1', title: 'Melodic dictation',
    prerequisites: ['notation.treble-c4-g4.v1', 'dictation.two-measure-rhythm.v1'],
    constraints: 'Two stepwise measures of 3/4 or 4/4 in C major from C4 through G4, ending on C.',
    response: 'Transcribe the pitches and durations of a new phrase.',
    assessment: 'scored', evidence: 'First-check measure counts for pitch and rhythm separately, and eventual completion.'
  },
  keyboard: {
    id: 'keyboard.five-finger-steps.v1', title: 'Functional keyboard',
    prerequisites: ['notation.treble-c4-g4.v1'],
    constraints: 'A two-measure stepwise treble-clef phrase in the right-hand C position, C4 through G4.',
    response: 'Play the written phrase on a physical keyboard. A take recorded by microphone or MIDI is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  }
}

// Unit 1.2: The grand staff, rests and longer phrases.
export const unitTwo = {
  staff: {
    id: 'notation.grand-staff.v1', title: 'Read and place notes',
    prerequisites: ['notation.treble-c4-g4.v1', 'Lesson 1.2'],
    constraints: 'Natural notes from C4 through C5 in treble clef and F2 through C4 in bass clef.',
    response: 'Name the displayed note by letter, then place a requested note on the staff.',
    assessment: 'scored', evidence: 'First response for identification and placement separately.'
  },
  rhythm: {
    id: 'dictation.simple-meter-rhythm.v1', title: 'Rhythmic dictation',
    prerequisites: ['dictation.two-measure-rhythm.v1', 'Lesson 1.2'],
    constraints: 'Four measures of 2/4, 3/4 or 4/4 on middle C, using quarter, half, dotted-half and whole notes with quarter and half rests.',
    response: 'Listen and enter the duration of each note and rest.',
    assessment: 'scored', evidence: 'Measures with matching attacks, silences and durations on the first check, and eventual completion.'
  },
  singing: {
    id: 'singing.stepwise-octave.v1', title: 'Sight singing',
    prerequisites: ['notation.grand-staff.v1', 'singing.five-note-steps.v1'],
    constraints: 'Four stepwise measures in C major from C4 through C5, in 2/4, 3/4 or 4/4, with quarter and half rests.',
    response: 'Sing from the starting pitch, in any octave. A recorded take is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  },
  melody: {
    id: 'dictation.stepwise-octave.v1', title: 'Melodic dictation',
    prerequisites: ['notation.grand-staff.v1', 'dictation.simple-meter-rhythm.v1', 'dictation.five-note-steps.v1'],
    constraints: 'Four stepwise measures in C major from C4 through C5, in 2/4, 3/4 or 4/4, with quarter and half rests.',
    response: 'Transcribe the pitches and durations of a new phrase.',
    assessment: 'scored', evidence: 'First-check measure counts for pitch and rhythm separately, and eventual completion.'
  },
  keyboard: {
    id: 'keyboard.left-hand-position.v1', title: 'Functional keyboard',
    prerequisites: ['notation.grand-staff.v1', 'keyboard.five-finger-steps.v1'],
    constraints: 'A four-measure stepwise bass-clef phrase in the left-hand C position, C3 through G3, with quarter and half rests.',
    response: 'Play the written phrase with the left hand on a physical keyboard. A take recorded by microphone or MIDI is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  }
}

export const allSkills = [unitOne, unitTwo].flatMap(unit => Object.values(unit))
// Rhythm-only skills store no pitch evidence.
export const isRhythmSkill = id => /^dictation\..*-rhythm\.v\d+$/.test(id)
export const isPerformed = id => id.startsWith('singing.') || id.startsWith('keyboard.')
export const isNotation = id => id.startsWith('notation.')

export const selfAssessments = {
  close: 'Matched closely',
  partial: 'Partly matched',
  practicing: 'Still practicing'
}
