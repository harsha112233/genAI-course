import {
  LlmAgent,
  Runner,
  InMemorySessionService,
  isFinalResponse,
} from "@google/adk";



// 1. Create the agent
export const solarAgent = new LlmAgent({
  name: "personal_assistant",
  model: "gemini-3.5-flash",
  description: "A personal assistant with conversation memory.",
  instruction: `You are a helpful personal assistant.
   
  Remember the information provided in the current conversation.
    When the user asks about previously shared information,
    use the conversation history to answer.
   
    Never invent personal information.`,

   // outputKey: "last_response",
});

// 2. Create a session service
const sessionService = new InMemorySessionService();

// 3. Create a runner
const runner = new Runner({
  agent: solarAgent,
  appName: "solar_app",
  sessionService,
});

// 4. Create a session
const appName = "solar_app";
const userId = "user_001";
const sessionId = "chat_001";

await sessionService.createSession({
  appName,
  userId,
  sessionId,
 // state: {},
});

//sessionService.state["last_response"];

// 5. Send a message
// const message = {
//   role: "user",
//   parts: [{ text: "My name is ketan i am 32 years old i am software engineer i have 6+ years of experience." }],
// };

// 6. Run the agent
for await (const event of runner.runAsync({
  userId,
  sessionId,
  // newMessage: message,
})) {
  if (isFinalResponse(event)) {
    console.log(event.content);
  }
}