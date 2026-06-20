/**
 * WGTBAM 2.0 Prep AI - Application Core logic
 * Features sound synthesis, Canvas Confetti integration, dynamic Gemini PDF creation, and LocalStorage caching.
 */

// --- STATE MANAGEMENT ---
const state = {
    apiKey: localStorage.getItem('wgtbam_gemini_apikey') || '',
    category: 'General Affairs',
    difficulty: 'Easy',
    questionCount: 5,
    questions: [],
    currentQuestionIndex: 0,
    score: 0,
    timer: null,
    timeLeft: 30,
    isAnswered: false,
    selectedOption: null
};

// --- SYNTHESIZED AUDIO (Web Audio API fallback) ---
const playSound = (type) => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (type === 'click') {
            osc.frequency.setValueAtTime(600, now);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'success') {
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554.37, now + 0.1);
            osc.frequency.setValueAtTime(659.25, now + 0.2);
            osc.frequency.setValueAtTime(880, now + 0.3);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
        } else if (type === 'fail') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.linearRampToValueAtTime(110, now + 0.4);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
            osc.start(now);
            osc.stop(now + 0.45);
        } else if (type === 'tick') {
            osc.frequency.setValueAtTime(800, now);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        }
    } catch (e) {
        console.warn("Web Audio playback failed:", e);
    }
};

// --- DOM ELEMENTS REFERENCE ---
const configPanel = document.getElementById('config-panel');
const loadingPanel = document.getElementById('loading-panel');
const quizPanel = document.getElementById('quiz-panel');
const resultPanel = document.getElementById('result-panel');

const categoryCards = document.querySelectorAll('.category-card');
const difficultyBtns = document.querySelectorAll('#difficulty-control .segment-btn');
const countBtns = document.querySelectorAll('#count-control .segment-btn');
const startGameBtn = document.getElementById('start-game-btn');

const currentCategoryText = document.getElementById('current-category');
const currentDifficultyText = document.getElementById('current-difficulty');
const timerCountText = document.getElementById('timer-count');
const currentQNumText = document.getElementById('current-q-num');
const totalQNumText = document.getElementById('total-q-num');
const pointsDisplayText = document.getElementById('points-display');
const progressBarFill = document.getElementById('progress-bar-fill');
const questionText = document.getElementById('question-text');
const optionButtons = document.querySelectorAll('.option-btn');
const nextQBtn = document.getElementById('next-q-btn');

const resultStatusText = document.getElementById('result-status');
const resultScoreText = document.getElementById('result-score');
const resultTotalText = document.getElementById('result-total');
const resultFeedbackText = document.getElementById('result-feedback');

const copyQuestionsBtn = document.getElementById('copy-questions-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const shareBtn = document.getElementById('share-btn');
const restartBtn = document.getElementById('restart-btn');

const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const apiKeyInput = document.getElementById('api-key-input');

const leaderboardBtn = document.getElementById('leaderboard-btn');
const leaderboardModal = document.getElementById('leaderboard-modal');
const closeLeaderboardBtn = document.getElementById('close-leaderboard-btn');
const clearLeaderboardBtn = document.getElementById('clear-leaderboard-btn');
const leaderboardBody = document.getElementById('leaderboard-body');
const leaderboardEmpty = document.getElementById('leaderboard-empty');

// --- APP INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initSettings();
    setupConfigSelection();
    setupEventHandlers();
    updateLeaderboardTable();
});

// Settings / API Key modal interaction
const initSettings = () => {
    if (state.apiKey) {
        apiKeyInput.value = state.apiKey;
    } else {
        // Automatically open configuration modal to remind user to set API key
        setTimeout(() => {
            toggleModal(settingsModal, true);
        }, 800);
    }
};

const toggleModal = (modalElement, show) => {
    if (show) {
        modalElement.classList.add('active-modal');
    } else {
        modalElement.classList.remove('active-modal');
    }
};

// Handling standard panel transitions
const navigateToSection = (activeSection) => {
    [configPanel, loadingPanel, quizPanel, resultPanel].forEach(panel => {
        panel.classList.remove('active-section');
        panel.classList.add('hidden-section');
    });
    activeSection.classList.remove('hidden-section');
    activeSection.classList.add('active-section');
};

// Setup step selection styling & state binds
const setupConfigSelection = () => {
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            playSound('click');
            categoryCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.category = card.dataset.category;
        });
    });

    difficultyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            playSound('click');
            difficultyBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.difficulty = btn.dataset.value;
        });
    });

    countBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            playSound('click');
            countBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.questionCount = parseInt(btn.dataset.value, 10);
        });
    });
};

// Configure basic modal operations
const setupEventHandlers = () => {
    settingsBtn.addEventListener('click', () => {
        playSound('click');
        toggleModal(settingsModal, true);
    });
    closeSettingsBtn.addEventListener('click', () => toggleModal(settingsModal, false));
    saveSettingsBtn.addEventListener('click', () => {
        playSound('click');
        const key = apiKeyInput.value.trim();
        if (key) {
            state.apiKey = key;
            localStorage.setItem('wgtbam_gemini_apikey', key);
            toggleModal(settingsModal, false);
        } else {
            alert('Please enter a valid API key.');
        }
    });

    leaderboardBtn.addEventListener('click', () => {
        playSound('click');
        toggleModal(leaderboardModal, true);
        updateLeaderboardTable();
    });
    closeLeaderboardBtn.addEventListener('click', () => toggleModal(leaderboardModal, false));
    clearLeaderboardBtn.addEventListener('click', () => {
        playSound('click');
        if (confirm('Clear preparation history?')) {
            localStorage.removeItem('wgtbam_leaderboard');
            updateLeaderboardTable();
        }
    });

    startGameBtn.addEventListener('click', startQuizPrep);
    nextQBtn.addEventListener('click', handleNextQuestion);
    restartBtn.addEventListener('click', () => {
        playSound('click');
        navigateToSection(configPanel);
    });

    // Option selections
    optionButtons.forEach(btn => {
        btn.addEventListener('click', () => handleOptionSelection(btn));
    });

    // Action items
    copyQuestionsBtn.addEventListener('click', copyQuestionsToClipboard);
    downloadPdfBtn.addEventListener('click', exportQuizAsPDF);
    shareBtn.addEventListener('click', shareUserScore);
};

// --- API GENERATION ---
async function startQuizPrep() {
    playSound('click');
    if (!state.apiKey) {
        alert('Please configure your Google Gemini API Key first.');
        toggleModal(settingsModal, true);
        return;
    }

    navigateToSection(loadingPanel);

    try {
        const questions = await fetchQuestionsFromAI();
        if (questions && questions.length > 0) {
            state.questions = questions;
            state.currentQuestionIndex = 0;
            state.score = 0;
            initQuizPanel();
        } else {
            throw new Error("Empty dataset returned from the model.");
        }
    } catch (err) {
        console.error(err);
        alert('API error. Please check your network connection and API key configuration.');
        navigateToSection(configPanel);
    }
}

async function fetchQuestionsFromAI() {
    const apiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${state.apiKey}`;
    
    // Targeted prep prompt optimization
    const customPrompt = `Generate exactly ${state.questionCount} multiple-choice quiz questions for students preparing for WGTBAM 2.0.

Category: ${state.category}
Difficulty: ${state.difficulty}

Requirements:
- Questions must be highly educational, accurate, and completely factual.
- Context instructions: 
  * "Governance & OAU History" focuses on Obafemi Awolowo University (Great Ife) history, prominent landmarks, student union leaders, administrative records, and Organization of African Unity landmarks.
  * "General Affairs" focuses on Nigerian and African affairs, geography, international structures.
  * "Sports" focuses on international, African, and Nigerian sports history, athletes, records.
  * "Entertainment" focuses on Nollywood, global cinema, mainstream music (including Afrobeats, global pop), pop-culture history.
- Each question must have four options labeled A, B, C, and D.
- Include the correct answer exactly as 'A', 'B', 'C', or 'D'.
- Avoid duplicate questions.
- Return ONLY valid JSON structured precisely using the schema requested below.`;

    const requestPayload = {
        contents: [{
            parts: [{
                text: customPrompt
            }]
        }],
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        question: { type: "STRING" },
                        optionA: { type: "STRING" },
                        optionB: { type: "STRING" },
                        optionC: { type: "STRING" },
                        optionD: { type: "STRING" },
                        correctAnswer: { type: "STRING", description: "Must be exactly 'A', 'B', 'C', or 'D'" }
                    },
                    required: ["question", "optionA", "optionB", "optionC", "optionD", "correctAnswer"]
                }
            }
        }
    };

    const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
        throw new Error(`API returned status code ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.candidates[0].content.parts[0].text;
    return JSON.parse(responseText);
}

// --- QUIZ GAMEPLAY CORE ---
function initQuizPanel() {
    navigateToSection(quizPanel);
    currentCategoryText.textContent = state.category;
    currentDifficultyText.textContent = state.difficulty;
    totalQNumText.textContent = state.questions.length;
    displayQuestion();
}

function displayQuestion() {
    state.isAnswered = false;
    state.selectedOption = null;
    nextQBtn.disabled = true;

    const currentQ = state.questions[state.currentQuestionIndex];
    currentQNumText.textContent = state.currentQuestionIndex + 1;
    pointsDisplayText.textContent = `Points: ${state.score}`;
    
    // Update progress bar
    const progressPercent = ((state.currentQuestionIndex + 1) / state.questions.length) * 100;
    progressBarFill.style.width = `${progressPercent}%`;

    // Reset styles on option buttons
    optionButtons.forEach(btn => {
        btn.className = "option-btn";
        btn.style.pointerEvents = "auto";
    });

    // Inject active data values
    questionText.textContent = currentQ.question;
    optionButtons[0].querySelector('.option-text').textContent = currentQ.optionA;
    optionButtons[1].querySelector('.option-text').textContent = currentQ.optionB;
    optionButtons[2].querySelector('.option-text').textContent = currentQ.optionC;
    optionButtons[3].querySelector('.option-text').textContent = currentQ.optionD;

    // Reset and start countdown timer
    resetTimer();
}

function resetTimer() {
    clearInterval(state.timer);
    state.timeLeft = 30;
    timerCountText.textContent = state.timeLeft;
    
    const timerBox = document.getElementById('timer-box');
    timerBox.style.color = "var(--danger)";
    timerBox.style.background = "rgba(239, 68, 68, 0.1)";

    state.timer = setInterval(() => {
        state.timeLeft--;
        timerCountText.textContent = state.timeLeft;
        playSound('tick');

        if (state.timeLeft <= 0) {
            clearInterval(state.timer);
            handleTimeExpiration();
        }
    }, 1000);
}

function handleOptionSelection(selectedBtn) {
    if (state.isAnswered) return;
    
    clearInterval(state.timer);
    state.isAnswered = true;
    state.selectedOption = selectedBtn.dataset.option;

    const currentQ = state.questions[state.currentQuestionIndex];
    const correctAns = currentQ.correctAnswer.trim().toUpperCase();

    // Lock interaction
    optionButtons.forEach(btn => {
        btn.style.pointerEvents = "none";
        btn.classList.add('locked');
    });

    if (state.selectedOption === correctAns) {
        selectedBtn.classList.add('correct');
        state.score++;
        pointsDisplayText.textContent = `Points: ${state.score}`;
        playSound('success');
    } else {
        selectedBtn.classList.add('wrong');
        // highlight correct option in green
        optionButtons.forEach(btn => {
            if (btn.dataset.option === correctAns) {
                btn.classList.add('correct');
            }
        });
        playSound('fail');
    }

    nextQBtn.disabled = false;
}

function handleTimeExpiration() {
    state.isAnswered = true;
    const currentQ = state.questions[state.currentQuestionIndex];
    const correctAns = currentQ.correctAnswer.trim().toUpperCase();

    optionButtons.forEach(btn => {
        btn.style.pointerEvents = "none";
        btn.classList.add('locked');
        if (btn.dataset.option === correctAns) {
            btn.classList.add('correct');
        }
    });

    playSound('fail');
    nextQBtn.disabled = false;
}

function handleNextQuestion() {
    playSound('click');
    state.currentQuestionIndex++;
    if (state.currentQuestionIndex < state.questions.length) {
        displayQuestion();
    } else {
        displayResults();
    }
}

// --- RESULTS & CONGRATULATIONS ---
function displayResults() {
    navigateToSection(resultPanel);
    resultScoreText.textContent = state.score;
    resultTotalText.textContent = state.questions.length;

    const percentage = (state.score / state.questions.length) * 100;
    
    // Dynmically scale final feedback levels
    if (percentage >= 80) {
        resultStatusText.textContent = "Excellent!";
        resultFeedbackText.textContent = "Superb execution! You are tracking perfectly towards WGTBAM 2.0 standards.";
        triggerConfettiCelebration();
    } else if (percentage >= 50) {
        resultStatusText.textContent = "Good Effort!";
        resultFeedbackText.textContent = "Highly progressive work. Re-generate other preparation batches to scale higher.";
    } else {
        resultStatusText.textContent = "Keep Practicing!";
        resultFeedbackText.textContent = "Preparation creates excellence. Review your OAU and General Affairs modules and try again!";
    }

    saveScoreToLeaderboard();
}

const triggerConfettiCelebration = () => {
    if (typeof confetti === 'function') {
        const duration = 3 * 1000;
        const end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#2563eb', '#fbbf24', '#ffffff']
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#2563eb', '#fbbf24', '#ffffff']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }
};

// --- EXTRA UTILITIES (Copy, PDF, Share, Leaderboard) ---

function copyQuestionsToClipboard() {
    playSound('click');
    let copyText = `WGTBAM 2.0 Prep Quiz - ${state.category} (${state.difficulty})\n\n`;
    state.questions.forEach((q, index) => {
        copyText += `${index + 1}. ${q.question}\n`;
        copyText += `   A: ${q.optionA}\n`;
        copyText += `   B: ${q.optionB}\n`;
        copyText += `   C: ${q.optionC}\n`;
        copyText += `   D: ${q.optionD}\n`;
        copyText += `   Correct Answer: ${q.correctAnswer}\n\n`;
    });

    navigator.clipboard.writeText(copyText)
        .then(() => alert('Successfully copied all prep questions to your clipboard.'))
        .catch(err => alert('Failed to copy questions: ' + err));
}

function exportQuizAsPDF() {
    playSound('click');
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
        alert("PDF generator library is currently unavailable.");
        return;
    }

    const doc = new jsPDF();
    let yPos = 20;

    // Document styling
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(37, 99, 235);
    doc.text("WGTBAM 2.0 Preparation Sheet", 15, yPos);
    yPos += 10;

    doc.setFontSize(12);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`Category: ${state.category} | Difficulty: ${state.difficulty}`, 15, yPos);
    doc.text(`Prepared dynamically via WGTBAM 2.0 Prep AI`, 15, yPos + 6);
    yPos += 20;

    state.questions.forEach((q, idx) => {
        if (yPos > 270) {
            doc.addPage();
            yPos = 20;
        }

        doc.setFont("Helvetica", "bold");
        doc.setTextColor(30, 41, 59);
        const splitQuestion = doc.splitTextToSize(`${idx + 1}. ${q.question}`, 180);
        doc.text(splitQuestion, 15, yPos);
        yPos += (splitQuestion.length * 7);

        doc.setFont("Helvetica", "normal");
        doc.setTextColor(71, 85, 105);
        doc.text(`  A: ${q.optionA}`, 15, yPos);
        doc.text(`  B: ${q.optionB}`, 15, yPos + 6);
        doc.text(`  C: ${q.optionC}`, 15, yPos + 12);
        doc.text(`  D: ${q.optionD}`, 15, yPos + 18);
        
        doc.setFont("Helvetica", "bold");
        doc.setTextColor(16, 185, 129);
        doc.text(`  Correct: Option ${q.correctAnswer}`, 15, yPos + 24);
        
        yPos += 35;
    });

    doc.save(`WGTBAM_2_Prep_${state.category.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
}

function shareUserScore() {
    playSound('click');
    const shareMessage = `I just prepared for WGTBAM 2.0 and scored ${state.score}/${state.questions.length} on ${state.category} (${state.difficulty})! Prepare yourself with WGTBAM 2.0 Prep AI.`;

    if (navigator.share) {
        navigator.share({
            title: 'WGTBAM 2.0 Prep Score',
            text: shareMessage,
            url: window.location.href
        }).catch(err => console.log('Sharing dismissed', err));
    } else {
        navigator.clipboard.writeText(shareMessage + " " + window.location.href)
            .then(() => alert('Share message copied to clipboard!'))
            .catch(() => alert('Unable to complete share command.'));
    }
}

// --- LEADERBOARD & STORAGE LOGIC ---
function saveScoreToLeaderboard() {
    const record = {
        category: state.category,
        difficulty: state.difficulty,
        score: state.score,
        total: state.questions.length,
        date: new Date().toLocaleDateString()
    };

    let history = [];
    try {
        history = JSON.parse(localStorage.getItem('wgtbam_leaderboard')) || [];
    } catch (e) {
        history = [];
    }

    history.unshift(record);
    localStorage.setItem('wgtbam_leaderboard', JSON.stringify(history));
}

function updateLeaderboardTable() {
    let history = [];
    try {
        history = JSON.parse(localStorage.getItem('wgtbam_leaderboard')) || [];
    } catch (e) {
        history = [];
    }

    leaderboardBody.innerHTML = '';

    if (history.length === 0) {
        leaderboardEmpty.classList.remove('hidden-element');
        return;
    }

    leaderboardEmpty.classList.add('hidden-element');

    history.forEach((record, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${index + 1}</strong></td>
            <td>${record.category}</td>
            <td><span class="tag">${record.difficulty}</span></td>
            <td><strong>${record.score}</strong> / ${record.total}</td>
            <td style="color: var(--text-secondary);">${record.date}</td>
        `;
        leaderboardBody.appendChild(row);
    });
}