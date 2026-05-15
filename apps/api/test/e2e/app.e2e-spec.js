require("ts-node/register/transpile-only");
require("reflect-metadata");

const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const { ValidationPipe, VersioningType } = require("@nestjs/common");
const { Test } = require("@nestjs/testing");

const { AppModule } = require("../../src/app.module");
const { HttpExceptionFilter } = require("../../src/common/http-exception.filter");
const { PrismaService } = require("../../src/config/prisma.service");
const { AdaptersRegistry } = require("../../src/adapters/adapters.registry");

class FakeAdaptersRegistry {
  constructor() {
    this.adapters = [
      new FakeStoreAdapter("lider"),
      new FakeStoreAdapter("jumbo"),
      new FakeStoreAdapter("tottus"),
      new FakeStoreAdapter("unimarc"),
      new FakeStoreAdapter("santa-isabel"),
    ];
  }

  getAll() {
    return this.adapters;
  }

  getByCode(code) {
    return this.adapters.find((adapter) => adapter.supports(code));
  }
}

class FakeStoreAdapter {
  constructor(code) {
    this.code = code;
  }

  supports(code) {
    return code === this.code;
  }

  async search(input) {
    const normalizedCode = this.code.replace(/-/g, " ");
    return [
      {
        matchedName: `${input.productContext.internalName} ${normalizedCode}`.trim(),
        normalPrice: 2190,
        promoPrice: 1990,
        unitPriceText: "$1327/L",
        productUrl: `${input.storeBaseUrl.replace(/\/$/, "")}/producto/${encodeURIComponent(input.searchTerm)}`,
        availability: "available",
        rawPayload: {
          fakeAdapter: true,
          code: this.code,
          searchTerm: input.searchTerm,
        },
      },
    ];
  }

  async healthCheck() {
    return {
      code: this.code,
      ok: true,
      message: "fake adapter ok",
    };
  }
}

class FakePrismaService {
  constructor() {
    this.data = {
      stores: [],
      trackedProducts: [],
      trackedProductStores: [],
      priceSearchRuns: [],
      priceResults: [],
    };

    this.store = {
      create: async ({ data }) => {
        const record = {
          id: createId("store"),
          name: data.name,
          code: data.code,
          baseUrl: data.baseUrl,
          searchStrategy: data.searchStrategy,
          integrationType: data.integrationType,
          requestDelayMs: data.requestDelayMs,
          maxResults: data.maxResults,
          timeoutMs: data.timeoutMs,
          isActive: data.isActive,
          configJson: data.configJson ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.data.stores.push(record);
        return clone(record);
      },
      findMany: async ({ where, skip = 0, take, orderBy } = {}) => {
        let items = [...this.data.stores].filter((item) => matchStoreWhere(item, where));
        items = sortItems(items, orderBy);
        items = paginate(items, skip, take);
        return items.map(clone);
      },
      count: async ({ where } = {}) =>
        this.data.stores.filter((item) => matchStoreWhere(item, where)).length,
      findUnique: async ({ where }) => {
        const item = this.data.stores.find((store) => store.id === where.id);
        return item ? clone(item) : null;
      },
      update: async ({ where, data }) => {
        const item = this.data.stores.find((store) => store.id === where.id);
        Object.assign(item, data, { updatedAt: new Date() });
        return clone(item);
      },
      delete: async ({ where }) => {
        this.data.stores = this.data.stores.filter((store) => store.id !== where.id);
        return { id: where.id };
      },
    };

    this.trackedProduct = {
      create: async ({ data }) => {
        const record = {
          id: createId("tp"),
          internalName: data.internalName,
          brand: data.brand ?? null,
          category: data.category ?? null,
          formatText: data.formatText ?? null,
          sizeValue: data.sizeValue ?? null,
          sizeUnit: data.sizeUnit ?? null,
          barcode: data.barcode ?? null,
          defaultQuery: data.defaultQuery,
          isActive: data.isActive,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.data.trackedProducts.push(record);
        return wrapTrackedProduct(record);
      },
      findMany: async ({ where, skip = 0, take, orderBy, include } = {}) => {
        let items = [...this.data.trackedProducts].filter((item) =>
          matchTrackedProductWhere(item, where, this.data.trackedProductStores),
        );
        items = sortItems(items, orderBy);
        items = paginate(items, skip, take);
        return items.map((item) =>
          withTrackedProductInclude(item, include, this.data.trackedProductStores, this.data.stores),
        );
      },
      count: async ({ where } = {}) =>
        this.data.trackedProducts.filter((item) =>
          matchTrackedProductWhere(item, where, this.data.trackedProductStores),
        ).length,
      findUnique: async ({ where, include }) => {
        const item = this.data.trackedProducts.find((product) => product.id === where.id);
        if (!item) {
          return null;
        }

        return withTrackedProductInclude(
          item,
          include,
          this.data.trackedProductStores,
          this.data.stores,
        );
      },
      update: async ({ where, data }) => {
        const item = this.data.trackedProducts.find((product) => product.id === where.id);
        Object.keys(data).forEach((key) => {
          if (data[key] !== undefined) {
            item[key] = data[key];
          }
        });
        item.updatedAt = new Date();
        return wrapTrackedProduct(item);
      },
      delete: async ({ where }) => {
        this.data.trackedProducts = this.data.trackedProducts.filter(
          (product) => product.id !== where.id,
        );
        this.data.trackedProductStores = this.data.trackedProductStores.filter(
          (assignment) => assignment.trackedProductId !== where.id,
        );
        this.data.priceResults = this.data.priceResults.filter(
          (result) => result.trackedProductId !== where.id,
        );
        return { id: where.id };
      },
    };

    this.trackedProductStore = {
      create: async ({ data, include }) => {
        const record = {
          id: createId("tps"),
          trackedProductId: data.trackedProductId,
          storeId: data.storeId,
          customQuery: data.customQuery ?? null,
          isActive: data.isActive ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.data.trackedProductStores.push(record);
        return withAssignmentInclude(record, include, this.data.stores);
      },
      findMany: async ({ where, include, orderBy } = {}) => {
        let items = [...this.data.trackedProductStores].filter((item) =>
          matchAssignmentWhere(item, where),
        );
        items = sortItems(items, orderBy);
        return items.map((item) => withAssignmentInclude(item, include, this.data.stores));
      },
      findFirst: async ({ where } = {}) => {
        const item = this.data.trackedProductStores.find((assignment) =>
          matchAssignmentWhere(assignment, where),
        );
        return item ? clone(item) : null;
      },
      update: async ({ where, data, include }) => {
        const item = this.data.trackedProductStores.find(
          (assignment) => assignment.id === where.id,
        );
        Object.keys(data).forEach((key) => {
          if (data[key] !== undefined) {
            item[key] = data[key];
          }
        });
        item.updatedAt = new Date();
        return withAssignmentInclude(item, include, this.data.stores);
      },
      delete: async ({ where }) => {
        this.data.trackedProductStores = this.data.trackedProductStores.filter(
          (assignment) => assignment.id !== where.id,
        );
        return { id: where.id };
      },
    };

    this.priceSearchRun = {
      create: async ({ data }) => {
        const record = {
          id: createId("run"),
          trackedProductId: data.trackedProductId,
          status: data.status,
          startedAt: new Date(),
          finishedAt: null,
          summaryJson: null,
        };
        this.data.priceSearchRuns.push(record);
        return clone(record);
      },
      update: async ({ where, data, include }) => {
        const item = this.data.priceSearchRuns.find((run) => run.id === where.id);
        Object.assign(item, data);
        return withRunInclude(item, include, this.data.trackedProducts, this.data.priceResults, this.data.stores);
      },
      findUnique: async ({ where, include }) => {
        const item = this.data.priceSearchRuns.find((run) => run.id === where.id);
        if (!item) {
          return null;
        }

        return withRunInclude(item, include, this.data.trackedProducts, this.data.priceResults, this.data.stores);
      },
      findFirst: async ({ orderBy } = {}) => {
        let items = [...this.data.priceSearchRuns];
        items = sortItems(items, orderBy);
        return items[0] ? clone(items[0]) : null;
      },
    };

    this.priceResult = {
      create: async ({ data }) => {
        const record = {
          id: createId("result"),
          trackedProductId: data.trackedProductId,
          storeId: data.storeId,
          priceSearchRunId: data.priceSearchRunId,
          foundName: data.foundName,
          officialUrl: data.officialUrl,
          normalPrice: data.normalPrice ?? null,
          promoPrice: data.promoPrice ?? null,
          unitPriceText: data.unitPriceText ?? null,
          availability: data.availability,
          rawPayload: data.rawPayload ?? null,
          searchedAt: new Date(),
        };
        this.data.priceResults.push(record);
        return wrapPriceResult(record);
      },
      findFirst: async ({ where, include, orderBy } = {}) => {
        let items = [...this.data.priceResults].filter((item) =>
          matchPriceResultWhere(item, where),
        );
        items = sortItems(items, orderBy);
        const item = items[0];
        return item ? withPriceResultInclude(item, include, this.data.stores, this.data.priceSearchRuns) : null;
      },
      findMany: async ({ where, skip = 0, take, include, orderBy } = {}) => {
        let items = [...this.data.priceResults].filter((item) =>
          matchPriceResultWhere(item, where),
        );
        items = sortItems(items, orderBy);
        items = paginate(items, skip, take);
        return items.map((item) =>
          withPriceResultInclude(item, include, this.data.stores, this.data.priceSearchRuns),
        );
      },
      count: async ({ where } = {}) =>
        this.data.priceResults.filter((item) => matchPriceResultWhere(item, where)).length,
    };
  }

  async $queryRaw() {
    return [{ "?column?": 1 }];
  }
}

async function storesCrudScenario() {
  const ctx = await createTestContext();

  try {
    const created = await ctx.request("POST", "/api/v1/stores", {
      name: "Lider",
      code: "lider",
      baseUrl: "https://www.lider.cl",
      searchStrategy: "keyword",
      integrationType: "scraping-html",
      requestDelayMs: 200,
      maxResults: 5,
      timeoutMs: 5000,
      isActive: true,
      configJson: { region: "cl" },
    });

    assert.equal(created.status, 201);
    assert.equal(created.body.data.code, "lider");

    const storeId = created.body.data.id;

    const listed = await ctx.request("GET", "/api/v1/stores?q=lider");
    assert.equal(listed.status, 200);
    assert.equal(listed.body.data.length, 1);

    const updated = await ctx.request("PATCH", `/api/v1/stores/${storeId}`, {
      timeoutMs: 6500,
      integrationType: "scraping-structured",
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.timeoutMs, 6500);
    assert.equal(updated.body.data.integrationType, "scraping-structured");

    const removed = await ctx.request("DELETE", `/api/v1/stores/${storeId}`);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.data.deleted, true);
  } finally {
    await ctx.close();
  }
}

async function trackedProductsCrudScenario() {
  const ctx = await createTestContext();

  try {
    const store = await seedStore(ctx, {
      name: "Jumbo",
      code: "jumbo",
      baseUrl: "https://www.jumbo.cl",
    });

    const created = await ctx.request("POST", "/api/v1/tracked-products", {
      internalName: "Coca Cola Zero 1.5L",
      brand: "Coca Cola",
      category: "Bebidas",
      formatText: "Botella",
      sizeValue: 1.5,
      sizeUnit: "L",
      barcode: "7801234567890",
      defaultQuery: "coca cola zero 1.5l",
      isActive: true,
    });

    assert.equal(created.status, 201);
    const trackedProductId = created.body.data.id;
    assert.equal(created.body.data.internalName, "Coca Cola Zero 1.5L");

    const assignment = await ctx.request(
      "POST",
      `/api/v1/tracked-products/${trackedProductId}/stores`,
      {
        storeId: store.id,
        customQuery: "coca zero 1.5",
        isActive: true,
      },
    );
    assert.equal(assignment.status, 201);
    assert.equal(assignment.body.data.storeId, store.id);

    const updated = await ctx.request(
      "PATCH",
      `/api/v1/tracked-products/${trackedProductId}`,
      {
        category: "Gaseosas",
        defaultQuery: "coca cola zero botella 1.5l",
      },
    );
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.category, "Gaseosas");

    const listedStores = await ctx.request(
      "GET",
      `/api/v1/tracked-products/${trackedProductId}/stores`,
    );
    assert.equal(listedStores.status, 200);
    assert.equal(listedStores.body.data.length, 1);

    const deleted = await ctx.request(
      "DELETE",
      `/api/v1/tracked-products/${trackedProductId}`,
    );
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.data.deleted, true);
  } finally {
    await ctx.close();
  }
}

async function searchScenario() {
  const ctx = await createTestContext();

  try {
    const store = await seedStore(ctx, {
      name: "Lider",
      code: "lider",
      baseUrl: "https://www.lider.cl",
    });

    const productResponse = await ctx.request("POST", "/api/v1/tracked-products", {
      internalName: "Leche Entera 1L",
      brand: "Colun",
      category: "Lacteos",
      formatText: "Caja",
      sizeValue: 1,
      sizeUnit: "L",
      barcode: "7801111111111",
      defaultQuery: "leche entera colun 1 litro",
      isActive: true,
    });
    const trackedProductId = productResponse.body.data.id;

    await ctx.request("POST", `/api/v1/tracked-products/${trackedProductId}/stores`, {
      storeId: store.id,
      customQuery: "leche colun 1l",
      isActive: true,
    });

    const run = await ctx.request(
      "POST",
      `/api/v1/tracked-products/${trackedProductId}/search`,
      {},
    );
    assert.equal(run.status, 201);
    assert.equal(run.body.data.status, "completed");
    assert.equal(run.body.data.priceResults.length, 1);
    assert.equal(run.body.data.priceResults[0].officialUrl.includes("lider.cl"), true);

    const current = await ctx.request(
      "GET",
      `/api/v1/tracked-products/${trackedProductId}/results`,
    );
    assert.equal(current.status, 200);
    assert.equal(current.body.data.items.length, 1);
    assert.equal(current.body.data.items[0].latestResult.promoPrice, 1990);
    assert.equal(
      current.body.data.items[0].latestResult.rawPayload.fakeAdapter,
      true,
    );

    const history = await ctx.request(
      "GET",
      `/api/v1/tracked-products/${trackedProductId}/history`,
    );
    assert.equal(history.status, 200);
    assert.equal(history.body.data.items.length, 1);
    assert.equal(history.body.data.items[0].foundName.includes("Leche Entera 1L"), true);
  } finally {
    await ctx.close();
  }
}

async function createTestContext() {
  const prisma = new FakePrismaService();
  const adaptersRegistry = new FakeAdaptersRegistry();

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .overrideProvider(AdaptersRegistry)
    .useValue(adaptersRegistry)
    .compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix("api");
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: "1",
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.listen(0);

  const baseUrl = await app.getUrl();

  return {
    prisma,
    baseUrl,
    async request(method, path, body) {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: body ? { "content-type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      return {
        status: response.status,
        body: await response.json(),
      };
    },
    async close() {
      await app.close();
    },
  };
}

async function seedStore(ctx, overrides) {
  const response = await ctx.request("POST", "/api/v1/stores", {
    name: overrides.name,
    code: overrides.code,
    baseUrl: overrides.baseUrl,
    searchStrategy: "keyword",
    integrationType: "scraping-html",
    requestDelayMs: 100,
    maxResults: 5,
    timeoutMs: 5000,
    isActive: true,
    configJson: { region: "cl" },
  });

  return response.body.data;
}

function createId(prefix) {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function decimal(value) {
  return value == null
    ? null
    : {
        toNumber() {
          return value;
        },
      };
}

function wrapTrackedProduct(item) {
  return {
    ...clone(item),
    sizeValue: decimal(item.sizeValue),
  };
}

function wrapPriceResult(item) {
  return {
    ...clone(item),
    normalPrice: decimal(item.normalPrice),
    promoPrice: decimal(item.promoPrice),
  };
}

function withTrackedProductInclude(item, include, assignments, stores) {
  const base = wrapTrackedProduct(item);
  if (!include?.stores) {
    return base;
  }

  let related = assignments.filter((assignment) => assignment.trackedProductId === item.id);
  related = related.filter((assignment) => matchAssignmentWhere(assignment, include.stores.where));
  related = sortItems(related, include.stores.orderBy);

  return {
    ...base,
    stores: related.map((assignment) =>
      withAssignmentInclude(assignment, include.stores.include, stores),
    ),
  };
}

function withAssignmentInclude(item, include, stores) {
  const base = clone(item);
  if (include?.store) {
    base.store = clone(stores.find((store) => store.id === item.storeId));
  }
  return base;
}

function withRunInclude(item, include, trackedProducts, priceResults, stores) {
  const base = clone(item);

  if (include?.trackedProduct) {
    const trackedProduct = trackedProducts.find((product) => product.id === item.trackedProductId);
    base.trackedProduct = trackedProduct ? wrapTrackedProduct(trackedProduct) : null;
  }

  if (include?.priceResults) {
    let related = priceResults.filter((result) => result.priceSearchRunId === item.id);
    related = sortItems(related, include.priceResults.orderBy);
    base.priceResults = related.map((result) =>
      withPriceResultInclude(result, include.priceResults.include, stores, [item]),
    );
  }

  return base;
}

function withPriceResultInclude(item, include, stores, runs) {
  const base = wrapPriceResult(item);

  if (include?.store) {
    base.store = clone(stores.find((store) => store.id === item.storeId));
  }

  if (include?.priceSearchRun) {
    base.priceSearchRun = clone(runs.find((run) => run.id === item.priceSearchRunId));
  }

  return base;
}

function matchStoreWhere(item, where = {}) {
  if (!where) {
    return true;
  }

  if (where.isActive !== undefined && item.isActive !== where.isActive) {
    return false;
  }

  if (where.code?.contains && !containsInsensitive(item.code, where.code.contains)) {
    return false;
  }

  if (where.OR) {
    return where.OR.some((condition) => matchStoreWhere(item, condition));
  }

  if (where.name?.contains && !containsInsensitive(item.name, where.name.contains)) {
    return false;
  }

  if (
    where.baseUrl?.contains &&
    !containsInsensitive(item.baseUrl, where.baseUrl.contains)
  ) {
    return false;
  }

  return true;
}

function matchTrackedProductWhere(item, where = {}, assignments = []) {
  if (!where) {
    return true;
  }

  if (where.isActive !== undefined && item.isActive !== where.isActive) {
    return false;
  }

  if (where.OR) {
    return where.OR.some((condition) => matchTrackedProductWhere(item, condition, assignments));
  }

  if (
    where.stores?.some?.storeId &&
    !assignments.some(
      (assignment) =>
        assignment.trackedProductId === item.id &&
        assignment.storeId === where.stores.some.storeId,
    )
  ) {
    return false;
  }

  const textChecks = [
    [item.internalName, where.internalName?.contains],
    [item.brand ?? "", where.brand?.contains],
    [item.category ?? "", where.category?.contains],
    [item.defaultQuery, where.defaultQuery?.contains],
    [item.barcode ?? "", where.barcode?.contains],
  ];

  for (const [value, query] of textChecks) {
    if (query && !containsInsensitive(value, query)) {
      return false;
    }
  }

  return true;
}

function matchAssignmentWhere(item, where = {}) {
  if (!where) {
    return true;
  }

  if (where.id && item.id !== where.id) {
    return false;
  }

  if (where.trackedProductId && item.trackedProductId !== where.trackedProductId) {
    return false;
  }

  if (where.storeId && item.storeId !== where.storeId) {
    return false;
  }

  if (where.isActive !== undefined && item.isActive !== where.isActive) {
    return false;
  }

  return true;
}

function matchPriceResultWhere(item, where = {}) {
  if (!where) {
    return true;
  }

  if (where.trackedProductId && item.trackedProductId !== where.trackedProductId) {
    return false;
  }

  if (where.storeId && item.storeId !== where.storeId) {
    return false;
  }

  return true;
}

function containsInsensitive(value, query) {
  return String(value).toLowerCase().includes(String(query).toLowerCase());
}

function sortItems(items, orderBy) {
  if (!orderBy) {
    return items;
  }

  const entries = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...items].sort((left, right) => {
    for (const entry of entries) {
      const [field, direction] = Object.entries(entry)[0];
      const leftValue = left[field];
      const rightValue = right[field];

      if (leftValue === rightValue) {
        continue;
      }

      const leftComparable =
        leftValue instanceof Date ? leftValue.getTime() : leftValue ?? -1;
      const rightComparable =
        rightValue instanceof Date ? rightValue.getTime() : rightValue ?? -1;

      if (leftComparable < rightComparable) {
        return direction === "asc" ? -1 : 1;
      }

      if (leftComparable > rightComparable) {
        return direction === "asc" ? 1 : -1;
      }
    }

    return 0;
  });
}

function paginate(items, skip = 0, take) {
  return take === undefined ? items.slice(skip) : items.slice(skip, skip + take);
}

async function runScenario(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

async function main() {
  await runScenario("stores CRUD works end-to-end", storesCrudScenario);
  await runScenario(
    "tracked products CRUD and store assignment work end-to-end",
    trackedProductsCrudScenario,
  );
  await runScenario(
    "Buscar ahora persists results and exposes current results and history",
    searchScenario,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
