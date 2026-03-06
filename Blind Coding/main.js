
import { supabase } from './supabaseClient.js';

function isMobileOrTablet() {
  return (
    /Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent)
    || navigator.maxTouchPoints > 1
  );
}

if (isMobileOrTablet()) {
  document.body.innerHTML = `
    <div style="text-align:center;margin-top:20%;">
      <h2>❌ Mobile Not Supported</h2>
      <p>This game works only on Desktop / Laptop.</p>
    </div>
  `;
}

const userInput = document.getElementById("userInput");
const timerDisplay = document.getElementById("timer");
const submitBtn = document.getElementById("submitBtn");
const startBtn = document.querySelector(".start-btn");
const targetCodeDiv = document.getElementById("targetCode");

// Disable copy, paste, right-click, drag-drop
["copy", "paste", "cut", "contextmenu", "drag", "drop"].forEach(evt => {
  userInput.addEventListener(evt, e => e.preventDefault());
});
document.addEventListener("contextmenu", e => e.preventDefault());

let currentRoundId = null;
let targetCodeText = "";
let timeLeft = 60;
let timerRunning = false;
let countdown = null;
let startTime = null;
let initialDuration = 60; // Default

// Check if user is allowed to play (Single Play Only)
async function initGame() {
  targetCodeDiv.innerHTML = '<div class="loading-text">Loading challenge...</div>';
  startBtn.disabled = true;

  const userEmail = sessionStorage.getItem("userEmail");
  if (!userEmail) {
    window.location.href = "Index.html";
    return;
  }

  try {
    // 1. Check if user has ALREADY played (any score in scores table)
    const { data: hasPlayed, error: rpcError } = await supabase
      .rpc('check_if_played', { email_input: userEmail });

    if (rpcError) throw rpcError;

    if (hasPlayed) {
      alert("You have already played! You can only play one time.");
      targetCodeDiv.innerHTML = '<div class="loading-text">⛔ You have already completed the challenge.</div>';
      startBtn.disabled = true;
      userInput.disabled = true;
      submitBtn.disabled = true;
      return;
    }

    // 2. Get the active round (Assuming there represents the game content)
    const { data: rounds, error: roundsError } = await supabase
      .from('rounds')
      .select('id, target_text, duration')
      .eq('is_active', true)
      .limit(1); // Just get one active round

    if (roundsError) throw roundsError;

    if (!rounds || rounds.length === 0) {
      targetCodeDiv.innerHTML = '<div class="loading-text">No active challenge available right now.</div>';
    } else {
      // Setup Game
      const round = rounds[0];
      currentRoundId = round.id;
      targetCodeText = round.target_text;
      initialDuration = round.duration || 60;
      timeLeft = initialDuration;
      prepareGame();
    }

  } catch (err) {
    console.error("Error loading game:", err);
    targetCodeDiv.innerHTML = '<div class="loading-text">Error connecting. Check internet.</div>';
  }
}

function prepareGame() {
  targetCodeDiv.innerHTML = '<div class="loading-text">✅ Ready! Click START to begin.</div>';
  startBtn.disabled = false;
  startBtn.innerHTML = '<span class="material-symbols-outlined">play_arrow</span> Start Game';

  // Reset Timer
  if (!timeLeft) timeLeft = 60;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  userInput.value = "";
  userInput.disabled = true;
  timerRunning = false;
}

function displayTargetText() {
  targetCodeDiv.innerText = targetCodeText;
  targetCodeDiv.style.filter = "none";
}

startBtn.addEventListener("click", () => {
  try {
    if (!targetCodeText) return;
    if (timerRunning) return;

    // Execute Start
    displayTargetText();

    timerRunning = true;
    startBtn.disabled = true;
    startBtn.innerHTML = '<span class="material-symbols-outlined">timelapse</span> Running...';

    userInput.disabled = false;
    userInput.classList.add("blind-mode");
    userInput.focus();

    startTime = Date.now();
    startCountdown();

  } catch (err) {
    alert("Error starting game: " + err.message);
  }
});

function startCountdown() {
  countdown = setInterval(() => {
    timeLeft--;

    if (timeLeft < 0) timeLeft = 0;

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    if (timeLeft <= 0) {
      finishGame();
    }
  }, 1000);
}

// Calculate Accuracy 
function calculateAccuracy(original, typed) {
  const originalWords = original.trim().split(/\s+/);
  const typedWords = typed.trim().split(/\s+/);
  let correct = 0;

  const limit = Math.min(originalWords.length, typedWords.length);
  for (let i = 0; i < limit; i++) {
    if (originalWords[i] === typedWords[i]) correct++;
  }

  if (limit === 0) return 0;
  return Math.round((correct / originalWords.length) * 100);
}

async function finishGame() {
  clearInterval(countdown);
  timerRunning = false;
  userInput.disabled = true;
  submitBtn.disabled = true; // Prevent double submit

  const typedText = userInput.value;
  const duration = initialDuration || 60;
  let timeTaken = duration - timeLeft;
  if (timeTaken <= 0) timeTaken = 1;

  const accuracy = calculateAccuracy(targetCodeText, typedText);
  const wpm = (typedText.length / 5) / (timeTaken / 60);
  const safeWpm = isFinite(wpm) ? wpm : 0;
  const score = Math.round((accuracy * 10) + safeWpm);

  const userEmail = sessionStorage.getItem("userEmail") || "Anonymous";

  try {
    // ANTI-CHEAT CHECK
    const cheatingReason = detectCheating(typedText, timeTaken);
    if (cheatingReason) {
      console.warn("Cheating detected:", cheatingReason);
      alert("⚠️ Score Rejected: " + cheatingReason);
      // Don't submit, potentially redirect or just stop
      submitBtn.disabled = true;
      return;
    }

    const { error } = await supabase.from('scores').insert({
      player_email: userEmail,
      player_name: sessionStorage.getItem("userName") || "Anonymous",
      score: score,
      accuracy: accuracy,
      time_taken: timeTaken,
      round_id: currentRoundId
    });

    if (error) throw error;

    // ALERTS as requested
    alert("🎉 Game Over! Your score has been submitted successfully.");
    sessionStorage.clear(); // Clear session to prevent re-play in same session
    window.location.href = "results.html";

  } catch (err) {
    console.error("Submission error:", err);
    alert("Error submitting score: " + err.message);
    submitBtn.disabled = false; // Re-enable if error
  }
}

submitBtn.addEventListener("click", () => {
  if (timerRunning) {
    finishGame();
  }
});


// Init
initGame();

/* --- Anti-Cheat Implementation --- */
let keyTimes = [];
let keyHoldTimes = [];
let activeKeys = new Map(); // Track currently held keys
let suspiciousInputDetected = false;
let pasteAttempted = false;

// Monitor Key Presses
userInput.addEventListener("keydown", (e) => {
  if (!e.isTrusted) {
    suspiciousInputDetected = true;
  }
  const now = performance.now();
  keyTimes.push(now);

  // Track hold time start
  if (!activeKeys.has(e.code)) {
    activeKeys.set(e.code, now);
  }
});

userInput.addEventListener("keyup", (e) => {
  if (!e.isTrusted) suspiciousInputDetected = true;

  const now = performance.now();
  if (activeKeys.has(e.code)) {
    const downTime = activeKeys.get(e.code);
    const holdDuration = now - downTime;
    keyHoldTimes.push(holdDuration);
    activeKeys.delete(e.code);
  }
});

// Monitor Input Events (catches some virtual keyboard inputs too)
userInput.addEventListener("input", (e) => {
  if (!e.isTrusted) {
    suspiciousInputDetected = true;
  }
});

// Detect Paste specifically (already blocked, but good to flag)
userInput.addEventListener("paste", (e) => {
  e.preventDefault();
  pasteAttempted = true;
});

// Focus Loss Detection (Tab Switching)
window.addEventListener("blur", () => {
  if (timerRunning) {
    suspiciousInputDetected = true;
    // You could also auto-fail here if you want to be very strict
    console.warn("User switched tabs or lost focus!");
  }
});

function detectCheating(finalText, timeTakenSeconds) {
  // 1. Trusted Event Check
  if (suspiciousInputDetected) return "Untrusted input or Window Focus Lost (Tab Switching).";
  if (pasteAttempted) return "Paste detected.";

  const totalKeys = keyTimes.length;
  const textLen = finalText.length;

  // 2. Keystroke Count Check
  // Logic: You generally need at least 1 keypress per character (ignoring modifier keys which also trigger keydown)
  // If text is 100 chars but only 5 keys pressed => Injection.
  // Allow a small margin of error, but generally keyTimes.length should be >= textLen * 0.8
  if (textLen > 10 && totalKeys < textLen * 0.5) {
    return "Abnormal typing detected (Script Injection).";
  }

  // 3. Speed & Consistency Analysis
  if (keyTimes.length > 5) {
    let intervals = [];
    for (let i = 1; i < keyTimes.length; i++) {
      let diff = keyTimes[i] - keyTimes[i - 1];
      // Filter out large pauses (thinking time) to analyze typing bursts
      if (diff < 2000) {
        intervals.push(diff);
      }
    }

    if (intervals.length > 0) {
      const sum = intervals.reduce((a, b) => a + b, 0);
      const avg = sum / intervals.length;

      // Calculate Standard Deviation
      const squareDiffs = intervals.map(val => Math.pow(val - avg, 2));
      const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / intervals.length;
      const stdDev = Math.sqrt(avgSquareDiff);

      // Heuristic 1: Impossible Speed
      // Sustained typing under 30ms/keystroke (approx 400 WPM) is superhuman
      if (avg < 30 && textLen > 20) {
        return "Typing speed is physically impossible.";
      }

      // Heuristic 2: Robotic Consistency
      // Humans vary their timing. A standard deviation close to 0 means a script.
      // Even pro typists have > 10ms variance.
      // We set a very safe threshold of 5ms.
      if (stdDev < 5 && intervals.length > 20) {
        return "Typing pattern is too consistent (Bot detected).";
      }
    }
  }

  // 4. Hold Time Analysis (Dwell Time)
  if (keyHoldTimes.length > 10) {
    const avgHold = keyHoldTimes.reduce((a, b) => a + b, 0) / keyHoldTimes.length;

    // Heuristic 3: Superhuman Key Release
    // Bots often release keys instantly (< 10ms)
    // Most humans hold keys for 50-150ms. Fast typists might dip to 30-40ms but avg is higher.
    if (avgHold < 15) {
      return "Key hold times are inhumanly short (Bot detected).";
    }

    // Heuristic 4: Robotic Hold Consistency
    const squareDiffs = keyHoldTimes.map(val => Math.pow(val - avgHold, 2));
    const stdDevHold = Math.sqrt(squareDiffs.reduce((a, b) => a + b, 0) / keyHoldTimes.length);

    if (stdDevHold < 5 && keyHoldTimes.length > 20) {
      return "Key release timing is too consistent (Bot detected).";
    }
  }

  return null; // No cheating detected
}

/* --- End Anti-Cheat --- */

