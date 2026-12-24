// Cloudflare R2 S3-compatible upload & auto-delete client (@aws-sdk/client-s3)
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

function getR2Config() {
  const endpoint = process.env.R2_ENDPOINT;
  const bucket = process.env.R2_BUCKET;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const publicBase = (process.env.R2_PUBLIC_URL || "").replace(/\/$/, "");
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });
  return { client, endpoint: endpoint.replace(/\/$/, ""), bucket, publicBase };
}

export async function uploadToR2(params: {
  key: string;
  body: Buffer;
  contentType: string;
}) {
  const cfg = getR2Config();
  if (!cfg) return { skipped: true, key: params.key };

  await cfg.client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );

  const url = cfg.publicBase
    ? `${cfg.publicBase}/${params.key}`
    : `${cfg.endpoint}/${cfg.bucket}/${params.key}`;

  return { url, key: params.key, contentType: params.contentType };
}

export async function deleteFromR2ByUrl(rawUrl?: string | null) {
  if (!rawUrl || !rawUrl.startsWith("https://")) return;
  const cfg = getR2Config();
  if (!cfg) return;

  let key: string | null = null;
  if (cfg.publicBase && rawUrl.startsWith(`${cfg.publicBase}/`)) {
    key = rawUrl.slice(cfg.publicBase.length + 1);
  } else {
    const prefix = `${cfg.endpoint}/${cfg.bucket}/`;
    if (rawUrl.startsWith(prefix)) key = rawUrl.slice(prefix.length);
  }
  if (!key) return;

  try {
    await cfg.client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
  } catch {
    // স্টোরেজ ডিলিট ব্যর্থ হলেও ডাটাবেস ডিলিট আটকাবে না
  }
}
