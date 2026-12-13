# Wedding photo upload

Guests open one link, pick photos, and the photos land in a Google Drive folder. A second page shows everyone's photos.

No Google Cloud Console, no API keys. A small Google Apps Script runs as you and writes to your Drive. The Astro site is fully static, so any free static host works.

- `/` uploads. The browser posts each photo to the Apps Script web app, which saves it in a "Wedding Photos" folder.
- `/gallery` lists the folder, shows thumbnails, a full-screen viewer, and a download link for the original.

## Setup

1. Go to https://script.google.com, signed in as the account that should own the photos. Click **New project**.
2. Replace the editor contents with `apps-script/Code.gs` from this repo.
3. Pick the `setup` function in the toolbar and click **Run**. Approve the permissions. If Google warns the app is unverified, click **Advanced**, then **Go to project (unsafe)**. It is your own script. This creates the "Wedding Photos" folder.
4. Click **Deploy**, then **New deployment**, type **Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Deploy and copy the URL ending in `/exec`.
5. `cp .env.example .env` and paste the URL into `PUBLIC_APPS_SCRIPT_URL`.

If you edit `Code.gs` later, use **Deploy > Manage deployments > Edit > New version**. The URL stays the same.

## Run

```
npm install
npm run dev
npm run build        # static site in dist/
npm test
```

Host `dist/` on any static host (Cloudflare Pages, Netlify, GitHub Pages). Set the three `PUBLIC_*` variables at build time.

## Limits and tradeoffs

- Images only, 20 MB each. The cap lives in `Code.gs` (`MAX_BYTES`) and in `PUBLIC_MAX_UPLOAD_MB`. Change both together.
- The folder is shared "anyone with the link can view" so thumbnails load from Drive. Photos are unguessable by URL but not private. Anyone with the site link can upload and view.
- Photos reach Apps Script as base64, so a 5 MB photo sends about 6.7 MB. Apps Script has daily quotas, so a few thousand uploads are fine, but this is not for bulk video.
- Gallery order is whatever Drive returns, not strictly newest first.
- Free Drive space is 15 GB, shared with Gmail and Photos.
