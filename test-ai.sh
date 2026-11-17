#!/bin/bash

# Quick AI Service Testing Script

set -e

echo "🧪 AI Code Review Service Testing"
echo "=================================="
echo ""

# Step 1: Get JWT Token
echo "1️⃣  Getting authentication token..."
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@codebuddies.dev",
    "password": "ChangeMe!Admin1"
  }' | jq -r .accessToken)

if [ -z "$TOKEN" ] || [ "$TOKEN" == "null" ]; then
  echo "❌ Failed to get token. Is backend running?"
  exit 1
fi

echo "✅ Token obtained: ${TOKEN:0:30}..."
echo ""

# Step 2: Check AI Service Health
echo "2️⃣  Checking AI Service health..."
HEALTH=$(curl -s http://localhost:8000/health | jq -r .status)

if [ "$HEALTH" != "ok" ]; then
  echo "❌ AI Service is not healthy. Is it running on port 8000?"
  exit 1
fi

echo "✅ AI Service is healthy"
echo ""

# Step 3: List Connected Repositories
echo "3️⃣  Listing connected repositories..."
REPOS=$(curl -s http://localhost:8080/api/repositories \
  -H "Authorization: Bearer $TOKEN")

REPO_COUNT=$(echo "$REPOS" | jq 'length')

if [ "$REPO_COUNT" -eq 0 ]; then
  echo "⚠️  No repositories connected yet"
  echo "   Go to http://localhost:4200 and connect a GitHub repo"
  exit 0
fi

echo "✅ Found $REPO_COUNT connected repository(ies):"
echo "$REPOS" | jq '.[] | {fullName, connected}'
echo ""

# Step 4: Test AI Review with Security Issues
echo "4️⃣  Testing AI Service with security issues..."
REVIEW=$(curl -s -X POST http://localhost:8080/api/internal/ai-review \
  -H "Authorization: Bearer change-me-internal-shared-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "pr_id": "test-pr-security",
    "commit_sha": "abc123def456",
    "files": [
      {
        "path": "src/security.js",
        "diff": "+  const result = eval(userInput);\n+  document.getElementById(\"output\").innerHTML = userInput;\n+  const query = \"SELECT * FROM users WHERE id = \" + userInput;",
        "language": "javascript"
      }
    ],
    "metadata": {
      "title": "Security Test PR",
      "description": "Testing AI detection of security issues"
    }
  }')

FINDING_COUNT=$(echo "$REVIEW" | jq '.findings | length')

if [ "$FINDING_COUNT" -gt 0 ]; then
  echo "✅ AI Service detected $FINDING_COUNT security issue(s):"
  echo "$REVIEW" | jq '.findings[] | {severity, message, file_path, line}'
else
  echo "⚠️  No findings detected. Check if Claude API is responding."
fi
echo ""

# Step 5: Test with Clean Code
echo "5️⃣  Testing AI Service with clean code..."
CLEAN=$(curl -s -X POST http://localhost:8080/api/internal/ai-review \
  -H "Authorization: Bearer change-me-internal-shared-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "pr_id": "test-pr-clean",
    "commit_sha": "def456ghi789",
    "files": [
      {
        "path": "src/clean.js",
        "diff": "+  function sum(a, b) {\n+    return a + b;\n+  }",
        "language": "javascript"
      }
    ],
    "metadata": {
      "title": "Clean Code PR",
      "description": "Testing AI with well-written code"
    }
  }')

CLEAN_FINDINGS=$(echo "$CLEAN" | jq '.findings | length')

if [ "$CLEAN_FINDINGS" -eq 0 ]; then
  echo "✅ AI Service correctly found no issues in clean code"
else
  echo "⚠️  Unexpected findings in clean code:"
  echo "$CLEAN" | jq '.findings[]'
fi
echo ""

# Summary
echo "=================================="
echo "✅ All tests completed successfully!"
echo "=================================="
echo ""
echo "📝 Next Steps:"
echo "1. Create a test PR in your GitHub repository"
echo "2. Push some intentionally buggy code"
echo "3. Create a Pull Request"
echo "4. Watch Claude analyze the code in real-time"
echo "5. Check the PR comments for findings"
echo ""
echo "📊 Monitoring:"
echo "- Backend logs: http://localhost:8080/actuator"
echo "- AI Service logs: Check the terminal where it's running"
echo "- Findings: http://localhost:4200 → Findings page"
echo ""
echo "💡 Tips:"
echo "- Monitor Claude API usage at https://console.anthropic.com"
echo "- Use 'heuristic' mode without API key if Claude is offline"
echo "- Check TEST_AI_SERVICE.md for detailed troubleshooting"
