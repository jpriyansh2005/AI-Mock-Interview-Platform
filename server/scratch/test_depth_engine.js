const { updateDepthState, buildDepthInstruction } = require('../services/interview/depthEngine');

console.log('--- TEST 1: New Topic Init ---');
const interview = {
  depthTracker: {
    currentTopic: '',
    depthLevel: 1,
    evidenceCollected: false,
    readyToMoveOn: false,
    candidateUnderstanding: 'unknown',
    candidateApplicationAbility: 'unknown',
    candidateReasoningAbility: 'unknown',
    candidateDecisionMaking: 'unknown',
    topicHistory: []
  },
  difficultyState: { consecutiveWeakAnswers: 0 }
};

const activeQuestion = { stage: 'technical_concepts', topic: 'Caching' };
const groqResult = {
  topic: 'Caching',
  depthTracker: {
    evidenceCollected: false,
    candidateUnderstanding: 'strong',
    candidateApplicationAbility: 'unknown',
    candidateReasoningAbility: 'unknown',
    candidateDecisionMaking: 'unknown'
  }
};
const evaluation = { performanceState: 'strong' };

updateDepthState(interview, activeQuestion, groqResult, evaluation);
console.log('After Q1 (Strong Answer):');
console.log(interview.depthTracker);

console.log('\n--- TEST 2: Second Question (Application) ---');
const groqResult2 = {
  topic: 'Caching',
  depthTracker: {
    evidenceCollected: false,
    candidateUnderstanding: 'strong',
    candidateApplicationAbility: 'strong',
    candidateReasoningAbility: 'unknown',
    candidateDecisionMaking: 'unknown'
  }
};
updateDepthState(interview, activeQuestion, groqResult2, evaluation);
console.log('After Q2 (Strong Answer):');
console.log(interview.depthTracker);

console.log('\n--- TEST 3: Third Question (Reasoning) ---');
const groqResult3 = {
  topic: 'Caching',
  depthTracker: {
    evidenceCollected: true,
    candidateUnderstanding: 'strong',
    candidateApplicationAbility: 'strong',
    candidateReasoningAbility: 'strong',
    candidateDecisionMaking: 'unknown'
  }
};
updateDepthState(interview, activeQuestion, groqResult3, evaluation);
console.log('After Q3 (Strong Answer):');
console.log(interview.depthTracker);

console.log('\n--- TEST 4: Weak Candidate Fast Exit ---');
const weakInterview = {
  depthTracker: {
    currentTopic: 'Docker',
    depthLevel: 2,
    evidenceCollected: false,
    readyToMoveOn: false,
    candidateUnderstanding: 'unknown',
    candidateApplicationAbility: 'unknown',
    candidateReasoningAbility: 'unknown',
    candidateDecisionMaking: 'unknown',
    topicHistory: []
  },
  difficultyState: { consecutiveWeakAnswers: 2 }
};
const weakGroqResult = {
  topic: 'Docker',
  depthTracker: {
    evidenceCollected: false,
    candidateUnderstanding: 'weak',
    candidateApplicationAbility: 'weak',
    candidateReasoningAbility: 'unknown',
    candidateDecisionMaking: 'unknown'
  }
};
updateDepthState(weakInterview, activeQuestion, weakGroqResult, { performanceState: 'weak' });
console.log('After Weak Q2 (Consecutive Weak = 2):');
console.log(weakInterview.depthTracker);

console.log('\n--- TEST 5: Instruction Builder ---');
console.log(buildDepthInstruction(interview.depthTracker, 'technical_concepts'));
