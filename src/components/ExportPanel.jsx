import useStore from '../store/useStore';

export default function ExportPanel({ project, worldview, outline, characters, chapters }) {
  function download(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function buildMarkdown() {
    let md = `# ${project?.title || '未命名'}\n\n`;
    md += `> ${project?.idea || ''}\n\n`;
    md += `---\n\n`;

    md += `## 世界观\n\n${worldview}\n\n---\n\n`;

    md += `## 大纲\n\n`;
    md += outlineToMarkdown(outline);
    md += `\n---\n\n`;

    md += `## 角色\n\n`;
    for (const c of characters) {
      md += `### ${c.name}（${c.role || '未知定位'}）\n\n`;
      if (c.personality) md += `- **性格**：${c.personality}\n`;
      if (c.speechStyle) md += `- **说话风格**：${c.speechStyle}\n`;
      if (c.catchphrases) md += `- **口头禅**：${c.catchphrases}\n`;
      if (c.background) md += `- **背景**：${c.background}\n`;
      if (c.motivations) md += `- **动机**：${c.motivations}\n`;
      if (c.exampleDialogues) md += `- **示例对话**：\n> ${c.exampleDialogues.replace(/\n/g, '\n> ')}\n`;
      md += '\n';
    }
    md += `---\n\n`;

    md += `## 正文\n\n`;
    const sorted = [...chapters].sort((a, b) => a.order - b.order);
    for (const ch of sorted) {
      md += `### ${ch.title}\n\n`;
      if (ch.summary) md += `> ${ch.summary}\n\n`;
      md += ch.content + '\n\n---\n\n';
    }

    return md;
  }

  function buildTxt() {
    let txt = `${project?.title || '未命名'}\n\n`;
    const sorted = [...chapters].sort((a, b) => a.order - b.order);
    for (const ch of sorted) {
      txt += `# ${ch.title}\n\n`;
      txt += ch.content + '\n\n';
      txt += '='.repeat(40) + '\n\n';
    }
    return txt;
  }

  function outlineToMarkdown(nodes, depth = 0) {
    let text = '';
    for (const node of nodes) {
      const prefix = '  '.repeat(depth);
      text += `${prefix}- **${node.title}**`;
      if (node.summary) text += `：${node.summary}`;
      text += '\n';
      if (node.children) text += outlineToMarkdown(node.children, depth + 1);
    }
    return text;
  }

  const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);
  const hasContent = sortedChapters.some((ch) => ch.content);

  return (
    <div className="export-panel">
      <h3>导出</h3>
      <button
        className="btn-secondary"
        onClick={() => download(
          (project?.title || 'novel') + '.md',
          buildMarkdown(),
          'text/markdown'
        )}
        disabled={!hasContent}
      >
        📥 导出 Markdown
      </button>
      <button
        className="btn-secondary"
        onClick={() => download(
          (project?.title || 'novel') + '.txt',
          buildTxt(),
          'text/plain'
        )}
        disabled={!hasContent}
      >
        📥 导出 TXT
      </button>
      {!hasContent && (
        <div style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center' }}>
          还没有完成的章节
        </div>
      )}
    </div>
  );
}
