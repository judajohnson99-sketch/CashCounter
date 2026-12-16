SWEEPREWARDS PHASE 2B RESEARCH REPORT
=====================================

Research date: 2026-12-16 (all VERIFIED rows carry last_verified_at 2026-12-16).
Method: web search to locate pages, then each official page fetched in this session. Training
knowledge was not used as a source. Facts are paraphrased; notes give page and section.

Status words:
  VERIFIED              read on an official operator page (or regulator page) fetched this session.
  PARTIALLY_VERIFIED    official page fetched, but it confirms only part of the record.
  THIRD_PARTY_REPORTED  only third-party material found; never overrides an official page.
  UNVERIFIED            official page could not be fetched; the gap is listed, nothing filled.
  UNKNOWN               no source found; no row stored (states) or the field is null.

State eligibility: a restriction row exists only where a source names the state. Every other
state is UNKNOWN for that platform. OPERATOR rows come from operator terms. STATE_LAW rows cite a
regulator, statute or official notice.

Seed data: db/seed/platforms/<slug>.json, loaded by `npm run db:seed`.

