import { LlmAgent } from "@google/adk";

const resumeAgent = new LlmAgent({
  name: "resume_agent",
   model: "gemini-3.5-flash",
  description:
    "Specialist that analyzes resumes, experience, projects and ATS suitability.",

  instruction: `
    You are an expert resume analyst.

    Analyze the resume provided by the user.

    Identify:
    1. Strengths
    2. Weaknesses
    3. Missing information
    4. Suggestions for improvement

    Give practical feedback.
  `
});

export {resumeAgent}