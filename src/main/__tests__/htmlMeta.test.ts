import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractHtmlMetadata, resolveSafeFilePath } from '../htmlMeta';

describe('extractHtmlMetadata', () => {
  it('extracts title and description with entities and collapsed whitespace', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <TITLE>  Color &amp; Contrast   Checker  </TITLE>
          <meta name="description" content="Check WCAG &lt;contrast&gt; ratios &#39;instantly&#39;." />
        </head>
      </html>
    `;

    const meta = extractHtmlMetadata(html);
    expect(meta.title).toBe('Color & Contrast Checker');
    expect(meta.description).toBe("Check WCAG <contrast> ratios 'instantly'.");
  });

  it('extracts description when content attribute precedes name attribute', () => {
    const html = `
      <html>
        <head>
          <meta content="Reverse attribute order" name="description" />
        </head>
      </html>
    `;

    const meta = extractHtmlMetadata(html);
    expect(meta.title).toBeUndefined();
    expect(meta.description).toBe('Reverse attribute order');
  });
});

describe('resolveSafeFilePath', () => {
  const rootDir = path.resolve('/tmp/mars-test-root');

  it('resolves empty root path to default entry file', () => {
    expect(resolveSafeFilePath(rootDir, '/', 'index.html')).toBe(
      path.join(rootDir, 'index.html')
    );
    expect(resolveSafeFilePath(rootDir, '', 'tool.html')).toBe(
      path.join(rootDir, 'tool.html')
    );
  });

  it('resolves nested asset paths and URL-encoded Chinese filenames', () => {
    expect(resolveSafeFilePath(rootDir, '/assets/app.js', 'index.html')).toBe(
      path.join(rootDir, 'assets', 'app.js')
    );
    expect(
      resolveSafeFilePath(rootDir, `/${encodeURIComponent('中文工具.html')}`, 'index.html')
    ).toBe(path.join(rootDir, '中文工具.html'));
  });

  it('blocks path traversal attempts and malformed URIs', () => {
    expect(resolveSafeFilePath(rootDir, '/../secret.txt', 'index.html')).toBeNull();
    expect(resolveSafeFilePath(rootDir, '/%2e%2e/secret.txt', 'index.html')).toBeNull();
    expect(resolveSafeFilePath(rootDir, '/assets/../../secret.txt', 'index.html')).toBeNull();
    expect(resolveSafeFilePath(rootDir, '/%E0%A4%A', 'index.html')).toBeNull();
  });
});
