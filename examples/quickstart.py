#!/usr/bin/env python3
"""
Spley Labs Quickstart (Python 3.9+, ZERO pip dependencies)

Demonstrates:
  1. Invoking the local zero-proxy stdio MCP server via JSON-RPC 2.0
  2. Calling hosted batch Apify REST APIs when APIFY_TOKEN is set

Run:
  python3 examples/quickstart.py
"""
import json
import os
import pathlib
import subprocess
import urllib.request

SERVER_PATH = str(pathlib.Path(__file__).resolve().parent.parent / "index.mjs")


def call_local_mcp(tool_name: str, arguments: dict) -> dict:
    proc = subprocess.Popen(
        ["node", SERVER_PATH],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    assert proc.stdin and proc.stdout
    proc.stdin.write(json.dumps({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}}) + "\n")
    proc.stdin.write(
        json.dumps(
            {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": tool_name, "arguments": arguments}}
        )
        + "\n"
    )
    proc.stdin.flush()

    result = None
    for line in proc.stdout:
        msg = json.loads(line)
        if msg.get("id") == 2:
            if msg.get("result", {}).get("isError"):
                raise RuntimeError(msg["result"]["content"][0]["text"])
            result = json.loads(msg["result"]["content"][0]["text"])
            break
    proc.terminate()
    proc.wait(timeout=5)
    return result


if __name__ == "__main__":
    jobs = call_local_mcp("get_remote_tech_jobs", {"ats": "ashby", "companySlug": "linear", "limit": 5})
    print(
        "Local MCP -> get_remote_tech_jobs:",
        {"company": jobs["companySlug"], "totalBoardJobs": jobs["totalBoardJobs"], "sampleTitle": jobs["jobs"][0]["title"]},
    )

    geo = call_local_mcp("audit_agentic_readiness", {"domain": "stripe.com"})
    print(
        "Local MCP -> audit_agentic_readiness:",
        {
            "domain": geo["domain"],
            "score": geo["agenticReadinessScore"],
            "grade": geo["grade"],
            "allowedAiCrawlers": geo["allowedAiCrawlers"],
            "llmsTxt": geo["manifests"]["llmsTxt"],
        },
    )

    token = os.environ.get("APIFY_TOKEN")
    if token:
        req = urllib.request.Request(
            "https://api.apify.com/v2/acts/spleylabs~shopify-catalog-intel/run-sync-get-dataset-items",
            data=json.dumps({"storeUrls": ["https://www.brooklinen.com"], "maxProductsPerStore": 10}).encode(),
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=120) as resp:
            items = json.loads(resp.read().decode())
            print(f"Hosted Batch API -> spleylabs/shopify-catalog-intel returned {len(items)} items.")
    else:
        print("Tip: set APIFY_TOKEN to test hosted batch scale at https://apify.com/spleylabs")
