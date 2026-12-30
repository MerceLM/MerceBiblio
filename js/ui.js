let allBooks = [];
let filteredBooks = [];
let editingBookId = null;
let pendingDeleteBookId = null;
let pendingInfoBookId = null;
let isIsbnLoading = false;

const ui = {};
const ALPHABET = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '#'];

function getById(id) {
    return document.getElementById(id);
}

function initUI() {
    cacheElements();
    bindEvents();
    if (ui.dateAdded && !ui.dateAdded.value) {
        ui.dateAdded.value = getTodayIsoDate();
    }
    syncReadDateAvailability();
    updateCoverPreview(ui.coverUrl?.value || '');
    updateRatingLabel();
    renderBooks([]);
    updateStats();
    console.log('UI inicializada');
}

function cacheElements() {
    ui.form = getById('bookForm');
    ui.isbnInput = getById('isbnInput');
    ui.searchIsbnBtn = getById('searchIsbnBtn');
    ui.title = getById('title');
    ui.author = getById('author');
    ui.year = getById('year');
    ui.pages = getById('pages');
    ui.collection = getById('collection');
    ui.status = getById('status');
    ui.dateAdded = getById('dateAdded');
    ui.dateRead = getById('dateRead');
    ui.rating = getById('rating');
    ui.ratingValue = getById('ratingValue');
    ui.coverUrl = getById('coverUrl');
    ui.synopsis = getById('synopsis');
    ui.isbn = getById('isbn');
    ui.openLibraryWorkKey = getById('openLibraryWorkKey');
    ui.coverPreview = getById('coverPreview');
    ui.coverPreviewImg = getById('coverPreviewImg');
    ui.cancelEditBtn = getById('cancelEditBtn');

    ui.bookFormModal   = getById('bookFormModal');
    ui.toggleFormBtn   = getById('toggleFormBtn');
    ui.closeSidebarBtn = getById('closeSidebarBtn');
    ui.sidebarTitle    = getById('sidebarTitle');

    ui.searchInput = getById('searchInput');
    ui.collectionFilter = getById('collectionFilter');
    ui.statusFilter = getById('statusFilter');
    ui.authorFilter = getById('authorFilter');
    ui.readYearFilter = getById('readYearFilter');
    ui.readYearsSummary = getById('readYearsSummary');

    ui.booksGrid = getById('booksGrid');
    ui.totalBooks = getById('totalBooks');
    ui.addedLastYear = getById('addedLastYear');
    ui.readLastYear = getById('readLastYear');
    ui.alphabetNav = getById('alphabetNav');
    ui.backToTopBtn = getById('backToTopBtn');
    ui.pageTop = getById('pageTop');

    ui.deleteModal = getById('deleteModal');
    ui.confirmDeleteBtn = getById('confirmDeleteBtn');
    ui.cancelDeleteBtn = getById('cancelDeleteBtn');

    ui.bookInfoModal = getById('bookInfoModal');
    ui.bookInfoTitle = getById('bookInfoTitle');
    ui.bookInfoMeta = getById('bookInfoMeta');
    ui.bookInfoSynopsis = getById('bookInfoSynopsis');
    ui.closeBookInfoBtn = getById('closeBookInfoBtn');

    ui.submitBtn = ui.form ? ui.form.querySelector('button[type="submit"]') : null;
}

function bindEvents() {
    if (ui.form) {
        ui.form.addEventListener('submit', handleFormSubmit);
    }

    if (ui.cancelEditBtn) {
        ui.cancelEditBtn.addEventListener('click', cancelEditMode);
    }

    if (ui.rating) {
        ui.rating.addEventListener('input', updateRatingLabel);
    }

    if (ui.searchIsbnBtn) {
        ui.searchIsbnBtn.addEventListener('click', handleIsbnSearch);
    }

    if (ui.isbnInput) {
        ui.isbnInput.addEventListener('input', (event) => {
            if (ui.isbn) {
                ui.isbn.value = normalizeIsbnForStorage(event.target.value);
            }
            updateCoverPreview(ui.coverUrl?.value || '');
        });

        ui.isbnInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                handleIsbnSearch();
            }
        });
    }

    if (ui.searchInput) {
        ui.searchInput.addEventListener('input', applyFiltersAndRender);
    }

    if (ui.alphabetNav) {
        ui.alphabetNav.addEventListener('click', handleAlphabetClick);
    }

    if (ui.coverUrl) {
        ui.coverUrl.addEventListener('input', (event) => updateCoverPreview(event.target.value));
    }

    if (ui.toggleFormBtn) {
        ui.toggleFormBtn.addEventListener('click', openFormModal);
    }

    if (ui.closeSidebarBtn) {
        ui.closeSidebarBtn.addEventListener('click', closeFormModal);
    }

    if (ui.bookFormModal) {
        ui.bookFormModal.addEventListener('click', (event) => {
            if (event.target === ui.bookFormModal) {
                closeFormModal();
            }
        });
    }

    if (ui.collectionFilter) {
        ui.collectionFilter.addEventListener('change', applyFiltersAndRender);
    }

    if (ui.statusFilter) {
        ui.statusFilter.addEventListener('change', applyFiltersAndRender);
    }

    if (ui.status) {
        ui.status.addEventListener('change', syncReadDateAvailability);
    }

    if (ui.authorFilter) {
        ui.authorFilter.addEventListener('change', applyFiltersAndRender);
    }

    if (ui.readYearFilter) {
        ui.readYearFilter.addEventListener('change', applyFiltersAndRender);
    }

    if (ui.readYearsSummary) {
        ui.readYearsSummary.addEventListener('click', handleReadYearClick);
    }

    if (ui.booksGrid) {
        ui.booksGrid.addEventListener('click', handleBooksGridClick);
    }

    if (ui.backToTopBtn) {
        window.addEventListener('scroll', updateBackToTopVisibility, { passive: true });
        ui.backToTopBtn.addEventListener('click', () => {
            ui.pageTop?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: 'auto' });
        });
        updateBackToTopVisibility();
    }

    if (ui.confirmDeleteBtn) {
        ui.confirmDeleteBtn.addEventListener('click', confirmDeleteBook);
    }

    function updateBackToTopVisibility() {
        if (ui.backToTopBtn) {
            ui.backToTopBtn.hidden = window.scrollY < 300;
        }
    }

    if (ui.cancelDeleteBtn) {
        ui.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    }

    if (ui.deleteModal) {
        ui.deleteModal.addEventListener('click', (event) => {
            if (event.target === ui.deleteModal) {
                closeDeleteModal();
            }
        });
    }

    if (ui.closeBookInfoBtn) {
        ui.closeBookInfoBtn.addEventListener('click', closeBookInfoModal);
    }

    if (ui.bookInfoModal) {
        ui.bookInfoModal.addEventListener('click', (event) => {
            if (event.target === ui.bookInfoModal) {
                closeBookInfoModal();
            }
        });
    }
}

function normalizeBook(rawBook) {
    return {
        id: rawBook.id,
        titulo: String(rawBook.titulo || rawBook.title || '').trim(),
        autor: String(rawBook.autor || rawBook.author || '').trim(),
        anyo: parseIntegerOrNull(rawBook.anyo ?? rawBook.year),
        paginas: normalizePagesValue(rawBook.paginas ?? rawBook.pages),
        coleccion: String(rawBook.coleccion || rawBook.collection || rawBook.serie || '').trim(),
        status: String(rawBook.status || 'Por leer').trim(),
        puntuacion: parseRating(rawBook.puntuacion ?? rawBook.rating),
        portada: String(rawBook.portada || rawBook.coverUrl || '').trim(),
        fechaIntroduccion: normalizeDateValue(rawBook.fechaIntroduccion || rawBook.dateAdded || rawBook.createdAt),
        fechaLectura: normalizeDateValue(rawBook.fechaLectura || rawBook.dateRead),
        sinopsis: String(rawBook.sinopsis || rawBook.synopsis || '').trim(),
        isbn: String(rawBook.isbn || '').trim(),
        openLibraryWorkKey: String(rawBook.openLibraryWorkKey || rawBook.workKey || '').trim(),
        createdAt: rawBook.createdAt || null,
        updatedAt: rawBook.updatedAt || null
    };
}

function normalizeDateValue(value) {
    if (!value) {
        return '';
    }

    if (typeof value === 'string') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return value;
        }
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
    }

    if (typeof value.toDate === 'function') {
        const parsed = value.toDate();
        return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
    }

    return '';
}

function getTodayIsoDate() {
    return new Date().toISOString().slice(0, 10);
}

function parseIntegerOrNull(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
}

function parseRating(value) {
    const parsed = parseInt(value ?? 0, 10);
    if (Number.isNaN(parsed) || parsed < 0) {
        return 0;
    }
    if (parsed > 5) {
        return 5;
    }
    return parsed;
}

function normalizePagesValue(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value).trim();
}

function collectBookFromForm() {
    const isbnFromSearch = ui.isbn?.value || '';
    const isbnFromInput = ui.isbnInput?.value || '';
    const normalizedIsbn = normalizeIsbnForStorage(isbnFromSearch || isbnFromInput);

    return {
        id: editingBookId,
        titulo: ui.title.value.trim(),
        autor: ui.author.value.trim(),
        anyo: parseIntegerOrNull(ui.year.value),
        paginas: normalizePagesValue(ui.pages.value),
        coleccion: ui.collection?.value.trim() || '',
        status: ui.status.value,
        fechaIntroduccion: ui.dateAdded?.value || '',
        fechaLectura: ui.dateRead?.value || '',
        puntuacion: parseRating(ui.rating.value),
        portada: ui.coverUrl.value.trim(),
        sinopsis: ui.synopsis?.value.trim() || '',
        isbn: normalizedIsbn,
        openLibraryWorkKey: ui.openLibraryWorkKey?.value.trim() || ''
    };
}

function normalizeIsbnForStorage(value) {
    return String(value || '').replace(/[\s-]/g, '').trim().toUpperCase();
}

function setIsbnSearchLoading(isLoading) {
    isIsbnLoading = Boolean(isLoading);

    if (ui.searchIsbnBtn) {
        const defaultLabel = ui.searchIsbnBtn.dataset.defaultLabel || 'Buscar';
        if (!ui.searchIsbnBtn.dataset.defaultLabel) {
            ui.searchIsbnBtn.dataset.defaultLabel = defaultLabel;
        }

        ui.searchIsbnBtn.disabled = isIsbnLoading;
        ui.searchIsbnBtn.classList.toggle('is-loading', isIsbnLoading);
        ui.searchIsbnBtn.setAttribute('aria-busy', String(isIsbnLoading));
        ui.searchIsbnBtn.textContent = isIsbnLoading ? 'Buscando...' : defaultLabel;
    }

    if (ui.isbnInput) {
        ui.isbnInput.disabled = isIsbnLoading;
    }
}

function syncReadDateAvailability() {
    if (!ui.status || !ui.dateRead) {
        return;
    }

    const isReadStatus = ui.status.value === 'Leído';
    ui.dateRead.disabled = !isReadStatus;

    if (!isReadStatus) {
        ui.dateRead.value = '';
    }
}

function openFormModal() {
    if (ui.bookFormModal) {
        ui.bookFormModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

function closeFormModal() {
    if (ui.bookFormModal) {
        ui.bookFormModal.style.display = 'none';
        document.body.style.overflow = '';
    }
}

function showToast(message, type, duration) {
    type = type || 'info';
    duration = (duration !== undefined) ? duration : 4500;

    const container = getById('toastContainer');
    if (!container) {
        console.warn('[' + type + '] ' + message);
        return;
    }

    const icons = { error: '❌', success: '✅', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML =
        '<span class="toast-icon">' + (icons[type] || icons.info) + '</span>' +
        '<span class="toast-message">' + escapeHtml(message) + '</span>' +
        '<button type="button" class="toast-close" aria-label="Cerrar">✕</button>';

    const dismiss = function () {
        toast.style.animation = 'toastFadeOut 0.3s ease forwards';
        setTimeout(function () { if (toast.parentNode) { toast.remove(); } }, 300);
    };

    toast.querySelector('.toast-close').addEventListener('click', dismiss);
    container.appendChild(toast);

    if (duration > 0) {
        setTimeout(dismiss, duration);
    }
}

window.showToast = showToast;

function updateCoverPreview(url) {
    if (!ui.coverPreview || !ui.coverPreviewImg) {
        return;
    }

    loadBookCover(ui.coverPreviewImg, url, ui.isbn?.value || ui.isbnInput?.value, () => {
        ui.coverPreview.style.display = 'none';
    }, () => {
        ui.coverPreview.style.display = 'block';
    });
}

function getCoverIsbn(value) {
    const isbn = normalizeIsbnForStorage(value);
    if (/^\d{13}$/.test(isbn)) {
        return isbn;
    }
    if (!/^\d{9}[\dX]$/.test(isbn)) {
        return '';
    }
    const prefix = '978' + isbn.slice(0, 9);
    const sum = [...prefix].reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0);
    return prefix + ((10 - sum % 10) % 10);
}

function loadBookCover(image, originalUrl, isbnValue, onMissing, onLoaded) {
    const isbn = getCoverIsbn(isbnValue);
    const original = String(originalUrl || '').trim();
    const candidates = original ? [original] : [];
    if (isbn) {
        candidates.push(
            `https://imagessl0.casadellibro.com/a/l/t5/${isbn.slice(-2)}/${isbn}.jpg`,
            `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`
        );
    }

    const uniqueCandidates = [...new Set(candidates)];
    let index = 0;
    let googleAttempted = false;
    const token = {};
    image.coverLoadToken = token;
    image.onerror = null;
    image.onload = null;
    image.removeAttribute('src');
    image.referrerPolicy = 'no-referrer';

    const tryNext = async () => {
        if (image.coverLoadToken !== token || image.isConnected === false) {
            return;
        }
        if (index < uniqueCandidates.length) {
            image.src = uniqueCandidates[index++];
            return;
        }
        if (isbn && !googleAttempted) {
            googleAttempted = true;
            try {
                const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
                if (!response.ok) {
                    throw new Error(`Google Books respondió con ${response.status}`);
                }
                const data = await response.json();
                if (image.coverLoadToken !== token || image.isConnected === false) {
                    return;
                }
                const googleUrl = (data?.items || [])
                    .map((item) => normalizeGoogleImage(item?.volumeInfo?.imageLinks).replace(/^http:/, 'https:'))
                    .find((url) => url && !uniqueCandidates.includes(url));
                if (googleUrl) {
                    uniqueCandidates.push(googleUrl);
                    return tryNext();
                }
            } catch (error) {
                console.warn('No se pudo buscar una portada en Google Books:', error);
            }
        }
        if (image.coverLoadToken === token && image.isConnected !== false) {
            image.onerror = null;
            image.onload = null;
            image.removeAttribute('src');
            onMissing();
        }
    };

    image.onerror = tryNext;
    image.onload = () => {
        if (image.coverLoadToken === token && onLoaded) {
            onLoaded();
        }
    };
    tryNext();
}

async function handleFormSubmit(event) {
    event.preventDefault();

    try {
        const book = collectBookFromForm();

        if (!book.titulo || !book.autor) {
            showToast('El título y el autor son obligatorios.', 'warning');
            return;
        }

        if (book.status === 'Leído' && !book.fechaLectura) {
            showToast('Si el estado es "Leído", debes indicar la fecha de lectura.', 'warning');
            return;
        }

        if (book.status !== 'Leído' && book.fechaLectura) {
            showToast('La fecha de lectura solo se permite cuando el estado es "Leído".', 'warning');
            return;
        }

        if (book.fechaIntroduccion && book.fechaLectura && book.fechaLectura < book.fechaIntroduccion) {
            showToast('La fecha de lectura no puede ser anterior a la fecha de introducción.', 'warning');
            return;
        }

        await saveBook(book);
        resetForm();
        closeFormModal();
    } catch (error) {
        console.error('Error guardando libro desde UI:', error);
        showToast('No se pudo guardar el libro. Revisa la consola (F12).', 'error');
    }
}

function enterEditMode(bookId) {
    const book = allBooks.find((item) => item.id === bookId);
    if (!book) {
        return;
    }

    editingBookId = bookId;
    ui.title.value = book.titulo;
    ui.author.value = book.autor;
    ui.year.value = book.anyo || '';
    ui.pages.value = book.paginas || '';
    if (ui.collection) {
        ui.collection.value = book.coleccion || '';
    }
    ui.status.value = book.status || 'Por leer';
    if (ui.dateAdded) {
        ui.dateAdded.value = book.fechaIntroduccion || '';
    }
    if (ui.dateRead) {
        ui.dateRead.value = book.fechaLectura || '';
    }
    ui.rating.value = parseRating(book.puntuacion);
    ui.coverUrl.value = book.portada || '';
    if (ui.synopsis) {
        ui.synopsis.value = book.sinopsis || '';
    }
    if (ui.isbnInput) {
        ui.isbnInput.value = book.isbn || '';
    }
    if (ui.isbn) {
        ui.isbn.value = book.isbn || '';
    }
    if (ui.openLibraryWorkKey) {
        ui.openLibraryWorkKey.value = book.openLibraryWorkKey || '';
    }
    updateCoverPreview(ui.coverUrl.value);

    if (ui.cancelEditBtn) {
        ui.cancelEditBtn.style.display = 'inline-flex';
    }
    if (ui.submitBtn) {
        ui.submitBtn.textContent = '💾 Guardar cambios';
    }

    updateRatingLabel();
    syncReadDateAvailability();
    openFormModal();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEditMode() {
    resetForm();
    closeFormModal();
}

function resetForm() {
    editingBookId = null;

    if (ui.form) {
        ui.form.reset();
    }

    if (ui.status) {
        ui.status.value = 'Por leer';
    }
    if (ui.rating) {
        ui.rating.value = '0';
    }
    if (ui.collection) {
        ui.collection.value = '';
    }
    if (ui.dateAdded) {
        ui.dateAdded.value = getTodayIsoDate();
    }
    if (ui.dateRead) {
        ui.dateRead.value = '';
    }
    if (ui.synopsis) {
        ui.synopsis.value = '';
    }
    if (ui.isbnInput) {
        ui.isbnInput.value = '';
    }
    if (ui.isbn) {
        ui.isbn.value = '';
    }
    if (ui.openLibraryWorkKey) {
        ui.openLibraryWorkKey.value = '';
    }
    updateCoverPreview('');

    if (ui.cancelEditBtn) {
        ui.cancelEditBtn.style.display = 'none';
    }
    if (ui.submitBtn) {
        ui.submitBtn.textContent = '➕ Agregar Libro';
    }

    updateRatingLabel();
    syncReadDateAvailability();
}

function updateRatingLabel() {
    if (!ui.rating || !ui.ratingValue) {
        return;
    }

    const value = parseRating(ui.rating.value);
    if (value === 0) {
        ui.ratingValue.textContent = 'Sin calificar';
        return;
    }

    ui.ratingValue.textContent = `${value} ${value === 1 ? 'estrella' : 'estrellas'}`;
}

async function handleIsbnSearch() {
    if (!ui.isbnInput) {
        return;
    }

    if (isIsbnLoading) {
        return;
    }

    const isbn = ui.isbnInput.value.trim();
    if (!isbn) {
        showToast('Introduce un ISBN para buscar.', 'info');
        return;
    }

    const bookIdAtStart = editingBookId;
    setIsbnSearchLoading(true);

    try {
        const result = await searchBookByISBN(isbn);
        if (normalizeIsbnForStorage(ui.isbnInput.value) !== normalizeIsbnForStorage(isbn)
            || editingBookId !== bookIdAtStart) {
            return;
        }
        const normalizedIsbn = normalizeIsbnForStorage(result.isbn || isbn);

        if (result.title) ui.title.value = result.title;
        if (result.author) ui.author.value = result.author;
        if (parseIntegerOrNull(result.year)) ui.year.value = parseIntegerOrNull(result.year);
        if (normalizePagesValue(result.pages)) ui.pages.value = normalizePagesValue(result.pages);
        if (result.coverUrl) ui.coverUrl.value = result.coverUrl;
        if (ui.synopsis && result.synopsis) {
            ui.synopsis.value = result.synopsis;
        }
        if (ui.isbnInput) {
            ui.isbnInput.value = normalizedIsbn;
        }
        if (ui.isbn) {
            ui.isbn.value = normalizedIsbn;
        }
        if (ui.openLibraryWorkKey) {
            ui.openLibraryWorkKey.value = result.workKey || '';
        }
        updateCoverPreview(ui.coverUrl.value);

        if (result.unavailableSources.length) {
            showToast(`Datos encontrados, pero no se pudo consultar ${result.unavailableSources.join(' y ')}. Puede faltar información.`, 'warning');
        } else if (!result.synopsis) {
            showToast('Datos encontrados, pero no se encontró una sinopsis.', 'info');
        } else {
            showToast('Datos del libro completados (incluye sinopsis).', 'success', 2200);
        }
    } catch (error) {
        console.error('Error en autocompletado por ISBN:', error);
        showToast(error.message || 'No se pudo encontrar el libro por ISBN.', 'error');
    } finally {
        setIsbnSearchLoading(false);
    }
}

function handleBooksGridClick(event) {
    const actionButton = event.target.closest('button[data-action]');

    if (actionButton) {
        const action = actionButton.dataset.action;
        const bookId = actionButton.dataset.id;

        if (action === 'edit') {
            enterEditMode(bookId);
        }

        if (action === 'delete') {
            openDeleteModal(bookId);
        }

        if (action === 'info') {
            openBookInfoModal(bookId);
        }
        return;
    }

    const bookCard = event.target.closest('.book-card');
    if (bookCard && bookCard.dataset.id) {
        enterEditMode(bookCard.dataset.id);
    }
}

function openDeleteModal(bookId) {
    pendingDeleteBookId = bookId;
    if (ui.deleteModal) {
        ui.deleteModal.style.display = 'flex';
    }
}

function closeDeleteModal() {
    pendingDeleteBookId = null;
    if (ui.deleteModal) {
        ui.deleteModal.style.display = 'none';
    }
}

function openBookInfoModal(bookId) {
    const book = allBooks.find((item) => item.id === bookId);
    if (!book) {
        return;
    }

    pendingInfoBookId = bookId;

    if (ui.bookInfoTitle) {
        ui.bookInfoTitle.textContent = book.titulo || 'Sin titulo';
    }

    if (ui.bookInfoMeta) {
        ui.bookInfoMeta.textContent = `${book.autor || 'Autor desconocido'}${book.anyo ? ' • ' + book.anyo : ''}`;
    }

    if (ui.bookInfoSynopsis) {
        ui.bookInfoSynopsis.innerHTML = [
            `<p><strong>Colección/Serie:</strong> ${escapeHtml(book.coleccion || '-')}</p>`,
            `<p><strong>ISBN:</strong> ${escapeHtml(book.isbn || '-')}</p>`,
            `<p><strong>Año:</strong> ${escapeHtml(book.anyo || '-')}</p>`,
            `<p><strong>Páginas:</strong> ${escapeHtml(book.paginas || '-')}</p>`,
            `<p><strong>Introducido:</strong> ${escapeHtml(formatDateForDisplay(book.fechaIntroduccion))}</p>`,
            `<p><strong>Leído:</strong> ${escapeHtml(formatDateForDisplay(book.fechaLectura))}</p>`,
            `<p><strong>Sinopsis:</strong></p>`,
            `<p>${escapeHtml(book.sinopsis || 'Sin sinopsis disponible.')}</p>`
        ].join('');
    }

    if (ui.bookInfoModal) {
        ui.bookInfoModal.style.display = 'flex';
    }
}

function closeBookInfoModal() {
    pendingInfoBookId = null;
    if (ui.bookInfoModal) {
        ui.bookInfoModal.style.display = 'none';
    }
}

async function confirmDeleteBook() {
    if (!pendingDeleteBookId) {
        closeDeleteModal();
        return;
    }

    try {
        await deleteBook(pendingDeleteBookId);
    } catch (error) {
        console.error('Error eliminando libro desde UI:', error);
        showToast('No se pudo eliminar el libro. Revisa la consola (F12).', 'error');
    } finally {
        closeDeleteModal();
    }
}

function applyFiltersAndRender() {
    const searchTerm = (ui.searchInput?.value || '').trim().toLowerCase();
    const collectionFilter = ui.collectionFilter?.value || '';
    const statusFilter = ui.statusFilter?.value || '';
    const authorFilter = ui.authorFilter?.value || '';
    const readYearFilter = ui.readYearFilter?.value || '';

    filteredBooks = allBooks.filter((book) => {
        const matchesSearch = !searchTerm
            || book.titulo.toLowerCase().includes(searchTerm)
            || book.autor.toLowerCase().includes(searchTerm);
        const matchesCollection = !collectionFilter || book.coleccion === collectionFilter;
        const matchesStatus = !statusFilter || book.status === statusFilter;
        const matchesAuthor = !authorFilter || book.autor === authorFilter;
        const matchesReadYear = !readYearFilter || getBookReadYear(book) === readYearFilter;

        return matchesSearch && matchesCollection && matchesStatus && matchesAuthor && matchesReadYear;
    });

    filteredBooks = sortBooksByAuthor(filteredBooks);
    if (readYearFilter) {
        filteredBooks.sort((a, b) => a.fechaLectura.localeCompare(b.fechaLectura));
    }

    renderBooks(filteredBooks);
    renderAlphabetNav(filteredBooks);
    updateReadYearSelection();
    updateStats();
}

function handleReadYearClick(event) {
    const button = event.target.closest('button[data-read-year]');
    if (!button || !ui.readYearFilter || !ui.readYearsSummary.contains(button)) {
        return;
    }
    const year = button.dataset.readYear;
    ui.readYearFilter.value = ui.readYearFilter.value === year ? '' : year;
    applyFiltersAndRender();
}

function updateReadYearSelection() {
    if (!ui.readYearsSummary) {
        return;
    }
    const selected = ui.readYearFilter?.value || '';
    ui.readYearsSummary.querySelectorAll('button[data-read-year]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.readYear === selected));
    });
}

function renderBooks(books) {
    if (!ui.booksGrid) {
        return;
    }

    if (!books.length) {
        const message = allBooks.length
            ? 'No hay libros que coincidan con los filtros.'
            : '📚 No hay libros. ¡Agrega tu primer libro!';
        ui.booksGrid.innerHTML = `<div class="empty-state"><p>${message}</p></div>`;
        return;
    }

    ui.booksGrid.innerHTML = books.map((book) => renderBookCard(book)).join('');
    ui.booksGrid.querySelectorAll('.book-card').forEach((card, index) => {
        const image = card.querySelector('.book-cover img');
        if (image) {
            loadBookCover(image, books[index].portada, books[index].isbn, () => {
                const placeholder = document.createElement('div');
                placeholder.className = 'book-cover-placeholder';
                placeholder.textContent = '📖';
                image.replaceWith(placeholder);
            });
        }
    });
}

function renderBookCard(book) {
    const coverHtml = book.portada || getCoverIsbn(book.isbn)
        ? `<img alt="Portada de ${escapeHtml(book.titulo)}" loading="lazy">`
        : '<div class="book-cover-placeholder">📖</div>';

    const collectionHtml = book.coleccion
        ? `<p class="book-series"><strong>Colección/Serie:</strong> ${escapeHtml(book.coleccion)}</p>`
        : '';

    return `
        <article class="book-card" data-id="${escapeHtml(book.id)}" data-author-initial="${escapeHtml(getAuthorInitial(book.autor))}">
            <div class="book-cover">${coverHtml}</div>
            <div class="book-content">
                <h3 class="book-title">${escapeHtml(book.titulo || 'Sin titulo')}</h3>
                <p class="book-author">${escapeHtml(book.autor || 'Autor desconocido')}</p>
                ${collectionHtml}

                <span class="book-status ${getStatusClass(book.status)}">${escapeHtml(book.status)}${book.status === 'Leído' && book.fechaLectura ? ` · ${escapeHtml(formatDateForDisplay(book.fechaLectura))}` : ''}</span>
                <div class="book-rating"><span class="stars">${renderStars(book.puntuacion)}</span></div>
                <button type="button" class="link-button" data-action="info" data-id="${escapeHtml(book.id)}">Más información</button>

                <div class="book-actions">
                    <button type="button" class="btn btn-edit" data-action="edit" data-id="${escapeHtml(book.id)}">✏️ Editar</button>
                    <button type="button" class="btn btn-delete" data-action="delete" data-id="${escapeHtml(book.id)}">&#x1F5D1;&#xFE0F; Eliminar</button>
                </div>
            </div>
        </article>
    `;
}

function sortBooksByAuthor(books) {
    return [...books].sort((a, b) => {
        const byAuthor = (a.autor || '').localeCompare((b.autor || ''), 'es', { sensitivity: 'base' });
        if (byAuthor !== 0) {
            return byAuthor;
        }
        return (a.titulo || '').localeCompare((b.titulo || ''), 'es', { sensitivity: 'base' });
    });
}

function getAuthorInitial(author) {
    const value = String(author || '').trim();
    if (!value) {
        return '#';
    }

    const firstChar = value.charAt(0).toUpperCase();
    if (firstChar === 'Ñ') {
        return 'Ñ';
    }

    const normalized = firstChar.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /^[A-Z]$/.test(normalized) ? normalized : '#';
}

function renderAlphabetNav(books) {
    if (!ui.alphabetNav) {
        return;
    }

    const availableLetters = new Set(books.map((book) => getAuthorInitial(book.autor)));
    ui.alphabetNav.innerHTML = ALPHABET.map((letter) => {
        const isAvailable = availableLetters.has(letter);
        const className = isAvailable ? 'alphabet-letter' : 'alphabet-letter is-disabled';
        return `<button type="button" class="${className}" data-letter="${letter}" ${isAvailable ? '' : 'disabled'}>${letter}</button>`;
    }).join('');
}

function handleAlphabetClick(event) {
    const button = event.target.closest('button[data-letter]');
    if (!button || button.disabled) {
        return;
    }

    const letter = button.dataset.letter;
    const target = document.querySelector(`.book-card[data-author-initial="${letter}"]`);
    if (!target) {
        return;
    }

    const header = document.querySelector('.header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const extraOffset = 12;
    const targetTop = target.getBoundingClientRect().top + window.scrollY - headerHeight - extraOffset;

    window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth'
    });
}

function formatDateForDisplay(value) {
    if (!value) {
        return '-';
    }

    const parts = String(value).split('-');
    if (parts.length !== 3) {
        return value;
    }

    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
}

function renderStars(rating) {
    const safeRating = parseRating(rating);
    if (safeRating === 0) {
        return 'Sin calificar';
    }
    return '★'.repeat(safeRating) + '☆'.repeat(5 - safeRating);
}


function getStatusClass(status) {
    switch (status) {
        case 'Leyendo':
            return 'status-leyendo';
        case 'Leído':
            return 'status-leído';
        case 'Por leer':
        default:
            return 'status-por-leer';
    }
}

function updateStats() {
    if (ui.totalBooks) {
        ui.totalBooks.textContent = `Total: ${allBooks.length} ${allBooks.length === 1 ? 'libro' : 'libros'}`;
    }

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const addedLastYearCount = allBooks.filter((book) => isDateWithinLastYear(book.fechaIntroduccion, oneYearAgo)).length;
    if (ui.addedLastYear) {
        ui.addedLastYear.textContent = `Añadidos último año: ${addedLastYearCount}`;
    }

    const readLastYearCount = allBooks.filter((book) => isDateWithinLastYear(book.fechaLectura, oneYearAgo)).length;
    if (ui.readLastYear) {
        ui.readLastYear.textContent = `Leídos último año: ${readLastYearCount}`;
    }
}

function getBookReadYear(book) {
    const date = book.fechaLectura;
    if (book.status !== 'Leído' || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
        return '';
    }
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
        ? date.slice(0, 4)
        : '';
}

function updateReadYearOptions() {
    const counts = new Map();
    allBooks.forEach((book) => {
        const year = getBookReadYear(book);
        if (year) {
            counts.set(year, (counts.get(year) || 0) + 1);
        }
    });
    const years = [...counts.keys()].sort();

    if (ui.readYearFilter) {
        const selected = ui.readYearFilter.value;
        ui.readYearFilter.innerHTML = '<option value="">Todos los años de lectura</option>'
            + years.map((year) => `<option value="${year}">${year}</option>`).join('');
        ui.readYearFilter.value = counts.has(selected) ? selected : '';
    }
    if (ui.readYearsSummary) {
        ui.readYearsSummary.innerHTML = years.length
            ? years.map((year) => `<button type="button" class="read-year-card" data-read-year="${year}" aria-pressed="${year === ui.readYearFilter?.value}" aria-label="${counts.get(year)} ${counts.get(year) === 1 ? 'libro leído' : 'libros leídos'} en ${year}"><span class="read-year-count" aria-hidden="true">${counts.get(year)}</span><span class="read-year-label" aria-hidden="true">${year}</span></button>`).join('')
            : 'Sin fechas de lectura';
    }
}

function isDateWithinLastYear(value, oneYearAgoDate) {
    if (!value) {
        return false;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return false;
    }

    return parsed >= oneYearAgoDate;
}

function updateFilterOptions() {
    if (!ui.collectionFilter || !ui.authorFilter) {
        return;
    }

    const currentCollection = ui.collectionFilter.value;
    const currentAuthor = ui.authorFilter.value;

    const collections = Array.from(new Set(allBooks.map((book) => book.coleccion).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const authors = Array.from(new Set(allBooks.map((book) => book.autor).filter(Boolean))).sort((a, b) => a.localeCompare(b));

    ui.collectionFilter.innerHTML = '<option value="">Todas las colecciones/series</option>'
        + collections.map((collection) => `<option value="${escapeHtml(collection)}">${escapeHtml(collection)}</option>`).join('');

    ui.authorFilter.innerHTML = '<option value="">Todos los autores</option>'
        + authors.map((author) => `<option value="${escapeHtml(author)}">${escapeHtml(author)}</option>`).join('');

    ui.collectionFilter.value = collections.includes(currentCollection) ? currentCollection : '';
    ui.authorFilter.value = authors.includes(currentAuthor) ? currentAuthor : '';
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function updateBooksView(booksFromDb) {
    allBooks = (booksFromDb || []).map(normalizeBook);

    if (editingBookId && !allBooks.some((book) => book.id === editingBookId)) {
        resetForm();
    }

    updateFilterOptions();
    updateReadYearOptions();
    applyFiltersAndRender();
}

window.updateBooksView = updateBooksView;

document.addEventListener('DOMContentLoaded', initUI);
