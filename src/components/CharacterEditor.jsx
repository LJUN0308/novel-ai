import { useState } from 'react';

export default function CharacterEditor({ character, projectId, onClose, onSave }) {
  const [char, setChar] = useState({ ...character });

  function handleChange(field, value) {
    setChar({ ...char, [field]: value });
  }

  function handleSave() {
    onSave(char);
    onClose();
  }

  return (
    <div className="character-editor" onClick={onClose}>
      <div className="character-editor-content" onClick={(e) => e.stopPropagation()}>
        <h2>编辑角色</h2>

        <div className="form-group">
          <label>姓名</label>
          <input type="text" value={char.name || ''} onChange={(e) => handleChange('name', e.target.value)} />
        </div>

        <div className="form-group">
          <label>角色定位（主角/反派/配角/导师等）</label>
          <input type="text" value={char.role || ''} onChange={(e) => handleChange('role', e.target.value)} />
        </div>

        <div className="form-group">
          <label>外貌年龄</label>
          <input type="text" value={char.appearance || ''} onChange={(e) => handleChange('appearance', e.target.value)} placeholder="外貌特征 + 年龄" />
        </div>

        <div className="form-group">
          <label>性格特质（至少3个，包含矛盾和对立）</label>
          <textarea value={char.personality || ''} onChange={(e) => handleChange('personality', e.target.value)} rows={2} />
        </div>

        <div className="form-group">
          <label>价值观与信念</label>
          <textarea value={char.values || ''} onChange={(e) => handleChange('values', e.target.value)} rows={2} />
        </div>

        <div className="form-group">
          <label>恐惧与弱点</label>
          <input type="text" value={char.fears || ''} onChange={(e) => handleChange('fears', e.target.value)} />
        </div>

        <div className="form-group">
          <label>欲望与动机</label>
          <textarea value={char.motivations || ''} onChange={(e) => handleChange('motivations', e.target.value)} rows={2} />
        </div>

        <div className="form-group">
          <label>成长弧</label>
          <input type="text" value={char.growthArc || ''} onChange={(e) => handleChange('growthArc', e.target.value)} placeholder="这个角色在故事中如何变化？" />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '16px 0' }} />

        <div className="form-group">
          <label>说话语气特点（冷漠/热情/讽刺/温柔/暴躁等）</label>
          <input type="text" value={char.speechStyle || ''} onChange={(e) => handleChange('speechStyle', e.target.value)} />
        </div>

        <div className="form-group">
          <label>说话节奏（简短/啰嗦/跳跃/沉稳）</label>
          <input type="text" value={char.speechRhythm || ''} onChange={(e) => handleChange('speechRhythm', e.target.value)} />
        </div>

        <div className="form-group">
          <label>口头禅/常用词（至少2个）</label>
          <input type="text" value={char.catchphrases || ''} onChange={(e) => handleChange('catchphrases', e.target.value)} />
        </div>

        <div className="form-group">
          <label>称呼习惯（如何称呼他人）</label>
          <input type="text" value={char.addressHabits || ''} onChange={(e) => handleChange('addressHabits', e.target.value)} />
        </div>

        <div className="form-group">
          <label>沉默与表达（话多/话少？什么时候沉默/爆发？）</label>
          <input type="text" value={char.speechExpression || ''} onChange={(e) => handleChange('speechExpression', e.target.value)} />
        </div>

        <div className="form-group">
          <label>示例对话（3-5句，展示说话风格）</label>
          <textarea value={char.exampleDialogues || ''} onChange={(e) => handleChange('exampleDialogues', e.target.value)} rows={4} />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '16px 0' }} />

        <div className="form-group">
          <label>背景故事</label>
          <textarea value={char.background || ''} onChange={(e) => handleChange('background', e.target.value)} rows={4} />
        </div>

        <div className="form-group">
          <label>备注</label>
          <textarea value={char.notes || ''} onChange={(e) => handleChange('notes', e.target.value)} rows={2} />
        </div>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>取消</button>
          <button className="btn-primary" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  );
}
