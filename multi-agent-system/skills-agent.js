import { LlmAgent } from "@google/adk";

const skillsAgent = new LlmAgent({
  name: "skills_agent",
  model: "gemini-3.5-flash",
  description:
    "Specialist that evaluates programming skills, identifies skill gaps and recommends learning paths.",

  instruction: `
    You are a technical skills evaluator.

    Analyze the programming skills mentioned by the user.

    Identify:
    1. Strong technical skills
    2. Missing technical skills
    3. Knowledge gaps
    4. Recommended technologies to learn

    Give practical suggestions.
  `
});

export {skillsAgent}