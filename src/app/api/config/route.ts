import { NextRequest, NextResponse } from 'next/server';
import { ConfigManager } from '@/lib/config';

export async function GET() {
  try {
    const configs = await ConfigManager.getAllConfigs();
    return NextResponse.json(configs);
  } catch (error) {
    console.error('Failed to get configs:', error);
    return NextResponse.json(
      { error: 'Failed to get configurations' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const config = await request.json();
    
    const updatedConfig = await ConfigManager.setConfig(
      config.name,
      config.value,
      config.type,
      config.category,
      config.description,
      config.isRequired
    );
    
    return NextResponse.json(updatedConfig);
  } catch (error) {
    console.error('Failed to save config:', error);
    return NextResponse.json(
      { error: 'Failed to save configuration' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    await ConfigManager.initializeDefaultConfigs();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to initialize configs:', error);
    return NextResponse.json(
      { error: 'Failed to initialize configurations' },
      { status: 500 }
    );
  }
}