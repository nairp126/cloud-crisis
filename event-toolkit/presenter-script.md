# Presenter script

A beginner-friendly script, adapted from the one written for the UPES kickoff. Replace the bracketed parts.

## Opening

> How many of you have used Instagram, Netflix or YouTube today? Have you wondered what happens when millions of people use them at once, or when something fails? Today you will not only listen. You will design a system, face a crisis and try to save it.

## Your community

> [Introduce your group.] You do not need to know cloud computing. You need curiosity. We learn by building.

## What is cloud computing?

> Suppose you want a website for your college fest. You need somewhere to run it, somewhere to store images and somewhere to save registrations. Instead of buying computers, you can rent these over the internet when you need them. AWS is one of the platforms that offers this.

## The problem

> At first 500 students use the site and all is well. Then the event becomes popular and thousands arrive. How do you build something that copes?

## The services

| Service | Say |
|---|---|
| Route 53 | A phonebook for the internet: it points users to your application |
| CloudFront | Keeps copies of posters and pages close to users, so the server is not asked every time |
| EC2 | A computer in the cloud that runs your code |
| Load balancer | Several billing counters in a supermarket, with shoppers spread between them |
| Lambda | Runs code when needed, without you managing servers |
| S3 | Storage for files such as posters and uploads |
| RDS | A managed relational database, for records such as registrations |
| DynamoDB | A NoSQL database for fast, scalable access, such as a live leaderboard |
| Auto Scaling | Adds and removes servers as demand changes |
| WAF | Filters malicious web requests |
| IAM | Controls who and what has permission |
| CloudWatch | Metrics, logs and alarms, so you can find out why something is slow |

Quick check: *10,000 students download the same poster. Which service reduces repeated requests to your server?* (CloudFront.)

## Putting it together

> A request arrives, may pass through a content delivery layer or load balancer, and is handled by EC2 or Lambda. Files go to S3, records go to a database. Monitoring tells you if it is healthy, and security controls protect it. A cloud application is several parts working together.

## Build

> Each team uses one laptop, and everyone should help decide. You have 13 minutes. How will students reach the application? Where is information stored? How will requests be handled, protected and monitored? Do not pick every service: choose what you need. Begin.

## Incident

> Your application has gone viral. 500 users are now 50,000. Some see slow pages, others cannot register. Can you save it?

## Break

> You have 10 Cloud Tokens and 10 minutes. Find what is failing, decide what is most urgent, fix that, and explain why. You cannot buy everything.

## Debrief

> Some of you spread traffic, some added capacity, some reduced requests to the backend. There is rarely one right answer. A good engineer does not just add more technology, but understands the problem and picks the right fix.

## Close

> [Thank your organizers, faculty and volunteers.] When something breaks, find out why, learn from it and build it better.
