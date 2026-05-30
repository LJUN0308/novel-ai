import { useState } from 'react';
import useStore from '../store/useStore';

export default function ProjectList({ onCreate, onOpen }) {
  const { projects, loading, error, createProject, deleteProject } = useStore();
  const [title, setTitle] = useState('');
  const [idea, setIdea] = useState('');

  async function handleCreate() {
    if (!title.trim() || !idea.trim()) return;
    await createProject(title.trim(), idea.trim());
    setTitle('');
    setIdea('');
    onCreate();
  }

  return (
    <div className="page-home">
      <div className="home-content">
        <h2>NovelForge</h2>

        <div className="create-box">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="小说标题"
          />
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="一句话灵感：比如「一个废材少年意外发现体内封印了上古邪神，从此踏上逆天改命之路」"
            rows={3}
          />
          <button
            className="btn-primary"
            onClick={handleCreate}
            disabled={!title.trim() || !idea.trim()}
          >
            创建新项目
          </button>
        </div>

        {error && <div className="empty-state" style={{ color: 'var(--danger)' }}>{error}</div>}

        {loading ? (
          <div className="loading" />
        ) : projects.length === 0 ? (
          <div className="empty-state">
            还没有项目。在上面创建一个小说项目开始吧。
          </div>
        ) : (
          <div className="project-list">
            {projects.map((p) => (
              <div
                key={p.id}
                className="project-item"
                onClick={() => onOpen(p.id)}
              >
                <div>
                  <div className="project-item-title">{p.title}</div>
                  <div className="project-item-meta">
                    {p.idea.slice(0, 60)}... · {new Date(p.createdAt).toLocaleDateString('zh-CN')}
                  </div>
                </div>
                <div className="project-item-actions">
                  <button
                    className="btn-danger btn-small"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm('确定删除此项目？')) deleteProject(p.id);
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
