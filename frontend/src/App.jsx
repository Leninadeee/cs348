import { useState } from 'react';
import RaidList from './components/RaidList';
import RaidDetail from './components/RaidDetail';
import RaidForm from './components/RaidForm';
import './App.css';

function App() {
  const [view, setView] = useState('list');
  const [selectedRaidId, setSelectedRaidId] = useState(null);
  const [editingRaidData, setEditingRaidData] = useState(null);

  // Navigation handlers
  const handleSelectRaid = (id) => {
    setSelectedRaidId(id);
    setView('detail');
  };

  const handleCreateRaid = () => {
    setEditingRaidData(null);
    setView('form');
  };

  const handleEditRaid = (raidData) => {
    setEditingRaidData(raidData);
    setView('form');
  };

  const handleBackToList = () => {
    setSelectedRaidId(null);
    setEditingRaidData(null);
    setView('list');
  };

  const handleFormSave = (savedRaidId) => {
    setEditingRaidData(null);
    setSelectedRaidId(savedRaidId);
    setView('detail');
  };

  const handleFormCancel = () => {
    if (editingRaidData) {
      setView('detail');
    } else {
      setView('list');
    }
  };

  return (
    <div>
      <header>
        <h1>Pokémon Raid Tracker</h1>
      </header>

      <main>
        {view === 'list' && (
          <RaidList
            onSelectRaid={handleSelectRaid}
            onCreateRaid={handleCreateRaid}
          />
        )}

        {view === 'detail' && (
          <RaidDetail
            raidId={selectedRaidId}
            onBack={handleBackToList}
            onEdit={handleEditRaid}
            onDelete={handleBackToList}
          />
        )}

        {view === 'form' && (
          <RaidForm
            initialData={editingRaidData}
            onSave={handleFormSave}
            onCancel={handleFormCancel}
          />
        )}
      </main>
    </div>
  );
}

export default App;
