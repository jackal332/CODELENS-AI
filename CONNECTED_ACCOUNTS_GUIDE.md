# Connected Accounts - Integration Guide

## Overview
The Connected Accounts feature allows users to link their GitHub, GitLab, and Bitbucket accounts to their CodeLens profile for repository access and automated code reviews.

## Status

### ✅ Implemented
- **GitHub OAuth Integration** - Fully working
- **Backend API Endpoints** - Connected accounts endpoint (`/api/me/connected-accounts`)
- **Frontend Component** - `ProfileConnectedAccountsComponent`
- **Routes** - `/profile/connected-accounts`
- **Unlink Functionality** - Remove connected accounts

### ⚠️ Partial Implementation
- **GitLab Integration** - OAuth configured, need to add to connected accounts UI
- **Bitbucket Integration** - Placeholder in UI, not yet implemented

## User Flow

### Connecting an Account
1. User navigates to `/profile/connected-accounts`
2. Clicks "Connect GitHub" button
3. Redirected to GitHub OAuth login
4. GitHub asks for permissions (user:email, repo)
5. After approval, redirected back to `/profile/connected-accounts?provider=github&status=success`
6. Component loads and displays connected account with:
   - GitHub username (login)
   - Avatar from GitHub
   - Permissions granted (scopes)
   - Token status (Valid/Expired/Revoked)
   - Last used timestamp

### Unlinking an Account
1. User clicks "Unlink" button on connected account
2. Confirmation dialog appears
3. If confirmed, POST to `/api/me/unlink-github`
4. GitHub credentials removed from database
5. Component updates to show "No GitHub account connected"

## API Endpoints

### Get Connected Accounts
```
GET /api/me/connected-accounts
Authorization: Bearer {JWT}
```

**Response:**
```json
{
  "github": {
    "provider": "github",
    "login": "username",
    "avatarUrl": "https://avatars.githubusercontent.com/u/123",
    "scopes": ["user:email", "repo"],
    "tokenStatus": "valid",
    "lastUsedAt": "2026-12-15T12:03:17Z"
  }
}
```

### Unlink GitHub
```
POST /api/me/unlink-github
Authorization: Bearer {JWT}
```

**Response:**
```json
{
  "message": "GitHub account unlinked"
}
```

## Database Storage

### UserAccount Entity
Connected provider credentials stored in:
- `githubProviderId` - GitHub username/login
- `githubAccessToken` - OAuth token (encrypted)
- `githubAvatarUrl` - Avatar URL

Similar fields exist for:
- `gitlabProviderId`, `gitlabAccessToken`, `gitlabAvatarUrl` (not yet wired)
- `bitbucketProviderId` (future)

## Frontend Components

### ProfileConnectedAccountsComponent
**Location:** `/app/features/profile/profile-connected-accounts/`

**Features:**
- Display connected GitHub account with avatar and login
- Show permission scopes granted
- Display token status (Valid/Expired/Revoked)
- Re-authorize button (refresh token)
- Unlink button with confirmation

**Integration Points:**
- `WorkspaceService.getConnectedAccounts()` - Fetch connected accounts
- `WorkspaceService.unlinkGithub()` - Remove GitHub link
- `AuthService` - Get user profile

### Profile Overview Component
**Location:** `/app/features/profile/profile-overview/`

**Shows:** Quick links to connected accounts (future enhancement)

## Routes

```typescript
{
  path: 'profile',
  loadComponent: ProfileWrapperComponent,
  children: [
    {
      path: 'overview',
      loadComponent: ProfileOverviewComponent
    },
    {
      path: 'connected-accounts',
      loadComponent: ProfileConnectedAccountsComponent
    },
    {
      path: '',
      redirectTo: 'overview'
    }
  ]
}
```

## OAuth Flow (Existing Account Connection)

1. User clicks "Connect GitHub" in `/profile/connected-accounts`
2. Frontend calls `GET /api/auth/oauth/github/login?userId={userId}`
3. Backend generates OAuth state with `login|{userId}` prefix
4. Backend returns redirect URL to GitHub
5. GitHub redirects to `GET /api/auth/oauth/github/callback?code=...&state=...`
6. Backend handler detects `login|` prefix, doesn't create new user, just updates credentials
7. Backend redirects to `/profile/connected-accounts?provider=github&status=success`
8. Frontend loads and displays connected account

## Token Status

- **Valid** - Token is current and usable
- **Expired** - Token has expired and needs re-authorization
- **Revoked** - User manually revoked access on GitHub

## Scopes

GitHub OAuth scopes granted:
- `user:email` - Read user email
- `repo` - Full access to public and private repositories

## Next Steps / Future Work

1. **GitLab Integration**
   - Add GitLab to connected accounts component
   - Add GitLab credentials to ProfileConnectedAccountsComponent template
   - Implement unlink for GitLab

2. **Bitbucket Integration**
   - Create OAuth service for Bitbucket
   - Add to connected accounts
   - Add database fields to UserAccount

3. **Multi-Account Support**
   - Support connecting multiple GitHub accounts
   - Support different OAuth apps per account

4. **Token Refresh**
   - Implement automatic token refresh
   - Handle expired tokens gracefully
   - Re-authorize flow

5. **Permissions Management**
   - Show what permissions are needed
   - Allow users to grant/revoke specific permissions
   - Request additional scopes on-demand

6. **Activity Logging**
   - Log when accounts are connected/disconnected
   - Track when provider tokens are used
   - Audit trail in security logs

## Troubleshooting

### "No GitHub account connected" after clicking Connect
- Check browser console for errors
- Verify OAuth credentials in .env file
- Check backend logs for OAuth errors

### Avatar not showing
- GitHub avatar URL may be invalid
- User account may not have set GitHub avatar

### "Could not unlink account" error
- Verify backend `/api/me/unlink-github` endpoint exists
- Check user is authenticated (JWT token valid)
- Check database user record exists

### OAuth redirect not working
- Verify redirect URIs in OAuth app settings match .env
- Check OAuth state parameter format (should be `login|{userId}`)
- Verify AuthService.profile is populated before connecting

## Security Considerations

✅ **Implemented:**
- OAuth tokens encrypted in database
- JWT authentication required for account operations
- State parameter prevents CSRF attacks
- Secure token exchange (code ↔ token)

⚠️ **TODO:**
- Token refresh strategy
- Revocation of old tokens
- Scope validation
- Rate limiting on OAuth operations

