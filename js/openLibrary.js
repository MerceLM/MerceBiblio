// OpenLibrary API Integration

async function searchBookByISBN(isbn) {
    try {
        const cleanISBN = String(isbn || '').replace(/[-\s]/g, '').toUpperCase();
        
        if (!/^(?:\d{9}[\dX]|\d{13})$/.test(cleanISBN)) {
            throw new Error('ISBN inválido. Debe contener 10 o 13 dígitos.');
        }

        const unavailableSources = new Set();
        const attempt = async (source, operation) => {
            try {
                return await operation();
            } catch (error) {
                unavailableSources.add(source);
                console.warn(`No se pudo consultar ${source}:`, error);
                return null;
            }
        };
        const [editionData, booksApiData, googleBookData] = await Promise.all([
            attempt('OpenLibrary', () => fetchOpenLibraryJson(`/isbn/${cleanISBN}.json`, true)),
            attempt('OpenLibrary', () => fetchOpenLibraryBooksApi(cleanISBN)),
            attempt('Google Books', () => fetchGoogleBookByISBN(cleanISBN))
        ]);
        if (!editionData && !booksApiData && !googleBookData) {
            if (unavailableSources.size) {
                throw new Error('No se pudo encontrar el libro y alguna fuente no está disponible. Inténtalo de nuevo.');
            }
            throw new Error('Libro no encontrado en OpenLibrary ni en Google Books.');
        }

        const workKey = editionData?.works?.[0]?.key || '';
        const workData = workKey
            ? await attempt('OpenLibrary', () => fetchOpenLibraryJson(`${workKey}.json`, true))
            : null;
        const author = await attempt('OpenLibrary', () => resolveAuthorName(editionData, workData));
        const title = editionData?.title || booksApiData?.title || googleBookData?.title || '';
        const resolvedAuthor = author || normalizeGoogleAuthors(booksApiData?.authors?.map((item) => item.name))
            || normalizeGoogleAuthors(googleBookData?.authors);
        const synopsis = extractSynopsis(editionData, workData, booksApiData, googleBookData)
            || (!unavailableSources.has('Google Books')
                && await attempt('Google Books', () => fetchGoogleSynopsisByTitleAuthor(title, resolvedAuthor)))
            || (!unavailableSources.has('OpenLibrary')
                && await attempt('OpenLibrary', () => fetchOpenLibrarySynopsisByTitleAuthor(title, resolvedAuthor, workKey)))
            || '';

        return {
            title,
            author: resolvedAuthor,
            year: extractPublishYear(editionData?.publish_date) || extractPublishYear(booksApiData?.publish_date)
                || extractPublishYear(googleBookData?.publishedDate),
            pages: extractPages(editionData, workData, booksApiData, googleBookData),
            coverUrl: getCoverImageUrl(editionData?.covers || workData?.covers)
                || booksApiData?.cover?.medium || booksApiData?.cover?.small
                || normalizeGoogleImage(googleBookData?.imageLinks).replace(/^http:/, 'https:'),
            synopsis: synopsis,
            isbn: cleanISBN,
            workKey: workKey,
            unavailableSources: [...unavailableSources]
        };
    } catch (error) {
        console.error('Error buscando ISBN:', error);
        throw error;
    }
}

async function fetchOpenLibraryJson(path, allowNotFound) {
    const response = await fetch(`https://openlibrary.org${path}`);
    if (!response.ok) {
        if (response.status === 404 && allowNotFound) {
            return null;
        }
        if (response.status === 404) {
            throw new Error('Libro no encontrado en OpenLibrary');
        }
        throw new Error('Error conectando con OpenLibrary');
    }
    return response.json();
}

async function resolveAuthorName(editionData, workData) {
    const sources = [editionData, workData].filter(Boolean);

    for (const source of sources) {
        const directAuthorName = source.authors
            ?.map((item) => item?.name)
            .find((name) => Boolean(name && String(name).trim()));
        if (directAuthorName) {
            return String(directAuthorName).trim();
        }

        if (source.by_statement && String(source.by_statement).trim()) {
            return String(source.by_statement).trim();
        }
    }

    const authorKeys = Array.from(new Set(
        sources.flatMap((source) => (source.authors || []).map((item) => item?.key || item?.author?.key).filter(Boolean))
    ));

    if (!authorKeys.length) {
        return '';
    }

    const names = await Promise.all(authorKeys.map(async (authorKey) => {
        const authorData = await fetchOpenLibraryJson(`${authorKey}.json`, true);
        return authorData?.name ? String(authorData.name).trim() : '';
    }));

    return names.filter(Boolean).join(', ');
}

function extractDescription(data) {
    if (!data || !data.description) {
        return '';
    }

    if (typeof data.description === 'string') {
        return data.description.trim();
    }

    if (typeof data.description?.value === 'string') {
        return data.description.value.trim();
    }

    return '';
}

function extractSynopsis(editionData, workData, booksApiData, googleBookData) {
    const candidates = [
        extractDescription(editionData),
        extractDescription(workData),
        extractDescription(booksApiData),
        normalizeTextField(booksApiData?.excerpt),
        normalizeTextField(booksApiData?.excerpts?.[0]),
        normalizeTextField(booksApiData?.notes),
        normalizeTextField(googleBookData?.description)
    ];

    return candidates.find(Boolean) || '';
}

function normalizeGoogleAuthors(authors) {
    if (!Array.isArray(authors) || !authors.length) {
        return '';
    }
    return authors.map((name) => String(name || '').trim()).filter(Boolean).join(', ');
}

function normalizeGoogleImage(imageLinks) {
    if (!imageLinks) {
        return '';
    }
    return String(imageLinks.thumbnail || imageLinks.smallThumbnail || '').trim();
}

function normalizeTextField(value) {
    if (!value) {
        return '';
    }

    if (typeof value === 'string') {
        return value.trim();
    }

    if (typeof value?.value === 'string') {
        return value.value.trim();
    }

    return '';
}

function extractPublishYear(publishDate) {
    if (!publishDate) {
        return null;
    }

    const match = String(publishDate).match(/(\d{4})/);
    return match ? parseInt(match[1], 10) : null;
}

async function fetchOpenLibraryBooksApi(isbn) {
    const response = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
    if (!response.ok) {
        throw new Error(`OpenLibrary respondió con ${response.status}`);
    }
    const data = await response.json();
    return data?.[`ISBN:${isbn}`] || null;
}

async function fetchGoogleBookByISBN(isbn) {
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
    if (!response.ok) {
        throw new Error(`Google Books respondió con ${response.status}`);
    }
    const data = await response.json();
    const target = comparableIsbn(isbn);
    const matching = (data?.items || []).map((item) => item.volumeInfo).filter((info) => {
        const identifiers = (info?.industryIdentifiers || [])
            .filter((item) => item.type === 'ISBN_10' || item.type === 'ISBN_13');
        return info && (!identifiers.length || identifiers.some((item) => comparableIsbn(item.identifier) === target));
    });
    return matching.find((info) => normalizeTextField(info.description)) || matching[0] || null;
}

function comparableIsbn(value) {
    const isbn = String(value || '').replace(/[-\s]/g, '').toUpperCase();
    if (!/^\d{9}[\dX]$/.test(isbn)) {
        return isbn;
    }
    const prefix = '978' + isbn.slice(0, 9);
    const sum = [...prefix].reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0);
    return prefix + ((10 - sum % 10) % 10);
}

function normalizeBibliographicName(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function matchingTitleAndAuthor(title, author, candidateTitle, candidateAuthors) {
    const normalizedAuthors = [author, ...String(author).split(',')]
        .map(normalizeBibliographicName).filter(Boolean);
    return normalizeBibliographicName(candidateTitle) === normalizeBibliographicName(title)
        && (candidateAuthors || []).some((name) => normalizedAuthors.includes(normalizeBibliographicName(name)));
}

async function fetchGoogleSynopsisByTitleAuthor(title, author) {
    const safeTitle = String(title || '').trim();
    const safeAuthor = String(author || '').trim();
    if (!safeTitle || !safeAuthor) {
        return '';
    }

    const query = encodeURIComponent(`intitle:${safeTitle} inauthor:${safeAuthor}`);
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${query}`);
    if (!response.ok) {
        throw new Error(`Google Books respondió con ${response.status}`);
    }
    const data = await response.json();
    const bestWithDescription = (data?.items || []).find((item) => {
        const info = item?.volumeInfo;
        return matchingTitleAndAuthor(safeTitle, safeAuthor, info?.title, info?.authors)
            && normalizeTextField(info?.description);
    });
    return normalizeTextField(bestWithDescription?.volumeInfo?.description);
}

async function fetchOpenLibrarySynopsisByTitleAuthor(title, author, originalWorkKey) {
    if (!String(title || '').trim() || !String(author || '').trim()) {
        return '';
    }
    const params = new URLSearchParams({ title, author, fields: 'key,title,author_name', limit: '5' });
    const data = await fetchOpenLibraryJson(`/search.json?${params}`, false);
    const matches = (data?.docs || []).filter((item) => item.key !== originalWorkKey
        && /^\/works\/OL\d+W$/.test(item.key || '')
        && matchingTitleAndAuthor(title, author, item.title, item.author_name));
    for (const match of matches) {
        const work = await fetchOpenLibraryJson(`${match.key}.json`, true);
        const synopsis = extractDescription(work);
        if (synopsis) {
            return synopsis;
        }
    }
    return '';
}

function extractPages(editionData, workData, booksApiData, googleBookData) {
    const candidates = [
        editionData?.number_of_pages,
        editionData?.pagination,
        editionData?.number_of_pages_median,
        workData?.number_of_pages,
        workData?.pagination,
        workData?.number_of_pages_median,
        booksApiData?.number_of_pages,
        booksApiData?.pagination,
        googleBookData?.pageCount
    ];

    for (const candidate of candidates) {
        const parsed = normalizePagesCandidate(candidate);
        if (parsed) {
            return parsed;
        }
    }

    return '';
}

function normalizePagesCandidate(value) {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? String(value) : '';
    }

    if (typeof value === 'string') {
        return value.trim();
    }

    return '';
}

function extractGenre(subjects) {
    const subjectsText = subjects.join(' ').toLowerCase();
    
    const genreMap = {
        'fiction': 'Ficción',
        'mystery': 'Misterio',
        'romance': 'Romance',
        'science fiction': 'Ciencia Ficción',
        'fantasy': 'Fantasía',
        'adventure': 'Aventura',
        'horror': 'Suspense',
        'thriller': 'Suspense',
        'biography': 'Biografía',
        'history': 'Historia',
        'poetry': 'Poesía',
        'drama': 'Drama',
        'essay': 'Ensayo',
        'children': 'Infantil'
    };

    for (const [key, value] of Object.entries(genreMap)) {
        if (subjectsText.includes(key)) {
            return value;
        }
    }
    
    return 'Otro';
}

function getCoverImageUrl(covers) {
    if (!covers || covers.length === 0) {
        return '';
    }
    const coverId = covers[0];
    return `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`;
}
