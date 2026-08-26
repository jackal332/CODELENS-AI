from app.reviewer import review_files


def test_heuristic_finds_eval_on_added_line():
    files = [{
        "path": "web/app.js",
        "language": "javascript",
        "diff": "@@ -1,1 +1,2 @@\n keep\n+eval(userInput)\n",
    }]
    findings = review_files(files, "Harden input", "Prevent XSS")
    assert findings
    assert findings[0]["file_path"] == "web/app.js"
    assert findings[0]["category"] == "security"


def test_drops_finding_not_in_diff_via_normalize_path():
    files = [{
        "path": "web/app.js",
        "language": "javascript",
        "diff": "@@ -1,1 +1,2 @@\n keep\n+const x = 1\n",
    }]
    findings = review_files(files, "noop", "")
    assert all(f["file_path"] == "web/app.js" for f in findings)
    assert all(f["line"] == 2 for f in findings)
