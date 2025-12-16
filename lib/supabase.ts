import { createClient } from '@supabase/supabase-js';

// Access environment variables safely handling type issues
// Cast import.meta to any to avoid TypeScript errors if vite/client types are missing or not configured
const env = (import.meta as any).env;

const supabaseUrl = env?.VITE_SUPABASE_URL;
const supabaseAnonKey = env?.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase URL or Key is missing. Auth features will not work.");
}

// Cast to any to avoid type errors with mismatched supabase-js versions
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
) as any;

// Helper to handle "Email Optional" logic
// We use a standard TLD (.com) to satisfy strict regex validators.
// We also sanitize the input to remove spaces or non-standard characters from the email part.
export const formatEmail = (input: string) => {
  if (input.includes('@')) return input;
  
  // 1. Convert to lowercase
  // 2. Remove any characters that aren't letters, numbers, dots, underscores, or hyphens
  const cleanName = input.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  
  // Fallback: If the username becomes empty after cleaning (e.g. was all Chinese characters or emoji),
  // we can't easily generate a consistent login email without a lookup table. 
  // For this simple implementation, we'll assume the user inputs somewhat standard characters 
  // or accept that the generated email might be short. 
  // Ideally, the UI should prompt for English/Number username if no email is provided.
  const emailLocalPart = cleanName.length > 0 ? cleanName : 'user';

  return `${emailLocalPart}@adamtarot.com`;
};