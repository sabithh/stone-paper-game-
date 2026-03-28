// Hand Tracking with MediaPipe
// Manages webcam access and hand landmark detection

class HandTracker {
    constructor(videoElement, canvasElement, onResults) {
        this.videoElement = videoElement;
        this.canvasElement = canvasElement;
        this.canvasCtx = canvasElement.getContext('2d');
        this.onResults = onResults;
        this.hands = null;
        this.camera = null;
        this.isInitialized = false;
    }

    /**
     * Initialize MediaPipe Hands and webcam
     */
    async initialize() {
        try {
            // Initialize MediaPipe Hands
            this.hands = new Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                }
            });

            this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.7,
                minTrackingConfidence: 0.7
            });

            this.hands.onResults((results) => this.handleResults(results));

            // Initialize camera
            this.camera = new Camera(this.videoElement, {
                onFrame: async () => {
                    await this.hands.send({ image: this.videoElement });
                },
                width: 640,
                height: 480
            });

            await this.camera.start();
            this.isInitialized = true;

            return true;
        } catch (error) {
            console.error('Error initializing hand tracker:', error);
            return false;
        }
    }

    /**
     * Handle MediaPipe results
     */
    handleResults(results) {
        // Clear canvas
        this.canvasCtx.save();
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);

        // Set canvas size to match video
        this.canvasElement.width = this.videoElement.videoWidth;
        this.canvasElement.height = this.videoElement.videoHeight;

        // Draw landmarks if hand detected
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            // Draw connections
            drawConnectors(this.canvasCtx, landmarks, HAND_CONNECTIONS, {
                color: '#00FF00',
                lineWidth: 3
            });

            // Draw landmarks
            drawLandmarks(this.canvasCtx, landmarks, {
                color: '#FF0000',
                lineWidth: 1,
                radius: 4
            });

            // Call callback with landmarks
            if (this.onResults) {
                this.onResults(landmarks);
            }
        } else {
            // No hand detected
            if (this.onResults) {
                this.onResults(null);
            }
        }

        this.canvasCtx.restore();
    }

    /**
     * Stop tracking
     */
    stop() {
        if (this.camera) {
            this.camera.stop();
        }
    }

    /**
     * Check if tracker is ready
     */
    isReady() {
        return this.isInitialized;
    }
}

// Export for use in other scripts
window.HandTracker = HandTracker;
