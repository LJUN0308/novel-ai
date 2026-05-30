import Anthropic from '@anthropic-ai/sdk';
import { getProvider } from './providers';

async function* streamOpenAI(baseUrl, apiKey, { model, system, messages, maxTokens }) {
  const apiMessages = [];
  if (system) {
    apiMessages.push({ role: 'system', content: system });
  }
  for (const m of messages) {
    apiMessages.push({ role: m.role || 'user', content: m.content });
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: apiMessages,
      max_tokens: maxTokens,
      stream: true,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error (${response.status}): ${err}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') continue;
      try {
        const parsed = JSON.parse(data);
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // skip
      }
    }
  }
}

async function generateOpenAI(baseUrl, apiKey, { model, system, messages, maxTokens }) {
  const apiMessages = [];
  if (system) {
    apiMessages.push({ role: 'system', content: system });
  }
  for (const m of messages) {
    apiMessages.push({ role: m.role || 'user', content: m.content });
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: apiMessages,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

async function* streamClaude(apiKey, { model, system, messages, maxTokens }) {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const stream = client.messages.stream({
    model,
    max_tokens: maxTokens,
    system,
    messages: messages.map((m) => ({ role: 'user', content: m.content })),
  });
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield event.delta.text;
    }
  }
}

async function generateClaude(apiKey, { model, system, messages, maxTokens }) {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const response = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages: messages.map((m) => ({ role: 'user', content: m.content })),
  });
  const block = response.content.find((b) => b.type === 'text');
  return block ? block.text : '';
}

/**
 * Unified streaming generation.
 * @param {Object} opts
 * @param {string} opts.providerId - e.g. 'zhipu', 'deepseek', 'claude'
 * @param {string} opts.apiKey
 * @param {string} opts.model
 * @param {string} opts.system
 * @param {Array}  opts.messages
 * @param {number} opts.maxTokens
 */
export async function* streamText({ providerId, apiKey, model, system, messages, maxTokens = 8192 }) {
  const provider = getProvider(providerId);
  if (provider.type === 'anthropic') {
    yield* streamClaude(apiKey, { model, system, messages, maxTokens });
  } else {
    yield* streamOpenAI(provider.baseUrl, apiKey, { model, system, messages, maxTokens });
  }
}

export async function generateText({ providerId, apiKey, model, system, messages, maxTokens = 4096 }) {
  const provider = getProvider(providerId);
  if (provider.type === 'anthropic') {
    return generateClaude(apiKey, { model, system, messages, maxTokens });
  } else {
    return generateOpenAI(provider.baseUrl, apiKey, { model, system, messages, maxTokens });
  }
}
