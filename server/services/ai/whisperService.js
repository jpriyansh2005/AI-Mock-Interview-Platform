/**
 * Whisper Speech-to-Text Service using Groq API
 */

const transcribeAudio = async (audioBuffer, mimeType, filename = 'audio.webm') => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured.');
  }

  // Mock response support for testing when real keys/network are restricted
  if (apiKey === 'gsk_mock_key_for_testing') {
    if (filename.includes('docker_fup')) {
      return "I want to trigger follow-up about Docker";
    }
    if (filename.includes('duplicate_trigger')) {
      return "I want to trigger duplicate question";
    }
    if (filename.includes('validation_trigger')) {
      return "I want to trigger validation failure";
    }
    return "This is a simulated speech transcription for testing Whisper Large v3 integration.";
  }

  try {
    const formData = new FormData();
    const blob = new Blob([audioBuffer], { type: mimeType });
    formData.append('file', blob, filename);
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'json');

    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Whisper API returned status ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    return result.text || '';
  } catch (error) {
    console.error('[whisperService.transcribeAudio] Error:', error);
    throw error;
  }
};

module.exports = {
  transcribeAudio
};
