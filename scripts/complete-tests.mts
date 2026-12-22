import type { TestEvent } from 'node:test/reporters';
import process from 'node:process';

export default async function* completeTests(source: AsyncIterable<TestEvent>): AsyncGenerator<string, void> {
  for await (const event of source) {
    if (event.type === 'test:summary' && event.data.file === undefined) {
      const { counts } = event.data;
      if (counts.tests === 0 || counts.skipped > 0 || counts.todo > 0) {
        const reasons = [
          counts.tests === 0 ? 'no tests ran' : undefined,
          counts.skipped > 0 ? `${counts.skipped} skipped` : undefined,
          counts.todo > 0 ? `${counts.todo} TODO` : undefined,
        ].filter((reason): reason is string => reason !== undefined);
        yield `Incomplete test run: ${reasons.join(', ')}.\n`;
        process.exitCode = 1;
      }
    }
  }
}
