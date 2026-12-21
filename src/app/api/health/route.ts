import { NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';

export async function GET() {
  try {
    const db = await ensureDbReady();
    return NextResponse.json({
      status: 'ok',
      database: db.dialect,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[Health Check Failed]', error);
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
