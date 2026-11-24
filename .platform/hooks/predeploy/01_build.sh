#!/bin/bash
set -e
echo "Executing Next.js build hook in /var/app/staging..."
cd /var/app/staging
npx next build
