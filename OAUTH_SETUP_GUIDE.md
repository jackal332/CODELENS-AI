# OAuth & Social Authentication Setup Guide

This guide walks you through setting up GitHub, GitLab, and Google OAuth for CodeLens AI platform.

## 📋 Table of Contents

1. [GitHub OAuth Setup](#github-oauth-setup)
2. [GitLab OAuth Setup](#gitlab-oauth-setup)
3. [Google OAuth Setup](#google-oauth-setup)
4. [Environment Configuration](#environment-configuration)
5. [Testing OAuth Flows](#testing-oauth-flows)
6. [Production Deployment](#production-deployment)
7. [Troubleshooting](#troubleshooting)

---

## GitHub OAuth Setup

### Step 1: Register OAuth Application

1. Go to https://github.com/settings/developers
2. Click **"New OAuth App"** (or OAuth Tokens → Personal access tokens → New token for classic)
3. Fill in the application details:
   - **Application name**: `CodeLens AI Dev` (or your app name)
   - **Homepage URL**: `http://localhost:4200`
   - **Authorization callback URL**: `http://localhost:8080/api/auth/oauth/github/callback`

### Step 2: Get Credentials

1. After creating the app, you'll see:
   - **Client ID**
   - **Client Secret** (click "Generate a new client secret")
2. Copy these values to `.env`:
   ```bash
   APP_GITHUB_CLIENT_ID=Ov23liynFSznuubwXP8M
   APP_GITHUB_CLIENT_SECRET=b1077abb4232343f746e64b6a4784f1d73fb9160
   APP_GITHUB_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/github/callback
   ```

### Step 3: Permissions Needed

GitHub OAuth with `user:email` scope provides:
- ✅ User email
- ✅ Public profile
- ✅ Avatar URL
- ❌ Repository access (requires additional scopes)

For repository integration, add scope: `repo` or `public_repo`

### Production URLs

```bash
APP_GITHUB_CLIENT_ID=your-prod-client-id
APP_GITHUB_CLIENT_SECRET=your-prod-client-secret
APP_GITHUB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/github/callback
```

---

## GitLab OAuth Setup

### Step 1: Register OAuth Application

1. Go to https://gitlab.com/oauth/applications
2. Click **"New application"**
3. Fill in the form:
   - **Name**: `CodeLens AI Dev`
   - **Redirect URI**: `http://localhost:8080/api/auth/oauth/gitlab/callback`
   - **Scopes**: Check `read_user`

### Step 2: Get Credentials

1. After creating, you'll see:
   - **Application ID**
   - **Application secret** (click "Copy")
2. Copy to `.env`:
   ```bash
   APP_GITLAB_CLIENT_ID=your-app-id
   APP_GITLAB_CLIENT_SECRET=your-app-secret
   APP_GITLAB_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/gitlab/callback
   ```

### Step 3: Scopes

- `read_user` — Read user profile ✅
- `api` — Full API access
- `read_repository` — Read repository contents

### Production URLs

```bash
APP_GITLAB_CLIENT_ID=your-prod-app-id
APP_GITLAB_CLIENT_SECRET=your-prod-app-secret
APP_GITLAB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/gitlab/callback
```

For self-hosted GitLab, replace `https://gitlab.com` with your instance URL in the OAuth service code.

---

## Google OAuth Setup

### Step 1: Create Google Cloud Project

1. Go to https://console.cloud.google.com/
2. Click **"Select a Project"** → **"New Project"**
3. Name: `CodeLens AI` and create
4. Wait for project creation

### Step 2: Enable Google+ API

1. Go to **APIs & Services** → **Library**
2. Search for **"Google+ API"**
3. Click **"Enable"**

### Step 3: Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **"+ Create Credentials"** → **"OAuth client ID"**
3. Choose **"Web application"**
4. Fill in:
   - **Name**: `CodeLens AI Dev`
   - **Authorized JavaScript origins**: `http://localhost:4200` (and production domain)
   - **Authorized redirect URIs**:
     ```
     http://localhost:8080/api/auth/oauth/google/callback
     ```

### Step 4: Get Credentials

1. After creating, you'll see a dialog with:
   - **Client ID** (ends with `.apps.googleusercontent.com`)
   - **Client Secret**
2. Copy to `.env`:
   ```bash
   APP_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
   APP_GOOGLE_CLIENT_SECRET=your-client-secret
   APP_GOOGLE_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/google/callback
   ```

### Step 5: Configure Consent Screen

1. Go to **OAuth consent screen**
2. Choose **"External"** (or **"Internal"** if using G Suite)
3. Fill in required fields:
   - **App name**: `CodeLens AI`
   - **User support email**: your-email@gmail.com
   - **Developer contact**: your-email@gmail.com
4. Add scopes:
   - `openid`
   - `email`
   - `profile`
5. Add test users (your Google account)

### Production URLs

```bash
APP_GOOGLE_CLIENT_ID=prod-client-id.apps.googleusercontent.com
APP_GOOGLE_CLIENT_SECRET=prod-client-secret
APP_GOOGLE_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/google/callback
```

---

## Environment Configuration

### Local Development (.env)

```bash
# GitHub
APP_GITHUB_CLIENT_ID=Ov23liynFSznuubwXP8M
APP_GITHUB_CLIENT_SECRET=b1077abb4232343f746e64b6a4784f1d73fb9160
APP_GITHUB_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/github/callback

# GitLab
APP_GITLAB_CLIENT_ID=your-gitlab-app-id
APP_GITLAB_CLIENT_SECRET=your-gitlab-app-secret
APP_GITLAB_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/gitlab/callback

# Google
APP_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
APP_GOOGLE_CLIENT_SECRET=your-google-client-secret
APP_GOOGLE_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/google/callback
```

### Load Configuration

```bash
set -a; source .env; set +a
```

### Verify Configuration

```bash
echo $APP_GITHUB_CLIENT_ID
echo $APP_GITLAB_CLIENT_ID
echo $APP_GOOGLE_CLIENT_ID
```

---

## Testing OAuth Flows

### 1. Test Backend OAuth Endpoints

#### GitHub Login URL
```bash
curl -X GET http://localhost:8080/api/auth/oauth/github/login \
  -H "Content-Type: application/json"
```

#### GitLab Login URL
```bash
curl -X GET http://localhost:8080/api/auth/oauth/gitlab/login \
  -H "Content-Type: application/json"
```

#### Google Login URL
```bash
curl -X GET http://localhost:8080/api/auth/oauth/google/login \
  -H "Content-Type: application/json"
```

### 2. Test Frontend Login UI

1. Start frontend: `cd frontend && npm start`
2. Navigate to http://localhost:4200/auth/login
3. Click social buttons:
   - **"Continue with GitHub"**
   - **"Continue with GitLab"**
   - **"Continue with Google"**
4. You should be redirected to the OAuth provider's login page

### 3. Complete OAuth Flow

1. Click social button on login page
2. Authenticate with provider
3. Grant permissions
4. Should redirect back to `http://localhost:8080/api/auth/oauth/{provider}/callback?code=...&state=...`
5. Backend exchanges code for token
6. User redirected to dashboard

---

## Production Deployment

### 1. Update Redirect URIs

**GitHub**:
1. Go to https://github.com/settings/developers
2. Click your app
3. Update **Authorization callback URL**: `https://your-domain.com/api/auth/oauth/github/callback`

**GitLab**:
1. Go to https://gitlab.com/admin/applications (or your GitLab admin)
2. Find your app
3. Update **Redirect URI**: `https://your-domain.com/api/auth/oauth/gitlab/callback`

**Google**:
1. Go to https://console.cloud.google.com/apis/credentials
2. Click your OAuth 2.0 Client
3. Add to **Authorized JavaScript origins**: `https://your-domain.com`
4. Update **Authorized redirect URIs**: `https://your-domain.com/api/auth/oauth/google/callback`

### 2. Update Environment Variables

```bash
# Production
APP_GITHUB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/github/callback
APP_GITLAB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/gitlab/callback
APP_GOOGLE_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/google/callback

APP_PUBLIC_BASE_URL=https://your-domain.com
APP_FRONTEND_URL=https://your-domain.com
```

### 3. Enable HTTPS

OAuth providers require HTTPS for production. Set up:
- SSL/TLS certificate (Let's Encrypt, AWS ACM, etc.)
- Redirect HTTP → HTTPS
- Configure reverse proxy (Nginx, Apache, ALB)

### 4. Test Production OAuth

1. Access frontend: https://your-domain.com/auth/login
2. Click social buttons
3. Verify callbacks work and redirect properly

---

## Troubleshooting

### "redirect_uri mismatch" Error

**Problem**: OAuth provider says redirect URI doesn't match configuration.

**Solution**:
1. Check exact URL in `.env`
2. Verify in OAuth provider's admin panel
3. Ensure HTTPS is used in production
4. No trailing slashes

### User Gets Stuck on Login Page

**Problem**: After OAuth callback, user not redirected to dashboard.

**Solution**:
1. Check browser console for errors
2. Check backend logs: `tail -f backend.log`
3. Verify callback endpoint returns auth tokens
4. Ensure localStorage has `access_token` and `refresh_token`

### "OAuth2 is not configured" Error

**Problem**: Backend returns "not configured" error.

**Solution**:
1. Verify `.env` file has credentials:
   ```bash
   cat .env | grep APP_GITHUB_CLIENT_ID
   ```
2. Reload environment: `set -a; source .env; set +a`
3. Restart backend: `mvn spring-boot:run`
4. Check backend logs for missing config

### CORS Error When Requesting Login URL

**Problem**: Browser console shows CORS error.

**Solution**:
1. Backend CORS is configured for localhost:4200
2. For production, update `SecurityConfig.java`:
   ```java
   .cors(cors -> cors.configurationSource(request ->
       new CorsConfiguration().applyPermitDefaultValues()
           .setAllowedOrigins(Arrays.asList("https://your-domain.com"))
   ))
   ```

### "Invalid client_secret" Error

**Problem**: Backend returns auth error from provider.

**Solution**:
1. Regenerate client secret in OAuth provider
2. Copy new secret to `.env`
3. Reload environment and restart backend
4. For GitHub: Never share client_secret publicly

### User Profile Not Loading After OAuth

**Problem**: User authenticated but profile data missing.

**Solution**:
1. Check OAuth scopes configured:
   - GitHub: needs `user:email`
   - GitLab: needs `read_user`
   - Google: needs `openid email profile`
2. Verify user info endpoints return data
3. Check database user record created correctly

---

## Security Best Practices

### 1. Never Commit Secrets

```bash
# ❌ WRONG
git add .env

# ✅ RIGHT
# Add to .gitignore
echo ".env" >> .gitignore
git add .gitignore
```

### 2. Use Environment Secrets in Production

For AWS:
```bash
aws secretsmanager create-secret --name codelens/oauth --secret-string file://oauth-secrets.json
```

For Azure:
```bash
az keyvault secret set --name oauth-github-secret --value your-secret
```

### 3. Rotate Secrets Regularly

- GitHub: Regenerate client secret every 90 days
- GitLab: Regenerate application secret
- Google: Rotate client secret quarterly

### 4. Use HTTPS Only

All OAuth flows must use HTTPS in production. Set `secure: true` in cookies.

### 5. Validate Redirect URIs

Never allow user-controlled redirect URIs:
```javascript
// ❌ WRONG
const redirectUrl = req.query.redirectUrl;

// ✅ RIGHT
const allowedUrls = ['https://your-domain.com/dashboard'];
if (!allowedUrls.includes(redirectUrl)) {
  throw new Error('Invalid redirect');
}
```

---

## Additional Resources

- [GitHub OAuth Documentation](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [GitLab OAuth Documentation](https://docs.gitlab.com/ee/api/oauth2.html)
- [Google OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)
- [OAuth 2.0 Security Best Practices](https://tools.ietf.org/html/draft-ietf-oauth-security-topics)

---

**Last Updated**: December 2026  
**Version**: 1.0
