# Печењара — Secret Santa Brainrot Web App

Ultra-minimal static mobile web app for a QR code on a Secret Santa gift.

## What it does

- Displays six transparent turnaround images as an interactive 2-axis turntable.
- Swipe left/right to cycle continuously through front → right → back → left.
- Swipe down for the top view and up for the bottom view; the viewer springs back to the current horizontal angle when released.
- Plays a random MP3 when the brainrot button is pressed.
- Avoids immediate back-to-back repeats when there are 2+ clips.
- Stops the current sound immediately when the button is pressed again.
- Adds a subtle pulse/bounce to the figure while audio is playing.
- No framework, backend, database, login, or paid API.

## Repo structure

```text
pecenjara-web/
├── index.html
├── styles.css
├── app.js
├── .nojekyll
├── README.md
├── assets/
│   ├── front.png
│   ├── right.png
│   ├── back.png
│   ├── left.png
│   ├── top.png
│   └── bottom.png
└── audio/
    └── manifest.json
```

## Local preview

Do not open `index.html` by double-clicking it, because browsers may block `fetch()` for the audio manifest on `file://` URLs.

From the project folder, run one of these:

### Python

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

### VS Code

You can also use the Live Server extension and open the project root.

## Add / replace MP3 clips later

1. Put your `.mp3` files into `audio/`.
2. Add the exact filenames to `audio/manifest.json`.

Example:

```json
[
  "clip-01.mp3",
  "clip-02.mp3",
  "pecenjara.mp3"
]
```

That is all. You do not need to edit `app.js`.

The app fetches the manifest with cache disabled and adds a per-page-load version query to MP3 URLs. This helps avoid stale mobile-browser audio after you replace files. For the cleanest updates, prefer unique filenames when replacing a clip (for example `clip-07-v2.mp3`).

## GitHub Pages deploy

This project uses only static files, so no build step is required.

1. Create a new public GitHub repository, for example `pecenjara`.
2. Upload/push every file from this project to the repository root.
3. Open **Repository → Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Select branch **main** and folder **/(root)**, then save.
6. GitHub will publish the site at a URL similar to:

```text
https://YOUR-USERNAME.github.io/pecenjara/
```

If you use a repository named exactly `YOUR-USERNAME.github.io`, GitHub Pages can publish at the account root instead.

### Important about `pecenjara.pages.dev`

`*.pages.dev` is a Cloudflare Pages address, not a GitHub Pages address. If you specifically want `https://pecenjara.pages.dev`, keep this same GitHub repository as the source but connect it to **Cloudflare Pages** and use `pecenjara` as the Cloudflare Pages project name. The code itself does not need to change.

## Cloudflare Pages option for `pecenjara.pages.dev`

1. Push this project to GitHub.
2. In Cloudflare, open **Workers & Pages** and create/import a Pages project from the GitHub repository.
3. Set the production branch to `main`.
4. This project has no build step. Use the repository root as the static output.
5. Name the Pages project `pecenjara` if that subdomain is available.
6. Cloudflare will give the project a `*.pages.dev` address and automatically redeploy when you push changes to GitHub.

## Mobile QA checklist

### iOS Safari

- QR opens over HTTPS.
- Front image loads without a white rectangle around transparency.
- Horizontal swipe does not scroll the page.
- Drag left/right cycles all four horizontal views in both directions.
- Drag down shows top view; drag up shows bottom view.
- Releasing vertical drag returns to the last horizontal view.
- First button press starts audio only after the tap.
- Rapid repeated taps stop/reset the previous audio and play a new clip.
- No immediate repeat when at least two clips are in the manifest.
- Button remains `ЈОШ ЈЕДАН!` after the first press.
- Figure pulse stops when audio ends.

### Android Chrome

- Repeat every item above.
- Test several fast swipes and rapid button taps.
- Rotate the phone once and confirm layout remains centered.

### QR / caching

- Print the QR only after the final production URL is known.
- Keep that URL permanent after the gift is printed.
- After changing the manifest or MP3s, test once in a private/incognito tab.
- If replacing an MP3 with another file of the same name, a unique new filename is the safest cache-busting method.

## Image notes

The six supplied source images were normalized to transparent PNG files at 1444×2018 px and are preloaded when the page opens so switching angles feels immediate.

Updated audio collection.
