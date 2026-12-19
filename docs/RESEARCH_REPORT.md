SWEEPREWARDS PHASE 2B RESEARCH REPORT
=====================================

Research date: 2026-12-16 (Phase 2B rows carry last_verified_at 2026-12-16 or later; Phase 2C rows, sections
12-13, carry 2026-12-18; Phase 2D rows, sections 15-18, and Phase 2E rows, sections 20-25, carry 2026-12-19).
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

----------------------------------------------------------------------
3. ZULA CASINO  (slug: zula-casino)
----------------------------------------------------------------------
Domain check: zulacasino.com footer names SCPS LLC as operator of the sweepstakes promotions and links
the support portal support.zulacasino.com. The Terms (served from zulacasino.com) name SCPS LLC as
operator of the website. Treated as official.

Fetch method: zulacasino.com returns HTTP 403 to plain HTTP clients. Its pages were read by rendering
them in a headless browser. On 2026-12-17, with the user's approval, the Terms and Sweepstakes Rules
PDFs were downloaded the same way (an earlier attempt had been blocked by this session's permission
controls). The support portal (Zoho Desk) does not block plain clients.

Official pages fetched (2026-12-16, plus the two PDFs on 2026-12-17):
  - https://www.zulacasino.com/terms-and-conditions: Terms & Conditions v2.4, published 31 Jul 2026
  - https://www.zulacasino.com/api/Document/ContentPage/sweeps-rules.pdf: Sweepstakes Rules v2.7,
    published 27 Oct 2026 (the /sweepstakes-rules page itself is a 404)
  - https://www.zulacasino.com/about-us, promotions pages (daily login bonus, sign-up)
  - Support articles: CA players update; TN players update; minimum age; why verify

Facts confirmed:
  [VERIFIED] Operator: SCPS LLC, 1201 North Market Street, Suite 111, Wilmington, DE 19801 (Terms).
  [VERIFIED] Daily bonus: GC plus SC once per day; the SC part is given only when the SC balance is below
             an operator-set threshold (Rules 3.2.2; promotion page). Amount and reset not stated, so
             availability is ACCOUNT_DEPENDENT.
  [VERIFIED] Sign-up package: up to 120,000 GC and 10 SC, split across registration (2 SC), phone
             verification (3), email consent (2), SMS consent (2), daily login (1) (promotion page;
             Rules 3.2.5-3.2.7).
  [VERIFIED] Mail-in request: 5 SC per valid handwritten request with a one-time Mail Code; KYC before
             the reward can be redeemed (Rules 3.2.4).
  [VERIFIED] Redemption: minimum 50 SC (worded "a minimum of 50 Sweeps Coins per day"); 100 SC = US$100
             prize value; maximum 9,550 SC per day; Florida 4,900 SC per single play; 50,000 SC single-play
             cap in 48 hours elsewhere (Rules 4.4, 4.15, 5.3, 5.13, 5.14). Gift cards not mentioned.
  [VERIFIED] Playthrough: once by default; operator may impose more on bonus SC, including daily, phone
             and referral bonuses; "WAR" plays do not count (Rules 4.5-4.7, 4.13).
  [VERIFIED] Verification: details must match the account; documents may be requested at registration or
             before redemption; extra checks above US$2,000; 30 days to supply (Rules 5.4 and following).
  [VERIFIED] Minimum age 18 or the local age of majority, whichever is later (Rules 1.1.11; Terms 2.1.3).
  [VERIFIED] OPERATOR, Excluded Territory, all access: WA, ID, CA, NY, MI (Terms 1.1.6, 2.2). Michigan was
             added 10 Jan 2024; California and New York were added 24 Jun 2026 (change log).
  [VERIFIED] OPERATOR, outside the Sweepstakes Permitted Territory (no SC play or redemption): DE, NV,
             LA, OK, IL, TN, CT, IN, ME, NJ, MT (Rules 1.1.8, 5.12). Gold Coin play stored as AVAILABLE for
             these, as they are not in the Terms' Excluded Territory.
  [VERIFIED] Exit dates: SC play ended in CA on 22 Dec 2025 and in TN on 22 Jan 2026, 10:00 a.m. ET
             (support articles), kept as effectiveFrom on those rows.
  [PARTIALLY_VERIFIED] Friend referral: SC for inviting friends who accept, play and deposit; amount
             depends on the friend's actions; invites limited per 24 hours (Rules 3.2.8, 4.5.5). Amounts
             not stated.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Zula is named in both the TN AG and NY AG lists.

Corrections made on 2026-12-17 after reading the Terms:
  - California ENTERTAINMENT changed from AVAILABLE to RESTRICTED, and a California REGISTRATION row was
    added. The Dec 2025 support article said Gold Coin play would continue; the Terms since 24 Jun 2026
    exclude California completely. The later official document is used.
  - Legal entity raised from PARTIALLY_VERIFIED to VERIFIED.

Conflicts between sources:
  - California Gold Coin play: support article (Dec 2025) vs Terms change log (Jun 2026). The Terms win.
  - Redemption minimum wording "a minimum of 50 Sweeps Coins per day" can be read as a per-day limit;
    stored as a 50 SC minimum with the exact wording in additional_conditions.

Gaps (UNKNOWN):
  - Daily SC amount and reset time.
  - Gift card minimum; referral reward amounts.
  - Sweeps Coin expiration: the 2023 change log mentions inactivity forfeiture, but the current Terms and
    Rules state no inactivity period. Left empty.
  - Operator affiliate program: footer has "Become an Affiliate"; terms not read.

----------------------------------------------------------------------
4. MCLUCK  (slug: mcluck)
----------------------------------------------------------------------
Domain check: mcluck.com serves the Terms of Service, which govern www.mcluck.com and name B-Two
Operations Limited as the Company and Sponsor. support.mcluck.com is linked from the site footer.
Treated as official.

Fetch method: mcluck.com and support.mcluck.com return HTTP 403 to plain HTTP clients. On 2026-12-17,
with the user's approval, they were rendered in a headless browser (an earlier attempt had been blocked
by this session's permission controls).

Official pages fetched 2026-12-17:
  - https://www.mcluck.com/terms-of-service: Terms of Service v2.7, dated 4 Nov 2026
  - https://www.mcluck.com/ (homepage), /promotions, /additional-restricted-states
  - Help Center articles: minimum age; Is McLuck available in my location? (Nov 2026); How do I verify my
    account?; How do I get free Gold Coins?; How does the Refer a Friend program work?; welcome reward
  - Not found: a public sweepstakes rules page (/sweepstakes-rules shows "Page not found"). Third-party
    guides say the rules appear only after login; no login was attempted.

Facts confirmed:
  [VERIFIED] Operator and sponsor: B-Two Operations Limited, Isle of Man, reg. 021483V, 34 Hope Street,
             Douglas (Terms opening paragraph).
  [VERIFIED] Minimum age 21 or the local age of majority if higher (Terms 3.1; Help Center).
  [VERIFIED] OPERATOR, Prohibited Territories, no service at all: CT, DE, ID, IN, KY, LA, ME, MD, MI, MT,
             NV, NJ, NY, OK, TN, WA, WV (Terms notice and 3.4; Help Center location article).
  [VERIFIED] OPERATOR, California: Sweepstakes Coin play not available (Help Center). Gold Coin play
             stored as AVAILABLE since the Terms do not exclude California. Start date not stated.
  [VERIFIED] Daily Rewards: log in every 24 hours to claim free rewards (Help Center); reset type
             UNKNOWN, amount not stated.
  [VERIFIED] Expiration: Virtual Coins expire when the account is Dormant, i.e. no game play with
             Virtual Coins for 60 consecutive days (Terms 4.9, 6.12).
  [VERIFIED] Verification before any prize redemption: photo ID, proof of address and a selfie; review
             within 48 hours (Help Center).
  [PARTIALLY_VERIFIED] Refer a Friend: friend registers with the link and makes qualifying purchases;
             both accounts verified; amounts vary by promotion (Help Center). Separate RAF terms not found.
  [VERIFIED] Named by the TN AG (29 Dec 2025) and the NY AG (6 Jun 2025). STATE_LAW: TN, NY, CT, ME, OK.
  [THIRD_PARTY_REPORTED] Redemption minimums 10 SC (gift card) and 75 SC (cash), 1x playthrough
             (thespike.gg and sportsgrid.com agree). The redemption row is PARTIALLY_VERIFIED overall:
             age, expiration and verification are official; minimums and playthrough are third-party.
  [THIRD_PARTY_REPORTED] Daily login bonus includes SC; amounts differ across third parties.

FLAG (possible change of model):
  - The current Terms never mention Sweepstakes Coins, sweepstakes or redemption, and refer only to
    "Virtual Coins". The homepage, promotions page and Help Center still describe free Sweepstakes Coins
    and prize redemption. This could mean the sweepstakes terms moved behind login or that the model is
    changing. Recorded in operational_notice.

Not stored as state rows:
  - /additional-restricted-states lists states where individual game suppliers' games are unavailable
    (e.g. Evolution: AZ, MS, PA, RI, WY, AL, IL, OH, UT, FL). This restricts single games, not the
    platform, so no rows were created.

Conflicts between sources:
  - Third-party restricted-state lists (10 to 18 states) differ from the official 17; the official list
    is used.
  - Operator: one review said B2Services OÜ; the Terms say B-Two Operations Limited.
  - Third-party age 18 (sportsgrid.com) vs official 21.

Gaps (UNKNOWN):
  - Sweepstakes rules: SC daily amount, signup bonus, mail-in request, redemption minimums and
    playthrough from an official source, coin to US$ ratio.
  - Referral reward amounts. Operator affiliate program.

----------------------------------------------------------------------
5. CIDER CASINO  (slug: cider-casino)
----------------------------------------------------------------------
Domain check: cidercasino.com footer names Mystic Mirror Studio Limited as owner and operator; its Terms
and Sweeps Rules are served from the same domain. www.cider.casino is a parked domain (not the operator).

Official pages fetched 2026-12-16:
  - https://cidercasino.com/ (footer)
  - https://cidercasino.com/tos.html (Terms of Services, version 7.3, updated 10 Nov 2026)
  - https://cidercasino.com/sr.html (Sweeps Rules, version 13.8, last updated 1 Dec 2026)
  - https://cidercasino.com/help/ (FAQ)

Facts confirmed:
  [VERIFIED] Operator: Mystic Mirror Studio Limited, Hong Kong (Terms preamble, footer). Sweeps Rules
             name Aevorix Play Inc (Denver, CO) as sole sponsor/promoter; Terms and footer call it the
             US payment agent.
  [VERIFIED] Daily Bonus: once per day, "the daily clock resets at UTC-0"; amount shown in account; only
             after account verification (Rules 6). Stored as FIXED_DAILY 00:00 UTC.
  [VERIFIED] Mail-in request: 2 SC per request; 12-digit code valid 30 days (Rules 6).
  [VERIFIED] Redemption: minimum US$100 = 100 eligible SC; US$1 per SC prize ratio; free SC played at least
             once, up to 20 plays at sponsor discretion; one request per day; up to 30 days; daily cap
             US$10,000 at sponsor discretion (Rules 7, 9).
  [VERIFIED] Expiration: SC expire 90 days after last login; GC expire after 12 months with no login
             (Rules 6; Terms 4.8, 6.11).
  [VERIFIED] Verification: KYC with photo ID, facial scan, proof of address (90 days), SSN (Rules 8; FAQ).
  [VERIFIED] Minimum age 18 or age of majority (Rules 2; Terms 3.1; FAQ).
  [VERIFIED] OPERATOR restrictions (all services): CA, CT, DE, ID, IN, IA, KY, LA, ME, MI, MT, NV, NJ, NY,
             OK, TN, UT, WA (Terms definitions and 3.4; Rules 2).
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Cider is not named in the TN or NY AG lists.

Conflicts between sources:
  - Sponsor: Rules name Aevorix Play Inc as sole sponsor; Terms call Mystic Mirror Studio Limited "Sponsor".
    Both stored in legal_entity text.
  - Rules 9 set a US$5,000 per-period cap "in New York", while New York is a Restricted Territory.
    Recorded as written.
  - Third-party reviews mention a third currency ("Splash Coins"); not on the official pages read.

Gaps (UNKNOWN):
  - Daily bonus amount; signup/welcome bonus amount (FAQ mentions a welcome bonus without numbers).
  - Gift card minimum (rules state one cash/prize minimum only).
  - Referral program: none found on official pages. Operator affiliate program: none found.

----------------------------------------------------------------------
6. CHUMBA CASINO  (slug: chumba-casino)
----------------------------------------------------------------------
Domain check: chumbacasino.com/terms-and-conditions and /sweeps-rules link to PDFs on VGW's content
server (edge.sitecorecloud.io/vgwholdings...). The Terms name VGW Malta Limited as owner and operator.
Treated as official.

Official pages fetched 2026-12-16:
  - Terms and Conditions v29.0, last updated 1 Dec 2026 (PDF)
  - Sweeps Rules v28.0, last updated 1 Dec 2026 (PDF)
  - help.chumbacasino.com was not read (not needed for the fields below; see gaps).

Facts confirmed:
  [VERIFIED] Operator: VGW Malta Limited; sweepstakes sponsor VGW Games Limited (Malta, C76814).
  [VERIFIED] Daily Bonus: offered "at our election" to enabled participants, once per day; "the daily
             clock resets every 24 hours" (Rules 3). Amount not stated.
  [VERIFIED] Free entry request (online, handwritten card photographed in the app): 5 SC (Rules 3).
  [VERIFIED] Redemption: minimum US$100 = 100 SC for any prize; US$1 per SC prize ratio; played once,
             up to 20 plays at sponsor discretion; Florida US$5,000 per spin; US$10,000/day cap
             (Rules 4.4, 4.6, 6.5, 6.7, 6.8).
  [VERIFIED] Expiration: SC valid 60 days from last login (Rules 3.7).
  [VERIFIED] Minimum age 21 or age of majority if higher (Rules 1.1; Terms 3.1).
  [VERIFIED] OPERATOR, all play excluded: WA, MI, MT, CT, NV, DE (Terms "Excluded Territory").
  [VERIFIED] OPERATOR, Promotional Play excluded: CA, ID, IN, LA, ME, MS, NJ, NY, OK, TN, UT, WV
             (Terms notice and 3.1(b)(ii); Rules 1.1). For these 12 states Standard Play (Gold Coins) is
             stored as AVAILABLE because the Terms restrict it only in the Excluded Territories.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Named in both the TN AG and NY AG lists.

Conflicts between sources:
  - Daily reset: "every 24 hours" does not say fixed time or rolling from claim. Stored as UNKNOWN rather
    than guessing.
  - Third-party news gives differing counts of VGW state exits; the official lists above are used.
  - Third-party news reports VGW's LuckyLand Slots brand closed in 2026 and says Chumba is unaffected.

Gaps (UNKNOWN):
  - Daily bonus amount; signup bonus amount.
  - Referral program: not found in the Terms or Rules. Operator affiliate program: not found.
  - Help-center articles on verification documents were not read; verification is stored as the
    Rules describe it.


----------------------------------------------------------------------
7. LUCKYLAND CASINO  (slug: luckyland-casino)
----------------------------------------------------------------------
Domain check: luckylandcasino.com/legal/terms and /legal/sweeps-rules link to PDFs on VGW's content
server (edge.sitecorecloud.io/vgwholdings...), the same server Chumba's legal pages use. The Terms name
Beells Ltd as owner and operator of "LuckyLand Casino". luckylandslots.com redirected to
luckylandcasino.com when fetched. Treated as official.

Official pages fetched 2026-12-16:
  - Terms and Conditions v12.0, last updated 1 Dec 2026 (PDF)
  - Sweeps Rules v8.0, last updated 1 Dec 2026 (PDF)
  - luckylandcasino.com homepage and legal pages (link discovery only)

Facts confirmed:
  [VERIFIED] Operator: Beells Ltd (Beells Limited, Malta, reg. C109472) owns and operates the platform and
             processes payments; sweepstakes sponsored by VGW Games Limited (Terms, definitions and
             ownership paragraph).
  [VERIFIED] Daily Bonus: offered at the sponsor's election to enabled participants, collected via
             "Collect" once per day; "the daily clock resets every 24 hours" (Rules 3). Amount not stated.
  [VERIFIED] Free entry request (online, handwritten card photographed in the app): 5 SC (Rules 3).
  [VERIFIED] Redemption: minimum US$50 = 50 eligible SC for any prize (Rules 6.5; Terms "redemption
             threshold of SC50"); US$1 per SC prize ratio; played once, up to 20 plays at sponsor
             discretion; Florida US$5,000 per prize; sponsor may cap redemptions at US$10,000/day.
  [VERIFIED] Expiration: SC valid 60 days from last login (Rules 3; Terms).
  [VERIFIED] Minimum age 21 for Promotional Play (Rules 1.1).
  [VERIFIED] OPERATOR, all play excluded: WA, MI, MT, CT, NV, DE (Terms "Excluded Territory").
  [VERIFIED] OPERATOR, Promotional Play excluded: CA, ID, IN, LA, ME, MS, NJ, NY, OK, TN, UT, WV
             (Terms 3.1(b); Rules 1.1 Permitted Territories). Standard Play stored as AVAILABLE for these
             12 states because the Terms restrict it only in the Excluded Territories.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). "Luckyland" is named in both the TN AG and NY AG
             lists.

FLAG (rebrand / brand closure):
  - The sister brand LuckyLand Slots no longer has its own site: luckylandslots.com redirects to
    luckylandcasino.com (observed this session). Third-party news reports VGW closed LuckyLand Slots in
    2026 (Gold Coin sales, gameplay and then redemptions ended Aug-Sept) and says LuckyLand Casino
    continues. The closure dates are THIRD_PARTY_REPORTED and were not stored as facts; only the
    observed redirect is in operational_notice. Users with old LuckyLand Slots records should be told
    the brand is closed only once an official notice is found.

Conflicts between sources:
  - Daily reset: "every 24 hours" does not say fixed time or rolling from claim. Stored as UNKNOWN.
  - The TN and NY AG lists say "Luckyland" without saying Slots or Casino. The STATE_LAW rows do not
    depend on the name match (the statutes apply to every sweepstakes casino), so this changes nothing
    in the data.

Gaps (UNKNOWN):
  - Daily bonus amount; signup bonus amount.
  - Referral program: not found in the Terms or Rules. Operator affiliate program: not found.
  - Help-center articles (verification documents, redemption timing) were not read.
  - Official notice of the LuckyLand Slots closure was not found.

----------------------------------------------------------------------
8. HIGH 5 CASINO  (slug: high-5-casino)
----------------------------------------------------------------------
Domain check: high5casino.com serves the Terms of Use and Sweepstakes Rules, both of which name High 5
Entertainment, LLC as the company and sole sponsor, and give https://high5casino.com as the platform URL.
Treated as official.

Official pages fetched 2026-12-16 (plain HTTP, server-rendered):
  - /terms-of-use: Terms of Use v47.0, dated 29 Oct 2026
  - /sweepstakes-rules: Sweepstakes Official Rules v45.0, dated 29 Oct 2026
  - /helpcenter/ pages: how to get free Sweeps Coins, how to redeem, playthrough, verification,
    legal states (page title says "Updated December 2026")

Facts confirmed:
  [VERIFIED] Operator and sponsor: High 5 Entertainment, LLC, P.O. Box, Mahwah, New Jersey (Rules 1.1;
             Terms opening paragraph).
  [VERIFIED] Daily bonus: a set number of free Sweeps Coins on the first login each day (Rules 6.2.1;
             Help Center calls it "Daily Harvest"). Amount and day boundary not stated.
  [VERIFIED] Mail-in request: 3 SC per valid handwritten Request Card; needs an in-account Mail-In Code
             that expires 60 days after display (Rules 6.2.4.9, 6.2.4.10).
  [VERIFIED] Redemption: minimum 50 eligible SC for a non-cash prize, 100 for a cash prize; 1 SC = US$1
             for redemption only; one request per 48 hours; up to 10 days processing; Florida US$5,000
             per entry period; sponsor may cap at US$10,000/day and US$100,000/month; fees may apply
             (Rules 8.2, 8.4, 8.7-8.10).
  [VERIFIED] Playthrough: free SC must be played at least once; sponsor may require more (Rules 7.7).
  [VERIFIED] Expiration: Virtual Coins expire when the account is Dormant (no login for 60 consecutive
             days) (Terms 4.9, 6.10).
  [VERIFIED] Verification: KYC may be required before any redemption; ID documents listed (driver's
             licence or state ID, passports not accepted; utility bill; source of funds; payment
             method) (Rules 9.2; Terms 8.2; Help Center verification guide).
  [VERIFIED] Minimum age 21 (Terms 3.1.1; Rules 2.1).
  [VERIFIED] OPERATOR, all play restricted (Sweepstakes and Classic platforms): CT, LA, MI, WA (Terms
             3.1.4).
  [VERIFIED] OPERATOR, sweepstakes restricted, Classic (Game Coin) play not excluded: AZ, CA, DE, ID, IN,
             IA, KY, ME, MD, MT, NV, NJ, NY, PA, RI, TN, WV (Terms 3.1.4; Rules 2.1). ENTERTAINMENT is
             stored as AVAILABLE for these 17, per the Terms.
  [VERIFIED] OPERATOR, Oklahoma exit: all 5 checks RESTRICTED (special notice, see flag).
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Named in both the TN AG and NY AG lists.
  [PARTIALLY_VERIFIED] Refer A Friend: up to 20 friends per calendar month; friend must be new, register,
             verify and spend at least US$10 within 30 days (Terms 7.6). Reward amounts are on an
             in-site page that was not read.

FLAG (exiting a state):
  - Oklahoma: no new registrations or purchases from 15 Oct 2026; existing players could play and
    redeem until 29 Oct 2026; from 29 Oct 2026 no access while located in Oklahoma (special notice at
    the top of both the Terms and the Rules). Stored in operational_notice and as OPERATOR rows. The
    notice gives dates only, no time or zone, so no effectiveFrom time was invented; both dates are
    already past.

Conflicts between sources:
  - Help Center state page lists 20 states where players "are not permitted to use the platform"; it
    omits Oklahoma and Washington, and says nothing about the Classic platform. The Terms list 22
    sweepstakes-restricted states plus a separate Classic list (CT, LA, MI, WA). The Terms are used; the
    Help Center wording is noted on the ENTERTAINMENT rows.
  - Help Center playthrough page uses a 3x example; the Rules state a minimum of one play with sponsor
    discretion to require more. Stored as 1x with that note.
  - Help Center says High 5 operates in "31 states" plus DC, PR and USVI; not used for rows.

Gaps (UNKNOWN):
  - Daily bonus amount and reset time or zone (stored as resetType UNKNOWN).
  - Signup bonus amount (the homepage banner advertises spins; not an SC amount; not stored).
  - Refer A Friend reward amounts. Operator affiliate program: not found.

----------------------------------------------------------------------
9. REALPRIZE  (slug: realprize)
----------------------------------------------------------------------
Domain check: realprize.com (www redirects there) serves the Terms of Use, which name Realplay Tech Inc.
and say card statements show "Realplay Tech Inc. DBA Realprize.com". The site's own page config maps the
US "Sweepstakes Rules" link to /pages/ppr (Promotional Play Rules). Treated as official.

Official pages fetched 2026-12-16 (plain HTTP):
  - /pages/terms-of-use-service-agreement: Terms of Use v2.5, last updated 28 Jul 2026
  - /pages/ppr: Promotional Play Rules v3.3, last updated 9 Dec 2026
  - /pages/promotion-terms: Refer A Friend Promotion Terms v1.1, effective 15 May 2025
  - help.realprize.com: 403 to plain HTTP; rendered in a headless browser on 2026-12-17 with the
    user's approval. Searches for daily bonus, redeem and coin value returned nothing relevant.
  - Not used: /pages/sweepstakes-rules-germany (the site config maps it to Germany, not the US).

Facts confirmed:
  [VERIFIED] Entity: Realplay Tech Inc. (Delaware corporation) with Related Entities Realplay Ltd.,
             Realplay (EU) Limited and Clearline Innovations Ltd.; Realplay Tech Inc. and its Related
             Entities are the sole sponsor (Terms opening paragraph; Rules 1.1).
  [VERIFIED] Daily Bonus: claim by logging in, once per 24-hour period; amount shown on the site
             (Rules 7.1.2). Reset stored as UNKNOWN.
  [VERIFIED] Registration bonus: free Sweep Coins for registering and logging in within 3 days; amount
             not stated (Rules 7.1.1).
  [VERIFIED] Other free SC routes named in the Rules, not stored as separate rows: Daily Missions,
             Reward Calendar, tournaments, other promotions (Rules 7.1.3-7.1.11).
  [VERIFIED] Mail-in (AMOE): 1 Sweep Coin per valid request, credited up to 20 days after receipt;
             amount may change (Rules 7.2.4, 7.2.5).
  [VERIFIED] Redemption: minimum US$100 cash, US$45 gift card; daily cap US$10,000; Florida US$5,000 per
             spin; payment may be in instalments (Rules notice, 9.1.1-9.1.4, 9.2.8).
  [VERIFIED] Playthrough: at least once; sponsor may require more (Rules 9.1.2).
  [VERIFIED] Expiration: Virtual Coins expire when the account is Dormant, i.e. no game play with
             Virtual Coins for 60 consecutive days (Terms 6.13; Rules 8.9).
  [VERIFIED] Verification: checks may be run before redemption; ID, utility bill, source of funds
             (Terms 8.3; Rules 9.2.5, 14).
  [VERIFIED] Minimum age 18 or the local age of majority if higher (Terms 3.1).
  [VERIFIED] OPERATOR, all play restricted: CT, ID, MI, MT, NV, NY, WA (Terms 3.4).
  [VERIFIED] OPERATOR, promotional play excluded: CA, DE, LA, NJ, IN, ME, OK, TN (Rules "Excluded
             States"). Gold Coin play stored as AVAILABLE for these 8 since the Terms do not restrict it.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Named in both the TN AG and NY AG lists.
  [VERIFIED] Refer A Friend: referrer gets 100,000 GC + 20 SC when the friend buys at least US$15 of
             Gold Coins within 30 days, plus 100,000 GC + 50 SC at US$500; max 200,000 GC + 70 SC per
             friend; no cap on friends; private sharing only (RAF Terms 12-17). The friend gets nothing
             under this promotion. Requires the friend to purchase; the app must label it sponsored.

Conflicts between sources:
  - Redemption minimums are stated in US dollars and no Sweep Coin to dollar ratio is stated in the
    Rules or Terms. min_cash_redemption, min_gift_card_redemption and usd_value_per_unit are left
    null; the dollar minimums are in additional_conditions. Third-party sites commonly say 1 SC = US$1;
    not used.
  - The site's client config also lists blocked states (CT, ID, MI, MT, NV, WA, and NY from
    2025-03-27T04:00Z). This matches the Terms list and is not stored separately.
  - Age: 18 here, while most other platforms in this set require 21.

Gaps (UNKNOWN):
  - Daily bonus amount and whether the 24-hour period is fixed or rolling.
  - Registration bonus amount.
  - Sweep Coin to US$ ratio.
  - Help Center has no articles on bonuses or redemption. Operator affiliate program: not found.

----------------------------------------------------------------------
10. WOW VEGAS  (slug: wow-vegas)
----------------------------------------------------------------------
Domain check: www.wowvegas.com serves the Terms of Use, which govern the WOW Vegas brand and name WRC
Promotions Limited as operator. Treated as official.

Fetch method: the site is client-rendered and loads legal text from cms4.wowvegas.com, which returns
HTTP 403 to plain clients. On 2026-12-17, with the user's approval, the pages were rendered in a
headless browser. The SC Game Rules page redirects to login; no login was attempted.

Official material fetched:
  - /terms-and-conditions: Terms of Use v11.0, published 4 Dec 2026 (2026-12-17)
  - /heroes-rules: WOW Heroes Rules (2026-12-17)
  - Homepage and JavaScript bundles (registration form text, WOW Heroes text) (2026-12-16)
  - NOT readable: /sc-game-rules (login required); help.wowvegas.com and support.wowvegas.com (403)

Facts confirmed:
  [VERIFIED] Operator: WRC Promotions Limited (Isle of Man, reg. 023230V), Sovereign House, 4 Christian
             Road, Douglas, from 4 Dec 2026 18:00 UTC. Previous operator: MW Services Limited (Terms
             handover notice and opening paragraph).
  [VERIFIED] OPERATOR, all checks RESTRICTED: Idaho, Nevada, Tennessee, Washington ("not available to
             anyone resident in, or physically located in") (Terms 3.4). WA, NV, ID also on the
             registration form.
  [VERIFIED] Minimum age 18 or the local age of majority if higher (Terms 3.1).
  [VERIFIED] Expiration: Virtual Coins expire when the account is Dormant, i.e. no game play with
             Virtual Coins for 60 consecutive days (Terms 4.9, 6.11).
  [VERIFIED] Verification: photo ID, utility bill, source-of-funds documents may be required (Terms 8).
  [VERIFIED] Account models: each account is assigned to the WOW Vegas model (WOW Coins + Sweepstakes
             Coins under the SC Game Rules) or the WOW Heroes model; no cross-model balances (Terms 5.2-5.4).
             WOW Heroes is for verified residents of CA, CT, IL, IN, IA, LA, ME, MD, MI, MT, NJ, NY, OK,
             21+, with "Secret Coins" (Heroes Rules 1.2, 5).
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Named in the TN AG list.
  [THIRD_PARTY_REPORTED] Playthrough 1x (next.io and The Spike agree).

FLAG (operator change and new model):
  - New operator on 4 Dec 2026; users must accept new Terms. Transferred balances are honoured, per the
    handover notice.
  - WOW Heroes replaces the WOW Vegas model for residents of 13 states. The Terms do not state that
    Sweepstakes Coins are unavailable in those states, so no state rows were created from it; it is in
    operational_notice. WOW Heroes (card games, Secret Coins) is not stored as a reward or redemption
    rule: it is a separate product under separate rules.

Conflicts between sources:
  - Redemption minimums: next.io says 100 SC cash / 25 SC gift card; The Spike says 50 / 20 SC. Both
    left empty. (The WOW Heroes Rules use 50 / 20 for Secret Coins, a different currency.)
  - Restricted states: The Spike lists 10; the Terms list 4 (ID, NV, TN, WA). The Terms are used.
  - Daily bonus: third-party reports differ (fixed bonus vs wheel). No reward row stored.

Gaps (UNKNOWN):
  - SC Game Rules content (login required): all reward amounts, daily reset, mail-in amount, redemption
    minimums, coin to US$ ratio, SC-specific state exclusions, referral terms.
  - Affiliate program.


======================================================================
11. LIST OF ALL UNKNOWN ITEMS
======================================================================
Generated from db/seed/platforms/*.json on 2026-12-19. Each item displays as "Not confirmed" in the
app. A null field, a missing row, resetType UNKNOWN, or a status other than VERIFIED counts here.
Jurisdictions = 50 states + DC.

ACE.com (ace)
  - official rules URL
  - mail-in amount (no row)
  - daily-reward-wheel: amount
  - daily-reward-wheel: status ACCOUNT_DEPENDENT
  - welcome-sc: status PARTIALLY_VERIFIED
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - playthrough
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referee reward
  - state eligibility: 31 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Baba Casino (baba-casino)
  - coin-vault-daily: amount
  - coin-vault-daily: reset time (resetType UNKNOWN)
  - coin-vault-daily: status ACCOUNT_DEPENDENT
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 28 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Chumba Casino (chumba-casino)
  - signup bonus (no row)
  - daily-bonus: amount
  - daily-bonus: reset time (resetType UNKNOWN)
  - giveaways: amount
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CA, ID, IN, LA, ME, MS, NJ, NY, OK, TN, UT, WV
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Cider Casino (cider-casino)
  - signup bonus (no row)
  - daily-bonus: amount
  - giveaways: amount
  - min gift card redemption
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Fortune Wins (fortune-wins)
  - daily-fc: reset time (resetType UNKNOWN)
  - daily-fc: status ACCOUNT_DEPENDENT
  - daily-gc: reset time (resetType UNKNOWN)
  - min gift card redemption
  - state eligibility: 35 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CT, DE, IL, IN, LA, ME, MT, NJ, NV, OK, TN
  - affiliate program: found (footer links PriorityPlay, see docs/AFFILIATE_PROGRAMS.md); no sponsored link stored yet

Golden Hearts Games (golden-hearts-games)
  - daily-visit: amount
  - daily-visit: reset time (resetType UNKNOWN)
  - daily-visit: status ACCOUNT_DEPENDENT
  - welcome: amount
  - amoe: amount
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 36 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

HelloMillions (hellomillions)
  - official rules URL
  - mail-in amount (no row)
  - daily-rewards: amount
  - welcome: amount
  - welcome: status PARTIALLY_VERIFIED
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - playthrough
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

High 5 Casino (high-5-casino)
  - signup bonus (no row)
  - daily-bonus: amount
  - daily-bonus: reset time (resetType UNKNOWN)
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 29 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: AZ, CA, DE, IA, ID, IN, KY, MD, ME, MT, NJ, NV, NY, PA, RI, TN, WV
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Jumbo88 (jumbo88)
  - daily-rewards: amount
  - daily-rewards: reset time (resetType UNKNOWN)
  - daily-rewards: status PARTIALLY_VERIFIED
  - welcome: amount
  - welcome: status PARTIALLY_VERIFIED
  - min gift card redemption
  - coin to US$ ratio
  - state eligibility: 31 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: found (/affiliates, Trova Media signup; see docs/AFFILIATE_PROGRAMS.md); no sponsored link stored yet

LuckyLand Casino (luckyland-casino)
  - support URL
  - signup bonus (no row)
  - daily-bonus: amount
  - daily-bonus: reset time (resetType UNKNOWN)
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CA, ID, IN, LA, ME, MS, NJ, NY, OK, TN, UT, WV
  - affiliate program: none found on official pages checked (homepage, terms, rules)

McLuck (mcluck)
  - signup bonus (no row)
  - mail-in amount (no row)
  - daily-rewards: amount
  - daily-rewards: reset time (resetType UNKNOWN)
  - daily-login: amount
  - daily-login: reset time (resetType UNKNOWN)
  - daily-login: status THIRD_PARTY_REPORTED
  - coin to US$ ratio
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CA
  - affiliate program: contact only: homepage footer lists partners@mcluck.com; no program page found

Modo (modo)
  - support URL
  - signup bonus (no row)
  - daily-logon-sc: amount
  - social-giveaways: amount
  - coin to US$ ratio
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: AZ, CA, CT, DE, ID, IN, LA, ME, MI, MT, NJ, NV, NY, OK, TN, UT, WV
  - affiliate program: not determined (homepage shows a location check to the browser); none in the Terms

Moonspin (moonspin)
  - signup bonus (no row)
  - daily-mystery-gift: amount
  - daily-mystery-gift: status ACCOUNT_DEPENDENT
  - min gift card redemption
  - coin to US$ ratio
  - playthrough
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

PlayFame (playfame)
  - official rules URL
  - mail-in amount (no row)
  - daily-rewards: amount
  - welcome: amount
  - welcome: status PARTIALLY_VERIFIED
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - playthrough
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

RealPrize (realprize)
  - daily-bonus: amount
  - daily-bonus: reset time (resetType UNKNOWN)
  - registration-bonus: amount
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - referral: referee reward
  - state eligibility: 36 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CA, DE, IN, LA, ME, NJ, OK, TN
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Rolling Riches (rolling-riches)
  - official rules URL
  - daily-login: amount
  - daily-login: reset time (resetType UNKNOWN)
  - daily-login: status PARTIALLY_VERIFIED
  - welcome: amount
  - welcome: status PARTIALLY_VERIFIED
  - mail-in: amount
  - mail-in: status PARTIALLY_VERIFIED
  - min gift card redemption
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 29 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Sidepot (sidepot)
  - signup bonus (no row)
  - daily-bonus: amount
  - daily-bonus: reset time (resetType UNKNOWN)
  - daily-bonus: status ACCOUNT_DEPENDENT
  - mail-in: amount
  - min gift card redemption
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 28 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

SpinBlitz (spinblitz)
  - official rules URL
  - mail-in amount (no row)
  - daily-rewards: amount
  - welcome: amount
  - welcome: status PARTIALLY_VERIFIED
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - playthrough
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none found on official pages checked (homepage, terms, rules)

SpinQuest (spinquest)
  - support URL
  - signup bonus (no row)
  - daily-login-sc: amount
  - daily-login-sc: status PARTIALLY_VERIFIED
  - min gift card redemption
  - playthrough
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 37 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CA, CT, ID, IN, LA, ME, MI, MT, NJ, NV, NY, OK, TN, WA
  - affiliate program: contact only: footer lists partners@spinquest.com; no program page found

Sportzino (sportzino)
  - official rules URL
  - support URL
  - mail-in amount (no row)
  - daily-login: amount
  - daily-login: status PARTIALLY_VERIFIED
  - signup: status PARTIALLY_VERIFIED
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - expiration
  - verification requirements
  - minimum age
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referee reward
  - state eligibility: 41 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CT, ME, OK, TN
  - affiliate program: footer lists 'Become an Affiliate'; destination not captured (Cloudflare challenge), not confirmed

Spree (spree)
  - daily-login-sc: reset time (resetType UNKNOWN)
  - daily-login-gc: amount
  - daily-login-gc: reset time (resetType UNKNOWN)
  - signup-sc: status PARTIALLY_VERIFIED
  - social-media: amount
  - weekly-draw: amount
  - referral: referee reward
  - state eligibility: 33 of 51 jurisdictions have no row (UNKNOWN for every check)
  - affiliate program: none linked (an unused 'Affiliates' footer label exists in the site code)

WOW Vegas (wow-vegas)
  - support URL
  - daily bonus (no row)
  - signup bonus (no row)
  - mail-in amount (no row)
  - min cash redemption
  - min gift card redemption
  - coin to US$ ratio
  - redemption rule status PARTIALLY_VERIFIED
  - referral program (no row: not found, or terms not readable)
  - state eligibility: 43 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CT, ME, NY, OK
  - affiliate program: none found (homepage footer and Terms read)

Yay Casino (yay-casino)
  - official rules URL
  - mail-in amount (no row)
  - daily-login: amount
  - daily-login: reset time (resetType UNKNOWN)
  - daily-login: status PARTIALLY_VERIFIED
  - signup: status PARTIALLY_VERIFIED
  - min cash redemption
  - min gift card redemption
  - playthrough
  - expiration
  - verification requirements
  - minimum age
  - redemption rule status PARTIALLY_VERIFIED
  - referral: referee reward
  - state eligibility: 42 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CT, ME, OK, TN
  - affiliate program: none found on official pages checked (homepage, terms, rules)

Zula Casino (zula-casino)
  - daily-login: amount
  - daily-login: reset time (resetType UNKNOWN)
  - min gift card redemption
  - expiration
  - referral: referrer reward
  - referral: referee reward
  - state eligibility: 35 of 51 jurisdictions have no row (UNKNOWN for every check)
  - REGISTRATION UNKNOWN in rows-present states: CT, DE, IL, IN, LA, ME, MT, NJ, NV, OK, TN
  - affiliate program: footer lists 'Become an Affiliate'; destination not captured, not confirmed

Official sources that could not be read (cause of most UNKNOWN items above):
  - Hello Millions, SpinBlitz, PlayFame, ACE.com: sweepstakes rules ("Page Not Found" when signed out).
  - SpinQuest: none outstanding for its rules; no sign-up or referral terms published.
  - Yay Casino, Sportzino: Official Rules and Participant Eligibility Requirements (not linked publicly).
  - Rolling Riches: Sweepstakes Rules (on the platform, not on a public page).
  - McLuck: sweepstakes rules (no public page; third-party guides say they show only after login, and no
    login was attempted). The Terms, site pages and Help Center WERE read on 2026-12-17 through a
    headless browser with the user's approval.
  - Zula Casino: none outstanding. Terms and Sweepstakes Rules PDFs were downloaded on 2026-12-17 through
    a headless browser with the user's approval; its other pages were also read that way after plain
    HTTP returned 403.
  - WOW Vegas: SC Game Rules (login required); help centers (403). The Terms of Use and WOW Heroes Rules
    WERE read on 2026-12-17 through a headless browser with the user's approval.
  - RealPrize: help center read on 2026-12-17 (headless browser, approved); it has no relevant articles.
  - Modo: in-app Referral Program page (app-only).
  - Fortune Wins: Participant Eligibility Requirements and Player Safety Policy (URLs not found over
    plain HTTP).
  - Golden Hearts Games: AMOE request page and Refer-a-Friend details (login required).
  - American Luck (not added): Terms and Sweeps Rules PDFs (location set by client-side code).
  - Sixty6 and Sweep Jungle (not added): Sweep Rules (no public URL found).
  - State law not verified (no STATE_LAW rows): CA AB831, NJ A5447, MT SB555, IN HB1052, LA HB883, and
    regulator notices for DE, IL, NV (see section 0).

All STATE_LAW rows are RESTRICTED for SWEEPSTAKES, PROMO_CURRENCY and REDEMPTION only; REGISTRATION and
ENTERTAINMENT remain UNKNOWN in those states unless an operator row says otherwise.

======================================================================
PHASE 2C ADDITIONS (2026-12-18)
======================================================================
Same method and status words as above. Pages were fetched with plain HTTP only; no headless browser,
no login. Rows added in this phase carry last_verified_at 2026-12-18.

----------------------------------------------------------------------
12. FORTUNE WINS (formerly Fortune Coins)  (slug: fortune-wins)
----------------------------------------------------------------------
Domain check: fortunecoins.com redirects to fortunewins.com. The Terms change log (7 Apr 2026) records a
brand-name and website-link update; the Terms and Sweepstakes Rules name Social Gaming LLC and Social
Gaming LTD as operator. Treated as official.

Fetch method: plain HTTP (server-rendered pages). No login, no browser automation.

Official material fetched (2026-12-18):
  - /terms-and-conditions: Terms and Conditions of Use v4.8, updated 31 Jul 2026
  - /sweeps-rules: Sweepstakes Rules v4.8, updated 27 Oct 2026
  - /promotions/promo/daily-bonus, /sign-up-bonus, /refer-a-friend-bonus (promotion pages)
  - NOT found: Participant Eligibility Requirements and Player Safety Policy (linked by name, URL not
    discoverable without a browser).

Facts confirmed:
  [VERIFIED] Operator: Social Gaming LLC (1201 North Market Street, Suite 111, Wilmington, DE 19801) and
             Social Gaming LTD (Terms opening notice).
  [VERIFIED] Excluded Territory, all checks RESTRICTED: WA, CA, NY, MI, ID (Terms header notice and
             definitions; CA and NY added 8 Jun 2026).
  [VERIFIED] Outside the Sweepstakes Permitted Territory (SWEEPSTAKES, PROMO_CURRENCY, REDEMPTION
             RESTRICTED; Gold Coin play AVAILABLE): LA, OK, TN, NV, DE, CT, IL, ME, IN, NJ, MT (Sweeps
             Rules 1.1.9).
  [VERIFIED] Currency: Gold Coins (not redeemable) and FC; 100 FC redeem at US$1 (Rules 1.1.5-1.1.6, 4.4).
  [VERIFIED] Daily login streak, Bronze tier: 150K/75K/150K/75K/150K/75K/300K GC and 50/25/50/25/50/25/100
             FC on days 1-7; a missed day restarts the streak (Daily Bonus page).
  [VERIFIED] Sign-up offer: up to 3,000,000 GC + 7,700 FC over the first week, no purchase (Sign Up page).
  [VERIFIED] Mail-in: 500 FC per handwritten request with a one-time Mail Code; KYC first (Rules 3.2.4).
  [VERIFIED] Redemption: minimum 5,000 FC per day (as worded), max 955,000 FC per day, play FC once
             (more may be required for bonus FC), 18+ or age of majority; FC forfeited 60 days after the
             last login (Rules 1.1.12, 4.13, 5.5, 5.15, 9.2).
  [VERIFIED] Refer a Friend: 15% of the friend's first package value in bonus coins for both, up to 5
             referrals (Refer a Friend page).
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Named (as Fortune Coins) in both the NY AG and
             TN AG lists.

Conflict between official sources:
  - The Daily Bonus page says FC is paid every day of the streak; Sweepstakes Rules 3.2.2 say FC is given
    as a daily bonus only when the account's FC balance is below a threshold set by the operator. The
    daily FC row is stored as ACCOUNT_DEPENDENT with both points in the note.

Gaps (UNKNOWN):
  - Daily reset time (not stated); gift-card minimum.

Affiliate program (found 2026-12-18): the official site footer links "Become an Affiliate" to
https://priorityplay.com/ (PriorityPlay Affiliate Program, powered by Twelvio; it lists sweepstakes
casinos among its brands). See docs/AFFILIATE_PROGRAMS.md.

----------------------------------------------------------------------
13. GOLDEN HEARTS GAMES  (slug: golden-hearts-games)
----------------------------------------------------------------------
Domain check: www.goldenheartsgames.com serves the Official Sweepstakes Rules and Terms, both naming
Golden Hearts Games Inc. Treated as official.

Fetch method: plain HTTP. No login, no browser automation.

Official material fetched (2026-12-18):
  - /policies/official-sweepstakes-rules: Official Sweepstakes Rules, last updated 31 Oct 2026
  - /policies/terms-and-conditions: Terms and Conditions
  - NOT readable: AMOE page and Refer-a-Friend page (login required)

Facts confirmed:
  [VERIFIED] Sponsor: Golden Hearts Games Inc., P.O. Box 747, Framingham, MA 01701.
  [VERIFIED] All checks RESTRICTED: Michigan, Washington (no account or play).
  [VERIFIED] Sweepstakes RESTRICTED, accounts and Gold Coin play AVAILABLE: CA, CT, ID, IN, IA, LA, ME,
             MT, NV, NJ, NY, OK, TN.
  [VERIFIED] Age: 18+ (19 in AL and NE; 21 in MS and Puerto Rico).
  [ACCOUNT_DEPENDENT] Daily Visit Bonus: one per day via pop-up after sign-in; contents and amount vary
             by player.
  [VERIFIED] New Player Welcome Bonus of Gold Coins and Unplayed Sweeps Coins at account creation; amount
             shown before sign-up, not in the rules.
  [VERIFIED] Mail-in (AMOE): Postal Request Code, 3x5 card, one per day and five per month; amount only on
             the AMOE page (login).
  [VERIFIED] Redemption: Redeemable Sweeps Coins worth US$1 each; minimum 50 for a Prizeout gift card,
             100 for ACH; Florida cap US$5,000 per monthly period; Unplayed Sweeps Coins expire after 14
             days.
  [PARTIALLY_VERIFIED] Refer-a-Friend exists; amounts and rules are behind login.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Named in both the NY AG and TN AG lists.

Gaps (UNKNOWN): daily bonus amount and reset time; welcome bonus amount; mail-in amount; referral rewards;
affiliate program (none linked from the homepage, Terms or Rules checked 2026-12-18).

----------------------------------------------------------------------
14. CHECKED BUT NOT ADDED (2026-12-18)
----------------------------------------------------------------------
  - Jackpota (www.jackpota.com): Terms of Service v2.7, updated 14 Dec 2026, operator Silver Social
    Operations Limited (Isle of Man, 021651V). Section 2.1 says that, apart from separate no-purchase
    contests or giveaways, there is no opportunity to win real money or any prize while playing; the
    word "sweepstakes" does not appear, and the Sweepstakes Rules and Promotions pages show no rules.
    Not a sweepstakes rewards platform under its current terms, so no seed file. Its footer "Partner
    With Us" text gives a partners contact address at jackpota.com.
  - Mega Bonanza (www.megabonanza.com): Terms of Service v3.0, updated 26 Nov 2026, operator LuminaryPlay
    Operations Limited. Same clause as Jackpota (no opportunity to win money or prizes); no sweepstakes
    rules. Not added. Its homepage links an affiliate signup at https://affiliates.megabonanza.com/signup/
    (live on 2026-12-18).
  - Funzpoints (funzpoints.com, Woopla Inc.): Official Sweepstakes Rules v4.0.16 (4 Dec 2026) document no
    daily or sign-up reward in Premium Funzpoints (the prize currency). The free Standard Funzwheel every
    3 hours pays only no-value Standard Funzpoints; mail-in gives 500 Premium Funzpoints and 10 Tickets.
    Left out because it does not offer the daily or sign-up promotional rewards this app tracks.
  - Sweeptastic (sweeptastic.com): a review and deals website, not an operator.
  - Client-rendered sites (pages return no readable rules text over plain HTTP, so nothing could be
    verified): NoLimitCoins, Fortune Wheelz, Funrize, Yay Casino, Crown Coins Casino, Global Poker,
    Rolling Riches, Moozi. They need a headless browser to read.
  - Blocked plain requests (HTTP 403), not researched: Pulsz, Stake.us, Hello Millions, Legendz,
    Sportzino, Card Crush, Punt. Rendering these sites in a headless browser was not approved this session.

======================================================================
PHASE 2D ADDITIONS (2026-12-19)
======================================================================
Same method and status words. Plain HTTP only (no headless browser, no login). Rows added in this
phase carry last_verified_at 2026-12-19.

----------------------------------------------------------------------
15. JUMBO88  (slug: jumbo88)
----------------------------------------------------------------------
Official material fetched (2026-12-19): /sweepstakes-rules (effective 30 Oct 2026), /terms-of-use
(updated 30 Oct 2026), /bonus-terms (effective 11 Dec 2026), /refer-a-friend-terms (effective
24 Jun 2026), /faq, /affiliates.

Facts confirmed:
  [VERIFIED] Operator: InspireCore US Inc., a Delaware corporation, 200 Continental Drive, Suite 401,
             Newark, DE 19713 (Rules sections 1 and 6).
  [VERIFIED] Restricted Territories, all checks RESTRICTED: CA, CT, DE, ID, IL, IN, LA, ME, MD, MI, MT,
             NV, NJ, NY, OK, PA, RI, TN, WA, WV (Terms eligibility; Rules section 2).
  [VERIFIED] Mail-in: 1 Sweepstakes Coin per request with a 14-digit Postal Request Code (Rules 6).
  [VERIFIED] Redemption: minimum 100 Sweeps Coins (FAQ); play free SC once before redeeming, more for
             promotional SC per offer terms (Rules 7, Bonus Terms 2); Florida cap US$5,000 per monthly
             period (Rules 9); coins expire after 60 days with no game play (Terms, Dormant); 18+.
  [VERIFIED] Invite-a-Friend: referrer only; 50,000 GC + 25 SC when the friend's purchases reach $50
             within 30 days, a further 100,000 GC + 75 SC at $500 (Promotion Terms 5).
  [PARTIALLY_VERIFIED] Daily rewards and a new-player starter pack exist (FAQ); amounts not published.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK (section 0). Not named in the NY AG or TN AG lists.
Gaps (UNKNOWN): daily reward amount and reset; welcome amount; coin-to-dollar value; gift-card minimum.
Affiliate program (found): /affiliates "Partner with Jumbo88" (lifetime revenue share); Apply button
links https://affiliate.trovamedia.com/signup?brand=jumbo88; contact contact@trovamedia.com.

----------------------------------------------------------------------
16. SIDEPOT  (slug: sidepot)
----------------------------------------------------------------------
Official material fetched (2026-12-19): /documents/sidepot-sweepstake-rules (v1.8, updated 30 Oct
2026), /documents/terms-and-conditions (v1.7, updated 2 Sep 2026), /en/promotions, /documents/faq.

Facts confirmed:
  [VERIFIED] Operator: Mixxxed Bag LLC (Terms opening paragraph).
  [VERIFIED] Excluded Territory, all checks RESTRICTED: AL, AZ, CA, CT, DE, ID, IN, IA, KY, LA, ME, MD,
             MI, MS, MT, NJ, NY, NV, OK, TN, UT, WA, WV (Terms definitions and 4.4; Rules 1.1, 6.3).
  [ACCOUNT_DEPENDENT] Daily Bonus: free Gold Coin awards add Sweeps only at a zero Sweeps balance; then
             0.10 Sweeps per periodic bonus while under 1 Sweeps (Rules 2.2(a)).
  [VERIFIED] 1 free SC each for adding the site to the home screen and for enabling push notifications
             (Promotions page).
  [VERIFIED] Redemption: minimum 100 Sweeps, "currently corresponds to a $100 prize"; play once (up to
             20 times); max US$5,000 per weekly period; Sweeps valid 30 days from last login, whole
             balance forfeited after 60 days without login; 18+ (Rules 2.8, 3, 6).
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Named in the NY AG list.
Gaps (UNKNOWN): sign-up bonus (none documented); mail-in amount ("shown on the platform"); daily reset
time; referral program (none found); affiliate program (none found).

----------------------------------------------------------------------
17. BABA CASINO  (slug: baba-casino)
----------------------------------------------------------------------
Official material fetched (2026-12-19): /legal/sweepstakes-rules (Play Rules v22.0, updated 28 Oct
2026), /legal/terms-and-conditions (v21.0, updated 28 Oct 2026), /faq/.

Facts confirmed:
  [VERIFIED] Operator: Baba Entertainment Ltd. (23 Begin Rd, floor 4, Tel Aviv, Israel) and Baba
             Global Inc. (Rules section 2; Terms opening).
  [VERIFIED] Not available, all checks RESTRICTED: ID, TN, MI, NV, WA, NE, HI, MS, NY, ND, VT, CA, CT,
             MT, DE, WV, MD, LA, IN, ME, IA, OK, NJ (Terms opening; Rules 1.a).
  [ACCOUNT_DEPENDENT] Coin Vault Daily Bonus once per day; Gold Coins always, Sweeps Coins "from time to
             time"; the rules say the clock resets at 6 AM in the player's own time zone (Rules 3.b.ii).
             Stored with resetType UNKNOWN because the app has no per-player reset time yet.
  [VERIFIED] Welcome Bonus: 2 Sweeps Coins after verification (Rules 3.b.iv); FAQ adds 500,000 GC.
  [VERIFIED] Mail-in: 1 Sweeps Coin per valid card (Rules 3.b.iii).
  [VERIFIED] Redemption: 1 SC = US$1 prize; minimum US$100 (100 SC); play once (up to 20); limits of
             US$10,000/day and US$100,000/month may apply; SC expire 60 days after last login; 21+.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Not named in the NY AG or TN AG lists.
Gaps (UNKNOWN): daily SC amount; referral program (none found); affiliate program (none found).

----------------------------------------------------------------------
18. MOONSPIN  (slug: moonspin)
----------------------------------------------------------------------
Official material fetched (2026-12-19): /documents/sweepstakes-rules (updated 1 Nov 2026),
/documents/terms-and-conditions (updated 1 Nov 2026), /en/promotions, /en/promotions/refer-a-friend.

Facts confirmed:
  [VERIFIED] Operator: Solar Bloom LLC (Wyoming, 2025-001608219), 312 W. 2nd St #2678, Casper, WY
             82601 (Rules section 2; site footer; Terms).
  [VERIFIED] Excluded Territory, all checks RESTRICTED: ID, LA, NV, ME, MI, MT, NE, ND, GA, CT, DE, IN,
             NY, NJ, CA, TN, OK, WA (Terms definitions; Rules 1.1).
  [ACCOUNT_DEPENDENT] Daily Mystery Gift once every 24 hours while the SC balance is below 1; may be SC,
             free spins or Gold Coins (Rules 3.2(c)). Stored as a rolling 24-hour reset.
  [VERIFIED] Mail-in: 1 Sweep Coin per valid card (Rules 3.3).
  [VERIFIED] Redemption: minimum 100 eligible SC per month; possible limits US$1,000/day and US$5,000
             per period; Florida cap US$5,000; SC expire 60 days and GC 180 days after last login; 18+.
  [VERIFIED] Refer a Friend: 10% back in SC on a friend's purchases of $10 or more, up to 100 SC a month.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Named in the TN AG list.
Gaps (UNKNOWN): sign-up bonus (none documented); coin-to-dollar value; playthrough multiple; daily gift
amount; affiliate program (none found). The site lists crypto payment methods.

----------------------------------------------------------------------
19. CHECKED BUT NOT ADDED (2026-12-19)
----------------------------------------------------------------------
  - Sixty6 (sixty6.com) and Sweep Jungle (sweepjungle.com), both Kinetix Ventures, Inc.: Sixty6's Terms
    say it "does not offer real-money gambling, sweepstakes, cash prizes, or rewards of monetary value",
    while its Reward Redemption Policy v1.7 describes redeeming Sweep Coins for promotional rewards.
    The Sweep Rules both documents rely on could not be found at any public URL. Not added until the
    official sources agree.
  - Sweepico (sweepico.com, UTech Solutions LLC): the User Agreement says there is no opportunity to
    win real money or any prize while playing. Not a prize platform.
  - Thrillzz (thrillzz.com, Thrillzz Inc.): a social sportsbook (spreads, totals, parlays); its Terms
    say its coins cannot be redeemed for prizes of value. Out of scope. Its /partners/ page runs a
    creator referral program.
  - American Luck (americanluck.com): promotion pages read (7-day login streak; 70,000 GC + 6 SC
    sign-up; refer-a-friend), but the Terms and Sweeps Rules are PDFs whose location is set by
    client-side code, so the operator, prize redemption and state rules could not be confirmed.
  - Lucky Rush (luckyrush.io): Sweepstakes Policy and Terms PDFs (26 Oct 2026) do not name the
    operator; the policy says to email support for the company name. Not added.
  - Megafrenzy.com: a review site linking to other operators, not an operator.
  - Client-rendered or blocked (no readable rules over plain HTTP): FunzCity, Tao Fortune, LoneStar,
    StormRush, The Money Factory, Jolly Sweeps, MySweepz, 7Sweep, Speed Sweeps, Dime Sweeps, Rich
    Sweeps, Bare Knuckle Sweeps, Ruby Sweeps (403/blocked: Chanced, Play Fame, SpinBlitz, Scrooge,
    Ace.com, Clubs Poker, Pulsz Bingo, Sweep King, Sweep Las Vegas, SpinQuest; unreachable: SweepSlots,
    LuckyBird, Sweep Betz; Cazino showed a maintenance page).

======================================================================
PHASE 2E ADDITIONS (2026-12-19)
======================================================================
Same method and status words. With the user's approval, public pages were rendered in a headless
browser (no login, no challenge solving; pages that stayed blocked were skipped). Help centers were
read through their public Zendesk API; PDF terms were downloaded and converted to text. Rows added in
this phase carry last_verified_at 2026-12-19.

----------------------------------------------------------------------
20. HELLO MILLIONS, SPINBLITZ, PLAYFAME  (slugs: hellomillions, spinblitz, playfame)
----------------------------------------------------------------------
Official material read: each site's /terms-of-service (updated 4 Nov 2026) and its help center
(location, free coins, age, verification, welcome reward and refer-a-friend articles). The
sweepstakes rules URL returns "Page Not Found" when signed out, so rulesUrl is null.

Facts confirmed:
  [VERIFIED] Operator: Hello Millions and SpinBlitz: B-Two Operations Limited (Isle of Man,
             021483V); PlayFame: Playfame Operations Limited (Isle of Man, 021484V); both Third Floor,
             34 Hope Street, Douglas, IM1 1AP.
  [VERIFIED] Prohibited, all checks RESTRICTED: CT, DE, ID, IN, KY, LA, ME, MD, MI, MT, NV, NJ, NY,
             OK, TN, WA, WV. California: sweepstakes checks RESTRICTED, registration and entertainment
             AVAILABLE (help center location article).
  [VERIFIED] Daily rewards: Gold Coins every 24 hours from the last claim (help center).
  [PARTIALLY_VERIFIED] Welcome reward (Gold Coins); refer-a-friend program; redemption needs ID, proof
             of address and selfie; age 21; 60-day dormancy.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Named in the TN AG list (all three) and the NY AG list
             (SpinBlitz, Play Fame).
Gaps (UNKNOWN): redemption minimums and coin value (in the non-public sweepstakes rules); mail-in.

----------------------------------------------------------------------
21. ACE.COM  (slug: ace)
----------------------------------------------------------------------
Official material read: /terms-of-service, Daily Reward Wheel and Welcome Reward promotion pages,
help center (welcome rewards updated 21 Apr 2026, free Gold Coins, expiry, documents, referral
updated 7 Jan 2026).

Facts confirmed:
  [VERIFIED] Operator: Full Stop Limited (Isle of Man, 022310V), Second Floor, 18-20 North Quay,
             Douglas, IM1 4LE.
  [VERIFIED] Prohibited, all checks RESTRICTED: CA, CT, DE, ID, IN, KY, LA, ME, MD, MI, MT, NV, NJ, NY,
             OK, PA, RI, TN, WA, WV.
  [ACCOUNT_DEPENDENT] Daily Reward Wheel: random Gold Coin rewards every 24 hours.
  [PARTIALLY_VERIFIED] Welcome: 7,500 GC + 2.50 SC (help center); the promotion page names only the GC.
  [VERIFIED] Referral: 50,000 GC + 25 SC once the friend's purchases pass $100; 150,000 GC + 75 SC at
             $1,400. Age 21; GC valid 60 days from last login.
Gaps (UNKNOWN): sweepstakes rules not public (redemption minimum, coin value, mail-in).

----------------------------------------------------------------------
22. SPINQUEST  (slug: spinquest)
----------------------------------------------------------------------
Official material read: /privacy/sweepstakes-rules and /privacy/terms-and-conditions (rendered).

Facts confirmed:
  [VERIFIED] Sponsor: Social Gaming Room LLC, 1401 21st ST STE R, Sacramento, CA 95811.
  [VERIFIED] Excluded from the Sweepstakes (sweepstakes checks RESTRICTED): CA, CT, ID, IN, LA, ME, MI,
             MT, NV, NJ, NY, OK, WA. Age 18.
  [PARTIALLY_VERIFIED] Daily: free Sweep Coins every 24 hours after the last claim; amount not stated.
  [VERIFIED] Mail-in: 5 Sweep Coins per request with a 6-digit Postal Request Code (valid 30 days).
  [VERIFIED] Redemption: minimum 50 Sweep Coins, 1 SC = $1.00, one request per day, Florida cap
             $5,000 per entry period; coins expire after 60 days with no game play.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Not named in the NY AG or TN AG lists.
Gaps (UNKNOWN): daily amount; sign-up bonus (none published); referral program (none found).
Affiliate: the footer lists a partners contact, partners@spinquest.com; no program page found.

----------------------------------------------------------------------
23. YAY CASINO  (slug: yay-casino)
----------------------------------------------------------------------
Official material read: Terms and Conditions PDF (Version 1.7, published 6 Aug 2026), Daily Bonus
page (September 2026), Sign Up Bonus page (January 2026), Yay Rewards+ page.

Facts confirmed:
  [VERIFIED] Operator: Social Gaming LLC, 2711 Centerville Road, Suite 400, Wilmington, DE 19808.
  [VERIFIED] Excluded Territory, all checks RESTRICTED: ID, MI, CA, NY, WA.
  [PARTIALLY_VERIFIED] Daily: progressive GC + SC login bonus over 7 days, once per day with a claim
             window; amounts and window length not published (resetType UNKNOWN).
  [PARTIALLY_VERIFIED] Sign-up: 40,000 GC + 4 SC across registration, opt-ins and first daily bonus,
             plus 20 free spins. A further 80,000 GC + 8 SC depends on 150 SC-mode spins; not counted.
  [VERIFIED] Yay Rewards+ (replaces refer-a-friend): 10% of qualified referrals' eligible gameplay,
             monthly; friend must purchase $19.99 or more.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Named in the NY AG and TN AG lists.
Gaps (UNKNOWN): Official Rules and Participant Eligibility Requirements not public (minimum
redemption, playthrough, expiry); minimum age is "age of majority" (21 for crypto), stored as null.

----------------------------------------------------------------------
24. SPORTZINO  (slug: sportzino)
----------------------------------------------------------------------
Official material read: Terms and Conditions of Use PDF (Version 2.2, published 24 Jun 2026), Daily
Login Bonus, Welcome Bonus and Refer a Friend promotion pages. The site also offers sports
predictions; only its sweepstakes rewards are recorded.

Facts confirmed:
  [VERIFIED] Operator: SSPS LLC, 1201 North Market Street, Suite 111-H77, Wilmington, DE.
  [VERIFIED] Excluded Territory, all checks RESTRICTED: WA, ID, CA, NY, GA, MI.
  [PARTIALLY_VERIFIED] Daily: 7-day streak claimed every 24 hours; the page's header (Day 1 =
             20,000 GC + 1 SC) and its table (Day 1 = 2,000 GC + 0.2 SC ... Day 7 = 15,000 GC + 2 SC)
             disagree, so no amount is stored. Free SC must be played through once.
  [PARTIALLY_VERIFIED] Sign-up: 170,000 GC + 7 SC across seven no-purchase tasks.
  [PARTIALLY_VERIFIED] Refer a Friend: reward tied to the friend's first Coin Store package, up to
             30 free SC.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Named in the NY AG and TN AG lists.
Gaps (UNKNOWN): Official Rules not public (minimum redemption, coin value, mail-in); age stored null.
Affiliate: footer lists "Become an Affiliate"; the destination could not be captured (Cloudflare
challenge), so not confirmed.

----------------------------------------------------------------------
25. ROLLING RICHES  (slug: rolling-riches)
----------------------------------------------------------------------
Official material read: Terms and Conditions PDF (Version 1:23, updated 11 Dec 2026), help center
(Sweepstake Coins, free play, minimum, redemption options, verification, age, location).

Facts confirmed:
  [VERIFIED] Operator: Mixxxed Bag LLC, 197 E. California Avenue, #300, Las Vegas, NV 89104 (same
             company as Sidepot).
  [VERIFIED] Restricted Territories, all checks RESTRICTED: CA, CT, DE, HI, ID, IL, IN, IA, KY, LA, ME,
             MD, MI, MT, NV, NJ, NY, OK, TN, UT, WA, WV (Terms; the July 2026 help article omits OK).
  [VERIFIED] Redemption: minimum 100 SC ($100), play once, $1,000 daily maximum, debit card; ID and
             selfie; age 18 (19 in AL, NE, OH); balances reset if an account is inactive 12 months.
  [PARTIALLY_VERIFIED] Daily login bonus, welcome bonus and postal request exist; amounts are in
             Sweepstakes Rules that are not public.
  [VERIFIED] STATE_LAW: TN, NY, CT, ME, OK. Not named in the NY AG or TN AG lists.
Gaps (UNKNOWN): all reward amounts; daily reset; referral program (none found).

----------------------------------------------------------------------
26. CHECKED BUT NOT ADDED (2026-12-19, Phase 2E)
----------------------------------------------------------------------
  - Chanced (Gold Coin Group LLC): Terms v2026.1 read (Excluded Territory CA, CT, ID, IL, IN, LA, ME,
    MI, MT, NV, NJ, NY, OK, TN, WA; 21+; minimum SC100), but the Sweeps Rules, promotions, refer-a-
    friend and payment FAQ pages return 403 even in the browser, so no daily or sign-up reward could be
    confirmed. Affiliate program found (see docs/AFFILIATE_PROGRAMS.md).
  - Card Crush (Vision NL Limited): a card-collection product with Mystery Boxes and Mystery Coins; no
    daily or sign-up reward and no free entry method found in the Terms or help center.
  - Pulsz: Terms say there is no opportunity to win real money or any prize.
  - Legendz (Carbon Star Ventures, Costa Rica): Terms v3.4 (5 Nov 2026) read; Sweeps Rules and reward
    details are not on any public page.
  - A1 Development LLC sites (NoLimitCoins, Fortune Wheelz, Tao Fortune, Stormrush, FunzCity, Funrize):
    the Terms of Use (/page/agreement/) say no prize can be won except in "no purchase necessary"
    promotional contests, whose rules and reward amounts are not public.
  - Global Poker: rules and terms pages render empty in the browser.
  - Crown Coins Casino: homepage renders only a sign-up prompt; no rules found.
  - LoneStar.com: an unrelated site, not an operator.
  - Still blocked (Cloudflare challenge, skipped): Stake.us, Punt, Scrooge. Moozi was unreachable.
