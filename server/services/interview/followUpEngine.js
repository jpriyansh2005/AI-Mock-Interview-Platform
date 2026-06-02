/**
 * Advanced Follow-Up Intelligence Engine — Module 15
 *
 * Implements the state engine, context decision logging,
 * exploration depth tracking, and prompt formatting for follow-ups.
 */

const FOLLOW_UP_TYPES = {
  CLARIFICATION:         'clarification',
  TECHNICAL_DEEP_DIVE:   'technical_deep_dive',
  PROJECT_EXPLORATION:   'project_exploration',
  DECISION_ANALYSIS:     'decision_analysis',
  CHALLENGE_EXPLORATION: 'challenge_exploration',
  BEHAVIORAL_EXPANSION:  'behavioral_expansion',
  SCENARIO_EXTENSION:    'scenario_extension'
};

/**
 * Updates the interview's follow-up state based on the turn outcome.
 * Mutates the state directly (Mongoose model instance).
 *
 * @param {Object} interview         - Interview model instance from DB
 * @param {string} latestAnswerText  - The candidate's response to the active question
 * @param {Object} activeQuestion    - The question just answered (from questionsQueue)
 * @param {Object} groqResult        - The Groq response that generated the next question
 */
const updateFollowUpState = (interview, latestAnswerText, activeQuestion, groqResult) => {
  if (!interview.followUpState) {
    interview.followUpState = {
      eligible: true,
      count: 0,
      maxFollowUps: 3,
      currentTopic: '',
      topicCompleted: false,
      followUpHistory: [],
      topicHistory: [],
      explorationDepth: new Map(),
      followUpDecisions: []
    };
  }

  const state = interview.followUpState;
  const isFollowUpNext = Boolean(groqResult?.followUpEligible);
  const nextTopic = groqResult?.topic || activeQuestion.topic || 'General';

  if (isFollowUpNext) {
    // 1. Follow-up is occurring
    state.currentTopic = nextTopic;
    state.topicCompleted = false;
    state.count += 1;

    // Track topic history
    if (!state.topicHistory.includes(nextTopic)) {
      state.topicHistory.push(nextTopic);
    }

    // Determine parent question and depth
    const parentQuestion = groqResult.parentQuestion || activeQuestion.parentQuestion || activeQuestion.questionText;
    const depth = (activeQuestion.followUpDepth || 0) + 1;

    // Track exploration depth
    const currentPeak = state.explorationDepth.get(nextTopic) || 0;
    state.explorationDepth.set(nextTopic, Math.max(currentPeak, depth));

    // Append to followUpHistory
    state.followUpHistory.push({
      questionText: activeQuestion.questionText,
      answerText: latestAnswerText,
      followUpType: groqResult.followUpType || FOLLOW_UP_TYPES.CLARIFICATION,
      parentQuestion,
      depth,
      decision: 'continue'
    });

    // Append to followUpDecisions
    state.followUpDecisions.push(
      `Decision: Ask "${groqResult.followUpType || 'clarification'}" follow-up on topic "${nextTopic}" (depth: ${depth})`
    );
  } else {
    // 2. Transitioning away from the current follow-up chain (or normal progression)
    state.topicCompleted = true;
    state.count = 0; // reset consecutive follow-ups streak

    if (activeQuestion.isFollowUp) {
      const parentQuestion = activeQuestion.parentQuestion || '';
      const depth = activeQuestion.followUpDepth || 0;

      state.followUpHistory.push({
        questionText: activeQuestion.questionText,
        answerText: latestAnswerText,
        followUpType: activeQuestion.followUpType || FOLLOW_UP_TYPES.CLARIFICATION,
        parentQuestion,
        depth,
        decision: 'end'
      });

      state.followUpDecisions.push(
        `Decision: End follow-up chain for topic "${activeQuestion.topic}" (reached depth: ${depth})`
      );
    } else {
      state.followUpDecisions.push(
        `Decision: Normal progression for stage "${activeQuestion.stage}" — no follow-up requested.`
      );
    }
  }
};

/**
 * Builds prompt instructions containing tips for dynamic follow-up questioning.
 *
 * @param {Object} followUpState - Current followUpState
 * @param {string} currentStage  - Current stage of the interview
 * @returns {string} instruction block
 */
const buildFollowUpInstruction = (followUpState, currentStage) => {
  if (!followUpState) return '';

  const { currentTopic, count, maxFollowUps } = followUpState;

  // Guidance tips based on current stage/follow-up context
  const guideLines = [
    'Always listen carefully to the candidate response. Probe their actual claims rather than reading from a script.',
    'Do NOT use generic follow-up phrases (e.g. "Tell me more", "Can you elaborate?", "Anything else?"). Instead, formulate highly specific questions targeting their architectural decisions, alternatives considered, or specific technologies.',
    'Interviewer Persona Rules: Be highly curious, analytical, and professional. Avoid being hostile, condescending, or aggressive.'
  ];

  if (count > 0 && currentTopic) {
    guideLines.push(
      `You are currently at depth ${count} of a follow-up chain on the topic "${currentTopic}".`,
      `If you choose to ask another follow-up (setting "followUpEligible": true), formulate a deeper technical dive or decision analysis question.`,
      `Ensure you set the "parentQuestion" to the original question that started this chain.`
    );
  }

  return `
[ADVANCED FOLLOW-UP SYSTEM INSTRUCTIONS]
${guideLines.map(l => `- ${l}`).join('\n')}
[END ADVANCED FOLLOW-UP SYSTEM INSTRUCTIONS]`.trim();
};

module.exports = {
  updateFollowUpState,
  buildFollowUpInstruction,
  FOLLOW_UP_TYPES
};
