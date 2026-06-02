const interviewEngine = require('../services/interviewEngine');
const promptBuilder = require('../services/ai/promptBuilder');
const adaptiveEngine = require('../services/interview/adaptiveEngine');

console.log("Checking V5 (Role Catalog Refinement) Integration...");

const testRoles = [
  // 1. Software Engineering
  { role: 'Software Engineer (SDE)', type: 'technical', expectedClassified: 'sde' },
  { role: 'Frontend Developer', type: 'technical', expectedClassified: 'frontend' },
  { role: 'Backend Developer', type: 'technical', expectedClassified: 'backend' },
  { role: 'Full Stack Developer', type: 'technical', expectedClassified: 'fullstack' },
  // 2. Data & AI
  { role: 'Data Analyst', type: 'technical', expectedClassified: 'data_analyst' },
  { role: 'Data Scientist', type: 'technical', expectedClassified: 'data_science' },
  { role: 'Machine Learning Engineer', type: 'technical', expectedClassified: 'mle' },
  // 3. Cloud & DevOps
  { role: 'DevOps Engineer', type: 'technical', expectedClassified: 'devops' },
  // 4. Testing
  { role: 'QA Engineer / SDET', type: 'technical', expectedClassified: 'qa' },
  // 5. Cybersecurity
  { role: 'Security Engineer', type: 'technical', expectedClassified: 'security' },
  // 6. Internship Tracks
  { role: 'Software Engineering Intern', type: 'technical', expectedClassified: 'sde' },
  { role: 'Frontend Intern', type: 'technical', expectedClassified: 'frontend' },
  { role: 'Backend Intern', type: 'technical', expectedClassified: 'backend' },
  { role: 'Full Stack Intern', type: 'technical', expectedClassified: 'fullstack' },
  { role: 'Data Science Intern', type: 'technical', expectedClassified: 'data_science' },
  { role: 'Machine Learning Intern', type: 'technical', expectedClassified: 'mle' },
  // 7. HR Behavioral
  { role: 'HR Generalist', type: 'hr', expectedClassified: 'hr' }
];

console.log("\nTesting classifyRole for all V5 roles:");
testRoles.forEach(tr => {
  const classified = interviewEngine.classifyRole(tr.role, tr.type);
  console.log(`Role: "${tr.role}" (type: ${tr.type}) -> Classified: "${classified}" (Expected: "${tr.expectedClassified}")`);
  if (classified !== tr.expectedClassified) {
    throw new Error(`Role classification mismatch for "${tr.role}": expected "${tr.expectedClassified}", got "${classified}"`);
  }
});
console.log("✓ All classifications verified successfully!");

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
    
    // Assert target queue length
    const targetLength = duration === 10 ? 6 : duration === 20 ? 10 : 15;
    if (queue.length !== targetLength) {
      throw new Error(`Queue length clipping detected! Expected ${targetLength}, got ${queue.length} for role "${tr.role}" at ${duration} min`);
    }

    // Verify that every stage has corresponding questions in bank
    queue.forEach(q => {
      const bank = tr.type === 'technical' ? interviewEngine.TECHNICAL_QUESTION_BANK : interviewEngine.HR_QUESTION_BANK;
      if (!bank[q.stage] && q.stage !== 'technical_concepts') {
        throw new Error(`Fallback question pool missing for stage "${q.stage}" in bank!`);
      }
    });
  });
});
console.log("✓ All stage queues generated without clipping!");

console.log("\nTesting focus guides and internship tracks:");
testRoles.forEach(tr => {
  const focusGuide = promptBuilder.getRoleFocusGuide(tr.role);
  if (tr.role.toLowerCase().includes('intern')) {
    if (!focusGuide.includes('[INTERNSHIP TRACK SPECIAL RULES]')) {
      throw new Error(`Special rules instruction block missing for intern role "${tr.role}"`);
    }
    console.log(`✓ Intern role "${tr.role}" correctly includes internship special rules!`);
  } else {
    if (focusGuide.includes('[INTERNSHIP TRACK SPECIAL RULES]')) {
      throw new Error(`Internship special rules leaked into non-intern role "${tr.role}"`);
    }
  }
});

console.log("\nSample focus guide for Software Engineering Intern:");
console.log(promptBuilder.getRoleFocusGuide('Software Engineering Intern'));

console.log("\nSample focus guide for Security Engineer:");
console.log(promptBuilder.getRoleFocusGuide('Security Engineer'));

console.log("\nSample focus guide for Data Analyst:");
console.log(promptBuilder.getRoleFocusGuide('Data Analyst'));

console.log("\nAll V5 integration and catalog tests completed successfully!");
