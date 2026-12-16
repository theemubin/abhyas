# Putting the web app on Play (Trusted Web Activity)

The Android app is a thin shell that opens the live web app full-screen, so web and Android always match. Google's tool for this is Bubblewrap.

## Once

1. Publish the site on GitHub Pages and check it installs as an app in Chrome (Lighthouse "Installable").
2. Install Bubblewrap: `npm i -g @bubblewrap/cli`
3. In an empty folder: `bubblewrap init --manifest https://<pages-domain>/<repo>/manifest.webmanifest`
   - Package: `org.navgurukul.abhyas`
   - App name: Abhyas
   - Create a new signing key when asked and keep it in `C:/Users/lenovo/keys/`, never in git.
4. `bubblewrap build` gives `app-release-bundle.aab`.
5. Get the key's SHA-256 fingerprint (`bubblewrap fingerprint` or Play Console → App integrity) and put it in `.well-known/assetlinks.json` in this repo, so the app opens without a browser bar. With Play App Signing, use Play's app-signing key fingerprint.

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": { "namespace": "android_app", "package_name": "org.navgurukul.abhyas",
              "sha256_cert_fingerprints": ["AA:BB:..."] }
}]
```

GitHub Pages serves a project site at `/<repo>/`, but Android looks for `/.well-known/assetlinks.json` at the domain root. Use a custom domain for the site, or put the file in the `<user>.github.io` repo.

6. In Play Console, create the app, fill content rating, target audience (13+; this is not a children's app), Data safety (`store/data-safety.md`) and the privacy policy URL (`privacy.html` on the site). Upload the first bundle by hand to internal testing.

## Each release

Web changes go live on the next push with no Play release. Only rebuild the bundle when the manifest, icons or package details change: bump `appVersionCode` in `twa-manifest.json`, `bubblewrap build`, upload.

Google sign-in uses a popup, which works in a TWA because it runs in Chrome.
