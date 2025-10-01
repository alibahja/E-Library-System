import React from 'react'
import Navbar from './Components/Navbar/Navbar'
import Hero from './Components/Hero/Hero'
import BoxInfo from './Components/BoxInfo/BoxInfo'
import Title from './Components/Title/Title'
import BooksCard from './Components/BooksCard/BooksCard'
import Topcateg from './Components/Topcateg/Topcateg'
import Contact from './Components/Contact/Contact'
import Footer from './Components/Footer/Footer'
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Loginstate from './Components/Loginstate/Loginstate'
import Collection from './Components/Collection/Collection';
import Displayb from './Components/Displayb/Displayb';
import Profile from './Components/Profile/Profile';
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from './context/ProtectedRoute';
import AdvancedSearch from './Components/AdvancedSearch/AdvancedSearch'
import { NotificationProvider } from './context/NotificationContext';
import Admin from './Components/Admin/Admin'


function App() {
  return (
    <NotificationProvider>
    <AuthProvider>
    <Router>
      <div className="app">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage/>}/>
          <Route path="/collection" element={<Collection />} />
          <Route path="/book/:id" element={<Displayb />} />
          <Route path="/profile" element={
            <ProtectedRoute>
             <Profile/>
             </ProtectedRoute>
            } />
          <Route path="/advanced" element={<AdvancedSearch/>}/>
          <Route path="/admin" element={
                
                   <Admin />
                
} />
          <Route path="/" element={<HomePage />} />
        </Routes>
      </div>
    </Router>
    </AuthProvider>
    </NotificationProvider>
  );
}

function HomePage() {
  return (
    <>
      <Navbar />
      <Hero />
      <div className="container">
        <Title subtitle='Welcome to LibCore' />
        <BoxInfo />
        <Title subtitle='Best Sellers' coll='best' /> {/* ← Correct: BooksCard "best" = Title coll "best" */}
        <BooksCard category="best" />
        <Title subtitle='New Releases' coll='recent' /> {/* ← Changed: BooksCard "recent" = Title coll "recent" */}
        <BooksCard category="recent" />
        <Title subtitle='Popular Books' coll='popular1' /> {/* ← Changed: BooksCard "popular1" = Title coll "popular1" */}
        <BooksCard category="popular1"/>
        <Title subtitle='Explore Top Categories' />
        <Topcateg />
        <Title subtitle='Contact us' />
        <Contact />
        <Footer />
      </div>
    </>
  );
}

function LoginPage() {
  return (
    <>
      <Navbar />
      <Loginstate intro='Log in' intro_desc='Log in to use your LibCore Library card to 
      borrow and purchase digital books from our unique and exclusive collection.' intro2='Please enter your Internet
       Archive email and password to access your LibCore Library account.'
      desc2="Don't have an account?" desc3="Sign up now" desc4="/register" isLogin={true}/>
    </>
  );
}

function RegisterPage(){
  return(
    <>
    <Navbar/>
    <Loginstate intro='Sign up' intro_desc='Sign up for a free LibCore account to access our
     exclusive collection of digital books. Borrow, purchase, and build your personal library.'
     intro2='Please enter your Internet
       Archive email and password to create your own LibCore Library account.'
       desc2='Already have an account?' desc3='Login in' desc4="/login" isLogin={false}
     />
    </>
  )
}



export default App;
