/**
 * Main Entry Point
 * ================
 * This is where the browser starts executing our game code.
 *
 * Why this structure?
 * - We wait for DOM to be ready before initializing
 * - We use async/await for any loading that might happen
 * - We catch errors gracefully so users see something useful
 * - We expose the game instance to window for debugging
 */

import { Game } from '@/core/Game';

// Store game instance globally for debugging
declare global {
  interface Window {
    game: Game;
  }
}

/**
 * Initialize and start the game
 */
async function init(): Promise<void> {
  console.log('🎮 TalesRunner initializing...');

  try {
    // Create game instance
    // This sets up Three.js, creates the player, builds the scene
    const game = new Game();

    // Expose to window for debugging in browser console
    // You can type `game.player` in console to inspect state!
    window.game = game;

    // Start the game loop
    game.start();

    console.log('✅ TalesRunner started successfully!');
    console.log('💡 Tip: Type "game" in console to inspect game state');

  } catch (error) {
    console.error('❌ Failed to initialize game:', error);

    // Show error to user
    const loading = document.getElementById('loading');
    if (loading) {
      loading.innerHTML = `
        <div style="color: #e74c3c;">
          <h2>Failed to load game</h2>
          <p>${error instanceof Error ? error.message : 'Unknown error'}</p>
          <p>Check the browser console for details.</p>
        </div>
      `;
    }
  }
}

/**
 * Wait for DOM to be ready, then initialize
 *
 * Why?
 * - We need the <canvas> element to exist before Three.js can use it
 * - We need the HUD container to exist before creating UI elements
 */
if (document.readyState === 'loading') {
  // DOM is still loading, wait for it
  document.addEventListener('DOMContentLoaded', init);
} else {
  // DOM is already ready, initialize immediately
  init();
}
