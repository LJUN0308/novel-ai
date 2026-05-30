import { openDB } from 'idb';

const DB_NAME = 'novel-ai-db';
const DB_VERSION = 1;

function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
        projectStore.createIndex('updatedAt', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('chapters')) {
        db.createObjectStore('chapters', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('characters')) {
        db.createObjectStore('characters', { keyPath: 'id' });
      }
    },
  });
}

// Project operations
export async function saveProject(project) {
  const db = await getDb();
  await db.put('projects', project);
}

export async function loadAllProjects() {
  const db = await getDb();
  const projects = await db.getAll('projects');
  return projects.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadProject(projectId) {
  const db = await getDb();
  return db.get('projects', projectId);
}

export async function deleteProjectFromDB(projectId) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (project) {
    const tx = db.transaction(['projects', 'chapters', 'characters'], 'readwrite');
    await tx.objectStore('projects').delete(projectId);
    for (const ch of (project.chapters || [])) {
      await tx.objectStore('chapters').delete(ch.id);
    }
    for (const c of (project.characters || [])) {
      await tx.objectStore('characters').delete(c.id);
    }
    await tx.done;
  }
}

// Worldview
export async function saveWorldview(projectId, worldview) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (project) {
    project.worldview = worldview;
    project.updatedAt = Date.now();
    await db.put('projects', project);
  }
}

// Outline
export async function saveOutline(projectId, outline) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (project) {
    project.outline = outline;
    project.updatedAt = Date.now();
    await db.put('projects', project);
  }
}

// Character operations (stored both inline and in separate store)
export async function saveCharacter(projectId, character) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (!project) return [];
  const chars = project.characters || [];
  const idx = chars.findIndex((c) => c.id === character.id);
  if (idx >= 0) {
    chars[idx] = character;
  } else {
    chars.push(character);
  }
  project.characters = chars;
  project.updatedAt = Date.now();
  await db.put('projects', project);
  await db.put('characters', character);
  return chars;
}

export async function deleteCharacterFromDB(projectId, characterId) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (!project) return [];
  project.characters = (project.characters || []).filter((c) => c.id !== characterId);
  project.updatedAt = Date.now();
  await db.put('projects', project);
  await db.delete('characters', characterId);
  return project.characters;
}

// Chapter operations
export async function saveChapter(projectId, chapter) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (!project) return [];
  const chapters = project.chapters || [];
  const idx = chapters.findIndex((c) => c.id === chapter.id);
  if (idx >= 0) {
    chapters[idx] = chapter;
  } else {
    chapters.push(chapter);
  }
  project.chapters = chapters;
  project.updatedAt = Date.now();
  await db.put('projects', project);
  await db.put('chapters', chapter);
  return chapters;
}

export async function deleteChapterFromDB(projectId, chapterId) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (!project) return [];
  project.chapters = (project.chapters || []).filter((c) => c.id !== chapterId);
  project.updatedAt = Date.now();
  await db.put('projects', project);
  await db.delete('chapters', chapterId);
  return project.chapters;
}

export async function loadProjectData(projectId) {
  const db = await getDb();
  const project = await db.get('projects', projectId);
  if (!project) return null;
  return {
    worldview: project.worldview || '',
    outline: project.outline || [],
    characters: project.characters || [],
    chapters: project.chapters || [],
  };
}
