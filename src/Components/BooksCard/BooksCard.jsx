import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './BooksCard.css';
import nextIcon from '../../assets/next_icon.png';
import backIcon from '../../assets/back_icon.png';
import defaultCover from '../../assets/default-book-cover.jpg';

const BooksCard = ({ category }) => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const sliderRef = useRef();

  // Fetch books
  const getEndpoint = () => {
    switch (category) {
      case 'best': return '/api/books/best';
      case 'popular1': return '/api/books/popular1';
      case 'recent': return '/api/books/recent';
      default: return '/api/books';
    }
  };

  useEffect(() => {
    const fetchBooks = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`http://localhost:5023${getEndpoint()}`);
        if (!response.ok) throw new Error('Failed to fetch books');
        const data = await response.json();
        setBooks(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchBooks();
  }, [category]);

  // Slider logic
  const slidesToShow = () => {
    const width = window.innerWidth;
    if (width < 480) return 1;
    if (width < 768) return 2;
    if (width < 1024) return 3;
    return 4;
  };

  const maxSlide = Math.max(0, Math.ceil(books.length / slidesToShow()) - 1);

  const slideNext = () => setCurrentSlide(prev => Math.min(prev + 1, maxSlide));
  const slidePrev = () => setCurrentSlide(prev => Math.max(prev - 1, 0));

  useEffect(() => {
    if (sliderRef.current) {
      const slideWidth = 100 / slidesToShow();
      sliderRef.current.style.transform = `translateX(-${currentSlide * slideWidth}%)`;
    }
  }, [currentSlide, books.length]);

  if (loading) return <div className="loading">Loading books...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!books.length) return <div className="no-books">No books found.</div>;

  return (
    <div className="bcard-section">
      {currentSlide > 0 && (
        <button className="slider-btn back-btn" onClick={slidePrev}>
          <img src={backIcon} alt="Back" />
        </button>
      )}
      {currentSlide < maxSlide && (
        <button className="slider-btn next-btn" onClick={slideNext}>
          <img src={nextIcon} alt="Next" />
        </button>
      )}

      <div className="slider-container">
        <ul className="slider" ref={sliderRef}>
          {books.map(book => (
            <li key={book.id}>
              <Link to={`/book/${book.id}`}>
                <div className="book-card">
                  <div className="book-cover">
                    <img
                      src={book.coverUrl || defaultCover}
                      alt={book.title}
                      onError={e => e.target.src = defaultCover}
                    />
                  </div>
                  <div className="book-info">
                    <h3 className="book-title">{book.title}</h3>
                    <p className="book-author">by {book.author}</p>
                    <div className="book-rating">
                      {Array.from({ length: 5 }, (_, i) => (
                        <span
                          key={i}
                          className={`star ${i < Math.floor(book.rating || 0) ? 'full' : 'empty'}`}
                        >★</span>
                      ))}
                      <span className="rating-text">({(book.rating || 0).toFixed(1)})</span>
                    </div>
                    <div className="book-price">${(book.price || 0).toFixed(2)}</div>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default BooksCard;







