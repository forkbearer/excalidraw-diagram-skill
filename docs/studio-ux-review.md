# Private Icon Foundry studio UX review

The studio already has the core ingredients for a good drawing workspace. The focused Excalidraw editor, editable versions, quiet color palette, and real-size previews are worth keeping. The biggest improvement is to bring **creating, comparing, and choosing a version into one project view**. Today those tasks are spread across a wizard, a comparison canvas, a size-check dialog, version history, and Output.

This review combines three independent reviews of workflow, visual design, and accessibility with my walkthrough of the local studio at 1440 and 390 px. We examined the loaded catalog, Rate Limiter and Replication, and the New icon dialog. Hosted sign-in, live generation, and screen readers were outside the walkthrough. Code findings about those paths should be verified during implementation.

## Proposed studio

- **Projects** opens to a short recent-project list with a clear New project action and a resume link for the last session. Offer Rate Limiter as a sample when useful. Move imports, backups, and the full design history into project tools.
- **Library** is the single place to browse approved icons. Use the same name, purpose, and category search everywhere an icon is picked. Preserve category when typing and preserve search and scroll on return. Offer compact tiles or a list for a catalog this size.
- **Project view** keeps the project name, save state, official library version, and current selection visible. Give the canvas most of the space. Put Brief and references, Versions, and Export in a compact inspector. Open full-screen Excalidraw when the user wants to draw.
- **Comparison** starts with the current library version and one or two candidates at equal scale. Give them a shared size and background control. Show rationale and the action to choose a version on each candidate. Keep the full chronological Excalidraw board available as an export.

## Fix first

| Priority | Finding | Proposed change |
| --- | --- | --- |
| P0 | A newly created project disappeared after reload before manual save in a fresh browser. Iterations can also remain in the current UI before project save. Save draft and workspace upload are separate actions, and reopening a cloud snapshot creates a local copy. | Use one durable project ID and one save model. For the hosted studio, autosave the private project and versions with visible Saving, Saved, and Save failed states. Reopen the same project with its attachments and selected version. Keep backup export and a visible retry. |
| P0 | The selected version, project approval, and public publication are easy to confuse. Replication displayed Approved in the header without marking the approved candidate in its strip. | Store one explicit library version pointer. Use separate Selected and Library version indicators. Adding a candidate should preserve the existing library version. Name the private action Set library version. Show publication as a separate step with its own destination if it is added later. |
| P0 | Opening Rate Limiter from the home grid retained the prior vertical scroll. The workspace opened at scroll offsets of 580 px on desktop and 1,154 px on mobile, with the project header off-screen. | Give projects durable URLs. On entry, restore a project-specific view or start at the project heading. On Back, restore the catalog’s filter and scroll. Move keyboard focus to the new heading. |
| P0 | In the New icon dialog, Escape did not close it and Tab moved into the underlying navigation. File inputs hidden in clickable labels exclude keyboard users. | Use native dialogs for small tasks and normal routed views for editor and comparison. Restore focus on close and prompt before discarding a changed canvas. Give uploads a real keyboard-operable button or labeled input. |
| P1 | The new-project action says Find references but only opens the next panel. Research and generation cover the whole screen while running. | Call the action Create project. Offer research as an optional action in the brief. Keep previous results and the canvas usable while work runs. Show pending, cancel, retry, empty, and error states inline. Ignore stale results when a newer run or another project has taken over. |
| P1 | The wizard marks prior stages complete by position. Choosing a version can change stages, while approval and export actions are repeated across the interface. | Replace the stepper with independent project tabs. Keep the selected version and viewport stable when changing tabs. Put approval with comparison and keep export in one place. |
| P1 | The main comparison fits every version into one row with uneven captions. Replication’s approved V1 appears as Draft in the size check, alongside all 84 peers. Low ink coverage is reported as low contrast. | Compare a few deliberately selected designs. Pin the approved version when one exists. Start at 64 px with 32, 48, and 96 px options and light, dark, and grayscale previews. Align artwork and labels in equal-height cards. Use the real version status, show the icon in a sample diagram and beside a few related icons, and tie any warning to the size where it occurs. Label the pixel metric ink coverage and keep form checks in diagnostics. |

## Additional improvements

- **Canvas and editing.** Rename the static Live preview to Preview. Add Fit, Reset, and pan when zoomed. Show the intended export size. In Excalidraw, identify the current project and version, make Save as new version explicit, and return to the saved candidate. Show empty or unsupported drawing feedback next to the editor action.
- **References.** Keep the included sources and attachments with the brief, or clearly mark temporary attachments. Let users remove them. Show which sources informed each generation and place raw measurements, model details, and source excerpts behind an expandable section.
- **Version history.** Group candidates by generation or manual edit. Show compact version names, dates, rationale, and decisions. Make Reopen or Restore create a clearly labeled revision. Use one project per concept so drafts and library versions stay together.
- **Exports.** Label the active target, such as Export V3 · Library version. Explain what PNG, SVG, and editable Excalidraw provide. Place project backups with project tools. Use version-aware filenames.
- **Mobile layout.** The 390 px catalog opened as a page over 10,000 px tall. The first studio viewport fit the preview and three narrow iteration cards, while Check sizes and compare began around 1,207 px down the page. Use a compact project header and Preview, Versions, and Review tabs. Make comparison and size checks fit the viewport. Keep touch targets comfortably sized and long version names readable.
- **Accessible interaction.** Add a skip link and visible focus styles. Expose current navigation, filter state, and selection to assistive technology. Name icon-only controls and linked thumbnails. Provide a text equivalent for what a selected variation depicts. Announce saves and results in a stable polite live region. Check contrast, keyboard-only navigation, and zoom. Respect reduced-motion preferences if animation is added.
- **Visual hierarchy.** Keep the neutral interface and green accents. Use the darkest text and strongest emphasis for the project title and its current primary action. Reduce repeated borders, step labels, and badges. Let the illustrations dominate while rationale stays easy to scan.

## Suggested implementation order

1. Build the project shell, stable routes, and autosave. Make keyboard and focus behavior part of the shell.
2. Replace the wizard with an editable canvas and inspector. Unify version selection, comparison, and choosing the library version.
3. Simplify Projects and Library. Consolidate exports, improve references and asynchronous feedback, and tune mobile layouts.

Use one walkthrough to verify the redesign end to end. Create a project, add a reference or skip research, make an edit, refresh, and reopen the same version. Generate alternatives while keeping the canvas available. Compare two designs at actual size, set one as the library version, and export that exact drawing. Repeat on a narrow viewport and with the keyboard. Reopen the hosted project in a second browser profile to check autosave and attachments.

## Code references

- Project creation, open, and save live in [the studio app](../studio/app.jsx#L507). [Workspace upload and restore](../studio/workspace.jsx#L17) currently have their own flow.
- The [comparison canvas](../studio/app.jsx#L446), [review checks](../studio/review.jsx#L148), and [version history](../studio/app.jsx#L1712) distribute the decision across three views.
- The [dialog logic](../studio/app.jsx#L1672) and [narrow-screen layout](../studio/style.css#L706) are the main starting points for keyboard and mobile work.

## Gstack design review of the hosted studio

This pass used the signed-in studio tab already open in the browser. I reviewed the home layout, Cloud workspace dialog, and Rate Limiter’s Iterations and Output views at the existing narrow desktop viewport. The recommendations below add to the local audit.

| Priority | Observed in the hosted studio | Proposed change |
| --- | --- | --- |
| P1 | Home presented a QA draft in both Last pipeline run and the first collection card. Those two prominent entries conveyed nearly the same information. | Give the latest real project one Resume entry, labeled with its version and save location. Keep test runs and older drafts in Projects. |
| P1 | Cloud workspace showed “Saved snapshots (0)” and instructions for opening a copy. Sign out was the only text action in the empty panel. | Use an empty state that explains what can be saved and points to the relevant project action. Place Sign out in the account area. Distinguish loading, empty, and failed-to-load states. |
| P1 | The same project showed Approved at the top and “Approve & save to library” under Final output. The output panel also offered file downloads, a project backup, and a cloud snapshot. | Show the current library version as a read-only fact until another candidate is selected. Arrange actions by intent, with drawing downloads together and project backup or cloud save in project tools. |
| P2 | Opening Output kept the large preview and three iteration cards above the controls. Only the Final output heading and short version summary fit in the first view. | Give Output its own compact summary with file actions immediately visible. Keep a smaller preview alongside it and tuck away the iteration strip when it is not relevant. |
| P2 | The hosted private catalog showed 15 entries including one draft, while the earlier local walkthrough showed 84. The hosted category row had no AI & LLM or Distributed Systems option. | Add a clear link to the public catalog and a short label describing which library the current view searches. If the studio bundles a catalog snapshot, expose its revision in an About or diagnostics view. |

The hosted layout kept the illustration prominent and the canvas tools close to the drawing. Preserve that relationship in the redesign. This pass did not exercise research, generation, saving, or publication.

## Phase 1 implementation

The first pass keeps the existing drawing and review workflow. The new project shell gives each project a URL, restores catalog state on Back, and makes save state visible in the workspace. Private workspace saves reuse the project's ID. Local studio saves use browser storage.

The Phase 1 browser check covers the New icon dialog, keyboard and focus behavior, catalog-to-project navigation, and autosave across reload. Against a disposable Worker, it also checks a failed upload, retry, and reopening the saved project in a fresh browser profile.

## Phase 2 implementation

The workspace keeps the canvas and selected version visible while switching between Brief & references, Versions, and Export. The Versions inspector connects rationale and history to a comparison that pins the library version and lets you choose a candidate at the same size and background. Comparison is where you set the library version. The full chronological board remains available as an editable download.

The acceptance test covers keyboard navigation, retained selection, mobile comparison, and exporting the exact candidate approved into the library. Research and AI generation remain available from the workspace.

## Phase 3 implementation

Projects offers one Resume entry for the latest saved project, searchable drafts, and a disclosure for backups, cloud workspace, and pipeline runs. Library offers an approved-only catalog with its own retained search and category filters. File downloads identify the selected version, and the Project tools panel holds full backups and cloud snapshots.

Research and generation show pending, cancel, and retry controls beside the canvas. Reference controls show which source text goes into a generation and let users remove saved uploads. The browser checks cover draft isolation, library approval, navigation, mobile layout, and delayed and failed generation responses.
