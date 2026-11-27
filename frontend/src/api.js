export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form;
  else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch('/api' + path, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const CATEGORIES = ['Wallet', 'Phone', 'Keys', 'Bag', 'ID / Cards', 'Electronics', 'Books', 'Clothing', 'Other'];

export const ICONS = {
  Wallet: '👛', Phone: '📱', Keys: '🔑', Bag: '🎒', 'ID / Cards': '🪪',
  Electronics: '🎧', Books: '📚', Clothing: '🧥', Other: '📦',
};

export function timeAgo(dateStr) {
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 864e5);
  if (isNaN(days)) return '';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(dateStr).toLocaleDateString();
}
