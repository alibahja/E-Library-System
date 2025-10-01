// BookManagement.jsx
import React, { useState, useEffect } from 'react';
import './BookManagement.css';

const BookManagement = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    genre: 'Fiction',
    type: 'regular',
    isbn: '',
    coverUrl: '',
    rating: 0,
    description: '',
    publicDate: new Date().toISOString().split('T')[0],
    language: 'English',
    pages: 0,
    placeOfPublishing: '',
    haveBorrowed: 0,
    haveBought: 0,
    countLeft: 1,
    price: 0
  });

  // Check authentication and redirect if not logged in
  const checkAuth = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please log in first');
      window.location.href = '/login';
      return false;
    }
    return true;
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError('');
      
      if (!checkAuth()) return;

      const token = localStorage.getItem('token');
      console.log('Token being sent:', token ? 'Present' : 'Missing');

      const response = await fetch('/api/admin/books', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.status === 401) {
        handleUnauthorized();
        return;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch books`);
      }
      
      const data = await response.json();
      setBooks(data);
    } catch (err) {
      console.error('Error fetching books:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUnauthorized = () => {
    localStorage.removeItem('token');
    alert('Session expired or insufficient permissions. Please log in again.');
    window.location.href = '/login';
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      if (!checkAuth()) return;

      const token = localStorage.getItem('token');
      
      // Prepare book data with ALL required fields from your C# model
      const bookData = {
        title: newBook.title.trim(),
        author: newBook.author.trim(),
        genre: newBook.genre.trim() || 'Fiction',
        type: newBook.type,
        isbn: newBook.isbn.trim(),
        coverUrl: newBook.coverUrl.trim() || null,
        rating: parseInt(newBook.rating) || 0,
        description: newBook.description.trim(),
        publicDate: newBook.publicDate + 'T00:00:00', // Convert to DateTime format
        language: newBook.language.trim() || 'English',
        pages: parseInt(newBook.pages) || 0,
        placeOfPublishing: newBook.placeOfPublishing.trim() || null,
        haveBorrowed: 0, // Default values
        haveBought: 0,   // Default values
        countLeft: parseInt(newBook.countLeft) || 1,
        price: parseFloat(newBook.price) || 0
      };

      console.log('Sending book data:', bookData);

      const response = await fetch('/api/admin/books', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bookData)
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Backend error:', errorText);
        throw new Error(`Failed to add book: ${errorText || 'Unknown error'}`);
      }
      
      const addedBook = await response.json();
      setBooks([...books, addedBook]);
      
      // Reset form
      setNewBook({
        title: '',
        author: '',
        genre: 'Fiction',
        type: 'regular',
        isbn: '',
        coverUrl: '',
        rating: 0,
        description: '',
        publicDate: new Date().toISOString().split('T')[0],
        language: 'English',
        pages: 0,
        placeOfPublishing: '',
        haveBorrowed: 0,
        haveBought: 0,
        countLeft: 1,
        price: 0
      });
      setShowAddForm(false);
      alert('Book added successfully!');
    } catch (err) {
      console.error('Error adding book:', err);
      setError(err.message);
      alert('Error adding book: ' + err.message);
    }
  };

  const deleteBook = async (bookId) => {
    if (!window.confirm('Are you sure you want to delete this book?')) {
      return;
    }
    
    try {
      if (!checkAuth()) return;

      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/books/${bookId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }
      
      if (!response.ok) {
        throw new Error('Failed to delete book');
      }
      
      setBooks(books.filter(book => book.id !== bookId));
      alert('Book deleted successfully');
    } catch (err) {
      setError(err.message);
      alert('Error deleting book: ' + err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewBook(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Debug function to check token
  const debugToken = () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        console.log('Token payload:', payload);
        console.log('Token expiration:', new Date(payload.exp * 1000));
        console.log('User role:', payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || payload.role);
      } catch (e) {
        console.log('Invalid token format');
      }
    } else {
      console.log('No token found');
    }
  };

  if (loading) return (
    <div className="loading">
      <div className="spinner"></div>
      Loading books...
      <button onClick={debugToken} style={{marginTop: '10px'}}>
        Debug Token
      </button>
    </div>
  );

  return (
    <div className="book-management">
      <div className="book-management-header">
        <h2>Book Management</h2>
        <div>
          <button onClick={debugToken} className="btn-secondary" style={{marginRight: '10px'}}>
            Debug Auth
          </button>
          <button 
            className="btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? 'Cancel' : '➕ Add New Book'}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
          <button onClick={fetchBooks} className="btn-retry">
            Try Again
          </button>
        </div>
      )}

      {showAddForm && (
        <div className="add-book-form">
          <h3>Add New Book</h3>
          <form onSubmit={handleAddBook}>
            {/* Required Fields */}
            <div className="form-row">
              <input
                type="text"
                name="title"
                placeholder="Title *"
                value={newBook.title}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="author"
                placeholder="Author *"
                value={newBook.author}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div className="form-row">
              <input
                type="text"
                name="isbn"
                placeholder="ISBN *"
                value={newBook.isbn}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="genre"
                placeholder="Genre *"
                value={newBook.genre}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-row">
              <select
                name="type"
                value={newBook.type}
                onChange={handleInputChange}
                required
              >
                <option value="regular">Regular</option>
                <option value="popular1">Popular</option>
                <option value="best">Best Seller</option>
                <option value="ebook">E-book</option>
              </select>
              <input
                type="text"
                name="language"
                placeholder="Language *"
                value={newBook.language}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Optional Fields */}
            <div className="form-row">
              <input
                type="text"
                name="coverUrl"
                placeholder="Cover Image URL"
                value={newBook.coverUrl}
                onChange={handleInputChange}
              />
              <input
                type="date"
                name="publicDate"
                placeholder="Publication Date *"
                value={newBook.publicDate}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-row">
              <input
                type="number"
                name="pages"
                placeholder="Pages"
                value={newBook.pages}
                onChange={handleInputChange}
                min="0"
              />
              <input
                type="number"
                name="rating"
                placeholder="Rating (0-5)"
                value={newBook.rating}
                onChange={handleInputChange}
                min="0"
                max="5"
                step="0.1"
              />
            </div>

            <div className="form-row">
              <input
                type="number"
                name="price"
                placeholder="Price *"
                value={newBook.price}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                required
              />
              <input
                type="number"
                name="countLeft"
                placeholder="Available Copies *"
                value={newBook.countLeft}
                onChange={handleInputChange}
                min="1"
                required
              />
            </div>

            <input
              type="text"
              name="placeOfPublishing"
              placeholder="Place of Publishing"
              value={newBook.placeOfPublishing}
              onChange={handleInputChange}
            />
            
            <textarea
              name="description"
              placeholder="Description *"
              value={newBook.description}
              onChange={handleInputChange}
              rows="3"
              required
            />
            
            <button type="submit" className="btn-primary">
              Add Book
            </button>
          </form>
        </div>
      )}

      <div className="books-stats">
        <div className="stat-card">
          <h3>Total Books</h3>
          <p>{books.length}</p>
        </div>
        <div className="stat-card">
          <h3>Available Books</h3>
          <p>{books.filter(b => b.countLeft > 0).length}</p>
        </div>
        <div className="stat-card">
          <h3>Out of Stock</h3>
          <p>{books.filter(b => b.countLeft === 0).length}</p>
        </div>
      </div>

      <div className="books-table-container">
        {books.length === 0 ? (
          <div className="no-data">
            No books found. {error ? 'Check connection and try again.' : 'The book list is empty.'}
          </div>
        ) : (
          <table className="books-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Author</th>
                <th>Genre</th>
                <th>Price</th>
                <th>Available</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map(book => (
                <tr key={book.id}>
                  <td>{book.id}</td>
                  <td className="book-title">{book.title}</td>
                  <td>{book.author}</td>
                  <td>{book.genre}</td>
                  <td>${book.price?.toFixed(2)}</td>
                  <td>
                    <span className={`stock ${book.countLeft > 0 ? 'in-stock' : 'out-of-stock'}`}>
                      {book.countLeft}
                    </span>
                  </td>
                  <td>
                    <span className={`book-type ${book.type}`}>
                      {book.type || 'regular'}
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn-danger"
                      onClick={() => deleteBook(book.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default BookManagement;