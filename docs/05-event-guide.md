# Running Cloud Crisis at an event

## Before the day

- [ ] Ask participants to bring laptops. Phones work for submitting, but connecting services is much easier on a larger screen
- [ ] Deploy and check it works ([Deployment](04-deployment.md))
- [ ] Set new admin and judge passwords
- [ ] Change the scenario and hints ([Customization](07-customization.md)). This repository is public, so participants can read the defaults
- [ ] Rehearse all the phases with test teams, then reset and clear teams
- [ ] Tell participants what you collect (names, student IDs, phone number) and when you will delete it

## On the day

| Step | Organizer | Teams |
|---|---|---|
| 1. Register | Open `/admin`. Let teams self-register, or bulk register them | Create a team, or join with a code |
| 2. Brief | Move to Lobby and show `/display` | Wait in the lobby |
| 3. Build | Move to Mission 1 | Design and submit |
| 4. Lock | Move to Mission 1 locked | Late teams submit |
| 5. Incident | Move to Incident | Read the evidence |
| 6. Break | Move to Mission 2 | Spend tokens, explain, submit |
| 7. Judge | Press **M2: Scoring**, wait for late submissions, then have judges use `/judge` | Submit if late, then present if you choose |
| 8. Results | Move to Results | See the leaderboard |
| 9. Debrief | Discuss strong and weak designs | Ask questions |

Phases do not advance on their own.

Mission 2 submissions stay open during **M2: Scoring**, even after its timer ends, until you move to Results. A late submission can change the top three, so start judging only once the submissions are in.

More material, including a participant guide and presenter script, is in the [event toolkit](../event-toolkit/).

## Bulk registration

Upload or paste CSV (export Excel files to CSV first):

```text
Team Name,Contact Phone,Member 1 Name,Member 1 SAP,Member 1 Year,Member 1 Batch,...
```

Rows with the same team name are grouped together. You can also generate empty teams and hand out the codes.

## If something goes wrong

| Problem | Action |
|---|---|
| Need more or less time | Adjust the timer in the admin console |
| Need to stop | Pause, then resume |
| Laptop closed or replaced | Rejoin with the team code |
| Server restarted | State reloads from disk. Check the current phase |
| Wrong score | Use a score override and record the reason |

## Afterwards

1. Export the CSV and a backup.
2. Store them privately: they contain personal details.
3. Terminate the deployment.
