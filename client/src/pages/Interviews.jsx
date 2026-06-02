import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Loader from '../components/ui/Loader';
import { useToast } from '../context/ToastContext';
import { useInterviewSetup } from '../context/InterviewSetupContext';
import api from '../services/api';
import {
  RiSearchLine,
  RiCalendarLine,
  RiTimeLine,
  RiAwardLine,
  RiArrowRightLine,
  RiArrowLeftLine,
  RiRefreshLine,
  RiFileList3Line,
  RiHistoryLine
} from 'react-icons/ri';

/**
 * Interviews — Completed Past Interviews and Sessions History Page.
 */
const Interviews = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const { clearSetup, updateSetupState } = useInterviewSetup();

  // Filter States
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [page, setPage] = useState(1);

  // Data States
  const [interviews, setInterviews] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalCount: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch History API
  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/interviews/history', {
        params: {
          search,
          type,
          dateRange,
          page,
          limit: 10
        }
      });
      if (res.data?.success) {
        setInterviews(res.data.data.interviews);
        setPagination(res.data.data.pagination);
      } else {
        throw new Error(res.data?.message || 'Failed to retrieve history.');
      }
    } catch (err) {
      console.error('[fetchHistory]', err);
      setError('Could not load interview history. Please try again.');
      toast.error('Failed to load history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [search, type, dateRange, page]);

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleTypeChange = (newType) => {
    setType(newType);
    setPage(1);
  };

  const handleDateChange = (newDateRange) => {
    setDateRange(newDateRange);
    setPage(1);
  };

  const handleRetake = (interview) => {
    clearSetup();
    updateSetupState({
      interviewType: interview.interviewType,
      role: interview.role || '',
      duration: String(interview.duration),
      currentStep: 4 // Redirect straight to Step 4 (Resume uploading/review)
    });
    toast.success('Interview settings pre-filled! Start when ready.');
    navigate('/interview/setup');
  };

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
      title="Past Interviews"
      subtitle="Revisit previous mock sessions, analyze constructive recommendations, and practice again."
      action={
        <Button onClick={() => navigate('/interview/setup')}>
          New Interview Session
        </Button>
      }
    >
      <div className="space-y-6">
        
        {/* FILTERS & SEARCH HEADER */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md flex gap-2">
            <div className="relative flex-1">
              <RiSearchLine className="absolute left-3 top-2.5 text-gray-400 text-lg" />
              <input
                type="text"
                placeholder="Search by target role..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-all"
              />
            </div>
            <Button type="submit" size="sm">Search</Button>
          </form>

          {/* Filters controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Interview Type Selector */}
            <div className="flex items-center gap-1.5 bg-gray-100 p-0.5 rounded-lg border border-gray-200/50">
              <button
                onClick={() => handleTypeChange('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  type === 'all' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                All Rounds
              </button>
              <button
                onClick={() => handleTypeChange('technical')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  type === 'technical' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Technical
              </button>
              <button
                onClick={() => handleTypeChange('hr')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  type === 'hr' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                HR
              </button>
            </div>

            {/* Date Range Selector */}
            <select
              value={dateRange}
              onChange={(e) => handleDateChange(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-gray-200 rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            >
              <option value="all">All Time</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>
          </div>
        </div>

        {/* INTERVIEWS HISTORY CONTAINER */}
        {loading ? (
          <div className="py-20 flex flex-col justify-center items-center gap-4">
            <Loader size="lg" />
            <p className="text-sm text-gray-400">Loading your interview logs...</p>
          </div>
        ) : error ? (
          <Card className="border-red-100 bg-red-50/10 p-8 text-center max-w-xl mx-auto">
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <Button size="sm" onClick={fetchHistory} variant="outline">
              Try Again
            </Button>
          </Card>
        ) : interviews.length === 0 ? (
          <Card className="py-16 flex items-center justify-center">
            <EmptyState
              icon={<RiHistoryLine className="text-gray-300" />}
              title="No interviews found"
              description={
                search || type !== 'all' || dateRange !== 'all'
                  ? "We couldn't find any completed interviews matching your search parameters."
                  : "Complete your first interview session to begin generating your replay records."
              }
              action={
                search || type !== 'all' || dateRange !== 'all' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSearchInput('');
                      setSearch('');
                      setType('all');
                      setDateRange('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => navigate('/interview/setup')}>
                    Start Your First Session
                  </Button>
                )
              }
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {/* List grid */}
            <div className="grid grid-cols-1 gap-4">
              {interviews.map((session) => {
                const score = session.reportId?.overallScore || session.overallScore;
                return (
                  <Card
                    key={session._id}
                    variant="bordered"
                    className="hover:shadow-sm transition-all border-gray-200/80 bg-white"
                  >
                    <CardBody className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
                      
                      {/* Left: Summary Info */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={session.interviewType === 'technical' ? 'technical' : 'hr'} size="sm">
                            {session.interviewType === 'technical' ? 'Technical Round' : 'HR Round'}
                          </Badge>
                          <Badge variant="success" size="sm">Completed</Badge>
                        </div>
                        
                        <h3 className="text-base font-bold text-gray-800 tracking-tight">
                          {session.role || (session.interviewType === 'technical' ? 'Software Engineer' : 'Human Resources Candidate')}
                        </h3>
                        
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <RiCalendarLine className="text-sm" />
                            {formatDate(session.completedAt || session.createdAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <RiTimeLine className="text-sm" />
                            {session.duration} Minutes
                          </span>
                          <span className="flex items-center gap-1">
                            <RiFileList3Line className="text-sm" />
                            {session.timeline?.length || 0} Questions
                          </span>
                        </div>
                      </div>

                      {/* Middle: Score representation */}
                      <div className="flex items-center gap-3.5 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 flex-shrink-0">
                        <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                          <RiAwardLine className="text-xl text-emerald-700" />
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Overall Score</p>
                          <p className="text-base font-bold text-emerald-700">
                            {score !== null && score !== undefined ? `${score}/100` : '—'}
                          </p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 border-gray-100 pt-4 md:pt-0 flex-shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/dashboard/interviews/${session._id}`)}
                          className="flex items-center gap-1"
                        >
                          View Replay
                          <RiArrowRightLine className="text-sm" />
                        </Button>
                        
                        {session.reportId && (
                          <Link to={`/report/${session.reportId._id || session.reportId}`}>
                            <Button variant="outline" size="sm">
                              View Report
                            </Button>
                          </Link>
                        )}
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRetake(session)}
                          className="text-gray-500 hover:text-emerald-700 hover:bg-emerald-50/50"
                        >
                          <RiRefreshLine className="text-base mr-1" />
                          Retake
                        </Button>
                      </div>

                    </CardBody>
                  </Card>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-gray-200 pt-4 mt-6 select-none">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="flex items-center gap-1.5"
                >
                  <RiArrowLeftLine className="text-base" />
                  Previous
                </Button>
                
                <span className="text-xs text-gray-500 font-medium">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((prev) => Math.min(pagination.totalPages, prev + 1))}
                  className="flex items-center gap-1.5"
                >
                  Next
                  <RiArrowRightLine className="text-base" />
                </Button>
              </div>
            )}
            
          </div>
        )}

      </div>
    </PageContainer>
  );
};

export default Interviews;
