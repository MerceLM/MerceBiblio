let allBooks = [];
let filteredBooks = [];
let editingBookId = null;
let pendingDeleteBookId = null;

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
    ui.genre = getById('genre');
    ui.collection = getById('collection');
    ui.status = getById('status');
    ui.dateAdded = getById('dateAdded');
    ui.dateRead = getById('dateRead');
    ui.rating = getById('rating');
    ui.ratingValue = getById('ratingValue');
    ui.notes = getById('notes');
    ui.coverUrl = getById('coverUrl');
    ui.coverPreview = getById('coverPreview');
    ui.coverPreviewImg = getById('coverPreviewImg');
    ui.cancelEditBtn = getById('cancelEditBtn');

    ui.bookFormModal   = getById('bookFormModal');
    ui.toggleFormBtn   = getById('toggleFormBtn');
    ui.closeSidebarBtn = getById('closeSidebarBtn');
    ui.sidebarTitle    = getById('sidebarTitle');

    ui.searchInput = getById('searchInput');
    ui.genreFilter = getById('genreFilter');
    ui.collectionFilter = getById('collectionFilter');
    ui.statusFilter = getById('statusFilter');
    ui.authorFilter = getById('authorFilter');

    ui.booksGrid = getById('booksGrid');
    ui.totalBooks = getById('totalBooks');
    ui.addedLastYear = getById('addedLastYear');
    ui.readLastYear = getById('readLastYear');
    ui.alphabetNav = getById('alphabetNav');

    ui.deleteModal = getById('deleteModal');
    ui.confirmDeleteBtn = getById('confirmDeleteBtn');
    ui.cancelDeleteBtn = getById('cancelDeleteBtn');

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

    if (ui.genreFilter) {
        ui.genreFilter.addEventListener('change', applyFiltersAndRender);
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

    if (ui.booksGrid) {
        ui.booksGrid.addEventListener('click', handleBooksGridClick);
    }

    if (ui.confirmDeleteBtn) {
        ui.confirmDeleteBtn.addEventListener('click', confirmDeleteBook);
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
}

function normalizeBook(rawBook) {
    return {
        id: rawBook.id,
        titulo: String(rawBook.titulo || rawBook.title || '').trim(),
        autor: String(rawBook.autor || rawBook.author || '').trim(),
        anyo: parseIntegerOrNull(rawBook.anyo ?? rawBook.year),
        paginas: parseIntegerOrNull(rawBook.paginas ?? rawBook.pages),
        genero: String(rawBook.genero || rawBook.genre || 'Otro').trim(),
        coleccion: String(rawBook.coleccion || rawBook.collection || rawBook.serie || '').trim(),
        status: String(rawBook.status || 'Por leer').trim(),
        puntuacion: parseRating(rawBook.puntuacion ?? rawBook.rating),
        notas: String(rawBook.notas || rawBook.notes || '').trim(),
        portada: String(rawBook.portada || rawBook.coverUrl || '').trim(),
        fechaIntroduccion: normalizeDateValue(rawBook.fechaIntroduccion || rawBook.dateAdded || rawBook.createdAt),
        fechaLectura: normalizeDateValue(rawBook.fechaLectura || rawBook.dateRead),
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

function collectBookFromForm() {
    return {
        id: editingBookId,
        titulo: ui.title.value.trim(),
        autor: ui.author.value.trim(),
        anyo: parseIntegerOrNull(ui.year.value),
        paginas: parseIntegerOrNull(ui.pages.value),
        genero: ui.genre.value,
        coleccion: ui.collection?.value.trim() || '',
        status: ui.status.value,
        fechaIntroduccion: ui.dateAdded?.value || '',
        fechaLectura: ui.dateRead?.value || '',
        puntuacion: parseRating(ui.rating.value),
        notas: ui.notes.value.trim(),
        portada: ui.coverUrl.value.trim()
    };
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

    const safeUrl = String(url || '').trim();
    if (!safeUrl) {
        ui.coverPreview.style.display = 'none';
        ui.coverPreviewImg.removeAttribute('src');
        return;
    }

    ui.coverPreview.style.display = 'block';
    ui.coverPreviewImg.src = safeUrl;
    ui.coverPreviewImg.onerror = () => {
        ui.coverPreview.style.display = 'none';
    };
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
    ui.genre.value = book.genero || 'Otro';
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
    ui.notes.value = book.notas || '';
    ui.coverUrl.value = book.portada || '';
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

    if (ui.genre) {
        ui.genre.value = 'Ficción';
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

    const isbn = ui.isbnInput.value.trim();
    if (!isbn) {
        showToast('Introduce un ISBN para buscar.', 'info');
        return;
    }

    try {
        const result = await searchBookByISBN(isbn);

        ui.title.value = result.title || '';
        ui.author.value = result.author || '';
        ui.year.value = parseIntegerOrNull(result.year) || '';
        ui.pages.value = parseIntegerOrNull(result.pages) || '';
        ui.coverUrl.value = result.coverUrl || '';
        updateCoverPreview(ui.coverUrl.value);

        if (result.genre && ui.genre) {
            const hasOption = Array.from(ui.genre.options).some((option) => option.value === result.genre);
            ui.genre.value = hasOption ? result.genre : 'Otro';
        }
    } catch (error) {
        console.error('Error en autocompletado por ISBN:', error);
        showToast(error.message || 'No se pudo encontrar el libro por ISBN.', 'error');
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
    const genreFilter = ui.genreFilter?.value || '';
    const collectionFilter = ui.collectionFilter?.value || '';
    const statusFilter = ui.statusFilter?.value || '';
    const authorFilter = ui.authorFilter?.value || '';

    filteredBooks = allBooks.filter((book) => {
        const matchesSearch = !searchTerm
            || book.titulo.toLowerCase().includes(searchTerm)
            || book.autor.toLowerCase().includes(searchTerm);
        const matchesGenre = !genreFilter || book.genero === genreFilter;
        const matchesCollection = !collectionFilter || book.coleccion === collectionFilter;
        const matchesStatus = !statusFilter || book.status === statusFilter;
        const matchesAuthor = !authorFilter || book.autor === authorFilter;

        return matchesSearch && matchesGenre && matchesCollection && matchesStatus && matchesAuthor;
    });

    filteredBooks = sortBooksByAuthor(filteredBooks);

    renderBooks(filteredBooks);
    renderAlphabetNav(filteredBooks);
    updateStats();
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
}

function renderBookCard(book) {
    const coverHtml = book.portada
        ? `<img src="${escapeHtml(book.portada)}" alt="Portada de ${escapeHtml(book.titulo)}" loading="lazy">`
        : '<div class="book-cover-placeholder">📖</div>';

    const notesHtml = book.notas
        ? `<p class="book-notes">${escapeHtml(book.notas)}</p>`
        : '';

    return `
        <article class="book-card" data-id="${escapeHtml(book.id)}" data-author-initial="${escapeHtml(getAuthorInitial(book.autor))}">
            <div class="book-cover">${coverHtml}</div>
            <div class="book-content">
                <h3 class="book-title">${escapeHtml(book.titulo || 'Sin titulo')}</h3>
                <p class="book-author">${escapeHtml(book.autor || 'Autor desconocido')}</p>

                <div class="book-info">
                    <div class="book-info-item">
                        <span class="book-info-label">Año</span>
                        <span>${book.anyo || '-'}</span>
                    </div>
                    <div class="book-info-item">
                        <span class="book-info-label">Paginas</span>
                        <span>${book.paginas || '-'}</span>
                    </div>
                    <div class="book-info-item">
                        <span class="book-info-label">Genero</span>
                        <span>${escapeHtml(book.genero || 'Otro')}</span>
                    </div>
                    <div class="book-info-item">
                        <span class="book-info-label">Colección/Serie</span>
                        <span>${escapeHtml(book.coleccion || '-')}</span>
                    </div>
                    <div class="book-info-item">
                        <span class="book-info-label">Introducido</span>
                        <span>${escapeHtml(formatDateForDisplay(book.fechaIntroduccion))}</span>
                    </div>
                    <div class="book-info-item">
                        <span class="book-info-label">Leido</span>
                        <span>${escapeHtml(formatDateForDisplay(book.fechaLectura))}</span>
                    </div>
                </div>

                <span class="book-status ${getStatusClass(book.status)}">${escapeHtml(book.status)}</span>
                <div class="book-rating"><span class="stars">${renderStars(book.puntuacion)}</span></div>
                ${notesHtml}

                <div class="book-actions">
                    <button type="button" class="btn btn-edit" data-action="edit" data-id="${escapeHtml(book.id)}">Editar</button>
                    <button type="button" class="btn btn-delete" data-action="delete" data-id="${escapeHtml(book.id)}">Eliminar</button>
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
    if (!ui.genreFilter || !ui.collectionFilter || !ui.authorFilter) {
        return;
    }

    const currentGenre = ui.genreFilter.value;
    const currentCollection = ui.collectionFilter.value;
    const currentAuthor = ui.authorFilter.value;

    const genres = Array.from(new Set(allBooks.map((book) => book.genero).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const collections = Array.from(new Set(allBooks.map((book) => book.coleccion).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const authors = Array.from(new Set(allBooks.map((book) => book.autor).filter(Boolean))).sort((a, b) => a.localeCompare(b));

    ui.genreFilter.innerHTML = '<option value="">Todos los géneros</option>'
        + genres.map((genre) => `<option value="${escapeHtml(genre)}">${escapeHtml(genre)}</option>`).join('');

    ui.collectionFilter.innerHTML = '<option value="">Todas las colecciones/series</option>'
        + collections.map((collection) => `<option value="${escapeHtml(collection)}">${escapeHtml(collection)}</option>`).join('');

    ui.authorFilter.innerHTML = '<option value="">Todos los autores</option>'
        + authors.map((author) => `<option value="${escapeHtml(author)}">${escapeHtml(author)}</option>`).join('');

    ui.genreFilter.value = genres.includes(currentGenre) ? currentGenre : '';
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
    applyFiltersAndRender();
}

window.updateBooksView = updateBooksView;

document.addEventListener('DOMContentLoaded', initUI);
