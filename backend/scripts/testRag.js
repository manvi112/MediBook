import 'dotenv/config';
import { getDatabaseName, getMongoUri } from '../config/databaseUri.js';
import mongoose from 'mongoose';
import { getEmbedding } from '../utils/embeddings.js';
import cosineSimilarity from '../utils/cosineSimilarity.js';
import knowledgeChunkModel from '../models/knowledgeChunk.js';

const testQuery = "I have chest pain and shortness of breath";

const testRag = async () => {
  try {
    await mongoose.connect(getMongoUri());
    console.log(`Using database: ${getDatabaseName()}`);
    console.log('MongoDB connected');

    // embed the query
    console.log(`\nQuery: "${testQuery}"`);
    console.log('Generating query embedding...');
    const queryEmbedding = await getEmbedding(testQuery);

    // fetch all chunks
    const chunks = await knowledgeChunkModel.find();
    console.log(`Found ${chunks.length} chunks in DB`);

    // compute similarity for each chunk
    const results = chunks.map(chunk => ({
      text: chunk.text,
      specialization: chunk.specialization,
      similarity: cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    // sort by similarity descending
    results.sort((a, b) => b.similarity - a.similarity);

    // show top 3
    console.log('\nTop 3 matches:');
    results.slice(0, 3).forEach((r, i) => {
      console.log(`\n${i + 1}. Similarity: ${r.similarity.toFixed(4)}`);
      console.log(`   Specialization: ${r.specialization}`);
      console.log(`   Text: ${r.text.substring(0, 80)}...`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Test failed:', error.message);
    process.exit(1);
  }
};

testRag();