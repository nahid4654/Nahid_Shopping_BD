// Storage client using Supabase Storage REST API (upload & auto-delete, zero extra packages)
// Kept function names uploadToR2 / deleteFromR2ByUrl so existing API routes need no changes.

function getSupabaseStorageConfig() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "nahid-images";
  if (!supabaseUrl || !serviceKey) return null;
  return { supabaseUrl, serviceKey, bucket };
}

export async function uploadToR2(params: {
  key: string;
  body: Buffer;
  contentType: string;
}) {
  const cfg = getSupabaseStorageConfig();
  if (!cfg) {
    return { skipped: true, key: params.key };
  }

  const uploadEndpoint = `${cfg.supabaseUrl}/storage/v1/object/${cfg.bucket}/${params.key}`;
  const res = await fetch(uploadEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.serviceKey}`,
      apikey: cfg.serviceKey,
      "Content-Type": params.contentType,
      "x-upsert": "true",
    },
    body: new Uint8Array(params.body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Storage upload failed (${res.status}): ${errText}`);
  }

  return {
    url: `${cfg.supabaseUrl}/storage/v1/object/public/${cfg.bucket}/${params.key}`,
    key: params.key,
    contentType: params.contentType,
  };
}

export async function deleteFromR2ByUrl(rawUrl?: string | null) {
  if (!rawUrl || !rawUrl.startsWith("https://")) return;
  const cfg = getSupabaseStorageConfig();
  if (!cfg) return;

  const publicPrefix = `${cfg.supabaseUrl}/storage/v1/object/public/${cfg.bucket}/`;
  if (!rawUrl.startsWith(publicPrefix)) return;

  const key = rawUrl.slice(publicPrefix.length);
  if (!key) return;

  try {
    await fetch(`${cfg.supabaseUrl}/storage/v1/object/${cfg.bucket}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${cfg.serviceKey}`,
        apikey: cfg.serviceKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: [key] }),
    });
  } catch {
    // স্টোরেজ ডিলিট ব্যর্থ হলেও ডাটাবেস ডিলিট আটকাবে না
  }
}
