/**
 * Decodes any browser MediaRecorder Blob (webm/ogg/mp4) into 16 kHz mono Float32Array PCM
 * required by Whisper speech recognition models.
 */
export async function blobTo16kMonoPcm(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error("Web Audio API is unavailable to decode microphone audio.");
  }

  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const targetSampleRate = 16000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
    const offline = new OfflineAudioContext(1, frameCount, targetSampleRate);

    const monoBuffer = offline.createBuffer(1, decoded.length, decoded.sampleRate);
    const channelOut = monoBuffer.getChannelData(0);

    if (decoded.numberOfChannels === 1) {
      channelOut.set(decoded.getChannelData(0));
    } else {
      const left = decoded.getChannelData(0);
      const right = decoded.getChannelData(1);
      for (let i = 0; i < decoded.length; i += 1) {
        channelOut[i] = (left[i] + right[i]) * 0.5;
      }
    }

    const source = offline.createBufferSource();
    source.buffer = monoBuffer;
    source.connect(offline.destination);
    source.start(0);

    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  } finally {
    audioCtx.close().catch(() => {});
  }
}
