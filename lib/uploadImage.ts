// Browser-only helper: sends a compressed data URL to the admin upload API
// (which puts it in R2) and returns the resulting public URL.

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:(.*?);base64/)?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function uploadImageDataUrl(
  dataUrl: string,
  folder: string,
  id: string,
  field: string
): Promise<string> {
  const blob = dataUrlToBlob(dataUrl);
  const formData = new FormData();
  formData.append('file', blob, `${field}.jpg`);
  formData.append('folder', folder);
  formData.append('id', id);
  formData.append('field', field);

  const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Image upload failed');
  }
  const { url } = await res.json();
  return url as string;
}
