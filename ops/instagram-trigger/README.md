# Instagram post trigger (Cloudflare Worker)

Starts the "Instagram post" GitHub workflow every **Friday at 17:00 Swedish time**.
`worker.mjs` calls GitHub's `workflow_dispatch` API with `live=true`; the workflow
decides what to post (see `docs/instagram-autopost.md`).

## One-time setup

1. **GitHub token.** github.com → Settings → Developer settings → Personal access
   tokens → Fine-grained tokens → Generate new token. Repository access: only
   `snarkflix`. Permissions: **Actions: Read and write**. Note the expiry date.
2. **Deploy the Worker.**

   ```bash
   cd ~/Documents/Code/snarkflix/ops/instagram-trigger
   npx wrangler login
   npx wrangler deploy
   ```
3. **Store the token.** Paste it at the prompt.

   ```bash
   npx wrangler secret put GITHUB_TOKEN
   ```

## Day to day

- **Pause:** set the repo variable `INSTAGRAM_POSTING_ENABLED` to anything but `true`.
- **Change the day or time:** edit `POST_HOUR` in `worker.mjs` and both crons in
  `wrangler.toml`, then `npx wrangler deploy`.
- **When the GitHub token expires**, posting stops and the Worker logs a 401. Make a
  new token and repeat step 3.
