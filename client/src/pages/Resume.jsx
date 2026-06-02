import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  RiUploadCloud2Line,
  RiFileTextLine,
  RiDeleteBinLine,
  RiRefreshLine,
  RiAlertLine,
  RiCheckLine,
  RiSparklingLine,
  RiCodeSSlashLine,
  RiBriefcaseLine,
  RiShieldCheckLine,
  RiTimeLine,
  RiArrowRightLine,
  RiInformationLine,
  RiEyeLine,
  RiBookOpenLine
} from 'react-icons/ri';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardHeader, CardBody } from '../components/ui/Card';
import Loader from '../components/ui/Loader';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import cn from '../utils/cn';
import { uploadResume, getActiveResume, getResumeHistory, deleteResume } from '../services/resumeApi';
import { useToast } from '../context/ToastContext';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

/**
 * ParseStatusBadge — shows the parse pipeline status for a resume.
 */
const ParseStatusBadge = ({ status }) => {
  const map = {
    completed: { label: 'Analyzed',     variant: 'success' },
    failed:    { label: 'Partial',       variant: 'warning' },
    processing:{ label: 'Analyzing...', variant: 'info' },
    pending:   { label: 'Pending',       variant: 'default' }
  };
  const cfg = map[status] || map.pending;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
};

/**
 * Resume — Dedicated resume management page at /dashboard/resume.
 *
 * Features:
 *  - Active resume card with intelligence preview
 *  - Drag & drop upload with real parse pipeline
 *  - Replace / delete resume
 *  - Upload history
 *  - CTA to start resume-personalized interview
 */
const Resume = () => {
  const toast = useToast();
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);

  const [activeResume, setActiveResume] = useState(null);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Expanded parsed data view
  const [showFullSkills, setShowFullSkills] = useState(false);

  const loadResumeData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [activeData, historyData] = await Promise.all([
        getActiveResume().catch(() => ({ resume: null })),
        getResumeHistory().catch(() => ({ resumes: [] }))
      ]);
      setActiveResume(activeData?.resume || null);
      setResumeHistory(historyData?.resumes || []);
    } catch {
      toast.error('Failed to load resume data.');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => { loadResumeData(); }, [loadResumeData]);

  const handleFile = async (file) => {
    setErrorMsg('');
    if (!file) return;

    const fileExtension = file.name.split('.').pop().toLowerCase();
    const isValidType = ['pdf', 'docx'].includes(fileExtension) ||
      file.type === 'application/pdf' ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isValidType) {
      setErrorMsg('Please upload a PDF or DOCX file.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg('File size exceeds the 10MB limit.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);

      const data = await uploadResume(file, (progressEvent) => {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(pct);
      });

      setIsUploading(false);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        setActiveResume(data?.resume || null);
        toast.success('Resume uploaded and analyzed successfully!');
        loadResumeData();
      }, 600);

    } catch (err) {
      setIsUploading(false);
      setIsProcessing(false);
      const msg = err.response?.data?.message || 'Upload failed. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!activeResume) return;
    setIsDeleting(true);
    try {
      await deleteResume();
      setActiveResume(null);
      toast.success('Resume removed successfully.');
      loadResumeData();
    } catch {
      toast.error('Failed to remove resume.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  };

  if (isLoading) {
    return (
      <PageContainer title="Resume Intelligence" subtitle="Manage your resume for personalized AI interviews.">
        <div className="flex items-center justify-center py-24">
          <Loader label="Loading resume data..." className="text-emerald-700" />
        </div>
      </PageContainer>
    );
  }

  const parsed = activeResume?.parsedData;
  const intel  = activeResume?.intelligenceContext;
  const allSkills = [...(parsed?.skills || []), ...(parsed?.technologies || [])];
  const visibleSkills = showFullSkills ? allSkills : allSkills.slice(0, 12);

  return (
    <PageContainer
      title="Resume Intelligence"
      subtitle="Upload your resume once. The AI uses it to personalize every interview question."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left Column: Upload / Active Resume ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Upload Progress */}
          {(isUploading || isProcessing) && (
            <Card variant="unstyled" className="p-6 text-center flex flex-col items-center gap-4 bg-gray-50/10 border border-gray-200 rounded-xl">
              {isUploading ? (
                <div className="w-full max-w-sm space-y-3">
                  <RiUploadCloud2Line className="text-4xl text-emerald-600 mx-auto animate-pulse" />
                  <p className="text-sm font-bold text-gray-700">Uploading Resume...</p>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-200 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400">{uploadProgress}% uploaded</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Loader label="AI is analyzing your resume..." className="text-emerald-700" />
                  <p className="text-xs text-gray-400">Extracting projects, skills, and experience...</p>
                </div>
              )}
            </Card>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm animate-fadeIn">
              <RiAlertLine className="text-base flex-shrink-0 text-red-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Active Resume Card */}
          {activeResume && !isUploading && !isProcessing ? (
            <Card variant="bordered" padding="none">
              <CardHeader className="px-6 pt-5 pb-4 flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <RiFileTextLine className="text-emerald-600" />
                    Active Resume
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {activeResume.fileName} · {formatBytes(activeResume.fileSize)} · uploaded {formatDate(activeResume.uploadedAt || activeResume.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <ParseStatusBadge status={activeResume.parseStatus} />
                  {activeResume.parseStatus === 'completed' && (
                    <span className="flex items-center gap-1 text-emerald-700 text-[10px] font-semibold">
                      <RiCheckLine /> Ready
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardBody className="px-6 pb-6 space-y-6">
                {/* Parse status: completed — show intelligence */}
                {activeResume.parseStatus === 'completed' && parsed ? (
                  <>
                    {/* Stats row */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 text-center">
                        <RiCodeSSlashLine className="text-xl text-emerald-600 mx-auto mb-1" />
                        <p className="text-2xl font-bold text-gray-800">{parsed.projects?.length || 0}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Projects</p>
                      </div>
                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 text-center">
                        <RiShieldCheckLine className="text-xl text-emerald-600 mx-auto mb-1" />
                        <p className="text-2xl font-bold text-gray-800">{allSkills.length}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Skills</p>
                      </div>
                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 text-center">
                        <RiBriefcaseLine className="text-xl text-emerald-600 mx-auto mb-1" />
                        <p className="text-2xl font-bold text-gray-800">{parsed.experience?.length || 0}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Positions</p>
                      </div>
                    </div>

                    {/* AI Intelligence Summary */}
                    {intel?.interviewReadySummary && (
                      <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 space-y-1.5">
                        <p className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                          <RiSparklingLine /> AI Interview Summary
                        </p>
                        <p className="text-xs text-gray-600 leading-relaxed">{intel.interviewReadySummary}</p>
                      </div>
                    )}

                    {/* Highlighted Projects */}
                    {intel?.highlightedProjects?.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-gray-700">Projects AI Will Ask About</p>
                        <div className="space-y-2">
                          {parsed.projects?.filter(p => p.name).map((project, i) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 border border-gray-100 rounded-lg">
                              <div className="w-6 h-6 rounded bg-emerald-100 border border-emerald-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <span className="text-[10px] font-bold text-emerald-700">{i + 1}</span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-gray-800">{project.name}</p>
                                {project.description && (
                                  <p className="text-[10px] text-gray-400 mt-0.5 leading-relaxed line-clamp-2">{project.description}</p>
                                )}
                                {project.technologies?.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {project.technologies.map((t, ti) => (
                                      <span key={ti} className="text-[9px] bg-gray-200/70 text-gray-600 px-1.5 py-0.5 rounded">{t}</span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Skills */}
                    {allSkills.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-gray-700">Skills & Technologies</p>
                        <div className="flex flex-wrap gap-1.5">
                          {visibleSkills.map((skill, i) => (
                            <span key={i} className="text-[10px] bg-gray-100 text-gray-700 font-medium px-2 py-0.5 rounded-full">
                              {skill}
                            </span>
                          ))}
                          {allSkills.length > 12 && (
                            <button
                              type="button"
                              onClick={() => setShowFullSkills(v => !v)}
                              className="text-[10px] text-emerald-700 font-semibold hover:underline px-1"
                            >
                              {showFullSkills ? 'Show less' : `+${allSkills.length - 12} more`}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Experience */}
                    {parsed.experience?.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-gray-700">Experience</p>
                        <div className="space-y-1.5">
                          {parsed.experience.map((exp, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs text-gray-600 pl-1">
                              <RiBriefcaseLine className="text-gray-300 flex-shrink-0" />
                              <span>
                                <span className="font-medium text-gray-800">{exp.role || 'Role'}</span>
                                {exp.company && <span> at {exp.company}</span>}
                                {exp.duration && <span className="text-gray-400 text-[10px] ml-1">({exp.duration})</span>}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  /* Failed / pending parse status */
                  <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm">
                    <RiInformationLine className="text-amber-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-800">Resume analysis encountered issues</p>
                      <p className="text-amber-700 text-xs mt-0.5">
                        {activeResume.parseError || 'The AI could not fully parse your resume. The interview will still work but may be less personalized.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => handleFile(e.target.files[0])}
                    accept=".pdf,.docx"
                    className="hidden"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isDeleting}
                  >
                    <RiRefreshLine className="mr-1.5" />
                    Replace
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleDelete}
                    isLoading={isDeleting}
                    disabled={isDeleting}
                  >
                    <RiDeleteBinLine className="mr-1.5" />
                    Remove
                  </Button>
                </div>
              </CardBody>
            </Card>
          ) : !isUploading && !isProcessing ? (
            /* Upload Zone */
            <Card variant="bordered" padding="none">
              <CardHeader className="px-6 pt-5 pb-0">
                <h3 className="text-sm font-semibold text-gray-800">Upload Resume</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  PDF or DOCX · Up to 10MB. AI analyzes your experience to generate targeted interview questions.
                </p>
              </CardHeader>
              <CardBody className="p-6 space-y-4">
                {/* Error */}
                {errorMsg && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-xs animate-fadeIn">
                    <RiAlertLine className="flex-shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {/* Drop zone */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => handleFile(e.target.files[0])}
                  accept=".pdf,.docx"
                  className="hidden"
                />
                <div
                  ref={dropZoneRef}
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer',
                    'flex flex-col items-center justify-center gap-4 transition-all duration-150',
                    isDragActive
                      ? 'border-emerald-600 bg-emerald-50/30'
                      : 'border-gray-200 hover:border-emerald-400 hover:bg-gray-50/50'
                  )}
                >
                  <div className={cn(
                    'w-16 h-16 rounded-2xl flex items-center justify-center transition-colors duration-150',
                    isDragActive ? 'bg-emerald-100' : 'bg-gray-100'
                  )}>
                    <RiUploadCloud2Line className={cn(
                      'text-4xl transition-colors duration-150',
                      isDragActive ? 'text-emerald-700' : 'text-gray-400'
                    )} />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-gray-700">
                      {isDragActive ? 'Drop your resume here' : 'Drag & drop or click to upload'}
                    </p>
                    <p className="text-xs text-gray-400">
                      PDF or DOCX · Max 10MB
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>
          ) : null}

          {/* Upload History */}
          {resumeHistory.length > 1 && (
            <Card variant="bordered" padding="none">
              <CardHeader className="px-6 pt-5">
                <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <RiTimeLine className="text-gray-400" />
                  Upload History
                </h3>
              </CardHeader>
              <CardBody className="px-6 pb-5">
                <div className="divide-y divide-gray-50">
                  {resumeHistory.map((r, i) => (
                    <div key={r._id || i} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <RiFileTextLine className="text-sm text-gray-400" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-700 truncate max-w-xs">{r.fileName}</p>
                          <p className="text-[10px] text-gray-400">{formatDate(r.createdAt)} · {formatBytes(r.fileSize)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.isActive ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="neutral">Replaced</Badge>
                        )}
                        <ParseStatusBadge status={r.parseStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}
        </div>

        {/* ── Right Column: Actions & Tips ── */}
        <div className="lg:col-span-1 space-y-4">

          {/* CTA: Start Interview */}
          {activeResume?.parseStatus === 'completed' && (
            <Card variant="bordered" className="p-5 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto">
                <RiSparklingLine className="text-2xl text-emerald-600" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Resume Ready</h4>
                <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                  Start an interview now and the AI will reference your specific projects and skills.
                </p>
              </div>
              <Link
                to="/interview/setup"
                className="inline-flex items-center justify-center w-full h-8 px-3 text-xs rounded-md font-medium bg-emerald-700 text-white hover:bg-emerald-800 transition-colors duration-150"
              >
                Start Personalized Interview
                <RiArrowRightLine className="ml-1.5" />
              </Link>
            </Card>
          )}

          {/* What the AI does */}
          <Card variant="bordered" className="p-5 space-y-4">
            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">How It Works</h4>
            <div className="space-y-3 text-xs text-gray-600">
              {[
                { icon: RiUploadCloud2Line, title: 'Upload Resume', desc: 'PDF or DOCX up to 10MB' },
                { icon: RiEyeLine, title: 'AI Reads It', desc: 'Extracts projects, skills, experience' },
                { icon: RiBookOpenLine, title: 'Personalized Questions', desc: 'Asks about your specific work' }
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Icon className="text-sm text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{title}</p>
                    <p className="text-gray-400 text-[10px] mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Key topics */}
          {intel?.keyTopics?.length > 0 && (
            <Card variant="bordered" className="p-5 space-y-3">
              <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <RiSparklingLine className="text-emerald-500" />
                AI Focus Areas
              </h4>
              <div className="space-y-1.5">
                {intel.keyTopics.slice(0, 6).map((topic, i) => (
                  <div key={i} className="flex items-center gap-2 text-[11px] text-gray-600">
                    <span className="w-1 h-1 bg-emerald-500 rounded-full flex-shrink-0" />
                    {topic}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

      </div>
    </PageContainer>
  );
};

export default Resume;
