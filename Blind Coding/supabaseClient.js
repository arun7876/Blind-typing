/**
 * SUPABASE CLIENT INITIALIZATION
 * 
 * IMPORTANT: You must replace the placeholders below with your actual Supabase credentials.
 * 1. Go to https://supabase.com/dashboard/project/_/settings/api
 * 2. Copy "Project URL" -> SUPABASE_URL
 * 3. Copy "anon public" Key -> SUPABASE_ANON_KEY
 */

const SUPABASE_URL = "https://ifrouqfzvzkshrcwqjvn.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlmcm91cWZ6dnprc2hyY3dxanZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkzMjUzOTIsImV4cCI6MjA3NDkwMTM5Mn0.2Myu-t-XOCGpr1srUJ5WYfCjke0QdP6DW-WLeW0QbyI";

if (SUPABASE_URL.includes("YOUR_SUPABASE_URL")) {
    console.error("⚠️ Supabase credentials not set! Please edit supabaseClient.js");
    alert("⚠️ Developer Alert: Please configure Supabase credentials in supabaseClient.js");
}

// Initialize Supabase
// We assume the supabase-js library is loaded via CDN in the HTML file
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export { supabase };
