#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import MarkdownIt from 'markdown-it';
import { parse } from 'yaml';

const skill = '.agents/skills/verify-preface';
const root = resolve(import.meta.dirname, '../../..');
const features = ['issue-handoff', 'browser', 'resolver', 'live-forge', 'live-agent'] as const;
type Feature = typeof features[number];
function isFeature(value: string): value is Feature {
  return features.some(name => name === value);
}
const local = features.slice(0, 3);
const registry = {
  'issue-handoff': 'Entire project > Create Jira issue',
  browser: 'Preface project page and issue panel',
  resolver: 'workspace resolver and context rules',
  'live-forge': 'Personal development site > Jira and Confluence',
  'live-agent': 'VS Code > Codex > Preface context tool',
};
const env = { ...process.env, PATH: join(root, 'node_modules/.bin') + delimiter + process.env.PATH };
const run = (cmd: string, args: string[], cwd = root) => spawnSync(cmd, args, { cwd, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
function output(cmd: string, args: string[]) {
  const result = run(cmd, args);
  if (result.status !== 0) throw new Error('Could not run ' + cmd + ' ' + args.join(' '));
  return result.stdout.trimEnd();
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const markdown = new MarkdownIt('commonmark');
function markdownLabels(content: string) {
  const tokens = markdown.parse(content, {});
  const labels: string[] = [];
  for (let index = 0; index < tokens.length; index++) {
    const item = tokens[index];
    if (item.type !== 'list_item_open') continue;
    const paragraph = tokens[index + 1];
    const inline = tokens[index + 2];
    if (paragraph?.type !== 'paragraph_open' || inline?.type !== 'inline' || !inline.children) continue;
    const start = inline.children.findIndex(child => child.type !== 'text' || child.content.length > 0);
    if (start < 0 || inline.children[start]?.type !== 'strong_open') continue;
    const stop = inline.children.findIndex((child, childIndex) => childIndex > start && child.type === 'strong_close');
    if (stop < 0) continue;
    const labelParts = inline.children.slice(start + 1, stop);
    if (labelParts.some(child => child.type !== 'text')) continue;
    const label = labelParts.map(child => child.content).join('');
    const trailing = inline.children.slice(stop + 1).find(child => child.type !== 'text' || child.content.length > 0);
    if (trailing && trailing.type !== 'softbreak' && !(trailing.type === 'text' && /^[\s\p{P}]/u.test(trailing.content))) continue;
    if (label) labels.push(label);
  }
  return labels;
}
function stale(feature: Feature) {
  const page = join(root, skill, 'features', feature + '.md');
  if (!existsSync(page)) return [page];
  const content = readFileSync(page, 'utf8');
  const sources = [...content.matchAll(/(?:^|[ \t])source:[ \t]*([^\r\n]*)/gm)].map(match => match[1].trim());
  if (!sources.length) return [page + ' has no source locators'];
  const missing: string[] = [];
  for (const original of sources) {
    const locator = original.startsWith('`') && original.endsWith('`') ? original.slice(1, -1) : original;
    const parts = locator.split('#');
    const segments = parts[0]?.split('/') ?? [];
    if (parts.length !== 2 || !/^[\w./-]+$/.test(parts[0]) || segments.some(segment => !segment || segment === '.' || segment === '..') || !/^[\w-]+$/.test(parts[1])) {
      missing.push(original);
      continue;
    }
    const [path, symbol] = parts;
    const sourcePath = join(root, path);
    if (!existsSync(sourcePath)) {
      missing.push(original);
      continue;
    }
    if (path.endsWith('.md')) {
      if (!markdownLabels(readFileSync(sourcePath, 'utf8')).includes(symbol)) missing.push(original);
      continue;
    }
    if (path.endsWith('manifest.yml')) {
      const moduleName = symbol === 'context-home' ? 'jira:projectPage' : symbol === 'context-ticket' ? 'jira:issueContext' : undefined;
      if (!moduleName) {
        missing.push(original);
        continue;
      }
      let manifest: unknown;
      try {
        manifest = parse(readFileSync(sourcePath, 'utf8'));
      } catch {
        missing.push(original);
        continue;
      }
      if (!isRecord(manifest) || !isRecord(manifest.modules)) {
        missing.push(original);
        continue;
      }
      const entries = manifest.modules[moduleName];
      if (!Array.isArray(entries) || !entries.every(entry => isRecord(entry) && typeof entry.key === 'string') || !entries.some(entry => isRecord(entry) && entry.key === symbol)) missing.push(original);
      continue;
    }
    if (!/\.tsx?$/.test(path)) {
      missing.push(original);
      continue;
    }
    const source = ts.createSourceFile(sourcePath, readFileSync(sourcePath, 'utf8'), ts.ScriptTarget.Latest, true);
    const declaration = source.statements.some(statement => ts.isFunctionDeclaration(statement) && statement.body && statement.name?.text === symbol && !statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DeclareKeyword));
    if (!declaration) missing.push(original);
  }
  return missing;
}
function doctor() {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const node = process.versions.node;
  const bun = output('bun', ['--version']);
  const browser = output(join(root, 'node_modules/.bin/agent-browser'), ['--version']);
  if (!node.startsWith('24.') || pkg.packageManager !== 'bun@' + bun || browser !== 'agent-browser ' + pkg.devDependencies['agent-browser'])
    throw new Error('Use Node 24 and the Bun and agent-browser versions pinned in package.json.');
  return { node, bun, browser };
}
function snapshot(dir: string) {
  const identity = createHash('sha256');
  const paths = ['src', 'ui', 'tests', skill, 'scripts/complete-tests.mts', 'manifest.yml', 'package.json', 'bun.lock', 'tsconfig.json'];
  const pending = output('git', ['ls-files', '--others', '--exclude-standard', '--', ...paths]);
  if (pending) throw new Error('Stage the new verification inputs before running: ' + pending);
  const tracked = output('git', ['ls-files', '-z', '--', ...paths]);
  for (const file of tracked.split('\0').filter(Boolean)) {
    const bytes = readFileSync(join(root, file));
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), bytes);
    identity.update(JSON.stringify([file, bytes.length])).update(bytes);
  }
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  return identity.digest('hex');
}
function suites(feature: Feature, dir: string) {
  const testsIn = (folder: string) => readdirSync(join(dir, folder))
    .filter(file => file.endsWith('.test.cts')).toSorted().map(file => folder + '/' + file);
  const handoff = ['tests/e2e/handoff.test.cts', 'tests/e2e/association-retry.test.cts', 'tests/e2e/project-creation.test.cts'];
  if (feature === 'issue-handoff') return handoff;
  if (feature === 'browser') return [skill + '/browser.test.ts', ...testsIn('tests/e2e').filter(file => !handoff.includes(file))];
  return [...testsIn('tests/unit'), ...testsIn('tests'), skill + '/resolver.test.ts'];
}
function execute(dir: string, destination: string, args: string[], isTest: boolean) {
  const proc = run(args[0], args.slice(1), dir);
  const stdout = proc.stdout ?? '';
  writeFileSync(destination, JSON.stringify(args) + '\n' + stdout + (proc.stderr ?? '') + (proc.error?.message ?? ''));
  if (proc.status !== 0) throw new Error('Command failed. See ' + destination);
  if (isTest && (!/^# pass [1-9]\d*$/m.test(stdout) || !['fail', 'cancelled', 'skipped', 'todo'].every(key => stdout.includes('# ' + key + ' 0\n'))))
    throw new Error('Incomplete test run. See ' + destination);
}
interface Evidence {
  feature: Feature;
  entry_point: string;
  proof: 'observable';
  source_state: 'unknown' | 'current';
  behavior_state: 'blocked' | 'failed' | 'passed';
  classification: 'UNKNOWN' | 'unavailable_prerequisite' | 'none';
  basis: string;
  reason: string;
  source_identity: { head: string; copied_sources_sha256?: string };
  evidence_dir: string;
  tools?: ReturnType<typeof doctor>;
}
function drive(feature: Feature, directory: string, head: string) {
  const evidence = join(directory, feature);
  mkdirSync(evidence);
  const record: Evidence = { feature, entry_point: registry[feature], proof: 'observable',
    source_state: 'unknown', behavior_state: 'blocked', classification: 'UNKNOWN', basis: '', reason: '',
    source_identity: { head }, evidence_dir: evidence };
  let state: string | undefined;
  try {
    const missing = stale(feature);
    if (missing.length) throw new Error('E_MAP_STALE: ' + missing.join(', '));
    if (!local.includes(feature)) {
      record.classification = 'unavailable_prerequisite';
      record.basis = 'No hosted user session or external Codex invocation is exercised by this command.';
      throw new Error('Manual evidence required. Follow ' + skill + '/features/' + feature + '.md');
    }
    record.classification = 'unavailable_prerequisite';
    record.tools = doctor();
    state = mkdtempSync(join(tmpdir(), 'preface-state-'));
    record.source_identity.copied_sources_sha256 = snapshot(state);
    record.source_state = 'current';
    record.classification = 'UNKNOWN';
    record.basis = 'Real Preface code with simulated Forge services. See each named assertion in the test logs.';
    record.behavior_state = 'failed';
    if (feature !== 'resolver') execute(state, join(evidence, 'build.log'), ['bun', 'run', 'build'], false);
    const failures = [];
    for (const [index, suite] of suites(feature, state).entries()) {
      try {
        execute(state, join(evidence, 'suite-' + (index + 1) + '.log'), [process.execPath, '--test', '--test-reporter=tap', suite], true);
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }
    }
    if (failures.length) throw new Error(failures.join(' '));
    record.behavior_state = 'passed';
    record.classification = 'none';
  } catch (error) {
    record.reason = error instanceof Error ? error.message : String(error);
  } finally {
    if (state) rmSync(state, { recursive: true, force: true });
    writeFileSync(join(evidence, 'result.json'), JSON.stringify(record, null, 2) + '\n');
  }
  return record;
}
function main() {
  const [action, selection, ...extra] = process.argv.slice(2);
  const feature = selection ?? 'issue-handoff';
  if (extra.length || (selection && action !== 'drive') || !isFeature(feature)) throw new Error('Invalid verification arguments.');
  if (action === 'doctor') {
    process.stdout.write(JSON.stringify(doctor()) + '\n');
    return;
  }
  if (action === 'cleanup') {
    process.stdout.write('Each completed drive removes its own checkout. Evidence is retained.\n');
    return;
  }
  if (action === 'check-map') {
    const missing = features.flatMap(stale);
    if (missing.length) throw new Error(missing.join('\n'));
    process.stdout.write('All mapped locators resolved.\n');
    return;
  }
  if (!['all', 'local', 'drive'].includes(action)) throw new Error('Use doctor, drive [feature], local, all, cleanup or check-map.');
  const selected = action === 'all' ? features : action === 'local' ? local : [feature];
  const directory = mkdtempSync(join(tmpdir(), 'preface-evidence-'));
  const head = output('git', ['rev-parse', 'HEAD']);
  const records = selected.map(name => drive(name, directory, head));
  const summary = join(directory, 'result.json');
  writeFileSync(summary, JSON.stringify(action === 'drive' ? records[0] : records, null, 2) + '\n');
  for (const record of records) process.stderr.write(record.feature + ': ' + record.behavior_state + (record.reason ? ' (' + record.reason + ')' : '') + '\n');
  process.stdout.write(summary + '\n');
  process.exitCode = records.some(row => row.behavior_state === 'failed') ? 1 : records.some(row => row.behavior_state !== 'passed') ? 3 : 0;
}
try { main(); } catch (error) { process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n'); process.exitCode = 1; }
