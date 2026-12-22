import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/security";
import { uploadToR2 } from "@/lib/r2-storage";

const ALLOWED_TYPES: Record<string, { ext: string; maxBytes: number }> = {
  "image/jpeg": { ext: "jpg", maxBytes: 2 * 1024 * 1024 },
  "image/png": { ext: "png", maxBytes: 2 * 1024 * 1024 },
  "image/webp": { ext: "webp", maxBytes: 2 * 1024 * 1024 },
  "video/mp4": { ext: "mp4", maxBytes: 15 * 1024 * 1024 },
};

function matchesMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/webp") {
    return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  }
  if (mime === "video/mp4") {
    return buf.subarray(4, 8).toString("ascii") === "ftyp";
  }
  return false;
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  const rule = ALLOWED_TYPES[file.type];
  if (!rule) {
    return NextResponse.json(
      { error: "Unsupported file type. Only JPEG, PNG, WEBP images and MP4 video allowed." },
      { status: 415 }
    );
  }
  if (file.size <= 0 || file.size > rule.maxBytes) {
    return NextResponse.json(
      { error: `File size limit exceeded (max ${Math.round(rule.maxBytes / (1024 * 1024))}MB)` },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesMagicBytes(buffer, file.type)) {
    return NextResponse.json({ error: "File signature does not match declared MIME type" }, { status: 415 });
  }

  const safeBase = file.name.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40) || "asset";
  const key = `products/${Date.now()}-${safeBase}.${rule.ext}`;
  const res = await uploadToR2({ key, body: buffer, contentType: file.type });

  return NextResponse.json(res, { status: 201 });
}
