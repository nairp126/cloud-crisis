# Scenarios

## Built in: the viral campus event

A campus event platform jumps from 500 to 50,000 users. Each team's evidence depends on the gaps in its own design: compute, static content delivery, database, security and monitoring.

## Ideas for new ones

Adding these needs code changes in `lib/scoring/` and `lib/constants/`. See [Customization](../docs/07-customization.md). They are not drop-in files.

| Scenario | What it teaches |
|---|---|
| Results day: everyone checks marks at 10:00 | Read-heavy traffic and caching |
| Ticket sale that sells out in a minute | Database writes and fairness |
| A bot floods the sign-up form | Web protection and rate limits |
| One data centre fails during a fest | Resilience across locations |
| The bill triples overnight | Cost visibility and right-sizing |
