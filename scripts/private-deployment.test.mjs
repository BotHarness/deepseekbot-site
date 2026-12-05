import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DOC_PAGES } from './docs-pages.mjs';
import { docsMarkdown, docsSitemap, searchIndex } from './docs.ts';

const methods = ['private-named-tunnel', 'private-ingress', 'private-relay'];

test('private deployment is discoverable in both languages and agents receive the full prompt', () => {
  const markdown = docsMarkdown();
  const sitemap = docsSitemap();
  for (const lang of ['zh', 'en']) {
    const prefix = lang === 'zh' ? '' : '/en';
    const index = searchIndex(lang);
    for (const slug of methods) {
      const page = DOC_PAGES.find((entry) => entry.slug === slug);
      assert.equal(page.parent, 'private-connect');
      assert.ok(sitemap.includes(`https://tobs.app${prefix}/docs/${slug}/`));
      assert.ok(index.some((entry) => entry.u.startsWith(`${prefix}/docs/${slug}/`)));
      const guide = markdown.find(
        (entry) => entry.path === `${prefix.slice(1)}${prefix ? '/' : ''}docs/${slug}.md`,
      );
      assert.ok(guide, `${lang}/${slug} has a machine-readable sibling`);
      assert.match(guide.body, /```text\n[\s\S]+?\n```/);
      assert.ok(guide.body.includes(`https://tobs.app${prefix}/docs/${slug}/`));
      assert.ok(guide.body.includes('https://github.com/BotHarness/DeepSeekBot/'));
    }
    const pairing = readFileSync(`content/docs/${lang}/mobile-pairing.md`, 'utf8');
    assert.ok(pairing.includes('/docs/private-connect/'));
  }
});

test('guide links stay on the product site and preserve explicit language changes', () => {
  const markdown = docsMarkdown();
  const english = markdown.find((entry) => entry.path === 'en/docs/private-connect.md');
  const chinese = markdown.find((entry) => entry.path === 'docs/private-ingress.md');
  assert.ok(english.body.includes('https://tobs.app/en/docs/private-relay/'));
  assert.ok(chinese.body.includes('https://tobs.app/en/docs/private-ingress/#reference-configs'));
  assert.ok(chinese.body.includes('https://tobs.app/docs/private-named-tunnel/'));
});

test('relay protocol examples are valid JSON and control frames carry explicit values', () => {
  for (const lang of ['zh', 'en']) {
    const source = readFileSync(`content/docs/${lang}/private-relay-standard.md`, 'utf8');
    const hex = (size) => (lang === 'zh' ? `<${size} 位小写十六进制>` : `<${size} lowercase hex>`);
    const examples = [...source.matchAll(/`(\{[^`]+\})`/g)].map((match) => JSON.parse(match[1]));
    const frames = examples.filter((example) => 'type' in example);
    assert.deepEqual([...new Set(frames.map((frame) => frame.type))].sort(), [
      'admissions',
      'admissions-ack',
      'close',
      'data',
      'open',
    ]);
    for (const frame of frames) {
      if (frame.type === 'admissions') {
        assert.equal(frame.id, hex(32));
        assert.deepEqual(
          frame.entries.map((entry) => entry.hash),
          [hex(64), hex(64)],
        );
        assert.equal(frame.entries[0].expiresAt, undefined);
        assert.ok(Number.isSafeInteger(frame.entries[1].expiresAt));
      } else if (frame.type === 'admissions-ack') {
        assert.equal(frame.id, lang === 'zh' ? '<相同的 id>' : '<same id>');
      } else {
        assert.match(frame.id, /^[a-f0-9]{32}$/);
      }
      if (frame.type === 'data') assert.equal(typeof frame.data, 'string');
    }
  }
});
