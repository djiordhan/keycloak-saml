# Keycloak SAML Authentication Demo

A full-stack demonstration of Keycloak SAML 2.0 authentication using Node.js (Express) backend and React TypeScript frontend.

## Architecture

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Authentication**: Keycloak SAML 2.0
- **Containerization**: Docker Compose

## Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Start Keycloak with Docker

```bash
docker-compose up -d
```

Wait for Keycloak to be ready (usually 30-60 seconds). You can check the logs:

```bash
docker-compose logs -f keycloak
```

### 3. Configure Keycloak

1. Open Keycloak Admin Console: http://localhost:8080
2. Login with:
   - Username: `admin`
   - Password: `admin`

3. Create a Realm:
   - Click "Create Realm"
   - Name: `demo`
   - Click "Create"

4. Create a Client:
   - Go to "Clients" → "Create client"
   - Client ID: `keycloak-saml-demo`
   - Client protocol: `saml`
   - Click "Next"
   - Root URL: `http://localhost:3000`
   - Valid redirect URIs: `http://localhost:5000/api/auth/saml/acs`
   - Base URL: `http://localhost:3000`
   - Click "Save"

5. Configure SAML Client Settings:
   - In the client settings, go to the **Settings** tab and configure:
     - **Name ID Format**: `email`
     - **Valid Redirect URIs**: `http://localhost:5000/api/auth/saml/acs`
     - **Base URL**: `http://localhost:3000`
     - **Master SAML Processing URL**: `http://localhost:5000/api/auth/saml/acs`
     - **Service Provider Entity ID**: `keycloak-saml-demo` ⚠️ **CRITICAL: This must match exactly!**
     - **Force Name ID Format**: OFF (unchecked)
     - **Sign Assertions**: OFF (for development)
     - **Sign Documents**: OFF (for development)
     - **Signature Algorithm**: `RSA_SHA256`
   - Click "Save"
   
   **Important:** The **Service Provider Entity ID** must exactly match the `SAML_ISSUER` value in your backend `.env` file (default: `keycloak-saml-demo`). This is what causes "Invalid Requester" errors if mismatched.

6. Fetch Keycloak Certificate (Optional but Recommended):
   
   **Option A - Using Script (Recommended):**
   
   On Windows (PowerShell):
   ```powershell
   .\scripts\fetch-keycloak-cert.ps1
   ```
   
   On Linux/Mac:
   ```bash
   chmod +x scripts/fetch-keycloak-cert.sh
   ./scripts/fetch-keycloak-cert.sh
   ```
   
   **Option B - Manual:**
   - Go to Realm Settings → Keys → SAML 2.0 Certificate
   - Copy the certificate or download it
   - Save it to `backend/certs/keycloak.crt` (create the directory if needed)
   - Format: The certificate should be in PEM format with `-----BEGIN CERTIFICATE-----` and `-----END CERTIFICATE-----` markers

7. Create a User:
   - Go to "Users" → "Create new user"
   - Username: `testuser`
   - Email: `test@example.com`
   - First name: `Test`
   - Last name: `User`
   - Click "Create"
   - Go to "Credentials" tab
   - Set a password (e.g., `password`)
   - Turn off "Temporary" if you want a permanent password
   - Click "Set password"

### 4. Configure Backend

1. Copy the environment file:
   ```bash
   cd backend
   cp .env.example .env
   ```

2. Update `.env` if needed (defaults should work for local development)

3. The certificate should already be in place if you used the script. If not, ensure `backend/certs/keycloak.crt` exists (the app will work without it but certificate validation is recommended)

### 5. Start the Application

From the root directory:

```bash
npm run dev
```

This will start both frontend (http://localhost:3000) and backend (http://localhost:5000).

## Usage

1. Open http://localhost:3000 in your browser
2. Click "Sign in with SAML"
3. You'll be redirected to Keycloak login page
4. Login with the user you created (e.g., `testuser` / `password`)
5. You'll be redirected back to the dashboard showing your user information

## Project Structure

```
.
├── frontend/           # React TypeScript frontend
│   ├── src/
│   │   ├── components/ # React components
│   │   └── services/   # API services
│   └── package.json
├── backend/           # Express TypeScript backend
│   ├── src/
│   │   ├── config/     # SAML configuration
│   │   └── routes/     # API routes
│   └── package.json
├── docker-compose.yml  # Keycloak and PostgreSQL
└── README.md
```

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/auth/saml/login` - Initiate SAML login
- `POST /api/auth/saml/acs` - SAML Assertion Consumer Service
- `GET /api/auth/saml/metadata` - SAML metadata (for Keycloak)
- `GET /api/auth/status` - Check authentication status
- `GET /api/auth/user` - Get current user info
- `POST /api/auth/logout` - Logout

## Environment Variables

### Backend (.env)

- `PORT` - Backend server port (default: 5000)
- `FRONTEND_URL` - Frontend URL (default: http://localhost:3000)
- `SESSION_SECRET` - Session secret key
- `SAML_ENTRY_POINT` - Keycloak SAML endpoint
- `SAML_ISSUER` - SAML issuer identifier
- `SAML_CALLBACK_URL` - SAML callback URL
- `SAML_CERT` - Path to Keycloak certificate (optional)

### Frontend (.env)

- `VITE_API_URL` - Backend API URL (default: http://localhost:5000/api)

## Troubleshooting

### "Invalid Requester" error from Keycloak
This error means Keycloak doesn't recognize the Service Provider (your application). This is usually caused by:

1. **Service Provider Entity ID mismatch** (most common):
   - Check that the **Service Provider Entity ID** in Keycloak client settings exactly matches `SAML_ISSUER` in your backend `.env` file
   - Default value should be: `keycloak-saml-demo`
   - Go to Keycloak Admin Console → Clients → `keycloak-saml-demo` → Settings tab
   - Verify **Service Provider Entity ID** field matches exactly (case-sensitive, no extra spaces)

2. **Client not properly configured**:
   - Ensure the client protocol is set to `saml` (not `openid-connect`)
   - Verify the client exists in the `demo` realm
   - Check that **Valid Redirect URIs** includes: `http://localhost:5000/api/auth/saml/acs`

3. **Verify your backend configuration**:
   ```bash
   # Check your backend .env file
   cat backend/.env | grep SAML_ISSUER
   # Should show: SAML_ISSUER=keycloak-saml-demo
   ```

**Quick Fix:**
1. Open Keycloak Admin Console: http://localhost:8080
2. Go to: Clients → `keycloak-saml-demo` → Settings
3. Set **Service Provider Entity ID** to: `keycloak-saml-demo`
4. Click "Save"
5. Restart your backend server

### "Invalid Request" error when accessing SAML endpoint directly
**This is normal!** The SAML endpoint (`http://localhost:8080/realms/demo/protocol/saml`) is not meant to be accessed directly in a browser. It requires a SAMLRequest parameter that is generated by the application. 

**Solution:** Initiate the SAML login through the application (click "Sign in with SAML" on the frontend), not by browsing to the endpoint directly.

### Keycloak not starting
- Check Docker logs: `docker-compose logs keycloak`
- Ensure ports 8080 and 5432 are not in use
- Wait 30-60 seconds for Keycloak to fully initialize

### SAML authentication fails
- Verify Keycloak client configuration matches the backend settings:
  - Client ID: `keycloak-saml-demo`
  - Valid Redirect URIs: `http://localhost:5000/api/auth/saml/acs`
  - Service Provider Entity ID: `keycloak-saml-demo`
- Check that the certificate is correctly configured (optional but recommended)
- Review browser console and backend logs for errors
- Ensure redirect URIs match exactly (no trailing slashes)
- Verify the realm name is `demo` (case-sensitive)

### Session issues
- Clear browser cookies
- Check that `SESSION_SECRET` is set in backend `.env`
- Verify CORS settings in backend match frontend URL

## Production Considerations

- Change default Keycloak admin credentials
- Use strong `SESSION_SECRET`
- Enable HTTPS
- Configure proper CORS origins
- Use environment-specific configuration
- Set up proper certificate management
- Configure Keycloak for production (not `start-dev` mode)

## License

MIT
