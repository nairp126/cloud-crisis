import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { verifyRoleToken, getRoleToken } from "@/lib/admin-auth";
import { ArchitectureGraph } from "@/lib/scoring/traits";

export async function POST(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const count = Math.min(100, Math.max(10, body.count || 100));

    // Preset architectures for variety
    const archetypes: ArchitectureGraph[] = [
      // 1. Full 3-Tier Enterprise
      {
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
      },
      // 2. Serverless Modern
      {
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
      },
      // 3. Monolithic EC2 (Naive)
      {
        nodes: [
          { id: "1", data: { serviceId: "ec2", label: "Single EC2" } },
          { id: "2", data: { serviceId: "rds", label: "RDS" } },
        ],
        edges: [{ id: "e1", source: "1", target: "2" }],
      },
    ];

    const generatedTeams = [];
    for (let i = 1; i <= count; i++) {
      const { team } = eventStore.createTeam({
        name: `Simulated Team #${i.toString().padStart(3, "0")}`,
        contactPhone: `+91 90000${i.toString().padStart(5, "0")}`,
        creationMethod: "admin",
        participants: [
          { name: `Sim Student ${i}A`, sapId: `SAP${5000 + i}`, year: "3", batch: "A", isContact: true },
          { name: `Sim Student ${i}B`, sapId: `SAP${6000 + i}`, year: "3", batch: "A" },
        ],
      });

      // Submit M1 with varying archetypes
      const arch = archetypes[i % archetypes.length];
      eventStore.submitM1(team.id, arch);

      // Submit M2 with actions
      const actions = (i % 3 === 0)
        ? ["autoscale", "cdn", "load_balancer"]
        : (i % 3 === 1)
        ? ["database", "monitoring", "cdn"]
        : ["vertical_compute", "security"];

      eventStore.submitM2(
        team.id,
        actions,
        "Simulated traffic spike response with targeted resource scaling and caching layer mitigation."
      );

      generatedTeams.push(team.id);
    }

    return NextResponse.json({
      success: true,
      message: `Generated ${count} synthetic teams with full M1/M2 submissions`,
      count: generatedTeams.length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Simulation failed" }, { status: 500 });
  }
}
