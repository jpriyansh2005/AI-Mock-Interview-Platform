import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import EmptyState from '../components/ui/EmptyState';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Loader from '../components/ui/Loader';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import {
  RiFileList3Line,
  RiExternalLinkLine,
  RiCalendarLine,
  RiAwardLine
} from 'react-icons/ri';

/**
 * Reports — Dynamic list of completed mock interview reports and evaluations.
 */
const Reports = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/reports');
      if (res.data?.success) {
        setReports(res.data.data.reports);
      } else {
        throw new Error(res.data?.message || 'Failed to fetch reports list.');
      }
    } catch (err) {
      console.error('[fetchReports]', err);
      setError('Could not retrieve reports list. Please try again.');
      toast.error('Failed to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <PageContainer
      title="Interview Reports"
      subtitle="Analyze granular grades, audio transcription timelines, and feedback audits on your attempts."
    >
      <div className="space-y-6">
        
        {/* Analytics preview banner */}
        <Card variant="unstyled" className="bg-gray-50 border border-gray-200/80 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl">
          <div className="space-y-1 text-left">
            <div className="flex items-center gap-2">
              <Badge variant="info" size="sm">Audited Feedback</Badge>
              <span className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">Analytics Hub</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-800">Granular Skill Breakdown</h3>
            <p className="text-xs text-gray-400 max-w-xl leading-normal">
              Reports detail structural answers, technical accuracy, communication scores, confidence indices, and custom improvement roadmaps.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <Button size="sm" variant="secondary" onClick={() => navigate('/dashboard/interviews')}>
              Practice New Session
            </Button>
          </div>
        </Card>

        {/* Reports dynamic list */}
        {loading ? (
          <div className="py-20 flex flex-col justify-center items-center gap-4">
            <Loader size="lg" />
            <p className="text-sm text-gray-400">Loading your evaluation reports...</p>
          </div>
        ) : error ? (
          <Card className="border-red-100 bg-red-50/10 p-8 text-center max-w-xl mx-auto">
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <Button size="sm" onClick={fetchReports} variant="outline">
              Try Again
            </Button>
          </Card>
        ) : reports.length === 0 ? (
          <Card variant="bordered" className="py-12 flex items-center justify-center">
            <EmptyState
              icon={<RiFileList3Line />}
              title="No reports generated yet"
              description="Complete your first AI mock interview session to unlock detailed performance reports, grades, and roadmap guidelines."
              action={
                <Link to="/dashboard/interviews">
                  <Button size="sm">
                    Start Your First Session
                  </Button>
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {reports.map((report) => (
              <Card
                key={report._id}
                variant="bordered"
                className="hover:shadow-sm transition-all border-gray-200/80 bg-white"
              >
                <CardBody className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  
                  {/* Info Column */}
                  <div className="space-y-2.5 text-left flex-grow">
                    <div className="flex items-center gap-2 flex-wrap">
                      {report.interviewId?.interviewType && (
                        <Badge variant={report.interviewId.interviewType === 'technical' ? 'technical' : 'hr'} size="sm">
                          {report.interviewId.interviewType === 'technical' ? 'TECHNICAL' : 'HR BEHAVIORAL'}
                        </Badge>
                      )}
                      <Badge variant={report.status === 'completed' ? 'success' : report.status === 'generating' ? 'warning' : 'error'} size="sm">
                        {report.status === 'completed' ? 'Evaluation Audit Finished' : report.status === 'generating' ? 'Generating Audit...' : 'Audit Failed'}
                      </Badge>
                    </div>
                    
                    <h3 className="text-lg font-bold text-gray-800 tracking-tight">
                      {report.interviewId?.role || 'Software Engineer'}
                    </h3>
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <RiCalendarLine className="text-sm" />
                        Completed {formatDate(report.createdAt)}
                      </span>
                      <span className="h-3 w-px bg-gray-200" />
                      <span>{report.interviewId?.duration || 0} Minutes</span>
                      <span className="h-3 w-px bg-gray-200" />
                      <span>{report.interviewId?.timeline?.length || report.interviewId?.completedQuestions || 0} Questions</span>
                    </div>

                    {report.status === 'completed' && (
                      <div className="mt-3 pt-3 border-t border-gray-100 text-xs space-y-1.5">
                        <div className="flex items-start gap-1">
                          <span className="font-semibold text-emerald-700 shrink-0">Strength:</span>
                          <span className="text-gray-600">{report.strengths?.[0] || 'Good overall performance.'}</span>
                        </div>
                        <div className="flex items-start gap-1">
                          <span className="font-semibold text-amber-700 shrink-0">Needs Improvement:</span>
                          <span className="text-gray-600">{report.weaknesses?.[0] || 'Focus on depth and scenario structure.'}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Score Column */}
                  <div className="flex items-center gap-3 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                      <RiAwardLine className="text-xl text-emerald-700" />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Overall Score</p>
                      <p className="text-base font-bold text-emerald-700">
                        {report.overallScore !== null && report.overallScore !== undefined ? `${report.overallScore}/100` : '—'}
                      </p>
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex items-center gap-2 border-t md:border-t-0 border-gray-100 pt-4 md:pt-0 flex-shrink-0">
                    <Link to={`/report/${report._id}`}>
                      <Button variant="secondary" size="sm" className="flex items-center gap-1">
                        View Full Report
                        <RiExternalLinkLine className="text-sm" />
                      </Button>
                    </Link>
                  </div>

                </CardBody>
              </Card>
            ))}
          </div>
        )}

      </div>
    </PageContainer>
  );
};

export default Reports;
