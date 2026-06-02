const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  overallScore: {
    type: Number,
    default: null
  },
  communicationScore: {
    type: Number,
    default: null
  },
  technicalScore: {
    type: Number,
    default: null
  },
  confidenceScore: {
    type: Number,
    default: null
  },
  strengths: [{
    type: String
  }],
  weaknesses: [{
    type: String
  }],
  recommendations: [{
    type: String
  }],
  improvementPlan: [{
    step: { type: String, required: true },
    timeline: { type: String, required: true },
    resources: [String]
  }],
  feedback: {
    type: String,
    default: ''
  },
  // Module 11 Part 2 Additions
  readinessAssessment: {
    type: String,
    default: ''
  },
  scoreBreakdown: {
    technicalFundamentals: { type: Number, default: null },
    problemSolving: { type: Number, default: null },
    communication: { type: Number, default: null },
    behavioral: { type: Number, default: null }
  },
  readinessEstimate: {
    internship: { type: Number, default: null },
    entryLevel: { type: Number, default: null },
    sde1: { type: Number, default: null },
    sde2: { type: Number, default: null },
    reasoning: { type: String, default: '' }
  },
  improvementRoadmap: {
    immediate: [{ type: String }],
    shortTerm: [{ type: String }],
    longTerm: [{ type: String }]
  },
  questionAnalysis: [{
    question: { type: String, required: true },
    candidateAnswer: { type: String, default: '' },
    feedback: { type: String, default: '' },
    idealAnswer: { type: String, default: '' },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    score: { type: Number, default: null }
  }],
  status: {
    type: String,
    enum: ['generating', 'completed', 'failed'],
    default: 'generating'
  }
}, { timestamps: true });

reportSchema.index({ userId: 1 });
reportSchema.index({ interviewId: 1 });

module.exports = mongoose.model('Report', reportSchema);
