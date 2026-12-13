import { describe, expect, it, vi } from 'vitest';
import { createDrive, DriveError, validateUpload } from '../src/lib/drive';

const config = {
  clientId: 'id',
  clientSecret: 'secret',
  refreshToken: 'refresh',
  folderId: 'FOLDER',
  maxUploadBytes: 10 * 1024 * 1024,
};

function fakeFetch(routes: Record<string, (url: string, init?: RequestInit) => Response>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    if (!key) throw new Error(`unexpected fetch ${url}`);
    return routes[key](url, init);
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const token = () => Response.json({ access_token: 'T', expires_in: 3600 });

describe('validateUpload', () => {
  it('accepts images under the limit', () => {
    expect(validateUpload({ name: 'a.jpg', mimeType: 'image/jpeg', size: 100 }, 1000)).toBeNull();
    expect(validateUpload({ name: 'a.heic', mimeType: 'image/heic', size: 100 }, 1000)).toBeNull();
  });
  it('rejects non images, empty and oversized files', () => {
    expect(validateUpload({ name: 'a.pdf', mimeType: 'application/pdf', size: 1 }, 1000)).toMatch(/images/);
    expect(validateUpload({ name: 'a.jpg', mimeType: 'image/jpeg', size: 0 }, 1000)).toMatch(/Empty/);
    expect(validateUpload({ name: 'a.jpg', mimeType: 'image/jpeg', size: 1001 }, 1000)).toMatch(/over/);
    expect(validateUpload({ name: '', mimeType: 'image/jpeg', size: 1 }, 1000)).toMatch(/name/);
  });
});

describe('listPhotos', () => {
  it('queries the folder, maps files, caches the access token', async () => {
    const f = fakeFetch({
      'https://oauth2.googleapis.com/token': token,
      'https://www.googleapis.com/drive/v3/files': () =>
        Response.json({
          nextPageToken: 'N',
          files: [{ id: '1', name: 'a.jpg', createdTime: 't', imageMediaMetadata: { width: 4, height: 3 } }, { id: '2', name: 'b.jpg', createdTime: 't' }],
        }),
    });
    const drive = createDrive(config, f);
    const page = await drive.listPhotos();
    await drive.listPhotos('N');
    expect(page.nextPageToken).toBe('N');
    expect(page.photos).toEqual([
      { id: '1', name: 'a.jpg', createdTime: 't', width: 4, height: 3 },
      { id: '2', name: 'b.jpg', createdTime: 't', width: null, height: null },
    ]);
    const calls = f.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(calls.filter((u: string) => u.includes('oauth2')).length).toBe(1);
    expect(new URL(calls[1]).searchParams.get('q')).toContain("'FOLDER' in parents");
    expect(calls[2]).toContain('pageToken=N');
  });
});

describe('startUpload', () => {
  it('creates a resumable session in the folder and returns its URL', async () => {
    const f = fakeFetch({
      'https://oauth2.googleapis.com/token': token,
      'https://www.googleapis.com/upload/drive/v3/files': () =>
        new Response('{}', { headers: { Location: 'https://upload.example/session' } }),
    });
    const url = await createDrive(config, f).startUpload(
      { name: 'a.jpg', mimeType: 'image/jpeg', size: 5 },
      'https://wedding.example',
    );
    expect(url).toBe('https://upload.example/session');
    const init = f.mock.calls[1][1] as RequestInit;
    expect(JSON.parse(init.body as string)).toEqual({ name: 'a.jpg', parents: ['FOLDER'] });
    const headers = new Headers(init.headers);
    expect(headers.get('Origin')).toBe('https://wedding.example');
    expect(headers.get('Authorization')).toBe('Bearer T');
  });
  it('rejects invalid uploads before touching Google', async () => {
    const f = fakeFetch({});
    await expect(
      createDrive(config, f).startUpload({ name: 'a.exe', mimeType: 'application/x-msdownload', size: 5 }, 'o'),
    ).rejects.toMatchObject({ status: 400 });
    expect(f).not.toHaveBeenCalled();
  });
});

describe('photo access', () => {
  const fileMeta = (parents: string[]) => () =>
    Response.json({ name: 'a.jpg', mimeType: 'image/jpeg', parents, thumbnailLink: 'https://lh3.example/x=s220' });

  it('resizes the thumbnail link', async () => {
    const f = fakeFetch({
      'https://oauth2.googleapis.com/token': token,
      'https://www.googleapis.com/drive/v3/files/abc': fileMeta(['FOLDER']),
      'https://lh3.example/': () => new Response('img'),
    });
    await createDrive(config, f).thumbnail('abc', 1600);
    expect(String(f.mock.calls[2][0])).toBe('https://lh3.example/x=s1600');
  });
  it('refuses files outside the wedding folder', async () => {
    const f = fakeFetch({
      'https://oauth2.googleapis.com/token': token,
      'https://www.googleapis.com/drive/v3/files/abc': fileMeta(['OTHER']),
    });
    const drive = createDrive(config, f);
    await expect(drive.thumbnail('abc', 400)).rejects.toBeInstanceOf(DriveError);
    await expect(drive.original('abc')).rejects.toMatchObject({ status: 404 });
  });
});
