import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const SLOTS = ['10:00', '11:00', '12:00', '17:00', '18:00', '19:00'];
const STATUS = { pending: 'قيد الانتظار', confirmed: 'مؤكد', done: 'تم الكشف', cancelled: 'ملغي' };
const values = (e) => Object.fromEntries(new FormData(e.target));

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('session') || 'null'));
  const save = (s) => {
    s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session');
    setSession(s);
  };
  return (
    <main>
      <header>
        <h1>عيادة موعد</h1>
        {session && <p>{session.user.name} <button className="link" onClick={() => save(null)}>خروج</button></p>}
      </header>
      {session ? <Dashboard session={session} logout={() => save(null)} /> : <Auth onDone={save} />}
    </main>
  );
}

function Auth({ onDone }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { onDone(await api(`/auth/${register ? 'register' : 'login'}`, { method: 'POST', body: values(e) })); }
    catch (err) { setError(err.message); }
  };
  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>{register ? 'حساب جديد' : 'تسجيل الدخول'}</h2>
      {register && <label>الاسم<input name="name" required /></label>}
      <label>البريد<input name="email" type="email" required /></label>
      <label>كلمة المرور<input name="password" type="password" minLength="8" required /></label>
      {error && <p role="alert">{error}</p>}
      <button>{register ? 'إنشاء الحساب' : 'دخول'}</button>
      <button type="button" className="link" onClick={() => { setRegister(!register); setError(''); }}>
        {register ? 'لدي حساب' : 'ليس لدي حساب'}
      </button>
    </form>
  );
}

function Dashboard({ session: { token, user }, logout }) {
  const [doctors, setDoctors] = useState([]);
  const [list, setList] = useState([]);
  const [message, setMessage] = useState('');
  const isAdmin = user.role === 'admin';

  const load = useCallback(async () => {
    try {
      const [d, a] = await Promise.all([api('/doctors'), api('/appointments', { token })]);
      setDoctors(d); setList(a);
    } catch (err) { err.status === 401 ? logout() : setMessage(err.message); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const send = async (path, method, body, success) => {
    try { await api(path, { method, body, token }); setMessage(success); await load(); return true; }
    catch (err) { err.status === 401 ? logout() : setMessage(err.message); return false; }
  };
  const submit = (path, success) => async (e) => {
    e.preventDefault();
    const form = e.target;
    if (await send(path, 'POST', values(e), success)) form.reset();
  };
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);

  return (
    <div className="grid">
      {isAdmin ? (
        <form className="panel" onSubmit={submit('/doctors', 'تمت إضافة الطبيب')}>
          <h2>إضافة طبيب</h2>
          <label>الاسم<input name="name" required /></label>
          <label>التخصص<input name="specialty" required /></label>
          <button>إضافة الطبيب</button>
        </form>
      ) : (
        <form className="panel" onSubmit={submit('/appointments', 'تم الحجز')}>
          <h2>احجز موعدا</h2>
          <label>الطبيب
            <select name="doctorId" required>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>)}
            </select>
          </label>
          <label>اليوم<input name="day" type="date" min={tomorrow} required /></label>
          <fieldset>
            <legend>الساعة</legend>
            {SLOTS.map((s) => <label key={s} className="slot"><input type="radio" name="slot" value={s} required /><span>{s}</span></label>)}
          </fieldset>
          <button>تأكيد الحجز</button>
        </form>
      )}
      <section>
        <h2>{isAdmin ? 'كل المواعيد' : 'مواعيدي'}</h2>
        <p role="status">{message}</p>
        {!list.length && <p>لا توجد مواعيد بعد.</p>}
        {list.map((a) => (
          <article key={a.id} className={a.status}>
            <time>{a.slot}<small>{a.day}</small></time>
            <div><strong>{a.doctor}</strong>{isAdmin && <span>{a.patient}</span>}<span>{STATUS[a.status]}</span></div>
            {['pending', 'confirmed'].includes(a.status) && (
              <nav>
                {isAdmin && ['confirmed', 'done'].filter((s) => s !== a.status).map((s) => (
                  <button key={s} onClick={() => send(`/appointments/${a.id}`, 'PATCH', { status: s }, 'تم التحديث')}>{STATUS[s]}</button>
                ))}
                <button className="link" onClick={() => send(`/appointments/${a.id}`, 'PATCH', { status: 'cancelled' }, 'تم الإلغاء')}>إلغاء الموعد</button>
              </nav>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
