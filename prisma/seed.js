const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {

  // GBA - Glissières béton armé (60 cm de large — 2 m, 1 m)
  await prisma.equipment.create({
    data: {
      slug: "gba",
      name: "Glissières béton armé (GBA)",
      category: "GBA",
      width: 0.6,
      lengths: {
        create: [
          { lengthMeters: 2, label: "2 m" },
          { lengthMeters: 1, label: "1 m" },
        ],
      },
    },
  });

  // Blocs de béton (0.6 x 0.6 x 1 m) et (0.6 x 0.6 x 2.5 m)
  await prisma.equipment.create({
    data: {
      slug: "bloc_beton",
      name: "Bloc de béton",
      category: "BLOC_BETON",
      width: 0.6,
      height: 0.6,
      depth: 1, // default one variant (main depth)
      lengths: {
        create: [
          { lengthMeters: 1, label: "0.6 x 0.6 x 1 m" },
          { lengthMeters: 2.5, label: "0.6 x 0.6 x 2.5 m" },
        ],
      },
    },
  });

  // Barrières Vauban - 2 m
  await prisma.equipment.create({
    data: {
      slug: "barriere_vauban",
      name: "Barrière Vauban",
      category: "BARRIERE_VAUBAN",
      lengths: {
        create: [{ lengthMeters: 2, label: "2 m" }],
      },
    },
  });

  // Barrières Héras - 3.5 m, can have occultation
  await prisma.equipment.create({
    data: {
      slug: "barriere_heras",
      name: "Barrière Héras",
      category: "BARRIERE_HERAS",
      hasOccultation: true,
      lengths: {
        create: [{ lengthMeters: 3.5, label: "3.5 m" }],
      },
    },
  });

  // Obstacles - module width: 0.95 m and 1.05 m (store as lengths.moduleWidth)
  await prisma.equipment.create({
    data: {
      slug: "obstacle",
      name: "Obstacle (module)",
      category: "OBSTACLE",
      lengths: {
        create: [
          { lengthMeters: 0.95, label: "module 0.95 m"},
          { lengthMeters: 1.05, label: "module 1.05 m"},
        ],
      },
    },
  });

  // Engins de blocage - lengths 8 / 9.35 / 9.5 / 11 / 16
  await prisma.equipment.create({
    data: {
      slug: "engins_blocage",
      name: "Engin de blocage (ensemble mobile)",
      category: "ENGINS_BLOCAGE",
      lengths: {
        create: [
          { lengthMeters: 8, label: "8 m" },
          { lengthMeters: 9.35, label: "9.35 m" },
          { lengthMeters: 9.5, label: "9.5 m" },
          { lengthMeters: 11, label: "11 m" },
          { lengthMeters: 16, label: "16 m" },
        ],
      },
    },
  });

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
