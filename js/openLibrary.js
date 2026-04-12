// OpenLibrary API Integration

async function searchBookByISBN(isbn) {
    try {
        const cleanISBN = isbn.replace(/[-\s]/g, '');
        
        if (!/^\d{10}$|^\d{13}$/.test(cleanISBN)) {
            throw new Error('ISBN inválido. Debe contener 10 o 13 dígitos.');
        }

        const editionData = await fetchOpenLibraryJson(`/isbn/${cleanISBN}.json`);
        const workKey = editionData.works?.[0]?.key || '';
        const workData = workKey ? await fetchOpenLibraryJson(`${workKey}.json`, true) : null;
        const booksApiData = await fetchOpenLibraryBooksApi(cleanISBN);
        const author = await resolveAuthorName(editionData, workData);
        const googleBookData = await fetchGoogleBookByISBN(cleanISBN);
        const synopsis = extractSynopsis(editionData, workData, booksApiData, googleBookData)
            || await fetchGoogleSynopsisByTitleAuthor(editionData.title, author);

        return {
            title: editionData.title || '',
            author: author || normalizeGoogleAuthors(googleBookData?.authors) || 'Desconocido',
            year: extractPublishYear(editionData.publish_date) || extractPublishYear(googleBookData?.publishedDate),
            pages: extractPages(editionData, workData, booksApiData, googleBookData),
            coverUrl: getCoverImageUrl(editionData.covers || workData?.covers) || normalizeGoogleImage(googleBookData?.imageLinks),
            synopsis: synopsis,
            isbn: cleanISBN,
            workKey: workKey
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
    try {
        const response = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data?.[`ISBN:${isbn}`] || null;
    } catch (error) {
        return null;
    }
}

async function fetchGoogleBookByISBN(isbn) {
    try {
        const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
        if (!response.ok) {
            return null;
        }
        const data = await response.json();
        return data?.items?.[0]?.volumeInfo || null;
    } catch (error) {
        return null;
    }
}

async function fetchGoogleSynopsisByTitleAuthor(title, author) {
    const safeTitle = String(title || '').trim();
    if (!safeTitle) {
        return '';
    }

    try {
        const query = encodeURIComponent(`intitle:${safeTitle}${author ? ` inauthor:${author}` : ''}`);
        const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${query}`);
        if (!response.ok) {
            return '';
        }
        const data = await response.json();
        const bestWithDescription = (data?.items || []).find((item) => normalizeTextField(item?.volumeInfo?.description));
        return normalizeTextField(bestWithDescription?.volumeInfo?.description);
    } catch (error) {
        return '';
    }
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
