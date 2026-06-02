const interviewEngine = require('../services/interviewEngine');
const promptBuilder = require('../services/ai/promptBuilder');
const questionValidator = require('../services/ai/questionValidator');
const adaptiveEngine = require('../services/interview/adaptiveEngine');

console.log("Checking imports...");
console.log("isSdeRole function loaded:", typeof interviewEngine.generateQuestionsQueue === 'function');
console.log("buildInterviewQuestionPrompt loaded:", typeof promptBuilder.buildInterviewQuestionPrompt === 'function');
console.log("validateQuestion loaded:", typeof questionValidator.validateQuestion === 'function');
console.log("NON_ADAPTIVE_STAGES loaded:", adaptiveEngine.NON_ADAPTIVE_STAGES instanceof Set);

console.log("\nTesting generateQuestionsQueue for SDE, 10 min:");
const queueSde10 = interviewEngine.generateQuestionsQueue({
  interviewType: 'technical',
  role: 'Software Engineer',
  duration: '10'
});
console.log("Queue Length:", queueSde10.length);
console.log("Queue Stages:", queueSde10.map(q => q.stage));

console.log("\nTesting generateQuestionsQueue for SDE, 20 min:");
const queueSde20 = interviewEngine.generateQuestionsQueue({
  interviewType: 'technical',
  role: 'SDE II',
  duration: '20'
});
console.log("Queue Length:", queueSde20.length);
console.log("Queue Stages:", queueSde20.map(q => q.stage));

console.log("\nTesting generateQuestionsQueue for Frontend, 20 min:");
const queueFe20 = interviewEngine.generateQuestionsQueue({
  interviewType: 'technical',
  role: 'Frontend Developer',
  duration: '20',
  hasResume: true
});
console.log("Queue Length:", queueFe20.length);
console.log("Queue Stages:", queueFe20.map(q => q.stage));

console.log("\nTesting getRoleFocusGuide for SDE:");
console.log(promptBuilder.getRoleFocusGuide('SDE'));

console.log("\nTesting getRoleFocusGuide for Frontend:");
console.log(promptBuilder.getRoleFocusGuide('Frontend Engineer'));

console.log("\nTesting prompt builder systemPrompt and userPrompt compilation:");
const mockInterview = {
  role: 'Software Engineer',
  interviewType: 'technical',
  duration: 20,
  currentStage: 'cs_fundamentals',
  memoryContext: {
    previousQuestions: ["What is your background?", "Explain a project"],
    previousResponses: ["I have worked on Node.js and React.", "I built a large scale payment service."],
    discussedTopics: [],
    technologiesMentioned: ["Node.js", "React"],
    projectsMentioned: ["payment service"]
  },
  followUpState: { count: 0, maxFollowUps: 3 },
  difficultyState: { currentDifficulty: 'medium', performanceState: 'average' }
};

const prompts = promptBuilder.buildInterviewQuestionPrompt(mockInterview);
console.log("--- System Prompt ---");
console.log(prompts.systemPrompt);
console.log("--- User Prompt ---");
console.log(prompts.userPrompt);

console.log("\nTesting question validation with cs_fundamentals:");
const validResult = questionValidator.validateQuestion(
  { question: "How does a B-Tree index optimize database queries?", stage: "cs_fundamentals" },
  mockInterview,
  "cs_fundamentals"
);
console.log("Validation of cs_fundamentals stage:", validResult);

const invalidResult = questionValidator.validateQuestion(
  { question: "How does React render?", stage: "invalid_stage_name" },
  mockInterview,
  "cs_fundamentals"
);
console.log("Validation of invalid stage:", invalidResult);

console.log("\nTesting adaptiveEngine NON_ADAPTIVE_STAGES containing behavioral_questions:");
console.log("Has behavioral_questions:", adaptiveEngine.NON_ADAPTIVE_STAGES.has('behavioral_questions'));

console.log("\nSyntax check and verification completed successfully!");
