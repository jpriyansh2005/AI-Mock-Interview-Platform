const mongoose = require('mongoose');
const path = require('path');
const User = require('../models/User');
const Interview = require('../models/Interview');
const Report = require('../models/Report');
const Resume = require('../models/Resume');
const { getDashboardData } = require('../services/dashboardService');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ✓ ${message}`);
};

const runTests = async () => {
  console.log('=== Starting Dashboard Aggregation & Performance Hub Integration Test ===');

  if (!process.env.MONGODB_URI) {
    console.error('Skipping database tests: MONGODB_URI not configured in .env');
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB');

  // Create clean test users
  const newUserEmail = `test_dashboard_new_${Date.now()}@example.com`;
  const newUser = await User.create({
    name: 'New Prep User',
    email: newUserEmail,
    password: 'Password123'
  });
  console.log(`✓ Created test user (New User): ${newUser._id}`);

  const activeUserEmail = `test_dashboard_active_${Date.now()}@example.com`;
  const activeUser = await User.create({
    name: 'Active Prep User',
    email: activeUserEmail,
    password: 'Password123'
  });
  console.log(`✓ Created test user (Active User): ${activeUser._id}`);

  try {
    // ==========================================================
    // TEST 1: New User Baseline (Empty State)
    // ==========================================================
    console.log('\n--- Test 1: New User Baseline (Empty State) ---');
    const newDashboardData = await getDashboardData(newUser._id);
    
    assert(newDashboardData.user.name === 'New Prep User', 'Username matches correctly');
    assert(newDashboardData.performance.averageScore === 0, 'Average score is 0');
    assert(newDashboardData.performance.bestScore === 0, 'Best score is 0');
    assert(newDashboardData.performance.latestScore === 0, 'Latest score is 0');
    assert(newDashboardData.performance.interviewsCompleted === 0, 'Completed count is 0');
    assert(newDashboardData.statistics.totalInterviews === 0, 'Total interviews count is 0');
    assert(newDashboardData.recentInterviews.length === 0, 'Recent interviews list is empty');
    assert(newDashboardData.resumeStatus.uploaded === false, 'Resume uploaded is false');
    assert(newDashboardData.strengths.length === 0, 'Strengths array is empty');
    assert(newDashboardData.weaknesses.length === 0, 'Weaknesses array is empty');
    assert(newDashboardData.recommendations.length > 0, 'Generated recommendations for new onboarding');
    assert(
      newDashboardData.recommendations.some(r => r.type === 'technical' && r.actionText === 'Practice Technical'),
      'Onboarding recommends starting technical interview'
    );
    assert(
      newDashboardData.recommendations.some(r => r.type === 'resume' && r.actionText === 'Upload Resume'),
      'Onboarding recommends uploading resume'
    );

    // ==========================================================
    // TEST 2: Active User Data Aggregation (Populated State)
    // ==========================================================
    console.log('\n--- Test 2: Active User Data Aggregation ---');

    // 1. Create active Resume
    const mockResume = await Resume.create({
      userId: activeUser._id,
      fileName: 'priyansh_resume.pdf',
      fileType: 'pdf',
      isActive: true,
      parseStatus: 'completed',
      parsedData: {
        skills: ['React', 'NodeJS', 'MongoDB', 'Docker'],
        projects: [{ name: 'CourtSync' }]
      },
      intelligenceContext: {
        focusTechnologies: ['React', 'Docker'],
        interviewReadySummary: 'Fullstack developer candidate summary.'
      }
    });
    console.log(`✓ Seeded active resume: ${mockResume._id}`);

    // 2. Create Interview 1 (completed, technical)
    const interview1 = await Interview.create({
      userId: activeUser._id,
      interviewType: 'technical',
      role: 'Fullstack Engineer',
      duration: 15,
      status: 'completed',
      overallScore: 80,
      timeline: [
        {
          questionNumber: 1,
          stage: 'introduction',
          questionText: 'Tell me about yourself.',
          candidateAnswer: 'I am a fullstack dev.',
          answerDuration: 60,
          strengths: ['React', 'Communication'],
          improvements: ['Databases'],
          followUpQuestion: false
        },
        {
          questionNumber: 2,
          stage: 'project_discussion',
          questionText: 'Explain volume mounts.',
          candidateAnswer: 'They persist data.',
          answerDuration: 90,
          strengths: ['React'],
          improvements: ['JWT'],
          followUpQuestion: true
        }
      ],
      adaptiveStats: {
        strongTopics: ['React', 'CSS'],
        weakTopics: ['Databases']
      },
      completedAt: new Date(Date.now() - 3600000 * 2) // 2 hours ago
    });

    // Create Report for Interview 1
    const report1 = await Report.create({
      userId: activeUser._id,
      interviewId: interview1._id,
      status: 'completed',
      overallScore: 80,
      strengths: ['React', 'Testing'],
      weaknesses: ['Databases', 'JWT']
    });
    interview1.reportId = report1._id;
    await interview1.save();
    console.log(`✓ Seeded completed Technical Interview: ${interview1._id}`);

    // 3. Create Interview 2 (completed, HR, completed later than interview 1)
    const interview2 = await Interview.create({
      userId: activeUser._id,
      interviewType: 'hr',
      role: 'Fullstack Engineer',
      duration: 10,
      status: 'completed',
      overallScore: 90,
      timeline: [
        {
          questionNumber: 1,
          stage: 'behavioral_questions',
          questionText: 'Describe a conflict.',
          candidateAnswer: 'I resolved it professionally.',
          answerDuration: 50,
          strengths: ['Communication'],
          improvements: ['JWT'],
          followUpQuestion: false
        }
      ],
      adaptiveStats: {
        strongTopics: ['Communication'],
        weakTopics: ['JWT']
      },
      completedAt: new Date(Date.now() - 600000) // 10 minutes ago
    });

    // Create Report for Interview 2
    const report2 = await Report.create({
      userId: activeUser._id,
      interviewId: interview2._id,
      status: 'completed',
      overallScore: 90,
      strengths: ['Communication'],
      weaknesses: ['JWT']
    });
    interview2.reportId = report2._id;
    await interview2.save();
    console.log(`✓ Seeded completed HR Interview: ${interview2._id}`);

    // 4. Create Interview 3 (in_progress, should not count in scores, but count in total stats)
    const interview3 = await Interview.create({
      userId: activeUser._id,
      interviewType: 'technical',
      role: 'Fullstack Engineer',
      duration: 20,
      status: 'in_progress',
      timeline: []
    });
    console.log(`✓ Seeded in-progress Interview: ${interview3._id}`);

    // Fetch dashboard overview
    const dashboardData = await getDashboardData(activeUser._id);

    // Verify Performance Overview
    assert(dashboardData.performance.averageScore === 85, 'Average score is 85 ((80+90)/2)');
    assert(dashboardData.performance.bestScore === 90, 'Best score is 90');
    assert(dashboardData.performance.latestScore === 90, 'Latest score is 90 (Interview 2 is completed most recently)');
    assert(dashboardData.performance.interviewsCompleted === 2, 'Completed count is 2 (interview3 skipped)');

    // Verify Statistics
    assert(dashboardData.statistics.totalInterviews === 3, 'Total interviews is 3');
    assert(dashboardData.statistics.technicalInterviews === 2, 'Technical interviews count is 2');
    assert(dashboardData.statistics.hrInterviews === 1, 'HR interviews count is 1');
    assert(dashboardData.statistics.totalPracticeTime === 200, 'Total practice duration is 200s (60 + 90 + 50)');
    assert(dashboardData.statistics.averageDuration === 67, 'Average question response duration is 67s (200s / 3 timeline items)');

    // Verify Resume Status
    assert(dashboardData.resumeStatus.uploaded === true, 'Resume status uploaded is true');
    assert(dashboardData.resumeStatus.fileName === 'priyansh_resume.pdf', 'Resume filename matches');
    assert(dashboardData.resumeStatus.skillsCount === 4, 'Detected skills count is 4');
    assert(dashboardData.resumeStatus.projectsCount === 1, 'Detected projects count is 1');

    // Verify Recent Sessions List
    assert(dashboardData.recentInterviews.length === 3, 'Recent interviews lists 3 attempts');
    assert(dashboardData.recentInterviews[0]._id.toString() === interview3._id.toString(), 'Latest interview (in_progress) is first in list');
    assert(dashboardData.recentInterviews[1].overallScore === 90, 'Second recent interview has score 90');

    // Verify Strengths Aggregation
    assert(dashboardData.strengths.length > 0, 'Aggregated strength areas exist');
    assert(dashboardData.strengths[0].name === 'React', 'React is top strength (highest frequency across report & stats)');
    assert(dashboardData.strengths.some(s => s.name === 'Communication'), 'Communication is listed in strengths');

    // Verify Weaknesses Aggregation
    assert(dashboardData.weaknesses.length > 0, 'Aggregated weak areas exist');
    assert(dashboardData.weaknesses[0].name === 'JWT', 'JWT is top weakness (highest frequency across reports & stats)');
    assert(dashboardData.weaknesses.some(w => w.name === 'Databases'), 'Databases is listed in weaknesses');

    // Verify Recommendations Engine
    assert(dashboardData.recommendations.length > 0, 'Actionable next steps compiled');
    assert(
      dashboardData.recommendations.some(r => r.type === 'review' && r.text.includes('JWT')),
      'Recommendation engine targets top weakness JWT for practice'
    );
    assert(
      dashboardData.recommendations.some(r => r.type === 'hr' && r.actionText === 'Practice HR'),
      'Recommendation engine targets Tech:HR imbalance (Technical: 2, HR: 1)'
    );

  } finally {
    // DB Cleanup
    console.log('\nCleaning up database records...');
    await Report.deleteMany({ userId: { $in: [newUser._id, activeUser._id] } });
    await Resume.deleteMany({ userId: { $in: [newUser._id, activeUser._id] } });
    await Interview.deleteMany({ userId: { $in: [newUser._id, activeUser._id] } });
    await User.deleteMany({ _id: { $in: [newUser._id, activeUser._id] } });
    console.log('✓ Cleaned up.');
  }

  await mongoose.disconnect();
  console.log('✓ Disconnected from MongoDB');
};

const main = async () => {
  try {
    await runTests();
    console.log('\n=========================================');
    console.log('ALL DASHBOARD AGGREGATION TESTS PASSED SUCCESSFULLY!');
    console.log('=========================================');
  } catch (err) {
    console.error('\n❌ DASHBOARD AGGREGATION TESTS FAILED:', err);
    process.exit(1);
  }
};

main();
