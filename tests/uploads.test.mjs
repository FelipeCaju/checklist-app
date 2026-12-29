import test from 'node:test';
import assert from 'node:assert/strict';

import { appendUploadedPhoto, detectImageFormat, fitWithinDimensions, uploadErrorMessage, withTimeout } from '../src/lib/uploads.js';

const bytes = (...values) => new Uint8Array(values);

test('completed upload appends the photo to the latest item state', () => {
  const latestItem = {
    status: 'concluido',
    observation: 'Alterada durante o envio',
    photos: ['existing.jpg'],
  };

  assert.deepEqual(appendUploadedPhoto(latestItem, 'new.jpg'), {
    status: 'concluido',
    observation: 'Alterada durante o envio',
    photos: ['existing.jpg', 'new.jpg'],
  });
});

test('image format is detected from file contents instead of extension', () => {
  assert.equal(detectImageFormat(bytes(0xff, 0xd8, 0xff), 'application/octet-stream', 'arquivo.bin'), 'jpeg');
  assert.equal(detectImageFormat(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), 'png');
  assert.equal(detectImageFormat(bytes(...Buffer.from('RIFF0000WEBP'))), 'webp');
  assert.equal(detectImageFormat(bytes(...Buffer.from('0000ftypheic'))), 'heif');
  assert.equal(detectImageFormat(bytes(...Buffer.from('not an image')), 'image/jpeg', 'fake.jpg'), null);
  assert.equal(detectImageFormat(bytes(...Buffer.from('<?xml version="1.0"?><svg viewBox="0 0 1 1">')), 'image/svg+xml', 'icon.svg'), 'svg');
  assert.equal(detectImageFormat(bytes(...Buffer.from('<?xml version="1.0"?><document>')), 'image/svg+xml', 'fake.svg'), null);
});

test('large image dimensions keep their aspect ratio', () => {
  assert.deepEqual(fitWithinDimensions(4032, 3024, 2560), { width: 2560, height: 1920 });
  assert.deepEqual(fitWithinDimensions(1200, 800, 2560), { width: 1200, height: 800 });
});

test('withTimeout returns a completed upload result', async () => {
  const result = await withTimeout(Promise.resolve({ file_url: 'https://files.example/photo.jpg' }), 50);
  assert.equal(result.file_url, 'https://files.example/photo.jpg');
});

test('withTimeout rejects an upload that remains pending', async () => {
  await assert.rejects(
    withTimeout(new Promise(() => {}), 5),
    (error) => error.code === 'UPLOAD_TIMEOUT'
  );
});

test('upload errors are converted to useful messages', () => {
  assert.match(uploadErrorMessage({ code: 'UPLOAD_TIMEOUT' }), /conexão/i);
  assert.match(uploadErrorMessage({ response: { status: 413 } }), /grande/i);
  assert.match(uploadErrorMessage({ status: 401 }), /sessão/i);
  assert.match(uploadErrorMessage({ code: 'NOT_IMAGE' }), /realmente uma imagem/i);
  assert.match(uploadErrorMessage({ code: 'IMAGE_CORRUPTED' }), /corrompida/i);
  assert.match(uploadErrorMessage(new Error('network')), /conexão/i);
});
