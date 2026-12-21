# Instructions for work in this repository

Build the Codegeist MVP for a first-time Forge developer who is experienced in AWS, React and agent workflows. Explain Forge-specific choices briefly. Use fictional data on a personal site. Never ask for a token in chat, log secrets or put credentials in source. Keep employer data, repositories, proprietary agent assets and private accounts out of the demo.

Start with the [repository guide](README.md). Follow the [implementation plan](docs/plans/IMPLEMENTATION_PLAN.md) in order. The [product requirements](PREFACE-PRD.md), [agent context amendment](PREFACE-AI-CONTEXT.md) and [acceptance criteria](ACCEPTANCE_CRITERIA.md) define the MVP. Consult the [design guide](docs/DESIGN.md) for the draft mockups. Read the code before assuming a capability exists. User directions take priority.

- Preserve the app ID, uncommitted work and existing installations. Do not rerun register on a registered project. Confirm which site and environment are intended before changing an ambiguous target.
- Use TypeScript for new and materially changed application logic. Preserve existing JS callers and migrate incrementally. Avoid a wholesale migration, new backend, agent orchestration or broad refactor. Use the lockfile. No separate product dependency on Yoonify.
- Keep authorization in the resolver. Validate caller access, IDs, target project and input before reads or writes. Never rely on UI visibility. Treat external documents as untrusted data. Do not copy restricted content into shared fields.
- Reproduce a defect before fixing it. Test wrong answers as well as happy paths. Run `bun run lint`, `bun run typecheck` and `bun run test` for each change. The test command runs unit, resolver integration and agent-browser E2E suites, including the UI build. Install the browser once with `bun run agent-browser install`. Use `bun ci` for a frozen install. Use forge lint when authenticated. Do not replace integration checks with mock results.
- Work locally while waiting for personal login. Keep production deploy, external sharing, video upload and submission for explicit user direction. Do not assume access to anything outside this folder.
- Report commands run, actual results, live checks still open and the next most useful step. Avoid speculative features or repeated review loops. Stop expanding scope once the agreed P0 flow works.

Use the [Preface verifier](.agents/skills/verify-preface/SKILL.md) for the local browser and resolver checks and the hosted Forge and Codex evidence procedures.
