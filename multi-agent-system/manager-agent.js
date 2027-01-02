import { LlmAgent } from "@google/adk";
import { resumeAgent } from "./resume-agent";
import { skillsAgent } from "./skills-agent";


export const rootAgent = new LlmAgent({
  name: "recruitment_manager",

  model: "gemini-3.5-flash",

  description:
    "Main recruitment assistant that delegates resume and technical skill evaluation.",

  instruction: `
    You are a recruitment manager.

    You have two specialist agents:

    1. resume_agent:
       Use this agent for resume analysis.

    2. skills_agent:
       Use this agent for technical skills evaluation.

    Rules:

    - If the user asks for resume analysis,
      transfer control to resume_agent.

    - If the user asks for technical skill evaluation,
      transfer control to skills_agent.

    - If the user asks for both, delegate to
      both specialists as appropriate.

    Do not pretend to have performed an analysis
    that the specialists have not completed.
  `,

  subAgents: [
    resumeAgent,
    skillsAgent
  ]
});