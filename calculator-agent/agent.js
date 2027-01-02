
import { LlmAgent, FunctionTool } from "@google/adk";
import { z } from "zod";

// STEP 1: Define the input schema
const multiplySchema = z.object({
  a: z.number().describe("First number"),
  b: z.number().describe("Second number"),
});

// STEP 2: Create the actual JavaScript function
function multiplyNumbers(params) {
  const result = params.a * params.b;

  return {
    status: "success",
    result: result,
  };
}

// STEP 3: Convert the function into an ADK tool
const multiplyTool = new FunctionTool({
  name: "multiply_numbers",

  description: "Multiplies two numbers.",

  parameters: multiplySchema,

  execute: multiplyNumbers,
});

// STEP 4: Create the AI agent
 const rootAgent = new LlmAgent({
  name: "calculator_agent",

  model: "gemini-3.5-flash",

  description: "An AI calculator assistant",

  instruction: `
    You are a helpful calculator assistant.

    When the user asks you to multiply two numbers,
    you MUST use the multiply_numbers tool.

    Explain the result in simple English.
  `,

  tools: [multiplyTool],
});


export {rootAgent}