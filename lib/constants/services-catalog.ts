export interface ServiceCatalogItem {
  id: string;
  name: string;
  shortName: string;
  category: string;
  desc: string;
  whatItIs: string;
  whenToUse: string;
  pairsBestWith: string[];
  m2RiskIfMissing: string;
  proTip: string;
}

export const SERVICES_CATALOG: Record<string, ServiceCatalogItem> = {
  route53: {
    id: "route53",
    name: "Amazon Route 53",
    shortName: "Route 53",
    category: "DNS & Ingress",
    desc: "Highly available and scalable cloud Domain Name System (DNS) web service.",
    whatItIs:
      "Translates human-friendly domain names like 'campus-event.edu' into IP addresses to route student web browsers to your cloud infrastructure.",
    whenToUse:
      "Use as your top-level entry point so students across campus can find and connect to your event platform reliably.",
    pairsBestWith: ["CloudFront", "Elastic Load Balancer"],
    m2RiskIfMissing:
      "Without DNS routing, traffic cannot be cleanly routed or distributed across edge locations and load balancers.",
    proTip: "Route 53 latency and failover routing help absorb regional network spikes.",
  },

  cloudfront: {
    id: "cloudfront",
    name: "Amazon CloudFront",
    shortName: "CloudFront",
    category: "Content Delivery Network (CDN)",
    desc: "Global content delivery network delivering cached static assets at high speeds.",
    whatItIs:
      "A distributed edge caching layer that stores copies of images, CSS, JavaScript, and HTML close to users so backend servers don't get flooded.",
    whenToUse:
      "Crucial for serving event banners, static web pages, and attendee photo uploads without choking application servers.",
    pairsBestWith: ["Amazon S3", "Elastic Load Balancer", "Route 53"],
    m2RiskIfMissing:
      "HIGH RISK: In Mission 2, when 50,000 students hit the site, static asset queries will bypass cache and overwhelm your backend compute!",
    proTip: "Pair CloudFront with S3 for static assets, and with ALB for dynamic API requests.",
  },

  s3: {
    id: "s3",
    name: "Amazon S3",
    shortName: "Amazon S3",
    category: "Durable Object Storage",
    desc: "Industry-leading scalable, durable, and highly available object storage.",
    whatItIs:
      "Serverless cloud storage designed to store and protect any amount of data — ideal for media files, uploaded team photos, and static website backups.",
    whenToUse:
      "Whenever students upload pictures, avatars, documents, or event files that must not be stored on ephemeral server hard drives.",
    pairsBestWith: ["CloudFront", "Amazon EC2", "AWS Lambda"],
    m2RiskIfMissing:
      "Uploaded attendee images stored directly on web servers will be lost when servers scale down or restart.",
    proTip: "Point CloudFront to an S3 bucket for ultra-fast, cheap image delivery.",
  },

  ec2: {
    id: "ec2",
    name: "Amazon EC2",
    shortName: "Amazon EC2",
    category: "Compute (Virtual Servers)",
    desc: "Secure and resizable compute capacity in the cloud.",
    whatItIs:
      "Virtual servers running your application code, web frameworks (Node.js, Python FastAPI, Go, Django), and business logic.",
    whenToUse:
      "When you need continuous, dedicated compute power to handle complex registration logic, real-time leaderboard calculations, and student sessions.",
    pairsBestWith: ["Elastic Load Balancer", "Auto Scaling", "Amazon RDS", "CloudWatch"],
    m2RiskIfMissing:
      "Without application compute (EC2 or Lambda), the platform cannot execute code and returns immediate HTTP 502 errors.",
    proTip: "Never expose raw EC2 instances directly to the public internet — place them behind an ALB and Auto Scaling group.",
  },

  lambda: {
    id: "lambda",
    name: "AWS Lambda",
    shortName: "AWS Lambda",
    category: "Serverless Compute",
    desc: "Run code on-demand without provisioning or managing servers.",
    whatItIs:
      "Serverless compute that automatically scales in milliseconds in response to events (e.g. form submission, file upload). Only runs when invoked.",
    whenToUse:
      "For event-driven microservices: processing badge photos, sending verification emails, or serving lightweight REST APIs during registration bursts.",
    pairsBestWith: ["Amazon DynamoDB", "Amazon S3", "Route 53", "CloudWatch"],
    m2RiskIfMissing:
      "Missing serverless burst capacity forces all background jobs onto primary web servers.",
    proTip: "Lambda pairs exceptionally well with DynamoDB for ultra-low latency serverless endpoints.",
  },

  elb: {
    id: "elb",
    name: "Elastic Load Balancer (ALB)",
    shortName: "Load Balancer",
    category: "Networking & Load Distribution",
    desc: "Distributes incoming application traffic across multiple backend targets.",
    whatItIs:
      "A managed traffic dispatcher that spreads incoming attendee requests evenly across multiple EC2 instances and availability zones, performing health checks.",
    whenToUse:
      "Essential whenever running more than one backend instance. Ensures no single server crashes under disproportionate load.",
    pairsBestWith: ["Amazon EC2", "Auto Scaling", "AWS WAF", "Route 53"],
    m2RiskIfMissing:
      "HIGH BOTTLENECK: Without a load balancer, all traffic converges on a single instance, leading to 100% CPU lockup and dropped connections.",
    proTip: "ALB performs automatic health checks to route students away from dying instances.",
  },

  autoscaling: {
    id: "autoscaling",
    name: "EC2 Auto Scaling",
    shortName: "Auto Scaling",
    category: "Elasticity & Resilience",
    desc: "Automatically adjusts compute capacity up or down to maintain performance.",
    whatItIs:
      "A dynamic management layer that monitors CPU/traffic and automatically launches new EC2 instances during registration rushes, terminating them when traffic cools.",
    whenToUse:
      "Vital for campus events where attendance spikes unpredictably (e.g. registration gates opening at 9:00 AM).",
    pairsBestWith: ["Amazon EC2", "Elastic Load Balancer", "CloudWatch"],
    m2RiskIfMissing:
      "CRITICAL: During the BREAK viral traffic incident (50,000 students), static server capacity will freeze and drop user connections.",
    proTip: "Pair Auto Scaling with CloudWatch alarms to trigger proactive scaling before latency spikes.",
  },

  rds: {
    id: "rds",
    name: "Amazon RDS",
    shortName: "Amazon RDS",
    category: "Relational Database",
    desc: "Managed relational database engine (PostgreSQL, MySQL).",
    whatItIs:
      "A managed SQL database that handles backups, patch management, replication, and ACID transactions for structured event records.",
    whenToUse:
      "When managing structured student registrations, team rosters, check-in tables, and transactional financial records requiring relational integrity.",
    pairsBestWith: ["Amazon EC2", "AWS IAM", "CloudWatch"],
    m2RiskIfMissing:
      "Without a persistent database, attendee registrations and team credentials cannot be saved reliably.",
    proTip: "Enable read replicas if event attendees frequently query live registration status.",
  },

  dynamodb: {
    id: "dynamodb",
    name: "Amazon DynamoDB",
    shortName: "DynamoDB",
    category: "Managed NoSQL Database",
    desc: "Fully managed NoSQL database service for single-digit millisecond latency.",
    whatItIs:
      "A serverless key-value and document database that scales horizontally to handle millions of reads and writes per second with zero maintenance.",
    whenToUse:
      "For real-time event leaderboards, user session tokens, QR code check-ins, and high-frequency live scoring updates.",
    pairsBestWith: ["AWS Lambda", "Amazon EC2", "CloudWatch"],
    m2RiskIfMissing:
      "High-throughput real-time updates may bottleneck relational connection pools without a NoSQL layer.",
    proTip: "DynamoDB requires no connection pooling and scales effortlessly alongside Lambda.",
  },

  iam: {
    id: "iam",
    name: "AWS IAM",
    shortName: "AWS IAM",
    category: "Identity & Security",
    desc: "Securely manage access to AWS services and cloud resources.",
    whatItIs:
      "Defines granular permissions, security roles, and access credentials so services can communicate securely without hardcoding secret API keys.",
    whenToUse:
      "To allow your EC2 instances to upload photos to S3 and query databases securely using IAM roles.",
    pairsBestWith: ["Amazon EC2", "AWS Lambda", "Amazon S3", "Amazon RDS"],
    m2RiskIfMissing:
      "Security audits flag hardcoded credentials; services cannot authenticate cleanly.",
    proTip: "Always follow the principle of least privilege: only grant permissions each service genuinely needs.",
  },

  cloudwatch: {
    id: "cloudwatch",
    name: "Amazon CloudWatch",
    shortName: "CloudWatch",
    category: "Observability & Telemetry",
    desc: "Real-time metrics, logging, alarms, and operational health monitoring.",
    whatItIs:
      "An observability suite that monitors CPU utilization, network I/O, error response codes (4xx/5xx), and application logs across your cloud infrastructure.",
    whenToUse:
      "Essential for operations: alerting engineers when response times spike, memory exhausts, or servers crash.",
    pairsBestWith: ["Amazon EC2", "Auto Scaling", "Amazon RDS", "AWS Lambda"],
    m2RiskIfMissing:
      "CRITICAL MISSION 2 RISK: Without CloudWatch, your team receives 'limited visibility' with vague symptoms, destroying diagnostic clarity during the incident!",
    proTip: "Observability is the only way to know WHICH tier is failing when traffic spikes.",
  },

  waf: {
    id: "waf",
    name: "AWS WAF",
    shortName: "AWS WAF",
    category: "Perimeter Web Security",
    desc: "Web application firewall protecting against bots, SQLi, and web exploits.",
    whatItIs:
      "A security perimeter deployed in front of CloudFront or ALB that inspects incoming HTTP traffic, blocking malicious bots, scrapers, and DDoS floods.",
    whenToUse:
      "To prevent malicious script kiddies from spamming registrations, ticket scalping, or executing SQL injection attacks.",
    pairsBestWith: ["Amazon CloudFront", "Elastic Load Balancer"],
    m2RiskIfMissing:
      "Exposes registration endpoints to automated bot floods and suspicious web attack traffic during peak traffic.",
    proTip: "Deploy WAF at the CloudFront edge to drop malicious requests before they consume backend bandwidth.",
  },
};

export const PALETTE_SERVICES_LIST = Object.values(SERVICES_CATALOG);
