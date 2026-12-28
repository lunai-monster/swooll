#!/bin/sh
# Runs inside LocalStack once S3 is up.
set -e
awslocal s3 mb s3://swooll-dev
awslocal s3api put-bucket-cors --bucket swooll-dev --cors-configuration '{
  "CORSRules": [{"AllowedOrigins": ["*"], "AllowedMethods": ["GET", "PUT"], "AllowedHeaders": ["*"]}]
}'
