# Deployment

The repository includes configuration for AWS Elastic Beanstalk (`Procfile`, `server.js`, `.ebextensions/`) and a `Dockerfile`. The commands below have not been re-run while writing this guide, so rehearse them before an event.

## AWS Elastic Beanstalk

```text
Browsers -> Elastic Beanstalk (nginx on EC2) -> Node app on port 3000 -> data/ on the instance
```

You need an AWS account, the AWS CLI with credentials, and the EB CLI.

```bash
eb init                                   # choose a region and a Node.js platform
eb create cloud-crisis --single           # one instance, no load balancer
eb setenv ADMIN_SECRET='<long random value>' JUDGE_SECRET='<another one>'
eb deploy
eb open
```

`.ebextensions` adds 2 GB of swap, because the app is built on the instance.

### Check it works

1. Open `/api/health` and expect `"status": "healthy"`.
2. Sign in at `/admin`.
3. Create a team on a second device and see it on `/display`.
4. Restart the app and check that the team is still there.
5. Reset the event.

### Before an event

- **HTTPS:** a single-instance environment serves plain HTTP, so passwords and phone numbers cross the network unencrypted. Put TLS in front of it.
- **One instance only.** Do not enable scaling to more than one.
- **Back up** from the admin console. Redeploying or replacing the instance loses `data/`.

### Tear down

```bash
eb terminate cloud-crisis
```

Then check the AWS console for leftovers: EC2 instances, Elastic IPs and the Elastic Beanstalk S3 bucket.

### Cost

You pay for the EC2 instance, its storage and its public IP for as long as the environment exists. Check current AWS pricing, set a budget alert, and terminate the environment after the event.

## Logs and monitoring

```bash
eb health                 # instance health
eb logs                   # recent server and nginx logs
eb ssh                    # shell on the instance, if you set up a key pair
```

`/api/health` is the app's health check. Elastic Beanstalk also shows CPU and request graphs in its console. During an event, keep the admin console and `eb health` open.

## Why a single instance

The live event is held in the server's memory and saved to its own disk. A load balancer with two instances would split teams across two separate events, so this setup uses `--single`. That keeps cost and setup low, and means an instance failure interrupts the event.

See [Troubleshooting](09-troubleshooting.md) if something fails.

## Docker

```bash
docker build -t cloud-crisis .
docker run -p 3000:3000 \
  -e ADMIN_SECRET='<value>' -e JUDGE_SECRET='<value>' \
  -v cloud-crisis-data:/app/data cloud-crisis
```
