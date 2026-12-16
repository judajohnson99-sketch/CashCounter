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

----------------------------------------------------------------------
1. SPREE  (slug: spree)
----------------------------------------------------------------------
Domain check: spree.com footer and Terms name Play Spree Ltd as owner and operator; the help center
support.spree.com is linked from spree.com. Both treated as official.

Official pages fetched 2026-12-16:
  - https://spree.com/terms-of-service (version 1.9, dated 7 Oct 2026)
  - https://spree.com/sweepstakes-rules (version 1.9, last updated 20 May 2026)
  - https://spree.com/promotions/refer-a-friend
  - Help Center articles (support.spree.com, via the Zendesk help center): How do you get Sweeps Coins;
    Refer a Friend rewards; What do new players get; Why do I need to verify my account

Facts confirmed:
  [VERIFIED] Operator: Play Spree Ltd, Isle of Man, reg. no. 021218V (ToS preamble and footer; Rules 1.1).
             Mail-in address in Rules 3.2.9 names Spree Services Ltd.
  [VERIFIED] Daily login: Spree Coins (SC) based on login streak, up to 2.50 SC a day (Rules 3.2.2;
             Help Center). Gold Coins also given, amount not stated.
  [VERIFIED] Mail-in request: 4 SC per conforming handwritten request; code valid 25 days; postmark
             and return address must match the verified account state (Rules 3.2.9).
  [VERIFIED] Social media competitions and weekly draws with at least 100 recipients (Rules 3.2.3 to 3.2.6).
  [VERIFIED] Redemption: cash minimum 100 SC, gift card minimum 10 SC, prize ratio USD 1 per SC; free SC
             must be played through once; one request per 48 hours; up to 10 days processing; monthly cap
             USD 50,000 at operator discretion; Florida per-spin cap USD 5,000 (Rules 6.1 to 6.12).
  [VERIFIED] Expiration: SC expire after 60 days without SC gameplay (Dormant) (Rules 2.7; ToS 4.9).
  [VERIFIED] Verification: KYC before first redemption; may include photo ID, facial scan, proof of
             address, SSN validation (Rules 5.1, 6.7; Help Center).
  [VERIFIED] Minimum age 18, or higher where state law requires (Rules 2.3; ToS 3.1).
  [VERIFIED] OPERATOR restrictions: 18 Prohibited Territories where no services are offered: CA, CT, DE,
             ID, IN, KY, LA, ME, MD, MI, MT, NV, NJ, NY, OK, TN, WA, WV (ToS notices and 3.4).
             Stored as RESTRICTED for all five checks.
  [VERIFIED] STATE_LAW, Tennessee: SB2136 (Public Chapter 1117, effective 22 May 2026) makes operating
             online sweepstakes games unlawful (TN General Assembly bill page). The TN Attorney General
             release of 29 Dec 2025 lists "Spree Social Casino" among platforms that agreed to comply.
  [PARTIALLY_VERIFIED] Signup bonus: see conflicts.
  [PARTIALLY_VERIFIED] Refer a Friend: 25 SC when the friend buys USD 50+, plus 75 SC at USD 1,000+
             (Rules 3.2.7, referral page, Help Center). Reward depends on the friend's purchases.

Conflicts between sources:
  - Signup bonus: Rules 3.2.1 say up to 3.55 SC over the first three days. Help Center says 2.5 SC, with
    25,000 GC in one article and 200,000 GC in another. Seed stores the Rules figure as amountMax.
  - Referral cap: Rules say 100 friends per 12 months; referral page says no cap; an older Help Center
    article describes a different offer (2.5 SC per friend, up to 10 friends).
  - Currency name: Rules say "Spree Coins"; Help Center says "Sweeps Coins". Same currency (SC).
  - Third-party reviews disagree on the cash minimum (75 vs 100). The official Rules say 100.
  - Third-party report (sweepsy.com) says Spree removed Georgia and Alabama from its excluded list. The
    current ToS list does not include GA or AL, which is consistent. Not used as a source.

Gaps (UNKNOWN):
  - Daily reset time and type (fixed or rolling): not documented on any official page. resetType UNKNOWN.
  - Exact streak schedule of daily SC amounts and Gold Coin amounts.
  - Referee (new player) reward from a referral: not stated.
  - Operator affiliate program: no official affiliate terms found.
  - Any state not listed above: UNKNOWN (no row). Florida has a redemption cap, not a restriction.

