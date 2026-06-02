const mongoose = require('mongoose');
const path = require('path');
const Interview = require('../models/Interview');
const User = require('../models/User');
const Report = require('../models/Report');
const { generateReport } = require('../services/reportEngine');
const { getReportByInterview, getAllUserReports } = require('../controllers/reportController');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const runTest = async () => {
  console.log('=== Starting AI Interview Report Engine Part 2 Integration Test ===');

  // 1. Connect to DB
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB connected.');

  // 2. Create test user
  const email = `test_report_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'Report Test User',
    email,
    password: 'Password123'
  });
  console.log(`✓ Test user created with ID: ${user._id}`);

  // 3. Create completed interview session with populated timeline
  const interview = await Interview.create({
    userId: user._id,
    interviewType: 'technical',
    role: 'Fullstack Engineer',
    duration: 20,
    currentStage: 'project_discussion',
    currentQuestionIndex: 2,
    totalQuestions: 2,
    questionsQueue: [
      { questionText: 'Explain JWT Authentication.', stage: 'introduction', topic: 'React' },
      { questionText: 'How do you optimize slow database queries?', stage: 'project_discussion', topic: 'Databases' }
    ],
    timeline: [
      {
        questionNumber: 1,
        stage: 'introduction',
        questionText: 'Explain JWT Authentication.',
        candidateAnswer: 'JWT is used for login.',
        answerDuration: 45,
        followUpQuestion: false,
        topic: 'React',
        askedAt: new Date(Date.now() - 60000),
        answeredAt: new Date(Date.now() - 15000)
      },
      {
        questionNumber: 2,
        stage: 'project_discussion',
        questionText: 'How do you optimize slow database queries?',
        candidateAnswer: 'I analyze queries with EXPLAIN, ensure proper index constraints are set on query keys, and introduce Redis caching if database load is high.',
        answerDuration: 60,
        followUpQuestion: false,
        topic: 'Databases',
        askedAt: new Date(Date.now() - 30000),
        answeredAt: new Date()
      }
    ],
    adaptiveStats: {
      startDifficulty: 'easy',
      peakDifficulty: 'hard',
      avgPerformanceScore: 77,
      totalDifficultyIncreases: 1,
      totalDifficultyDecreases: 0,
      strongTopics: ['React', 'Databases'],
      weakTopics: []
    },
    status: 'completed',
    completedAt: new Date()
  });
  console.log(`✓ Test completed interview created with ID: ${interview._id}`);

  // 4. Force Mock Report Generation (unconfigured GEMINI_API_KEY)
  const originalKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';

  console.log('Generating report...');
  const report = await generateReport(interview._id);

  // 5. Assert Report Document Creation and Extended Fields
  console.log(`Report created ID: ${report._id}`);
  console.log(`Report status: ${report.status}`);
  console.log(`Report overallScore: ${report.overallScore}`);
  console.log(`Report readinessAssessment: "${report.readinessAssessment}"`);
  console.log('Report improvementRoadmap:', report.improvementRoadmap);
  console.log('Report questionAnalysis size:', report.questionAnalysis.length);

  if (!report._id) throw new Error('Assertion failed: Report ID is missing');
  if (report.status !== 'completed') throw new Error(`Assertion failed: expected status 'completed', got ${report.status}`);
  if (report.overallScore !== 82) throw new Error(`Assertion failed: expected score 82, got ${report.overallScore}`);
  if (report.readinessAssessment.length === 0) throw new Error('Assertion failed: readinessAssessment is empty');
  
  if (!report.improvementRoadmap || 
      report.improvementRoadmap.immediate.length === 0 || 
      report.improvementRoadmap.shortTerm.length === 0 || 
      report.improvementRoadmap.longTerm.length === 0) {
    throw new Error('Assertion failed: improvementRoadmap categories are missing or empty');
  }

  if (report.questionAnalysis.length !== 2) {
    throw new Error(`Assertion failed: expected 2 question analysis items, got ${report.questionAnalysis.length}`);
  }

  const analysisItem1 = report.questionAnalysis[0];
  console.log(`- Question: ${analysisItem1.question}`);
  console.log(`- Feedback: ${analysisItem1.feedback}`);
  console.log(`- Ideal Answer: ${analysisItem1.idealAnswer}`);
  console.log(`- Score: ${analysisItem1.score}`);

  if (analysisItem1.question !== 'Explain JWT Authentication.') throw new Error('Assertion failed: question text mismatch');
  if (!analysisItem1.idealAnswer.includes('JWT authentication works by issuing a signed token')) {
    throw new Error('Assertion failed: idealAnswer was not populated correctly');
  }
  if (analysisItem1.score !== 75) throw new Error(`Assertion failed: expected score 75, got ${analysisItem1.score}`);

  console.log('✓ Extended Report document fields validated successfully!');

  // 6. Assert Interview updates (linking, scores, timeline items)
  const updatedInterview = await Interview.findById(interview._id);
  console.log(`Interview reportId: ${updatedInterview.reportId}`);
  console.log(`Interview overallScore: ${updatedInterview.overallScore}`);

  if (updatedInterview.reportId.toString() !== report._id.toString()) {
    throw new Error('Assertion failed: reportId was not successfully linked to interview');
  }
  if (updatedInterview.overallScore !== report.overallScore) {
    throw new Error('Assertion failed: overallScore was not updated in interview model');
  }

  console.log('Verifying individual question evaluations in timeline...');
  const timelineItem1 = updatedInterview.timeline[0];
  console.log(`Timeline Q1 idealAnswer: "${timelineItem1.idealAnswer}"`);
  console.log(`Timeline Q1 aiSuggestion: "${timelineItem1.aiSuggestion}"`);

  if (!timelineItem1.idealAnswer.includes('JWT authentication works by issuing a signed token')) {
    throw new Error('Assertion failed: timeline item idealAnswer was not updated');
  }
  if (!timelineItem1.aiSuggestion.includes('You correctly identified')) {
    throw new Error('Assertion failed: timeline item aiSuggestion was not updated');
  }

  console.log('✓ Interview timeline items updated successfully!');

  // 7. Test Retrieval Controller methods directly (Mocking req/res)
  console.log('Testing GET /api/reports/interview/:interviewId controller handler...');
  let resData = null;
  let statusCode = null;

  const mockRes = {
    status: (code) => {
      statusCode = code;
      return mockRes;
    },
    json: (data) => {
      resData = data;
      return mockRes;
    }
  };

  // Test successful retrieval
  await getReportByInterview({
    params: { interviewId: interview._id.toString() },
    user: { id: user._id.toString() }
  }, mockRes);

  if (statusCode !== 200 || !resData.success || !resData.data.report) {
    throw new Error(`Assertion failed: getReportByInterview failed with status ${statusCode}`);
  }
  console.log('✓ getReportByInterview successful retrieval passed');

  // Test unauthorized retrieval
  await getReportByInterview({
    params: { interviewId: interview._id.toString() },
    user: { id: new mongoose.Types.ObjectId().toString() } // different user ID
  }, mockRes);

  if (statusCode !== 403) {
    throw new Error(`Assertion failed: expected 403 for unauthorized report access, got ${statusCode}`);
  }
  console.log('✓ getReportByInterview unauthorized access control passed');

  // Test non-existent report
  await getReportByInterview({
    params: { interviewId: new mongoose.Types.ObjectId().toString() },
    user: { id: user._id.toString() }
  }, mockRes);

  if (statusCode !== 404) {
    throw new Error(`Assertion failed: expected 404 for non-existent report, got ${statusCode}`);
  }
  console.log('✓ getReportByInterview non-existent report lookup passed');

  // Test getting all user reports
  console.log('Testing GET /api/reports/ controller handler...');
  await getAllUserReports({
    user: { id: user._id.toString() }
  }, mockRes);

  if (statusCode !== 200 || !resData.success || !Array.isArray(resData.data.reports) || resData.data.reports.length === 0) {
    throw new Error(`Assertion failed: getAllUserReports failed with status ${statusCode}`);
  }
  console.log('✓ getAllUserReports user reports list retrieval passed');

  // 7.5. Test failure handling with invalid interview ID
  console.log('Testing failure handling with invalid interview ID...');
  const failedResult = await generateReport('123456789012345678901234'); // Valid ObjectId format, but doesn't exist
  if (failedResult !== null) {
    throw new Error('Assertion failed: expected generateReport to return null for non-existent interview');
  }
  console.log('✓ generateReport failed gracefully and returned null');

  // 8. Clean up DB
  await User.deleteOne({ _id: user._id });
  await Interview.deleteOne({ _id: interview._id });
  await Report.deleteOne({ _id: report._id });
  await mongoose.connection.close();
  console.log('✓ Database cleaned up and connection closed.');

  // Restore environment key
  process.env.GEMINI_API_KEY = originalKey;

  console.log('\n=== AI Interview Report Engine Part 2 Integration Test PASSED! ===');
};

runTest().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
