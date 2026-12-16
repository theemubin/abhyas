// Eye radii and signed bend, brow lift/angle/arch, cheek radius and opacity.
// MouthShape parameters use the same units as the Flutter speech painter.
const moods = [
  {
    id: 'caring', name: 'Caring', line: 'That sounds hard. I’m here.',
    when: 'A learner shares something sad. Never for a missed lesson.',
    motion: 'Leans in gently and holds still.', timing: '1.8 s once',
    ears: [-15, 65], tilt: -7,
    eyes: [22, 24], brows: [[1, -21, 5], [1, 21, 5]], cheeks: 14,
    mouth: { width: .65, smile: .36 },
  },
  {
    id: 'thinking', name: 'Thinking', line: 'Hmm, let me think.',
    when: 'While Ella prepares a reply',
    motion: 'Looks up and tips one ear.', timing: '3.2 s loop',
    ears: [5, 64], tilt: 8, gaze: [-10, -11],
    left: [23, 25], right: [18, 19],
    brows: [[11, -10, 10], [5, 2, 7]], cheeks: 0,
    mouth: { width: .57, smile: .24, skew: -.4 },
  },
  {
    id: 'listening', name: 'Listening', line: 'All ears.',
    when: 'While the learner is speaking',
    motion: 'Perks both ears and nods softly.', timing: '3.6 s loop',
    ears: [-4, 24], tilt: 1,
    eyes: [24, 27], brows: [[4, 2, 4], [4, -2, 4]], cheeks: 0,
    mouth: { width: .7, smile: .55 },
  },
  {
    id: 'happy', name: 'Happy', line: 'A warm everyday hello.',
    when: 'Ella’s default expression',
    motion: 'Floats up and down gently.', timing: '2.8 s loop',
    tilt: 3, ears: [7, 38], cheeks: 13, mouth: { smile: .91 },
  },
  {
    id: 'you-can-do-it', name: 'You can do it', line: 'Try once more, you’re close.',
    when: 'Before a second try',
    motion: 'Winks once with a small nod.', timing: '1.2 s once',
    ears: [-7, 44], tilt: -7, left: [23, 5, 13], right: [22, 24],
    cheeks: 15, mouth: { width: 1.12, smile: 1.03, skew: -.1 },
  },
  {
    id: 'excited', name: 'Excited', line: 'You did it!',
    when: 'After crossing an island or moving up a league',
    motion: 'Springs high and rebounds once.', timing: '1.6 s once',
    ears: [-3, 32], tilt: 6, hop: 27,
    eyes: [24, 27], gaze: [0, -5], brows: [[11, 2, 12], [11, -2, 12]], cheeks: 17,
    mouth: { width: 1.34, height: .94, smile: .62, teeth: .22, tongue: .35, expressionContour: 1 },
  },
]

if (typeof module !== 'undefined') module.exports = { moods }
