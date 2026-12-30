"""Build editable distributed systems studies, final exports, and gallery rows."""
import json
import re
from pathlib import Path
from zlib import crc32

from distributed_data_art import draw_data
from distributed_messaging_art import draw_messaging
from distributed_transaction_art import draw_transaction

REVIEWED_DRAWINGS = (draw_data, draw_transaction, draw_messaging)

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "examples/icons"
STUDIES = ICONS / "distributed"
INK, BLUE, TEAL, RED, GOLD = "#183e65", "#75b3ec", "#08756b", "#af3333", "#97611c"


def load(path):
    return json.loads(path.read_text())


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")


def scene(elements):
    return dict(type="excalidraw", version=2, source="https://excalidraw.com",
                elements=elements, appState={}, files={})


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


class Drawing:
    def __init__(self, group, variant):
        self.group, self.variant = group, variant
        self.elements = []

    def add(self, kind, x, y, width, height, **style):
        identifier = f"{self.group}-{len(self.elements)}"
        seed = crc32(identifier.encode()) & 0x7fffffff
        self.elements.append(dict(
            id=identifier, type=kind, x=x, y=y, width=width, height=height,
            angle=0, strokeColor=INK, backgroundColor="transparent", fillStyle="hachure",
            strokeWidth=2, strokeStyle="solid", roughness=1, opacity=100,
            groupIds=[self.group], frameId=None, index=None, roundness=None,
            seed=seed, version=1, versionNonce=seed, isDeleted=False, boundElements=None,
            updated=0, link=None, locked=False,
        ) | style)

    def box(self, x, y, w, h, color=INK, fill=BLUE, kind="rectangle"):
        self.add(kind, x-w/2, y-h/2, w, h, strokeColor=color, backgroundColor=fill,
                 opacity=65, roundness={"type": 3} if kind == "rectangle" else None)

    def line(self, *points, color=TEAL, width=4, dashed=False):
        x, y = points[0]
        xs, ys = zip(*points)
        self.add("line", x, y, max(xs)-min(xs), max(ys)-min(ys),
                 points=[[px-x, py-y] for px, py in points], strokeColor=color,
                 strokeWidth=width, roughness=0, strokeStyle="dashed" if dashed else "solid")

    def arrow(self, start, end, color=TEAL, dashed=False):
        from math import hypot
        x, y = end
        dx, dy = x-start[0], y-start[1]
        length = hypot(dx, dy)
        ux, uy = dx/length, dy/length
        self.line(start, end, color=color, dashed=dashed)
        self.line((x-10*ux+6*uy, y-10*uy-6*ux), end,
                  (x-10*ux-6*uy, y-10*uy+6*ux), color=color)

    def mark(self, text, x, y, size=25, color=INK, width=None):
        width = width or max(22, len(text)*size*0.63)
        self.add("text", x-width/2, y-size*0.625, width, size*1.25, text=text,
                 originalText=text, fontSize=size, fontFamily=5, lineHeight=1.25,
                 strokeColor=color, textAlign="center", verticalAlign="top",
                 containerId=None, autoResize=False, groupIds=[self.group])

    def node(self, token, x, y):
        mark = ""
        color = TEAL
        if token.startswith(("!", "?", "+")):
            mark, token = {"!": "×", "?": "·", "+": "+"}[token[0]], token[1:]
            color = RED if mark == "×" else TEAL
        if token in {"n", "N", "s", "d", "q", "A", "B", "C", "Av", "ok", "u"}:
            w, h = {"N": (70, 58), "s": (39, 30)}.get(token, (60, 44))
            if token == "d":
                self.box(x, y+5, 56, 40)
                self.box(x, y-14, 56, 16, kind="ellipse")
                self.line((x-20, y+8), (x+20, y+8), color=INK, width=3)
            else:
                self.box(x, y, w, h, color if mark else INK, "#eba8a8" if color == RED else BLUE)
            marks = {"N": "★", "A": "A", "B": "B", "C": "C", "Av": "A",
                     "ok": "✓", "u": "•", "q": "···"}
            if token != "d":
                self.mark(mark or marks.get(token, "—"), x, y, 23, color)
            return
        self.symbol(token, x, y)

    def symbol(self, token, x, y):
        labels = {
            ">": "→", "check": "✓", "star": "★", "sync": "↔", "move": "↦",
            "pen": "✎", "read": "?", "break": "×", "switch": "⟋",
            "loop": "↶", "undo": "↶", "event": "◆", "key": "ID",
            "prepare": "Ready?", "commit": "Commit", "flow": "→",
            "duplex": "⇄", "find": "?", "list": "≡", "vector": "[1, 2, 0]",
        }
        if token == "clock":
            self.box(x, y, 40, 40, kind="ellipse")
            self.line((x, y-12), (x, y), (x+10, y+5), color=INK)
        elif token == "lock":
            self.box(x, y-10, 22, 32, kind="ellipse")
            self.box(x, y+7, 34, 26)
        elif token == "pulse":
            self.line((x-26,y),(x-9,y),(x-3,y-17),(x+5,y+16),(x+10,y),(x+26,y))
        elif token in {"events", "queue"}:
            self.box(x, y, 66, 31)
            self.mark("▪ ▪ ▪", x, y, 19)
        elif token == "outbox":
            self.box(x, y, 75, 57)
            self.mark("≡  ◆", x, y, 23)
        elif token == "switch":
            self.line((x-42,y),(x-15,y),color=RED)
            self.line((x-15,y),(x+14,y-25),color=RED)
            self.line((x+18,y),(x+42,y),color=RED)
            for dx in [-15,18]:
                self.box(x+dx,y,8,8,color=RED,fill="#eba8a8",kind="ellipse")
        elif token == "break":
            self.line((x-29,y),(x-12,y),color=RED,dashed=True)
            self.line((x+12,y),(x+29,y),color=RED,dashed=True)
            self.mark("×",x,y,27,RED)
        elif token == "duplex":
            self.arrow((x-43,y-10),(x+43,y-10))
            self.arrow((x+43,y+10),(x-43,y+10),INK)
        elif token in {"loop","undo"}:
            self.line((x+27,y),(x+27,y-29),(x-23,y-29))
            self.arrow((x-23,y-29),(x-23,y-4))
        else:
            self.mark(labels[token], x, y, 17 if token in {"vector", "prepare", "commit"} else 33,
                      RED if token == "break" else TEAL)


def specialized(draw, token):
    line, arrow, box, mark, node = draw.line, draw.arrow, draw.box, draw.mark, draw.node
    variant = draw.variant
    inset = [0, 13, -9][variant-1]
    if token == "ring":
        box(130, 76, 144, 130, fill="transparent", kind="ellipse")
        for x, y in [(130, 11), (192, 108), (68, 108)]:
            box(x, y, 18, 18, kind="ellipse")
        arrow((225, 65+variant*10), (192, 97))
    elif token == "backoff":
        arrow((12, 108), (249, 108))
        for x in [25, 51+variant*3, 103+variant*4, 210]:
            line((x, 84), (x, 109), color=INK)
    elif token == "cells":
        box(130, 76, 224-2*inset, 85, fill="transparent")
        for x in [92+inset*.35, 168-inset*.35]:
            line((x, 34), (x, 118), color=INK)
        for x, label in [(54, "✓"), (130, "×"), (206, "✓")]:
            mark(label, x, 76, 34, RED if label == "×" else TEAL)
    elif token == "saga":
        for i, x in enumerate([36, 130, 224]):
            node("!n" if i == 2 else "ok", x, 58)
            if i:
                arrow((x-60, 58), (x-34, 58))
        line((224, 86), (224, 113+variant*6), (41, 113+variant*6), color=GOLD)
        arrow((68,113+variant*6),(41,113+variant*6),color=GOLD)
    elif token == "trace":
        arrow((24, 24), (241, 24))
        for i, (x, w) in enumerate([(117, 183), (112, 116), (169, 93)]):
            box(x, 59+i*(31+variant*2), w, 19)
        line((75, 69), (75, 87), color=INK, dashed=True)
    elif token == "sidecar":
        box(130, 76, 220-2*inset, 120, fill="transparent")
        node("N", 84, 76)
        arrow((123, 76), (166, 76))
        node("s", 192-inset, 76)
    elif token == "gossip":
        positions = [(38,96),(112,43+inset),(147,124),(224,69)]
        for a,b in [(0,1),(0,2),(1,3),(2,3)]:
            ax,ay=positions[a]
            bx,by=positions[b]
            arrow((ax+25,ay),(bx-25,by),TEAL,a>0)
        for i,(x,y) in enumerate(positions):
            box(x,y,34,30)
            if i < 2:
                mark("◆",x,y,16,TEAL)
    elif token == "mesh":
        points = [(44,43),(216,43),(44,114),(216,114)]
        for a,b in [(0,1),(0,2),(1,3),(2,3),(0,3)]:
            ax,ay=points[a]
            bx,by=points[b]
            line((ax,ay),(bx,by),width=2,dashed=True)
        for x,y in points:
            box(x,y,47+inset*.3,40,fill="#d8eaff")
            mark("◆",x,y,17,TEAL)
    else:
        box(130, 86, 232, 112, fill="transparent")
        for i, x in enumerate([38+inset, 130, 222-inset]):
            if token == "consumers":
                node(["A","B","n"][i], x, 43)
                arrow((x,68),(x,95))
                node("n", x, 121)
            else:
                node("event" if token == "gossip" and i == 0 else "n", x, 95)
                if i:
                    arrow((x-60+abs(inset)*.35, 95), (x-34, 95))
                if token == "mesh":
                    mark("◆", x-46 if i else 38, 60, 21, TEAL)


def add_caption(elements, identifier, label, x, y, width=275, size=22):
    drawing = Drawing(identifier, 0)
    drawing.mark(label, x + width/2, y + size*.625, size, width=width)
    elements.extend(dict(e, groupIds=[]) for e in drawing.elements)


def reviewed_drawing(identifier, variant):
    draw = Drawing(f"{identifier}-v{variant}", variant)
    return draw.elements if any(render(draw, identifier) for render in REVIEWED_DRAWINGS) else None


def draw_concept(identifier, variant, tokens, edges):
    draw = Drawing(f"{identifier}-v{variant}", variant)
    if len(tokens) == 1:
        specialized(draw, tokens[0])
        return draw.elements
    branching = (len(edges) == 2 and
                 (edges[0][0] == edges[1][0] or edges[0][-1] == edges[1][-1]))
    if branching and len(tokens) == 3:
        pivot = int(edges[0][0] if edges[0][0] == edges[1][0] else edges[0][-1])-1
        positions = [(215, 38), (215, 114)]
        positions.insert(pivot, (43, 76))
        if variant == 2:
            positions = [(y+54, x*0.56+10) for x,y in positions]
        if variant == 3:
            positions = [(260-x, y) for x,y in positions]
    else:
        positions = [(36, 76), (130, 76), (224, 76)]
        if variant == 2:
            positions[1] = (130, 38)
        if variant == 3:
            positions = [(36, 56), (130, 92), (224, 56)]
    if identifier in {"leader-follower", "orchestration", "consensus", "leader-election"} and variant == 1:
        positions = [(34,123),(130,37),(226,123)]
    if identifier == "leaderless-replication":
        positions = {
            1: [(130,26),(39,119),(221,119)],
            2: [(35,35),(225,35),(130,125)],
            3: [(35,76),(171,26),(211,123)],
        }[variant]
    if identifier == "two-phase-commit":
        for x, label, number in [(65, "Prepare", "1"), (196, "Commit", "2")]:
            dy = (variant-1)*13 if number == "2" else 0
            draw.box(x, 86-dy, 98, 74)
            draw.mark(number, x, 71-dy, 25, TEAL)
            draw.mark(label, x, 103-dy, 17, INK, 95)
        draw.arrow((116,86),(144,86-(variant-1)*13))
        return draw.elements
    if identifier == "vector-clock":
        for x, label in [(55, "[1, 2, 0]"), (205, "[1, 3, 0]")]:
            dy = (variant-1)*13 if x == 205 else 0
            draw.box(x,76+dy,100,52)
            draw.mark(label,x,76+dy,22,INK,97)
        draw.arrow((110,76),(150,76+(variant-1)*13))
        return draw.elements
    if identifier == "horizontal-scaling":
        for i, (x,y) in enumerate(positions):
            draw.node("+n" if i == 2 else "n",x,y)
        return draw.elements
    if identifier == "cap-theorem":
        draw.box(130,25,56,38,color=RED,fill="#eba8a8")
        draw.mark("P",130,25,24,RED)
        for x, label in [(46,"C"),(214,"A")]:
            dy = 0 if variant == 1 or x < 130 else (variant-1)*14
            draw.line((130,48),(x,87+dy),color=RED,dashed=True)
            draw.box(x,109+dy,62,40)
            draw.mark(label,x,109+dy,24)
        draw.line((82,109),(175,109+(variant-1)*14),color=GOLD,dashed=True)
        return draw.elements
    if identifier == "partitioning":
        if variant == 1:
            draw.box(130,76,244,70,fill="transparent")
        for token,(x,y) in zip(tokens,positions):
            draw.node(token,x,y)
        return draw.elements
    if identifier == "leader-follower":
        tokens[1] = "N"
    if identifier == "orchestration":
        tokens[1] = "clock" if variant == 3 else "N"
    if variant == 2 and identifier in {"network-partition","split-brain","bulkhead"}:
        positions = [(36,52),(130,76),(224,101)]
    from math import hypot
    for edge in edges:
        a, b = int(edge[0])-1, int(edge[-1])-1
        ax, ay = positions[a]
        bx, by = positions[b]
        if edge[::-1] in edges:
            ay += 12 if a < b else -12
            by += 12 if a < b else -12
        length = hypot(bx-ax, by-ay)
        ux, uy = (bx-ax)/length, (by-ay)/length
        if abs(a-b) == 2 and abs(ay-by) < 3 and tokens[1] not in {"sync", "move", "flow", "pulse"}:
            color = RED if "!" in edge else TEAL
            route_y = min(ay, by)-42
            draw.line((ax,ay-25),(ax,route_y),(bx,route_y),color=color)
            draw.arrow((bx,route_y),(bx,by-27),color=color)
            continue
        draw.arrow((ax+35*ux, ay+29*uy), (bx-36*ux, by-29*uy),
                   RED if "!" in edge else TEAL, "~" in edge)
    for token, (x,y) in zip(tokens,positions):
        if token == "group":
            draw.box(x,y,65,67,fill="transparent")
            draw.box(x,y-16,38,18)
            draw.box(x,y+16,38,18)
        else:
            draw.node(token, x, y)
    return draw.elements


def place(target, elements, group, x, y):
    left = min(e["x"] for e in elements)
    top = min(e["y"] for e in elements)
    for i, element in enumerate(elements):
        target.append(dict(element, id=f"{group}-{i}", index=None, groupIds=[group],
                           x=round(element["x"]-left+x, 3), y=round(element["y"]-top+y, 3)))


def build():
    history_path = ICONS / "icon-history.excalidraw"
    gallery_path = ICONS / "final-icons.excalidraw"
    history, gallery = load(history_path), load(gallery_path)
    for board in (history, gallery):
        board["elements"] = [e for e in board["elements"] if not e["id"].startswith("ds-")]
    start = max(e["y"]+e["height"] for e in history["elements"])+130
    gallery_start = max(e["y"]+e["height"] for e in gallery["elements"])+135
    records = []
    category = ""
    for line in (STUDIES/"concepts.txt").read_text().splitlines():
        if line.startswith("# "):
            category = line[2:]
            continue
        name, purpose, tokens, edges, cue = line.split("|")
        identifier = slug(name)
        index = len(records)
        variants = []
        for version in (1, 2, 3):
            key = f"{identifier}-v{version}"
            filename = STUDIES/f"{key}.excalidraw"
            if identifier == "replication":
                elements = load(filename)["elements"]
                title = ["One to many", "Copy along a chain", "Peer replicas"][version-1]
                why = ["Copies branch from one source.", "A record passes along a chain.",
                       "Equal peers share equivalent data."][version-1]
            else:
                reviewed = reviewed_drawing(identifier, version)
                elements = reviewed or draw_concept(identifier, version, tokens.split(), edges.split())
                save(filename, scene(elements))
                titles = ["Baseline", "Alternate spacing", "Alternate layout"]
                if len(tokens.split()) == 1:
                    variants_config = {
                        "ring": ("Ring with an incoming key", "Higher entry", "Lower entry"),
                        "backoff": ("Growing intervals", "Shifted attempts", "Wider early gaps"),
                        "saga": ("Forward and compensation paths", "Lower compensation path", "Separated compensation path"),
                        "trace": ("Aligned trace timeline", "Spaced spans", "Wider span separation"),
                    }
                    titles = variants_config.get(tokens, ["Baseline", "Compact spacing", "Wide spacing"])
                if reviewed:
                    titles = ("Reviewed design", "Study 2", "Study 3")
                title = titles[version-1]
                why = cue if version == 1 else "Alternate drawing of the same concept."
            variants.append(dict(key=key, title=title, why=why))
        records.append(dict(id=identifier, name=name, category=category,
                            purpose=purpose, cue=cue, variants=variants, chosen=0))
        approved = load(STUDIES/f"{identifier}-v1.excalidraw")
        save(ICONS/f"{identifier}.excalidraw", approved)
        save(ICONS/f"{identifier}.excalidrawlib", dict(type="excalidrawlib", version=2,
             source=approved["source"], libraryItems=[dict(id=identifier, name=name,
             status="unpublished", created=0, elements=approved["elements"])]))

        y = start + index*285
        group = f"ds-{identifier}"
        previous = STUDIES / "before-review" / f"{identifier}-v1.excalidraw"
        study_offset = int(previous.is_file())
        rows = history["elements"]
        add_caption(rows, group+"-title", name, 0, y+28, 325, 25)
        add_caption(rows, group+"-brief", purpose, 358, y+32, 505, 16)
        if study_offset:
            place(rows, load(previous)["elements"], group+"-study-before", 935, y)
            add_caption(rows, group+"-caption-before", "Before review", 925, y+183)
        for i, variant in enumerate(variants):
            x = 935 + (i + study_offset)*340
            place(rows, load(STUDIES/(variant["key"]+".excalidraw"))["elements"], group+f"-study-{i}", x, y)
            add_caption(rows, group+f"-caption-{i}", variant["title"], x-10, y+183)
        place(rows, approved["elements"], group+"-final", 2635, y)
        add_caption(rows, group+"-label", name, 2620, y+183)
        x, gy = (index%8)*335, gallery_start+(index//8)*265
        place(gallery["elements"], approved["elements"], group+"-gallery", x, gy)
        add_caption(gallery["elements"], group+"-gallery-label", name, x-10, gy+183)
    save(STUDIES/"catalog.json", records)
    for path, board in [(history_path, history), (gallery_path, gallery)]:
        path.write_text(json.dumps(board, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    build()
