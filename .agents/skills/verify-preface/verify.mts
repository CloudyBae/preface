#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';

const skill = '.agents/skills/verify-preface';
const root = resolve(import.meta.dirname, '../../..');
const features = ['issue-handoff', 'browser', 'resolver', 'agent-context', 'live-forge', 'live-agent'] as const;
type Feature = typeof features[number];
function isFeature(value: string): value is Feature {
  return features.some(name => name === value);
}
const local = features.filter(feature => !feature.startsWith('live-'));
const registry = {
  'issue-handoff': 'Entire project > Create Jira issue',
  browser: 'Preface project page and issue panel',
  resolver: 'workspace resolver and context rules',
  'agent-context': 'Read-only issue context action',
  'live-forge': 'Personal development site > Jira and Confluence',
  'live-agent': 'Codex desktop or VS Code extension > Preface context tool',
};
const env = { ...process.env, PATH: join(root, 'node_modules/.bin') + delimiter + process.env.PATH };
const run = (cmd: string, args: string[], cwd = root) => spawnSync(cmd, args, { cwd, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
function output(cmd: string, args: string[]) {
  const result = run(cmd, args);
  if (result.status !== 0) throw new Error('Could not run ' + cmd + ' ' + args.join(' '));
  return result.stdout.trimEnd();
}
function stale(feature: Feature) {
  const page = join(root, skill, 'features', feature + '.md');
  if (!existsSync(page)) return [page];
  const sources = [...readFileSync(page, 'utf8').matchAll(/source: ([^\s`]+)/g)].map(match => match[1]);
  if (local.includes(feature) && !sources.length) return [page + ' has no source locators'];
  return sources.filter(locator => {
    const [path, symbol] = locator.split('#');
    if (!symbol || !existsSync(join(root, path))) return true;
    if (path.endsWith('.md')) return false;
    const boundary = "[\\w?!*<>=+'-]";
    return !new RegExp('(?<!\\.|' + boundary + ')' + symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!' + boundary + ')').test(readFileSync(join(root, path), 'utf8'));
  });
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
  const paths = ['src', 'ui', 'tests', skill, 'manifest.yml', 'package.json', 'bun.lock', 'tsconfig.json'];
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
  const integration = testsIn('tests');
  const agent = integration.filter(file => /^tests\/agent[.-]/.test(file));
  if (feature === 'agent-context') {
    if (!agent.includes('tests/agent.test.cts')) throw new Error('Missing primary agent action suite');
    return agent;
  }
  return [...testsIn('tests/unit'), ...integration.filter(file => !agent.includes(file)), skill + '/resolver.test.ts'];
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
    if (feature === 'browser' || feature === 'issue-handoff') execute(state, join(evidence, 'build.log'), ['bun', 'run', 'build'], false);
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
