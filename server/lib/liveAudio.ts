import { Buffer } from 'buffer';

export interface WavConversionOptions {
  numChannels: number;
  sampleRate: number;
  bitsPerSample: number;
}

export function parseMimeType(mimeType: string): WavConversionOptions {
  if (!mimeType) {
    return {
      numChannels: 1,
      sampleRate: 24000,
      bitsPerSample: 16
    };
  }

  const [fileType, ...params] = mimeType.split(';').map(s => s.trim());
  const [, format] = fileType ? fileType.split('/') : ['', ''];

  const options: WavConversionOptions = {
    numChannels: 1,
    sampleRate: 24000,
    bitsPerSample: 16,
  };

  if (format && format.startsWith('L')) {
    const bits = parseInt(format.slice(1), 10);
    if (!isNaN(bits)) {
      options.bitsPerSample = bits;
    }
  }

  for (const param of params) {
    const [key, value] = param.split('=').map(s => s.trim());
    if (key === 'rate') {
      const parsedRate = parseInt(value, 10);
      if (!isNaN(parsedRate)) {
        options.sampleRate = parsedRate;
      }
    }
    if (key === 'channels') {
      const parsedChannels = parseInt(value, 10);
      if (!isNaN(parsedChannels)) {
        options.numChannels = parsedChannels;
      }
    }
  }

  return options;
}

export function createWavHeader(dataLength: number, options: WavConversionOptions): Buffer {
  const {
    numChannels,
    sampleRate,
    bitsPerSample,
  } = options;

  const byteRate = Math.floor((sampleRate * numChannels * bitsPerSample) / 8);
  const blockAlign = Math.floor((numChannels * bitsPerSample) / 8);
  const buffer = Buffer.alloc(44);

  buffer.write('RIFF', 0);                      // ChunkID
  buffer.writeUInt32LE(36 + dataLength, 4);     // ChunkSize
  buffer.write('WAVE', 8);                      // Format
  buffer.write('fmt ', 12);                     // Subchunk1ID
  buffer.writeUInt32LE(16, 16);                 // Subchunk1Size (PCM)
  buffer.writeUInt16LE(1, 20);                  // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(numChannels, 22);        // NumChannels
  buffer.writeUInt32LE(sampleRate, 24);         // SampleRate
  buffer.writeUInt32LE(byteRate, 28);           // ByteRate
  buffer.writeUInt16LE(blockAlign, 32);         // BlockAlign
  buffer.writeUInt16LE(bitsPerSample, 34);      // BitsPerSample
  buffer.write('data', 36);                     // Subchunk2ID
  buffer.writeUInt32LE(dataLength, 40);         // Subchunk2Size

  return buffer;
}

export function convertToWav(rawData: string[], mimeType: string): Buffer {
  const options = parseMimeType(mimeType);
  const buffers = rawData.map(data => Buffer.from(data, 'base64'));
  const totalLength = buffers.reduce((acc, b) => acc + b.length, 0);
  const wavHeader = createWavHeader(totalLength, options);
  const pcmPayload = Buffer.concat(buffers);

  return Buffer.concat([wavHeader, pcmPayload]);
}
