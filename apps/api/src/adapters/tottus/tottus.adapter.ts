import { Injectable } from "@nestjs/common";

import { BrowserScrapingClient } from "../common/browser-scraping.client";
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
export class TottusAdapter extends HtmlStoreAdapter {
  constructor(
    httpClient: ScrapingHttpClient,
    private readonly browserClient: BrowserScrapingClient,
  ) {
    super("tottus", httpClient);
  }

  protected getRequestConfig() {
    return {
      searchUrlTemplate: "/tottus-cl/search?Ntt={query}",
      defaultHeaders: {
        Referer: "https://www.tottus.cl/tottus-cl",
      },
    };
  }

  async search(input: SearchProductInput): Promise<NormalizedSearchResult[]> {
    if (input.requestDelayMs > 0) {
      await sleep(input.requestDelayMs);
    }

    const searchUrl = `https://www.tottus.cl/tottus-cl/buscar?Ntt=${encodeURIComponent(input.searchTerm)}`;
    let document: SearchDocument;
    let requestMode: "http" | "browser" = "http";

    try {
      document = await this.httpClient.getDocument(searchUrl, input.timeoutMs, {
        Referer: "https://www.tottus.cl/tottus-cl",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        ...this.resolveHeaders(input),
      });
    } catch {
      requestMode = "browser";
      document = await this.browserClient.getDocument(searchUrl, input.timeoutMs, {
        headers: {
          Referer: "https://www.tottus.cl/tottus-cl",
        },
        waitAfterLoadMs: 2_000,
      });
    }

    let candidates = this.extractCandidates(document, input);

    if (candidates.length === 0) {
      requestMode = "browser";
      document = await this.browserClient.getDocument(searchUrl, input.timeoutMs, {
        headers: {
          Referer: "https://www.tottus.cl/tottus-cl",
        },
        waitAfterLoadMs: 2_000,
      });
      candidates = this.extractCandidates(document, input);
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

    if (ranked.length === 0) {
      return [];
    }

    return ranked.map(({ candidate, score }) => ({
      matchedName: candidate.name ?? input.productContext.internalName,
      normalPrice: candidate.normalPrice,
      promoPrice: candidate.promoPrice,
      unitPriceText: candidate.unitPriceText ?? null,
      productUrl: normalizeAbsoluteUrl("https://www.tottus.cl", candidate.url),
      availability: candidate.availability ?? "unknown",
      rawPayload: {
        adapterCode: this.code,
        strategy: "tottus-search-page",
        request: {
          searchTerm: input.searchTerm,
          mode: requestMode,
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
    return extractTottusNextDataCandidates(document.html, "https://www.tottus.cl");
  }
}

function extractTottusNextDataCandidates(html: string, baseUrl: string) {
  const match = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i,
  );

  if (!match?.[1]) {
    return [];
  }

  try {
    const parsed = JSON.parse(match[1]) as {
      props?: {
        pageProps?: {
          results?: Array<Record<string, unknown>>;
        };
      };
    };

    const results = parsed.props?.pageProps?.results;
    if (!Array.isArray(results)) {
      return [];
    }

    return dedupeCandidates(
      results
        .map((product) => toTottusNextDataCandidate(product, baseUrl))
        .filter((candidate): candidate is RawProductCandidate => candidate !== null),
    );
  } catch {
    return [];
  }
}

function extractTottusVisibleCandidates(html: string, baseUrl: string) {
  const text = decodeHtml(stripTags(html)).replace(/\s+/g, " ").trim();
  const sections = text
    .split(/Oferta todo medio de pago/gi)
    .map((section) => section.trim())
    .filter((section) => section.includes("$"));

  const candidates: RawProductCandidate[] = [];

  for (const section of sections) {
    const parsed = parseTottusSection(section);
    if (!parsed) {
      continue;
    }

    candidates.push({
      name: parsed.name,
      brand: parsed.brand,
      normalPrice: parsed.normalPrice,
      promoPrice: parsed.promoPrice,
      unitPriceText: parsed.unitPriceText,
      availability: "available",
      url: parsed.url ? normalizeAbsoluteUrl(baseUrl, parsed.url) : null,
      raw: {
        source: "tottus-visible-text",
        section,
      },
    });
  }

  return dedupeCandidates(candidates);
}

function toTottusNextDataCandidate(
  product: Record<string, unknown>,
  baseUrl: string,
): RawProductCandidate | null {
  const name = asString(product.displayName) ?? asString(product.name);
  const brand = asString(product.brand);
  const url = asString(product.url);
  const prices = Array.isArray(product.prices)
    ? (product.prices as Array<Record<string, unknown>>)
    : [];

  if (!name || !url || !isTottusProductUrl(url)) {
    return null;
  }

  let promoPrice: number | null = null;
  let normalPrice: number | null = null;
  let unitPriceText: string | null = null;

  for (const priceEntry of prices) {
    const price = parseTottusPriceEntry(priceEntry.price);
    const crossed = Boolean(priceEntry.crossed);
    const pum = asRecord(priceEntry.pum);

    if (pum && unitPriceText == null) {
      const pumValue = parseTottusPriceEntry(pum.price);
      const pumSymbol = asString(pum.symbol) ?? "$ ";
      const pumLabel = asString(pum.label);
      if (pumValue != null && pumLabel) {
        unitPriceText = `${pumSymbol}${formatTottusPrice(pumValue)} x ${pumLabel}`.trim();
      }
    }

    if (price == null) {
      continue;
    }

    if (crossed) {
      normalPrice = price;
      continue;
    }

    promoPrice ??= price;
  }

  if (normalPrice == null) {
    normalPrice = promoPrice;
  }

  return {
    name,
    brand,
    normalPrice,
    promoPrice: promoPrice !== normalPrice ? promoPrice : null,
    unitPriceText,
    availability: "available",
    url: normalizeAbsoluteUrl(baseUrl, url),
    raw: {
      source: "tottus-next-data",
      product,
    },
  };
}

function parseTottusSection(section: string) {
  const prices = [...section.matchAll(/\$([\d.]+)/g)].map((match) =>
    parseChileanPrice(match[1]),
  );
  if (prices.length === 0) {
    return null;
  }

  const normalized = section
    .replace(/\$[\d.]+/g, " ")
    .replace(/\bc\/u\b/gi, " ")
    .replace(/\bPrecio normal:\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const lines = normalized.split(/(?=[A-ZÁÉÍÓÚÑ]{2,})/).map((line) => line.trim());
  const brand = lines.find((line) => /^[A-ZÁÉÍÓÚÑ0-9\s&.-]{2,}$/.test(line) && line.length < 40) ?? null;
  const name = lines.find((line) => /papel|hig|roll|hoja|mts|m\b/i.test(line)) ?? normalized;

  return {
    name,
    brand,
    promoPrice: prices[0] ?? null,
    normalPrice: prices[1] ?? prices[0] ?? null,
    unitPriceText: null,
    url: null,
  };
}

function parseChileanPrice(value: string) {
  const parsed = Number(value.replace(/\./g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTottusPriceEntry(value: unknown) {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string");
    return typeof first === "string" ? parseChileanPrice(first) : null;
  }

  return typeof value === "string" ? parseChileanPrice(value) : null;
}

function formatTottusPrice(value: number) {
  return value.toLocaleString("es-CL");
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

function asString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function isTottusProductUrl(value: string) {
  return /\/tottus-cl\/articulo\/\d+\//i.test(value);
}

function dedupeCandidates(candidates: RawProductCandidate[]) {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = `${candidate.name ?? ""}|${candidate.normalPrice ?? ""}|${candidate.promoPrice ?? ""}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
