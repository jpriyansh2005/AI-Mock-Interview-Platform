import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Loader from '../components/ui/Loader';
import { useToast } from '../context/ToastContext';
import { useInterviewSetup } from '../context/InterviewSetupContext';
import api from '../services/api';
import {
  RiCalendarLine,
  RiTimeLine,
  RiAwardLine,
  RiArrowLeftLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiFileList3Line,
  RiRefreshLine,
  RiUserVoiceLine,
  RiRobotLine,
  RiSparklingLine,
  RiCodeBoxLine,
  RiCheckDoubleLine
} from 'react-icons/ri';

/**
 * InterviewReplay — Detailed chronological question-by-question review page.
 */
const InterviewReplay = () => {
  const { interviewId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { clearSetup, updateSetupState } = useInterviewSetup();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Track which question indices are expanded
  const [expandedItems, setExpandedItems] = useState({});

  const fetchInterviewDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/interviews/${interviewId}`);
      if (res.data?.success) {
        setInterview(res.data.data.interview);
        
        // Expand the first question by default for better UX
        setExpandedItems({ 0: true });
      } else {
        throw new Error(res.data?.message || 'Failed to fetch interview details.');
      }
    } catch (err) {
      console.error('[fetchInterviewDetails]', err);
      setError('Could not retrieve interview details. Make sure you own this session.');
      toast.error('Failed to load interview replay.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (interviewId) {
      fetchInterviewDetails();
    }
  }, [interviewId]);

  const toggleExpand = (idx) => {
    setExpandedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const handleRetake = () => {
    if (!interview) return;
    clearSetup();
    updateSetupState({
      interviewType: interview.interviewType,
      role: interview.role || '',
      duration: String(interview.duration),
      currentStep: 4 // Redirect straight to Step 4 (Resume uploading)
    });
    toast.success('Interview settings pre-filled! Start when ready.');
    navigate('/interview/setup');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center gap-4">
        <Loader size="lg" />
        <p className="text-sm text-gray-400">Loading interview replay room...</p>
      </div>
    );
  }

  if (error || !interview) {
    return (
      <PageContainer title="Session Replay">
        <Card className="border-red-100 bg-red-50/10 p-8 text-center max-w-xl mx-auto space-y-4">
          <p className="text-sm text-red-600 font-semibold">{error || 'Session not found.'}</p>
          <div className="flex justify-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => navigate('/dashboard/interviews')}>
              <RiArrowLeftLine className="mr-1" />
              Back to History
            </Button>
            <Button size="sm" onClick={fetchInterviewDetails}>
              Retry Load
            </Button>
          </div>
        </Card>
      </PageContainer>
    );
  }

  const timeline = interview.timeline || [];
  const followUpCount = timeline.filter(t => t.followUpQuestion).length;
  const originalQuestionsCount = timeline.length - followUpCount;
  const overallScore = interview.reportId?.overallScore || interview.overallScore;

  return (
    <PageContainer
      title="Interview Replay Room"
      subtitle="Analyze your performance, view granular suggestions, and study recommended professional answers."
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => navigate('/dashboard/interviews')}
            className="flex items-center gap-1"
          >
            <RiArrowLeftLine className="text-base" />
            Back to History
          </Button>
          
          <Button
            variant="ghost"
            onClick={handleRetake}
            className="text-gray-500 hover:text-emerald-700 hover:bg-emerald-50/50"
          >
            <RiRefreshLine className="text-base mr-1" />
            Retake Interview
          </Button>
        </div>
      }
    >
      <div className="space-y-6 max-w-4xl mx-auto">

        {/* 1. OVERVIEW SUMMARY CARD */}
        <Card variant="bordered" className="bg-white border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
            
            {/* Left Columns: Basic metadata details */}
            <div className="md:col-span-3 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={interview.interviewType === 'technical' ? 'technical' : 'hr'}>
                  {interview.interviewType === 'technical' ? 'Technical Round' : 'HR & Behavioral'}
                </Badge>
                <Badge variant="success">Completed</Badge>
                {interview.reportId && (
                  <Link to={`/report/${interview.reportId._id || interview.reportId}`}>
                    <span className="text-xs text-emerald-700 font-semibold hover:underline flex items-center gap-1 ml-2">
                      <RiFileList3Line className="text-sm" />
                      View Full Analysis Report
                    </span>
                  </Link>
                )}
              </div>

              <div className="space-y-1">
                <h2 className="text-lg font-bold text-gray-800 tracking-tight">
                  {interview.role || (interview.interviewType === 'technical' ? 'Software Engineer' : 'Human Resources Candidate')}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <RiCalendarLine className="text-sm" />
                    {formatDate(interview.completedAt || interview.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <RiTimeLine className="text-sm" />
                    {interview.duration} Min Duration Set
                  </span>
                </div>
              </div>

              {/* Quick Summary Metrics */}
              <div className="grid grid-cols-3 gap-4 border-t border-gray-100 pt-4 text-left">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Timeline Items</p>
                  <p className="text-sm font-bold text-gray-700">{timeline.length}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Follow-Ups Asked</p>
                  <p className="text-sm font-bold text-gray-700">{followUpCount}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Average Duration</p>
                  <p className="text-sm font-bold text-gray-700">
                    {timeline.length > 0
                      ? Math.round(timeline.reduce((acc, curr) => acc + (curr.answerDuration || 0), 0) / timeline.length)
                      : 0}s / Q
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Large Overall Score block */}
            <div className="flex flex-col items-center justify-center text-center p-4 bg-emerald-50/40 rounded-xl border border-emerald-100/50 h-full">
              <RiAwardLine className="text-3xl text-emerald-700 mb-1" />
              <p className="text-[10px] font-semibold text-emerald-800/70 uppercase tracking-widest">Overall Score</p>
              <p className="text-3xl font-extrabold text-emerald-700 mt-1">
                {overallScore !== null && overallScore !== undefined ? `${overallScore}/100` : '—'}
              </p>
              {interview.reportId && (
                <Link to={`/report/${interview.reportId._id || interview.reportId}`} className="mt-3">
                  <Button size="sm" variant="primary" className="text-xs">
                    View Report
                  </Button>
                </Link>
              )}
            </div>

          </div>
        </Card>

        {/* 2. CHRONOLOGICAL TIMELINE HEADER */}
        <div className="flex items-center gap-2 px-1">
          <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Chronological Replay</h3>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* 3. QUESTION-BY-QUESTION REVIEW LOGS */}
        {timeline.length === 0 ? (
          <Card className="py-12 text-center text-gray-400">
            No questions timeline was recorded for this interview session.
          </Card>
        ) : (
          <div className="space-y-4">
            {timeline.map((item, idx) => {
              const isExpanded = expandedItems[idx];
              const score = item.confidenceScore;
              
              return (
                <Card
                  key={item._id || idx}
                  variant="bordered"
                  className={`transition-all duration-200 bg-white border-gray-200/80 hover:border-gray-300 shadow-sm ${
                    isExpanded ? 'ring-1 ring-emerald-500/25 border-emerald-500/30' : ''
                  }`}
                >
                  
                  {/* Collapsible Card Header Header */}
                  <div
                    onClick={() => toggleExpand(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExpand(idx);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-emerald-700/20 rounded-t-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6.5 h-6.5 rounded-lg bg-gray-100 border border-gray-200/60 flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0">
                        {idx + 1}
                      </span>
                      
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-gray-700 truncate max-w-md sm:max-w-xl">
                          {item.questionText}
                        </h4>
                        
                        <div className="flex items-center gap-2 mt-1 flex-wrap text-[10px] font-semibold uppercase text-gray-400 tracking-wider">
                          <span className="text-gray-400">{item.stage || 'Q Round'}</span>
                          {item.topic && (
                            <>
                              <span className="text-gray-300">•</span>
                              <span className="text-emerald-700/80">{item.topic}</span>
                            </>
                          )}
                          {item.difficulty && (
                            <>
                              <span className="text-gray-300">•</span>
                              <span className={
                                item.difficulty === 'hard' ? 'text-red-600' : item.difficulty === 'easy' ? 'text-blue-600' : 'text-amber-600'
                              }>
                                {item.difficulty}
                              </span>
                            </>
                          )}
                          {item.followUpQuestion && (
                            <Badge variant="warning" className="text-[9px] px-1 py-0 rounded">Follow-Up</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      {score !== null && score !== undefined && (
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                          {score}/100
                        </span>
                      )}
                      
                      {isExpanded ? (
                        <RiArrowUpSLine className="text-lg text-gray-400" />
                      ) : (
                        <RiArrowDownSLine className="text-lg text-gray-400" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Body Content */}
                  {isExpanded && (
                    <div className="border-t border-gray-100/80 p-5 space-y-6 text-left animate-slideDown">
                      
                      {/* Sub-section A: Question Text */}
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                          <RiRobotLine className="text-sm" />
                          Interviewer Question
                        </p>
                        <p className="text-sm text-gray-800 font-semibold bg-gray-50/60 p-3 rounded-lg border border-gray-100 leading-relaxed">
                          {item.questionText}
                        </p>
                      </div>

                      {/* Sub-section B: Student Response Transcript */}
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                          <RiUserVoiceLine className="text-sm" />
                          Your Verbal Answer
                        </p>
                        <p className="text-sm text-gray-700 italic bg-gray-50/30 p-3 rounded-lg border border-gray-100 leading-relaxed">
                          {item.candidateAnswer || '[No verbal response captured / empty transcript]'}
                        </p>
                        <p className="text-[10px] text-gray-400 pl-1">
                          Speech Answer Duration: <span className="font-semibold">{item.answerDuration || 0}s</span>
                        </p>
                      </div>

                      {/* Sub-section C: AI Feedback, Strengths, Weaknesses */}
                      {(item.aiSuggestion || (item.strengths && item.strengths.length > 0) || (item.improvements && item.improvements.length > 0)) && (
                        <div className="space-y-3 bg-emerald-50/10 border border-emerald-100/50 p-4 rounded-xl">
                          <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest flex items-center gap-1.5">
                            <RiSparklingLine className="text-sm text-emerald-700" />
                            AI Coaching Feedback
                          </p>
                          
                          {item.aiSuggestion && (
                            <p className="text-xs text-gray-600 leading-relaxed">
                              {item.aiSuggestion}
                            </p>
                          )}

                          {/* Strengths & Improvements checklists */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            {/* Strengths */}
                            {item.strengths && item.strengths.length > 0 && (
                              <div className="space-y-1.5">
                                <h5 className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">What You Did Well</h5>
                                <ul className="space-y-1">
                                  {item.strengths.map((str, sIdx) => (
                                    <li key={sIdx} className="text-xs text-gray-600 flex items-start gap-1.5 leading-snug">
                                      <RiCheckDoubleLine className="text-emerald-500 mt-0.5 flex-shrink-0 text-sm" />
                                      {str}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Improvements */}
                            {item.improvements && item.improvements.length > 0 && (
                              <div className="space-y-1.5">
                                <h5 className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">How to Refine</h5>
                                <ul className="space-y-1">
                                  {item.improvements.map((imp, iIdx) => (
                                    <li key={iIdx} className="text-xs text-gray-600 flex items-start gap-1.5 leading-snug">
                                      <RiRefreshLine className="text-amber-500 mt-0.5 flex-shrink-0 text-xs" />
                                      {imp}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Sub-section D: AI Recommended Professional Answer */}
                      {item.idealAnswer && (
                        <div className="space-y-2 bg-gray-50 border border-gray-200/80 p-4 rounded-xl">
                          <p className="text-[10px] font-bold text-gray-700 uppercase tracking-widest flex items-center gap-1.5">
                            <RiCodeBoxLine className="text-sm text-emerald-600" />
                            AI Recommended Professional Answer
                          </p>
                          <div className="text-xs text-gray-600 leading-relaxed space-y-2 font-medium">
                            {item.idealAnswer.split('\n').filter(Boolean).map((para, pIdx) => (
                              <p key={pIdx}>{para}</p>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  )}

                </Card>
              );
            })}
          </div>
        )}

      </div>
    </PageContainer>
  );
};

export default InterviewReplay;
