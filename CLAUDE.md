# CLAUDE.md - germomics

germomics.com: a podcast and writing site about microbiology and history. The spec is `docs/germomics_build_plan.html`.

## Rules for this repo

- **Podcast feed.** `/feed/podcast/` never changes, and an episode's `guid` never changes once published.
- **Scheduled posts.** Every public read (lists, detail, search, feed, sitemap) goes through `publiclyVisible()`, or a scheduled post leaks.
- **AI drafts.** AI output is drafts only: the AI endpoint never writes the database.
- **About and legal.** The /about bio states only confirmed facts. /privacy and /terms are drafts until a lawyer reviews them.
- **Backup.** `session`, `verification`, `account` and `preview_links` never go into a dump (`BACKUP_EXCLUDE`): restoring them would revive old sign-ins and revoked links.
- **Production.** Never deploy, tag, release or run production DDL from a session, except a table drop Dustin approved on a card with row counts; a merge deploys. Back up and restore D1 only with d1-dump.

## Commands

- `npm run typecheck`, then `npm run lint`, then `npm test`.
