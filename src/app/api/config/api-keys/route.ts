import { NextRequest, NextResponse } from 'next/server';
import { ConfigManager } from '@/lib/config';

export async function GET() {
  try {
    const apiKeys = await ConfigManager.getApiKeys();
    
    const sanitizedKeys = apiKeys.map(key => ({
      ...key,
      apiKey: key.apiKey ? '***' + key.apiKey.slice(-4) : ''
    }));
    
    return NextResponse.json(sanitizedKeys);
  } catch (error) {
    console.error('Failed to get API keys:', error);
    return NextResponse.json(
      { error: 'Failed to get API keys' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { provider, apiKey, baseUrl } = await request.json();
    
    if (!provider || !apiKey) {
      return NextResponse.json(
        { error: 'Provider and API key are required' },
        { status: 400 }
      );
    }
    
    const updatedApiKey = await ConfigManager.setApiKey(provider, apiKey, baseUrl);
    
    const response = {
      ...updatedApiKey,
      apiKey: '***' + apiKey.slice(-4)
    };
    
    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to save API key:', error);
    return NextResponse.json(
      { error: 'Failed to save API key' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const provider = searchParams.get('provider');
    
    if (!provider) {
      return NextResponse.json(
        { error: 'Provider is required' },
        { status: 400 }
      );
    }
    
    await ConfigManager.deleteApiKey(provider);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete API key:', error);
    return NextResponse.json(
      { error: 'Failed to delete API key' },
      { status: 500 }
    );
  }
}