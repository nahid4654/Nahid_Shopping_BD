import { NextResponse } from 'next/server';

const ALLOWED_IMAGE_MIME = ['image/webp', 'image/jpeg', 'image/png'];
const ALLOWED_VIDEO_MIME = ['video/mp4'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;  // 2 MB
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const mimeType = String(body.mimeType || '').toLowerCase();
  const sizeBytes = Number(body.sizeBytes || 0);

  if (ALLOWED_IMAGE_MIME.includes(mimeType)) {
    if (sizeBytes <= 0 || sizeBytes > MAX_IMAGE_BYTES) {
      return NextResponse.json({ ok: false, error: 'Image must be <= 2 MB (WebP/JPEG/PNG)' }, { status: 400 });
    }
    return NextResponse.json({ ok: true, kind: 'image', storage: 'Cloudflare R2 / S3' });
  }
  if (ALLOWED_VIDEO_MIME.includes(mimeType)) {
    if (sizeBytes <= 0 || sizeBytes > MAX_VIDEO_BYTES) {
      return NextResponse.json({ ok: false, error: 'Video must be <= 15 MB (MP4)' }, { status: 400 });
    }
    return NextResponse.json({ ok: true, kind: 'video', storage: 'Cloudflare R2 / S3' });
  }
  return NextResponse.json({ ok: false, error: 'Unsupported MIME type. Only WebP/JPEG/PNG or MP4 allowed.' }, { status: 415 });
}
