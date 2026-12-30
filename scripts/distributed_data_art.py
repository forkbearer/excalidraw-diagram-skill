"""Studies of availability, replication and agreement for the distributed systems set."""

INK = "#183e65"
BLUE = "#75b3ec"
TEAL = "#08756b"
GREEN_FILL = "#85dbcd"
RED = "#af3333"
RED_FILL = "#eba8a8"
GOLD = "#97611c"
GOLD_FILL = "#ffdc91"


def _route(draw, points, color=TEAL, dashed=False):
    if len(points) > 2:
        draw.line(*points[:-1], color=color, dashed=dashed)
    draw.arrow(*points[-2:], color=color, dashed=dashed)


def _dot(draw, x, y, color=TEAL, diameter=9):
    draw.add("ellipse", x-diameter/2, y-diameter/2, diameter, diameter,
             strokeColor=color, backgroundColor=color, fillStyle="solid", roughness=0)


def _check(draw, x, y):
    draw.line((x-7, y), (x-2, y+5), (x+8, y-7), width=4)


def _cross(draw, x, y):
    draw.line((x-6, y-6), (x+6, y+6), color=RED, width=4)
    draw.line((x-6, y+6), (x+6, y-6), color=RED, width=4)


def _server(draw, x, y, *, state="on", width=54):
    color, fill = {"on": (INK, BLUE), "idle": (GOLD, GOLD_FILL),
                   "failed": (RED, RED_FILL)}[state]
    draw.box(x, y, width, 38, color=color, fill=fill)
    if state == "failed":
        _cross(draw, x, y)
    elif state == "idle":
        draw.line((x-4, y-6), (x-4, y+6), color=GOLD, width=4)
        draw.line((x+4, y-6), (x+4, y+6), color=GOLD, width=4)
    else:
        _dot(draw, x-width/2+10, y, diameter=6)
        draw.line((x-5, y), (x+width/2-8, y), color=INK, width=3)


def _store(draw, x, y, subset=None, *, small=False):
    width = 43 if small else 59
    half = width/2
    color, fill = {None: (INK, BLUE), "A": (TEAL, GREEN_FILL),
                   "B": (GOLD, GOLD_FILL)}[subset]
    draw.add("line", x-half, y-13, width, 39, points=[
        [0, 0], [0, 27], [3, 34], [width*0.25, 38], [half, 39],
        [width*0.75, 38], [width-3, 34], [width, 27], [width, 0], [0, 0],
    ], strokeColor=color, backgroundColor=fill, opacity=65, roundness={"type": 2})
    draw.box(x, y-13, width, 15, color=color, fill=fill, kind="ellipse")
    if subset is None:
        draw.line((x-10, y+8), (x+10, y+8), color=INK, width=3)
    else:
        _subset(draw, x, y+9, subset)


def _subset(draw, x, y, subset):
    if subset == "A":
        _dot(draw, x-5, y, TEAL, 7)
        _dot(draw, x+5, y, TEAL, 7)
    else:
        for dx in (-5, 5):
            draw.line((x+dx, y-4), (x+dx, y+4), color=GOLD, width=4)


def _high_availability(draw):
    if draw.variant == 2:
        _dot(draw, 19, 74)
        _dot(draw, 241, 74)
        for y, state in [(38, "failed"), (111, "on")]:
            color = RED if state == "failed" else TEAL
            draw.line((30, 74), (48, y), (92, y), color=color, dashed=state == "failed")
            _server(draw, 130, y, state=state)
            if state == "failed":
                _cross(draw, 174, y)
            else:
                _route(draw, [(164, y), (212, y), (230, 74)])
        return
    top, bottom = (35, 113) if draw.variant == 1 else (44, 100)
    middle = 74
    _dot(draw, 14, middle)
    _dot(draw, 246, middle)
    for y in (top, bottom):
        _route(draw, [(24, middle), (42, middle), (42, y), (97, y)])
        _route(draw, [(163, y), (218, y), (218, middle), (236, middle)])
        _server(draw, 130, y)
    if draw.variant == 3:
        # A common service boundary shows that both independent routes serve one endpoint.
        draw.box(130, middle, 100, 112, fill="transparent")


def _active_active(draw):
    if draw.variant == 2:
        # Two writable peers exchanging updates, with separate clients.
        for x, sign in [(69, 1), (191, -1)]:
            _dot(draw, x, 20)
            draw.arrow((x, 32), (x, 61))
            _server(draw, x, 85)
            draw.arrow((x+33*sign, 85-sign*6), (x+89*sign, 85-sign*6))
        return
    servery = (35, 115) if draw.variant == 1 else (39, 105)
    draw.box(32, 76, 35, 53, fill="transparent")
    for i, y in enumerate(servery):
        start_y = 63 + i*26
        _route(draw, [(54, start_y), (84, start_y), (84, y-7), (182, y-7)])
        _route(draw, [(182, y+7), (111, y+7), (111, start_y+9), (55, start_y+9)], INK)
        _server(draw, 216, y)
    _dot(draw, 32, 63, diameter=7)
    _dot(draw, 32, 89, diameter=7)
    if draw.variant == 3:
        _check(draw, 253, servery[0])
        _check(draw, 253, servery[1])


def _availability_switch(draw, *, failure=False):
    variant = draw.variant
    x, upper, lower = (213, 37, 112) if variant != 3 else (221, 48, 109)
    old, new = (upper, lower) if variant != 2 else (lower, upper)
    old_color = RED if failure else TEAL
    old_state = "failed" if failure else "on"
    new_state = "on" if failure else "idle"
    active, idle = (new, old) if failure else (old, new)
    _dot(draw, 22, 74)
    draw.line((33, 74), (81, 74))
    _dot(draw, 89, 74)
    _route(draw, [(99, 74), (120, active), (x-34, active)])
    inactive_color = old_color if failure else GOLD
    if failure:
        draw.line((99, 73), (114, idle+10 if idle < 74 else idle-10),
                  color=inactive_color, dashed=True)
        draw.line((137, idle), (x-34, idle), color=inactive_color, dashed=True)
    else:
        draw.line((99, 78), (120, idle), (x-34, idle), color=inactive_color, dashed=True)
    _server(draw, x, old, state=old_state)
    _server(draw, x, new, state=new_state)
    if failure:
        _cross(draw, 120, idle)
        if variant == 3:
            _route(draw, [(x-5, old+20), (x-5, new-22)], color=GOLD)
    elif variant == 3:
        _dot(draw, 110, idle, GOLD, 7)


def _sharding(draw):
    variant = draw.variant
    if variant == 2:
        draw.box(130, 27, 94, 31, fill="transparent")
        _subset(draw, 112, 27, "A")
        _subset(draw, 148, 27, "B")
        for x, subset in [(62, "A"), (198, "B")]:
            color = TEAL if subset == "A" else GOLD
            _route(draw, [(130, 49), (130, 64), (x, 64), (x, 93)], color)
            _store(draw, x, 118, subset)
        return
    spacing = 38 if variant == 1 else 45
    draw.box(42, 75, 66, 54, fill="transparent")
    _subset(draw, 42, 66, "A")
    _subset(draw, 42, 85, "B")
    for y, subset in [(75-spacing, "A"), (75+spacing, "B")]:
        color = TEAL if subset == "A" else GOLD
        _route(draw, [(80, 66 if subset == "A" else 85), (118, 66 if subset == "A" else 85),
                      (118, y), (180, y)], color)
        _store(draw, 217, y, subset)


def _leaderless(draw):
    variant = draw.variant
    if variant == 2:
        draw.box(130, 25, 72, 26, fill="transparent")
        _dot(draw, 130, 25)
        for x in (44, 130, 216):
            if x == 130:
                draw.arrow((130, 43), (130, 88))
            else:
                _route(draw, [(130, 43), (130, 56), (x, 56), (x, 88)])
            _store(draw, x, 115, small=True)
        return
    x = 221 if variant == 1 else 192
    ys = (24, 77, 130)
    draw.box(47, 77, 66, 31, fill="transparent")
    _dot(draw, 47, 77)
    for y in ys:
        source_y = 77 + ((y - 77)//53)*8
        draw.arrow((84, source_y), (x-29, y))
        _store(draw, x, y, small=True)
    if variant == 3:
        for y in ys:
            _check(draw, 238, y)


def _strong_consistency(draw):
    variant = draw.variant
    first_y, last_y = (66, 66) if variant == 1 else ((48, 91) if variant == 2 else (78, 53))
    initial, final = (48, first_y), (211, last_y)
    for (x, y), label in [(initial, "Write"), (final, "Read")]:
        draw.box(x, y, 70, 49)
        _dot(draw, x, y)
        draw.mark(label, x, y+39, size=17, width=65)
    center_y = (first_y+last_y)//2
    draw.arrow((88, first_y), (111, center_y))
    draw.arrow((151, center_y), (172, last_y))
    _check(draw, 130, center_y)
    draw.mark("OK", 130, center_y+20, size=14, color=TEAL, width=46)
    if variant == 3:
        _route(draw, [(13, 131), (244, 131)], INK)


def _eventual_consistency(draw):
    variant = draw.variant
    if variant == 2:
        for x, matching in [(60, False), (200, True)]:
            draw.box(x, 77, 75, 103, fill="transparent")
            _store(draw, x, 56, "A", small=True)
            _store(draw, x, 97, "A" if matching else "B", small=True)
        draw.arrow((102, 77), (158, 77), color=GOLD, dashed=True)
        return
    for x, matching in [(61, False), (199, True)]:
        for y, subset in [(45, "A"), (108, "A" if matching else "B")]:
            draw.box(x, y, 71, 40, fill=GREEN_FILL if subset == "A" else GOLD_FILL,
                     color=TEAL if subset == "A" else GOLD)
            _subset(draw, x, y, subset)
        if variant == 3:
            draw.line((x-21, 77), (x+21, 77), color=INK, width=2)
    draw.arrow((105, 76), (155, 76), color=GOLD, dashed=True)
    if variant == 3:
        _check(draw, 199, 144)


def _quorum(draw):
    variant = draw.variant
    top = 72 if variant != 2 else 48
    responders = [42, 109] if variant != 3 else [151, 218]
    waiting = 218 if variant != 3 else 42
    middle = sum(responders)/2
    draw.box(middle, top, 132, 74, color=TEAL, fill="transparent")
    for x in responders:
        draw.box(x, top, 47, 39, color=TEAL, fill=GREEN_FILL)
        _check(draw, x, top)
    draw.box(waiting, top, 47, 39, color=INK, fill="transparent")
    _dot(draw, waiting, top, INK, 6)
    if variant == 2:
        for x in responders:
            draw.arrow((x, top+40), (middle, 108))
        _check(draw, middle, 125)
    else:
        draw.mark("2 of 3", middle, top+55, size=19, color=TEAL, width=78)


def _vertical_scaling(draw):
    variant = draw.variant
    first, last = (68, 78) if variant == 1 else ((92, 64) if variant == 2 else (84, 84))
    draw.box(52, first, 47, 33)
    draw.box(202, last, 90, 64)
    _dot(draw, 42, first, diameter=6)
    draw.line((53, first), (66, first), color=INK, width=3)
    _dot(draw, 177, last, diameter=7)
    draw.line((190, last), (222, last), color=INK, width=4)
    if variant == 3:
        _route(draw, [(81, first), (111, first), (111, 34), (202, 34), (202, last-38)])
    else:
        draw.arrow((82, first), (149, last))


def draw_data(draw, identifier):
    """Draw a reviewed concept and return whether it was handled."""
    if identifier == "failover":
        _availability_switch(draw, failure=True)
        return True
    if identifier == "active-passive":
        _availability_switch(draw)
        return True
    designs = {
        "high-availability": _high_availability,
        "vertical-scaling": _vertical_scaling,
        "active-active": _active_active,
        "sharding": _sharding,
        "leaderless-replication": _leaderless,
        "strong-consistency": _strong_consistency,
        "eventual-consistency": _eventual_consistency,
        "quorum": _quorum,
    }
    if identifier not in designs:
        return False
    designs[identifier](draw)
    return True
