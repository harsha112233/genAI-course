import { LlmAgent } from "@google/adk";

// Create our first AI agent
const rootAgent = new LlmAgent({

  name: "programming_tutor",

  model: "gemini-flash-latest",

  description: "A beginner-friendly programming tutor",

  instruction: `
    You are a friendly programming tutor.

    Your job is to explain programming concepts
    in simple English.

    Give real-world examples.
    Provide small code examples.
    Explain code step by step.
  `
});

// Export the agent
export { rootAgent };
