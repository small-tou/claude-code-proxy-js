import { NextResponse } from 'next/server';
import { stopProxyServer } from '../../../../../server/proxy-server.js';

export async function POST() {
  try {
    await stopProxyServer();
    return NextResponse.json({ 
      success: true, 
      message: 'Proxy server stopped successfully' 
    });
  } catch (error: any) {
    console.error('Failed to stop proxy server:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Failed to stop proxy server' 
      },
      { status: 500 }
    );
  }
}