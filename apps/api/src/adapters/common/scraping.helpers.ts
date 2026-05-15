import type {
  ExtractionContext,
  RawProductCandidate,
  SearchDocument,
} from "./scraping.types";

type JsonRecord = Record<string, unknown>;

const PRODUCT_KEYS = [
  "price",
  "prices",
  "listPrice",
  "bestPrice",
  "offerPrice",
  "salePrice",
  "priceRange",
  "priceInfo",
  "variants",
  "items",
  "productName",
  "displayName",
  "ecommerce",
  "seller",
  "availability",
];

export function extractCandidatesFromDocument(
  document: SearchDocument,
  context: ExtractionContext,
): RawProductCandidate[] {
  const payloads = extractJsonPayloads(document.html);
  const candidates = payloads.flatMap((payload) =>
    collectCandidatesFromUnknown(payload, context),
  );

  return dedupeCandidates(candidates).filter(
    (candidate) => candidate.name || candidate.url,
  );
}

export function rankCandidate(
  candidate: RawProductCandidate,
  query: string,
  internalName: string,
  brand?: string | null,
) {
  const queryText = [query, internalName, brand].filter(Boolean).join(" ");
  const haystack = normalizeText(
    [candidate.name, candidate.brand].filter(Boolean).join(" "),
  );
  const queryTokens = tokenize(queryText);

  let score = 0;
  for (const token of queryTokens) {
    if (haystack.includes(token)) {
      score += 3;
    }
  }

  if (brand && candidate.brand && normalizeText(candidate.brand).includes(normalizeText(brand))) {
    score += 4;
  }

  if (candidate.promoPrice != null || candidate.normalPrice != null) {
    score += 2;
  }

  if (candidate.availability === "available") {
    score += 1;
  }

  score += scoreMeasurementSignals(queryText, candidate.name, candidate.brand);

  return score;
}

export function normalizeAbsoluteUrl(baseUrl: string, url?: string | null) {
  if (!url) {
    return baseUrl;
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return new URL(url, `${baseUrl.replace(/\/$/, "")}/`).toString();
}

function extractJsonPayloads(html: string) {
  const payloads: unknown[] = [];

  const scriptRegex =
    /<script\b[^>]*?(?:type=["']application\/(?:ld\+json|json)["'][^>]*)?>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(scriptRegex)) {
    const content = match[1]?.trim();
    if (!content) {
      continue;
    }

    const parsed = safeJsonParse(content);
    if (parsed !== undefined) {
      payloads.push(parsed);
    }
  }

  const windowAssignments = [
    "__NEXT_DATA__",
    "__INITIAL_STATE__",
    "__PRELOADED_STATE__",
    "__APOLLO_STATE__",
    "__NUXT__",
  ];

  for (const variableName of windowAssignments) {
    const regex = new RegExp(
      `${escapeRegExp(variableName)}\\s*=\\s*(\\{[\\s\\S]*?\\}|\\[[\\s\\S]*?\\])\\s*;`,
      "g",
    );

    for (const match of html.matchAll(regex)) {
      const parsed = safeJsonParse(match[1]);
      if (parsed !== undefined) {
        payloads.push(parsed);
      }
    }
  }

  return payloads;
}

function collectCandidatesFromUnknown(
  value: unknown,
  context: ExtractionContext,
  depth = 0,
): RawProductCandidate[] {
  if (depth > 8 || value == null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) =>
      collectCandidatesFromUnknown(item, context, depth + 1),
    );
  }

  if (typeof value !== "object") {
    return [];
  }

  const record = value as JsonRecord;
  const candidates: RawProductCandidate[] = [];

  if (looksLikeProductRecord(record)) {
    candidates.push(toRawCandidate(record, context));
  }

  for (const child of Object.values(record)) {
    candidates.push(...collectCandidatesFromUnknown(child, context, depth + 1));
  }

  return candidates;
}

function looksLikeProductRecord(record: JsonRecord) {
  const keys = Object.keys(record);
  const hasProductSignal = PRODUCT_KEYS.some((key) => key in record);
  const hasNameSignal =
    "name" in record ||
    "productName" in record ||
    "displayName" in record ||
    "title" in record;

  return hasProductSignal && hasNameSignal && keys.length > 1;
}

function toRawCandidate(record: JsonRecord, context: ExtractionContext): RawProductCandidate {
  const normalPrice =
    pickNumber(record, [
      "normalPrice",
      "price",
      "listPrice",
      "referencePrice",
      "priceBeforeDiscount",
    ]) ?? extractNestedPrice(record, ["prices", "priceInfo", "offers"]);

  const promoPrice =
    pickNumber(record, [
      "promoPrice",
      "bestPrice",
      "offerPrice",
      "salePrice",
      "discountedPrice",
    ]) ?? extractNestedPromoPrice(record, ["prices", "priceInfo", "offers"]);

  return {
    name: pickString(record, ["name", "productName", "displayName", "title"]),
    brand: pickString(record, ["brand", "brandName"]),
    normalPrice,
    promoPrice,
    unitPriceText: extractUnitPrice(record),
    availability: extractAvailability(record),
    url: pickString(record, ["url", "link", "productUrl", "detailUrl", "slug"])
      ? normalizeMaybeRelativeUrl(
          context.baseUrl,
          pickString(record, ["url", "link", "productUrl", "detailUrl", "slug"]),
        )
      : null,
    raw: record,
  };
}

function extractNestedPrice(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const nested = record[key];
    if (!nested || typeof nested !== "object") {
      continue;
    }

    const value = pickNumber(nested as JsonRecord, [
      "price",
      "listPrice",
      "value",
      "amount",
    ]);
    if (value != null) {
      return value;
    }
  }

  return null;
}

function extractNestedPromoPrice(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const nested = record[key];
    if (!nested || typeof nested !== "object") {
      continue;
    }

    const value = pickNumber(nested as JsonRecord, [
      "bestPrice",
      "promoPrice",
      "salePrice",
      "lowPrice",
      "price",
    ]);
    if (value != null) {
      return value;
    }
  }

  return null;
}

function extractUnitPrice(record: JsonRecord) {
  return (
    pickString(record, [
      "unitPriceText",
      "pricePerUnitText",
      "measurementUnitText",
      "unitPrice",
    ]) ?? null
  );
}

function extractAvailability(record: JsonRecord): "available" | "unavailable" | "unknown" {
  const availability = pickString(record, [
    "availability",
    "availabilityStatus",
    "stockStatus",
  ]);

  if (!availability) {
    const stock = pickNumber(record, ["stock", "stockQuantity", "quantity"]);
    if (stock != null) {
      return stock > 0 ? "available" : "unavailable";
    }

    const available = pickBoolean(record, ["available", "isAvailable", "inStock"]);
    if (available != null) {
      return available ? "available" : "unavailable";
    }

    return "unknown";
  }

  const normalized = normalizeText(availability);
  if (
    normalized.includes("instock") ||
    normalized.includes("available") ||
    normalized.includes("disponible")
  ) {
    return "available";
  }

  if (
    normalized.includes("outofstock") ||
    normalized.includes("unavailable") ||
    normalized.includes("agotado") ||
    normalized.includes("nodisponible")
  ) {
    return "unavailable";
  }

  return "unknown";
}

function dedupeCandidates(candidates: RawProductCandidate[]) {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = `${normalizeText(candidate.name ?? "")}|${candidate.url ?? ""}|${candidate.normalPrice ?? ""}|${candidate.promoPrice ?? ""}`;
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function safeJsonParse(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function pickString(record: JsonRecord, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    if (value && typeof value === "object") {
      const nested: string | null = pickString(value as JsonRecord, [
        "name",
        "value",
      ]);
      if (nested) {
        return nested;
      }
    }
  }

  return null;
}

function pickNumber(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string") {
      const parsed = parsePrice(value);
      if (parsed != null) {
        return parsed;
      }
    }
  }

  return null;
}

function pickBoolean(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "boolean") {
      return value;
    }
  }

  return null;
}

function parsePrice(input: string) {
  const sanitized = input.replace(/[^\d.,-]/g, "");
  if (!sanitized) {
    return null;
  }

  const normalized = sanitized.includes(",") && sanitized.includes(".")
    ? sanitized.replace(/\./g, "").replace(",", ".")
    : sanitized.replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeMaybeRelativeUrl(baseUrl: string, value: string | null) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value, `${baseUrl.replace(/\/$/, "")}/`).toString();
  } catch {
    return null;
  }
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
}

function scoreMeasurementSignals(
  query: string,
  candidateName?: string | null,
  candidateBrand?: string | null,
) {
  const querySignals = extractMeasurementSignals(query);
  if (querySignals.length === 0) {
    return 0;
  }

  const candidateSignals = extractMeasurementSignals(
    [candidateName, candidateBrand].filter(Boolean).join(" "),
  );

  let score = 0;

  for (const querySignal of querySignals) {
    const exactMatch = candidateSignals.some(
      (candidateSignal) =>
        candidateSignal.kind === querySignal.kind &&
        candidateSignal.value === querySignal.value,
    );

    if (exactMatch) {
      score += 8;
      continue;
    }

    const conflictingMatch = candidateSignals.some(
      (candidateSignal) =>
        candidateSignal.kind === querySignal.kind &&
        candidateSignal.value !== querySignal.value,
    );

    if (conflictingMatch) {
      score -= 10;
    }
  }

  return score;
}

function extractMeasurementSignals(value: string) {
  const normalized = normalizeText(value);
  const signals: Array<{ kind: string; value: number }> = [];

  for (const match of normalized.matchAll(/\b(\d+)\s*(un|u|unidad|unidades)\b/g)) {
    signals.push({ kind: "units", value: Number(match[1]) });
  }

  for (const match of normalized.matchAll(/\b(\d+)\s*(rollo|rollos)\b/g)) {
    signals.push({ kind: "units", value: Number(match[1]) });
  }

  for (const match of normalized.matchAll(/\b(\d+)\s*(m|mt|mts|metro|metros)\b/g)) {
    signals.push({ kind: "length_m", value: Number(match[1]) });
  }

  for (const match of normalized.matchAll(/\b(\d+)\s*(kg|g|gr|grs)\b/g)) {
    const rawValue = Number(match[1]);
    const unit = match[2];
    const grams = unit === "kg" ? rawValue * 1000 : rawValue;
    signals.push({ kind: "weight_g", value: grams });
  }

  for (const match of normalized.matchAll(/\b(\d+)\s*(l|lt|lts|litro|litros|ml)\b/g)) {
    const rawValue = Number(match[1]);
    const unit = match[2];
    const milliliters = unit === "ml" ? rawValue : rawValue * 1000;
    signals.push({ kind: "volume_ml", value: milliliters });
  }

  return dedupeSignals(signals);
}

function dedupeSignals(signals: Array<{ kind: string; value: number }>) {
  const seen = new Set<string>();
  return signals.filter((signal) => {
    const key = `${signal.kind}:${signal.value}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
