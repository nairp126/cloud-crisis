# About Cloud Crisis

A beginner-friendly cloud architecture challenge that plays like a live game rather than a quiz. Teams use one laptop each.

Cloud Crisis **simulates** architecture decisions. It never creates real AWS resources, and players need no AWS account.

## Phases

| Phase | Default length | What happens |
|---|---|---|
| Registration | untimed | Teams create or join |
| Lobby | untimed | Teams wait for the start |
| Mission 1: Build | 13 min | Design the architecture |
| Mission 1 locked | 3 min | Break |
| Incident | 2 min | Each team reads its evidence |
| Mission 2: Break | 10 min | Spend tokens and explain |
| Mission 2 locked (M2: Scoring) | 4 min | Judges score the top three |
| Results | untimed | Leaderboard |

The admin moves the event from one phase to the next. Timed phases total 32 minutes.

## Mission 1 (50 points)

Services available: Route 53, CloudFront, S3, EC2, Lambda, Elastic Load Balancing, EC2 Auto Scaling, RDS, DynamoDB, IAM, CloudWatch and WAF.

| Category | Points |
|---|---|
| Application compute | 8 |
| Traffic delivery | 8 |
| File storage | 7 |
| Application data | 7 |
| Scalability and resilience | 6 |
| Security and access | 5 |
| Observability | 5 |
| Coherence (no disconnected parts) | 4 |

## Mission 2 (50 points)

The incident depends on the team's Mission 1 design. Without monitoring, the evidence is vaguer.

| Category | Points |
|---|---|
| Mitigation effectiveness | 18 |
| Bottleneck recognition | 10 |
| Budget efficiency | 8 |
| Consistency with the design | 7 |
| Written reasoning | 7 |

| Emergency action | Tokens |
|---|---|
| Auto scaling | 4 |
| Database capacity or resilience | 4 |
| Larger compute instance | 4 |
| Load distribution | 3 |
| Content delivery (CDN) | 3 |
| Web protection and access controls | 3 |
| Monitoring and diagnostics | 2 |
| Hold remaining tokens | 0 |

Spending more than 10 tokens scores zero for budget efficiency.

## Hints, bonus and ties

- Each mission has three hints, unlocked in order, costing 2, 3 and 4 points.
- Judges can give each of the top three teams 0 to 5 bonus points.
- Ties go to the earlier Mission 2 submission, then the earlier Mission 1 submission, then fewer hint points spent, then the higher Mission 2 score.
