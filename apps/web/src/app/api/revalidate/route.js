import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

export async function POST(request) {
  const secret = request.headers.get('x-revalidate-secret');
  const expected = process.env.REVALIDATE_SECRET || 'school-cms-revalidate-secret';
  if (secret !== expected) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const tags = Array.isArray(body.tags) ? body.tags : ['cms'];
    tags.forEach((tag) => revalidateTag(tag));
    return NextResponse.json({ success: true, revalidated: tags });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
