/**
 * Advanced Depth Engine — Module 19
 *
 * Implements Topic Investigation Chains, depth level progression,
 * and dynamic evidence collection for technical topics.
 */

const DEPTH_LEVELS = {
  CONCEPT: 1,      // Level 1: Understanding
  APPLICATION: 2,  // Level 2: Application
  REASONING: 3,    // Level 3: Reasoning
  SCENARIO: 4,     // Level 4: Scenario adaptation
  TRADEOFF: 5      // Level 5: Tradeoff engineering
};

const ABILITY_STATES = {
  WEAK: 'weak',
  AVERAGE: 'average',
  STRONG: 'strong',
  UNKNOWN: 'unknown'
};

/**
 * Updates the depth tracker state for the current topic.
 *
 * @param {Object} interview - The interview document
 * @param {Object} activeQuestion - The question that was just answered
 * @param {Object} groqResult - The parsed result from the LLM including the depthTracker payload
 * @param {Object} evaluation - The answer performance evaluation
 */
const updateDepthState = (interview, activeQuestion, groqResult, evaluation) => {
  if (!interview.depthTracker) {
    interview.depthTracker = {
      currentTopic: '',
      depthLevel: 1,
      evidenceCollected: false,
      readyToMoveOn: false,
      candidateUnderstanding: ABILITY_STATES.UNKNOWN,
      candidateApplicationAbility: ABILITY_STATES.UNKNOWN,
      candidateReasoningAbility: ABILITY_STATES.UNKNOWN,
      candidateDecisionMaking: ABILITY_STATES.UNKNOWN,
      topicHistory: []
    };
  }

  const tracker = interview.depthTracker;
  const isNonAdaptiveStage = ['introduction', 'closing', 'behavioral_questions', 'resume_discussion'].includes(activeQuestion.stage);

  if (isNonAdaptiveStage) {
    // We don't track depth for non-adaptive/behavioral stages the same way.
    tracker.readyToMoveOn = true;
    return;
  }

  let isNewTopic = false;
  // Sync current topic
  const targetTopic = groqResult.topic || activeQuestion.topic || 'General';
  if (tracker.currentTopic !== targetTopic) {
    if (tracker.currentTopic && !tracker.topicHistory.includes(tracker.currentTopic)) {
      tracker.topicHistory.push(tracker.currentTopic);
    }
    tracker.currentTopic = targetTopic;
    tracker.depthLevel = 1;
    tracker.evidenceCollected = false;
    tracker.readyToMoveOn = false;
    tracker.candidateUnderstanding = ABILITY_STATES.UNKNOWN;
    tracker.candidateApplicationAbility = ABILITY_STATES.UNKNOWN;
    tracker.candidateReasoningAbility = ABILITY_STATES.UNKNOWN;
    tracker.candidateDecisionMaking = ABILITY_STATES.UNKNOWN;
    isNewTopic = true;
  }

  // The LLM provides its own assessment of the candidate's evidence in this topic.
  if (groqResult.depthTracker) {
    const aiDepth = groqResult.depthTracker;
    
    // Only upgrade evidence, don't blindly overwrite if we already proved it.
    if (aiDepth.candidateUnderstanding !== ABILITY_STATES.UNKNOWN) {
      tracker.candidateUnderstanding = aiDepth.candidateUnderstanding;
    }
    if (aiDepth.candidateApplicationAbility !== ABILITY_STATES.UNKNOWN) {
      tracker.candidateApplicationAbility = aiDepth.candidateApplicationAbility;
    }
    if (aiDepth.candidateReasoningAbility !== ABILITY_STATES.UNKNOWN) {
      tracker.candidateReasoningAbility = aiDepth.candidateReasoningAbility;
    }
    if (aiDepth.candidateDecisionMaking !== ABILITY_STATES.UNKNOWN) {
      tracker.candidateDecisionMaking = aiDepth.candidateDecisionMaking;
    }
    
    tracker.evidenceCollected = aiDepth.evidenceCollected;
  }

  // Update depth logic
  if (!isNewTopic) {
    tracker.depthLevel = Math.min(5, tracker.depthLevel + 1);
  }

  // Dynamic Depth Completion Logic
  // Condition B: Candidate clearly lacks knowledge
  const consecutiveWeak = interview.difficultyState?.consecutiveWeakAnswers || 0;
  if (consecutiveWeak >= 2) {
    tracker.readyToMoveOn = true;
    tracker.evidenceCollected = true; // We collected enough evidence that they don't know it.
    return;
  }

  // Condition A: Depth Chain Completed or Evidence Collected
  // Strong candidates go deeper. Weak candidates move on sooner.
  const isStrong = ['strong', 'exceptional'].includes(evaluation.performanceState);
  const isWeak = ['weak'].includes(evaluation.performanceState);

  const minimumRequiredDepth = isStrong ? 4 : (isWeak ? 2 : 3);
  
  if (tracker.depthLevel > minimumRequiredDepth && tracker.evidenceCollected) {
    tracker.readyToMoveOn = true;
  }

  // Hard cap at max depth 5
  if (tracker.depthLevel > 5) {
    tracker.readyToMoveOn = true;
  }
  
  // If the LLM itself signaled readyToMoveOn, we can honor it if minimum depth is reached
  if (groqResult.depthTracker?.readyToMoveOn && tracker.depthLevel > 2) {
    tracker.readyToMoveOn = true;
  }
};

/**
 * Builds prompt instructions containing tips for the Depth Engine.
 *
 * @param {Object} depthTracker - Current depth state
 * @param {string} currentStage - Current stage of the interview
 * @returns {string} instruction block
 */
const buildDepthInstruction = (depthTracker, currentStage) => {
  if (!depthTracker) return '';
  const isNonAdaptiveStage = ['introduction', 'closing', 'behavioral_questions', 'resume_discussion'].includes(currentStage);
  if (isNonAdaptiveStage) return '';

  const { currentTopic, depthLevel, evidenceCollected, readyToMoveOn } = depthTracker;

  let depthTarget = 'Level 1 (Concept/Understanding)';
  if (depthLevel === 2) depthTarget = 'Level 2 (Application/Implementation)';
  if (depthLevel === 3) depthTarget = 'Level 3 (Reasoning/Why)';
  if (depthLevel === 4) depthTarget = 'Level 4 (Scenario/Adaptation)';
  if (depthLevel >= 5) depthTarget = 'Level 5 (Tradeoff/Architecture)';

  const instructions = [
    `You are currently at ${depthTarget} in a Topic Investigation Chain for the topic "${currentTopic || 'General'}".`,
    `Do NOT switch topics until you have gathered enough evidence of the candidate's understanding, application ability, reasoning, and decision-making for this topic.`,
    `Formulate a specific question that targets ${depthTarget}.`,
    `If you believe you have collected sufficient evidence for this topic, set "evidenceCollected" to true in your depthTracker output.`
  ];

  if (readyToMoveOn) {
    instructions.push(`[SYSTEM SIGNAL: READY TO MOVE ON] You have permission to wrap up this topic or switch to the next stage if requested.`);
  } else {
    instructions.push(`[SYSTEM SIGNAL: STAY ON TOPIC] You must ask a deeper follow-up on "${currentTopic || 'General'}". Do NOT switch to a completely new topic yet.`);
  }

  return `
[DEPTH ENGINE INSTRUCTIONS]
${instructions.map(i => '- ' + i).join('\n')}
[END DEPTH ENGINE INSTRUCTIONS]
`.trim();
};

module.exports = {
  DEPTH_LEVELS,
  ABILITY_STATES,
  updateDepthState,
  buildDepthInstruction
};
