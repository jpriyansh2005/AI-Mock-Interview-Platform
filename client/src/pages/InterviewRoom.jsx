import { useState, useEffect, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import InterviewLayout from '../layouts/InterviewLayout';
import { useInterviewSetup } from '../context/InterviewSetupContext';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Loader from '../components/ui/Loader';
import Modal from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import {
  RiMicLine,
  RiMicOffLine,
  RiPlayLine,
  RiPauseLine,
  RiStopCircleLine,
  RiCheckLine,
  RiUserVoiceLine,
  RiSparklingLine,
  RiPulseLine,
  RiWifiLine,
  RiArrowRightLine,
  RiSettings4Line,
  RiVolumeUpLine,
  RiFileTextLine
} from 'react-icons/ri';
import cn from '../utils/cn';
import api from '../services/api';
import voiceService from '../services/voiceService';

// Mock Questions Bank
const TECHNICAL_QUESTIONS = [
  "Tell me about yourself and walk me through your background.",
  "Explain a challenging project you built recently and how you resolved the technical obstacles.",
  "What happens behind the scenes when useState changes in a React component?",
  "How do REST APIs compare to GraphQL, and which would you choose for a large real-time application?",
  "How do you handle error boundaries and crash recovery in production-grade Express applications?",
  "Can you describe your experience with CI/CD pipelines and deployment strategies?",
  "How do you optimize slow database queries in MongoDB or SQL databases?",
  "What are the main security risks in modern web applications, and how do you mitigate them?",
  "Explain the difference between SQL and NoSQL databases and their ideal use cases.",
  "How do you manage complex application state across multiple frontend views?"
];

const HR_QUESTIONS = [
  "Tell me about yourself and your career goals.",
  "What are your core professional strengths and where do you feel you need improvement?",
  "Describe a challenging workplace situation you faced and how you navigated it.",
  "Why are you interested in joining our team, and what value do you hope to add?",
  "How do you handle conflict or differing opinions within a project team?",
  "Describe a time when you had to adapt quickly to a major change in project priorities.",
  "How do you organize and prioritize your tasks when facing tight deadlines?",
  "What environment or workplace culture helps you perform at your best?",
  "Can you give an example of a goal you set and how you went about achieving it?",
  "Where do you see yourself professionally in the next three to five years?"
];

const PERSISTENCE_KEY = 'aimip_active_interview_session';

/**
 * InterviewRoom — Premium, high-fidelity waiting and interactive meeting room.
 * Implements full session recovery, countdown timers, confirmation workflows,
 * silence detection, turn locking, and transcript validation architecture.
 */
const InterviewRoom = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const {
    setupCompleted,
    interviewType,
    role,
    duration,
    estimatedQuestions,
    finishInterview,
    trackEvent,
    resumeUploaded,
    responseMode = 'hybrid'
  } = useInterviewSetup();

  // Redirect if setup was not completed
  if (!setupCompleted) {
    return <Navigate to="/interview/setup" replace />;
  }

  // Calculate default questions count
  const defaultQuestionsCount = estimatedQuestions || (duration ? (parseInt(duration, 10) === 10 ? 6 : parseInt(duration, 10) === 20 ? 10 : 15) : 5);
  const questionsSource = interviewType === 'hr' ? HR_QUESTIONS : TECHNICAL_QUESTIONS;

  // State Management
  const [questionsList, setQuestionsList] = useState(() => questionsSource.slice(0, defaultQuestionsCount));
  const [transitionsList, setTransitionsList] = useState(() => Array(defaultQuestionsCount).fill(''));
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(() => (duration ? parseInt(duration, 10) : 20) * 60);
  const [activeState, setActiveState] = useState('interviewer_speaking'); // 'interviewer_speaking' | 'waiting_for_candidate' | 'candidate_recording' | 'processing_response' | 'moving_to_next_question' | 'finished'
  const [typedAnswer, setTypedAnswer] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  
  // Database Session State
  const [dbInterview, setDbInterview] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Microphone and MediaRecorder parameters
  const [micPermissionState, setMicPermissionState] = useState('none'); // 'none' | 'pending' | 'granted' | 'denied' | 'unsupported'
  const [micState, setMicState] = useState('inactive'); // 'inactive' | 'ready' | 'recording' | 'processing' | 'error'
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const [lastTranscript, setLastTranscript] = useState('');

  // Silence Detector references
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const hasStartedSpeakingRef = useRef(false);
  const silenceDurationRef = useRef(0);
  const lastAudioBlobRef = useRef(null);

  // Quality & Errors
  const [micLevel, setMicLevel] = useState(-100); // Decibels representation
  const [validationError, setValidationError] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  
  // Configurable Silence rules
  const [silenceConfig, setSilenceConfig] = useState({
    shortPause: 1000,
    mediumPause: 3000,
    longPause: 5000,
    amplitudeDb: -45, // dB cutoff
    speechThresholdDb: -35 // dB noise gate
  });

  // Controls & Modals
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPauseConfirmOpen, setIsPauseConfirmOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [isFinishedModalOpen, setIsFinishedModalOpen] = useState(false);
  
  // Transition / Loaders
  const [isRestoring, setIsRestoring] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [resumeCountdown, setResumeCountdown] = useState(null);

  // Connection Quality Sim
  const [connectionStatus, setConnectionStatus] = useState('Connected'); // 'Connected' | 'Poor Connection'

  // Future-Ready State Architectures
  const [transcript, setTranscript] = useState([]);
  const [questionHistory, setQuestionHistory] = useState([]);
  const questionStartTimeRef = useRef(Date.now());

  // 1. Initial Permission Check and Active Session Sync
  useEffect(() => {
    // A. Check browser microphone permissions
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' }).then((status) => {
        if (status.state === 'granted') {
          setMicPermissionState('granted');
          setMicState('ready');
          navigator.mediaDevices.getUserMedia({ audio: true })
            .then(stream => {
              streamRef.current = stream;
            })
            .catch(err => console.warn('Could not pre-fetch stream:', err));
        } else if (status.state === 'denied') {
          setMicPermissionState('denied');
        }
        
        status.onchange = () => {
          if (status.state === 'granted') {
            setMicPermissionState('granted');
            setMicState('ready');
          } else if (status.state === 'denied') {
            setMicPermissionState('denied');
            setMicState('error');
          }
        };
      }).catch(err => console.warn('Permissions query unsupported:', err));
    }

    // B. Fetch or create active database session
    const syncDatabaseSession = async () => {
      try {
        setIsInitializing(true);
        const response = await api.get('/interviews/active');
        
        if (response.data && response.data.data && response.data.data.interview) {
          const activeSession = response.data.data.interview;
          setDbInterview(activeSession);
          
          const qList = activeSession.questionsQueue.map(q => q.questionText);
          setQuestionsList(qList);
          const transList = activeSession.questionsQueue.map(q => q.transitionText || '');
          setTransitionsList(transList);
          setCurrentQuestionIndex(activeSession.currentQuestionIndex);
          
          // Re-calculate or restore timer
          const savedLocal = localStorage.getItem(PERSISTENCE_KEY);
          if (savedLocal) {
            const parsed = JSON.parse(savedLocal);
            if (parsed.timerSeconds) {
              setTimerSeconds(parsed.timerSeconds);
            } else {
              setTimerSeconds(activeSession.duration * 60);
            }
            if (parsed.transitionsList) {
              setTransitionsList(parsed.transitionsList);
            }
          } else {
            setTimerSeconds(activeSession.duration * 60);
          }
          
          setActiveState(activeSession.status === 'paused' ? 'waiting_for_candidate' : 'interviewer_speaking');
          setIsPaused(activeSession.status === 'paused');
          
          // Restore timeline
          if (activeSession.timeline && activeSession.timeline.length > 0) {
            const history = activeSession.timeline.map((item, idx) => ({
              question: item.questionText,
              answer: item.candidateAnswer,
              timestamp: item.answeredAt || new Date().toISOString(),
              duration: item.answerDuration
            }));
            setTranscript(history);
            if (history.length > 0) {
              setLastTranscript(history[history.length - 1].answer);
            }
            
            const qHist = activeSession.timeline.map((item, idx) => ({
              questionIndex: idx,
              timestamp: item.askedAt || new Date().toISOString(),
              duration: item.answerDuration
            }));
            setQuestionHistory(qHist);
          }
          
          toast.success('Active interview session restored.');
        } else {
          // No active session: create a new one
          const createResponse = await api.post('/interviews', {
            interviewType,
            role,
            duration: parseInt(duration, 10),
            resumeUploaded
          });
          
          if (createResponse.data && createResponse.data.data && createResponse.data.data.interview) {
            const newSession = createResponse.data.data.interview;
            setDbInterview(newSession);
            
            const qList = newSession.questionsQueue.map(q => q.questionText);
            setQuestionsList(qList);
            const transList = newSession.questionsQueue.map(q => q.transitionText || '');
            setTransitionsList(transList);
            setCurrentQuestionIndex(0);
            setTimerSeconds(newSession.duration * 60);
            setActiveState('interviewer_speaking');
            setIsPaused(false);
          } else {
            toast.error('Failed to initialize new session.');
          }
        }
      } catch (err) {
        console.error('Session sync error:', err);
        toast.error('Could not load or start the interview. Please try again.');
      } finally {
        setIsInitializing(false);
      }
    };

    syncDatabaseSession();

    return () => {
      // Cleanup streams and timers on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (silenceTimerRef.current) {
        clearInterval(silenceTimerRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
      voiceService.cancel();
    };
  }, []);

  // Save state to localStorage on modifications for extra resilience
  useEffect(() => {
    if (isRestoring || isFinalizing || isInitializing) return;
    const stateToSave = {
      currentQuestionIndex,
      timerSeconds,
      activeState,
      isPaused,
      isMuted,
      transcript,
      questionHistory,
      questionsList,
      transitionsList
    };
    localStorage.setItem(PERSISTENCE_KEY, JSON.stringify(stateToSave));
  }, [currentQuestionIndex, timerSeconds, activeState, isPaused, isMuted, transcript, questionHistory, questionsList, transitionsList, isRestoring, isFinalizing, isInitializing]);

  // Timer interval countdown
  useEffect(() => {
    if (isPaused || activeState === 'finished' || isFinishedModalOpen || isRestoring || isFinalizing || isInitializing || resumeCountdown !== null) return;

    const timer = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishInterviewSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaused, activeState, isFinishedModalOpen, isRestoring, isFinalizing, isInitializing, resumeCountdown]);

  // Speech synthesis reading questions aloud via voiceService abstraction
  useEffect(() => {
    if (isPaused || isFinishedModalOpen || isRestoring || isFinalizing || isInitializing || resumeCountdown !== null) {
      voiceService.cancel();
      return;
    }

    if (activeState === 'interviewer_speaking') {
      const currentQuestion = questionsList[currentQuestionIndex];
      const currentTransition = transitionsList[currentQuestionIndex];
      if (!currentQuestion) return;

      // Reset question timer start anchor
      questionStartTimeRef.current = Date.now();

      const textToSpeak = currentTransition ? `${currentTransition} ${currentQuestion}` : currentQuestion;

      voiceService.speak(textToSpeak, {
        onStart: () => {
          console.log('[voiceService] Interviewer started speaking.');
        },
        onEnd: () => {
          // Natural conversational delay before student speaking turn begins
          setTimeout(() => {
            setActiveState('waiting_for_candidate');
          }, 800);
        },
        onError: (e) => {
          console.error('Speech synthesis execution error:', e);
          // Fallback simulation timer if SpeechSynthesis fails
          setTimeout(() => {
            setActiveState('waiting_for_candidate');
          }, 4000);
        }
      });
    }

    return () => {
      voiceService.cancel();
    };
  }, [currentQuestionIndex, activeState, isPaused, isFinishedModalOpen, isRestoring, isFinalizing, isInitializing, resumeCountdown, questionsList, transitionsList]);

  // Countdown timer for resuming the interview
  useEffect(() => {
    if (resumeCountdown === null) return;

    if (resumeCountdown > 0) {
      const cTimer = setTimeout(() => {
        setResumeCountdown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(cTimer);
    } else {
      setResumeCountdown(null);
      setIsPaused(false);
      trackEvent('interview_resumed', { questionIndex: currentQuestionIndex });
      
      // Update backend status to in_progress
      if (dbInterview) {
        api.post(`/interviews/${dbInterview._id}/status`, { status: 'in_progress' })
          .catch(err => console.error('Error resuming session on server:', err));
      }
    }
  }, [resumeCountdown]);

  // Clean up input and validation states when moving to next question
  useEffect(() => {
    setTypedAnswer('');
    setShowHistory(false);
    setValidationError('');
  }, [currentQuestionIndex]);

  // Connection Quality Simulator (fluctuates every 30s)
  useEffect(() => {
    const connTimer = setInterval(() => {
      setConnectionStatus((prev) => {
        const statuses = ['Connected', 'Connected', 'Connected', 'Poor Connection'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        if (randomStatus !== prev) {
          if (randomStatus === 'Poor Connection') {
            toast.warning('Network fluctuation detected. Connection is unstable.');
          } else {
            toast.success('Connection restored successfully.');
          }
        }
        return randomStatus;
      });
    }, 30000);

    return () => clearInterval(connTimer);
  }, []);

  // Formatter for remaining timer seconds (e.g. 18:42)
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Mic access request
  const requestMicAccess = async () => {
    try {
      setMicPermissionState('pending');
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicPermissionState('unsupported');
        toast.error('Your browser does not support audio recording.');
        return false;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicPermissionState('granted');
      setMicState('ready');
      return true;
    } catch (err) {
      console.error('Microphone permission request failed:', err);
      setMicPermissionState('denied');
      setMicState('error');
      toast.error('Microphone access denied. Please allow microphone permissions in settings to continue.');
      return false;
    }
  };

  // Start MediaRecorder
  const startRecording = async () => {
    if (micPermissionState !== 'granted') {
      const granted = await requestMicAccess();
      if (!granted) return;
    }

    try {
      setValidationError('');
      audioChunksRef.current = [];
      if (!streamRef.current) {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      // Enforce Turn Locking: ensure TTS is stopped
      voiceService.cancel();

      // Ensure stream tracks are enabled
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !isMuted;
      });

      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/ogg';
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/mp4';
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = ''; // Browser default
      }

      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(streamRef.current, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        lastAudioBlobRef.current = audioBlob;
        await uploadAudioResponse(audioBlob);
      };

      mediaRecorder.start(250);
      setMicState('recording');
      setActiveState('candidate_recording');
      
      // Start silence detector analyzer
      startSilenceDetection();
      
      questionStartTimeRef.current = Date.now();
      trackEvent('interview_recording_started', { questionIndex: currentQuestionIndex });
    } catch (err) {
      console.error('Failed to start MediaRecorder:', err);
      setMicState('error');
      toast.error('Failed to start recording. Please try again.');
    }
  };

  // Stop MediaRecorder
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setMicState('processing');
      setActiveState('processing_response');
      trackEvent('interview_recording_stopped', { questionIndex: currentQuestionIndex });
    }

    // Stop and clean up Web Audio analyzer nodes
    if (silenceTimerRef.current) {
      clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  // Web Audio Silence Detection tracker
  const startSilenceDetection = () => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      const audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(streamRef.current);
      source.connect(analyser);
      sourceNodeRef.current = source;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Float32Array(bufferLength);
      dataArrayRef.current = dataArray;

      hasStartedSpeakingRef.current = false;
      silenceDurationRef.current = 0;

      if (silenceTimerRef.current) clearInterval(silenceTimerRef.current);

      silenceTimerRef.current = setInterval(() => {
        if (!analyserRef.current || !dataArrayRef.current) return;

        analyserRef.current.getFloatTimeDomainData(dataArrayRef.current);

        let sum = 0;
        for (let i = 0; i < dataArrayRef.current.length; i++) {
          sum += dataArrayRef.current[i] * dataArrayRef.current[i];
        }
        const rms = Math.sqrt(sum / dataArrayRef.current.length);
        const db = rms > 0 ? 20 * Math.log10(rms) : -100;

        setMicLevel(db);

        // Turn on silence validation only after speech threshold is broken
        if (!hasStartedSpeakingRef.current) {
          if (db > silenceConfig.speechThresholdDb) {
            hasStartedSpeakingRef.current = true;
            console.log('[SilenceDetector] Speech turn started.');
          }
        } else {
          // Monitor ambient pause durations
          if (db < silenceConfig.amplitudeDb) {
            silenceDurationRef.current += 100;
            if (silenceDurationRef.current >= silenceConfig.longPause) {
              console.log('[SilenceDetector] Auto-submitting response after silence limit.');
              stopRecording();
              toast.info('Response captured and auto-submitted.');
            }
          } else {
            silenceDurationRef.current = 0;
          }
        }
      }, 100);
    } catch (err) {
      console.warn('Could not initialize silence detector nodes:', err);
    }
  };

  // ── Unified Success Handler for Answers (typed and audio) ──
  const handleAnswerSuccess = (data, answerText, durationSec) => {
    // Reset inputs & validation errors
    setTypedAnswer('');
    setValidationError('');
    setShowHistory(false);
    
    // Update transcription
    setLastTranscript(answerText);
    
    // Add to local histories
    const currentQText = questionsList[currentQuestionIndex];
    setTranscript(prev => [
      ...prev,
      {
        question: currentQText,
        answer: answerText,
        timestamp: new Date().toISOString(),
        duration: durationSec
      }
    ]);
    
    setQuestionHistory(prev => [
      ...prev,
      {
        questionIndex: currentQuestionIndex,
        timestamp: new Date().toISOString(),
        duration: durationSec
      }
    ]);

    if (data.isCompleted) {
      setActiveState('finished');
      setDbInterview(prev => ({ ...prev, status: 'completed' }));
      handleFinishInterviewSession();
    } else {
      setActiveState('moving_to_next_question');
      
      setDbInterview(prev => {
        const updated = { ...prev };
        updated.currentQuestionIndex = data.currentQuestionIndex;
        updated.totalQuestions = data.totalQuestions;
        updated.status = data.status;
        return updated;
      });

      // Sync questions queue (covers follow-up splices)
      setQuestionsList(prev => {
        const newList = [...prev];
        if (data.totalQuestions > prev.length) {
          newList.splice(data.currentQuestionIndex, 0, data.nextQuestion);
        } else {
          newList[data.currentQuestionIndex] = data.nextQuestion;
        }
        return newList;
      });

      // Sync transitions queue
      setTransitionsList(prev => {
        const newList = [...prev];
        if (data.totalQuestions > prev.length) {
          newList.splice(data.currentQuestionIndex, 0, data.nextQuestionTransition || '');
        } else {
          newList[data.currentQuestionIndex] = data.nextQuestionTransition || '';
        }
        return newList;
      });

      setTimeout(() => {
        setCurrentQuestionIndex(data.currentQuestionIndex);
        setActiveState('interviewer_speaking');
      }, 1500);
    }
  };

  // Submit typed text response directly
  const submitTextAnswer = async () => {
    if (!typedAnswer.trim()) return;

    try {
      setActiveState('processing_response');
      setValidationError('');
      
      const durationSec = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
      
      const response = await api.post(`/interviews/${dbInterview._id}/answer`, {
        answerText: typedAnswer,
        duration: durationSec
      });
      
      if (response.data && response.data.success) {
        handleAnswerSuccess(response.data.data, typedAnswer, durationSec);
      } else {
        throw new Error(response.data?.message || 'Answer submission failed.');
      }
    } catch (err) {
      console.error('Error submitting text answer:', err);
      setValidationError(err.response?.data?.message || 'Connection timeout or submission failure. Please retry.');
      setActiveState('waiting_for_candidate');
    }
  };

  // Upload Audio Response to Backend Whisper API
  const uploadAudioResponse = async (audioBlob) => {
    try {
      setActiveState('processing_response');
      setMicState('processing');
      setValidationError('');
      
      const durationSec = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
      
      const formData = new FormData();
      formData.append('audio', audioBlob, 'response.webm');
      formData.append('duration', durationSec);
      
      const response = await api.post(`/interviews/${dbInterview._id}/answer`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data && response.data.success) {
        const data = response.data.data;

        // Transcript Quality Check
        const isValid = (text) => {
          if (!text || text.trim() === '') return false;
          const letters = text.replace(/[^a-zA-Z0-9]/g, '').trim();
          return letters.length >= 3;
        };

        if (!isValid(data.transcriptText)) {
          setValidationError("I didn't catch your response. Would you like to try again?");
          setActiveState('waiting_for_candidate');
          setMicState('ready');
          return;
        }
        
        handleAnswerSuccess(data, data.transcriptText, durationSec);
      } else {
        throw new Error(response.data?.message || 'Answer submission failed.');
      }
    } catch (err) {
      console.error('Error submitting verbal answer:', err);
      setValidationError(err.response?.data?.message || 'Connection timeout or upload failure. Please retry submission or try again.');
      setActiveState('waiting_for_candidate');
      setMicState('ready');
    }
  };

  const handleMuteToggle = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (streamRef.current) {
        streamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      trackEvent('mic_mute_toggled', { muted: next });
      return next;
    });
  };

  const handleFinishInterviewSession = () => {
    voiceService.cancel();
    localStorage.removeItem(PERSISTENCE_KEY);
    setIsFinishedModalOpen(true);
    trackEvent('interview_session_completed');
  };

  // Trigger end transition and report creation loading screen
  const handleEndInterviewConfirm = async () => {
    setIsExitModalOpen(false);
    voiceService.cancel();
    setIsFinalizing(true);
    trackEvent('interview_finalizing_started');

    if (dbInterview) {
      try {
        await api.post(`/interviews/${dbInterview._id}/status`, { status: 'completed' });
      } catch (err) {
        console.error('Error completing interview on backend:', err);
      }
    }

    // Simulate analysis and report generation (2.5 seconds)
    setTimeout(() => {
      setIsFinalizing(false);
      localStorage.removeItem(PERSISTENCE_KEY);
      finishInterview(); // Clear setup contexts
      navigate('/dashboard');
      toast.success('Interview session saved. Performance report generated!');
    }, 2500);
  };

  const handlePauseClicked = () => {
    voiceService.cancel();
    setIsPauseConfirmOpen(true);
  };

  const handleConfirmPause = async () => {
    setIsPauseConfirmOpen(false);
    setIsPaused(true);
    trackEvent('interview_paused', { questionIndex: currentQuestionIndex });
    
    // Release recording and media resources
    if (activeState === 'candidate_recording') {
      stopRecording();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (dbInterview) {
      try {
        await api.post(`/interviews/${dbInterview._id}/status`, { status: 'paused' });
      } catch (err) {
        console.error('Error pausing interview on backend:', err);
      }
    }
  };

  const handleResumeRequest = () => {
    setResumeCountdown(3);
    trackEvent('interview_resume_countdown_started');
  };

  const handleLeaveInterview = () => {
    voiceService.cancel();
    localStorage.removeItem(PERSISTENCE_KEY);
    finishInterview();
    navigate('/dashboard');
  };

  const currentQuestionText = questionsList[currentQuestionIndex] || "Question unavailable. Please contact support.";

  // Get status text
  const getInterviewerStatus = () => {
    if (isPaused) return 'Interview Paused';
    if (resumeCountdown !== null) return `Resuming in ${resumeCountdown}...`;
    switch (activeState) {
      case 'interviewer_speaking':
        return 'Speaking...';
      case 'waiting_for_candidate':
        return 'Awaiting Response...';
      case 'candidate_recording':
        return 'Listening / Recording...';
      case 'processing_response':
        return 'Analyzing response...';
      case 'moving_to_next_question':
        return 'Preparing next question...';
      default:
        return 'Active';
    }
  };

  // Helper to map DB level to normalized wave height
  const getWaveHeightClass = (index) => {
    if (activeState !== 'candidate_recording' || isMuted || isPaused || resumeCountdown !== null) return 'h-1';
    const normalized = Math.max(0, Math.min(1, (micLevel + 75) / 45));
    const offset = Math.sin(Date.now() / 120 + index) * 0.15;
    const level = Math.max(0.1, normalized + offset);
    if (level < 0.25) return 'h-1.5';
    if (level < 0.45) return 'h-3';
    if (level < 0.65) return 'h-4.5';
    if (level < 0.85) return 'h-6';
    return 'h-7';
  };

  // 1. Initial Connection / Connection Setup view
  if (isInitializing) {
    return (
      <InterviewLayout>
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 text-center p-6 select-none">
          <div className="space-y-4 max-w-sm">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto animate-spin">
              <RiSparklingLine className="text-2xl text-emerald-400" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold tracking-wider text-emerald-400 uppercase">Interview Room</h3>
              <p className="text-base font-medium text-gray-100">Connecting to session...</p>
            </div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">
              Setting up your secure audio channel
            </p>
          </div>
        </div>
      </InterviewLayout>
    );
  }

  // 2. Session Restoration view
  if (isRestoring) {
    return (
      <InterviewLayout>
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 text-center p-6 select-none">
          <div className="space-y-4 max-w-sm">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
              <RiPulseLine className="text-2xl text-emerald-400 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold tracking-wider text-emerald-400 uppercase">Recovery Engine</h3>
              <p className="text-base font-medium text-gray-100">Restoring your interview...</p>
            </div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">
              Please wait while we reconstruct your state
            </p>
          </div>
        </div>
      </InterviewLayout>
    );
  }

  // 3. Report Creation / Finalizing view
  if (isFinalizing) {
    return (
      <InterviewLayout>
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 text-center p-6 select-none">
          <div className="space-y-6 max-w-sm">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto relative">
              <div className="absolute inset-0 rounded-full bg-emerald-500/5 animate-ping" />
              <RiSparklingLine className="text-2xl text-emerald-400 animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-widest text-emerald-400 uppercase">Evaluation Engine</h3>
              <p className="text-base font-semibold text-gray-100 leading-snug">Finalizing interview...</p>
              <p className="text-xs text-gray-400 font-medium">Preparing your performance evaluation report...</p>
            </div>
            <div className="h-1 w-36 bg-gray-900 rounded-full overflow-hidden mx-auto">
              <div className="h-full bg-emerald-500 rounded-full animate-progressWidth" style={{ width: '80%', animationDuration: '2.5s' }} />
            </div>
          </div>
        </div>
      </InterviewLayout>
    );
  }

  return (
    <InterviewLayout>
      <div className="flex-1 flex flex-col justify-between max-w-5xl mx-auto w-full p-6 select-none text-gray-100 relative">
        
        {/* Resume Countdown Screen */}
        {resumeCountdown !== null && (
          <div className="absolute inset-0 bg-gray-950/90 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center text-center select-none">
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block mb-2">Resuming session</span>
              <div className="w-24 h-24 rounded-full bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-center mx-auto">
                <span className="text-4xl font-extrabold text-emerald-400 animate-pingScale">{resumeCountdown}</span>
              </div>
            </div>
          </div>
        )}

        {/* TOP CONTEXT HEADER BAR */}
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-gray-800/80 pb-4">
          <div className="flex items-center gap-3">
            <Badge variant="success" size="sm" className="capitalize text-[10px] py-0.5 px-2 bg-emerald-950/50 border border-emerald-500/20 text-emerald-400">
              {interviewType} Interview
            </Badge>
            {interviewType === 'technical' && role && (
              <span className="text-xs text-gray-400 font-semibold border-l border-gray-800 pl-3">
                {role}
              </span>
            )}
          </div>

          {/* Timer and current progress indicator */}
          <div className="flex items-center gap-5">
            <div className="text-right">
              <span className="text-[10px] text-gray-500 font-bold uppercase block tracking-wider leading-none">Pacing Time</span>
              <span className={cn(
                'text-sm font-bold mt-1 block font-mono',
                timerSeconds < 120 ? 'text-red-500 animate-pulse' : 'text-emerald-400'
              )}>
                {formatTime(timerSeconds)} remaining
              </span>
            </div>
            <div className="h-8 w-px bg-gray-800" />
            <div className="text-left">
              <span className="text-[10px] text-gray-500 font-bold uppercase block tracking-wider leading-none">Session Progress</span>
              <span className="text-sm font-bold mt-1 block">
                Question {currentQuestionIndex + 1} of {questionsList.length}
              </span>
            </div>
          </div>
        </header>

        {/* MAIN INTERVIEW STAGE */}
        <main className="flex-1 flex flex-col items-center justify-center py-8 max-w-3xl mx-auto w-full gap-8 relative">
          
          {/* Pause overlay inside main stage */}
          {isPaused && resumeCountdown === null && (
            <div className="absolute inset-0 bg-gray-950/90 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center text-center gap-4 rounded-2xl border border-gray-850">
              <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <RiPauseLine className="text-2xl animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-gray-200">Interview Paused</h3>
                <p className="text-xs text-gray-500 max-w-xs leading-normal">
                  Countdown timer is locked. Resume when you are ready to continue.
                </p>
              </div>
              <Button size="sm" onClick={handleResumeRequest} className="mt-2 bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-amber-500">
                <RiPlayLine className="text-base" />
                Resume Interview
              </Button>
            </div>
          )}

          {/* AI INTERVIEWER AVATAR */}
          <div className="flex flex-col items-center text-center gap-3">
            <div className="relative">
              {/* Circular Avatar Shell */}
              <div className={cn(
                'w-24 h-24 rounded-full bg-gray-900 border-2 flex items-center justify-center transition-all duration-300 relative',
                activeState === 'interviewer_speaking' && !isPaused && resumeCountdown === null ? 'border-emerald-500 bg-emerald-950/10' : 'border-gray-850'
              )}>
                {activeState === 'interviewer_speaking' && !isPaused && resumeCountdown === null && (
                  <div className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" style={{ animationDuration: '2.5s' }} />
                )}
                {activeState === 'moving_to_next_question' ? (
                  <RiSparklingLine className="text-3xl text-emerald-400 animate-spin" style={{ animationDuration: '3s' }} />
                ) : (
                  <RiUserVoiceLine className={cn(
                    'text-3xl transition-colors duration-300',
                    activeState === 'interviewer_speaking' && !isPaused && resumeCountdown === null ? 'text-emerald-400' : 'text-gray-500'
                  )} />
                )}
              </div>

              {/* Speech pulse waveform */}
              {activeState === 'interviewer_speaking' && !isPaused && resumeCountdown === null && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-end gap-0.5 bg-gray-900 border border-gray-800 rounded-full px-2 py-1 h-5 select-none" aria-hidden="true">
                  <span className="w-0.5 h-1 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <span className="w-0.5 h-3 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <span className="w-0.5 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                  <span className="w-0.5 h-3 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                  <span className="w-0.5 h-1 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.5s' }} />
                </div>
              )}
            </div>

            <div className="space-y-0.5">
              <h3 className="text-xs font-bold text-gray-300">AI Lead Interviewer</h3>
              <p className={cn(
                'text-[10px] font-bold tracking-wider uppercase',
                activeState === 'interviewer_speaking' && !isPaused && resumeCountdown === null ? 'text-emerald-400' : 'text-gray-500'
              )}>
                {getInterviewerStatus()}
              </p>
            </div>
          </div>

          {/* ACTIVE QUESTION PANEL */}
          <div className="w-full">
            <Card variant="unstyled" className="bg-gray-900/60 border border-gray-850/80 shadow-md p-6 md:p-8">
              <CardBody className="flex flex-col items-center justify-center text-center">
                {activeState === 'processing_response' || activeState === 'moving_to_next_question' ? (
                  <div className="py-6 flex flex-col items-center justify-center select-none">
                    <Loader 
                      label={activeState === 'processing_response' ? 'Analyzing Response...' : 'Generating Next Question...'} 
                      className="text-emerald-500 text-xs font-semibold" 
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center w-full">
                    {transitionsList[currentQuestionIndex] && (
                      <div className="text-sm md:text-base font-normal text-gray-400 max-w-xl leading-relaxed italic mb-5 animate-fadeInFast select-text">
                        "{transitionsList[currentQuestionIndex]}"
                      </div>
                    )}
                    <div className="flex flex-col items-center gap-2 w-full">
                      {transitionsList[currentQuestionIndex] && (
                        <span className="text-[10px] font-bold text-emerald-500/80 uppercase tracking-widest block select-none">
                          Question
                        </span>
                      )}
                      <p className="text-base md:text-lg font-medium leading-relaxed max-w-xl text-emerald-400 animate-fadeInFast select-text selection:bg-emerald-500/20">
                        {currentQuestionText}
                      </p>
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          {/* RESPONSE HUD AREA */}
          <div className="w-full max-w-xl flex flex-col items-center gap-4">
            {/* Status updates / instructions */}
            <div className="flex items-center gap-2 select-none h-4">
              {activeState === 'candidate_recording' && !isPaused && resumeCountdown === null && (
                <>
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-500 animate-pulse">
                    Recording Answer... Speak clearly
                  </span>
                </>
              )}
              {activeState === 'interviewer_speaking' && !isPaused && resumeCountdown === null && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Interviewer Speaking... Listen carefully
                </span>
              )}
              {activeState === 'waiting_for_candidate' && !isPaused && resumeCountdown === null && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  {responseMode === 'text' ? 'Ready. Type your answer below' : 
                   responseMode === 'hybrid' ? 'Ready. Type below or click "Start Recording" to speak' :
                   'Ready. Click "Start Recording" to speak'}
                </span>
              )}
              {activeState === 'processing_response' && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  {responseMode === 'text' ? 'Submitting response... Please wait' : 'Converting Speech to Text... Please wait'}
                </span>
              )}
            </div>

            {/* TEXT INPUT AREA (For Text or Hybrid Modes) */}
            {(responseMode === 'text' || responseMode === 'hybrid') && (
              <div className="w-full flex flex-col gap-2">
                <textarea
                  value={typedAnswer}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder={
                    activeState === 'interviewer_speaking'
                      ? "Waiting for the interviewer to finish speaking..."
                      : "Type your detailed answer here..."
                  }
                  rows={5}
                  disabled={
                    activeState !== 'waiting_for_candidate' ||
                    isPaused ||
                    resumeCountdown !== null
                  }
                  className={cn(
                    "w-full bg-gray-900/50 border rounded-2xl p-4 text-sm text-gray-100 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none",
                    activeState !== 'waiting_for_candidate'
                      ? "border-gray-800/80 opacity-60 cursor-not-allowed bg-gray-950/20"
                      : "border-gray-800 hover:border-gray-700"
                  )}
                />
              </div>
            )}

            {/* CONTROL ROW (Buttons based on mode) */}
            <div className="w-full flex items-center justify-between gap-3">
              {/* Left Side: Voice controls for Hybrid and Voice Only modes */}
              {responseMode !== 'text' ? (
                <div className="flex-1 flex items-center gap-3">
                  <div className={cn(
                    'flex-1 flex items-center justify-between bg-gray-900/40 border rounded-2xl p-3 select-none relative overflow-hidden transition-all duration-300',
                    activeState === 'candidate_recording' && !isPaused && resumeCountdown === null 
                      ? 'border-red-500/30 bg-red-950/5' 
                      : activeState === 'waiting_for_candidate' && !isPaused && resumeCountdown === null
                      ? 'border-emerald-500/30 bg-emerald-950/5' 
                      : 'border-gray-850'
                  )}>
                    {activeState === 'candidate_recording' && !isPaused && !isMuted && (
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-red-500/10 transition-all duration-200" style={{ width: `${Math.max(10, Math.min(100, (micLevel + 70) * 1.5))}%` }} />
                    )}

                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'w-8.5 h-8.5 rounded-xl flex items-center justify-center transition-all',
                        isMuted 
                          ? 'bg-red-500/10 text-red-500 border border-red-500/20' 
                          : activeState === 'candidate_recording' && !isPaused && resumeCountdown === null
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20 animate-pulse'
                          : activeState === 'waiting_for_candidate' && !isPaused && resumeCountdown === null
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-gray-800 text-gray-400'
                      )}>
                        {isMuted ? <RiMicOffLine className="text-sm" /> : <RiMicLine className="text-sm" />}
                      </div>
                      <div className="text-left font-sans">
                        <h4 className="text-[11px] font-bold text-gray-300 leading-tight">
                          {activeState === 'candidate_recording' ? 'Voice Recording Active' : 'Voice Input'}
                        </h4>
                        <p className="text-[9px] text-gray-500 font-semibold mt-0.5">
                          {activeState === 'candidate_recording' ? 'Speak clearly' : 'Use mic to speak'}
                        </p>
                      </div>
                    </div>

                    {/* Wave Bars */}
                    <div className="flex items-end gap-0.5 h-6">
                      {[0, 1, 2, 3, 4].map((index) => (
                        <span 
                          key={index}
                          className={cn(
                            'w-0.75 rounded transition-all duration-150',
                            activeState === 'candidate_recording' ? 'bg-red-500' : 'bg-emerald-500'
                          )}
                          style={{ height: `${parseInt(getWaveHeightClass(index).replace('h-', ''), 10) * 3}px` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div /> // alignment spacing placeholder
              )}

              {/* Right Side: Submit buttons */}
              {(responseMode === 'text' || responseMode === 'hybrid') && (
                <Button
                  size="md"
                  onClick={submitTextAnswer}
                  disabled={
                    !typedAnswer.trim() ||
                    activeState !== 'waiting_for_candidate' ||
                    isPaused ||
                    resumeCountdown !== null
                  }
                  className="px-6 font-semibold shadow-sm text-sm bg-emerald-600 hover:bg-emerald-700 text-white focus-visible:ring-2 focus-visible:ring-emerald-500 whitespace-nowrap h-12 rounded-xl"
                >
                  Submit Answer
                </Button>
              )}
            </div>

            {/* Error alerts / retry HUD panel */}
            {validationError && (
              <div className="w-full mt-2 animate-fadeInFast select-text">
                <Card variant="unstyled" className="bg-red-950/10 border border-red-500/25 shadow-sm p-4">
                  <CardBody className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">System Alert</span>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed font-medium">
                      {validationError}
                    </p>
                    <div className="flex items-center gap-2">
                      {lastAudioBlobRef.current && (
                        <Button
                          size="xs"
                          onClick={() => uploadAudioResponse(lastAudioBlobRef.current)}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[9px] py-1 px-3"
                        >
                          Retry Upload
                        </Button>
                      )}
                      {responseMode !== 'text' && (
                        <Button
                          size="xs"
                          variant="secondary"
                          onClick={startRecording}
                          className="font-semibold text-[9px] py-1 px-3"
                        >
                          Record Response Again
                        </Button>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </div>
            )}

            {/* SUCCESS & COLLAPSIBLE HISTORY PANEL */}
            {transcript.length > 0 && !validationError && (
              <div className="w-full mt-2 select-none animate-fadeInFast">
                <div className="flex items-center justify-between bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-3.5 text-xs text-emerald-450">
                  <div className="flex items-center gap-2 font-semibold">
                    <RiCheckLine className="text-base text-emerald-400" />
                    <span>Answer Recorded Successfully</span>
                  </div>
                  {transcript[transcript.length - 1]?.duration !== undefined && (
                    <span className="text-gray-405 font-semibold">
                      Duration: {transcript[transcript.length - 1].duration}s
                    </span>
                  )}
                </div>
                
                <div className="mt-2 text-right">
                  <button
                    type="button"
                    onClick={() => setShowHistory(!showHistory)}
                    className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold uppercase tracking-wider transition-colors"
                  >
                    {showHistory ? 'Hide Previous Responses' : 'Expand Previous Responses'}
                  </button>
                </div>

                {showHistory && (
                  <div className="mt-3 space-y-3 max-h-48 overflow-y-auto pr-1 scrollbar-thin border-t border-gray-800/80 pt-3">
                    {transcript.map((item, idx) => (
                      <div key={idx} className="bg-gray-900/30 border border-gray-850/60 rounded-xl p-3 text-[11px] space-y-1.5 text-left">
                        <div className="flex justify-between text-gray-500 font-semibold">
                          <span>Question {idx + 1}</span>
                          <span>{item.duration}s</span>
                        </div>
                        <p className="font-semibold text-gray-300">Q: {item.question}</p>
                        <p className="italic text-gray-400">A: "{item.answer}"</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

        </main>

        {/* STICKY BOTTOM MEETING CONTROL PANEL */}
        <footer className="border-t border-gray-800/80 pt-4 mt-auto flex flex-wrap items-center justify-between gap-4 select-none">
          <div className="flex items-center gap-2">
            {/* Microphone Mute */}
            <Button
              variant={isMuted ? 'danger' : 'secondary'}
              size="sm"
              onClick={handleMuteToggle}
              className={cn(
                'w-10 h-10 p-0 flex items-center justify-center rounded-xl bg-gray-900 border border-gray-800 text-gray-300 hover:bg-gray-850 focus-visible:ring-2 focus-visible:ring-emerald-500',
                isMuted && 'bg-red-950/20 border-red-500/20 text-red-400 hover:bg-red-950/30'
              )}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {isMuted ? <RiMicOffLine className="text-lg" /> : <RiMicLine className="text-lg" />}
            </Button>
            
            {/* Pause Session toggle */}
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePauseClicked}
              disabled={isPaused || resumeCountdown !== null}
              className="w-10 h-10 p-0 flex items-center justify-center rounded-xl bg-gray-900 border border-gray-800 text-gray-300 hover:bg-gray-850 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-label="Pause interview session"
            >
              <RiPauseLine className="text-lg" />
            </Button>
          </div>

          {/* Primary CTA (Recording Controls with Manual Completion) */}
          <div className="flex items-center gap-2">
            {responseMode === 'text' ? (
              activeState === 'waiting_for_candidate' ? (
                <Button
                  size="md"
                  onClick={submitTextAnswer}
                  disabled={!typedAnswer.trim() || isPaused || resumeCountdown !== null}
                  className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-emerald-600 hover:bg-emerald-700 text-white focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl h-10"
                >
                  Submit Answer
                </Button>
              ) : activeState === 'processing_response' ? (
                <Button
                  size="md"
                  disabled
                  className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-gray-905 border border-gray-850 text-gray-500 cursor-not-allowed"
                >
                  <Loader size="xs" className="text-gray-500" />
                  Processing Response
                </Button>
              ) : activeState === 'moving_to_next_question' ? (
                <Button
                  size="md"
                  disabled
                  className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-gray-905 border border-gray-850 text-gray-500 cursor-not-allowed"
                >
                  <RiSparklingLine className="text-base animate-spin" />
                  Next Question
                </Button>
              ) : (
                <Button
                  size="md"
                  disabled
                  className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-gray-900 border border-gray-800 text-gray-500 cursor-not-allowed"
                >
                  <RiUserVoiceLine className="text-base animate-pulse" />
                  Interviewer Speaking
                </Button>
              )
            ) : (
              <>
                {activeState === 'waiting_for_candidate' && (
                  <Button
                    size="md"
                    onClick={startRecording}
                    disabled={isPaused || isMuted || resumeCountdown !== null || micPermissionState === 'denied'}
                    className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-emerald-600 hover:bg-emerald-700 text-white focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <RiMicLine className="text-base animate-pulse" />
                    Start Recording
                  </Button>
                )}

                {activeState === 'candidate_recording' && (
                  <Button
                    size="md"
                    onClick={stopRecording}
                    disabled={isPaused || resumeCountdown !== null}
                    className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-red-600 hover:bg-red-700 text-white focus-visible:ring-2 focus-visible:ring-red-500 animate-pulse"
                  >
                    <RiStopCircleLine className="text-base animate-pulse" />
                    Finish Answer
                  </Button>
                )}

                {activeState === 'interviewer_speaking' && (
                  <Button
                    size="md"
                    disabled
                    className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-gray-900 border border-gray-800 text-gray-500 cursor-not-allowed"
                  >
                    <RiUserVoiceLine className="text-base animate-pulse" />
                    Interviewer Speaking
                  </Button>
                )}

                {activeState === 'processing_response' && (
                  <Button
                    size="md"
                    disabled
                    className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-gray-905 border border-gray-850 text-gray-500 cursor-not-allowed"
                  >
                    <Loader size="xs" className="text-gray-500" />
                    Processing Response
                  </Button>
                )}

                {activeState === 'moving_to_next_question' && (
                  <Button
                    size="md"
                    disabled
                    className="px-6 font-semibold flex items-center gap-1.5 shadow-sm text-sm bg-gray-905 border border-gray-850 text-gray-500 cursor-not-allowed"
                  >
                    <RiSparklingLine className="text-base animate-spin" />
                    Next Question
                  </Button>
                )}
              </>
            )}
          </div>

          {/* Connection Status indicator & Exit */}
          <div className="flex items-center gap-4">
            
            {/* Connection badge */}
            <div className="flex items-center gap-2" aria-live="polite">
              <span className={cn(
                'w-2 h-2 rounded-full',
                connectionStatus === 'Connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-ping'
              )} />
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <RiWifiLine />
                {connectionStatus}
              </span>
            </div>

            <div className="h-6 w-px bg-gray-850" />

            {/* End interview */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExitModalOpen(true)}
              className="text-gray-400 hover:text-red-400 border border-gray-800 hover:border-red-950 bg-gray-900/40 hover:bg-red-950/10 rounded-xl focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <RiStopCircleLine className="text-lg" />
              End Interview
            </Button>
          </div>
        </footer>

        {/* PAUSE CONFIRMATION DIALOG */}
        <Modal
          isOpen={isPauseConfirmOpen}
          onClose={() => setIsPauseConfirmOpen(false)}
          title="Pause interview?"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsPauseConfirmOpen(false)}>
                Continue Interview
              </Button>
              <Button variant="danger" size="sm" onClick={handleConfirmPause}>
                Pause
              </Button>
            </>
          }
        >
          <p className="text-xs text-gray-400 leading-normal">
            The timer will pause and your progress will remain saved. You can resume the mock session whenever you are ready.
          </p>
        </Modal>

        {/* EXIT CONFIRMATION DIALOG */}
        <Modal
          isOpen={isExitModalOpen}
          onClose={() => setIsExitModalOpen(false)}
          title="End interview?"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsExitModalOpen(false)}>
                Continue Interview
              </Button>
              <Button variant="danger" size="sm" onClick={handleEndInterviewConfirm}>
                End Interview
              </Button>
            </>
          }
        >
          <p className="text-xs text-gray-400 leading-normal">
            Your progress will be saved and a performance report will be generated. You will be redirected to the dashboard.
          </p>
        </Modal>

        {/* COMPLETED SUCCESS DIALOG */}
        <Modal
          isOpen={isFinishedModalOpen}
          onClose={handleLeaveInterview}
          title="Interview Completed!"
          footer={
            <Button size="sm" onClick={handleLeaveInterview}>
              Return to Dashboard
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto">
              <RiCheckLine className="text-2xl" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs font-semibold text-gray-900">Congratulations!</p>
              <p className="text-xs text-gray-600 leading-relaxed">
                You have successfully completed your mock session. Your voice responses have been transcribed and logged. You can view the full transcript history on your dashboard.
              </p>
            </div>
          </div>
        </Modal>

      </div>
    </InterviewLayout>
  );
};

export default InterviewRoom;
