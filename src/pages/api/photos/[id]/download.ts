import type { APIRoute } from 'astro';
import { drive, errorResponse } from '../../../../lib/drive-instance';

export const GET: APIRoute = async ({ params }) => {
  try {
    const { res, name } = await drive.original(params.id!);
    return new Response(res.body, {
      headers: {
        'Content-Type': res.headers.get('Content-Type') ?? 'application/octet-stream',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
};
