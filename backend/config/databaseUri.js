// Builds the MongoDB address the app and every script connect to
export const getDatabaseName = () => process.env.MONGODB_DB_NAME?.trim() || 'medibook';

export const getMongoUri = () => `${process.env.MONGODB_URI}/${getDatabaseName()}`;
