# Send one prompt file to DeepSeek through the project's request()/saved_key() helpers.
#   python magic/ds_ask.py <prompt.md> <out.json> [model] [max_tokens]
# Run from the project root (work/deepseek-card-lab.py is loaded relative to it). The key is never printed.
import json
import runpy
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError

prompt_path, out_path = Path(sys.argv[1]), Path(sys.argv[2])
model = sys.argv[3] if len(sys.argv) > 3 else "deepseek-v4-pro"
max_tokens = int(sys.argv[4]) if len(sys.argv) > 4 else 8000

lab = runpy.run_path("work/deepseek-card-lab.py")
request = lab["request"]
request.__globals__["KEY"] = lab["saved_key"]()
try:
    result = request("/chat/completions", {
        "model": model,
        "messages": [{"role": "user", "content": prompt_path.read_text(encoding="utf-8")}],
        "thinking": {"type": "disabled"},
        "max_tokens": max_tokens,
    })
except HTTPError as error:
    sys.exit(f"DeepSeek HTTP status: {error.code} {error.read()[:300]!r}")
except URLError as error:
    sys.exit(f"Network error: {error.reason}")
choice = result["choices"][0]
record = {"model": model, "finish_reason": choice["finish_reason"], "usage": result.get("usage"), "content": choice["message"]["content"]}
out_path.write_text(json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
print(model, choice["finish_reason"], json.dumps(result.get("usage")))
