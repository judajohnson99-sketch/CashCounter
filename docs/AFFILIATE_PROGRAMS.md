# Affiliate programs: what was found, and how to add a link

Checked 2026-12-18 and 2026-12-19. Only official operator pages count here: the operator's own homepage footer, Terms,
Sweepstakes Rules, or a page those link to. Review sites and affiliate directories were not used as a
source. No affiliate URL was invented and none is stored in the seed data. Sponsored links are set by
you, one platform at a time, with `npm run affiliate:set` (below).

## Platforms in the app

| Platform | Affiliate program | Where it was found |
| --- | --- | --- |
| Fortune Wins (`fortune-wins`) | **Yes**: PriorityPlay Affiliate Program, https://priorityplay.com/ | The fortunewins.com footer link "Become an Affiliate" points there. PriorityPlay ("powered by Twelvio") says it covers sweepstakes casinos and pays RevShare, CPA, or a hybrid. |
| Jumbo88 (`jumbo88`) | **Yes**: Jumbo88 Affiliate Program, apply at https://affiliate.trovamedia.com/signup?brand=jumbo88 | The jumbo88.com footer link "Affiliates" opens /affiliates ("Partner with Jumbo88"), whose Apply button links there; contact contact@trovamedia.com. It offers lifetime revenue share, a self-serve portal and monthly payment. |
| Spree (`spree`) | Not linked | The site code has an "Affiliates" footer label, but the live footer menu has no link for it. Ask Spree support. |
| Chumba Casino, LuckyLand Casino, High 5 Casino, RealPrize, Cider Casino, Golden Hearts Games, Sidepot, Baba Casino, Moonspin | None found | Site pages (homepage or promotions footer), Terms and Sweepstakes Rules were checked; none mentions an affiliate program. |
| McLuck, Zula Casino | Not determined | The homepage blocks plain requests (Cloudflare). The Terms don't mention an affiliate program. |
| Modo, WOW Vegas | Not determined | The homepage gives no readable content over plain HTTP. The Terms don't mention an affiliate program. |

"None found" means none was found on those pages. It does not mean the operator has no program.

## Operators not in the app

These were checked but not added. Under their current Terms, play has no prize, so they don't fit
the app. They're listed because their sites publish a partner contact.

- Mega Bonanza: affiliate signup at https://affiliates.megabonanza.com/signup/, linked from the homepage
  and live on 2026-12-18.
- Jackpota: the footer "Partner With Us" text gives a partners contact address at jackpota.com.

## Before you join

- Both programs found (PriorityPlay for Fortune Wins, Trova Media for Jumbo88) pay revenue share,
  which depends on what referred users spend.
- The PriorityPlay page says it pays a share of "referred customers' net revenue" (RevShare) or a fixed
  amount per purchase (CPA). Either way, the payment depends on what referred users spend. The app
  describes itself as an information tool, not a gambling product. Decide whether that kind of income
  fits that position before you sign up.
- Read each program's terms for rules on where and how links may be shown, and for any state or age
  limits.
- A personal refer-a-friend link from your own player account is different from an affiliate program.
  Its rules are in the operator's refer-a-friend terms. Check them before publishing one: some
  programs limit where a referral link may be posted.

## How to find more programs

1. Look in the operator's site footer for "Affiliates", "Partners" or "Partner With Us".
2. Ask the operator's support team whether it runs an affiliate program, and get the program URL in
   writing.
3. Use only a program the operator links to or confirms. Avoid third-party sites that claim to sign
   you up for an operator.

## Adding a link to the app

Once you have your tracking URL (it must be https):

```bash
npm run affiliate:set -- --slug fortune-wins --url "https://YOUR-TRACKING-URL" \
  --partner "PriorityPlay" --terms "https://URL-OF-THE-PROGRAM-TERMS"

npm run affiliate:set -- --slug jumbo88 --url "https://YOUR-TRACKING-URL" --partner "Trova Media"
```

To remove it:

```bash
npm run affiliate:set -- --slug fortune-wins --disable
```

How the app displays the link (per the product rules in CLAUDE.md):

- It is labeled "Sponsored" and appears in its own box, separate from the official-site button.
- It never changes ordering, eligibility or verification display.
- Every change is written to `audit_log`.

Slugs are listed in `db/seed/platforms/` (the file name without `.json`).
