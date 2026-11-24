import { ArchitectureGraph, deriveTraits, DerivedTraits } from "./traits";

export interface M1ScoreBreakdown {
  applicationCompute: number; // max 8
  fileStorage: number; // max 7
  applicationData: number; // max 7
  trafficDelivery: number; // max 8
  securityAccess: number; // max 5
  observability: number; // max 5
  scalabilityResilience: number; // max 6
  architectureCoherence: number; // max 4
  baseScore: number; // max 50
  hintPenalty: number;
  finalScore: number; // baseScore - hintPenalty (clamped >= 0)
  traits: DerivedTraits;
  explanation: Record<string, string>;
}

export function scoreM1(graph: ArchitectureGraph, hintPenalty = 0): M1ScoreBreakdown {
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];
  const traits = deriveTraits({ nodes, edges });
  const nodeMap = new Map(nodes.map((n) => [n.id, n.data?.serviceId || n.type || ""]));

  // 1. Application compute (max 8)
  let applicationCompute = 0;
  let computeExplanation = "No application compute identified";
  if (traits.compute_mode !== "none") {
    applicationCompute = 6;
    computeExplanation = `Active compute workload: ${traits.compute_mode}`;
    if (traits.has_load_balancer || traits.compute_mode === "serverless" || traits.compute_mode === "hybrid") {
      applicationCompute = 8;
      computeExplanation += " with managed request distribution / serverless execution";
    }
  }

  // 2. File / object storage (max 7)
  let fileStorage = 0;
  let storageExplanation = "No object storage service provisioned for static media";
  if (traits.has_storage) {
    // Check if connected
    const s3Node = nodes.find((n) => (n.data?.serviceId || n.type) === "s3");
    const isS3Connected = s3Node
      ? edges.some((e) => e.source === s3Node.id || e.target === s3Node.id)
      : false;
    if (isS3Connected) {
      fileStorage = 7;
      storageExplanation = "Amazon S3 integrated for durable media storage";
    } else {
      fileStorage = 4;
      storageExplanation = "Amazon S3 included but not connected to delivery path";
    }
  }

  // 3. Structured application data (max 7)
  let applicationData = 0;
  let dataExplanation = "No persistent structured database configured";
  if (traits.database_mode !== "none") {
    const dataNodes = nodes.filter((n) => {
      const sId = n.data?.serviceId || n.type;
      return sId === "rds" || sId === "dynamodb";
    });
    const isDataConnected = dataNodes.some((dn) =>
      edges.some((e) => e.source === dn.id || e.target === dn.id)
    );
    if (isDataConnected) {
      applicationData = 7;
      dataExplanation = `Managed database (${traits.database_mode}) connected to compute workloads`;
    } else {
      applicationData = 3;
      dataExplanation = `Database (${traits.database_mode}) present but disconnected`;
    }
  }

  // 4. Traffic path / delivery (max 8)
  let trafficDelivery = 0;
  let trafficExplanation = "Direct access without standard ingress routing";
  const hasRoute53 = nodes.some((n) => (n.data?.serviceId || n.type) === "route53");
  if (hasRoute53) {
    trafficDelivery += 5;
    trafficExplanation = "Route 53 DNS routing implemented";
  }
  if (traits.has_cdn) {
    trafficDelivery += (hasRoute53 ? 3 : 5);
    trafficExplanation += (hasRoute53 ? " with CloudFront edge caching" : "CloudFront CDN delivery configured");
  }
  trafficDelivery = Math.min(8, trafficDelivery);

  // 5. Security / access (max 5)
  let securityAccess = 0;
  let securityExplanation = "No explicit security or access control layers";
  if (traits.has_iam) {
    securityAccess += 3;
    securityExplanation = "IAM role/access management established";
  }
  if (traits.has_waf) {
    securityAccess += 2;
    securityExplanation += (traits.has_iam ? " with AWS WAF perimeter protection" : "AWS WAF web application firewall configured");
  }
  securityAccess = Math.min(5, securityAccess);

  // 6. Observability (max 5)
  let observability = 0;
  let obsExplanation = "System running unmonitored";
  if (traits.has_monitoring) {
    observability = 5;
    obsExplanation = "CloudWatch health metrics and logging enabled";
  }

  // 7. Scalability / resilience readiness (max 6)
  let scalabilityResilience = 0;
  let scaleExplanation = "Static capacity configuration";
  if (traits.compute_mode === "serverless") {
    scalabilityResilience = 6;
    scaleExplanation = "Serverless on-demand elasticity";
  } else if (traits.has_autoscale && traits.has_load_balancer) {
    scalabilityResilience = 6;
    scaleExplanation = "Auto Scaling Group paired with Elastic Load Balancing";
  } else if (traits.has_autoscale || traits.has_load_balancer) {
    scalabilityResilience = 3;
    scaleExplanation = traits.has_autoscale ? "Auto Scaling enabled without ELB" : "ELB provisioned without Auto Scaling";
  }

  // 8. Architecture coherence (max 4)
  let architectureCoherence = 4;
  let coherenceExplanation = "Clean topology without disconnected components";
  if (traits.orphan_count === 1) {
    architectureCoherence = 2;
    coherenceExplanation = "1 disconnected component detected";
  } else if (traits.orphan_count > 1) {
    architectureCoherence = 0;
    coherenceExplanation = `${traits.orphan_count} disconnected components detected`;
  }

  const baseScore =
    applicationCompute +
    fileStorage +
    applicationData +
    trafficDelivery +
    securityAccess +
    observability +
    scalabilityResilience +
    architectureCoherence;

  const finalScore = Math.max(0, baseScore - hintPenalty);

  return {
    applicationCompute,
    fileStorage,
    applicationData,
    trafficDelivery,
    securityAccess,
    observability,
    scalabilityResilience,
    architectureCoherence,
    baseScore,
    hintPenalty,
    finalScore,
    traits,
    explanation: {
      compute: computeExplanation,
      storage: storageExplanation,
      data: dataExplanation,
      traffic: trafficExplanation,
      security: securityExplanation,
      observability: obsExplanation,
      scalability: scaleExplanation,
      coherence: coherenceExplanation,
    },
  };
}
