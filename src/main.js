import './styles/main.css';
import { PhotoAlbumApp } from './components/PhotoAlbumApp.js';

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await window.app.initialize();
  } catch (error) {
    console.error('Failed to initialize application:', error);
  }
});
