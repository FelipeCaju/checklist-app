export const PHOTO_UPLOAD_TIMEOUT_MS = 90_000;
export const PHOTO_TARGET_BYTES = 8 * 1024 * 1024;
export const PHOTO_MAX_DIMENSION = 2560;

const SIGNATURE_BYTES = 512;
const DIRECT_UPLOAD_FORMATS = new Set(['jpeg', 'png', 'webp']);
const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1']);

function ascii(bytes, start, length) {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

export function detectImageFormat(bytes, declaredType = '', fileName = '') {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)) return 'png';
  if (ascii(bytes, 0, 4) === 'GIF8') return 'gif';
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') return 'webp';
  if (ascii(bytes, 0, 2) === 'BM') return 'bmp';
  if ((ascii(bytes, 0, 4) === 'II*\u0000') || (ascii(bytes, 0, 4) === 'MM\u0000*')) return 'tiff';

  if (ascii(bytes, 4, 4) === 'ftyp') {
    const brand = ascii(bytes, 8, 4).toLowerCase();
    if (HEIF_BRANDS.has(brand)) return 'heif';
    if (brand === 'avif' || brand === 'avis') return 'avif';
  }

  const normalizedType = String(declaredType).toLowerCase();
  const normalizedName = String(fileName).toLowerCase();
  if (normalizedType === 'image/svg+xml' || normalizedName.endsWith('.svg')) {
    const prefix = new TextDecoder().decode(bytes).trimStart().toLowerCase();
    if (/<svg(?:\s|>)/.test(prefix)) return 'svg';
  }

  return null;
}

export function fitWithinDimensions(width, height, maxDimension = PHOTO_MAX_DIMENSION) {
  if (width <= maxDimension && height <= maxDimension) return { width, height };
  const scale = maxDimension / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function uploadError(code, message, cause) {
  const error = new Error(message, cause ? { cause } : undefined);
  error.code = code;
  return error;
}

async function fileSignature(file) {
  return new Uint8Array(await file.slice(0, SIGNATURE_BYTES).arrayBuffer());
}

async function heifToJpeg(file) {
  try {
    const { default: heic2any } = await import('heic2any');
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.95 });
    return Array.isArray(converted) ? converted[0] : converted;
  } catch (error) {
    throw uploadError('IMAGE_CONVERSION_FAILED', 'Não foi possível converter a imagem HEIC/HEIF.', error);
  }
}

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new window.Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(uploadError('IMAGE_CORRUPTED', 'O arquivo parece ser uma imagem, mas não pôde ser aberto.'));
    };
    image.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(uploadError('IMAGE_CONVERSION_FAILED', 'O navegador não conseguiu converter a imagem.')),
      type,
      quality
    );
  });
}

function outputFile(blob, originalName, type) {
  const baseName = String(originalName || 'foto').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '-');
  const extension = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], `${baseName || 'foto'}.${extension}`, { type, lastModified: Date.now() });
}

function normalizedOriginalFile(file, format) {
  const type = format === 'jpeg' ? 'image/jpeg' : format === 'png' ? 'image/png' : 'image/webp';
  return outputFile(file, file.name, type);
}

async function encodeWithinTarget(canvas, type, targetBytes) {
  if (type === 'image/png') return canvasToBlob(canvas, type);

  let smallest = await canvasToBlob(canvas, type, 0.55);
  if (smallest.size > targetBytes) return smallest;

  let low = 0.55;
  let high = 0.95;
  let best = smallest;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const quality = (low + high) / 2;
    const candidate = await canvasToBlob(canvas, type, quality);
    if (candidate.size <= targetBytes) {
      best = candidate;
      low = quality;
    } else {
      high = quality;
    }
  }
  return best;
}

export async function preparePhotoForUpload(file, options = {}) {
  if (!(file instanceof Blob)) throw uploadError('NOT_IMAGE', 'O arquivo selecionado não é uma imagem válida.');

  const targetBytes = options.targetBytes || PHOTO_TARGET_BYTES;
  const maxDimension = options.maxDimension || PHOTO_MAX_DIMENSION;
  const signature = await fileSignature(file);
  const format = detectImageFormat(signature, file.type, file.name);
  if (!format) throw uploadError('NOT_IMAGE', 'O arquivo selecionado não é uma imagem válida.');

  const source = format === 'heif' ? await heifToJpeg(file) : file;
  const image = await loadImage(source);
  const fitted = fitWithinDimensions(image.naturalWidth, image.naturalHeight, maxDimension);

  if (DIRECT_UPLOAD_FORMATS.has(format) && file.size <= targetBytes && fitted.width === image.naturalWidth && fitted.height === image.naturalHeight) {
    return normalizedOriginalFile(file, format);
  }

  let width = fitted.width;
  let height = fitted.height;
  const keepsTransparency = format === 'png' || format === 'webp' || format === 'svg';
  const outputType = keepsTransparency ? 'image/webp' : 'image/jpeg';

  for (let resizeAttempt = 0; resizeAttempt < 6; resizeAttempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: keepsTransparency });
    if (!context) throw uploadError('IMAGE_CONVERSION_FAILED', 'O navegador não conseguiu preparar a imagem.');
    if (!keepsTransparency) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);

    const encoded = await encodeWithinTarget(canvas, outputType, targetBytes);
    if (encoded.size <= targetBytes) return outputFile(encoded, file.name, encoded.type || outputType);

    width = Math.max(1, Math.round(width * 0.8));
    height = Math.max(1, Math.round(height * 0.8));
  }

  throw uploadError('IMAGE_TOO_LARGE', 'Não foi possível reduzir a imagem ao tamanho seguro para envio.');
}

export function withTimeout(promise, timeoutMs = PHOTO_UPLOAD_TIMEOUT_MS) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(uploadError('UPLOAD_TIMEOUT', 'O envio da foto demorou mais que o esperado.')), timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

export function appendUploadedPhoto(item, fileUrl) {
  return {
    ...item,
    photos: [...(item?.photos || []), fileUrl],
  };
}

export function uploadErrorMessage(error) {
  if (error?.code === 'NOT_IMAGE') return 'Selecione um arquivo que seja realmente uma imagem.';
  if (error?.code === 'IMAGE_CORRUPTED') return 'A imagem está corrompida ou incompleta. Escolha outra foto.';
  if (error?.code === 'IMAGE_CONVERSION_FAILED') return 'A imagem foi reconhecida, mas este aparelho não conseguiu convertê-la. Tente outra foto.';
  if (error?.code === 'IMAGE_TOO_LARGE') return 'A imagem não pôde ser reduzida para um tamanho seguro. Tente outra foto.';
  if (error?.code === 'UPLOAD_TIMEOUT') return 'O envio demorou demais. Verifique sua conexão e tente novamente.';

  const status = error?.status || error?.response?.status;
  if (status === 401 || status === 403) return 'Sua sessão ou permissão para anexar arquivos expirou. Entre novamente e tente de novo.';
  if (status === 413) return 'A imagem ainda ficou grande demais para o serviço, mesmo após a redução. Tente outra foto.';

  return 'Não foi possível enviar a foto. Verifique sua conexão e tente novamente.';
}
