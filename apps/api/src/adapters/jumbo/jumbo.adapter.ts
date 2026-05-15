import { Injectable } from "@nestjs/common";

import { rankCandidate, normalizeAbsoluteUrl } from "../common/scraping.helpers";
import { ScrapingHttpClient } from "../common/scraping-http.client";
import type {
  RawProductCandidate,
  SearchDocument,
} from "../common/scraping.types";
import { HtmlStoreAdapter } from "../contracts/html-store.adapter";
import type {
  NormalizedSearchResult,
  SearchProductInput,
} from "../contracts/supermarket-adapter.interface";

@Injectable()
export class JumboAdapter extends HtmlStoreAdapter {
  constructor(httpClient: ScrapingHttpClient) {
    super("jumbo", httpClient);
  }

  protected getRequestConfig() {
    return {
      searchUrlTemplate: "/busqueda?ft={query}",
      defaultHeaders: {
        Referer: "https://www.jumbo.cl/",
      },
    };
  }

  async search(input: SearchProductInput): Promise<NormalizedSearchResult[]> {
    if (input.requestDelayMs > 0) {
      await sleep(input.requestDelayMs);
    }

    const document = await this.httpClient.getDocument(
      `https://www.jumbo.cl/busqueda?ft=${encodeURIComponent(input.searchTerm)}`,
      input.timeoutMs,
      {
        Referer: "https://www.jumbo.cl/",
        ...this.resolveHeaders(input),
      },
    );

    const candidates = this.extractCandidates(document, input);
    if (candidates.length === 0) {
      return [];
    }

    const ranked = candidates
      .filter((candidate) => Boolean(candidate.url))
      .map((candidate) => ({
        candidate,
        score: rankCandidate(
          candidate,
          input.searchTerm,
          input.productContext.internalName,
          input.productContext.brand,
        ),
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, input.maxResults);

    return ranked.map(({ candidate, score }) => ({
      matchedName: candidate.name ?? input.productContext.internalName,
      normalPrice: candidate.normalPrice,
      promoPrice: candidate.promoPrice,
      unitPriceText: candidate.unitPriceText ?? null,
      productUrl: normalizeAbsoluteUrl("https://www.jumbo.cl", candidate.url),
      availability: candidate.availability ?? "unknown",
      rawPayload: {
        adapterCode: this.code,
        strategy: "jumbo-search-page",
        request: {
          searchTerm: input.searchTerm,
          documentUrl: document.url,
          httpStatus: document.status,
          fetchedAt: document.fetchedAt,
        },
        score,
        candidate: candidate.raw,
      },
    }));
  }

  protected extractCandidates(
    document: SearchDocument,
    input: SearchProductInput,
  ): RawProductCandidate[] {
    const reactQuery = extractJumboReactQueryCandidates(document.html, "https://www.jumbo.cl");
    const structured = super.extractCandidates(document, {
      ...input,
      storeBaseUrl: "https://www.jumbo.cl",
    });

    const visible = extractJumboVisibleCandidates(document.html, "https://www.jumbo.cl");
    const textBlocks = extractJumboTextCandidates(document.html, document.url);
    return [...reactQuery, ...structured, ...visible, ...textBlocks];
  }
}

function extractJumboReactQueryCandidates(html: string, baseUrl: string) {
  const stateMatch = html.match(
    /<script type="application\/json" id="__REACT_QUERY_STATE__">([\s\S]*?)<\/script>/i,
  );

  if (!stateMatch?.[1]) {
    return [];
  }

  try {
    const parsed = JSON.parse(decodeHtml(stateMatch[1]));
    const products = collectProductsFromReactQuery(parsed);

    return dedupeVisibleCandidates(
      products
        .map((product) => toJumboReactCandidate(product, baseUrl))
        .filter((candidate) => candidate !== null),
    );
  } catch {
    return [];
  }
}

function extractJumboVisibleCandidates(html: string, baseUrl: string) {
  const candidates: RawProductCandidate[] = [];
  const anchorRegex = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorRegex)) {
    const href = match[1];
    const text = decodeHtml(stripTags(match[2]))
      .replace(/\s+/g, " ")
      .trim();

    const parsed = parseJumboAnchorText(text);
    if (!parsed) {
      continue;
    }

    candidates.push({
      name: parsed.name,
      brand: parsed.brand,
      normalPrice: parsed.normalPrice,
      promoPrice: parsed.promoPrice,
      unitPriceText: parsed.unitPriceText,
      availability: parsed.availability,
      url: normalizeAbsoluteUrl(baseUrl, href),
      raw: {
        source: "jumbo-visible-anchor",
        href,
        text,
      },
    });
  }

  return dedupeVisibleCandidates(candidates);
}

function extractJumboTextCandidates(html: string, searchUrl: string) {
  const text = decodeHtml(stripTags(html)).replace(/\s+/g, " ").trim();
  const sections = text
    .split(/Agregar a Mis listas/gi)
    .map((section) => section.trim())
    .filter((section) => section.includes("$"));

  const candidates: RawProductCandidate[] = [];

  for (const section of sections) {
    const parsed = parseJumboTextSection(section);
    if (!parsed) {
      continue;
    }

    candidates.push({
      name: parsed.name,
      brand: parsed.brand,
      normalPrice: parsed.normalPrice,
      promoPrice: parsed.promoPrice,
      unitPriceText: parsed.unitPriceText,
      availability: parsed.availability,
      url: null,
      raw: {
        source: "jumbo-text-section",
        section,
      },
    });
  }

  return dedupeVisibleCandidates(candidates);
}

function collectProductsFromReactQuery(value: unknown, depth = 0): Array<Record<string, unknown>> {
  if (depth > 8 || value == null) {
    return [];
  }

  if (Array.isArray(value)) {
    const looksLikeProductsArray =
      value.length > 0 &&
      value.every(
        (item) =>
          item &&
          typeof item === "object" &&
          ("slug" in item || "productId" in item || "brand" in item),
      );

    if (looksLikeProductsArray) {
      return value as Array<Record<string, unknown>>;
    }

    return value.flatMap((item) => collectProductsFromReactQuery(item, depth + 1));
  }

  if (typeof value !== "object") {
    return [];
  }

  const record = value as Record<string, unknown>;
  return Object.values(record).flatMap((child) =>
    collectProductsFromReactQuery(child, depth + 1),
  );
}

function toJumboReactCandidate(
  product: Record<string, unknown>,
  baseUrl: string,
): RawProductCandidate | null {
  const slug = asString(product.slug);
  const brand = asString(product.brand);
  const name =
    asString(product.name) ??
    asString(product.displayName) ??
    asString(product.productName) ??
    buildNameFromBrandAndDescription(brand, asString(product.description)) ??
    null;

  if (!name && !slug) {
    return null;
  }

  const items = Array.isArray(product.items)
    ? (product.items as Array<Record<string, unknown>>)
    : [];
  const firstItem = items[0];

  const normalPrice =
    asNumber(product.listPrice) ??
    asNumber(firstItem?.listPrice) ??
    asNumber(firstItem?.price) ??
    null;
  const promoPrice =
    asNumber(product.price) ??
    asNumber(product.bestPrice) ??
    asNumber(firstItem?.price) ??
    null;

  const unitPriceText = buildJumboUnitPrice(product, firstItem);

  return {
    name: name ?? slug?.replace(/-/g, " ") ?? null,
    brand,
    normalPrice,
    promoPrice,
    unitPriceText,
    availability: deriveAvailability(firstItem, product),
    url: slug ? `${baseUrl}/${slug}/p` : null,
    raw: {
      source: "jumbo-react-query-state",
      product,
    },
  };
}

function parseJumboAnchorText(text: string) {
  const cleaned = text
    .replace(/\bAgregar a Mis listas\b/gi, "")
    .replace(/\bAgregar\b/gi, "")
    .replace(/\bPatrocinado\b/gi, "")
    .replace(/\bExclusivo online\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned.includes("$")) {
    return null;
  }

  const prices = [...cleaned.matchAll(/\$([\d.]+)/g)].map((match) =>
    parseChileanPrice(match[1]),
  );

  if (prices.length === 0) {
    return null;
  }

  const detail = cleanupDetailText(
    cleaned.replace(/^\d+% dcto\./i, "").replace(/Lleva \d+ por \$[\d.]+/i, ""),
  );

  if (!detail) {
    return null;
  }

  let promoPrice: number | null = null;
  let normalPrice: number | null = null;
  let unitPriceText: string | null = null;

  if (prices.length >= 2) {
    promoPrice = prices[0];
    normalPrice = prices[1];
  } else {
    normalPrice = prices[0];
  }

  const unitPriceMatch = cleaned.match(/\$[\d.]+\s*x\s*([^\$]+?)\s/i);
  if (unitPriceMatch) {
    unitPriceText = unitPriceMatch[1].trim();
  }

  return {
    name: detail.name,
    brand: detail.brand,
    normalPrice,
    promoPrice,
    unitPriceText,
    availability: detail.availability,
  };
}

function parseJumboTextSection(section: string) {
  const prices = [...section.matchAll(/\$([\d.]+)/g)].map((match) =>
    parseChileanPrice(match[1]),
  );

  if (prices.length === 0) {
    return null;
  }

  const unitPriceMatch = section.match(/\$([\d.]+)\s*x\s*([a-z]+)/i);
  const unitPriceText = unitPriceMatch
    ? `$${unitPriceMatch[1]} x ${unitPriceMatch[2]}`
    : null;

  const cleaned = section
    .replace(/\bPatrocinado\b/gi, " ")
    .replace(/\bOferta\b/gi, " ")
    .replace(/\bExclusivo online\b/gi, " ")
    .replace(/\d+% dcto\./gi, " ")
    .replace(/\$[\d.]+(\s*x\s*[a-z]+)?/gi, " ")
    .replace(/\bPágina \d+ de \d+\b/gi, " ")
    .replace(/\bAgregar\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const detail = cleanupDetailText(cleaned);
  if (!detail) {
    return null;
  }

  return {
    name: detail.name,
    brand: detail.brand,
    normalPrice: prices.length >= 2 ? prices[1] : prices[0],
    promoPrice: prices.length >= 2 ? prices[0] : null,
    unitPriceText,
    availability: detail.availability,
  };
}

function buildJumboUnitPrice(
  product: Record<string, unknown>,
  item?: Record<string, unknown>,
) {
  const ppumPrice = asNumber(item?.ppumPrice) ?? asNumber(product.ppumPrice);
  const unit = asString(item?.ppumMeasurementUnit) ?? asString(product.ppumMeasurementUnit);

  if (ppumPrice != null && unit) {
    return `$${Math.round(ppumPrice)} x ${unit}`;
  }

  return null;
}

function cleanupDetailText(detail: string) {
  const availability: "available" | "unavailable" = /agotado/i.test(detail)
    ? "unavailable"
    : "available";

  const normalized = detail
    .replace(/\bAgotado\b/gi, "")
    .replace(/\$[\d.]+(\s*x\s*[^\$]+)?/gi, " ")
    .replace(/\d+% dcto\./gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return null;
  }

  const tokens = normalized.split(" ");
  if (tokens.length < 2) {
    return null;
  }

  const brand = tokens[0];
  return {
    name: normalized,
    brand,
    availability,
  };
}

function parseChileanPrice(value: string) {
  const parsed = Number(value.replace(/\./g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function stripTags(value: string) {
  return value.replace(/<[^>]+>/g, " ");
}

function decodeHtml(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function dedupeVisibleCandidates(candidates: RawProductCandidate[]) {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = `${candidate.name ?? ""}|${candidate.url ?? ""}|${candidate.normalPrice ?? ""}|${candidate.promoPrice ?? ""}`;
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function asString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function deriveAvailability(
  item?: Record<string, unknown>,
  product?: Record<string, unknown>,
): "available" | "unavailable" | "unknown" {
  const stock = item?.stock ?? product?.stock;
  if (typeof stock === "boolean") {
    return stock ? "available" : "unavailable";
  }

  return "unknown";
}

function buildNameFromBrandAndDescription(brand: string | null, description: string | null) {
  if (!brand && !description) {
    return null;
  }

  if (!brand) {
    return description;
  }

  if (!description) {
    return brand;
  }

  return `${brand} ${description}`.trim();
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
