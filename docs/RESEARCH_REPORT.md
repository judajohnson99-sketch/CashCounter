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

----------------------------------------------------------------------
2. MODO  (slug: modo)
----------------------------------------------------------------------
Domain check: modo.us is the site named in the Terms and Rules ("www.modo.us"). Its /terms-of-use and
/rules pages redirect to PDFs on the same domain. Both treated as official.

Official pages fetched 2026-12-16:
  - https://modo.us/modo-terms-of-use.pdf (Terms of Use, effective 14 Dec 2026)
  - https://modo.us/promo-rules.pdf (Sweepstakes Official Rules, last updated 7 Dec 2026)
  - modo.us HTML pages are a JavaScript app; /restricted-states, /referrals, /amoe and /welcome/offer
    could not be read without running the app.

Facts confirmed:
  [VERIFIED] Operator: ARB Gaming, LLC d/b/a Modo.us, Delaware LLC, mailing address Scottsdale AZ
             (Rules 1; Terms preamble).
  [VERIFIED] Daily Logon Reward: Sweepstakes Coins (SC), once per day, amount varies and is shown in
             the app; "the daily clock resets daily at midnight ET" (Rules 6.A). Stored as FIXED_DAILY
             00:00 America/New_York.
  [VERIFIED] Mail-in request: 3 SC per request; 12-digit code valid 30 days; signed handwritten card;
             signature must match verified ID; posted from the verified home state (Rules 6.E).
  [VERIFIED] Social media giveaways (Rules 6.C).
  [VERIFIED] Redemption minimums: gift card 20 SC, cash 50 SC, "unless otherwise displayed on the
             Platform"; free SC played through at least once, operator may require up to 30 plays;
             one request per day; up to 30 days processing; Florida cap USD 5,000 per monthly entry
             period (Rules 7, 9).
  [VERIFIED] Expiration: Virtual Coins expire after 60 days without coin gameplay (Dormant); promotional
             credits expire after 60 days of inactivity (Terms 12.11, 13.7, 4.9).
  [VERIFIED] Verification: KYC before redeeming (photo ID, facial scan, proof of address, SSN), plus
             utility bill, source of funds, location services (Rules 8; Terms 14).
  [VERIFIED] Minimum age: 21 for the Sweepstakes (Rules 2); 18 for the Service (Terms 3.1). Seed stores 21
             on the redemption rule.
  [VERIFIED] OPERATOR restrictions: Washington for all services (Terms 3.4) and for the Sweepstakes.
             Sweepstakes excluded while located in AZ, CA, CT, DE, ID, IN, LA, ME, MI, MT, NV, NJ, NY,
             OK, TN, UT, WA, WV (Rules 2): stored as RESTRICTED for SWEEPSTAKES, PROMO_CURRENCY and
             REDEMPTION. Registration and Gold Coin play in those states are not addressed: UNKNOWN.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). TN AG release lists "Modo". Not on the NY AG list.
  [PARTIALLY_VERIFIED] Referral: up to 10 referred users (Rules 6.D); reward amounts are on an app-only
             page that could not be read.

Conflicts between sources:
  - Minimum age differs by document (18 Terms, 21 Sweepstakes). Not a conflict of fact; both stored in notes.
  - Third-party sources disagree on the entity (ARB Gaming LLC vs ARB Interactive). Official documents
    name ARB Gaming, LLC only.

Gaps (UNKNOWN):
  - Daily reward amount and streak schedule; welcome/signup bonus (app-only pages).
  - Referral reward amounts.
  - USD redemption ratio per SC (not stated in the fetched documents).
  - Support/help center URL (no public help center found; support appears to be in-app).
  - Operator affiliate program terms.
  - Third-party press reports a "super gaming app" with prediction markets. Not a shutdown; not stored.

