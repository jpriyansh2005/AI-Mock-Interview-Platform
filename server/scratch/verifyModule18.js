const { selectTemplateForStage, getTemplatesForRole } = require('../services/interview/templateLibrary');
const { buildInterviewQuestionPrompt } = require('../services/ai/promptBuilder');
const { validateQuestion } = require('../services/ai/questionValidator');

console.log("=== Testing Module 18: Question Template Library Engine ===");

// 1. Mock interview documents
const mockSdeInterview = {
  role: 'Software Engineer',
  interviewType: 'technical',
  duration: 30,
  currentStage: 'cs_fundamentals',
  usedTemplates: [],
  difficultyState: {
    currentDifficulty: 'medium',
    performanceState: 'average'
  },
  followUpState: {
    count: 0,
    maxFollowUps: 3
  },
  memoryContext: {
    previousQuestions: [],
    previousResponses: [],
    discussedTopics: []
  }
};

const mockDsInterview = {
  role: 'Data Scientist',
  interviewType: 'technical',
  duration: 30,
  currentStage: 'statistics',
  usedTemplates: [],
  difficultyState: {
    currentDifficulty: 'medium',
    performanceState: 'average'
  },
  followUpState: {
    count: 0,
    maxFollowUps: 3
  },
  memoryContext: {
    previousQuestions: [],
    previousResponses: [],
    discussedTopics: []
  }
};

// 2. Verify selectTemplateForStage
console.log("\n1. Testing template selection for SDE stage 'cs_fundamentals'...");
const sdeTemplate = selectTemplateForStage(mockSdeInterview, 'cs_fundamentals');
console.log("Selected Template ID:", sdeTemplate ? sdeTemplate.templateId : "None");
console.log("Competency:", sdeTemplate ? sdeTemplate.competency : "None");
if (!sdeTemplate || !sdeTemplate.templateId || sdeTemplate.competency !== 'OOP') {
  throw new Error("Failed to select correct competency/template for SDE cs_fundamentals (expected OOP template)");
}
console.log("✓ SDE template selection passed!");

console.log("\nTesting template selection for Data Scientist stage 'statistics'...");
const dsTemplate = selectTemplateForStage(mockDsInterview, 'statistics');
console.log("Selected Template ID:", dsTemplate ? dsTemplate.templateId : "None");
console.log("Competency:", dsTemplate ? dsTemplate.competency : "None");
if (!dsTemplate || !dsTemplate.templateId) {
  throw new Error("Failed to select template for Data Science statistics");
}
console.log("✓ Data Science template selection passed!");

// 3. Verify buildInterviewQuestionPrompt
console.log("\n2. Testing prompt builder with template active...");
const promptResult = buildInterviewQuestionPrompt(mockSdeInterview, null, null, null, sdeTemplate, 0);
console.log("Does userPrompt contain '[QUESTION TEMPLATE LIBRARY ACTIVE]'?", promptResult.userPrompt.includes('[QUESTION TEMPLATE LIBRARY ACTIVE]'));
console.log("Does userPrompt contain Template ID?", promptResult.userPrompt.includes(sdeTemplate.templateId));
console.log("Does userPrompt contain 'CRITICAL TEMPLATE PERSONALIZATION RULES'?", promptResult.userPrompt.includes('CRITICAL TEMPLATE PERSONALIZATION RULES'));

if (!promptResult.userPrompt.includes('[QUESTION TEMPLATE LIBRARY ACTIVE]') || !promptResult.userPrompt.includes(sdeTemplate.templateId)) {
  throw new Error("Prompt builder failed to inject template instructions correctly.");
}
console.log("✓ Prompt building verified!");

// 4. Verify validateQuestion logic
console.log("\n3. Testing question validation with expectedTemplateId...");
const validQuestion = {
  question: "In your booking project, what OOP principles did you apply to manage state?",
  stage: "cs_fundamentals",
  reasoning: `[TEMPLATE: ${sdeTemplate.templateId}] We want to evaluate the candidate's use of encapsulation in booking system classes.`
};

const invalidQuestion = {
  question: "In your booking project, what OOP principles did you apply to manage state?",
  stage: "cs_fundamentals",
  reasoning: "[EVALUATING: OOP] We want to evaluate encapsulation."
};

console.log("Validating question with CORRECT tag...");
const validRes = validateQuestion(validQuestion, mockSdeInterview, 'cs_fundamentals', sdeTemplate.templateId);
console.log("isValid:", validRes.isValid, "reason:", validRes.reason);
if (!validRes.isValid) {
  throw new Error("Validation failed for a valid question containing the template tag");
}

console.log("Validating question with MISSING tag...");
const invalidRes = validateQuestion(invalidQuestion, mockSdeInterview, 'cs_fundamentals', sdeTemplate.templateId);
console.log("isValid:", invalidRes.isValid, "reason:", invalidRes.reason);
if (invalidRes.isValid) {
  throw new Error("Validation succeeded for an invalid question missing the template tag");
}
console.log("✓ Question validation tags verified!");

console.log("\nAll Module 18 tests and validations completed successfully!");
