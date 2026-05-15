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
export class SantaIsabelAdapter extends HtmlStoreAdapter {
  constructor(
    httpClient: ScrapingHttpClient,
    private readonly browserClient: BrowserScrapingClient,
  ) {
    super("santa-isabel", httpClient);
  }

  protected getRequestConfig() {
    return {
      searchUrlTemplate: "/busca?ft={query}",
      defaultHeaders: {
        Referer: "https://www.santaisabel.cl/",
      },
    };
  }

  async search(input: SearchProductInput): Promise<NormalizedSearchResult[]> {
    if (input.requestDelayMs > 0) {
      await sleep(input.requestDelayMs);
    }

    const searchUrl = `https://www.santaisabel.cl/busqueda?ft=${encodeURIComponent(input.searchTerm)}`;
    const fetchedAt = new Date().toISOString();
    const candidates = await this.browserClient.withPage(
      searchUrl,
      input.timeoutMs,
      {
        headers: {
          Referer: "https://www.santaisabel.cl/",
        },
        waitForSelector: ".plp_card a[href$='/p'], .product-card-name",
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

          const isProductUrl = (href: string | null) =>
            Boolean(href && /^https:\/\/www\.santaisabel\.cl\/.+\/p$/i.test(href));

          const anchors = Array.from(
            document.querySelectorAll<HTMLAnchorElement>("a[href$='/p']"),
          ).filter((anchor) => isProductUrl(anchor.href));

          return anchors
            .map((anchor) => {
              const text = (anchor.textContent || "").replace(/\s+/g, " ").trim();
              const title =
                anchor.getAttribute("title")?.trim() ||
                anchor.querySelector<HTMLElement>(".product-card-name")?.textContent?.trim() ||
                null;

              if (!text || !title) {
                return null;
              }

              const prices = Array.from(text.matchAll(/\$([\d.]+)/g)).map((match) => {
                const parsed = Number(match[1].replace(/\./g, ""));
                return Number.isFinite(parsed) ? parsed : null;
              }).filter((value): value is number => value !== null);

              const unitPriceText =
                text.match(/\$[\d.]+\s*x\s*[a-záéíóú]+/)?.[0] ??
                null;

              const withoutOfferText = text
                .replace(/Oferta/gi, " ")
                .replace(/Exclusivo online/gi, " ")
                .replace(/Agregar a Mis listas/gi, " ")
                .replace(/Lleva \d+ por \$[\d.]+/gi, " ")
                .replace(/\d+% dcto\./gi, " ")
                .replace(/\$[\d.]+(\s*x\s*[a-z]+)?/gi, " ")
                .replace(/\s+/g, " ")
                .trim();

              const nameIndex = withoutOfferText.toLowerCase().indexOf(title.toLowerCase());
              const brand =
                nameIndex > 0
                  ? withoutOfferText.slice(0, nameIndex).trim() || null
                  : null;

              const promoPrice = prices.length >= 2 ? prices[0] : null;
              const normalPrice = prices.length >= 2 ? prices[1] : prices[0] ?? null;

              return {
                name: title,
                brand,
                normalPrice,
                promoPrice,
                unitPriceText,
                availability: "available" as const,
                url: anchor.href,
                raw: {
                  source: "santa-isabel-browser-dom",
                  href: anchor.href,
                  title,
                  text,
                },
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null);
        }),
    );

    const ranked = candidates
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
      productUrl: normalizeAbsoluteUrl("https://www.santaisabel.cl", candidate.url),
      availability: candidate.availability ?? "unknown",
      rawPayload: {
        adapterCode: this.code,
        strategy: "santa-isabel-browser-dom",
        request: {
          searchTerm: input.searchTerm,
          requestQuery: input.searchTerm,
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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
