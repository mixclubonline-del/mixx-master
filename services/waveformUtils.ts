
export const extractWaveformData = (audioBuffer: AudioBuffer | null, points: number): number[] => {
  if (!audioBuffer) return [];
  
  const data = audioBuffer.getChannelData(0); // Use the first channel
  const step = Math.floor(data.length / points);
  
  if (step < 1) return [];

  const waveformData: number[] = [];
  for (let i = 0; i < points; i++) {
    const start = i * step;
    let max = 0;
    for (let j = 0; j < step; j++) {
      const val = Math.abs(data[start + j]);
      if (val > max) {
        max = val;
      }
    }
    waveformData.push(max);
  }
  return waveformData;
};
