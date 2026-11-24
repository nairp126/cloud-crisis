export interface ArchitectureNode {
  id: string;
  type?: string;
  data: {
    serviceId: string; // e.g. "route53", "ec2", "s3", etc.
    label: string;
    category?: string;
  };
  position?: { x: number; y: number };
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
}

export interface ArchitectureGraph {
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
}

export interface DerivedTraits {
  has_cdn: boolean;
  has_monitoring: boolean;
  has_autoscale: boolean;
  has_load_balancer: boolean;
  compute_mode: "ec2" | "serverless" | "hybrid" | "none";
  database_mode: "relational" | "nosql" | "both" | "none";
  has_waf: boolean;
  has_iam: boolean;
  has_storage: boolean;
  orphan_count: number;
  critical_path_complete: boolean;
}

export function deriveTraits(graph: ArchitectureGraph): DerivedTraits {
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];

  const serviceIds = new Set(nodes.map((n) => n?.data?.serviceId || n?.type || ""));

  const hasCdn = serviceIds.has("cloudfront");
  const hasMonitoring = serviceIds.has("cloudwatch");
  const hasAutoscale = serviceIds.has("autoscaling");
  const hasLoadBalancer = serviceIds.has("elb");
  const hasWaf = serviceIds.has("waf");
  const hasIam = serviceIds.has("iam");
  const hasS3 = serviceIds.has("s3");

  const hasEc2 = serviceIds.has("ec2");
  const hasLambda = serviceIds.has("lambda");
  let computeMode: "ec2" | "serverless" | "hybrid" | "none" = "none";
  if (hasEc2 && hasLambda) computeMode = "hybrid";
  else if (hasEc2) computeMode = "ec2";
  else if (hasLambda) computeMode = "serverless";

  const hasRds = serviceIds.has("rds");
  const hasDynamo = serviceIds.has("dynamodb");
  let databaseMode: "relational" | "nosql" | "both" | "none" = "none";
  if (hasRds && hasDynamo) databaseMode = "both";
  else if (hasRds) databaseMode = "relational";
  else if (hasDynamo) databaseMode = "nosql";

  // Check orphans (nodes with 0 connected edges)
  const connectedNodeIds = new Set<string>();
  edges.forEach((edge) => {
    if (edge?.source) connectedNodeIds.add(edge.source);
    if (edge?.target) connectedNodeIds.add(edge.target);
  });

  let orphanCount = 0;
  nodes.forEach((node) => {
    if (node?.id && !connectedNodeIds.has(node.id)) {
      orphanCount++;
    }
  });

  // Critical path: entry (route53 / cloudfront / client) -> compute/delivery -> database/storage
  const hasEntry = serviceIds.has("route53") || serviceIds.has("cloudfront");
  const hasCompute = computeMode !== "none";
  const hasData = databaseMode !== "none";
  const criticalPathComplete = hasEntry && hasCompute && hasData;

  return {
    has_cdn: hasCdn,
    has_monitoring: hasMonitoring,
    has_autoscale: hasAutoscale,
    has_load_balancer: hasLoadBalancer,
    compute_mode: computeMode,
    database_mode: databaseMode,
    has_waf: hasWaf,
    has_iam: hasIam,
    has_storage: hasS3,
    orphan_count: orphanCount,
    critical_path_complete: criticalPathComplete,
  };
}
