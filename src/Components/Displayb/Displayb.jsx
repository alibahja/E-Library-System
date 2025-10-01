import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import defaultCover from "../../assets/default-book-cover.jpg";
import { useNotification } from '../../context/NotificationContext'; 
import './Displayb.css';

const Displayb = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
   const { showSuccess, showError } = useNotification(); 
  const [error, setError] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [borrowStatus, setBorrowStatus] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Check if user is logged in (simple check for now)
  const isAuthenticated = localStorage.getItem('token') !== null;
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchBookData = async () => {
      try {
        setLoading(true);
        
        // Fetch book details
        const bookResponse = await fetch(`http://localhost:5023/api/books/${id}`);
        if (!bookResponse.ok) throw new Error('Book not found');
        const bookData = await bookResponse.json();
        setBook(bookData);

        // Check if book is in wishlist (if user is logged in)
        if (isAuthenticated) {
          await checkWishlistStatus(bookData.id);
          await checkBorrowStatus(bookData.id);
        }

        // Fetch related books
        const relatedResponse = await fetch(`http://localhost:5023/api/books/author/${encodeURIComponent(bookData.author)}`);
        if (relatedResponse.ok) {
          const relatedData = await relatedResponse.json();
          setRelatedBooks(relatedData.filter(b => b.id !== bookData.id).slice(0, 4));
        }

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchBookData();
    }
  }, [id, isAuthenticated]);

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
        setIsInWishlist(data.inWishlist);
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
        setBorrowStatus(data);
      }
    } catch (error) {
      console.error('Error checking borrow status:', error);
    }
  };

  // Handle Borrow
  const handleBorrow = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`http://localhost:5023/api/borrow/${id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        showSuccess('Book borrowed successfully!');
        // Refresh book data to update counts
      } else {
        const errorData = await response.json();
        showError(`Error: ${errorData.message}`);
      }
    } catch (error) {
      showError('Error borrowing book. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Purchase
  const handleBuy = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Simple purchase confirmation
    if (window.confirm(`Purchase "${book.title}" for $${book.price?.toFixed(2)}?`)) {
      setActionLoading(true);
      try {
        const response = await fetch(`http://localhost:5023/api/purchase/${id}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            paymentMethod: 'Credit Card' // Simple for now
          })
        });

        if (response.ok) {
          const result = await response.json();
          showSuccess('Purchase completed successfully!');
          window.location.reload();
        } else {
          const errorData = await response.json();
          showError(`Error: ${errorData.message}`);
        }
      } catch (error) {
        showError('Error purchasing book. Please try again.');
      } finally {
        setActionLoading(false);
      }
    }
  };

  // Handle Wishlist
  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setActionLoading(true);
    try {
      const url = `http://localhost:5023/api/wishlist/${id}`;
      const method = isInWishlist ? 'DELETE' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setIsInWishlist(!isInWishlist);
        showSuccess(isInWishlist ? 'Removed from wishlist!' : 'Added to wishlist!');
      } else {
        const errorData = await response.json();
        showError(`Error: ${errorData.message}`);
      }
    } catch (error) {
      showError('Error updating wishlist. Please try again.');
    } finally {
      setActionLoading(false);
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

  const getDisplayType = (type) => {
    switch(type?.toLowerCase()) {
      case 'popular1': return 'Popular Books';
      case 'best': return 'Best Seller';
      case 'recent': return 'New Release';
      default: return type || 'Book';
    }
  };

  if (loading) return <div className="displayb-loading">📖 Loading book details...</div>;
  if (error) return <div className="displayb-error">❌ Error: {error}</div>;
  if (!book) return <div className="displayb-not-found">Book not found</div>;

  return (
    <div className="displayb-container">
      {/* Breadcrumb Navigation */}
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span> / </span>
        <Link to={`/collection?type=genre&value=${encodeURIComponent(book.genre)}`}>
          {book.genre}
        </Link>
        <span> / </span>
        <span className="breadcrumb-current">{book.title}</span>
      </nav>

      {/* Main Book Section */}
      <div className="book-main-section">
        {/* Book Cover */}
        <div className="book-media">
          <div className="book-cover-large">
            <img 
              src={book.coverUrl || defaultCover} 
              alt={book.title}
              onError={(e) => {
                e.target.src = defaultCover;
              }}
            />
            {book.rating >= 4.5 && <span className="badge bestseller">⭐ Bestseller</span>}
            {book.countLeft > 0 && book.countLeft <= 5 && (
              <span className="badge low-stock">⚠️ Low Stock</span>
            )}
          </div>

          {/* Availability Status */}
          <div className="availability-section">
            <div className="availability-status">
              <div className="status-indicator">
                <div className={`status-dot ${book.countLeft > 0 ? 'available' : 'unavailable'}`}></div>
                <span className="status-text">
                  {book.countLeft > 0 ? 'Available' : 'Out of Stock'}
                </span>
              </div>
              <div className="copies-available">
                {book.countLeft > 0 ? (
                  <span className="copies-count">{book.countLeft} copies available</span>
                ) : (
                  <span className="no-copies">No copies available</span>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="action-buttons-main">
            <button 
              className={`btn-borrow ${book.countLeft === 0 || borrowStatus?.hasActiveBorrow ? 'disabled' : ''}`}
              onClick={handleBorrow}
              disabled={book.countLeft === 0 || borrowStatus?.hasActiveBorrow || actionLoading}
            >
              {actionLoading ? '⏳ Processing...' : 
               borrowStatus?.hasActiveBorrow ? '✅ Already Borrowed' : 
               book.countLeft > 0 ? '📚 Borrow Now' : '📚 Out of Stock'}
            </button>
            
            <button 
              className="btn-buy" 
              onClick={handleBuy}
              disabled={actionLoading}
            >
              {actionLoading ? '⏳ Processing...' : `💰 Purchase - $${book.price?.toFixed(2)}`}
            </button>
            
            <button 
              className={`btn-wishlist ${isInWishlist ? 'in-wishlist' : ''}`}
              onClick={handleWishlist}
              disabled={actionLoading}
            >
              {actionLoading ? '⏳ Processing...' : 
               isInWishlist ? '❤️ Remove from Wishlist' : '❤️ Add to Wishlist'}
            </button>

            {!isAuthenticated && (
              <div className="login-prompt">
                <p>💡 Please log in to borrow, purchase, or add to wishlist</p>
                <button 
                  className="btn-login-prompt"
                  onClick={() => navigate('/login')}
                >
                  🔐 Login Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Book Information */}
        <div className="book-info-main">
          <div className="book-header">
            <h1 className="book-title-main">{book.title}</h1>
            <p className="book-author-main">
              by <Link to={`/collection?type=author&value=${encodeURIComponent(book.author)}`}>
                {book.author}
              </Link>
            </p>
            
            {/* Book Type Badge */}
            <div className="book-type-badge">
              {getDisplayType(book.type)}
            </div>
          </div>

          {/* Rating and Stats */}
          <div className="book-stats">
            <div className="rating-section">
              <div className="stars-large">
                {renderStars(book.rating || 0)}
              </div>
              <span className="rating-text">({book.rating?.toFixed(1) || '0.0'})</span>
              <span className="review-count">• {book.haveBought || 0} reviews</span>
            </div>
            
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-icon">📄</span>
                <div className="stat-content">
                  <span className="stat-label">Pages</span>
                  <span className="stat-value">{book.pages}</span>
                </div>
              </div>
              <div className="stat-item">
                <span className="stat-icon">🌐</span>
                <div className="stat-content">
                  <span className="stat-label">Language</span>
                  <span className="stat-value">{book.language}</span>
                </div>
              </div>
              <div className="stat-item">
                <span className="stat-icon">📅</span>
                <div className="stat-content">
                  <span className="stat-label">Published</span>
                  <span className="stat-value">{new Date(book.publicDate).getFullYear()}</span>
                </div>
              </div>
              <div className="stat-item">
                <span className="stat-icon">📚</span>
                <div className="stat-content">
                  <span className="stat-label">Genre</span>
                  <span className="stat-value">{book.genre}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="tabs-navigation">
            <button 
              className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              📖 Overview
            </button>
            <button 
              className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}
              onClick={() => setActiveTab('details')}
            >
              📋 Details
            </button>
            <button 
              className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              ⭐ Reviews
            </button>
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {activeTab === 'overview' && (
              <div className="tab-panel">
                <h3>About this book</h3>
                <p className="book-description">{book.description}</p>
                
                <div className="key-details">
                  <h4>📋 Key Information</h4>
                  <div className="details-grid">
                    <div className="detail-item">
                      <span className="detail-label">Publisher:</span>
                      <span className="detail-value">{book.placeOfPublishing || 'Unknown'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">ISBN:</span>
                      <span className="detail-value">{book.ISBN}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Book Type:</span>
                      <span className="detail-value">{getDisplayType(book.type)}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Available Copies:</span>
                      <span className="detail-value">{book.countLeft}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'details' && (
              <div className="tab-panel">
                <h3>📋 Complete Details</h3>
                <div className="details-table">
                  <div className="detail-row">
                    <span className="detail-label">Title:</span>
                    <span className="detail-value">{book.title}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Author:</span>
                    <span className="detail-value">{book.author}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Genre:</span>
                    <span className="detail-value">{book.genre}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">ISBN:</span>
                    <span className="detail-value">{book.ISBN}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Pages:</span>
                    <span className="detail-value">{book.pages}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Language:</span>
                    <span className="detail-value">{book.language}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Publication Date:</span>
                    <span className="detail-value">{new Date(book.publicDate).toLocaleDateString()}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Publisher:</span>
                    <span className="detail-value">{book.placeOfPublishing || 'Unknown'}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="tab-panel">
                <h3>⭐ Reader Reviews</h3>
                <div className="reviews-summary">
                  <div className="average-rating">
                    <span className="rating-large">{book.rating?.toFixed(1)}</span>
                    <div className="stars">{renderStars(book.rating || 0)}</div>
                    <span className="total-reviews">{book.haveBought || 0} reviews</span>
                  </div>
                </div>
                <p className="no-reviews-message">
                  {book.haveBought > 0 ? 
                    'Reviews will be displayed here once available.' : 
                    'No reviews yet. Be the first to review this book!'
                  }
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Library Statistics */}
      <div className="library-stats-section">
        <h3>📊 Library Statistics</h3>
        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-icon">📖</div>
            <div className="stat-content">
              <div className="stat-number">{book.haveBorrowed || 0}</div>
              <div className="stat-label">Times Borrowed</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <div className="stat-number">{book.haveBought || 0}</div>
              <div className="stat-label">Copies Sold</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <div className="stat-number">{book.countLeft}</div>
              <div className="stat-label">Available Now</div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Books Section */}
      {relatedBooks.length > 0 && (
        <div className="related-books-section">
          <div className="section-header">
            <h2>📚 More by {book.author}</h2>
            <Link to={`/collection?type=author&value=${encodeURIComponent(book.author)}`} className="view-all-link">
              View all →
            </Link>
          </div>
          <div className="related-books-grid">
            {relatedBooks.map(relatedBook => (
              <div key={relatedBook.id} className="related-book-card">
                <Link to={`/book/${relatedBook.id}`} className="related-book-link">
                  <div className="related-book-cover">
                    <img 
                      src={relatedBook.coverUrl || defaultCover} 
                      alt={relatedBook.title}
                    />
                  </div>
                  <div className="related-book-info">
                    <h4 className="related-book-title">{relatedBook.title}</h4>
                    <p className="related-book-author">{relatedBook.author}</p>
                    <div className="related-book-rating">
                      {renderStars(relatedBook.rating || 0)}
                    </div>
                    <div className="related-book-price">${relatedBook.price?.toFixed(2)}</div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Displayb;