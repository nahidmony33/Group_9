const express = require('express');
const router = express.Router();
const pool = require('../server/db');

// Release expired holds (>5 min) and fetch seats for a trip
router.get('/trips/:tripId/seats', async (req, res) => {
  try {
    const { tripId } = req.params;
    await pool.query(
      `UPDATE seats SET status = 'AVAILABLE', hold_expires_at = NULL
       WHERE trip_id = $1 AND status = 'HELD' AND hold_expires_at < NOW()`,
      [tripId]
    );
    const seats = await pool.query(
      `SELECT s.*, u.name AS booked_by_name
       FROM seats s LEFT JOIN users u ON s.booked_by_user_id = u.id
       WHERE s.trip_id = $1 ORDER BY s.id`,
      [tripId]
    );
    res.json(seats.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Confirm seat booking inside a DB transaction
router.post('/seats/:seatId/book', async (req, res) => {
  const client = await pool.connect();
  try {
    const { seatId } = req.params;
    const { userId } = req.body;

    await client.query('BEGIN');
    const check = await client.query(
      'SELECT * FROM seats WHERE id = $1 FOR UPDATE',
      [seatId]
    );
    const seat = check.rows[0];
    if (!seat) throw new Error('Seat not found');
    if (seat.status === 'BOOKED' || seat.status === 'BOARDED') {
      throw new Error('Seat already booked');
    }

    const bookingRef = `COU-${seat.trip_id}-${seat.seat_code}-${Date.now().toString().slice(-4)}`;
    const updated = await client.query(
      `UPDATE seats
       SET status = 'BOOKED', booked_by_user_id = $1, booking_ref = $2, hold_expires_at = NULL
       WHERE id = $3 RETURNING *`,
      [userId, bookingRef, seatId]
    );
    await client.query('COMMIT');
    res.json(updated.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
