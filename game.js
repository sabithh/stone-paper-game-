// Game Logic
// Manages game state, rounds, scoring, and UI updates

class RockPaperScissorsGame {
    constructor() {
        this.state = 'idle'; // idle, game-active, countdown, playing, result, game-over
        this.playerScore = 0;
        this.computerScore = 0;
        this.currentPlayerGesture = null;
        this.currentComputerGesture = null;
        this.gestureRecognizer = null;
        this.handTracker = null;
        this.capturedGesture = null;
        this.totalRounds = 10;
        this.currentRound = 0;
        this.isGameActive = false;

        this.initializeElements();
        this.initializeHandTracking();
    }

    /**
     * Get DOM element references
     */
    initializeElements() {
        this.elements = {
            webcam: document.getElementById('webcam'),
            canvas: document.getElementById('canvas'),
            gestureLabel: document.getElementById('gesture-label'),
            playButton: document.getElementById('play-button'),
            countdown: document.getElementById('countdown'),
            resultDisplay: document.getElementById('result-display'),
            playerGestureEl: document.getElementById('player-gesture'),
            computerGestureEl: document.getElementById('computer-gesture'),
            resultText: document.getElementById('result-text'),
            playerScoreEl: document.getElementById('player-score'),
            computerScoreEl: document.getElementById('computer-score'),
            statusMessage: document.getElementById('status-message'),
            currentRoundEl: document.getElementById('current-round')
        };

        // Attach event listeners
        this.elements.playButton.addEventListener('click', () => this.startRound());

        // Add keyboard controls (R or Space to start round)
        document.addEventListener('keydown', (event) => {
            if ((event.key === 'r' || event.key === 'R' || event.key === ' ') &&
                this.state === 'idle' &&
                !this.elements.playButton.disabled) {
                event.preventDefault(); // Prevent space from scrolling
                this.startRound();
            }
        });
    }

    /**
     * Initialize hand tracking and gesture recognition
     */
    async initializeHandTracking() {
        this.updateStatus('Initializing camera...');

        this.gestureRecognizer = new GestureRecognizer();

        this.handTracker = new HandTracker(
            this.elements.webcam,
            this.elements.canvas,
            (landmarks) => this.onHandDetected(landmarks)
        );

        const success = await this.handTracker.initialize();

        if (success) {
            this.updateStatus('Ready to play! Press R or Space to start 10 rounds');
            this.elements.playButton.disabled = false;
        } else {
            this.updateStatus('Error: Could not access camera. Please allow camera permissions.');
            this.elements.playButton.disabled = true;
        }
    }

    /**
     * Handle hand detection results
     */
    onHandDetected(landmarks) {
        if (!landmarks) {
            this.elements.gestureLabel.textContent = 'No hand detected';
            this.currentPlayerGesture = null;
            return;
        }

        // Classify gesture
        const gesture = this.gestureRecognizer.classifyGesture(landmarks);
        this.currentPlayerGesture = gesture;

        // Update display
        if (gesture) {
            const emoji = GestureRecognizer.getGestureEmoji(gesture);
            const name = GestureRecognizer.getGestureName(gesture);
            this.elements.gestureLabel.textContent = `${emoji} ${name}`;
        } else {
            this.elements.gestureLabel.textContent = 'Show gesture...';
        }
    }

    /**
     * Start a new game (10 rounds)
     */
    async startRound() {
        if (this.state !== 'idle') return;

        // Reset game
        this.playerScore = 0;
        this.computerScore = 0;
        this.currentRound = 0;
        this.isGameActive = true;
        this.state = 'game-active';
        this.elements.playButton.disabled = true;
        this.elements.playButton.style.display = 'none';
        this.updateScores();

        // Play all 10 rounds
        for (let i = 1; i <= this.totalRounds; i++) {
            this.currentRound = i;
            this.updateRoundDisplay();
            await this.playRound();

            // Wait 2 seconds before next round (except after last round)
            if (i < this.totalRounds) {
                await this.sleep(2000);
            }
        }

        // Game over - show final results
        await this.showGameOver();
    }

    /**
     * Play a single round
     */
    async playRound() {
        this.state = 'countdown';
        this.elements.resultDisplay.classList.add('hidden');
        this.updateStatus(`Round ${this.currentRound} - Get ready!`);

        // Reset gesture recognizer
        this.gestureRecognizer.reset();

        // Countdown: 3, 2, 1
        await this.runCountdown();

        // Capture gesture
        this.captureGesture();

        // Wait for result to be displayed
        await this.sleep(2000);
    }

    /**
     * Run countdown animation
     */
    async runCountdown() {
        this.elements.countdown.classList.remove('hidden');

        for (let i = 3; i > 0; i--) {
            this.elements.countdown.querySelector('.countdown-number').textContent = i;
            await this.sleep(1000);
        }

        this.elements.countdown.querySelector('.countdown-number').textContent = 'GO!';
        await this.sleep(500);

        this.elements.countdown.classList.add('hidden');
    }

    /**
     * Capture the player's gesture and determine result
     */
    captureGesture() {
        const playerGesture = this.currentPlayerGesture;

        if (!playerGesture) {
            this.updateStatus('No gesture detected! Try again.');
            this.state = 'idle';
            this.elements.playButton.disabled = false;
            return;
        }

        // Computer randomly chooses
        const computerGesture = this.getRandomGesture();

        // Determine winner
        const result = this.determineWinner(playerGesture, computerGesture);

        // Update scores
        if (result === 'win') {
            this.playerScore++;
        } else if (result === 'lose') {
            this.computerScore++;
        }

        // Display result
        this.displayResult(playerGesture, computerGesture, result);
    }

    /**
     * Get random gesture for computer
     */
    getRandomGesture() {
        const gestures = ['rock', 'paper', 'scissors'];
        return gestures[Math.floor(Math.random() * gestures.length)];
    }

    /**
     * Determine the winner
     */
    determineWinner(playerGesture, computerGesture) {
        if (playerGesture === computerGesture) {
            return 'tie';
        }

        const winConditions = {
            'rock': 'scissors',
            'scissors': 'paper',
            'paper': 'rock'
        };

        return winConditions[playerGesture] === computerGesture ? 'win' : 'lose';
    }

    /**
     * Display round result
     */
    displayResult(playerGesture, computerGesture, result) {
        this.state = 'result';

        // Update gesture displays
        this.elements.playerGestureEl.textContent = GestureRecognizer.getGestureEmoji(playerGesture);
        this.elements.computerGestureEl.textContent = GestureRecognizer.getGestureEmoji(computerGesture);

        // Update result text
        const resultTexts = {
            'win': 'You Win! 🎉',
            'lose': 'You Lose! 😢',
            'tie': "It's a Tie! 🤝"
        };

        this.elements.resultText.textContent = resultTexts[result];
        this.elements.resultText.className = `result-text ${result}`;

        // Update scores
        this.elements.playerScoreEl.textContent = this.playerScore;
        this.elements.computerScoreEl.textContent = this.computerScore;

        // Show result display
        this.elements.resultDisplay.classList.remove('hidden');

        // Update status
        this.updateStatus(`Round ${this.currentRound}/10: ${resultTexts[result]}`);

        // Set state back to game-active (will continue automatically)
        this.state = 'game-active';
    }

    /**
     * Show game over screen with final results
     */
    async showGameOver() {
        this.isGameActive = false;
        this.state = 'game-over';
        this.elements.resultDisplay.classList.add('hidden');

        // Determine final winner
        let finalMessage = '';
        if (this.playerScore > this.computerScore) {
            finalMessage = `🎉 YOU WIN THE GAME! 🎉\n${this.playerScore} - ${this.computerScore}`;
            this.updateStatus(finalMessage);
        } else if (this.computerScore > this.playerScore) {
            finalMessage = `😢 AI WINS THE GAME! 😢\n${this.playerScore} - ${this.computerScore}`;
            this.updateStatus(finalMessage);
        } else {
            finalMessage = `🤝 GAME TIED! 🤝\n${this.playerScore} - ${this.computerScore}`;
            this.updateStatus(finalMessage);
        }

        // Wait 5 seconds then reset
        await this.sleep(5000);
        this.resetGame();
    }

    /**
     * Reset game to initial state
     */
    resetGame() {
        this.state = 'idle';
        this.playerScore = 0;
        this.computerScore = 0;
        this.currentRound = 0;
        this.isGameActive = false;
        this.updateScores();
        this.updateRoundDisplay();
        this.elements.playButton.disabled = false;
        this.elements.playButton.style.display = 'block';
        this.updateStatus('Ready to play! Press R or Space to start 10 rounds');
    }

    /**
     * Update round display
     */
    updateRoundDisplay() {
        this.elements.currentRoundEl.textContent = this.currentRound;
    }

    /**
     * Update score display
     */
    updateScores() {
        this.elements.playerScoreEl.textContent = this.playerScore;
        this.elements.computerScoreEl.textContent = this.computerScore;
    }

    /**
     * Update status message
     */
    updateStatus(message) {
        this.elements.statusMessage.textContent = message;
    }

    /**
     * Sleep utility
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize game when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
    const game = new RockPaperScissorsGame();
});
