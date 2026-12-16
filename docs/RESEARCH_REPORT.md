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
0. STATE LAWS USED FOR STATE_LAW ROWS (shared by all platforms)
----------------------------------------------------------------------
A STATE_LAW row is stored only where an official statute or regulator page was fetched this session.
Each verified statute prohibits online sweepstakes games / dual-currency casino-style games in general,
so it is applied to every platform for the SWEEPSTAKES, PROMO_CURRENCY and REDEMPTION checks.
REGISTRATION and ENTERTAINMENT (free Gold Coin play) are not covered by these statutes and stay UNKNOWN
unless an operator source restricts them.

  [VERIFIED] Tennessee: SB2136, Public Chapter 1117, effective 22 May 2026. Makes operating, conducting
             or commercially promoting online sweepstakes games (including dual/multi-currency systems)
             unlawful. Source: TN General Assembly bill page (caption "As enacted", summary, amendment 1).
             Also: TN Attorney General release of 29 Dec 2025 naming platforms that received
             cease-and-desist letters and agreed to comply (added to the rows of named platforms).
  [VERIFIED] New York: S5935A, chapter 605 of 2025, signed 5 Dec 2025, "shall take effect immediately".
             New section 912 of the Racing, Pari-Mutuel Wagering and Breeding Law defines online
             sweepstakes games by a dual-currency system and makes operating or promoting them unlawful.
             Source: nysenate.gov bill page. Also: NY Attorney General release of 6 Jun 2025 naming 26
             platforms that agreed to stop selling sweepstakes coins in NY (added for named platforms).
  [VERIFIED] Connecticut: Public Act 25-112 (SB 1235), section 14 amending CGS 42-301, effective 1 Oct
             2025. No person may conduct or promote a sweepstakes that allows or facilitates participation
             in real or simulated online casino gaming unless licensed. Source: cga.ct.gov Public Act PDF.
  [VERIFIED] Maine: Public Law 2026 chapter 645 (LD 2007), approved 6 Apr 2026, new 8 MRSA 1351-1352:
             operating or promoting an online sweepstakes game with a dual-currency system is a civil
             violation (fines USD 10,000 to 100,000). Effective date is not stated in the fetched text;
             effectiveFrom left empty. Source: legislature.maine.gov chapter PDF.
  [VERIFIED] Oklahoma: SB 1589, vetoed 7 May 2026, veto overridden 14 May 2026, effective 1 Nov 2026.
             Amends 21 O.S. 941 so online casino games played for any representative of value, including
             dual-currency systems, are a felony. Source: oklegislature.gov enrolled bill PDF and status page.

  Not verified (official page could not be fetched or read; no STATE_LAW rows created):
  - California AB 831: leginfo.legislature.ca.gov returned 403 to every request.
  - New Jersey A5447: njleg pages returned 404 or an empty JavaScript shell.
  - Montana SB 555: bills.legmt.gov is a JavaScript shell; archive URL returned 404.
  - Indiana HB 1052: iga.in.gov is a JavaScript shell.
  - Louisiana HB 883: bill page not located; HB 53 (Act 48, effective 1 Aug 2026) was fetched but makes
    gambling crimes racketeering predicates and is not itself a sweepstakes ban, so it is not used.
  - Delaware, Illinois, Nevada regulator notices: DE and IL gaming sites did not resolve from this
    environment; no Nevada notice on sweepstakes casinos was found on gaming.nv.gov.
  Third-party trackers report bans in several of these states. They are not used for STATE_LAW rows.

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
  [VERIFIED] STATE_LAW, NY, CT, ME, OK: statutes in section 0 (Spree is not on the NY AG list).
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

