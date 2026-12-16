# Setup

The app works with no setup: open `index.html` through any static server. These steps switch on the extras.

## 1. GitHub Pages

The workflow `.github/workflows/pages.yml` runs the tests and publishes the site on every push to `main`.

In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## 2. Firebase (groups, teacher dashboard, admin uploads)

1. Create a project at console.firebase.google.com (the free Spark plan is enough).
2. **Build → Authentication → Get started → Google** and enable it. Under **Settings → Authorized domains**, add your Pages domain (e.g. `theemubin.github.io`).
3. **Build → Firestore Database → Create database** (production mode, region `asia-south1`).
4. Paste `firestore.rules` into **Firestore → Rules** and publish (or `firebase deploy --only firestore:rules`).
5. **Project settings → Your apps → Web app**, copy the config into `js/config.js` as `FIREBASE_CONFIG`. This config is not a secret; the rules protect the data.
6. The teacher dashboard sorts attempts by time. If Firestore asks for an index the first time, follow the link in the browser console.

### Make someone an admin

Sign in once in the app, then in **Firestore → Data** create a collection `admins` with a document whose id is that person's user id (find it in **Authentication → Users**). The document can be empty. They'll see **Admin** on the Groups screen.

## 3. LeetCode lookup (optional)

LeetCode has no official API and blocks browser calls. Deploy `tools/leetcode-proxy-worker.js` as a free Cloudflare Worker (steps at the top of that file), set its allowed origin to your Pages domain, and put its URL in `js/config.js` as `LEETCODE_PROXY_URL`. Codeforces needs nothing; it has an official API.

## 4. Play Store

See `store/play-twa.md`.
