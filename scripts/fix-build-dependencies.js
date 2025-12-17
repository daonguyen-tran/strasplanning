#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

/**
 * This script fixes missing files in the built Electron app.
 * Specifically, it copies the bluebird js/release directory which is
 * missing from the npm package but required by unzipper.
 */

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`⚠️  Source not found: ${src}`);
    return false;
  }

  const stats = fs.statSync(src);

  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }

    const files = fs.readdirSync(src);
    files.forEach(file => {
      copyRecursive(path.join(src, file), path.join(dest, file));
    });
  } else {
    fs.copyFileSync(src, dest);
  }

  return true;
}

function fixBluebirdDependency(buildPath) {
  const sourcePath = path.join(
    __dirname,
    '..',
    'node_modules',
    'unzipper',
    'node_modules',
    'bluebird',
    'js',
    'release'
  );

  const destPath = path.join(
    buildPath,
    'node_modules',
    'unzipper',
    'node_modules',
    'bluebird',
    'js',
    'release'
  );

  console.log('🔧 Fixing bluebird dependency...');
  console.log(`   Source: ${sourcePath}`);
  console.log(`   Dest: ${destPath}`);

  if (copyRecursive(sourcePath, destPath)) {
    console.log('✅ Bluebird dependency fixed!');
    return true;
  } else {
    console.error('❌ Failed to fix bluebird dependency');
    return false;
  }
}

function findBuildPaths() {
  const releasePath = path.join(__dirname, '..', 'release');

  if (!fs.existsSync(releasePath)) {
    console.error('❌ Release directory not found');
    return [];
  }

  const builds = [];
  const entries = fs.readdirSync(releasePath);

  for (const entry of entries) {
    const fullPath = path.join(releasePath, entry);
    if (fs.statSync(fullPath).isDirectory()) {
      // Check for different build structures
      const appPath = path.join(fullPath, `${entry.split('-')[0]}.app`, 'Contents', 'Resources', 'app');
      const resourcesPath = path.join(fullPath, 'resources', 'app');

      if (fs.existsSync(appPath)) {
        builds.push(appPath);
      } else if (fs.existsSync(resourcesPath)) {
        builds.push(resourcesPath);
      }
    }
  }

  return builds;
}

function main() {
  console.log('🚀 Starting build dependency fix...\n');

  const buildPaths = findBuildPaths();

  if (buildPaths.length === 0) {
    console.error('❌ No build directories found in release/');
    process.exit(1);
  }

  console.log(`📦 Found ${buildPaths.length} build(s):\n`);

  let allSuccess = true;
  for (const buildPath of buildPaths) {
    console.log(`\n📂 Processing: ${buildPath}`);
    if (!fixBluebirdDependency(buildPath)) {
      allSuccess = false;
    }
  }

  if (allSuccess) {
    console.log('\n✅ All builds fixed successfully!');
    process.exit(0);
  } else {
    console.log('\n❌ Some builds failed to fix');
    process.exit(1);
  }
}

main();
