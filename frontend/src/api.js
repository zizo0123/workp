const headers = () => {
  const token = localStorage.getItem('token');
  return { Accept: 'application/json', ...(token && { Authorization: `Bearer ${token}` }) };
};

export async function api(path, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch('/api/' + path, {
      method,
      headers: { ...headers(), ...(body && !isForm && { 'Content-Type': 'application/json' }) },
      body: body && (isForm ? body : JSON.stringify(body)),
    });
  } catch {
    throw new Error('Le serveur est injoignable. Démarrez l’API Laravel avec « php artisan serve », puis réessayez.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== 'login' && path !== 'register') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('injob:session-expired'));
    throw new Error('Votre session a expiré. Reconnectez-vous.');
  }
  if (!res.ok) throw new Error(data.message || 'La requête a échoué.');
  return data;
}

export async function ouvrirCv(id) {
  const res = await fetch(`/api/candidatures/${id}/cv`, { headers: headers() });
  if (!res.ok) throw new Error('CV indisponible.');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = 'cv.pdf';
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function ouvrirMonCv() {
  const res = await fetch('/api/profil/cv', { headers: headers() });
  if (!res.ok) throw new Error('CV indisponible.');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a'); a.href = url; a.download = 'cv.pdf'; a.click();
  URL.revokeObjectURL(url);
}
