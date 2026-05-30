export const PROVIDERS = {
  zhipu: {
    id: 'zhipu',
    name: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: [
      { id: 'glm-4-plus', name: 'GLM-4 Plus（综合最强，推荐）' },
      { id: 'glm-4-flash', name: 'GLM-4 Flash（快速便宜）' },
      { id: 'glm-4', name: 'GLM-4（标准）' },
    ],
    defaultModel: 'glm-4-plus',
    type: 'openai',
    helpUrl: 'https://open.bigmodel.cn',
    helpText: 'open.bigmodel.cn → API Keys',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek V3（日常写作，快且便宜）' },
      { id: 'deepseek-reasoner', name: 'DeepSeek R1（深度推理，适合复杂情节）' },
    ],
    defaultModel: 'deepseek-chat',
    type: 'openai',
    helpUrl: 'https://platform.deepseek.com',
    helpText: 'platform.deepseek.com → API Keys',
  },
  moonshot: {
    id: 'moonshot',
    name: 'Kimi (Moonshot)',
    baseUrl: 'https://api.moonshot.cn',
    models: [
      { id: 'moonshot-v1-128k', name: 'Moonshot v1 128K（长上下文，推荐）' },
      { id: 'moonshot-v1-32k', name: 'Moonshot v1 32K' },
      { id: 'moonshot-v1-8k', name: 'Moonshot v1 8K' },
    ],
    defaultModel: 'moonshot-v1-128k',
    type: 'openai',
    helpUrl: 'https://platform.moonshot.cn',
    helpText: 'platform.moonshot.cn → API Keys',
  },
  qwen: {
    id: 'qwen',
    name: '通义千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: [
      { id: 'qwen-plus', name: 'Qwen Plus（推荐）' },
      { id: 'qwen-max', name: 'Qwen Max（最强）' },
      { id: 'qwen-turbo', name: 'Qwen Turbo（极速）' },
    ],
    defaultModel: 'qwen-plus',
    type: 'openai',
    helpUrl: 'https://dashscope.aliyun.com',
    helpText: 'dashscope.aliyun.com → API-KEY管理',
  },
  claude: {
    id: 'claude',
    name: 'Claude (Anthropic)',
    models: [
      { id: 'claude-sonnet-4-6-20250514', name: 'Claude Sonnet 4.6（写作质量最高）' },
      { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5（快速摘要/检查）' },
      { id: 'claude-opus-4-7-20251101', name: 'Claude Opus 4.7（最深推理）' },
    ],
    defaultModel: 'claude-sonnet-4-6-20250514',
    type: 'anthropic',
    helpUrl: 'https://console.anthropic.com',
    helpText: 'console.anthropic.com → API Keys',
  },
};

// Ordered list for UI
export const PROVIDER_LIST = ['zhipu', 'deepseek', 'moonshot', 'qwen', 'claude'];

export function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS.deepseek;
}

export function getDefaultProvider() {
  return 'zhipu';
}
