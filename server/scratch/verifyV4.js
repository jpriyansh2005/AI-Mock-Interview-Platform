const interviewEngine = require('../services/interviewEngine');
const promptBuilder = require('../services/ai/promptBuilder');
const adaptiveEngine = require('../services/interview/adaptiveEngine');

console.log("Checking V4 integration...");

const testRoles = [
  { role: 'Software Engineer', type: 'technical' },
  { role: 'Senior React Developer', type: 'technical' },
  { role: 'Node.js Backend Developer', type: 'technical' },
  { role: 'Fullstack developer', type: 'technical' },
  { role: 'Data Scientist', type: 'technical' },
  { role: 'Machine Learning Engineer', type: 'technical' },
  { role: 'Site Reliability Engineer', type: 'technical' },
  { role: 'QA Automation Engineer', type: 'technical' },
  { role: 'HR Generalist', type: 'hr' }
];

console.log("\nTesting classifyRole:");
testRoles.forEach(tr => {
  const classified = interviewEngine.classifyRole(tr.role, tr.type);
  console.log(`Role: "${tr.role}" (type: ${tr.type}) -> Classified: "${classified}"`);
});

console.log("\nTesting generateQuestionsQueue (10, 20, 30 min) for all blueprints:");
testRoles.forEach(tr => {
  console.log(`\n--- Blueprint: "${tr.role}" (type: ${tr.type}) ---`);
  [10, 20, 30].forEach(duration => {
    const queue = interviewEngine.generateQuestionsQueue({
      interviewType: tr.type,
      role: tr.role,
      duration: duration
    });
    console.log(`${duration} min total: ${queue.length} Stages:`, queue.map(q => q.stage));
    // Verify that every stage has corresponding questions in bank
    queue.forEach(q => {
      const bank = tr.type === 'technical' ? interviewEngine.TECHNICAL_QUESTION_BANK : interviewEngine.HR_QUESTION_BANK;
      if (!bank[q.stage] && q.stage !== 'technical_concepts') {
        throw new Error(`Fallback question pool missing for stage "${q.stage}" in bank!`);
      }
    });
  });
});

console.log("\nTesting computeNextDifficulty progression for technical roles:");
const mockDiffState = { currentDifficulty: 'easy' };

// Test Questions 1-3 (indexes 0, 1, 2)
for (let i = 0; i < 3; i++) {
  const diff = adaptiveEngine.computeNextDifficulty(mockDiffState, 'exceptional', 'frontend_concepts', true, i);
  console.log(`Q${i+1} Next difficulty (index ${i}):`, diff.nextDifficulty, `Reason: ${diff.reason}`);
}

// Test Questions 4-7 (indexes 3, 4, 5, 6)
for (let i = 3; i < 7; i++) {
  const diff = adaptiveEngine.computeNextDifficulty(mockDiffState, 'exceptional', 'frontend_concepts', true, i);
  console.log(`Q${i+1} Next difficulty (index ${i}):`, diff.nextDifficulty, `Reason: ${diff.reason}`);
}

// Test Questions 8-10 (indexes 7, 8, 9)
for (let i = 7; i < 10; i++) {
  const diff = adaptiveEngine.computeNextDifficulty(mockDiffState, 'good', 'frontend_concepts', true, i);
  console.log(`Q${i+1} Next difficulty (index ${i}) with Good performance:`, diff.nextDifficulty, `Reason: ${diff.reason}`);
}

console.log("\nTesting prompt builder SDE focus guide:");
console.log(promptBuilder.getRoleFocusGuide('SDE'));

console.log("\nTesting prompt builder Frontend focus guide:");
console.log(promptBuilder.getRoleFocusGuide('Frontend Engineer'));

console.log("\nTesting prompt builder Backend focus guide:");
console.log(promptBuilder.getRoleFocusGuide('Backend Developer'));

console.log("\nTesting prompt builder Data Scientist focus guide:");
console.log(promptBuilder.getRoleFocusGuide('Data Scientist'));

console.log("\nAll V4 tests completed successfully!");
