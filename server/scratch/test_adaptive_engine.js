const mongoose = require('mongoose');
const path = require('path');
const Interview = require('../models/Interview');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Report = require('../models/Report');
const {
  evaluateAnswerPerformance,
  computeNextDifficulty,
  updateDifficultyState,
  buildAdaptiveInstruction,
  computeAdaptiveStats
} = require('../services/interview/adaptiveEngine');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });
process.env.GROQ_API_KEY = 'gsk_mock_key_for_testing';

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ✓ ${message}`);
};

const testUnitAdaptiveEngine = () => {
  console.log('\n--- 1. Testing Pure Unit Functions (adaptiveEngine.js) ---');

  // A. evaluateAnswerPerformance
  console.log('Testing evaluateAnswerPerformance:');
  
  // Weak answer
  const weakEval = evaluateAnswerPerformance('Brief answer.', { followUpEligible: false }, 'technical_concepts');
  assert(weakEval.performanceState === 'weak', 'Very brief answer returns WEAK state');
  assert(weakEval.signals.wordCount === 2, 'Correct word count calculated');

  // Exceptional answer (length, keywords, follow-up eligible, techs mentioned)
  const exceptionalAnswer = `
    In our production microservice architecture, we optimized application latency and throughput. 
    We solved a scalability database query bottleneck using distributed Redis caching, transaction ACID consistency, 
    and database sharding. We profiled the system using container logs and CI/CD pipelines, Docker, Kubernetes, 
    and JWT authentication.
  `.repeat(10); // long enough to hit DETAILED length threshold
  
  const exceptionalEval = evaluateAnswerPerformance(
    exceptionalAnswer,
    {
      followUpEligible: true,
      extractedMetadata: {
        technologies: ['Docker', 'Kubernetes', 'Redis', 'JWT', 'React'],
        projects: ['Project Alpha']
      }
    },
    'technical_concepts'
  );
  assert(exceptionalEval.performanceState === 'exceptional', 'Long detailed technical answer returns EXCEPTIONAL state');
  assert(exceptionalEval.signals.techHits > 5, 'Detected multiple technical hits');
  assert(exceptionalEval.signals.breadthScore === 20, 'Breadth score is capped at 20');

  // Non-adaptive stage lock
  const introEval = evaluateAnswerPerformance('Brief intro.', { followUpEligible: false }, 'introduction');
  assert(introEval.performanceState === 'average', 'Introduction stage locked to AVERAGE');

  // B. computeNextDifficulty
  console.log('Testing computeNextDifficulty:');
  const baseState = {
    currentDifficulty: 'medium',
    consecutiveGoodAnswers: 0,
    consecutiveWeakAnswers: 0
  };

  // Exceptional -> jump up by 2
  const exceptionalDiff = computeNextDifficulty(baseState, 'exceptional', 'technical_concepts');
  assert(exceptionalDiff.nextDifficulty === 'expert', 'Exceptional performance pushes medium to expert (+2)');

  // Strong -> step up by 1
  const strongDiff = computeNextDifficulty(baseState, 'strong', 'technical_concepts');
  assert(strongDiff.nextDifficulty === 'hard', 'Strong performance pushes medium to hard (+1)');

  // Weak -> drop by 1
  const weakDiff = computeNextDifficulty(baseState, 'weak', 'technical_concepts');
  assert(weakDiff.nextDifficulty === 'easy', 'Weak performance drops medium to easy (-1)');

  // Streak: 3 consecutive good/strong answers
  const consecutiveGoodState = {
    currentDifficulty: 'hard',
    consecutiveGoodAnswers: 3,
    consecutiveWeakAnswers: 0
  };
  const streakDiff = computeNextDifficulty(consecutiveGoodState, 'strong', 'technical_concepts');
  assert(streakDiff.nextDifficulty === 'expert', 'Sustained good streak pushes difficulty to expert');

  // Streak: 2 consecutive weak answers
  const consecutiveWeakState = {
    currentDifficulty: 'medium',
    consecutiveWeakAnswers: 2,
    consecutiveGoodAnswers: 0
  };
  const streakWeakDiff = computeNextDifficulty(consecutiveWeakState, 'weak', 'technical_concepts');
  assert(streakWeakDiff.nextDifficulty === 'easy', 'Sustained weak streak drops difficulty to easy');

  // Non-adaptive stage lock
  const lockedDiff = computeNextDifficulty({ currentDifficulty: 'hard' }, 'strong', 'introduction');
  assert(lockedDiff.nextDifficulty === 'easy', 'Locked stage forces difficulty to easy');

  // C. updateDifficultyState
  console.log('Testing updateDifficultyState:');
  const state0 = {
    currentDifficulty: 'medium',
    performanceState: 'average',
    consecutiveGoodAnswers: 0,
    consecutiveWeakAnswers: 0,
    difficultyHistory: [],
    strongTopics: [],
    weakTopics: [],
    topicMastery: {}
  };

  const state1 = updateDifficultyState(
    state0,
    'strong',
    70,
    'hard',
    'Strong answer',
    0,
    { extractedMetadata: { technologies: ['React'], projects: [] } }
  );

  assert(state1.currentDifficulty === 'hard', 'State updated with new current difficulty');
  assert(state1.consecutiveGoodAnswers === 1, 'Consecutive good answer incremented');
  assert(state1.consecutiveWeakAnswers === 0, 'Consecutive weak answer reset');
  assert(state1.difficultyHistory.length === 1, 'Event added to difficulty history');
  assert(state1.strongTopics.includes('React'), 'React added to strong topics');
  assert(state1.topicMastery.React.asked === 1 && state1.topicMastery.React.goodAnswers === 1, 'React topic mastery updated correctly');

  // D. buildAdaptiveInstruction
  console.log('Testing buildAdaptiveInstruction:');
  const instruction = buildAdaptiveInstruction(state1, null, 'technical_concepts');
  assert(instruction.includes('Required Question Difficulty: HARD'), 'Instruction mentions HARD difficulty');
  assert(instruction.includes('Strong topics'), 'Instruction lists strong topics');

  // E. computeAdaptiveStats
  console.log('Testing computeAdaptiveStats:');
  const finalState = {
    currentDifficulty: 'expert',
    strongTopics: ['React', 'Node'],
    weakTopics: ['SQL'],
    difficultyHistory: [
      { difficulty: 'easy', performanceScore: 50 },
      { difficulty: 'medium', performanceScore: 85 },
      { difficulty: 'hard', performanceScore: 90 },
      { difficulty: 'expert', performanceScore: 95 }
    ]
  };
  const summaryStats = computeAdaptiveStats(finalState);
  assert(summaryStats.startDifficulty === 'easy', 'Correct start difficulty calculated');
  assert(summaryStats.peakDifficulty === 'expert', 'Correct peak difficulty calculated');
  assert(summaryStats.avgPerformanceScore === 80, 'Correct average performance score calculated (50+85+90+95)/4 = 80');
  assert(summaryStats.totalDifficultyIncreases === 3, 'Correct total increases calculated');
};

const testIntegrationAdaptiveFlows = async () => {
  console.log('\n--- 2. Testing Database and Controller Logic Integration ---');

  if (!process.env.MONGODB_URI) {
    console.error('Skipping database tests: MONGODB_URI not configured in .env');
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB');

  // Create test user
  const email = `test_adaptive_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'Adaptive Test User',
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

  // Simulate an interview session execution
  // We will call the controller or simulate submitAnswer directly to test the flow
  const { createInterview, submitAnswer } = require('../controllers/interviewController');

  // Mock req and res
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
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      createdInterview = data.data.interview;
      return this;
    }
  };

  await createInterview(mockReqCreate, mockResCreate);
  console.log(`✓ Initialized adaptive interview session via createInterview: ${createdInterview._id}`);
  assert(createdInterview.difficultyState.currentDifficulty === 'easy', 'First question starts at Easy difficulty');
  assert(createdInterview.questionsQueue[0].followUpEligible === false, 'First question followUpEligible saved');

  // Now simulate Candidate submitAnswer loop
  // Round 1: Candidate gives introduction response (Q1 is introduction, locked to average/easy)
  // We include 'trigger exceptional performance' to make the dynamically generated next question (resume_discussion) have followUpEligible = true and 5 technologies.
  const mockReqAnswer1 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: 'Hello, I am a developer with experience in React and Node. trigger exceptional performance',
      duration: 20
    },
    user: { id: user._id.toString() }
  };

  let answerResponse1 = null;
  const mockResAnswer1 = {
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      answerResponse1 = data.data;
      return this;
    }
  };

  await submitAnswer(mockReqAnswer1, mockResAnswer1);
  console.log(`✓ Submitted first response (intro). Next question index: ${answerResponse1.currentQuestionIndex}`);

  // Retrieve updated interview from DB
  const interviewAfterRound1 = await Interview.findById(createdInterview._id);
  assert(interviewAfterRound1.timeline.length === 1, 'Timeline persisted first item');
  assert(interviewAfterRound1.timeline[0].performanceState === 'average', 'First response performanceState evaluated as AVERAGE (locked intro stage)');
  assert(interviewAfterRound1.difficultyState.currentDifficulty === 'easy', 'Difficulty remains easy during intro');

  // Round 2: Candidate gives an exceptional detailed answer to Q2 (resume_discussion stage, adaptive!)
  const strongAnswerText = `
    Yes, in my Task Manager project, I used React with Context API for state management.
    We containerized the app using Docker, ensuring separate networks for our Node.js API server and MongoDB database.
    This architecture allowed us to decouple our microservices, optimizing latency and improving database index querying.
  `.repeat(10); // DETAILED length + techs mentioned to score >= 80

  const mockReqAnswer2 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: strongAnswerText,
      duration: 45
    },
    user: { id: user._id.toString() }
  };

  let answerResponse2 = null;
  const mockResAnswer2 = {
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      answerResponse2 = data.data;
      return this;
    }
  };

  await submitAnswer(mockReqAnswer2, mockResAnswer2);
  console.log(`✓ Submitted second response (exceptional). Next question index: ${answerResponse2.currentQuestionIndex}`);

  const interviewAfterRound2 = await Interview.findById(createdInterview._id);
  assert(interviewAfterRound2.timeline.length === 2, 'Timeline persisted second item');
  assert(interviewAfterRound2.timeline[1].performanceState === 'exceptional', 'Second response performanceState evaluated as EXCEPTIONAL');
  assert(interviewAfterRound2.difficultyState.currentDifficulty === 'easy', 'Difficulty locked to easy for Question 3 (index 2 < 3, climb progression)');
  assert(interviewAfterRound2.difficultyState.consecutiveGoodAnswers === 1, 'Consecutive good answers streak tracks correctly');
  assert(interviewAfterRound2.timeline[1].adaptiveSignals.techsMentioned > 0, 'Adaptive signals technologies tracked');

  // Round 3: Candidate gives a weak/empty answer to Q3 (expert -> hard)
  const weakAnswerText = 'I do not know.';
  const mockReqAnswer3 = {
    params: { id: createdInterview._id.toString() },
    body: {
      answerText: weakAnswerText,
      duration: 10
    },
    user: { id: user._id.toString() }
  };

  let answerResponse3 = null;
  const mockResAnswer3 = {
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      answerResponse3 = data.data;
      return this;
    }
  };

  await submitAnswer(mockReqAnswer3, mockResAnswer3);
  console.log(`✓ Submitted third response. Next question index: ${answerResponse3.currentQuestionIndex}`);

  const interviewAfterRound3 = await Interview.findById(createdInterview._id);
  assert(interviewAfterRound3.timeline.length === 3, 'Timeline persisted third item');
  assert(interviewAfterRound3.timeline[2].performanceState === 'weak', 'Third response performanceState evaluated as WEAK');
  assert(interviewAfterRound3.difficultyState.currentDifficulty === 'medium', 'Difficulty locked to medium for Question 4 (index 3 >= 3, climb progression)');
  assert(interviewAfterRound3.difficultyState.consecutiveWeakAnswers === 1, 'Consecutive weak answers streak tracks correctly');
  assert(interviewAfterRound3.difficultyState.consecutiveGoodAnswers === 0, 'Consecutive good answers streak reset');

  // Finish remaining questions in queue to trigger completion report and adaptive stats check
  const totalQ = interviewAfterRound3.totalQuestions;
  let currentIdx = interviewAfterRound3.currentQuestionIndex;
  
  while (currentIdx < totalQ) {
    const mockReqAnswerNext = {
      params: { id: createdInterview._id.toString() },
      body: {
        answerText: 'Standard brief answer response matching concepts.',
        duration: 15
      },
      user: { id: user._id.toString() }
    };

    let answerResponseNext = null;
    const mockResAnswerNext = {
      status: function(code) { return this; },
      json: function(data) {
        answerResponseNext = data.data;
        return this;
      }
    };

    await submitAnswer(mockReqAnswerNext, mockResAnswerNext);
    currentIdx = answerResponseNext.currentQuestionIndex;
  }

  const finalInterview = await Interview.findById(createdInterview._id);
  assert(finalInterview.status === 'completed', 'Interview successfully completed');
  
  // Verify final adaptiveStats
  console.log('Final Interview Adaptive Stats:', finalInterview.adaptiveStats);
  assert(finalInterview.adaptiveStats.startDifficulty === 'easy', 'Final stats start difficulty persisted');
  assert(finalInterview.adaptiveStats.peakDifficulty === 'medium', 'Final stats peak difficulty persisted (medium under 10 min climb progression)');
  assert(finalInterview.adaptiveStats.avgPerformanceScore > 0, 'Final stats average performance score aggregated');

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
    testUnitAdaptiveEngine();
    await testIntegrationAdaptiveFlows();
    console.log('\n=========================================');
    console.log('ALL ADAPTIVE ENGINE TESTS PASSED SUCCESSFULLY!');
    console.log('=========================================');
  } catch (err) {
    console.error('\n❌ TEST RUN FAILED:', err);
    process.exit(1);
  }
};

main();
