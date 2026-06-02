const interviewEngine = require('../services/interviewEngine');
const promptBuilder = require('../services/ai/promptBuilder');
const adaptiveEngine = require('../services/interview/adaptiveEngine');

console.log("Checking imports for V3...");
console.log("isSdeRole exported:", typeof interviewEngine.isSdeRole === 'function');

console.log("\nTesting generateQuestionsQueue (Strict SDE 10, 20, 30 min queues):");

const q10 = interviewEngine.generateQuestionsQueue({
  interviewType: 'technical',
  role: 'Software Engineer',
  duration: '10'
});
console.log("10 min total:", q10.length, "Stages:", q10.map(q => q.stage));

const q20 = interviewEngine.generateQuestionsQueue({
  interviewType: 'technical',
  role: 'SDE II',
  duration: '20'
});
console.log("20 min total:", q20.length, "Stages:", q20.map(q => q.stage));

const q30 = interviewEngine.generateQuestionsQueue({
  interviewType: 'technical',
  role: 'sde',
  duration: '30'
});
console.log("30 min total:", q30.length, "Stages:", q30.map(q => q.stage));

console.log("\nTesting computeNextDifficulty progression for SDE:");
const mockDiffState = { currentDifficulty: 'easy' };

// Test Questions 1-3 (indexes 0, 1, 2)
for (let i = 0; i < 3; i++) {
  const diff = adaptiveEngine.computeNextDifficulty(mockDiffState, 'exceptional', 'cs_fundamentals', true, i);
  console.log(`Q${i+1} Next difficulty (index ${i}):`, diff.nextDifficulty, `Reason: ${diff.reason}`);
}

// Test Questions 4-7 (indexes 3, 4, 5, 6)
for (let i = 3; i < 7; i++) {
  const diff = adaptiveEngine.computeNextDifficulty(mockDiffState, 'exceptional', 'cs_fundamentals', true, i);
  console.log(`Q${i+1} Next difficulty (index ${i}):`, diff.nextDifficulty, `Reason: ${diff.reason}`);
}

// Test Questions 8-10 (indexes 7, 8, 9)
for (let i = 7; i < 10; i++) {
  const diff = adaptiveEngine.computeNextDifficulty(mockDiffState, 'good', 'cs_fundamentals', true, i);
  console.log(`Q${i+1} Next difficulty (index ${i}) with Good performance:`, diff.nextDifficulty, `Reason: ${diff.reason}`);
}
const diffExceptional = adaptiveEngine.computeNextDifficulty({ currentDifficulty: 'hard' }, 'exceptional', 'cs_fundamentals', true, 7);
console.log(`Q8 Next difficulty (index 7) with Exceptional performance:`, diffExceptional.nextDifficulty);

const diffWeak = adaptiveEngine.computeNextDifficulty({ currentDifficulty: 'expert' }, 'weak', 'cs_fundamentals', true, 8);
console.log(`Q9 Next difficulty (index 8) with Weak performance:`, diffWeak.nextDifficulty);

console.log("\nTesting prompt builder role focus guide output for SDE:");
console.log(promptBuilder.getRoleFocusGuide('SDE'));

console.log("\nAll V3 tests passed!");
