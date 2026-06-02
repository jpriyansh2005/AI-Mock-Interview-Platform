const mongoose = require('mongoose');
const path = require('path');
const Interview = require('../models/Interview');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Report = require('../models/Report');
const {
  updateFollowUpState,
  buildFollowUpInstruction,
  FOLLOW_UP_TYPES
} = require('../services/interview/followUpEngine');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });
process.env.GROQ_API_KEY = 'gsk_mock_key_for_testing';

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ✓ ${message}`);
};

const testUnitFollowUpEngine = () => {
  console.log('\n--- 1. Testing Pure Unit Functions (followUpEngine.js) ---');

  // Initialize a mock interview
  const mockInterview = {
    followUpState: {
      eligible: true,
      count: 0,
      maxFollowUps: 3,
      currentTopic: '',
      topicCompleted: false,
      followUpHistory: [],
      topicHistory: [],
      explorationDepth: new Map(),
      followUpDecisions: []
    }
  };

  const activeQuestion = {
    questionText: 'Tell me about Docker.',
    topic: 'Docker',
    followUpDepth: 0
  };

  // Turn 1: LLM requests follow-up
  const groqResult1 = {
    followUpEligible: true,
    topic: 'Docker',
    followUpType: FOLLOW_UP_TYPES.TECHNICAL_DEEP_DIVE,
    parentQuestion: 'Tell me about Docker.'
  };

  updateFollowUpState(mockInterview, 'I use Docker containers.', activeQuestion, groqResult1);
  const state = mockInterview.followUpState;

  assert(state.count === 1, 'Follow-up count incremented to 1');
  assert(state.currentTopic === 'Docker', 'Current topic set to Docker');
  assert(state.topicHistory.includes('Docker'), 'Docker added to topicHistory');
  assert(state.explorationDepth.get('Docker') === 1, 'Exploration depth for Docker is 1');
  assert(state.followUpHistory.length === 1, 'History log added');
  assert(state.followUpHistory[0].followUpType === FOLLOW_UP_TYPES.TECHNICAL_DEEP_DIVE, 'Follow-up type technical_deep_dive correctly saved');
  assert(state.followUpHistory[0].decision === 'continue', 'Follow-up decision is continue');

  // Turn 2: LLM requests normal question (ends follow-up chain)
  const activeFollowUp = {
    questionText: 'How do containers share kernel?',
    topic: 'Docker',
    isFollowUp: true,
    followUpDepth: 1,
    parentQuestion: 'Tell me about Docker.'
  };

  const groqResult2 = {
    followUpEligible: false,
    topic: 'SQL'
  };

  updateFollowUpState(mockInterview, 'They share host kernel.', activeFollowUp, groqResult2);
  assert(state.count === 0, 'Follow-up count reset to 0');
  assert(state.topicCompleted === true, 'Topic completed status set to true');
  assert(state.followUpHistory.length === 2, 'End-of-chain log added to history');
  assert(state.followUpHistory[1].decision === 'end', 'End decision logged');

  // buildFollowUpInstruction
  const instruction = buildFollowUpInstruction(state, 'technical_concepts');
  assert(instruction.includes('ADVANCED FOLLOW-UP SYSTEM INSTRUCTIONS'), 'Instruction block formatted correctly');
};

const testIntegrationFollowUpFlows = async () => {
  console.log('\n--- 2. Testing Database and Controller Logic Integration ---');

  if (!process.env.MONGODB_URI) {
    console.error('Skipping database tests: MONGODB_URI not configured in .env');
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB');

  // Create test user
  const email = `test_followup_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'FollowUp Test User',
    email,
    password: 'Password123'
  });
  console.log(`✓ Created test user: ${user._id}`);

  // Create mock resume
  const resume = await Resume.create({
    userId: user._id,
    fileName: 'resume.pdf',
    fileType: 'pdf',
    fileData: Buffer.from('mock pdf'),
    parseStatus: 'completed',
    parsedData: {
      skills: ['React', 'NodeJS', 'MongoDB', 'Docker'],
      projects: [{ name: 'Task Manager', description: 'Dockerized task management' }]
    },
    intelligenceContext: {
      roleSuitability: 'Strong candidate',
      suggestedQuestions: ['Explain React context', 'How does Docker network mapping work?'],
      highlightedProjects: ['Task Manager']
    },
    isActive: true
  });
  console.log(`✓ Created test active resume: ${resume._id}`);

  const { createInterview, submitAnswer } = require('../controllers/interviewController');

  // Mock createInterview req and res
  const mockReqCreate = {
    body: {
      interviewType: 'technical',
      role: 'Fullstack Engineer',
      duration: 10,
      resumeUploaded: true
    },
    user: { id: user._id.toString() }
  };

  let createdInterview = null;
  const mockResCreate = {
    status: function(code) { this.statusCode = code; return this; },
    json: function(data) {
      createdInterview = data.data.interview;
      return this;
    }
  };

  await createInterview(mockReqCreate, mockResCreate);
  console.log(`✓ Initialized interview session: ${createdInterview._id}`);
  assert(createdInterview.followUpState.count === 0, 'Follow-up count initialized to 0');
  assert(createdInterview.questionsQueue[0].followUpDepth === 0, 'First question followUpDepth is 0');

  // Now simulate Candidate submitAnswer loop
  // Round 1: Candidate gives introduction response (Q1 is introduction, locked stage, no follow-ups)
  // We include 'trigger follow-up about Docker' but since it is locked intro stage, no follow-ups should be spliced!
  const mockReqAnswer1 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: 'Hello, I am a developer. trigger follow-up about Docker',
      duration: 20
    },
    user: { id: user._id.toString() }
  };

  let answerResponse1 = null;
  const mockResAnswer1 = {
    status: function(code) { this.statusCode = code; return this; },
    json: function(data) { answerResponse1 = data.data; return this; }
  };

  await submitAnswer(mockReqAnswer1, mockResAnswer1);
  console.log(`✓ Submitted first response (intro). Next question index: ${answerResponse1.currentQuestionIndex}`);

  // Retrieve updated interview from DB
  const interviewAfterRound1 = await Interview.findById(createdInterview._id);
  assert(interviewAfterRound1.timeline.length === 1, 'Timeline persisted first item');
  assert(interviewAfterRound1.followUpState.count === 0, 'Follow-up count remained 0 during locked intro stage');
  assert(interviewAfterRound1.questionsQueue[1].isFollowUp === false, 'Next question in queue is NOT a follow-up (intro lock passed)');

  // Round 2: Candidate answers Q2 (resume_discussion) and triggers follow-up
  const mockReqAnswer2 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: 'Yes, in my Task Manager project, I containerized the services using Docker. trigger follow-up about Docker',
      duration: 30
    },
    user: { id: user._id.toString() }
  };

  let answerResponse2 = null;
  const mockResAnswer2 = {
    status: function(code) { this.statusCode = code; return this; },
    json: function(data) { answerResponse2 = data.data; return this; }
  };

  await submitAnswer(mockReqAnswer2, mockResAnswer2);
  console.log(`✓ Submitted second response. Next question index: ${answerResponse2.currentQuestionIndex}`);

  const interviewAfterRound2 = await Interview.findById(createdInterview._id);
  console.log('questionsQueue after Round 2:', JSON.stringify(interviewAfterRound2.questionsQueue, null, 2));
  assert(interviewAfterRound2.timeline.length === 2, 'Timeline persisted second item');
  assert(interviewAfterRound2.followUpState.count === 1, 'Follow-up count incremented to 1');
  assert(interviewAfterRound2.questionsQueue[2].isFollowUp === true, 'Next question in queue spliced as a follow-up');
  assert(interviewAfterRound2.questionsQueue[2].followUpType === 'project_exploration', 'Next question followUpType set to project_exploration');
  assert(interviewAfterRound2.questionsQueue[2].followUpDepth === 1, 'Next question followUpDepth is 1');
  assert(interviewAfterRound2.questionsQueue[2].parentQuestion.length > 0, 'Parent question is successfully linked');

  // Round 3: Candidate answers the follow-up Q (Q3) and triggers second follow-up
  const mockReqAnswer3 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: 'difference between Docker images and containers. trigger follow-up about Docker',
      duration: 35
    },
    user: { id: user._id.toString() }
  };

  let answerResponse3 = null;
  const mockResAnswer3 = {
    status: function(code) { this.statusCode = code; return this; },
    json: function(data) { answerResponse3 = data.data; return this; }
  };

  await submitAnswer(mockReqAnswer3, mockResAnswer3);
  console.log(`✓ Submitted third response. Next question index: ${answerResponse3.currentQuestionIndex}`);

  const interviewAfterRound3 = await Interview.findById(createdInterview._id);
  assert(interviewAfterRound3.timeline.length === 3, 'Timeline persisted third item');
  assert(interviewAfterRound3.followUpState.count === 2, 'Follow-up count incremented to 2');
  assert(interviewAfterRound3.questionsQueue[3].isFollowUp === true, 'Second follow-up question spliced');
  assert(interviewAfterRound3.questionsQueue[3].followUpType === 'decision_analysis', 'Second follow-up type set to decision_analysis');
  assert(interviewAfterRound3.questionsQueue[3].followUpDepth === 2, 'Second follow-up depth is 2');
  assert(interviewAfterRound3.timeline[2].followUpType === 'project_exploration', 'Timeline item 3 followUpType is project_exploration');
  assert(interviewAfterRound3.timeline[2].followUpDepth === 1, 'Timeline item 3 followUpDepth is 1');

  // Round 4: Candidate answers the third question with a weak answer. Limit is enforced, resetting count and transitioning back.
  const mockReqAnswer4 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: 'no. trigger follow-up about Docker',
      duration: 40
    },
    user: { id: user._id.toString() }
  };

  let answerResponse4 = null;
  const mockResAnswer4 = {
    status: function(code) { this.statusCode = code; return this; },
    json: function(data) { answerResponse4 = data.data; return this; }
  };

  await submitAnswer(mockReqAnswer4, mockResAnswer4);
  console.log(`✓ Submitted fourth response. Next question index: ${answerResponse4.currentQuestionIndex}`);

  const interviewAfterRound4 = await Interview.findById(createdInterview._id);
  assert(interviewAfterRound4.timeline.length === 4, 'Timeline persisted fourth item');
  assert(interviewAfterRound4.followUpState.count === 0, 'Follow-up count reset to 0 due to limit enforcement');
  assert(interviewAfterRound4.questionsQueue[4].isFollowUp === false, 'Next question in queue is NOT a follow-up');
  assert(interviewAfterRound4.timeline[3].followUpType === 'decision_analysis', 'Timeline item 4 followUpType is decision_analysis');
  assert(interviewAfterRound4.timeline[3].followUpDepth === 2, 'Timeline item 4 followUpDepth is 2');

  // Clean up
  await Report.deleteMany({ interviewId: createdInterview._id });
  await Resume.deleteMany({ userId: user._id });
  await Interview.deleteMany({ userId: user._id });
  await User.deleteOne({ _id: user._id });
  console.log('✓ Cleaned up database test records.');
  await mongoose.disconnect();
  console.log('✓ Disconnected from MongoDB');
};

const main = async () => {
  try {
    testUnitFollowUpEngine();
    await testIntegrationFollowUpFlows();
    console.log('\n=========================================');
    console.log('ALL FOLLOW-UP ENGINE TESTS PASSED SUCCESSFULLY!');
    console.log('=========================================');
  } catch (err) {
    console.error('\n❌ TEST RUN FAILED:', err);
    process.exit(1);
  }
};

main();
