import { useState, useEffect } from 'react';
import useStore from './store/useStore';
import ProjectList from './components/ProjectList';
import ProjectSetup from './components/ProjectSetup';
import ProjectView from './components/ProjectView';
import SettingsModal from './components/SettingsModal';
import './App.css';

export default function App() {
  const { currentProjectId, loadProjects, error, clearError } = useStore();
  const [page, setPage] = useState('home');
  const [showSettings, setShowSettings] = useState(false);
  const [projectId, setProjectId] = useState(null);

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (currentProjectId) {
      setProjectId(currentProjectId);
    }
  }, [currentProjectId]);

  function handleCreateProject() {
    setProjectId(null);
    setPage('setup');
  }

  function handleOpenProject(id) {
    setProjectId(id);
    setPage('workspace');
  }

  function handleBack() {
    setPage('home');
    setProjectId(null);
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          {page !== 'home' && (
            <button className="btn-back" onClick={handleBack}>
              ← 返回
            </button>
          )}
          <h1 className="app-title">NovelForge</h1>
        </div>
        <button className="btn-settings" onClick={() => setShowSettings(true)}>
          ⚙️
        </button>
      </header>

      {error && (
        <div className="error-toast">
          <span>{error}</span>
          <button onClick={clearError}>×</button>
        </div>
      )}

      <main className="app-main">
        {page === 'home' && (
          <ProjectList
            onCreate={handleCreateProject}
            onOpen={handleOpenProject}
          />
        )}
        {page === 'setup' && (
          <ProjectSetup
            projectId={projectId}
            onComplete={(id) => {
              setProjectId(id);
              setPage('workspace');
            }}
          />
        )}
        {page === 'workspace' && projectId && (
          <ProjectView projectId={projectId} />
        )}
      </main>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  );
}
