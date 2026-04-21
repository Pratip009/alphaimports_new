// src/lib/elasticsearch/client.ts
import { Client } from "@elastic/elasticsearch";

const globalForES = globalThis as unknown as {
  esClient: Client | undefined;
};

export const esClient =
  globalForES.esClient ??
  new Client({
    node: process.env.ELASTICSEARCH_URL || "http://localhost:9200",
    auth:
      process.env.ELASTICSEARCH_USERNAME && process.env.ELASTICSEARCH_PASSWORD
        ? {
            username: process.env.ELASTICSEARCH_USERNAME,
            password: process.env.ELASTICSEARCH_PASSWORD,
          }
        : undefined,
    // In production, add TLS config here
  });

if (process.env.NODE_ENV !== "production") {
  globalForES.esClient = esClient;
}

export const PRODUCTS_INDEX =
  process.env.ELASTICSEARCH_INDEX_PRODUCTS || "products";

export default esClient;
