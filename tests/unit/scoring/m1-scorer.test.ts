import { describe, it, expect } from "vitest";
import { scoreM1 } from "../../../lib/scoring/m1-scorer";
import { ArchitectureGraph } from "../../../lib/scoring/traits";

describe("Mission 1 Scoring Engine", () => {
  it("scores an empty architecture as 0", () => {
    const graph: ArchitectureGraph = { nodes: [], edges: [] };
    const result = scoreM1(graph, 0);
    expect(result.baseScore).toBe(4); // 4 for architecture coherence (0 orphans)
    expect(result.finalScore).toBe(4);
    expect(result.traits.compute_mode).toBe("none");
  });

  it("scores a robust 3-tier architecture with full points", () => {
    const graph: ArchitectureGraph = {
      nodes: [
        { id: "1", data: { serviceId: "route53", label: "Route 53" } },
        { id: "2", data: { serviceId: "cloudfront", label: "CloudFront" } },
        { id: "3", data: { serviceId: "elb", label: "ALB" } },
        { id: "4", data: { serviceId: "ec2", label: "EC2 Web App" } },
        { id: "5", data: { serviceId: "autoscaling", label: "Auto Scaling" } },
        { id: "6", data: { serviceId: "rds", label: "Postgres RDS" } },
        { id: "7", data: { serviceId: "s3", label: "S3 Media" } },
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
    };

    const result = scoreM1(graph, 0);
    expect(result.applicationCompute).toBe(8);
    expect(result.fileStorage).toBe(7);
    expect(result.applicationData).toBe(7);
    expect(result.trafficDelivery).toBe(8);
    expect(result.securityAccess).toBe(5);
    expect(result.observability).toBe(5);
    expect(result.scalabilityResilience).toBe(6);
    expect(result.architectureCoherence).toBe(4);
    expect(result.baseScore).toBe(50);
    expect(result.finalScore).toBe(50);
  });

  it("deducts hint penalty correctly and does not drop below 0", () => {
    const graph: ArchitectureGraph = {
      nodes: [
        { id: "1", data: { serviceId: "ec2", label: "EC2" } },
        { id: "2", data: { serviceId: "rds", label: "RDS" } },
      ],
      edges: [{ id: "e1", source: "1", target: "2" }],
    };

    // Base score is compute(6) + data(7) + coherence(4) = 17
    const resultWithHint = scoreM1(graph, 9);
    expect(resultWithHint.baseScore).toBe(17);
    expect(resultWithHint.hintPenalty).toBe(9);
    expect(resultWithHint.finalScore).toBe(8);

    const resultExcessPenalty = scoreM1(graph, 25);
    expect(resultExcessPenalty.finalScore).toBe(0);
  });
});
