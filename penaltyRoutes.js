const express = require('express');
const router = express.Router();
const pool = require('../server/db');


// Mark a booked seat as NO_SHOW and deduct 15 trust points from rider
router.post('/seats/:seatId/noshow', async (req, res) => {
  try {
    const { seatId } = req.params;
    const seatRes = await pool.query(
      `UPDATE seats SET status = 'NO_SHOW' WHERE id = $1 RETURNING *`,
      [seatId]
    );
    const seat = seatRes.rows[0];
    if (seat && seat.booked_by_user_id) {
      await pool.query(
        `UPDATE users SET trust_score = GREATEST(0, trust_score - 15) WHERE id = $1`,
        [seat.booked_by_user_id]
      );
    }
    res.json(seat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Summary report counts
router.get('/summary', async (req, res) => {
  try {
    const counts = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'BOOKED') AS booked_count,
        COUNT(*) FILTER (WHERE status = 'BOARDED') AS boarded_count,
        COUNT(*) FILTER (WHERE status = 'NO_SHOW') AS noshow_count,
        COUNT(*) FILTER (WHERE status = 'AVAILABLE') AS available_count
      FROM seats
    `);
    const waitlistCount = await pool.query('SELECT COUNT(*) AS wait_count FROM waitlist');
    const users = await pool.query('SELECT id, name, student_id, trust_score FROM users ORDER BY id');

    res.json({
      ...counts.rows[0],
      wait_count: waitlistCount.rows[0].wait_count,
      users: users.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
