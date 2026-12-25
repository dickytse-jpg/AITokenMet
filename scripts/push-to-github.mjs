import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REPO = 'dickytse-jpg/AITokenMet';
const GH_WIN = 'C:\\Program Files\\GitHub CLI\\gh.exe';
const GH = fs.existsSync(GH_WIN) ? GH_WIN : 'gh';

const args = process.argv.slice(2);
const msgIdx = args.indexOf('--message');
const today = new Date().toISOString().slice(0, 10);
const MESSAGE =
  msgIdx >= 0 && msgIdx + 1 < args.length
    ? args[msgIdx + 1]
    : `chore: sync AITokenMet data and static pages (${today})`;

const EXACT_ALLOWLIST = new Set([
  'data.json',
  'i18n.js',
  'app.js',
  'page-enhancer.js',
  'styles.css',
  'robots.txt',
  'sitemap.xml',
  'CNAME',
]);

function collectAllowlistedFiles() {
  const rels = [];
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (EXACT_ALLOWLIST.has(entry.name) || entry.name.endsWith('.html')) {
      rels.push(entry.name);
    }
  }
  const scriptsDir = path.join(ROOT, 'scripts');
  if (fs.existsSync(scriptsDir)) {
    for (const entry of fs.readdirSync(scriptsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.mjs')) {
        rels.push(`scripts/${entry.name}`);
      }
    }
  }
  return rels.sort();
}

function gitBlobSha1(buf) {
  const header = Buffer.from(`blob ${buf.length}\0`, 'utf8');
  return crypto.createHash('sha1').update(header).update(buf).digest('hex');
}

function ghApi(endpoint, { method = 'GET', payload = null } = {}) {
  const cliArgs = ['api', endpoint, '-X', method];
  let input;
  if (payload !== null) {
    cliArgs.push('--input', '-');
    input = JSON.stringify(payload);
  }
  const out = execFileSync(GH, cliArgs, {
    input,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(out);
}

const ref = ghApi(`repos/${REPO}/git/ref/heads/main`);
const baseCommitSha = ref.object.sha;
const baseCommit = ghApi(`repos/${REPO}/git/commits/${baseCommitSha}`);
const baseTreeSha = baseCommit.tree.sha;
const remoteTree = ghApi(`repos/${REPO}/git/trees/${baseTreeSha}?recursive=1`);

const remoteShas = new Map();
for (const item of remoteTree.tree || []) {
  if (item.type === 'blob') remoteShas.set(item.path, item.sha);
}

const candidates = collectAllowlistedFiles();
const changed = [];
for (const rel of candidates) {
  const fullPath = path.join(ROOT, rel);
  const buf = fs.readFileSync(fullPath);
  const localSha = gitBlobSha1(buf);
  if (remoteShas.get(rel) !== localSha) {
    changed.push({ rel, buf });
  }
}

if (changed.length === 0) {
  console.log('NO_CHANGES_TO_PUSH');
  process.exit(0);
}

console.log('CHANGED_FILES:', changed.map((c) => c.rel).join(', '));

const treeEntries = [];
for (const item of changed) {
  const blob = ghApi(`repos/${REPO}/git/blobs`, {
    method: 'POST',
    payload: { content: item.buf.toString('base64'), encoding: 'base64' },
  });
  treeEntries.push({
    path: item.rel,
    mode: '100644',
    type: 'blob',
    sha: blob.sha,
  });
}

const newTree = ghApi(`repos/${REPO}/git/trees`, {
  method: 'POST',
  payload: { base_tree: baseTreeSha, tree: treeEntries },
});

const newCommit = ghApi(`repos/${REPO}/git/commits`, {
  method: 'POST',
  payload: {
    message: MESSAGE,
    tree: newTree.sha,
    parents: [baseCommitSha],
  },
});

const updatedRef = ghApi(`repos/${REPO}/git/refs/heads/main`, {
  method: 'PATCH',
  payload: { sha: newCommit.sha, force: false },
});

console.log('PUSHED_COMMIT_SHA:', updatedRef.object.sha);
console.log('COMMIT_URL:', `https://github.com/${REPO}/commit/${updatedRef.object.sha}`);
