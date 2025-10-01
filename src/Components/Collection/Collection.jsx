import React, { useState, useEffect, useContext } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import './Collection.css';
import { useNotification } from '../../context/NotificationContext'; 
import defaultCover from "../../assets/default-book-cover.jpg";

const Collection = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showSuccess, showError } = useNotification(); 
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('title');
  const [filterGenre, setFilterGenre] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [uniqueGenres, setUniqueGenres] = useState([]);
  const [wishlistStatus, setWishlistStatus] = useState({});
  const [borrowStatus, setBorrowStatus] = useState({});
  const [actionLoading, setActionLoading] = useState({});
  
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const categoryType = searchParams.get('type');
  const value = searchParams.get('value');
  const itemsPerPage = 4;

  const { user, token } = useContext(AuthContext);
  const isAuthenticated = user && token;

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        setLoading(true);
        setError(null);
        
        let apiUrl = '';
        let advancedParams = {};
        
        if (categoryType === 'genre') {
          apiUrl = `http://localhost:5023/api/books/genre/${encodeURIComponent(value)}`;
        } else if (categoryType === 'type') {
          if (value === 'best') {
            apiUrl = 'http://localhost:5023/api/books/best';
          } else if (value === 'popular1') {
            apiUrl = 'http://localhost:5023/api/books/popular1';
          } else if (value === 'recent') {
            apiUrl = 'http://localhost:5023/api/books/recent';
          }
        } else if (categoryType === 'title') {
          apiUrl = `http://localhost:5023/api/books/title/${encodeURIComponent(value)}`;
        } else if (categoryType === 'author') {
          apiUrl = `http://localhost:5023/api/books/author/${encodeURIComponent(value)}`;
        } else if (categoryType === 'search') {
          apiUrl = `http://localhost:5023/api/books/search/${encodeURIComponent(value)}`;
        } else if (categoryType === 'advanced') {
          const searchParams = new URLSearchParams(location.search);
          
          ['title', 'author', 'genre', 'isbn', 'placeOfPublishing', 'minPages', 'maxPages'].forEach(param => {
            const paramValue = searchParams.get(param);
            if (paramValue) advancedParams[param] = paramValue;
          });

          apiUrl = 'http://localhost:5023/api/books';
        } else if (categoryType === 'random') {
          apiUrl = 'http://localhost:5023/api/books';
        }

        if (!apiUrl) {
          setBooks([]);
          setTotalPages(1);
          setUniqueGenres([]);
          return;
        }

        const response = await fetch(apiUrl);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        let data = await response.json();
        
        if (categoryType === 'advanced' && Object.keys(advancedParams).length > 0) {
          data = data.filter(book => {
            const matchesTitle = !advancedParams.title || 
              (book.title && book.title.toLowerCase().includes(advancedParams.title.toLowerCase()));
            
            const matchesAuthor = !advancedParams.author || 
              (book.author && book.author.toLowerCase().includes(advancedParams.author.toLowerCase()));
            
            const matchesGenre = !advancedParams.genre || 
              (book.genre && book.genre.toLowerCase() === advancedParams.genre.toLowerCase());
            
            const matchesISBN = !advancedParams.isbn || 
              (book.isbn && book.isbn.includes(advancedParams.isbn));
            
            const matchesPlace = !advancedParams.placeOfPublishing || 
              (book.placeOfPublishing && book.placeOfPublishing.toLowerCase().includes(advancedParams.placeOfPublishing.toLowerCase()));
            
            const matchesMinPages = !advancedParams.minPages || 
              (book.pages && book.pages >= parseInt(advancedParams.minPages));
            
            const matchesMaxPages = !advancedParams.maxPages || 
              (book.pages && book.pages <= parseInt(advancedParams.maxPages));
            
            return matchesTitle && matchesAuthor && matchesGenre && matchesISBN && 
                   matchesPlace && matchesMinPages && matchesMaxPages;
          });
        }
        
        if (categoryType === 'random') {
          const shuffled = [...data].sort(() => 0.5 - Math.random());
          data = shuffled.slice(0, 10);
        }
        
        setBooks(data);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
        
        const genres = [...new Set(data.map(book => book.genre).filter(genre => genre))];
        setUniqueGenres(genres);

        // Check wishlist and borrow status for each book if user is authenticated
        if (isAuthenticated) {
          await checkBooksStatus(data);
        }
        
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err.message);
        setBooks([]);
      } finally {
        setLoading(false);
      }
    };
  
    if (categoryType && (value || categoryType === 'advanced' || categoryType === 'random')) {
      fetchBooks();
    } else {
      setBooks([]);
      setLoading(false);
    }
  }, [categoryType, value, location.search, isAuthenticated]);

  // Check wishlist and borrow status for all books
  const checkBooksStatus = async (booksData) => {
    const wishlistPromises = booksData.map(book => 
      checkWishlistStatus(book.id)
    );
    const borrowPromises = booksData.map(book =>
      checkBorrowStatus(book.id)
    );

    try {
      await Promise.all([...wishlistPromises, ...borrowPromises]);
    } catch (error) {
      console.error('Error checking books status:', error);
    }
  };

  // Check if book is in user's wishlist
  const checkWishlistStatus = async (bookId) => {
    try {
      const response = await fetch(`http://localhost:5023/api/wishlist/check/${bookId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setWishlistStatus(prev => ({
          ...prev,
          [bookId]: data.inWishlist
        }));
      }
    } catch (error) {
      console.error('Error checking wishlist status:', error);
    }
  };

  // Check borrow status
  const checkBorrowStatus = async (bookId) => {
    try {
      const response = await fetch(`http://localhost:5023/api/borrow/status/${bookId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setBorrowStatus(prev => ({
          ...prev,
          [bookId]: data
        }));
      }
    } catch (error) {
      console.error('Error checking borrow status:', error);
    }
  };

  // Handle Borrow
  const handleBorrow = async (bookId, bookTitle, countLeft) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setActionLoading(prev => ({ ...prev, [`borrow-${bookId}`]: true }));

    try {
      const response = await fetch(`http://localhost:5023/api/borrow/${bookId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        showSuccess(`"${bookTitle}" borrowed successfully!`);
        
        // Update borrow status
        await checkBorrowStatus(bookId);
        // Refresh books to update counts
        const updatedResponse = await fetch('http://localhost:5023/api/books');
        if (updatedResponse.ok) {
          const updatedData = await updatedResponse.json();
          setBooks(prevBooks => 
            prevBooks.map(book => 
              book.id === bookId 
                ? { ...book, countLeft: book.countLeft - 1 } 
                : book
            )
          );
        }
      } else {
        const errorData = await response.json();
        showError(`Error: ${errorData.message}`);
      }
    } catch (error) {
      showError('Error borrowing book. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [`borrow-${bookId}`]: false }));
    }
  };

  // Handle Wishlist
  const handleWishlist = async (bookId, bookTitle) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setActionLoading(prev => ({ ...prev, [`wishlist-${bookId}`]: true }));

    try {
      const isCurrentlyInWishlist = wishlistStatus[bookId];
      const url = `http://localhost:5023/api/wishlist/${bookId}`;
      const method = isCurrentlyInWishlist ? 'DELETE' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setWishlistStatus(prev => ({
          ...prev,
          [bookId]: !isCurrentlyInWishlist
        }));
        showSuccess(isCurrentlyInWishlist ? `Removed "${bookTitle}" from wishlist!` : `Added "${bookTitle}" to wishlist!`);
      } else {
        const errorData = await response.json();
        showError(`Error: ${errorData.message}`);
      }
    } catch (error) {
      showError('Error updating wishlist. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [`wishlist-${bookId}`]: false }));
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<span key={i} className="star full">★</span>);
    }
    
    if (hasHalfStar) {
      stars.push(<span key="half" className="star half">★</span>);
    }
    
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<span key={`empty-${i}`} className="star empty">★</span>);
    }
    
    return stars;
  };

  const sortBooks = (books) => {
    switch(sortBy) {
      case 'title': return [...books].sort((a, b) => a.title.localeCompare(b.title));
      case 'author': return [...books].sort((a, b) => a.author.localeCompare(b.author));
      case 'price-low': return [...books].sort((a, b) => a.price - b.price);
      case 'price-high': return [...books].sort((a, b) => b.price - a.price);
      case 'rating': return [...books].sort((a, b) => b.rating - a.rating);
      case 'newest': return [...books].sort((a, b) => new Date(b.publicDate) - new Date(a.publicDate));
      default: return books;
    }
  };

  const filterBooks = (books) => {
    if (filterGenre === 'all') return books;
    return books.filter(book => book.genre === filterGenre);
  };

  const getFilteredAndSortedBooks = () => {
    let filtered = filterBooks(books);
    return sortBooks(filtered);
  };

  const getCurrentPageBooks = () => {
    const sortedBooks = getFilteredAndSortedBooks();
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedBooks.slice(startIndex, startIndex + itemsPerPage);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getDisplayTitle = () => {
    if (categoryType === 'genre') return `${value} Books`;
    if (categoryType === 'type') {
      switch (value) {
        case 'best': return 'Best Sellers';
        case 'popular1': return 'Popular Books';
        case 'recent': return 'New Releases';
        default: return value;
      }
    }
    if (categoryType === 'title') return `Search Results for Title: "${value}"`;
    if (categoryType === 'author') return `Books by Author: "${value}"`;
    if (categoryType === 'search') return `Search Results for: "${value}"`;
    if (categoryType === 'advanced') {
      const searchParams = new URLSearchParams(location.search);
      const criteria = [];
      
      ['title', 'author', 'genre', 'isbn', 'placeOfPublishing'].forEach(param => {
        const value = searchParams.get(param);
        if (value) criteria.push(`${param}: "${value}"`);
      });
      
      const minPages = searchParams.get('minPages');
      const maxPages = searchParams.get('maxPages');
      if (minPages || maxPages) {
        criteria.push(`pages: ${minPages || 'any'}-${maxPages || 'any'}`);
      }
      
      return `Advanced Search: ${criteria.join(', ')}`;
    }
    if (categoryType === 'random') return '🎲 Discover Random Books';
    return 'Book Collection';
  };

  const getTotalBooks = () => getFilteredAndSortedBooks().length;

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  if (loading) return <div className="collection-loading">📚 Loading books...</div>;
  if (error) return <div className="collection-error">❌ Error: {error}</div>;
  if (books.length === 0 && !loading) {
    return (
      <div className="collection-empty">
        <div className="empty-icon">🔍</div>
        <h3>No books found</h3>
        <p>No books match your search criteria. Try adjusting your filters.</p>
        <Link to="/advanced" className='err-btn'>
          Try Advanced Search
        </Link>
      </div>
    );
  }

  const filteredBooks = getFilteredAndSortedBooks();
  const currentBooks = getCurrentPageBooks();
  const pageNumbers = getPageNumbers();

  return (
    <div className="collection-container">
      {/* Header */}
      <div className="collection-header">
        <div className="header-content">
          <h1 className="collection-title">{getDisplayTitle()}</h1>
          <p className="collection-subtitle">
            Discover {getTotalBooks()} amazing book{getTotalBooks() !== 1 ? 's' : ''} in our collection
          </p>
        </div>
        <div className="stats-cards">
          <div className="stat-card"><div className="stat-number">{books.length}</div><div className="stat-label">Total Books</div></div>
          <div className="stat-card"><div className="stat-number">{uniqueGenres.length}</div><div className="stat-label">Genres</div></div>
          <div className="stat-card"><div className="stat-number">{Math.max(...books.map(b => b.rating), 0)}</div><div className="stat-label">Top Rating</div></div>
        </div>
      </div>

      {/* Controls */}
      <div className="collection-controls">
        <div className="controls-left">
          <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
            ⚙️ {showFilters ? 'Hide' : 'Show'} Filters
          </button>
        </div>
        <div className="controls-right">
          <select className="sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="title">Sort by Title</option>
            <option value="author">Sort by Author</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="filters-panel">
          <h3>Filter by Genre</h3>
          <div className="genre-filters">
            <label className="filter-option">
              <input type="radio" name="genre" value="all" checked={filterGenre === 'all'} onChange={(e) => setFilterGenre(e.target.value)} />
              <span>All Genres</span>
            </label>
            {uniqueGenres.map(genre => (
              <label key={genre} className="filter-option">
                <input type="radio" name="genre" value={genre} checked={filterGenre === genre} onChange={(e) => setFilterGenre(e.target.value)} />
                <span>{genre}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Books Grid */}
      <div className="books-grid">
        {currentBooks.map((book) => {
          const isBookInWishlist = wishlistStatus[book.id];
          const bookBorrowStatus = borrowStatus[book.id];
          const isBorrowLoading = actionLoading[`borrow-${book.id}`];
          const isWishlistLoading = actionLoading[`wishlist-${book.id}`];
          const hasActiveBorrow = bookBorrowStatus?.hasActiveBorrow;

          return (
            <div key={book.id} className="collection-book-card">
              <div className="book-badge">
                {book.rating >= 4.5 && <span className="badge bestseller">⭐ Bestseller</span>}
                {new Date(book.publicDate) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) && <span className="badge new">🆕 New</span>}
              </div>

              {/* CLICKABLE PART */}
              <Link to={`/book/${book.id}`} className="collection-book-link">
                <div className="collection-book-cover">
                  <img
                    src={book.coverUrl || defaultCover}
                    alt={book.title}
                    onError={(e) => { e.target.src = defaultCover; }}
                  />
                  <div className="book-overlay"><button className="quick-view-btn">Quick View</button></div>
                </div>
                <h3 className="collection-book-title">{book.title}</h3>
              </Link>

              {/* NON-CLICKABLE INFO */}
              <div className="collection-book-info">
                <p className="collection-book-author">by {book.author}</p>
                <div className="collection-book-meta">
                  <span className="meta-item">📖 {book.pages} pages</span>
                  <span className="meta-item">📅 {new Date(book.publicDate).getFullYear()}</span>
                </div>
                <div className="collection-book-rating">
                  <div className="stars">{renderStars(book.rating || 0)}</div>
                  <span className="rating-text">({book.rating?.toFixed(1) || '0.0'})</span>
                  <span className="review-count">({book.haveBought || 0} reviews)</span>
                </div>
                <p className="collection-book-genre">{book.genre}</p>
                <div className="price-section">
                  <div className="collection-book-price">${book.price?.toFixed(2) || '0.00'}</div>
                  {book.countLeft > 0 && <span className="stock-info">✅ In stock ({book.countLeft} left)</span>}
                </div>
                <div className="action-buttons">
                  <button 
                    className={`collection-borrow-btn ${book.countLeft === 0 || hasActiveBorrow ? 'disabled' : ''}`}
                    onClick={() => handleBorrow(book.id, book.title, book.countLeft)}
                    disabled={book.countLeft === 0 || hasActiveBorrow || isBorrowLoading}
                  >
                    {isBorrowLoading ? '⏳' : 
                     hasActiveBorrow ? '✅ Borrowed' : 
                     book.countLeft > 0 ? '📚 Borrow' : '📚 Out of Stock'}
                  </button>
                  
                  <button 
                    className={`wishlist-btn ${isBookInWishlist ? 'in-wishlist' : ''}`}
                    onClick={() => handleWishlist(book.id, book.title)}
                    disabled={isWishlistLoading}
                  >
                    {isWishlistLoading ? '⏳' : 
                     isBookInWishlist ? '❤️ Remove' : '❤️ Wishlist'}
                  </button>
                </div>

                {!isAuthenticated && (
                  <div className="login-prompt-small">
                    <p>💡 Log in to borrow or add to wishlist</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination-container">
          <div className="pagination-info">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredBooks.length)} of {filteredBooks.length} books
          </div>
          
          <div className="pagination-controls">
            <button 
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              ← Previous
            </button>
            
            <div className="page-numbers">
              {pageNumbers.map((page, index) => (
                page === '...' ? (
                  <span key={`ellipsis-${index}`} className="page-ellipsis">...</span>
                ) : (
                  <button
                    key={page}
                    className={`page-number ${currentPage === page ? 'active' : ''}`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                )
              ))}
            </div>
            
            <button 
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next →
            </button>
          </div>
          
          <div className="page-size-selector">
            <span>Show: </span>
            <select 
              value={itemsPerPage} 
              onChange={(e) => {
                setCurrentPage(1);
                // You might want to make itemsPerPage stateful if you want to change it
              }}
            >
              <option value={4}>4 per page</option>
              <option value={8}>8 per page</option>
              <option value={12}>12 per page</option>
            </select>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="collection-footer">
        <p>Can't find what you're looking for? <Link to="/advanced">Try our advanced search</Link></p>
      </div>
    </div>
  );
};

export default Collection;