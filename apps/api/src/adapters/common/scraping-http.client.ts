import { Injectable } from "@nestjs/common";

import type { SearchDocument, SearchRequestConfig } from "./scraping.types";

@Injectable()
export class ScrapingHttpClient {
  async getDocument(
    url: string,
    timeoutMs: number,
    headers?: Record<string, string>,
  ): Promise<SearchDocument> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept:
            "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
          "Accept-Language": "es-CL,es;q=0.9,en;q=0.8",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
          ...(headers ?? {}),
        },
        signal: controller.signal,
      });

      const html = await response.text();
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const document = {
        url,
        html,
        status: response.status,
        fetchedAt: new Date().toISOString(),
        headers: responseHeaders,
      };

      if (response.status >= 400) {
        const preview = html
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 240);
        throw new Error(
          `HTTP ${response.status} while fetching ${url}${preview ? ` :: ${preview}` : ""}`,
        );
      }

      return document;
    } finally {
      clearTimeout(timeout);
    }
  }

  async getSearchDocument(
    query: string,
    timeoutMs: number,
    baseUrl: string,
    config: SearchRequestConfig,
    extraHeaders?: Record<string, string>,
  ): Promise<SearchDocument> {
    const url = this.buildSearchUrl(baseUrl, config.searchUrlTemplate, query);
    return this.getDocument(url, timeoutMs, {
      ...(config.defaultHeaders ?? {}),
      ...(extraHeaders ?? {}),
    });
  }

  private buildSearchUrl(baseUrl: string, template: string, query: string) {
    const resolvedBase = baseUrl.replace(/\/$/, "");
    return `${resolvedBase}${template.replace("{query}", encodeURIComponent(query))}`;
  }
}
