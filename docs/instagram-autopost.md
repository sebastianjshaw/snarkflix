# Instagram auto-posting

One review card a week goes to the Snarkflix Instagram account: the header image,
title, tagline and score, with a caption built from the review.

- **Order:** new reviews (id above 60, never posted) go first. The rest follow a fixed shuffle that
  avoids the same category twice in a row. When all are posted it starts again.
- **Cards:** `images/instagram/<id>.jpg`, drawn locally and committed. After adding or
  changing a review run `npm run cards` (needs ImageMagick). `npm test` fails if a
  card is missing or out of date.
- **Before posting** the script checks the review page and the card are live.
- **Links in captions are not clickable**, so put `snarkflix.com` in the account bio.

## Preview

These post nothing:

```bash
node scripts/instagram/publish.js
```

```bash
node scripts/instagram/publish.js --preview 10
```

## One-time setup

The Meta steps are the same as for Tog's Trek (`togstrek/docs/instagram-autopost.md`
has the detail), and the same Meta app can be used.

1. Make the Snarkflix Instagram account a Business or Creator account.
2. In the Meta app, add it as an Instagram Tester, accept the invite on instagram.com,
   then generate its access token.
3. Find its Instagram user id:

   ```bash
   printf 'Token: '; read -rs IG_TOKEN; echo
   curl -s "https://graph.facebook.com/v23.0/me/assigned_instagram_accounts?fields=id,username&access_token=$IG_TOKEN"
   ```
4. In the `snarkflix` repo, Settings → Secrets and variables → Actions, add the secrets
   `INSTAGRAM_USER_ID` and `INSTAGRAM_ACCESS_TOKEN`.
5. Actions → *Instagram post* → *Run workflow*, unticked, for a dry run.
6. Add the variable `INSTAGRAM_POSTING_ENABLED` = `true`, then run it once with
   "Post for real" ticked and check the post.
7. Deploy the weekly trigger: `ops/instagram-trigger/README.md`.

## Keeping its place

What has been posted is in `state.json` on the `instagram-state` branch. Delete it to
restart. If a post succeeds but saving the state fails, that review may be posted
again the next week, so check the workflow log.

## Problems

A failed run (GitHub emails you) usually means an expired Instagram token: generate a
new one and update the secret.
