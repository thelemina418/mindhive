# Two channels, Next and Production; a release promotes the exact build Next ran

mindhive is served on two channels, the same way as Lem Reader (its ADR 0013). **Next** (`next.mindhive.thelemina.dev`) is deployed on every push to `master`. **Production** (`mindhive.thelemina.dev`) moves only when a GitHub Release is published (not a draft or a pre-release) with a `vX.Y.Z` tag that matches `package.json`. Publishing a release doesn't rebuild. It promotes the deployment Next already built from that commit, and fails if Next never built it, so players get exactly what was tested. All deploys run from `.github/workflows/deploy.yml`. Vercel's git integration stays connected but with its deployments disabled, and nobody, human or agent, deploys by hand.

## Considered options

- **Rebuild from the tag at release time** (rejected): what goes live would be a different artifact from the one tried on Next.
- **Vercel git integration builds** (rejected): pushes would build on Vercel and assign the production domain, so a release couldn't be the gate. Unlike Lem Reader, nothing stops mindhive building on Vercel; the reason is the gate.
- **Promote ordinary preview deployments** (rejected): promoting a preview rebuilds it. Next is instead deployed to the production target without assigning the production domains, then aliased to the Next domain, so promoting it is instant.
- **Next as a project domain** (rejected): every production domain moves with a promotion, so Next would fall back to the released build until the next push. Next is an alias on the team's `thelemina.dev` instead.

## Consequences

- Each channel's hostname is its own origin, so a player's saved game on Next is separate from Production's.
- Next sends `X-Robots-Tag: noindex`, keyed on the host in `vercel.json`.
- Rollback is Vercel's Instant Rollback from the dashboard.
- Agents may draft release notes, but never publish a release or deploy.
- `vercel.json` sets `git.deploymentEnabled` to false. The project's own setting was not enough: from 2026-11-30 to 2026-12-30 Vercel built every push as well, and each build of `master` took Production's domain (#684).
