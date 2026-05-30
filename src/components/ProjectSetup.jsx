import { useState, useRef, useCallback } from 'react';
import useStore from '../store/useStore';
import { streamText } from '../lib/api';
import {
  WORLDVIEW_PROMPT,
  OUTLINE_PROMPT,
  CHARACTER_PROMPT,
} from '../lib/prompts';

const STEPS = [
  { key: 'worldview', label: '1. 世界观', desc: '构建世界设定' },
  { key: 'outline', label: '2. 大纲', desc: '规划故事结构' },
  { key: 'characters', label: '3. 角色', desc: '设计人物' },
  { key: 'review', label: '4. 确认', desc: '审核并开始写作' },
];

function parseOutline(rawText) {
  const nodes = [];
  const lines = rawText.split('\n');
  let currentVolume = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Match volume: "- 第一卷：..." or "- 第一卷 - ..."
    const volumeMatch = trimmed.match(/^[-•]\s*第[一二三四五六七八九十]+\s*卷[：:\s-]\s*(.+)/);
    if (volumeMatch) {
      // Try to split title and summary
      const parts = volumeMatch[1].split(/[：:\-]\s*/);
      currentVolume = {
        id: 'vol-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
        title: '第' + trimmed.match(/第[一二三四五六七八九十]+/)[0] + '卷',
        summary: parts.length > 1 ? parts.slice(1).join('：') : volumeMatch[1],
        type: 'volume',
        children: [],
      };
      nodes.push(currentVolume);
      continue;
    }

    // Match chapter: "- 第1章：..." or "- 第1章 - ..."
    const chapterMatch = trimmed.match(/^[-•]\s*第\d+\s*章[：:\s-]\s*(.+)/);
    if (chapterMatch) {
      const parts = chapterMatch[1].split(/[：:\-]\s*/);
      const chapter = {
        id: 'ch-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
        title: '第' + trimmed.match(/第\d+/)[0] + '章',
        summary: parts.length > 1 ? parts.slice(1).join('：') : chapterMatch[1],
        type: 'chapter',
      };
      if (currentVolume) {
        currentVolume.children.push(chapter);
      } else {
        nodes.push(chapter);
      }
    }
  }
  return nodes;
}

function parseCharacters(rawText) {
  const characters = [];
  // Split by character headers (### or ##)
  const sections = rawText.split(/\n(?=#{2,3}\s+[^#])/);

  for (const section of sections) {
    const lines = section.trim().split('\n');
    if (lines.length < 2) continue;

    const char = {
      id: 'char-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
      name: '',
      role: '',
      appearance: '',
      age: '',
      personality: '',
      values: '',
      fears: '',
      motivations: '',
      growthArc: '',
      speechStyle: '',
      speechRhythm: '',
      catchphrases: '',
      addressHabits: '',
      speechExpression: '',
      exampleDialogues: '',
      background: '',
      notes: '',
    };

    let currentField = '';
    for (const line of lines) {
      const trimmed = line.trim();
      // Detect name from header
      if (trimmed.startsWith('###') || trimmed.startsWith('##')) {
        char.name = trimmed.replace(/^#+\s*/, '').replace(/[（(].+[)）]/g, '').trim();
        continue;
      }

      // Detect fields
      if (trimmed.includes('**') && trimmed.includes('**')) {
        const match = trimmed.match(/\*\*(.+?)\*\*[：:\s]*(.*)/);
        if (match) {
          currentField = match[1];
          const value = match[2] || '';

          switch (currentField) {
            case '姓名': case '名字': char.name = char.name || value; break;
            case '角色定位': char.role = value; break;
            case '外貌特征': char.appearance = value; break;
            case '年龄': char.age = value; break;
            case '核心性格特质': char.personality = value; break;
            case '价值观与信念': case '价值观': char.values = value; break;
            case '恐惧与弱点': case '恐惧': char.fears = value; break;
            case '欲望与动机': case '欲望': case '动机': char.motivations = value; break;
            case '成长弧': char.growthArc = value; break;
            case '语气特点': char.speechStyle = value; break;
            case '说话节奏': char.speechRhythm = value; break;
            case '常用词汇或口头禅': case '口头禅': char.catchphrases = value; break;
            case '称呼习惯': char.addressHabits = value; break;
            case '沉默与表达': char.speechExpression = value; break;
            case '示例对话': char.exampleDialogues = value; break;
            case '背景故事': case '背景': char.background = value; break;
          }
        }
      } else if (currentField && trimmed && !trimmed.startsWith('#')) {
        // Append to current field
        const keyMap = {
          '示例对话': 'exampleDialogues',
          '背景故事': 'background',
          '背景': 'background',
          '常用词汇或口头禅': 'catchphrases',
          '口头禅': 'catchphrases',
        };
        const key = keyMap[currentField];
        if (key && char[key] !== undefined) {
          char[key] += '\n' + trimmed;
        }
      }
    }

    if (char.name) {
      characters.push(char);
    }
  }
  return characters;
}

export default function ProjectSetup({ projectId, onComplete }) {
  const store = useStore();
  const {
    createProject,
    loadProjectData,
    updateWorldview,
    updateOutline,
    addCharacter,
  } = store;
  const providerId = store.provider;
  const apiKey = store.getActiveApiKey();
  const model = store.getActiveModel();

  const [step, setStep] = useState('worldview');
  const [projectTitle, setProjectTitle] = useState('');
  const [projectIdea, setProjectIdea] = useState('');
  const [worldview, setWorldview] = useState('');
  const [outline, setOutline] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [streamText, setStreamTextLocal] = useState('');
  const [isNewProject, setIsNewProject] = useState(!projectId);

  // Load existing project data if editing
  useState(() => {
    if (projectId) {
      loadProjectData(projectId).then((data) => {
        if (data) {
          setWorldview(data.worldview || '');
          setOutline(data.outline || []);
          setCharacters(data.characters || []);
        }
      });
    }
  });

  async function doGenerate(promptText, systemPrompt) {
    if (!apiKey) {
      alert('请先在设置中输入 API Key');
      return;
    }
    setGenerating(true);
    setStreamTextLocal('');
    let full = '';
    try {
      for await (const token of streamText({
        providerId,
        apiKey,
        model,
        system: systemPrompt,
        messages: [{ role: 'user', content: promptText }],
        maxTokens: 8192,
      })) {
        full += token;
        setStreamTextLocal(full);
      }
    } catch (e) {
      alert('生成失败: ' + e.message);
    }
    setGenerating(false);
    return full;
  }

  async function handleCreateProjectAndStart() {
    if (!projectTitle.trim() || !projectIdea.trim()) return;
    const project = await createProject(projectTitle.trim(), projectIdea.trim());
    if (project) {
      setProjectIdLocal(project.id);
      setIsNewProject(false);
    }
  }

  const [projectIdLocal, setProjectIdLocal] = useState(projectId);

  const handleGenerateWorldview = useCallback(async () => {
    let pid = projectIdLocal;
    if (!pid) {
      if (!projectTitle.trim() || !projectIdea.trim()) {
        alert('请先输入小说标题和灵感');
        return;
      }
      const project = await createProject(projectTitle.trim(), projectIdea.trim());
      if (!project) return;
      pid = project.id;
      setProjectIdLocal(pid);
      setIsNewProject(false);
    }

    const result = await doGenerate(
      `请根据以下一句话灵感，构建完整的世界观：\n\n${projectIdea || ''}`,
      WORLDVIEW_PROMPT
    );
    if (result) {
      setWorldview(result);
      await updateWorldview(pid, result);
    }
  }, [projectIdLocal, projectTitle, projectIdea, apiKey, model]);

  const handleGenerateOutline = useCallback(async () => {
    const result = await doGenerate(
      `## 世界观设定\n\n${worldview}\n\n---\n\n请根据以上世界观，生成完整的小说大纲。`,
      OUTLINE_PROMPT
    );
    if (result) {
      const parsed = parseOutline(result);
      setOutline(parsed);
      if (projectIdLocal) await updateOutline(projectIdLocal, parsed);
    }
  }, [worldview, projectIdLocal, apiKey, model]);

  const handleGenerateCharacters = useCallback(async () => {
    const outlineText = outline.map((n) => {
      let t = `- ${n.title}${n.summary ? ': ' + n.summary : ''}`;
      if (n.children) {
        for (const ch of n.children) {
          t += '\n  - ' + ch.title + (ch.summary ? ': ' + ch.summary : '');
        }
      }
      return t;
    }).join('\n');

    const result = await doGenerate(
      `## 世界观\n\n${worldview.slice(0, 1500)}\n\n## 大纲\n\n${outlineText}\n\n---\n\n请根据以上世界观和大纲，设计小说的主要角色（5-8个）。每个角色的说话风格必须有明显差异。`,
      CHARACTER_PROMPT
    );
    if (result) {
      const parsed = parseCharacters(result);
      setCharacters(parsed);
      if (projectIdLocal) {
        for (const c of parsed) {
          await addCharacter(projectIdLocal, c);
        }
      }
    }
  }, [worldview, outline, projectIdLocal, apiKey, model]);

  const refreshOutlineRef = useRef(null);
  if (refreshOutlineRef.current !== outline) refreshOutlineRef.current = outline;

  return (
    <div className="page-setup">
      <div className="setup-sidebar">
        <div className="setup-steps">
          {STEPS.map((s) => (
            <div
              key={s.key}
              className={`setup-step ${step === s.key ? 'active' : ''} ${
                (s.key === 'worldview' && worldview) ||
                (s.key === 'outline' && outline.length > 0) ||
                (s.key === 'characters' && characters.length > 0)
                  ? 'completed'
                  : ''
              }`}
              onClick={() => setStep(s.key)}
            >
              <div>{s.label}</div>
              <div style={{ fontSize: 11, opacity: 0.7 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="setup-main">
        {step === 'worldview' && (
          <div>
            <h2>世界观设定</h2>

            {isNewProject && (
              <div style={{ marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group">
                  <label>小说标题</label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="给你的小说起个名字"
                  />
                </div>
                <div className="form-group">
                  <label>一句话灵感</label>
                  <textarea
                    value={projectIdea}
                    onChange={(e) => setProjectIdea(e.target.value)}
                    placeholder="比如：一个废材少年意外发现体内封印了上古邪神，从此踏上逆天改命之路"
                    rows={3}
                  />
                </div>
              </div>
            )}

            <button
              className="btn-primary"
              onClick={handleGenerateWorldview}
              disabled={generating}
            >
              {worldview ? '重新生成世界观' : '生成世界观'}
            </button>

            {generating && <div className="generating">AI 正在构建世界观<span className="dot-pulse"><span /><span /><span /></span></div>}

            {worldview && (
              <textarea
                value={worldview}
                onChange={(e) => {
                  setWorldview(e.target.value);
                  if (projectIdLocal) updateWorldview(projectIdLocal, e.target.value);
                }}
                style={{ minHeight: 400, marginTop: 16 }}
              />
            )}
          </div>
        )}

        {step === 'outline' && (
          <div>
            <h2>故事大纲</h2>
            <button
              className="btn-primary"
              onClick={handleGenerateOutline}
              disabled={generating || !worldview}
            >
              {outline.length > 0 ? '重新生成大纲' : '生成大纲'}
            </button>

            {generating && <div className="generating">AI 正在规划大纲<span className="dot-pulse"><span /><span /><span /></span></div>}

            {outline.length > 0 && (
              <div style={{ marginTop: 16 }}>
                {outline.map((node) => (
                  <div key={node.id} style={{ marginBottom: 16 }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-bright)', marginBottom: 8 }}>
                      {node.title}
                      <input
                        type="text"
                        defaultValue={node.summary || ''}
                        onBlur={(e) => {
                          node.summary = e.target.value;
                          setOutline([...outline]);
                          if (projectIdLocal) updateOutline(projectIdLocal, outline);
                        }}
                        style={{ display: 'block', marginTop: 4, fontSize: 13, color: 'var(--text-dim)' }}
                        placeholder="卷概要"
                      />
                    </div>
                    {node.children && node.children.map((ch) => (
                      <div key={ch.id} style={{ marginLeft: 24, marginBottom: 8 }}>
                        <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{ch.title}</span>
                        {' '}
                        <input
                          type="text"
                          defaultValue={ch.summary || ''}
                          onBlur={(e) => {
                            ch.summary = e.target.value;
                            setOutline([...outline]);
                            if (projectIdLocal) updateOutline(projectIdLocal, outline);
                          }}
                          style={{ fontSize: 13, color: 'var(--text-dim)', width: '60%', display: 'inline', padding: '4px 8px' }}
                          placeholder="章节概要"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 'characters' && (
          <div>
            <h2>角色设计</h2>
            <button
              className="btn-primary"
              onClick={handleGenerateCharacters}
              disabled={generating || !worldview || outline.length === 0}
            >
              {characters.length > 0 ? '重新生成角色' : '生成角色'}
            </button>

            {generating && <div className="generating">AI 正在设计角色<span className="dot-pulse"><span /><span /><span /></span></div>}

            {characters.map((c, i) => (
              <div key={c.id || i} style={{ marginTop: 20, padding: 16, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
                <div className="form-group">
                  <label>姓名</label>
                  <input type="text" defaultValue={c.name} onBlur={(e) => { c.name = e.target.value; }} />
                </div>
                <div className="form-group">
                  <label>角色定位</label>
                  <input type="text" defaultValue={c.role} onBlur={(e) => { c.role = e.target.value; }} />
                </div>
                <div className="form-group">
                  <label>性格特质</label>
                  <textarea defaultValue={c.personality} onBlur={(e) => { c.personality = e.target.value; }} rows={2} />
                </div>
                <div className="form-group">
                  <label>说话风格（语气/节奏/口头禅）</label>
                  <textarea defaultValue={c.speechStyle} onBlur={(e) => { c.speechStyle = e.target.value; }} rows={2} />
                </div>
                <div className="form-group">
                  <label>口头禅/常用词</label>
                  <input type="text" defaultValue={c.catchphrases} onBlur={(e) => { c.catchphrases = e.target.value; }} />
                </div>
                <div className="form-group">
                  <label>示例对话</label>
                  <textarea defaultValue={c.exampleDialogues} onBlur={(e) => { c.exampleDialogues = e.target.value; }} rows={3} />
                </div>
                <div className="form-group">
                  <label>背景故事</label>
                  <textarea defaultValue={c.background} onBlur={(e) => { c.background = e.target.value; }} rows={3} />
                </div>
                <div className="form-group">
                  <label>欲望/动机</label>
                  <textarea defaultValue={c.motivations} onBlur={(e) => { c.motivations = e.target.value; }} rows={2} />
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 'review' && (
          <div>
            <h2>审核确认</h2>
            <p style={{ color: 'var(--text-dim)', marginBottom: 24 }}>
              请确认以下内容。确认后即可进入写作工作区。
            </p>
            <div style={{ marginBottom: 16 }}>
              <strong style={{ color: 'var(--text-bright)' }}>世界观：</strong>
              <span style={{ color: 'var(--text-dim)' }}>
                {worldview ? `已完成 (${worldview.length} 字)` : '未完成'}
              </span>
            </div>
            <div style={{ marginBottom: 16 }}>
              <strong style={{ color: 'var(--text-bright)' }}>大纲：</strong>
              <span style={{ color: 'var(--text-dim)' }}>
                {outline.length > 0 ? `已完成 (${outline.length} 卷)` : '未完成'}
              </span>
            </div>
            <div style={{ marginBottom: 24 }}>
              <strong style={{ color: 'var(--text-bright)' }}>角色：</strong>
              <span style={{ color: 'var(--text-dim)' }}>
                {characters.length > 0 ? `已完成 (${characters.length} 个角色)` : '未完成'}
              </span>
            </div>
            <button
              className="btn-primary"
              onClick={() => {
                if (projectIdLocal) {
                  onComplete(projectIdLocal);
                } else {
                  alert('请先完成前面的步骤');
                }
              }}
              disabled={!worldview || outline.length === 0 || characters.length === 0}
            >
              进入写作工作区
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
