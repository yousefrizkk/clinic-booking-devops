CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'patient' CHECK (role IN ('patient','admin'))
);
CREATE TABLE IF NOT EXISTS doctors (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  specialty TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  doctor_id INT NOT NULL REFERENCES doctors(id),
  day DATE NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('10:00','11:00','12:00','17:00','18:00','19:00')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','done','cancelled'))
);
-- one active booking per doctor per slot, enforced by the database
CREATE UNIQUE INDEX IF NOT EXISTS one_booking_per_slot
  ON appointments (doctor_id, day, slot) WHERE status <> 'cancelled';
INSERT INTO doctors (name, specialty) VALUES
  ('د. سارة محمود','باطنة'), ('د. أحمد علي','أطفال'), ('د. منى حسن','جلدية')
ON CONFLICT DO NOTHING;
