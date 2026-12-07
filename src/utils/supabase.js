import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isConfigured = Boolean(supabaseUrl && supabaseKey);
export const supabase = createClient(supabaseUrl || 'http://localhost', supabaseKey || 'missing');

export const BUCKET = 'birthly';
export const ADMIN_EMAIL = 'admin@birthly.app';
