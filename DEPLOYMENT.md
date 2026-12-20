# Deploy BloodLink to Vercel and Render

This guide does not deploy or create paid services automatically. Complete each step only after creating or connecting the accounts you choose.

## 1. Prepare Accounts

Create free accounts at:

- [Vercel](https://vercel.com)
- [Render](https://render.com)
- A hosted MySQL provider

This project supports hosted MySQL services that provide a host, port, database name, username, password, and optional SSL settings.

## 2. Prepare a Hosted MySQL Database

1. Open your hosted MySQL provider.
2. Create a database named `bloodlink`.
3. Create a database user with access to that database.
4. Save these values:
   - Host
   - Port, normally `3306`
   - Database name, normally `bloodlink`
   - Username
   - Password
   - SSL requirement

Do not upload the password to GitHub.

## 3. Import the Database Safely

Install a MySQL client locally, then import the files in this order:

```powershell
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p bloodlink < "backend/database/schema.sql"
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p bloodlink < "backend/database/views.sql"
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p bloodlink < "backend/database/triggers.sql"
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p bloodlink < "backend/database/procedures.sql"
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p bloodlink < "backend/database/seed.sql"
```

To safely add the included fictional demonstration data:

```powershell
cd backend
npm install
npm run seed:demo
```

The schema and demo seed are rerunnable and do not reset or delete existing rows.

## 4. Deploy the Backend to Render

1. Open [Render](https://dashboard.render.com).
2. Click **New +**.
3. Click **Web Service**.
4. Connect the GitHub repository `chandinihc/blood_bank_system`.
5. Enter these settings:
   - Name: `bloodlink-api`
   - Language or Runtime: `Node`
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`

6. Open **Environment** and add:

| Variable | Example |
|---|---|
| `NODE_ENV` | `production` |
| `DB_HOST` | hosted MySQL host |
| `DB_PORT` | `3306` |
| `DB_USER` | hosted MySQL username |
| `DB_PASSWORD` | hosted MySQL password |
| `DB_NAME` | `bloodlink` |
| `DB_SSL` | `true` or `false` according to provider |
| `DB_SSL_REJECT_UNAUTHORIZED` | `true` |
| `JWT_SECRET` | a newly generated 64-character random value |
| `JWT_EXPIRES_IN` | `8h` |
| `FRONTEND_URL` | leave temporarily blank until Vercel URL exists |

Generate a JWT secret with PowerShell:

```powershell
-join ((1..64) | ForEach-Object { Get-Random -Minimum 33 -Maximum 126 | % {[char]$_} })
```

Do not reuse the local development secret.

7. Click **Create Web Service**.
8. Wait for the deployment to finish.
9. Copy the public Render URL, for example:
   `https://bloodlink-api.onrender.com`

10. Open:
   `https://YOUR-RENDER-SERVICE.onrender.com/api/health`

The response should contain `"status":"ok"`.

11. Open:
   `https://YOUR-RENDER-SERVICE.onrender.com/api/health/db`

The response should contain `"database":"connected"`.

## 5. Deploy the Frontend to Vercel

1. Open [Vercel](https://vercel.com).
2. Click **Add New**.
3. Click **Project**.
4. Import `chandinihc/blood_bank_system`.
5. In **Configure Project**, set:
   - Framework Preset: `Vite`
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

6. Open **Environment Variables** and add:

| Name | Value |
|---|---|
| `VITE_API_URL` | `https://YOUR-RENDER-SERVICE.onrender.com/api` |

Add this variable for **Production**, **Preview**, and **Development** if you want previews to connect to the API.

7. Click **Deploy**.
8. Copy the Vercel URL, for example:
   `https://bloodlink.vercel.app`

## 6. Finish CORS Configuration

1. Return to Render.
2. Open the backend service.
3. Open **Environment**.
4. Set `FRONTEND_URL` to the exact Vercel URL, for example:
   `https://bloodlink.vercel.app`

For multiple domains, separate them with commas:

```text
https://bloodlink.vercel.app,https://www.your-domain.com
```

Save and redeploy the Render service.

## 7. Test the Public Website

1. Open the Vercel URL.
2. Sign in with the seeded admin account or create the production staff account through your secure database process.
3. Open `/donors`, `/inventory`, `/requests`, and `/reports`.
4. Refresh each page directly.
5. Verify the dashboard shows database counts.
6. Create a donor, hospital, patient, or request.
7. Test export and print actions.
8. Open developer tools and confirm API calls target the Render HTTPS URL, not `localhost`.

## 8. Custom Domain

Optional:

1. In Vercel, open **Settings**.
2. Click **Domains**.
3. Add your domain and follow the DNS instructions.
4. Update Render `FRONTEND_URL` to the final domain.

## 9. Troubleshooting

### CORS Error

- `FRONTEND_URL` must exactly match the Vercel URL.
- Do not include a trailing slash.
- Redeploy the backend after changing environment variables.

### Database Connection Failed

- Confirm hosted MySQL allows Render IP/network access.
- Confirm `DB_SSL` matches the provider requirement.
- Open `/api/health/db`.
- Never commit credentials.

### Login Works Locally but Not Publicly

- Confirm `VITE_API_URL` ends in `/api`.
- Redeploy Vercel after changing it.
- Confirm `JWT_SECRET` exists on Render.

### Page Refresh Returns 404

- Confirm the Vercel root directory is `frontend`.
- Confirm `frontend/vercel.json` exists.
- Redeploy the frontend.

### Backend Starts but APIs Return 500

- Open Render **Logs**.
- Check that the hosted database was migrated.
- Check the `DB_NAME` and credentials.
- Open `/api/health/db`.
