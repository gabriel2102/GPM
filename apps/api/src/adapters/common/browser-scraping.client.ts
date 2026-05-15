import { Injectable } from "@nestjs/common";
import { chromium, type LaunchOptions, type Page } from "playwright";

import type { SearchDocument } from "./scraping.types";

interface BrowserDocumentOptions {
  headers?: Record<string, string>;
  waitForSelector?: string;
  waitAfterLoadMs?: number;
}

@Injectable()
export class BrowserScrapingClient {
  async withPage<T>(
    url: string,
    timeoutMs: number,
    options: BrowserDocumentOptions | undefined,
    callback: (page: Page) => Promise<T>,
  ): Promise<T> {
    const browser = await chromium.launch(this.resolveLaunchOptions());

    try {
      const context = await browser.newContext({
        locale: "es-CL",
        extraHTTPHeaders: {
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "es-CL,es;q=0.9,en;q=0.8",
          ...(options?.headers ?? {}),
        },
        userAgent:
          process.env.BROWSER_SCRAPER_USER_AGENT ??
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36",
        viewport: {
          width: 1440,
          height: 1200,
        },
      });

      const page = await context.newPage();
      await this.applyStealth(page);

      const response = await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: timeoutMs,
      });

      if (options?.waitForSelector) {
        await page
          .waitForSelector(options.waitForSelector, {
            timeout: Math.min(timeoutMs, 10_000),
          })
          .catch(() => undefined);
      }

      await page
        .waitForLoadState("networkidle", {
          timeout: Math.min(timeoutMs, 8_000),
        })
        .catch(() => undefined);

      if (options?.waitAfterLoadMs) {
        await page.waitForTimeout(options.waitAfterLoadMs);
      }

      const status = response?.status() ?? 200;
      if (status >= 400) {
        const html = await page.content();
        const preview = html
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 240);
        throw new Error(
          `Browser HTTP ${status} while fetching ${page.url()}${preview ? ` :: ${preview}` : ""}`,
        );
      }

      return await callback(page);
    } finally {
      await browser.close().catch(() => undefined);
    }
  }

  async getDocument(
    url: string,
    timeoutMs: number,
    options?: BrowserDocumentOptions,
  ): Promise<SearchDocument> {
    return this.withPage(url, timeoutMs, options, async (page) => ({
      url: page.url(),
      html: await page.content(),
      status: 200,
      fetchedAt: new Date().toISOString(),
      headers: {},
    }));
  }

  private resolveLaunchOptions(): LaunchOptions {
    const headless = process.env.BROWSER_SCRAPER_HEADLESS !== "false";
    const channel = process.env.BROWSER_SCRAPER_CHANNEL;
    const executablePath = process.env.BROWSER_SCRAPER_EXECUTABLE_PATH;

    return {
      headless,
      channel: channel || undefined,
      executablePath: executablePath || undefined,
      args: [
        "--disable-blink-features=AutomationControlled",
        "--disable-dev-shm-usage",
        "--no-first-run",
        "--no-default-browser-check",
      ],
    };
  }

  private async applyStealth(page: Page) {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false,
      });

      Object.defineProperty(navigator, "languages", {
        get: () => ["es-CL", "es", "en-US", "en"],
      });

      Object.defineProperty(navigator, "plugins", {
        get: () => [1, 2, 3, 4],
      });

      Object.defineProperty(window, "chrome", {
        get: () => ({ runtime: {} }),
      });
    });
  }
}
