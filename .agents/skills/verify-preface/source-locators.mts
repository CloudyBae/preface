import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import ts from 'typescript';
import { parse } from 'yaml';

type MarkdownToken = ReturnType<MarkdownIt['parse']>[number];
type InlineToken = NonNullable<MarkdownToken['children']>[number];
type SourceLocator = { locator: string; module?: string };
type TextRange = { start: number; end: number };

const markdown = new MarkdownIt('commonmark', { html: true });

function overlaps(start: number, end: number, ranges: TextRange[]) {
  return ranges.some(range => start < range.end && range.start < end);
}

function itemLocators(children: InlineToken[]) {
  let content = '';
  const codeRanges: TextRange[] = [];
  for (const child of children) {
    if (child.type === 'text' || child.type === 'code_inline') {
      const start = content.length;
      content += child.content;
      if (child.type === 'code_inline') codeRanges.push({ start, end: content.length });
    } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
      content += '\n';
    }
  }
  const locators: SourceLocator[] = [];
  for (const marker of content.matchAll(/(?:^|[\s])source:[\t ]*/gu)) {
    const start = marker.index + marker[0].lastIndexOf('source:');
    if (overlaps(start, start + 7, codeRanges)) continue;
    const locator = content.slice(start + 7).trimStart().match(/^[^\s]+/u)?.[0] ?? '';
    const preceding = content.slice(0, start);
    const module = /module:[\t \n]+([^\s]+)[\t \n]*$/u.exec(preceding);
    locators.push({ locator, module: module && !overlaps(module.index, start, codeRanges) ? module[1] : undefined });
  }
  return locators;
}

export function visibleSourceLocators(content: string) {
  const tokens = markdown.parse(content, {});
  const locators: SourceLocator[] = [];
  const itemStack: InlineToken[][] = [];
  let inSubfeatures = false;
  let missingItems = 0;
  for (let index = 0; index < tokens.length; index++) {
    const item = tokens[index];
    if (item.type === 'heading_open') {
      const title = tokens[index + 1];
      inSubfeatures = item.tag === 'h2' && title?.type === 'inline' && title.content.trim() === 'Sub-features';
      continue;
    }
    if (!inSubfeatures) continue;
    if (item.type === 'list_item_open') {
      itemStack.push([]);
    } else if (item.type === 'list_item_close') {
      const children = itemStack.pop();
      if (!children) continue;
      const fields = itemLocators(children);
      if (!fields.length) missingItems++;
      for (const field of fields) {
        if (!field.locator) missingItems++;
        else locators.push(field);
      }
    } else if (item.type === 'inline' && itemStack.length) {
      itemStack[itemStack.length - 1].push(...(item.children ?? []));
    }
  }
  return { locators, missingItems };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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
    if (trailing && trailing.type !== 'softbreak' && trailing.type !== 'hardbreak' && !(trailing.type === 'text' && /^[\s\p{P}]/u.test(trailing.content))) continue;
    if (label) labels.push(label);
  }
  return labels;
}

function hasCallable(source: ts.SourceFile, symbol: string) {
  return source.statements.some(statement => {
    if (ts.isFunctionDeclaration(statement))
      return statement.body && statement.name?.text === symbol && !statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DeclareKeyword);
    if (!ts.isVariableStatement(statement) || statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DeclareKeyword)) return false;
    return statement.declarationList.declarations.some(declaration => {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== symbol || !declaration.initializer) return false;
      let initializer = declaration.initializer;
      while (ts.isParenthesizedExpression(initializer)) initializer = initializer.expression;
      return ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer);
    });
  });
}

export function sourceLocatorIsCurrent(root: string, source: SourceLocator) {
  const parts = source.locator.split('#');
  const path = parts[0] ?? '';
  const symbol = parts[1] ?? '';
  const segments = path.split('/');
  if (parts.length !== 2 || !/^[\w./-]+$/u.test(path) || segments.some(segment => !segment || segment === '.' || segment === '..') || !/^[\w-]+$/u.test(symbol)) return false;
  const sourcePath = join(root, path);
  if (!existsSync(sourcePath)) return false;
  if (path.endsWith('.md')) return markdownLabels(readFileSync(sourcePath, 'utf8')).includes(symbol);
  if (path.endsWith('manifest.yml')) {
    const moduleName = source.module;
    if (moduleName !== 'jira:projectPage' && moduleName !== 'jira:issueContext') return false;
    let manifest: unknown;
    try {
      manifest = parse(readFileSync(sourcePath, 'utf8'));
    } catch {
      return false;
    }
    if (!isRecord(manifest) || !isRecord(manifest.modules)) return false;
    const entries = manifest.modules[moduleName];
    return Array.isArray(entries) && entries.every(entry => isRecord(entry) && typeof entry.key === 'string') && entries.some(entry => isRecord(entry) && entry.key === symbol);
  }
  if (!/\.tsx?$/u.test(path)) return false;
  const sourceFile = ts.createSourceFile(sourcePath, readFileSync(sourcePath, 'utf8'), ts.ScriptTarget.Latest, true);
  return hasCallable(sourceFile, symbol);
}
