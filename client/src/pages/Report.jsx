import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Loader from '../components/ui/Loader';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import {
  RiBarChartLine,
  RiFileList3Line,
  RiSparklingLine,
  RiArrowLeftLine,
  RiAwardLine,
  RiCheckDoubleLine,
  RiCloseCircleLine,
  RiCompassLine,
  RiLightbulbLine,
  RiPlayLine
} from 'react-icons/ri';

/**
 * Report — Polished dynamic report auditing candidate session performance.
 */
const Report = () => {
  const { id } = useParams(); // Report ID
  const navigate = useNavigate();
  const toast = useToast();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/reports/${id}`);
      if (res.data?.success) {
        setReport(res.data.data.report);
      } else {
        throw new Error(res.data?.message || 'Failed to fetch report.');
      }
    } catch (err) {
      console.error('[fetchReport]', err);
      setError('Could not retrieve report analysis. Make sure you own this session.');
      toast.error('Failed to load report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchReport();
    }
  }, [id]);

  // Handle auto polling if report is in 'generating' state
  useEffect(() => {
    let pollInterval = null;
    if (report && report.status === 'generating') {
      pollInterval = setInterval(async () => {
        try {
          const res = await api.get(`/reports/${id}`);
          if (res.data?.success && res.data.data.report.status !== 'generating') {
            setReport(res.data.data.report);
            toast.success('AI Report Auditing completed!');
            clearInterval(pollInterval);
          }
        } catch (err) {
          console.error('Polling report error:', err);
        }
      }, 5000); // check every 5s
    }
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [report, id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="min-h-[70vh] flex flex-col justify-center items-center gap-4">
          <Loader size="lg" />
          <p className="text-sm text-gray-400">Auditing session performance data...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !report) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto py-12">
          <Card className="border-red-100 bg-red-50/10 p-8 text-center space-y-4">
            <RiCloseCircleLine className="text-4xl text-red-500 mx-auto" />
            <p className="text-sm text-red-600 font-semibold">{error || 'Report not found.'}</p>
            <div className="flex justify-center gap-3">
              <Button size="sm" variant="secondary" onClick={() => navigate('/dashboard/interviews')}>
                <RiArrowLeftLine className="mr-1" />
                Back to Dashboard
              </Button>
              <Button size="sm" onClick={fetchReport}>
                Retry Load
              </Button>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Handle generating status UI
  if (report.status === 'generating') {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto py-16 text-center space-y-6">
          <Loader size="lg" />
          <div className="space-y-2">
            <Badge variant="warning" size="md" dot>Generating Report</Badge>
            <h1 className="text-lg font-bold text-gray-800">AI Evaluator is Auditing Your Answers</h1>
            <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
              We are scoring communication fluency, assessing technical constraints, and compiling personalized roadmaps. This takes up to 30 seconds.
            </p>
          </div>
          <div className="flex justify-center gap-2 pt-4">
            <Button size="sm" variant="secondary" onClick={() => navigate('/dashboard/interviews')}>
              View History List
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Handle failed status UI
  if (report.status === 'failed') {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto py-12">
          <Card className="border-red-100 bg-red-50/10 p-8 text-center space-y-4">
            <RiCloseCircleLine className="text-4xl text-red-500 mx-auto" />
            <h2 className="text-base font-bold text-red-700">Report Generation Failed</h2>
            <p className="text-xs text-gray-500 leading-relaxed">
              The AI was unable to compile scores for this session, likely due to an empty transcript, missing responses, or a service timeout. You can still retry or retake the interview.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button size="sm" variant="secondary" onClick={() => navigate(`/dashboard/interviews`)}>
                Back to Dashboard
              </Button>
              <Button size="sm" onClick={() => navigate(`/dashboard/interviews/${report.interviewId}`)}>
                View Replay logs
              </Button>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const isTechnical = report.technicalScore !== null;
  const scoreBreakdown = [
    { label: 'Communication Index', score: report.communicationScore },
    ...(isTechnical ? [{ label: 'Technical Depth', score: report.technicalScore }] : []),
    { label: 'Confidence & Delivery', score: report.confidenceScore },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 px-4 pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-gray-100 pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="success" dot>Audit Completed</Badge>
              <Link to={`/dashboard/interviews/${report.interviewId}`}>
                <span className="text-xs text-gray-400 hover:text-emerald-700 transition-colors flex items-center gap-1">
                  <RiPlayLine className="text-sm" />
                  Go to Replay Room
                </span>
              </Link>
            </div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">AI Evaluation Report</h1>
            <p className="text-xs text-gray-400">
              Generated on {new Date(report.createdAt).toLocaleDateString('en-US', { dateStyle: 'long' })}
            </p>
          </div>
          <div className="text-left sm:text-right flex items-center sm:block gap-3.5">
            <div className="text-right">
              <p className="text-3xl font-extrabold text-emerald-600 leading-none">
                {report.overallScore !== null ? `${report.overallScore}` : '—'}
              </p>
              <p className="text-[10px] font-semibold text-gray-400 mt-1.5 uppercase tracking-wider">Overall Grade</p>
            </div>
          </div>
        </div>

        {/* Dynamic score breakdown cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {scoreBreakdown.map((cat, idx) => (
            <Card key={idx} variant="bordered" padding="sm" className="bg-white">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{cat.label}</p>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-extrabold text-emerald-700">{cat.score ?? '—'}</span>
                <span className="text-xs text-gray-400 font-medium">/ 100</span>
              </div>
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-3">
                <div 
                  className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                  style={{ width: `${cat.score ?? 0}%` }}
                />
              </div>
            </Card>
          ))}
        </div>

        {/* Two-Column Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Overall Summary & Strengths/Weaknesses */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* 1. Overall Audit Summary */}
            <Card variant="bordered" padding="md">
              <div className="flex items-center gap-2 mb-4">
                <RiFileList3Line className="text-emerald-700 text-lg" />
                <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Audit summary</h2>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                {report.feedback || 'No summary feedback was compiled.'}
              </p>
            </Card>

            {/* 2. Strengths & Weaknesses Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Strengths */}
              <Card variant="bordered" padding="md">
                <div className="flex items-center gap-2 mb-4 border-b border-gray-50 pb-2">
                  <RiAwardLine className="text-emerald-700 text-lg" />
                  <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Key Strengths</h3>
                </div>
                {report.strengths && report.strengths.length > 0 ? (
                  <ul className="space-y-3">
                    {report.strengths.map((str, sIdx) => (
                      <li key={sIdx} className="text-xs text-gray-600 flex items-start gap-2 leading-relaxed">
                        <RiCheckDoubleLine className="text-emerald-600 mt-0.5 flex-shrink-0" />
                        {str}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400">No positive patterns were detected.</p>
                )}
              </Card>

              {/* Weaknesses */}
              <Card variant="bordered" padding="md">
                <div className="flex items-center gap-2 mb-4 border-b border-gray-50 pb-2">
                  <RiCloseCircleLine className="text-amber-600 text-lg" />
                  <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Growth Areas</h3>
                </div>
                {report.weaknesses && report.weaknesses.length > 0 ? (
                  <ul className="space-y-3">
                    {report.weaknesses.map((weak, wIdx) => (
                      <li key={wIdx} className="text-xs text-gray-600 flex items-start gap-2 leading-relaxed">
                        <RiSparklingLine className="text-amber-500 mt-0.5 flex-shrink-0" />
                        {weak}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400">No weaknesses were recorded.</p>
                )}
              </Card>
            </div>

            {/* 3. Actionable Recommendations */}
            {report.recommendations && report.recommendations.length > 0 && (
              <Card variant="bordered" padding="md">
                <div className="flex items-center gap-2 mb-4">
                  <RiLightbulbLine className="text-emerald-700 text-lg" />
                  <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Recommendations</h2>
                </div>
                <div className="space-y-2.5">
                  {report.recommendations.map((rec, rIdx) => (
                    <div key={rIdx} className="text-xs text-gray-600 bg-emerald-50/10 border border-emerald-100/40 rounded-lg p-3 leading-relaxed">
                      <span className="font-semibold text-emerald-800">Action Plan #{rIdx + 1}:</span> {rec}
                    </div>
                  ))}
                </div>
              </Card>
            )}

          </div>

          {/* Right Column: Readiness Assessment & Roadmap */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* 1. Readiness Assessment */}
            {report.readinessAssessment && (
              <Card variant="bordered" padding="md" className="bg-emerald-50/20 border-emerald-100/50">
                <div className="flex items-center gap-2 mb-3">
                  <RiCompassLine className="text-emerald-700 text-lg" />
                  <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Readiness Audit</h3>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {report.readinessAssessment}
                </p>
              </Card>
            )}

            {/* 2. Improvement Roadmap */}
            {report.improvementRoadmap && (
              <Card variant="bordered" padding="md" className="space-y-5 bg-white">
                <div className="flex items-center gap-2 border-b border-gray-50 pb-2">
                  <RiBarChartLine className="text-emerald-700 text-lg" />
                  <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Improvement Roadmap</h3>
                </div>
                
                {/* Immediate */}
                {report.improvementRoadmap.immediate && report.improvementRoadmap.immediate.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-bold uppercase text-red-600 tracking-wider">Immediate Actions</h4>
                    <ul className="space-y-1.5 pl-1">
                      {report.improvementRoadmap.immediate.map((item, idx) => (
                        <li key={idx} className="text-xs text-gray-600 leading-normal flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0 mt-1.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Short-Term */}
                {report.improvementRoadmap.shortTerm && report.improvementRoadmap.shortTerm.length > 0 && (
                  <div className="space-y-2 border-t border-gray-50 pt-3">
                    <h4 className="text-[10px] font-bold uppercase text-amber-600 tracking-wider">Short-Term Goals</h4>
                    <ul className="space-y-1.5 pl-1">
                      {report.improvementRoadmap.shortTerm.map((item, idx) => (
                        <li key={idx} className="text-xs text-gray-600 leading-normal flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0 mt-1.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Long-Term */}
                {report.improvementRoadmap.longTerm && report.improvementRoadmap.longTerm.length > 0 && (
                  <div className="space-y-2 border-t border-gray-50 pt-3">
                    <h4 className="text-[10px] font-bold uppercase text-blue-600 tracking-wider">Long-Term Growth</h4>
                    <ul className="space-y-1.5 pl-1">
                      {report.improvementRoadmap.longTerm.map((item, idx) => (
                        <li key={idx} className="text-xs text-gray-600 leading-normal flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              </Card>
            )}

            {/* Replay action */}
            <div className="text-center pt-2">
              <Link to={`/dashboard/interviews/${report.interviewId}`}>
                <Button size="md" variant="secondary" className="w-full flex items-center justify-center gap-1.5">
                  <RiPlayLine className="text-base" />
                  Chronological Replay
                </Button>
              </Link>
            </div>

          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Report;
