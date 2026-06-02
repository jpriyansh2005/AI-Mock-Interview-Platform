const Interview = require('../models/Interview');
const { generateQuestionsQueue, getTransitionStatement, getFallbackQuestion, isSdeRole, classifyRole } = require('../services/interviewEngine');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const groqService = require('../services/ai/groqService');
const { buildInterviewQuestionPrompt } = require('../services/ai/promptBuilder');
const { validateQuestion } = require('../services/ai/questionValidator');
const {
  evaluateAnswerPerformance,
  computeNextDifficulty,
  updateDifficultyState,
  buildAdaptiveInstruction,
  computeAdaptiveStats,
  getInitialDifficulty
} = require('../services/interview/adaptiveEngine');
const {
  updateDepthState,
  buildDepthInstruction,
  DEPTH_LEVELS
} = require('../services/interview/depthEngine');
const {
  initializeHiringProfile,
  updateHiringSignal,
  buildHiringSignalInstruction
} = require('../services/interview/hiringSignalEngine');
const { updateInterviewMemory } = require('../services/interview/memoryEngine');
const { selectTemplateForStage, getTemplatesForRole } = require('../services/interview/templateLibrary');

/**
 * Helper to fetch a question from Groq with retries and fallback.
 * Accepts an optional adaptiveInstruction to inject adaptive difficulty into the prompt.
 */
const getNextQuestionAI = async (interview, resumeData, expectedStage, adaptiveInstruction = null, depthInstruction = null, hiringSignalInstruction = null, selectedTemplate = null, followUpDepth = 0) => {
  let attempts = 0;
  const maxAttempts = 3;
  let lastError = null;

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const { systemPrompt, userPrompt } = buildInterviewQuestionPrompt(
        interview,
        resumeData,
        adaptiveInstruction,
        depthInstruction,
        hiringSignalInstruction,
        selectedTemplate,
        followUpDepth
      );
      const groqResult = await groqService.generateQuestion(systemPrompt, userPrompt);
      
      const validation = validateQuestion(groqResult, interview, expectedStage, selectedTemplate ? selectedTemplate.templateId : null);
      if (validation.isValid) {
        return groqResult;
      }
      console.warn(`[interviewController] Question validation failed on attempt ${attempts}: ${validation.reason}`);
      lastError = new Error(`Validation failed: ${validation.reason}`);
    } catch (err) {
      console.error(`[interviewController] Groq request failed on attempt ${attempts}:`, err);
      lastError = err;
    }
  }

  // Fallback activation
  console.warn(`[interviewController] Groq generation failed after ${maxAttempts} attempts. Activating fallback system.`);
  const fallback = getFallbackQuestion(
    interview.interviewType,
    interview.role,
    expectedStage,
    interview.memoryContext?.previousQuestions || []
  );
  return fallback;
};

/**
 * Interview Controller
 *
 * Handlers:
 *   POST /api/interviews/            → createInterview
 *   GET  /api/interviews/active      → getActiveInterview
 *   POST /api/interviews/:id/answer  → submitAnswer
 *   POST /api/interviews/:id/status  → updateStatus
 */

// ─────────────────────────────────────────────────────────────
// @desc    Create a new interview session and initialize queue
// @route   POST /api/interviews/
// @access  Private
// ─────────────────────────────────────────────────────────────
const createInterview = async (req, res) => {
  try {
    const { interviewType, role, duration, resumeUploaded } = req.body;

    if (!interviewType || !duration) {
      return errorResponse(res, 400, 'Interview type and duration parameters are required.');
    }

    // 1. Generate core structured questions queue using engine
    const queue = generateQuestionsQueue({
      interviewType,
      role: role || '',
      duration,
      hasResume: Boolean(resumeUploaded)
    });

    if (queue.length === 0) {
      return errorResponse(res, 500, 'Failed to orchestrate questions for this setup.');
    }

    // 2. Clear any previous active/non-completed interviews for this user to avoid conflicts
    await Interview.updateMany(
      { userId: req.user.id, status: { $ne: 'completed' } },
      { $set: { status: 'completed', completedAt: new Date() } }
    );

    // Fetch resume details using the active resume (isActive flag is more reliable than sort)
    let resumeId = null;
    let resumeData = null;
    if (resumeUploaded) {
      const Resume = require('../models/Resume');
      const activeResume = await Resume.findOne({ userId: req.user.id, isActive: true }).select('-fileData');
      if (activeResume && activeResume.parseStatus === 'completed') {
        resumeId = activeResume._id;
        // Pass full resume object so promptBuilder can use intelligenceContext + parsedData
        resumeData = {
          parsedData: activeResume.parsedData,
          intelligenceContext: activeResume.intelligenceContext
        };
      } else if (activeResume) {
        // Resume uploaded but not yet parsed — use basic metadata
        resumeId = activeResume._id;
        resumeData = { parsedData: activeResume.parsedData || {}, intelligenceContext: null };
      }
    }

    // ── Adaptive Engine: Initialize difficulty state for first question ──
    // Introduction questions always start on Easy — this is a fairness rule.
    const initialDifficulty = getInitialDifficulty();
    const initialDifficultyState = {
      currentDifficulty: initialDifficulty,
      performanceState: 'average',
      consecutiveGoodAnswers: 0,
      consecutiveWeakAnswers: 0,
      difficultyHistory: [],
      strongTopics: [],
      weakTopics: [],
      topicMastery: {}
    };

    // ── Depth Engine: Initialize depth tracker for Q1 ──
    const initialDepthTracker = {
      currentTopic: '',
      depthLevel: 1,
      evidenceCollected: false,
      readyToMoveOn: false,
      candidateUnderstanding: 'unknown',
      candidateApplicationAbility: 'unknown',
      candidateReasoningAbility: 'unknown',
      candidateDecisionMaking: 'unknown',
      topicHistory: []
    };

    // ── Hiring Signal Engine: Initialize profile ──
    const initialHiringProfile = initializeHiringProfile(role, resumeData);

    const firstStage = queue[0].stage;
    const initialAdaptiveInstruction = buildAdaptiveInstruction(
      initialDifficultyState,
      resumeData,
      firstStage
    );

    console.log(`[adaptiveEngine] Interview initialized. Starting difficulty: ${initialDifficulty}, Stage: ${firstStage}`);

    // Call Groq to generate first question dynamically
    const tempInterview = {
      role: role || '',
      interviewType,
      duration: parseInt(duration, 10),
      currentStage: queue[0].stage,
      difficultyState: initialDifficultyState,
      depthTracker: initialDepthTracker,
      hiringSignalProfile: initialHiringProfile,
      memoryContext: { previousQuestions: [], previousResponses: [], discussedTopics: [] },
      usedTemplates: []
    };

    const selectedTemplate = selectTemplateForStage(tempInterview, firstStage);
    if (selectedTemplate) {
      tempInterview.usedTemplates.push(selectedTemplate.templateId);
    }

    const groqResult = await getNextQuestionAI(
      tempInterview,
      resumeData,
      queue[0].stage,
      initialAdaptiveInstruction,
      null, // no depth instruction on Q1
      null, // no hiring signal instruction on Q1
      selectedTemplate,
      0
    );
    if (groqResult && groqResult.question) {
      queue[0].questionText = groqResult.question;
      queue[0].topic = groqResult.topic || '';
      queue[0].difficulty = initialDifficulty;     // Use our system's difficulty, not Groq's guess
      queue[0].reasoning = groqResult.reasoning || '';
      queue[0].followUpEligible = groqResult.followUpEligible || false;
      queue[0].extractedMetadata = groqResult.extractedMetadata || {};
      queue[0].followUpType = '';
      queue[0].parentQuestion = '';
      queue[0].followUpDepth = 0;
      queue[0].transitionText = groqResult.transitionText || '';
      queue[0].templateId = selectedTemplate ? selectedTemplate.templateId : '';
    }

    // 3. Create interview session
    const interview = await Interview.create({
      userId: req.user.id,
      interviewType,
      role: role || '',
      duration: parseInt(duration, 10),
      currentStage: queue[0].stage,
      currentQuestionIndex: 0,
      totalQuestions: queue.length,
      questionsQueue: queue,
      usedTemplates: tempInterview.usedTemplates,
      resumeId,
      difficultyState: initialDifficultyState,
      depthTracker: initialDepthTracker,
      hiringSignalProfile: initialHiringProfile,
      adaptiveStats: {
        startDifficulty: initialDifficulty,
        peakDifficulty: initialDifficulty,
        avgPerformanceScore: 0,
        totalDifficultyIncreases: 0,
        totalDifficultyDecreases: 0,
        strongTopics: [],
        weakTopics: []
      },
      status: 'starting'
    });

    trackEngineEvent('interview_session_created', {
      interviewId: interview._id,
      totalQuestions: queue.length,
      startDifficulty: initialDifficulty
    });

    return successResponse(res, 201, 'Interview session initialized successfully.', {
      interview
    });
  } catch (error) {
    console.error('[createInterview]', error);
    return errorResponse(res, 500, 'Failed to start interview session. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Get current active/non-completed interview for user
// @route   GET /api/interviews/active
// @access  Private
// ─────────────────────────────────────────────────────────────
const getActiveInterview = async (req, res) => {
  try {
    const activeSession = await Interview.findOne({
      userId: req.user.id,
      status: { $in: ['idle', 'starting', 'in_progress', 'paused'] }
    });

    return successResponse(res, 200, 'Active interview details retrieved.', {
      interview: activeSession
    });
  } catch (error) {
    console.error('[getActiveInterview]', error);
    return errorResponse(res, 500, 'Failed to check active interview session.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Submit verbal response, log metric, and fetch next question
// @route   POST /api/interviews/:id/answer
// @access  Private
// ─────────────────────────────────────────────────────────────
const submitAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    let finalAnswerText = req.body.answerText;
    const { duration } = req.body; // duration in seconds

    // 1. Process audio file if uploaded (STT / Whisper pipeline)
    if (req.file) {
      if (!req.file.mimetype.startsWith('audio/')) {
        return errorResponse(res, 400, 'Invalid file format. Only audio recordings are supported.');
      }
      if (req.file.size === 0) {
        return errorResponse(res, 400, 'Empty audio recording received.');
      }

      try {
        const whisperService = require('../services/ai/whisperService');
        finalAnswerText = await whisperService.transcribeAudio(
          req.file.buffer,
          req.file.mimetype,
          req.file.originalname || 'audio.webm'
        );
        if (!finalAnswerText || finalAnswerText.trim() === '') {
          return errorResponse(res, 400, 'Could not detect any speech in the audio response. Please try speaking louder or retry.');
        }
      } catch (sttErr) {
        console.error('[submitAnswer] Whisper transcription failed:', sttErr);
        return errorResponse(res, 500, 'Speech-to-Text conversion failed. Please try again.');
      }
    }

    if (!finalAnswerText) {
      return errorResponse(res, 400, 'Answer response text or audio file is required.');
    }

    const interview = await Interview.findById(id);

    if (!interview) {
      return errorResponse(res, 404, 'Interview session not found.');
    }

    // Auth verification check
    if (interview.userId.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Unauthorized access to session logs.');
    }

    if (interview.status === 'completed') {
      return errorResponse(res, 400, 'This interview session has already ended.');
    }

    const currentIdx = interview.currentQuestionIndex;
    const nextIdx = currentIdx + 1;
    const activeQuestion = interview.questionsQueue[currentIdx];

    if (!activeQuestion) {
      return errorResponse(res, 400, 'No active question index found.');
    }

    // ── Answer Evaluation Engine (Layer 2) ──
    // Perform real-time AI evaluation using Groq, with a robust fallback to heuristics
    let evaluation;
    try {
      const aiEval = await groqService.evaluateAnswer(
        interview.role,
        activeQuestion.questionText,
        finalAnswerText || '',
        activeQuestion.stage,
        activeQuestion.difficulty
      );
      
      evaluation = {
        performanceScore: aiEval.score ?? 50,
        performanceState: (aiEval.score ?? 50) >= 80 ? 'exceptional' : (aiEval.score ?? 50) >= 65 ? 'strong' : (aiEval.score ?? 50) >= 50 ? 'good' : (aiEval.score ?? 50) >= 35 ? 'average' : 'weak',
        strengths: Array.isArray(aiEval.strengths) ? aiEval.strengths : [],
        weaknesses: Array.isArray(aiEval.weaknesses) ? aiEval.weaknesses : [],
        missingConcepts: Array.isArray(aiEval.missingConcepts) ? aiEval.missingConcepts : [],
        interviewerNotes: aiEval.interviewerNotes || '',
        evaluationScores: {
          accuracy: aiEval.accuracy ?? null,
          completeness: aiEval.completeness ?? null,
          communication: aiEval.communication ?? null,
          reasoning: aiEval.reasoning ?? null,
          tradeoffAwareness: aiEval.tradeoffAwareness ?? null,
          problemSolving: aiEval.problemSolving ?? null,
          confidence: aiEval.confidence ?? null
        }
      };
    } catch (err) {
      console.error('[interviewController] AI Answer evaluation failed. Using fallback heuristic.', err);
      const fallbackEval = evaluateAnswerPerformance(finalAnswerText || '', activeQuestion, activeQuestion.stage);
      evaluation = {
        performanceScore: fallbackEval.performanceScore,
        performanceState: fallbackEval.performanceState,
        strengths: ["Expressed response clearly"],
        weaknesses: ["Expand explanation depth on this topic"],
        missingConcepts: [],
        interviewerNotes: "AI evaluation failed, fallback heuristic activated.",
        evaluationScores: {}
      };
    }

    // Compute next difficulty
    const nextDiffResult = computeNextDifficulty(
      interview.difficultyState,
      evaluation.performanceState,
      activeQuestion.stage,
      interview.interviewType === 'technical',
      nextIdx
    );

    // Update difficultyState
    const updatedState = updateDifficultyState(
      interview.difficultyState,
      evaluation.performanceState,
      evaluation.performanceScore,
      nextDiffResult.nextDifficulty,
      nextDiffResult.reason,
      currentIdx,
      activeQuestion // passes extractedMetadata
    );

    interview.difficultyState = updatedState;

    console.log(`[adaptiveEngine] Evaluated answer. Score: ${evaluation.performanceScore}, PerformanceState: ${evaluation.performanceState}, NextDifficulty: ${nextDiffResult.nextDifficulty}. Reason: ${nextDiffResult.reason}`);

    // 1. Log response
    interview.candidateResponses.push({
      questionText: activeQuestion.questionText,
      answerText: finalAnswerText || '[Verbal response captured]',
      answeredAt: new Date(),
      duration: parseInt(duration, 10) || 0
    });

    // 2. Log history
    interview.questionHistory.push({
      questionText: activeQuestion.questionText,
      stage: activeQuestion.stage,
      askedAt: new Date(),
      duration: parseInt(duration, 10) || 0
    });

    // Update memory context to prevent future repetitions
    if (!interview.memoryContext) {
      interview.memoryContext = { previousQuestions: [], previousResponses: [], discussedTopics: [] };
    }
    interview.memoryContext.previousQuestions.push(activeQuestion.questionText);
    interview.memoryContext.previousResponses.push(finalAnswerText || '[Verbal response captured]');
    if (!interview.memoryContext.discussedTopics.includes(activeQuestion.stage)) {
      interview.memoryContext.discussedTopics.push(activeQuestion.stage);
    }
    if (activeQuestion.topic && !interview.memoryContext.discussedTopics.includes(activeQuestion.topic)) {
      interview.memoryContext.discussedTopics.push(activeQuestion.topic);
    }

    // 3. Move to next index
    interview.currentQuestionIndex = nextIdx;

    // 4. Log to timeline for replay and report generation
    if (!interview.timeline) {
      interview.timeline = [];
    }
    interview.timeline.push({
      questionNumber: currentIdx + 1,
      stage: activeQuestion.stage,
      questionText: activeQuestion.questionText,
      candidateAnswer: finalAnswerText || '',
      answerDuration: parseInt(duration, 10) || 0,
      aiSuggestion: '',
      idealAnswer: '',
      strengths: evaluation.strengths,
      improvements: evaluation.weaknesses,
      missingConcepts: evaluation.missingConcepts,
      interviewerNotes: evaluation.interviewerNotes,
      evaluationScores: evaluation.evaluationScores,
      followUpQuestion: activeQuestion.isFollowUp || false,
      confidenceScore: evaluation.performanceScore,
      topic: activeQuestion.topic || '',
      difficulty: activeQuestion.difficulty || '',
      reasoning: activeQuestion.reasoning || '',
      performanceState: evaluation.performanceState,
      performanceScore: evaluation.performanceScore,
      adaptiveSignals: {
        answerLength: finalAnswerText ? finalAnswerText.split(/\s+/).filter(Boolean).length : 0,
        technicalDepth: evaluation.evaluationScores.accuracy || 0,
        followUpEligible: activeQuestion.followUpEligible || false,
        techsMentioned: 0
      },
      // Module 15: follow-up signals
      followUpType: activeQuestion.followUpType || '',
      parentQuestion: activeQuestion.parentQuestion || '',
      followUpDepth: activeQuestion.followUpDepth || 0,
      transitionText: activeQuestion.transitionText || '',
      askedAt: activeQuestion.askedAt || new Date(Date.now() - (parseInt(duration, 10) || 0) * 1000),
      answeredAt: new Date()
    });

    // ── Interview Memory Engine (Layer 3) ──
    // Recalculate and update candidate memory profile based on all turns so far
    interview.memoryEngineProfile = updateInterviewMemory(interview);

    // Update summary metrics for dashboard history cards
    interview.completedQuestions = nextIdx;
    if (activeQuestion.isFollowUp) {
      interview.followUpsAsked += 1;
    }

    let isCompleted = false;
    let nextQuestion = null;
    let transitionText = '';

    if (nextIdx >= interview.totalQuestions) {
      // Completed session
      interview.status = 'completed';
      interview.completedAt = new Date();
      isCompleted = true;
      
      // Calculate final adaptive stats summary
      interview.adaptiveStats = computeAdaptiveStats(interview.difficultyState);
    } else {
      // Fetch next question details
      nextQuestion = interview.questionsQueue[nextIdx];
      
      // Update running status
      if (interview.status === 'starting') {
        interview.status = 'in_progress';
      }

      // Load full resume data (parsedData + intelligenceContext) if resumeId is linked
      let resumeData = null;
      if (interview.resumeId) {
        const Resume = require('../models/Resume');
        const linkedResume = await Resume.findById(interview.resumeId).select('-fileData');
        if (linkedResume) {
          resumeData = {
            parsedData: linkedResume.parsedData,
            intelligenceContext: linkedResume.intelligenceContext
          };
        }
      }

      // Setup stage for prompt builder: we request the pre-planned next stage
      interview.currentStage = nextQuestion.stage;

      // Determine template and follow-up depth before calling LLM
      const isActiveNonAdaptiveStage = ['introduction', 'closing'].includes(activeQuestion.stage);
      let targetDepth = 0;
      let selectedTemplate = null;

      // Depth Engine Routing Logic
      const tracker = interview.depthTracker || { readyToMoveOn: true, depthLevel: 0 };
      const shouldStayOnTopic = !isActiveNonAdaptiveStage && !tracker.readyToMoveOn;

      if (shouldStayOnTopic) {
        // We are going to ask a deeper follow-up on the same topic/template
        targetDepth = tracker.depthLevel + 1;
        const templateId = activeQuestion.templateId;
        if (templateId) {
          const classifiedRole = classifyRole(interview.role, interview.interviewType);
          const templates = getTemplatesForRole(classifiedRole);
          if (templates[templateId]) {
            selectedTemplate = {
              templateId,
              ...templates[templateId]
            };
          }
        }
      } else {
        // Transition to next pre-planned question. We need a new template.
        selectedTemplate = selectTemplateForStage(interview, nextQuestion.stage);
        targetDepth = 0;
      }

      if (selectedTemplate && targetDepth === 0 && !interview.usedTemplates.includes(selectedTemplate.templateId)) {
        interview.usedTemplates.push(selectedTemplate.templateId);
      }

      // Build adaptive instruction based on updated state
      const adaptiveInstruction = buildAdaptiveInstruction(
        interview.difficultyState,
        resumeData,
        nextQuestion.stage
      );

      // Build depth instruction based on current depth state
      const depthInstruction = buildDepthInstruction(
        interview.depthTracker,
        nextQuestion.stage
      );

      // Build hiring signal instruction based on profile
      const hiringSignalInstruction = buildHiringSignalInstruction(
        interview.hiringSignalProfile
      );

      // Build prompt and call Groq via AI helper (handles retries & fallback)
      const groqResult = await getNextQuestionAI(
        interview,
        resumeData,
        nextQuestion.stage,
        adaptiveInstruction,
        depthInstruction,
        hiringSignalInstruction,
        selectedTemplate,
        targetDepth
      );
      
      if (groqResult) {
        // Enrich memory context with any extracted metadata
        if (!interview.memoryContext.technologiesMentioned) interview.memoryContext.technologiesMentioned = [];
        if (!interview.memoryContext.projectsMentioned) interview.memoryContext.projectsMentioned = [];
        if (!interview.memoryContext.behavioralThemes) interview.memoryContext.behavioralThemes = [];

        if (groqResult.extractedMetadata) {
          const meta = groqResult.extractedMetadata;
          if (meta.technologies) {
            meta.technologies.forEach(tech => {
              if (!interview.memoryContext.technologiesMentioned.includes(tech)) {
                interview.memoryContext.technologiesMentioned.push(tech);
              }
            });
          }
          if (meta.projects) {
            meta.projects.forEach(proj => {
              if (!interview.memoryContext.projectsMentioned.includes(proj)) {
                interview.memoryContext.projectsMentioned.push(proj);
              }
            });
          }
          if (meta.behavioralThemes) {
            meta.behavioralThemes.forEach(theme => {
              if (!interview.memoryContext.behavioralThemes.includes(theme)) {
                interview.memoryContext.behavioralThemes.push(theme);
              }
            });
          }
        }

        // Enforce Depth Engine follow-up routing
        const isNonAdaptiveStage = ['introduction', 'closing'].includes(activeQuestion.stage);

        if (!isNonAdaptiveStage) {
          if (shouldStayOnTopic) {
            groqResult.followUpEligible = true;
            groqResult.parentQuestion = activeQuestion.parentQuestion || activeQuestion.questionText;
          } else {
            groqResult.followUpEligible = false;
            groqResult.followUpType = null;
            groqResult.parentQuestion = null;
          }
        } else {
          // No follow-ups allowed for introduction/closing
          groqResult.followUpEligible = false;
          groqResult.followUpType = null;
          groqResult.parentQuestion = null;
        }

        // Call depthEngine to update database state and decisions log
        updateDepthState(interview, activeQuestion, groqResult, evaluation);

        // Call hiringSignalEngine to update evidence
        updateHiringSignal(interview, groqResult, evaluation);

        // Determine if Groq asked a follow-up
        if (groqResult.followUpEligible) {
          const parentQuestion = groqResult.parentQuestion || activeQuestion.parentQuestion || activeQuestion.questionText;
          const depth = (activeQuestion.followUpDepth || 0) + 1;

          // Splice a follow-up question
          const newFollowUpQuestion = {
            questionText: groqResult.question,
            stage: activeQuestion.stage, // keep previous stage
            topic: groqResult.topic || '',
            difficulty: interview.difficultyState.currentDifficulty, // Set to system difficulty
            reasoning: groqResult.reasoning || '',
            isFollowUp: true,
            followUpEligible: groqResult.followUpEligible || false,
            extractedMetadata: groqResult.extractedMetadata || {},
            followUpType: groqResult.followUpType || 'clarification',
            parentQuestion,
            followUpDepth: depth,
            transitionText: groqResult.transitionText || '',
            templateId: activeQuestion.templateId || ''
          };
          
          interview.questionsQueue.splice(nextIdx, 0, newFollowUpQuestion);
          interview.totalQuestions += 1;
          
          // Re-fetch next question as the follow-up
          nextQuestion = interview.questionsQueue[nextIdx];
          interview.currentStage = activeQuestion.stage; // Lock stage
        } else {
          // No follow-up or limit reached: proceed with transition to next pre-planned question
          nextQuestion.questionText = groqResult.question;
          nextQuestion.topic = groqResult.topic || '';
          nextQuestion.difficulty = interview.difficultyState.currentDifficulty; // Set to system difficulty
          nextQuestion.reasoning = groqResult.reasoning || '';
          nextQuestion.followUpEligible = groqResult.followUpEligible || false;
          nextQuestion.extractedMetadata = groqResult.extractedMetadata || {};
          nextQuestion.followUpType = '';
          nextQuestion.parentQuestion = '';
          nextQuestion.followUpDepth = 0;
          nextQuestion.templateId = selectedTemplate ? selectedTemplate.templateId : '';
          
          // Stage transition check: if stage shifts, fetch transition statement
          let transitionText = '';
          if (nextQuestion.stage !== activeQuestion.stage) {
            transitionText = getTransitionStatement(nextQuestion.stage);
            interview.currentStage = nextQuestion.stage;
          }
          nextQuestion.transitionText = groqResult.transitionText || transitionText || '';
          
          interview.questionsQueue[nextIdx] = nextQuestion;
        }
      }
    }

    await interview.save();

    if (isCompleted) {
      const reportEngine = require('../services/reportEngine');
      reportEngine.generateReport(interview._id).catch(err => {
        console.error('[interviewController] Async report generation failed:', err);
      });
    }

    return successResponse(res, 200, 'Response recorded successfully.', {
      isCompleted,
      nextQuestion: nextQuestion ? nextQuestion.questionText : null,
      nextQuestionStage: nextQuestion ? nextQuestion.stage : null,
      nextQuestionTransition: nextQuestion ? nextQuestion.transitionText : null,
      transitionText: nextQuestion ? nextQuestion.transitionText : '',
      currentQuestionIndex: interview.currentQuestionIndex,
      totalQuestions: interview.totalQuestions,
      status: interview.status,
      transcriptText: finalAnswerText
    });
  } catch (error) {
    console.error('[submitAnswer]', error);
    return errorResponse(res, 500, 'Failed to submit response. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Update session status (pause / complete status updates)
// @route   POST /api/interviews/:id/status
// @access  Private
// ─────────────────────────────────────────────────────────────
const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'in_progress', 'paused', 'completed'

    const allowedStatuses = ['in_progress', 'paused', 'completed'];
    if (!allowedStatuses.includes(status)) {
      return errorResponse(res, 400, 'Invalid status update request.');
    }

    const interview = await Interview.findById(id);
    if (!interview) {
      return errorResponse(res, 404, 'Interview session not found.');
    }

    if (interview.userId.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Unauthorized.');
    }

    interview.status = status;
    if (status === 'completed') {
      interview.completedAt = new Date();
    }

    await interview.save();

    if (status === 'completed') {
      const reportEngine = require('../services/reportEngine');
      reportEngine.generateReport(interview._id).catch(err => {
        console.error('[interviewController] Async report generation failed:', err);
      });
    }

    return successResponse(res, 200, `Session status updated to ${status}.`, {
      interview
    });
  } catch (error) {
    console.error('[updateStatus]', error);
    return errorResponse(res, 500, 'Failed to update interview status.');
  }
};

const getInterviewHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const { search, type, dateRange } = req.query;

    const query = {
      userId: req.user.id,
      status: 'completed'
    };

    if (search && search.trim() !== '') {
      query.role = { $regex: search.trim(), $options: 'i' };
    }

    if (type && type !== 'all') {
      query.interviewType = type;
    }

    if (dateRange && dateRange !== 'all') {
      const now = new Date();
      if (dateRange === '7days') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        query.completedAt = { $gte: sevenDaysAgo };
      } else if (dateRange === '30days') {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        query.completedAt = { $gte: thirtyDaysAgo };
      }
    }

    const totalCount = await Interview.countDocuments(query);
    const interviews = await Interview.find(query)
      .sort({ completedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reportId', 'overallScore feedback status');

    const totalPages = Math.ceil(totalCount / limit);

    return successResponse(res, 200, 'Interview history retrieved.', {
      interviews,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('[getInterviewHistory] Error:', error);
    return errorResponse(res, 500, 'Failed to fetch interview history.');
  }
};

const getInterviewById = async (req, res) => {
  try {
    const { id } = req.params;
    const interview = await Interview.findById(id).populate('reportId');
    if (!interview) {
      return errorResponse(res, 404, 'Interview session not found.');
    }

    if (interview.userId.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Unauthorized access to session details.');
    }

    return successResponse(res, 200, 'Interview details retrieved.', { interview });
  } catch (error) {
    console.error('[getInterviewById] Error:', error);
    return errorResponse(res, 500, 'Failed to fetch interview.');
  }
};

/**
 * Internal logger helper
 */
const trackEngineEvent = (eventName, payload) => {
  console.log(`[Interview Engine Event] "${eventName}"`, {
    ...payload,
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  createInterview,
  getActiveInterview,
  submitAnswer,
  updateStatus,
  getInterviewHistory,
  getInterviewById
};
