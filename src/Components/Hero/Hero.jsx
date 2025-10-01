import React from 'react'
import { useNavigate } from 'react-router-dom';
import './Hero.css'

const Hero = () => {
  const navigate = useNavigate();

  const handleExploreClick = () => {
    // Navigate to collection with random books
    navigate('/collection?type=random&value=explore');
  };

  return (
    <div className='hero container'>
      <div className='hero-text'>
        <h1>Unlock your potential, one page at a time</h1> 
        <p>
            Discover a world of knowledge at your fingertips. Our Library offers an extensive collections of books 
            with different subjects. Whether you're seeking academic resources, fictional escapes, or means of self-help,
             we provide access to information and inspiration for all ages.
        </p>
        <button className='btn' onClick={handleExploreClick}>Explore our collection</button>
      </div>
    </div>
  )
}

export default Hero;
