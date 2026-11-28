/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 *
 * This class handles displaying and interacting with a single question.
 */

export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = this.quiz.getCurrentQuestion();
    this.index = this.quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((ans) =>
      this.decodeHtml(ans)
    );
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;
    this.keydownHandler = null;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const array = [...this.wrongAnswers, this.correctAnswer];
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  getDifficultyIcon() {
    const diff = this.questionData.difficulty;
    if (diff === 'hard') return 'fa-skull';
    if (diff === 'medium') return 'fa-face-meh';
    return 'fa-face-smile';
  }

  playSound(type) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!Question.audioCtx) {
        Question.audioCtx = new AudioCtx();
      }
      const ctx = Question.audioCtx;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;

      const playTone = (freq, startOffset, duration, wave = 'sine', gainVal = 0.14) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(gainVal, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      if (type === 'correct') {
        playTone(523.25, 0, 0.12, 'triangle', 0.18);
        playTone(659.25, 0.1, 0.12, 'triangle', 0.18);
        playTone(783.99, 0.2, 0.22, 'triangle', 0.2);
      } else if (type === 'wrong') {
        playTone(260, 0, 0.18, 'sawtooth', 0.12);
        playTone(185, 0.15, 0.28, 'sawtooth', 0.12);
      } else if (type === 'timeup') {
        playTone(300, 0, 0.15, 'square', 0.1);
        playTone(220, 0.16, 0.3, 'square', 0.1);
      } else if (type === 'tick') {
        playTone(880, 0, 0.05, 'sine', 0.06);
      } else if (type === 'complete') {
        playTone(523.25, 0, 0.12, 'triangle', 0.16);
        playTone(659.25, 0.11, 0.12, 'triangle', 0.16);
        playTone(783.99, 0.22, 0.12, 'triangle', 0.16);
        playTone(1046.5, 0.33, 0.3, 'triangle', 0.2);
      }
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  escapeAttr(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  displayQuestion() {
    const progress = this.getProgress();
    const difficulty = this.questionData.difficulty;
    const diffIcon = this.getDifficultyIcon();

    const answersHtml = this.allAnswers
      .map((answer, idx) => {
        const escaped = this.escapeAttr(answer);
        return `
          <button type="button" class="answer-btn" data-answer="${escaped}">
            <span class="answer-key">${idx + 1}</span>
            <span class="answer-text">${this.escapeAttr(answer)}</span>
          </button>
        `;
      })
      .join('');

    const html = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.escapeAttr(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid ${diffIcon}"></i>
            <span>${difficulty}</span>
          </div>
          <div class="stat-badge timer" id="timerBadge">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value" id="timerValue">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.escapeAttr(this.question)}</h2>

        <div class="answers-grid">
          ${answersHtml}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value" id="scoreValue">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = html;
    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => this.checkAnswer(btn));
    });

    this.keydownHandler = (e) => {
      if (this.answered) return;
      const keyNum = parseInt(e.key, 10);
      if (keyNum >= 1 && keyNum <= buttons.length) {
        this.checkAnswer(buttons[keyNum - 1]);
      }
    };

    document.addEventListener('keydown', this.keydownHandler);
  }

  removeEventListeners() {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
  }

  startTimer() {
    const timerValueEl = document.getElementById('timerValue');
    const timerBadgeEl = document.getElementById('timerBadge');

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;

      if (timerValueEl) {
        timerValueEl.textContent = this.timeRemaining;
      }

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        if (timerBadgeEl) timerBadgeEl.classList.add('warning');
        this.playSound('tick');
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();
    this.playSound('timeup');

    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add('correct');
      } else {
        btn.classList.add('disabled');
      }
    });

    const card = this.container.querySelector('.question-card');
    const scorePanel = card?.querySelector('.score-panel');
    if (card && scorePanel) {
      const timeUpDiv = document.createElement('div');
      timeUpDiv.className = 'time-up-message';
      timeUpDiv.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      card.insertBefore(timeUpDiv, scorePanel);
    }

    this.animateQuestion(400);
  }

  checkAnswer(choiceElement) {
    if (this.answered || !choiceElement) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    const buttons = this.container.querySelectorAll('.answer-btn');

    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      const scoreEl = document.getElementById('scoreValue');
      if (scoreEl) scoreEl.textContent = this.quiz.score;
      this.playSound('correct');

      buttons.forEach((btn) => {
        if (btn !== choiceElement) btn.classList.add('disabled');
      });
    } else {
      choiceElement.classList.add('wrong');
      this.highlightCorrectAnswer();
      this.playSound('wrong');

      buttons.forEach((btn) => {
        if (
          btn !== choiceElement &&
          btn.dataset.answer.toLowerCase() !== this.correctAnswer.toLowerCase()
        ) {
          btn.classList.add('disabled');
        }
      });
    }

    this.animateQuestion(400);
  }

  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add('correct-reveal');
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.quiz.nextQuestion();
    if (hasMore) {
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      this.playSound('complete');
      this.container.innerHTML = this.quiz.endQuiz();
      const playAgainBtn = document.getElementById('playAgainBtn');
      if (playAgainBtn && typeof this.onQuizEnd === 'function') {
        playAgainBtn.addEventListener('click', () => this.onQuizEnd());
      }
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) {
        card.classList.add('exit');
      }
      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}
