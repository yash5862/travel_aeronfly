# Latrix Travel agent rules

This app is AdonisJS 7 + Inertia React, same stack as bill-app. Read `.flow/docs/` before writing framework code.

## Product

- Latrix Travel is a real production flight system, not a showcase.
- Roles, permissions, session auth, and wallet debit follow bill-app.
- Do not copy BBPS, CC Bill, payout, QR, POS, or Payment Bridge into this app.
- Flights first. Hotel, bus, transfer, and insurance wait.

## Rules

- Cursor rules live in `.cursor/rules/`.
- Money, permission, and schema changes follow `.cursor/skills/latrix-travel/guides/safe-change-checklist.md`.
- UI uses bill-app tokens, dashboard shell, grouped left menu, and content card.
- Multi-agent quality gate: `.cursor/rules/agent-quality-gate.mdc`. A product owner compares bill-app and issues commands. A separate QA agent tests the result.
- Amounts are integer paise.
- Tests run with `node ace test` against `tmp/test.sqlite3`.
