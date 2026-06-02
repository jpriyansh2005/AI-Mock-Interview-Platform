const mongoose = require('mongoose');
const path = require('path');
const Interview = require('../models/Interview');
const User = require('../models/User');
const Report = require('../models/Report');
const { getInterviewHistory, getInterviewById } = require('../controllers/interviewController');
const { getReportById } = require('../controllers/reportController');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const runTest = async () => {
  console.log('=== Starting AI Interview History & Replay System Integration Test ===');

  // 1. Connect to DB
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB connected.');

  // 2. Create test user
  const email = `test_history_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'History Test User',
    email,
    password: 'Password123'
  });
  console.log(`✓ Test user created with ID: ${user._id}`);

  // 3. Create completed mock interview sessions
  const now = new Date();
  
  // Interview 1: Technical, Role "Node Developer", completed 1 day ago
  const interview1 = await Interview.create({
    userId: user._id,
    interviewType: 'technical',
    role: 'Node Developer',
    duration: 10,
    status: 'completed',
    completedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
    timeline: [
      {
        questionNumber: 1,
        stage: 'introduction',
        questionText: 'Explain Node event loop.',
        candidateAnswer: 'The event loop allows Node to perform non-blocking I/O operations.',
        idealAnswer: 'An ideal answer explains callback queue, call stack, and macro/micro tasks.',
        aiSuggestion: 'Excellent high level explanation.',
        confidenceScore: 85
      }
    ]
  });

  // Interview 2: HR, Role "Technical Lead", completed 5 days ago
  const interview2 = await Interview.create({
    userId: user._id,
    interviewType: 'hr',
    role: 'Technical Lead',
    duration: 20,
    status: 'completed',
    completedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
    timeline: []
  });

  // Interview 3: Technical, Role "Frontend Engineer", completed 15 days ago
  const interview3 = await Interview.create({
    userId: user._id,
    interviewType: 'technical',
    role: 'Frontend Engineer',
    duration: 30,
    status: 'completed',
    completedAt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
    timeline: []
  });

  // Interview 4: Technical, Role "MERN Developer", incomplete (should be excluded from history)
  const interview4 = await Interview.create({
    userId: user._id,
    interviewType: 'technical',
    role: 'MERN Developer',
    duration: 20,
    status: 'in_progress',
    timeline: []
  });

  console.log('✓ Mock interviews setup in database.');

  // 4. Create and link report for Interview 1
  const report1 = await Report.create({
    interviewId: interview1._id,
    userId: user._id,
    overallScore: 82,
    communicationScore: 80,
    technicalScore: 85,
    confidenceScore: 81,
    status: 'completed',
    feedback: 'Overall solid technical demonstration.'
  });

  interview1.reportId = report1._id;
  await interview1.save();
  console.log('✓ Mock report linked to Interview 1.');

  // 5. Test getInterviewHistory
  console.log('Testing getInterviewHistory controller methods...');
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

  // Test 5a: Default listing (completed interviews, newest first, exclude incomplete)
  await getInterviewHistory({
    query: { page: 1, limit: 10 },
    user: { id: user._id.toString() }
  }, mockRes);

  if (statusCode !== 200 || !resData.success) {
    throw new Error(`getInterviewHistory default list failed with status: ${statusCode}`);
  }
  const items = resData.data.interviews;
  console.log(`- Default query returned: ${items.length} items (expected: 3)`);
  if (items.length !== 3) throw new Error('Assertion failed: should return exactly 3 completed interviews');
  if (items[0]._id.toString() !== interview1._id.toString()) {
    throw new Error('Assertion failed: newest interview (completed 1 day ago) should be first');
  }
  if (items.some(item => item.status !== 'completed')) {
    throw new Error('Assertion failed: non-completed interviews were returned');
  }

  // Test 5b: Search by Role regex ("Node")
  await getInterviewHistory({
    query: { page: 1, limit: 10, search: 'Node' },
    user: { id: user._id.toString() }
  }, mockRes);
  if (resData.data.interviews.length !== 1 || resData.data.interviews[0].role !== 'Node Developer') {
    throw new Error('Assertion failed: search by role regex "Node" failed');
  }
  console.log('✓ Search by role regex passed.');

  // Test 5c: Filter by Interview Type ("hr")
  await getInterviewHistory({
    query: { page: 1, limit: 10, type: 'hr' },
    user: { id: user._id.toString() }
  }, mockRes);
  if (resData.data.interviews.length !== 1 || resData.data.interviews[0].interviewType !== 'hr') {
    throw new Error('Assertion failed: filter by type "hr" failed');
  }
  console.log('✓ Filter by round type passed.');

  // Test 5d: Filter by Date Range ("7days")
  await getInterviewHistory({
    query: { page: 1, limit: 10, dateRange: '7days' },
    user: { id: user._id.toString() }
  }, mockRes);
  // expected: Node Developer (1 day ago), Technical Lead (5 days ago). Total 2.
  if (resData.data.interviews.length !== 2) {
    throw new Error(`Assertion failed: expected 2 interviews in 7-day range, got ${resData.data.interviews.length}`);
  }
  console.log('✓ Filter by date range (7 days) passed.');

  // Test 5e: Pagination limit checking
  await getInterviewHistory({
    query: { page: 1, limit: 2 },
    user: { id: user._id.toString() }
  }, mockRes);
  if (resData.data.interviews.length !== 2 || resData.data.pagination.totalPages !== 2) {
    throw new Error('Assertion failed: pagination limits failed');
  }
  console.log('✓ Pagination constraints passed.');

  // 6. Test getInterviewById
  console.log('Testing getInterviewById controller methods...');
  
  // Test 6a: Successful fetch of Interview 1 (contains timeline and populated reportId)
  await getInterviewById({
    params: { id: interview1._id.toString() },
    user: { id: user._id.toString() }
  }, mockRes);

  if (statusCode !== 200 || !resData.success || !resData.data.interview) {
    throw new Error('getInterviewById failed');
  }
  const retrievedInterview = resData.data.interview;
  if (!retrievedInterview.reportId || retrievedInterview.reportId.overallScore !== 82) {
    throw new Error('Assertion failed: reportId was not populated in single interview retrieval');
  }
  if (retrievedInterview.timeline[0].idealAnswer !== 'An ideal answer explains callback queue, call stack, and macro/micro tasks.') {
    throw new Error('Assertion failed: timeline item idealAnswer is mismatching');
  }
  console.log('✓ Single interview retrieval and populated report check passed.');

  // Test 6b: Unauthorized access (different user ID trying to fetch Interview 1)
  await getInterviewById({
    params: { id: interview1._id.toString() },
    user: { id: new mongoose.Types.ObjectId().toString() }
  }, mockRes);
  if (statusCode !== 403) {
    throw new Error(`Assertion failed: expected status 403 for unauthorized access, got ${statusCode}`);
  }
  console.log('✓ Security ownership verification passed.');

  // 7. Test getReportById
  console.log('Testing getReportById controller methods...');
  await getReportById({
    params: { id: report1._id.toString() },
    user: { id: user._id.toString() }
  }, mockRes);
  if (statusCode !== 200 || !resData.success || resData.data.report.overallScore !== 82) {
    throw new Error('getReportById failed');
  }
  
  // Test 7b: Unauthorized report lookup
  await getReportById({
    params: { id: report1._id.toString() },
    user: { id: new mongoose.Types.ObjectId().toString() }
  }, mockRes);
  if (statusCode !== 403) {
    throw new Error(`Assertion failed: expected 403 for unauthorized report lookup, got ${statusCode}`);
  }
  console.log('✓ Report lookup and ownership validation passed.');

  // 8. Clean up DB
  await User.deleteOne({ _id: user._id });
  await Interview.deleteMany({ userId: user._id });
  await Report.deleteMany({ userId: user._id });
  await mongoose.connection.close();
  console.log('✓ Database cleaned up and connection closed.');

  console.log('\n=== AI Interview History & Replay System Integration Test PASSED! ===');
};

runTest().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
