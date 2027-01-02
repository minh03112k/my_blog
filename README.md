# Dev Notes

A personal blog built with Vite+, React, TypeScript, Tailwind CSS, and Zustand. The static site bundles Markdown articles and interactive React lessons. No backend, database, or CMS is required.

## Run locally

Use Node.js 22.21.1, pinned in `.node-version`, and pnpm 11.12.0, pinned in `package.json`. Vite+ runs through the project scripts; a global `vp` installation is optional.

```sh
pnpm install
pnpm dev
```

## Publish an article

Create `src/content/<topic>/your-article-slug.md`. Begin with a JSON metadata object, then a line containing `---`, then the Markdown body:

```markdown
{
"slug": "your-article-slug",
"title": "Your article title",
"description": "A short preview for the article list.",
"category": "Frontend",
"tags": ["React"],
"date": "2026-10-13",
"art": "layers"
}
---

## Your first section

Write your article here.
```

Categories: `Frontend` or `Backend & Data`. Dates use YYYY-MM-DD. Slugs must be unique. Metadata is validated when the app loads. Articles are sorted newest first. Invalid metadata stops loading with a diagnostic in the console.

The included articles are examples, not the owner's original writing. Replace them with your source documents converted to Markdown. Remove the reader notice in `src/pages/ArticlePage.tsx` when publishing original content. Edit the About text in `src/pages/AboutPage.tsx`.

## Verify and build

```sh
pnpm check
pnpm build
pnpm preview
```

Deploy `dist/` to any static hosting service. Hash-based article links work without server rewrite configuration. Relative asset paths support GitHub Pages repository URLs.

## Deploy to GitHub Pages

In the GitHub repository, open **Settings → Pages** and select **GitHub Actions** as the source. Push this project to the `main` branch. The **Deploy to GitHub Pages** workflow installs the pinned pnpm version, runs `pnpm check`, builds the site, and publishes `dist/`.

Every push to `main` deploys an update. You can also run the workflow from the **Actions** tab. The deployment URL appears in the workflow's `github-pages` environment.

## Content architecture

Start with Markdown in Git for a single author. Add a Git-backed CMS if browser editing or draft previews become necessary. A custom backend is useful only when the product needs features such as authenticated users, private content, or server-side workflows.

Search, category filtering, a dark theme, article reading, and the About page work locally. Filters reset on a full reload. There are no accounts, comments, analytics, or document upload processing.

This is a client-rendered first version. Before investing in search-engine discovery and per-article social previews, add static prerendering or move the content layer to a static publishing framework. Source documents are still needed to publish personal content.

## Code quality

Vite+ provides Oxfmt for formatting and Oxlint for React hooks, accessibility, imports, and TypeScript correctness. Their configuration lives in the `fmt` and `lint` blocks in `vite.config.ts`. Warnings and unused lint suppressions fail checks. TypeScript uses strict mode, checked array indexing, and exact optional properties.

```sh
pnpm format        # Format source and config files
pnpm format:check  # Check formatting without changes
pnpm lint          # Check code; warnings fail
pnpm lint:fix      # Apply safe lint fixes
pnpm typecheck    # Check TypeScript
pnpm check         # Run vp check, then tsc -b for both TypeScript projects
```

Use pnpm for dependency installation and all project scripts. The package manager version is pinned in `package.json`; commit `pnpm-lock.yaml` with dependency changes. Use `pnpm install --frozen-lockfile` in CI. Run `check` and `build` before sharing changes. `.editorconfig` defines shared indentation and line endings. In your editor, select Oxfmt as the formatter and enable format on save if desired.

`pnpm check` uses Vite+'s type-aware checks and also runs `tsc -b` to validate both the application and build configuration projects. `pnpm build` runs `tsc -b` before the Vite+ production build. Direct `pnpm exec vp build` runs only the bundler. This project has no automated test suite configured yet.

Generated output, dependencies, lockfiles, and article source files are excluded from formatting through `fmt.ignorePatterns` in `vite.config.ts`. Articles use a custom JSON-metadata/Markdown format that a Markdown formatter can reinterpret; edit them directly.

## Atomic Design structure

```text
src/
  components/
    atoms/       # Button, CategoryBadge, Tag
    molecules/   # ArticleCard, ArticleMetadata, ArticleSearch, CategoryFilters
    organisms/   # SiteHeader, SiteFooter, ArticleNotebook
    templates/   # BlogLayout: shared navigation, main region, footer
  pages/         # HomePage, ArticlePage, AboutPage, NotFoundPage
  router/        # React Router route table, layout, and article resolution
  data/          # Validated Markdown article loading
  stores/        # Zustand discovery state
  content/       # Article source documents
  styles/        # Shared reading styles and responsive composition
```

Atoms are UI primitives. Molecules compose primitives into reusable controls and previews. Organisms assemble full sections. Templates define the shared page shell; pages connect content and state to those sections. Component styles live beside their TSX files; shared reading styles and responsive overrides live in `styles/blog.css`. Import components directly from their files. Presentational components receive props rather than importing the store or article collection. `App.tsx` mounts React Router. `router/router.tsx` defines nested routes, `RootRoute.tsx` connects the shared layout and manages titles and scroll position, and `ArticleRoute.tsx` resolves article slugs. Internal navigation uses `Link` and `NavLink`. Unknown paths and missing articles render the Not Found page. Hash URLs keep static hosting simple.

The homepage uses a text-first, single-column article index. Titles, summaries, dates, and categories replace cover previews. The index and its controls use Tailwind utilities; Markdown reading styles remain in `styles/blog.css`. Articles do not require cover images or illustration metadata.

## My Learning Training

Open **Training** at `#/training` for the Week 1 JavaScript and Node.js plan. Each of the seven days has a direct link such as `#/training/day-1`. Switch between two examples, predict the output and compare your answer with the explanation. Download the selected script and run the command shown beside it with Node.js 22. The first example uses `node day-1-case-1.mjs`.

Each day includes one REST API exercise and one data migration exercise. Open **Check your work** to see the expected results. Edit the lessons in `src/data/training-week.ts`. Their order defines the day URLs. Keep them outside the article collection so they stay out of notebook search and filters.

## Backend foundations

Open `#/article/backend-foundations` for the learning path. Each lesson has a short example, a guided experiment and a recall question. The **Learn first** and **Interview** links connect each pair in both directions. The lesson order is independent of the interview order.

The course starts with five Node.js runtime lessons and an environment configuration lesson. Edit their ordered headings in `src/content/backend-foundations/runtime.ts`, the article content in `RuntimeLesson.tsx` and the runnable examples in `runtime-examples.ts`. The article route loads the examples. Run them in a separate directory on Node.js 22. The configuration example uses dotenv 17 and Zod 4 with temporary test values. Never add live credentials to content or browser code.

Add a standard paired topic to `src/content/backend-foundations/index.ts` with the matching interview slug. Add the explanation and source to `lessons.ts`. The React template in `BackendFoundations.tsx` renders semantic HTML with Tailwind. The notebook loads the course metadata and the article route loads the lesson text. Other series continue to use Markdown.

### Explore the Node.js runtime

Open **Runtime** at `#/nodejs-runtime`. Choose a use case and switch examples to compare how Node.js handles the work. Each example has its own link. **Glossary** searches the terms and definitions in `src/content/backend-foundations/runtime-glossary.ts`. Edit the groups, prompts and links in `src/pages/NodeRuntime.tsx`.

Select **Path** at `#/nodejs-runtime/path` for a guided route in five stages: event loop, promises, async and await, streams and worker threads. Each stage links its map cases and lesson, gives one script to run and ends with three questions. Answering all three correctly in one try passes the stage. The browser saves passed stages in local storage. Edit the stages, questions and expected output in `src/content/backend-foundations/runtime-path.ts` and the scripts in `runtime-examples.ts`. Run each changed script on Node.js 22 and compare it with `expected`.

Select **Map** at `#/nodejs-runtime/map` for a full-window diagram and numbered JavaScript excerpts. Use **Fullscreen** to hide browser controls where supported. The course starts with **First request** and adds the remaining parts case by case. In each case, a box appears on the first step that uses it or shows its state. Its short definition appears beside the map once, the first time the course reaches it. Cases follow the stages of the path, and `?case=` links to one of them. Some steps ask for a prediction. Playback pauses there, and **Next** or **Play** continues with or without an answer. On the last step, **Next case** continues the course. The last case of a stage also links back to that stage. On narrow screens the explanation comes first, then the map and the code. Green highlights the main thread, pink the worker. Amber points back to the line that started an operation while it waits or Node processes the result. The examples are simulations.

In **Concurrent requests**, select column 6 to see three requests in flight. A waits on PostgreSQL, B uses the thread pool and C runs on a JS worker. Column 7 shows the file callback on the main thread and the calculation on the worker at the same time. Match the request letters on the diagram to the timeline. Each column is one step, regardless of elapsed time. Thin segments mark completed work.

The numbered path shows the current step. The columns separate work outside Node, the main thread and the helper threads. Toggle **Where it runs** for the owner of each component and **Show all parts** to include the components the case skips. Select a component to pause, read its definition or jump to an example that uses it. Edit the simulated steps, predictions and course order in `src/components/organisms/runtimeScenarios.ts`. Keep each case `id` stable because links use it. Edit the position, zone and definition of each component in `RuntimeDiagram.tsx`. The three query strategies reuse `queryTrace.ts`.

- Play **First request**. Each step after the first should add one handoff and at most one new component. Choose **Next case** to reach **File read**.
- Open `#/nodejs-runtime/path?stage=streams`. Answer one check question wrong and try again. Then pass the stage, reload and check that it stays passed.
- Turn on **Show all parts** and switch from **Seat lookup** to **File read**. The components should stay in place. The file read should use the thread pool at step 2. Select **JS worker**, then **See it in Worker thread** to jump to the worker example.
- Play **Callback order**, pause and scrub to the last step. Check that the immediate runs before the timer. Return to **Examples** to check the individual diagrams.
- In **HTTP requests**, step through the two browsers. Check that B receives the chart before A receives the seat result.
- In **Network & files**, compare the socket and file paths. Select the thread pool in the file diagram, close the definition and check that the same step is visible.
- Open `#/nodejs-runtime/memory` directly. Follow a reply from the driver through the microtask queue to the saved call. Check the same diagram at `#/async-lab`.
- In **Resource limits**, select **Backpressure** and move to turn 9. Compare **Wait for drain** with **Keep writing**. The latter should leave ten chunks buffered.
- Try the topic menu at phone width and the topic links at desktop width. Check keyboard navigation, reduced motion and the original event loop lesson.

### Check the event loop lesson

The lesson opens with a definition. The async work section keeps the interactive diagram visible and puts longer explanations in expandable notes. Check each example with a keyboard and reduced motion at phone and desktop widths.

- In `BookingRequests.tsx`, verify that browser B receives its chart while the database checks A7 and that the server sends the seat result to browser A.
- In `ThreadTimeline.tsx`, switch from database I/O to a CPU calculation at 40 ms. B should wait on the Node.js server and keep running on the second Tomcat thread.
- Open `#/async-lab` for the combined runtime diagram. Start with both functions paused, then follow the first reply from the driver to the microtask queue and back to the stack. Click a component for its definition.
- Open `?section=async-map` and step through the caller, query calls, suspension at await and return to the caller. Check that the stack empties before each reply and only the waiting function resumes. Swap times and compare the first update. **Sequential** starts Seat first and takes 110 ms. **Promise.all** takes 80 ms and keeps input order. **Two functions** resumes each function in microtask order. The first visible result changes from Price to Seat at 30 ms when you swap times. The other two examples still show both values together.
- Test the slider, playback speed and focus mode. Hover over libuv to preview its role. Click, tap or press Enter to open its definition. Collapse the notes, select libuv again and return to the same step. Pause during a handoff, seek backward and replay with reduced motion.
- Use the example menu in `AsyncRuntime.tsx`. The database query bypasses the pool, the file read uses a worker and the promise calculation stays in V8. In **Await query**, verify that the promise stays pending when bytes arrive and fulfills before the highlighted line advances.
- In `EventLoopFigures.tsx`, the delay diagram models a 10 ms timer with no competing work beyond the selected calculation. In `CallbackTiming`, switching from a direct call to a timer moves `email` after `end`.

Teach each scheduling rule before practice. Keep line numbers and callback names in `src/content/backend-foundations/loop-traces.ts` in sync with the listings. Run each as a CommonJS file on Node.js 22, including both line orders in `order.cjs`. Compare the output with the final step in `EventLoopLab.tsx`. The pending seat should have two reactions and an empty microtask queue before the timer resolves it.

Register one diagram per interview in the catalog below. The event loop player advances between milestones, with a separate timeline for elapsed time. Test both scenarios at 20 ms, manual stepping, pause, replay and reduced motion.

## Senior backend interview prep

The outline at `src/content/backend-in-practice/index.md` offers two 30-minute mock interviews. Chapters 1 to 6 cover system design and data pipelines. Chapters 7 to 12 cover Node.js and TypeScript. Each chapter starts with a 90-second question and two follow-ups. Keep the sample answers collapsed and put the scoring checklist before the worked example so readers can practice without seeing the solution. The outline tags make individual topics searchable in the notebook.

Link to the interactive diagram after the opening answer. Put the diagram itself after the checklist and before the worked example so it cannot give away a follow-up answer. Place the diagram marker in its own paragraph. Register the marker, chapter slug, label and component in `src/components/organisms/interview-diagram-catalog.tsx`. The guide picker and article renderer use this same catalog. Verify the selected diagram and its **Practice this question** link on the outline.

```markdown
[Compare two links at noon](#link-expiry)

[Move the first click through time](#replica-lag)

[Compare waiting with computing](#event-loop-timeline)

[Explore concurrent requests](#request-pool)

[Inspect a payload](#payload-validation)
```

For a practice question, write the prompt as a paragraph. Put the answer in a separate link such as `[The replica still needs to apply the insert.](#check-answer)`. Use plain text for the answer. Readers can reveal it with **Check your answer**.

## Data Structures and Algorithms chapters

`src/content/data-structures-and-algorithms/index.md` is the main outline. Its table of contents is generated from chapter metadata and grouped by section. Only the main outline appears in the article index; each chapter links back to it and to its previous and next chapters.

The ten chapters cover Big O, sorting, and data structures. Edit chapter Markdown after `---`. For a new unfinished chapter, use `"kind": "placeholder"`, then switch to `"kind": "article"` when ready. Placeholder pages show “Content coming later.” without a reading-time estimate.

Chapter metadata uses `"chapter": { "parent": "data-structures-and-algorithms", "order": 1, "section": "Understanding Big O" }`. Orders must be unique within an outline. Use `"kind": "outline"` for a main table-of-contents page and `"kind": "article"` for your completed writing.

## Organizing Markdown files

Group related articles in a topic folder. Use `index.md` for its main outline and subfolders for chapter groups.

```text
src/content/
  data-structures-and-algorithms/
    index.md
    understanding-big-o.md
    sorting/
      insertion-sort.md
      merge-sort.md
      quick-sort.md
    data-structures/
      introduction.md
      python-lists.md
      stacks.md
      queues.md
      linked-lists.md
      trees.md
```

The loader discovers Markdown recursively. File paths organize the workspace; metadata controls URLs (`slug`), chapter order (`chapter.order`), and Contents grouping (`chapter.section`). Moving a file does not change its URL. Keep slugs unique across all folders. Only article files belong under `src/content/`; keep supporting notes elsewhere because every `.md` file here is loaded as an article.

To fill a chapter, edit its body after `---` and change `kind` from `placeholder` to `article`. To add a chapter, copy a nearby chapter file and update its slug, title, description, section, and order. Run `pnpm check` and `pnpm build` afterward.
