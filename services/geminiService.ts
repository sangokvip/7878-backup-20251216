import { DrawnCard } from "../types";
 
 let supabaseClientPromise: Promise<any> | null = null;
 const getSupabaseClient = async () => {
   if (!supabaseClientPromise) {
     supabaseClientPromise = import("../lib/supabase").then((m) => m.supabase as any);
   }
   return supabaseClientPromise;
 };

// --- CONFIGURATION ---
// Use environment variables for VPS configuration (defined in .env)
// Fallback to empty string if not set, logic below handles missing URL.
const VPS_UPLOAD_URL = (import.meta as any).env?.VITE_VPS_UPLOAD_URL || "";
const VPS_UPLOAD_KEY = (import.meta as any).env?.VITE_VPS_UPLOAD_KEY || "";

export const sanitizeHtml = (html: string): string => {
  if (!html) return "";
  return html
    // 1. Remove dangerous tags completely (including content)
    .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, "")
    .replace(/<iframe\b[^>]*>([\s\S]*?)<\/iframe>/gim, "")
    .replace(/<object\b[^>]*>([\s\S]*?)<\/object>/gim, "")
    .replace(/<embed\b[^>]*>([\s\S]*?)<\/embed>/gim, "")
    .replace(/<applet\b[^>]*>([\s\S]*?)<\/applet>/gim, "")
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gim, "") // Remove styles to prevent CSS attacks
    .replace(/<form\b[^>]*>([\s\S]*?)<\/form>/gim, "")

    // 2. Remove dangerous self-closing tags
    .replace(/<(base|link|meta)\b[^>]*>/gim, "")

    // 3. Remove event handlers (on...) - aggressive regex that doesn't rely on leading space
    // Matches: on[word]=[quote]...[quote] OR on[word]=[no-quote-chars]
    .replace(/on\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gim, "")

    // 4. Remove javascript: protocol (The "nuclear option" - safer than trying to parse attributes with regex)
    // We break the word 'javascript' so it can't be executed.
    .replace(/javascript\s*:/gim, "")
    .replace(/vbscript\s*:/gim, "")
    .replace(/data\s*:/gim, ""); // Block data: URIs too (except maybe images, but safer to block all for now if not needed)
};

// Helper to get current session token
const getAuthHeaders = async () => {
  const supabase = await getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  return session ? { 'Authorization': `Bearer ${session.access_token}` } : {};
};

// Helper to save reading to cloud
const saveReadingToCloud = async (
    question: string,
    cards: any,
    spreadId: string | undefined,
    spreadName: string,
    interpretation: string
) => {
    try {
        const authHeaders = await getAuthHeaders();
        // Fire and forget, don't await strictly
        fetch('/api/tarot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify({ 
                mode: 'save_reading', 
                question, 
                cards, 
                spreadId,
                spreadName, 
                interpretation 
            })
        });
    } catch (e) {
        console.warn("Failed to auto-save to cloud:", e);
    }
};

// Helper to upload image to VPS
const uploadToVPS = async (base64Data: string, filename: string): Promise<string | null> => {
    // If URL is not configured (or is default placeholder), skip upload
    if (!VPS_UPLOAD_URL || VPS_UPLOAD_URL.includes("your-domain.com")) return null;

    try {
        const response = await fetch(VPS_UPLOAD_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Upload-Key': VPS_UPLOAD_KEY
            },
            body: JSON.stringify({
                image: base64Data,
                filename: filename
            })
        });

        if (!response.ok) return null;
        
        const data = await response.json();
        if (data.success && data.url) {
            return data.url;
        }
        return null;
    } catch (e) {
        console.warn("VPS Upload Failed, falling back to Base64:", e);
        return null;
    }
};

// NEW: Helper to save generated image to cloud
export const saveGeneratedImage = async (
    cardName: string,
    style: string,
    imageBase64: string
) => {
    try {
        const authHeaders = await getAuthHeaders();
        
        // 1. Try to upload to VPS first
        let finalInterpretation = imageBase64;
        const filename = `tarot_${cardName.replace(/\s+/g, '_')}_${Date.now()}.png`;
        
        const vpsUrl = await uploadToVPS(imageBase64, filename);
        if (vpsUrl) {
            console.log("Image uploaded to VPS:", vpsUrl);
            finalInterpretation = vpsUrl; // Save the URL instead of the huge Base64 string
        }

        // 2. Save metadata (and URL/Base64) to Supabase
        await fetch('/api/tarot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify({ 
                mode: 'save_reading', 
                question: `${cardName} - ${style}`, // Use question field for title
                spreadName: 'SPIRIT_CARD_ART', // Special Tag
                cards: { type: 'art_metadata', style, cardName }, // Metadata
                interpretation: finalInterpretation // Store URL or Base64 here
            })
        });
    } catch (e) {
        console.warn("Failed to save image to cloud:", e);
    }
};

export const getTarotReading = async (
  question: string,
  cards: Record<string | number, any>,
  spreadId?: string,
  spreadName?: string,
  matchDate?: string,
  onStream?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<string> => {
  const authHeaders = await getAuthHeaders();
  
  try {
    const response = await fetch('/api/tarot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders
      },
      body: JSON.stringify({
        question,
        cards,
        spreadId,
        spreadName,
        matchDate
      }),
      signal
    });

    if (!response.ok || !response.body) {
      const errorText = await response.text();
      let errorMessage = errorText;
      try {
          const jsonError = JSON.parse(errorText);
          if (jsonError.error) errorMessage = jsonError.error;
      } catch (e) {}
      throw new Error(errorMessage || "获取解读失败，请稍后重试");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      fullText += chunk;
      if (onStream) onStream(chunk);
    }

    // Auto save if valid reading and spreadName is provided (implies it's a real reading, not a quick lookup)
    // Note: getTarotReading is used for Analysis too, where spreadId='single_card_definition'
    const looksFailed =
      fullText.includes("[Error") ||
      fullText.includes("本次 AI 解读失败") ||
      fullText.includes("本次 AI 追问失败") ||
      fullText.includes("已自动退还积分");

    if (fullText.length > 20 && !looksFailed) {
       await saveReadingToCloud(question, cards, spreadId, spreadName || spreadId || 'General', fullText);
    }

    return fullText;
  } catch (error: any) {
    console.error("AI Service Error:", error);
    throw error;
  }
};

export const getTarotChatStream = async (
    context: { question: string, cards: any, spreadName: string },
    history: { role: string, content: string }[],
    userFollowUp: string,
    onStream: (chunk: string) => void
    ,
    signal?: AbortSignal
): Promise<void> => {
    const authHeaders = await getAuthHeaders();
    
    const response = await fetch('/api/tarot', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...authHeaders
        },
        body: JSON.stringify({
            mode: 'chat',
            question: context.question,
            cards: context.cards,
            spreadName: context.spreadName,
            history,
            userFollowUp
        }),
        signal
    });

    if (!response.ok || !response.body) {
        const errorText = await response.text();
        let errorMessage = errorText;
        try {
            const jsonError = JSON.parse(errorText);
            if (jsonError.error) errorMessage = jsonError.error;
        } catch (e) {}
        throw new Error(errorMessage || "Chat Request Failed");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        if (onStream) onStream(chunk);
    }
};

export const generateSpiritImage = async (
    cardName: string,
    stylePrompt: string,
    signature: string,
    provider: 'gemini' | 'pollinations',
    onLog: (msg: string) => void,
    signal?: AbortSignal
): Promise<string> => {
    const authHeaders = await getAuthHeaders();

    if (provider === 'pollinations') {
        onLog && onLog("Connecting to Pollinations AI...");
        const seed = Math.floor(Math.random() * 1000000);
        const encodedPrompt = encodeURIComponent(`${stylePrompt}, ${cardName}, tarot card, masterpiece, ${signature}`);
        const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=768&height=1024&seed=${seed}&nologo=true`;
        
        onLog && onLog("Downloading image stream...");
        const resp = await fetch(url, { signal });
        if (!resp.ok) throw new Error("Pollinations generation failed");
        const blob = await resp.blob();
        
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    // Gemini (Server-side)
    const response = await fetch('/api/tarot', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...authHeaders
        },
        body: JSON.stringify({
            mode: 'image_generation',
            cardName,
            stylePrompt,
            signature,
            provider
        }),
        signal
    });

    if (!response.ok) {
        const errText = await response.text();
        try {
            const jsonErr = JSON.parse(errText);
            throw new Error(jsonErr.error || errText);
        } catch {
            throw new Error(errText || "Image generation request failed");
        }
    }

    if (!response.body) throw new Error("No response stream");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let finalImageBase64 = "";
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || "";
        
        for (const line of lines.filter(l => l.trim())) {
            try {
                const msg = JSON.parse(line);
                if (msg.type === 'thought' || msg.type === 'ping') {
                    if (onLog && msg.content) onLog(msg.content);
                } else if (msg.type === 'image') {
                    finalImageBase64 = msg.content;
                } else if (msg.type === 'error') {
                    throw new Error(msg.content);
                }
            } catch (e) {
                // Ignore partial JSON chunks
            }
        }
    }

    // Flush any remaining decoder buffer
    buffer += decoder.decode();
    if (buffer.trim()) {
        try {
            const msg = JSON.parse(buffer);
            if (msg.type === 'image') {
                finalImageBase64 = msg.content;
            } else if (msg.type === 'error') {
                throw new Error(msg.content);
            }
        } catch {
            // ignore
        }
    }

    if (!finalImageBase64) throw new Error("Stream ended without image data");
    return finalImageBase64;
};
