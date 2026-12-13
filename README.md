# Wedding photo upload

Guests open one link, pick photos, and the photos land in a Google Drive folder. A second page shows everyone's photos.

- `/` uploads. The browser asks the server for a Drive upload session, then sends the file straight to Google, so server body limits never apply.
- `/gallery` lists the folder, shows thumbnails, a full-screen viewer, and a download link for the original.
- The Drive folder stays private. Photos reach guests only through this site's `/api/photos/*` routes.

## Setup

1. In Google Cloud Console, enable the **Google Drive API**.
2. Create an **OAuth client ID** of type **Desktop app**.
3. On the OAuth consent screen, set publishing status to **In production**. In "Testing" status Google expires the refresh token after 7 days. The `drive.file` scope is non-sensitive, so no verification is needed.
4. Run `GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... npm run setup:google`. Sign in as the account that should own the photos. It creates a "Wedding Photos" folder and prints the `.env` values.
5. Copy `.env.example` to `.env` and paste the values in.

The app only requests the `drive.file` scope, so it can only see files it created itself.

## Run

```
npm install
npm run dev          # local
npm run build && npm start   # production, Node server on PORT (default 4321)
npm test
```

Set the same env vars on the host. Any Node host works. Print the site URL as a QR code for the tables.

## Limits

- Images only, `MAX_UPLOAD_MB` per file (default 50).
- Anyone with the link can upload and view. There is no passcode.
