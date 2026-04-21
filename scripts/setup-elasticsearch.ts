// scripts/setup-elasticsearch.ts
// Run once to create the products index with proper mappings.
// Usage: npx tsx scripts/setup-elasticsearch.ts

import { esClient, PRODUCTS_INDEX } from "../src/lib/elasticsearch/client";
import { PRODUCTS_MAPPING } from "../src/lib/elasticsearch/mappings";

async function setup() {
  console.log(`Setting up Elasticsearch index: ${PRODUCTS_INDEX}`);

  try {
    const exists = await esClient.indices.exists({ index: PRODUCTS_INDEX });

    if (exists) {
      console.log("Index already exists. Updating mappings...");
      // Update mappings (can add fields but not remove/change types)
      await esClient.indices.putMapping({
        index: PRODUCTS_INDEX,
        ...PRODUCTS_MAPPING.mappings,
      });
      console.log("✓ Mappings updated");
    } else {
      console.log("Creating index...");
      await esClient.indices.create({
        index: PRODUCTS_INDEX,
        ...PRODUCTS_MAPPING,
      });
      console.log(`✓ Index '${PRODUCTS_INDEX}' created successfully`);
    }

    // Verify
    const info = await esClient.indices.get({ index: PRODUCTS_INDEX });
    console.log("Index info:", JSON.stringify(info, null, 2));
  } catch (error) {
    console.error("Setup failed:", error);
    process.exit(1);
  }
}

setup();
