import React from 'react'
import { Link } from 'react-router-dom'; 
import './Topcateg.css'
const topcateg = () => {
  return (
    <div className='categ-container'>
      <div className="categ-column">
           <ul className='categ-list'>
                   <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=history`}>History Books</Link>
                    </li>

                    <li className='categ-item'>
                      <Link to={`/collection?type=genre&value=sci-fan`}>Science Fiction & Fantasy</Link>
                   </li>

                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=self_help`}>Self-help</Link>
                    </li>

                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=mystery`}>Mystery, Thriller & Suspense</Link>
                    </li>
                      
                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=romance`}>Romance</Link>
                    </li>
            </ul>
      </div>
      <div className="categ-column">
             <ul className='categ-list'>
                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=children`}>Children's Books</Link>
                    </li>

                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=academic`}> Academic TextBooks</Link>
                    </li>

                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=business`}>Business & Money</Link>
                    </li>

                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=literature`}>Literature</Link>
                    </li>

                    <li className='categ-item'>
                    <Link to={`/collection?type=genre&value=biography`}>Biography</Link>
                    </li>
             </ul>
      </div>
    </div>
 
  )
}

export default topcateg
