// Cloudflare Worker that reads a public LeetCode profile for the app.
// LeetCode has no official API and blocks calls from browsers, so this
// worker calls its public GraphQL endpoint and returns only a few numbers.
// It may break if LeetCode changes that endpoint.
//
// Deploy (free plan is enough):
//   npm create cloudflare@latest leetcode-proxy   (choose "Hello World" Worker)
//   replace src/index.js with this file, then: npx wrangler deploy
// Put the worker URL in js/config.js as LEETCODE_PROXY_URL.
//
// GET /profile/<username> ->
//   { solved, easy, medium, hard, contestRating, recent: [{ slug, title, timestamp }] }

const ALLOWED_ORIGINS = ['*']; // replace with your GitHub Pages origin, e.g. 'https://theemubin.github.io'

const QUERY = `query p($u: String!) {
  matchedUser(username: $u) { submitStatsGlobal { acSubmissionNum { difficulty count } } }
  userContestRanking(username: $u) { rating }
  recentAcSubmissionList(username: $u, limit: 20) { titleSlug title timestamp }
}`;

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const allow = ALLOWED_ORIGINS.includes('*') ? '*' : (ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]);
    const cors = { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Methods': 'GET', 'Content-Type': 'application/json' };
    const m = new URL(request.url).pathname.match(/^\/profile\/([\w-]{1,40})$/);
    if (!m) return new Response(JSON.stringify({ error: 'use /profile/<username>' }), { status: 404, headers: cors });

    const res = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
      body: JSON.stringify({ query: QUERY, variables: { u: m[1] } }),
      cf: { cacheTtl: 900 },
    });
    const { data } = await res.json();
    if (!data?.matchedUser) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: cors });
    const counts = Object.fromEntries(data.matchedUser.submitStatsGlobal.acSubmissionNum.map(x => [x.difficulty.toLowerCase(), x.count]));
    const body = {
      solved: counts.all || 0, easy: counts.easy || 0, medium: counts.medium || 0, hard: counts.hard || 0,
      contestRating: data.userContestRanking?.rating || 0,
      recent: (data.recentAcSubmissionList || []).map(s => ({ slug: s.titleSlug, title: s.title, timestamp: Number(s.timestamp) })),
    };
    return new Response(JSON.stringify(body), { headers: { ...cors, 'Cache-Control': 'max-age=900' } });
  },
};
