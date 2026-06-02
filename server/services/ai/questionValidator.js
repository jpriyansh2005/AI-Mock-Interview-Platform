/**
 * Question Validator for AI-Generated Questions
 */

const validateQuestion = (questionData, interview, expectedStage, expectedTemplateId = null) => {
  if (!questionData || typeof questionData !== 'object') {
    return { isValid: false, reason: 'Invalid or empty object returned.' };
  }

  const { question, stage } = questionData;

  // 1. Structural Checks
  if (!question || typeof question !== 'string') {
    return { isValid: false, reason: 'Missing question string.' };
  }

  if (question.trim().length < 15) {
    return { isValid: false, reason: 'Question is too short (minimum 15 characters).' };
  }

  // 2. Duplicate Check
  const previousQuestions = interview.memoryContext?.previousQuestions || [];
  const normalizedNew = question.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  const isDuplicate = previousQuestions.some(pq => {
    const normalizedOld = pq.toLowerCase().replace(/[^a-z0-9]/g, '');
    return normalizedOld === normalizedNew;
  });

  if (isDuplicate) {
    return { isValid: false, reason: 'Question is a duplicate of a previously asked question.' };
  }

  // 3. Stage Alignment Check
  // The stage returned by Groq must match either the expected stage or a valid interview stage if it is a follow-up
  const validStages = [
    'introduction', 'resume_discussion', 'project_discussion', 'technical_concepts', 
    'scenario_questions', 'closing', 'behavioral_questions', 'situational_questions', 
    'strengths_weaknesses', 'career_motivation', 'cs_fundamentals',
    'frontend_concepts', 'ui_scenarios', 'backend_fundamentals', 'scalability_scenarios',
    'system_integration', 'machine_learning', 'statistics', 'problem_solving',
    'ml_concepts', 'deployment', 'mlops', 'production_scenarios', 'infrastructure',
    'testing_concepts', 'automation', 'data_interpretation', 'security_concepts'
  ];

  if (questionData.followUpEligible) {
    if (stage && !validStages.includes(stage)) {
      return { isValid: false, reason: `Invalid follow-up stage: "${stage}".` };
    }
  } else {
    if (stage && stage !== expectedStage && stage !== interview.currentStage) {
      return { isValid: false, reason: `Stage mismatch. Expected: "${expectedStage}", got: "${stage}".` };
    }
  }

  // 4. Template Tag Check
  if (expectedTemplateId) {
    const reasoning = questionData.reasoning || '';
    const expectedTag = `[TEMPLATE: ${expectedTemplateId}]`;
    if (!reasoning.includes(expectedTag)) {
      return { isValid: false, reason: `Missing required template tag in reasoning. Expected to contain: "${expectedTag}"` };
    }
  }

  // 5. Depth Tracker Validation
  if (questionData.depthTracker) {
    const dt = questionData.depthTracker;
    if (typeof dt.evidenceCollected !== 'boolean') {
      return { isValid: false, reason: 'Invalid depthTracker: evidenceCollected must be a boolean.' };
    }
    const validAbilities = ['weak', 'average', 'strong', 'unknown'];
    if (!validAbilities.includes(dt.candidateUnderstanding) ||
        !validAbilities.includes(dt.candidateApplicationAbility) ||
        !validAbilities.includes(dt.candidateReasoningAbility) ||
        !validAbilities.includes(dt.candidateDecisionMaking)) {
      return { isValid: false, reason: 'Invalid depthTracker: ability states must be weak, average, strong, or unknown.' };
    }
  }

  // 6. Hiring Signal Update Validation
  if (questionData.hiringSignalUpdate) {
    const hs = questionData.hiringSignalUpdate;
    if (hs.hireConfidenceAdjustment !== undefined) {
      if (typeof hs.hireConfidenceAdjustment !== 'string' && typeof hs.hireConfidenceAdjustment !== 'number') {
        return { isValid: false, reason: 'Invalid hiringSignalUpdate: hireConfidenceAdjustment must be a string or number.' };
      }
    }
  }

  return { isValid: true };
};

module.exports = {
  validateQuestion
};
