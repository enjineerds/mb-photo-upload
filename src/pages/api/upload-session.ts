import type { APIRoute } from 'astro';
import { drive, errorResponse } from '../../lib/drive-instance';

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const body = (await request.json()) as { name?: string; type?: string; size?: number };
    const uploadUrl = await drive.startUpload(
      { name: String(body.name ?? ''), mimeType: String(body.type ?? ''), size: Number(body.size) },
      request.headers.get('Origin') ?? url.origin,
    );
    return Response.json({ uploadUrl });
  } catch (err) {
    return errorResponse(err);
  }
};
