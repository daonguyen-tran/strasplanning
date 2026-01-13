const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await seedEquipments();
  await seedHeavyEvent();
  console.log("Seeding complete.");
}

async function seedEquipments() {
  await upsertEquipmentWithLengths({
    slug: "gba",
    name: "Glissières béton armé (GBA)",
    category: "GBA",
    width: 0.6,
    lengths: [
      { lengthMeters: 2, label: "2 m" },
      { lengthMeters: 1, label: "1 m" },
    ],
  });

  await upsertEquipmentWithLengths({
    slug: "bloc_beton",
    name: "Bloc de béton",
    category: "BLOC_BETON",
    width: 0.6,
    height: 0.6,
    depth: 1,
    lengths: [
      { lengthMeters: 1, label: "0.6 x 0.6 x 1 m" },
      { lengthMeters: 2.5, label: "0.6 x 0.6 x 2.5 m" },
    ],
  });

  await upsertEquipmentWithLengths({
    slug: "barriere_vauban",
    name: "Barrière Vauban",
    category: "BARRIERE_VAUBAN",
    lengths: [{ lengthMeters: 2, label: "2 m" }],
  });

  await upsertEquipmentWithLengths({
    slug: "barriere_heras",
    name: "Barrière Héras",
    category: "BARRIERE_HERAS",
    hasOccultation: true,
    lengths: [{ lengthMeters: 3.5, label: "3.5 m" }],
  });

  await upsertEquipmentWithLengths({
    slug: "obstacle",
    name: "Obstacle (module)",
    category: "OBSTACLE",
    lengths: [
      { lengthMeters: 0.95, label: "module 0.95 m" },
      { lengthMeters: 1.05, label: "module 1.05 m" },
    ],
  });

  await upsertEquipmentWithLengths({
    slug: "engins_blocage",
    name: "Engin de blocage (ensemble mobile)",
    category: "ENGINS_BLOCAGE",
    lengths: [
      { lengthMeters: 8, label: "8 m" },
      { lengthMeters: 9.35, label: "9.35 m" },
      { lengthMeters: 9.5, label: "9.5 m" },
      { lengthMeters: 11, label: "11 m" },
      { lengthMeters: 16, label: "16 m" },
    ],
  });
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

async function upsertEquipmentWithLengths({
  slug,
  name,
  category,
  width = null,
  height = null,
  depth = null,
  hasOccultation = null,
  lengths = [],
}) {
  const equipment = await prisma.equipment.upsert({
    where: { slug },
    create: {
      slug,
      name,
      category,
      width,
      height,
      depth,
      hasOccultation,
      lengths: lengths.length ? { create: lengths } : undefined,
    },
    update: {
      name,
      category,
      width,
      height,
      depth,
      hasOccultation,
    },
  });

  // Reset lengths for idempotency
  await prisma.equipmentLength.deleteMany({ where: { equipmentId: equipment.id } });
  if (lengths.length) {
    await prisma.equipmentLength.createMany({
      data: lengths.map((l) => ({ ...l, equipmentId: equipment.id })),
    });
  }
}

function randomInRange(base, spread) {
  return base + (Math.random() - 0.5) * spread;
}

function buildPolygon(lat, lng, halfLat = 0.004, halfLng = 0.006) {
  return [
    [lng - halfLng, lat - halfLat],
    [lng + halfLng, lat - halfLat],
    [lng + halfLng, lat + halfLat],
    [lng - halfLng, lat + halfLat],
    [lng - halfLng, lat - halfLat],
  ];
}

// Génère un polygone complexe (70-200 sommets) autour d'un centre
function buildComplexPolygon(lat, lng, vertexMin = 70, vertexMax = 200, baseRadius = 0.004) {
  const vertexCount = Math.floor(vertexMin + Math.random() * (vertexMax - vertexMin));
  const coords = [];
  for (let i = 0; i < vertexCount; i++) {
    const angle = (2 * Math.PI * i) / vertexCount;
    // Rayon avec jitter pour varier la forme (plus "naturel")
    const radius = baseRadius * (0.7 + Math.random() * 0.7);
    const jitterLat = (Math.random() - 0.5) * 0.0008;
    const jitterLng = (Math.random() - 0.5) * 0.0008;
    const ptLat = lat + Math.sin(angle) * radius + jitterLat;
    const ptLng = lng + Math.cos(angle) * radius + jitterLng;
    coords.push([ptLng, ptLat]);
  }
  // Fermer le polygone
  coords.push(coords[0]);
  return coords;
}

async function seedHeavyEvent() {
  const eventName = "Stress Test - 200 points / 30 zones";
  // Clean previous stress data
  await prisma.event.deleteMany({ where: { name: eventName } });
  await prisma.mapPoint.deleteMany({
    where: {
      description: { startsWith: "[STRESS]" },
    },
  });
  await prisma.pointOfInterest.deleteMany({
    where: {
      comment: { startsWith: "[STRESS_POI]" },
      id: { startsWith: "stress-poi-" },
    },
  });

  const baseLat = 48.5734; // Strasbourg center-ish
  const baseLng = 7.7521;

  const event = await prisma.event.create({
    data: {
      name: eventName,
      startDate: new Date(),
      endDate: addDays(new Date(), 7),
      description: "Jeu de données lourd pour tester les performances (zones + points).",
    },
  });

  // Grid-based deterministic zones around Strasbourg
  // Tripler le nombre de zones : 9x10 => 90 zones, points ~630
  const rows = 9;
  const cols = 10;
  const pointsPerZone = 7; // ~630 points total
  const latStep = 0.004; // zones plus compactes (~450m)
  const lngStep = 0.006; // zones plus compactes (~550m)
  const latStart = baseLat - (rows / 2) * latStep;
  const lngStart = baseLng - (cols / 2) * lngStep;
  const halfLat = 0.0015; // height of polygon (plus petit)
  const halfLng = 0.0025; // width of polygon (plus petit)

  const colors = [
    "#0ea5e9", // sky-500
    "#3b82f6", // blue-500
    "#6366f1", // indigo-500
    "#8b5cf6", // violet-500
    "#10b981", // emerald-500
    "#f59e0b", // amber-500
    "#ef4444", // red-500
    "#14b8a6", // teal-500
    "#a855f7", // purple-500
    "#f97316", // orange-500
  ];

  const geometries = [];
  const points = [];
  let pointCounter = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const centerLat = latStart + r * latStep;
      const centerLng = lngStart + c * lngStep;
      const coords = buildComplexPolygon(centerLat, centerLng, 70, 200, Math.max(halfLat, halfLng));
      const zoneName = `[STRESS] Zone ${idx + 1}`;

      geometries.push({
        eventId: event.id,
        type: "Polygon",
        name: zoneName,
        color: colors[idx % colors.length],
        geoJsonData: JSON.stringify({
          type: "Polygon",
          coordinates: [coords],
        }),
      });

      for (let p = 0; p < pointsPerZone; p++) {
        pointCounter += 1;
        const lat = centerLat + randomInRange(0, halfLat * 0.6);
        const lng = centerLng + randomInRange(0, halfLng * 0.6);
        points.push({
          lat,
          lng,
          description: `${zoneName} - Point ${p + 1}`,
          group: zoneName,
          order: pointCounter,
          eventId: event.id,
          timestamp: new Date(),
        });
      }
    }
  }

  // Create points and links
  const createdPoints = await prisma.$transaction(
    points.map((p) =>
      prisma.mapPoint.create({
        data: {
          lat: p.lat,
          lng: p.lng,
          description: p.description,
          group: p.group,
          order: p.order,
          timestamp: p.timestamp,
        },
      })
    )
  );

  await prisma.$transaction(
    createdPoints.map((p) =>
      prisma.eventMapPoint.create({
        data: {
          eventId: event.id,
          mapPointId: p.id,
          description: p.description,
        },
      })
    )
  );

  await prisma.$transaction(
    geometries.map((geometry) => prisma.eventGeometry.create({ data: geometry }))
  );

  // Attacher un équipement minimal à chaque point pour qu'ils apparaissent dans les flux event:getPoints
  const lengthOption = await prisma.equipmentLength.findFirst({});
  if (lengthOption) {
    const pointEquipments = createdPoints.map((p) => ({
      pointId: p.id,
      equipmentId: lengthOption.equipmentId,
      lengthOptionId: lengthOption.id,
      quantity: 1,
      eventId: event.id,
    }));
    await prisma.pointEquipment.createMany({ data: pointEquipments });
    console.log(`Linked equipments to ${pointEquipments.length} points`);
  } else {
    console.warn("No equipment lengths found; points will be created without equipments.");
  }

  console.log(`Seeded heavy event ${event.name} with ${points.length} points and ${geometries.length} zones`);

  await seedPois(baseLat, baseLng);
}

async function seedPois(baseLat, baseLng) {
  const poiCount = 0; // DISABLED STRESS TEST (was 400)
  if (poiCount === 0) return;

  const logoPath = "/logo.png"; // store path instead of huge base64 to avoid oversized payload

  const pois = [];
  for (let i = 0; i < poiCount; i++) {
    // resserrer pour garantir l'affichage dans l'emprise habituelle
    const lat = randomInRange(baseLat, 0.12);
    const lng = randomInRange(baseLng, 0.16);
    const photoCount = Math.floor(Math.random() * 11); // 0 à 10
    const photos = photoCount > 0 ? Array.from({ length: photoCount }).map(() => logoPath) : [];

    pois.push({
      id: `stress-poi-${i + 1}`,
      latitude: lat,
      longitude: lng,
      comment: `[STRESS_POI] POI ${i + 1}`,
      equipmentType: "INFO",
      equipmentDetails: JSON.stringify({ kind: "stress-test" }),
      photos: photos.length ? JSON.stringify(photos) : null,
      order: i + 1,
      sourceDevice: "desktop",
      timestamp: new Date(),
    });
  }

  // supprimer d'abord par id prefix pour éviter collisions
  await prisma.pointOfInterest.deleteMany({
    where: { id: { startsWith: "stress-poi-" } },
  });
  // SQLite client here ne supporte pas skipDuplicates, on supprime avant puis on insère.
  await prisma.pointOfInterest.createMany({ data: pois });
  const inserted = await prisma.pointOfInterest.count({ where: { id: { startsWith: "stress-poi-" } } });
  console.log(`Seeded ${inserted} POI with images (logo.png)`);
}


main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
