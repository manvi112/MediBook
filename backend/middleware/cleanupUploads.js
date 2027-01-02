import { v2 as cloudinary } from 'cloudinary';
import { deliveryTypeFor } from './upload.js';

// Multer sends files to Cloudinary before any validation runs, so a signup that
// is rejected afterwards (bad password, duplicate email, database failure) would
// leave the uploaded certificates on Cloudinary forever. Anyone could fill the
// account's storage by posting the same form over and over.
//
// This registers a listener once the response has been sent, and removes the
// files only when the request actually failed.
const cleanupUploads = (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode < 400) return;

    const files = Object.values(req.files ?? {}).flat();

    for (const file of files) {
      // multer-storage-cloudinary puts the Cloudinary public_id on `filename`
      if (!file?.filename) continue;

      cloudinary.uploader
        .destroy(file.filename, {
          resource_type: file.resource_type || 'image',
          type: deliveryTypeFor(file.fieldname),
        })
        .catch(error => console.error('Failed to remove orphaned upload:', error.message));
    }
  });

  next();
};

export default cleanupUploads;
