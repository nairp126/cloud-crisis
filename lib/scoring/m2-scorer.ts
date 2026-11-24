import { DerivedTraits } from "./traits";
import { generateM2Payload } from "./m2-payload";

export interface EmergencyActionDefinition {
  id: string;
  name: string;
  cost: number;
  category: "compute" | "storage_cdn" | "database" | "security" | "observability" | "general";
  description: string;
}

export const EMERGENCY_ACTIONS: EmergencyActionDefinition[] = [
  {
    id: "autoscale",
    name: "Enable / Improve Auto Scaling",
    cost: 4,
    category: "compute",
    description: "Mitigates compute-capacity pressure dynamically as demand surges.",
  },
  {
    id: "load_balancer",
    name: "Add / Improve Load Distribution",
    cost: 3,
    category: "compute",
    description: "Improves request distribution evenly across backend compute targets.",
  },
  {
    id: "cdn",
    name: "Add / Improve Content Delivery (CDN)",
    cost: 3,
    category: "storage_cdn",
    description: "Offloads static and media delivery to edge cache, saving backend bandwidth.",
  },
  {
    id: "database",
    name: "Increase Database Capacity / Resilience",
    cost: 4,
    category: "database",
    description: "Mitigates data-layer saturation and read/write connection pool limits.",
  },
  {
    id: "monitoring",
    name: "Add Monitoring / Diagnostics",
    cost: 2,
    category: "observability",
    description: "Improves operational visibility and system health telemetry.",
  },
  {
    id: "security",
    name: "Add Web Protection / Access Controls",
    cost: 3,
    category: "security",
    description: "Mitigates suspicious automated traffic spikes and perimeter attacks.",
  },
  {
    id: "vertical_compute",
    name: "Targeted Compute Capacity Increase",
    cost: 4,
    category: "compute",
    description: "Immediate instance size upgrade; rapid relief but less flexible than auto-scaling.",
  },
  {
    id: "hold_tokens",
    name: "Hold Remaining Tokens",
    cost: 0,
    category: "general",
    description: "Keep unspent tokens if critical vulnerabilities were already mitigated in Mission 1.",
  },
];

export interface M2ScoreBreakdown {
  bottleneckRecognition: number; // max 10
  mitigationEffectiveness: number; // max 18
  budgetEfficiency: number; // max 8
  consistencyWithArchitecture: number; // max 7
  reasoningRubric: number; // max 7
  baseScore: number; // max 50
  hintPenalty: number;
  finalScore: number;
  tokenSpend: number;
  breakdown: Record<string, string>;
}

export function scoreM2(
  traits: DerivedTraits,
  selectedActionIds: string[],
  reasoningText: string,
  hintPenalty = 0
): M2ScoreBreakdown {
  const payload = generateM2Payload(traits);
  const actions = Array.isArray(selectedActionIds) ? selectedActionIds : [];
  const selectedSet = new Set(actions);

  // Calculate token spend
  let tokenSpend = 0;
  for (const actId of actions) {
    const act = EMERGENCY_ACTIONS.find((a) => a.id === actId);
    if (act) tokenSpend += act.cost;
  }

  // 1. Budget Efficiency (max 8)
  let budgetEfficiency = 8;
  let budgetNote = "Optimal Cloud Token utilization (<= 10 tokens)";
  if (tokenSpend > 10) {
    budgetEfficiency = 0;
    budgetNote = `Exceeded 10 Cloud Token budget (${tokenSpend}/10 spent)`;
  } else if (tokenSpend < 5 && (payload.evidence.some((e) => e.severity === "critical"))) {
    budgetEfficiency = 4;
    budgetNote = `Under-spent tokens (${tokenSpend}/10) while critical bottlenecks remained unaddressed`;
  }

  // 2. Bottleneck Recognition (max 10) & 3. Mitigation Effectiveness (max 18)
  let bottleneckRecognition = 0;
  let mitigationEffectiveness = 0;
  const criticalItems = payload.evidence.filter((e) => e.severity === "critical");
  const warningItems = payload.evidence.filter((e) => e.severity === "warning");

  // Assess Compute Bottleneck
  const computeCritical = criticalItems.some((e) => e.category === "compute");
  const computeWarning = warningItems.some((e) => e.category === "compute");
  if (computeCritical || computeWarning) {
    if (selectedSet.has("autoscale")) {
      bottleneckRecognition += 4;
      mitigationEffectiveness += 8;
    } else if (selectedSet.has("vertical_compute")) {
      bottleneckRecognition += 3;
      mitigationEffectiveness += 5;
    }
    if (selectedSet.has("load_balancer")) {
      bottleneckRecognition += 2;
      mitigationEffectiveness += 4;
    }
  }

  // Assess CDN / Static Delivery Bottleneck
  const cdnCritical = criticalItems.some((e) => e.category === "storage_cdn");
  if (cdnCritical) {
    if (selectedSet.has("cdn")) {
      bottleneckRecognition += 3;
      mitigationEffectiveness += 6;
    }
  }

  // Assess Database Bottleneck
  const dbCritical = criticalItems.some((e) => e.category === "database");
  const dbWarning = warningItems.some((e) => e.category === "database");
  if (dbCritical || dbWarning) {
    if (selectedSet.has("database")) {
      bottleneckRecognition += 3;
      mitigationEffectiveness += 5;
    }
  }

  // Assess Security / Perimeter
  const secWarning = warningItems.some((e) => e.category === "security");
  if (secWarning && selectedSet.has("security")) {
    bottleneckRecognition += 2;
    mitigationEffectiveness += 3;
  }

  // Assess Observability
  if (!traits.has_monitoring && selectedSet.has("monitoring")) {
    bottleneckRecognition += 1;
    mitigationEffectiveness += 2;
  }

  // If the team already had a bulletproof M1 architecture and held tokens or took targeted steps
  if (criticalItems.length === 0 && (selectedSet.has("hold_tokens") || tokenSpend <= 7)) {
    bottleneckRecognition = Math.max(bottleneckRecognition, 9);
    mitigationEffectiveness = Math.max(mitigationEffectiveness, 16);
  }

  // Clamp category scores
  bottleneckRecognition = Math.min(10, bottleneckRecognition);
  mitigationEffectiveness = Math.min(18, mitigationEffectiveness);

  // 4. Consistency with original architecture (max 7)
  let consistencyWithArchitecture = 7;
  let consistencyNote = "Action plan aligns with foundational architecture";
  // Redundant purchases check
  if (traits.has_cdn && selectedSet.has("cdn")) {
    consistencyWithArchitecture -= 2;
    consistencyNote = "Purchased redundant CDN when CloudFront was already provisioned";
  }
  if (traits.compute_mode === "serverless" && (selectedSet.has("autoscale") || selectedSet.has("vertical_compute"))) {
    consistencyWithArchitecture -= 3;
    consistencyNote = "Attempted EC2 auto-scaling on a purely serverless architecture";
  }
  consistencyWithArchitecture = Math.max(0, Math.min(7, consistencyWithArchitecture));

  // 5. Reasoning Rubric (max 7) - Deterministic evaluation
  // Cause identified (0-3), Action specified (0-2), Expected effect described (0-2)
  let reasoningRubric = 0;
  const lower = reasoningText.toLowerCase();

  // Check cause keywords
  const causeKeywords = ["traffic", "load", "cpu", "spike", "viral", "latency", "bottleneck", "concurrency", "bandwidth", "memory", "exhaustion", "saturat", "slow"];
  const hasCause = causeKeywords.some((kw) => lower.includes(kw));
  if (hasCause && reasoningText.length >= 20) reasoningRubric += 3;
  else if (hasCause || reasoningText.length >= 15) reasoningRubric += 1;

  // Check action keywords
  const actionKeywords = ["scale", "scaling", "autoscale", "cdn", "cloudfront", "cache", "balancer", "database", "rds", "waf", "security", "monitor", "capacity", "increase", "add"];
  const hasAction = actionKeywords.some((kw) => lower.includes(kw));
  if (hasAction) reasoningRubric += 2;

  // Check effect/why keywords
  const effectKeywords = ["prevent", "reduce", "distribute", "absorb", "offload", "faster", "handle", "mitigate", "shield", "relieve", "stabilize", "response", "ensure"];
  const hasEffect = effectKeywords.some((kw) => lower.includes(kw));
  if (hasEffect) reasoningRubric += 2;

  reasoningRubric = Math.min(7, reasoningRubric);

  const baseScore =
    bottleneckRecognition +
    mitigationEffectiveness +
    budgetEfficiency +
    consistencyWithArchitecture +
    reasoningRubric;

  const finalScore = Math.max(0, baseScore - hintPenalty);

  return {
    bottleneckRecognition,
    mitigationEffectiveness,
    budgetEfficiency,
    consistencyWithArchitecture,
    reasoningRubric,
    baseScore,
    hintPenalty,
    finalScore,
    tokenSpend,
    breakdown: {
      budget: budgetNote,
      consistency: consistencyNote,
      reasoning: `Identified Cause: ${hasCause}, Action: ${hasAction}, Impact: ${hasEffect}`,
    },
  };
}
