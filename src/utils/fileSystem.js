export class FileSystemManager {
  constructor() {
    this.supportedFormats = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff'];
  }

  isImageFile(filename) {
    const extension = filename.split('.').pop().toLowerCase();
    return this.supportedFormats.includes(extension);
  }

  extractFileMetadata(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          resolve({
            filename: file.name,
            file_size: file.size,
            width: img.width,
            height: img.height,
            type: file.type,
            last_modified: new Date(file.lastModified)
          });
        };
        img.onerror = () => {
          resolve({
            filename: file.name,
            file_size: file.size,
            width: null,
            height: null,
            type: file.type,
            last_modified: new Date(file.lastModified)
          });
        };
        img.src = event.target.result;
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  async selectImageFiles() {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = true;
      
      input.onchange = (event) => {
        const files = Array.from(event.target.files).filter(file => this.isImageFile(file.name));
        resolve(files);
      };
      
      input.onerror = () => reject(new Error('File selection failed'));
      input.click();
    });
  }

  async selectDirectory() {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.webkitdirectory = true;
      input.directory = true;
      
      input.onchange = (event) => {
        const files = Array.from(event.target.files).filter(file => this.isImageFile(file.name));
        resolve(files);
      };
      
      input.onerror = () => reject(new Error('Directory selection failed'));
      input.click();
    });
  }

  getFileUrl(filepath) {
    return new Promise((resolve, reject) => {
      if (filepath.startsWith('blob:') || filepath.startsWith('data:')) {
        resolve(filepath);
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target.result);
      reader.onerror = () => reject(new Error('Failed to create file URL'));
      reader.readAsDataURL(filepath);
    });
  }

  revokeBlobUrl(url) {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }
}

export const fileSystemManager = new FileSystemManager();