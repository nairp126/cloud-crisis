import { describe, it, expect } from "vitest";
import { scoreM2 } from "../../../lib/scoring/m2-scorer";
import { DerivedTraits } from "../../../lib/scoring/traits";

describe("Mission 2 Scoring Engine", () => {
  const weakTraits: DerivedTraits = {
    has_cdn: false,
    has_monitoring: false,
    has_autoscale: false,
    has_load_balancer: false,
    compute_mode: "ec2",
    database_mode: "relational",
    has_waf: false,
    has_iam: true,
    has_storage: true,
    orphan_count: 0,
    critical_path_complete: true,
  };

  it("rewards actions directly targeting critical bottlenecks within budget", () => {
    // Actions: autoscale (4), cdn (3), load_balancer (3) -> total 10 tokens
    const selectedActions = ["autoscale", "cdn", "load_balancer"];
    const reasoning = "Traffic spike caused 99% CPU load and static asset flooding; enabled Auto Scaling, ALB, and CloudFront CDN to absorb requests and offload media.";

    const result = scoreM2(weakTraits, selectedActions, reasoning, 0);

    expect(result.tokenSpend).toBe(10);
    expect(result.budgetEfficiency).toBe(8);
    expect(result.bottleneckRecognition).toBeGreaterThanOrEqual(9);
    expect(result.mitigationEffectiveness).toBeGreaterThanOrEqual(16);
    expect(result.reasoningRubric).toBe(7);
    expect(result.baseScore).toBeGreaterThanOrEqual(45);
  });

  it("penalizes budget overspending", () => {
    // Actions: autoscale (4) + database (4) + vertical_compute (4) = 12 tokens (>10)
    const selectedActions = ["autoscale", "database", "vertical_compute"];
    const reasoning = "Increased everything to handle the load";

    const result = scoreM2(weakTraits, selectedActions, reasoning, 0);

    expect(result.tokenSpend).toBe(12);
    expect(result.budgetEfficiency).toBe(0); // Penalized to 0
  });

  it("penalizes redundant purchases on already optimized architectures", () => {
    const strongTraits: DerivedTraits = {
      has_cdn: true,
      has_monitoring: true,
      has_autoscale: true,
      has_load_balancer: true,
      compute_mode: "ec2",
      database_mode: "relational",
      has_waf: true,
      has_iam: true,
      has_storage: true,
      orphan_count: 0,
      critical_path_complete: true,
    };

    // Purchased redundant CDN when team already has CloudFront
    const selectedActions = ["cdn"];
    const reasoning = "Added another CDN";

    const result = scoreM2(strongTraits, selectedActions, reasoning, 0);
    expect(result.consistencyWithArchitecture).toBeLessThan(7);
  });
});
