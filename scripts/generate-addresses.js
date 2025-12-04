const https = require('https');
const fs = require('fs');
const zlib = require('zlib');
const readline = require('readline');
const path = require('path');

const COMMUNES_EUROMETROPOLE = [
  'Strasbourg', 'Bischheim', 'Schiltigheim', 'Hoenheim', 'Illkirch-Graffenstaden',
  'Ostwald', 'Lingolsheim', 'Eckbolsheim', 'Oberhausbergen', 'Mittelhausbergen',
  'Niederhausbergen', 'Wolfisheim', 'Holtzheim', 'Entzheim', 'Geispolsheim',
  'Fegersheim', 'Lipsheim', 'Plobsheim', 'Eschau', 'Illkirch', 'Graffenstaden',
  'La Wantzenau', 'Reichstett', 'Souffelweyersheim', 'Vendenheim', 'Lampertheim',
  'Mundolsheim', 'Eckwersheim', 'Griesheim-sur-Souffel', 'Achenheim', 'Breuschwickersheim',
  'Hangenbieten', 'Kolbsheim', 'Oberschaeffolsheim', 'Blaesheim'
];

const CSV_URL = 'https://adresse.data.gouv.fr/data/ban/adresses/latest/csv/adresses-67.csv.gz';
const TEMP_DIR = path.join(__dirname, '../temp');
const OUTPUT_FILE = path.join(__dirname, '../public/data/places.json');

console.log('📥 Téléchargement des adresses du Bas-Rhin...');

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const gzipFile = path.join(TEMP_DIR, 'adresses-67.csv.gz');
const csvFile = path.join(TEMP_DIR, 'adresses-67.csv');

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      
      const totalSize = parseInt(response.headers['content-length'], 10);
      let downloadedSize = 0;
      
      response.on('data', (chunk) => {
        downloadedSize += chunk.length;
        const percent = ((downloadedSize / totalSize) * 100).toFixed(1);
        process.stdout.write(`\r⏳ Téléchargement : ${percent}%`);
      });
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        console.log('\n✅ Téléchargement terminé');
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

function decompressFile(source, dest) {
  return new Promise((resolve, reject) => {
    console.log('📦 Décompression...');
    const gunzip = zlib.createGunzip();
    const input = fs.createReadStream(source);
    const output = fs.createWriteStream(dest);
    
    input.pipe(gunzip).pipe(output);
    
    output.on('finish', () => {
      console.log('✅ Décompression terminée');
      resolve();
    });
    
    output.on('error', reject);
  });
}

async function parseCSV() {
  console.log('🔍 Extraction des adresses de l\'Eurométropole...');
  
  const features = [];
  let lineCount = 0;
  let filteredCount = 0;
  
  // Charger les POI existants
  const poiFilePath = path.join(__dirname, '../public/data/places-poi.json');
  let existingPOI = [];
  
  if (fs.existsSync(poiFilePath)) {
    try {
      const poiData = JSON.parse(fs.readFileSync(poiFilePath, 'utf8'));
      existingPOI = poiData.features || [];
      console.log(`📍 ${existingPOI.length} POI chargés`);
    } catch (error) {
      console.log('⚠️  Pas de POI existants trouvés');
    }
  }
  
  const fileStream = fs.createReadStream(csvFile);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });
  
  let headers = [];
  
  for await (const line of rl) {
    lineCount++;
    
    if (lineCount === 1) {
      headers = line.split(';');
      continue;
    }
    
    const values = line.split(';');
    const data = {};
    headers.forEach((header, index) => {
      data[header] = values[index];
    });
    
    const commune = data.nom_commune;
    
    if (COMMUNES_EUROMETROPOLE.includes(commune)) {
      const lon = parseFloat(data.lon);
      const lat = parseFloat(data.lat);
      
      if (!isNaN(lon) && !isNaN(lat)) {
        const numero = data.numero || '';
        const rep = data.rep || '';
        const nomVoie = data.nom_voie || '';
        const codePostal = data.code_postal || '';
        
        const addressLine = `${numero}${rep} ${nomVoie}`.trim();
        const fullAddress = `${addressLine}, ${codePostal} ${commune}`;
        
        features.push({
          type: 'Feature',
          properties: {
            name: addressLine,
            address: fullAddress,
            type: 'adresse',
            commune: commune,
            code_postal: codePostal
          },
          geometry: {
            type: 'Point',
            coordinates: [lon, lat]
          }
        });
        
        filteredCount++;
        
        if (filteredCount % 10000 === 0) {
          process.stdout.write(`\r📍 ${filteredCount} adresses trouvées...`);
        }
      }
    }
  }
  
  console.log(`\n✅ ${filteredCount} adresses extraites sur ${lineCount} lignes`);
  
  // Fusionner POI existants avec nouvelles adresses
  const allFeatures = [...existingPOI, ...features];
  
  const geojson = {
    type: 'FeatureCollection',
    features: allFeatures
  };
  
  console.log('💾 Écriture du fichier places.json...');
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(geojson, null, 2));
  
  const stats = fs.statSync(OUTPUT_FILE);
  const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
  
  console.log(`✅ Fichier généré : ${OUTPUT_FILE}`);
  console.log(`📊 Taille : ${fileSizeMB} MB`);
  console.log(`📍 Nombre total : ${allFeatures.length} (${existingPOI.length} POI + ${filteredCount} adresses)`);
}

async function cleanup() {
  console.log('🧹 Nettoyage des fichiers temporaires...');
  if (fs.existsSync(gzipFile)) fs.unlinkSync(gzipFile);
  if (fs.existsSync(csvFile)) fs.unlinkSync(csvFile);
  if (fs.existsSync(TEMP_DIR)) fs.rmdirSync(TEMP_DIR);
  console.log('✅ Nettoyage terminé');
}

async function main() {
  try {
    await downloadFile(CSV_URL, gzipFile);
    await decompressFile(gzipFile, csvFile);
    await parseCSV();
    await cleanup();
    console.log('\n🎉 Génération terminée avec succès !');
  } catch (error) {
    console.error('\n❌ Erreur :', error.message);
    process.exit(1);
  }
}

main();
