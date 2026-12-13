import type { APIRoute } from 'astro';
import { drive, errorResponse } from '../../../../lib/drive-instance';

const ALLOWED_SIZES = new Set([400, 1600]);

export const GET: APIRoute = async ({ params, url }) => {
  try {
    const size = Number(url.searchParams.get('s') ?? 400);
    if (!ALLOWED_SIZES.has(size)) return Response.json({ error: 'Bad size.' }, { status: 400 });
    const upstream = await drive.thumbnail(params.id!, size);
    return new Response(upstream.body, {
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') ?? 'image/jpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
};
