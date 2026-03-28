// Gesture Recognition Logic
// Analyzes hand landmarks to classify rock, paper, or scissors gestures

class GestureRecognizer {
    constructor() {
        this.currentGesture = null;
        this.gestureHistory = [];
        this.historySize = 5; // For smoothing
    }

    /**
     * Main function to classify gesture from hand landmarks
     * @param {Array} landmarks - Array of 21 hand landmark objects with x, y, z coordinates
     * @returns {string|null} - 'rock', 'paper', 'scissors', or null
     */
    classifyGesture(landmarks) {
        if (!landmarks || landmarks.length !== 21) {
            return null;
        }

        const fingerStates = this.analyzeFingersExtended(landmarks);
        let gesture = null;

        // Count extended fingers
        const extendedCount = fingerStates.filter(state => state).length;

        // Rock: All fingers curled (0-1 extended)
        if (extendedCount <= 1) {
            gesture = 'rock';
        }
        // Paper: All fingers extended (4-5 extended)
        else if (extendedCount >= 4) {
            gesture = 'paper';
        }
        // Scissors: Only index and middle fingers extended
        else if (this.isScissorsGesture(fingerStates)) {
            gesture = 'scissors';
        }

        // Add to history for smoothing
        this.gestureHistory.push(gesture);
        if (this.gestureHistory.length > this.historySize) {
            this.gestureHistory.shift();
        }

        // Return most common gesture in recent history
        return this.getMostCommonGesture();
    }

    /**
     * Analyze which fingers are extended
     * @param {Array} landmarks - Hand landmarks
     * @returns {Array<boolean>} - [thumb, index, middle, ring, pinky] extended states
     */
    analyzeFingersExtended(landmarks) {
        const fingerTips = [4, 8, 12, 16, 20]; // Landmark indices for fingertips
        const fingerPIPs = [2, 6, 10, 14, 18]; // Landmark indices for PIP joints (lower joints)
        
        const extended = [];

        // Check thumb (special case - horizontal direction)
        const thumbTip = landmarks[4];
        const thumbIP = landmarks[3];
        const thumbMCP = landmarks[2];
        const thumbExtended = Math.abs(thumbTip.x - thumbMCP.x) > Math.abs(thumbIP.x - thumbMCP.x);
        extended.push(thumbExtended);

        // Check other fingers (vertical direction)
        for (let i = 1; i < 5; i++) {
            const tipY = landmarks[fingerTips[i]].y;
            const pipY = landmarks[fingerPIPs[i]].y;
            
            // Finger is extended if tip is above (lower y value) the PIP joint
            const fingerExtended = tipY < pipY - 0.05; // 0.05 threshold for noise
            extended.push(fingerExtended);
        }

        return extended;
    }

    /**
     * Check if the gesture is specifically scissors
     * @param {Array<boolean>} fingerStates - Extended states of fingers
     * @returns {boolean}
     */
    isScissorsGesture(fingerStates) {
        const [thumb, index, middle, ring, pinky] = fingerStates;
        
        // Index and middle extended, ring and pinky curled
        // Thumb can be either extended or curled
        return index && middle && !ring && !pinky;
    }

    /**
     * Get the most common gesture from recent history (smoothing)
     * @returns {string|null}
     */
    getMostCommonGesture() {
        if (this.gestureHistory.length === 0) {
            return null;
        }

        const counts = {};
        this.gestureHistory.forEach(gesture => {
            if (gesture) {
                counts[gesture] = (counts[gesture] || 0) + 1;
            }
        });

        let maxCount = 0;
        let mostCommon = null;
        
        for (const [gesture, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                mostCommon = gesture;
            }
        }

        // Require at least 60% consistency
        if (maxCount >= this.historySize * 0.6) {
            return mostCommon;
        }

        return null;
    }

    /**
     * Reset gesture history
     */
    reset() {
        this.gestureHistory = [];
        this.currentGesture = null;
    }

    /**
     * Get gesture emoji
     * @param {string} gesture - 'rock', 'paper', or 'scissors'
     * @returns {string}
     */
    static getGestureEmoji(gesture) {
        const emojis = {
            'rock': '✊',
            'paper': '✋',
            'scissors': '✌️'
        };
        return emojis[gesture] || '❓';
    }

    /**
     * Get gesture display name
     * @param {string} gesture - 'rock', 'paper', or 'scissors'
     * @returns {string}
     */
    static getGestureName(gesture) {
        const names = {
            'rock': 'Rock',
            'paper': 'Paper',
            'scissors': 'Scissors'
        };
        return names[gesture] || 'Unknown';
    }
}

// Export for use in other scripts
window.GestureRecognizer = GestureRecognizer;
