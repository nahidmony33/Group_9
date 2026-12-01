const express = require('express');
const router = express.Router();
const pool = require('../server/db');

// Join waitlist
router.post('/trips/:tripId/waitlist', async (req, res) => {
  try {
    const { tripId } = req.params;
    const { userId } = req.body;
    const entry = await pool.query(
      'INSERT INTO waitlist (trip_id, user_id) VALUES ($1, $2) RETURNING *',
      [tripId, userId]
    );
    res.json(entry.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get waitlist for trip
router.get('/trips/:tripId/waitlist', async (req, res) => {
  try {
    const { tripId } = req.params;
    const list = await pool.query(
      `SELECT w.id, w.created_at, u.name, u.student_id
       FROM waitlist w JOIN users u ON w.user_id = u.id
       WHERE w.trip_id = $1 ORDER BY w.id ASC`,
      [tripId]
    );
    res.json(list.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify / Check-in booking by booking_ref
router.post('/checkin', async (req, res) => {
  try {
    const { bookingRef } = req.body;
    const result = await pool.query(
      `UPDATE seats SET status = 'BOARDED'
       WHERE booking_ref = $1 AND status = 'BOOKED' RETURNING *`,
      [bookingRef]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or already used booking code' });
    }
    res.json({ message: 'Checked in successfully', seat: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
