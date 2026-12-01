CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  student_id VARCHAR(30) UNIQUE NOT NULL,
  role VARCHAR(20) DEFAULT 'RIDER', -- RIDER, CHECKER, ADMIN
  trust_score INT DEFAULT 100
);

CREATE TABLE IF NOT EXISTS trips (
  id SERIAL PRIMARY KEY,
  route_name VARCHAR(100) NOT NULL,
  direction VARCHAR(30) NOT NULL, -- TO_CAMPUS, FROM_CAMPUS
  departure_time VARCHAR(30) NOT NULL,
  total_seats INT DEFAULT 12,
  booking_enabled BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS seats (
  id SERIAL PRIMARY KEY,
  trip_id INT REFERENCES trips(id) ON DELETE CASCADE,
  seat_code VARCHAR(10) NOT NULL,
  seat_type VARCHAR(20) DEFAULT 'GENERAL', -- GENERAL, WOMEN, STAFF
  status VARCHAR(20) DEFAULT 'AVAILABLE', -- AVAILABLE, HELD, BOOKED, BOARDED, NO_SHOW
  booked_by_user_id INT REFERENCES users(id),
  hold_expires_at TIMESTAMP,
  booking_ref VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS waitlist (
  id SERIAL PRIMARY KEY,
  trip_id INT REFERENCES trips(id) ON DELETE CASCADE,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO users (name, student_id, role, trust_score) VALUES
  ('Nahid Hasan Mony', '12208003', 'ADMIN', 100),
  ('Nazmus Sakib', '12208047', 'RIDER', 100),
  ('Rajdip Das', '12208045', 'CHECKER', 100),
  ('Maruf Ahmed', '12108003', 'RIDER', 85)
ON CONFLICT (student_id) DO NOTHING;

INSERT INTO trips (route_name, direction, departure_time, total_seats, booking_enabled)
SELECT 'Cumilla Town -> CoU Campus', 'TO_CAMPUS', '08:00 AM', 8, TRUE
WHERE NOT EXISTS (SELECT 1 FROM trips);