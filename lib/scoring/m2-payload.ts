import { DerivedTraits } from "./traits";

export interface IncidentEvidenceItem {
  category: "compute" | "storage_cdn" | "database" | "security" | "observability";
  severity: "critical" | "warning" | "info" | "normal";
  metric: string;
  symptom: string;
  detail: string;
}

export interface M2IncidentPayload {
  incidentVersion: string;
  scenario: string;
  trafficGrowth: string; // e.g. "500 -> 50,000 requests/sec"
  evidence: IncidentEvidenceItem[];
  diagnosticClarity: "high" | "low";
}

export function generateM2Payload(traits: DerivedTraits): M2IncidentPayload {
  const evidence: IncidentEvidenceItem[] = [];

  // Observability diagnosis
  const diagnosticClarity = traits.has_monitoring ? "high" : "low";

  // 1. Compute & Traffic Pressure
  if (traits.compute_mode === "none") {
    evidence.push({
      category: "compute",
      severity: "critical",
      metric: "HTTP 502 / Connection Refused",
      symptom: "No Application Compute Provisioned",
      detail: traits.has_monitoring
        ? "Application ingress reports zero backend listeners answering health checks."
        : "Users receive immediate connection failure errors across all endpoints.",
    });
  } else if (!traits.has_autoscale && !traits.has_load_balancer && traits.compute_mode !== "serverless") {
    evidence.push({
      category: "compute",
      severity: "critical",
      metric: "CPU 99% / Memory Exhaustion",
      symptom: "Compute Instances Overwhelmed",
      detail: traits.has_monitoring
        ? "CloudWatch alarms indicate EC2 instances running at 100% CPU utilization with request queuing exceeding 8,000ms."
        : "Unresponsive application instances detected; thread pools exhausted under viral user spike.",
    });
  } else if (traits.has_load_balancer && !traits.has_autoscale && traits.compute_mode !== "serverless") {
    evidence.push({
      category: "compute",
      severity: "warning",
      metric: "HTTP 504 Gateway Timeout",
      symptom: "Load Balancer Targets Saturated",
      detail: traits.has_monitoring
        ? "ALB TargetResponseTime spiked to 12.4s. Backend instances cannot absorb traffic without dynamic scaling."
        : "Load balancer reporting unhealthy hosts as backend compute capacity maxes out.",
    });
  } else {
    evidence.push({
      category: "compute",
      severity: "normal",
      metric: "Compute Health OK",
      symptom: "Compute Tier Absorbing Spike",
      detail: traits.has_monitoring
        ? "Elastic compute / auto-scaling absorbed initial traffic burst with 0 dropped sessions."
        : "Compute tier remains online and responsive.",
    });
  }

  // 2. Static Assets & Delivery
  if (!traits.has_cdn) {
    evidence.push({
      category: "storage_cdn",
      severity: "critical",
      metric: "Latency: 4.8s / Bandwidth Throttle",
      symptom: "Origin Server Flooded with Static Media Requests",
      detail: traits.has_monitoring
        ? "Static image/asset requests are hitting the origin directly, consuming 82% of server network bandwidth."
        : "Static page load times severely degraded. Users experiencing spinning media banners.",
    });
  } else {
    evidence.push({
      category: "storage_cdn",
      severity: "normal",
      metric: "Edge Cache Hit Rate: 94%",
      symptom: "Static Media Absorbed by CDN",
      detail: traits.has_monitoring
        ? "CloudFront caching absorbed 94% of static asset traffic, shielding origin servers."
        : "Static media loading quickly from edge locations.",
    });
  }

  // 3. Database Layer
  if (traits.database_mode === "none") {
    evidence.push({
      category: "database",
      severity: "critical",
      metric: "Registration Data Loss",
      symptom: "No Persistent Database Found",
      detail: traits.has_monitoring
        ? "Database connection pool empty. Campus registrations failing to persist."
        : "Registration attempts fail with database connection errors.",
    });
  } else if (!traits.has_autoscale && traits.database_mode === "relational") {
    evidence.push({
      category: "database",
      severity: "warning",
      metric: "DB Connection Pool Exhaustion",
      symptom: "High Concurrency Database Contention",
      detail: traits.has_monitoring
        ? "RDS DatabaseConnections maxed out at 100% capacity; read queries queuing behind writes."
        : "Database queries slowing down noticeably as registration submissions surge.",
    });
  } else {
    evidence.push({
      category: "database",
      severity: "normal",
      metric: "DB IOPS & Connections Stable",
      symptom: "Data Tier Operating Within Bounds",
      detail: "Database responding normally with sub-50ms latency.",
    });
  }

  // 4. Security & Traffic Hygiene
  if (!traits.has_waf) {
    evidence.push({
      category: "security",
      severity: "warning",
      metric: "Spike in Rapid Automated Probes",
      symptom: "Suspicious Ingress Request Patterns",
      detail: traits.has_monitoring
        ? "Unusual traffic burst detected with repeated automated POST bursts; no perimeter rate-limiting in place."
        : "High frequency of anomalous requests detected alongside legitimate viral users.",
    });
  }

  // 5. Monitoring visibility note
  if (!traits.has_monitoring) {
    evidence.push({
      category: "observability",
      severity: "critical",
      metric: "Diagnostic Blindspot",
      symptom: "Limited Telemetry Available",
      detail: "No active monitoring configured. Exact root-cause metrics must be inferred from outward symptoms.",
    });
  }

  return {
    incidentVersion: "1.0",
    scenario: "Campus Event Launch Goes Viral: 50,000 concurrent students hitting the registration platform simultaneously.",
    trafficGrowth: "500 -> 50,000 requests/min",
    evidence,
    diagnosticClarity,
  };
}
