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
export class LiderAdapter extends HtmlStoreAdapter {
  constructor(httpClient: ScrapingHttpClient) {
    super("lider", httpClient);
  }

  protected getRequestConfig() {
    return {
      searchUrlTemplate: "/search?q={query}",
      defaultHeaders: {
        Referer: "https://www.lider.cl/",
      },
    };
  }

  protected buildQueryValue(input: SearchProductInput) {
    return input.searchTerm;
  }

  async search(input: SearchProductInput): Promise<NormalizedSearchResult[]> {
    const headers = this.resolveHeaders(input);
    const queryUrl = `https://www.lider.cl/search?q=${encodeURIComponent(input.searchTerm)}`;
    const fallbackUrl = `https://super.lider.cl/v/${toLiderSlug(input.searchTerm)}`;
    const requestUrls = [queryUrl, fallbackUrl];

    if (input.requestDelayMs > 0) {
      await sleep(input.requestDelayMs);
    }

    let lastDocument: SearchDocument | null = null;
    let candidates: RawProductCandidate[] = [];

    for (const url of requestUrls) {
      const document = await this.httpClient.getDocument(url, input.timeoutMs, {
        Referer: "https://www.lider.cl/",
        ...headers,
      });
      lastDocument = document;

      candidates = this.extractCandidates(document, input);
      if (candidates.length > 0) {
        break;
      }
    }

    if (!lastDocument || candidates.length === 0) {
      return [];
    }

    const ranked = candidates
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
      productUrl: normalizeAbsoluteUrl("https://www.lider.cl", candidate.url),
      availability: candidate.availability ?? "unknown",
      rawPayload: {
        adapterCode: this.code,
        strategy: "lider-search-page",
        request: {
          searchTerm: input.searchTerm,
          documentUrl: lastDocument.url,
          httpStatus: lastDocument.status,
          fetchedAt: lastDocument.fetchedAt,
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
    const structured = super.extractCandidates(document, {
      ...input,
      storeBaseUrl: "https://www.lider.cl",
    });

    const visible = extractLiderVisibleCandidates(document.html, "https://www.lider.cl");
    return [...structured, ...visible];
  }
}

function extractLiderVisibleCandidates(html: string, baseUrl: string) {
  const candidates: RawProductCandidate[] = [];
  const anchorRegex = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorRegex)) {
    const href = match[1];
    const text = decodeHtml(stripTags(match[2]))
      .replace(/\s+/g, " ")
      .trim();

    const parsed = parseLiderAnchorText(text);
    if (!parsed) {
      continue;
    }

    candidates.push({
      name: parsed.name,
      brand: parsed.brand,
      normalPrice: parsed.normalPrice,
      promoPrice: parsed.promoPrice,
      unitPriceText: parsed.unitPriceText ?? null,
      availability: parsed.availability,
      url: normalizeAbsoluteUrl(baseUrl, href),
      raw: {
        source: "lider-visible-anchor",
        href,
        text,
      },
    });
  }

  return dedupeVisibleCandidates(candidates);
}

function parseLiderAnchorText(text: string) {
  const cleaned = text
    .replace(/\bDespacho\b/gi, "")
    .replace(/\bAgregar\b/gi, "")
    .replace(/\bAgotado\b/gi, " Agotado ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned.includes("$")) {
    return null;
  }

  const promoMatch = cleaned.match(
    /^Rebaja\s+\$([\d.]+)\s+\$([\d.]+)\s+Ahorra\s+\$[\d.]+\s+(.+)$/i,
  );
  if (promoMatch) {
    const normalPrice = parseChileanPrice(promoMatch[1]);
    const promoPrice = parseChileanPrice(promoMatch[2]);
    const detail = cleanupDetailText(promoMatch[3]);

    if (!detail) {
      return null;
    }

    return {
      name: detail.name,
      brand: detail.brand,
      normalPrice,
      promoPrice,
      availability: detail.availability,
      unitPriceText: null,
    };
  }

  const regularMatch = cleaned.match(/^\$([\d.]+)\s+(.+)$/);
  if (!regularMatch) {
    return null;
  }

  const price = parseChileanPrice(regularMatch[1]);
  const detail = cleanupDetailText(regularMatch[2]);

  if (!detail) {
    return null;
  }

  return {
    name: detail.name,
    brand: detail.brand,
    normalPrice: price,
    promoPrice: null,
    availability: detail.availability,
    unitPriceText: null,
  };
}

function cleanupDetailText(detail: string) {
  const availability: "available" | "unavailable" = /agotado/i.test(detail)
    ? "unavailable"
    : "available";
  const normalized = detail.replace(/\bAgotado\b/gi, "").trim();

  if (!normalized) {
    return null;
  }

  const tokens = normalized.split(" ");
  if (tokens.length < 2) {
    return null;
  }

  const brand = tokens[tokens.length - 1];
  let name = normalized;

  const trailingBrandPattern = new RegExp(`\\s+${escapeRegExp(brand)}$`, "i");
  if (trailingBrandPattern.test(name)) {
    name = name.replace(trailingBrandPattern, "").trim();
  }

  return {
    name,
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

function toLiderSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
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

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
