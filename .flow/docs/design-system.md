## Contents

Read when planning views, pages, components, layouts, or any UI surface. Covers how to discover the project's design system before proposing new UI.

## Recommended Defaults

- This project has no written design-system guidelines. Discover the system by reading existing code before proposing UI.
- List directories first. Do not read every file. Use `ls` / `glob` over `inertia/pages/`, `inertia/components/`, `inertia/layouts/` (and any CSS / token files like `inertia/css/`, `tailwind.config.*`) to enumerate what exists.
- Then read selectively. Pick only files relevant to the current task — the pages being planned, the components those pages will compose, the layout they will sit in. Use the brief + earlier blueprint steps to scope the selection. Skip files that have no bearing on the current change.
- Reuse existing components by file path. Mirror existing conventions for spacing, color tokens, form patterns, navigation. Do not introduce new component libraries or design tokens.
- If a needed component does not exist, surface the gap to the user with the closest existing component and a proposal. Do not invent silently.
