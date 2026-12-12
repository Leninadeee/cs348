require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { initDB } = db;

const app = express();
app.use(cors());
app.use(express.json());

// get gyms
app.get('/api/gyms', async (req, res) => {
  try {
    const [gyms] = await db.query('SELECT * FROM Gyms ORDER BY gym_name ASC');
    res.json(gyms);
  } catch (err) {
    console.error('Error fetching gyms:', err);
    res.status(500).json({ error: 'Failed to fetch gyms' });
  }
});

// get pokemon bosses
app.get('/api/pokemon', async (req, res) => {
  try {
    const [pokemon] = await db.query('SELECT * FROM PokemonSpecies ORDER BY name ASC');
    res.json(pokemon);
  } catch (err) {
    console.error('Error fetching pokemon:', err);
    res.status(500).json({ error: 'Failed to fetch pokemon species' });
  }
});

// get trainers
app.get('/api/trainers', async (req, res) => {
  try {
    const [trainers] = await db.query('SELECT * FROM Trainers ORDER BY username ASC');
    res.json(trainers);
  } catch (err) {
    console.error('Error fetching trainers:', err);
    res.status(500).json({ error: 'Failed to fetch trainers' });
  }
});

// get all raids
app.get('/api/raids', async (req, res) => {
  const { sortBy, sortOrder } = req.query;

  const columnTable = {
    id: 'r.id',
    boss_name: 'p.name',
    tier: 'r.tier',
    gym_name: 'g.gym_name',
    date: 'r.date',
    damage_dealt: 'r.damage_dealt',
    time_taken_seconds: 'r.time_taken_seconds',
    participant_count: 'participant_count'
  };

  const sortKey = sortBy && columnTable[sortBy] ? sortBy : 'id';
  const orderColumn = columnTable[sortKey];
  const direction = (sortOrder || '').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  try {
    const sql = `
      SELECT 
        r.id, DATE_FORMAT(r.date, '%Y-%m-%d') AS date, r.time, r.tier, r.status,
        r.gym_id, g.gym_name, g.region, r.boss_pokemon_id, p.name AS boss_name,
        p.primary_type AS boss_type, r.damage_dealt, r.time_taken_seconds,
        COUNT(rp.trainer_id) AS participant_count
      FROM Raids r
      JOIN Gyms g ON r.gym_id = g.gym_id
      JOIN PokemonSpecies p ON r.boss_pokemon_id = p.pokemon_id
      LEFT JOIN RaidParticipants rp ON r.id = rp.raid_id
      GROUP BY r.id, g.gym_name, g.region, p.name, p.primary_type
      ORDER BY ${orderColumn} ${direction}, r.id DESC;
    `;
    const [raids] = await db.query(sql);
    res.json(raids);
  } catch (err) {
    console.error('Error fetching raids:', err);
    res.status(500).json({ error: 'Failed to fetch raids' });
  }
});

// get raid by id
app.get('/api/raids/:id', async (req, res) => {
  const raidId = req.params.id;
  let connection;
  try {
    connection = await db.getConnection();
    await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    await connection.query('START TRANSACTION READ ONLY');

    const [raidRows] = await connection.query(`
      SELECT 
        r.id, DATE_FORMAT(r.date, '%Y-%m-%d') AS date, r.time, r.tier,
        r.status, r.gym_id, g.gym_name, g.region, r.boss_pokemon_id,
        p.name AS boss_name, p.primary_type AS boss_type, r.damage_dealt,
        r.time_taken_seconds
      FROM Raids r
      JOIN Gyms g ON r.gym_id = g.gym_id
      JOIN PokemonSpecies p ON r.boss_pokemon_id = p.pokemon_id
      WHERE r.id = ?
    `, [raidId]);

    if (raidRows.length === 0) {
      await connection.commit();
      return res.status(404).json({ error: 'Raid not found' });
    }

    // get participants for this raid
    const [participants] = await connection.query(`
      SELECT 
        rp.trainer_id, t.username, t.trainer_level, t.team, rp.fainted_pokemon_count
      FROM RaidParticipants rp
      JOIN Trainers t ON rp.trainer_id = t.trainer_id
      WHERE rp.raid_id = ?
      ORDER BY t.username ASC
    `, [raidId]);

    await connection.commit();

    res.json({
      ...raidRows[0],
      participants
    });
  } catch (err) {
    if (connection) await connection.rollback().catch(() => {});
    console.error('Error fetching raid details:', err);
    res.status(500).json({ error: 'Failed to fetch raid details' });
  } finally {
    if (connection) connection.release();
  }
});

// create a raid
app.post('/api/raids', async (req, res) => {
  const {
    date,
    time,
    tier,
    status = 'Scheduled',
    gym_id,
    boss_pokemon_id,
    damage_dealt = 0,
    time_taken_seconds = null,
    participants = []
  } = req.body;

  if (!date || !time || !tier || !gym_id || !boss_pokemon_id) {
    return res.status(400).json({ error: 'Missing required raid fields' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [result] = await connection.query(`
      INSERT INTO Raids (date, time, tier, status, gym_id, boss_pokemon_id, damage_dealt, time_taken_seconds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [date, time, tier, status, gym_id, boss_pokemon_id, damage_dealt, time_taken_seconds]);

    const newRaidId = result.insertId;

    if (Array.isArray(participants) && participants.length > 0) {
      const participantValues = participants.map(p => [
        newRaidId,
        p.trainer_id,
        p.fainted_pokemon_count || 0
      ]);

      await connection.query(`
        INSERT INTO RaidParticipants (raid_id, trainer_id, fainted_pokemon_count)
        VALUES ?
      `, [participantValues]);
    }

    await connection.commit();
    res.status(201).json({ message: 'Raid created successfully', raidId: newRaidId });
  } catch (err) {
    await connection.rollback();
    console.error('Error creating raid:', err);
    res.status(500).json({ error: 'Failed to create raid', details: err.message });
  } finally {
    connection.release();
  }
});

// update raid by id
app.put('/api/raids/:id', async (req, res) => {
  const raidId = req.params.id;
  const {
    date,
    time,
    tier,
    status,
    gym_id,
    boss_pokemon_id,
    damage_dealt,
    time_taken_seconds,
    participants
  } = req.body;

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(`
      UPDATE Raids
      SET 
        date = COALESCE(?, date),
        time = COALESCE(?, time),
        tier = COALESCE(?, tier),
        status = COALESCE(?, status),
        gym_id = COALESCE(?, gym_id),
        boss_pokemon_id = COALESCE(?, boss_pokemon_id),
        damage_dealt = COALESCE(?, damage_dealt),
        time_taken_seconds = ?
      WHERE id = ?
    `, [date, time, tier, status, gym_id, boss_pokemon_id, damage_dealt, time_taken_seconds, raidId]);

    if (Array.isArray(participants)) {
      await connection.query('DELETE FROM RaidParticipants WHERE raid_id = ?', [raidId]);

      if (participants.length > 0) {
        const participantValues = participants.map(p => [
          raidId,
          p.trainer_id,
          p.fainted_pokemon_count || 0
        ]);

        await connection.query(`
          INSERT INTO RaidParticipants (raid_id, trainer_id, fainted_pokemon_count)
          VALUES ?
        `, [participantValues]);
      }
    }

    await connection.commit();
    res.json({ message: 'Raid updated successfully', raidId });
  } catch (err) {
    await connection.rollback();
    console.error('Error updating raid:', err);
    res.status(500).json({ error: 'Failed to update raid', details: err.message });
  } finally {
    connection.release();
  }
});

// delete raid
app.delete('/api/raids/:id', async (req, res) => {
  const raidId = req.params.id;
  try {
    const [result] = await db.query('DELETE FROM Raids WHERE id = ?', [raidId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Raid not found' });
    }

    res.json({ message: 'Raid deleted successfully', raidId });
  } catch (err) {
    console.error('Error deleting raid:', err);
    res.status(500).json({ error: 'Failed to delete raid' });
  }
});

// get raids report
app.get('/api/reports/analytics', async (req, res) => {
  const { startDate, endDate, gym_id, boss_pokemon_id, tier, status, sortBy, sortOrder } = req.query;

  const columnTable = {
    id: 'r.id',
    boss_name: 'p.name',
    tier: 'r.tier',
    gym_name: 'g.gym_name',
    date: 'r.date',
    damage_dealt: 'r.damage_dealt',
    time_taken_seconds: 'r.time_taken_seconds',
    participant_count: 'participant_count'
  };

  const sortKey = sortBy && columnTable[sortBy] ? sortBy : 'id';
  const orderColumn = columnTable[sortKey];
  const direction = (sortOrder || '').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  // Build where clause
  const whereConditions = [];
  const queryParams = [];

  if (startDate) {
    whereConditions.push('r.date >= ?');
    queryParams.push(startDate);
  }
  if (endDate) {
    whereConditions.push('r.date <= ?');
    queryParams.push(endDate);
  }
  if (gym_id) {
    whereConditions.push('r.gym_id = ?');
    queryParams.push(gym_id);
  }
  if (boss_pokemon_id) {
    whereConditions.push('r.boss_pokemon_id = ?');
    queryParams.push(boss_pokemon_id);
  }
  if (tier) {
    whereConditions.push('r.tier = ?');
    queryParams.push(tier);
  }
  if (status) {
    whereConditions.push('r.status = ?');
    queryParams.push(status);
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

  let connection;
  try {
    connection = await db.getConnection();
    await connection.query('START TRANSACTION READ ONLY');

    const metricsSql = `
      SELECT 
        COUNT(*) AS total_raids,
        COUNT(CASE WHEN r.status = 'Won' THEN 1 END) AS won_raids,
        COUNT(CASE WHEN r.status = 'Lost' THEN 1 END) AS lost_raids,
        COUNT(CASE WHEN r.status = 'Scheduled' THEN 1 END) AS scheduled_raids,
        ROUND(
          IFNULL((COUNT(CASE WHEN r.status = 'Won' THEN 1 END) / NULLIF(COUNT(*), 0)) * 100, 0),
          2
        ) AS win_rate_percentage,
        ROUND(AVG(CASE WHEN r.status = 'Won' THEN r.time_taken_seconds END), 1) AS avg_completion_time_seconds,
        ROUND(AVG(r.damage_dealt), 1) AS avg_damage_dealt
      FROM Raids r
      ${whereClause}
    `;

    const [metricsRows] = await connection.query(metricsSql, queryParams);

    const faintsSql = `
      SELECT 
        ROUND(IFNULL(AVG(sub.total_faints_in_raid), 0), 2) AS avg_trainer_faints_per_raid
      FROM (
        SELECT 
          r.id,
          COALESCE(SUM(rp.fainted_pokemon_count), 0) AS total_faints_in_raid
        FROM Raids r
        LEFT JOIN RaidParticipants rp ON r.id = rp.raid_id
        ${whereClause}
        GROUP BY r.id
      ) sub;
    `;
    const [faintsRows] = await connection.query(faintsSql, queryParams);

    const listSql = `
      SELECT 
        r.id, DATE_FORMAT(r.date, '%Y-%m-%d') AS date, r.time, r.tier, r.status,
        g.gym_name, p.name AS boss_name, r.damage_dealt, r.time_taken_seconds,
        COALESCE(SUM(rp.fainted_pokemon_count), 0) AS total_faints,
        COUNT(rp.trainer_id) AS participant_count
      FROM Raids r
      JOIN Gyms g ON r.gym_id = g.gym_id
      JOIN PokemonSpecies p ON r.boss_pokemon_id = p.pokemon_id
      LEFT JOIN RaidParticipants rp ON r.id = rp.raid_id
      ${whereClause}
      GROUP BY r.id, g.gym_name, p.name
      ORDER BY ${orderColumn} ${direction}, r.id DESC;
    `;
    const [filteredRaids] = await connection.query(listSql, queryParams);

    await connection.commit();

    res.json({
      summary: {
        total_raids: metricsRows[0].total_raids || 0,
        won_raids: metricsRows[0].won_raids || 0,
        lost_raids: metricsRows[0].lost_raids || 0,
        scheduled_raids: metricsRows[0].scheduled_raids || 0,
        win_rate_percentage: Number(metricsRows[0].win_rate_percentage) || 0,
        avg_completion_time_seconds: metricsRows[0].avg_completion_time_seconds !== null ? Number(metricsRows[0].avg_completion_time_seconds) : null,
        avg_damage_dealt: Number(metricsRows[0].avg_damage_dealt) || 0,
        avg_trainer_faints_per_raid: Number(faintsRows[0].avg_trainer_faints_per_raid) || 0
      },
      raids: filteredRaids
    });
  } catch (err) {
    if (connection) await connection.rollback().catch(() => {});
    console.error('Error computing analytics:', err);
    res.status(500).json({ error: 'Failed to compute analytics', details: err.message });
  } finally {
    if (connection) connection.release();
  }
});


const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await initDB();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
