import React, { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import './Contact.css'
import msg_icon from '../../assets/msg_icon.png'
import email from '../../assets/email.png'

const Contact = () => {
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: '', message: '' });
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Add honeypot field for spam protection
  const [honeypot, setHoneypot] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Honeypot check - if this field is filled, it's likely a bot
    if (honeypot) {
      console.log('Bot detected via honeypot');
      setSubmitStatus({ 
        type: 'success', 
        message: '✅ Your message has been sent successfully!' 
      });
      setMessage('');
      return;
    }

    // Check if user is logged in
    if (!user) {
      setSubmitStatus({ 
        type: 'error', 
        message: 'Please log in to send a message. Redirecting to login page...' 
      });
      setTimeout(() => navigate('/login'), 2000);
      return;
    }

    if (!message.trim()) {
      setSubmitStatus({ 
        type: 'error', 
        message: 'Please enter a message before submitting.' 
      });
      return;
    }

    // Validate message length
    if (message.trim().length < 10) {
      setSubmitStatus({ 
        type: 'error', 
        message: 'Please enter a more detailed message (at least 10 characters).' 
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus({ type: '', message: '' });

    try {
      // Web3Forms API integration with improved parameters
      const formData = {
        access_key: 'fe17e835-2142-4b65-a0a5-9faeb6c44ef8',
        subject: `Contact Form Message from ${user.username} - LibCore`,
        name: user.username,
        email: user.email,
        message: message.trim(),
        from_name: 'LibCore Website',
        // Add more identifiable information
        website: 'LibCore',
        user_agent: navigator.userAgent,
        // Spam prevention
        botcheck: false,
        // Add timestamp
        submitted_at: new Date().toISOString(),
        // Categorize the message
        category: 'Website Contact Form'
      };

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      
      if (data.success) {
        setSubmitStatus({ 
          type: 'success', 
          message: '✅ Your message has been sent successfully! We will get back to you within 24 hours.' 
        });
        setMessage(''); // Clear the form
        setHoneypot(''); // Reset honeypot
      } else {
        // More specific error handling
        const errorMessage = data.message || data.error || 'Failed to send message';
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setSubmitStatus({ 
        type: 'error', 
        message: `Failed to send message: ${error.message}. Please try again or email us directly at LibCore.lebanon@gmail.com.` 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMessageChange = (e) => {
    setMessage(e.target.value);
    if (submitStatus.message) {
      setSubmitStatus({ type: '', message: '' });
    }
  };

  return (
    <div className='contact'>
      <div className="contact-col">
        <h3>Send us a message <img src={msg_icon} alt="" /></h3>
        <p>Feel free to reach out through contact form or find our contact information 
            below. Your feedback, questions, and suggestions are important to us as we 
            strive to provide exceptional service to LibCore customers.
        </p>
        
        {user && (
          <div className="user-info">
            <p><strong>Logged in as:</strong> {user.username} ({user.email})</p>
          </div>
        )}
        
        <ul>
          <li><img src={email} alt="" />LibCore.lebanon@gmail.com</li>
        </ul>

        {!user && (
          <div className="login-prompt">
            <p>🔐 <strong>Please log in to send us a message.</strong></p>
            <button 
              onClick={() => navigate('/login')}
              className="btn dark-btn"
              style={{marginTop: '10px'}}
            >
              Go to Login
            </button>
          </div>
        )}
      </div>

      <div className="contact-col">
        <form onSubmit={handleSubmit}>
          {/* Honeypot field - hidden from real users */}
          <input 
            type="text" 
            name="website" 
            style={{ display: 'none' }}
            tabIndex="-1"
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
          
          <label>Write your message here</label>
          <textarea 
            name='message' 
            rows="6" 
            placeholder='Enter your message (minimum 10 characters)' 
            required
            value={message}
            onChange={handleMessageChange}
            disabled={!user || isSubmitting}
            maxLength={1000}
            minLength={10}
          ></textarea>
          
          {submitStatus.message && (
            <div className={`status-message ${submitStatus.type}`}>
              {submitStatus.message}
            </div>
          )}
          
          <button 
            type='submit' 
            className='btn dark-btn' 
            disabled={!user || isSubmitting || !message.trim() || message.trim().length < 10}
          >
            {isSubmitting ? '⏳ Sending...' : 'Submit'}
          </button>
          
          <div className="character-count">
            {message.length}/1000 characters {message.length < 10 && `(Minimum 10 required)`}
          </div>
        </form>
        
        
      </div>
    </div>
  )
}

export default Contact;
