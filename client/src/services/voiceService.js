/**
 * Abstraction layer for AI Voice/TTS output.
 * Future-proof interface to prevent vendor lock-in.
 */
class VoiceService {
  constructor() {
    this.state = 'idle'; // 'idle' | 'pending' | 'playing' | 'complete'
    this.utterance = null;
  }

  speak(text, { onStart, onEnd, onError } = {}) {
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not supported in this browser.');
      this.state = 'complete';
      if (onEnd) onEnd();
      return;
    }

    this.cancel();
    this.state = 'pending';

    this.utterance = new SpeechSynthesisUtterance(text);
    this.utterance.rate = 0.95; // Pacing for realistic interviewer
    this.utterance.pitch = 1.0;

    this.utterance.onstart = () => {
      this.state = 'playing';
      if (onStart) onStart();
    };

    this.utterance.onend = () => {
      this.state = 'complete';
      if (onEnd) onEnd();
    };

    this.utterance.onerror = (e) => {
      // Ignore boundary errors caused by manual cancels
      if (e.error === 'interrupted') {
        this.state = 'idle';
        return;
      }
      this.state = 'idle';
      if (onError) onError(e);
    };

    window.speechSynthesis.speak(this.utterance);
  }

  cancel() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.state = 'idle';
    this.utterance = null;
  }
}

const voiceServiceInstance = new VoiceService();
export default voiceServiceInstance;
