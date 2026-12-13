// One-time setup. Signs in as the Google account that will own the photos,
// creates the Drive folder, and prints the values for .env.
//
//   GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... npm run setup:google
import http from 'node:http';

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error('Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (OAuth client of type "Desktop app").');
  process.exit(1);
}

const PORT = 53682;
const redirectUri = `http://127.0.0.1:${PORT}`;
const folderName = process.env.FOLDER_NAME ?? 'Wedding Photos';

const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
authUrl.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  scope: 'https://www.googleapis.com/auth/drive.file',
  access_type: 'offline',
  prompt: 'consent',
}).toString();

console.log('Open this URL and approve access:\n\n' + authUrl + '\n');

const code = await new Promise((resolve, reject) => {
  const server = http.createServer((req, res) => {
    const params = new URL(req.url, redirectUri).searchParams;
    res.end(params.get('code') ? 'Done. You can close this tab.' : 'Missing code.');
    server.close();
    params.get('code') ? resolve(params.get('code')) : reject(new Error(params.get('error') ?? 'no code'));
  });
  server.listen(PORT, '127.0.0.1');
});

const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({
    code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code',
  }),
});
const tokens = await tokenRes.json();
if (!tokenRes.ok || !tokens.refresh_token) {
  console.error('Token exchange failed:', tokens);
  process.exit(1);
}

const folderRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
  method: 'POST',
  headers: { Authorization: `Bearer ${tokens.access_token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: folderName, mimeType: 'application/vnd.google-apps.folder' }),
});
const folder = await folderRes.json();
if (!folderRes.ok) {
  console.error('Folder creation failed:', folder);
  process.exit(1);
}

console.log('Add these to .env:\n');
console.log(`GOOGLE_CLIENT_ID=${clientId}`);
console.log(`GOOGLE_CLIENT_SECRET=${clientSecret}`);
console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
console.log(`DRIVE_FOLDER_ID=${folder.id}`);
