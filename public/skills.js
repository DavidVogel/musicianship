// Unit 1.1: Pulse, pitch and short phrases. IDs also identify the evidence in history.
// The ID prefix (notation, dictation, singing, keyboard) decides which evidence a skill stores.
// Singing and keyboard were self-assessed before recording was added. Those rows remain in history.
export const unitOne = {
  staff: {
    id: 'notation.treble-c4-g4.v1', title: 'Read and place notes',
    prerequisites: ['Recognize staff lines and spaces'],
    constraints: 'Natural notes from C4 through G4 in treble clef.',
    response: 'Name the displayed note, then place a requested note on the staff.',
    assessment: 'scored', evidence: 'First response for identification and placement separately.'
  },
  rhythm: {
    id: 'dictation.simple-triple-rhythm.v1', title: 'Rhythmic dictation',
    prerequisites: ['Count a steady pulse in three'],
    constraints: 'Two measures of 3/4 on middle C, using quarter, half and dotted-half notes.',
    response: 'Listen and enter the duration of each note.',
    assessment: 'scored', evidence: 'Measures with matching attacks and durations on the first check, and eventual completion.'
  },
  singing: {
    id: 'singing.steps-skips.v1', title: 'Sight singing',
    prerequisites: ['notation.treble-c4-g4.v1', 'Locate tonic'],
    constraints: 'Two measures in C major from C4 through G4, with steps and a skip.',
    response: 'Sing from the starting pitch, in any octave. A recorded take is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  },
  melody: {
    id: 'dictation.steps-skips.v1', title: 'Melodic dictation',
    prerequisites: ['notation.treble-c4-g4.v1', 'dictation.simple-triple-rhythm.v1'],
    constraints: 'Two measures of 3/4 in C major, C4 through G4, with steps and a skip.',
    response: 'Transcribe the pitches and durations of a new phrase.',
    assessment: 'scored', evidence: 'First-check measure counts for pitch and rhythm separately, and eventual completion.'
  },
  keyboard: {
    id: 'keyboard.short-phrase.v1', title: 'Functional keyboard',
    prerequisites: ['notation.treble-c4-g4.v1', 'Locate middle C on a keyboard'],
    constraints: 'A two-measure treble-clef phrase in the C major five-finger position.',
    response: 'Play the written phrase on a physical keyboard. A take recorded by microphone or MIDI is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  }
}

// Unit 1.2: The grand staff and simple meters.
export const unitTwo = {
  staff: {
    id: 'notation.grand-staff.v1', title: 'Read and place notes',
    prerequisites: ['notation.treble-c4-g4.v1'],
    constraints: 'Natural notes from C4 through C5 in treble clef and F2 through C4 in bass clef.',
    response: 'Name the displayed note by letter, then place a requested note on the staff.',
    assessment: 'scored', evidence: 'First response for identification and placement separately.'
  },
  rhythm: {
    id: 'dictation.simple-meter-rhythm.v1', title: 'Rhythmic dictation',
    prerequisites: ['dictation.simple-triple-rhythm.v1'],
    constraints: 'Four measures of 2/4, 3/4 or 4/4 on middle C, using quarter, half, dotted-half and whole notes with quarter and half rests.',
    response: 'Listen and enter the duration of each note and rest.',
    assessment: 'scored', evidence: 'Measures with matching attacks, silences and durations on the first check, and eventual completion.'
  },
  singing: {
    id: 'singing.stepwise-octave.v1', title: 'Sight singing',
    prerequisites: ['notation.grand-staff.v1', 'singing.steps-skips.v1'],
    constraints: 'Four stepwise measures in C major from C4 through C5, in 2/4, 3/4 or 4/4, with quarter and half rests.',
    response: 'Sing from the starting pitch, in any octave. A recorded take is checked against the phrase.',
    assessment: 'scored', evidence: 'Measures with correct pitches and with correct rhythm on the first recorded take, and eventual completion.'
  },
  melody: {
    id: 'dictation.stepwise-octave.v1', title: 'Melodic dictation',
    prerequisites: ['notation.grand-staff.v1', 'dictation.simple-meter-rhythm.v1', 'dictation.steps-skips.v1'],
    constraints: 'Four stepwise measures in C major from C4 through C5, in 2/4, 3/4 or 4/4, with quarter and half rests.',
    response: 'Transcribe the pitches and durations of a new phrase.',
    assessment: 'scored', evidence: 'First-check measure counts for pitch and rhythm separately, and eventual completion.'
  },
  keyboard: {
    id: 'keyboard.left-hand-position.v1', title: 'Functional keyboard',
    prerequisites: ['notation.grand-staff.v1', 'keyboard.short-phrase.v1'],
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
