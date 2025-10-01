using System.Security.Claims;
using Libcore.Data;
using Libcore.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Libcore.Controllers
{
    [Route("api/books")]
    [ApiController]
    public class BooksController : ControllerBase
    {
        private readonly IBookRepo _repo;

        public BooksController(IBookRepo repo)
        {
            _repo = repo;
        }

        // GET: api/books
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Book>>> GetAllBooks()
        {
            var books = await _repo.GetAllAsync();
            return Ok(books);
        }

        // GET: api/books/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Book>> GetBookById(int id)
        {
            var book = await _repo.GetByIdAsync(id);
            if (book == null) return NotFound();
            return Ok(book);
        }

        // GET: api/books/isbn/1234567890
        [HttpGet("isbn/{isbn}")]
        public async Task<ActionResult<Book>> GetBookByISBN(string isbn)
        {
            var book = await _repo.GetByISBNAsync(isbn);
            if (book == null) return NotFound();
            return Ok(book);
        }

        // GET: api/books/search/harry potter
        [HttpGet("search/{searchTerm}")]
        public async Task<ActionResult<IEnumerable<Book>>> SearchBooks(string searchTerm)
        {
            var books = await _repo.SearchAsync(searchTerm);
            return Ok(books);
        }

        // GET: api/books/title/harry
        [HttpGet("title/{title}")]
        public async Task<ActionResult<IEnumerable<Book>>> GetBooksByTitle(string title)
        {
            var books = await _repo.GetByTitleAsync(title);
            return Ok(books);
        }

        // GET: api/books/author/rowling
        [HttpGet("author/{author}")]
        public async Task<ActionResult<IEnumerable<Book>>> GetBooksByAuthor(string author)
        {
            var books = await _repo.GetByAuthorAsync(author);
            return Ok(books);
        }

        // GET: api/books/genre/fantasy
        [HttpGet("genre/{genre}")]
        public async Task<ActionResult<IEnumerable<Book>>> GetBooksByGenre(string genre)
        {
            var books = await _repo.GetByGenreAsync(genre);
            return Ok(books);
        }

        // GET: api/books/type/ebook
        [HttpGet("type/{type}")]
        public async Task<ActionResult<IEnumerable<Book>>> GetBooksByType(string type)
        {
            var books = await _repo.GetByTypeAsync(type);
            return Ok(books);
        }

        // GET: api/books/available
        [HttpGet("available")]
        public async Task<ActionResult<IEnumerable<Book>>> GetAvailableBooks()
        {
            var books = await _repo.GetAllAsync();
            var availableBooks = books.Where(b => b.CountLeft > 0);
            return Ok(availableBooks);
        }

        [HttpGet("popular1")]
        public async Task<ActionResult<IEnumerable<Book>>> GetPopularBooks()
        {
            var books = await _repo.GetAllAsync();

            var popularBooks = books
                .Where(b => !string.IsNullOrEmpty(b.Type) &&
                           b.Type.Trim().ToLower() == "popular1")
                .Take(10)
                .ToList();

            return Ok(popularBooks);
        }

        [HttpGet("best")]
        public async Task<ActionResult<IEnumerable<Book>>> GetBestBooks()
        {
            var books = await _repo.GetAllAsync();

            var bestBooks = books
                .Where(b => !string.IsNullOrEmpty(b.Type) &&
                           b.Type.Trim().ToLower() == "best")
                .Take(10)
                .ToList();

            return Ok(bestBooks);
        }

        // GET: api/books/recent
        [HttpGet("recent")]
        public async Task<ActionResult<IEnumerable<Book>>> GetRecentBooks()
        {
            var books = await _repo.GetAllAsync();

            var recentBooks = books
                .OrderByDescending(b => b.PublicDate)
                .Take(10)
                .ToList();

            return Ok(recentBooks);
        }

        // POST: api/books
        [HttpPost]
        public async Task<ActionResult<Book>> AddBook(Book book)
        {
            try
            {
                var newBook = await _repo.AddAsync(book);
                return CreatedAtAction(nameof(GetBookById), new { id = newBook.Id }, newBook);
            }
            catch (Exception ex)
            {
                return BadRequest($"Error adding book: {ex.Message}");
            }
        }

        // PUT: api/books/5
        [HttpPut("{id}")]
        public async Task<ActionResult<Book>> UpdateBook(int id, Book book)
        {
            if (id != book.Id) return BadRequest("ID mismatch");

            try
            {
                var updatedBook = await _repo.UpdateAsync(book);
                return Ok(updatedBook);
            }
            catch (Exception ex)
            {
                return BadRequest($"Error updating book: {ex.Message}");
            }
        }

        [HttpGet("random")]
        public async Task<ActionResult<Book>> GetRandomBook()
        {
            try
            {
                var books = await _repo.GetAllAsync();
                var availableBooks = books.Where(b => b.CountLeft > 0).ToList();
                
                if (availableBooks.Count == 0)
                {
                    return NotFound(new { message = "No books available" });
                }
                
                var random = new Random();
                var randomBook = availableBooks[random.Next(availableBooks.Count)];
                
                return Ok(randomBook);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error fetching random book", error = ex.Message });
            }
        }

        // DELETE: api/books/5
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteBook(int id)
        {
            var success = await _repo.DeleteAsync(id);
            if (!success) return NotFound();
            return NoContent();
        }

        public async Task<ActionResult<object>> GetBookDetails(int id)
        {
            var details = await _repo.GetBookDetailsByIdAsync(id);
            if (details == null) return NotFound();
            return Ok(details);
        }

        // CONTACT FORM ENDPOINTS - FIXED VERSION
        [HttpPost("contact-send")]
        [Authorize]
        public ActionResult SendContactMessage([FromBody] string message)
        {
            try
            {
                // Get user info from token
                var userEmail = User.FindFirst(ClaimTypes.Email)?.Value ?? "Unknown Email";
                var userName = User.FindFirst(ClaimTypes.Name)?.Value ?? "Unknown User";

                Console.WriteLine($"📧 Contact message received from {userName} ({userEmail}): {message}");
                
                return Ok(new { 
                    success = true, 
                    message = "Message received successfully!",
                    user = userName,
                    timestamp = DateTime.Now
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("contact-test")]
        public ActionResult ContactTest()
        {
            return Ok(new { 
                status = "Contact endpoint via BooksController is working!",
                timestamp = DateTime.Now
            });
        }
    }
}    
