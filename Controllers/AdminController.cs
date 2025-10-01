using Libcore.Data;
using Libcore.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Libcore.Controllers
{
    [Route("api/admin")]
    [ApiController]
    [Authorize(Roles = "admin")]
    public class AdminController : ControllerBase
    {
        private readonly IBookRepo _bookRepo;
        private readonly UserContext _context;

        public AdminController(IBookRepo bookRepo, UserContext context)
        {
            _bookRepo = bookRepo;
            _context = context;
        }

        // GET: api/admin/books
        [HttpGet("books")]
        public async Task<ActionResult<IEnumerable<Book>>> GetAllBooks()
        {
            var books = await _bookRepo.GetAllAsync();
            return Ok(books);
        }

        // GET: api/admin/books/{id}
        [HttpGet("books/{id}")]
        public async Task<ActionResult<Book>> GetBook(int id)
        {
            var book = await _bookRepo.GetByIdAsync(id);
            if (book == null) return NotFound();
            return Ok(book);
        }

        // POST: api/admin/books
        [HttpPost("books")]
        public async Task<ActionResult<Book>> CreateBook(Book book)
        {
            var created = await _bookRepo.AddAsync(book);
            return CreatedAtAction(nameof(GetBook), new { id = created.Id }, created);
        }

        // PUT: api/admin/books/{id}
        [HttpPut("books/{id}")]
        public async Task<ActionResult<Book>> UpdateBook(int id, Book book)
        {
            if (id != book.Id) return BadRequest("Book ID mismatch");
            var updated = await _bookRepo.UpdateAsync(book);
            return Ok(updated);
        }

        // DELETE: api/admin/books/{id}
        [HttpDelete("books/{id}")]
        public async Task<ActionResult> DeleteBook(int id)
        {
            var deleted = await _bookRepo.DeleteAsync(id);
            if (!deleted) return NotFound();
            return NoContent();
        }

        // GET: api/admin/dashboard/stats
        [HttpGet("dashboard/stats")]
        public async Task<ActionResult<object>> GetDashboardStats()
        {
            try
            {
                var totalBooks = await _context.Books.CountAsync();
                var totalUsers = await _context.Users.CountAsync();
                var totalBorrows = await _context.Borrows.CountAsync();
                var totalPurchases = await _context.Purchases.CountAsync();
                var overdueBooks = await _context.Borrows
                    .Where(b => b.Status == "Active" && b.DueDate < DateTime.UtcNow)
                    .CountAsync();

                // Recent activity (last 7 days)
                var recentActivity = await _context.Borrows
                    .Include(b => b.Book)
                    .Include(b => b.User)
                    .Where(b => b.BorrowDate >= DateTime.UtcNow.AddDays(-7))
                    .OrderByDescending(b => b.BorrowDate)
                    .Take(10)
                    .Select(b => new
                    {
                        Type = "Borrow",
                        BookTitle = b.Book != null ? b.Book.Title : "Unknown Book",
                        UserEmail = b.User != null ? b.User.Email : "Unknown User",
                        Date = b.BorrowDate
                    })
                    .ToListAsync();

                return Ok(new
                {
                    TotalBooks = totalBooks,
                    TotalUsers = totalUsers,
                    TotalBorrows = totalBorrows,
                    TotalPurchases = totalPurchases,
                    OverdueBooks = overdueBooks,
                    RecentActivity = recentActivity
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error fetching dashboard stats", error = ex.Message });
            }
        }

        // GET: api/admin/books/with-stats
        [HttpGet("books/with-stats")]
        public async Task<ActionResult> GetBooksWithStats()
        {
            try
            {
                // Correct approach: Join Borrows table to get active borrow counts per book
                var booksWithStats = await _context.Books
                    .Select(b => new
                    {
                        Book = b,
                        TimesBorrowed = b.HaveBorrowed,
                        TimesPurchased = b.HaveBought,
                        // Count active borrows for this book from the Borrows table
                        CurrentlyBorrowed = _context.Borrows
                            .Count(br => br.BookId == b.Id && br.Status == "Active"),
                        AvailableCopies = b.CountLeft
                    })
                    .ToListAsync();

                return Ok(booksWithStats);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error fetching books with stats", error = ex.Message });
            }
        }

        // POST: api/admin/books/bulk-add
        [HttpPost("books/bulk-add")]
        public async Task<ActionResult> AddBooksInBulk([FromBody] List<Book> books)
        {
            try
            {
                if (books == null || !books.Any())
                    return BadRequest("No books provided");

                foreach (var book in books)
                {
                    // Validate required fields
                    if (string.IsNullOrEmpty(book.Title) || string.IsNullOrEmpty(book.Author))
                    {
                        return BadRequest($"Invalid book data: {book.Title}");
                    }

                    // Set default values if not provided
                    book.CountLeft = book.CountLeft > 0 ? book.CountLeft : 1;
                    book.HaveBorrowed = 0;
                    book.HaveBought = 0;

                    await _bookRepo.AddAsync(book);
                }

                return Ok(new { message = $"{books.Count} books added successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error adding books in bulk", error = ex.Message });
            }
        }

        // GET: api/admin/overdue-books
        [HttpGet("overdue-books")]
        public async Task<ActionResult> GetOverdueBooks()
        {
            try
            {
                var overdueBooks = await _context.Borrows
                    .Include(b => b.Book)
                    .Include(b => b.User)
                    .Where(b => b.Status == "Active" && b.DueDate < DateTime.UtcNow)
                    .Select(b => new
                    {
                        BorrowRecordId = b.Id,
                        BookTitle = b.Book != null ? b.Book.Title : "Unknown Book",
                        UserEmail = b.User != null ? b.User.Email : "Unknown User",
                        BorrowDate = b.BorrowDate,
                        DueDate = b.DueDate,
                        DaysOverdue = (DateTime.UtcNow - b.DueDate).Days
                    })
                    .ToListAsync();

                return Ok(overdueBooks);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error fetching overdue books", error = ex.Message });
            }
        }
    }
}