import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext'; 
import defaultCover from "../../assets/default-book-cover.jpg";
import './Profile.css';

const Profile = () => {
  const { user, token, logout, isAuthenticated, authLoading } = useAuth();
  const navigate = useNavigate();
  const { showSuccess, showError } = useNotification(); 
  const [activeTab, setActiveTab] = useState('borrowed');
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [purchasedBooks, setPurchasedBooks] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalBorrowed: 0, totalPurchased: 0, wishlistCount: 0, overdueBooks: 0 });
  const [userProfile, setUserProfile] = useState(null); // Moved inside component

  // FIXED: Proper useEffect with authentication check
  useEffect(() => {
    if (authLoading) {
      return; // Wait for auth to load
    }
    
    if (!isAuthenticated || !token) {
      showError('Please login to view your profile');
      navigate('/login', { replace: true });
      return;
    }
    fetchUserData();
  }, [token, isAuthenticated, authLoading, navigate, showError]); 

  const fetchUserData = async () => {
    try {
      setLoading(true);
      console.log('🔐 Fetching with token:', token ? `Token exists (${token.substring(0, 20)}...)` : 'No token');
      
      if (!token) {
        showError('Authentication token missing');
        return;
      }

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // First, fetch user profile to get createdAt
      const profileResponse = await fetch('http://localhost:5023/api/users/profile', { headers });
      
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        console.log('👤 User profile data:', profileData);
        setUserProfile(profileData);
      } else {
        console.warn('Failed to fetch user profile:', profileResponse.status);
        // Continue with other requests even if profile fails
      }

      // Then fetch all other data in parallel
      const [borrowedResponse, purchasedResponse, wishlistResponse] = await Promise.all([
        fetch('http://localhost:5023/api/borrow/my-books', { headers }),
        fetch('http://localhost:5023/api/purchase/my-purchases', { headers }),
        fetch('http://localhost:5023/api/wishlist', { headers })
      ]);

      console.log('📊 Response statuses:', {
        borrowed: borrowedResponse.status,
        purchased: purchasedResponse.status,
        wishlist: wishlistResponse.status
      });

      if (!borrowedResponse.ok) {
        throw new Error(`Borrowed books: ${borrowedResponse.status} ${borrowedResponse.statusText}`);
      }
      if (!purchasedResponse.ok) {
        console.warn('Purchased books failed:', purchasedResponse.status);
      }
      if (!wishlistResponse.ok) {
        console.warn('Wishlist failed:', wishlistResponse.status);
      }

      const borrowedData = await borrowedResponse.json();
      const purchasedData = purchasedResponse.ok ? await purchasedResponse.json() : [];
      const wishlistData = wishlistResponse.ok ? await wishlistResponse.json() : [];

      console.log('📦 Data loaded:', {
        borrowedCount: borrowedData.length,
        purchasedCount: purchasedData.length,
        wishlistCount: wishlistData.length
      });

      setBorrowedBooks(borrowedData);
      setPurchasedBooks(purchasedData);
      setWishlist(wishlistData);

      const overdueCount = borrowedData.filter(book => book.isOverdue).length;
      setStats({ 
        totalBorrowed: borrowedData.length, 
        totalPurchased: purchasedData.length, 
        wishlistCount: wishlistData.length, 
        overdueBooks: overdueCount 
      });

    } catch (error) {
      console.error('💥 Error fetching user data:', error);
      if (error.message.includes('401')) {
        showError('Session expired. Please login again.');
        logout();
        navigate('/login');
      } else {
        showError('Failed to load profile data: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBook = async (borrowId) => {
    try {
      const response = await fetch(`http://localhost:5023/api/borrow/return/${borrowId}`, { 
        method: 'POST', 
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        } 
      });
      if (response.ok) {
        showSuccess('Book returned successfully!');
        fetchUserData();
      } else {
        const error = await response.json();
        showError(`Error: ${error.message}`);
      }
    } catch {
      showError('Error returning book. Please try again.');
    }
  };

  const handleRemoveFromWishlist = async (bookId) => {
    try {
      const response = await fetch(`http://localhost:5023/api/wishlist/${bookId}`, { 
        method: 'DELETE', 
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'Content-Type': 'application/json' 
        } 
      });
      if (response.ok) {
        setWishlist(prev => prev.filter(book => (book.BookId || book.id || book.bookId) !== bookId));
        showSuccess('Removed from wishlist!');
        fetchUserData();
      } else {
        const errorData = await response.text();
        console.error('Delete error response:', errorData);
        showError('Error: Failed to remove from wishlist');
      }
    } catch (error) {
      console.error('Remove error:', error);
      showError('Error removing from wishlist. Please try again.');
    }
  };

  const handleLogout = () => { 
    logout();
    showSuccess('Logged out successfully!'); 
    navigate('/'); 
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating || 0);
    for (let i = 0; i < fullStars; i++) stars.push(<span key={i} className="star full">★</span>);
    for (let i = fullStars; i < 5; i++) stars.push(<span key={i} className="star empty">★</span>);
    return stars;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    try {
      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) return 'N/A';
      return dateObj.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'N/A';
    }
  };

  const getDaysUntilDue = (dueDate) => Math.ceil((new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24));

  // Debug: Log user data to see what's available
  useEffect(() => {
    console.log('🔍 Debug - User object:', user);
    console.log('🔍 Debug - UserProfile:', userProfile);
    console.log('🔍 Debug - CreatedAt values:', {
      userCreatedAt: user?.createdAt,
      userProfileCreatedAt: userProfile?.createdAt,
      formatted: userProfile?.createdAt ? formatDate(userProfile.createdAt) : 'N/A'
    });
  }, [user, userProfile]);

  if (authLoading) {
    return <div className="profile-loading"><div className="loading-spinner"></div><p>Checking authentication...</p></div>;
  }

  if (loading) return <div className="profile-loading"><div className="loading-spinner"></div><p>Loading your profile...</p></div>;

  // Helper function to get member since date
  const getMemberSinceDate = () => {
    // Try userProfile first, then fall back to user object, then default
    const date = userProfile?.createdAt || user?.createdAt;
    return formatDate(date) || '2024';
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div className="profile-info">
          <div className="profile-avatar">{user?.email?.charAt(0).toUpperCase() || 'U'}</div>
          <div className="profile-details">
            <h2>{user?.email || 'user@example.com'}</h2>
            <p>Member since {getMemberSinceDate()}</p>
          </div>
        </div>
        <div className="profile-actions">
          <Link to="/"><button className="btn-edit-profile">Home</button></Link>
          <button className="btn-logout" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon">📚</div><div><div>{stats.totalBorrowed}</div><div>Books Borrowed</div></div></div>
        <div className="stat-card"><div className="stat-icon">💰</div><div><div>{stats.totalPurchased}</div><div>Books Purchased</div></div></div>
        <div className="stat-card"><div className="stat-icon">❤️</div><div><div>{stats.wishlistCount}</div><div>Wishlist Items</div></div></div>
        <div className="stat-card"><div className="stat-icon">⏰</div><div><div>{stats.overdueBooks}</div><div>Overdue Books</div></div></div>
      </div>

      <div className="profile-tabs">
        <button className={`tab ${activeTab === 'borrowed' ? 'active' : ''}`} onClick={() => setActiveTab('borrowed')}>📚 Borrowed ({borrowedBooks.length})</button>
        <button className={`tab ${activeTab === 'purchased' ? 'active' : ''}`} onClick={() => setActiveTab('purchased')}>💰 Purchased ({purchasedBooks.length})</button>
        <button className={`tab ${activeTab === 'wishlist' ? 'active' : ''}`} onClick={() => setActiveTab('wishlist')}>❤️ Wishlist ({wishlist.length})</button>
        <button className={`tab ${activeTab === 'activity' ? 'active' : ''}`} onClick={() => setActiveTab('activity')}>📊 Activity</button>
      </div>

      <div className="tab-content">
        {activeTab === 'borrowed' && (
          <div className="tab-panel">
            <h2>Your Borrowed Books</h2>
            {borrowedBooks.length === 0 ? (
              <div className="empty-state">
                <div>📚</div>
                <h3>No books borrowed yet</h3>
                <Link to="/collection?type=random&value=explore" className="btn-explore">Explore Books</Link>
              </div>
            ) : (
              <div className="books-grid">
                {borrowedBooks.map(borrow => (
                  <div key={borrow.id} className="book-card">
                    <div className="book-image-container">
                      <Link to={`/book/${borrow.bookId}`}>
                        <img 
                          src={borrow.bookCoverUrl || defaultCover} 
                          alt={borrow.bookTitle} 
                          className="book-cover"
                          onError={(e) => { 
                            e.target.src = defaultCover;
                            e.target.classList.add('default-cover');
                          }}
                        />
                        {borrow.isOverdue && <span className="badge overdue">Overdue</span>}
                        {borrow.status === 'Active' && !borrow.isOverdue && <span className="badge active">Active</span>}
                      </Link>
                    </div>
                    <div className="book-info">
                      <h3>
                        <Link to={`/book/${borrow.bookId}`}>
                          {borrow.bookTitle}
                        </Link>
                      </h3>
                      
                      <p className="book-author">
                        by {borrow.bookAuthor || 'Unknown Author'}
                      </p>
                     
                      <div className="borrow-details">
                        <div className="detail-row">
                          <span className="label">Borrowed:</span>
                          <span className="value">{formatDate(borrow.borrowDate)}</span>
                        </div>
                        <div className="detail-row">
                          <span className="label">Due:</span>
                          <span className="value">{formatDate(borrow.dueDate)}</span>
                        </div>
                        {!borrow.isOverdue && borrow.dueDate && (
                          <div className="detail-row">
                            <span className="label">Days left:</span>
                            <span className="value">{getDaysUntilDue(borrow.dueDate)} days</span>
                          </div>
                        )}
                        {borrow.returnDate && (
                          <div className="detail-row">
                            <span className="label">Returned:</span>
                            <span className="value">{formatDate(borrow.returnDate)}</span>
                          </div>
                        )}
                      </div>

                      {borrow.status === 'Active' && (
                        <button 
                          className="return-button"
                          onClick={() => handleReturnBook(borrow.id)}
                        >
                          📖 Return Book
                        </button>
                      )}
                      
                      {borrow.status === 'Returned' && (
                        <span className="returned-badge">✅ Returned</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'purchased' && (
          <div className="tab-panel">
            <h2>Your Purchased Books</h2>
            {purchasedBooks.length === 0 ? (
              <div className="empty-state"><div>💰</div><h3>No purchases yet</h3><Link to="/collection?type=random&value=explore" className="btn-explore">Discover Books</Link></div>
            ) : (
              <div className="books-grid">
                {purchasedBooks.map(p => (
                  <div key={p.id} className="book-card">
                    <Link to={`/book/${p.bookId}`}><img src={p.bookCoverUrl || defaultCover} alt={p.bookTitle} onError={(e) => { e.target.src = defaultCover; }}/><span className="badge purchased">Owned</span></Link>
                    <div><h3><Link to={`/book/${p.bookId}`}>{p.bookTitle}</Link></h3><div>Purchased: {formatDate(p.purchaseDate)}</div><div>Price: ${p.price?.toFixed(2) || '0.00'}</div><div>Payment: {p.paymentMethod}</div><Link to={`/book/${p.bookId}`} className="btn-read">📖 Read Now</Link></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'wishlist' && (
          <div className="tab-panel">
            <h2>Your Wishlist</h2>
            {wishlist.length === 0 ? (
              <div className="empty-state"><div>❤️</div><h3>Wishlist empty</h3><Link to="/collection?type=random&value=explore" className="btn-explore">Browse Books</Link></div>
            ) : (
              <div className="books-grid">
                {wishlist.map((book, i) => {
                  const id = book.BookId || book.id || book.bookId;
                  const title = book.BookTitle || book.title || book.bookTitle || 'Unknown';
                  const author = book.BookAuthor || book.author || book.bookAuthor || 'Unknown';
                  const cover = book.BookCoverUrl || book.coverUrl || book.bookCoverUrl || defaultCover;
                  const rating = book.rating || book.averageRating || 0;
                  const price = book.Price || book.price || 0;
                  
                  return (
                    <div key={id || i} className="book-card">
                      <div className="book-image-container">
                        <Link to={`/book/${id}`}>
                          <img 
                            src={cover} 
                            alt={title} 
                            className="book-cover"
                            onError={(e) => { 
                              e.target.src = defaultCover;
                              e.target.classList.add('default-cover');
                            }}
                          />
                        </Link>
                      </div>
                      <div className="book-info">
                        <h3>
                          <Link to={`/book/${id}`}>{title}</Link>
                        </h3>
                        <p className="book-author">by {author}</p>
                        
                        <div className="book-rating">
                          <div className="stars">
                            {renderStars(rating)}
                          </div>
                          <span className="rating-text">({(rating || 0).toFixed(1)})</span>
                        </div>
                        
                        <div className="book-price">${price.toFixed(2)}</div>
                        
                        <button 
                          className="btn-remove"
                          onClick={() => handleRemoveFromWishlist(id)}
                        >
                          ❌ Remove from Wishlist
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="tab-panel" data-tab="activity">
            <h2>📊 Reading Activity & Analytics</h2>
            
            <div className="activity-tab-content">
              {/* Quick Stats */}
              <div className="activity-stats-grid">
                <div className="activity-stat-card">
                  <div className="activity-stat-icon">📖</div>
                  <div className="activity-stat-number">{stats.totalBorrowed + stats.totalPurchased}</div>
                  <div className="activity-stat-label">Total Books Read</div>
                </div>
                
                <div className="activity-stat-card">
                  <div className="activity-stat-icon">🔥</div>
                  <div className="activity-stat-number">{borrowedBooks.filter(b => b.status === 'Active').length}</div>
                  <div className="activity-stat-label">Currently Reading</div>
                </div>
                
                <div className="activity-stat-card">
                  <div className="activity-stat-icon">⭐</div>
                  <div className="activity-stat-number">
                    {wishlist.length > 0 ? Math.max(...wishlist.map(b => b.rating || 0)) : 0}
                  </div>
                  <div className="activity-stat-label">Highest Rated</div>
                </div>
                
                <div className="activity-stat-card">
                  <div className="activity-stat-icon">🎯</div>
                  <div className="activity-stat-number">0</div>
                  <div className="activity-stat-label">Reading Streak</div>
                </div>
              </div>

              {/* Detailed Activity */}
              <div className="activity-details">
                <div className="activity-section">
                  <h3>📈 Reading Progress</h3>
                  <div className="activity-items">
                    <div className="activity-item">
                      <span className="activity-item-label">Books Completed This Month</span>
                      <span className="activity-item-value">0</span>
                    </div>
                    <div className="activity-item">
                      <span className="activity-item-label">Pages Read Total</span>
                      <span className="activity-item-value">
                        {borrowedBooks.reduce((sum, b) => sum + (b.pages || 0), 0) + 
                         purchasedBooks.reduce((sum, p) => sum + (p.pages || 0), 0)}
                      </span>
                    </div>
                    <div className="activity-item">
                      <span className="activity-item-label">Average Reading Time</span>
                      <span className="activity-item-value">Coming soon</span>
                    </div>
                  </div>
                  
                  <div className="progress-section">
                    <div className="progress-item">
                      <div className="progress-header">
                        <span className="progress-label">Monthly Reading Goal</span>
                        <span className="progress-value">0%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: '0%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="activity-section goals-section">
                  <h3>🎯 Reading Goals</h3>
                  <div className="goal-item">
                    <div className="goal-header">
                      <span className="goal-title">Read 10 Books This Year</span>
                      <span className="goal-status pending">Pending</span>
                    </div>
                    <div className="goal-progress">
                      <div className="progress-header">
                        <span className="progress-label">Progress</span>
                        <span className="progress-value">0/10</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: '0%' }}></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="chart-placeholder">
                    <div className="chart-placeholder-icon">📊</div>
                    <p>Reading analytics and charts coming soon!</p>
                    <p>Track your reading habits, set goals, and see your progress over time.</p>
                  </div>
                </div>

                <div className="activity-section">
                  <h3>🏆 Achievements</h3>
                  <div className="activity-empty-state">
                    <div className="activity-empty-icon">🏆</div>
                    <h4>No achievements yet</h4>
                    <p>Start reading to unlock achievements and badges!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;



