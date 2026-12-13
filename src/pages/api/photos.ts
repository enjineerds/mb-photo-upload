import type { APIRoute } from 'astro';
import { drive, errorResponse } from '../../lib/drive-instance';

export const GET: APIRoute = async ({ url }) => {
  try {
    const page = await drive.listPhotos(url.searchParams.get('pageToken') ?? undefined);
    return Response.json(page, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
};
