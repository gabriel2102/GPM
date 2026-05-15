import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const stores = [
    {
      name: "Lider",
      code: "lider",
      baseUrl: "https://www.lider.cl",
      requestDelayMs: 350,
      maxResults: 5,
      timeoutMs: 8000,
      isActive: true,
    },
    {
      name: "Jumbo",
      code: "jumbo",
      baseUrl: "https://www.jumbo.cl",
      requestDelayMs: 350,
      maxResults: 5,
      timeoutMs: 8000,
      isActive: true,
    },
    {
      name: "Tottus",
      code: "tottus",
      baseUrl: "https://tottus.falabella.com",
      requestDelayMs: 350,
      maxResults: 5,
      timeoutMs: 8000,
      isActive: true,
    },
    {
      name: "Unimarc",
      code: "unimarc",
      baseUrl: "https://www.unimarc.cl",
      requestDelayMs: 350,
      maxResults: 5,
      timeoutMs: 8000,
      isActive: true,
    },
    {
      name: "Santa Isabel",
      code: "santa-isabel",
      baseUrl: "https://www.santaisabel.cl",
      requestDelayMs: 350,
      maxResults: 5,
      timeoutMs: 8000,
      isActive: true,
    },
  ];

  for (const store of stores) {
    await prisma.store.upsert({
      where: { code: store.code },
      update: store,
      create: store,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
