import React, { useContext, useEffect, useState } from 'react'
import './Navbar.css'
import logo from "../../assets/logo.png"
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useNotification } from '../../context/NotificationContext';

const Navbar = () => {
  const [sticky, setSticky] = useState(false);
  const [searchBy, setSearchBy] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { showSuccess, showError } = useNotification();
  const isAuthenticated = localStorage.getItem('token') !== null;
  
    const handleExploreClick = () => {
      // Navigate to collection with random books
      navigate('/collection?type=random&value=explore');
    };

    const handleLogout = () => {
    showSuccess('Logout Successful !');
    // clear authentication
    localStorage.removeItem('token');
    window.location.href = '/';
    // navigate home
    
  };
  

  useEffect(() => {
    window.addEventListener('scroll', () => {
      window.scrollY > 50 ? setSticky(true) : setSticky(false);
    });
  }, []);

  const handleSearchChange = (e) => {
    setSearchBy(e.target.value);
  }

  const handleSearchInputChange = (e) => {
    setSearchQuery(e.target.value);
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) return;

    let searchType = '';
    let searchValue = encodeURIComponent(searchQuery.trim());

    switch(searchBy) {
      case 'Title':
        searchType = 'title';
        break;
      case 'Author':
        searchType = 'author';
        break;
      case 'Genre':
        searchType = 'genre';
        break;
      case 'All':
      default:
        searchType = 'search';
        break;
    }

    // Navigate to collection page with search parameters
    navigate(`/collection?type=${searchType}&value=${searchValue}`);
    
    // Clear search input
    setSearchQuery("");
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearchSubmit(e);
    }
  }
  const handleRandomBook = async () => {
    try {
      setSidebarOpen(false); // Close sidebar when navigating
      
      const response = await fetch('http://localhost:5023/api/books/random');
      
      if (response.ok) {
        const randomBook = await response.json();
        // Navigate to the random book's page
        navigate(`/book/${randomBook.id}`);
      } else {
        // If API fails, redirect to a fallback book or show error
        console.error('Failed to fetch random book');
        // Optionally navigate to a specific book or show error message
        navigate('/book/1'); // Fallback to book ID 1
      }
    } catch (error) {
      console.error('Error fetching random book:', error);
      navigate('/book/1'); // Fallback to book ID 1
    }
  }

  const isInLogin = location.pathname === '/login';
  const isInReg = location.pathname === '/register';
  
  return (
    <>
      <nav className={`container ${sticky || isInLogin || isInReg ? 'dark-nav': ''} `} >
       <Link to="/"> <img src={logo} alt="" className='logo' /></Link>
        <ul>
          <li><Link to ="/profile" >Profile</Link></li>
          <li className='search-container'>
            <form onSubmit={handleSearchSubmit} className="search-form">
              <select className='search-dropdown' value={searchBy} onChange={handleSearchChange}>
                <option value='All'>All</option>
                <option value='Title'>Title</option>
                <option value='Author'>Author</option>
                <option value='Genre'>Genre</option>
              </select>

              <input 
                type="text" 
                placeholder={`Search by ${searchBy}`} 
                className='search'
                value={searchQuery}
                onChange={handleSearchInputChange}
                onKeyPress={handleKeyPress}
              />
              <button type="submit" className='search-button'>
                &#128269;
              </button>
            </form>
          </li>

           {!isAuthenticated ? (
            <>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Sign up</Link></li>
            </>
          ) : (
            <li>
              <button onClick={handleLogout} className="btn">
                Logout
              </button>
            </li>
          )}
          <li onClick={() => setSidebarOpen(true)} className='nav-links'>All</li>
        </ul>
      </nav>
      
      {/* SIDEBAR */}
      <div className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <button className="close-btn" onClick={() => setSidebarOpen(false)}>
          &times;
        </button>
        <div className='sidebar-section'>
          <h3>LibCore Library</h3>
          <Link to="/login">
            <button className='btn movebtn' >Login</button>
          </Link>
          <Link to="/register">
            <button className='btn dark-btn movebtn' >Sign up</button>
          </Link>
        </div>
        
        <div className="sidebar-section">
          <h3>Browse</h3>
          <ul>
            <li><Link to={`/collection?type=type&value=best`}>Best Sellers</Link></li>
            <li><Link to={`/collection?type=type&value=recent`}>New Releases</Link></li>
            <li><Link to={`/collection?type=type&value=popular1`}>Popular Books</Link></li>
            <li><Link to={`/collection?type=genre&value=academic`}>Academics</Link></li>
            <li><Link to={`/collection?type=genre&value=history`}>History</Link></li>
            <li><Link to={`/collection?type=genre&value=romance`}>Romance</Link></li>
            <li onClick={handleRandomBook} style={{cursor: 'pointer', color: '#007bff'}}>
              Random Book
            </li>
            <li><Link to="advanced">Advanced Search</Link></li>
          </ul>
        </div>

        <div className="sidebar-section">
          <h3>Contribute</h3>
          <ul>
            <li onClick={handleExploreClick}>Borrow a Book</li>
            <li onClick={handleExploreClick}>Buy a book</li>
            <li><Link to="/profile">View your profile</Link></li>
          </ul>
        </div>
      </div>

      {/* Overlay */}
      {sidebarOpen && <div className="overlay" onClick={() => setSidebarOpen(false)} />}
    </>
  )
}

export default Navbar;