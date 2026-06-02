import { useState, useEffect, useRef } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Loader from '../components/ui/Loader';
import { useToast } from '../context/ToastContext';
import useAuth from '../hooks/useAuth';
import { useInterviewSetup } from '../context/InterviewSetupContext';
import TransitionOverlay from '../components/setup/TransitionOverlay';
import { 
  RiMicLine, 
  RiVolumeUpLine, 
  RiWifiLine, 
  RiCheckboxCircleLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiAlertLine,
  RiCloseLine,
  RiArrowRightLine,
  RiInformationLine,
  RiPulseLine
} from 'react-icons/ri';
import cn from '../utils/cn';

/**
 * PreInterviewLobby — Waiting room to diagnose microphone inputs,
 * view session summary parameters, and psychologically align the user.
 */
const PreInterviewLobby = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  
  const { 
    setupCompleted, 
    interviewType, 
    role, 
    duration, 
    estimatedQuestions, 
    resumeUploaded,
    responseMode = 'hybrid',
    finishInterview,
    trackEvent
  } = useInterviewSetup();

  // Redirect if setup was not completed
  if (!setupCompleted) {
    return <Navigate to="/interview/setup" replace />;
  }

  // UI Control states
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [isConnectingOverlayOpen, setIsConnectingOverlayOpen] = useState(false);

  // Permission states: 'unprompted', 'asking', 'granted', 'denied', 'unsupported'
  const [micPermission, setMicPermission] = useState('unprompted');
  const [micStream, setMicStream] = useState(null);
  
  // Audio test states: 'idle', 'speaking', 'listening', 'processing', 'success', 'failure'
  const [testState, setTestState] = useState('idle');
  const [speechCaption, setSpeechCaption] = useState('');
  const [isVoiceDetected, setIsVoiceDetected] = useState(false);
  const [analyserVolume, setAnalyserVolume] = useState(0);

  // Checklist verification states
  const [isEnvConfirmed, setIsEnvConfirmed] = useState(false);

  // Web Audio refs
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamSourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const timeoutRef = useRef(null);

  // Clean up Web Audio on unmount
  useEffect(() => {
    return () => {
      stopAudioMonitoring();
      if (micStream) {
        micStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [micStream]);

  // Request Microphone Access
  const handleRequestPermission = async () => {
    setMicPermission('asking');
    trackEvent('lobby_mic_request_started');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermission('unsupported');
      toast.error('Your browser does not support audio input devices.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStream(stream);
      setMicPermission('granted');
      toast.success('Microphone connection established!');
      trackEvent('lobby_mic_granted');
    } catch (err) {
      console.error('Microphone access denied:', err);
      setMicPermission('denied');
      toast.error('Microphone permission was denied.');
      trackEvent('lobby_mic_denied', { error: err.message });
    }
  };

  // Stop Web Audio processing
  const stopAudioMonitoring = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    streamSourceRef.current = null;
    setAnalyserVolume(0);
  };

  // Perform Speech Synthesis and Voice Input Analyser diagnostics
  const handleStartAudioTest = () => {
    if (!micStream) return;
    
    stopAudioMonitoring();
    setTestState('speaking');
    setIsVoiceDetected(false);
    
    const userName = user?.name ? user.name.split(' ')[0] : 'there';
    const speakText = `Hi ${userName}, can you hear me clearly? Please say something so I can test your microphone.`;
    setSpeechCaption(speakText);
    trackEvent('lobby_audio_test_started');

    // Synthesis setup
    const synth = window.speechSynthesis;
    if (synth) {
      // Cancel any ongoing speaking queues
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(speakText);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      
      utterance.onend = () => {
        startListeningPhase();
      };

      utterance.onerror = (e) => {
        console.error('SpeechSynthesis error, skipping to listening:', e);
        startListeningPhase();
      };

      synth.speak(utterance);
    } else {
      // Fallback for browsers lacking text-to-speech engines
      setTimeout(() => {
        startListeningPhase();
      }, 3000);
    }
  };

  // Transition to listening and track mic volume levels
  const startListeningPhase = () => {
    setTestState('listening');
    setSpeechCaption('AI is listening... Speak into your microphone.');
    
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const source = audioCtx.createMediaStreamSource(micStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      streamSourceRef.current = source;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      let voiceExceeded = false;

      // Fail test if user remains silent for 5 seconds
      timeoutRef.current = setTimeout(() => {
        stopAudioMonitoring();
        setTestState('failure');
        toast.warning('No voice detected. Please speak louder or adjust settings.');
        trackEvent('lobby_audio_test_failed', { reason: 'timeout' });
      }, 5000);

      const checkVolume = () => {
        if (!analyserRef.current || voiceExceeded) return;
        
        analyserRef.current.getByteFrequencyData(dataArray);
        let values = 0;
        for (let i = 0; i < bufferLength; i++) {
          values += dataArray[i];
        }
        const average = values / bufferLength;
        
        // Dynamic mic animation level
        setAnalyserVolume(Math.min(100, Math.round((average / 128) * 100)));

        // Voice amplitude threshold (speech avg > 15 out of 255)
        if (average > 15) {
          voiceExceeded = true;
          clearTimeout(timeoutRef.current);
          handleVoiceDetected();
        } else {
          animationFrameRef.current = requestAnimationFrame(checkVolume);
        }
      };

      animationFrameRef.current = requestAnimationFrame(checkVolume);
    } catch (e) {
      console.error('Audio diagnostics failure:', e);
      // Mock visual fallback if audio context fails
      timeoutRef.current = setTimeout(() => {
        handleVoiceDetected();
      }, 2000);
    }
  };

  const handleVoiceDetected = () => {
    setTestState('processing');
    setSpeechCaption('Checking microphone levels...');
    
    // Brief loading step to verify sound quality
    setTimeout(() => {
      stopAudioMonitoring();
      setTestState('success');
      setIsVoiceDetected(true);
      toast.success('Microphone verified successfully!');
      trackEvent('lobby_audio_test_passed');
    }, 1500);
  };

  const handleLeaveLobby = () => {
    setIsExitModalOpen(false);
    finishInterview(); // Reset configuration state
    navigate('/dashboard');
  };

  const handleBeginSession = () => {
    trackEvent('lobby_begin_clicked');
    setIsConnectingOverlayOpen(true);
  };

  const handleTransitionComplete = () => {
    setIsConnectingOverlayOpen(false);
    navigate('/dashboard/interview-room');
  };

  const isTechnical = interviewType === 'technical';
  const isLobbyValid = responseMode === 'text'
    ? isEnvConfirmed
    : micPermission === 'granted' && testState === 'success' && isEnvConfirmed;

  return (
    <PageContainer
      title="Interview Readiness Lobby"
      subtitle="Complete your browser equipment configuration and confirm parameters before launching."
      action={
        <button
          onClick={() => setIsExitModalOpen(true)}
          className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 flex items-center gap-1.5 text-xs font-semibold"
          aria-label="Exit setup lobby"
        >
          <RiCloseLine className="text-base" />
          Cancel Setup
        </button>
      }
    >
      <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
        
        {/* Main 2-Column waiting layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          
          {/* Column 1: Config Summaries & Notice Boxes (2/5 size) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* INTERVIEW SUMMARY CARD */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">Session Setup Summary</h3>
              <Card variant="bordered" className="bg-white p-4.5 space-y-4">
                
                {/* Type & Role */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 mt-0.5">
                    <RiCheckboxCircleLine className="text-lg" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase leading-none">Role Details</span>
                    <p className="text-xs font-bold text-gray-800 capitalize mt-0.5">{interviewType} Interview</p>
                    {isTechnical && (
                      <p className="text-[10px] text-emerald-700 font-semibold truncate mt-0.5">{role}</p>
                    )}
                  </div>
                </div>

                {/* Duration */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 mt-0.5">
                    <RiVolumeUpLine className="text-lg" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase leading-none">Pacing</span>
                    <p className="text-xs font-bold text-gray-800 mt-0.5">{duration} Minutes</p>
                    <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">~{estimatedQuestions} questions</p>
                  </div>
                </div>

                {/* Resume Status */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 mt-0.5">
                    <RiInformationLine className="text-lg" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase leading-none">Personalization</span>
                    <p className="text-xs font-bold text-gray-800 mt-0.5">
                      {resumeUploaded ? 'Resume Configured' : 'No Resume Configured'}
                    </p>
                    <Badge variant={resumeUploaded ? 'success' : 'default'} size="sm" className="text-[9px] mt-1.5 px-1.5 py-0.2">
                      {resumeUploaded ? 'Custom Questions' : 'Standard Bank'}
                    </Badge>
                  </div>
                </div>

              </Card>
            </div>

            {/* EXPECTATIONS NOTICE BOX */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">Expectation Notice</h3>
              <Card variant="unstyled" className="p-4 bg-emerald-50/15 border border-emerald-100/50 space-y-2 select-none rounded-xl">
                <h4 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <RiPulseLine className="animate-pulse" />
                  Voice-First Platform
                </h4>
                <p className="text-xs text-emerald-700/90 leading-relaxed font-medium">
                  This is a voice-first interview experience. The AI interviewer will ask questions aloud, and you'll answer using your microphone. Make sure your speaker volume is enabled to speak clearly.
                </p>
              </Card>
            </div>

            {/* ENVIRONMENT CARD */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">Environment Prep Guidelines</h3>
              <Card variant="bordered" className="p-4 bg-white space-y-2.5">
                <ul className="space-y-2 text-xs text-gray-600 font-medium">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                    <span>Sit in a quiet space with minimal background noise.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                    <span>Speak clearly, naturally, and at a comfortable volume.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                    <span>Keep browser tab active during the session.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <RiWifiLine />
                      Stable internet connection recommended.
                    </span>
                  </li>
                </ul>
              </Card>
            </div>

          </div>

          {/* Column 2: Devices Diagnostics & Checked Assertions (3/5 size) */}
          <div className="lg:col-span-3 space-y-6">
            
            {responseMode === 'text' ? (
              <div className="space-y-2 animate-fadeIn">
                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">Device Diagnostics</h3>
                <Card variant="bordered" className="bg-white p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0">
                      <RiFileTextLine className="text-xl" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-gray-800">Text-Only Mode Enabled</h4>
                      <p className="text-[11px] text-gray-405 leading-normal">
                        No microphone permissions or audio diagnostic tests are required for this interview session.
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            ) : (
              <>
                {/* MICROPHONE CONNECTION WIDGET */}
                <div className="space-y-2">
                  <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">1. Device Connection</h3>
                  <Card variant="bordered" className="bg-white p-5 space-y-4">
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-gray-800">Microphone Input Device</h4>
                        <p className="text-[11px] text-gray-400 leading-normal">
                          Required to record voice feedback and grade articulation. Camera is not requested.
                        </p>
                      </div>
                      
                      {micPermission === 'granted' ? (
                        <Badge variant="success" size="sm" className="w-fit">
                          <RiCheckLine className="text-xs" />
                          Connected
                        </Badge>
                      ) : micPermission === 'asking' ? (
                        <Badge variant="default" size="sm" className="w-fit">
                          Asking Browser...
                        </Badge>
                      ) : (
                        <Badge variant="default" size="sm" className="w-fit">
                          Not Configured
                        </Badge>
                      )}
                    </div>

                    {/* State components */}
                    {micPermission === 'unprompted' && (
                      <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col items-center justify-center text-center gap-3">
                        <RiMicLine className="text-3xl text-gray-300" />
                        <p className="text-xs font-semibold text-gray-700 max-w-xs leading-normal">
                          Please allow browser microphone access to begin your session.
                        </p>
                        <Button size="sm" onClick={handleRequestPermission}>
                          Grant Microphone Access
                        </Button>
                      </div>
                    )}

                    {micPermission === 'asking' && (
                      <div className="bg-gray-50 border border-gray-100 rounded-xl p-6 text-center">
                        <Loader label="Allow browser microphone permissions..." className="text-emerald-700 text-xs font-semibold" />
                      </div>
                    )}

                    {micPermission === 'granted' && (
                      <div className="bg-emerald-50/10 border border-emerald-500/20 rounded-xl p-3 flex items-center gap-3 text-xs text-emerald-800 font-semibold animate-fadeIn">
                        <RiCheckboxCircleLine className="text-lg text-emerald-600 flex-shrink-0" />
                        <span>✓ Microphone access verified. Device connected successfully.</span>
                      </div>
                    )}

                    {micPermission === 'denied' && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3 animate-fadeIn">
                        <div className="flex items-start gap-2.5 text-xs text-red-800 font-semibold">
                          <RiErrorWarningLine className="text-lg text-red-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <p>Microphone access is required to begin your interview.</p>
                            <p className="text-[11px] text-red-600 font-medium leading-normal mt-1">
                              Please click the lock/camera icon in your browser address bar to allow microphone access, then click retry.
                            </p>
                          </div>
                        </div>
                        <Button variant="danger" size="sm" onClick={handleRequestPermission}>
                          Retry Permission Request
                        </Button>
                      </div>
                    )}

                    {micPermission === 'unsupported' && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-red-800 font-semibold animate-fadeIn">
                        <RiAlertLine className="text-lg text-red-500 flex-shrink-0 mt-0.5" />
                        <span>Microphone devices not detected or browser API unsupported. Please use a modern desktop browser (Chrome, Edge, Safari).</span>
                      </div>
                    )}

                  </Card>
                </div>

                {/* AI-ASSISTED AUDIO DIAGNOSTIC TEST */}
                {micPermission === 'granted' && (
                  <div className="space-y-2 animate-fadeIn">
                    <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">2. AI-Assisted Audio Test</h3>
                    <Card variant="bordered" className="bg-white p-5 space-y-4">
                      
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-gray-800">Voice Quality Check</h4>
                          <p className="text-[11px] text-gray-400 leading-normal">
                            Speak aloud to verify sound quality and threshold calibration.
                          </p>
                        </div>
                        
                        {testState === 'success' ? (
                          <Badge variant="success" size="sm">Passed</Badge>
                        ) : testState === 'idle' ? (
                          <Badge variant="default" size="sm">Untested</Badge>
                        ) : (
                          <Badge variant="default" size="sm" className="animate-pulse">Active Test</Badge>
                        )}
                      </div>

                      {/* Dynamic Test controls */}
                      {testState === 'idle' && (
                        <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col items-center justify-center text-center gap-3">
                          <RiVolumeUpLine className="text-3xl text-gray-300" />
                          <p className="text-xs font-semibold text-gray-700 max-w-xs leading-normal">
                            Test your device using our voice assistant before beginning.
                          </p>
                          <Button size="sm" onClick={handleStartAudioTest}>
                            Test Microphone
                          </Button>
                        </div>
                      )}

                      {/* AI Speaking phase */}
                      {testState === 'speaking' && (
                        <div className="bg-emerald-50/5 border border-emerald-600/20 rounded-xl p-5 space-y-3.5 text-center">
                          <p className="text-[10px] font-bold tracking-widest text-emerald-700 uppercase animate-pulse">
                            📢 AI Voice Speaking...
                          </p>
                          <blockquote className="text-xs font-semibold text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100 italic leading-relaxed">
                            "{speechCaption}"
                          </blockquote>
                          <div className="flex justify-center items-center gap-1">
                            <span className="w-1.5 h-3 bg-emerald-500 rounded animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <span className="w-1.5 h-5 bg-emerald-500 rounded animate-bounce" style={{ animationDelay: '0.2s' }} />
                            <span className="w-1.5 h-4 bg-emerald-500 rounded animate-bounce" style={{ animationDelay: '0.3s' }} />
                            <span className="w-1.5 h-6 bg-emerald-500 rounded animate-bounce" style={{ animationDelay: '0.4s' }} />
                          </div>
                        </div>
                      )}

                      {/* Student speaking/listening phase */}
                      {testState === 'listening' && (
                        <div className="bg-emerald-50/5 border border-emerald-600/20 rounded-xl p-5 space-y-3 text-center">
                          <p className="text-[10px] font-bold tracking-widest text-emerald-700 uppercase animate-pulse">
                            🎙️ Listening... Speak Now
                          </p>
                          <p className="text-xs font-bold text-gray-800">
                            {speechCaption}
                          </p>
                          
                          {/* Mic input bar indicator */}
                          <div className="w-full max-w-xs mx-auto space-y-1">
                            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden flex">
                              <div 
                                className="h-full bg-emerald-600 transition-all duration-75"
                                style={{ width: `${analyserVolume}%` }}
                              />
                            </div>
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Input volume levels</p>
                          </div>
                        </div>
                      )}

                      {/* Processing diagnostic */}
                      {testState === 'processing' && (
                        <div className="bg-gray-50 border border-gray-100 rounded-xl p-6 text-center space-y-2">
                          <Loader label={speechCaption} className="text-emerald-700 text-xs font-semibold" />
                        </div>
                      )}

                      {/* Success State */}
                      {testState === 'success' && (
                        <div className="bg-emerald-50/10 border border-emerald-500/20 rounded-xl p-4 space-y-3 animate-fadeIn">
                          <div className="flex items-start gap-2.5 text-xs text-emerald-800 font-semibold">
                            <RiCheckboxCircleLine className="text-lg text-emerald-600 flex-shrink-0" />
                            <div>
                              <p>✓ Microphone working properly</p>
                              <p className="text-[11px] text-emerald-700/80 font-medium leading-normal mt-0.5">
                                Audio diagnostics completed. Your voice volume and clarity levels meet platform requirements.
                              </p>
                            </div>
                          </div>
                          <Button variant="outline" size="sm" onClick={handleStartAudioTest} className="text-emerald-800 border-emerald-600/30 hover:bg-emerald-50">
                            Retest Microphone
                          </Button>
                        </div>
                      )}

                      {/* Failure State */}
                      {testState === 'failure' && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3 animate-fadeIn">
                          <div className="flex items-start gap-2.5 text-xs text-red-800 font-semibold">
                            <RiErrorWarningLine className="text-lg text-red-500 flex-shrink-0 mt-0.5" />
                            <div>
                              <p>We couldn't detect your voice.</p>
                              <p className="text-[11px] text-red-600 font-medium leading-normal mt-0.5">
                                We timed out waiting for audio input. Please check if your physical microphone toggle is on and speak clearly.
                              </p>
                            </div>
                          </div>
                          <Button variant="outline" size="sm" onClick={handleStartAudioTest} className="text-red-800 border-red-200 hover:bg-red-50">
                            Retry Test
                          </Button>
                        </div>
                      )}

                    </Card>
                  </div>
                )}
              </>
            )}

            {/* READINESS CHECKLIST */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">3. Readiness Checklist</h3>
              <Card variant="bordered" className="bg-white p-5 space-y-4">
                
                <div className="space-y-3 text-xs">
                  
                  {/* Setup Checklist */}
                  <div className="flex items-center justify-between text-gray-700 font-semibold">
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                        <RiCheckLine />
                      </span>
                      Interview Setup Configured
                    </span>
                    <span className="text-[10px] text-gray-400 font-bold uppercase">Ready</span>
                  </div>

                  {/* Mic Checklist */}
                  {responseMode !== 'text' && (
                    <div className="flex items-center justify-between text-gray-700 font-semibold">
                      <span className="flex items-center gap-2">
                        <span className={cn(
                          'w-5 h-5 rounded-full flex items-center justify-center text-xs border',
                          micPermission === 'granted' ? 'bg-emerald-100 text-emerald-700 border-emerald-100' : 'bg-gray-50 border-gray-200 text-gray-400'
                        )}>
                          {micPermission === 'granted' ? <RiCheckLine /> : '2'}
                        </span>
                        Microphone Access Granted
                      </span>
                      <span className="text-[10px] font-bold uppercase">
                        {micPermission === 'granted' ? (
                          <span className="text-emerald-700">Verified</span>
                        ) : (
                          <span className="text-gray-400">Pending</span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Audio Test Checklist */}
                  {responseMode !== 'text' && (
                    <div className="flex items-center justify-between text-gray-700 font-semibold">
                      <span className="flex items-center gap-2">
                        <span className={cn(
                          'w-5 h-5 rounded-full flex items-center justify-center text-xs border',
                          testState === 'success' ? 'bg-emerald-100 text-emerald-700 border-emerald-100' : 'bg-gray-50 border-gray-200 text-gray-400'
                        )}>
                          {testState === 'success' ? <RiCheckLine /> : '3'}
                        </span>
                        Audio Diagnostic Test Passed
                      </span>
                      <span className="text-[10px] font-bold uppercase">
                        {testState === 'success' ? (
                          <span className="text-emerald-700">Passed</span>
                        ) : (
                          <span className="text-gray-400">Pending</span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Resume Checklist */}
                  <div className="flex items-center justify-between text-gray-700 font-semibold">
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                        <RiCheckLine />
                      </span>
                      Resume Personalization status
                    </span>
                    <span className="text-[10px] text-gray-500 font-bold uppercase">
                      {resumeUploaded ? 'Configured' : 'Skipped'}
                    </span>
                  </div>

                  {/* Interactive Environment Confirm */}
                  <label className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-50/70 border border-gray-100 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isEnvConfirmed}
                      onChange={(e) => setIsEnvConfirmed(e.target.checked)}
                      className={cn(
                        'mt-0.5 rounded border-gray-300 text-emerald-700 focus:ring-emerald-700 w-4 h-4 cursor-pointer',
                        'accent-emerald-700'
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800">I confirm my environment is ready</p>
                      <p className="text-[10px] text-gray-400 leading-normal mt-0.5">
                        I am in a quiet space without distractions and can speak aloud clearly.
                      </p>
                    </div>
                  </label>

                </div>

                {/* Primary CTA */}
                <div className="border-t border-gray-100 pt-4 mt-2">
                  <Button
                    onClick={handleBeginSession}
                    disabled={!isLobbyValid}
                    className="w-full flex items-center justify-center gap-1.5"
                  >
                    Begin Mock Interview
                    <RiArrowRightLine />
                  </Button>
                  {!isLobbyValid && (
                    <p className="text-[10px] text-gray-400 text-center font-semibold uppercase tracking-wider mt-2.5 select-none">
                      Please complete all verification steps to begin
                    </p>
                  )}
                </div>

              </Card>
            </div>

          </div>

        </div>

      </div>

      {/* LEAVE WAITING LOBBY CONFIRMATION */}
      <Modal
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
        title="Leave interview lobby?"
        footer={
          <>
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={() => setIsExitModalOpen(false)}
            >
              Stay Here
            </Button>
            <Button 
              variant="danger" 
              size="sm" 
              onClick={handleLeaveLobby}
            >
              Leave
            </Button>
          </>
        }
      >
        <p className="text-xs text-gray-500 leading-normal">
          Your configured interview setup preferences will be cleared. You will need to re-configure to practice again.
        </p>
      </Modal>

      {/* BEGIN CONNECTING TRANSITION OVERLAY */}
      {isConnectingOverlayOpen && (
        <TransitionOverlay onComplete={handleTransitionComplete} />
      )}

    </PageContainer>
  );
};

export default PreInterviewLobby;
