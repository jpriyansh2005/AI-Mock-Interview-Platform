/**
 * Interview Memory Engine (Layer 3)
 * Dynamically aggregates candidate evaluation logs to identify strengths, weaknesses,
 * mastery patterns, and behavioral trends during the interview.
 */

/**
 * Update candidate profile memory based on current timeline logs.
 *
 * @param {Object} interview - The mongoose Interview document
 * @returns {Object} Updated memory engine profile structure
 */
const updateInterviewMemory = (interview) => {
  const timeline = interview.timeline || [];
  if (timeline.length === 0) {
    return {
      repeatedWeaknesses: [],
      repeatedStrengths: [],
      topicsMastered: [],
      topicsFailed: [],
      communicationPatterns: [],
      behavioralPatterns: []
    };
  }

  const topicScores = {}; // topic -> { scores: [], questions: [], strengths: [], weaknesses: [] }

  timeline.forEach((item) => {
    const topic = item.topic || item.stage;
    if (!topic) return;

    if (!topicScores[topic]) {
      topicScores[topic] = {
        scores: [],
        questions: [],
        strengths: [],
        weaknesses: []
      };
    }

    const score = item.confidenceScore !== null ? item.confidenceScore : (item.performanceScore || 50);
    topicScores[topic].scores.push(score);
    topicScores[topic].questions.push(item.questionNumber);
    
    if (item.strengths && item.strengths.length > 0) {
      topicScores[topic].strengths.push(...item.strengths);
    }
    if (item.improvements && item.improvements.length > 0) {
      topicScores[topic].weaknesses.push(...item.improvements);
    }
  });

  const repeatedWeaknesses = [];
  const repeatedStrengths = [];
  const topicsMastered = [];
  const topicsFailed = [];
  const communicationPatternsSet = new Set();
  const behavioralPatternsSet = new Set();

  for (const [topic, data] of Object.entries(topicScores)) {
    const avgScore = data.scores.reduce((a, b) => a + b, 0) / data.scores.length;

    if (avgScore >= 78) {
      topicsMastered.push(topic);
    } else if (avgScore < 50) {
      topicsFailed.push(topic);
    }

    const lowCount = data.scores.filter(s => s < 60).length;
    const highCount = data.scores.filter(s => s >= 75).length;

    if (lowCount >= 2) {
      repeatedWeaknesses.push({
        topic,
        questions: data.questions,
        count: lowCount
      });
    }

    if (highCount >= 2) {
      repeatedStrengths.push({
        topic,
        questions: data.questions,
        count: highCount
      });
    }
  }

  // Analyze interviewer notes for communication and behavioral trends
  timeline.forEach((item) => {
    const notes = (item.interviewerNotes || '').toLowerCase();
    if (!notes) return;

    if (notes.includes('articulation') || notes.includes('communication') || notes.includes('explain') || notes.includes('express')) {
      if (notes.includes('clear') || notes.includes('strong') || notes.includes('articulate') || notes.includes('structured')) {
        communicationPatternsSet.add("Articulate and structured verbal explanations.");
      } else if (notes.includes('brief') || notes.includes('concise') || notes.includes('short') || notes.includes('one-line')) {
        communicationPatternsSet.add("Extremely brief or low-effort verbal responses.");
      } else {
        communicationPatternsSet.add("Difficulty explaining engineering tradeoffs or rationale.");
      }
    }

    if (notes.includes('jumped') || notes.includes('assume') || notes.includes('systematic') || notes.includes('diagnos')) {
      if (notes.includes('systematic') || notes.includes('methodical') || notes.includes('orderly')) {
        behavioralPatternsSet.add("Demonstrated methodical, structured troubleshooting and incident resolution.");
      } else {
        behavioralPatternsSet.add("Tendency to jump straight to assumptions/actions without diagnostic log review.");
      }
    }
  });

  return {
    repeatedWeaknesses,
    repeatedStrengths,
    topicsMastered,
    topicsFailed,
    communicationPatterns: Array.from(communicationPatternsSet),
    behavioralPatterns: Array.from(behavioralPatternsSet)
  };
};

module.exports = {
  updateInterviewMemory
};
