# CLAUDE.md - germomics

germomics.com: a podcast and writing site about microbiology and history. The spec is `docs/germomics_build_plan.html`.

## Rules for this repo

- **Scheduled posts.** Every public read (lists, detail, search, feed, sitemap) goes through `publiclyVisible()`, or a scheduled post leaks.
- **Production.** Deploy, release, tag or change a live database only when Dustin tells you to; otherwise a merge deploys. Back up and restore D1 only with d1-dump.

## Commands

- `npm run typecheck`, then `npm run lint`, then `npm test`.
