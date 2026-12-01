const express = require('express');
const router = express.Router();
const pool = require('../server/db');

// Get users & trips + auto-seed 8 seats if a trip has none
router.get('/bootstrap', async (req, res) => {
  try {
    const users = await pool.query('SELECT * FROM users ORDER BY id');
    const trips = await pool.query('SELECT * FROM trips ORDER BY id');

    for (const trip of trips.rows) {
      const existingSeats = await pool.query('SELECT id FROM seats WHERE trip_id = $1', [trip.id]);
      if (existingSeats.rows.length === 0) {
        const codes = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'];
        for (let i = 0; i < codes.length; i++) {
          const seatType = i === 0 ? 'STAFF' : i === 1 ? 'WOMEN' : 'GENERAL';
          await pool.query(
            'INSERT INTO seats (trip_id, seat_code, seat_type, status) VALUES ($1, $2, $3, $4)',
            [trip.id, codes[i], seatType, 'AVAILABLE']
          );
        }
      }
    }

    res.json({ users: users.rows, trips: trips.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle booking enabled/disabled for a trip
router.patch('/trips/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE trips SET booking_enabled = NOT booking_enabled WHERE id = $1 RETURNING *',
      [id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
