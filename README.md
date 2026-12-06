# Balochi Daryab (بلوچی دریاب)

A right-to-left Balochi poetry and prosody website built from the supplied HTML reference. The archived reference is in `reference`; the React application and Express API are in separate `frontend` and `backend` folders.

The original Bahr names, arkan, pattern strings, examples, dictionary words, syllables, and meanings are preserved in [backend/src/data/seed-data.json](backend/src/data/seed-data.json). A new MongoDB database is seeded with these records on its first start. Dictionary and Bahr changes are stored in MongoDB.

## Requirements

- Node.js 20 or newer and npm
- MongoDB Community Server installed and running locally
- Visual Studio Code

## Windows setup (VS Code)

1. Make sure the **MongoDB Server** Windows service is running. Check in PowerShell:

   ```powershell
   Get-Service MongoDB
   ```

   The default local connection is `mongodb://127.0.0.1:27017`; no `mongod` command is needed when MongoDB is installed as a Windows service.
2. Open this project folder in VS Code. In a PowerShell terminal, configure the backend:

   ```powershell
   cd .\backend
   Copy-Item .env.example .env
   notepad .env
   ```

   The example is already configured for your local MongoDB. Replace `JWT_SECRET` with a long, unique random value and `ADMIN_PASSWORD` with your initial admin password. Keep `.env` private; it is not part of the frontend or source control. The configured admin username is `admin` unless you change `ADMIN_USERNAME`.
3. Install backend packages and start the API:

   ```powershell
   npm install
   npm run dev
   ```

   The API starts at `http://localhost:4000` and connects to your local MongoDB. On first startup, it seeds the reference dictionary, Bahr, example, and website settings collections in `balochi_daryab`; it creates the initial admin using the `.env` credentials. Later password changes are saved in MongoDB and are not reset from `.env` on restart.
4. Open a second VS Code terminal and start the React website:

   ```powershell
   cd .\frontend
   npm install
   npm run dev
   ```

5. Open the local URL printed by Vite (normally `http://localhost:5173`). Use **ایڈمین لاگ ان** and the username/password configured in `backend\.env` for administration.

To create a production frontend bundle, run `npm run build` in `frontend`. The API can be started for production with `npm start` in `backend`.
The frontend uses Rollup's WebAssembly distribution, so Vite does not need to load a native Rollup module on Windows.

## Deploying the frontend to Vercel

Import the repository into Vercel and set **Root Directory** to `frontend`. The `frontend/vercel.json` runs `npm ci` before the Vite build and publishes `dist`; Vite uses `index.html` as the entry point and bundles its JavaScript and CSS.

The frontend API is a separate Express app. Deploy `backend` to a Node.js host with MongoDB available, then set the Vercel environment variable `VITE_API_URL` to that API's public base URL ending in `/api` (for example, `https://your-api.example.com/api`) for each environment you use. Redeploy after setting the variable. Without it, the frontend defaults to `http://localhost:4000/api`, which only works for local development.

## Features

- Poetry taqti and Bahr comparison, poetry islah suggestions, individual word lookup, word dictionary, Bahr/arkan list, and the original prosody-recognition notice.
- Admin sign-in backed by a bcrypt password hash and expiring JWT. No password or admin credential is embedded in frontend JavaScript.
- Three incorrect admin password attempts lock that account for 24 hours; the lockout is stored in MongoDB and survives server restarts.
- Change the admin password inside the authenticated admin panel; the current password is required and new passwords must be at least eight characters.
- Enable maintenance mode from **Admin → Settings** to show visitors a configurable maintenance notice while keeping admin sign-in and management available.
- Admin word and Bahr create, edit, search, and delete operations, plus website notice/title settings.
- JSON backup download for the dictionary, Bahrs, examples, and public settings. Admin users and analyzed poetry are intentionally excluded.
- Collections: `words`, `bahrs`, `poetryexamples`, `taqtidata`, `websitesettings`, and `adminusers`.

The analyzer uses patterns entered in the saved dictionary. It does not infer a weight for unknown words; those words are shown as unknown. Bahr comparison is a candidate comparison against the saved patterns, not an authoritative poetic correction. The client reference itself describes the prosody-recognition section as unfinished; that notice is retained rather than replaced with invented rules.
