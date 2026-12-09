/**
 * Provides pagination for tables and card lists.
 * Keeps pagination state independent for each container.
 */

// Define shared styles for the pagination controls
const BTN_BASE = 'inline-flex h-6.75 min-w-6.75 items-center justify-center rounded-md px-1.75 font-mono text-[10px] transition-colors';
const BTN = `${BTN_BASE} border border-input bg-background cursor-pointer hover:bg-muted`;
const BTN_DISABLED = `${BTN_BASE} border border-input bg-background opacity-40 cursor-not-allowed`;
const BTN_ACTIVE = `${BTN_BASE} bg-primary font-medium text-primary-foreground`;

export const PaginationModule = {
    // Keep pagination state separate for each container
    containerStates: new Map(),

    /**
     * Gets a container's pagination state, creating default state when needed.
     * @param {string} containerId - The ID of the container element
     * @returns {Object} The pagination state object for the container
     */
    getState(containerId) {
        if (!this.containerStates.has(containerId)) {
            this.containerStates.set(containerId, {
                currentPage: 1,
                itemsPerPage: 10,
                totalItems: 0,
                totalPages: 0,
                isCardMode: false
            });
        }
        return this.containerStates.get(containerId);
    },

    /**
     * Sets the initial state and renders pagination for a table or card list.
     * @param {string} containerId - The ID of the container to paginate
     * @param {number} itemsPerPage - Number of items to show per page (default: 10)
     * @param {boolean} cardMode - Whether to use card mode (1 per page) or table mode
     */
    init(containerId, itemsPerPage = 10, cardMode = false) {
        const state = this.getState(containerId);
        state.itemsPerPage = itemsPerPage;
        state.currentPage = 1;
        state.isCardMode = cardMode;
        
        const container = document.getElementById(containerId);
        if (!container) {
            console.warn(`Pagination: Container with ID "${containerId}" not found`);
            return;
        }
        
        let items;
        if (cardMode) {
            // Select cards for card pagination
            items = container.querySelectorAll('.request-card');
            state.itemsPerPage = 1; // Always 1 item per page for cards
        } else {
            // Select rows for table pagination
            const selector = containerId === 'dataTable' ? 'tbody tr.data-row' : 'tbody tr';
            items = container.querySelectorAll(selector);
        }
        
        state.totalItems = items.length;
        state.totalPages = Math.ceil(state.totalItems / state.itemsPerPage);
        
        console.log(`Pagination initialized for ${containerId}:`, {
            mode: cardMode ? 'Cards' : 'Table',
            totalItems: state.totalItems,
            itemsPerPage: state.itemsPerPage,
            totalPages: state.totalPages,
            itemsFound: items.length
        });
        
        if (state.totalItems > 0) {
            // Hide all items before showing the first page
            this.hideAllItems(containerId);
            this.createPaginationControls(containerId);
            this.showPage(1, containerId);
        } else {
            console.log(`No items found for pagination in ${containerId}`);
        }
    },

    /**
     * Hides every item in the container before the current page is displayed.
     * @param {string} containerId - The ID of the container whose items to hide
     */
    hideAllItems(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const state = this.getState(containerId);
        
        let items;
        if (state.isCardMode) {
            items = container.querySelectorAll('.request-card');
        } else {
            const selector = containerId === 'dataTable' ? 'tbody tr.data-row' : 'tbody tr';
            items = container.querySelectorAll(selector);
        }
        
        items.forEach(item => {
            item.style.display = 'none';
        });
        
        console.log(`Hidden ${items.length} items in ${containerId} for pagination`);
    },

    /**
     * Builds the page navigation controls and inserts them after the data container.
     * @param {string} containerId - The ID of the container to create controls for
     */
    createPaginationControls(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const state = this.getState(containerId);
        
        // Remove existing controls before creating new ones
        const existingPagination = container.parentNode.querySelector('.pagination-controls');
        if (existingPagination) {
            existingPagination.remove();
        }
        
        // Create the pagination container
        const paginationContainer = document.createElement('div');
        paginationContainer.className = 'pagination-controls flex items-center justify-between gap-3.75 py-4.25 text-[10px] text-muted-foreground max-mobile:flex-col max-mobile:items-start';
        
        // Create the current-page summary
        const infoText = document.createElement('div');
        infoText.className = 'text-[10px] text-muted-foreground';
        infoText.id = `${containerId}-pagination-info`;
        
        // Create the navigation controls container
        const controlsContainer = document.createElement('div');
        controlsContainer.className = 'flex items-center gap-1.5 max-mobile:flex-wrap';
        
        // Add a page-size selector for tables
        if (!state.isCardMode) {
            const itemsPerPageContainer = document.createElement('div');
            itemsPerPageContainer.className = 'flex items-center gap-1.5 mr-3';
            
            const itemsLabel = document.createElement('span');
            itemsLabel.className = 'text-[10px] text-muted-foreground';
            itemsLabel.textContent = 'Einträge pro Seite:';
            
            const itemsSelect = document.createElement('select');
            itemsSelect.className = 'h-6.75 w-13 cursor-pointer rounded-md border border-input bg-background px-1.25 text-[10px]';
            itemsSelect.id = `${containerId}-items-per-page`;
            
            // Add the available page sizes
            [5, 10, 20, 50].forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                option.selected = value === state.itemsPerPage;
                itemsSelect.appendChild(option);
            });
            
            // Recalculate pagination when the page size changes
            itemsSelect.addEventListener('change', (e) => {
                state.itemsPerPage = parseInt(e.target.value);
                state.totalPages = Math.ceil(state.totalItems / state.itemsPerPage);
                state.currentPage = 1; // Reset to first page
                this.showPage(1, containerId);
                this.updatePaginationControls(containerId);
            });
            
            itemsPerPageContainer.appendChild(itemsLabel);
            itemsPerPageContainer.appendChild(itemsSelect);
            controlsContainer.appendChild(itemsPerPageContainer);
        }
        
        // Create the previous-page button
        const prevButton = document.createElement('button');
        prevButton.className = BTN;
        prevButton.textContent = state.isCardMode ? '« Vorherige' : '« Zurück';
        prevButton.id = `${containerId}-prev-button`;
        prevButton.addEventListener('click', () => this.previousPage(containerId));
        
        // Create the page-number buttons container
        const pageNumbers = document.createElement('div');
        pageNumbers.className = 'flex gap-1';
        pageNumbers.id = `${containerId}-page-numbers`;
        
        // Create the next-page button
        const nextButton = document.createElement('button');
        nextButton.className = BTN;
        nextButton.textContent = state.isCardMode ? 'Nächste »' : 'Weiter »';
        nextButton.id = `${containerId}-next-button`;
        nextButton.addEventListener('click', () => this.nextPage(containerId));
        
        // Add navigation buttons to the controls
        controlsContainer.appendChild(prevButton);
        controlsContainer.appendChild(pageNumbers);
        controlsContainer.appendChild(nextButton);
        
        paginationContainer.appendChild(infoText);
        paginationContainer.appendChild(controlsContainer);
        
        // Place the controls after the data container
        container.parentNode.insertBefore(paginationContainer, container.nextSibling);
        
        this.updatePaginationControls(containerId);
    },

    /**
     * Updates the page summary, navigation states, and page numbers.
     * @param {string} containerId - The ID of the container to update controls for
     */
    updatePaginationControls(containerId) {
        const state = this.getState(containerId);
        
        // Update the current-page summary
        const infoText = document.getElementById(`${containerId}-pagination-info`);
        if (infoText) {
            if (state.isCardMode) {
                infoText.textContent = `Anfrage ${state.currentPage} von ${state.totalItems}`;
            } else {
                const start = (state.currentPage - 1) * state.itemsPerPage + 1;
                const end = Math.min(state.currentPage * state.itemsPerPage, state.totalItems);
                infoText.textContent = `Zeige ${start}-${end} von ${state.totalItems} Einträgen`;
            }
        }
        
        // Update the previous- and next-page buttons
        const prevButton = document.getElementById(`${containerId}-prev-button`);
        const nextButton = document.getElementById(`${containerId}-next-button`);
        
        if (prevButton) {
            prevButton.disabled = state.currentPage === 1;
            prevButton.className = state.currentPage === 1 
                ? BTN_DISABLED
                : BTN;
        }
        
        if (nextButton) {
            nextButton.disabled = state.currentPage === state.totalPages;
            nextButton.className = state.currentPage === state.totalPages
                ? BTN_DISABLED
                : BTN;
        }
        
        // Update the page-number buttons
        this.updatePageNumbers(containerId);
    },

    /**
     * Renders a limited range of page buttons around the current page.
     * @param {string} containerId - The ID of the container to update page numbers for
     */
    updatePageNumbers(containerId) {
        const state = this.getState(containerId);
        const pageNumbersContainer = document.getElementById(`${containerId}-page-numbers`);
        if (!pageNumbersContainer) return;
        
        pageNumbersContainer.innerHTML = '';
        
        const maxVisible = 5; // Maximum number of page buttons to show
        let startPage = Math.max(1, state.currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(state.totalPages, startPage + maxVisible - 1);
        
        // Shift the range back to show up to maxVisible buttons
        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }
        
        // Create one button for each visible page
        for (let i = startPage; i <= endPage; i++) {
            const pageButton = document.createElement('button');
            pageButton.className = i === state.currentPage
                ? BTN_ACTIVE
                : BTN;
            pageButton.textContent = i;
            pageButton.addEventListener('click', () => this.showPage(i, containerId));
            pageNumbersContainer.appendChild(pageButton);
        }
    },

    /**
     * Displays the requested cards or table rows.
     * @param {number} pageNumber - The page number to display (1-based)
     * @param {string} containerId - The ID of the container whose page to show
     */
    showPage(pageNumber, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const state = this.getState(containerId);
        state.currentPage = pageNumber;
        
        let items;
        if (state.isCardMode) {
            items = container.querySelectorAll('.request-card');
            // Show only the card for the requested page
            items.forEach((item, index) => {
                if (index === pageNumber - 1) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        } else {
            // Select table rows for pagination
            const selector = containerId === 'dataTable' ? 'tbody tr.data-row' : 'tbody tr';
            items = container.querySelectorAll(selector);
            
            const startIndex = (pageNumber - 1) * state.itemsPerPage;
            const endIndex = startIndex + state.itemsPerPage;
            
            // Show rows within the current page range
            items.forEach((item, index) => {
                item.classList.remove('pagination-visible');
                if (index >= startIndex && index < endIndex) {
                    item.style.display = '';
                    item.classList.add('pagination-visible');
                } else {
                    item.style.display = 'none';
                }
            });
        }
        
        console.log(`📄 Showing page ${pageNumber} of ${state.totalPages} for ${containerId}`);
        
        this.updatePaginationControls(containerId);
    },

    /**
     * Moves to the previous page when one exists.
     * @param {string} containerId - The ID of the container to navigate
     */
    previousPage(containerId) {
        const state = this.getState(containerId);
        if (state.currentPage > 1) {
            this.showPage(state.currentPage - 1, containerId);
        }
    },

    /**
     * Moves to the next page when one exists.
     * @param {string} containerId - The ID of the container to navigate
     */
    nextPage(containerId) {
        const state = this.getState(containerId);
        if (state.currentPage < state.totalPages) {
            this.showPage(state.currentPage + 1, containerId);
        }
    },

    /**
     * Recalculates pagination after filtering or changing the displayed items.
     * @param {string} containerId - The ID of the container to refresh
     */
    refresh(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const state = this.getState(containerId);
        
        let allItems, visibleItems;
        if (state.isCardMode) {
            allItems = container.querySelectorAll('.request-card');
            visibleItems = Array.from(allItems).filter(item => item.style.display !== 'none');
        } else {
            const selector = containerId === 'dataTable' ? 'tbody tr.data-row' : 'tbody tr';
            allItems = container.querySelectorAll(selector);
            visibleItems = Array.from(allItems).filter(item => item.style.display !== 'none');
        }
        
        state.totalItems = visibleItems.length;
        state.totalPages = Math.ceil(state.totalItems / state.itemsPerPage);
        
        // Move to the last available page if the current page no longer exists
        if (state.currentPage > state.totalPages && state.totalPages > 0) {
            state.currentPage = state.totalPages;
        }
        
        this.updatePaginationControls(containerId);
        this.showPage(state.currentPage, containerId);
    }
};
