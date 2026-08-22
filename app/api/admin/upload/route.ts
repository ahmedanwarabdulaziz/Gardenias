import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { uploadToR2 } from '@/lib/r2';

// Gated by middleware.ts (/api/admin/*) — only a signed-in admin reaches this.
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folder = formData.get('folder');
    const id = formData.get('id');
    const field = formData.get('field');

    if (!(file instanceof Blob) || typeof folder !== 'string' || typeof id !== 'string' || typeof field !== 'string') {
      return NextResponse.json({ error: 'Missing file, folder, id, or field' }, { status: 400 });
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const key = `${folder}/${id}/${field}-${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadToR2(key, buffer, file.type || 'application/octet-stream');

    return NextResponse.json({ url });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
