import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api.js';

export default function ReportItem() {
  const { type } = useParams();
  const nav = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ title: '', description: '', category: 'Other', location: '', date: today });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (!['lost', 'found'].includes(type)) return <p>Invalid report type.</p>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pick = (e) => {
    const file = e.target.files[0];
    setImage(file || null);
    setPreview(file ? URL.createObjectURL(file) : '');
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const form = new FormData();
    form.append('type', type);
    Object.entries(f).forEach(([k, v]) => form.append(k, v));
    if (image) form.append('image', image);
    try {
      const { id } = await api('/items', { method: 'POST', form });
      nav(`/item/${id}`);
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };

  return (
    <div className="narrow">
      <div className="segmented wide">
        <button type="button" className={type === 'lost' ? 'on lost' : ''} onClick={() => nav('/report/lost')}>😟 I lost something</button>
        <button type="button" className={type === 'found' ? 'on found' : ''} onClick={() => nav('/report/found')}>😊 I found something</button>
      </div>

      <form className="panel form" onSubmit={submit}>
        <h2>{type === 'lost' ? 'Tell us what you lost' : 'Tell us what you found'}</h2>
        {err && <div className="alert error">{err}</div>}

        <label>Item name<input required value={f.title} onChange={set('title')} placeholder="e.g. Black leather wallet" /></label>
        <label>Description<textarea rows={4} value={f.description} onChange={set('description')} placeholder="Colour, brand, unique marks, what's inside…" /></label>

        <div className="row2">
          <label>Category
            <select value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label>Date<input type="date" max={today} value={f.date} onChange={set('date')} /></label>
        </div>

        <label>{type === 'lost' ? 'Last seen location' : 'Where you found it'}
          <input value={f.location} onChange={set('location')} placeholder="e.g. Central Library, 2nd floor" />
        </label>

        <label>Photo <span className="muted small">(optional, max 3 MB)</span></label>
        <label className="dropzone">
          {preview ? <img src={preview} alt="preview" /> : <><span>📷</span><b>Click to upload a photo</b><small>PNG, JPG or WEBP</small></>}
          <input type="file" accept="image/*" onChange={pick} hidden />
        </label>

        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
      </form>
    </div>
  );
}
