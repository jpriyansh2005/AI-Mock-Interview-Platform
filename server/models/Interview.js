const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  interviewType: {
    type: String,
    enum: ['technical', 'hr'],
    required: true
  },
  role: {
    type: String,
    default: ''
  },
  duration: {
    type: Number, // duration in minutes
    required: true
  },
  currentStage: {
    type: String,
    default: 'introduction'
  },
  currentQuestionIndex: {
    type: Number,
    default: 0
  },
  totalQuestions: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['idle', 'starting', 'in_progress', 'paused', 'completed'],
    default: 'idle'
  },
  
  // Backward compatibility fields
  questionHistory: [{
    questionText: { type: String, required: true },
    stage: { type: String, required: true },
    askedAt: { type: Date, default: Date.now },
    duration: { type: Number, default: 0 } // duration in seconds
  }],
  candidateResponses: [{
    questionText: { type: String, required: true },
    answerText: { type: String, default: '' },
    answeredAt: { type: Date, default: Date.now },
    duration: { type: Number, default: 0 } // duration in seconds
  }],
  memoryContext: {
    previousQuestions: [String],
    previousResponses: [String],
    discussedTopics: [String],
    technologiesMentioned: [String],
    projectsMentioned: [String],
    behavioralThemes: [String]
  },
  questionsQueue: [{
    questionText: { type: String, required: true },
    stage: { type: String, required: true },
    topic: { type: String },
    difficulty: { type: String },
    reasoning: { type: String },
    isFollowUp: { type: Boolean, default: false },
    followUpEligible: { type: Boolean, default: false },
    extractedMetadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    followUpType: { type: String, default: '' },
    parentQuestion: { type: String, default: '' },
    followUpDepth: { type: Number, default: 0 },
    transitionText: { type: String, default: '' },
    templateId: { type: String, default: '' }
  }],
  usedTemplates: [String],
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  followUpState: {
    eligible: { type: Boolean, default: true },
    count: { type: Number, default: 0 }, // consecutive follow-ups asked
    maxFollowUps: { type: Number, default: 3 },
    currentTopic: { type: String, default: '' },
    topicCompleted: { type: Boolean, default: false },
    followUpHistory: [{
      questionText: { type: String },
      answerText: { type: String },
      followUpType: { type: String },
      parentQuestion: { type: String },
      depth: { type: Number },
      decision: { type: String } // 'continue' | 'end'
    }],
    topicHistory: [String]
  },
  // ── Module 19: Depth Engine Tracking ──
  depthTracker: {
    currentTopic: { type: String, default: '' },
    depthLevel: { type: Number, default: 1 },
    evidenceCollected: { type: Boolean, default: false },
    readyToMoveOn: { type: Boolean, default: false },
    candidateUnderstanding: { type: String, default: 'unknown' },
    candidateApplicationAbility: { type: String, default: 'unknown' },
    candidateReasoningAbility: { type: String, default: 'unknown' },
    candidateDecisionMaking: { type: String, default: 'unknown' },
    topicHistory: [String]
  },
  // ── Module 20: Hiring Signal Engine ──
  hiringSignalProfile: {
    competencies: {
      type: Map,
      of: {
        confidence: { type: Number, default: 50 },
        evidenceCount: { type: Number, default: 0 },
        status: { type: String, default: 'Needs More Evidence' }
      },
      default: {}
    },
    strongAreas: [String],
    weakAreas: [String],
    unknownAreas: [String],
    hireConfidence: { type: Number, default: 50 },
    concerns: [String],
    positiveSignals: [String],
    interviewerNotes: [String]
  },
  // ── Module 14: Adaptive Difficulty State Machine ──
  difficultyState: {
    // Current calibrated difficulty: 'easy' | 'medium' | 'hard' | 'expert'
    currentDifficulty: { type: String, default: 'medium' },

    // Candidate performance tier: 'weak' | 'average' | 'good' | 'strong' | 'exceptional'
    performanceState: { type: String, default: 'average' },

    // Consecutive answer tracking for stable transitions
    consecutiveGoodAnswers: { type: Number, default: 0 },
    consecutiveWeakAnswers: { type: Number, default: 0 },

    // Full history of every difficulty adjustment made
    difficultyHistory: [{
      difficulty: { type: String },
      performanceState: { type: String },
      performanceScore: { type: Number },
      questionIndex: { type: Number },
      reason: { type: String }
    }],

    // Topic mastery signals (used for adaptive topic progression)
    strongTopics: [String],
    weakTopics: [String],

    // Topic-level mastery map: { 'React': { asked: 3, goodAnswers: 2 } }
    topicMastery: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} }
  },

  // ── Adaptive Summary (computed at interview completion) ──
  adaptiveStats: {
    startDifficulty: { type: String, default: 'easy' },
    peakDifficulty: { type: String, default: 'easy' },
    avgPerformanceScore: { type: Number, default: 0 },
    totalDifficultyIncreases: { type: Number, default: 0 },
    totalDifficultyDecreases: { type: Number, default: 0 },
    strongTopics: [String],
    weakTopics: [String]
  },

  // ── Memory Engine Profile (Layer 3 Candidate Profile) ──
  memoryEngineProfile: {
    repeatedWeaknesses: [{
      topic: { type: String },
      questions: [{ type: Number }],
      count: { type: Number, default: 0 }
    }],
    repeatedStrengths: [{
      topic: { type: String },
      questions: [{ type: Number }],
      count: { type: Number, default: 0 }
    }],
    topicsMastered: [String],
    topicsFailed: [String],
    communicationPatterns: [String],
    behavioralPatterns: [String]
  },

  // Module 8.5 Refinement Sprint Fields
  reportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report'
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume'
  },
  overallScore: {
    type: Number,
    default: null
  },
  completedQuestions: {
    type: Number,
    default: 0
  },
  followUpsAsked: {
    type: Number,
    default: 0
  },
  
  timeline: [{
    questionNumber: Number,
    stage: String,
    questionText: String,
    candidateAnswer: {
      type: String,
      default: ''
    },
    answerDuration: {
      type: Number,
      default: 0
    },
    aiSuggestion: {
      type: String,
      default: ''
    },
    idealAnswer: {
      type: String,
      default: ''
    },
    strengths: [{
      type: String
    }],
    improvements: [{
      type: String
    }],
    missingConcepts: [{
      type: String
    }],
    interviewerNotes: {
      type: String,
      default: ''
    },
    evaluationScores: {
      accuracy: { type: Number, default: null },
      completeness: { type: Number, default: null },
      communication: { type: Number, default: null },
      reasoning: { type: Number, default: null },
      tradeoffAwareness: { type: Number, default: null },
      problemSolving: { type: Number, default: null },
      confidence: { type: Number, default: null }
    },
    followUpQuestion: {
      type: Boolean,
      default: false
    },
    confidenceScore: {
      type: Number,
      default: null
    },
    topic: String,
    difficulty: String,
    reasoning: String,
    // Module 14: per-question adaptive signals
    performanceState: { type: String, default: '' },
    performanceScore: { type: Number, default: null },
    adaptiveSignals: {
      answerLength: { type: Number, default: 0 },
      technicalDepth: { type: Number, default: 0 },
      followUpEligible: { type: Boolean, default: false },
      techsMentioned: { type: Number, default: 0 }
    },
    // Module 15: per-question follow-up signals
    followUpType: { type: String, default: '' },
    parentQuestion: { type: String, default: '' },
    followUpDepth: { type: Number, default: 0 },
    transitionText: { type: String, default: '' },
    templateId: { type: String, default: '' },
    askedAt: {
      type: Date,
      default: Date.now
    },
    answeredAt: {
      type: Date
    }
  }]
}, { timestamps: true });

// Dashboard Query Optimization Indexes
interviewSchema.index({ userId: 1 });
interviewSchema.index({ createdAt: -1 });
interviewSchema.index({ interviewType: 1 });
interviewSchema.index({ status: 1 });
interviewSchema.index({ userId: 1, status: 1, completedAt: -1 });

module.exports = mongoose.model('Interview', interviewSchema);
