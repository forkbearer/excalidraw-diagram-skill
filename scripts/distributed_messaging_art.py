"""Editable pictograms for messaging and service coordination."""

INK, BLUE, TEAL, RED = "#183e65", "#75b3ec", "#08756b", "#af3333"
PALE_TEAL, PALE_RED = "#a7e2da", "#eba8a8"


def service(draw, x, y, width=43, height=32, color=INK):
    draw.box(x, y, width, height, color=color, fill=PALE_RED if color == RED else BLUE)
    draw.line((x - 8, y - 4), (x + 8, y - 4), color=color, width=2)
    draw.line((x - 8, y + 4), (x + 3, y + 4), color=color, width=2)


def queue(draw, x, y, color=INK, count=3):
    fill = PALE_RED if color == RED else BLUE
    draw.box(x, y, 67, 29, color=color, fill="transparent")
    for index in range(count):
        draw.box(x - 21 + 21 * index, y, 12, 12, color=color, fill=fill)


def directory(draw, x, y, height=74):
    draw.box(x, y, 59, height)
    draw.line((x - 27, y - height / 2 + 14), (x + 27, y - height / 2 + 14), color=INK, width=2)
    for offset in (-6, 7, 20):
        draw.box(x - 15, y + offset, 5, 5, kind="ellipse")
        draw.line((x - 5, y + offset), (x + 16, y + offset), color=INK, width=2)


def subscribers(draw):
    middle = 78
    if draw.variant == 2:
        draw.box(125, 22, 38, 27, color=TEAL, fill=PALE_TEAL)
        draw.mark("◆", 125, 22, 17, TEAL)
        draw.arrow((125, 38), (125, 54))
        draw.box(125, 73, 82, 31)
        draw.mark("◆ ◆", 125, 73, 18, TEAL)
        for x in (40, 211):
            draw.line((125, 90), (125, 101), (x, 101))
            draw.arrow((x, 101), (x, 118))
            service(draw, x, 138)
        return
    draw.box(23, middle, 35, 28, color=TEAL, fill=PALE_TEAL)
    draw.mark("◆", 23, middle, 17, TEAL)
    draw.arrow((43, middle), (69, middle))
    draw.box(108, middle, 69, 49)
    if draw.variant == 1:
        draw.line((78, 67), (137, 67), color=INK, width=2)
        draw.mark("◆ ◆", 108, 83, 19, TEAL)
    else:
        draw.mark("#", 108, middle, 23, TEAL)
    ports = (38, 116) if draw.variant == 1 else (26, 78, 130)
    for y in ports:
        draw.line((145, middle), (168, middle), (168, y))
        draw.arrow((168, y), (203, y))
        service(draw, 230, y)


def dead_letter(draw):
    failed_x = 133 if draw.variant != 2 else 120
    queue_x = 210 if draw.variant != 3 else 65
    queue_y = 123 if draw.variant == 1 else 132
    queue(draw, 38, 45)
    draw.arrow((74, 45), (failed_x - 28, 45))
    service(draw, failed_x, 45, 49, 35, RED)
    draw.mark("×", failed_x + 4, 22, 18, RED)
    draw.line((failed_x, 66), (failed_x, 88), (queue_x, 88), color=RED, dashed=True)
    draw.arrow((queue_x, 88), (queue_x, queue_y - 18), color=RED, dashed=True)
    queue(draw, queue_x, queue_y, RED, count=2)


def consumer_group(draw):
    if draw.variant == 2:
        draw.box(172, 77, 151, 140, color=TEAL, fill="transparent")
        for index, y in enumerate((38, 77, 116)):
            draw.box(36, y, 37, 25, color=INK, fill=BLUE)
            partition_mark(draw, 36, y, index)
            draw.arrow((58, y), (125, y))
            service(draw, 151, y, 42, 26)
        service(draw, 218, 77, 36, 29, TEAL)
        return
    count = 3 if draw.variant == 1 else 2
    positions = (49, 128, 207) if count == 3 else (71, 175)
    draw.box(128, 116, 231, 57, color=TEAL, fill="transparent")
    for index, x in enumerate(positions):
        draw.box(x, 32, 47, 29)
        partition_mark(draw, x, 32, index)
        draw.arrow((x, 50), (x, 95))
        service(draw, x, 116)


def partition_mark(draw, x, y, index):
    if index == 0:
        draw.line((x - 8, y), (x + 8, y), color=INK, width=3)
    elif index == 1:
        draw.box(x, y, 8, 8, kind="ellipse")
    else:
        draw.line((x - 6, y + 5), (x, y - 6), (x + 6, y + 5), color=INK, width=3)


def discovery(draw):
    upper = 31 if draw.variant != 3 else 85
    lower = 69 if draw.variant != 3 else 125
    center = (upper + lower) / 2
    service(draw, 35, center)
    directory(draw, 136, center, 67)
    draw.arrow((61, upper), (103, upper), color=INK, dashed=True)
    draw.arrow((103, lower), (61, lower))
    sx, sy = (221, 116) if draw.variant != 3 else (221, 29)
    service(draw, sx, sy)
    elbow = 89 if draw.variant != 2 else 99
    if draw.variant == 3:
        draw.line((35, center - 21), (35, 28))
        draw.arrow((35, 28), (195, 28))
    else:
        draw.line((35, center + 20), (35, elbow + 27))
        draw.arrow((35, elbow + 27), (195, sy))


def registry(draw):
    if draw.variant == 2:
        directory(draw, 125, 111)
        for x in (42, 211):
            service(draw, x, 27)
            draw.line((x, 45), (x, 63), (125, 63), color=TEAL)
        draw.arrow((125, 63), (125, 71))
        return
    directory(draw, 211, 79)
    for y in ((44, 114) if draw.variant == 1 else (26, 79, 131)):
        service(draw, 34, y)
        entry_y = max(58, min(104, y))
        draw.line((59, y), (111, y), (111, entry_y))
        draw.arrow((112, entry_y), (177, entry_y))
        draw.line((73, y - 5), (73, y + 5), color=INK, width=2)


def sidecar(draw):
    draw.box(126, 81, 228, 112, fill="transparent")
    if draw.variant == 2:
        main_x, main_y, helper_x, helper_y = 126, 55, 126, 112
        draw.line((126, 73), (126, 98), color=TEAL, width=2)
    else:
        main_x, helper_x = (76, 179) if draw.variant == 1 else (173, 73)
        main_y = helper_y = 81
        inner_main = main_x + (37 if helper_x > main_x else -37)
        inner_helper = helper_x + (25 if main_x > helper_x else -25)
        draw.line((inner_main, 81), (inner_helper, 81), color=TEAL, width=2)
    service(draw, main_x, main_y, 72, 38)
    draw.box(helper_x, helper_y, 46, 28, color=TEAL, fill=PALE_TEAL)
    draw.line((helper_x - 7, helper_y), (helper_x + 7, helper_y), color=TEAL, width=2)


def heartbeat(draw):
    y = 80
    service(draw, 27, y, 37, 36)
    service(draw, 229, y, 37, 36)
    draw.line((49, y), (188, y), color=INK, width=2)
    draw.arrow((188, y), (208, y), color=INK)
    for x in ((70, 115, 160) if draw.variant != 3 else (78, 141)):
        if draw.variant == 2:
            draw.line((x, y), (x + 5, y), (x + 10, y - 18), (x + 15, y + 7),
                      (x + 20, y), (x + 26, y), color=TEAL, width=3)
        else:
            draw.box(x, y, 15, 15, color=TEAL, fill=PALE_TEAL, kind="ellipse")
            draw.line((x, y - 19), (x, y - 12), color=TEAL, width=2)


def scheduled_dispatch(draw):
    if draw.variant == 2:
        draw.node("clock", 122, 34)
        draw.line((122, 58), (122, 78), (51, 78))
        draw.line((122, 78), (194, 78))
        for x in (51, 194):
            draw.arrow((x, 78), (x, 101))
            service(draw, x, 122, 52, 33)
        return
    draw.node("clock", 31, 77)
    draw.arrow((54, 77), (71, 77))
    queue(draw, 106, 77, count=2)
    work_positions = (40, 115) if draw.variant == 1 else (29, 77, 125)
    for y in work_positions:
        draw.line((142, 77), (165, 77), (165, y))
        draw.arrow((165, y), (198, y))
        service(draw, 224, y)


def tracing(draw):
    rows = [(22, 226, 42), (57, 192, 78), (97, 172, 113)]
    if draw.variant == 2:
        rows = [(22, 227, 41), (52, 111, 78), (133, 206, 78), (154, 186, 114)]
        links = [(75, 52, 68), (147, 52, 68), (164, 89, 104)]
    elif draw.variant == 3:
        rows = [(22, 227, 41), (53, 203, 78), (92, 170, 112), (107, 152, 145)]
        links = [(66, 52, 68), (110, 88, 102), (124, 122, 135)]
    else:
        links = [(74, 52, 68), (110, 88, 103)]
    for x, y1, y2 in links:
        draw.line((x, y1), (x, y2), color=INK, width=2, dashed=True)
    for left, right, y in rows:
        color = TEAL if y < 70 else INK
        draw.box((left + right) / 2, y, right - left, 18, color=color,
                 fill=PALE_TEAL if color == TEAL else BLUE)
    draw.arrow((20, 16), (236, 16), color=INK)


MESSAGING_ART = {
    "publish-subscribe": subscribers,
    "dead-letter-queue": dead_letter,
    "consumer-group": consumer_group,
    "service-discovery": discovery,
    "service-registry": registry,
    "sidecar": sidecar,
    "heartbeat": heartbeat,
    "distributed-scheduler": scheduled_dispatch,
    "distributed-tracing": tracing,
}


def draw_messaging(draw, identifier):
    """Draw a specialized concept and report whether this module handles it."""
    render = MESSAGING_ART.get(identifier)
    if render is None:
        return False
    render(draw)
    return True
