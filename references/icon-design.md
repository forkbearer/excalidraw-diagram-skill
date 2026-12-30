# System design icon generation prompt

Create one editable Excalidraw icon for **[component]**. Use **[category]**, **[generic or technology-specific]**, **[optional variant]** and **[target size, default 64px]**. Infer missing values from the request. For a redesign, preserve the original and save a separate variant.

## Start with meaning

For each new design or revision, work in this order: meaning → metaphor → shape → details → color → style. Reuse approved artwork directly when the request only needs an existing icon.

1. **Understand.** Write three short sentences explaining why the component exists, how it works and what it receives, processes, stores or returns. Identify the one distinction a beginner should understand. If it stores nothing, leave storage out.
2. **Research.** Check the technical description against official documentation. Compare relevant [research references](#research-references), including [AWS](https://aws.amazon.com/architecture/icons/), [Google Cloud](https://cloud.google.com/icons) and [Azure](https://learn.microsoft.com/en-us/azure/architecture/icons/) where useful. Record which visual cues communicate behavior and which identify a vendor.
3. **Compare metaphors.** Propose three familiar objects or actions in words. For each, state what it conveys and what it could be mistaken for. Choose the clearest one before drawing. Render only the selected concept.
4. **Translate.** Let purpose determine the silhouette, behavior determine the relationship between parts and representative contents supply the identifying details. Use the role defaults below when helpful. Prefer a concrete metaphor when a generic stack would hide the meaning. Remove any detail that cannot be explained.
5. **Test recognition.** Hide the label at 64px. What would a beginner guess the component does? Compare with the closest neighboring icon, including in grayscale. Name the cue that separates them. Distinguish a design assessment from feedback by actual users. Revise if the icon depends on color or lettering alone.

## Default style for every new icon

Open the [approved icons together](../examples/icons/final-icons.excalidraw). Use their translucent, hand-drawn bodies and solid identifying marks for generic and branded components unless the user requests another style. Reuse an existing approved icon directly when it matches the request. For a new icon, choose the closest structural reference.

| Reference | What to carry forward |
| --- | --- |
| [Database](../examples/icons/database.excalidraw) · [library](../examples/icons/database.excalidrawlib) | Curved tiers with shared seams and three solid status lights |
| [Redis](../examples/icons/redis.excalidraw) · [library](../examples/icons/redis.excalidrawlib) | Overlapping diamonds with four solid marks on the top face |
| [Amazon S3](../examples/icons/aws-s3.excalidraw) · [library](../examples/icons/aws-s3.excalidrawlib) | Tapered body and rim with a solid opening, handle and pivot |
| [Load balancer](../examples/icons/load-balancer.excalidraw) · [library](../examples/icons/load-balancer.excalidrawlib) | Stacked rectangles with one input branching to three outputs |
| [Application server](../examples/icons/application-server.excalidraw) · [library](../examples/icons/application-server.excalidrawlib) | Stacked rectangles with two status lights and five vent slots |
| [API Gateway](../examples/icons/api-gateway.excalidraw) · [library](../examples/icons/api-gateway.excalidrawlib) | Three closely offset rectangles with clear connector edges and a small portal |
| [Message Queue](../examples/icons/message-queue.excalidraw) · [library](../examples/icons/message-queue.excalidrawlib) | Three ordered envelopes across a rectangular stack |
| [Worker](../examples/icons/worker.excalidraw) · [library](../examples/icons/worker.excalidrawlib) | Indigo rectangular stack with a gear and contrasting hub |
| [CDN](../examples/icons/cdn.excalidraw) · [library](../examples/icons/cdn.excalidrawlib) | Globe linked to four edge nodes on a blue stack |
| [DNS](../examples/icons/dns.excalidraw) · [library](../examples/icons/dns.excalidrawlib) | Linked server bars and 53 on a violet stack |
| [Client](../examples/icons/client.excalidraw) · [library](../examples/icons/client.excalidrawlib) | Standalone monitor and pointer |
| [Generic Cache](../examples/icons/generic-cache.excalidraw) · [library](../examples/icons/generic-cache.excalidrawlib) | Three overlapping upright gold cards with one lightning bolt |
| [Object Storage](../examples/icons/object-storage.excalidraw) · [library](../examples/icons/object-storage.excalidrawlib) | Open bucket containing a photo and document |
| [Rate Limiter](../examples/icons/rate-limiter.excalidraw) · [library](../examples/icons/rate-limiter.excalidrawlib) | Three incoming requests narrow into two spaced dots through an aperture |

### AI & LLM

| Approved icon | Identifying detail |
| --- | --- |
| [LLM](../examples/icons/llm.excalidraw) · [library](../examples/icons/llm.excalidrawlib) | Text passes through neural layers to a teal output token |
| [Embedding Model](../examples/icons/embedding-model.excalidraw) · [library](../examples/icons/embedding-model.excalidrawlib) | Text maps to a bracketed vector of teal bars |
| [Vector Database](../examples/icons/vector-database.excalidraw) · [library](../examples/icons/vector-database.excalidrawlib) | A cylinder holds a bracketed vector of teal bars |
| [Retriever](../examples/icons/retriever.excalidraw) · [library](../examples/icons/retriever.excalidrawlib) | Nearby matches lead to a retrieved document |
| [Reranker](../examples/icons/reranker.excalidraw) · [library](../examples/icons/reranker.excalidrawlib) | Crossing lines trace a teal result from third to first |
| [Tokenizer](../examples/icons/tokenizer.excalidraw) · [library](../examples/icons/tokenizer.excalidrawlib) | Dashed boundaries split a continuous line into three teal tokens |
| [AI Agent](../examples/icons/ai-agent.excalidraw) · [library](../examples/icons/ai-agent.excalidrawlib) | Two arrows connect a model to a tool and carry the result back |
| [Tool Calling](../examples/icons/tool-calling.excalidraw) · [library](../examples/icons/tool-calling.excalidrawlib) | Braces enclose structured arguments passed to a teal wrench |
| [MCP Server](../examples/icons/mcp-server.excalidraw) · [library](../examples/icons/mcp-server.excalidrawlib) | A server connects to a wrench and a data record |
| [MCP Client](../examples/icons/mcp-client.excalidraw) · [library](../examples/icons/mcp-client.excalidrawlib) | A terminal connects to a teal plug |

### Distributed Systems

Use repeated nodes for shared roles and distinct marks for distinct data. Show the relationship or state change directly. Use hachure for bodies and leave arrows visible at diagram size.

| Approved icon | Identifying detail |
| --- | --- |
| [Horizontal Scaling](../examples/icons/horizontal-scaling.excalidraw) · [library](../examples/icons/horizontal-scaling.excalidrawlib) | The plus sign marks an added instance. |
| [Vertical Scaling](../examples/icons/vertical-scaling.excalidraw) · [library](../examples/icons/vertical-scaling.excalidrawlib) | The same hardware marks appear in a larger instance. |
| [Auto Scaling](../examples/icons/auto-scaling.excalidraw) · [library](../examples/icons/auto-scaling.excalidrawlib) | A demand signal controls capacity. |
| [High Availability](../examples/icons/high-availability.excalidraw) · [library](../examples/icons/high-availability.excalidrawlib) | Two independent serving routes reconnect to keep an endpoint reachable. |
| [Failover](../examples/icons/failover.excalidraw) · [library](../examples/icons/failover.excalidrawlib) | A failed primary loses its route and traffic switches to the standby. |
| [Fault Tolerance](../examples/icons/fault-tolerance.excalidraw) · [library](../examples/icons/fault-tolerance.excalidrawlib) | A healthy path bypasses the failed node. |
| [Active–Active](../examples/icons/active-active.excalidraw) · [library](../examples/icons/active-active.excalidrawlib) | Both live instances carry request and reply traffic. |
| [Active–Passive](../examples/icons/active-passive.excalidraw) · [library](../examples/icons/active-passive.excalidrawlib) | Traffic follows the active path while a dashed path identifies the standby. |
| [Replication](../examples/icons/replication.excalidraw) · [library](../examples/icons/replication.excalidrawlib) | One database copies to two identical replicas. |
| [Sharding](../examples/icons/sharding.excalidraw) · [library](../examples/icons/sharding.excalidrawlib) | Distinct pieces of a source dataset land in separate stores. |
| [Partitioning](../examples/icons/partitioning.excalidraw) · [library](../examples/icons/partitioning.excalidrawlib) | Adjacent segments represent separate subsets. |
| [Consistent Hashing](../examples/icons/consistent-hashing.excalidraw) · [library](../examples/icons/consistent-hashing.excalidrawlib) | A key follows the ring toward its assigned node. |
| [Leader–Follower](../examples/icons/leader-follower.excalidraw) · [library](../examples/icons/leader-follower.excalidrawlib) | A marked leader sends changes outward. |
| [Multi-Leader](../examples/icons/multi-leader.excalidraw) · [library](../examples/icons/multi-leader.excalidrawlib) | Both connected leaders accept writes. |
| [Leaderless Replication](../examples/icons/leaderless-replication.excalidraw) · [library](../examples/icons/leaderless-replication.excalidrawlib) | A request reaches equal replicas directly. |
| [Data Rebalancing](../examples/icons/data-rebalancing.excalidraw) · [library](../examples/icons/data-rebalancing.excalidrawlib) | A marked partition moves to another owner. |
| [Strong Consistency](../examples/icons/strong-consistency.excalidraw) · [library](../examples/icons/strong-consistency.excalidrawlib) | A read sees a value after its write completes. |
| [Eventual Consistency](../examples/icons/eventual-consistency.excalidraw) · [library](../examples/icons/eventual-consistency.excalidrawlib) | Initially different replica values converge after updates propagate. |
| [Quorum](../examples/icons/quorum.excalidraw) · [library](../examples/icons/quorum.excalidrawlib) | Two of three responders are grouped to show the required threshold. |
| [Leader Election](../examples/icons/leader-election.excalidraw) · [library](../examples/icons/leader-election.excalidrawlib) | Votes converge on the selected participant. |
| [Distributed Lock](../examples/icons/distributed-lock.excalidraw) · [library](../examples/icons/distributed-lock.excalidrawlib) | One participant holds the lock and another waits. |
| [Consensus](../examples/icons/consensus.excalidraw) · [library](../examples/icons/consensus.excalidrawlib) | Participants converge on the same decision. |
| [Split Brain](../examples/icons/split-brain.excalidraw) · [library](../examples/icons/split-brain.excalidrawlib) | Two leaders sit on opposite sides of a broken link. |
| [Network Partition](../examples/icons/network-partition.excalidraw) · [library](../examples/icons/network-partition.excalidrawlib) | A broken link divides two connected groups. |
| [CAP Theorem](../examples/icons/cap-theorem.excalidraw) · [library](../examples/icons/cap-theorem.excalidrawlib) | A partition places consistency and availability in tension. |
| [Circuit Breaker](../examples/icons/circuit-breaker.excalidraw) · [library](../examples/icons/circuit-breaker.excalidrawlib) | An open switch interrupts the request path. |
| [Retry](../examples/icons/retry.excalidraw) · [library](../examples/icons/retry.excalidrawlib) | The same request is attempted again after the first attempt fails. |
| [Exponential Backoff](../examples/icons/exponential-backoff.excalidraw) · [library](../examples/icons/exponential-backoff.excalidrawlib) | Attempt markers are spaced at growing intervals. |
| [Timeout](../examples/icons/timeout.excalidraw) · [library](../examples/icons/timeout.excalidrawlib) | A timer limits how long a request waits. |
| [Bulkhead](../examples/icons/bulkhead.excalidraw) · [library](../examples/icons/bulkhead.excalidrawlib) | A divider confines the failure to one compartment. |
| [Backpressure](../examples/icons/backpressure.excalidraw) · [library](../examples/icons/backpressure.excalidrawlib) | A saturated queue signals the producer to slow down. |
| [Load Shedding](../examples/icons/load-shedding.excalidraw) · [library](../examples/icons/load-shedding.excalidrawlib) | A rejection branch diverts excess load. |
| [Graceful Degradation](../examples/icons/graceful-degradation.excalidraw) · [library](../examples/icons/graceful-degradation.excalidrawlib) | A reduced but functioning service remains. |
| [Idempotency](../examples/icons/idempotency.excalidraw) · [library](../examples/icons/idempotency.excalidrawlib) | Two requests with the same identity yield one effect. |
| [Two-Phase Commit](../examples/icons/two-phase-commit.excalidraw) · [library](../examples/icons/two-phase-commit.excalidrawlib) | Participants vote during prepare, then receive the coordinator’s decision. |
| [Saga](../examples/icons/saga.excalidraw) · [library](../examples/icons/saga.excalidrawlib) | Completed steps have separate reverse-linked compensations. |
| [Orchestration](../examples/icons/orchestration.excalidraw) · [library](../examples/icons/orchestration.excalidrawlib) | A central coordinator dispatches work. |
| [Choreography](../examples/icons/choreography.excalidraw) · [library](../examples/icons/choreography.excalidrawlib) | An event connects autonomous participants. |
| [Transactional Outbox](../examples/icons/transactional-outbox.excalidraw) · [library](../examples/icons/transactional-outbox.excalidrawlib) | The business record and event share one transaction boundary before a relay sends the event. |
| [Compensating Transaction](../examples/icons/compensating-transaction.excalidraw) · [library](../examples/icons/compensating-transaction.excalidrawlib) | A distinct operation offsets an already completed effect. |
| [CQRS](../examples/icons/cqrs.excalidraw) · [library](../examples/icons/cqrs.excalidrawlib) | Commands and queries target distinct models, with an optional projection update. |
| [Event Sourcing](../examples/icons/event-sourcing.excalidraw) · [library](../examples/icons/event-sourcing.excalidrawlib) | An ordered event log produces state. |
| [Publish–Subscribe](../examples/icons/publish-subscribe.excalidraw) · [library](../examples/icons/publish-subscribe.excalidrawlib) | A broker topic distributes events to subscribed consumers. |
| [Fan-out](../examples/icons/fan-out.excalidraw) · [library](../examples/icons/fan-out.excalidrawlib) | One input splits into multiple outputs. |
| [Fan-in](../examples/icons/fan-in.excalidraw) · [library](../examples/icons/fan-in.excalidrawlib) | Several inputs converge on one destination. |
| [Request–Response](../examples/icons/request-response.excalidraw) · [library](../examples/icons/request-response.excalidrawlib) | Two parallel arrows connect caller and responder. |
| [Asynchronous Processing](../examples/icons/asynchronous-processing.excalidraw) · [library](../examples/icons/asynchronous-processing.excalidrawlib) | The queue separates submission from later processing. |
| [Dead Letter Queue](../examples/icons/dead-letter-queue.excalidraw) · [library](../examples/icons/dead-letter-queue.excalidrawlib) | A failed handler routes the message into a separate queue. |
| [Event Streaming](../examples/icons/event-streaming.excalidraw) · [library](../examples/icons/event-streaming.excalidrawlib) | Ordered event marks advance toward a reader. |
| [Consumer Group](../examples/icons/consumer-group.excalidraw) · [library](../examples/icons/consumer-group.excalidrawlib) | Distinct partitions feed consumers inside one group boundary. |
| [Gossip Protocol](../examples/icons/gossip-protocol.excalidraw) · [library](../examples/icons/gossip-protocol.excalidrawlib) | A marked update spreads across adjacent peers. |
| [Heartbeat](../examples/icons/heartbeat.excalidraw) · [library](../examples/icons/heartbeat.excalidrawlib) | Evenly spaced signals show a recurring liveness check. |
| [Service Discovery](../examples/icons/service-discovery.excalidraw) · [library](../examples/icons/service-discovery.excalidrawlib) | A lookup returns an endpoint, which the caller then connects to. |
| [Service Registry](../examples/icons/service-registry.excalidraw) · [library](../examples/icons/service-registry.excalidrawlib) | Service instances register in a shared directory. |
| [Service Mesh](../examples/icons/service-mesh.excalidraw) · [library](../examples/icons/service-mesh.excalidrawlib) | Proxy marks sit between connected services. |
| [Sidecar](../examples/icons/sidecar.excalidraw) · [library](../examples/icons/sidecar.excalidrawlib) | A companion shares a deployment boundary and a short local connection. |
| [Distributed Scheduler](../examples/icons/distributed-scheduler.excalidraw) · [library](../examples/icons/distributed-scheduler.excalidrawlib) | A clock triggers queued dispatch to executors. |
| [Distributed Tracing](../examples/icons/distributed-tracing.excalidraw) · [library](../examples/icons/distributed-tracing.excalidrawlib) | Nested spans share a timeline. |
| [Vector Clock](../examples/icons/vector-clock.excalidraw) · [library](../examples/icons/vector-clock.excalidrawlib) | Two vectors show per-participant counters. |
| [Lease](../examples/icons/lease.excalidraw) · [library](../examples/icons/lease.excalidrawlib) | A timer bounds ownership. |

## Hand-drawn diagram rule

Show one instance by default. Repeat server units only when the diagram specifies multiple instances. Label failover explicitly when known. Internal layers such as Redis diamonds and database tiers describe a single component.

Draw the component first. Use small symbols to explain its function. Choose a recognizable object or a simple arrangement of connected parts for abstract services. Show depth with overlapping surfaces, curved seams or a shallow perspective. Keep slight hand-drawn irregularity in the outlines and visible space between hatch strokes.

Avoid UI controls, circular badges, app tiles and oversized glyphs. A circle or rectangle should represent a real part of the component. Use developer icon sites for identifying details only.

## Choose the shape by role

For new designs and revisions, choose the silhouette by the primary role in the diagram. Preserve approved artwork until its replacement is approved.

| Role | Form | Examples |
| --- | --- | --- |
| AI & LLM | One 200 × 100 rounded, hatched panel with no offset layers. Group these icons separately in the library and history. | LLM, embedding model, vector database, retriever, reranker, tokenizer, AI agent, tool calling, MCP server, MCP client |
| Compute and communication | Horizontal stack of three wide rectangles | Load balancer, application server, API gateway, queue, worker, CDN, DNS |
| Data storage and retrieval, including temporary data | Vertical stack of three tiers on a common axis, about 100 × 160 overall for new rectangular designs | Database, Redis, search index, generic storage without a clearer metaphor |
| Actors, endpoints and recognizable physical objects | One standalone silhouette in a roughly 120 × 120 area | Client monitor, phone, user, external actor, Amazon S3 bucket |

Give recognized physical silhouettes priority, such as the S3 bucket. For mixed roles, use the action being illustrated. A CDN delivering requests is horizontal. A cache holding results is vertical. Keep all four sides accessible for connectors regardless of flow direction. Use 50% hachure and sketched outlines on the body, with solid identifying marks. These dimensions take precedence over general sizing guidance.

## Horizontal stack construction

Use this pattern for [API Gateway](../examples/icons/api-gateway.excalidraw) and other horizontal stacks. It takes precedence over the general sizing rules. Treat the layers as depth within one logical component. They imply no replica count or failover guarantee.

- Draw three native 200 × 100 rectangles, back to front, at offsets (20, 0), (10, 8) and (0, 16) from the same base. The complete footprint is 220 × 116. Keep the faces overlapping.
- Set each rectangle to `roundness: {"type": 3}`, `fillStyle: "hachure"`, `opacity: 50`, `strokeWidth: 1` and `roughness: 1`. Group the shapes. Keep the middle of every outside edge clear. Bind incoming lines to the front left edge and outgoing lines to the back right edge.
- For API Gateway, consult [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/) for the portal silhouette and [Google Cloud icons](https://cloud.google.com/icons) (legacy API Gateway) for the horizontal paths through a loop. Draw a small, original passage symbol centered on the front face. Keep the outer silhouette rectangular. Omit vendor tiles and standalone arches.

## Worked example — Object Storage

Applications keep uploads and backups for later use. They store each object with its data and metadata in a bucket. They retrieve a specific object by its key or name. See [Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html) and [Cloud Storage](https://cloud.google.com/storage/docs/introduction).

- Storage tiers suggest capacity but can resemble servers.
- A folder of files shows variety but suggests a filesystem hierarchy.
- A bucket holding a photograph and document shows a collection of distinct objects. Use this for the [approved design](../examples/icons/object-storage-contents.excalidraw). The exposed contents distinguish it from the empty, handled S3 bucket. The diagram can label retrieval by key when that detail matters.

## Choose the visual identity

- **Generic component.** Choose a familiar silhouette and a role color from the [palette](color-palette.md). For a cache, use gold layers with a lightning bolt to suggest fast access.
- **Named technology.** Start with the vendor’s official brand and technical diagram guidance. Identify the silhouette, characteristic colors and details that distinguish the product at small sizes. For example, the [Redis technical illustration guidance](https://redis.io/wp-content/uploads/2024/09/Redis_BrandGuidelines_Partners_Vol01_20240903_SM.pdf#page=76) informs a red stack with geometric marks on its top face. Describe custom artwork as an interpretation. Keep any official asset used under its applicable terms unchanged.

## Research references

Use external references for product identity or unfamiliar geometry. Keep the approved drawings as the style reference. Give priority to vendor documentation for product identity. Select from these sources according to the design question. Link the examples actually reviewed and briefly explain which decisions they informed. If browsing is unavailable, disclose that limitation and use supplied references.

| Reference | What to examine |
| --- | --- |
| [Devicon](https://devicon.dev/) | Recognizable silhouettes and plain versus original technology icons |
| [SVGL](https://svgl.app/directory/database) | Color versions and proportions across related database products |
| [Simple Icons](https://simpleicons.org/) | Brand color and which features survive in monochrome |
| [shadcn Icons](https://www.shadcn.io/icons/devicon) | How developer icons read at interface sizes |
| [Lucide](https://lucide.dev/icons/database-zap) | Minimal geometry and distinguishing details for generic components |
| [Dribbble](https://dribbble.com/shots/24218626-Data-Center-Isometric-Icons) | Perspective, spacing and visual consistency across an isometric family |

## Construct the icon

1. When no role dimensions apply, build a native editable master about 250–280 scene units across its longest dimension, matching the references. Scale the group proportionally for use. For a 64px export, fit the silhouette inside 54px and center it with transparent padding.
2. Choose one recognizable silhouette. Use ellipses for curved faces, diamonds for layers and closed lines for custom contours. Use perspective only where it clarifies the shape.
3. Use the [icon palette](color-palette.md#reusable-icons). For new bodies use `fillStyle: hachure`, `opacity: 50`, `strokeWidth: 1` and `roughness: 1`. Preserve approved variations. Opacity applies to both outline and fill. Use native hatching instead of individual diagonal lines.
4. Draw identifying marks separately in the darker outline color with solid fill, 100% opacity and zero roughness. Leave open paths unfilled. Keep the marks visible at 32px. Avoid gradients, shadows, glossy highlights, decorative tiles and three-tone face shading.
5. Give [native elements](element-templates.md) unique IDs and one shared group ID. Keep labels outside the group. Follow the [scene schema](json-schema.md). Preserve the original when making variants.

## Verify and deliver

Maintain the [icon history](../examples/icons/icon-history.excalidraw) with one row per component. Show the original visual reference and its source before the starting design. Identify later style influences separately. Where only a brief exists, record it without inventing a source. Keep the first drawing in the Starting design column. Append each revision in chronological order before the rightmost Final column. Add a column when needed. Center the component name directly beneath every approved icon in Final. Keep the caption editable and outside the icon group. Leave Final empty for drafts. Preserve prior versions when upgrading.

- Place the draft beside the approved icons at equal visual scale. Check it at diagram size. Hide the identifying marks mentally. Does the shape still read as a hand-drawn object or system of parts? If it looks like a toolbar button, badge or isolated logo, redesign the silhouette and repeat the comparison before delivery.

- [Validate and render](../SKILL.md#validate-and-render) the editable scene. Inspect the actual exports at 32, 48, 64 and 96px on white and dark backgrounds. Check grayscale recognition, spacing between layers, clipping and contrast. Simplify any details that merge at the target size.
- Deliver the editable `.excalidraw`, a single named `.excalidrawlib` item containing the same elements, a transparent PNG and a size comparison sheet. For a redesign, put both versions side by side at identical sizes.
- Report the recommended usage size and any readability limits. Stop after the requested component for review before extending the set.
