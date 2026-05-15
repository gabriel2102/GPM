import { Injectable } from "@nestjs/common";

import { JumboAdapter } from "./jumbo/jumbo.adapter";
import { LiderAdapter } from "./lider/lider.adapter";
import { SantaIsabelAdapter } from "./santa-isabel/santa-isabel.adapter";
import type { StoreAdapter } from "./contracts/supermarket-adapter.interface";
import { TottusAdapter } from "./tottus/tottus.adapter";
import { UnimarcAdapter } from "./unimarc/unimarc.adapter";

@Injectable()
export class AdaptersRegistry {
  private readonly adapters: StoreAdapter[];

  constructor(
    lider: LiderAdapter,
    jumbo: JumboAdapter,
    tottus: TottusAdapter,
    unimarc: UnimarcAdapter,
    santaIsabel: SantaIsabelAdapter,
  ) {
    this.adapters = [lider, jumbo, tottus, unimarc, santaIsabel];
  }

  getAll() {
    return this.adapters;
  }

  getByCode(code: string) {
    return this.adapters.find((adapter) => adapter.supports(code));
  }
}
