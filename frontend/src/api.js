const API_BASE = 'http://localhost:5000/api';


async function handleResponse(res, defaultErrorMsg) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || defaultErrorMsg || 'API request failed');
  }
  return data;
}

// used to populate dropdowns
export async function getGyms() {
  const res = await fetch(`${API_BASE}/gyms`);
  return handleResponse(res, 'Failed to fetch gyms');
}

export async function getPokemon() {
  const res = await fetch(`${API_BASE}/pokemon`);
  return handleResponse(res, 'Failed to fetch Pokémon species');
}

export async function getTrainers() {
  const res = await fetch(`${API_BASE}/trainers`);
  return handleResponse(res, 'Failed to fetch trainers');
}


export async function getRaids(filters = {}) {
  const params = new URLSearchParams();

  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  if (filters.gymId) params.append('gym_id', filters.gymId);
  if (filters.bossId) params.append('boss_pokemon_id', filters.bossId);
  if (filters.tier) params.append('tier', filters.tier);
  if (filters.status) params.append('status', filters.status);
  if (filters.sortBy) params.append('sortBy', filters.sortBy);
  if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

  const res = await fetch(`${API_BASE}/reports/analytics?${params.toString()}`);
  return handleResponse(res, 'Failed to fetch raids');
}

export async function getRaidById(id) {
  const res = await fetch(`${API_BASE}/raids/${id}`);
  return handleResponse(res, 'Failed to fetch raid details');
}

export async function createRaid(raidData) {
  const res = await fetch(`${API_BASE}/raids`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(raidData)
  });
  return handleResponse(res, 'Failed to create raid');
}


export async function updateRaid(id, raidData) {
  const res = await fetch(`${API_BASE}/raids/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(raidData)
  });
  return handleResponse(res, 'Failed to update raid');
}

export async function deleteRaid(id) {
  const res = await fetch(`${API_BASE}/raids/${id}`, {
    method: 'DELETE'
  });
  return handleResponse(res, 'Failed to delete raid');
}
