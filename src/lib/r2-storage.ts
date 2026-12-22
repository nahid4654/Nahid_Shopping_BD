// Cloudflare R2 S3-compatible upload client (@aws-sdk/client-s3)
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export async function uploadToR2(params: {
  key: string;
  body: Buffer;
  contentType: string;
}) {
  const endpoint = process.env.R2_ENDPOINT;
  const bucket = process.env.R2_BUCKET;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return { skipped: true, key: params.key };
  }

  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );

  return {
    url: `${endpoint.replace(/\/$/, "")}/${bucket}/${params.key}`,
    key: params.key,
    contentType: params.contentType,
  };
}
