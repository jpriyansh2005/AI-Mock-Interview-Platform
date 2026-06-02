/**
 * Hiring Signal Engine — Module 20
 *
 * Implements an Interviewer Reasoning System that tracks a Candidate Competency Profile
 * and a Hiring Signal Profile throughout the interview. Dynamically adjusts question
 * routing to fill evidence gaps and verify weaknesses.
 */

const CORE_COMPETENCIES = [
  'Technical Knowledge',
  'Problem Solving',
  'Debugging',
  'System Thinking',
  'Tradeoff Analysis',
  'Decision Making',
  'Communication',
  'Project Ownership'
];

/**
 * Initializes the hiring signal profile for a new interview.
 *
 * @param {string} role - The candidate's role (e.g., Software Engineer)
 * @param {Object} resumeData - Parsed resume and intelligence context
 * @returns {Object} Initialized hiringSignalProfile object
 */
const initializeHiringProfile = (role, resumeData) => {
  const profile = {
    competencies: {},
    strongAreas: [],
    weakAreas: [],
    unknownAreas: [],
    hireConfidence: 50, // Starts at 50 (Borderline)
    concerns: [],
    positiveSignals: [],
    interviewerNotes: []
  };

  // Initialize all core competencies
  CORE_COMPETENCIES.forEach(comp => {
    profile.competencies[comp] = {
      confidence: 50,
      evidenceCount: 0,
      status: 'Needs More Evidence'
    };
  });

  // Extract initial unknown areas from resume data
  if (resumeData && resumeData.parsedData) {
    const skills = resumeData.parsedData.skills || [];
    const tech = resumeData.parsedData.technologies || [];
    const allSkills = [...new Set([...skills, ...tech])].slice(0, 5); // Take top 5 to track
    profile.unknownAreas = allSkills;
  } else {
    // Default unknowns for generic role
    profile.unknownAreas = ['Core Language', 'Databases', 'Architecture', 'Deployment'];
  }

  return profile;
};

/**
 * Updates the hiring signal profile based on LLM output and heuristic evaluation.
 *
 * @param {Object} interview - The interview document
 * @param {Object} groqResult - The JSON output from Groq containing hiringSignalUpdate
 * @param {Object} evaluation - The answer performance evaluation
 */
const updateHiringSignal = (interview, groqResult, evaluation) => {
  if (!interview.hiringSignalProfile) {
    interview.hiringSignalProfile = initializeHiringProfile(interview.role, null);
  }

  const profile = interview.hiringSignalProfile;

  // Process LLM hiringSignalUpdate
  if (groqResult.hiringSignalUpdate) {
    const update = groqResult.hiringSignalUpdate;

    // 1. Process Competency Updates
    if (update.competencyUpdates) {
      Object.keys(update.competencyUpdates).forEach(comp => {
        if (profile.competencies[comp]) {
          const adjustmentStr = update.competencyUpdates[comp];
          const adjustment = parseInt(adjustmentStr, 10);
          
          if (!isNaN(adjustment)) {
            let currentConf = profile.competencies[comp].confidence;
            currentConf += adjustment;
            // Clamp between 0 and 100
            currentConf = Math.max(0, Math.min(100, currentConf));
            profile.competencies[comp].confidence = currentConf;
            profile.competencies[comp].evidenceCount += 1;

            // Update status based on confidence and evidence
            if (profile.competencies[comp].evidenceCount >= 2) {
              if (currentConf >= 75) profile.competencies[comp].status = 'Strong';
              else if (currentConf <= 35) profile.competencies[comp].status = 'Weak';
              else profile.competencies[comp].status = 'Borderline';
            }
          }
        }
      });
    }

    // 2. Adjust global hireConfidence
    if (update.hireConfidenceAdjustment) {
      const globalAdj = parseInt(update.hireConfidenceAdjustment, 10);
      if (!isNaN(globalAdj)) {
        profile.hireConfidence += globalAdj;
        profile.hireConfidence = Math.max(0, Math.min(100, profile.hireConfidence));
      }
    }

    // 3. Process new strong/weak areas
    if (update.newStrongArea && update.newStrongArea !== 'None') {
      const area = update.newStrongArea;
      if (!profile.strongAreas.includes(area)) {
        profile.strongAreas.push(area);
        profile.positiveSignals.push(`Demonstrated strength in ${area}.`);
      }
      // Remove from unknown/weak if it was there
      profile.unknownAreas = profile.unknownAreas.filter(a => a !== area);
      profile.weakAreas = profile.weakAreas.filter(a => a !== area);
    }

    if (update.newWeakArea && update.newWeakArea !== 'None') {
      const area = update.newWeakArea;
      if (!profile.weakAreas.includes(area)) {
        profile.weakAreas.push(area);
        profile.concerns.push(`Struggled with ${area}.`);
      }
      // Remove from unknown/strong if it was there
      profile.unknownAreas = profile.unknownAreas.filter(a => a !== area);
      profile.strongAreas = profile.strongAreas.filter(a => a !== area);
    }

    // 4. Record hidden interviewer note
    if (update.interviewerNote && update.interviewerNote !== 'None') {
      profile.interviewerNotes.push(update.interviewerNote);
    }
  }

  // Fallback: Also adjust hireConfidence slightly based on purely heuristic evaluation score (Layer 2)
  if (evaluation && evaluation.performanceScore) {
    if (evaluation.performanceScore >= 80) {
      profile.hireConfidence += 2;
    } else if (evaluation.performanceScore <= 35) {
      profile.hireConfidence -= 2;
    }
    profile.hireConfidence = Math.max(0, Math.min(100, profile.hireConfidence));
  }
};

/**
 * Builds the Hiring Signal Instruction block for the prompt.
 *
 * @param {Object} profile - The hiring signal profile
 * @returns {string} instruction block
 */
const buildHiringSignalInstruction = (profile) => {
  if (!profile) return '';

  let confCategory = 'Borderline';
  if (profile.hireConfidence >= 80) confCategory = 'Strong Hire';
  else if (profile.hireConfidence >= 60) confCategory = 'Hire';
  else if (profile.hireConfidence <= 20) confCategory = 'No Hire';
  else if (profile.hireConfidence <= 40) confCategory = 'Weak Candidate';

  const strongList = profile.strongAreas.slice(-3).join(', ') || 'None established';
  const weakList = profile.weakAreas.slice(-3).join(', ') || 'None established';
  const unknownList = profile.unknownAreas.slice(0, 3).join(', ') || 'Various';

  let strategyInstruction = '';
  if (confCategory === 'No Hire' || confCategory === 'Weak Candidate') {
    strategyInstruction = `Strategy: Your confidence is very low. Verify their weak areas (${weakList}) to ensure your No Hire signal is accurate. Do NOT assume competence.`;
  } else if (confCategory === 'Strong Hire' || confCategory === 'Hire') {
    strategyInstruction = `Strategy: Your confidence is high. Push harder on unknown areas (${unknownList}) or escalate difficulty to find the limits of their knowledge. Stop asking basic questions about their strong areas (${strongList}).`;
  } else {
    strategyInstruction = `Strategy: Your confidence is borderline. Focus strictly on Decision Making and Scenario questions to gather definitive evidence. Try to investigate their unknown areas (${unknownList}).`;
  }

  return `
[INTERVIEWER REASONING SYSTEM - HIRING SIGNAL ENGINE]
Current Hire Confidence: ${profile.hireConfidence}/100 (${confCategory})

Candidate Profile:
- Strong Areas (PROVEN - DO NOT RETEST UNLESS ESCALATING): ${strongList}
- Weak Areas (NEEDS VERIFICATION): ${weakList}
- Unknown Areas (NEEDS EXPLORATION): ${unknownList}

${strategyInstruction}

INTERVIEWER THINKING LOOP:
After reading the candidate's last answer, you must mentally ask yourself:
1. What did I learn about this candidate?
2. Am I more confident or less confident in hiring them?
3. What evidence is missing?
4. What should I test next?

Based on this logic, populate the "hiringSignalUpdate" JSON block exactly as specified to update the candidate profile, and then select the next question to target the Evidence Gap.
`.trim();
};

module.exports = {
  initializeHiringProfile,
  updateHiringSignal,
  buildHiringSignalInstruction,
  CORE_COMPETENCIES
};
