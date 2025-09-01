import { NextRequest, NextResponse } from 'next/server';
import { ConfigManager } from '@/lib/config';

export async function GET() {
  try {
    const modelMappings = await ConfigManager.getModelMappings();
    return NextResponse.json(modelMappings);
  } catch (error) {
    console.error('Failed to get model mappings:', error);
    return NextResponse.json(
      { error: 'Failed to get model mappings' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { claudeModel, targetModel, provider } = await request.json();
    
    if (!claudeModel || !targetModel || !provider) {
      return NextResponse.json(
        { error: 'Claude model, target model, and provider are required' },
        { status: 400 }
      );
    }
    
    const updatedMapping = await ConfigManager.setModelMapping(
      claudeModel,
      targetModel,
      provider
    );
    
    return NextResponse.json(updatedMapping);
  } catch (error) {
    console.error('Failed to save model mapping:', error);
    return NextResponse.json(
      { error: 'Failed to save model mapping' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const claudeModel = searchParams.get('claudeModel');
    
    if (!claudeModel) {
      return NextResponse.json(
        { error: 'Claude model is required' },
        { status: 400 }
      );
    }
    
    await ConfigManager.deleteModelMapping(claudeModel);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete model mapping:', error);
    return NextResponse.json(
      { error: 'Failed to delete model mapping' },
      { status: 500 }
    );
  }
}