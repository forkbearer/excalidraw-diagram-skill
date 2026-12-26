"""Read approved drawings from the installed library or private Foundry snapshots."""
import argparse
import json
import os
from pathlib import Path
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://forkbearer-icon-foundry.samareddyofficial.workers.dev/api/projects"
KEY = Path.home() / ".config/icon-foundry/access-key"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(path=""):
    headers = {
        "Authorization": "Bearer " + KEY.read_text().strip(),
        "User-Agent": "IconFoundrySkill/1.0",
    }
    client = os.environ.get("CF_ACCESS_CLIENT_ID")
    secret = os.environ.get("CF_ACCESS_CLIENT_SECRET")
    if client or secret:
        if not client or not secret:
            raise ValueError("Both Cloudflare Access service credentials are required")
        headers.update({"CF-Access-Client-Id": client, "CF-Access-Client-Secret": secret})
    request = urllib.request.Request(BASE + path, headers=headers)
    with urllib.request.build_opener(NoRedirect).open(request, timeout=25) as response:
        return json.load(response)


def approved(cloud=False):
    guide = (ROOT / "references/icon-design.md").read_text()
    items = dict(re.findall(r"^\| \[([^\]]+)\]\(\.\./examples/icons/([\w-]+\.excalidraw)\)", guide, re.M))
    if cloud:
        latest = {}
        for row in fetch():
            if row["approved"]:
                latest.setdefault(row["name"].casefold(), row)
        items = {n: f for n, f in items.items() if n.casefold() not in latest}
        items.update({row["name"]: row["id"] for row in latest.values()})
    return items


def drawing(ref):
    if ref.endswith(".excalidraw"):
        return json.loads((ROOT / "examples/icons" / ref).read_text())
    if not re.fullmatch("[0-9a-f-]{36}", ref):
        raise ValueError("Invalid snapshot ID")
    item = fetch("/" + ref)["project"]
    version = item["versions"][item["chosen"]]
    if not item["approved"] or version.get("status") != "approved":
        raise ValueError("This version is not approved")
    return {"type": "excalidraw", "version": 2, "source": "https://excalidraw.com",
            "elements": version["els"], "appState": {}, "files": {}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cloud", action="store_true", help="Include approved workspace snapshots")
    parser.add_argument("--icon", help="Exact component name. Omit to list names.")
    parser.add_argument("--output", type=Path, help="New .excalidraw scene")
    args = parser.parse_args()
    items = approved(args.cloud)
    if not args.icon:
        print("\n".join(sorted(items)))
        return
    ref = next((v for k, v in items.items() if k.casefold() == args.icon.casefold()), None)
    if not ref or not args.output:
        parser.error("Specify a listed icon and a new output path")
    scene = drawing(ref)
    with args.output.open("x") as output:
        json.dump(scene, output, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
