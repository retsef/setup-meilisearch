const spawn = require('child_process').spawn;
const spawnSync = require('child_process').spawnSync;
const fs = require('fs');
const os = require('os');
const path = require('path');
const process = require('process');

// Meilisearch only ships a v1 major line, so the map mostly exists to
// resolve `latest` and the bare major to a concrete version.
const latestVersion = '1.45.2';

const versionMap = {
  'latest': latestVersion,
  '1': latestVersion
};

const env = Object.assign({}, process.env);

function run() {
  const args = Array.from(arguments);
  console.log(args.join(' '));
  const command = args.shift();
  // spawn is safer and more lightweight than exec
  const ret = spawnSync(command, args, {stdio: 'inherit', env: env});
  if (ret.status !== 0) {
    throw ret.error || `Command failed: ${command}`;
  }
}

function addToEnv(value) {
  fs.appendFileSync(process.env.GITHUB_ENV, `${value}\n`);
}

function getVersion() {
  let version = process.env['INPUT_MEILISEARCH-VERSION'] || 'latest';
  if (versionMap[version]) {
    version = versionMap[version];
  }
  if (!/^1\.\d{1,2}\.\d{1,2}$/.test(version)) {
    throw `Meilisearch version not supported: ${version}`;
  }
  return version;
}

function isWindows() {
  return process.platform == 'win32';
}

function getAsset() {
  if (process.platform == 'darwin') {
    return process.arch == 'arm64' ? 'meilisearch-macos-apple-silicon' : 'meilisearch-macos-amd64';
  } else if (isWindows()) {
    return 'meilisearch-windows-amd64.exe';
  } else {
    return process.arch == 'arm64' ? 'meilisearch-linux-aarch64' : 'meilisearch-linux-amd64';
  }
}

function getUrl() {
  return `https://github.com/meilisearch/meilisearch/releases/download/v${meilisearchVersion}/${getAsset()}`;
}

function download() {
  const url = getUrl();

  if (!fs.existsSync(meiliHome)) {
    fs.mkdirSync(meiliHome, {recursive: true});
  }

  if (isWindows()) {
    run('curl', '-sL', '-o', binPath, url);
  } else {
    run('wget', '-q', '-O', binPath, url);
    fs.chmodSync(binPath, 0o755);
  }
}

function startServer() {
  const args = [
    '--http-addr', `127.0.0.1:${port}`,
    '--db-path', dbPath
  ];

  const serverEnv = Object.assign({}, env);

  const masterKey = (process.env['INPUT_MASTER-KEY'] || '').trim();
  if (masterKey.length > 0) {
    serverEnv.MEILI_MASTER_KEY = masterKey;
  }

  const noAnalytics = (process.env['INPUT_NO-ANALYTICS'] || 'true').trim();
  if (noAnalytics != 'false') {
    serverEnv.MEILI_NO_ANALYTICS = 'true';
  }

  console.log(`${binPath} ${args.join(' ')}`);

  // Meilisearch has no daemon mode, so detach and let it run in the background
  const out = fs.openSync(path.join(meiliHome, 'meilisearch.log'), 'a');
  const child = spawn(binPath, args, {detached: true, stdio: ['ignore', out, out], env: serverEnv});
  child.unref();

  return masterKey;
}

function waitForReady() {
  console.log('Waiting for server to be ready');
  for (let i = 0; i < 30; i++) {
    let ret = spawnSync('curl', ['-s', `localhost:${port}/health`]);
    if (ret.status === 0 && ret.stdout.toString().includes('available')) {
      return;
    }
    spawnSync('sleep', ['1']);
  }
  throw 'Meilisearch did not become ready in time';
}

const meilisearchVersion = getVersion();
const cacheDir = path.join(os.homedir(), 'meilisearch');
const meiliHome = path.join(cacheDir, meilisearchVersion);
const binPath = path.join(meiliHome, isWindows() ? 'meilisearch.exe' : 'meilisearch');
const dbPath = path.join(os.homedir(), 'meilisearch-data');
const port = 7700;

if (!fs.existsSync(binPath)) {
  download();
} else {
  console.log('Meilisearch cached');
}

const masterKey = startServer();

waitForReady();

addToEnv(`MEILISEARCH_URL=http://127.0.0.1:${port}`);
if (masterKey.length > 0) {
  addToEnv(`MEILI_MASTER_KEY=${masterKey}`);
}
