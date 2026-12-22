# Cloud Crisis

A team challenge where students design a cloud architecture, then keep it standing when traffic goes viral.

Cloud Crisis is a web app for running a live event in student technical communities. It was built for the Launch Day of the AWS Student Builder Group at UPES Dehradun. It is an independent project and is **not** an official AWS product, GameDay, Jam, certification or Well-Architected Review.

## How a round works

1. **Build:** each team designs an architecture for a campus event platform by connecting services on a canvas.
2. **Incident:** traffic surges, and each team gets evidence based on the weaknesses of its own design.
3. **Break:** teams spend 10 Cloud Tokens on fixes and explain their reasoning.
4. **Finals:** judges award a bonus to the top three, and a projector screen shows the results.

Scoring is deterministic: fixed rules, no AI judging. No AWS account is needed to play.

![Build mission](screenshots/build.png)

| Incident | Break |
|---|---|
| ![Incident evidence](screenshots/incident.png) | ![Spending tokens](screenshots/break.png) |

| Projector leaderboard | Admin console |
|---|---|
| ![Projector leaderboard](screenshots/display.png) | ![Admin console](screenshots/admin.png) |

## Features

- Teams create or join with a short code, with no accounts
- One to five members per team, including solo participants
- Admin console with phase control, pause, timer changes, bulk registration by CSV, score overrides, backup and export
- Judge portal and projector display
- State saved to disk, so a server restart does not lose the event

## Quick start

Needs Node.js 20 or newer.

```bash
git clone https://github.com/nairp126/cloud-crisis.git
cd cloud-crisis
cp .env.example .env.local   # set your own ADMIN_SECRET and JUDGE_SECRET
npm ci                       # also builds the app
npm run dev
```

Open `http://localhost:3000`. The admin console is at `/admin` and the projector view at `/display`.

## Documentation

| Guide | What it covers |
|---|---|
| [About](docs/01-about-cloud-crisis.md) | The game and its scoring |
| [Architecture](docs/02-architecture.md) | How the app works and its limits |
| [Setup](docs/03-setup.md) | Local development and configuration |
| [Deployment](docs/04-deployment.md) | AWS Elastic Beanstalk, Docker and tear-down |
| [Event guide](docs/05-event-guide.md) | Running it on the day |
| [How we used it](docs/06-how-we-used-it.md) | Our event and what we learned |
| [Customization](docs/07-customization.md) | Scenarios, timings and scoring |

The original planning documents are in [cloud_crisis_md/](cloud_crisis_md/). They describe intent, and the code may differ.

Before running a real event, read [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT + NO CLAUDE (MITNC-1.0)](LICENSE). The source is available, but this is not an OSI-approved open source license because it excludes Anthropic, PBC.

The license covers this project's own code and documentation. It gives no rights to AWS names, service names, logos, fonts or other brand assets, which belong to their owners.
