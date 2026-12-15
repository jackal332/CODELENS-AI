# Testing Guide - AI Code Review Platform

## 🧪 Pre-Testing Checklist

Before you start testing, ensure all services are running:

### 1. Start MySQL Database
```bash
# Option A: Docker
docker run -d --name mysql-review \
  -e MYSQL_ROOT_PASSWORD=66alb45nu@s \
  -p 3306:3306 \
  mysql:8

# Option B: Docker Compose
docker-compose up -d mysql
```

### 2. Start Backend (Java/Spring Boot)
```bash
cd backend
mvn spring-boot:run
# Backend will be at: http://localhost:8080
```

### 3. Start AI Service (Python)
```bash
cd ai-service
source .venv/bin/activate  # Mac/Linux
# OR
.venv\Scripts\activate.bat  # Windows

# Set environment variables
export LLM_API_KEY="your-anthropic-api-key"  # Get from console.anthropic.com
export LLM_PROVIDER="anthropic"
export LLM_MODEL="claude-3-5-sonnet-20241022"
export AI_SERVICE_TOKEN="change-me-internal-shared-secret"

python3 -m uvicorn app.main:app --port 8000
# AI Service will be at: http://localhost:8000
```

### 4. Start Frontend (Angular)
```bash
cd frontend
npm install  # Only first time
npm start
# Frontend will open at: http://localhost:4200
```

---

## ✅ Feature Testing Checklist

### Authentication Tests
- [ ] Login as Admin (admin@codebuddies.dev / ChangeMe!Admin1)
- [ ] Login as Team Lead (lead@codebuddies.dev / ChangeMe!Lead1)
- [ ] Login as Developer (dev@codebuddies.dev / ChangeMe!Dev1)
- [ ] Verify banner appears on all pages
- [ ] Test logout functionality

### Admin Pages with Banner
- [ ] Admin Dashboard - verify banner displays
- [ ] Admin Users - verify banner displays
- [ ] Admin Teams - verify banner displays (should NOT have duplicate header now)
- [ ] Security Management - verify banner displays
- [ ] Security Events - verify banner displays
- [ ] Login History - verify banner displays
- [ ] Audit Logs - verify banner displays and scrolling works
- [ ] System Health - verify banner displays

### Team Lead Pages with Banner
- [ ] Team Lead Dashboard - verify banner displays
- [ ] Repositories - verify banner displays
- [ ] Team Analytics - verify banner and analytics load
- [ ] Audit Log - verify banner displays
- [ ] Repository Detail - verify banner displays
- [ ] Repository Configuration - verify banner displays
- [ ] Repository Team Management - verify banner displays and members persist

### Repository Management
- [ ] Connect a GitLab repository with PAT token
- [ ] Verify repository appears in list (check GitLab URL label, not GitHub)
- [ ] Click on repository to view details
- [ ] Verify "Recent pull requests" section loads
- [ ] Go to Repository Config and update thresholds
- [ ] Go to Repository Team and assign a member
- [ ] Refresh page - verify member still appears (not lost)
- [ ] Go to Repository Team and remove member
- [ ] Add multiple patterns to excluded paths
- [ ] Verify "Live matched sample files" updates in real-time
- [ ] Save configuration

### Banner Styling
- [ ] Banner is sticky (stays at top while scrolling)
- [ ] Banner shows correct icon for each page
- [ ] Banner shows correct page title
- [ ] Banner shows correct description
- [ ] Banner stats display (3 stat cards with icons and labels)
- [ ] Refresh button works (page reloads, data updates)
- [ ] Banner looks professional and consistent

### Pull Request Testing

#### Prerequisites
1. Connect a GitHub or GitLab repository
2. GitHub Setup:
   - Go to your GitHub repository Settings
   - Add Webhook: `http://your-ip:8080/webhooks/github`
   - Events: Pull requests, Push
   
3. GitLab Setup:
   - Go to your GitLab project Settings → Webhooks
   - Add Webhook: `http://your-ip:8080/webhooks/gitlab`
   - Trigger: Push, Merge Request

#### Create a Test Pull Request
- [ ] Clone the connected repository locally
- [ ] Create a new branch: `git checkout -b test-review`
- [ ] Add a file with intentional code issues:
```python
# Example: bad_code.py with security issues
import os
password = "hardcoded_password_123"  # Security issue
eval(user_input)  # Code injection risk
```
- [ ] Commit: `git add . && git commit -m "Test code review"`
- [ ] Push: `git push origin test-review`
- [ ] Create a Pull Request on GitHub/GitLab
- [ ] Go back to Code Buddies and check Repositories page
- [ ] Check if PR appears in "Recent pull requests"

#### Verify Code Review Results
- [ ] PR status changes in Code Buddies UI
- [ ] Go to PR detail view
- [ ] Review findings are displayed
- [ ] Check severity badges (Critical, Warning, Info)
- [ ] Verify gate status (PASS/WARN/BLOCK based on thresholds)
- [ ] Check GitHub/GitLab PR comments for findings

### Filtering Tests (Audit Log Page)
- [ ] Filter by search term - results update
- [ ] Filter by module dropdown - results update
- [ ] Filter by action dropdown - results update
- [ ] Filter by status dropdown - results update
- [ ] Add date range filters - results update
- [ ] Multiple filters together - all apply correctly
- [ ] Clear filters button - resets all filters

### Pagination Tests
- [ ] Paginator shows correct number of items
- [ ] Change page size (25, 50, 100)
- [ ] Navigate between pages
- [ ] Page data updates correctly

### Scroll/Sticky Behavior
- [ ] Scroll down pages with banners - banner stays fixed
- [ ] Scroll through long tables - banner remains visible
- [ ] Scroll back up - banner still sticky
- [ ] Banner doesn't overlap content

### Responsive Design
- [ ] Test on desktop (1920x1080)
- [ ] Test on tablet (768x1024)
- [ ] Test on mobile (375x667)
- [ ] Banner adapts to screen size
- [ ] Tables are readable on all sizes
- [ ] Forms are usable on mobile

---

## 🐛 Common Issues & Fixes

### Backend Issues
```bash
# Port 8080 already in use
lsof -i :8080
kill -9 <PID>

# Database connection failed
# Check MySQL is running: docker ps
# Verify credentials in backend/application.properties

# AI Service not responding
# Verify AI_SERVICE_TOKEN matches between backend and ai-service
# Check: http://localhost:8000/health
```

### Frontend Issues
```bash
# CORS errors
# Backend should allow frontend origin (8200 → 8080)

# API not found (404)
# Verify backend is running on 8080
# Check network tab in browser dev tools

# Styling not loading
# Clear cache: Ctrl+Shift+Delete (Chrome)
# Hard reload: Ctrl+Shift+R or Cmd+Shift+R
```

### Banner/Navigation Issues
- [ ] Banner not showing? Verify component is imported
- [ ] Banner scrolling with content? Check sticky positioning in CSS
- [ ] Stats not displaying? Check BannerStat data is populated
- [ ] Wrong title on banner? Verify title is passed correctly

---

## 📊 Test Results Template

Use this template to document your testing:

```
Test Date: ________
Tester: ________
Backend Version: ________
Frontend Version: ________

PASSED:
- [ ] Feature X
- [ ] Feature Y

FAILED:
- [ ] Feature Z
  Details: ________
  Steps to reproduce: ________
  Error message: ________

NOTES:
- ________
```

---

## 🎯 Quick Test (5 minutes)

If you just want a quick smoke test:

1. ✅ Login as admin
2. ✅ Navigate to Audit Logs - verify banner displays
3. ✅ Scroll down table - verify banner stays sticky
4. ✅ Click refresh button on banner - page reloads
5. ✅ Navigate to Repositories - verify list loads
6. ✅ Click on a repository - verify detail page shows banner
7. ✅ Logout

---

## 🚀 Full Test (30 minutes)

For comprehensive testing:

1. Test all 3 login roles
2. Verify banner on all major pages
3. Test repository operations (connect, configure, manage team)
4. Test audit log filtering
5. Test sticky banner behavior
6. Test member persistence
7. Test repository detail page

---

## 📝 Reporting Issues

When reporting issues, include:
1. **What were you doing?** - Step-by-step reproduction
2. **What did you expect?** - Expected behavior
3. **What happened?** - Actual behavior
4. **Screenshots/videos** - Visual evidence
5. **Browser/Device** - Chrome/Firefox, Windows/Mac, screen size
6. **Console errors** - Check F12 → Console tab for JS errors
7. **Network errors** - Check F12 → Network tab for failed requests

---

## ✨ Success Indicators

Your testing is successful when:
- ✅ All pages display the blue security banner
- ✅ Banners stay sticky while scrolling
- ✅ Members don't disappear on page refresh
- ✅ All filters work on audit logs
- ✅ Repository operations complete successfully
- ✅ No console errors (F12 → Console)
- ✅ No network errors (F12 → Network)
- ✅ Responsive design works on mobile

Happy testing! 🎉
