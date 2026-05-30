import { CHAPTER_WRITE_PROMPT } from './prompts';

/**
 * Assembles the context package for chapter generation.
 * This is the key anti-drift mechanism.
 */
export function buildChapterContext({ worldview, outline, characters, chapters, currentNodeId }) {
  // Find current outline node
  const currentOutline = findOutlineNode(outline, currentNodeId);
  const outlinePath = getOutlinePath(outline, currentNodeId);

  // Build worldview summary (first 800 chars as quick anchor)
  const worldviewSummary = worldview.length > 800
    ? worldview.slice(0, 800) + '...'
    : worldview;

  // Get previous 3 chapter summaries
  const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);
  const previousSummaries = sortedChapters
    .filter((ch) => ch.summary && ch.order < (currentOutline?.order || Infinity))
    .slice(-3)
    .map((ch) => ch.summary);

  // Build story-so-far from all previous summaries
  const allPreviousSummaries = sortedChapters
    .filter((ch) => ch.summary && ch.order < (currentOutline?.order || Infinity))
    .map((ch) => ch.summary);

  const storySoFar = allPreviousSummaries.length > 0
    ? allPreviousSummaries.join('\n\n---\n\n')
    : '(这是故事的开端)';

  // Build character voice cards
  const characterCards = characters.map((c) => buildCharacterVoiceCard(c));

  // Build outline context
  const parentContext = outlinePath.length > 1
    ? outlinePath.slice(0, -1).map((n) => `[${n.title}] ${n.summary || ''}`).join(' → ')
    : '故事开端';

  const nextChapters = findNextOutlineNodes(outline, currentNodeId, 3);

  // Build the full user prompt
  const userPrompt = buildUserPrompt({
    worldviewSummary,
    parentContext,
    currentOutline,
    nextChapters,
    characterCards,
    storySoFar,
    previousChapterSummary: previousSummaries[previousSummaries.length - 1],
  });

  return {
    system: CHAPTER_WRITE_PROMPT,
    messages: [{ role: 'user', content: userPrompt }],
    contextSize: estimateTokens(userPrompt),
  };
}

export function buildWorldviewPrompt(idea) {
  return [
    {
      role: 'user',
      content: `请根据以下一句话灵感，构建完整的世界观：\n\n${idea}\n\n请用中文输出，内容要详细丰富。`,
    },
  ];
}

export function buildOutlinePrompt(worldview) {
  return [
    {
      role: 'user',
      content: `## 世界观设定\n\n${worldview}\n\n---\n\n请根据以上世界观，生成完整的小说大纲。`,
    },
  ];
}

export function buildCharacterPrompt(worldview, outline) {
  const outlineText = outlineToText(outline);
  return [
    {
      role: 'user',
      content: `## 世界观\n\n${worldview.slice(0, 1500)}\n\n## 大纲\n\n${outlineText}\n\n---\n\n请根据以上世界观和大纲，设计小说的主要角色（5-8个）。每个角色的说话风格必须有明显差异。`,
    },
  ];
}

export function buildSummaryPrompt(chapterContent) {
  return [
    {
      role: 'user',
      content: `## 章节正文\n\n${chapterContent}`,
    },
  ];
}

export function buildConsistencyPrompt(chapter, outline, characters) {
  const charCards = characters.map((c) => buildCharacterVoiceCard(c)).join('\n\n---\n\n');
  const outlineText = outlineToText(outline);
  return [
    {
      role: 'user',
      content: `## 大纲\n\n${outlineText}\n\n## 角色设定\n\n${charCards}\n\n## 待检查章节\n\n${chapter.content}`,
    },
  ];
}

export function buildStorySoFarPrompt(summaries) {
  return [
    {
      role: 'user',
      content: summaries.join('\n\n---\n\n'),
    },
  ];
}

// --- Helpers ---

function findOutlineNode(outline, nodeId) {
  for (const node of outline) {
    if (node.id === nodeId) return node;
    if (node.children) {
      const found = findOutlineNode(node.children, nodeId);
      if (found) return found;
    }
  }
  return null;
}

function getOutlinePath(outline, nodeId, path = []) {
  for (const node of outline) {
    if (node.id === nodeId) return [...path, node];
    if (node.children) {
      const result = getOutlinePath(node.children, nodeId, [...path, node]);
      if (result) return result;
    }
  }
  return null;
}

function findNextOutlineNodes(outline, nodeId, count) {
  const flat = flattenOutline(outline);
  const idx = flat.findIndex((n) => n.id === nodeId);
  if (idx < 0) return [];
  return flat.slice(idx + 1, idx + 1 + count);
}

function flattenOutline(outline) {
  const result = [];
  for (const node of outline) {
    if (!node.children || node.children.length === 0) {
      result.push(node);
    }
    if (node.children) {
      result.push(...flattenOutline(node.children));
    }
  }
  return result;
}

function outlineToText(outline, indent = 0) {
  let text = '';
  for (const node of outline) {
    const prefix = '  '.repeat(indent);
    text += `${prefix}- ${node.title}${node.summary ? ': ' + node.summary : ''}\n`;
    if (node.children) {
      text += outlineToText(node.children, indent + 1);
    }
  }
  return text;
}

function buildCharacterVoiceCard(c) {
  return `### ${c.name}（${c.role || '未知定位'}）
**性格**：${c.personality || '未设定'}
**说话风格**：${c.speechStyle || '未设定'}
**口头禅/常用词**：${c.catchphrases || '未设定'}
**称呼习惯**：${c.addressHabits || '未设定'}
**示例对话**：
${c.exampleDialogues || '未设定'}
**背景**：${c.background || '未设定'}
**动机**：${c.motivations || '未设定'}`;
}

function buildUserPrompt({ worldviewSummary, parentContext, currentOutline, nextChapters, characterCards, storySoFar, previousChapterSummary }) {
  let prompt = '';

  prompt += `## 世界观（简略）\n\n${worldviewSummary}\n\n`;
  prompt += `---\n\n`;
  prompt += `## 当前位置\n\n`;
  prompt += `上级情节：${parentContext}\n\n`;
  prompt += `本章大纲：**${currentOutline?.title || '待定'}**\n`;
  prompt += `本章目标：${currentOutline?.summary || '根据大纲推进故事'}\n\n`;

  if (nextChapters.length > 0) {
    prompt += `后续章节预告（确保本章为后续铺垫）：\n`;
    for (const n of nextChapters) {
      prompt += `- ${n.title}: ${n.summary || ''}\n`;
    }
    prompt += '\n';
  }

  prompt += `---\n\n`;
  prompt += `## 角色声音卡（本章写作必须严格区分每个角色的说话风格！）\n\n`;
  prompt += characterCards.join('\n\n');
  prompt += `\n\n---\n\n`;

  if (previousChapterSummary) {
    prompt += `## 上一章摘要\n\n${previousChapterSummary}\n\n---\n\n`;
  }

  prompt += `## 故事进程\n\n${storySoFar}\n\n`;
  prompt += `---\n\n`;
  prompt += `请根据以上所有信息，写出本章（**${currentOutline?.title || '待定'}**）的完整正文。`;

  return prompt;
}

function estimateTokens(text) {
  // Rough estimate: 1 token ≈ 2.5 Chinese characters or 4 English chars
  const chineseChars = (text.match(/[一-鿿]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 1.5 + otherChars / 3);
}
