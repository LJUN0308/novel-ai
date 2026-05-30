import { useState, useEffect, useCallback } from 'react';
import useStore from '../store/useStore';
import { loadProjectData } from '../lib/storage';
import OutlineTree from './OutlineTree';
import CharacterList from './CharacterList';
import CharacterEditor from './CharacterEditor';
import ChapterWriter from './ChapterWriter';
import ChapterReader from './ChapterReader';
import ExportPanel from './ExportPanel';

export default function ProjectView({ projectId }) {
  const { projects } = useStore();
  const project = projects.find((p) => p.id === projectId);

  const [data, setData] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [editingCharacter, setEditingCharacter] = useState(null);
  const [showExport, setShowExport] = useState(false);

  const loadData = useCallback(async () => {
    const d = await loadProjectData(projectId);
    setData(d);
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reload when switching projects
  useEffect(() => {
    setSelectedNodeId(null);
    setEditingCharacter(null);
    loadData();
  }, [projectId]);

  if (!data) return <div className="loading" />;

  const worldview = data.worldview || '';
  const outline = data.outline || [];
  const characters = data.characters || [];
  const chapters = data.chapters || [];

  const currentNode = selectedNodeId
    ? findNode(outline, selectedNodeId)
    : null;

  const currentChapter = chapters.find(
    (ch) => ch.outlineNodeId === selectedNodeId
  );

  const flatOutline = flattenLeaves(outline);

  return (
    <div className="page-workspace">
      {/* Left: Outline */}
      <div className="workspace-left">
        <OutlineTree
          outline={outline}
          chapters={chapters}
          selectedNodeId={selectedNodeId}
          onSelect={(nodeId) => setSelectedNodeId(nodeId)}
          onUpdate={async (newOutline) => {
            setData({ ...data, outline: newOutline });
            const { updateOutline } = useStore.getState();
            await updateOutline(projectId, newOutline);
          }}
        />
      </div>

      {/* Center: Writing / Reading */}
      <div className="workspace-center">
        {!selectedNodeId ? (
          <div style={{ padding: 40, color: 'var(--text-dim)', textAlign: 'center' }}>
            <h2 style={{ color: 'var(--text-bright)', marginBottom: 16 }}>{project?.title || '未命名'}</h2>
            <p style={{ marginBottom: 8 }}>从左栏选择一个章节开始写作。</p>
            {flatOutline.length === 0 && (
              <p>还没有大纲。返回设置页面生成大纲。</p>
            )}
          </div>
        ) : currentChapter?.content ? (
          <ChapterReader
            chapter={currentChapter}
            currentNode={currentNode}
            onEdit={() => {}}
          />
        ) : (
          <ChapterWriter
            projectId={projectId}
            worldview={worldview}
            outline={outline}
            characters={characters}
            chapters={chapters}
            currentNode={currentNode}
            currentChapter={currentChapter}
            onSaved={loadData}
          />
        )}
      </div>

      {/* Right: Characters + Export */}
      <div className="workspace-right">
        <CharacterList
          characters={characters}
          onSelect={(ch) => {
            const fresh = data.characters.find((c) => c.id === ch.id) || ch;
            setEditingCharacter(fresh);
          }}
          onAdd={() => {
            const newChar = {
              id: 'char-' + Date.now().toString(36) + Math.random().toString(36).slice(2),
              name: '新角色',
              role: '',
              personality: '',
              speechStyle: '',
              catchphrases: '',
              exampleDialogues: '',
              background: '',
              motivations: '',
            };
            setEditingCharacter(newChar);
          }}
        />
        <ExportPanel
          project={project}
          worldview={worldview}
          outline={outline}
          characters={characters}
          chapters={chapters}
        />
      </div>

      {/* Character editor modal */}
      {editingCharacter && (
        <CharacterEditor
          character={editingCharacter}
          projectId={projectId}
          onClose={() => {
            setEditingCharacter(null);
            loadData();
          }}
          onSave={async (char) => {
            const { addCharacter, updateCharacter } = useStore.getState();
            const exists = data.characters.find((c) => c.id === char.id);
            if (exists) {
              await updateCharacter(projectId, char);
            } else {
              await addCharacter(projectId, char);
            }
          }}
        />
      )}
    </div>
  );
}

function findNode(outline, nodeId) {
  for (const node of outline) {
    if (node.id === nodeId) return node;
    if (node.children) {
      const found = findNode(node.children, nodeId);
      if (found) return found;
    }
  }
  return null;
}

function flattenLeaves(outline) {
  const result = [];
  for (const node of outline) {
    if (node.children && node.children.length > 0) {
      result.push(...flattenLeaves(node.children));
    } else {
      result.push(node);
    }
  }
  return result;
}
