/**
 * Adaptive Interview Intelligence Engine — Module 14
 *
 * A pure, stateless module that evaluates candidate performance and
 * drives real-time difficulty adaptation across the interview session.
 *
 * All functions are pure (no DB calls, no side effects).
 * The controller wires these together and persists state.
 *
 * Pipeline per answer turn:
 *   evaluateAnswerPerformance()  → performanceState
 *   computeNextDifficulty()      → nextDifficulty
 *   updateDifficultyState()      → updated state (to persist)
 *   buildAdaptiveInstruction()   → string injected into Groq prompt
 */

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const DIFFICULTY_LEVELS = ['easy', 'medium', 'hard', 'expert'];

const PERFORMANCE_STATES = {
  WEAK:        'weak',
  AVERAGE:     'average',
  GOOD:        'good',
  STRONG:      'strong',
  EXCEPTIONAL: 'exceptional'
};

// Stages where difficulty is always locked to easy (don't adapt)
const NON_ADAPTIVE_STAGES = new Set(['introduction', 'closing', 'behavioral_questions']);

// Minimum answer lengths for performance tiers (word count)
const LENGTH_THRESHOLDS = {
  VERY_SHORT:  20,   // < 20 words = almost certainly weak/incomplete
  SHORT:       50,   // < 50 words = brief
  ADEQUATE:   100,   // 100+ words = decent depth
  THOROUGH:   180,   // 180+ words = thorough answer
  DETAILED:   280    // 280+ words = very detailed
};

// High-value technical vocabulary that signals depth
const TECHNICAL_DEPTH_KEYWORDS = [
  // Architecture
  'architecture', 'microservice', 'monolith', 'scalab', 'distribut', 'latency',
  'throughput', 'bottleneck', 'trade-off', 'tradeoff', 'pattern', 'design',
  // Data
  'index', 'schema', 'normaliz', 'denormaliz', 'transaction', 'acid', 'consistency',
  'replication', 'sharding', 'caching', 'redis', 'database', 'query',
  // Systems
  'async', 'concurrent', 'event loop', 'thread', 'memory', 'garbage', 'heap', 'stack',
  'process', 'container', 'docker', 'kubernetes', 'deploy', 'ci/cd', 'pipeline',
  // Security
  'auth', 'jwt', 'token', 'encrypt', 'hash', 'salt', 'vulnerab', 'xss', 'csrf', 'injection',
  // Performance
  'optim', 'profil', 'benchmark', 'memoiz', 'lazy', 'virtual', 'render', 'bundle',
  // Patterns
  'solid', 'dry', 'separation', 'abstraction', 'polymorphism', 'interface', 'inherit',
  // Real-world signals
  'production', 'monitor', 'log', 'alert', 'debug', 'rollback', 'migration', 'version'
];

// ─────────────────────────────────────────────────────────────
// STEP 1: Performance Evaluation
// ─────────────────────────────────────────────────────────────

/**
 * Score the candidate's answer quality using heuristic signals.
 *
 * Signals used:
 *  1. Answer word count (depth proxy)
 *  2. Technical vocabulary density (expertise proxy)
 *  3. Follow-up eligibility from Groq (substantiveness proxy)
 *  4. Number of technologies/projects mentioned (breadth proxy)
 *  5. Stage-specific adjustments
 *
 * @param {string} answerText         - Raw answer text
 * @param {Object} groqResult         - The Groq JSON result for the next question
 * @param {string} currentStage       - Current interview stage
 * @returns {{ performanceScore: number, performanceState: string, signals: Object }}
 */
const evaluateAnswerPerformance = (answerText, groqResult, currentStage) => {
  // Non-adaptive stages: always return average
  if (NON_ADAPTIVE_STAGES.has(currentStage)) {
    return {
      performanceScore: 50,
      performanceState: PERFORMANCE_STATES.AVERAGE,
      signals: { stage: currentStage, locked: true }
    };
  }

  const answer = (answerText || '').trim();
  const words  = answer.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Signal 1: Word count score (0–30 points)
  let lengthScore = 0;
  if (wordCount >= LENGTH_THRESHOLDS.DETAILED)  lengthScore = 30;
  else if (wordCount >= LENGTH_THRESHOLDS.THOROUGH)  lengthScore = 24;
  else if (wordCount >= LENGTH_THRESHOLDS.ADEQUATE)  lengthScore = 18;
  else if (wordCount >= LENGTH_THRESHOLDS.SHORT)     lengthScore = 10;
  else if (wordCount >= LENGTH_THRESHOLDS.VERY_SHORT) lengthScore = 4;
  else lengthScore = 0;

  // Signal 2: Technical vocabulary density (0–30 points)
  const lowerAnswer = answer.toLowerCase();
  const techHits = TECHNICAL_DEPTH_KEYWORDS.filter(kw =>
    lowerAnswer.includes(kw)
  ).length;
  const techScore = Math.min(30, techHits * 5);

  // Signal 3: Groq flagged as follow-up eligible (0–20 points)
  // The AI elects to follow up only when the answer was substantive enough to warrant it
  const followUpScore = groqResult?.followUpEligible ? 20 : 0;

  // Signal 4: Technologies/Projects mentioned in metadata (0–20 points)
  const techsMentioned    = groqResult?.extractedMetadata?.technologies?.length || 0;
  const projectsMentioned = groqResult?.extractedMetadata?.projects?.length || 0;
  const breadthScore = Math.min(20, (techsMentioned * 4) + (projectsMentioned * 3));

  const rawScore = lengthScore + techScore + followUpScore + breadthScore;

  // Map raw score (0–100) to performance state
  let performanceState;
  if (rawScore >= 80)      performanceState = PERFORMANCE_STATES.EXCEPTIONAL;
  else if (rawScore >= 62) performanceState = PERFORMANCE_STATES.STRONG;
  else if (rawScore >= 44) performanceState = PERFORMANCE_STATES.GOOD;
  else if (rawScore >= 26) performanceState = PERFORMANCE_STATES.AVERAGE;
  else                     performanceState = PERFORMANCE_STATES.WEAK;

  return {
    performanceScore: rawScore,
    performanceState,
    signals: {
      wordCount,
      lengthScore,
      techHits,
      techScore,
      followUpScore,
      breadthScore,
      techsMentioned,
      projectsMentioned
    }
  };
};

// ─────────────────────────────────────────────────────────────
// STEP 2: Difficulty Computation (State Machine)
// ─────────────────────────────────────────────────────────────

/**
 * Compute the next difficulty level based on current state and latest performance.
 *
 * Rules (in priority order):
 *  A. Non-adaptive stage → always easy
 *  B. 3+ consecutive strong/exceptional → push up by 2
 *  C. 2+ consecutive weak → force drop by 1
 *  D. Exceptional → push up by 2
 *  E. Strong       → push up by 1
 *  F. Good         → maintain
 *  G. Average      → maintain (soft drift down after 3+ average in a row)
 *  H. Weak         → drop by 1
 *
 * @param {Object} difficultyState  - Current difficulty state from DB
 * @param {string} performanceState - Latest performance evaluation
 * @param {string} currentStage     - Current interview stage
 * @returns {{ nextDifficulty: string, reason: string, direction: 'up'|'down'|'hold' }}
 */
const computeNextDifficulty = (difficultyState, performanceState, currentStage, isTechnical = false, nextQuestionIndex = 0) => {
  if (isTechnical) {
    // Universal Difficulty Climb Progression
    // Questions 1-3 (index 0, 1, 2) => locked to easy
    // Questions 4-7 (index 3, 4, 5, 6) => locked to medium
    // Questions 8-10+ (index 7+) => locked to advanced (hard/expert)
    if (nextQuestionIndex < 3) {
      return {
        nextDifficulty: 'easy',
        reason: `Natural Climb Progression: Question ${nextQuestionIndex + 1} locked to EASY.`,
        direction: 'hold'
      };
    }
    if (nextQuestionIndex >= 3 && nextQuestionIndex < 7) {
      return {
        nextDifficulty: 'medium',
        reason: `Natural Climb Progression: Question ${nextQuestionIndex + 1} locked to MEDIUM.`,
        direction: 'hold'
      };
    }
    
    // For index >= 7, it's Advanced. Start with 'hard', let exceptional candidate climb to 'expert'
    const current = difficultyState?.currentDifficulty || 'hard';
    let target = 'hard';
    if (performanceState === 'exceptional' || current === 'expert') {
      target = 'expert';
    }
    if (performanceState === 'weak') {
      target = 'hard'; // stay at current/drop back to hard if weak response
    }
    return {
      nextDifficulty: target,
      reason: `Natural Climb Progression: Question ${nextQuestionIndex + 1} locked to ADVANCED (${target}).`,
      direction: target === 'expert' ? 'up' : 'hold'
    };
  }

  // Rule A: non-adaptive stages are locked
  if (NON_ADAPTIVE_STAGES.has(currentStage)) {
    return {
      nextDifficulty: 'easy',
      reason: `Stage "${currentStage}" is non-adaptive — locked to easy.`,
      direction: 'hold'
    };
  }

  const current = difficultyState?.currentDifficulty || 'medium';
  const currentIdx = DIFFICULTY_LEVELS.indexOf(current);
  const consGood = difficultyState?.consecutiveGoodAnswers || 0;
  const consWeak = difficultyState?.consecutiveWeakAnswers || 0;

  const clamp = (idx) => Math.max(0, Math.min(DIFFICULTY_LEVELS.length - 1, idx));

  // Rule B: 3 consecutive strong/exceptional → aggressive push up
  if (
    consGood >= 3 &&
    (performanceState === PERFORMANCE_STATES.STRONG || performanceState === PERFORMANCE_STATES.EXCEPTIONAL)
  ) {
    const nextIdx = clamp(currentIdx + 2);
    const nextDifficulty = DIFFICULTY_LEVELS[nextIdx];
    return {
      nextDifficulty,
      reason: `3+ consecutive strong answers — pushing difficulty up aggressively (${current} → ${nextDifficulty}).`,
      direction: nextIdx > currentIdx ? 'up' : 'hold'
    };
  }

  // Rule C: 2 consecutive weak → force drop
  if (consWeak >= 2 && performanceState === PERFORMANCE_STATES.WEAK) {
    const nextIdx = clamp(currentIdx - 1);
    const nextDifficulty = DIFFICULTY_LEVELS[nextIdx];
    return {
      nextDifficulty,
      reason: `2+ consecutive weak answers — reducing difficulty (${current} → ${nextDifficulty}).`,
      direction: nextIdx < currentIdx ? 'down' : 'hold'
    };
  }

  // Rules D–H: standard single-step adjustments
  let delta = 0;
  let reason = '';

  switch (performanceState) {
    case PERFORMANCE_STATES.EXCEPTIONAL:
      delta = 2;
      reason = `Exceptional answer — pushing difficulty up by 2 (${current}).`;
      break;
    case PERFORMANCE_STATES.STRONG:
      delta = 1;
      reason = `Strong answer — stepping difficulty up (${current}).`;
      break;
    case PERFORMANCE_STATES.GOOD:
      delta = 0;
      reason = `Good answer — maintaining current difficulty (${current}).`;
      break;
    case PERFORMANCE_STATES.AVERAGE:
      // Soft downward drift after sustained average performance
      delta = consGood === 0 && consWeak >= 1 ? -1 : 0;
      reason = delta < 0
        ? `Average answer after prior weak — gently stepping down (${current}).`
        : `Average answer — holding difficulty (${current}).`;
      break;
    case PERFORMANCE_STATES.WEAK:
      delta = -1;
      reason = `Weak answer — stepping difficulty down (${current}).`;
      break;
    default:
      delta = 0;
      reason = `Unknown performance state — maintaining difficulty (${current}).`;
  }

  const nextIdx = clamp(currentIdx + delta);
  const nextDifficulty = DIFFICULTY_LEVELS[nextIdx];
  const direction = nextIdx > currentIdx ? 'up' : nextIdx < currentIdx ? 'down' : 'hold';

  return { nextDifficulty, reason, direction };
};

// ─────────────────────────────────────────────────────────────
// STEP 3: State Update
// ─────────────────────────────────────────────────────────────

/**
 * Merge the latest evaluation results into the difficulty state object.
 * Returns the updated state — does NOT mutate the input.
 *
 * @param {Object} difficultyState    - Current state from DB
 * @param {string} performanceState   - Latest performance tier
 * @param {number} performanceScore   - Raw performance score (0–100)
 * @param {string} nextDifficulty     - Computed next difficulty
 * @param {string} reason             - Human-readable reason for change
 * @param {number} questionIndex      - Current question index
 * @param {Object} groqResult         - Groq result for metadata extraction
 * @returns {Object} updatedDifficultyState
 */
const updateDifficultyState = (
  difficultyState,
  performanceState,
  performanceScore,
  nextDifficulty,
  reason,
  questionIndex,
  groqResult
) => {
  const state = {
    currentDifficulty:        nextDifficulty,
    performanceState,
    consecutiveGoodAnswers:   difficultyState?.consecutiveGoodAnswers || 0,
    consecutiveWeakAnswers:   difficultyState?.consecutiveWeakAnswers || 0,
    difficultyHistory:        [...(difficultyState?.difficultyHistory || [])],
    strongTopics:             [...(difficultyState?.strongTopics || [])],
    weakTopics:               [...(difficultyState?.weakTopics || [])],
    topicMastery:             difficultyState?.topicMastery
      ? (typeof difficultyState.topicMastery.toObject === 'function'
          ? difficultyState.topicMastery.toObject()
          : { ...difficultyState.topicMastery })
      : {}
  };

  // Update consecutive trackers
  const isGood = performanceState === PERFORMANCE_STATES.STRONG || performanceState === PERFORMANCE_STATES.EXCEPTIONAL;
  const isWeak = performanceState === PERFORMANCE_STATES.WEAK;

  if (isGood) {
    state.consecutiveGoodAnswers += 1;
    state.consecutiveWeakAnswers = 0;
  } else if (isWeak) {
    state.consecutiveWeakAnswers += 1;
    state.consecutiveGoodAnswers = 0;
  } else {
    // Average/good → reset both streaks
    state.consecutiveGoodAnswers = 0;
    state.consecutiveWeakAnswers = 0;
  }

  // Append to history
  state.difficultyHistory.push({
    difficulty: nextDifficulty,
    performanceState,
    performanceScore,
    questionIndex,
    reason
  });

  // Extract topic signals from Groq metadata
  const meta = groqResult?.extractedMetadata || {};
  const technologies = meta.technologies || [];
  const behavioralThemes = meta.behavioralThemes || [];
  const allTopics = [...technologies, ...behavioralThemes];

  // Update topic mastery map
  allTopics.forEach(topic => {
    if (!topic) return;
    const existing = state.topicMastery[topic] || { asked: 0, goodAnswers: 0 };
    state.topicMastery[topic] = {
      asked: existing.asked + 1,
      goodAnswers: isGood ? existing.goodAnswers + 1 : existing.goodAnswers
    };
  });

  // Update strong/weak topic lists
  if (isGood) {
    allTopics.forEach(t => {
      if (t && !state.strongTopics.includes(t)) state.strongTopics.push(t);
    });
  }
  if (isWeak) {
    allTopics.forEach(t => {
      if (t && !state.weakTopics.includes(t)) state.weakTopics.push(t);
    });
  }

  return state;
};

// ─────────────────────────────────────────────────────────────
// STEP 4: Adaptive Prompt Instruction Builder
// ─────────────────────────────────────────────────────────────

/**
 * Build the adaptive instruction block to inject into the Groq prompt.
 * This tells the AI what difficulty to target and what topics to probe or avoid.
 *
 * @param {Object} difficultyState  - Current difficulty state
 * @param {Object|null} resumeData  - Resume intelligence context
 * @param {string} currentStage     - Current interview stage
 * @returns {string} formatted instruction block
 */
const buildAdaptiveInstruction = (difficultyState, resumeData, currentStage) => {
  if (!difficultyState) {
    return `[ADAPTIVE DIFFICULTY] Default: Medium difficulty. No performance data yet.`;
  }

  const difficulty    = difficultyState.currentDifficulty || 'medium';
  const perfState     = difficultyState.performanceState  || 'average';
  const strongTopics  = difficultyState.strongTopics || [];
  const weakTopics    = difficultyState.weakTopics   || [];
  const consGood      = difficultyState.consecutiveGoodAnswers || 0;
  const consWeak      = difficultyState.consecutiveWeakAnswers || 0;

  // Get resume project names if available
  const resumeProjects = resumeData?.intelligenceContext?.highlightedProjects || 
                         resumeData?.parsedData?.projects?.map(p => p.name).filter(Boolean) || [];

  // Difficulty-specific framing
  const difficultyFraming = {
    easy: [
      'Ask a foundational, accessible question.',
      'Focus on definitions, basic usage, and simple practical examples.',
      'Do NOT ask complex architecture, design trade-offs, or advanced implementation details.',
      'Keep the question approachable and confidence-building.'
    ],
    medium: [
      'Ask a practical, intermediate-level question.',
      'Focus on real-world application, implementation considerations, and problem-solving.',
      'Some depth is expected — probe for understanding beyond surface knowledge.',
      'Avoid purely definitional or purely expert-level questions.'
    ],
    hard: [
      'Ask a challenging, architecture-level question.',
      'Probe technical trade-offs, design decisions, scalability concerns, or complex scenarios.',
      'Expect the candidate to reason through multiple considerations.',
      'Push beyond implementation knowledge into design and strategy.'
    ],
    expert: [
      'Ask an expert-level question.',
      'Probe advanced architecture, edge cases, distributed systems, or deep optimization.',
      'The question should challenge even a senior engineer.',
      'Focus on system design, production complexity, or architectural philosophy.'
    ]
  };

  const framingLines = difficultyFraming[difficulty] || difficultyFraming.medium;

  // Performance state context
  const perfContext = {
    exceptional: 'Candidate is performing exceptionally — deep technical expertise demonstrated.',
    strong:      'Candidate is performing strongly — solid technical depth and clarity.',
    good:        'Candidate is performing well — good understanding with room to probe further.',
    average:     'Candidate is performing at an average level — responses are adequate but surface-level.',
    weak:        'Candidate is struggling — answers are brief or lack technical depth. Be supportive.'
  };

  // Topic guidance
  let topicGuidance = '';
  if (strongTopics.length > 0) {
    topicGuidance += `\n- Strong topics (probe deeper, do NOT repeat basics): ${strongTopics.slice(0, 5).join(', ')}`;
  }
  if (weakTopics.length > 0) {
    topicGuidance += `\n- Struggling topics (consider a clarifying or foundational question): ${weakTopics.slice(0, 3).join(', ')}`;
  }
  if (resumeProjects.length > 0 && ['resume_discussion', 'project_discussion'].includes(currentStage)) {
    const depth = difficulty === 'easy' ? 'high-level overview' 
                : difficulty === 'hard' || difficulty === 'expert' ? 'deep technical dive'
                : 'practical implementation';
    topicGuidance += `\n- Resume projects available (ask ${depth} about): ${resumeProjects.slice(0, 3).join(', ')}`;
  }

  // Consecutive streak context
  let streakNote = '';
  if (consGood >= 2) {
    streakNote = `\n- The candidate has answered ${consGood} consecutive questions well — escalate challenge appropriately.`;
  } else if (consWeak >= 2) {
    streakNote = `\n- The candidate has struggled for ${consWeak} consecutive questions — be supportive and avoid overwhelming them.`;
  }

  return `
[ADAPTIVE DIFFICULTY SYSTEM — FOLLOW THESE INSTRUCTIONS EXACTLY]
Candidate Performance State: ${perfState.toUpperCase()}
${perfContext[perfState] || ''}
Required Question Difficulty: ${difficulty.toUpperCase()}

Difficulty Requirements:
${framingLines.map(l => `- ${l}`).join('\n')}
${topicGuidance}${streakNote}

Critical Rules:
- The difficulty level above is MANDATORY for this question turn.
- Set the "difficulty" field in your JSON to "${difficulty}".
- Do NOT default to Medium if this says Hard or Expert.
- Adjust the complexity, terminology, and depth of your question accordingly.
[END ADAPTIVE DIFFICULTY INSTRUCTION]`.trim();
};

// ─────────────────────────────────────────────────────────────
// Utility: Compute adaptive summary stats at completion
// ─────────────────────────────────────────────────────────────

/**
 * Compute summary adaptive statistics at interview completion.
 * Used to populate adaptiveStats on the Interview document.
 *
 * @param {Object} difficultyState
 * @returns {Object} adaptiveStats
 */
const computeAdaptiveStats = (difficultyState) => {
  const history = difficultyState?.difficultyHistory || [];
  if (history.length === 0) {
    return {
      startDifficulty: difficultyState?.currentDifficulty || 'easy',
      peakDifficulty: difficultyState?.currentDifficulty || 'easy',
      avgPerformanceScore: 0,
      totalDifficultyIncreases: 0,
      totalDifficultyDecreases: 0,
      strongTopics: difficultyState?.strongTopics || [],
      weakTopics: difficultyState?.weakTopics || []
    };
  }

  const peakIdx = Math.max(...history.map(h => DIFFICULTY_LEVELS.indexOf(h.difficulty)));
  const peakDifficulty = DIFFICULTY_LEVELS[peakIdx] || 'easy';

  const avgPerformanceScore = Math.round(
    history.reduce((sum, h) => sum + (h.performanceScore || 0), 0) / history.length
  );

  let increases = 0, decreases = 0;
  for (let i = 1; i < history.length; i++) {
    const prevIdx = DIFFICULTY_LEVELS.indexOf(history[i - 1].difficulty);
    const currIdx = DIFFICULTY_LEVELS.indexOf(history[i].difficulty);
    if (currIdx > prevIdx) increases++;
    if (currIdx < prevIdx) decreases++;
  }

  return {
    startDifficulty: history[0]?.difficulty || 'easy',
    peakDifficulty,
    avgPerformanceScore,
    totalDifficultyIncreases: increases,
    totalDifficultyDecreases: decreases,
    strongTopics: difficultyState?.strongTopics || [],
    weakTopics: difficultyState?.weakTopics || []
  };
};

// ─────────────────────────────────────────────────────────────
// Utility: Get difficulty label for prompts
// ─────────────────────────────────────────────────────────────

/**
 * Returns the difficulty for the initial question based on interview type.
 * Introductions always start easy.
 */
const getInitialDifficulty = () => 'easy';

module.exports = {
  evaluateAnswerPerformance,
  computeNextDifficulty,
  updateDifficultyState,
  buildAdaptiveInstruction,
  computeAdaptiveStats,
  getInitialDifficulty,
  DIFFICULTY_LEVELS,
  PERFORMANCE_STATES,
  NON_ADAPTIVE_STAGES
};
