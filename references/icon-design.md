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

Open the [fourteen approved icons together](../examples/icons/final-icons.excalidraw). Use their translucent, hand-drawn bodies and solid identifying marks for generic and branded components unless the user requests another style. Reuse an existing approved icon directly when it matches the request. For a new icon, choose the closest structural reference.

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

## Hand-drawn diagram rule

Show one instance by default. Repeat server units only when the diagram specifies multiple instances. Label failover explicitly when known. Internal layers such as Redis diamonds and database tiers describe a single component.

Draw the component first. Use small symbols to explain its function. Choose a recognizable object or a simple arrangement of connected parts for abstract services. Show depth with overlapping surfaces, curved seams or a shallow perspective. Keep slight hand-drawn irregularity in the outlines and visible space between hatch strokes.

Avoid UI controls, circular badges, app tiles and oversized glyphs. A circle or rectangle should represent a real part of the component. Use developer icon sites for identifying details only.

## Choose the shape by role

For new designs and revisions, choose the silhouette by the primary role in the diagram. Preserve approved artwork until its replacement is approved.

| Role | Form | Examples |
| --- | --- | --- |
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

- Place the draft beside the fourteen approved icons at equal visual scale. Check it at diagram size. Hide the identifying marks mentally. Does the shape still read as a hand-drawn object or system of parts? If it looks like a toolbar button, badge or isolated logo, redesign the silhouette and repeat the comparison before delivery.

- [Validate and render](../SKILL.md#validate-and-render) the editable scene. Inspect the actual exports at 32, 48, 64 and 96px on white and dark backgrounds. Check grayscale recognition, spacing between layers, clipping and contrast. Simplify any details that merge at the target size.
- Deliver the editable `.excalidraw`, a single named `.excalidrawlib` item containing the same elements, a transparent PNG and a size comparison sheet. For a redesign, put both versions side by side at identical sizes.
- Report the recommended usage size and any readability limits. Stop after the requested component for review before extending the set.
