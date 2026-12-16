# OAuth Auto-Registration Fix - Complete Summary

## Problem
Users signing up via Google/GitHub/GitLab were receiving "User not found" error (404) even though the backend should be creating them as TEAM_LEAD. The state parsing logic was complex and causing issues.

## Root Cause
The OAuth callback handler was using complex state parsing (`"signup|<UUID>"` vs `"login|<userId>"`) but the logic wasn't handling all cases properly. When the state didn't match expectations, it would throw "User not found".

## Solution: Simplified OAuth Flow

### New Logic (All Providers)
```
1. User clicks "Sign up with Google/GitHub/GitLab"
2. Frontend requests /api/auth/oauth/{provider}/login
3. Backend returns OAuth provider URL with CSRF state
4. User authenticates with provider and is redirected to callback
5. Backend OAuth handler:
   ✓ Exchanges code for access token
   ✓ Fetches user info from provider
   ✓ Checks if user exists in DB by email
   ✓ If NOT exist → Creates new user with TEAM_LEAD role
   ✓ If exists → Uses existing user
   ✓ Updates OAuth provider credentials
   ✓ Auto-logs user in (creates JWT tokens)
6. Frontend redirects to /oauth-success page with tokens
7. Frontend stores tokens and redirects to dashboard
```

### Key Changes

#### Backend (GoogleOAuthService.java)
```java
// OLD: Complex state parsing with separate signup/login branches
// NEW: Simple logic - always check existence and create if needed

UserAccount user = userRepo.findByEmailIgnoreCase(email).orElse(null);

if (user == null) {
    // CREATE new user - register as TEAM_LEAD
    user = UserAccount.create(email, null, displayName, Role.TEAM_LEAD, null);
} else {
    // Use existing user
}

// Update OAuth credentials and save
user.setGithubProviderId(googleId);
user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
user.setGithubAvatarUrl(avatarUrl);

userRepo.save(user);
```

#### Backend (AuthController.java)
```java
// /api/auth/oauth/{provider}/login
// - Simplified to generate random state (CSRF only)
// - Auto-login ALL users (signup and login use same endpoint)
// - Always redirect to /oauth-success with JWT tokens

@GetMapping("/oauth/{provider}/login")
public Map<String, String> oauthLogin(@PathVariable String provider, ...) {
    String state = UUID.randomUUID().toString(); // CSRF protection only
    String redirectUrl = switch(provider) { ... }
    return Map.of("redirectUrl", redirectUrl);
}

@GetMapping("/oauth/{provider}/callback")
public RedirectView callback(...) {
    // Removed state parsing logic
    // Always auto-login user
    AuthService.TokenResponse tokens = authService.loginWithOAuth(userEmail);
    return new RedirectView("http://localhost:4200/oauth-success?..." + tokens);
}
```

#### Frontend (register.component.ts)
```typescript
// Changed from getOAuthSignupUrl to getOAuthLoginUrl
// Same endpoint handles both signup and login
this.authService.getOAuthLoginUrl(provider).subscribe({
    next: (response) => {
        window.location.href = response.redirectUrl;
    }
});
```

#### Frontend (auth.service.ts)
```typescript
// Removed getOAuthSignupUrl - no longer needed
// getOAuthLoginUrl now handles everything
```

### Files Modified
1. **Backend OAuth Services** (all three providers):
   - `/backend/src/main/java/com/codebuddies/review/auth/GoogleOAuthService.java`
   - `/backend/src/main/java/com/codebuddies/review/auth/GithubOAuthService.java`
   - `/backend/src/main/java/com/codebuddies/review/auth/GitlabOAuthService.java`

2. **Backend Controller**:
   - `/backend/src/main/java/com/codebuddies/review/auth/AuthController.java`

3. **Frontend Auth Service**:
   - `/frontend/src/app/services/auth.service.ts`

4. **Frontend Register Component**:
   - `/frontend/src/app/features/auth/register/register.component.ts`

## User Roles
All new OAuth users are created with **TEAM_LEAD** role:
```java
user = UserAccount.create(email, null, displayName, Role.TEAM_LEAD, null);
```

## Enhanced Logging
Added comprehensive debug logging to trace the flow:
```
DEBUG [Google]: OAuth callback - email=...
DEBUG [Google]: Creating new user as TEAM_LEAD - email=..., id=...
DEBUG [Google]: Saving user to database
DEBUG [Google]: User saved successfully - id=..., email=...
DEBUG [Google]: User verified in database - id=..., role=TEAM_LEAD
```

## Testing OAuth Signup
To test the fixed OAuth signup:

1. **Start Backend**:
   ```bash
   cd backend && bash run-local.sh
   ```

2. **Start Frontend**:
   ```bash
   cd frontend && npm start
   ```

3. **Test Signup**:
   - Go to http://localhost:4200/register
   - Click "Sign up with Google" (or GitHub/GitLab)
   - Authenticate with provider
   - Check database: User should be created with role=TEAM_LEAD
   - Frontend should auto-redirect to dashboard with user logged in

## Database Verification
After OAuth signup, check database:
```sql
SELECT id, email, display_name, role, status, created_at 
FROM users 
WHERE email = 'your-oauth-email@example.com';
```

Expected:
- `role` = `TEAM_LEAD`
- `status` = `ACTIVE`
- `password_hash` = `NULL` (OAuth users have no password)
- `github_provider_id` = populated (if signed with GitHub, etc.)

## Next Steps
1. ✓ Fix OAuth auto-registration and user creation
2. Test invitation workflow (send invites to new OAuth users)
3. Test connected accounts (linking multiple providers)
4. Verify email sending works for invitations
