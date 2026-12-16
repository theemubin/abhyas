// Reference answers for every code question. The tests check that each
// question's test cases agree with a correct solution, so a typo in a
// test case is caught before learners see it. Add one here for each new
// code question.

export default {
  sumArray: nums => nums.reduce((s, x) => s + x, 0),
  reverseString: s => [...s].reverse().join(''),
  isPalindrome: s => { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ''); return t === [...t].reverse().join(''); },
  twoSum: (nums, target) => { const m = new Map(); for (let i = 0; i < nums.length; i++) { if (m.has(target - nums[i])) return [m.get(target - nums[i]), i]; m.set(nums[i], i); } },
  maxSubarray: nums => { let best = nums[0], cur = nums[0]; for (const x of nums.slice(1)) { cur = Math.max(x, cur + x); best = Math.max(best, cur); } return best; },
  validParentheses: s => { const st = [], pair = { ')': '(', ']': '[', '}': '{' }; for (const c of s) { if ('([{'.includes(c)) st.push(c); else if (pair[c]) { if (st.pop() !== pair[c]) return false; } } return st.length === 0; },
  longestUniqueSubstring: s => { const last = new Map(); let left = 0, best = 0; [...s].forEach((c, i) => { if (last.has(c) && last.get(c) >= left) left = last.get(c) + 1; last.set(c, i); best = Math.max(best, i - left + 1); }); return best; },
  numberOfIslands: grid => { const g = grid.map(r => [...r]); let n = 0; const fill = (i, j) => { if (i < 0 || j < 0 || i >= g.length || j >= g[0].length || g[i][j] !== '1') return; g[i][j] = '0'; fill(i + 1, j); fill(i - 1, j); fill(i, j + 1); fill(i, j - 1); }; for (let i = 0; i < g.length; i++) for (let j = 0; j < g[0].length; j++) if (g[i][j] === '1') { n++; fill(i, j); } return n; },
};
