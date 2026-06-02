const User = require('../models/User');
const Interview = require('../models/Interview');
const Report = require('../models/Report');
const Resume = require('../models/Resume');

/**
 * Aggregates all user performance, statistics, and resume details into a single payload.
 *
 * @param {string} userId - The unique identifier of the authenticated user
 * @returns {Promise<Object>} The compiled dashboard overview data
 */
const getDashboardData = async (userId) => {
  // 1. Fetch user profile context
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found.');
  }

  // 2. Fetch all interviews (sorted descending by creation time)
  const interviews = await Interview.find({ userId }).sort({ createdAt: -1 });

  // 3. Filter completed sessions
  const completedInterviews = interviews.filter(i => i.status === 'completed');
  const completedCount = completedInterviews.length;

  // 4. Compute scoring metrics
  let averageScore = 0;
  let bestScore = 0;
  let latestScore = 0;

  if (completedCount > 0) {
    const scores = completedInterviews.map(i => i.overallScore || 0);
    const totalScore = scores.reduce((sum, score) => sum + score, 0);
    averageScore = Math.round(totalScore / completedCount);
    bestScore = Math.max(...scores);
    
    // The first completed interview in our list is the latest completed
    latestScore = completedInterviews[0].overallScore || 0;
  }

  // 5. Compute interview statistics
  const totalInterviews = interviews.length;
  const technicalInterviews = interviews.filter(i => i.interviewType === 'technical').length;
  const hrInterviews = interviews.filter(i => i.interviewType === 'hr').length;

  let totalPracticeTime = 0; // in seconds
  let totalQuestions = 0;

  interviews.forEach(interview => {
    (interview.timeline || []).forEach(item => {
      if (item.answerDuration) {
        totalPracticeTime += item.answerDuration;
      }
      totalQuestions += 1;
    });
  });

  const averageDuration = totalQuestions > 0 ? Math.round(totalPracticeTime / totalQuestions) : 0; // in seconds per question

  // 6. Map recent 5 interviews
  const recentInterviews = interviews.slice(0, 5).map(i => ({
    _id: i._id,
    interviewType: i.interviewType,
    role: i.role,
    status: i.status,
    overallScore: i.overallScore,
    createdAt: i.createdAt,
    completedAt: i.completedAt,
    reportId: i.reportId
  }));

  // 7. Query active resume metadata
  const resume = await Resume.findOne({ userId, isActive: true });
  let resumeStatus = { uploaded: false };

  if (resume) {
    resumeStatus = {
      uploaded: true,
      fileName: resume.fileName,
      uploadedAt: resume.uploadedAt || resume.createdAt,
      skillsCount: resume.parsedData?.skills?.length || 0,
      projectsCount: resume.parsedData?.projects?.length || 0,
      skills: (resume.parsedData?.skills || []).slice(0, 10),
      projects: (resume.parsedData?.projects || []).map(p => p.name).filter(Boolean)
    };
  }

  // 8. Fetch completed reports to extract strengths & weaknesses
  const reports = await Report.find({ userId, status: 'completed' });

  // 9. Strengths Aggregation
  const strengthsMap = {};
  
  // Aggregate from report feedback
  reports.forEach(r => {
    (r.strengths || []).forEach(s => {
      const cleaned = s.trim();
      if (cleaned) {
        strengthsMap[cleaned] = (strengthsMap[cleaned] || 0) + 1;
      }
    });
  });
  
  // Aggregate from adaptive stats
  interviews.forEach(i => {
    const strongList = i.adaptiveStats?.strongTopics || i.difficultyState?.strongTopics || [];
    strongList.forEach(t => {
      const cleaned = t.trim();
      if (cleaned) {
        strengthsMap[cleaned] = (strengthsMap[cleaned] || 0) + 1;
      }
    });
  });

  const aggregatedStrengths = Object.keys(strengthsMap)
    .map(name => ({ name, count: strengthsMap[name] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // 10. Weaknesses Aggregation
  const weaknessesMap = {};
  
  // Aggregate from report feedback
  reports.forEach(r => {
    (r.weaknesses || []).forEach(w => {
      const cleaned = w.trim();
      if (cleaned) {
        weaknessesMap[cleaned] = (weaknessesMap[cleaned] || 0) + 1;
      }
    });
  });
  
  // Aggregate from adaptive stats
  interviews.forEach(i => {
    const weakList = i.adaptiveStats?.weakTopics || i.difficultyState?.weakTopics || [];
    weakList.forEach(t => {
      const cleaned = t.trim();
      if (cleaned) {
        weaknessesMap[cleaned] = (weaknessesMap[cleaned] || 0) + 1;
      }
    });
  });

  const aggregatedWeaknesses = Object.keys(weaknessesMap)
    .map(name => ({ name, count: weaknessesMap[name] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // 11. Dynamic Recommendation Engine
  const recommendations = [];

  if (completedCount === 0) {
    recommendations.push({
      text: 'Start your first Technical Mock Interview to establish your initial preparation baseline.',
      actionText: 'Practice Technical',
      actionPath: '/interview/setup?type=technical',
      type: 'technical'
    });

    if (!resumeStatus.uploaded) {
      recommendations.push({
        text: 'Upload your resume to allow the AI to ask personalized, resume-focused questions.',
        actionText: 'Upload Resume',
        actionPath: '/dashboard/resume',
        type: 'resume'
      });
    } else {
      recommendations.push({
        text: `Review focus skills parsed from your active resume: ${resumeStatus.skills.slice(0, 3).join(', ')}.`,
        actionText: 'View Resume',
        actionPath: '/dashboard/resume',
        type: 'resume'
      });
    }
  } else {
    // Priority 1: Focus on the top weak area flagged
    if (aggregatedWeaknesses.length > 0) {
      const topWeak = aggregatedWeaknesses[0].name;
      recommendations.push({
        text: `Review and practice questions on "${topWeak}" (identified as a recurring weakness in your feedback).`,
        actionText: 'Review Weak Area',
        actionPath: `/interview/setup?topic=${encodeURIComponent(topWeak)}`,
        type: 'review'
      });
    }

    // Priority 2: Address dipping performance scores
    const overallAvg = Math.round(completedInterviews.reduce((sum, i) => sum + (i.overallScore || 0), 0) / completedCount);
    if (latestScore < overallAvg) {
      recommendations.push({
        text: `Your last score (${latestScore}) was slightly below your average (${overallAvg}). Try a focused Technical Mock Interview to regain your momentum.`,
        actionText: 'Practice Now',
        actionPath: '/interview/setup?type=technical',
        type: 'technical'
      });
    }

    // Priority 3: Balance mock types (Tech vs HR ratio)
    if (technicalInterviews >= hrInterviews * 2) {
      recommendations.push({
        text: 'You have done mostly technical mock interviews. Complete an HR Behavioral Interview to improve your situational answering skills.',
        actionText: 'Practice HR',
        actionPath: '/interview/setup?type=hr',
        type: 'hr'
      });
    } else if (hrInterviews >= technicalInterviews * 2) {
      recommendations.push({
        text: 'You have practiced several HR interviews. Take a Technical Mock Interview to sharpen your database and architecture design.',
        actionText: 'Practice Technical',
        actionPath: '/interview/setup?type=technical',
        type: 'technical'
      });
    }

    // Priority 4: Upload resume if missing
    if (!resumeStatus.uploaded) {
      recommendations.push({
        text: 'Upload your resume to customize your interview questions based on actual projects and experience.',
        actionText: 'Upload Resume',
        actionPath: '/dashboard/resume',
        type: 'resume'
      });
    }

    // Fallback recommendation if less than 2 recommendations are compiled
    if (recommendations.length < 2) {
      recommendations.push({
        text: 'Your current preparation track is strong! Take a scenario-based interview to test your diagnostic and system profiling abilities.',
        actionText: 'Simulate Scenario',
        actionPath: '/interview/setup?stage=scenario_questions',
        type: 'technical'
      });
    }
  }

  return {
    user: {
      name: user.name,
      email: user.email
    },
    performance: {
      averageScore,
      bestScore,
      latestScore,
      interviewsCompleted: completedCount
    },
    statistics: {
      totalInterviews,
      technicalInterviews,
      hrInterviews,
      averageDuration,
      totalPracticeTime
    },
    recentInterviews,
    resumeStatus,
    strengths: aggregatedStrengths,
    weaknesses: aggregatedWeaknesses,
    recommendations: recommendations.slice(0, 3)
  };
};

module.exports = {
  getDashboardData
};
