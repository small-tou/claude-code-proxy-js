import { prisma } from './db';

export interface ConfigValue {
  id: string;
  name: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  category: 'api' | 'server' | 'model' | 'provider';
  description?: string;
  isRequired: boolean;
}

export interface ApiKeyValue {
  id: string;
  provider: string;
  apiKey: string;
  baseUrl?: string;
  isActive: boolean;
}

export interface ModelMappingValue {
  id: string;
  claudeModel: string;
  targetModel: string;
  provider: string;
  isActive: boolean;
}

export class ConfigManager {
  static async getConfig(name: string): Promise<ConfigValue | null> {
    return await prisma.configuration.findUnique({ where: { name } });
  }

  static async getAllConfigs(): Promise<ConfigValue[]> {
    return await prisma.configuration.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  static async setConfig(
    name: string,
    value: string,
    type: ConfigValue['type'],
    category: ConfigValue['category'],
    description?: string,
    isRequired: boolean = false
  ): Promise<ConfigValue> {
    return await prisma.configuration.upsert({
      where: { name },
      update: { value, type, category, description, isRequired },
      create: { name, value, type, category, description, isRequired },
    });
  }

  static async deleteConfig(name: string): Promise<void> {
    await prisma.configuration.delete({ where: { name } });
  }

  static async getApiKeys(): Promise<ApiKeyValue[]> {
    return await prisma.apiKey.findMany({ where: { isActive: true } });
  }

  static async getApiKey(provider: string): Promise<ApiKeyValue | null> {
    return await prisma.apiKey.findUnique({ where: { provider } });
  }

  static async setApiKey(
    provider: string,
    apiKey: string,
    baseUrl?: string
  ): Promise<ApiKeyValue> {
    return await prisma.apiKey.upsert({
      where: { provider },
      update: { apiKey, baseUrl, isActive: true },
      create: { provider, apiKey, baseUrl, isActive: true },
    });
  }

  static async deleteApiKey(provider: string): Promise<void> {
    await prisma.apiKey.delete({ where: { provider } });
  }

  static async getModelMappings(): Promise<ModelMappingValue[]> {
    return await prisma.modelMapping.findMany({ where: { isActive: true } });
  }

  static async getModelMapping(claudeModel: string): Promise<ModelMappingValue | null> {
    return await prisma.modelMapping.findUnique({ where: { claudeModel } });
  }

  static async setModelMapping(
    claudeModel: string,
    targetModel: string,
    provider: string
  ): Promise<ModelMappingValue> {
    return await prisma.modelMapping.upsert({
      where: { claudeModel },
      update: { targetModel, provider, isActive: true },
      create: { claudeModel, targetModel, provider, isActive: true },
    });
  }

  static async deleteModelMapping(claudeModel: string): Promise<void> {
    await prisma.modelMapping.delete({ where: { claudeModel } });
  }

  static async initializeDefaultConfigs(): Promise<void> {
    const defaultConfigs: Array<{
      name: string;
      value: string;
      type: ConfigValue['type'];
      category: ConfigValue['category'];
      description?: string;
      isRequired: boolean;
    }> = [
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
        value: 'openai',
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
      const existing = await this.getConfig(config.name);
      if (!existing) {
        await this.setConfig(
          config.name,
          config.value,
          config.type,
          config.category,
          config.description,
          config.isRequired
        );
      }
    }

    const defaultModelMappings: Array<{
      claudeModel: string;
      targetModel: string;
      provider: string;
    }> = [
      { claudeModel: 'claude-3-haiku', targetModel: 'gpt-4o-mini', provider: 'openai' },
      { claudeModel: 'claude-3-sonnet', targetModel: 'gpt-4o', provider: 'openai' },
      { claudeModel: 'claude-3-opus', targetModel: 'gpt-4o', provider: 'openai' },
      { claudeModel: 'claude-3.5-sonnet', targetModel: 'gpt-4o', provider: 'openai' },
    ];

    for (const mapping of defaultModelMappings) {
      const existing = await this.getModelMapping(mapping.claudeModel);
      if (!existing) {
        await this.setModelMapping(
          mapping.claudeModel,
          mapping.targetModel,
          mapping.provider
        );
      }
    }
  }
}