from __future__ import annotations

import json
import os
import re
from typing import Any

import httpx

CATEGORIES = {"bug", "security", "performance", "style", "maintainability"}
SEVERITIES = {"critical", "high", "medium", "low", "info"}

SYSTEM_PROMPT = """You are a senior code reviewer. Review the unified diff for one pull request.
Return ONLY valid JSON with this schema:
{"findings":[{"category":"bug|security|performance|style|maintainability","severity":"critical|high|medium|low|info","file_path":"...","line":1,"message":"...","suggested_fix":"...","confidence":0.0}]}
Rules:
- Every finding must reference a file path and a line that appears as an added (+) line in the diff.
- Prefer security and correctness over style.
- If there are no issues, return {"findings":[]}.
- confidence is 0-1 reflecting how sure you are.
"""

ADDED_LINE = re.compile(r"^\+(?!\+\+)")
HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")


def review_files(files: list[dict[str, str]], title: str, description: str) -> list[dict[str, Any]]:
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if api_key:
        try:
            parsed = _call_llm(files, title, description, api_key)
            return _normalize(parsed, files)
        except Exception:
            # Fall through to heuristic parser so a provider outage still yields structured output.
            pass
    return _normalize(_heuristic_findings(files, title, description), files)


def _call_llm(files: list[dict[str, str]], title: str, description: str, api_key: str) -> dict[str, Any]:
    provider = os.environ.get("LLM_PROVIDER", "anthropic").lower()
    
    if provider == "anthropic":
        return _call_anthropic(files, title, description, api_key)
    else:
        return _call_openai(files, title, description, api_key)


def _call_anthropic(files: list[dict[str, str]], title: str, description: str, api_key: str) -> dict[str, Any]:
    model = os.environ.get("LLM_MODEL", "claude-3-5-sonnet-20241022")
    user_content = {
        "title": title,
        "description": description,
        "files": files,
    }
    
    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
    }
    
    body = {
        "model": model,
        "max_tokens": 4096,
        "system": SYSTEM_PROMPT,
        "messages": [
            {"role": "user", "content": json.dumps(user_content)}
        ]
    }
    
    with httpx.Client(timeout=25.0) as client:
        response = client.post("https://api.anthropic.com/v1/messages", headers=headers, json=body)
        response.raise_for_status()
        content = response.json()["content"][0]["text"]
    return json.loads(content)


def _call_openai(files: list[dict[str, str]], title: str, description: str, api_key: str) -> dict[str, Any]:
    base = os.environ.get("LLM_API_BASE", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")
    user = {
        "title": title,
        "description": description,
        "files": files,
    }
    body = {
        "model": model,
        "temperature": 0.1,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": json.dumps(user)},
        ],
    }
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    with httpx.Client(timeout=25.0) as client:
        response = client.post(f"{base}/chat/completions", headers=headers, json=body)
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
    return json.loads(content)


def _heuristic_findings(files: list[dict[str, str]], title: str, description: str) -> dict[str, Any]:
    """Structured review without a live LLM: pattern + PR-context scoring (not a pass-through)."""
    findings: list[dict[str, Any]] = []
    context = f"{title}\n{description}".lower()
    rules = [
        ("eval(", "security", "high", "Use of eval() is unsafe", "Remove eval and use explicit parsing.", 0.86),
        ("innerHTML", "security", "high", "DOM XSS risk via innerHTML", "Use textContent or sanitize.", 0.8),
        ("password", "security", "critical", "Possible credential in source", "Load secrets from the environment.", 0.72),
        ("TODO", "maintainability", "low", "Leftover TODO in changed code", "Resolve or ticket the TODO.", 0.55),
        ("catch (", "maintainability", "medium", "Check error handling in this catch", "Log or rethrow with context.", 0.58),
        ("SELECT ", "security", "high", "SQL in application code", "Use a parameterized query.", 0.7),
    ]
    for file in files:
        for line_no, text in _added_lines(file.get("diff", "")):
            for needle, category, severity, message, fix, confidence in rules:
                if needle.lower() in text.lower():
                    if "security" in context and category == "security":
                        confidence = min(0.95, confidence + 0.08)
                    findings.append({
                        "category": category,
                        "severity": severity,
                        "file_path": file["path"],
                        "line": line_no,
                        "message": message,
                        "suggested_fix": fix,
                        "confidence": confidence,
                    })
    return {"findings": findings}


def _added_lines(diff: str) -> list[tuple[int, str]]:
    lines: list[tuple[int, str]] = []
    new_line = 0
    for raw in diff.splitlines():
        hunk = HUNK.match(raw)
        if hunk:
            new_line = int(hunk.group(1))
            continue
        if raw.startswith(("+++", "---", "diff ", "index ")):
            continue
        if raw.startswith("+"):
            lines.append((new_line, raw[1:]))
            new_line += 1
        elif raw.startswith("-") or raw.startswith("\\"):
            continue
        else:
            new_line += 1
    return lines


def _normalize(payload: dict[str, Any], files: list[dict[str, str]]) -> list[dict[str, Any]]:
    allowed_lines: dict[str, set[int]] = {}
    for file in files:
        allowed_lines[file["path"]] = {line for line, _ in _added_lines(file.get("diff", ""))}
    out: list[dict[str, Any]] = []
    for item in payload.get("findings") or []:
        category = str(item.get("category", "")).lower()
        severity = str(item.get("severity", "")).lower()
        path = item.get("file_path")
        line = item.get("line")
        if category not in CATEGORIES or severity not in SEVERITIES:
            continue
        if path not in allowed_lines or not isinstance(line, int) or line not in allowed_lines[path]:
            continue
        try:
            confidence = float(item.get("confidence", 0.5))
        except (TypeError, ValueError):
            continue
        out.append({
            "category": category,
            "severity": severity,
            "file_path": path,
            "line": line,
            "message": str(item.get("message", "")),
            "suggested_fix": item.get("suggested_fix"),
            "confidence": max(0.0, min(1.0, confidence)),
        })
    return out
