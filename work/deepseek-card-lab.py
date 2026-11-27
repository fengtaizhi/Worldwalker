import concurrent.futures
import hashlib
import json
import mimetypes
from pathlib import Path
import re
import sys
import urllib.error
import urllib.request
from uuid import uuid4


BASE = "https://api.deepseek.com"
ROOT = Path("work/deepseek-card-lab")
PROJECT_FILES = {
    "project": "outputs/行走异度-项目须知.md",
    "rules": "outputs/行走异度规则书.md",
    "cards": "outputs/行走异度-卡牌图鉴编辑表-测试版同步.xlsx",
    "relics": "outputs/行走异度-遗物图鉴-测试版.md",
    "packs": "outputs/行走异度-固定卡包配方-57包.xlsx",
    "pack_sop": "outputs/行走异度-固定卡包生成-SOP.md",
    "enemies": "outputs/行走异度-敌人卡组图鉴-测试版实装.md",
    "chapter_two_decks": "outputs/行走异度-第二章敌人构筑与难度测试.xlsx",
}
FILE_INDEX = ROOT / "project-files.json"
CORE = ("project",)


def saved_key():
    text = Path("C:/Users/30639/.dsh/.credentials.yaml").read_text(encoding="utf-8")
    match = re.search(r'''^ +DEEPSEEK_API_KEY:[ \t]*['"]?(sk-[\w-]+)['"]?[ \t]*$''', text, re.M)
    if not match:
        raise SystemExit("No saved DeepSeek API key")
    return match[1]


def request(endpoint, payload=None, content_type="application/json"):
    headers = {"Authorization": "Bearer " + KEY}
    body = None
    if payload is not None:
        headers["Content-Type"] = content_type
        body = payload if isinstance(payload, bytes) else json.dumps(payload, ensure_ascii=False).encode()
    with urllib.request.urlopen(urllib.request.Request(BASE + endpoint, body, headers), timeout=220) as response:
        return json.load(response)


def local_project_files():
    manifest = json.loads(Path("work/desktop-dev/space-library.json").read_text(encoding="utf-8-sig"))
    indexed = {row["path"]: row for row in manifest["files"]}
    for role, path in PROJECT_FILES.items():
        if path not in indexed or path in manifest.get("superseded", []):
            raise ValueError(f"Source not registered as current: {path}")
        data = Path(path).read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if digest != indexed[path]["sha256"]:
            raise ValueError(f"Local file differs from the published project library: {path}")
        yield role, Path(path), data, digest


def upload_file(name, data):
    boundary = uuid4().hex
    media_type = mimetypes.guess_type(name)[0] or "application/octet-stream"
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"purpose\"\r\n\r\nuser_data\r\n"
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{name}\"\r\n"
        f"Content-Type: {media_type}\r\n\r\n"
    ).encode("utf-8") + data + f"\r\n--{boundary}--\r\n".encode()
    return request("/files", body, f"multipart/form-data; boundary={boundary}")


def sync_project_files():
    sources = list(local_project_files())
    remote = {}
    endpoint = "/files?purpose=user_data&limit=100"
    while True:
        page = request(endpoint)
        remote.update({item["filename"]: item for item in page["data"]})
        if not page.get("has_more"):
            break
        endpoint = "/files?purpose=user_data&limit=100&after=" + page["last_id"]
    index = {}
    for role, path, data, digest in sources:
        name = f"{path.stem}-{digest[:12]}{path.suffix}"
        item = remote.get(name)
        if not item:
            item = upload_file(name, data)
        if item["filename"] != name or item["bytes"] <= 0 or not item["id"].startswith("file-api-"):
            raise ValueError(f"DeepSeek returned unexpected metadata for {path.name}")
        index[role] = {"path": path.as_posix(), "sha256": digest, "file_id": item["id"]}
        print("Synced", role, len(data), flush=True)
    temp = FILE_INDEX.with_suffix(".tmp")
    temp.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(FILE_INDEX)


def file_blocks(roles):
    if not FILE_INDEX.exists():
        raise ValueError("DeepSeek project files have not been synced")
    index = json.loads(FILE_INDEX.read_text(encoding="utf-8"))
    selected = PROJECT_FILES if "all" in roles else dict.fromkeys(roles)
    blocks = []
    for role in selected:
        entry = index[role]
        path = Path(PROJECT_FILES[role])
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if entry["path"] != path.as_posix() or entry["sha256"] != digest:
            raise ValueError(f"Sync again before using the updated source: {path.name}")
        blocks.append({"type": "file", "file_id": entry["file_id"]})
    return blocks


def verify_project_files():
    response = request("/chat/completions", {
        "model": "deepseek-flash",
        "messages": [{"role": "user", "content": [
            *file_blocks(["all"]),
            {"type": "text", "text": "请依据附件简答：默认回合秒数、普通对局是否有固定总时限、战役遗物总数、固定卡包总数，以及任意一个真实的第二章敌人构筑名称。只给这些核对项。"},
        ]}],
        "thinking": {"type": "disabled"},
        "max_tokens": 260,
    })
    answer = response["choices"][0]
    record = {"finish_reason": answer["finish_reason"], "content": answer["message"]["content"],
              "usage": response["usage"]}
    (ROOT / "project-files-check.json").write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(record, ensure_ascii=False), flush=True)


def batch(task):
    name, brief = task["name"], task["brief"]
    target = ROOT / (name + ".json")
    if target.exists():
        return
    try:
        model = task.get("model", "deepseek-flash" if FILE_INDEX.exists() else "deepseek-v4-pro")
        roles = task.get("project_sources", list(CORE) if model == "deepseek-flash" and FILE_INDEX.exists() else [])
        if roles and model != "deepseek-flash":
            raise ValueError("Project file references require deepseek-flash")
        user_content = [*file_blocks(roles), {"type": "text", "text": brief}] if roles else brief
        result = request("/chat/completions", {
            "model": model,
            "messages": [{"role": "system", "content": RULES}, {"role": "user", "content": user_content}],
            "thinking": {"type": "enabled" if task.get("effort") else "disabled"},
            **({"reasoning_effort": task["effort"]} if task.get("effort") else {}),
            "max_tokens": task.get("max_tokens", 9500),
        })
        choice = result["choices"][0]
        output = {"usage": result["usage"], "finish_reason": choice["finish_reason"],
                  "content": choice["message"]["content"]}
        target.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
        print(name, output["usage"].get("completion_tokens"), output["finish_reason"], flush=True)
    except urllib.error.HTTPError as error:
        print(name, "HTTP", error.code, flush=True)
    except (TimeoutError, urllib.error.URLError):
        print(name, "connection timeout or error", flush=True)


if __name__ == "__main__":
    KEY = saved_key()
    if sys.argv[1] == "balance":
        print(json.dumps(request("/user/balance")))
    elif sys.argv[1] == "sync-project":
        sync_project_files()
    elif sys.argv[1] == "verify-project":
        verify_project_files()
    else:
        brief_path = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "brief.md"
        RULES = brief_path.read_text(encoding="utf-8")
        tasks = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            list(pool.map(batch, tasks))
