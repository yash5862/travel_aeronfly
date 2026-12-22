# Dashboard scroll & overflow (Latrix Travel)

Hard rules for page shells so booking flows, settings forms, and reports do not clip or lose scroll. Same layout contract as bill-app.

## Two scroll modes (pick one)

| Mode | When | Who scrolls |
| --- | --- | --- |
| **Shell scroll** | Short forms, profile, dashboard home | `.dashboard-content` (`overflow-y: auto`) |
| **Inner scroll** | `dash-scroll-page`, `admin-list-page`, `report-page` | A dedicated child pane (`__body`, `__scroll`, table wrap) |

`.dashboard-content:has(.report-page, .dash-scroll-page, .admin-list-page)` sets **`overflow-y: hidden`**. If you add that marker class, you **must** provide a working inner scroller.

## Never do this

```css
/* Parent clips… */
.page-shell { overflow: hidden; min-height: 0; }
/* …then kill the only scroll child */
.page-shell > .page-scroll {
  flex: none;
  min-height: auto;
  overflow: visible; /* content grows, parent clips → no scroll */
}
```

## Inner-scroll checklist

1. Shell chain: `dashboard-main` → `dashboard-content` → page root all use `flex: 1`, `min-height: 0`.
2. Page root: `display: flex; flex-direction: column; overflow: hidden; min-height: 0`.
3. Sticky chrome (breadcrumb, filters, headers): `flex-shrink: 0`.
4. Scroll pane: `flex: 1 1 0; min-height: 0; overflow-y: auto` (optionally `overscroll-behavior: contain`).
5. Form / settings content **inside** the scroll pane: `flex: 0 0 auto; height: auto; min-height: min-content`.
6. Settings grids: `align-items: start` (not stretch).

## Mobile (≤900px)

Many shells flip to `overflow: visible` and let the document/`dashboard-content` scroll. Do not reintroduce `overflow: hidden` on booking or settings pages at that breakpoint without restoring an inner scroller.
