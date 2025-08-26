class ModernNotepad {
    constructor() {
        this.currentNoteId = null;
        this.editor = document.getElementById('editor');
        this.titleInput = document.getElementById('note-title');
        this.wordCountElement = document.getElementById('word-count');
        this.charCountElement = document.getElementById('char-count');
        this.lastSavedElement = document.getElementById('last-saved');
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.toastContainer = document.getElementById('toast-container');
        this.themeToggleBtn = document.getElementById('theme-toggle-btn');

        this.initializeTheme();
        this.initializeEventListeners();
        this.updateWordCount();
        this.autoSave();
    }

    initializeTheme() {
        // Load saved theme or default to dark
        const savedTheme = localStorage.getItem('nihub-theme') || 'dark';
        this.setTheme(savedTheme);
    }

    setTheme(theme) {
        const html = document.documentElement;
        const icon = this.themeToggleBtn.querySelector('i');

        if (theme === 'light') {
            html.classList.add('light-theme');
            icon.className = 'fas fa-sun';
            this.themeToggleBtn.title = 'Switch to Dark Theme';
        } else {
            html.classList.remove('light-theme');
            icon.className = 'fas fa-moon';
            this.themeToggleBtn.title = 'Switch to Light Theme';
        }

        localStorage.setItem('nihub-theme', theme);
    }

    toggleTheme() {
        const isLight = document.documentElement.classList.contains('light-theme');
        this.setTheme(isLight ? 'dark' : 'light');

        // Add a subtle animation effect
        this.themeToggleBtn.style.transform = 'rotate(180deg)';
        setTimeout(() => {
            this.themeToggleBtn.style.transform = '';
        }, 300);

        this.showToast(`Switched to ${isLight ? 'dark' : 'light'} theme`, 'success');
    }

    initializeEventListeners() {
        // Toolbar buttons
        document.querySelectorAll('.btn-toolbar[data-command]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const command = btn.dataset.command;
                const value = btn.dataset.value || null;
                this.executeCommand(command, value);
                this.updateToolbarState();
            });
        });

        // Color pickers
        document.getElementById('text-color').addEventListener('change', (e) => {
            this.executeCommand('foreColor', e.target.value);
        });

        document.getElementById('bg-color').addEventListener('change', (e) => {
            this.executeCommand('backColor', e.target.value);
        });

        // Theme toggle
        document.getElementById('theme-toggle-btn').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Image insertion
        document.getElementById('insert-image-btn').addEventListener('click', () => {
            document.getElementById('image-input').click();
        });

        // Table insertion
        document.getElementById('insert-table-btn').addEventListener('click', () => {
            this.insertTable();
        });

        document.getElementById('image-input').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.insertImage(e.target.files[0]);
            }
        });

        // Export buttons
        document.getElementById('export-pdf-btn').addEventListener('click', () => {
            this.exportToPDF();
        });

        document.getElementById('export-md-btn').addEventListener('click', () => {
            this.exportToMarkdown();
        });

        // Save button
        document.getElementById('save-btn').addEventListener('click', () => {
            this.saveNote();
        });

        // Editor events
        this.editor.addEventListener('input', () => {
            this.updateWordCount();
            this.debouncedSave();
        });

        this.editor.addEventListener('keyup', () => {
            this.updateToolbarState();
        });

        this.editor.addEventListener('mouseup', () => {
            this.updateToolbarState();
        });

        // Title input
        this.titleInput.addEventListener('input', () => {
            this.debouncedSave();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 's':
                        e.preventDefault();
                        this.saveNote();
                        break;
                    case 'b':
                        e.preventDefault();
                        this.executeCommand('bold');
                        break;
                    case 'i':
                        e.preventDefault();
                        this.executeCommand('italic');
                        break;
                    case 'u':
                        e.preventDefault();
                        this.executeCommand('underline');
                        break;
                    case 'z':
                        e.preventDefault();
                        this.executeCommand('undo');
                        break;
                    case 'y':
                        e.preventDefault();
                        this.executeCommand('redo');
                        break;
                }
            }
        });

        // Paste image handling
        this.editor.addEventListener('paste', async (e) => {
            const items = e.clipboardData.items;
            let hasImage = false;
            let imageProcessed = false;

            // First, try to handle clipboard items using DataTransfer API
            for (let item of items) {
                if (item.type.indexOf('image') !== -1) {
                    hasImage = true;
                    const file = item.getAsFile();

                    // Check if file is valid
                    if (file && file instanceof Blob && file.size > 0) {
                        e.preventDefault();
                        imageProcessed = true;
                        this.insertClipboardImage(file);
                        break;
                    }
                }
            }

            // If no valid image file was found, try the modern Clipboard API
            if (!imageProcessed && hasImage && navigator.clipboard && navigator.clipboard.read) {
                try {
                    e.preventDefault();
                    const clipboardItems = await navigator.clipboard.read();
                    for (const clipboardItem of clipboardItems) {
                        for (const type of clipboardItem.types) {
                            if (type.startsWith('image/')) {
                                const blob = await clipboardItem.getType(type);
                                if (blob && blob.size > 0) {
                                    imageProcessed = true;
                                    this.insertClipboardImage(blob);
                                    break;
                                }
                            }
                        }
                        if (imageProcessed) break;
                    }
                } catch (clipboardError) {
                    console.log('Modern clipboard API failed, trying HTML fallback:', clipboardError);
                }
            }

            // If still no image processed, try to handle HTML content with images
            if (!imageProcessed) {
                const htmlData = e.clipboardData.getData('text/html');
                if (htmlData && htmlData.includes('<img')) {
                    imageProcessed = this.handlePastedHTML(htmlData, e);
                }
            }

            // If we detected an image type but couldn't process it, show a helpful message
            if (hasImage && !imageProcessed) {
                this.showToast('Could not process the image from clipboard. Try saving the image as a file and uploading it manually.', 'warning');
            }
        });
    }

    executeCommand(command, value = null) {
        // Special handling for certain commands
        if (command === 'createLink') {
            const url = prompt('Enter URL:');
            if (url) {
                document.execCommand(command, false, url);
            }
            return;
        }

        document.execCommand(command, false, value);
        this.editor.focus();
    }

    updateToolbarState() {
        document.querySelectorAll('.btn-toolbar[data-command]').forEach(btn => {
            const command = btn.dataset.command;
            if (document.queryCommandState(command)) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    updateWordCount() {
        const text = this.editor.innerText || '';
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const chars = text.length;

        this.wordCountElement.textContent = `Words: ${words}`;
        this.charCountElement.textContent = `Characters: ${chars}`;
    }

    insertTable() {
        try {
            const rows = prompt('Number of rows:', '3');
            const cols = prompt('Number of columns:', '3');

            // Check if user cancelled
            if (rows === null || cols === null) {
                return;
            }

            const numRows = parseInt(rows);
            const numCols = parseInt(cols);

            if (!numRows || !numCols || numRows <= 0 || numCols <= 0 || numRows > 20 || numCols > 10) {
                this.showToast('Please enter valid numbers (1-20 rows, 1-10 columns)', 'warning');
                return;
            }

            // Create table element
            const table = document.createElement('table');
            table.style.borderCollapse = 'collapse';
            table.style.width = '100%';
            table.style.margin = '16px 0';
            table.style.border = '1px solid var(--border-color)';
            table.style.borderRadius = '8px';
            table.style.overflow = 'hidden';
            table.style.backgroundColor = 'var(--card-color)';

            for (let i = 0; i < numRows; i++) {
                const row = document.createElement('tr');

                if (i % 2 === 1) {
                    row.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
                }

                for (let j = 0; j < numCols; j++) {
                    let cell;
                    if (i === 0) {
                        cell = document.createElement('th');
                        cell.textContent = `Header ${j + 1}`;
                        cell.style.backgroundColor = 'var(--surface-color)';
                        cell.style.fontWeight = '600';
                        cell.style.color = 'var(--primary-color)';
                    } else {
                        cell = document.createElement('td');
                        cell.textContent = `Cell ${i},${j + 1}`;
                        cell.style.color = 'var(--text-primary)';
                    }

                    cell.style.padding = '12px';
                    cell.style.border = '1px solid var(--border-color)';
                    cell.style.textAlign = 'left';
                    cell.contentEditable = true;
                    cell.style.outline = 'none';

                    // Add hover effect
                    cell.addEventListener('mouseenter', function () {
                        this.style.backgroundColor = 'rgba(102, 126, 234, 0.1)';
                    });

                    cell.addEventListener('mouseleave', function () {
                        if (i === 0) {
                            this.style.backgroundColor = 'var(--surface-color)';
                        } else if (i % 2 === 1) {
                            this.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
                        } else {
                            this.style.backgroundColor = '';
                        }
                    });

                    row.appendChild(cell);
                }
                table.appendChild(row);
            }

            // Insert table at cursor position
            const selection = window.getSelection();
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                range.deleteContents();
                range.insertNode(table);

                // Add some space after the table
                const br = document.createElement('br');
                range.setStartAfter(table);
                range.insertNode(br);

                // Move cursor after table
                range.setStartAfter(br);
                range.setEndAfter(br);
                selection.removeAllRanges();
                selection.addRange(range);
            } else {
                this.editor.appendChild(table);
                // Add a line break after the table
                this.editor.appendChild(document.createElement('br'));
            }

            this.showToast(`Table (${numRows}×${numCols}) inserted successfully`, 'success');

        } catch (error) {
            console.error('Error inserting table:', error);
            this.showToast('Error inserting table: ' + error.message, 'error');
        }
    }

    async insertImage(file) {
        try {
            this.showLoading();

            const formData = new FormData();
            formData.append('image', file);

            const response = await fetch('/api/upload-image', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                const img = document.createElement('img');
                img.src = result.image_url;
                img.style.maxWidth = '100%';
                img.style.height = 'auto';
                img.style.borderRadius = '8px';
                img.style.margin = '16px 0';

                // Insert image at cursor position
                const selection = window.getSelection();
                if (selection.rangeCount > 0) {
                    const range = selection.getRangeAt(0);
                    range.deleteContents();
                    range.insertNode(img);

                    // Move cursor after image
                    range.setStartAfter(img);
                    range.setEndAfter(img);
                    selection.removeAllRanges();
                    selection.addRange(range);
                } else {
                    this.editor.appendChild(img);
                }

                this.showToast('Image inserted successfully', 'success');
            } else {
                this.showToast('Failed to upload image: ' + result.error, 'error');
            }
        } catch (error) {
            this.showToast('Error uploading image: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async insertClipboardImage(file) {
        try {
            // Validate the file parameter
            if (!file || !(file instanceof Blob)) {
                this.showToast('Invalid image file', 'error');
                return;
            }

            this.showLoading();

            // Convert file to base64 data URL
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const imageDataUrl = e.target.result;

                    const response = await fetch('/api/upload-clipboard-image', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            image_data: imageDataUrl
                        })
                    });

                    const result = await response.json();

                    if (result.success) {
                        const img = document.createElement('img');
                        img.src = result.image_url;
                        img.style.maxWidth = '100%';
                        img.style.height = 'auto';
                        img.style.borderRadius = '8px';
                        img.style.margin = '16px 0';

                        // Insert image at cursor position
                        const selection = window.getSelection();
                        if (selection.rangeCount > 0) {
                            const range = selection.getRangeAt(0);
                            range.deleteContents();
                            range.insertNode(img);

                            // Move cursor after image
                            range.setStartAfter(img);
                            range.setEndAfter(img);
                            selection.removeAllRanges();
                            selection.addRange(range);
                        } else {
                            this.editor.appendChild(img);
                        }

                        this.showToast('Image pasted successfully', 'success');
                    } else {
                        this.showToast('Failed to upload pasted image: ' + result.error, 'error');
                    }
                } catch (error) {
                    this.showToast('Error uploading pasted image: ' + error.message, 'error');
                } finally {
                    this.hideLoading();
                }
            };

            reader.onerror = () => {
                this.hideLoading();
                this.showToast('Error reading pasted image', 'error');
            };

            reader.readAsDataURL(file);
        } catch (error) {
            this.showToast('Error processing pasted image: ' + error.message, 'error');
            this.hideLoading();
        }
    }

    handlePastedHTML(htmlData, event) {
        try {
            // Create a temporary div to parse the HTML
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = htmlData;

            // Find all images in the pasted HTML
            const images = tempDiv.querySelectorAll('img');

            if (images.length > 0) {
                event.preventDefault();
                let imagesProcessed = 0;

                images.forEach((img, index) => {
                    // Check if image has a data URL source
                    if (img.src && img.src.startsWith('data:image/')) {
                        // Create a new image element for our editor
                        const newImg = document.createElement('img');
                        newImg.src = img.src;
                        newImg.style.maxWidth = '100%';
                        newImg.style.height = 'auto';
                        newImg.style.borderRadius = '8px';
                        newImg.style.margin = '16px 0';

                        // Insert at cursor position
                        const selection = window.getSelection();
                        if (selection.rangeCount > 0) {
                            const range = selection.getRangeAt(0);
                            if (index === 0) range.deleteContents();
                            range.insertNode(newImg);
                            range.setStartAfter(newImg);
                            range.setEndAfter(newImg);
                            selection.removeAllRanges();
                            selection.addRange(range);
                        } else {
                            this.editor.appendChild(newImg);
                        }
                        imagesProcessed++;
                    } else if (img.src && img.src.startsWith('http')) {
                        // For web images, create img element with original src
                        const newImg = document.createElement('img');
                        newImg.src = img.src;
                        newImg.style.maxWidth = '100%';
                        newImg.style.height = 'auto';
                        newImg.style.borderRadius = '8px';
                        newImg.style.margin = '16px 0';

                        const selection = window.getSelection();
                        if (selection.rangeCount > 0) {
                            const range = selection.getRangeAt(0);
                            if (index === 0) range.deleteContents();
                            range.insertNode(newImg);
                            range.setStartAfter(newImg);
                            range.setEndAfter(newImg);
                            selection.removeAllRanges();
                            selection.addRange(range);
                        } else {
                            this.editor.appendChild(newImg);
                        }
                        imagesProcessed++;
                    }
                });

                if (imagesProcessed > 0) {
                    this.showToast(`${imagesProcessed} image(s) from document pasted successfully`, 'success');
                    return true;
                }
            }
            return false;
        } catch (error) {
            console.error('Error handling pasted HTML:', error);
            // Don't prevent default in case of error, let normal paste work
            return false;
        }
    }

    async saveNote(showSuccessMessage = true) {
        try {
            this.showLoading();

            const data = {
                note_id: this.currentNoteId,
                title: this.titleInput.value || 'Untitled Note',
                content: this.editor.innerHTML
            };

            const response = await fetch('/api/save-note', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.success) {
                this.currentNoteId = result.note_id;
                this.lastSavedElement.textContent = `Saved at ${new Date().toLocaleTimeString()}`;
                if (showSuccessMessage) {
                    this.showToast('Note saved successfully', 'success');
                }
            } else {
                this.showToast('Failed to save note: ' + result.error, 'error');
            }
        } catch (error) {
            this.showToast('Error saving note: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async exportToPDF() {
        try {
            this.showLoading();

            const data = {
                title: this.titleInput.value || 'Untitled Note',
                content: this.editor.innerHTML
            };

            const response = await fetch('/api/export-pdf', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.success) {
                // Create a new window with the HTML content for printing
                const printWindow = window.open('', '_blank');
                printWindow.document.write(result.html_content);
                printWindow.document.close();

                // Wait for content to load, then trigger print
                printWindow.onload = () => {
                    printWindow.focus();
                    printWindow.print();

                    // Close the window after printing (optional)
                    printWindow.onafterprint = () => {
                        printWindow.close();
                    };
                };

                this.showToast('PDF print dialog opened. Use your browser\'s print to PDF feature.', 'success');
            } else {
                this.showToast('Failed to prepare PDF: ' + result.error, 'error');
            }
        } catch (error) {
            this.showToast('Error preparing PDF: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async exportToMarkdown() {
        try {
            this.showLoading();

            const data = {
                title: this.titleInput.value || 'Untitled Note',
                content: this.editor.innerHTML
            };

            const response = await fetch('/api/export-markdown', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${data.title}.md`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);

                this.showToast('Markdown exported successfully', 'success');
            } else {
                const result = await response.json();
                this.showToast('Failed to export Markdown: ' + result.error, 'error');
            }
        } catch (error) {
            this.showToast('Error exporting Markdown: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    showLoading() {
        this.loadingOverlay.classList.add('show');
    }

    hideLoading() {
        this.loadingOverlay.classList.remove('show');
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        let icon = 'fas fa-info-circle';
        if (type === 'success') icon = 'fas fa-check-circle';
        if (type === 'error') icon = 'fas fa-exclamation-circle';
        if (type === 'warning') icon = 'fas fa-exclamation-triangle';

        toast.innerHTML = `
            <i class="toast-icon ${icon}"></i>
            <span>${message}</span>
        `;

        this.toastContainer.appendChild(toast);

        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    // Debounced auto-save
    debouncedSave = this.debounce(() => {
        this.saveNote(false); // Don't show success message for auto-saves
    }, 2000);

    autoSave() {
        // Auto-save every 30 seconds
        setInterval(() => {
            if (this.editor.innerHTML && this.editor.innerHTML.trim() !== '') {
                this.saveNote(false); // Don't show success message for auto-saves
            }
        }, 30000);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ModernNotepad();
});

// Add some utility functions for better UX
document.addEventListener('DOMContentLoaded', () => {
    // Add smooth scrolling
    document.documentElement.style.scrollBehavior = 'smooth';

    // Add keyboard navigation for toolbar
    document.addEventListener('keydown', (e) => {
        if (e.altKey) {
            const toolbarButtons = document.querySelectorAll('.btn-toolbar');
            const focusedIndex = Array.from(toolbarButtons).findIndex(btn =>
                document.activeElement === btn
            );

            if (e.key === 'ArrowRight' && focusedIndex < toolbarButtons.length - 1) {
                e.preventDefault();
                toolbarButtons[focusedIndex + 1].focus();
            } else if (e.key === 'ArrowLeft' && focusedIndex > 0) {
                e.preventDefault();
                toolbarButtons[focusedIndex - 1].focus();
            }
        }
    });

    // Add drag and drop for images
    const editor = document.getElementById('editor');

    editor.addEventListener('dragover', (e) => {
        e.preventDefault();
        editor.style.background = 'rgba(102, 126, 234, 0.1)';
    });

    editor.addEventListener('dragleave', (e) => {
        e.preventDefault();
        editor.style.background = '';
    });

    editor.addEventListener('drop', (e) => {
        e.preventDefault();
        editor.style.background = '';

        const files = Array.from(e.dataTransfer.files);
        files.forEach(file => {
            if (file.type.startsWith('image/')) {
                // Trigger the notepad instance to handle image insertion
                const notepad = window.notepadInstance || new ModernNotepad();
                notepad.insertImage(file);
            }
        });
    });
});
