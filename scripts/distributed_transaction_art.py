"""Hand-drawn studies of resilient calls and distributed transactions."""

INK = "#183e65"
TEAL = "#08756b"
RED = "#af3333"
GOLD = "#97611c"
TEAL_FILL = "#a4ded4"
RED_FILL = "#eba8a8"
GOLD_FILL = "#f5d6a2"


def _checkpoint(draw, x, y, label, color=TEAL, fill=TEAL_FILL):
    draw.box(x, y, 35, 34, color=color, fill=fill)
    draw.mark(label, x, y, 21, color)


def _bent_arrow(draw, points, color=TEAL, dashed=False):
    draw.line(*points[:-1], color=color, dashed=dashed)
    draw.arrow(points[-2], points[-1], color=color, dashed=dashed)


def _cqrs(draw):
    write_y, read_y = (45, 120) if draw.variant != 2 else (120, 45)
    client_x, model_x = (33, 207) if draw.variant != 3 else (218, 45)
    direction = 1 if client_x < model_x else -1
    draw.node("pen", client_x, write_y)
    draw.node("read", client_x, read_y)
    draw.box(model_x, write_y, 78, 46)
    draw.mark("Write", model_x, write_y, 20, width=72)
    draw.box(model_x, read_y, 78, 46, color=TEAL, fill=TEAL_FILL)
    draw.mark("Read", model_x, read_y, 20, color=TEAL, width=70)
    draw.arrow((client_x + 21 * direction, write_y), (model_x - 44 * direction, write_y))
    draw.arrow((client_x + 21 * direction, read_y), (model_x - 44 * direction, read_y), INK)
    update_direction = 1 if write_y < read_y else -1
    draw.arrow((model_x, write_y + 26 * update_direction),
               (model_x, read_y - 27 * update_direction), GOLD, dashed=True)


def _two_phase_commit(draw):
    """Two panels with a coordinator, participants, votes, and a decision."""
    abort = draw.variant == 2
    vertical = draw.variant == 3
    for phase in (0, 1):
        x = (71 if vertical else 62 + phase * 135)
        y = (26 + phase * 75 if vertical else 35)
        if not vertical:
            draw.mark("Prepare" if phase == 0 else "Decide", x, y - 16, 17, width=105)
        draw.box(x, y + 10, 30, 20, color=INK, fill="transparent")
        draw.mark("C", x, y + 10, 14, width=24)
        for branch in (-1, 1):
            participant_x = x + branch * 39
            participant_y = y + 64 if not vertical else y + 47
            label = "×" if abort and (branch == 1 or phase == 1) else "✓"
            color = RED if label == "×" else TEAL
            fill = RED_FILL if label == "×" else TEAL_FILL
            draw.box(participant_x, participant_y, 31, 24, color=color, fill=fill)
            draw.mark(label, participant_x, participant_y, 17, color)
            start = (x + branch * 12, y + 21)
            end = (participant_x, participant_y - 15)
            if phase == 0:
                draw.arrow((start[0] - 5, start[1]), (end[0] - 5, end[1]),
                           INK, dashed=True)
                draw.arrow((end[0] + 5, end[1]), (start[0] + 5, start[1]), color)
            else:
                draw.arrow(start, end, color)
        if vertical:
            draw.mark("Prepare + vote" if phase == 0 else "Commit",
                      188, y + 29, 18, width=136)
    if not vertical:
        draw.arrow((111, 70), (149, 70), GOLD)
        draw.mark("Abort" if abort else "Commit", 197, 126, 18,
                  RED if abort else TEAL, width=85)


def _saga(draw):
    completed = 1 if draw.variant == 2 else 2
    forward_y = 45 if draw.variant != 3 else 115
    undo_y = 115 if forward_y == 45 else 45
    x_positions = (31, 127, 223)
    for step, x in enumerate(x_positions[:completed + 1]):
        failed = step == completed
        _checkpoint(draw, x, forward_y, "×" if failed else str(step + 1),
                    RED if failed else TEAL, RED_FILL if failed else TEAL_FILL)
        if step:
            draw.arrow((x_positions[step - 1] + 21, forward_y),
                       (x - 22, forward_y), RED if failed else TEAL)
    for step, x in reversed(list(enumerate(x_positions[:completed]))):
        _checkpoint(draw, x, undo_y, f"C{step + 1}", GOLD, GOLD_FILL)
        draw.line((x, forward_y + (21 if undo_y > forward_y else -21)),
                  (x, undo_y - (21 if undo_y > forward_y else -21)),
                  color=GOLD, dashed=True)
        if step:
            draw.arrow((x - 21, undo_y), (x_positions[step - 1] + 22, undo_y), GOLD)


def _outbox(draw):
    transaction_x = 68 if draw.variant != 3 else 188
    broker_x = 228 if draw.variant != 3 else 28
    direction = 1 if transaction_x < broker_x else -1
    row = 85
    draw.box(transaction_x, row, 128, 102, fill="transparent")
    draw.mark("Transaction", transaction_x, 50, 16, width=118)
    data_x = transaction_x - 31 * direction
    event_x = transaction_x + 29 * direction
    if draw.variant == 2:
        draw.node("d", data_x, 89)
        draw.mark("◆", event_x, 112, 21, GOLD)
        draw.box(event_x, 112, 39, 25, color=GOLD, fill="transparent")
        arrow_y = 112
    else:
        draw.box(data_x, 92, 45, 39)
        for y in [87, 96]:
            draw.line((data_x - 13, y), (data_x + 13, y), color=INK, width=2)
        draw.box(event_x, 92, 44, 31, color=GOLD, fill=GOLD_FILL)
        draw.mark("◆", event_x, 92, 20, GOLD)
        arrow_y = 92
    draw.box(broker_x, arrow_y, 42, 44, color=TEAL, fill=TEAL_FILL)
    draw.mark("◆", broker_x, arrow_y, 19, TEAL)
    draw.arrow((transaction_x + 67 * direction, arrow_y),
               (broker_x - 25 * direction, arrow_y), GOLD, dashed=True)
    draw.mark("Relay", (broker_x + transaction_x + 20 * direction) / 2,
              arrow_y - 17, 15, INK, 49)


def _retry(draw):
    source, target = (37, 219) if draw.variant != 3 else (219, 37)
    direction = 1 if source < target else -1
    failed_y, retry_y = (68, 104) if draw.variant != 2 else (104, 68)
    draw.node("u", source, 86)
    draw.node("n", target, 86)
    start, end = source + 33 * direction, target - 36 * direction
    draw.arrow((start, failed_y), (end, failed_y), RED, dashed=True)
    draw.mark("×", (start + end) / 2, failed_y - 16, 20, RED)
    draw.arrow((start, retry_y), (end, retry_y), TEAL)
    for y in (failed_y, retry_y):
        draw.box(start + 26 * direction, y, 14, 13, color=INK)


def _compensate(draw):
    before, after = (36, 222) if draw.variant != 3 else (222, 36)
    direction = 1 if before < after else -1
    route_y = 137 if draw.variant != 2 else 24
    draw.box(before, 79, 55, 54)
    draw.mark("0", before, 79, 27, width=43)
    draw.box(after, 79, 55, 54, color=TEAL, fill=TEAL_FILL)
    draw.mark("+1", after, 79, 27, TEAL, 48)
    draw.arrow((before + 31 * direction, 79), (after - 31 * direction, 79))
    bend_y = 109 if route_y > 79 else 48
    _bent_arrow(draw, [(after, bend_y), (after, route_y), (before, route_y),
                       (before, bend_y)], GOLD)
    draw.mark("−1", 129, route_y - 15 if route_y > 79 else route_y + 16,
              16, GOLD, 82)


def _backpressure(draw):
    producer, consumer = (37, 223) if draw.variant != 3 else (223, 37)
    direction = 1 if producer < consumer else -1
    signal_y = 132 if draw.variant != 2 else 26
    row = 79
    draw.node("u", producer, row)
    draw.node("n", consumer, row)
    draw.box(130, row, 80, 35, color=GOLD, fill="transparent")
    for x in (104, 121, 138, 155):
        draw.box(x, row, 12, 15, color=GOLD, fill=GOLD_FILL)
    draw.arrow((producer + 33 * direction, row), (130 - 44 * direction, row))
    draw.arrow((130 + 44 * direction, row), (consumer - 34 * direction, row))
    queue_edge = row + (20 if signal_y > row else -20)
    producer_edge = row + (26 if signal_y > row else -26)
    _bent_arrow(draw, [(130, queue_edge), (130, signal_y), (producer, signal_y),
                       (producer, producer_edge)], GOLD, dashed=True)
    draw.mark("Slow", 83 if direction == 1 else 177,
              signal_y - 15 if signal_y > row else signal_y + 15, 16, GOLD, 54)


_DRAWINGS = {
    "cqrs": _cqrs,
    "two-phase-commit": _two_phase_commit,
    "saga": _saga,
    "transactional-outbox": _outbox,
    "retry": _retry,
    "compensating-transaction": _compensate,
    "backpressure": _backpressure,
}


def draw_transaction(draw, identifier):
    """Draw an owned concept and report whether it was handled."""
    study = _DRAWINGS.get(identifier)
    if study is None:
        return False
    study(draw)
    return True
