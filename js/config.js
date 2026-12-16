// Fill these in to switch on sign-in, teacher groups and admin uploads.
// Without them the app still works fully for a single learner, offline.
// The Firebase web config is not a secret; access is controlled by
// firestore.rules. See docs/SETUP.md.

export const FIREBASE_CONFIG = null;
// Example:
// export const FIREBASE_CONFIG = {
//   apiKey: '...',
//   authDomain: 'abhyas.firebaseapp.com',
//   projectId: 'abhyas',
//   appId: '...',
// };

// LeetCode has no official API and does not allow calls from browsers, so
// the app asks a small proxy (tools/leetcode-proxy-worker.js, a free
// Cloudflare Worker). Leave empty to hide the LeetCode option.
export const LEETCODE_PROXY_URL = '';
