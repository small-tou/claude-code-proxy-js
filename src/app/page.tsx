'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Key, Database, Server, Play, Square } from 'lucide-react';
import { useToast, ToastContainer } from '@/components/ui/toast';

interface Config {
  id: string;
  name: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  category: 'api' | 'server' | 'model' | 'provider';
  description?: string;
  isRequired: boolean;
}

interface ApiKey {
  id: string;
  provider: string;
  apiKey: string;
  baseUrl?: string;
  isActive: boolean;
}

interface ModelMapping {
  id: string;
  claudeModel: string;
  targetModel: string;
  provider: string;
  isActive: boolean;
}

export default function ConfigurationPage() {
  const [configs, setConfigs] = useState<Config[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [modelMappings, setModelMappings] = useState<ModelMapping[]>([]);
  const [proxyStatus, setProxyStatus] = useState<'stopped' | 'starting' | 'running' | 'error'>('stopped');
  const [activeTab, setActiveTab] = useState<'general' | 'api-keys' | 'models'>('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast, toasts, removeToast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [configsRes, apiKeysRes, modelMappingsRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/config/api-keys'),
        fetch('/api/config/model-mappings'),
      ]);

      let hasError = false;
      
      if (configsRes.ok) {
        setConfigs(await configsRes.json());
      } else {
        hasError = true;
        console.error('Failed to load configs:', configsRes.status);
      }
      
      if (apiKeysRes.ok) {
        setApiKeys(await apiKeysRes.json());
      } else {
        hasError = true;
        console.error('Failed to load API keys:', apiKeysRes.status);
      }
      
      if (modelMappingsRes.ok) {
        setModelMappings(await modelMappingsRes.json());
      } else {
        hasError = true;
        console.error('Failed to load model mappings:', modelMappingsRes.status);
      }

      if (hasError) {
        toast.error('Load Failed', 'Some configuration data failed to load, please refresh the page and try again');
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Load Failed', 'Unable to load configuration data, please check your network connection');
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (config: Config) => {
    try {
      setSaving(true);
      const response = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (response.ok) {
        const updatedConfig = await response.json();
        setConfigs(configs.map(c => c.id === updatedConfig.id ? updatedConfig : c));
        toast.success('Save Successful', 'Configuration saved successfully');
      } else {
        toast.error('Save Failed', 'Unable to save configuration, please try again');
      }
    } catch (error) {
      console.error('Failed to save config:', error);
      toast.error('Save Failed', 'Error occurred while saving configuration, please check your network connection');
    } finally {
      setSaving(false);
    }
  };

  const saveApiKey = async (apiKey: Omit<ApiKey, 'id' | 'isActive'>) => {
    try {
      setSaving(true);
      const response = await fetch('/api/config/api-keys', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiKey),
      });

      if (response.ok) {
        const updatedKey = await response.json();
        setApiKeys(prev => {
          const existing = prev.find(k => k.provider === updatedKey.provider);
          if (existing) {
            return prev.map(k => k.provider === updatedKey.provider ? updatedKey : k);
          } else {
            return [...prev, updatedKey];
          }
        });
        toast.success('Save Successful', 'API key saved successfully');
      } else {
        toast.error('Save Failed', 'Unable to save API key, please try again');
      }
    } catch (error) {
      console.error('Failed to save API key:', error);
      toast.error('Save Failed', 'Error occurred while saving API key, please check your network connection');
    } finally {
      setSaving(false);
    }
  };

  const saveModelMapping = async (mapping: Omit<ModelMapping, 'id' | 'isActive'>) => {
    try {
      setSaving(true);
      const response = await fetch('/api/config/model-mappings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapping),
      });

      if (response.ok) {
        const updatedMapping = await response.json();
        setModelMappings(prev => {
          const existing = prev.find(m => m.claudeModel === updatedMapping.claudeModel);
          if (existing) {
            return prev.map(m => m.claudeModel === updatedMapping.claudeModel ? updatedMapping : m);
          } else {
            return [...prev, updatedMapping];
          }
        });
        toast.success('Save Successful', 'Model mapping saved successfully');
      } else {
        toast.error('Save Failed', 'Unable to save model mapping, please try again');
      }
    } catch (error) {
      console.error('Failed to save model mapping:', error);
      toast.error('Save Failed', 'Error occurred while saving model mapping, please check your network connection');
    } finally {
      setSaving(false);
    }
  };

  const startProxy = async () => {
    try {
      setProxyStatus('starting');
      toast.info('Starting', 'Proxy server is starting, please wait...');
      const response = await fetch('/api/proxy/start', { method: 'POST' });
      const data = await response.json();
      if (response.ok && data.success) {
        setProxyStatus('running');
        toast.success('Start Successful', 'Proxy server started successfully, please use the following command to connect Claude Code');
      } else {
        setProxyStatus('error');
        toast.error('Start Failed',data.error || 'Error occurred while starting proxy server, please check your network connection');
      }
    } catch (error) {
      console.error('Failed to start proxy:', error);
      setProxyStatus('error');
      toast.error('Start Failed', 'Error occurred while starting proxy server, please check your network connection');
    }
  };

  const stopProxy = async () => {
    try {
      const response = await fetch('/api/proxy/stop', { method: 'POST' });
      const data = await response.json();
      if (response.ok && data.success) {
        setProxyStatus('stopped');
        toast.success('Stop Successful', 'Proxy server stopped successfully');
      } else {
          toast.error('Stop Failed', data.error || 'Error occurred while stopping proxy server, please check your network connection');
      }
    } catch (error) {
      console.error('Failed to stop proxy:', error);
      toast.error('Stop Failed', 'Error occurred while stopping proxy server, please check your network connection');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Settings className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Claude Code Proxy</h1>
                <p className="text-sm text-gray-600">Configuration Management</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                proxyStatus === 'running' ? 'bg-green-100 text-green-800' :
                proxyStatus === 'starting' ? 'bg-yellow-100 text-yellow-800' :
                proxyStatus === 'error' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {proxyStatus === 'running' ? '🟢 Running' :
                 proxyStatus === 'starting' ? '🟡 Starting' :
                 proxyStatus === 'error' ? '🔴 Error' :
                 '⚪ Stopped'}
              </div>
              {proxyStatus === 'stopped' || proxyStatus === 'error' ? (
                <Button onClick={startProxy} size="sm">
                  <Play className="h-4 w-4 mr-2" />
                  Start Proxy
                </Button>
              ) : (
                <Button onClick={stopProxy} variant="destructive" size="sm">
                  <Square className="h-4 w-4 mr-2" />
                  Stop Proxy
                </Button>
              )}
            </div>
          </div>
          
          {/* Claude Code Usage Command Display Area */}
          {proxyStatus === 'running' && (
            <div className="border-t border-gray-200 py-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-blue-900 mb-2">Claude Code Usage Command</h3>
                <div className="bg-gray-900 text-green-400 p-3 rounded font-mono text-sm overflow-x-auto">
                  <code>ANTHROPIC_BASE_URL=http://localhost:8083 claude</code>
                </div>
                <p className="text-xs text-blue-700 mt-2">
                  Copy this command to your terminal to connect Claude Code to the proxy server
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex">
              <button
                onClick={() => setActiveTab('general')}
                className={`py-4 px-6 border-b-2 font-medium text-sm ${
                  activeTab === 'general'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Server className="h-5 w-5 inline-block mr-2" />
                General Settings
              </button>
              <button
                onClick={() => setActiveTab('api-keys')}
                className={`py-4 px-6 border-b-2 font-medium text-sm ${
                  activeTab === 'api-keys'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Key className="h-5 w-5 inline-block mr-2" />
                API Keys
              </button>
              <button
                onClick={() => setActiveTab('models')}
                className={`py-4 px-6 border-b-2 font-medium text-sm ${
                  activeTab === 'models'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Database className="h-5 w-5 inline-block mr-2" />
                Model Mappings
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Server Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {configs
                      .filter(c => c.category === 'server' || c.category === 'provider')
                      .map(config => (
                        <div key={config.id}>
                          <Label htmlFor={config.name}>{config.name}</Label>
                          {config.description && (
                            <p className="text-sm text-gray-500 mt-1">{config.description}</p>
                          )}
                          {config.name === 'PREFERRED_PROVIDER' ? (
                            <Select
                              value={config.value}
                              onValueChange={(value) => {
                                const updated = { ...config, value };
                                setConfigs(configs.map(c => c.id === config.id ? updated : c));
                                saveConfig(updated);
                              }}
                            >
                              <SelectTrigger className="mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="openai">OpenAI</SelectItem>
                                <SelectItem value="google">Google (Gemini)</SelectItem>
                                <SelectItem value="anthropic">Anthropic</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input
                              id={config.name}
                              type={config.type === 'number' ? 'number' : 'text'}
                              value={config.value}
                              onChange={(e) => {
                                const updated = { ...config, value: e.target.value };
                                setConfigs(configs.map(c => c.id === config.id ? updated : c));
                              }}
                              onBlur={() => {
                                const updated = configs.find(c => c.id === config.id);
                                if (updated) saveConfig(updated);
                              }}
                              className="mt-2"
                              disabled={saving}
                            />
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Model Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {configs
                      .filter(c => c.category === 'model')
                      .map(config => (
                        <div key={config.id}>
                          <Label htmlFor={config.name}>{config.name}</Label>
                          {config.description && (
                            <p className="text-sm text-gray-500 mt-1">{config.description}</p>
                          )}
                          <Input
                            id={config.name}
                            type="text"
                            value={config.value}
                            onChange={(e) => {
                              const updated = { ...config, value: e.target.value };
                              setConfigs(configs.map(c => c.id === config.id ? updated : c));
                            }}
                            onBlur={() => {
                              const updated = configs.find(c => c.id === config.id);
                              if (updated) saveConfig(updated);
                            }}
                            className="mt-2"
                            disabled={saving}
                          />
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'api-keys' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-gray-900">API Keys</h3>
                <div className="space-y-6">
                  {['openai', 'google', 'anthropic'].map(provider => {
                    const existingKey = apiKeys.find(k => k.provider === provider);
                    return (
                      <div key={provider} className="border rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-3 capitalize">
                          {provider === 'google' ? 'Google (Gemini)' : provider} API Key
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor={`${provider}-key`}>API Key</Label>
                            <Input
                              id={`${provider}-key`}
                              type="password"
                              value={existingKey?.apiKey || ''}
                              onChange={(e) => {
                                const updated = apiKeys.map(k => 
                                  k.provider === provider 
                                    ? { ...k, apiKey: e.target.value }
                                    : k
                                );
                                if (!existingKey) {
                                  updated.push({
                                    id: '',
                                    provider,
                                    apiKey: e.target.value,
                                    isActive: true
                                  });
                                }
                                setApiKeys(updated);
                              }}
                              onBlur={(e) => {
                                const value = e.target.value.trim();
                                if (value) {
                                  saveApiKey({
                                    provider,
                                    apiKey: value,
                                    baseUrl: existingKey?.baseUrl
                                  });
                                } else if (e.target.value !== '') {
                                  toast.warning('Invalid Input', 'API key cannot be empty');
                                }
                              }}
                              placeholder="Enter API key..."
                              className="mt-2"
                            />
                          </div>
                          {provider === 'openai' && (
                            <div>
                              <Label htmlFor={`${provider}-url`}>Base URL (Optional)</Label>
                              <Input
                                id={`${provider}-url`}
                                type="url"
                                value={existingKey?.baseUrl || ''}
                                onChange={(e) => {
                                  const updated = apiKeys.map(k => 
                                    k.provider === provider 
                                      ? { ...k, baseUrl: e.target.value }
                                      : k
                                  );
                                  setApiKeys(updated);
                                }}
                                onBlur={(e) => {
                                  if (existingKey?.apiKey) {
                                    saveApiKey({
                                      provider,
                                      apiKey: existingKey.apiKey,
                                      baseUrl: e.target.value || undefined
                                    });
                                  }
                                }}
                                placeholder="https://api.openai.com/v1"
                                className="mt-2"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'models' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-gray-900">Model Mappings</h3>
                <p className="text-sm text-gray-600">
                  Configure how Claude models are mapped to other providers
                </p>
                <div className="space-y-4">
                  {['claude-3-haiku', 'claude-3-sonnet', 'claude-3-opus', 'claude-3.5-sonnet'].map(claudeModel => {
                    const existingMapping = modelMappings.find(m => m.claudeModel === claudeModel);
                    return (
                      <div key={claudeModel} className="border rounded-lg p-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <Label>Claude Model</Label>
                            <Input value={claudeModel} disabled className="mt-2" />
                          </div>
                          <div>
                            <Label>Target Model</Label>
                            <Input
                              value={existingMapping?.targetModel || ''}
                              onChange={(e) => {
                                const updated = modelMappings.map(m => 
                                  m.claudeModel === claudeModel 
                                    ? { ...m, targetModel: e.target.value }
                                    : m
                                );
                                if (!existingMapping) {
                                  updated.push({
                                    id: '',
                                    claudeModel,
                                    targetModel: e.target.value,
                                    provider: 'openai',
                                    isActive: true
                                  });
                                }
                                setModelMappings(updated);
                              }}
                              onBlur={(e) => {
                                const mapping = modelMappings.find(m => m.claudeModel === claudeModel);
                                if (mapping && e.target.value.trim()) {
                                  saveModelMapping({
                                    claudeModel: mapping.claudeModel,
                                    targetModel: e.target.value,
                                    provider: mapping.provider
                                  });
                                } else if (e.target.value !== '') {
                                  toast.warning('Invalid Input', 'Target model name cannot be empty');
                                }
                              }}
                              placeholder="e.g., gpt-4o"
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label>Provider</Label>
                            <Select
                              value={existingMapping?.provider || 'openai'}
                              onValueChange={(value) => {
                                const updated = modelMappings.map(m => 
                                  m.claudeModel === claudeModel 
                                    ? { ...m, provider: value }
                                    : m
                                );
                                if (!existingMapping) {
                                  updated.push({
                                    id: '',
                                    claudeModel,
                                    targetModel: '',
                                    provider: value,
                                    isActive: true
                                  });
                                }
                                setModelMappings(updated);
                                
                                const mapping = updated.find(m => m.claudeModel === claudeModel);
                                if (mapping && mapping.targetModel) {
                                  saveModelMapping({
                                    claudeModel: mapping.claudeModel,
                                    targetModel: mapping.targetModel,
                                    provider: value
                                  });
                                }
                              }}
                            >
                              <SelectTrigger className="mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="openai">OpenAI</SelectItem>
                                <SelectItem value="google">Google</SelectItem>
                                <SelectItem value="anthropic">Anthropic</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}