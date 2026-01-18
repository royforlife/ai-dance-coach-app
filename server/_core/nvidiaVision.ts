import fs from 'fs';
import path from 'path';
import OpenAI from 'openai';

const kApiKey = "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";

const openai = new OpenAI({
  apiKey: kApiKey,
  baseURL: 'https://integrate.api.nvidia.com/v1',
});

const kSupportedList: Record<string, [string, string]> = {
  "png": ["image/png", "image_url"],
  "jpg": ["image/jpeg", "image_url"],
  "jpeg": ["image/jpeg", "image_url"],
  "webp": ["image/webp", "image_url"],
  "mp4": ["video/mp4", "video_url"],
  "webm": ["video/webm", "video_url"],
  "mov": ["video/mov", "video_url"]
};

// Get file extension
function getExtension(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return ext.slice(1); // remove the leading dot
}

// Get MIME type
function mimeType(ext: string): string {
  return kSupportedList[ext][0];
}

// Get media type
function mediaType(ext: string): string {
  return kSupportedList[ext][1];
}

// Encode media file to base64
function encodeMediaBase64(mediaFile: string): string {
  const fileBuffer = fs.readFileSync(mediaFile);
  return fileBuffer.toString('base64');
}

// Encode media buffer to base64
function encodeMediaBufferBase64(buffer: Buffer): string {
  return buffer.toString('base64');
}

interface AnalyzeMediaOptions {
  mediaFiles?: string[];
  mediaBuffers?: { buffer: Buffer; mimeType: string; type: 'image' | 'video' }[];
  query: string;
  stream?: boolean;
}

/**
 * Analyze media (images or video) using NVIDIA Vision API
 * @param options - Configuration object
 * @returns Analysis result from NVIDIA API
 */
export async function analyzeMedia(options: AnalyzeMediaOptions) {
  const { mediaFiles = [], mediaBuffers = [], query, stream = false } = options;
  
  let hasVideo = false;
  let content: any;

  // Build content based on whether we have media
  if (mediaFiles.length === 0 && mediaBuffers.length === 0) {
    // Text-only mode
    content = query;
  } else {
    // Build content array with text and media
    content = [{ type: "text", text: query }];

    // Process file paths
    for (const mediaFile of mediaFiles) {
      const ext = getExtension(mediaFile);
      if (!(ext in kSupportedList)) {
        throw new Error(`${mediaFile} format is not supported`);
      }

      const mediaTypeKey = mediaType(ext);
      if (mediaTypeKey === "video_url") {
        hasVideo = true;
      }

      console.log(`Encoding ${mediaFile} as base64...`);
      const base64Data = encodeMediaBase64(mediaFile);
      
      // Add media to content array
      const mediaObj = {
        type: mediaTypeKey,
        [mediaTypeKey]: {
          url: `data:${mimeType(ext)};base64,${base64Data}`
        }
      };
      content.push(mediaObj);
    }

    // Process buffers
    for (const { buffer, mimeType: mime, type } of mediaBuffers) {
      const mediaTypeKey = type === 'video' ? 'video_url' : 'image_url';
      if (mediaTypeKey === "video_url") {
        hasVideo = true;
      }

      console.log(`Encoding buffer as base64...`);
      const base64Data = encodeMediaBufferBase64(buffer);
      
      // Add media to content array
      const mediaObj = {
        type: mediaTypeKey,
        [mediaTypeKey]: {
          url: `data:${mime};base64,${base64Data}`
        }
      };
      content.push(mediaObj);
    }

    if (hasVideo && (mediaFiles.length + mediaBuffers.length) !== 1) {
      throw new Error("Only a single video is supported.");
    }
  }

  // Videos only support /no_think, images support both
  const systemPrompt = hasVideo ? "/no_think" : "/think";

  const messages = [
    {
      "role": "system" as const,
      "content": systemPrompt
    },
    {
      "role": "user" as const,
      "content": content
    }
  ];

  const payload = {
    max_tokens: 4096,
    temperature: 1,
    top_p: 1,
    frequency_penalty: 0,
    presence_penalty: 0,
    messages: messages,
    stream: stream,
    model: "nvidia/nemotron-nano-12b-v2-vl"
  };

  // Use OpenAI client
  if (stream) {
    const completion = await openai.chat.completions.create(payload);
    return completion; // Return stream for caller to handle
  } else {
    const completion = await openai.chat.completions.create({ ...payload, stream: false });
    return completion.choices[0]?.message?.content || "";
  }
}

/**
 * Analyze dance video and provide feedback
 * @param videoPath - Path to video file or buffer
 * @param query - Specific question or analysis request
 */
export async function analyzeDanceVideo(
  videoSource: string | Buffer,
  query: string = "Analyze this dance video. Describe the movements, technique, and provide constructive feedback on form and execution."
): Promise<string> {
  if (typeof videoSource === 'string') {
    return analyzeMedia({
      mediaFiles: [videoSource],
      query,
      stream: false
    }) as Promise<string>;
  } else {
    return analyzeMedia({
      mediaBuffers: [{ buffer: videoSource, mimeType: 'video/mp4', type: 'video' }],
      query,
      stream: false
    }) as Promise<string>;
  }
}
