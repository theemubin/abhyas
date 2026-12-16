// Reads a learner's level from outside coding sites. Used only to set a
// starting level; nothing is sent anywhere except the lookup itself.

import { LEETCODE_PROXY_URL } from './config.js';
import { levelFromCodeforces, levelFromLeetCode } from './engine.js';

// Codeforces has an official public API: https://codeforces.com/apiHelp
export async function codeforcesLevel(handle) {
  const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
  const data = await res.json();
  if (data.status !== 'OK') throw new Error(data.comment || 'Codeforces could not find that handle.');
  const user = data.result[0];
  return { level: levelFromCodeforces(user.rating), detail: user.rating ? `rating ${user.rating} (${user.rank})` : 'no rating yet' };
}

export const leetcodeAvailable = () => !!LEETCODE_PROXY_URL;

export async function leetcodeProfile(username) {
  if (!LEETCODE_PROXY_URL) throw new Error('LeetCode lookup is not set up yet.');
  const res = await fetch(`${LEETCODE_PROXY_URL.replace(/\/$/, '')}/profile/${encodeURIComponent(username)}`);
  if (!res.ok) throw new Error('LeetCode could not find that username.');
  return res.json(); // { solved, easy, medium, hard, contestRating, recent: [{slug, title, timestamp}] }
}

export async function leetcodeLevel(username) {
  const p = await leetcodeProfile(username);
  const bits = [`${p.solved} solved`];
  if (p.contestRating) bits.push(`contest rating ${Math.round(p.contestRating)}`);
  return { level: levelFromLeetCode(p), detail: bits.join(', ') };
}
