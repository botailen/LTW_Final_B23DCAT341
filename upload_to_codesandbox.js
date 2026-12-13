const fs = require('fs');
const path = require('path');
const https = require('https');

const projectRoot = __dirname;

function shouldIgnore(relPath) {
  const parts = relPath.split('/');
  for (const part of parts) {
    if (part === 'node_modules' ||
        part === '.git' ||
        part === '.idea' ||
        part === 'build' ||
        part === '.DS_Store' ||
        part === 'package-lock.json' ||
        part.startsWith('test_') ||
        part === 'generate_images.js' ||
        part === 'upload_to_codesandbox.js') {
      return true;
    }
  }
  return false;
}

function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const fullPath = path.join(dirPath, file);
    const relPath = path.relative(projectRoot, fullPath).replace(/\\/g, '/');

    if (shouldIgnore(relPath)) {
      return;
    }

    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else {
      arrayOfFiles.push(relPath);
    }
  });

  return arrayOfFiles;
}

const allRelFiles = getAllFiles(projectRoot);
console.log('Total files found:', allRelFiles.length);

const payloadFiles = {};

allRelFiles.forEach(relPath => {
  const fullPath = path.join(projectRoot, relPath);
  // Skip raw binary image files since imagesData.js embeds them cleanly
  if (relPath.endsWith('.jpg') || relPath.endsWith('.png') || relPath.endsWith('.ico')) {
    return;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  payloadFiles[relPath] = { content };
});

console.log('Files in payload:', Object.keys(payloadFiles));

const payload = JSON.stringify({
  files: payloadFiles
});

console.log('Payload size (bytes):', Buffer.byteLength(payload));

const req = https.request('https://codesandbox.io/api/v1/sandboxes/define?json=1', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
}, res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status code:', res.statusCode);
    console.log('Response body:', data);
    try {
      const parsed = JSON.parse(data);
      if (parsed.sandbox_id) {
        console.log('\n========================================');
        console.log('CodeSandbox Created Successfully!');
        console.log(`URL: https://codesandbox.io/s/${parsed.sandbox_id}`);
        console.log(`Embed / Dev URL: https://codesandbox.io/p/sandbox/${parsed.sandbox_id}`);
        console.log('========================================\n');
      }
    } catch (e) {
      console.error('Failed to parse JSON response:', e);
    }
  });
});

req.on('error', err => {
  console.error('Request error:', err);
});

req.write(payload);
req.end();
