---
name: awesome-design-md
description: Curated library of 134 real-world DESIGN.md system specifications (Retool, Linear, Vercel, Stripe, Anthropic, Palantir, Ramp, Raycast, Supabase, GitHub, Tailwind CSS, Sanity, McKinsey, etc.) with exact colors, typography scales, layout grids, elevation rules, and do/don't guardrails. Use alongside ui-ux-pro-max to anchor interfaces in non-generic, production-grade visual languages.
---
# awesome-design-md

Curated collection of **134 real-world `DESIGN.md` specifications** (`references/<brand>/DESIGN.md`) extracted from production websites and engineering tools, based on `VoltAgent/awesome-design-md`.

## When to Use This Skill

Use `awesome-design-md` whenever you need a concrete, non-generic aesthetic reference before generating CSS or UI components:
1. Run `ui-ux-pro-max` for functional UX patterns, density dials, accessibility, and stack rules.
2. Query `awesome-design-md` to pick 1–2 real design languages matching the product domain (for example: `retool` / `vercel` / `tailwindcss` / `palantir` for cardless hairline technical consoles; `anthropic` / `claude` / `oura` for warm editorial paper; `linear.app` / `raycast` / `resend` / `voltagent` for dark high-craft tooling; `stripe` / `mercury` / `ramp` for fintech precision).
3. Read the chosen `references/<brand>/DESIGN.md` directly and adapt its palette roles, typography hierarchy, hairline spacing, and Do's/Don'ts to the brand's own tokens (never clone third-party brand logos or trademark names).

## Quick CLI Lookup (Windows / Python 3)

```bash
# List all 134 available systems
python .agents/skills/awesome-design-md/scripts/find_design.py --list

# Search across names, descriptions, and DESIGN.md specs
python .agents/skills/awesome-design-md/scripts/find_design.py "hairline dark admin" -n 5

# Inspect a specific system summary + file path
python .agents/skills/awesome-design-md/scripts/find_design.py --brand retool
```

## Recommended Non-Generic Pairings (Cardless & Editorial)

- **Control Planes / Internal Consoles (Sin tarjetas):** `retool`, `vercel`, `tailwindcss`, `palantir`, `planetscale`, `oracle`, `sap`
- **Dark Engineering / Developer Tools:** `linear.app`, `raycast`, `resend`, `voltagent`, `supabase`, `sentry`, `expo`, `warp`
- **Editorial / Corporate Authority:** `anthropic`, `claude`, `mckinsey`, `deloitte`, `sanity`, `wired`, `svelte`
- **Fintech & Commercial Operations:** `ramp`, `mercury`, `stripe`, `coinbase`, `wise`, `squareup`
