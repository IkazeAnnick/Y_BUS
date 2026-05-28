const API_URL = 'http://localhost:3000/api';

export async function apiGet(path) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include'
  });
  return response.json();
}

export async function apiSend(path, method, data) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data)
  });
  return response.json();
}

export async function apiDelete(path) {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  return response.json();
}
