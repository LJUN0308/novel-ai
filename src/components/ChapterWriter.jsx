import { useState } from 'react';
import useStore from '../store/useStore';
import { streamText, generateText } from '../lib/api';
import { buildChapterContext } from '../lib/context';
import { SUMMARY_PROMPT, CONSISTENCY_PROMPT } from '../lib/prompts';

export default function ChapterWriter({
  projectId,
  worldview,
  outline,
  characters,
  chapters,
  currentNode,
  currentChapter,
  onSaved,
}) {
  const store = useStore();
  const { addChapter, updateChapter } = store;
  const providerId = store.provider;
  const apiKey = store.getActiveApiKey();
  const model = store.getActiveModel();

  const [content, setContent] = useState(currentChapter?.content || '');
  const [summary, setSummary] = useState(currentChapter?.summary || '');
  const [generating, setGenerating] = useState(false);
  const [genMode, setGenMode] = useState(null);
  const [consistencyResults, setConsistencyResults] = useState(null);

  async function handleGenerate() {
    if (!apiKey) {
      alert('请先在设置中输入 API Key');
      return;
    }

    const ctx = buildChapterContext({
      worldview,
      outline,
      characters,
      chapters,
      currentNodeId: currentNode.id,
    });

    setGenerating(true);
    setGenMode('chapter');
    setContent('');
    let full = '';
    try {
      for await (const token of streamText({
        providerId,
        apiKey,
        model,
        system: ctx.system,
        messages: ctx.messages,
        maxTokens: 8192,
      })) {
        full += token;
        setContent(full);
      }
    } catch (e) {
      alert('生成失败: ' + e.message);
    }
    setGenerating(false);
    setGenMode(null);
  }

  async function handleSummarize() {
    if (!apiKey || !content) return;
    setGenerating(true);
    setGenMode('summary');
    try {
      const text = await generateText({
        providerId,
        apiKey,
        model,
        system: SUMMARY_PROMPT,
        messages: [{ role: 'user', content: `## 章节正文\n\n${content}` }],
        maxTokens: 1024,
      });
      if (text) setSummary(text);
    } catch (e) {
      alert('摘要生成失败: ' + e.message);
    }
    setGenerating(false);
    setGenMode(null);
  }

  async function handleConsistencyCheck() {
    if (!apiKey || !content) return;
    setGenerating(true);
    setGenMode('consistency');
    try {
      const charCards = characters.map((c) => {
        return `### ${c.name}（${c.role || '未知'}）
性格：${c.personality || '未设定'}
说话风格：${c.speechStyle || '未设定'}
口头禅：${c.catchphrases || '未设定'}
示例对话：${c.exampleDialogues || '未设定'}`;
      }).join('\n\n---\n\n');

      const outlineText = JSON.stringify(outline, null, 2);

      const text = await generateText({
        providerId,
        apiKey,
        model,
        system: CONSISTENCY_PROMPT,
        messages: [{ role: 'user', content: `## 大纲\n\n${outlineText}\n\n## 角色设定\n\n${charCards}\n\n## 待检查章节\n\n${content}` }],
        maxTokens: 2048,
      });
      if (text) {
        const items = text.split('\n').filter((l) => l.trim().startsWith('-') || l.trim().startsWith('•') || l.trim().startsWith('1'));
        setConsistencyResults(items.length > 0 ? items : [text]);
      }
    } catch (e) {
      alert('检查失败: ' + e.message);
    }
    setGenerating(false);
    setGenMode(null);
  }

  async function handleSave() {
    if (!content.trim()) return;
    const ch = {
      id: currentChapter?.id || 'ch-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
      projectId,
      outlineNodeId: currentNode.id,
      title: currentNode.title,
      content,
      summary,
      order: currentNode.order || 0,
    };
    if (currentChapter?.id) {
      await updateChapter(projectId, ch);
    } else {
      await addChapter(projectId, ch);
    }
    onSaved();
  }

  return (
    <div className="chapter-writer">
      <h2>{currentNode?.title || '新章节'}</h2>

      {currentNode?.summary && (
        <div className="chapter-outline-hint">
          📋 本章大纲：{currentNode.summary}
        </div>
      )}

      <div className="chapter-toolbar">
        <button
          className="btn-primary"
          onClick={handleGenerate}
          disabled={generating || !apiKey}
        >
          ✏️ 生成本章
        </button>
        {content && (
          <>
            <button
              className="btn-secondary"
              onClick={handleSummarize}
              disabled={generating}
            >
              📝 生成摘要
            </button>
            <button
              className="btn-secondary"
              onClick={handleConsistencyCheck}
              disabled={generating}
            >
              🔍 一致性检查
            </button>
            <button className="btn-primary" onClick={handleSave}>
              💾 保存
            </button>
          </>
        )}
      </div>

      {generating && genMode === 'chapter' && (
        <div className="generating">
          AI 正在撰写本章<span className="dot-pulse"><span /><span /><span /></span>
        </div>
      )}
      {generating && genMode === 'summary' && (
        <div className="generating">正在生成摘要...</div>
      )}
      {generating && genMode === 'consistency' && (
        <div className="generating">正在检查一致性...</div>
      )}

      {summary && (
        <div style={{ padding: '12px', background: 'var(--bg-card)', borderRadius: 'var(--radius)', marginBottom: 16, fontSize: 13, color: 'var(--text-dim)' }}>
          <strong style={{ color: 'var(--success)' }}>摘要：</strong>{summary}
        </div>
      )}

      {consistencyResults && (
        <div className="consistency-results">
          <h3>一致性检查结果</h3>
          {consistencyResults.map((item, i) => (
            <div key={i} className="consistency-item">{item}</div>
          ))}
          <button
            className="btn-small btn-secondary"
            style={{ marginTop: 12 }}
            onClick={() => setConsistencyResults(null)}
          >
            关闭
          </button>
        </div>
      )}

      {generating && genMode === 'chapter' && content && (
        <div className="stream-preview">
          {content}
        </div>
      )}

      {(!generating || genMode !== 'chapter') && (
        <textarea
          className="chapter-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="点击「生成本章」让 AI 写作，或在此手动输入..."
        />
      )}
    </div>
  );
}
