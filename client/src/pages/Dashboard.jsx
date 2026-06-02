import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../context/DashboardContext';
import { 
  RiVideoLine, 
  RiFileList3Line, 
  RiArrowRightLine, 
  RiAwardLine, 
  RiLineChartLine, 
  RiPercentLine,
  RiCodeSSlashLine,
  RiUserVoiceLine,
  RiPieChartLine,
  RiSparklingLine,
  RiTimeLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiBookOpenLine,
  RiUploadCloudLine,
  RiFireLine,
  RiFileUserLine,
  RiArrowRightSLine
} from 'react-icons/ri';

/**
 * Dashboard — Personal AI Interview Preparation Command Center.
 */
const Dashboard = () => {
  const { dashboardData, dashboardLoading, refreshDashboardData } = useDashboard();
  const navigate = useNavigate();
  const [hoveredChartIdx, setHoveredChartIdx] = useState(null);

  // Safely trigger data refresh on load
  useEffect(() => {
    refreshDashboardData();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatPracticeTime = (seconds) => {
    if (!seconds) return '0 mins';
    const mins = Math.round(seconds / 60);
    if (mins < 60) return `${mins} mins`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
  };

  // Streak calculation from historical dates
  const calculateStreak = (interviews) => {
    if (!interviews || interviews.length === 0) return 0;
    const dates = interviews
      .map(i => new Date(i.completedAt || i.createdAt).toDateString());
    const uniqueDates = [...new Set(dates)].map(d => new Date(d));
    
    uniqueDates.sort((a, b) => b - a);
    
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastActiveDate = uniqueDates[0];
    if (!lastActiveDate) return 0;
    
    const diffToToday = Math.abs(today - lastActiveDate);
    const diffDays = Math.round(diffToToday / (1000 * 60 * 60 * 24));
    
    if (diffDays > 1) {
      return 0; // Streak broken (last practice was before yesterday)
    }
    
    streak = 1;
    let prevDate = lastActiveDate;
    
    for (let i = 1; i < uniqueDates.length; i++) {
      const diff = Math.abs(prevDate - uniqueDates[i]);
      const diffDays = Math.round(diff / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        streak++;
        prevDate = uniqueDates[i];
      } else if (diffDays > 1) {
        break;
      }
    }
    return streak;
  };

  // Dynamic Skill Estimator
  const estimateSkills = (strengths, weaknesses) => {
    let frontend = 75;
    let backend = 70;
    let communication = 78;
    let hr = 72;
    
    const isFrontend = (name) => /react|html|css|javascript|js|frontend|vue|angular|ui|ux/.test(name);
    const isBackend = (name) => /node|express|backend|mongo|sql|db|jwt|auth|docker|api|kubernetes/.test(name);
    const isComm = (name) => /communication|soft skill|presentation|verbal|explanation/.test(name);
    const isHr = (name) => /hr|behavioral|situational|career|conflict|teamwork/.test(name);
    
    (strengths || []).forEach(s => {
      const name = s.name.toLowerCase();
      const count = s.count || 1;
      if (isFrontend(name)) frontend += count * 3;
      if (isBackend(name)) backend += count * 3;
      if (isComm(name)) communication += count * 3;
      if (isHr(name)) hr += count * 3;
    });
    
    (weaknesses || []).forEach(w => {
      const name = w.name.toLowerCase();
      const count = w.count || 1;
      if (isFrontend(name)) frontend -= count * 4;
      if (isBackend(name)) backend -= count * 4;
      if (isComm(name)) communication -= count * 4;
      if (isHr(name)) hr -= count * 4;
    });
    
    return {
      frontend: Math.max(45, Math.min(98, frontend)),
      backend: Math.max(40, Math.min(98, backend)),
      communication: Math.max(50, Math.min(98, communication)),
      hr: Math.max(45, Math.min(98, hr))
    };
  };

  // Loading Skeleton State
  if (dashboardLoading || !dashboardData) {
    return (
      <PageContainer title="Command Center" subtitle="Loading your preparation workspace...">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
            <div className="h-40 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
            <div className="h-72 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
          </div>
          <div className="lg:col-span-1 space-y-6">
            <div className="h-44 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
            <div className="h-56 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
            <div className="h-48 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
          </div>
        </div>
      </PageContainer>
    );
  }

  // Extract variables
  const performance = dashboardData.performance || { averageScore: 0, bestScore: 0, latestScore: 0, interviewsCompleted: 0 };
  const statistics = dashboardData.statistics || { totalInterviews: 0, technicalInterviews: 0, hrInterviews: 0, averageDuration: 0, totalPracticeTime: 0 };
  const recentInterviews = dashboardData.recentInterviews || [];
  const resumeStatus = dashboardData.resumeStatus || { uploaded: false };
  const strengths = dashboardData.strengths || [];
  const weaknesses = dashboardData.weaknesses || [];
  const recommendations = dashboardData.recommendations || [];

  const completedCount = performance.interviewsCompleted;
  const streakDays = calculateStreak(recentInterviews);
  const skillsProgress = estimateSkills(strengths, weaknesses);

  // 1. Calculate readiness score and weekly progression change
  const readinessScore = completedCount > 0 ? performance.averageScore : 0;
  
  // Weekly change based on last 2 completed attempts
  let weeklyChange = 0;
  const completedSess = [...recentInterviews]
    .filter(i => i.status === 'completed')
    .reverse(); // old to new
  if (completedSess.length >= 2) {
    const latest = completedSess[completedSess.length - 1].overallScore || 0;
    const prev = completedSess[completedSess.length - 2].overallScore || 0;
    weeklyChange = latest - prev;
  }

  // Readiness circle values
  const radius = 45;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (readinessScore / 100) * circumference;

  // Score Trend Chart Compilation
  const chartData = [...recentInterviews]
    .filter(i => i.status === 'completed')
    .reverse() // chronological order
    .slice(-10) // last 10
    .map((item, idx) => ({
      label: item.role ? (item.role.length > 15 ? item.role.slice(0, 15) + '..' : item.role) : `Session ${idx + 1}`,
      score: item.overallScore || 0,
      date: formatDate(item.completedAt || item.createdAt)
    }));  return (
    <PageContainer
      title="Command Center"
      subtitle="Track active readiness scores, evaluate growth trends, and review coached suggestions."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* ── LEFT/MIDDLE AREA (MAIN CONTENT) ── */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* 1. HERO SECTION — INTERVIEW READINESS CENTER */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 text-white p-8 relative overflow-hidden shadow-xl min-h-[250px] flex items-center">
            <div className="absolute right-0 top-0 w-72 h-72 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10 w-full">
              {/* Left Side: Score metrics */}
              <div className="space-y-4 max-w-lg text-left">
                <div className="flex items-center gap-2">
                  <Badge variant="success" className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold" size="sm">
                    Interview Readiness Center
                  </Badge>
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    AI Coach: Active
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Interview Readiness Index</h3>
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl md:text-5xl font-black tracking-tight">{readinessScore}%</span>
                    {weeklyChange !== 0 && (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${weeklyChange >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                        {weeklyChange >= 0 ? `+${weeklyChange}%` : `${weeklyChange}%`} this week
                      </span>
                    )}
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed pt-1">
                    {completedCount === 0 
                      ? 'No readiness data compiled. Start practicing to generate your preparation diagnostics.'
                      : `You are performing at a solid level. Target goal: 90% (${Math.max(0, 90 - readinessScore)}% remaining). Focus on your weakest areas to boost your index.`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link to="/interview/setup">
                    <Button className="bg-white !text-slate-900 border-white hover:bg-slate-100 font-semibold shadow-sm hover:scale-[1.01] active:scale-[0.99]" size="sm">
                      Start Mock Interview
                    </Button>
                  </Link>
                  <Link to="/dashboard/reports">
                    <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-white/5" size="sm">
                      View Reports
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Right Side: Circular Gauge */}
              <div className="flex flex-col items-center justify-center bg-slate-800/40 border border-slate-800/80 rounded-xl p-4 md:p-5 flex-shrink-0 text-center min-w-[160px] mx-auto">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="48" cy="48" r={radius} className="text-slate-800" strokeWidth={strokeWidth} stroke="currentColor" fill="transparent" />
                    <circle 
                      cx="48" 
                      cy="48" 
                      r={radius} 
                      className="text-emerald-500 transition-all duration-700 ease-out" 
                      strokeWidth={strokeWidth} 
                      strokeDasharray={circumference} 
                      strokeDashoffset={strokeDashoffset} 
                      strokeLinecap="round" 
                      stroke="currentColor" 
                      fill="transparent" 
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                    <span className="text-xl font-black">{readinessScore}%</span>
                    <span className="text-[9px] text-slate-400 mt-1 uppercase font-bold tracking-wider">Readiness</span>
                  </div>
                </div>
                {completedCount > 0 && recentInterviews[0]?.role && (
                  <div className="mt-3 space-y-0.5">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wide">Last Target Role</span>
                    <span className="text-xs font-semibold text-emerald-400 truncate max-w-[130px] block">
                      {recentInterviews[0].role}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. STATISTICS OVERVIEW SECTION */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {/* Total Interviews */}
            <Card variant="bordered" className="p-4 bg-white hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Interviews</span>
                <RiFileList3Line className="text-emerald-700 text-lg" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mt-2 text-left">{statistics.totalInterviews}</p>
              <p className="text-[9px] text-gray-400 mt-0.5 text-left">Completed practice sessions</p>
            </Card>

            {/* Average Score */}
            <Card variant="bordered" className="p-4 bg-white hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Average Score</span>
                <RiPercentLine className="text-emerald-700 text-lg" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mt-2 text-left">
                {completedCount > 0 ? `${performance.averageScore}%` : '—'}
              </p>
              <p className="text-[9px] text-gray-400 mt-0.5 text-left">Overall evaluation average</p>
            </Card>

            {/* Best Score */}
            <Card variant="bordered" className="p-4 bg-white hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Best Score</span>
                <RiAwardLine className="text-emerald-700 text-lg" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mt-2 text-left">
                {completedCount > 0 ? `${performance.bestScore}%` : '—'}
              </p>
              <p className="text-[9px] text-gray-400 mt-0.5 text-left">Highest score recorded</p>
            </Card>

            {/* Practice Streak */}
            <Card variant="bordered" className="p-4 bg-white hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Practice Streak</span>
                <RiFireLine className="text-amber-600 text-lg" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mt-2 text-left">{streakDays} {streakDays === 1 ? 'Day' : 'Days'}</p>
              <p className="text-[9px] text-gray-400 mt-0.5 text-left">Consecutive active days</p>
            </Card>

            {/* Technical Completed */}
            <Card variant="bordered" className="p-4 bg-white hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Technical Completed</span>
                <RiCodeSSlashLine className="text-emerald-700 text-lg" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mt-2 text-left">{statistics.technicalInterviews || 0}</p>
              <p className="text-[9px] text-gray-400 mt-0.5 text-left">Coding & system design rounds</p>
            </Card>

            {/* HR Completed */}
            <Card variant="bordered" className="p-4 bg-white hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">HR Completed</span>
                <RiUserVoiceLine className="text-emerald-700 text-lg" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mt-2 text-left">{statistics.hrInterviews || 0}</p>
              <p className="text-[9px] text-gray-400 mt-0.5 text-left">STAR method behavioral rounds</p>
            </Card>
          </div>

          {/* 3. PERFORMANCE TREND (SVG SCORE PROGRESSION CHART) */}
          {completedCount > 0 && (
            <Card variant="bordered" className="p-5 bg-white">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <RiLineChartLine className="text-emerald-700 text-lg" />
                  <div className="text-left">
                    <h3 className="text-xs font-bold text-gray-850">Performance Trend</h3>
                    <p className="text-[10px] text-gray-400">Chronological score progression of the last 10 sessions</p>
                  </div>
                </div>
                <Badge variant="success" size="sm">Score Progression</Badge>
              </div>

              {chartData.length < 2 ? (
                <div className="h-44 border border-dashed border-gray-100 rounded-xl bg-gray-50/30 flex flex-col items-center justify-center text-center p-4">
                  <RiLineChartLine className="text-2xl text-gray-300 mb-1.5" />
                  <p className="text-xs text-gray-400 max-w-[200px]">Complete another mock interview session to unlock trend chart tracking.</p>
                </div>
              ) : (
                <div className="relative mt-2">
                  <svg className="w-full h-48 overflow-visible" viewBox="0 0 500 200" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#059669" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Dotted horizontal grids */}
                    {[0, 25, 50, 75, 100].map((gridVal) => {
                      const y = 200 - (gridVal / 100) * 140 - 30;
                      return (
                        <g key={gridVal} className="opacity-40">
                          <line x1="30" y1={y} x2="480" y2={y} stroke="#E5E7EB" strokeWidth="1" strokeDasharray="4 4" />
                          <text x="12" y={y + 3} fill="#9CA3AF" fontSize="8" fontWeight="bold" textAnchor="middle">{gridVal}</text>
                        </g>
                      );
                    })}

                    {/* Generate SVG coordinates */}
                    {(() => {
                      let points = '';
                      let areaPoints = '';
                      chartData.forEach((pt, idx) => {
                        const x = (idx / (chartData.length - 1)) * 430 + 40;
                        const y = 200 - (pt.score / 100) * 140 - 30;
                        points += `${x},${y} `;
                      });
                      if (chartData.length > 0) {
                        const firstX = 40;
                        const lastX = (chartData.length - 1) / (chartData.length - 1) * 430 + 40;
                        areaPoints = `40,170 ${points} ${lastX},170`;
                      }

                      return (
                        <>
                          {/* Gradient Fill under path */}
                          <polygon points={areaPoints} fill="url(#chartGradient)" />

                          {/* Dotted indicator line on active point */}
                          {hoveredChartIdx !== null && (
                            <line 
                              x1={(hoveredChartIdx / (chartData.length - 1)) * 430 + 40} 
                              y1="30" 
                              x2={(hoveredChartIdx / (chartData.length - 1)) * 430 + 40} 
                              y2="170" 
                              stroke="#059669" 
                              strokeWidth="1.5" 
                              strokeDasharray="2 2"
                              className="opacity-70"
                            />
                          )}

                          {/* Line Path */}
                          <polyline fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points} />

                          {/* Coordinate Dots */}
                          {chartData.map((pt, idx) => {
                            const x = (idx / (chartData.length - 1)) * 430 + 40;
                            const y = 200 - (pt.score / 100) * 140 - 30;
                            const isHovered = hoveredChartIdx === idx;
                            return (
                              <circle 
                                key={idx} 
                                cx={x} 
                                cy={y} 
                                r={isHovered ? 6 : 4} 
                                className="fill-white stroke-emerald-600 cursor-pointer transition-all duration-150"
                                strokeWidth={isHovered ? 3.5 : 2.5}
                                onMouseEnter={() => setHoveredChartIdx(idx)}
                                onMouseLeave={() => setHoveredChartIdx(null)}
                              />
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>

                  {/* Dynamic Chart Tooltip Overlay */}
                  {hoveredChartIdx !== null && (
                    <div 
                      className="absolute bg-slate-900 border border-slate-800 text-white rounded-lg p-2 text-[10px] leading-tight shadow-md z-10 pointer-events-none animate-fadeInFast"
                      style={{
                        left: `${(hoveredChartIdx / (chartData.length - 1)) * 86 + 8}%`,
                        top: '10px'
                      }}
                    >
                      <p className="font-bold text-emerald-400">{chartData[hoveredChartIdx].score}% Score</p>
                      <p className="text-slate-300 mt-0.5 truncate max-w-[120px]">{chartData[hoveredChartIdx].label}</p>
                      <p className="text-slate-400 text-[8px] mt-0.5">{chartData[hoveredChartIdx].date}</p>
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}

          {/* 4. RECENT INTERVIEWS OVERVIEW */}
          <Card variant="bordered" padding="none" className="bg-white">
            <CardHeader className="px-5 pt-5 pb-2 flex items-center justify-between">
              <div className="text-left">
                <h3 className="text-xs font-bold text-gray-850">Recent History</h3>
                <p className="text-[10px] text-gray-400">Review, replay, and retake your recent mock runs</p>
              </div>
              <Badge variant="default" size="sm">{recentInterviews.length} attempts</Badge>
            </CardHeader>
            <CardBody className="px-5 pb-5">
              {recentInterviews.length === 0 ? (
                <div className="py-4 px-5 text-center bg-gray-50/50 border border-gray-150 rounded-xl space-y-3">
                  <p className="text-xs text-gray-500 font-semibold leading-normal">
                    No interviews completed yet. Start your first mock interview to begin building your preparation history.
                  </p>
                  <div className="flex justify-center gap-3 pt-1">
                    <Link to="/interview/setup?type=technical">
                      <Button size="sm" variant="outline" className="font-bold">
                        Start Technical Interview
                      </Button>
                    </Link>
                    <Link to="/interview/setup?type=hr">
                      <Button size="sm" variant="outline" className="font-bold">
                        Start HR Interview
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentInterviews.map((item) => (
                    <div 
                      key={item._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-gray-50/50 border border-gray-200 rounded-xl gap-3 hover:bg-gray-50 transition-colors"
                    >
                      {/* Left: Metadata */}
                      <div className="space-y-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-900">{item.role || 'General Interview'}</span>
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${item.interviewType === 'hr' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                            {item.interviewType === 'hr' ? 'Behavioral' : 'Technical'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-gray-400">
                          <span>{formatDate(item.completedAt || item.createdAt)}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Badge 
                              variant={
                                item.status === 'completed' ? 'success' :
                                item.status === 'in_progress' ? 'warning' : 'default'
                              }
                              size="sm"
                              className="px-1 py-0 text-[8px]"
                            >
                              {item.status.replace('_', ' ')}
                            </Badge>
                          </span>
                        </div>
                      </div>

                      {/* Right: Score & Actions */}
                      <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-gray-150">
                        <div className="text-left sm:text-right">
                          <span className="text-[9px] text-gray-400 block uppercase font-bold leading-none">Overall Score</span>
                          <span className="text-base font-extrabold text-gray-900 block mt-0.5">
                            {item.overallScore !== null ? `${item.overallScore}%` : '—'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {item.status === 'completed' && item.reportId ? (
                            <Link to={`/report/${item.reportId._id || item.reportId}`}>
                              <Button size="xs" variant="outline" className="text-emerald-700 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300 font-semibold">
                                View Report
                              </Button>
                            </Link>
                          ) : (
                            <Link to="/interview/setup">
                              <Button size="xs" variant="outline" className="font-semibold">
                                Retry
                              </Button>
                            </Link>
                          )}
                          <Link to={`/dashboard/interviews/${item._id}`}>
                            <Button size="xs" variant="ghost" className="text-gray-500 hover:text-gray-900">Replay</Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

        </div>

        {/* ── RIGHT AREA (AI INSIGHTS & ACHIEVEMENTS) ── */}
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-6 lg:self-start text-left">
          
          {/* 1. DYNAMIC REDESIGNED AI INSIGHTS CARD */}
          <Card variant="bordered" className="p-5 bg-gradient-to-br from-slate-900 to-slate-950 text-white border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-4">
              <RiSparklingLine className="text-base animate-pulse" />
              AI Coached Insights
            </h3>
            
            <div className="space-y-4">
              {/* Strongest Area */}
              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 leading-none">Strongest Area</p>
                  <p className="text-xs font-bold text-slate-100 mt-1">
                    {strengths.length > 0 ? strengths[0].name : "React & Frontend"}
                  </p>
                </div>
              </div>

              {/* Weakest Area */}
              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 flex-shrink-0 mt-0.5">⚠️</span>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 leading-none">Priority Focus Area</p>
                  <p className="text-xs font-bold text-slate-100 mt-1">
                    {weaknesses.length > 0 ? weaknesses[0].name : "System Design & Architecture"}
                  </p>
                </div>
              </div>

              {/* Recommended Next Interview */}
              <div className="flex items-start gap-3 border-t border-slate-800 pt-3">
                <span className="w-5 h-5 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0 mt-0.5">🎯</span>
                <div className="flex-1">
                  <p className="text-[10px] uppercase font-bold text-slate-400 leading-none">Recommended Practice</p>
                  <p className="text-xs font-bold text-emerald-400 mt-1">
                    {weaknesses.length > 0 ? `Targeted ${weaknesses[0].name} Session` : "Fullstack Technical Interview"}
                  </p>
                  <div className="mt-2.5">
                    <Link to={weaknesses.length > 0 ? `/interview/setup?topic=${encodeURIComponent(weaknesses[0].name)}` : "/interview/setup"}>
                      <Button size="xs" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3">
                        Practice Now
                        <RiArrowRightLine className="ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* 2. ACHIEVEMENTS MILESTONE CARD (COMPACT) */}
          <Card variant="bordered" className="p-5 bg-white">
            <h4 className="text-xs font-bold text-gray-850 mb-3 flex items-center gap-1.5 border-b border-gray-100 pb-2">
              <RiAwardLine className="text-emerald-750 text-base" />
              Achievements
            </h4>
            <div className="space-y-3.5">
              {[
                { label: 'First Step', desc: 'First Mock Complete', active: completedCount > 0 },
                { label: 'Profile Lock', desc: 'Resume Uploaded', active: resumeStatus.uploaded },
                { label: 'Master Class', desc: 'Scored 90+ Run', active: performance.bestScore >= 90 },
                { label: 'Consistent', desc: 'Completed 5 Runs', active: completedCount >= 5 },
              ].map((badge, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${badge.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-gray-50 text-gray-300 border border-gray-100'}`}>
                      <RiAwardLine className="text-sm" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${badge.active ? 'text-gray-900' : 'text-gray-400'}`}>{badge.label}</p>
                      <p className="text-[9px] text-gray-450 leading-none mt-0.5">{badge.desc}</p>
                    </div>
                  </div>
                  <Badge variant={badge.active ? 'success' : 'default'} size="sm" className="text-[8px] py-0 px-1.5">
                    {badge.active ? 'Unlocked' : 'Locked'}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

        </div>

      </div>
    </PageContainer>
  );
};

export default Dashboard;
