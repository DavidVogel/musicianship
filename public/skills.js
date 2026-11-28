// Unit 1: Pulse, pitch and short phrases. IDs also identify the evidence in history.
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
    response: 'Sing from the starting pitch, then compare with reference playback.',
    assessment: 'self-assessed', evidence: 'Student reports how closely their singing matched the reference.'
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
    response: 'Play the written phrase on a physical keyboard and compare with the reference.',
    assessment: 'self-assessed', evidence: 'Student reports how closely their keyboard playing matched the reference.'
  }
}

export const selfAssessments = {
  close: 'Matched closely',
  partial: 'Partly matched',
  practicing: 'Still practicing'
}
