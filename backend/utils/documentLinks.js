import { v2 as cloudinary } from 'cloudinary';

export const DOCUMENT_FIELDS = ['degreeCertificate', 'registrationCertificate'];

export const LINK_MINUTES = 10;

export const documentKeyFrom = (file) => ({
  publicId: file.filename,
  format: file.path?.split('?')[0].split('.').pop()?.toLowerCase(),
});

export const documentLink = (profile, field) => {
  const key = profile.documentKeys?.[field];

  if (key?.publicId) {
    return cloudinary.utils.private_download_url(key.publicId, key.format, {
      type: 'authenticated',
      resource_type: 'image', // Cloudinary files PDFs under image too
      expires_at: Math.floor(Date.now() / 1000) + LINK_MINUTES * 60,
    });
  }

  return profile.documents?.[field] ?? null;
};
