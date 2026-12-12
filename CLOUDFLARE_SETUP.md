# The Digital Book Library — Cloudflare API setup

The storefront remains on GitHub Pages. This Worker provides a public catalogue API and protected write operations backed by Cloudflare D1.

## 1. Create the D1 database
In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database → Create**.
Name it `digital-book-library`. Open its SQL console and execute `migrations/0001_create_books.sql`.
Copy its database ID into `wrangler.toml`.

## 2. Configure Cloudflare Access
Create a self-hosted Access application protecting only the path /api/admin/* on the Worker hostname. Leave /api/public/* publicly accessible. Allow only the administrator's email using a one-time PIN or your preferred identity provider.
Copy the Access team domain (without https://) and the application's AUD tag into `wrangler.toml`.
The Worker verifies the Cloudflare Access JWT signature, issuer, audience, expiry and exact administrator email before any POST, PUT or DELETE request.

## 3. Configure and deploy the Worker
Install Wrangler and authenticate with your Cloudflare account:
```sh
npm install -g wrangler
wrangler login
```
From this repository:
```sh
wrangler d1 list
wrangler deploy
```
Before deploying, replace all four `REPLACE_...` values in `wrangler.toml`. Bind the D1 database using the exact database ID.
The Worker endpoint will be `https://the-digital-book-library-api.<your-subdomain>.workers.dev`.

## 4. Verify
Open `https://<worker-host>/api/health` and confirm it returns `{"ok":true,...}`.
Open `/api/public/books` and confirm the seeded Planner de Poupança Inteligente appears.

## API
- `GET /api/public/books` — public published catalogue.
- `POST /api/admin/books` — Access-authenticated create.
- `PUT /api/admin/books` — Access-authenticated update.
- `DELETE /api/admin/books?id=...` — Access-authenticated delete.

## Security notes
- No admin password or Cloudflare API token is stored in the website repository.
- Never commit API tokens, service tokens, or private keys.
- Access policy must protect the Worker hostname and allow only the administrator.
- The public endpoint returns published books only. Draft books remain private to the database.
- The frontend still uses its local browser catalogue until the API URL is configured and the integration is enabled. The next integration step is to connect the catalogue manager to this API and replace local-only persistence.

## 5. Connect the storefront
After deployment, copy the Worker base URL. In library.js, set API_BASE to that exact URL (without a trailing slash). Then commit and publish the updated storefront. Public visitors use /api/public/books; catalogue changes use /api/admin/books and require a Cloudflare Access session.
