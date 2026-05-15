import { Global, Module } from "@nestjs/common";

import { AdaptersRegistry } from "./adapters.registry";
import { BrowserScrapingClient } from "./common/browser-scraping.client";
import { ScrapingHttpClient } from "./common/scraping-http.client";
import { JumboAdapter } from "./jumbo/jumbo.adapter";
import { LiderAdapter } from "./lider/lider.adapter";
import { SantaIsabelAdapter } from "./santa-isabel/santa-isabel.adapter";
import { TottusAdapter } from "./tottus/tottus.adapter";
import { UnimarcAdapter } from "./unimarc/unimarc.adapter";

@Global()
@Module({
  providers: [
    ScrapingHttpClient,
    BrowserScrapingClient,
    LiderAdapter,
    JumboAdapter,
    TottusAdapter,
    UnimarcAdapter,
    SantaIsabelAdapter,
    AdaptersRegistry,
  ],
  exports: [AdaptersRegistry],
})
export class AdaptersModule {}
