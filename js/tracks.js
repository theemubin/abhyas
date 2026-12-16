// The three sections and their stages. Aptitude has four levels. Both DSA
// sections follow NavGurukul's 45-day DSA Roadmap, one stage per phase, with
// Phase 6 (Linked Lists & Recursion) added to fill the roadmap's Day 30–34 gap.

export const TRACKS = { aptitude: 'Aptitude', dsa: 'DSA Concepts', code: 'DSA Coding' };

export const TRACK_BLURB = {
  aptitude: 'Quant, reasoning and verbal, CAT, CSAT and placement style',
  dsa: 'The DSA roadmap as quick multiple choice: concepts, reading code, Big-O',
  code: 'The DSA roadmap in code: write functions and check them against test cases',
};

const APTITUDE = {
  1: { name: 'Foundation' }, 2: { name: 'Intermediate' }, 3: { name: 'Advanced' }, 4: { name: 'Expert' },
};

export const DSA_PHASES = {
  1: { name: 'Programming Fundamentals', days: 'Days 1–6' },
  2: { name: 'Loops & Logic Building', days: 'Days 7–13' },
  3: { name: 'Arrays & Searching', days: 'Days 14–20' },
  4: { name: 'Algorithms & Complexity', days: 'Days 21–24' },
  5: { name: 'Sorting', days: 'Days 25–29' },
  6: { name: 'Linked Lists & Recursion', days: 'Days 30–34' },
  7: { name: 'Stack', days: 'Days 35–39' },
  8: { name: 'Queue', days: 'Days 40–42' },
  9: { name: 'Debugging & Error Handling', days: 'Day 43' },
  10: { name: 'Placement Preparation', days: 'Days 44–45' },
};

const stagesOf = track => (track === 'aptitude' ? APTITUDE : DSA_PHASES);

export const levelNums = track => Object.keys(stagesOf(track)).map(Number);
export const levelName = (track, l) => stagesOf(track)[l]?.name || `Level ${l}`;
export const levelDays = (track, l) => stagesOf(track)[l]?.days || '';
export const levelWord = track => (track === 'aptitude' ? 'Level' : 'Phase');
// "Level 2 · Intermediate" or "Phase 3 · Arrays & Searching"
export const levelLabel = (track, l) => `${levelWord(track)} ${l} · ${levelName(track, l)}`;

// A starting level from Codeforces or LeetCode (1–4) mapped to a DSA phase.
export const PHASE_FOR_SKILL = { 1: 1, 2: 3, 3: 5, 4: 7 };
