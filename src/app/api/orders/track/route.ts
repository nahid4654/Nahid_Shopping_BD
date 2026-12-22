import { prisma } from "@/lib/prisma";
import { NextResponse } from 'next/server';
import { checkRateLimitAsync, maskPhone } from '@/lib/security';

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rl = await checkRateLimitAsync(`track:${ip}`, 15, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const orderNumber = String(body.orderNumber || '').trim().toUpperCase();
  const phoneLast4 = String(body.phoneLast4 || '').replace(/\D/g, '').slice(-4);

  if (!orderNumber || phoneLast4.length !== 4) {
    return NextResponse.json(
      { error: 'Order number (e.g. CM10001) and last 4 digits of phone are both required.' },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({ where: { orderNo: orderNumber } }).catch(() => null);
  if (!order || !String(order.phone || '').endsWith(phoneLast4)) {
    return NextResponse.json({ error: 'Order not found or phone digits do not match.' }, { status: 404 });
  }

  // DTO: return only safe, non-sensitive tracking fields with masked phone
  return NextResponse.json({
    orderNo: order.orderNo,
    status: order.status,
    maskedPhone: maskPhone(String(order.phone)),
    updatedAt: order.updatedAt,
  });
}
