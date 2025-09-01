import { NextResponse } from 'next/server';
import { getProxyStatus } from '../../../../../server/proxy-server.js';

export async function GET() {
  try {
    const status = getProxyStatus();
    return NextResponse.json(status);
  } catch (error: any) {
    console.error('Failed to get proxy status:', error);
    return NextResponse.json(
      { 
        error: error.message || 'Failed to get proxy status',
        isRunning: false 
      },
      { status: 500 }
    );
  }
}