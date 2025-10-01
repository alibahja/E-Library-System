using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Libcore.Data;
using Libcore.Models;

namespace Libcore.Controllers
{
    [Route("api/borrow")]
    [ApiController]
    [Authorize] // Require authentication
    public class BorrowController : ControllerBase
    {
        private readonly IBorrowRepository _borrowRepository;
        private readonly IBookRepo _bookRepository;

        public BorrowController(IBorrowRepository borrowRepository, IBookRepo bookRepository)
        {
            _borrowRepository = borrowRepository;
            _bookRepository = bookRepository;
        }

        private int GetUserIdFromToken()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Invalid user token");
            }
            return userId;
        }

        // POST: api/borrow/{bookId}
        [HttpPost("{bookId}")]
        public async Task<IActionResult> BorrowBook(int bookId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Check if book exists
                var book = await _bookRepository.GetByIdAsync(bookId);
                if (book == null)
                {
                    return NotFound(new { message = "Book not found" });
                }

                // Check if book is available
                if (book.CountLeft <= 0)
                {
                    return BadRequest(new { message = "Book is not available for borrowing" });
                }

                // Borrow the book
                var borrowRecord = await _borrowRepository.BorrowBookAsync(userId, bookId);
                if (borrowRecord == null)
                {
                    return BadRequest(new { message = "Unable to borrow book. You may already have this book borrowed." });
                }

                return Ok(new 
                { 
                    message = "Book borrowed successfully",
                    borrowRecord = new
                    {
                        id = borrowRecord.Id,
                        bookTitle = book.Title,
                        borrowDate = borrowRecord.BorrowDate,
                        dueDate = borrowRecord.DueDate
                    }
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while borrowing the book", error = ex.Message });
            }
        }

        // POST: api/borrow/return/{borrowId}
        [HttpPost("return/{borrowId}")]
        public async Task<IActionResult> ReturnBook(int borrowId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Get the borrow record
                var borrowRecord = await _borrowRepository.GetBorrowRecordByIdAsync(borrowId);
                if (borrowRecord == null)
                {
                    return NotFound(new { message = "Borrow record not found" });
                }

                // Check if the borrow record belongs to the current user
                if (borrowRecord.UserId != userId)
                {
                    return Forbid("You can only return books that you borrowed");
                }

                // Check if the book is already returned
                if (borrowRecord.Status == "Returned")
                {
                    return BadRequest(new { message = "This book has already been returned" });
                }

                // Return the book
                var success = await _borrowRepository.ReturnBookAsync(borrowId);
                if (!success)
                {
                    return BadRequest(new { message = "Unable to return the book" });
                }

                return Ok(new 
                { 
                    message = "Book returned successfully",
                    returnDate = DateTime.UtcNow
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while returning the book", error = ex.Message });
            }
        }

        // GET: api/borrow/my-books
       // GET: api/borrow/my-books
[HttpGet("my-books")]
public async Task<IActionResult> GetMyBorrowedBooks()
{
    try
    {
        var userId = GetUserIdFromToken();
        var borrowedBooks = await _borrowRepository.GetUserBorrowedBooksAsync(userId);

        return Ok(borrowedBooks);
    }
    catch (UnauthorizedAccessException ex)
    {
        return Unauthorized(new { message = ex.Message });
    }
    catch (Exception ex)
    {
        return StatusCode(500, new { message = "An error occurred while fetching borrowed books", error = ex.Message });
    }
}


        // GET: api/borrow/overdue
        [HttpGet("overdue")]
        [Authorize(Roles = "Admin")] // Only admins can see all overdue books
        public async Task<IActionResult> GetOverdueBooks()
        {
            try
            {
                var overdueBooks = await _borrowRepository.GetOverdueBorrowsAsync();

                var result = overdueBooks.Select(b => new
                {
                    id = b.Id,
                    bookTitle = b.Book?.Title ?? "Unknown Book",
                    
                    userEmail = b.User?.Email ?? "Unknown Email",
                    borrowDate = b.BorrowDate,
                    dueDate = b.DueDate,
                    daysOverdue = (DateTime.UtcNow - b.DueDate).Days
                });

                return Ok(result);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while fetching overdue books", error = ex.Message });
            }
        }

        // GET: api/borrow/status/{bookId}
        [HttpGet("status/{bookId}")]
        public async Task<IActionResult> GetBorrowStatus(int bookId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                var borrowedBooks = await _borrowRepository.GetUserBorrowedBooksAsync(userId);
                var activeBorrow = borrowedBooks.FirstOrDefault(b => b.BookId == bookId && b.Status == "Active");

                if (activeBorrow == null)
                {
                    return Ok(new { hasActiveBorrow = false });
                }

                return Ok(new 
                { 
                    hasActiveBorrow = true,
                    borrowId = activeBorrow.Id,
                    borrowDate = activeBorrow.BorrowDate,
                    dueDate = activeBorrow.DueDate,
                    isOverdue = activeBorrow.DueDate < DateTime.UtcNow
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while checking borrow status", error = ex.Message });
            }
        }
    }
}