import React from 'react'
import { Link } from 'react-router-dom';
import './Title.css'

const Title = ({ subtitle, coll }) => {
  // If coll prop is provided, make it a link to collection
  if (coll) {
    return (
      <div className='title'>
        <h2><Link to={`/collection?type=type&value=${coll}`}>{subtitle}</Link></h2>
      </div>
    )
  }
  
  // If no coll prop, just render as regular title
  return (
    <div className='title'>
      <h2>{subtitle}</h2>
    </div>
  )
}

export default Title
