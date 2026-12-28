#!/bin/sh
set -e
awslocal s3 mb s3://swooll-dev
awslocal s3api put-bucket-cors --bucket swooll-dev --cors-configuration '{
  "CORSRules": [{"AllowedOrigins": ["*"], "AllowedMethods": ["GET", "PUT"], "AllowedHeaders": ["*"]}]
}'
