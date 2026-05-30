import { create } from 'zustand';
import { saveProject, deleteProjectFromDB, loadAllProjects, saveChapter, saveCharacter, saveOutline, saveWorldview, loadProjectData, deleteCharacterFromDB, deleteChapterFromDB } from '../lib/storage';
import { getProvider, getDefaultProvider } from '../lib/providers';

function loadObj(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveObj(key, obj) {
  localStorage.setItem(key, JSON.stringify(obj));
}

const useStore = create((set, get) => ({
  projects: [],
  currentProjectId: null,

  provider: localStorage.getItem('novel-ai-provider') || getDefaultProvider(),
  apiKeys: loadObj('novel-ai-api-keys', {}),
  providerModels: loadObj('novel-ai-provider-models', {}),

  loading: false,
  error: null,

  getActiveApiKey() {
    const s = get();
    return s.apiKeys[s.provider] || '';
  },

  getActiveModel() {
    const s = get();
    const provider = getProvider(s.provider);
    return s.providerModels[s.provider] || provider.defaultModel;
  },

  setProvider: (p) => {
    localStorage.setItem('novel-ai-provider', p);
    set({ provider: p });
  },

  setApiKey: (providerId, key) => {
    set((state) => {
      const keys = { ...state.apiKeys, [providerId]: key };
      saveObj('novel-ai-api-keys', keys);
      return { apiKeys: keys };
    });
  },

  setProviderModel: (providerId, model) => {
    set((state) => {
      const models = { ...state.providerModels, [providerId]: model };
      saveObj('novel-ai-provider-models', models);
      return { providerModels: models };
    });
  },

  clearError: () => set({ error: null }),

  loadProjects: async () => {
    set({ loading: true, error: null });
    try {
      const projects = await loadAllProjects();
      set({ projects, loading: false });
    } catch (e) {
      set({ error: e.message, loading: false });
    }
  },

  createProject: async (title, idea) => {
    set({ loading: true, error: null });
    try {
      const project = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        title,
        idea,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        worldview: '',
        outline: [],
        characters: [],
        chapters: [],
      };
      await saveProject(project);
      const projects = await loadAllProjects();
      set({ projects, currentProjectId: project.id, loading: false });
      return project;
    } catch (e) {
      set({ error: e.message, loading: false });
    }
  },

  deleteProject: async (id) => {
    try {
      await deleteProjectFromDB(id);
      const projects = await loadAllProjects();
      set({
        projects,
        currentProjectId: get().currentProjectId === id ? null : get().currentProjectId,
      });
    } catch (e) {
      set({ error: e.message });
    }
  },

  setCurrentProject: (id) => {
    set({ currentProjectId: id });
  },

  loadProjectData: async (projectId) => {
    set({ loading: true, error: null });
    try {
      const data = await loadProjectData(projectId);
      return data;
    } catch (e) {
      set({ error: e.message, loading: false });
    }
  },

  updateWorldview: async (projectId, worldview) => {
    try {
      await saveWorldview(projectId, worldview);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, worldview, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  updateOutline: async (projectId, outline) => {
    try {
      await saveOutline(projectId, outline);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, outline, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  addCharacter: async (projectId, character) => {
    try {
      const chars = await saveCharacter(projectId, character);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, characters: chars, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  updateCharacter: async (projectId, character) => {
    try {
      const chars = await saveCharacter(projectId, character);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, characters: chars, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  deleteCharacter: async (projectId, characterId) => {
    try {
      const chars = await deleteCharacterFromDB(projectId, characterId);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, characters: chars, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  addChapter: async (projectId, chapter) => {
    try {
      const chapters = await saveChapter(projectId, chapter);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, chapters, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  updateChapter: async (projectId, chapter) => {
    try {
      const chapters = await saveChapter(projectId, chapter);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, chapters, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },

  deleteChapter: async (projectId, chapterId) => {
    try {
      const chapters = await deleteChapterFromDB(projectId, chapterId);
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? { ...p, chapters, updatedAt: Date.now() } : p
        ),
      }));
    } catch (e) {
      set({ error: e.message });
    }
  },
}));

export default useStore;
