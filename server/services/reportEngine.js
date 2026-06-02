const mongoose = require('mongoose');
const Interview = require('../models/Interview');
const Report = require('../models/Report');

/**
 * Fallback Mock Report Generator (Layer 4 fallback)
 * Evaluates candidate performance based on actual timeline evaluation data collected turn-by-turn.
 */
const generateMockReport = (interview) => {
  const isTechnical = interview.interviewType === 'technical';
  const role = interview.role || 'Software Engineer';
  const timeline = interview.timeline || [];

  const strengthsSet = new Set();
  const weaknessesSet = new Set();
  const missingConceptsList = [];
  let totalScore = 0;
  let count = 0;

  // Track subscores for breakdown
  let techSum = 0, techCount = 0;
  let probSum = 0, probCount = 0;
  let commSum = 0, commCount = 0;
  let behSum = 0, behCount = 0;

  timeline.forEach((item) => {
    const score = item.confidenceScore || item.performanceScore || 60;
    totalScore += score;
    count++;

    if (item.evaluationScores) {
      if (item.evaluationScores.accuracy !== null) {
        techSum += item.evaluationScores.accuracy;
        techCount++;
      }
      if (item.evaluationScores.problemSolving !== null) {
        probSum += item.evaluationScores.problemSolving;
        probCount++;
      }
      if (item.evaluationScores.communication !== null) {
        commSum += item.evaluationScores.communication;
        commCount++;
      }
      if (item.evaluationScores.reasoning !== null) {
        behSum += item.evaluationScores.reasoning;
        behCount++;
      }
    }

    if (item.strengths && item.strengths.length > 0) {
      item.strengths.forEach(s => strengthsSet.add(`${s} (evidence: Q${item.questionNumber})`));
    }
    if (item.improvements && item.improvements.length > 0) {
      item.improvements.forEach(w => weaknessesSet.add(`${w} (evidence: Q${item.questionNumber})`));
    }
    if (item.missingConcepts && item.missingConcepts.length > 0) {
      missingConceptsList.push(`${item.topic || item.stage}: ${item.missingConcepts.join(', ')}`);
    }
  });

  const avgPerformanceScore = interview.adaptiveStats?.avgPerformanceScore;
  const hiringConfidence = interview.hiringSignalProfile?.hireConfidence;

  // Combine signals for mock fallback score
  const baseScore = avgPerformanceScore || (count > 0 ? Math.round(totalScore / count) : 82);
  const overallScore = hiringConfidence ? Math.round((baseScore + hiringConfidence) / 2) : Math.min(100, baseScore + 5);
  
  const technicalFundamentals = techCount > 0 ? Math.round(techSum / techCount) : Math.round(overallScore * 0.95);
  const problemSolving = probCount > 0 ? Math.round(probSum / probCount) : Math.round(overallScore * 0.9);
  const communication = commCount > 0 ? Math.round(commSum / commCount) : Math.round(overallScore * 1.05);
  const behavioral = behCount > 0 ? Math.round(behSum / behCount) : Math.round(overallScore * 0.85);

  const strengths = Array.from(strengthsSet).slice(0, 3);
  const weaknesses = Array.from(weaknessesSet).slice(0, 3);

  if (strengths.length === 0) {
    strengths.push(`Completed all requested interview segments (evidence: Q1-${count}).`);
  }
  if (weaknesses.length === 0) {
    weaknesses.push(`Could extend technical depth on advanced questions (evidence: Q${count}).`);
  }

  // Calculate level readiness estimates
  const readinessEstimate = {
    internship: Math.min(100, Math.max(0, overallScore + 15)),
    entryLevel: Math.min(100, Math.max(0, overallScore + 5)),
    sde1: Math.min(100, Math.max(0, overallScore - 15)),
    sde2: Math.min(100, Math.max(0, overallScore - 40)),
    reasoning: `Based on an overall score of ${overallScore}%, the candidate shows strong baseline communication (${communication}%) suitable for internships and entry-level roles, but needs to expand tradeoff awareness and system design depth (${problemSolving}%) to meet SDE-1/SDE-2 standards.`
  };

  // Learning roadmap generated directly from weaknesses
  const immediateRoadmap = [];
  const shortTermRoadmap = [];
  const longTermRoadmap = [];

  weaknesses.forEach((w, idx) => {
    const cleanW = w.split(' (evidence')[0];
    if (idx === 0) {
      immediateRoadmap.push(`Deeply review and practice topics related to: ${cleanW}`);
    } else if (idx === 1) {
      shortTermRoadmap.push(`Implement practice projects focusing on resolving: ${cleanW}`);
    } else {
      longTermRoadmap.push(`Focus on long-term architectural mastery regarding: ${cleanW}`);
    }
  });

  if (immediateRoadmap.length === 0) immediateRoadmap.push("Review database indexing and query execution plans.");
  if (shortTermRoadmap.length === 0) shortTermRoadmap.push("Design a scaling architecture for 1M+ active users.");
  if (longTermRoadmap.length === 0) longTermRoadmap.push("Practice system design tradeoff analysis.");

  // Predefined ideal answers (highly question-specific recommended answers)
  const getPredefinedIdealAnswer = (questionText, difficulty) => {
    const q = questionText.toLowerCase();
    if (q.includes('tell me about yourself') || q.includes('introduce')) {
      return "Hello, I am a software engineer with experience building web applications. In my studies and projects, I've focused on full-stack development, using technologies like React, Node.js, and MongoDB. I recently completed a project involving real-time data sync using WebSockets, where I managed network latency and connection pooling. My career goal is to work on scalable product systems where I can contribute clean code and learn from senior team members.";
    }
    if (q.includes('jwt') || q.includes('json web token')) {
      return "JWT authentication works by issuing a signed token from the server to the client after a successful login. The token contains a header, a payload (with user claims), and a cryptographic signature to verify authenticity. The client stores this token and sends it in the Authorization header for subsequent requests, enabling stateless session management.";
    }
    if (q.includes('outage') || q.includes('debug') || q.includes('production')) {
      return "To debug a production outage, I follow a systematic response protocol. First, I check high-level system metrics and active alerts on tools like Datadog or CloudWatch to identify the affected service. Second, I look at our logging system (e.g. ELK or Kibana) to search for spike exceptions or 5xx status codes. If the issue was caused by a recent deployment, I immediately trigger a rollback to the last stable version. Finally, once service is restored, I perform a thorough root cause investigation and establish monitoring guardrails to prevent it from happening again.";
    }
    if (q.includes('database') || q.includes('index') || q.includes('sql') || q.includes('b-tree')) {
      return "Database indexing optimizes lookups by building a search tree (typically a B-Tree or B+ Tree) over the indexed columns, reducing table scans to logarithmic time. However, indexing introduces write overhead because every INSERT or UPDATE requires updating the search tree. When design decisions arise, I utilize composite indexes for queries with multiple filter keys, making sure to order fields by cardinality, and I analyze execution plans using EXPLAIN to avoid redundant scans.";
    }
    return `A strong response to this ${difficulty || 'medium'} question covers: 1. Core concept definition. 2. Practical implementation steps. 3. System scaling tradeoffs. For example, if designing this system, I would balance read vs write performance, leverage caching appropriately, and ensure clear separation of concerns in code structure.`;
  };

  const questionAnalysis = timeline.map((item, idx) => {
    const qText = item.questionText.toLowerCase();
    let feedback = '';

    if (qText.includes('jwt') || qText.includes('json web token')) {
      feedback = `WHAT YOU DID WELL
- You correctly identified that JWT is used for login and user sessions.

WHAT WAS MISSING
- Explanation of the three parts of a JWT (Header, Payload, Signature).
- Discussion on where to store the token (HttpOnly cookies vs LocalStorage) and the security implications (XSS/CSRF).
- Token verification and stateless nature.

INTERVIEWER EXPECTATION
- Candidates should explain the structured format of a JWT and discuss security best practices around token transmission and storage.`;
    } else if (qText.includes('outage') || qText.includes('debug') || qText.includes('production')) {
      feedback = `WHAT YOU DID WELL
- You suggested attempting immediate server remediation to restore service.

WHAT WAS MISSING
- No log analysis or metrics inspection.
- No rollback considerations.
- Did not mention incident response communication or alerts.

INTERVIEWER EXPECTATION
- Interviewers expect a systematic diagnostics flow: checking alerts, inspecting logs, rollbacks first, then root cause post-mortem.`;
    } else {
      feedback = `WHAT YOU DID WELL
- Provided a direct explanation answering ${item.questionText}.
- Tone was clear and professional.

WHAT WAS MISSING
- Lacked technical depth or trade-offs discussion.
- Did not cover production-grade edge cases or failure models.

INTERVIEWER EXPECTATION
- Elite tech companies look for deep implementation rationale, clear metrics, and tradeoff awareness.`;
    }

    return {
      question: item.questionText,
      candidateAnswer: item.candidateAnswer || '',
      feedback,
      idealAnswer: getPredefinedIdealAnswer(item.questionText, item.difficulty),
      strengths: item.strengths || ["Relevance"],
      improvements: item.improvements || ["Add technical tradeoffs"],
      score: item.confidenceScore || item.performanceScore || (75 + (idx % 3) * 5)
    };
  });

  const stats = interview.adaptiveStats || {};
  const followUpState = interview.followUpState || {};
  const peak = stats.peakDifficulty || 'medium';
  const avgScore = stats.avgPerformanceScore || 75;
  const strongStr = stats.strongTopics?.length > 0 ? stats.strongTopics.join(', ') : 'their core topics';
  const weakStr = stats.weakTopics?.length > 0 ? stats.weakTopics.join(', ') : 'more complex design scenarios';
  const topicsExplored = followUpState.topicHistory?.length > 0 ? followUpState.topicHistory.join(', ') : 'core topics';
  const followUpCount = followUpState.followUpHistory?.length || 0;

  return {
    overallScore,
    communicationScore: communication,
    technicalScore: isTechnical ? technicalFundamentals : null,
    confidenceScore: overallScore,
    scoreBreakdown: {
      technicalFundamentals,
      problemSolving,
      communication,
      behavioral
    },
    readinessEstimate,
    strengths,
    weaknesses,
    recommendations: [
      "Use the STAR method for behavioral questions.",
      "Review write overhead tradeoffs when designing indexing strategies."
    ],
    improvementPlan: [
      {
        step: "Complete system design and architecture fundamentals.",
        timeline: "Next 2 weeks",
        resources: ["System Design Guides", "Platform Practice Problems"]
      }
    ],
    feedback: `The candidate completed the ${interview.interviewType} mock interview for the ${role} position. Throughout the adaptive session, they reached a peak difficulty of "${peak}". We explored topics such as ${topicsExplored} with ${followUpCount} total follow-up question(s). Strong mastery was demonstrated in topics like: ${strongStr}. Areas of struggle or needing review include: ${weakStr}.`,
    readinessAssessment: `The candidate is moderately prepared for entry-level roles, but needs to work on implementation detail and systematic debugging logic.`,
    improvementRoadmap: {
      immediate: immediateRoadmap,
      shortTerm: shortTermRoadmap,
      longTerm: longTermRoadmap
    },
    questionAnalysis
  };
};

/**
 * Main Report Generator Pipeline (Layer 4)
 * Generates an evidence-based performance review using the Gemini API.
 */
const generateReport = async (interviewId) => {
  console.log(`[reportEngine] Starting report generation for interview ID: ${interviewId}`);
  
  let report = null;
  try {
    const interview = await Interview.findById(interviewId);
    if (!interview) {
      throw new Error('Interview session not found.');
    }

    // 1. Create or Find Report in 'generating' state
    report = await Report.findOne({ interviewId: interview._id });
    if (!report) {
      report = await Report.create({
        interviewId: interview._id,
        userId: interview.userId,
        status: 'generating'
      });
    } else {
      report.status = 'generating';
      report.overallScore = null;
      report.communicationScore = null;
      report.technicalScore = null;
      report.confidenceScore = null;
      report.strengths = [];
      report.weaknesses = [];
      report.recommendations = [];
      report.improvementPlan = [];
      report.feedback = '';
      report.readinessAssessment = '';
      report.scoreBreakdown = {};
      report.readinessEstimate = {};
      report.questionAnalysis = [];
      await report.save();
    }

    interview.reportId = report._id;
    await interview.save();

    if (!interview.timeline || interview.timeline.length === 0) {
      console.warn('[reportEngine] Empty timeline. Generating default empty report.');
      report.status = 'completed';
      report.overallScore = 0;
      report.feedback = 'No responses were recorded for this interview session.';
      await report.save();
      return report;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    let reportData;

    const stats = interview.adaptiveStats || {};
    const followUpState = interview.followUpState || {};
    const memoryProfile = interview.memoryEngineProfile || {};

    const difficultyContextText = `
Adaptive Difficulty Statistics:
- Starting Difficulty: ${stats.startDifficulty || 'N/A'}
- Peak Difficulty Reached: ${stats.peakDifficulty || 'N/A'}
- Average Performance Score: ${stats.avgPerformanceScore || 0}/100
- Total Difficulty Increases: ${stats.totalDifficultyIncreases || 0}
- Total Difficulty Decreases: ${stats.totalDifficultyDecreases || 0}
`;

    const memoryProfileText = `
Candidate Memory Profile (Layer 3 Context):
- Mastered Topics: ${JSON.stringify(memoryProfile.topicsMastered || [])}
- Failed/Struggling Topics: ${JSON.stringify(memoryProfile.topicsFailed || [])}
- Repeated Weakness Patterns: ${JSON.stringify(memoryProfile.repeatedWeaknesses || [])}
- Repeated Strength Patterns: ${JSON.stringify(memoryProfile.repeatedStrengths || [])}
- Observed Communication Patterns: ${JSON.stringify(memoryProfile.communicationPatterns || [])}
- Observed Behavioral Patterns: ${JSON.stringify(memoryProfile.behavioralPatterns || [])}
`;

    const hiringProfile = interview.hiringSignalProfile || {};
    const hiringProfileText = `
Hiring Signal Profile (Interviewer's Final Assessment):
- Final Hire Confidence: ${hiringProfile.hireConfidence || 50}/100
- Proven Strong Areas: ${JSON.stringify(hiringProfile.strongAreas || [])}
- Verified Weak Areas: ${JSON.stringify(hiringProfile.weakAreas || [])}
- Interviewer Hidden Notes: ${JSON.stringify(hiringProfile.interviewerNotes || [])}
- Candidate Competencies Profile: ${JSON.stringify(hiringProfile.competencies || {})}
`;

    // Map timeline evaluations into detailed text for Gemini
    const timelineDataText = interview.timeline.map((item, idx) => `
Question #${idx + 1} (${item.stage}) [Difficulty: ${item.difficulty}, Topic: ${item.topic}]:
- Q: ${item.questionText}
- A: ${item.candidateAnswer || '[No response]'}
- Turn evaluation:
  * Score: ${item.confidenceScore}/100
  * Strengths: ${JSON.stringify(item.strengths || [])}
  * Weaknesses: ${JSON.stringify(item.improvements || [])}
  * Missing Concepts: ${JSON.stringify(item.missingConcepts || [])}
  * Notes: ${item.interviewerNotes || ''}
  * Criteria Scores: ${JSON.stringify(item.evaluationScores || {})}
`).join('\n');

    if (!apiKey || apiKey.trim() === '') {
      console.warn('[reportEngine] GEMINI_API_KEY is not configured. Falling back to mock generator.');
      reportData = generateMockReport(interview);
    } else {
      try {
        const promptText = `
You are a senior mock interview evaluator for an AI Mock Interview Platform. You act with the elite rigor of a senior engineering manager conducting interviews at tech companies like Google, Amazon, Meta, and Stripe.
Analyze the following completed interview session and generate a highly detailed, professional, and evidence-based JSON report.

Interview Details:
- Role: ${interview.role || 'Software Engineer'}
- Interview Type: ${interview.interviewType}
- Duration: ${interview.duration} minutes
${difficultyContextText}
${memoryProfileText}
${hiringProfileText}

Timeline & Turn Evaluations (Layer 2 Context):
${timelineDataText}

REPORT ACCURACY RULE (MANDATORY):
Before generating any general feedback statement, strength, or weakness, you must ask yourself: "Can I point to a specific answer or question number that proves this statement?" If there is no specific evidence, DO NOT include that feedback. Every strength and weakness MUST explicitly cite the question numbers supporting it (e.g. "proved in Question 3 and 7").

AI RECOMMENDED ANSWER REDESIGN:
The "idealAnswer" field for each question analysis item must contain the actual, industry-quality response a strong candidate would state.
- Directly answer the actual question itself. (e.g., if the question is "Tell me about yourself", recommended answer should cover introduction, experience, and goals. If it is "Describe your project", it should cover problem, architecture, challenges, results, and learnings).
- Do NOT write advice, meta-instructions, templates, or lists of what they "should discuss".
- Write it in the first person as a candidate speaking to the interviewer.
- If two different questions produce similar answers, the answer generation has failed.

Your response MUST be a valid JSON object matching the following structure:
{
  "overallScore": number (0-100),
  "communicationScore": number (0-100),
  "technicalScore": number (0-100, or null if HR interview),
  "confidenceScore": number (0-100),
  "scoreBreakdown": {
    "technicalFundamentals": number (0-100),
    "problemSolving": number (0-100),
    "communication": number (0-100),
    "behavioral": number (0-100)
  },
  "readinessEstimate": {
    "internship": number (0-100),
    "entryLevel": number (0-100),
    "sde1": number (0-100),
    "sde2": number (0-100),
    "reasoning": "Detailed level calibration reasoning citing strengths and weaknesses"
  },
  "feedback": "Overall performance summary string...",
  "strengths": ["strength citing specific question evidence (e.g., 'Coped well with write overhead considerations in Question 4')"],
  "weaknesses": ["weakness citing specific question evidence (e.g., 'Failed to provide log diagnostics in Question 6')"],
  "recommendations": ["actionable advice 1", "actionable advice 2"],
  "improvementPlan": [
    {
      "step": "step title",
      "timeline": "timeline string",
      "resources": ["resource 1", "resource 2"]
    }
  ],
  "readinessAssessment": "A realistic assessment of the candidate's interview readiness. Balance praise and constructive advice.",
  "improvementRoadmap": {
    "immediate": ["Immediate improvement 1 based on weaknesses", "Immediate improvement 2"],
    "shortTerm": ["Short-term goal 1", "Short-term goal 2"],
    "longTerm": ["Long-term growth area 1", "Long-term growth area 2"]
  },
  "questionAnalysis": [
    {
      "question": "exact question text matching target question",
      "candidateAnswer": "exact candidate answer text",
      "feedback": "WHAT YOU DID WELL\\n- [Strengths]\\n\\nWHAT WAS MISSING\\n- [Missing concepts]\\n\\nINTERVIEWER EXPECTATION\\n- [Expectations]",
      "idealAnswer": "the actual, full, professional candidate-style response itself, with no placeholders, advice, or meta-instructions",
      "strengths": ["question-level strength 1"],
      "improvements": ["question-level improvement suggestion 1"],
      "score": number (0-100)
    }
  ]
}

Only return the JSON block, do not include any other markdown wrap except valid json.
`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: { responseMimeType: "application/json" }
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Gemini API returned status ${response.status}: ${errText}`);
        }

        const resJson = await response.json();
        const rawText = resJson.candidates?.[0]?.content?.parts?.[0]?.text || '';
        reportData = JSON.parse(rawText.replace(/```json/g, '').replace(/```/g, '').trim());
      } catch (apiErr) {
        console.error('[reportEngine] Gemini API call failed. Falling back to mock generator.', apiErr);
        reportData = generateMockReport(interview);
      }
    }

    // 3. Save Report Document Fields
    report.overallScore = reportData.overallScore ?? 70;
    report.communicationScore = reportData.communicationScore ?? 70;
    report.technicalScore = reportData.technicalScore ?? (interview.interviewType === 'technical' ? 70 : null);
    report.confidenceScore = reportData.confidenceScore ?? 70;
    report.strengths = Array.isArray(reportData.strengths) ? reportData.strengths : [];
    report.weaknesses = Array.isArray(reportData.weaknesses) ? reportData.weaknesses : [];
    report.recommendations = Array.isArray(reportData.recommendations) ? reportData.recommendations : [];
    report.improvementPlan = Array.isArray(reportData.improvementPlan) ? reportData.improvementPlan : [];
    report.feedback = reportData.feedback || '';
    report.readinessAssessment = reportData.readinessAssessment || '';
    
    // Save new structured Layer 4 fields
    report.scoreBreakdown = {
      technicalFundamentals: reportData.scoreBreakdown?.technicalFundamentals ?? 70,
      problemSolving: reportData.scoreBreakdown?.problemSolving ?? 70,
      communication: reportData.scoreBreakdown?.communication ?? 70,
      behavioral: reportData.scoreBreakdown?.behavioral ?? 70
    };
    report.readinessEstimate = {
      internship: reportData.readinessEstimate?.internship ?? 70,
      entryLevel: reportData.readinessEstimate?.entryLevel ?? 70,
      sde1: reportData.readinessEstimate?.sde1 ?? 70,
      sde2: reportData.readinessEstimate?.sde2 ?? 70,
      reasoning: reportData.readinessEstimate?.reasoning || ''
    };

    report.improvementRoadmap = {
      immediate: Array.isArray(reportData.improvementRoadmap?.immediate) ? reportData.improvementRoadmap.immediate : [],
      shortTerm: Array.isArray(reportData.improvementRoadmap?.shortTerm) ? reportData.improvementRoadmap.shortTerm : [],
      longTerm: Array.isArray(reportData.improvementRoadmap?.longTerm) ? reportData.improvementRoadmap.longTerm : []
    };

    const qaData = reportData.questionAnalysis || [];
    const processedQuestionAnalysis = [];

    // Update Interview Timeline details and construct Question Analysis
    interview.timeline.forEach((dbTimelineItem) => {
      const evalItem = qaData.find(q => (q.question || q.questionText) === dbTimelineItem.questionText);
      
      let itemFeedback = '';
      let itemIdealAnswer = '';
      let itemStrengths = [];
      let itemImprovements = [];
      let itemScore = 70;

      if (evalItem) {
        itemFeedback = evalItem.feedback || '';
        itemIdealAnswer = evalItem.idealAnswer || '';
        itemStrengths = Array.isArray(evalItem.strengths) ? evalItem.strengths : [];
        itemImprovements = Array.isArray(evalItem.improvements) ? evalItem.improvements : [];
        itemScore = evalItem.score ?? evalItem.confidenceScore ?? 70;
      } else {
        itemFeedback = `WHAT YOU DID WELL\n- Stated a direct baseline response.\n\nWHAT WAS MISSING\n- Deep architectural tradeoffs.\n\nINTERVIEWER EXPECTATION\n- Detailed tradeoff and scenario analysis.`;
        itemIdealAnswer = `A strong response covers: 1. Key definitions. 2. Scaling rationale. 3. Practical diagnostics.`;
        itemStrengths = ["Direct answer"];
        itemImprovements = ["Add tradeoffs"];
        itemScore = dbTimelineItem.confidenceScore || 70;
      }

      dbTimelineItem.aiSuggestion = itemFeedback;
      dbTimelineItem.idealAnswer = itemIdealAnswer;
      dbTimelineItem.strengths = itemStrengths;
      dbTimelineItem.improvements = itemImprovements;
      dbTimelineItem.confidenceScore = itemScore;

      processedQuestionAnalysis.push({
        question: dbTimelineItem.questionText,
        candidateAnswer: dbTimelineItem.candidateAnswer || '',
        feedback: itemFeedback,
        idealAnswer: itemIdealAnswer,
        strengths: itemStrengths,
        improvements: itemImprovements,
        score: itemScore
      });
    });

    report.questionAnalysis = processedQuestionAnalysis;
    report.status = 'completed';
    await report.save();

    // 4. Update overall score on Interview
    interview.overallScore = report.overallScore;
    await interview.save();

    console.log(`[reportEngine] Report successfully generated and persisted. Report ID: ${report._id}`);
    return report;
  } catch (err) {
    console.error('[reportEngine] Failure in report generation lifecycle:', err);
    if (report) {
      try {
        report.status = 'failed';
        await report.save();
      } catch (saveErr) {
        console.error('[reportEngine] Failed to save report failed status:', saveErr);
      }
    }
    return null;
  }
};

module.exports = {
  generateReport
};
