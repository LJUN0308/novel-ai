import { useState } from 'react';

export default function OutlineTree({ outline, chapters, selectedNodeId, onSelect, onUpdate }) {
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');

  function getNodeStatus(nodeId) {
    const ch = chapters.find((c) => c.outlineNodeId === nodeId);
    if (!ch) return 'pending';
    if (ch.content) return 'written';
    return 'draft';
  }

  function startEdit(node) {
    setEditingId(node.id);
    setEditValue(node.title + (node.summary ? ': ' + node.summary : ''));
  }

  function finishEdit(node) {
    if (!editValue.trim()) return;
    const parts = editValue.trim().split(/[：:]\s*/);
    node.title = parts[0];
    node.summary = parts.length > 1 ? parts.slice(1).join('：') : '';
    setEditingId(null);
    onUpdate([...outline]);
  }

  function addChild(parent) {
    if (!parent.children) parent.children = [];
    const newNode = {
      id: 'ch-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
      title: '新章节',
      summary: '',
      type: 'chapter',
    };
    parent.children.push(newNode);
    onUpdate([...outline]);
    setEditingId(newNode.id);
    setEditValue('新章节');
  }

  function addVolume() {
    const newNode = {
      id: 'vol-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
      title: '新卷',
      summary: '',
      type: 'volume',
      children: [],
    };
    outline.push(newNode);
    onUpdate([...outline]);
    setEditingId(newNode.id);
    setEditValue('新卷');
  }

  function deleteNode(parent, node) {
    if (parent) {
      parent.children = parent.children.filter((c) => c.id !== node.id);
    } else {
      const idx = outline.indexOf(node);
      if (idx >= 0) outline.splice(idx, 1);
    }
    onUpdate([...outline]);
  }

  return (
    <div className="outline-panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h3>大纲</h3>
        <button className="btn-small btn-secondary" onClick={addVolume}>+ 卷</button>
      </div>

      {outline.map((node) => renderNode(node, null, {
        chapters, selectedNodeId, onSelect, editingId, startEdit,
        finishEdit, setEditValue, editValue, addChild, deleteNode, getNodeStatus,
      }))}

      {outline.length === 0 && (
        <div style={{ color: 'var(--text-dim)', fontSize: 13, padding: 8 }}>
          尚无大纲。返回设置页面生成。
        </div>
      )}
    </div>
  );
}

function renderNode(node, parent, ctx) {
  const {
    chapters, selectedNodeId, onSelect, editingId, startEdit,
    finishEdit, setEditValue, editValue, addChild, deleteNode, getNodeStatus,
  } = ctx;

  const isLeaf = !node.children || node.children.length === 0;
  const status = isLeaf ? getNodeStatus(node.id) : null;

  return (
    <div key={node.id}>
      <div
        className={`outline-node ${node.type === 'volume' ? 'volume' : ''} ${
          selectedNodeId === node.id ? 'selected' : ''
        } ${status === 'written' ? 'written' : ''}`}
      >
        {editingId === node.id ? (
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => finishEdit(node)}
            onKeyDown={(e) => e.key === 'Enter' && finishEdit(node)}
            autoFocus
            style={{ padding: '4px 6px', fontSize: 12 }}
          />
        ) : (
          <>
            <div
              style={{ flex: 1, cursor: 'pointer' }}
              onClick={() => {
                if (isLeaf) {
                  onSelect(node.id);
                }
              }}
              onDoubleClick={() => startEdit(node)}
            >
              {status === 'written' && <span style={{ marginRight: 4 }}>✓</span>}
              {node.title}
            </div>
            <div style={{ display: 'flex', gap: 4, opacity: 0.5 }}>
              <button
                className="btn-small"
                style={{ fontSize: 10, padding: '2px 4px', background: 'none', color: 'var(--text-dim)' }}
                onClick={() => startEdit(node)}
              >
                ✎
              </button>
              {node.type === 'volume' && (
                <button
                  className="btn-small"
                  style={{ fontSize: 10, padding: '2px 4px', background: 'none', color: 'var(--text-dim)' }}
                  onClick={() => addChild(node)}
                >
                  +章
                </button>
              )}
              <button
                className="btn-small"
                style={{ fontSize: 10, padding: '2px 4px', background: 'none', color: 'var(--danger)' }}
                onClick={() => {
                  if (confirm('删除此节点？如果是卷，其下所有章节也会被删除。')) {
                    deleteNode(parent, node);
                  }
                }}
              >
                ×
              </button>
            </div>
          </>
        )}
      </div>
      {node.children && (
        <div style={{ marginLeft: 16 }}>
          {node.children.map((child) => renderNode(child, node, ctx))}
        </div>
      )}
    </div>
  );
}
