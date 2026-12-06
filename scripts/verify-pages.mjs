import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE_PATH = '/Lyoficon/';
const FRAME_COUNT = 190;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function getAssetPaths(html) {
  return {
    scriptPath: html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1],
    stylesheetPath: html.match(/<link[^>]+href="([^"]+\.css)"/)?.[1],
  };
}

function assertBaseAsset(path, label) {
  assert(
    typeof path === 'string' && path.startsWith(`${BASE_PATH}assets/`),
    `${label} does not use the ${BASE_PATH} base path.`,
  );
}

async function verifyBuildOutput() {
  const html = await readFile('dist/index.html', 'utf8');
  const { scriptPath, stylesheetPath } = getAssetPaths(html);
  assertBaseAsset(scriptPath, 'JavaScript');
  assertBaseAsset(stylesheetPath, 'CSS');

  for (const assetPath of [scriptPath, stylesheetPath]) {
    await access(join('dist', assetPath.slice(BASE_PATH.length)));
  }

  const frameFiles = await readdir('dist/frames');
  const expectedFrames = Array.from(
    { length: FRAME_COUNT },
    (_, index) => `${String(index + 1).padStart(4, '0')}.jpg`,
  );
  const actualFrames = frameFiles.filter((file) => /^\d{4}\.jpg$/.test(file));
  assert(
    actualFrames.length === FRAME_COUNT &&
      expectedFrames.every((file) => actualFrames.includes(file)),
    `Expected all ${FRAME_COUNT} frame files in dist/frames.`,
  );

  console.log(
    `Verified ${stylesheetPath}, ${scriptPath}, and ${FRAME_COUNT} frames in dist.`,
  );
}

async function verifyPublishedSite(siteUrl) {
  const pageUrl = new URL(siteUrl);
  assert(
    pageUrl.pathname.endsWith(BASE_PATH),
    `The site URL must end with ${BASE_PATH}.`,
  );
  const maxAttempts = 12;
  let lastError = 'The published page did not return a successful response.';

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const pageResponse = await fetch(pageUrl, {
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
      const publishedHtml = await pageResponse.text();
      assert(pageResponse.ok, `Published page returned HTTP ${pageResponse.status}.`);
      const { scriptPath, stylesheetPath } = getAssetPaths(publishedHtml);
      assertBaseAsset(scriptPath, 'Published JavaScript');
      assertBaseAsset(stylesheetPath, 'Published CSS');
      assert(
        publishedHtml.includes(`src="${scriptPath}"`) &&
          publishedHtml.includes(`href="${stylesheetPath}"`),
        'Published HTML does not reference production CSS and JavaScript.',
      );

      const expectedFrames = Array.from(
        { length: FRAME_COUNT },
        (_, index) => `${String(index + 1).padStart(4, '0')}.jpg`,
      );
      for (const assetPath of [stylesheetPath, scriptPath]) {
        const response = await fetch(new URL(assetPath, pageUrl), {
          cache: 'no-store',
          signal: AbortSignal.timeout(15000),
        });
        assert(response.ok, `Published asset ${assetPath} returned HTTP ${response.status}.`);
        const contentType = response.headers.get('content-type') ?? '';
        assert(
          contentType.includes(assetPath.endsWith('.css') ? 'text/css' : 'javascript'),
          `Published asset ${assetPath} returned unexpected content type ${contentType}.`,
        );
        assert(
          (await response.arrayBuffer()).byteLength > 0,
          `Published asset ${assetPath} is empty.`,
        );
      }

      for (let start = 0; start < expectedFrames.length; start += 20) {
        const batch = expectedFrames.slice(start, start + 20);
        await Promise.all(
          batch.map((file) =>
            (async () => {
              const response = await fetch(new URL(`frames/${file}`, pageUrl), {
                cache: 'no-store',
                signal: AbortSignal.timeout(15000),
              });
              assert(
                response.ok,
                `Published frame ${file} returned HTTP ${response.status}.`,
              );
              assert(
                (response.headers.get('content-type') ?? '').includes('image/jpeg'),
                `Published frame ${file} is not served as a JPEG.`,
              );
              assert(
                (await response.arrayBuffer()).byteLength > 0,
                `Published frame ${file} is empty.`,
              );
            })(),
          ),
        );
      }

      console.log(`Verified published CSS, JavaScript, and all ${FRAME_COUNT} frames at ${pageUrl}`);
      return;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }

  throw new Error(`Published site verification failed after ${maxAttempts} attempts: ${lastError}`);
}

const urlIndex = process.argv.indexOf('--url');
if (urlIndex === -1) {
  await verifyBuildOutput();
} else {
  const siteUrl = process.argv[urlIndex + 1];
  assert(siteUrl, 'A site URL must follow --url.');
  await verifyPublishedSite(siteUrl);
}
