import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function initializeConfig() {
  try {
    console.log('Initializing database configuration...');
    
    // Initialize default configurations
    const defaultConfigs = [
      {
        name: 'PORT',
        value: '8082',
        type: 'number',
        category: 'server',
        description: 'Server port',
        isRequired: true,
      },
      {
        name: 'HOST',
        value: '0.0.0.0',
        type: 'string',
        category: 'server',
        description: 'Server host',
        isRequired: true,
      },
      {
        name: 'PREFERRED_PROVIDER',
        value: 'anthropic', // Changed from 'openai' to 'anthropic'
        type: 'string',
        category: 'provider',
        description: 'Preferred provider (openai, google, anthropic)',
        isRequired: true,
      },
      {
        name: 'BIG_MODEL',
        value: 'gpt-4o',
        type: 'string',
        category: 'model',
        description: 'Model for large tasks',
        isRequired: false,
      },
      {
        name: 'SMALL_MODEL',
        value: 'gpt-4o-mini',
        type: 'string',
        category: 'model',
        description: 'Model for small tasks',
        isRequired: false,
      },
    ];

    for (const config of defaultConfigs) {
      await prisma.configuration.upsert({
        where: { name: config.name },
        update: { 
          value: config.value, 
          type: config.type, 
          category: config.category, 
          description: config.description, 
          isRequired: config.isRequired 
        },
        create: config,
      });
      console.log(`✅ Configured: ${config.name} = ${config.value}`);
    }

    // Initialize default model mappings
    const defaultModelMappings = [
      { claudeModel: 'claude-3-haiku', targetModel: 'gpt-4o-mini', provider: 'openai' },
      { claudeModel: 'claude-3-sonnet', targetModel: 'gpt-4o', provider: 'openai' },
      { claudeModel: 'claude-3-opus', targetModel: 'gpt-4o', provider: 'openai' },
      { claudeModel: 'claude-3.5-sonnet', targetModel: 'gpt-4o', provider: 'openai' },
    ];

    for (const mapping of defaultModelMappings) {
      await prisma.modelMapping.upsert({
        where: { claudeModel: mapping.claudeModel },
        update: { 
          targetModel: mapping.targetModel, 
          provider: mapping.provider, 
          isActive: true 
        },
        create: { 
          claudeModel: mapping.claudeModel, 
          targetModel: mapping.targetModel, 
          provider: mapping.provider, 
          isActive: true 
        },
      });
      console.log(`✅ Mapped: ${mapping.claudeModel} → ${mapping.targetModel} (${mapping.provider})`);
    }

    console.log('\n🎉 Database configuration initialized successfully!');
    console.log('📝 Note: PREFERRED_PROVIDER is set to "anthropic" to avoid OpenAI API key requirement.');
    console.log('💡 You can change this later through the web interface or by updating the database.');
    
  } catch (error) {
    console.error('❌ Failed to initialize configuration:', error);
  } finally {
    await prisma.$disconnect();
  }
}

initializeConfig();
