const mongoose = require('mongoose');
const path = require('path');
const Interview = require('../models/Interview');
const User = require('../models/User');
const { submitAnswer } = require('../controllers/interviewController');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const runTest = async () => {
  console.log('=== Starting Voice STT Pipeline Integration Unit Test ===');

  // Override GROQ_API_KEY temporarily to test Whisper mock integration
  const originalApiKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = 'gsk_mock_key_for_testing';

  // Connect to DB
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB connected.');

  // Create test user
  const email = `test_voice_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'Voice Test User',
    email,
    password: 'Password123'
  });
  console.log(`✓ Test user created with ID: ${user._id}`);

  // Create a mock interview session
  const interview = await Interview.create({
    userId: user._id,
    interviewType: 'technical',
    role: 'NodeJS Developer',
    duration: 10,
    currentStage: 'introduction',
    currentQuestionIndex: 0,
    totalQuestions: 2,
    questionsQueue: [
      { questionText: 'Tell me about yourself.', stage: 'introduction', topic: 'intro' },
      { questionText: 'What is Node.js event loop?', stage: 'project_discussion', topic: 'node' }
    ],
    status: 'starting'
  });
  console.log(`✓ Test interview created with ID: ${interview._id}`);

  // Mock Request & Response objects for submitAnswer controller
  const req = {
    params: { id: interview._id.toString() },
    body: { duration: 15 },
    user: { id: user._id.toString() },
    file: {
      buffer: Buffer.from('dummy_audio_content'),
      mimetype: 'audio/webm',
      originalname: 'audio.webm',
      size: 19
    }
  };

  let resStatus = 200;
  let resJsonData = null;

  const res = {
    status: function(code) {
      resStatus = code;
      return this;
    },
    json: function(data) {
      resJsonData = data;
      return this;
    }
  };

  console.log('Invoking submitAnswer with mock audio upload...');
  await submitAnswer(req, res);

  // Assertions
  console.log(`Response status: ${resStatus}`);
  console.log('Response JSON:', JSON.stringify(resJsonData, null, 2));

  if (resStatus !== 200) {
    throw new Error(`Assertion failed: expected status 200 but got ${resStatus}`);
  }

  if (!resJsonData.success) {
    throw new Error('Assertion failed: response was not marked as successful');
  }

  const { transcriptText, nextQuestion, currentQuestionIndex } = resJsonData.data;

  // Assert transcript matches what's expected from mock whisper key
  const expectedTranscript = "This is a simulated speech transcription for testing Whisper Large v3 integration.";
  if (transcriptText !== expectedTranscript) {
    throw new Error(`Assertion failed: expected transcript "${expectedTranscript}" but got "${transcriptText}"`);
  }
  console.log('✓ Whisper transcription successfully returned in response!');

  if (currentQuestionIndex !== 1) {
    throw new Error(`Assertion failed: expected currentQuestionIndex to progress to 1 but got ${currentQuestionIndex}`);
  }
  console.log('✓ currentQuestionIndex progressed successfully!');

  // Verify DB updates
  const updatedInterview = await Interview.findById(interview._id);
  console.log('Updated Interview Timeline:', JSON.stringify(updatedInterview.timeline, null, 2));

  if (updatedInterview.timeline.length !== 1) {
    throw new Error(`Assertion failed: expected timeline size 1 but got ${updatedInterview.timeline.length}`);
  }
  if (updatedInterview.timeline[0].candidateAnswer !== expectedTranscript) {
    throw new Error(`Assertion failed: timeline candidateAnswer is mismatching`);
  }
  console.log('✓ Database timeline successfully updated with Whisper transcript!');

  // Clean up
  await User.deleteOne({ _id: user._id });
  await Interview.deleteOne({ _id: interview._id });
  await mongoose.connection.close();
  console.log('✓ Database cleaned up and connection closed.');

  // Restore API key
  process.env.GROQ_API_KEY = originalApiKey;

  console.log('\n=== Voice STT Pipeline Integration Unit Test PASSED! ===');
};

runTest().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
