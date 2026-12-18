# System design interviews and high-level designs

Use the six prompts below to plan a walkthrough. Let the central architecture occupy most of the canvas. For narrower questions, select only the relevant prompts. Place supporting details beside the flow they explain. Number the sections when a presenter needs a reading order.

## 1. Requirements and scale

Choose the primary user action, scope and exclusions. Identify the latency, availability, durability or consistency target that changes the design. Separate supplied constraints from illustrative assumptions.

For example, assume 1 million events per day, 500 bytes per event, a peak of 5 times average and 30 days of retention.

- Average throughput is 1,000,000 / 86,400 ≈ 11.6 events per second.
- Peak throughput is about 58 events per second.
- Raw storage is 1,000,000 × 500 × 30 = 15 GB before indexes and replication.

Put the peak estimate beside the write path and the retention estimate beside the store. Explain which decisions the numbers affect.

## 2. Core entities

Show the few entities needed to follow a request. Mark ownership, keys, relationships and any invariant. For a delivery service, an event can have several delivery attempts. Each attempt references one event ID and records its outcome.

## 3. Interface

Show the boundary with one concrete operation and a small request or response. For a hypothetical event service, `POST /events` with `{"eventId":"evt_42","kind":"order.created"}` might return `202 Accepted` after a durable write. Label invented interfaces as proposed. Use documented names for existing systems.

## 4. Architecture

Choose the dominant topology from the [topology table](design-principles.md#topology-reference). Give each component a responsibility that serves a requirement. Show who owns durable state, where trust boundaries matter, and where acknowledgements are issued. Add a queue, cache, replica or separate service only when the design calls for it.

## 5. Data flow

Trace one example ID from request through persistence and delivery. Mark synchronous requests, asynchronous events and any retry path with consistent arrow styles and a legend. Distinguish acceptance from completed delivery. Keep the successful path easy to follow before adding a failure branch.

## 6. Deep dives and trade-offs

Pick one or two decisions that determine correctness or capacity. For example, if a worker crashes after delivery but before acknowledgement, a retry can duplicate the event. Show the consumer's deduplication key and retention window, plus the cost of keeping that state. Relate the choice to a requirement from step 1.

Finish by tracing the success and failure paths on the rendered diagram. Each visible guarantee should have a mechanism or a clearly identified assumption.
