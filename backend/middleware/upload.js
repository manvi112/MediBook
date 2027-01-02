import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';

export const deliveryTypeFor = (fieldname) => (fieldname === 'photo' ? 'upload' : 'authenticated');

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: 'medibook/doctors',
    allowed_formats: file.fieldname === 'photo' ? ['jpg', 'jpeg', 'png'] : ['jpg', 'jpeg', 'png', 'pdf'],
    resource_type: 'auto',
    type: deliveryTypeFor(file.fieldname),
  }),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max per file
});

export default upload;
