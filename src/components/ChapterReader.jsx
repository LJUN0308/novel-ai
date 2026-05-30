export default function ChapterReader({ chapter, currentNode }) {
  return (
    <div>
      <h2 style={{ color: 'var(--text-bright)', marginBottom: 8 }}>{chapter.title || currentNode?.title}</h2>

      {chapter.summary && (
        <div style={{
          padding: '12px 16px',
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius)',
          marginBottom: 24,
          fontSize: 13,
          color: 'var(--text-dim)',
          borderLeft: '3px solid var(--accent)',
        }}>
          {chapter.summary}
        </div>
      )}

      <div style={{
        fontFamily: "'Noto Serif SC', 'Source Han Serif SC', Georgia, 'Times New Roman', serif",
        fontSize: 16,
        lineHeight: 2,
        color: 'var(--text)',
        whiteSpace: 'pre-wrap',
        maxWidth: 720,
      }}>
        {chapter.content}
      </div>
    </div>
  );
}
