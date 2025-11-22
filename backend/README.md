# Inventory Backend

## Run locally

1. `cd backend`
2. `npm install`
3. `npm run dev` (requires nodemon) or `npm start`

Server runs on port 4000 by default. Set `PORT` in `.env` to change.

APIs are under `/api/*`:
- GET /api/products
- GET /api/products/search?name=...
- PUT /api/products/:id
- POST /api/products/import (multipart form file field: 'file')
- GET /api/products/export
- GET /api/products/:id/history
