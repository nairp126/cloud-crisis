# Customization

Changes need a rebuild and redeploy. Run `npm test` afterwards.

| To change | Edit |
|---|---|
| Phase lengths | `DEFAULT_STATE_DURATIONS` in `lib/state-machine.ts` |
| Event name and number of finalists | `lib/services/event-service.ts` (set in two places) |
| Services on the canvas | `lib/constants/services-catalog.ts` |
| Mission 1 scoring | `lib/scoring/m1-scorer.ts` and `traits.ts` |
| Incident story and evidence | `lib/scoring/m2-payload.ts` |
| Emergency actions, costs and scoring | `lib/scoring/m2-scorer.ts` |
| Hints and penalties | `app/api/mission/hint/route.ts` |

Screens also contain some text and costs of their own, so search `app/` for the old wording after a change.

Written reasoning is scored by matching keywords. Anyone who reads this code can learn the keywords, so have judges read the finalists' answers.
