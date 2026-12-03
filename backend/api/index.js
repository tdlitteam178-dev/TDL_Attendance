import app from '../src/app.js';

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.searchParams.has('__path')) {
    const path = url.searchParams.get('__path');
    url.searchParams.delete('__path');
    const query = url.searchParams.toString();
    req.url = `/api/${path}${query ? `?${query}` : ''}`;
  }
  return app(req, res);
}
