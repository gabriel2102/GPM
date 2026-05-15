import { Injectable } from "@nestjs/common";

import { BrowserScrapingClient } from "../common/browser-scraping.client";
import { normalizeAbsoluteUrl, rankCandidate } from "../common/scraping.helpers";
import type { RawProductCandidate } from "../common/scraping.types";
import { ScrapingHttpClient } from "../common/scraping-http.client";
import { HtmlStoreAdapter } from "../contracts/html-store.adapter";
import type {
  NormalizedSearchResult,
  SearchProductInput,
} from "../contracts/supermarket-adapter.interface";

@Injectable()
export class UnimarcAdapter extends HtmlStoreAdapter {
  constructor(
    httpClient: ScrapingHttpClient,
    private readonly browserClient: BrowserScrapingClient,
  ) {
    super("unimarc", httpClient);
  }

  protected getRequestConfig() {
    return {
      searchUrlTemplate: "/search?text={query}",
      defaultHeaders: {
        Referer: "https://www.unimarc.cl/",
      },
    };
  }

  async search(input: SearchProductInput): Promise<NormalizedSearchResult[]> {
    if (input.requestDelayMs > 0) {
      await sleep(input.requestDelayMs);
    }

    const searchUrl = `https://www.unimarc.cl/search?q=${toUnimarcQuery(input.searchTerm)}`;
    const fetchedAt = new Date().toISOString();
    const candidates = await this.browserClient.withPage(
      searchUrl,
      input.timeoutMs,
      {
        headers: {
          Referer: "https://www.unimarc.cl/",
        },
        waitForSelector: 'section[id^="shelf__vertical--"]',
        waitAfterLoadMs: 2_000,
      },
      async (page) =>
        page.evaluate(() => {
          const parsePrice = (value: string | null | undefined) => {
            if (!value) return null;
            const cleaned = value.replace(/[^\d]/g, "");
            if (!cleaned) return null;
            const parsed = Number(cleaned);
            return Number.isFinite(parsed) ? parsed : null;
          };

          const items = Array.from(
            document.querySelectorAll<HTMLElement>('section[id^="shelf__vertical--"]'),
          );

          return items
            .map((section) => {
              const productAnchor = section.querySelector<HTMLAnchorElement>(
                'a[href^="/product/"][title]',
              );
              const titleContainer = section.querySelector<HTMLElement>('#shelf__title');
              const titleParagraphs = titleContainer
                ? Array.from(titleContainer.querySelectorAll("p"))
                : [];
              const brand = titleParagraphs[0]?.textContent?.trim() ?? null;
              const name =
                titleParagraphs[1]?.textContent?.trim() ??
                productAnchor?.getAttribute("title")?.trim() ??
                null;
              const unitText =
                section.querySelector<HTMLElement>('#shelf__ppum p')?.textContent?.trim() ??
                null;
              const promoText = section
                .querySelector<HTMLElement>('[id^="listPrice__offerPrice--discountprice-"]')
                ?.textContent?.trim();
              const normalText = section
                .querySelector<HTMLElement>('[id^="listPrice__offerPrice--listprice-"]')
                ?.textContent?.trim();
              const href = productAnchor?.getAttribute("href") ?? null;
              const priceTexts = Array.from(
                section.querySelectorAll<HTMLElement>('div[class*="ListPrice_listPrice"] p'),
              ).map((node) => node.textContent?.trim() ?? "");

              return {
                name,
                brand,
                normalPrice: parsePrice(normalText) ?? parsePrice(promoText),
                promoPrice:
                  parsePrice(promoText) !== parsePrice(normalText)
                    ? parsePrice(promoText)
                    : null,
                unitPriceText: priceTexts.find((text) => text.includes(" x ")) ?? null,
                availability: "available" as const,
                url: href,
                raw: {
                  source: "unimarc-browser-dom",
                  href,
                  title: productAnchor?.getAttribute("title") ?? null,
                  brand,
                  name,
                  promoText: promoText ?? null,
                  normalText: normalText ?? null,
                  unitText,
                },
              };
            })
            .filter((item) => item.name && item.url);
        }),
    );

    const ranked = fetchedCandidatesToRanked(candidates, input).slice(0, input.maxResults);
    if (ranked.length === 0) {
      return [];
    }

    return ranked.map(({ candidate, score }) => ({
      matchedName: candidate.name ?? input.productContext.internalName,
      normalPrice: candidate.normalPrice,
      promoPrice: candidate.promoPrice,
      unitPriceText: candidate.unitPriceText ?? null,
      productUrl: normalizeAbsoluteUrl("https://www.unimarc.cl", candidate.url),
      availability: candidate.availability ?? "unknown",
      rawPayload: {
        adapterCode: this.code,
        strategy: "unimarc-browser-dom",
        request: {
          searchTerm: input.searchTerm,
          requestQuery: toUnimarcQuery(input.searchTerm),
          mode: "browser",
          documentUrl: searchUrl,
          httpStatus: 200,
          fetchedAt,
        },
        score,
        candidate: candidate.raw,
      },
    }));
  }
}

function fetchedCandidatesToRanked(
  candidates: Array<{
    name: string | null;
    brand: string | null;
    normalPrice: number | null;
    promoPrice: number | null;
    unitPriceText?: string | null;
    availability?: "available" | "unavailable" | "unknown";
    url: string | null;
    raw: unknown;
  }>,
  input: SearchProductInput,
) {
  return candidates
    .map((candidate) => ({
      candidate: candidate as RawProductCandidate,
      score: rankCandidate(
        candidate as RawProductCandidate,
        input.searchTerm,
        input.productContext.internalName,
        input.productContext.brand,
      ),
    }))
    .filter(({ candidate }) => Boolean(candidate.url))
    .sort((left, right) => right.score - left.score);
}

function toUnimarcQuery(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
