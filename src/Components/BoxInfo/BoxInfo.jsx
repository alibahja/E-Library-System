import React from 'react'
import './BoxInfo.css'
import Boxinfo_1 from '../../assets/Boxinfo_1.png'
import Boxinfo_2 from '../../assets/Boxinfo_2.png'
import Boxinfo_3 from '../../assets/Boxinfo_3.png'
import search from '../../assets/search.png'
import borrow from '../../assets/borrow.png'
import fav from '../../assets/fav.png'
const BoxInfo = () => {
  return (
    <div className='infos'>
      <div className="info">
        <img src={Boxinfo_1} className="same-img" alt="" />
        <div className="caption">
            <img src={search} alt="" />
            <h3>Discover Unique Collections</h3>
            <p>Find books by title, author, or genre through an advanced search engine</p>
        </div>
      </div>
      <div className="info">
        <img src={Boxinfo_2} className="same-img" alt="" />
        <div className="caption">
            <img src={borrow} alt="" />
            <h3>Borrow or Own</h3>
            <p>Borrow eBooks or puchase to own.Your digital library awaits</p>
        </div>
      </div>
      <div className="info">
        <img src={Boxinfo_3} className="same-img" alt="" />
        <div className="caption">
            <img src={fav} alt="" />
            <h3>Keep track of your favorite books</h3>
            <p>Organize your books in the profile section</p>
        </div>
      </div>

    </div>
  )
}

export default BoxInfo
