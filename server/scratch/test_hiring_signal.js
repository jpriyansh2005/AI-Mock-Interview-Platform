const { initializeHiringProfile, updateHiringSignal, buildHiringSignalInstruction } = require('../services/interview/hiringSignalEngine');

console.log('--- TEST 1: Initialization ---');
const profile = initializeHiringProfile('Software Engineer', null);
console.log('Initial Profile:', profile.hireConfidence, profile.unknownAreas);

const interview = {
  role: 'Software Engineer',
  hiringSignalProfile: profile
};

console.log('\n--- TEST 2: Strong Candidate Response ---');
const strongResult = {
  hiringSignalUpdate: {
    competencyUpdates: {
      'Problem Solving': '+15',
      'System Thinking': '+10'
    },
    hireConfidenceAdjustment: '+15',
    newStrongArea: 'React',
    newWeakArea: 'None',
    interviewerNote: 'Candidate demonstrated deep understanding of React reconciliation.'
  }
};
updateHiringSignal(interview, strongResult, { performanceScore: 85 });
console.log('Profile after Strong Response:');
console.log('Confidence:', interview.hiringSignalProfile.hireConfidence);
console.log('Strong Areas:', interview.hiringSignalProfile.strongAreas);
console.log('Problem Solving:', interview.hiringSignalProfile.competencies['Problem Solving']);
console.log('Interviewer Notes:', interview.hiringSignalProfile.interviewerNotes);

console.log('\n--- TEST 3: Instruction Builder (High Confidence) ---');
console.log(buildHiringSignalInstruction(interview.hiringSignalProfile));

console.log('\n--- TEST 4: Weak Candidate Response ---');
const weakResult = {
  hiringSignalUpdate: {
    competencyUpdates: {
      'Debugging': '-20',
      'Technical Knowledge': '-15'
    },
    hireConfidenceAdjustment: '-20',
    newStrongArea: 'None',
    newWeakArea: 'SQL Indexing',
    interviewerNote: 'Candidate did not know how to optimize slow queries.'
  }
};
updateHiringSignal(interview, weakResult, { performanceScore: 30 });
// Add a second hit to push evidence count >= 2
updateHiringSignal(interview, weakResult, { performanceScore: 30 });

console.log('Profile after Weak Responses:');
console.log('Confidence:', interview.hiringSignalProfile.hireConfidence);
console.log('Weak Areas:', interview.hiringSignalProfile.weakAreas);
console.log('Debugging:', interview.hiringSignalProfile.competencies['Debugging']);

console.log('\n--- TEST 5: Instruction Builder (Borderline/Weak Confidence) ---');
console.log(buildHiringSignalInstruction(interview.hiringSignalProfile));
