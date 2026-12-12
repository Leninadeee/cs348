import { useState, useEffect } from 'react';
import { getGyms, getPokemon, getTrainers, createRaid, updateRaid } from '../api';

function RaidForm({ initialData, onSave, onCancel }) {
  const isEditing = Boolean(initialData && initialData.id);

  const [gyms, setGyms] = useState([]);
  const [pokemonList, setPokemonList] = useState([]);
  const [allTrainers, setAllTrainers] = useState([]);

  const [date, setDate] = useState(
    initialData?.date || new Date().toISOString().split('T')[0]
  );
  const [time, setTime] = useState(
    initialData?.time ? initialData.time.slice(0, 5) : '12:00'
  );
  const [tier, setTier] = useState(initialData?.tier || 5);
  const [status, setStatus] = useState(initialData?.status || 'Scheduled');
  const [gymId, setGymId] = useState(initialData?.gym_id || '');
  const [bossPokemonId, setBossPokemonId] = useState(
    initialData?.boss_pokemon_id || ''
  );
  const [damageDealt, setDamageDealt] = useState(
    initialData?.damage_dealt !== undefined ? initialData.damage_dealt : 0
  );
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(
    initialData?.time_taken_seconds !== null && initialData?.time_taken_seconds !== undefined
      ? initialData.time_taken_seconds
      : ''
  );

  const [participants, setParticipants] = useState(
    initialData?.participants || []
  );

  const [selectedTrainerId, setSelectedTrainerId] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getGyms(), getPokemon(), getTrainers()])
      .then(([gymsData, pokemonData, trainersData]) => {
        setGyms(gymsData);
        setPokemonList(pokemonData);
        setAllTrainers(trainersData);

        if (!isEditing) {
          if (gymsData.length > 0 && !gymId) setGymId(gymsData[0].gym_id);
          if (pokemonData.length > 0 && !bossPokemonId)
            setBossPokemonId(pokemonData[0].pokemon_id);
        }
      })
      .catch((err) => {
        console.error('Error loading form options:', err);
        setError('Failed to load gyms, Pokemon, or trainers.');
      });
  }, [isEditing]);

  const handleAddTrainer = () => {
    if (!selectedTrainerId) return;

    const trainerToAdd = allTrainers.find(
      (t) => String(t.trainer_id) === String(selectedTrainerId)
    );
    if (!trainerToAdd) return;

    if (participants.some((p) => p.trainer_id === trainerToAdd.trainer_id)) {
      alert('Trainer is already added to this raid.');
      return;
    }

    setParticipants([
      ...participants,
      {
        trainer_id: trainerToAdd.trainer_id,
        username: trainerToAdd.username,
        team: trainerToAdd.team,
        trainer_level: trainerToAdd.trainer_level,
        fainted_pokemon_count: 0
      }
    ]);
    setSelectedTrainerId('');
  };

  const handleRemoveTrainer = (trainerId) => {
    setParticipants(participants.filter((p) => p.trainer_id !== trainerId));
  };

  const handleFaintCountChange = (trainerId, count) => {
    const val = Math.max(0, parseInt(count, 10) || 0);
    setParticipants(
      participants.map((p) =>
        p.trainer_id === trainerId ? { ...p, fainted_pokemon_count: val } : p
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      date,
      time: time.length === 5 ? `${time}:00` : time,
      tier: Number(tier),
      status,
      gym_id: Number(gymId),
      boss_pokemon_id: Number(bossPokemonId),
      damage_dealt: Number(damageDealt) || 0,
      time_taken_seconds:
        timeTakenSeconds === '' || timeTakenSeconds === null
          ? null
          : Number(timeTakenSeconds),
      participants: participants.map((p) => ({
        trainer_id: p.trainer_id,
        fainted_pokemon_count: Number(p.fainted_pokemon_count) || 0
      }))
    };

    try {
      const data = isEditing
        ? await updateRaid(initialData.id, payload)
        : await createRaid(payload);

      const savedId = isEditing ? initialData.id : data.raidId;
      onSave(savedId);
    } catch (err) {
      console.error('Error saving raid:', err);
      setError(err.message);
      setSaving(false);
    }
  };

  const availableTrainers = allTrainers.filter(
    (t) => !participants.some((p) => p.trainer_id === t.trainer_id)
  );

  return (
    <div className="detail-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{isEditing ? `Edit Raid` : 'Create New Raid'}</h2>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>

      {error && <p style={{ color: 'red', margin: '8px 0' }}>Error: {error}</p>}

      <form onSubmit={handleSubmit}>
        {/* Main Raid Fields */}
        <div className="form-grid">
          <div className="filter-group">
            <label>Raid Boss</label>
            <select
              value={bossPokemonId}
              onChange={(e) => setBossPokemonId(e.target.value)}
              required
            >
              <option value="">Select Boss...</option>
              {pokemonList.map((p) => (
                <option key={p.pokemon_id} value={p.pokemon_id}>
                  {p.name} ({p.primary_type})
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Tier (1–5)</label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              required
            >
              <option value="1">Tier 1</option>
              <option value="2">Tier 2</option>
              <option value="3">Tier 3</option>
              <option value="4">Tier 4</option>
              <option value="5">Tier 5</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Gym Location</label>
            <select
              value={gymId}
              onChange={(e) => setGymId(e.target.value)}
              required
            >
              <option value="">Select Gym...</option>
              {gyms.map((g) => (
                <option key={g.gym_id} value={g.gym_id}>
                  {g.gym_name} ({g.region})
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              required
            >
              <option value="Scheduled">Scheduled</option>
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="filter-group">
            <label>Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>

          <div className="filter-group">
            <label>Total Damage Dealt</label>
            <input
              type="number"
              min="0"
              value={damageDealt}
              onChange={(e) => setDamageDealt(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>Time Taken (seconds)</label>
            <input
              type="number"
              min="0"
              placeholder=""
              value={timeTakenSeconds}
              onChange={(e) => setTimeTakenSeconds(e.target.value)}
            />
          </div>
        </div>

        {/* Participating Trainers Section */}
        <div className="detail-section">
          <h3>Participating Trainers ({participants.length})</h3>

          {/* Add trainer row */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
            <select
              value={selectedTrainerId}
              onChange={(e) => setSelectedTrainerId(e.target.value)}
              style={{ padding: '6px', fontSize: '13px' }}
            >
              <option value="">-- Select Trainer to Add --</option>
              {availableTrainers.map((t) => (
                <option key={t.trainer_id} value={t.trainer_id}>
                  {t.username} (Lv. {t.trainer_level}, {t.team})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleAddTrainer}
              disabled={!selectedTrainerId}
            >
              + Add Trainer
            </button>
          </div>

          {participants.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#666' }}>No trainers added yet.</p>
          ) : (
            <table className="participants-table">
              <thead>
                <tr>
                  <th>Trainer</th>
                  <th>Level</th>
                  <th>Team</th>
                  <th>Fainted Pokémon</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.trainer_id}>
                    <td><strong>{p.username}</strong></td>
                    <td>Lv. {p.trainer_level}</td>
                    <td>{p.team}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="6"
                        value={p.fainted_pokemon_count}
                        onChange={(e) =>
                          handleFaintCountChange(p.trainer_id, e.target.value)
                        }
                        style={{ width: '60px', padding: '4px' }}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleRemoveTrainer(p.trainer_id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Submit Actions */}
        <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Raid'}
          </button>
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default RaidForm;
