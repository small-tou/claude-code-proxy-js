import { NextResponse } from 'next/server';
import { startProxyServer } from '../../../../../server/proxy-server.js';

export async function POST() {
  try {
    const result = await startProxyServer();
    return NextResponse.json({ 
      success: true, 
      message: 'Proxy server started successfully',
      ...result 
    });
  } catch (error: any) {
    console.error('Failed to start proxy server:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Failed to start proxy server' 
      },
      { status: 500 }
    );
  }
}