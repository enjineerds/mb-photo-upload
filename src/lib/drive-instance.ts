import {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REFRESH_TOKEN,
  DRIVE_FOLDER_ID,
  MAX_UPLOAD_MB,
} from 'astro:env/server';
import { createDrive, DriveError } from './drive';

export const drive = createDrive({
  clientId: GOOGLE_CLIENT_ID,
  clientSecret: GOOGLE_CLIENT_SECRET,
  refreshToken: GOOGLE_REFRESH_TOKEN,
  folderId: DRIVE_FOLDER_ID,
  maxUploadBytes: MAX_UPLOAD_MB * 1024 * 1024,
});

export function errorResponse(err: unknown): Response {
  const status = err instanceof DriveError ? err.status : 500;
  const message = err instanceof DriveError ? err.message : 'Something went wrong.';
  if (!(err instanceof DriveError)) console.error(err);
  return Response.json({ error: message }, { status });
}
