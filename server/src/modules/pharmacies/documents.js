import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import multer from 'multer';
import { ApiError } from '../../utils/ApiError.js';
import { env, serverRoot } from '../../config/env.js';

export const documentRoot = path.resolve(serverRoot, env.uploadDir);
export const documentTypes = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 10, parts: 15 },
  fileFilter(req, file, callback) {
    if (!documentTypes[file.mimetype]) {
      return callback(new ApiError(415, 'Documents must be PDF, JPEG, or PNG files'));
    }
    callback(null, true);
  },
});

export function uploadDocuments(req, res, next) {
  upload.array('documents', 5)(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return next(new ApiError(status, error.code === 'LIMIT_FILE_SIZE'
        ? 'Each document must be 5 MB or smaller'
        : 'Invalid document upload'));
    }
    next(error);
  });
}

function requireDocuments(req, res, next) {
  if (!req.files?.length) return next(new ApiError(400, 'At least one verification document is required'));
  next();
}

export const requireVerificationDocuments = [uploadDocuments, requireDocuments];

export async function storeDocuments(pharmacyId, files) {
  await mkdir(documentRoot, { recursive: true });
  const stored = [];
  for (const file of files) {
    const fileName = `${randomUUID()}${documentTypes[file.mimetype]}`;
    await mkdir(path.join(documentRoot, String(pharmacyId)), { recursive: true });
    await writeFile(path.join(documentRoot, String(pharmacyId), fileName), file.buffer);
    stored.push({
      filePath: `${pharmacyId}/${fileName}`,
      originalName: path.basename(file.originalname).slice(0, 255),
    });
  }
  return stored;
}

export async function removeStoredDocuments(documents) {
  await Promise.all(documents.map(({ filePath }) =>
    unlink(path.join(documentRoot, filePath)).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    })));
}

export function sendDocument(res, document) {
  const extension = path.extname(document.file_path);
  const mimeType = Object.entries(documentTypes).find(([, value]) => value === extension)?.[1];
  const safeName = document.original_name.replace(/[\r\n"]/g, '_');
  res.type(mimeType ?? 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="document${extension}"; filename*=UTF-8''${encodeURIComponent(safeName)}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const stream = createReadStream(path.join(documentRoot, document.file_path));
  stream.on('error', next);
  stream.pipe(res);
  function next(error) {
    if (!res.headersSent) res.status(404).json({ error: { message: 'Document not found' } });
    else res.destroy(error);
  }
}
