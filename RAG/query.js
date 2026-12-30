
import * as dotenv from 'dotenv';
dotenv.config();

import readlineSync from 'readline-sync';

import { Pinecone } from '@pinecone-database/pinecone';

import {
  ChatGoogleGenerativeAI,
} from '@langchain/google-genai';

import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';

// -------------------------------
// 1. Gemini Chat Model
// -------------------------------

const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
  model: 'gemini-3.5-flash-lite',
  temperature: 0.3,
});

// -------------------------------
// 2. Pinecone Configuration
// -------------------------------

const pinecone = new Pinecone();

const pineconeIndex = pinecone.Index(
  process.env.PINECONE_INDEX_NAME
);

// -------------------------------
// 3. Prompt Template
// -------------------------------

const promptTemplate = PromptTemplate.fromTemplate(`
You are a helpful AI assistant answering questions
based on the provided documentation.

Context:
{context}

Question:
{question}

Instructions:
- Answer using ONLY the provided context.
- Do not invent information.
- If the answer is unavailable in the context,
  say "I don't have enough information to answer that question."
- Be concise and clear.
- Use code examples when relevant.

Answer:
`);

// -------------------------------
// 4. RAG Chain
// -------------------------------

const chain = RunnableSequence.from([
  promptTemplate,
  model,
  new StringOutputParser(),
]);

// -------------------------------
// 5. Chatting Function
// -------------------------------



async function routeQuestion(question) {
  const routerPrompt = `
Decide whether the user's question requires information
from their uploaded PDF documents.

Return ONLY one word:

PDF - if the question asks about uploaded PDFs,
their content, chapters, concepts explained in them,
or information that must be retrieved from them.

GENERAL - if the question can be answered independently
of the uploaded PDFs.

Question: ${question}
`;

  const response = await model.invoke(routerPrompt);

  const route = response.content
    .toString()
    .trim()
    .toUpperCase();

    console.log(`Router Response: ${route}`);

  return route.includes('PDF') ? 'PDF' : 'GENERAL';
}

async function chatting(question) {
  try {
   
       const route = await routeQuestion(question);

    console.log(`\nRoute: ${route}`);

    // Step 2: General question -> Gemini directly
    if (route === 'GENERAL') {
    //   const answer = await model.invoke(question);

      console.log('its not realted to the pdf i can\'t answer it directly');
    //   console.log(answer.content);
      return;
    }

     console.log('\nSearching documentation...\n');
    // Pinecone integrated embedding search
    const searchResults = await pineconeIndex.documents.search({
      topK: 5,

      scoreBy: [
        {
          type: 'embed',
          field: 'chunk_text',
          query: question,
        },
      ],

      includeFields: ['title', 'chunk_text'],
    });

    // Extract retrieved documents
    const matches = searchResults.matches ?? [];

    if (matches.length === 0) {
      console.log('No relevant documents found.');
      return;
    }

    // Build context
    const context = matches
      .map(match => {
        const title = match.title ?? '';
        const text = match.chunk_text ?? '';

        return `Title: ${title}\n${text}`;
      })
      .filter(Boolean)
      .join('\n\n---\n\n');

    //   console.log("context: ", context);

    if (!context.trim()) {
      console.log('No document context available.');
      return;
    }

    // Generate answer using Gemini
    const answer = await chain.invoke({
      context,
      question,
    });

    console.log('\nAI Answer:\n');
    console.log(answer);

    console.log('\n-----------------------------\n');

  } catch (error) {
    console.error('\nRAG Error:', error.message);
  }
}

// -------------------------------
// 6. Main Chat Loop
// -------------------------------

async function main() {
  console.log('================================');
  console.log('       RAG AI CHATBOT');
  console.log('================================');
  console.log('Type exit to quit.\n');

  while (true) {
    const question = readlineSync.question('Ask me anything --> ');

    if (question.trim().toLowerCase() === 'exit') {
      console.log('Goodbye!');
      break;
    }

    if (!question.trim()) {
      continue;
    }

    await chatting(question);
  }
}

// -------------------------------
// 7. Start Application
// -------------------------------

main().catch(error => {
  console.error('Application Error:', error);
});
