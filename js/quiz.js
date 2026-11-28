/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 *
 * This class manages the entire quiz game state.
 */

export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = Number(numberOfQuestions);
    this.playerName = playerName || 'Player';
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });

    if (this.category) {
      params.append('category', this.category);
    }

    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();

    if (data.response_code !== 0 || !Array.isArray(data.results) || data.results.length === 0) {
      throw new Error('Could not load enough questions for the selected options. Please try different settings.');
    }

    this.questions = data.results;
    return this.questions;
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex < 0 || this.currentQuestionIndex >= this.questions.length) {
      return null;
    }
    return this.questions[this.currentQuestionIndex];
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    if (this.numberOfQuestions === 0) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  getHighScores() {
    try {
      const saved = localStorage.getItem('quizHighScores');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  isHighScore() {
    const percentage = this.getScorePercentage();
    const highScores = this.getHighScores();

    if (highScores.length < 10) {
      return true;
    }

    const lowestScore = highScores[highScores.length - 1]?.percentage ?? 0;
    return percentage > lowestScore;
  }

  saveHighScore() {
    const highScores = this.getHighScores();
    const newEntry = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    };

    highScores.push(newEntry);
    highScores.sort((a, b) => b.percentage - a.percentage || b.score - a.score);
    const topTen = highScores.slice(0, 10);

    localStorage.setItem('quizHighScores', JSON.stringify(topTen));
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const previousBest = this.getHighScores()[0]?.percentage ?? -1;
    const isNewRecord = percentage > previousBest && percentage > 0;

    if (this.isHighScore()) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();

    const rankClasses = ['gold', 'silver', 'bronze'];
    const leaderboardItemsHtml = highScores
      .map((entry, idx) => {
        const rankClass = rankClasses[idx] ? ` ${rankClasses[idx]}` : '';
        return `
          <li class="leaderboard-item${rankClass}">
            <span class="leaderboard-rank">#${idx + 1}</span>
            <span class="leaderboard-name">${this.escapeHtml(entry.name)}</span>
            <span class="leaderboard-score">${entry.percentage}%</span>
          </li>
        `;
      })
      .join('');

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          isNewRecord
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ''
        }

        ${
          highScores.length > 0
            ? `<div class="leaderboard">
                 <h4 class="leaderboard-title">
                   <i class="fa-solid fa-trophy"></i> Leaderboard
                 </h4>
                 <ul class="leaderboard-list">
                   ${leaderboardItemsHtml}
                 </ul>
               </div>`
            : ''
        }

        <div class="action-buttons">
          <button type="button" class="btn-restart" id="playAgainBtn">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
