import { useState, useEffect } from 'react';
import { getRaidById, deleteRaid } from '../api';

function RaidDetail({ raidId, onBack, onEdit, onDelete }) {
  const [raid, setRaid] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    getRaidById(raidId)
      .then((data) => {
        setRaid(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [raidId]);

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete Raid ${raidId}?`)) return;
    try {
      await deleteRaid(raidId);
      onDelete();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <p>Loading raid details...</p>;
  if (error) return (
    <div>
      <p style={{ color: 'red' }}>Error: {error}</p>
      <button onClick={onBack}>Back to Raids</button>
    </div>
  );
  if (!raid) return null;

  return (
    <div className="detail-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <button className="btn-secondary" onClick={onBack}>
          Back to Raids
        </button>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => onEdit(raid)}>
            Edit Raid
          </button>
          <button className="btn-danger" onClick={handleDelete}>
            Delete Raid
          </button>
        </div>
      </div>

      <h2>
        Raid {raid.id}: {raid.boss_name}
      </h2>

      {/* Main Raid Attributes */}
      <table className="attribute-table">
        <tbody>
          <tr>
            <th>Raid ID</th>
            <td>{raid.id}</td>
          </tr>
          <tr>
            <th>Status</th>
            <td>
              <span className={`status-badge status-${raid.status}`}>
                {raid.status}
              </span>
            </td>
          </tr>
          <tr>
            <th>Boss Pokémon</th>
            <td>
              {raid.boss_name} ({raid.boss_type})
            </td>
          </tr>
          <tr>
            <th>Tier</th>
            <td>{raid.tier}</td>
          </tr>
          <tr>
            <th>Date & Time</th>
            <td>{raid.date} at {raid.time}</td>
          </tr>
          <tr>
            <th>Gym</th>
            <td>{raid.gym_name} ({raid.region})</td>
          </tr>
          <tr>
            <th>Total Damage Dealt</th>
            <td>{raid.damage_dealt ? raid.damage_dealt.toLocaleString() : 0}</td>
          </tr>
          <tr>
            <th>Time Taken</th>
            <td>{raid.time_taken_seconds !== null ? `${raid.time_taken_seconds} seconds` : 'N/A'}</td>
          </tr>
        </tbody>
      </table>

      {/* Participating Trainers Section */}
      <div className="detail-section">
        <h3>Participating Trainers</h3>
        {(!raid.participants || raid.participants.length === 0) ? (
          <p style={{ fontSize: '13px', color: '#666' }}>No participating trainers recorded.</p>
        ) : (
          <table className="participants-table">
            <thead>
              <tr>
                <th>Trainer</th>
                <th>Level</th>
                <th>Team</th>
                <th>Fainted Pokémon</th>
              </tr>
            </thead>
            <tbody>
              {raid.participants.map((p) => (
                <tr key={p.trainer_id}>
                  <td><strong>{p.username}</strong></td>
                  <td>Lv. {p.trainer_level}</td>
                  <td>{p.team}</td>
                  <td>{p.fainted_pokemon_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default RaidDetail;
