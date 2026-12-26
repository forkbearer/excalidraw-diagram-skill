// Only fetch curated documentation endpoints. A user query never becomes a URL.
const aws = "https://docs.aws.amazon.com/",
  google = "https://docs.cloud.google.com/";
const topics = [
  [
    /rate[ -]?limit|throttl/i,
    [
      [
        "AWS API Gateway",
        aws +
          "apigateway/latest/developerguide/api-gateway-request-throttling.html",
        /token bucket/i,
        "ref-aws",
      ],
      [
        "Google Cloud Armor",
        google + "armor/docs/rate-limiting-overview",
        /rate limiting threshold/i,
      ],
      [
        "Envoy",
        "https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/local_rate_limit_filter",
        /token bucket/i,
      ],
    ],
  ],
  [
    /cache|redis/i,
    [
      [
        "AWS ElastiCache",
        aws + "AmazonElastiCache/latest/dg/WhatIs.html",
        /cache/i,
        "cache-ref-cacheaws",
      ],
      [
        "Google Memorystore",
        google + "memorystore/docs/redis/redis-overview",
        /redis/i,
        "cache-ref-cachegc",
      ],
      [
        "Redis",
        "https://redis.io/docs/latest/develop/data-types/",
        /data types/i,
      ],
    ],
  ],
  [
    /s3|object storage/i,
    [
      [
        "Amazon S3",
        aws + "AmazonS3/latest/userguide/Welcome.html",
        /object/i,
        "storage-ref-s3ref",
      ],
      [
        "Google Cloud Storage",
        google + "storage/docs/introduction",
        /object/i,
        "storage-ref-gcsref",
      ],
    ],
  ],
  [
    /dns/i,
    [
      [
        "Amazon Route 53",
        aws + "Route53/latest/DeveloperGuide/Welcome.html",
        /dns/i,
        "dns-ref-route",
      ],
      ["Google Cloud DNS", google + "dns/docs/overview", /dns/i, "dns-ref-dns"],
    ],
  ],
  [
    /api gateway/i,
    [
      [
        "AWS API Gateway",
        aws + "apigateway/latest/developerguide/welcome.html",
        /api/i,
        "ref-aws",
      ],
      [
        "Google API Gateway",
        google + "api-gateway/docs/about-api-gateway",
        /api/i,
        "ref-gc",
      ],
    ],
  ],
  [
    /queue|messag/i,
    [
      [
        "Amazon SQS",
        aws + "AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html",
        /queue/i,
      ],
      ["Google Pub/Sub", google + "pubsub/docs/overview", /message/i],
    ],
  ],
  [
    /load balanc/i,
    [
      [
        "Elastic Load Balancing",
        aws +
          "elasticloadbalancing/latest/userguide/what-is-load-balancing.html",
        /traffic/i,
      ],
      [
        "Cloud Load Balancing",
        google + "load-balancing/docs/load-balancing-overview",
        /traffic/i,
      ],
    ],
  ],
  [
    /cdn/i,
    [
      [
        "Amazon CloudFront",
        aws + "AmazonCloudFront/latest/DeveloperGuide/Introduction.html",
        /content/i,
      ],
      ["Cloud CDN", google + "cdn/docs/overview", /content/i],
    ],
  ],
  [
    /database|sql/i,
    [
      [
        "Amazon RDS",
        aws + "AmazonRDS/latest/UserGuide/Welcome.html",
        /database/i,
      ],
      ["Google Cloud SQL", google + "sql/docs/introduction", /database/i],
    ],
  ],
  [
    /worker|function/i,
    [
      ["AWS Lambda", aws + "lambda/latest/dg/welcome.html", /compute|code/i],
      [
        "Cloud Run",
        google + "run/docs/overview/what-is-cloud-run",
        /container/i,
      ],
    ],
  ],
  [
    /server|compute/i,
    [
      ["Amazon EC2", aws + "AWSEC2/latest/UserGuide/concepts.html", /compute/i],
      ["Compute Engine", google + "compute/docs/overview", /machine/i],
    ],
  ],
];
exports.documents = async (name) => {
  const entries = topics.find(([pattern]) => pattern.test(name))?.[1] || [];
  const results = await Promise.allSettled(
    entries.map(async ([title, url, pattern, ref]) => {
      const response = await fetch(url, { signal: AbortSignal.timeout(11000) });
      if (!response.ok) throw Error("Unavailable");
      const paragraphs = Array.from(
        (await response.text()).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi),
        (m) =>
          m[1]
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/\s+/g, " ")
            .trim(),
      );
      const excerpt = paragraphs.find((p) => p.length > 45 && pattern.test(p));
      if (!excerpt) throw Error("Missing relevant paragraph");
      return {
        title,
        url,
        ref,
        provider: "Official documentation",
        summary:
          excerpt.split(" ").slice(0, 24).join(" ") +
          (excerpt.split(" ").length > 24 ? "…" : ""),
      };
    }),
  );
  return results.filter((r) => r.status === "fulfilled").map((r) => r.value);
};
