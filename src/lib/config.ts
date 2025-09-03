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
  private static toConfigValue(record: any): ConfigValue {
    const allowedTypes = ['string', 'number', 'boolean', 'json'] as const;
    const allowedCategories = ['api', 'server', 'model', 'provider'] as const;

    const safeType = allowedTypes.includes(record.type)
      ? (record.type as ConfigValue['type'])
      : 'string';

    const safeCategory = allowedCategories.includes(record.category)
      ? (record.category as ConfigValue['category'])
      : 'server';

    return {
      id: record.id,
      name: record.name,
      value: record.value,
      type: safeType,
      category: safeCategory,
      description: record.description ?? undefined,
      isRequired: record.isRequired,
    };
  }

  private static toApiKeyValue(record: any): ApiKeyValue {
    return {
      id: record.id,
      provider: record.provider,
      apiKey: record.apiKey,
      // Prisma may return null for nullable columns; conform to ApiKeyValue by using undefined
      baseUrl: record.baseUrl ?? undefined,
      isActive: record.isActive,
    };
  }

  static async getConfig(name: string): Promise<ConfigValue | null> {
    const record = await prisma.configuration.findUnique({ where: { name } });
    if (!record) return null;
    return this.toConfigValue(record);
  }

  static async getAllConfigs(): Promise<ConfigValue[]> {
    const records = await prisma.configuration.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    return records.map(this.toConfigValue);
  }

  static async setConfig(
    name: string,
    value: string,
    type: ConfigValue['type'],
    category: ConfigValue['category'],
    description?: string,
    isRequired: boolean = false
  ): Promise<ConfigValue> {
    const record = await prisma.configuration.upsert({
      where: { name },
      update: { value, type, category, description, isRequired },
      create: { name, value, type, category, description, isRequired },
    });
    return this.toConfigValue(record);
  }

  static async deleteConfig(name: string): Promise<void> {
    await prisma.configuration.delete({ where: { name } });
  }

  static async getApiKeys(): Promise<ApiKeyValue[]> {
    const records = await prisma.apiKey.findMany({ where: { isActive: true } });
    return records.map(this.toApiKeyValue);
  }

  static async getApiKey(provider: string): Promise<ApiKeyValue | null> {
    const record = await prisma.apiKey.findUnique({ where: { provider } });
    return record ? this.toApiKeyValue(record) : null;
  }

  static async setApiKey(
    provider: string,
    apiKey: string,
    baseUrl?: string
  ): Promise<ApiKeyValue> {
    const record = await prisma.apiKey.upsert({
      where: { provider },
      update: { apiKey, baseUrl, isActive: true },
      create: { provider, apiKey, baseUrl, isActive: true },
    });
    return this.toApiKeyValue(record);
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