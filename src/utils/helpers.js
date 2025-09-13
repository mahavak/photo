export class DateUtils {
  static formatDate(date) {
    return date.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  static formatDisplayDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  static getMonthYear(dateString) {
    const date = new Date(dateString);
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      label: date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
    };
  }

  static getAlbumGroupName(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 7) return 'This Week';
    if (diffDays <= 30) return 'This Month';
    if (date.getFullYear() === now.getFullYear()) {
      return date.toLocaleDateString('en-US', { month: 'long' });
    }
    
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
  }

  static sortAlbumsByDate(albums) {
    return albums.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateB - dateA; // Most recent first
    });
  }

  static groupAlbumsByDate(albums) {
    const grouped = {};
    
    albums.forEach(album => {
      const groupName = this.getAlbumGroupName(album.date);
      if (!grouped[groupName]) {
        grouped[groupName] = [];
      }
      grouped[groupName].push(album);
    });

    return grouped;
  }

  static generateDefaultAlbumName() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    return `Album ${this.formatDate(now)} at ${timeString}`;
  }
}

export class ArrayUtils {
  static moveItem(array, fromIndex, toIndex) {
    const newArray = [...array];
    const [removed] = newArray.splice(fromIndex, 1);
    newArray.splice(toIndex, 0, removed);
    return newArray;
  }

  static reorderWithPositions(items, newPositions) {
    const reordered = [...items];
    newPositions.forEach((newIndex, oldIndex) => {
      const [item] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, item);
    });
    return reordered;
  }
}

export class StringUtils {
  static truncate(text, maxLength = 50) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  static sanitizeFilename(filename) {
    return filename.replace(/[^a-z0-9.\-_]/gi, '_');
  }

  static generateUniqueId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}