export default function CharacterList({ characters, onSelect, onAdd }) {
  return (
    <div className="character-panel">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <h3>角色 ({characters.length})</h3>
        <button className="btn-small btn-secondary" onClick={onAdd}>
          + 添加
        </button>
      </div>

      {characters.length === 0 && (
        <div style={{ color: 'var(--text-dim)', fontSize: 13 }}>
          尚无角色。返回设置页面生成。
        </div>
      )}

      {characters.map((c) => (
        <div
          key={c.id}
          className="character-mini"
          onClick={() => onSelect(c)}
        >
          <div className="character-mini-name">{c.name}</div>
          {c.role && <div className="character-mini-role">{c.role}</div>}
          {c.speechStyle && (
            <div className="character-mini-style">
              语气：{c.speechStyle.slice(0, 50)}
            </div>
          )}
          {c.catchphrases && (
            <div className="character-mini-style">
              口癖：{c.catchphrases.slice(0, 50)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
