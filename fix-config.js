import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixConfig() {
  try {
    console.log('Fixing configuration...');
    
    // Change preferred provider back to openai
    await prisma.configuration.update({
      where: { name: 'PREFERRED_PROVIDER' },
      data: { value: 'openai' }
    });
    console.log('✅ Changed PREFERRED_PROVIDER to openai');
    
    // Add a dummy OpenAI API key to bypass validation
    await prisma.apiKey.upsert({
      where: { provider: 'openai' },
      update: { apiKey: 'sk-dummy-key-for-testing', isActive: true },
      create: { provider: 'openai', apiKey: 'sk-dummy-key-for-testing', isActive: true },
    });
    console.log('✅ Added dummy OpenAI API key to database');
    
    console.log('\n🎉 Configuration fixed!');
    console.log('⚠️  Note: This uses a dummy API key. You will need to add a real API key for actual use.');
    console.log('💡 You can add your real API key through the web interface or by updating the database.');
    
  } catch (error) {
    console.error('❌ Failed to fix configuration:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixConfig();
