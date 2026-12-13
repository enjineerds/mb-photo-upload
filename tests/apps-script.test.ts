import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

interface Created { name: string; type: string; bytes: number[] }

function load(opts: { existingFiles?: { id: string; name: string }[]; brokenCache?: boolean } = {}) {
  let searches = 0;
  const cacheStore: Record<string, string> = {};
  const created: Created[] = [];
  const props: Record<string, string> = {};
  const files = opts.existingFiles ?? [];
  const iterator = (list: typeof files, from = 0) => {
    let i = from;
    return {
      hasNext: () => i < list.length,
      next: () => { const file = list[i++]; return { getId: () => file.id, getName: () => file.name }; },
      getContinuationToken: () => `tok:${i}`,
    };
  };
  const folder = {
    createFile: (b: { name: string; type: string; bytes: number[] }) => {
      created.push(b);
      return { getId: () => 'new-id' };
    },
    searchFiles: () => { searches++; return iterator(files); },
    setSharing: () => {},
    getId: () => 'FOLDER',
    getUrl: () => 'url',
  };
  const ctx = {
    console,
    JSON,
    Math,
    String,
    Logger: { log: () => {} },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (t: string) => ({ setMimeType: () => ({ text: t }) }),
    },
    Utilities: {
      base64Decode: (s: string) => [...Buffer.from(s, 'base64')],
      newBlob: (bytes: number[], type: string, name: string) => ({ bytes, type, name }),
      DigestAlgorithm: { MD5: 'MD5' },
      computeDigest: (_alg: string, text: string) => [...Buffer.from(text)],
      base64EncodeWebSafe: (bytes: number[]) => Buffer.from(bytes).toString('base64url'),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cacheStore[k] ?? null,
        put: (k: string, v: string) => { if (opts.brokenCache) throw new Error('cache down'); cacheStore[k] = v; },
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => props[k] ?? null,
        setProperty: (k: string, v: string) => { props[k] = v; },
        deleteProperty: (k: string) => { delete props[k]; },
      }),
    },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: 1 },
      Permission: { VIEW: 1 },
      createFolder: () => folder,
      getFolderById: () => folder,
      continueFileIterator: (t: string) => iterator(files, Number(t.split(':')[1])),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync('apps-script/Code.gs', 'utf8'), ctx);
  const run = (fn: string, arg: unknown) => {
    const out = vm.runInContext(`${fn}(${JSON.stringify(arg)})`, ctx) as { text?: string } | undefined;
    return out?.text ? JSON.parse(out.text) : undefined;
  };
  return { run, created, props, searches: () => searches };
}

const post = (body: unknown) => ({ postData: { contents: JSON.stringify(body) } });
const b64 = (s: string) => Buffer.from(s).toString('base64');

describe('doPost', () => {
  it('saves an image to the folder and creates the folder once', () => {
    const { run, created, props } = load();
    expect(run('doPost', post({ name: 'a.jpg', type: 'image/jpeg', data: b64('hello') }))).toEqual({ id: 'new-id' });
    expect(created).toEqual([{ name: 'a.jpg', type: 'image/jpeg', bytes: [...Buffer.from('hello')] }]);
    expect(props.FOLDER_ID).toBe('FOLDER');
  });
  it('rejects non images', () => {
    const { run, created } = load();
    expect(run('doPost', post({ name: 'a.pdf', type: 'application/pdf', data: b64('x') }))).toEqual({ error: 'Only images can be uploaded.' });
    expect(created).toHaveLength(0);
  });
  it('rejects oversized files', () => {
    const { run, created } = load();
    const big = 'A'.repeat(30 * 1024 * 1024);
    expect(run('doPost', post({ name: 'a.jpg', type: 'image/jpeg', data: big }))).toEqual({ error: 'File is over 20 MB.' });
    expect(created).toHaveLength(0);
  });
  it('returns a safe error on garbage input', () => {
    const { run } = load();
    expect(run('doPost', { postData: { contents: 'not json' } })).toEqual({ error: 'Upload failed.' });
  });
});

describe('resetFolder', () => {
  it('forgets the saved folder id so setup creates a fresh one', () => {
    const { run, props } = load();
    run('doPost', post({ name: 'a.jpg', type: 'image/jpeg', data: b64('x') }));
    expect(props.FOLDER_ID).toBe('FOLDER');
    run('resetFolder', undefined);
    expect(props.FOLDER_ID).toBeUndefined();
  });
});

describe('doGet', () => {
  const many = Array.from({ length: 250 }, (_, i) => ({ id: `id${i}`, name: `p${i}.jpg` }));
  it('pages through the folder with continuation tokens and sends only ids', () => {
    const { run } = load({ existingFiles: many });
    const first = run('doGet', { parameter: {} });
    expect(first.photos).toHaveLength(100);
    expect(first.photos[0]).toEqual({ id: 'id0' });
    expect(first.nextToken).toBe('tok:100');
    const second = run('doGet', { parameter: { token: first.nextToken } });
    expect(second.photos.map((p: { id: string }) => p.id)).toEqual(many.slice(100, 200).map((p) => p.id));
    const third = run('doGet', { parameter: { token: second.nextToken } });
    expect(third.photos).toHaveLength(50);
    expect(third.nextToken).toBeNull();
  });
  it('serves repeat requests from the cache so many guests share one Drive query', () => {
    const { run, searches } = load({ existingFiles: many });
    const a = run('doGet', { parameter: {} });
    const b = run('doGet', { parameter: {} });
    expect(b).toEqual(a);
    expect(searches()).toBe(1);
  });
  it('still answers when the cache is unavailable', () => {
    const { run } = load({ existingFiles: many, brokenCache: true });
    expect(run('doGet', { parameter: {} }).photos).toHaveLength(100);
  });
});
