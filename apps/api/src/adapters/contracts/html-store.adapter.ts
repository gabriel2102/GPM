import { Logger } from "@nestjs/common";

import {
  extractCandidatesFromDocument,
  normalizeAbsoluteUrl,
  rankCandidate,
} from "../common/scraping.helpers";
import { ScrapingHttpClient } from "../common/scraping-http.client";
import type {
  RawProductCandidate,
  SearchDocument,
  SearchRequestConfig,
} from "../common/scraping.types";
import { BaseAdapter } from "./base-adapter";
import type {
  AdapterHealth,
  NormalizedSearchResult,
  SearchProductInput,
} from "./supermarket-adapter.interface";

export abstract class HtmlStoreAdapter extends BaseAdapter {
  private readonly logger = new Logger(HtmlStoreAdapter.name);

  protected constructor(
    code: string,
    protected readonly httpClient: ScrapingHttpClient,
  ) {
    super(code);
  }

  protected abstract getRequestConfig(
    input: SearchProductInput,
  ): SearchRequestConfig;

  protected buildQueryValue(input: SearchProductInput) {
    return input.searchTerm;
  }

  protected extractCandidates(
    document: SearchDocument,
    input: SearchProductInput,
  ): RawProductCandidate[] {
    return extractCandidatesFromDocument(document, {
      baseUrl: input.storeBaseUrl,
      query: input.searchTerm,
    });
  }

  async search(input: SearchProductInput): Promise<NormalizedSearchResult[]> {
    const config = this.getRequestConfig(input);
    const requestQuery = this.buildQueryValue(input);

    if (input.requestDelayMs > 0) {
      await sleep(input.requestDelayMs);
    }

    const document = await this.httpClient.getSearchDocument(
      requestQuery,
      input.timeoutMs,
      input.storeBaseUrl,
      config,
      this.resolveHeaders(input),
    );

    const candidates = this.extractCandidates(document, input);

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
      this.logger.warn(
        `No results with official product URL extracted for ${input.storeCode} with query "${input.searchTerm}"`,
      );
      return [];
    }

    return ranked.map(({ candidate, score }) => ({
      matchedName: candidate.name ?? input.productContext.internalName,
      normalPrice: candidate.normalPrice,
      promoPrice: candidate.promoPrice,
      unitPriceText: candidate.unitPriceText ?? null,
      productUrl: normalizeAbsoluteUrl(input.storeBaseUrl, candidate.url),
      availability: candidate.availability ?? "unknown",
      rawPayload: {
        adapterCode: this.code,
        strategy: "html-structured-data",
        request: {
          searchTerm: input.searchTerm,
          requestQuery,
          documentUrl: document.url,
          httpStatus: document.status,
          fetchedAt: document.fetchedAt,
        },
        score,
        candidate: candidate.raw,
      },
    }));
  }

  async healthCheck(): Promise<AdapterHealth> {
    return {
      code: this.code,
      ok: true,
      message: `${this.code} scraping adapter ready`,
    };
  }

  protected resolveHeaders(input: SearchProductInput) {
    const headers =
      input.config?.headers && typeof input.config.headers === "object"
        ? (input.config.headers as Record<string, string>)
        : {};

    return headers;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
