import { dbManager } from '../database/database.js';
import { fileSystemManager } from '../utils/fileSystem.js';
import { DateUtils, StringUtils } from '../utils/helpers.js';

export class PhotoAlbumApp {
  constructor() {
    this.albums = [];
    this.currentAlbum = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      await dbManager.initialize();
      this.setupEventListeners();
      await this.loadAlbums();
      this.isInitialized = true;
      this.showToast('Application initialized successfully', 'success');
    } catch (error) {
      console.error('Failed to initialize app:', error);
      this.showToast('Failed to initialize application', 'error');
    }
  }

  setupEventListeners() {
    document.getElementById('createAlbumBtn')?.addEventListener('click', () => this.showCreateAlbumModal());
    document.getElementById('addPhotosBtn')?.addEventListener('click', () => this.addPhotosToAlbum());
    document.getElementById('importFolderBtn')?.addEventListener('click', () => this.importFolder());
    document.getElementById('closeModal')?.addEventListener('click', () => this.hideModal());
    document.getElementById('cancelBtn')?.addEventListener('click', () => this.hideModal());
    document.getElementById('saveAlbumBtn')?.addEventListener('click', () => this.saveAlbum());
    
    // Close modal when clicking outside
    document.getElementById('modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal') this.hideModal();
    });
  }

  async loadAlbums() {
    try {
      this.albums = dbManager.getAlbums();
      this.renderAlbums();
    } catch (error) {
      console.error('Failed to load albums:', error);
      this.showToast('Failed to load albums', 'error');
    }
  }

  renderAlbums() {
    const container = document.getElementById('albumsContainer');
    if (!container) return;

    if (this.albums.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No albums yet</h3>
          <p>Create your first photo album to get started</p>
          <button class="btn" onclick="app.showCreateAlbumModal()">Create Album</button>
        </div>
      `;
      return;
    }

    const groupedAlbums = DateUtils.groupAlbumsByDate(this.albums);
    let html = '';

    Object.keys(groupedAlbums).sort((a, b) => {
      // Sort groups by most recent first
      const groups = ['This Week', 'This Month'];
      const aIndex = groups.indexOf(a);
      const bIndex = groups.indexOf(b);
      
      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      
      return b.localeCompare(a);
    }).forEach(groupName => {
      html += `
        <div class="date-group">
          <div class="date-group-header">${groupName}</div>
          <div class="albums-grid" data-group="${groupName}">
            ${groupedAlbums[groupName].map(album => this.renderAlbumCard(album)).join('')}
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
    this.setupAlbumCardListeners();
  }

  renderAlbumCard(album) {
    const photos = dbManager.getPhotos(album.id);
    const previewPhotos = photos.slice(0, 6);
    
    return `
      <div class="album-card" data-album-id="${album.id}" draggable="true">
        <div class="album-header">
          <div class="album-title">${StringUtils.truncate(album.name, 30)}</div>
          <div class="album-actions">
            <button onclick="app.editAlbum(${album.id})" title="Edit">✏️</button>
            <button onclick="app.deleteAlbum(${album.id})" title="Delete">🗑️</button>
          </div>
        </div>
        <div class="album-date">${DateUtils.formatDisplayDate(album.date)}</div>
        <div class="album-preview">
          ${previewPhotos.map(photo => 
            `<img src="${photo.filepath}" alt="${photo.filename}" onerror="this.src='data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'60\' height=\'60\' viewBox=\'0 0 60 60\'><rect width=\'60\' height=\'60\' fill=\'%23ecf0f1\'/><text x=\'50%\' y=\'50%\' text-anchor=\'middle\' dy=\'.3em\' fill=\'%237f8c8d\'>📷</text></svg>'">`
          ).join('')}
        </div>
        <div class="photo-count">${photos.length} photos</div>
      </div>
    `;
  }

  setupAlbumCardListeners() {
    const albumCards = document.querySelectorAll('.album-card');
    
    albumCards.forEach(card => {
      card.addEventListener('dragstart', (e) => this.handleDragStart(e));
      card.addEventListener('dragend', (e) => this.handleDragEnd(e));
      card.addEventListener('dragover', (e) => this.handleDragOver(e));
      card.addEventListener('drop', (e) => this.handleDrop(e));
      card.addEventListener('dragenter', (e) => this.handleDragEnter(e));
      card.addEventListener('dragleave', (e) => this.handleDragLeave(e));
      
      card.addEventListener('dblclick', (e) => {
        const albumId = parseInt(card.dataset.albumId);
        this.openAlbum(albumId);
      });
    });
  }

  showCreateAlbumModal() {
    document.getElementById('modalTitle').textContent = 'Create New Album';
    document.getElementById('albumName').value = DateUtils.generateDefaultAlbumName();
    document.getElementById('albumDate').value = DateUtils.formatDate(new Date());
    document.getElementById('saveAlbumBtn').textContent = 'Create Album';
    document.getElementById('albumId').value = '';
    this.showModal();
  }

  editAlbum(albumId) {
    const album = dbManager.getAlbum(albumId);
    if (!album) return;

    document.getElementById('modalTitle').textContent = 'Edit Album';
    document.getElementById('albumName').value = album.name;
    document.getElementById('albumDate').value = album.date;
    document.getElementById('saveAlbumBtn').textContent = 'Save Changes';
    document.getElementById('albumId').value = albumId;
    this.showModal();
  }

  async saveAlbum() {
    const name = document.getElementById('albumName').value.trim();
    const date = document.getElementById('albumDate').value;
    const albumId = document.getElementById('albumId').value;

    if (!name || !date) {
      this.showToast('Please fill in all required fields', 'error');
      return;
    }

    try {
      if (albumId) {
        dbManager.updateAlbum(parseInt(albumId), name, date);
        this.showToast('Album updated successfully', 'success');
      } else {
        dbManager.createAlbum(name, date);
        this.showToast('Album created successfully', 'success');
      }
      
      await this.loadAlbums();
      this.hideModal();
    } catch (error) {
      console.error('Failed to save album:', error);
      this.showToast('Failed to save album', 'error');
    }
  }

  async deleteAlbum(albumId) {
    if (!confirm('Are you sure you want to delete this album? This action cannot be undone.')) {
      return;
    }

    try {
      dbManager.deleteAlbum(albumId);
      await this.loadAlbums();
      this.showToast('Album deleted successfully', 'success');
    } catch (error) {
      console.error('Failed to delete album:', error);
      this.showToast('Failed to delete album', 'error');
    }
  }

  async addPhotosToAlbum() {
    if (!this.currentAlbum) {
      this.showToast('Please select an album first', 'error');
      return;
    }

    try {
      const files = await fileSystemManager.selectImageFiles();
      await this.processFiles(files, this.currentAlbum.id);
    } catch (error) {
      console.error('Failed to add photos:', error);
      this.showToast('Failed to add photos', 'error');
    }
  }

  async importFolder() {
    try {
      const files = await fileSystemManager.selectDirectory();
      
      if (files.length === 0) {
        this.showToast('No image files found in the selected folder', 'error');
        return;
      }

      // Create album with folder name
      const folderName = files[0].webkitRelativePath.split('/')[0];
      const albumName = folderName || DateUtils.generateDefaultAlbumName();
      const albumResult = dbManager.createAlbum(albumName, DateUtils.formatDate(new Date()));
      
      await this.processFiles(files, albumResult.lastInsertRowid);
      await this.loadAlbums();
      this.showToast(`Imported ${files.length} photos into "${albumName}"`, 'success');
    } catch (error) {
      console.error('Failed to import folder:', error);
      this.showToast('Failed to import folder', 'error');
    }
  }

  async processFiles(files, albumId) {
    let processedCount = 0;
    
    for (const file of files) {
      try {
        const metadata = await fileSystemManager.extractFileMetadata(file);
        const fileUrl = URL.createObjectURL(file);
        
        dbManager.addPhoto(albumId, file.name, fileUrl, {
          title: file.name.split('.')[0],
          date_taken: metadata.last_modified ? DateUtils.formatDate(metadata.last_modified) : null,
          file_size: metadata.file_size,
          width: metadata.width,
          height: metadata.height
        });
        
        processedCount++;
      } catch (error) {
        console.error(`Failed to process file ${file.name}:`, error);
      }
    }

    if (this.currentAlbum && this.currentAlbum.id === albumId) {
      this.renderAlbumPhotos();
    }

    if (processedCount > 0) {
      this.showToast(`Successfully added ${processedCount} photos`, 'success');
    }
  }

  openAlbum(albumId) {
    const album = dbManager.getAlbum(albumId);
    if (!album) return;

    this.currentAlbum = album;
    document.getElementById('currentAlbumTitle').textContent = album.name;
    document.getElementById('albumsView').style.display = 'none';
    document.getElementById('albumView').style.display = 'block';
    
    this.renderAlbumPhotos();
  }

  renderAlbumPhotos() {
    const container = document.getElementById('photosContainer');
    if (!container || !this.currentAlbum) return;

    const photos = dbManager.getPhotos(this.currentAlbum.id);
    
    if (photos.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No photos in this album</h3>
          <p>Add some photos to get started</p>
          <button class="btn" onclick="app.addPhotosToAlbum()">Add Photos</button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="photos-grid">
        ${photos.map(photo => this.renderPhotoTile(photo)).join('')}
      </div>
    `;

    this.setupPhotoTileListeners();
  }

  renderPhotoTile(photo) {
    return `
      <div class="photo-tile" data-photo-id="${photo.id}">
        <img src="${photo.filepath}" alt="${photo.title || photo.filename}" 
             onerror="this.src='data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'150\' height=\'150\' viewBox=\'0 0 150 150\'><rect width=\'150\' height=\'150\' fill=\'%23ecf0f1\'/><text x=\'50%\' y=\'50%\' text-anchor=\'middle\' dy=\'.3em\' fill=\'%237f8c8d\'>📷</text></svg>'">
        <div class="photo-info">
          <div class="filename">${StringUtils.truncate(photo.title || photo.filename, 20)}</div>
          ${photo.width && photo.height ? `<div class="dimensions">${photo.width}×${photo.height}</div>` : ''}
        </div>
      </div>
    `;
  }

  setupPhotoTileListeners() {
    const photoTiles = document.querySelectorAll('.photo-tile');
    photoTiles.forEach(tile => {
      tile.addEventListener('click', (e) => {
        const photoId = parseInt(tile.dataset.photoId);
        this.viewPhoto(photoId);
      });

      // Add hover effect for better interactivity
      tile.addEventListener('mouseenter', (e) => {
        const photoId = parseInt(tile.dataset.photoId);
        this.showPhotoTooltip(tile, photoId);
      });

      tile.addEventListener('mouseleave', (e) => {
        this.hidePhotoTooltip();
      });
    });
  }

  showPhotoTooltip(tile, photoId) {
    const photo = dbManager.getPhoto(photoId);
    if (!photo) return;

    // Create enhanced hover overlay
    const overlay = document.createElement('div');
    overlay.className = 'photo-tile-overlay';
    overlay.innerHTML = `
      <div class="photo-quick-info">
        <div class="photo-name">${StringUtils.truncate(photo.title || photo.filename, 25)}</div>
        ${photo.width && photo.height ? `<div class="photo-dimensions">${photo.width}×${photo.height}</div>` : ''}
        ${photo.file_size ? `<div class="photo-size">${(photo.file_size / 1024 / 1024).toFixed(2)} MB</div>` : ''}
      </div>
    `;
    
    tile.appendChild(overlay);
  }

  hidePhotoTooltip() {
    const overlays = document.querySelectorAll('.photo-tile-overlay');
    overlays.forEach(overlay => overlay.remove());
  }

  viewPhoto(photoId) {
    const photo = dbManager.getPhoto(photoId);
    if (!photo) return;

    // Enhanced photo viewer with navigation
    const modal = document.createElement('div');
    modal.className = 'modal active photo-viewer-modal';
    
    // Get all photos in current album for navigation
    const photos = this.currentAlbum ? dbManager.getPhotos(this.currentAlbum.id) : [];
    const currentIndex = photos.findIndex(p => p.id === photoId);
    const hasNavigation = photos.length > 1;

    modal.innerHTML = `
      <div class="modal-content photo-viewer-content">
        <div class="modal-header photo-viewer-header">
          <h2>${photo.title || photo.filename}</h2>
          <div class="photo-viewer-actions">
            ${hasNavigation ? `
              <button class="nav-btn prev-btn" onclick="app.navigatePhoto(${currentIndex - 1})" ${currentIndex === 0 ? 'disabled' : ''}>‹</button>
              <span class="photo-counter">${currentIndex + 1} / ${photos.length}</span>
              <button class="nav-btn next-btn" onclick="app.navigatePhoto(${currentIndex + 1})" ${currentIndex === photos.length - 1 ? 'disabled' : ''}>›</button>
            ` : ''}
            <button class="close-btn" onclick="this.closest('.modal').remove()">&times;</button>
          </div>
        </div>
        <div class="photo-viewer-container">
          <img src="${photo.filepath}" alt="${photo.title || photo.filename}" class="photo-viewer-image">
        </div>
        <div class="photo-viewer-details">
          <div class="photo-meta">
            ${photo.width && photo.height ? `
              <div class="meta-item">
                <span class="meta-label">Dimensions:</span>
                <span class="meta-value">${photo.width}×${photo.height}</span>
              </div>
            ` : ''}
            ${photo.file_size ? `
              <div class="meta-item">
                <span class="meta-label">File Size:</span>
                <span class="meta-value">${(photo.file_size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            ` : ''}
            ${photo.date_taken ? `
              <div class="meta-item">
                <span class="meta-label">Date Taken:</span>
                <span class="meta-value">${DateUtils.formatDisplayDate(photo.date_taken)}</span>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    
    // Store current navigation context
    modal.dataset.currentPhotoIndex = currentIndex;
    modal.dataset.albumId = this.currentAlbum?.id || '';

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });

    // Keyboard navigation
    const handleKeyNavigation = (e) => {
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        this.navigatePhoto(currentIndex - 1);
        modal.remove();
      } else if (e.key === 'ArrowRight' && currentIndex < photos.length - 1) {
        this.navigatePhoto(currentIndex + 1);
        modal.remove();
      } else if (e.key === 'Escape') {
        modal.remove();
      }
    };

    document.addEventListener('keydown', handleKeyNavigation);
    modal.addEventListener('remove', () => {
      document.removeEventListener('keydown', handleKeyNavigation);
    });
    
    document.body.appendChild(modal);
  }

  navigatePhoto(index) {
    if (!this.currentAlbum) return;
    
    const photos = dbManager.getPhotos(this.currentAlbum.id);
    if (index >= 0 && index < photos.length) {
      // Remove current modal
      const currentModal = document.querySelector('.photo-viewer-modal');
      if (currentModal) currentModal.remove();
      
      // Show new photo
      this.viewPhoto(photos[index].id);
    }
  }

  showModal() {
    document.getElementById('modal').classList.add('active');
  }

  hideModal() {
    document.getElementById('modal').classList.remove('active');
  }

  goBackToAlbums() {
    document.getElementById('albumView').style.display = 'none';
    document.getElementById('albumsView').style.display = 'block';
    this.currentAlbum = null;
  }

  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // Drag and drop methods (to be implemented)
  handleDragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.dataset.albumId);
    e.target.classList.add('dragging');
  }

  handleDragEnd(e) {
    e.target.classList.remove('dragging');
  }

  handleDragOver(e) {
    e.preventDefault();
  }

  handleDragEnter(e) {
    if (e.target.classList.contains('album-card') && !e.target.classList.contains('dragging')) {
      e.target.classList.add('drag-over');
    }
  }

  handleDragLeave(e) {
    if (e.target.classList.contains('album-card')) {
      e.target.classList.remove('drag-over');
    }
  }

  handleDrop(e) {
    e.preventDefault();
    e.target.classList.remove('drag-over');
    
    const draggedAlbumId = parseInt(e.dataTransfer.getData('text/plain'));
    const targetAlbumId = parseInt(e.target.dataset.albumId);
    
    if (draggedAlbumId && targetAlbumId && draggedAlbumId !== targetAlbumId) {
      this.reorderAlbums(draggedAlbumId, targetAlbumId);
    }
  }

  async reorderAlbums(draggedId, targetId) {
    const draggedCard = document.querySelector(`[data-album-id="${draggedId}"]`);
    const targetCard = document.querySelector(`[data-album-id="${targetId}"]`);
    
    if (draggedCard && targetCard) {
      const container = draggedCard.parentNode;
      const draggedIndex = Array.from(container.children).indexOf(draggedCard);
      const targetIndex = Array.from(container.children).indexOf(targetCard);
      
      // Reorder in DOM
      if (draggedIndex < targetIndex) {
        targetCard.parentNode.insertBefore(draggedCard, targetCard.nextSibling);
      } else {
        targetCard.parentNode.insertBefore(draggedCard, targetCard);
      }
      
      // Update sort orders in database
      try {
        const albumCards = container.querySelectorAll('.album-card');
        const updates = Array.from(albumCards).map((card, index) => ({
          id: parseInt(card.dataset.albumId),
          sortOrder: index
        }));
        
        dbManager.updateAlbumSortOrders(updates);
        this.showToast('Album order updated', 'success');
      } catch (error) {
        console.error('Failed to update album order:', error);
        this.showToast('Failed to save album order', 'error');
      }
    }
  }
}

// Global instance
window.app = new PhotoAlbumApp();