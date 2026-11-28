/**
 * ============================================
 * MAIN ENTRY POINT (index.js)
 * ============================================
 */

import Quiz from './quiz.js';
import Question from './question.js';

// ============================================
// DOM Element References
// ============================================
const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptions = document.getElementById('difficultyOptions');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.querySelector('.questions-container');

let currentQuiz = null;

// ============================================
// Loading & Error UI Helpers
// ============================================
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loader = questionsContainer.querySelector('.loading-overlay');
  if (loader) {
    loader.remove();
  }
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message || 'Failed to load questions. Please try again.'}</p>
      <button type="button" class="btn-play retry-btn" id="retryBtn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  const retryBtn = document.getElementById('retryBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', resetToStart);
  }
}

// ============================================
// Form Validation & Reset
// ============================================
function validateForm() {
  const rawVal = questionsNumber.value.trim();
  if (!rawVal) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }

  const num = Number(rawVal);
  if (Number.isNaN(num) || num < 1) {
    return { isValid: false, error: 'Number of questions must be at least 1.' };
  }
  if (num > 50) {
    return { isValid: false, error: 'Number of questions cannot exceed 50.' };
  }

  return { isValid: true, error: null };
}

function showFormError(message) {
  const existingError = quizOptionsForm.querySelector('.form-error');
  if (existingError) {
    existingError.remove();
  }

  const errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

  quizOptionsForm.insertBefore(errorDiv, startQuizBtn);

  setTimeout(() => {
    errorDiv.style.transition = 'opacity 0.3s ease';
    errorDiv.style.opacity = '0';
    setTimeout(() => errorDiv.remove(), 300);
  }, 3000);
}

function resetToStart() {
  questionsContainer.innerHTML = '';
  playerNameInput.value = '';
  questionsNumber.value = '10';

  // Reset custom select UI & hidden inputs
  categoryInput.value = '';
  const categorySelect = document.getElementById('categorySelect');
  if (categorySelect) {
    categorySelect.dataset.value = '';
    const firstOpt = categorySelect.querySelector('.custom-select-option[data-value=""]');
    if (firstOpt) firstOpt.click();
  }

  difficultyOptions.value = 'easy';
  const difficultySelect = document.getElementById('difficultySelect');
  if (difficultySelect) {
    difficultySelect.dataset.value = 'easy';
    const easyOpt = difficultySelect.querySelector('.custom-select-option[data-value="easy"]');
    if (easyOpt) easyOpt.click();
  }

  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

// ============================================
// Start Quiz Flow
// ============================================
async function startQuiz() {
  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = playerNameInput.value.trim() || 'Player';
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value || 'easy';
  const numberOfQuestions = parseInt(questionsNumber.value, 10);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add('hidden');
  showLoading();

  try {
    const questions = await currentQuiz.getQuestions();
    hideLoading();

    if (!questions || questions.length === 0) {
      showError('No questions found. Please try different options.');
      return;
    }

    const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
    firstQuestion.displayQuestion();
  } catch (err) {
    hideLoading();
    showError(err.message || 'Failed to load questions. Please try again.');
  }
}

// ============================================
// Event Listeners
// ============================================
startQuizBtn.addEventListener('click', startQuiz);

questionsNumber.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    startQuiz();
  }
});

quizOptionsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  startQuiz();
});
