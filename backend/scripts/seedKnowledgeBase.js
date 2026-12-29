import mongoose from 'mongoose';
import 'dotenv/config';
import { getDatabaseName, getMongoUri } from '../config/databaseUri.js';
import { getEmbeddings } from '../utils/embeddings.js';
import KnowledgeChunk from '../models/knowledgeChunk.js';

const knowledgeChunks = [
  {
    text: "Cardiology deals with heart-related conditions. See a Cardiologist if you have chest pain, shortness of breath, palpitations, high blood pressure, irregular heartbeat, or a family history of heart disease.",
    specialization: "Cardiology",
    source: "specialization-guide"
  },
  {
    text: "Dermatology deals with skin, hair, and nail conditions. See a Dermatologist if you have acne, eczema, psoriasis, rashes, skin allergies, hair loss, fungal infections, or any unusual skin growths or moles.",
    specialization: "Dermatology",
    source: "specialization-guide"
  },
  {
    text: "Orthopedics deals with bones, joints, and muscles. See an Orthopedic doctor if you have joint pain, back pain, fractures, sports injuries, arthritis, knee pain, shoulder pain, or spine problems.",
    specialization: "Orthopedics",
    source: "specialization-guide"
  },
  {
    text: "Neurology deals with brain and nervous system conditions. See a Neurologist if you have frequent headaches, migraines, seizures, memory loss, numbness or tingling, dizziness, tremors, or stroke symptoms.",
    specialization: "Neurology",
    source: "specialization-guide"
  },
  {
    text: "Pediatrics deals with health of children from birth to 18 years. See a Pediatrician for child vaccinations, growth concerns, fever, childhood infections, developmental delays, or any health issues in children.",
    specialization: "Pediatrics",
    source: "specialization-guide"
  },
  {
    text: "Gynecology deals with female reproductive health. See a Gynecologist for menstrual problems, pregnancy care, PCOS, fertility issues, vaginal infections, menopause symptoms, or routine women's health checkups.",
    specialization: "Gynecology",
    source: "specialization-guide"
  },
  {
    text: "Psychiatry deals with mental health conditions. See a Psychiatrist if you have depression, anxiety, panic attacks, bipolar disorder, schizophrenia, OCD, PTSD, sleep disorders, or any emotional or behavioral issues.",
    specialization: "Psychiatry",
    source: "specialization-guide"
  },
  {
    text: "Ophthalmology deals with eye health. See an Ophthalmologist if you have blurred vision, eye pain, redness, frequent headaches related to vision, cataracts, glaucoma, or need an eye prescription check.",
    specialization: "Ophthalmology",
    source: "specialization-guide"
  },
  {
    text: "ENT (Ear Nose Throat) deals with ear, nose, and throat conditions. See an ENT specialist if you have hearing loss, ear infections, sinusitis, tonsillitis, nasal blockage, snoring, or throat pain.",
    specialization: "ENT",
    source: "specialization-guide"
  },
  {
    text: "Gastroenterology deals with digestive system conditions. See a Gastroenterologist if you have stomach pain, acidity, bloating, constipation, diarrhea, IBS, liver problems, or any digestive issues.",
    specialization: "Gastroenterology",
    source: "specialization-guide"
  },
  {
    text: "MediBook is a hospital appointment booking platform where patients can find doctors, check availability, and book appointments online. Doctors can manage their profiles, set availability, and handle appointments through the platform.",
    specialization: null,
    source: "hospital-faq"
  },
  {
    text: "To book an appointment on MediBook, search for a doctor by specialization or city, view their available slots, and select a time that works for you. You need to be logged in as a patient to book an appointment.",
    specialization: null,
    source: "hospital-faq"
  },
];

const seedKnowledgeBase = async () => {
  try {

    await mongoose.connect(getMongoUri());
    console.log(`Using database: ${getDatabaseName()}`);
    console.log('MongoDB connected');

    await KnowledgeChunk.deleteMany({});

    const texts = knowledgeChunks.map(chunk => chunk.text);
    console.log('Generating embeddings...');
    const embeddings = await getEmbeddings(texts);

    const chunksWithEmbeddings = knowledgeChunks.map((chunk, i) => ({
      ...chunk,
      embedding: embeddings[i],
    }));

    await KnowledgeChunk.insertMany(chunksWithEmbeddings);
    console.log(`Inserted ${chunksWithEmbeddings.length} knowledge chunks`);

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);

  }
}

seedKnowledgeBase();


