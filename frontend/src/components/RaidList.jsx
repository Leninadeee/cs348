import { useState, useEffect } from 'react';
import { getGyms, getPokemon, getRaids } from '../api';

function RaidList({ onSelectRaid, onCreateRaid }) {
  const [gyms, setGyms] = useState([]);
  const [pokemonList, setPokemonList] = useState([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [gymId, setGymId] = useState('');
  const [bossId, setBossId] = useState('');
  const [tier, setTier] = useState('');
  const [status, setStatus] = useState('');

  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('ASC');

  const [raids, setRaids] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getGyms()
      .then((data) => setGyms(data))
      .catch((err) => console.error('Error fetching gyms:', err));

    getPokemon()
      .then((data) => setPokemonList(data))
      .catch((err) => console.error('Error fetching pokemon:', err));

    fetchRaids({}, 'id', 'ASC');
  }, []);

  const fetchRaids = (filters = {}, activeSortBy = sortBy, activeSortOrder = sortOrder) => {
    setLoading(true);
    setError(null);

    getRaids({
      ...filters,
      sortBy: activeSortBy,
      sortOrder: activeSortOrder
    })
      .then((data) => {
        setRaids(data.raids || []);
        setSummary(data.summary || null);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRaids({ startDate, endDate, gymId, bossId, tier, status }, sortBy, sortOrder);
  };

  const handleReset = () => {
    setStartDate('');
    setEndDate('');
    setGymId('');
    setBossId('');
    setTier('');
    setStatus('');
    setSortBy('id');
    setSortOrder('ASC');
    fetchRaids({}, 'id', 'ASC');
  };

  const handleSort = (columnKey) => {
    let newOrder = 'ASC';
    if (sortBy === columnKey) {
      newOrder = sortOrder === 'ASC' ? 'DESC' : 'ASC';
    }
    setSortBy(columnKey);
    setSortOrder(newOrder);
    fetchRaids({ startDate, endDate, gymId, bossId, tier, status }, columnKey, newOrder);
  };

  const renderSortIndicator = (columnKey) => {
    if (sortBy === columnKey) {
      return sortOrder === 'ASC' ? ' ▲' : ' ▼';
    }
    return '';
  };

  return (
    <div>
      {/* Topbar Filter Options */}
      <form className="filter-bar" onSubmit={handleSearch}>
        <div className="filter-group">
          <label>Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Gym</label>
          <select
            className="gym-select"
            value={gymId}
            onChange={(e) => setGymId(e.target.value)}
          >
            <option value="">All Gyms</option>
            {gyms.map((gym) => (
              <option key={gym.gym_id} value={gym.gym_id}>
                {gym.gym_name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Raid Boss</label>
          <select value={bossId} onChange={(e) => setBossId(e.target.value)}>
            <option value="">All Bosses</option>
            {pokemonList.map((p) => (
              <option key={p.pokemon_id} value={p.pokemon_id}>
                {p.name} ({p.primary_type})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Tier</label>
          <select value={tier} onChange={(e) => setTier(e.target.value)}>
            <option value="">All Tiers</option>
            <option value="1">Tier 1</option>
            <option value="2">Tier 2</option>
            <option value="3">Tier 3</option>
            <option value="4">Tier 4</option>
            <option value="5">Tier 5</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Won">Won</option>
            <option value="Lost">Lost</option>
          </select>
        </div>

        <button type="submit">Search</button>
        <button type="button" className="btn-secondary" onClick={handleReset}>
          Reset
        </button>
        <button
          type="button"
          onClick={onCreateRaid}
          style={{ marginLeft: 'auto' }}
        >
          Create Raid
        </button>
      </form>

      {/* Summary Stats Banner */}
      {summary && (
        <div className="summary-bar">
          <div className="summary-item">
            <span>Total Raids</span>
            <strong>{summary.total_raids}</strong>
          </div>
          <div className="summary-item">
            <span>Win Rate</span>
            <strong>{summary.win_rate_percentage}%</strong>
          </div>
          <div className="summary-item">
            <span>Avg Completion Time</span>
            <strong>
              {summary.avg_completion_time_seconds !== null
                ? `${summary.avg_completion_time_seconds}s`
                : 'N/A'}
            </strong>
          </div>
          <div className="summary-item">
            <span>Avg Damage Dealt</span>
            <strong>{summary.avg_damage_dealt.toLocaleString()}</strong>
          </div>
          <div className="summary-item">
            <span>Avg Trainer Faints</span>
            <strong>{summary.avg_trainer_faints_per_raid}</strong>
          </div>
        </div>
      )}

      {/* Error Indicator */}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {/* Empty State */}
      {!loading && !error && raids.length === 0 && (
        <p>No raids found.</p>
      )}

      {/* Single-lined Table with Transparent Loading Effect */}
      {raids.length > 0 && (
        <div className={`raids-table-container ${loading ? 'table-loading' : ''}`}>
          <table className="raids-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('id')} title="Sort by ID">
                  ID{renderSortIndicator('id')}
                </th>
                <th onClick={() => handleSort('boss_name')} title="Sort by Pokémon">
                  Boss Pokémon{renderSortIndicator('boss_name')}
                </th>
                <th onClick={() => handleSort('tier')} title="Sort by tier">
                  Tier{renderSortIndicator('tier')}
                </th>
                <th onClick={() => handleSort('gym_name')} title="Sort by gym">
                  Gym Name{renderSortIndicator('gym_name')}
                </th>
                <th onClick={() => handleSort('date')} title="Sort by date">
                  Date{renderSortIndicator('date')}
                </th>
                <th onClick={() => handleSort('damage_dealt')} title="Sort by damage">
                  Dmg Dealt{renderSortIndicator('damage_dealt')}
                </th>
                <th onClick={() => handleSort('time_taken_seconds')} title="Sort by time">
                  Time Taken{renderSortIndicator('time_taken_seconds')}
                </th>
                <th onClick={() => handleSort('participant_count')} title="Sort by participant count">
                  Number Participants{renderSortIndicator('participant_count')}
                </th>
              </tr>
            </thead>
            <tbody>
              {raids.map((raid) => (
                <tr
                  key={raid.id}
                  className="raid-row"
                  onClick={() => onSelectRaid(raid.id)}
                  title="Click to view raid"
                >
                  <td>{raid.id}</td>
                  <td><strong>{raid.boss_name}</strong></td>
                  <td>Tier {raid.tier}</td>
                  <td>{raid.gym_name}</td>
                  <td>{raid.date}</td>
                  <td>{raid.damage_dealt ? raid.damage_dealt.toLocaleString() : 0}</td>
                  <td>
                    {raid.time_taken_seconds !== null
                      ? `${raid.time_taken_seconds}s`
                      : 'N/A'}
                  </td>
                  <td>{raid.participant_count || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default RaidList;
