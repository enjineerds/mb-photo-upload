export interface DriveConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  folderId: string;
  maxUploadBytes: number;
}

export interface Photo {
  id: string;
  name: string;
  createdTime: string;
  width: number | null;
  height: number | null;
}

export interface PhotoPage {
  photos: Photo[];
  nextPageToken: string | null;
}

export interface UploadRequest {
  name: string;
  mimeType: string;
  size: number;
}

export class DriveError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const PAGE_SIZE = 60;

export function validateUpload(req: UploadRequest, maxBytes: number): string | null {
  if (!req.name || req.name.length > 255) return 'Bad file name.';
  if (!/^image\/[\w.+-]+$/.test(req.mimeType)) return 'Only images can be uploaded.';
  if (!Number.isFinite(req.size) || req.size <= 0) return 'Empty file.';
  if (req.size > maxBytes) return `File is over ${Math.round(maxBytes / 1024 / 1024)} MB.`;
  return null;
}

export function createDrive(config: DriveConfig, fetchImpl: typeof fetch = fetch) {
  let token: { value: string; expiresAt: number } | null = null;

  async function accessToken(): Promise<string> {
    if (token && token.expiresAt > Date.now() + 60_000) return token.value;
    const res = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: config.refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    if (!res.ok) throw new DriveError('Google refused the refresh token.', 502);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    token = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return token.value;
  }

  async function authed(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${await accessToken()}`);
    return fetchImpl(url, { ...init, headers });
  }

  async function listPhotos(pageToken?: string): Promise<PhotoPage> {
    const params = new URLSearchParams({
      q: `'${config.folderId}' in parents and trashed = false and mimeType contains 'image/'`,
      orderBy: 'createdTime desc',
      pageSize: String(PAGE_SIZE),
      fields: 'nextPageToken, files(id, name, createdTime, imageMediaMetadata(width, height))',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const res = await authed(`${API}/files?${params}`);
    if (!res.ok) throw new DriveError('Could not list photos.', 502);
    const body = (await res.json()) as {
      nextPageToken?: string;
      files: Array<{
        id: string;
        name: string;
        createdTime: string;
        imageMediaMetadata?: { width?: number; height?: number };
      }>;
    };
    return {
      nextPageToken: body.nextPageToken ?? null,
      photos: body.files.map((f) => ({
        id: f.id,
        name: f.name,
        createdTime: f.createdTime,
        width: f.imageMediaMetadata?.width ?? null,
        height: f.imageMediaMetadata?.height ?? null,
      })),
    };
  }

  /** Returns a Google-hosted URL the browser can PUT the file bytes to directly. */
  async function startUpload(req: UploadRequest, origin: string): Promise<string> {
    const invalid = validateUpload(req, config.maxUploadBytes);
    if (invalid) throw new DriveError(invalid, 400);
    const res = await authed(`${UPLOAD}/files?uploadType=resumable&fields=id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': req.mimeType,
        'X-Upload-Content-Length': String(req.size),
        Origin: origin,
      },
      body: JSON.stringify({ name: req.name, parents: [config.folderId] }),
    });
    const location = res.headers.get('Location');
    if (!res.ok || !location) throw new DriveError('Could not start upload.', 502);
    return location;
  }

  async function ownedFile(id: string): Promise<{ thumbnailLink?: string; name: string; mimeType: string }> {
    const res = await authed(`${API}/files/${encodeURIComponent(id)}?fields=name,mimeType,parents,thumbnailLink`);
    if (!res.ok) throw new DriveError('Photo not found.', 404);
    const file = (await res.json()) as { name: string; mimeType: string; parents?: string[]; thumbnailLink?: string };
    if (!file.parents?.includes(config.folderId) || !file.mimeType.startsWith('image/')) {
      throw new DriveError('Photo not found.', 404);
    }
    return file;
  }

  async function thumbnail(id: string, size: number): Promise<Response> {
    const { thumbnailLink } = await ownedFile(id);
    if (!thumbnailLink) throw new DriveError('Thumbnail not ready yet.', 404);
    const res = await fetchImpl(thumbnailLink.replace(/=s\d+$/, `=s${size}`));
    if (!res.ok || !res.body) throw new DriveError('Thumbnail unavailable.', 502);
    return res;
  }

  async function original(id: string): Promise<{ res: Response; name: string }> {
    const { name } = await ownedFile(id);
    const res = await authed(`${API}/files/${encodeURIComponent(id)}?alt=media`);
    if (!res.ok || !res.body) throw new DriveError('Download failed.', 502);
    return { res, name };
  }

  return { listPhotos, startUpload, thumbnail, original };
}

export type Drive = ReturnType<typeof createDrive>;
