# Troubleshooting

## Setup

| Symptom | Likely cause and fix |
|---|---|
| `npm ci` fails during build | Use Node.js 20 or newer. `npm ci` runs a production build |
| Cannot sign in to `/admin` in production | `ADMIN_SECRET` is not set, or differs from what you typed |
| Port 3000 is in use | Stop the other program, or set `PORT` and use `node server.js` |
| Old teams appear | State is restored from `data/`. Press **Reset Event** and clear teams |

## During an event

| Symptom | What to do |
|---|---|
| A team cannot submit | Check the phase. Submissions are open during the mission and its locked phase |
| Submit button not visible | Scroll, rotate the phone, or move the team to a laptop |
| A screen looks stale | Wait a few seconds, then refresh |
| A team lost its session | Rejoin with the team code |
| Server restarted | State reloads from disk. Confirm the current phase before continuing |
| Timer is wrong | Use the plus and minus buttons or **Set** in the admin console |

## Deployment

| Symptom | What to do |
|---|---|
| Elastic Beanstalk health is red | Run `eb logs` and look for build or memory errors |
| Build runs out of memory | Keep `.ebextensions/01_swap.config`, or use a larger instance |
| Data disappeared after deploying | Redeploying replaces the instance's files. Back up from the admin console first |
