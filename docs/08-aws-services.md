# The 12 services

Generated from the text players see in the game (`lib/constants/services-catalog.ts`). It is teaching material for this simulation, not AWS documentation.

## Amazon Route 53

**Category:** DNS & Ingress

Translates human-friendly domain names like 'campus-event.edu' into IP addresses to route student web browsers to your cloud infrastructure.

**When to use it:** Use as your top-level entry point so students across campus can find and connect to your event platform reliably.

**Tip:** Route 53 latency and failover routing help absorb regional network spikes.

## Amazon CloudFront

**Category:** Content Delivery Network (CDN)

A distributed edge caching layer that stores copies of images, CSS, JavaScript, and HTML close to users so backend servers don't get flooded.

**When to use it:** Crucial for serving event banners, static web pages, and attendee photo uploads without choking application servers.

**Tip:** Pair CloudFront with S3 for static assets, and with ALB for dynamic API requests.

## Amazon S3

**Category:** Durable Object Storage

Serverless cloud storage designed to store and protect any amount of data — ideal for media files, uploaded team photos, and static website backups.

**When to use it:** Whenever students upload pictures, avatars, documents, or event files that must not be stored on ephemeral server hard drives.

**Tip:** Point CloudFront to an S3 bucket for ultra-fast, cheap image delivery.

## Amazon EC2

**Category:** Compute (Virtual Servers)

Virtual servers running your application code, web frameworks (Node.js, Python FastAPI, Go, Django), and business logic.

**When to use it:** When you need continuous, dedicated compute power to handle complex registration logic, real-time leaderboard calculations, and student sessions.

**Tip:** Never expose raw EC2 instances directly to the public internet — place them behind an ALB and Auto Scaling group.

## AWS Lambda

**Category:** Serverless Compute

Serverless compute that automatically scales in milliseconds in response to events (e.g. form submission, file upload). Only runs when invoked.

**When to use it:** For event-driven microservices: processing badge photos, sending verification emails, or serving lightweight REST APIs during registration bursts.

**Tip:** Lambda pairs exceptionally well with DynamoDB for ultra-low latency serverless endpoints.

## Elastic Load Balancer (ALB)

**Category:** Networking & Load Distribution

A managed traffic dispatcher that spreads incoming attendee requests evenly across multiple EC2 instances and availability zones, performing health checks.

**When to use it:** Essential whenever running more than one backend instance. Ensures no single server crashes under disproportionate load.

**Tip:** ALB performs automatic health checks to route students away from dying instances.

## EC2 Auto Scaling

**Category:** Elasticity & Resilience

A dynamic management layer that monitors CPU/traffic and automatically launches new EC2 instances during registration rushes, terminating them when traffic cools.

**When to use it:** Vital for campus events where attendance spikes unpredictably (e.g. registration gates opening at 9:00 AM).

**Tip:** Pair Auto Scaling with CloudWatch alarms to trigger proactive scaling before latency spikes.

## Amazon RDS

**Category:** Relational Database

A managed SQL database that handles backups, patch management, replication, and ACID transactions for structured event records.

**When to use it:** When managing structured student registrations, team rosters, check-in tables, and transactional financial records requiring relational integrity.

**Tip:** Enable read replicas if event attendees frequently query live registration status.

## Amazon DynamoDB

**Category:** Managed NoSQL Database

A serverless key-value and document database that scales horizontally to handle millions of reads and writes per second with zero maintenance.

**When to use it:** For real-time event leaderboards, user session tokens, QR code check-ins, and high-frequency live scoring updates.

**Tip:** DynamoDB requires no connection pooling and scales effortlessly alongside Lambda.

## AWS IAM

**Category:** Identity & Security

Defines granular permissions, security roles, and access credentials so services can communicate securely without hardcoding secret API keys.

**When to use it:** To allow your EC2 instances to upload photos to S3 and query databases securely using IAM roles.

**Tip:** Always follow the principle of least privilege: only grant permissions each service genuinely needs.

## Amazon CloudWatch

**Category:** Observability & Telemetry

An observability suite that monitors CPU utilization, network I/O, error response codes (4xx/5xx), and application logs across your cloud infrastructure.

**When to use it:** Essential for operations: alerting engineers when response times spike, memory exhausts, or servers crash.

**Tip:** Observability is the only way to know WHICH tier is failing when traffic spikes.

## AWS WAF

**Category:** Perimeter Web Security

A security perimeter deployed in front of CloudFront or ALB that inspects incoming HTTP traffic, blocking malicious bots, scrapers, and DDoS floods.

**When to use it:** To prevent malicious script kiddies from spamming registrations, ticket scalping, or executing SQL injection attacks.

**Tip:** Deploy WAF at the CloudFront edge to drop malicious requests before they consume backend bandwidth.
