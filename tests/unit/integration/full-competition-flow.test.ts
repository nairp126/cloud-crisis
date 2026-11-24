import { describe, it, expect } from "vitest";
import { eventStore } from "../../../lib/services/event-service";

describe("Full Event Lifecycle Integration Test", () => {
  it("runs a full competition from registration to winner reveal", () => {
    // 1. Initial State
    const initialEvent = eventStore.getEvent();
    expect(initialEvent.state).toBe("REGISTRATION");

    // 2. Team Registration
    const t1 = eventStore.createTeam({
      name: "Team Alpha (3-Tier)",
      contactPhone: "+91 9111111111",
      participants: [
        { name: "Alice Lead", sapId: "SAP101", year: "3", batch: "A", isContact: true },
        { name: "Bob Dev", sapId: "SAP102", year: "3", batch: "A" },
      ],
    });

    const t2 = eventStore.createTeam({
      name: "Team Beta (Serverless)",
      contactPhone: "+91 9222222222",
      participants: [
        { name: "Charlie Lead", sapId: "SAP201", year: "2", batch: "B", isContact: true },
      ],
    });

    const t3 = eventStore.createTeam({
      name: "Team Gamma (Naive)",
      contactPhone: "+91 9333333333",
      participants: [
        { name: "David Lead", sapId: "SAP301", year: "4", batch: "C", isContact: true },
      ],
    });

    expect(t1.team.code).toBeDefined();
    expect(t2.team.code).toBeDefined();
    expect(t3.team.code).toBeDefined();

    // 3. Move to LOBBY
    eventStore.setEventState("LOBBY");
    expect(eventStore.getEvent().state).toBe("LOBBY");

    // 4. Start MISSION_1 (BUILD)
    eventStore.setEventState("MISSION_1", 13);
    expect(eventStore.getEvent().state).toBe("MISSION_1");

    // Roster is now locked
    const fetchedT1 = eventStore.getTeamById(t1.team.id);
    expect(fetchedT1?.rosterLocked).toBe(true);

    // 5. Submit M1 Architectures
    // Team 1: Enterprise 3-tier
    eventStore.submitM1(t1.team.id, {
      nodes: [
        { id: "1", data: { serviceId: "route53", label: "Route 53" } },
        { id: "2", data: { serviceId: "cloudfront", label: "CloudFront" } },
        { id: "3", data: { serviceId: "elb", label: "ALB" } },
        { id: "4", data: { serviceId: "ec2", label: "EC2 App" } },
        { id: "5", data: { serviceId: "autoscaling", label: "Auto Scaling" } },
        { id: "6", data: { serviceId: "rds", label: "RDS Postgres" } },
        { id: "7", data: { serviceId: "s3", label: "S3 Assets" } },
        { id: "8", data: { serviceId: "cloudwatch", label: "CloudWatch" } },
        { id: "9", data: { serviceId: "iam", label: "IAM" } },
        { id: "10", data: { serviceId: "waf", label: "WAF" } },
      ],
      edges: [
        { id: "e1", source: "1", target: "2" },
        { id: "e2", source: "2", target: "3" },
        { id: "e3", source: "2", target: "7" },
        { id: "e4", source: "3", target: "4" },
        { id: "e5", source: "5", target: "4" },
        { id: "e6", source: "4", target: "6" },
        { id: "e7", source: "8", target: "4" },
        { id: "e8", source: "9", target: "4" },
        { id: "e9", source: "10", target: "2" },
      ],
    });

    // Team 2: Serverless (takes 1 hint)
    eventStore.requestHint(t2.team.id, "m1", "m1-hint-1", 2);
    eventStore.submitM1(t2.team.id, {
      nodes: [
        { id: "1", data: { serviceId: "route53", label: "Route 53" } },
        { id: "2", data: { serviceId: "cloudfront", label: "CloudFront" } },
        { id: "3", data: { serviceId: "lambda", label: "Lambda Functions" } },
        { id: "4", data: { serviceId: "dynamodb", label: "DynamoDB" } },
        { id: "5", data: { serviceId: "s3", label: "S3 Static" } },
        { id: "6", data: { serviceId: "cloudwatch", label: "CloudWatch" } },
      ],
      edges: [
        { id: "e1", source: "1", target: "2" },
        { id: "e2", source: "2", target: "3" },
        { id: "e3", source: "2", target: "5" },
        { id: "e4", source: "3", target: "4" },
        { id: "e5", source: "6", target: "3" },
      ],
    });

    // Team 3: Naive (1 EC2 + 1 RDS, no scaling, no CDN, no monitoring)
    eventStore.submitM1(t3.team.id, {
      nodes: [
        { id: "1", data: { serviceId: "ec2", label: "EC2 Monolith" } },
        { id: "2", data: { serviceId: "rds", label: "RDS" } },
      ],
      edges: [{ id: "e1", source: "1", target: "2" }],
    });

    // Verify scores
    const team1PostM1 = eventStore.getTeamById(t1.team.id);
    const team3PostM1 = eventStore.getTeamById(t3.team.id);
    expect(team1PostM1?.m1Submission?.score.finalScore).toBe(50);
    expect(team3PostM1?.m1Submission?.score.finalScore).toBeLessThan(25);

    // 6. Transition to M1_LOCKED then INCIDENT
    eventStore.setEventState("M1_LOCKED", 3);
    expect(eventStore.getEvent().state).toBe("M1_LOCKED");

    eventStore.setEventState("INCIDENT", 2);
    expect(eventStore.getEvent().state).toBe("INCIDENT");

    // Verify adaptive telemetry differences
    expect(team1PostM1?.m2Payload?.diagnosticClarity).toBe("high");
    expect(team3PostM1?.m2Payload?.diagnosticClarity).toBe("low"); // blindspot

    // 7. Transition to MISSION_2 (BREAK)
    eventStore.setEventState("MISSION_2", 10);
    expect(eventStore.getEvent().state).toBe("MISSION_2");

    // Team 1: Holds tokens or minor tuning
    eventStore.submitM2(
      t1.team.id,
      ["hold_tokens"],
      "Traffic spike absorbed by existing Auto Scaling, ALB, and CloudFront caching layers; verified database connection pools remain stable."
    );

    // Team 3: Responds to bottlenecks with 10 tokens
    eventStore.submitM2(
      t3.team.id,
      ["autoscale", "cdn", "load_balancer"], // 4 + 3 + 3 = 10 tokens
      "CPU maxed out at 99% and media requests flooded the server; enabled Auto Scaling, ALB, and CloudFront CDN to absorb the load."
    );

    // 8. Transition to M2_LOCKED -> FINALS
    eventStore.setEventState("M2_LOCKED", 3);
    eventStore.setEventState("FINALS", 5);

    // 9. Inspect Finalists
    const finalists = eventStore.getFinalists(3);
    expect(finalists.length).toBe(3);
    expect(finalists[0].id).toBe(t1.team.id); // Team 1 leads

    // 10. Judge awards bonus to Team 1
    const awarded = eventStore.awardJudgeBonus(t1.team.id, "judge-1", 4, { clarity: 2, causality: 1, defense: 1 });
    expect(awarded).toBe(true);

    // 11. Transition to RESULTS
    eventStore.setEventState("RESULTS");
    expect(eventStore.getEvent().state).toBe("RESULTS");

    // 12. Final Leaderboard verification
    const finalLb = eventStore.getLeaderboard(false);
    expect(finalLb[0].id).toBe(t1.team.id);
    expect(finalLb[0].totalScore).toBeGreaterThanOrEqual(95);

    // Ensure PII never leaks into public display leaderboard
    expect(finalLb[0].contactPhone).toBeUndefined();
    expect(finalLb[0].participants).toBeUndefined();
  });
});
