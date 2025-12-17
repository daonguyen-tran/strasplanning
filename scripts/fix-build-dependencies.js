#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

/**
 * This script fixes missing files in the built Electron app.
 * Specifically, it:
 * 1. Verifies that the React build is complete (index.html and JS files exist)
 * 2. Copies the bluebird js/release directory which is missing from the npm package but required by unzipper
 * 3. Ensures all node_modules are properly included in the packaged app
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
    if (!fs.statSync(fullPath).isDirectory()) {
      continue;
    }

    // Check for different build structures based on platform
    let appPath = null;

    // macOS: Nidhoggr.app/Contents/Resources/app
    const macAppPath = path.join(fullPath, `${entry.split('-')[0]}.app`, 'Contents', 'Resources', 'app');
    if (fs.existsSync(macAppPath)) {
      appPath = macAppPath;
      console.log(`   Found macOS build: ${entry}`);
    }

    // Windows/Linux: resources/app
    if (!appPath) {
      const resourcesPath = path.join(fullPath, 'resources', 'app');
      if (fs.existsSync(resourcesPath)) {
        appPath = resourcesPath;
        console.log(`   Found Windows/Linux build: ${entry}`);
      }
    }

    // Alternative structure: direct app folder
    if (!appPath) {
      const directAppPath = path.join(fullPath, 'app');
      if (fs.existsSync(directAppPath)) {
        appPath = directAppPath;
        console.log(`   Found direct app build: ${entry}`);
      }
    }

    if (appPath) {
      builds.push(appPath);
    } else {
      console.warn(`   ⚠️  Could not find app directory in: ${entry}`);
    }
  }

  return builds;
}

function verifyBuildIntegrity(buildPath) {
  console.log('🔍 Verifying build integrity...');

  const buildDir = path.join(buildPath, 'build');
  const indexHtml = path.join(buildDir, 'index.html');
  const staticDir = path.join(buildDir, 'static');

  if (!fs.existsSync(buildDir)) {
    console.error(`❌ Build directory not found: ${buildDir}`);
    return false;
  }

  if (!fs.existsSync(indexHtml)) {
    console.error(`❌ index.html not found: ${indexHtml}`);
    return false;
  }

  if (!fs.existsSync(staticDir)) {
    console.error(`❌ Static directory not found: ${staticDir}`);
    return false;
  }

  const jsDir = path.join(staticDir, 'js');
  if (!fs.existsSync(jsDir)) {
    console.error(`❌ JavaScript directory not found: ${jsDir}`);
    return false;
  }

  const jsFiles = fs.readdirSync(jsDir).filter(f => f.endsWith('.js'));
  if (jsFiles.length === 0) {
    console.error(`❌ No JavaScript files found in: ${jsDir}`);
    return false;
  }

  console.log(`✅ Build integrity verified (${jsFiles.length} JS files found)`);
  return true;
}

function verifyNodeModules(buildPath) {
  console.log('🔍 Verifying node_modules...');

  const nodeModulesPath = path.join(buildPath, 'node_modules');

  if (!fs.existsSync(nodeModulesPath)) {
    console.error(`❌ node_modules not found: ${nodeModulesPath}`);
    return false;
  }

  // Check for critical dependencies
  const criticalDeps = [
    '@prisma/client',
    'express',
    'ws',
    'electron'
  ];

  const missingDeps = [];
  for (const dep of criticalDeps) {
    const depPath = path.join(nodeModulesPath, dep);
    if (!fs.existsSync(depPath)) {
      missingDeps.push(dep);
    }
  }

  if (missingDeps.length > 0) {
    console.warn(`⚠️  Missing critical dependencies: ${missingDeps.join(', ')}`);
    console.warn('   The build may still work, but some features might be unavailable.');
  } else {
    console.log('✅ All critical dependencies found');
  }

  return true;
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

    // Verify build integrity
    if (!verifyBuildIntegrity(buildPath)) {
      console.error('❌ Build integrity check failed');
      allSuccess = false;
      continue;
    }

    // Verify node_modules
    if (!verifyNodeModules(buildPath)) {
      console.error('❌ node_modules verification failed');
      allSuccess = false;
      continue;
    }

    // Fix bluebird dependency
    if (!fixBluebirdDependency(buildPath)) {
      allSuccess = false;
    }
  }

  if (allSuccess) {
    console.log('\n✅ All builds fixed and verified successfully!');
    process.exit(0);
  } else {
    console.log('\n❌ Some builds failed to fix or verify');
    process.exit(1);
  }
}

main();
