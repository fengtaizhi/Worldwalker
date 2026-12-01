# One DeepSeek call with a long timeout, reusing the project's key loader (the key is read locally, never printed).
#   python ds-run.py <task.md> <brief.md> <out.md> [model] [effort]
import json, runpy, sys, urllib.request
lab = runpy.run_path("work/deepseek-card-lab.py")
key = lab["saved_key"]()
task, brief, out = sys.argv[1], sys.argv[2], sys.argv[3]
model = sys.argv[4] if len(sys.argv) > 4 else "deepseek-v4-pro"
effort = sys.argv[5] if len(sys.argv) > 5 else "high"
body = {
    "model": model,
    "messages": [
        {"role": "system", "content": open(task, encoding="utf-8").read()},
        {"role": "user", "content": open(brief, encoding="utf-8").read()},
    ],
    "thinking": {"type": "enabled"},
    "reasoning_effort": effort,
    "max_tokens": int(sys.argv[6]) if len(sys.argv) > 6 else 60000,
}
req = urllib.request.Request("https://api.deepseek.com/chat/completions", json.dumps(body, ensure_ascii=False).encode(),
                             {"Authorization": "Bearer " + key, "Content-Type": "application/json"})
with urllib.request.urlopen(req, timeout=1500) as r:
    res = json.load(r)
choice = res["choices"][0]
open(out, "w", encoding="utf-8").write(choice["message"]["content"])
print("finish", choice["finish_reason"], "usage", json.dumps(res.get("usage", {})))
