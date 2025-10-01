using Libcore.Models;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Libcore.Data
{
    public class BorrowRepository : IBorrowRepository
    {
        private readonly UserContext _context;

        public BorrowRepository(UserContext context)
        {
            _context = context;
        }

        public async Task<BorrowRecord?> BorrowBookAsync(int userId, int bookId)
        {
            // Check if book exists and is available
            var book = await _context.Books.FindAsync(bookId);
            if (book == null || book.CountLeft <= 0)
                return null;

            // Check if user already has an active borrow for this book
            var existingBorrow = await _context.Borrows
                .FirstOrDefaultAsync(b => b.UserId == userId && b.BookId == bookId && b.Status == "Active");

            if (existingBorrow != null)
                return null;

            var borrowRecord = new BorrowRecord
            {
                UserId = userId,
                BookId = bookId,
                BorrowDate = DateTime.UtcNow,
                DueDate = DateTime.UtcNow.AddDays(14),
                Status = "Active"
            };

            // Update book count safely
            if (book.CountLeft > 0)
            {
                book.CountLeft--;
                book.HaveBorrowed = (book.HaveBorrowed) + 1;
            }

            _context.Borrows.Add(borrowRecord);
            await _context.SaveChangesAsync();

            return borrowRecord;
        }

        public async Task<bool> ReturnBookAsync(int borrowRecordId)
        {
            var borrowRecord = await _context.Borrows
                .Include(b => b.Book)
                .FirstOrDefaultAsync(b => b.Id == borrowRecordId);

            if (borrowRecord == null || borrowRecord.Status != "Active")
                return false;

            borrowRecord.Status = "Returned";
            borrowRecord.ReturnDate = DateTime.UtcNow;

            // Update book count safely
            if (borrowRecord.Book != null)
            {
                borrowRecord.Book.CountLeft++;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<IEnumerable<BorrowRecordDto>> GetUserBorrowedBooksAsync(int userId)
        {
            return await _context.Borrows
                .Where(b => b.UserId == userId)
                .OrderByDescending(b => b.BorrowDate)
                .Select(b => new BorrowRecordDto
                {
                    Id = b.Id,
                    BookId = b.BookId,
                    BookTitle = b.Book != null ? b.Book.Title : "Unknown Book",
                    BookAuthor = b.Book != null ? b.Book.Author : "Unknown Author",
                    BookCoverUrl = b.Book != null ? b.Book.CoverUrl : null,
                    BorrowDate = b.BorrowDate,
                    DueDate = b.DueDate,
                    ReturnDate = b.ReturnDate,
                    Status = b.Status
                })
                .ToListAsync();
        }

        public async Task<BorrowRecord?> GetBorrowRecordByIdAsync(int id)
        {
            return await _context.Borrows
                .Include(b => b.Book)
                .Include(b => b.User)
                .FirstOrDefaultAsync(b => b.Id == id);
        }

        public async Task<IEnumerable<BorrowRecord>> GetOverdueBorrowsAsync()
        {
            return await _context.Borrows
                .Include(b => b.Book)
                .Include(b => b.User)
                .Where(b => b.Status == "Active" && b.DueDate < DateTime.UtcNow)
                .ToListAsync();
        }

        public bool IsOverdue(BorrowRecord borrow)
        {
            return borrow.Status == "Active" && borrow.DueDate < DateTime.UtcNow;
        }
    }
    public class BorrowRecordDto
{
    public int Id { get; set; }
    public int BookId { get; set; }
    public string BookTitle { get; set; } = string.Empty;
    public string BookAuthor { get; set; } = string.Empty;
    public string? BookCoverUrl { get; set; }
    public DateTime BorrowDate { get; set; }
    public DateTime DueDate { get; set; }
    public DateTime? ReturnDate { get; set; }
    public string? Status { get; set; }
    public bool IsOverdue => Status == "Active" && DueDate < DateTime.UtcNow;
}

}
