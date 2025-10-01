import React, { useState } from 'react';
import { useNavigate ,Link} from 'react-router-dom';
import './AdvancedSearch.css';

const AdvancedSearch = () => {
  const navigate = useNavigate();
  const [searchCriteria, setSearchCriteria] = useState({
    title: '',
    author: '',
    genre: '',
    isbn: '',
    placeOfPublishing: '',
    minPages: '',
    maxPages: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSearchCriteria(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Build search parameters
      const params = new URLSearchParams();
      
      // Add non-empty search criteria
      Object.entries(searchCriteria).forEach(([key, value]) => {
        if (value && value.trim() !== '') {
          params.append(key, value.trim());
        }
      });

      // If no criteria provided, show error
      if (params.toString() === '') {
        setError('Please enter at least one search criteria');
        setLoading(false);
        return;
      }

      // Navigate to collection page with advanced search parameters
      navigate(`/collection?type=advanced&${params.toString()}`);

    } catch (err) {
      setError('An error occurred while searching');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSearchCriteria({
      title: '',
      author: '',
      genre: '',
      isbn: '',
      placeOfPublishing: '',
      minPages: '',
      maxPages: ''
    });
    setError('');
  };

  const isFormEmpty = Object.values(searchCriteria).every(value => value === '');

  return (
    <div className="advanced-search-container">
      <div className="advanced-search-header">
        <h1>Advanced Book Search</h1>
        <p>Refine your search using specific criteria to find exactly what you're looking for</p>
        <Link to="/"><button className='btn dark-btn'>Home</button></Link>
      </div>

      <form onSubmit={handleSearch} className="advanced-search-form">
        <div className="search-grid">
          {/* Title Search */}
          <div className="form-group">
            <label htmlFor="title">Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={searchCriteria.title}
              onChange={handleInputChange}
              placeholder="Enter book title..."
              className="search-input"
            />
          </div>

          {/* Author Search */}
          <div className="form-group">
            <label htmlFor="author">Author</label>
            <input
              type="text"
              id="author"
              name="author"
              value={searchCriteria.author}
              onChange={handleInputChange}
              placeholder="Enter author name..."
              className="search-input"
            />
          </div>

          {/* Genre Search */}
          <div className="form-group">
            <label htmlFor="genre">Genre</label>
            <select
              id="genre"
              name="genre"
              value={searchCriteria.genre}
              onChange={handleInputChange}
              className="search-select"
            >
              <option value="">Select a genre...</option>
              <option value="Fiction">Fiction</option>
              <option value="Non-Fiction">Non-Fiction</option>
              <option value="Science Fiction">Science Fiction</option>
              <option value="Fantasy">Fantasy</option>
              <option value="Mystery">Mystery</option>
              <option value="Thriller">Thriller</option>
              <option value="Romance">Romance</option>
              <option value="Horror">Horror</option>
              <option value="Biography">Biography</option>
              <option value="History">History</option>
              <option value="Science">Science</option>
              <option value="Technology">Technology</option>
              <option value="Business">Business</option>
              <option value="Self-Help">Self-Help</option>
              <option value="Travel">Travel</option>
              <option value="Cooking">Cooking</option>
              <option value="Art">Art</option>
              <option value="Music">Music</option>
              <option value="Sports">Sports</option>
            </select>
          </div>

          {/* ISBN Search */}
          <div className="form-group">
            <label htmlFor="isbn">ISBN</label>
            <input
              type="text"
              id="isbn"
              name="isbn"
              value={searchCriteria.isbn}
              onChange={handleInputChange}
              placeholder="Enter ISBN number..."
              className="search-input"
            />
          </div>

          {/* Place of Publishing */}
          <div className="form-group">
            <label htmlFor="placeOfPublishing">Place of Publishing</label>
            <input
              type="text"
              id="placeOfPublishing"
              name="placeOfPublishing"
              value={searchCriteria.placeOfPublishing}
              onChange={handleInputChange}
              placeholder="Enter city or country..."
              className="search-input"
            />
          </div>

          {/* Pages Range */}
          <div className="form-group full-width">
            <label>Number of Pages</label>
            <div className="range-inputs">
              <div className="range-group">
                <input
                  type="number"
                  name="minPages"
                  value={searchCriteria.minPages}
                  onChange={handleInputChange}
                  placeholder="Min pages"
                  className="range-input"
                  min="1"
                />
                <span className="range-separator">to</span>
                <input
                  type="number"
                  name="maxPages"
                  value={searchCriteria.maxPages}
                  onChange={handleInputChange}
                  placeholder="Max pages"
                  className="range-input"
                  min="1"
                />
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            onClick={handleReset}
            className="btn-secondary"
            disabled={isFormEmpty}
          >
            🔄 Reset
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading || isFormEmpty}
          >
            {loading ? '🔍 Searching...' : '🔍 Search Books'}
          </button>
        </div>
      </form>

      <div className="search-tips">
        <h3>💡 Search Tips:</h3>
        <ul>
          <li>You can search using one or multiple criteria</li>
          <li>Leave fields empty to ignore them in your search</li>
          <li>Use partial matches for title and author searches</li>
          <li>ISBN searches require exact matches</li>
        </ul>
      </div>
    </div>
  );
};

export default AdvancedSearch;
