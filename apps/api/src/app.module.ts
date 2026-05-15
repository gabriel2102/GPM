import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { AdaptersModule } from "./adapters/adapters.module";
import { PrismaModule } from "./config/prisma.module";
import { AuthModule } from "./modules/auth/auth.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { HealthModule } from "./modules/health/health.module";
import { PriceResultsModule } from "./modules/price-results/price-results.module";
import { PriceSearchModule } from "./modules/price-search/price-search.module";
import { StoresModule } from "./modules/stores/stores.module";
import { TrackedProductsModule } from "./modules/tracked-products/tracked-products.module";
import { UsersModule } from "./modules/users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    AdaptersModule,
    StoresModule,
    TrackedProductsModule,
    PriceSearchModule,
    PriceResultsModule,
    DashboardModule,
    HealthModule,
  ],
})
export class AppModule {}
