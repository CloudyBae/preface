#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..');
const feature = 'issue-handoff';
const page = join(import.meta.dirname, 'features', feature + '.md');
const run = (cmd, args, cwd = root) => spawnSync(cmd, args, { cwd, encoding: 'utf8' });
function stale() {
  if (!existsSync(page)) return [page];
  const locators = [...readFileSync(page, 'utf8').matchAll(/source: ([\w./-]+)#([\w]+)(?=\s|$)/g)];
  if (!locators.length) return ['missing locators'];
  return locators.filter(([, file, symbol]) => {
    const target = join(root, file);
    return !existsSync(target) || !new RegExp("(?<![.\\w?!*<>=+'-])" + symbol + "(?![\\w?!*<>=+'-])").test(readFileSync(target, 'utf8'));
  }).map(([locator]) => locator);
}
function doctor() {
  const bun = run('bun', ['--version']);
  const browser = run(join(root, 'node_modules/.bin/agent-browser'), ['--version']);
  if (process.versions.node.split('.')[0] !== '24' || bun.status !== 0 || browser.status !== 0)
    throw Error('E_PREREQ_MISSING: use Node 24, Bun and the installed project dependencies');
  return { node: process.version, bun: bun.stdout.trim(), browser: browser.stdout.trim() };
}
function drive() {
  const evidence = mkdtempSync(join(tmpdir(), 'preface-evidence-'));
  const record = { feature, entry_point: 'Entire project > Create Jira issue', proof: 'observable',
    source_state: 'unknown', behavior_state: 'blocked', classification: 'UNKNOWN', basis: 'Local browser harness with synthetic Forge services',
    reason: '', source_identity: null, evidence_dir: evidence };
  let state;
  try {
    const missing = stale();
    if (missing.length) throw Error('E_MAP_STALE: locator not found: drift or removed capability: ' + missing.join(', '));
    record.tools = doctor();
    state = mkdtempSync(join(tmpdir(), 'preface-state-'));
    const files = run('git', ['ls-files', '-z', '--', 'src', 'ui', 'tests', 'package.json', 'bun.lock']);
    if (files.status !== 0) throw Error('Unable to enumerate sources');
    const hash = createHash('sha256');
    for (const file of files.stdout.split('\0').filter(Boolean)) {
      const contents = readFileSync(join(root, file));
      const target = join(state, file);
      mkdirSync(resolve(target, '..'), { recursive: true });
      writeFileSync(target, contents);
      hash.update(JSON.stringify([file, contents.length])).update(contents);
    }
    record.source_identity = { head: run('git', ['rev-parse', 'HEAD']).stdout.trim(), copied_sources_sha256: hash.digest('hex') };
    record.source_state = 'current';
    symlinkSync(join(root, 'node_modules'), join(state, 'node_modules'), 'dir');
    for (const name of ['build', 'browser']) {
      const command = name === 'build' ? ['bun', 'run', 'build'] : [process.execPath, '--test', '--test-reporter=tap', 'tests/e2e/handoff.test.cjs'];
      const result = spawnSync(command[0], command.slice(1), { cwd: state, encoding: 'utf8',
        env: { ...process.env, PATH: join(root, 'node_modules/.bin') + ':' + process.env.PATH } });
      writeFileSync(join(evidence, name + '.log'), JSON.stringify(command) + '\n' + (result.stdout || '') + (result.stderr || ''));
      if (result.status !== 0 || (name === 'browser' && !/^# pass 1$/m.test(result.stdout))) {
        record.behavior_state = 'failed';
        throw Error('E_COMMAND_FAILED: inspect ' + name + '.log');
      }
    }
    record.behavior_state = 'passed';
    record.classification = 'none';
    record.basis += ': engineer observed empty state before Product confirmation, then the Direct label and seeded rationale after reload.';
  } catch (error) {
    record.reason = error.message;
    if (record.reason.startsWith('E_PREREQ')) record.classification = 'unavailable_prerequisite';
    process.exitCode = 1;
  } finally {
    if (state) rmSync(state, { recursive: true, force: true });
    writeFileSync(join(evidence, 'result.json'), JSON.stringify(record, null, 2) + '\n');
    console.log(join(evidence, 'result.json'));
  }
}
switch (process.argv[2]) {
  case 'doctor': console.log(doctor()); break;
  case 'drive': drive(); break;
  case 'cleanup': console.log('Each drive removes its own temporary checkout before returning. Evidence is retained.'); break;
  case 'check-map': {
    const missing = stale();
    if (missing.length) { console.error(missing.join('\n')); process.exitCode = 1; }
    else console.log('All mapped locators resolved.');
    break;
  }
  default: console.error('Use doctor, drive, cleanup or check-map'); process.exitCode = 2;
}
