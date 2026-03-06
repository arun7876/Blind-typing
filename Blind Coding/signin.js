/*
  signin.js (Simplified for Symposium)
  - No password required (or optional)
  - Stores email/name in sessionStorage
  - Redirects to Blind-Typing.html
*/

import { supabase } from './supabaseClient.js';

document.addEventListener("DOMContentLoaded", () => {
  const signInForm = document.getElementById("signInForm");

  if (signInForm) {
    signInForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const emailInput = document.getElementById("email");
      const button = signInForm.querySelector("button");
      const originalText = button.innerText;

      const email = emailInput.value.trim();

      if (!email) {
        alert("Please enter your email.");
        return;
      }

      // Configuration: Replace this with your deployed Web App URL
      const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyTU1eAVYkQziEhNtqQv46uAiP1qWlJxIcSHgkWXb7o0wmcLaDfBtXzD8Eetf4duvBo/exec";

      if (GOOGLE_SCRIPT_URL.includes("YOUR_")) {
        // Fallback for demo/development if URL is not set
        console.warn("Script URL not set. Allowing access for demo.");
        alert("⚠️ Developer Alert: Google Script URL is not configured in signin.js. Allowing access for testing.");
        sessionStorage.setItem("userEmail", email);
        window.location.href = "Blind-Typing.html";
        return;
      }

      // Show loading state
      button.disabled = true;
      button.innerText = "Verifying...";

      fetch(`${GOOGLE_SCRIPT_URL}?email=${encodeURIComponent(email)}&action=verify`)
        .then(response => response.json())
        .then(async data => {
          if (data.valid) {

            // CHECK IF ALREADY PLAYED
            try {
              const { data: hasPlayed, error: rpcError } = await supabase
                .rpc('check_if_played', { email_input: email });

              if (rpcError) {
                console.error("RPC Error:", rpcError);
                // Decide if you want to block or allow on error. 
                // Safest is alert and allow contacting admin, but for now we might alert error.
              }

              if (hasPlayed) {
                alert("⛔ Access Denied: You have already played this game. One attempt per user.");
                button.disabled = false;
                button.innerText = originalText;
                return; // STOP HERE
              }

            } catch (err) {
              console.error("Check played error:", err);
            }

            sessionStorage.setItem("userEmail", email);
            if (data.name) {
              sessionStorage.setItem("userName", data.name);
            }
            window.location.href = "Blind-Typing.html";
          } else {
            alert(data.error || "Access Denied. Please check your registration status.");
            button.disabled = false;
            button.innerText = originalText;
          }
        })
        .catch(error => {
          console.error("Error:", error);
          alert("Verification failed due to a network error. Please try again.");
          button.disabled = false;
          button.innerText = originalText;
        });
    });
  }
});
