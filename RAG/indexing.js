import * as dotenv from 'dotenv';
dotenv.config();

import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Pinecone } from '@pinecone-database/pinecone';

async function indexing() {
  if (!process.env.PINECONE_INDEX_NAME) {
    throw new Error('PINECONE_INDEX_NAME is missing from .env');
  }

  const pdfLoader = new PDFLoader('./Node.pdf');
  const rawDocs = await pdfLoader.load();

  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
  });

  const chunks = await textSplitter.splitDocuments(rawDocs);
  console.log(`Created ${chunks.length} chunks.`);

  const documents = chunks
    .filter((chunk) => chunk.pageContent.trim().length > 0)
    .map((chunk, i) => ({
      _id: `node-pdf-${i}`,
      chunk_text: chunk.pageContent,
    }));

  if (documents.length === 0) {
    throw new Error('No text chunks were extracted from Node.pdf.');
  }

  const pinecone = new Pinecone();
  const index = pinecone
    .index(process.env.PINECONE_INDEX_NAME)
    .namespace('__default__');

  const batchSize = 96;

  for (let i = 0; i < documents.length; i += batchSize) {
    await index.documents.upsert({
      documents: documents.slice(i, i + batchSize),
    });

    console.log(
      `Uploaded ${Math.min(i + batchSize, documents.length)} / ${documents.length}`
    );
  }

  console.log('PDF indexing completed successfully!');
}

indexing().catch((error) => {
  console.error('PDF indexing failed:', error);
  process.exitCode = 1;
});