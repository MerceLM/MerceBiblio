const axios = require('axios');

/**
 * Function to search for a book by ISBN using OpenLibrary API
 * @param {string} isbn - The ISBN number of the book
 * @returns {Promise<Object>} - Promise resolving to book data
 */
async function searchBookByISBN(isbn) {
    try {
        const response = await axios.get(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
        const bookData = response.data[`ISBN:${isbn}`];
        if (bookData) {
            return bookData;
        } else {
            throw new Error('Book not found.');
        }
    } catch (error) {
        console.error('Error fetching book data:', error);
        throw error;
    }
}

// Example usage
// searchBookByISBN('9780132350884').then(data => console.log(data)).catch(err => console.error(err));

module.exports = { searchBookByISBN };