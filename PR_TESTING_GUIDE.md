# Pull Request Testing Guide - Code Buddies AI Review

## 🎯 What You'll Test

You'll create a real PR on your GitLab repository (`mutindaalbunus5/family-management-and-contribution-system`), and Code Buddies will:
1. Receive a webhook notification when you push/create a PR
2. Analyze the code with AI (Claude)
3. Display findings in Code Buddies UI
4. Post comments on the GitLab PR

---

## ✅ Prerequisites

### 1. Verify Services Running
```bash
# Backend (port 8080)
curl http://localhost:8080/api/me

# AI Service (port 8000)
curl http://localhost:8000/health

# Frontend (port 4200)
# Just open http://localhost:4200 in browser
```

### 2. Repository Already Connected
✅ You've connected: `mutindaalbunus5/family-management-and-contribution-system`
✅ Webhook status: **Active** (you saw "active" in the UI)

### 3. GitLab Webhook Setup

Go to your GitLab repository:
1. Settings → Webhooks
2. Click **Add new webhook**
3. Enter webhook URL:
   ```
   http://your-local-ip:8080/webhooks/gitlab
   ```
   - Replace `your-local-ip` with your actual IP (e.g., `192.168.1.100`)
   - **NOT `localhost`** (GitLab can't reach localhost)

4. **Trigger events** to enable:
   - ✅ Push events
   - ✅ Merge request events (Merge Request)
   - ✅ Wiki Page events (optional)

5. Click **Add webhook**

### 4. Find Your Local IP
```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig

# Or use this for all platforms
ping $(hostname)
```

---

## 🚀 Step-by-Step PR Testing

### Step 1: Clone Your Repository Locally

```bash
git clone https://gitlab.com/mutindaalbunus5/family-management-and-contribution-system.git
cd family-management-and-contribution-system
```

### Step 2: Create a Test Branch

```bash
git checkout -b test-ai-review
```

### Step 3: Add Code With Issues

Create a new file with intentional bugs for AI to find:

**Option A: Python Issues** (if repo supports Python)
```bash
cat > bad_code.py << 'EOF'
# Security & Code Quality Issues

import os
import sys

# ISSUE 1: Hardcoded password
API_KEY = "sk-12345678901234567890123456789012"
PASSWORD = "admin123"

# ISSUE 2: SQL Injection vulnerability
def get_user(user_id):
    query = "SELECT * FROM users WHERE id = " + str(user_id)
    return execute(query)

# ISSUE 3: Unused imports
def process_data(data):
    # 'sys' imported but never used
    result = []
    for item in data:
        result.append(item * 2)
    return result

# ISSUE 4: Missing error handling
def parse_json(data):
    return json.loads(data)

# ISSUE 5: Weak cryptography
import hashlib
def hash_password(pwd):
    return hashlib.md5(pwd.encode()).hexdigest()

# ISSUE 6: Code duplication
def validate_email(email):
    if "@" not in email:
        return False
    if "." not in email:
        return False
    return True

def validate_phone(phone):
    if "-" not in phone:
        return False
    if " " not in phone:
        return False
    return True
EOF
```

**Option B: JavaScript Issues**
```bash
cat > bad_code.js << 'EOF'
// Security & Code Quality Issues

// ISSUE 1: Hardcoded credentials
const API_KEY = "sk-12345678901234567890";
const PASSWORD = "admin123";

// ISSUE 2: Unsafe eval
function executeUserCode(code) {
    return eval(code);  // DANGEROUS!
}

// ISSUE 3: SQL Injection
function getUser(userId) {
    const query = "SELECT * FROM users WHERE id = " + userId;
    return db.execute(query);
}

// ISSUE 4: Missing error handling
function fetchData(url) {
    return fetch(url).then(r => r.json());
}

// ISSUE 5: Unused variables
function calculate() {
    const unused = 42;
    return 10 + 20;
}

// ISSUE 6: Global variables
var globalCounter = 0;
var globalCache = {};

// ISSUE 7: No input validation
function processPayment(amount) {
    return submitPayment(amount);
}
EOF
```

**Option C: Java Issues**
```bash
cat > BadCode.java << 'EOF'
import java.sql.*;

public class BadCode {
    // ISSUE 1: Hardcoded credentials
    private static final String PASSWORD = "admin123";
    private static final String API_KEY = "sk-12345678";
    
    // ISSUE 2: SQL Injection
    public User getUser(String userId) {
        String query = "SELECT * FROM users WHERE id = " + userId;
        return executeQuery(query);
    }
    
    // ISSUE 3: No error handling
    public void readFile(String path) throws Exception {
        FileReader reader = new FileReader(path);
        reader.read();
    }
    
    // ISSUE 4: Missing null check
    public String processName(String name) {
        return name.toUpperCase();
    }
    
    // ISSUE 5: Weak cryptography
    public String hashPassword(String pwd) {
        return MD5.hash(pwd);
    }
}
EOF
```

### Step 4: Commit & Push

```bash
git add bad_code.*
git commit -m "Add test code for AI review - intentional issues for testing"
git push origin test-ai-review
```

### Step 5: Create a Merge Request on GitLab

1. Go to your GitLab repository
2. Click **Merge requests** tab
3. Click **New merge request**
4. Set:
   - **Source branch:** `test-ai-review`
   - **Target branch:** `main` or `master`
   - **Title:** "Test: AI Code Review"
   - **Description:** "Testing Code Buddies AI review functionality"
5. Click **Create merge request**

---

## 📊 Watch the Magic Happen

### In Code Buddies UI:

1. Go to **Repositories** page
2. Click on **mutindaalbunus5/family-management-and-contribution-system**
3. Scroll down to **Recent pull requests**
4. ✅ Your new PR should appear in the list
5. Click on the PR to see:
   - PR title and author
   - Gate status (PASS/WARN/BLOCK)
   - Findings from AI analysis

### In GitLab:

1. Go to your Merge Request
2. Scroll down to **Activity/Comments** section
3. ✅ You should see Code Buddies comments with:
   - Security issues found
   - Code quality problems
   - Severity levels (Critical, Warning, Info)
   - Suggestions for fixes

---

## 🔍 What AI Should Find

Depending on the code you added, Claude should identify:

### Security Issues:
- ✅ Hardcoded passwords/API keys
- ✅ SQL injection vulnerabilities
- ✅ Unsafe use of eval()
- ✅ Weak cryptography (MD5, SHA1)
- ✅ Missing input validation
- ✅ Missing error handling

### Code Quality Issues:
- ✅ Unused imports/variables
- ✅ Code duplication
- ✅ Missing null checks
- ✅ Poor variable naming
- ✅ Inconsistent formatting

### Suggestions:
- ✅ How to fix each issue
- ✅ Security best practices
- ✅ Code improvement recommendations

---

## 🧪 Expected Results

| Step | Expected Outcome | Status |
|------|-----------------|--------|
| Push code to GitLab | Webhook triggers | ⏳ |
| Backend receives webhook | Logs show webhook received | ⏳ |
| Code sent to AI Service | AI analyzes code | ⏳ |
| Findings stored in DB | PR appears in Code Buddies | ⏳ |
| Comments posted to GitLab | Merge request shows comments | ⏳ |
| Dashboard updates | Recent PRs list updates | ⏳ |

---

## 🐛 Troubleshooting

### PR Not Appearing in Code Buddies

**Check 1: Webhook was delivered**
```bash
# In Code Buddies UI
1. Go to Admin → Audit Logs
2. Search for your repository name or webhook event
3. Look for recent "webhook received" entries
```

**Check 2: Backend logs show webhook**
```bash
# Check backend terminal for logs like:
# [INFO] Received GitLab webhook for PR #123
# [INFO] Analyzing PR...
# [INFO] AI Service response: {...}
```

**Check 3: Webhook URL is correct**
```bash
# In GitLab: Settings → Webhooks → Your webhook
# Edit and check:
1. URL is correct (use IP, not localhost)
2. Token matches backend configuration
3. Trigger events include "Merge request"
```

### Comments Not Posted to GitLab

**Check 1: GitLab token is valid**
```bash
# Backend needs GitLab API token to post comments
# Check in backend/application.properties:
# gitlab.access.token=your-token
```

**Check 2: Findings exist**
```bash
# In Code Buddies UI:
1. Click on the PR
2. Go to "Findings" tab
3. Should see issues found by AI
```

### No Findings from AI

**Check 1: AI Service is running**
```bash
curl http://localhost:8000/health
# Should return: {"status": "ok"}
```

**Check 2: Claude API key is set**
```bash
# Check environment variables
echo $LLM_API_KEY
# Should show your sk-...
```

**Check 3: Backend logs show AI analysis**
```bash
# Check for log entries like:
# [DEBUG] Sending code to AI Service
# [DEBUG] AI response received
# [DEBUG] Findings processed
```

---

## 📝 Test Checklist

After creating your PR:

### Code Buddies Side
- [ ] PR appears in Recent Pull Requests list
- [ ] PR title displays correctly
- [ ] Author email is shown
- [ ] PR state shows (opened/merged/closed)
- [ ] Gate badge shows (PASS/WARN/BLOCK)
- [ ] Can click PR to view details
- [ ] Findings tab shows issues
- [ ] Issue severity badges are colored (red=critical, yellow=warning)

### GitLab Side
- [ ] Comments appear on the Merge Request
- [ ] Each issue has a comment
- [ ] Comments mention severity level
- [ ] Comments include code location (line number)
- [ ] Comments have helpful suggestions

### Dashboard
- [ ] Recent PR appears in statistics
- [ ] Gate pass rate updates
- [ ] Quality score updates
- [ ] Review count increments

---

## 🚀 Multi-PR Testing

After first PR works, try:

1. **Create PR #2 with clean code** (no issues)
   - Should get PASS gate
   - No findings

2. **Create PR #3 with one critical issue**
   - Should get BLOCK gate
   - Shows the critical finding

3. **Create PR #4 with multiple warnings**
   - Should get WARN gate
   - Shows all findings

---

## 📊 Test Results Log

Fill this out as you test:

```
Test Date: __________
GitLab Repo: mutindaalbunus5/family-management-and-contribution-system
Local IP: __________
Backend URL: http://localhost:8080
AI Service URL: http://localhost:8000
Frontend URL: http://localhost:4200

PR #1 - Bad Code
- Created branch: __________
- Pushed code: ✅ ❌
- PR created on GitLab: ✅ ❌
- Webhook received: ✅ ❌
- Found in Code Buddies: ✅ ❌
- Issues detected: _____ (count)
- Comments on GitLab: ✅ ❌
- Gate status: __________

Issues Found:
- Security issues: _____ (count)
- Code quality: _____ (count)
- Total findings: _____ (count)

Success: ✅ ❌
Notes: __________
```

---

## 💡 Tips for Better Testing

1. **Keep PRs small** - Easier to debug if something goes wrong
2. **Add intentional issues** - Makes sure AI is actually analyzing
3. **Monitor logs** - Both backend and AI service logs are helpful
4. **Check webhook history** - GitLab shows webhook delivery status
5. **Use audit logs** - Code Buddies audit logs show webhook events
6. **Test incrementally** - One feature at a time

---

## 🎯 Success Indicators

Your PR testing is working when:

✅ PR appears in Code Buddies UI within 1-2 minutes of creation
✅ AI finds the intentional security issues
✅ Gate status correctly reflects code quality
✅ Comments appear on GitLab MR
✅ No errors in backend/AI service logs
✅ Webhook delivery shows "success" in GitLab

---

## 🆘 Still Having Issues?

Check these logs:

**Backend Logs:**
```bash
# Terminal where you ran: mvn spring-boot:run
# Look for:
# - Webhook received logs
# - AI Service call logs
# - Any error stacktraces
```

**AI Service Logs:**
```bash
# Terminal where you ran: uvicorn app.main:app
# Look for:
# - Code analysis request
# - Claude API call
# - Any errors from Claude
```

**Frontend Console:**
```bash
# Press F12 → Console
# Look for:
# - Any red error messages
# - Network tab shows failed requests
```

---

## 🎉 You're Ready!

You have everything set up. Now:

1. ✅ Create your test branch
2. ✅ Add bad code
3. ✅ Push and create PR on GitLab
4. ✅ Watch Code Buddies analyze it
5. ✅ See findings on GitLab MR
6. ✅ Celebrate! 🚀

Happy testing!
