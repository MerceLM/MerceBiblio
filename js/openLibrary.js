// OpenLibrary API Integration

async function searchBookByISBN(isbn) {
    try {
        const cleanISBN = isbn.replace(/[-\s]/g, '');
        
        if (!/^\d{10}$|^\d{13}$/.test(cleanISBN)) {
            throw new Error('ISBN inválido. Debe contener 10 o 13 dígitos.');
        }

        const response = await fetch(`https://openlibrary.org/isbn/${cleanISBN}.json`);
        
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Libro no encontrado en OpenLibrary');
            }
            throw new Error('Error conectando con OpenLibrary');
        }

        const data = await response.json();
        
        return {
            title: data.title || '',
            author: data.authors?.[0]?.name || 'Desconocido',
            year: data.publish_date ? new Date(data.publish_date).getFullYear() : null,
            pages: data.number_of_pages || null,
            genre: extractGenre(data.subjects || []),
            coverUrl: getCoverImageUrl(data.covers),
            isbn: cleanISBN
        };
    } catch (error) {
        console.error('Error buscando ISBN:', error);
        throw error;
    }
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
