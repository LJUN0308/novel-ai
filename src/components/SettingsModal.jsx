import { useState } from 'react';
import useStore from '../store/useStore';
import { PROVIDERS, PROVIDER_LIST, getProvider } from '../lib/providers';

export default function SettingsModal({ onClose }) {
  const {
    provider, setProvider,
    apiKeys, setApiKey,
    providerModels, setProviderModel,
  } = useStore();

  const [keys, setKeys] = useState({ ...apiKeys });

  function handleSave() {
    for (const [pid, key] of Object.entries(keys)) {
      setApiKey(pid, key.trim());
    }
    onClose();
  }

  const currentProvider = getProvider(provider);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <h2>设置</h2>

        <div className="form-group">
          <label>AI 提供商</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--text)',
              padding: '10px 14px',
              width: '100%',
              fontFamily: 'inherit',
              fontSize: '14px',
            }}
          >
            {PROVIDER_LIST.map((pid) => (
              <option key={pid} value={pid}>
                {PROVIDERS[pid].name}
                {pid === 'zhipu' ? '（推荐：中文创作均衡）' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>{currentProvider.name} API Key</label>
          <input
            type="text"
            value={keys[provider] || ''}
            onChange={(e) => setKeys({ ...keys, [provider]: e.target.value })}
            placeholder="输入 API Key..."
          />
          {currentProvider.helpUrl && (
            <div style={{ color: 'var(--text-dim)', fontSize: 11, marginTop: 4 }}>
              获取地址：{currentProvider.helpText}
            </div>
          )}
        </div>

        <div className="form-group">
          <label>模型</label>
          <select
            value={providerModels[provider] || currentProvider.defaultModel}
            onChange={(e) => setProviderModel(provider, e.target.value)}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--text)',
              padding: '10px 14px',
              width: '100%',
              fontFamily: 'inherit',
              fontSize: '14px',
            }}
          >
            {currentProvider.models.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <details style={{ marginTop: 16, color: 'var(--text-dim)', fontSize: 13 }}>
          <summary style={{ cursor: 'pointer', marginBottom: 8 }}>
            其他提供商的 API Key
          </summary>
          {PROVIDER_LIST.filter((pid) => pid !== provider).map((pid) => {
            const p = PROVIDERS[pid];
            return (
              <div key={pid} className="form-group" style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 12 }}>{p.name}</label>
                <input
                  type="text"
                  value={keys[pid] || ''}
                  onChange={(e) => setKeys({ ...keys, [pid]: e.target.value })}
                  placeholder={`${p.name} API Key（可选）`}
                  style={{ fontSize: 13, padding: '8px 12px' }}
                />
              </div>
            );
          })}
        </details>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>取消</button>
          <button className="btn-primary" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  );
}
