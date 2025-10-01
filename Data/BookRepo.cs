using Libcore.Models;
using Microsoft.EntityFrameworkCore;

namespace Libcore.Data
{
    public class BookRepo : IBookRepo
    {

        private readonly UserContext _context;

        public BookRepo(UserContext context)
        {
            _context = context;
        }

        public async Task<Book?> GetByIdAsync(int id)
        {
            return await _context.Books.FindAsync(id);
        }

       public async Task<IEnumerable<Book>> GetAllAsync()
{
    try
    {
        // Add timeout
        var timeoutTask = Task.Delay(TimeSpan.FromSeconds(10));
        var queryTask = _context.Books.ToListAsync();
        
        var completedTask = await Task.WhenAny(queryTask, timeoutTask);
        if (completedTask == timeoutTask)
        {
            throw new TimeoutException("Database query timed out");
        }
        
        return await queryTask;
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Database error: {ex.Message}");
        return new List<Book>();
    }
}

        public async Task<Book?> GetByISBNAsync(string isbn)
        {
            return await _context.Books
                .FirstOrDefaultAsync(b => b.ISBN == isbn);
        }

        public async Task<IEnumerable<Book>> GetByTitleAsync(string title)
        {
            return await _context.Books
                .Where(b => b.Title.Contains(title))
                .ToListAsync();
        }

        public async Task<IEnumerable<Book>> GetByAuthorAsync(string author)
        {
            return await _context.Books
                .Where(b => b.Author.Contains(author))
                .ToListAsync();
        }

        public async Task<IEnumerable<Book>> GetByGenreAsync(string genre)
        {
            return await _context.Books
                .Where(b => b.Genre.Contains(genre))
                .ToListAsync();
        }

        public async Task<IEnumerable<Book>> GetByTypeAsync(string type)
        {
            return await _context.Books
                .Where(b => b.Type.Contains(type))
                .ToListAsync();
        }

        public async Task<Book> AddAsync(Book book)
        {
            _context.Books.Add(book);
            await _context.SaveChangesAsync();
            return book;
        }

        public async Task<Book> UpdateAsync(Book book)
        {
            _context.Books.Update(book);
            await _context.SaveChangesAsync();
            return book;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var book = await _context.Books.FindAsync(id);
            if (book == null) return false;

            _context.Books.Remove(book);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<IEnumerable<Book>> SearchAsync(string searchTerm)
        {
            return await _context.Books
      .Where(b =>
          b.Title.Contains(searchTerm) ||
          b.Author.Contains(searchTerm) ||
          b.Genre.Contains(searchTerm))
      .ToListAsync();
        }

       public async Task<object?> GetBookDetailsByIdAsync(int id)
{
          return await _context.Books
        .Where(b => b.Id == id)
        .Select(b => new 
        {
            b.Rating,
            b.Description,
            b.Language,
            b.Pages,
            b.PublicDate,
            b.PlaceOfPublishing,
            b.HaveBorrowed,
            b.HaveBought,
            b.CountLeft,
            b.Price
        })
        .FirstOrDefaultAsync();
}
    }
}