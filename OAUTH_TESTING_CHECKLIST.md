# OAuth Testing Checklist

## Pre-Flight Setup
- [ ] Ensure database is running (PostgreSQL on localhost:5432)
- [ ] Ensure database credentials are correct (TECHKING/66alb45nu@s)
- [ ] Ensure database `code_review` exists and tables are created
- [ ] Ensure OAuth credentials are configured in application-local.properties:
  - Google: CLIENT_ID, CLIENT_SECRET, REDIRECT_URI
  - GitHub: CLIENT_ID, CLIENT_SECRET, REDIRECT_URI
  - GitLab: CLIENT_ID, CLIENT_SECRET, REDIRECT_URI

## Startup
```bash
# Terminal 1: Backend
cd /home/albunus/Music/new\ project/ai-code-review/backend
bash run-local.sh
# Should see: "Started ReviewPlatformApplication in X seconds"

# Terminal 2: Frontend
cd /home/albunus/Music/new\ project/ai-code-review/frontend
npm start
# Should see: "✔ Compiled successfully" or similar
```

## Test Case 1: Google OAuth Signup (New User)
- [ ] Navigate to http://localhost:4200/register
- [ ] Click "Sign up with Google"
- [ ] Sign in with a test Google account (not previously used)
- [ ] Accept permissions
- [ ] Should be redirected to /oauth-success page
- [ ] Check browser console for token storage logs
- [ ] Should eventually redirect to /dashboard
- [ ] Verify user is logged in (profile visible)
- [ ] **Database Check**:
  ```sql
  SELECT email, role, status, password_hash, github_provider_id FROM users 
  WHERE email = 'test-google@gmail.com';
  ```
  Expected: role=TEAM_LEAD, status=ACTIVE, password_hash=NULL, github_provider_id=populated

## Test Case 2: GitHub OAuth Signup (New User)
- [ ] Logout if logged in
- [ ] Navigate to http://localhost:4200/register
- [ ] Click "Sign up with GitHub"
- [ ] Sign in with a test GitHub account (not previously used)
- [ ] Authorize application
- [ ] Should be redirected to /oauth-success page
- [ ] Should eventually redirect to /dashboard
- [ ] **Database Check**:
  ```sql
  SELECT email, role, status, password_hash, github_provider_id FROM users 
  WHERE email = 'test-github@example.com';
  ```
  Expected: role=TEAM_LEAD, status=ACTIVE

## Test Case 3: GitLab OAuth Signup (New User)
- [ ] Logout if logged in
- [ ] Navigate to http://localhost:4200/register
- [ ] Click "Sign up with GitLab"
- [ ] Sign in with a test GitLab account (not previously used)
- [ ] Authorize application
- [ ] Should be redirected to /oauth-success page
- [ ] Should eventually redirect to /dashboard
- [ ] **Database Check**: Same verification as GitHub

## Test Case 4: OAuth Signup with Existing Email (Edge Case)
- [ ] Manually create a user in database:
  ```sql
  INSERT INTO users (id, email, display_name, role, status, created_at, updated_at) 
  VALUES (uuid_generate_v4(), 'existing@test.com', 'Existing User', 'DEVELOPER', 'ACTIVE', NOW(), NOW());
  ```
- [ ] Try OAuth signup using an OAuth provider with same email (existing@test.com)
- [ ] Should recognize existing user
- [ ] Should update OAuth provider credentials
- [ ] Should login successfully
- [ ] **Role should remain DEVELOPER** (not changed to TEAM_LEAD)

## Test Case 5: Duplicate OAuth Signup (Same Email, Different Provider)
- [ ] Sign up with Google as: `multiauth@test.com`
- [ ] User created with TEAM_LEAD role
- [ ] Logout
- [ ] Sign up with GitHub as: `multiauth@test.com`
- [ ] Should recognize same user
- [ ] Should update GitHub provider info
- [ ] User should still have TEAM_LEAD role
- [ ] User should have both Google and GitHub providers linked

## Test Case 6: Login After OAuth Signup
- [ ] After OAuth signup test, logout
- [ ] Navigate to http://localhost:4200/login
- [ ] Try logging in with the OAuth email and any password
- [ ] Should fail (OAuth users have no password)
- [ ] Should show error message
- [ ] Go back to register and try OAuth signup with same email
- [ ] Should recognize existing user and login

## Test Case 7: Page Refresh After OAuth Signup
- [ ] Complete OAuth signup flow
- [ ] After redirect to dashboard, refresh page
- [ ] User should remain logged in
- [ ] Check browser DevTools → Storage:
  - [ ] sessionStorage should have: `codelens_refresh`, `codelens_profile`
  - [ ] localStorage should have: `access_token`, `refresh_token`

## Backend Logging Verification
When running backend, you should see logs like:
```
DEBUG: OAuth initiated for provider: google, authenticated=false
DEBUG [Google]: OAuth callback - email=test@example.com, state=...
DEBUG [Google]: Creating new user as TEAM_LEAD - email=test@example.com, id=12345678-...
DEBUG [Google]: Saving user to database
DEBUG [Google]: User saved successfully - id=12345678-..., email=test@example.com
DEBUG [Google]: User verified in database - id=12345678-..., role=TEAM_LEAD
DEBUG: OAuth callback successful for provider: google, email: test@example.com
DEBUG: Auto-logging in user: test@example.com
DEBUG: Generated JWT tokens for user: test@example.com
DEBUG: Redirecting to oauth-success
```

## Error Scenarios to Test
- [ ] **Canceled OAuth**: User cancels at OAuth provider → Should redirect with error
- [ ] **Invalid OAuth Code**: Send invalid code → Should show error message
- [ ] **Network Error**: Disconnect during token exchange → Should show error
- [ ] **Missing OAuth Config**: Remove CLIENT_ID → Should show "not configured" error

## Performance Checks
- [ ] OAuth callback should complete in < 2 seconds
- [ ] User should be in database immediately after callback
- [ ] JWT token generation should be instant
- [ ] Page redirect to dashboard should happen within 1 second

## Success Criteria
✓ All test cases pass  
✓ Users are created as TEAM_LEAD  
✓ Users can signup with all three providers  
✓ OAuth credentials are properly encrypted and stored  
✓ Users are auto-logged in after OAuth signup  
✓ Existing users are recognized and not duplicated  
✓ User data persists after page refresh  
✓ Browser console shows no errors  
✓ Database shows correct user records  

## Troubleshooting
If tests fail:
1. Check backend logs for DEBUG messages
2. Check browser console for errors
3. Verify database connection: `psql -U TECHKING -d code_review`
4. Verify OAuth credentials in application-local.properties
5. Check that tokens are being generated: Look for JWT token in logs
6. Verify CORS is not blocking requests: Check browser Network tab

## Post-Testing
- [ ] Document any issues found
- [ ] Record any performance metrics
- [ ] Verify database integrity
- [ ] Clean up test users from database if needed:
  ```sql
  DELETE FROM users WHERE email LIKE 'test-%@%';
  ```
