
# Lost & Found – Frontend (Vercel-ready)

This is a static frontend you can deploy to **Vercel**. It connects to your backend API (Node.js/Express) hosted on Render/Railway and a PostgreSQL database (Neon/Supabase).

## 1) Configure your backend URL
Edit `assets/js/config.js`:

```js
window.APP_CONFIG = {
  API_BASE_URL: 'https://YOUR-BACKEND.onrender.com'
};
```

## 2) Run locally (optional)
Use a simple static server or VS Code Live Server to open `index.html`.

## 3) Deploy to Vercel
1. Push this `web/` folder to a GitHub repository (e.g., `lost-found-frontend`).
2. Go to https://vercel.com → **New Project** → Import your repo.
3. Framework Preset: **Other**
4. Build command: _leave empty_
5. Output directory: `.` (dot)
6. Deploy → You’ll get a URL like `https://your-site.vercel.app`.

## 4) Backend endpoints expected
- `POST /api/auth/register` → body: `{ full_name, student_id, password, role? }`
- `POST /api/auth/login` → body: `{ student_id | email, password }`
- `GET /api/items` → returns items with `images: [{url: string}]`
- `POST /api/items` (auth required) → **multipart/form-data**: `name, description, location, report_date, report_type, image?`
- `POST /api/claims` (auth required) → body: `{ item_id }`

> Images: If backend returns a relative path like `/uploads/abc.jpg`, the frontend will prefix it with your `API_BASE_URL`.

## 5) Troubleshooting
- **Blank page**: Open DevTools Console. Make sure `API_BASE_URL` is set and backend is online.
- **CORS error**: Ensure backend has CORS enabled for your Vercel domain.
- **Images not showing**: Check that backend returns a valid image URL; on dev it might be `/uploads/..`.

---

**Stack**: HTML/CSS/Vanilla JS → Vercel (static hosting). Backend: Express on Render, DB: Postgres on Neon.
