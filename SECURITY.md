# Security

## Reporting a problem

Use **Report a vulnerability** on this repository's Security tab. Please do not open a public issue.

## Known limitations

Cloud Crisis was built for a supervised, in-person event.

- **Team codes are visible** on the projector screen and in the public `/api/display` response. Anyone who has a code can join as that team.
- **No rate limiting** on sign-in, team creation or joining.
- **Admin and judge tokens** carry a timestamp that the server does not check. The cookie lasts 12 hours, but a copied token stays valid until the secret changes.
- **Personal data** (names, student IDs, phone numbers) is stored unencrypted in `data/` and included in exports and backups.
- **No built-in HTTPS.**

## Before running an event

- Set long, random `ADMIN_SECRET` and `JUDGE_SECRET` values, and change them after each event.
- Serve the app over HTTPS.
- Delete `data/` and exports when you no longer need them.
