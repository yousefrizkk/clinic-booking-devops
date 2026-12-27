import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from './db.js';

const { JWT_SECRET, PORT = 3000 } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is required');

const app = express();
app.use(express.json());
app.use((req, _res, next) => { req.body ??= {}; next(); });

const fail = (res, status, error) => res.status(status).json({ error });
const session = ({ id, name, role }) => ({
  user: { id, name, role },
  token: jwt.sign({ id, role }, JWT_SECRET, { expiresIn: '8h' }),
});
const auth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
    next();
  } catch { fail(res, 401, 'سجّل الدخول من جديد'); }
};
const admin = (req, res, next) => req.user.role === 'admin' ? next() : fail(res, 403, 'غير مسموح');

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.includes('@') || !(password?.length >= 8))
    return fail(res, 400, 'اكتب الاسم والبريد وكلمة مرور من 8 حروف على الأقل');
  const [user] = await query(
    'INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING *',
    [name.trim(), email.toLowerCase(), await bcrypt.hash(password, 10)]);
  res.status(201).json(session(user));
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const [user] = await query('SELECT * FROM users WHERE email=$1', [String(email).toLowerCase()]);
  if (!user || !(await bcrypt.compare(String(password), user.password_hash)))
    return fail(res, 401, 'البريد أو كلمة المرور غير صحيحة');
  res.json(session(user));
});

app.get('/api/doctors', async (_req, res) =>
  res.json(await query('SELECT * FROM doctors ORDER BY id')));

app.post('/api/doctors', auth, admin, async (req, res) => {
  const { name, specialty } = req.body;
  if (!name?.trim() || !specialty?.trim()) return fail(res, 400, 'اكتب اسم الطبيب وتخصصه');
  const [doctor] = await query('INSERT INTO doctors (name,specialty) VALUES ($1,$2) RETURNING *',
    [name.trim(), specialty.trim()]);
  res.status(201).json(doctor);
});

app.get('/api/appointments', auth, async (req, res) => {
  res.json(await query(
    `SELECT a.id, a.day::text, a.slot, a.status, d.name AS doctor, u.name AS patient
     FROM appointments a JOIN doctors d ON d.id=a.doctor_id JOIN users u ON u.id=a.user_id
     WHERE $1 OR a.user_id=$2 ORDER BY a.day DESC, a.slot`,
    [req.user.role === 'admin', req.user.id]));
});

app.post('/api/appointments', auth, async (req, res) => {
  const { doctorId, day, slot } = req.body;
  const [row] = await query(
    `INSERT INTO appointments (user_id,doctor_id,day,slot)
     SELECT $1,$2,$3,$4 WHERE $3::date > CURRENT_DATE RETURNING id`,
    [req.user.id, doctorId, day, slot]);
  if (!row) return fail(res, 400, 'اختر يوما بعد اليوم');
  res.status(201).json(row);
});

app.patch('/api/appointments/:id', auth, async (req, res) => {
  const { status } = req.body;
  const isAdmin = req.user.role === 'admin';
  if (!(isAdmin ? ['confirmed', 'done', 'cancelled'] : ['cancelled']).includes(status))
    return fail(res, 403, 'غير مسموح');
  const [row] = await query(
    `UPDATE appointments SET status=$1 WHERE id=$2 AND ($3 OR user_id=$4)
     AND status IN ('pending','confirmed') RETURNING id`,
    [status, req.params.id, isAdmin, req.user.id]);
  if (!row) return fail(res, 404, 'لا يمكن تعديل هذا الموعد');
  res.json(row);
});

app.use('/api', (_req, res) => fail(res, 404, 'Not found'));
app.use((err, _req, res, _next) => {
  if (err.code === '23505') return fail(res, 409, 'محجوز أو مسجل بالفعل، اختر غيره');
  if (['22P02', '22007', '22008', '23502', '23503', '23514'].includes(err.code) || err.type === 'entity.parse.failed')
    return fail(res, 400, 'بيانات غير صحيحة');
  console.error(err);
  fail(res, 500, 'حدث خطأ في الخادم');
});

app.listen(PORT, () => console.log(`API on port ${PORT}`));
