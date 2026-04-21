// src/lib/elasticsearch/mappings.ts
// Denormalized product document optimized for search & filtering
// We store everything needed for listing/filtering in a single ES document
// to avoid joins and maximize read performance

export const PRODUCTS_MAPPING = {
  mappings: {
    properties: {
      id: { type: "keyword" },
      slug: { type: "keyword" },
      name: {
        type: "text",
        analyzer: "english",
        fields: {
          keyword: { type: "keyword" }, // for sorting
          autocomplete: {
            type: "text",
            analyzer: "autocomplete_analyzer",
          },
        },
      },
      description: { type: "text", analyzer: "english" },
      type: { type: "keyword" }, // "DIAMOND" | "GEMSTONE"
      price: { type: "double" },
      salePrice: { type: "double" },
      isActive: { type: "boolean" },
      isFeatured: { type: "boolean" },
      sku: { type: "keyword" },
      stock: { type: "integer" },

      // Primary image URL (denormalized for listing pages)
      primaryImage: { type: "keyword", index: false },

      // All images
      images: {
        type: "nested",
        properties: {
          url: { type: "keyword", index: false },
          altText: { type: "text" },
          position: { type: "integer" },
        },
      },

      // Diamond-specific attributes (flattened for faceting)
      // Stored as top-level fields for efficient aggregations
      "attributes.carat": { type: "float" },
      "attributes.cut": { type: "keyword" },
      "attributes.color": { type: "keyword" },
      "attributes.clarity": { type: "keyword" },
      "attributes.shape": { type: "keyword" },
      "attributes.fluorescence": { type: "keyword" },
      "attributes.certificate": { type: "keyword" },
      "attributes.mmLength": { type: "float" },
      "attributes.mmWidth": { type: "float" },
      "attributes.mmDepth": { type: "float" },

      // Gemstone-specific attributes
      "attributes.species": { type: "keyword" },
      "attributes.variety": { type: "keyword" },
      "attributes.origin": { type: "keyword" },
      "attributes.treatment": { type: "keyword" },

      // Raw attributes blob for display
      attributes: { type: "object", enabled: true },

      createdAt: { type: "date" },
      updatedAt: { type: "date" },
    },
  },
  settings: {
    number_of_shards: 3, // scale horizontally
    number_of_replicas: 1,
    analysis: {
      analyzer: {
        autocomplete_analyzer: {
          tokenizer: "autocomplete_tokenizer",
          filter: ["lowercase"],
        },
        english: {
          tokenizer: "standard",
          filter: ["lowercase", "english_stop", "english_stemmer"],
        },
      },
      tokenizer: {
        autocomplete_tokenizer: {
          type: "edge_ngram",
          min_gram: 2,
          max_gram: 20,
          token_chars: ["letter", "digit"],
        },
      },
      filter: {
        english_stop: {
          type: "stop",
          stopwords: "_english_",
        },
        english_stemmer: {
          type: "stemmer",
          language: "english",
        },
      },
    },
  },
};
