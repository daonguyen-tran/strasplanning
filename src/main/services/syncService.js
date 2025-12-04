const fs = require('fs');
const path = require('path');

/**
 * Resolve the bundled sample JSON file path.
 * Works in dev (public/) and packaged (build/).
 */
function getSampleJsonPath() {
    const devPath = path.join(__dirname, '../../..', 'public', 'sample-sync.json');
    const prodPath = path.join(__dirname, '../../..', 'build', 'sample-sync.json');
    return fs.existsSync(devPath) ? devPath : prodPath;
}

/**
 * Read and parse the sample JSON file.
 */
function readSampleJson() {
    const filePath = getSampleJsonPath();
    if (!fs.existsSync(filePath)) {
        throw new Error(`Sample file not found: ${filePath}`);
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
}

/**
 * Import sample JSON into the database.
 * Upserts Test, creates/updates Location and Object entries.
 * Guards against missing models in the generated Prisma client.
 */
async function importSampleData(prisma) {
    const payload = readSampleJson();

    const summary = await prisma.$transaction(async (tx) => {
        const out = {
            tests: { upserted: 0 },
            locations: { created: 0, updated: 0, skipped: 0 },
            objects: { created: 0, updated: 0, skipped: 0 }
        };

        // Import Tests
        if (Array.isArray(payload.tests) && tx.test) {
            for (const t of payload.tests) {
                if (!t || !t.name) continue;
                await tx.test.upsert({
                    where: { name: t.name },
                    update: {},
                    create: { name: t.name }
                });
                out.tests.upserted += 1;
            }
        }

        // Import Locations (if model exists)
        if (Array.isArray(payload.locations)) {
            if (!tx.location) {
                out.locations.skipped = payload.locations.length;
            } else {
                for (const loc of payload.locations) {
                    if (!loc) continue;
                    const existing = loc.name
                        ? await tx.location.findFirst({ where: { name: loc.name } })
                        : null;
                    if (existing) {
                        await tx.location.update({
                            where: { id: existing.id },
                            data: {
                                description: loc.description ?? existing.description,
                                latitude: typeof loc.latitude === 'number' ? loc.latitude : existing.latitude,
                                longitude: typeof loc.longitude === 'number' ? loc.longitude : existing.longitude
                            }
                        });
                        out.locations.updated += 1;
                    } else {
                        await tx.location.create({
                            data: {
                                name: loc.name ?? 'unnamed',
                                description: loc.description ?? '',
                                latitude: typeof loc.latitude === 'number' ? loc.latitude : 0,
                                longitude: typeof loc.longitude === 'number' ? loc.longitude : 0
                            }
                        });
                        out.locations.created += 1;
                    }
                }
            }
        }

        // Import Objects (if model exists)
        if (Array.isArray(payload.objects)) {
            if (!tx.object) {
                out.objects.skipped = payload.objects.length;
            } else {
                for (const obj of payload.objects) {
                    if (!obj) continue;
                    const existing = obj.name
                        ? await tx.object.findFirst({ where: { name: obj.name } })
                        : null;
                    if (existing) {
                        await tx.object.update({
                            where: { id: existing.id },
                            data: {
                                description: obj.description ?? existing.description
                            }
                        });
                        out.objects.updated += 1;
                    } else {
                        await tx.object.create({
                            data: {
                                name: obj.name ?? 'unnamed',
                                description: obj.description ?? ''
                            }
                        });
                        out.objects.created += 1;
                    }
                }
            }
        }

        return out;
    });

    return summary;
}

module.exports = {
    readSampleJson,
    importSampleData
};
