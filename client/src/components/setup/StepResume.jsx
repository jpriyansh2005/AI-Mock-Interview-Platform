import { useState, useRef, useEffect } from 'react';
import { 
  RiUploadCloud2Line, 
  RiFileTextLine, 
  RiCloseCircleLine, 
  RiAlertLine,
  RiRefreshLine,
  RiCheckLine,
  RiInformationLine,
  RiShieldCheckLine,
  RiCodeSSlashLine,
  RiBriefcaseLine
} from 'react-icons/ri';
import cn from '../../utils/cn';
import { useInterviewSetup } from '../../context/InterviewSetupContext';
import Card from '../ui/Card';
import Loader from '../ui/Loader';
import { uploadResume, getActiveResume, deleteResume } from '../../services/resumeApi';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB (matches server)

/**
 * StepResume — Wizard Step 4: Resume upload with real API parsing pipeline.
 *
 * Flow:
 *   1. Check for existing active resume on mount
 *   2. If no resume: show drag-and-drop upload zone
 *   3. On file select: upload to /api/resumes/upload (real parse pipeline)
 *   4. On success: show parsed data preview + confirmation
 *   5. Allow replace or remove
 */
const StepResume = () => {
  const { 
    resumeUploaded, 
    resumeName, 
    resumeSize, 
    isUploading,
    setIsUploading,
    isProcessing,
    setIsProcessing,
    updateSetupState 
  } = useInterviewSetup();

  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeResume, setActiveResume] = useState(null); // full resume doc from server
  const [checkingExisting, setCheckingExisting] = useState(true);
  
  const fileInputRef = useRef(null);

  // Convert bytes to human readable format
  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Check for an existing active resume on component mount
  useEffect(() => {
    const fetchExistingResume = async () => {
      try {
        const data = await getActiveResume();
        if (data?.resume) {
          setActiveResume(data.resume);
          // Sync the existing resume into setup context so interview will use it
          updateSetupState({
            resumeUploaded: true,
            resumeName: data.resume.fileName,
            resumeSize: formatBytes(data.resume.fileSize),
            resumeType: data.resume.fileType?.toUpperCase() || '',
          });
        }
      } catch {
        // No active resume or request failed — show upload zone
      } finally {
        setCheckingExisting(false);
      }
    };
    fetchExistingResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = async (file) => {
    setErrorMsg('');
    if (!file) return;

    // Validate format: PDF or DOCX
    const validExtensions = ['pdf', 'docx'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    const isValidType = validExtensions.includes(fileExtension) || 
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

    await performUpload(file);
  };

  const performUpload = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);
    setErrorMsg('');

    try {
      const data = await uploadResume(file, (progressEvent) => {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(pct);
      });

      setIsUploading(false);
      setIsProcessing(true);

      // Brief processing display then resolve
      setTimeout(() => {
        setIsProcessing(false);
        const resume = data?.resume;
        setActiveResume(resume);
        updateSetupState({
          resumeUploaded: true,
          resumeName: file.name,
          resumeSize: formatBytes(file.size),
          resumeType: file.name.split('.').pop().toUpperCase(),
        });
      }, 800);

    } catch (err) {
      setIsUploading(false);
      setIsProcessing(false);
      const msg = err.response?.data?.message || 'Upload failed. Please try again.';
      setErrorMsg(msg);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current.click();
  };

  const handleRemove = async () => {
    try {
      await deleteResume();
    } catch {
      // If delete fails, still clear local state
    }
    setActiveResume(null);
    updateSetupState({
      resumeUploaded: false,
      resumeFile: null,
      resumeName: '',
      resumeSize: '',
      resumeType: '',
    });
    setErrorMsg('');
  };

  // Helper to get parse status badge
  const getParseStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="flex items-center gap-0.5 text-emerald-700"><RiCheckLine className="text-xs" /> Parsed</span>;
      case 'failed':
        return <span className="text-amber-600">Partially parsed</span>;
      case 'processing':
        return <span className="text-blue-600">Processing...</span>;
      default:
        return <span className="text-gray-400">Pending</span>;
    }
  };

  // Loading check state
  if (checkingExisting) {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-3">
        <Loader label="Checking resume..." className="text-emerald-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6 select-none">
      {/* Header & microcopy */}
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-base font-bold text-gray-800 tracking-tight">Personalize Interview</h2>
        <p className="text-xs text-gray-400">
          Upload your resume for a personalized interview. The AI will ask project-specific questions based on your experience.
        </p>
      </div>

      {/* Optional helper hint */}
      <div className="flex items-start gap-2 bg-emerald-50/50 border border-emerald-100/50 p-3 rounded-lg text-[11px] text-emerald-800">
        <RiInformationLine className="text-base flex-shrink-0 text-emerald-600 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Optional but recommended.</strong> The AI analyzes your projects and skills to ask real, targeted questions — not generic ones.
        </p>
      </div>

      {/* Inline validation errors */}
      {errorMsg && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-xs font-semibold animate-fadeIn">
          <RiAlertLine className="text-base flex-shrink-0 text-red-500 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFile(e.target.files[0])}
        accept=".pdf,.docx"
        className="hidden"
        disabled={isUploading || isProcessing}
      />

      {/* Upload / Progress / Preview states */}
      {isUploading || isProcessing ? (
        <Card variant="bordered" className="py-12 text-center flex flex-col items-center justify-center gap-4 bg-gray-50/10 border-gray-200">
          {isUploading ? (
            <div className="w-full max-w-xs space-y-3">
              <RiUploadCloud2Line className="text-3xl text-emerald-600 mx-auto animate-pulse" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-700">Uploading Resume...</p>
                <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-600 rounded-full transition-all duration-150 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-400 font-semibold">{uploadProgress}% uploaded</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Loader label="Analyzing resume with AI..." className="text-emerald-700" />
              <p className="text-[10px] text-gray-400">Extracting projects, skills, and experience...</p>
            </div>
          )}
        </Card>
      ) : resumeUploaded && (activeResume || resumeName) ? (
        /* Upload Success Preview */
        <div className="space-y-3 animate-fadeIn">
          {/* File card */}
          <Card 
            variant="bordered" 
            className="p-4 flex items-center justify-between border-emerald-500/30 bg-emerald-50/5 shadow-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0">
                <RiFileTextLine className="text-xl" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-800 truncate pr-4" title={resumeName}>
                  {resumeName}
                </p>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-400 font-medium">
                  <span>{resumeSize}</span>
                  <span>•</span>
                  <span className="uppercase text-emerald-700 font-semibold">{resumeName?.split('.').pop()}</span>
                  <span>•</span>
                  {getParseStatusBadge(activeResume?.parseStatus)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={handleButtonClick}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                title="Replace File"
                aria-label="Replace uploaded resume"
              >
                <RiRefreshLine className="text-base" />
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                title="Remove File"
                aria-label="Remove uploaded resume"
              >
                <RiCloseCircleLine className="text-base" />
              </button>
            </div>
          </Card>

          {/* Parsed intelligence preview — shown when parsing completed */}
          {activeResume?.parseStatus === 'completed' && activeResume.parsedData && (
            <div className="grid grid-cols-3 gap-2">
              {/* Projects */}
              <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-center">
                <RiCodeSSlashLine className="text-lg text-emerald-600 mx-auto mb-1" />
                <p className="text-lg font-bold text-gray-800">{activeResume.parsedData.projects?.length || 0}</p>
                <p className="text-[10px] text-gray-400">Projects</p>
              </div>
              {/* Skills */}
              <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-center">
                <RiShieldCheckLine className="text-lg text-emerald-600 mx-auto mb-1" />
                <p className="text-lg font-bold text-gray-800">
                  {(activeResume.parsedData.skills?.length || 0) + (activeResume.parsedData.technologies?.length || 0)}
                </p>
                <p className="text-[10px] text-gray-400">Skills</p>
              </div>
              {/* Experience */}
              <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-center">
                <RiBriefcaseLine className="text-lg text-emerald-600 mx-auto mb-1" />
                <p className="text-lg font-bold text-gray-800">{activeResume.parsedData.experience?.length || 0}</p>
                <p className="text-[10px] text-gray-400">Positions</p>
              </div>
            </div>
          )}

          {/* Highlighted projects */}
          {activeResume?.intelligenceContext?.highlightedProjects?.length > 0 && (
            <div className="bg-emerald-50/30 border border-emerald-100/50 rounded-lg p-3 space-y-1.5">
              <p className="text-[10px] font-semibold text-emerald-800 uppercase tracking-wider">AI will ask about</p>
              <div className="flex flex-wrap gap-1.5">
                {activeResume.intelligenceContext.highlightedProjects.map((proj, i) => (
                  <span key={i} className="text-[10px] bg-emerald-100/70 text-emerald-800 font-medium px-2 py-0.5 rounded-full">
                    {proj}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Standard Drag & Drop upload container */
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={handleButtonClick}
          className={cn(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer select-none',
            'transition-all duration-150 flex flex-col items-center justify-center gap-3',
            isDragActive 
              ? 'border-emerald-600 bg-emerald-50/10' 
              : 'border-gray-200 hover:border-emerald-500 bg-gray-50/10'
          )}
        >
          <RiUploadCloud2Line className={cn(
            'text-4xl transition-colors duration-150',
            isDragActive ? 'text-emerald-700' : 'text-gray-300'
          )} />
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700">
              Drag & drop your resume here or <span className="text-emerald-700 hover:underline">browse</span>
            </p>
            <p className="text-[10px] text-gray-400 leading-normal">
              Accepts PDF or DOCX up to 10MB. AI parses projects and skills automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default StepResume;
